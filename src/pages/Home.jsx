import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  getDriverStandings,
  getSeasonConfig,
  getUpcomingRaces,
  getNextRaceSessions,
  getLastRaceResults,
  getNextRace,
  getLastRaceDate,
  getAllSeasonRaces,
  getConstructorStandings,
} from "@/lib/supabaseData";
import {
  getTeamColor,
  calculateMaxAvailablePoints,
  MAX_POINTS_RACE,
  MAX_POINTS_SPRINT,
} from "@/lib/f1Utils";
import { raceFlagUrl, gpIso, flagUrl } from "@/lib/flagUtils";
import GpCountdown from "@/components/GpCountdown";
import { ChevronDown, ChevronUp, ChevronRight, Info, Trophy, Bell, BellRing, Timer, Star, Heart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import PageSkeleton from "@/components/PageSkeleton";
import RemoveAdsCard from "@/components/RemoveAdsCard";
import InfoTip from "@/components/InfoTip";
import ErrorScreen from "@/components/ErrorScreen";
import SeasonMapModal from "@/components/SeasonMapModal";
import TutorialSection from "@/components/TutorialSection";
import {
  notificationsSupported, getEnabledReminders, toggleReminder, syncReminders,
} from "@/lib/notifications";
import { useI18n } from "@/lib/i18n";
import { hapticTap, hapticSuccess } from "@/lib/native";
import { useFavourite } from "@/lib/favourite";
import { favReminderSupported, isFavReminderOn, toggleFavReminder, syncFavReminder } from "@/lib/favReminder";
import { playedToday } from "@/lib/driverGame";
import { format } from "date-fns";
import { it, enGB, fr, es, de } from "date-fns/locale";

const DATE_FNS_LOCALE = { it, en: enGB, fr, es, de };

// ── Flag image component ──────────────────────────────────────────────────────
function FlagImg({ iso, size = "h40", className = "w-8 h-5 object-cover rounded-sm" }) {
  if (!iso) return <span className="text-xl">🏁</span>;
  return (
    <img
      src={flagUrl(iso, size)}
      alt={iso.toUpperCase()}
      className={className}
      onError={e => { e.target.style.display = "none"; }}
    />
  );
}

const LOCALE_TAG = { it: "it-IT", en: "en-GB", fr: "fr-FR", es: "es-ES", de: "de-DE" };
const PODIUM_MEDAL = { 1: "🥇", 2: "🥈", 3: "🥉" };

// ── Single classification row (podium medal for top-3, else position) ─────────
function ResultRow({ p, t }) {
  const color = getTeamColor(p.team);
  const isPodium = p.pos >= 1 && p.pos <= 3;
  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-gray-50">
      <span className={`w-6 text-center shrink-0 ${isPodium
        ? "text-lg"
        : "font-heading font-black text-xs text-muted-foreground tabular-nums"}`}>
        {isPodium ? PODIUM_MEDAL[p.pos] : (p.posText || "—")}
      </span>
      <span className="w-1 h-6 rounded-full shrink-0" style={{ backgroundColor: color }} />
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {p.code && <span className="font-heading font-black text-xs text-muted-foreground">{p.code}</span>}
        <span className="font-heading font-bold text-sm text-foreground truncate">{p.driver}</span>
        {p.fl && (
          <span title={t("recap_fl")} aria-label={t("recap_fl")}
            className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full bg-purple-100 text-purple-700">
            <Timer className="w-3 h-3" />
          </span>
        )}
        {p.dotd && (
          <span title={t("recap_dotd")} aria-label={t("recap_dotd")}
            className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-100 text-amber-700">
            <Star className="w-3 h-3" />
          </span>
        )}
      </div>
      <span className="shrink-0 font-heading font-black text-xs tabular-nums text-foreground">
        {p.points > 0 ? `${p.points} ${t("pts")}` : "–"}
      </span>
    </div>
  );
}

// ── Last completed race — recap with points (collapsible, closed by default) ──
function LastRaceRecap({ data, t, localeTag }) {
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const results = data?.results || data?.podium;
  if (!data || !results?.length) return null;
  const winner = results.find(p => p.pos === 1);
  const visible = showAll ? results : results.slice(0, 3);
  const flagSrc = raceFlagUrl({ name: data.name, country_id: data.country_id }, "h40");
  return (
    <div className="app-card overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2 px-4 py-3 text-left active:bg-gray-50 transition-colors">
        {flagSrc && (
          <img src={flagSrc} alt="" className="w-7 h-[18px] object-cover rounded-sm shrink-0 ring-1 ring-black/5" loading="lazy" />
        )}
        <h2 className="font-heading font-black text-base uppercase tracking-wide">{t("recap_title")}</h2>
        {!open && winner && (
          <span className="font-heading font-bold text-sm text-muted-foreground truncate">🥇 {winner.driver}</span>
        )}
        <span className="ml-auto text-[10px] text-muted-foreground font-body shrink-0">
          {new Date(data.date).toLocaleDateString(localeTag, { day: "numeric", month: "short" })}
        </span>
        <ChevronDown className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }} className="overflow-hidden">
            <p className="px-4 text-[11px] text-muted-foreground font-body pb-2 truncate">{data.name}</p>
            <div className="px-2 pb-2 space-y-1">
              {visible.map((p, i) => <ResultRow key={`${p.posText}-${p.code}-${i}`} p={p} t={t} />)}
            </div>
            {results.length > 3 && (
              <button
                onClick={() => setShowAll(v => !v)}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 border-t border-gray-100
                           text-xs font-body font-semibold text-primary hover:bg-gray-50 transition-colors"
              >
                {showAll
                  ? <><ChevronUp className="w-3.5 h-3.5" /> {t("showLess")}</>
                  : <><ChevronDown className="w-3.5 h-3.5" /> {t("showAll")} ({results.length})</>}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Weekend session schedule (times in the user's timezone + per-session bells) ─
const REMINDABLE_SESSIONS = new Set(["quali", "sprint", "race"]);

// Short UTC-offset label for the user's own timezone, e.g. "UTC+1" / "UTC−3".
function tzOffsetLabel() {
  const off = -new Date().getTimezoneOffset(); // minutes east of UTC
  const sign = off >= 0 ? "+" : "−";
  const h = Math.floor(Math.abs(off) / 60), m = Math.abs(off) % 60;
  return `UTC${sign}${h}${m ? ":" + String(m).padStart(2, "0") : ""}`;
}

function SessionSchedule({ data, t, localeTag }) {
  const [open, setOpen] = useState(false);
  const notifOk = notificationsSupported();
  const [enabled, setEnabled] = useState(() => (notifOk ? getEnabledReminders() : []));

  // Keep scheduled reminders aligned with the latest session data.
  useEffect(() => {
    if (notifOk && data?.sessions?.length) {
      syncReminders(data.sessions, data.name, t).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  if (!data || !data.sessions?.length) return null;
  const fmtDay  = iso => new Date(iso).toLocaleDateString(localeTag, { weekday: "short", day: "numeric", month: "short" });
  const fmtTime = (iso, hasTime) => hasTime
    ? new Date(iso).toLocaleTimeString(localeTag, { hour: "2-digit", minute: "2-digit" })
    : "—";

  const toggle = async (s) => {
    const res = await toggleReminder(s.key, s, data.name, t);
    if (res === "on") { setEnabled(e => [...new Set([...e, s.key])]); hapticSuccess(); }
    else if (res === "off") { setEnabled(e => e.filter(k => k !== s.key)); hapticTap(); }
  };

  return (
    <div className="app-card overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2 px-4 py-3 text-left active:bg-gray-50 transition-colors">
        <h2 className="font-heading font-black text-base uppercase tracking-wide">{t("sess_schedule")}</h2>
        <span className="ml-auto text-[10px] text-muted-foreground font-body shrink-0">{t("sess_yourTime")} · {tzOffsetLabel()}</span>
        <ChevronDown className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }} className="overflow-hidden">
            <div className="px-2 pb-1">
              {data.sessions.map(s => {
                const isRace = s.key === "race";
                const isSprint = s.key === "sprint";
                // A session is "over" ~2h after its start (covers race length).
                const isPast = s.hasTime && Date.now() > new Date(s.iso).getTime() + 2 * 60 * 60 * 1000;
                const canRemind = notifOk && REMINDABLE_SESSIONS.has(s.key) && s.hasTime && !isPast;
                const on = enabled.includes(s.key);
                return (
                  <div key={s.key}
                       className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-opacity
                         ${isRace ? "bg-primary/5" : ""} ${isPast ? "opacity-45" : ""}`}>
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {isRace && <span className="text-sm">🏁</span>}
                      {isSprint && <span className="tag bg-amber-100 text-amber-700 text-[9px]">SPRINT</span>}
                      <span className={`font-heading text-sm ${isRace ? "font-black text-primary" : "font-bold text-foreground"}`}>
                        {t(`sess_${s.key}`)}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-body text-[11px] text-muted-foreground mr-2">{fmtDay(s.iso)}</span>
                      <span className={`font-heading tabular-nums text-sm ${isRace ? "font-black text-primary" : "font-bold"}`}>
                        {fmtTime(s.iso, s.hasTime)}
                      </span>
                    </div>
                    {canRemind && (
                      <button
                        onClick={() => toggle(s)}
                        aria-pressed={on}
                        aria-label={t("rem_title")}
                        className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-colors active:scale-95
                          ${on ? "bg-primary/10 text-primary" : "bg-gray-100 text-muted-foreground"}`}
                      >
                        {on ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {notifOk && (
              <p className="px-4 pb-3 pt-1 text-[10px] text-muted-foreground font-body leading-snug">
                {t("rem_desc")}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Driver row ────────────────────────────────────────────────────────────────
function DriverRow({ driver, leader, index, onOpen, fav, onToggleFav }) {
  const { t } = useI18n();
  const isLeader = index === 0;
  const color    = getTeamColor(driver.team);
  const gap      = leader.points - driver.points;
  const barPct   = leader.points > 0 ? (driver.points / leader.points) * 100 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={e => { if (e.key === "Enter") onOpen?.(); }}
      className={`flex items-center gap-4 py-3.5 cursor-pointer active:bg-gray-50 transition-colors
        ${index > 0 ? "border-t border-gray-100" : ""}
        ${isLeader ? "accent-bar" : ""}`}
    >
      <span className={`w-6 text-center font-heading font-black text-lg shrink-0
        ${isLeader ? "text-primary" : "text-gray-300"}`}>
        {driver.position}
      </span>

      <div className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center
                      font-heading font-black text-sm text-white select-none"
           style={{ background: `linear-gradient(135deg, ${color}99, ${color})` }}>
        {(driver.driver_code || driver.driver_name).slice(0, 3).toUpperCase()}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-heading font-black text-base leading-tight truncate">
          {driver.driver_name}
        </p>
        <p className="text-xs text-muted-foreground font-body truncate mt-0.5">{driver.team}</p>
        {/* Points bar in team colour */}
        <div className="relative h-1.5 bg-gray-100 rounded-full mt-1.5 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${barPct}%` }}
            transition={{ duration: 0.7, delay: index * 0.04, ease: "easeOut" }}
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}66` }}
          />
        </div>
      </div>

      <div className="text-right shrink-0">
        <span className="font-heading font-black text-xl leading-none">{driver.points}</span>
        <p className="text-[10px] text-muted-foreground font-body mt-0.5">
          {isLeader ? t("pts") : `−${gap}`}
        </p>
      </div>

      <button
        onClick={(e) => { e.stopPropagation(); onToggleFav?.(driver.id); }}
        aria-pressed={fav}
        aria-label={fav ? t("fav_remove") : t("fav_add")}
        className="shrink-0 w-8 h-8 -mr-1 rounded-full flex items-center justify-center active:scale-90 transition-transform"
      >
        <Heart className={`w-4 h-4 ${fav ? "fill-primary text-primary" : "text-gray-300"}`} />
      </button>

      <ChevronRight className="w-4 h-4 text-gray-300 shrink-0 -ml-1" />
    </motion.div>
  );
}

// ── "Pilota del cuore" card ───────────────────────────────────────────────────
// ── Fine stagione: il campione e il conto alla rovescia alla prossima ────────
// A stagione chiusa «calcola i punti per vincere» non ha più senso e il conto
// alla rovescia non ha una gara verso cui contare. Al loro posto: il campione
// piloti, il margine sul secondo, il campione costruttori e, se il calendario
// nuovo è già nel database, il conto alla rovescia alla prima gara.
function SeasonWrapCard({ season, champion, runnerUp, constructor, opener, t }) {
  if (!champion) return null;
  const color = getTeamColor(champion.team);
  const gap = runnerUp ? Math.round(champion.points - runnerUp.points) : null;
  const nextYear = opener?.year ?? (season ? season + 1 : null);
  const openerFlag = opener
    ? (opener.flag_iso ? flagUrl(opener.flag_iso, "h80")
       : raceFlagUrl({ country_id: opener.country_id, official_name: opener.official_name, name: opener.name }, "h80"))
    : null;
  return (
    <div className="dark-card overflow-hidden">
      <div className="px-4 pt-4 pb-3 relative">
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full opacity-25 blur-2xl" style={{ background: "#f5c542" }} />
        <p className="flex items-center gap-1.5 text-[11px] font-heading font-black uppercase tracking-[0.2em]" style={{ color: "#f5c542" }}>
          <Trophy className="w-3.5 h-3.5" /> {t("champ_title", { year: season })}
        </p>
        <div className="flex items-center gap-3 mt-2">
          <span className="w-1.5 self-stretch rounded-full shrink-0" style={{ background: color }} />
          <div className="min-w-0">
            <p className="font-heading font-black text-2xl leading-tight truncate">{champion.driver_name}</p>
            <p className="text-xs font-body opacity-70 truncate">{champion.team}</p>
          </div>
        </div>
        <p className="text-xs font-body opacity-85 mt-2">
          {gap != null
            ? t("champ_margin", { pts: Math.round(champion.points), gap, name: runnerUp.driver_name })
            : `${Math.round(champion.points)} ${t("pts")}`}
        </p>
        {constructor && (
          <p className="text-xs font-body mt-1.5 flex items-center gap-1.5">
            <span className="opacity-60">{t("champ_constructors")}:</span>
            <span className="font-semibold">{constructor.team_name}</span>
            <span className="opacity-60">· {Math.round(constructor.points)} {t("pts")}</span>
          </p>
        )}
      </div>
      <Link to="/calculator"
        className="mx-4 mb-3 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-body font-semibold bg-white/10 border border-white/15 active:scale-[0.99] transition-transform">
        <Trophy className="w-3.5 h-3.5" style={{ color: "#f5c542" }} /> {t("champ_seeAll")} <ChevronRight className="w-3.5 h-3.5 opacity-70" />
      </Link>
      <div className="border-t border-white/10 px-4 py-3 bg-white/5">
        {opener ? (
          <div className="flex items-center gap-3">
            {openerFlag
              ? <img src={openerFlag} alt="" className="h-8 w-auto rounded-md shrink-0" onError={e => { e.target.style.display = "none"; }} />
              : <span className="text-xl">🏁</span>}
            <div className="min-w-0">
              <p className="text-[10px] font-heading font-black uppercase tracking-widest opacity-70">
                {t("champ_nextSeason", { year: nextYear })}
              </p>
              <GpCountdown targetDate={opener.startIso} compact />
              <p className="text-[9px] font-body uppercase tracking-widest opacity-60 truncate">
                {t("champ_toFirstRace")} · {opener.city || opener.name}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs font-body opacity-75 leading-snug">
            🏁 {t("champ_calendarSoon", { year: nextYear })}
          </p>
        )}
      </div>
    </div>
  );
}

function FavouriteCard({ driver, leader, lastResult, raceIso, gpName, onOpen, t }) {
  const color = getTeamColor(driver.team);
  const gap = (leader?.points ?? driver.points) - driver.points;
  const [remOn, setRemOn] = useState(() => isFavReminderOn());
  const showToggle = favReminderSupported();

  const toggleRem = async (e) => {
    e.stopPropagation();
    const res = await toggleFavReminder(raceIso, gpName, driver.driver_name, t);
    if (res === "on") { setRemOn(true); hapticSuccess(); }
    else if (res === "off") { setRemOn(false); hapticTap(); }
  };

  return (
    <div className="app-card overflow-hidden">
      <div
        onClick={onOpen}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter") onOpen?.(); }}
        className="px-4 py-3 flex items-center gap-3 cursor-pointer active:bg-gray-50 transition-colors"
      >
        <div className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center
                        font-heading font-black text-sm text-white select-none"
             style={{ background: `linear-gradient(135deg, ${color}99, ${color})` }}>
          {(driver.driver_code || driver.driver_name).slice(0, 3).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-body uppercase tracking-widest text-primary/80 leading-none flex items-center gap-1">
            <Heart className="w-3 h-3 fill-primary text-primary" /> {t("fav_yourDriver")}
          </p>
          <p className="font-heading font-black text-base leading-tight truncate mt-0.5">{driver.driver_name}</p>
          <p className="text-xs text-muted-foreground font-body truncate">{driver.team}</p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-heading font-black text-lg leading-none">P{driver.position}</p>
          <p className="text-[10px] text-muted-foreground font-body mt-0.5">
            {driver.points} {t("pts")}{gap > 0 ? ` · −${gap}` : ""}
          </p>
          {lastResult != null && (
            <p className="text-[10px] font-body mt-0.5 text-muted-foreground">
              {t("fav_last")}: <span className="font-bold text-foreground">{lastResult}</span>
            </p>
          )}
        </div>
      </div>

      {showToggle && (
        <button
          onClick={toggleRem}
          aria-pressed={remOn}
          className="w-full flex items-center gap-2 px-4 py-2.5 border-t border-gray-100 text-left active:bg-gray-50 transition-colors"
        >
          {remOn ? <BellRing className="w-4 h-4 text-primary" /> : <Bell className="w-4 h-4 text-muted-foreground" />}
          <span className={`text-xs font-body font-semibold flex-1 ${remOn ? "text-primary" : "text-muted-foreground"}`}>
            {t("fav_notify")}
          </span>
          <span className={`w-9 h-5 rounded-full relative shrink-0 transition-colors ${remOn ? "bg-primary" : "bg-gray-200"}`}>
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all ${remOn ? "left-4" : "left-0.5"}`} />
          </span>
        </button>
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function Home() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const dfLocale = DATE_FNS_LOCALE[lang] ?? it;
  const [showAllDrivers, setShowAllDrivers] = useState(false);

  const { data: drivers = [], isLoading: ld, error: err, refetch } = useQuery({
    queryKey: ["driverStandings"], queryFn: getDriverStandings, staleTime: 5 * 60 * 1000,
  });
  const { data: config, isLoading: lc } = useQuery({
    queryKey: ["seasonConfig"], queryFn: getSeasonConfig, staleTime: 10 * 60 * 1000,
  });
  const { data: nextSessions } = useQuery({
    queryKey: ["nextRaceSessions"], queryFn: () => getNextRaceSessions(), staleTime: 60 * 60 * 1000,
  });
  const { data: lastRace } = useQuery({
    queryKey: ["lastRaceResults"], queryFn: () => getLastRaceResults(), staleTime: 60 * 60 * 1000,
  });
  const { data: nextRace } = useQuery({
    queryKey: ["nextRace"], queryFn: () => getNextRace(), staleTime: 5 * 60 * 1000,
  });
  const { data: constructorStandings = [] } = useQuery({
    queryKey: ["constructorStandings"], queryFn: getConstructorStandings, staleTime: 5 * 60 * 1000,
  });
  const { data: upcomingRaces = [] } = useQuery({
    queryKey: ["upcomingRaces"], queryFn: () => getUpcomingRaces(4), staleTime: 60 * 60 * 1000,
  });
  const { data: lastRaceDate } = useQuery({
    queryKey: ["lastRaceDate"], queryFn: getLastRaceDate, staleTime: 60 * 60 * 1000,
  });
  const { data: allRaces = [], error: allRacesErr } = useQuery({
    queryKey: ["allSeasonRaces"], queryFn: () => getAllSeasonRaces(), staleTime: 60 * 60 * 1000,
    retry: 2,
  });
  const [mapOpen, setMapOpen] = useState(false);
  const { fav, toggle: toggleFav } = useFavourite();

  // Tiene allineato il promemoria del pilota del cuore alla gara e al pilota
  // correnti (ri-programma al cambio di pilota, gara o lingua; annulla se tolto).
  useEffect(() => {
    const favD = fav ? (drivers || []).find(d => d.id === fav) : null;
    syncFavReminder(nextRace?.startIso || null, nextRace?.name || null, favD?.driver_name || null, t)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fav, nextRace?.startIso, nextRace?.name, lang, drivers]);

  if (ld || lc) return (
    <div className="min-h-screen bg-gradient-to-b from-gray-100 to-gray-200 pb-4">
      <PageHeader icon={Trophy} title={
        <div className="font-heading font-black text-xl leading-none truncate text-white tracking-wide">GridUP</div>
      } />
      <PageSkeleton />
    </div>
  );

  if (err) return <ErrorScreen onRetry={refetch} />;

  const leader         = drivers[0];
  // Stagione chiusa: tutte le gare in calendario sono state corse.
  const seasonOver = !!config && config.total_races > 0 && config.races_completed > 0 && config.races_remaining === 0;
  const maxAvailable   = calculateMaxAvailablePoints(config);
  const visibleDrivers = showAllDrivers ? drivers : drivers.slice(0, 5);

  // Pilota del cuore: scheda personalizzata + ultimo piazzamento (dall'ultima
  // gara già caricata, senza query extra).
  const favDriver = fav ? drivers.find(d => d.id === fav) : null;
  const favLastRow = favDriver && lastRace?.results
    ? lastRace.results.find(r => r.driverId === favDriver.id)
    : null;
  const favLast = favLastRow
    ? (favLastRow.dnf ? t("dd_dnf") : (favLastRow.pos != null ? `P${favLastRow.pos}` : favLastRow.posText))
    : null;

  // Next race flag iso
  const nextRaceIso = config?.next_race_name ? gpIso(config.next_race_name) : null;

  // Calendar races: use DB data (4 races), fallback to config single race
  const calRaces = upcomingRaces.length > 0
    ? upcomingRaces.slice(0, 4)
    : config?.next_race_name
      ? [{ name: config.next_race_name, date: config.next_race_date, has_sprint: config.next_race_has_sprint }]
      : [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-100 to-gray-200 pb-4">

      <PageHeader
        icon={Trophy}
        title={
          <div className="font-heading font-black text-xl leading-none truncate text-white tracking-wide">
            GridUP
          </div>
        }
        right={
          <>
            <TutorialSection items={["tut_home_1", "tut_home_2", "tut_home_3"]} />
            <a href="/privacy.html"
              aria-label="Privacy Policy"
              title="Privacy Policy"
              className="w-9 h-9 rounded-full bg-white/15 border border-white/25 flex items-center justify-center
                         text-white shrink-0">
              <Info className="w-4 h-4" />
            </a>
          </>
        }
      />

      <div className="px-4 py-5 space-y-4">

        {/* ── FINE STAGIONE: campione + conto alla rovescia alla prossima ── */}
        {seasonOver ? (
          <SeasonWrapCard
            season={config.season}
            champion={drivers[0]}
            runnerUp={drivers[1]}
            constructor={constructorStandings[0]}
            opener={nextRace?.nextSeason ? nextRace : null}
            t={t}
          />
        ) : (
          <>
        {/* ── INTRO + PROSSIMA GARA ── */}
        <div className="app-card p-4">
          <p className="text-xs text-muted-foreground font-body leading-snug mb-3">
            {t("home_tagline")}
          </p>
          {(nextRace?.name || config?.next_race_name) && (
            <div className="flex items-center gap-4 bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
              <div className="flex flex-col items-center gap-1 shrink-0">
                {(() => {
                  // Bandiera del GP corrente/prossimo: prima da nextRace (allineato al
                  // countdown col fuso reale), poi fallback al calendario / nome GP.
                  const src = nextRace
                    ? raceFlagUrl({ country_id: nextRace.country_id, official_name: nextRace.official_name, name: nextRace.name }, "h80")
                    : (calRaces[0] ? raceFlagUrl(calRaces[0], "h80") : (nextRaceIso ? flagUrl(nextRaceIso, "h80") : null));
                  return src
                    ? <img src={src} alt="" className="h-9 w-auto object-cover rounded-md"
                           onError={e => { e.target.style.display = "none"; }} />
                    : <span className="text-xl">🏁</span>;
                })()}
                {nextRace?.city && (
                  <span className="text-[10px] font-heading font-bold uppercase tracking-wide text-muted-foreground leading-none text-center max-w-[68px] truncate">
                    {nextRace.city}
                  </span>
                )}
              </div>
              <div className="flex flex-col items-center gap-0.5 min-w-0">
                <GpCountdown targetDate={nextRace?.startIso || config?.next_race_date} compact />
                <span className="text-[9px] font-body text-muted-foreground uppercase tracking-widest leading-none">
                  {t("countdown_toRace")}
                </span>
              </div>
              {(nextRace?.has_sprint ?? config?.next_race_has_sprint) && (
                <span className="tag bg-amber-100 text-amber-700 shrink-0 ml-auto">Sprint</span>
              )}
            </div>
          )}
        </div>
          </>
        )}

        {/* ── PILOTA DEL CUORE ── */}
        {favDriver && (
          <FavouriteCard
            driver={favDriver}
            leader={leader}
            lastResult={favLast}
            raceIso={nextRace?.startIso || config?.next_race_date}
            gpName={nextRace?.name || config?.next_race_name}
            onOpen={() => navigate(`/driver/${favDriver.id}`)}
            t={t}
          />
        )}

        {/* ── MINIGIOCHI ── */}
        <Link to="/games"
          className="dark-card px-4 py-3.5 flex items-center gap-3 active:scale-[0.99] transition-transform">
          <span className="text-3xl shrink-0">🎮</span>
          <div className="min-w-0 flex-1">
            <p className="font-heading font-black text-sm uppercase tracking-wide flex items-center gap-2">
              {t("games_title")}
              {!playedToday() && <span className="tag bg-primary text-white">{t("games_new")}</span>}
            </p>
            <p className="text-[11px] font-body opacity-70 leading-snug mt-0.5">{t("games_homeDesc")}</p>
          </div>
          <ChevronRight className="w-5 h-5 opacity-60 shrink-0" />
        </Link>

        {/* ── RECAP ULTIMA GARA (podio) ── */}
        <LastRaceRecap data={lastRace} t={t} localeTag={LOCALE_TAG[lang] ?? "it-IT"} />

        {/* ── PROGRAMMA WEEKEND (orari sessioni nel fuso locale) ── */}
        {/* Promemoria gara: campanella per-sessione dentro il programma weekend (solo app nativa) */}
        <SessionSchedule data={nextSessions} t={t} localeTag={LOCALE_TAG[lang] ?? "it-IT"} />

        {/* ── RIMUOVI PUBBLICITÀ (acquisto in-app, solo app nativa) ── */}
        <RemoveAdsCard />

        {/* ── CLASSIFICA PILOTI ── */}
        <div className="app-card overflow-hidden">
          <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-gray-100">
            <div>
              <h2 className="font-heading font-black text-base uppercase tracking-wide">
                {t("home_standings")}
              </h2>
              {lastRaceDate && (
                <p className="text-[10px] text-muted-foreground font-body mt-0.5">
                  {t("home_dataAsOf")} {new Date(lastRaceDate).toLocaleDateString(LOCALE_TAG[lang] || "it-IT", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              )}
            </div>
            <span className="text-xs text-muted-foreground font-body">
              {config?.races_completed ?? 0}/{config?.races_scheduled ?? config?.total_races ?? 0} GP
            </span>
          </div>
          <div className="px-4">
            <AnimatePresence initial={false}>
              {visibleDrivers.map((d, i) => (
                <DriverRow key={d.id} driver={d} leader={leader} index={i}
                  onOpen={() => navigate(`/driver/${d.id}`)}
                  fav={fav === d.id}
                  onToggleFav={(id) => { toggleFav(id); hapticTap(); }} />
              ))}
            </AnimatePresence>
          </div>
          {drivers.length > 5 && (
            <button
              onClick={() => setShowAllDrivers(v => !v)}
              className="w-full flex items-center justify-center gap-1.5 py-3 border-t border-gray-100
                         text-xs font-body font-semibold text-primary hover:bg-gray-50 transition-colors"
            >
              {showAllDrivers
                ? <><ChevronUp className="w-3.5 h-3.5" /> {t("showLess")}</>
                : <><ChevronDown className="w-3.5 h-3.5" /> {t("showAll")} ({drivers.length})</>}
            </button>
          )}
        </div>

        {/* ── SCENARIO ATTUALE ── */}
        {config && !seasonOver && (
          <div className="app-card px-4 py-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-heading font-black text-base uppercase tracking-wide flex items-center gap-1.5">
                {t("home_scenario")}
                <InfoTip>{t("home_scenarioHint")}</InfoTip>
              </h2>
              <Link to="/calculator"
                className="flex items-center gap-1 border border-primary/30 rounded-full
                           px-3 py-1 text-xs text-primary font-body font-semibold">
                ✏ {t("home_edit")}
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { v: config.races_remaining ?? ((config.total_races||0) - (config.races_completed||0)), l: t("home_racesRemaining") },
                { v: maxAvailable,                                           l: t("home_maxAvailable") },
                { v: config.next_race_has_sprint
                    ? MAX_POINTS_RACE + MAX_POINTS_SPRINT
                    : MAX_POINTS_RACE,                                       l: t("home_maxNext") },
              ].map(({ v, l }) => (
                <div key={l}>
                  <p className="font-heading font-black text-3xl leading-none">{v}</p>
                  <p className="text-[9px] text-muted-foreground font-body uppercase
                                tracking-widest mt-1 whitespace-pre-line leading-tight">{l}</p>
                </div>
              ))}
            </div>
          </div>
        )}


        {/* ── PROSSIMI GP — 4 boxes, centered grid ── */}
        {calRaces.length > 0 && (
          <button
            className="app-card overflow-hidden w-full text-left active:scale-[0.99] transition-transform"
            onClick={() => setMapOpen(true)}
          >
            <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-gray-100">
              <h2 className="font-heading font-black text-base uppercase tracking-wide">
                {t("home_nextGps")}
              </h2>
              <span className="text-xs text-primary font-body font-semibold flex items-center gap-1">
                {t("map_tap")} →
              </span>
            </div>

            {/* 4-column grid, equal width, centered */}
            <div className="grid grid-cols-4 gap-2 px-3 py-3">
              {calRaces.map((r, i) => {
                const flagSrc = raceFlagUrl(r, "h40");
                return (
                  <div key={i}
                    className={`flex flex-col items-center rounded-xl border py-3 px-1
                      ${i === 0
                        ? "border-primary/25 bg-primary/4"
                        : "border-gray-100 bg-gray-50"}`}
                  >
                    {/* Flag image */}
                    {flagSrc ? (
                      <img
                        src={flagSrc}
                        alt={r.name}
                        className="h-6 w-auto object-cover rounded-sm mb-2" style={{ boxShadow: "0 0 0 1px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.12)" }}
                        onError={e => { e.target.style.display = "none"; }}
                      />
                    ) : (
                      <span className="text-xl mb-2">🏁</span>
                    )}
                    {/* Date */}
                    {r.date && (
                      <p className={`font-heading font-bold text-[11px] text-center leading-tight
                        ${i === 0 ? "text-primary" : "text-foreground"}`}>
                        {format(new Date(r.date), "d MMM", { locale: dfLocale })}
                      </p>
                    )}
                    {/* City */}
                    {r.city && (
                      <p className="text-[9px] text-muted-foreground font-body text-center leading-tight mt-0.5 truncate max-w-full">
                        {r.city}
                      </p>
                    )}
                    {/* Sprint tag */}
                    {r.has_sprint && (
                      <span className="tag bg-amber-100 text-amber-700 mt-1.5 text-[9px]">
                        Sprint
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </button>
        )}

      </div>

      <SeasonMapModal races={allRaces} error={allRacesErr} open={mapOpen} onClose={() => setMapOpen(false)} />
    </div>
  );
}
