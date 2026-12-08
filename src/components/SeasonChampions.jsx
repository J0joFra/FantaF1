import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Trophy, Crown, Medal, Flag, Timer, ChevronDown } from "lucide-react";
import GpCountdown from "@/components/GpCountdown";
import { useI18n } from "@/lib/i18n";
import { retireReason } from "@/lib/retireReasons";
import { getTeamColor } from "@/lib/f1Utils";
import { flagUrl, raceFlagUrl } from "@/lib/flagUtils";
import {
  getDriverStandings, getDriverSeasonStats, getConstructorStandings,
  getConstructorSeasonStats, getNextRace, getDriverSeasonResults,
} from "@/lib/supabaseData";

/* ─── LA PAGINA DEI CAMPIONI ──────────────────────────────────────────────────
   A campionato finito Scenari non ha più niente da calcolare: nessun rivale da
   battere, nessun punto ancora in palio. La pagina diventa la targa della
   stagione: il campione del mondo, il campione costruttori, il podio del
   Mondiale, la classifica finale e il conto alla rovescia alla prossima. */

const GOLD = "#f5c542";

function NatFlag({ iso, className = "h-3 w-auto rounded-[2px]" }) {
  if (!iso) return null;
  return <img src={flagUrl(iso, "h20")} alt="" className={`${className} shrink-0`}
              style={{ boxShadow: "0 0 0 1px rgba(0,0,0,0.12)" }}
              onError={e => { e.target.style.display = "none"; }} />;
}

// Colore della casella di un piazzamento: podio oro/argento/bronzo, punti
// verde, fuori dai punti grigio, ritiro/squalifica rosso.
function resultStyle(res) {
  if (!res) return { bg: "bg-gray-100", fg: "text-gray-400" };
  if (res.status) return { bg: "bg-red-50", fg: "text-red-600" };
  if (res.pos === 1) return { bg: "bg-amber-100", fg: "text-amber-700" };
  if (res.pos === 2) return { bg: "bg-slate-200", fg: "text-slate-700" };
  if (res.pos === 3) return { bg: "bg-orange-100", fg: "text-orange-700" };
  if (res.pos <= 10) return { bg: "bg-emerald-50", fg: "text-emerald-700" };
  return { bg: "bg-gray-50", fg: "text-gray-600" };
}

const STATUS_KEY = { DNF: "res_dnf", DNS: "res_dns", DSQ: "res_dsq", NC: "res_nc", DNQ: "res_dnq", DNPQ: "res_dnq", EX: "res_dsq" };

// Tutti i piazzamenti della stagione di un pilota, gara per gara.
function DriverResults({ driverId, season, t, lang }) {
  const { data: rows, isLoading } = useQuery({
    queryKey: ["driverSeasonResults", driverId, season],
    queryFn: () => getDriverSeasonResults(driverId, season),
    staleTime: 30 * 60 * 1000,
  });
  if (isLoading) return <p className="px-4 pb-3 text-[11px] text-muted-foreground">{t("loading")}</p>;
  if (!rows?.length) return null;
  const ran = rows.filter(r => r.result);
  const finished = ran.filter(r => !r.result.status).length;
  const out = ran.length - finished;
  return (
    <div className="px-3 pb-3">
      <div className="grid grid-cols-2 gap-1.5">
        {rows.map(r => {
          const res = r.result;
          const sty = resultStyle(res);
          const label = !res ? t("res_absent")
            : res.status ? t(STATUS_KEY[res.status] || "res_dnf")
            : `P${res.pos}`;
          const flag = raceFlagUrl({ country_id: r.country_id, name: r.name || r.official_name }, "h20");
          return (
            <div key={r.raceId} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${sty.bg}`}>
              <span className="text-[9px] font-heading font-black text-muted-foreground w-5 shrink-0">R{r.round}</span>
              {flag
                ? <img src={flag} alt="" className="h-3 w-auto rounded-[2px] shrink-0" onError={e => { e.target.style.display = "none"; }} />
                : <span className="text-[10px]">🏁</span>}
              <span className="text-[10px] truncate flex-1 min-w-0">{r.name}</span>
              <span className={`text-[11px] font-heading font-black shrink-0 ${sty.fg}`}
                    title={res?.reason ? retireReason(res.reason, lang) : undefined}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
      {/* motivi dei ritiri, sotto la griglia: nelle caselle non ci stanno */}
      {ran.some(r => r.result.reason) && (
        <div className="mt-2 space-y-0.5">
          {ran.filter(r => r.result.reason).map(r => (
            <p key={r.raceId} className="text-[10px] text-muted-foreground">
              <span className="font-semibold">R{r.round} {r.name}</span> · {r.result.status ? t(STATUS_KEY[r.result.status] || "res_dnf") : `P${r.result.pos}`}: {retireReason(r.result.reason, lang)}
            </p>
          ))}
        </div>
      )}
      <p className="mt-2 text-[10px] text-muted-foreground">
        {t("res_summary", { ran: ran.length, finished, out })}
      </p>
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div className="text-center">
      <p className="font-heading font-black text-2xl leading-none">{value}</p>
      <p className="text-[9px] uppercase tracking-widest opacity-70 mt-1">{label}</p>
    </div>
  );
}

export default function SeasonChampions({ season }) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(null);       // pilota con i piazzamenti aperti
  const [showAll, setShowAll] = useState(false);
  // Dal podio: apre i piazzamenti e scende alla riga del pilota in classifica.
  const openFromPodium = (id) => {
    setOpen(id);
    setTimeout(() => document.getElementById(`drv-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  };
  const { data: drivers = [] } = useQuery({ queryKey: ["driverStandings"], queryFn: getDriverStandings, staleTime: 5 * 60 * 1000 });
  const { data: stats = {} } = useQuery({ queryKey: ["driverSeasonStats", season], queryFn: () => getDriverSeasonStats(season), staleTime: 30 * 60 * 1000 });
  const { data: teams = [] } = useQuery({ queryKey: ["constructorStandings"], queryFn: getConstructorStandings, staleTime: 5 * 60 * 1000 });
  const { data: teamStats = {} } = useQuery({ queryKey: ["constructorSeasonStats", season], queryFn: () => getConstructorSeasonStats(season), staleTime: 30 * 60 * 1000 });
  const { data: opener } = useQuery({ queryKey: ["nextRace"], queryFn: getNextRace, staleTime: 5 * 60 * 1000 });

  const champ = drivers[0];
  if (!champ) return null;
  const second = drivers[1];
  const s = stats[champ.id] || {};
  const color = getTeamColor(champ.team);
  const team = teams[0];
  const ts = team ? (teamStats[team.id] || {}) : {};
  const next = opener?.nextSeason ? opener : null;
  const nextYear = next?.year ?? (season ? season + 1 : null);
  const nextFlag = next?.flag_iso ? flagUrl(next.flag_iso, "h80") : null;

  return (
    <div className="space-y-4">
      {/* ── Targa del campione del mondo ── */}
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="relative rounded-3xl p-[2px] shadow-xl"
        style={{ background: `linear-gradient(135deg, ${GOLD}, #8a6a12 40%, ${GOLD} 60%, #b8901e)` }}
      >
        <div className="relative rounded-[22px] overflow-hidden text-white px-5 pt-6 pb-5"
             style={{ background: "radial-gradient(120% 90% at 50% 0%, #2a2a36 0%, #121219 70%)" }}>
          <div className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full blur-3xl opacity-30" style={{ background: GOLD }} />
          <div className="relative text-center">
            <Trophy className="w-12 h-12 mx-auto" style={{ color: GOLD }} />
            <p className="mt-2 text-[11px] font-heading font-black uppercase tracking-[0.3em]" style={{ color: GOLD }}>
              {t("champ_title", { year: season })}
            </p>
            <p className="relative mt-3 font-heading font-black text-3xl leading-tight">{champ.driver_name}</p>
            <p className="relative mt-1 text-sm opacity-80 flex items-center justify-center gap-2">
              {champ.nationality_iso && (
                <img src={flagUrl(champ.nationality_iso, "h20")} alt="" className="h-3.5 w-auto rounded-sm" />
              )}
              <span className="w-2 h-2 rounded-full" style={{ background: color }} />
              {champ.team}
              {champ.permanent_number != null && <span className="opacity-70">· #{champ.permanent_number}</span>}
            </p>
            {second && (
              <p className="relative mt-2 text-xs opacity-75">
                {t("champ_margin", { pts: Math.round(champ.points), gap: Math.round(champ.points - second.points), name: second.driver_name })}
              </p>
            )}
          </div>
          <div className="relative grid grid-cols-4 gap-2 mt-5 pt-4 border-t border-white/10">
            <Stat value={Math.round(champ.points)} label={t("st_points")} />
            <Stat value={s.wins ?? "–"} label={t("st_wins")} />
            <Stat value={s.podiums ?? "–"} label={t("st_podiums")} />
            <Stat value={s.poles ?? "–"} label={t("champ_poles")} />
          </div>
          {champ.career?.titles > 1 && (
            <p className="relative text-center text-[11px] mt-3 opacity-70">
              <Crown className="w-3 h-3 inline mr-1 -mt-0.5" style={{ color: GOLD }} />
              {t("champ_titleN", { n: champ.career.titles })}
            </p>
          )}
        </div>
      </motion.div>

      {/* ── Campione costruttori ── */}
      {team && (
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="app-card p-4 flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
               style={{ background: `${getTeamColor(team.team_name)}22` }}>
            <Trophy className="w-6 h-6" style={{ color: getTeamColor(team.team_name) }} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-heading font-black uppercase tracking-widest text-muted-foreground">
              {t("champ_constructorsYear", { year: season })}
            </p>
            <p className="font-heading font-black text-xl leading-tight truncate">{team.team_name}</p>
            <p className="text-xs text-muted-foreground">
              {Math.round(team.points)} {t("pts")}
              {ts.wins != null && ` · ${ts.wins} ${t("st_wins").toLowerCase()}`}
              {ts.podiums != null && ` · ${ts.podiums} ${t("st_podiums").toLowerCase()}`}
            </p>
          </div>
        </motion.div>
      )}

      {/* ── Podio del Mondiale ── */}
      {drivers.length >= 3 && (
        <div className="app-card p-4">
          <p className="font-heading font-black text-sm uppercase tracking-wide mb-4 flex items-center gap-2">
            <Medal className="w-4 h-4 text-primary" /> {t("champ_podium")}
          </p>
          <div className="grid grid-cols-3 items-end gap-2 text-center">
            {[drivers[1], drivers[0], drivers[2]].map((d, i) => {
              const place = [2, 1, 3][i];
              const h = { 1: "h-24", 2: "h-16", 3: "h-12" }[place];
              const medal = { 1: "🥇", 2: "🥈", 3: "🥉" }[place];
              return (
                <button key={d.id} onClick={() => openFromPodium(d.id)} className="active:scale-[0.98] transition-transform">
                  <p className="text-xl">{medal}</p>
                  <p className="font-heading font-black text-xs leading-tight truncate flex items-center justify-center gap-1">
                    <NatFlag iso={d.nationality_iso} />{d.driver_name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{Math.round(d.points)} {t("pts")}</p>
                  <div className={`${h} mt-1 rounded-t-lg`} style={{ background: getTeamColor(d.team), opacity: place === 1 ? 1 : 0.75 }} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Classifica finale: tocca un pilota per i piazzamenti ── */}
      <div className="app-card overflow-hidden" id="final-standings">
        <div className="px-4 pt-4 pb-2">
          <p className="font-heading font-black text-sm uppercase tracking-wide flex items-center gap-2">
            <Flag className="w-4 h-4 text-primary" /> {t("champ_finalStandings")}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">{t("res_tapHint")}</p>
        </div>
        <div className="divide-y divide-gray-100">
          {(showAll ? drivers : drivers.slice(0, 10)).map((d, i) => {
            const isOpen = open === d.id;
            return (
              <div key={d.id} id={`drv-${d.id}`} className="scroll-mt-20">
                <button onClick={() => setOpen(isOpen ? null : d.id)}
                  className="w-full flex items-center gap-3 px-4 py-2 text-left active:bg-gray-50">
                  <span className="w-5 text-center font-heading font-black text-xs text-muted-foreground">{i + 1}</span>
                  <span className="w-1 h-6 rounded-full shrink-0" style={{ background: getTeamColor(d.team) }} />
                  <NatFlag iso={d.nationality_iso} className="h-3.5 w-auto rounded-[2px]" />
                  <div className="min-w-0 flex-1">
                    <p className="font-heading font-bold text-sm truncate">{d.driver_name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{d.team}</p>
                  </div>
                  <span className="text-[10px] text-muted-foreground">{(stats[d.id]?.wins ?? 0)}🏆</span>
                  <span className="font-heading font-black text-sm w-10 text-right">{Math.round(d.points)}</span>
                  <ChevronDown className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && <DriverResults driverId={d.id} season={season} t={t} lang={lang} />}
              </div>
            );
          })}
        </div>
        {drivers.length > 10 && (
          <button onClick={() => setShowAll(v => !v)}
            className="w-full py-3 border-t border-gray-100 text-xs font-semibold text-primary">
            {showAll ? t("showLess") : `${t("showAll")} (${drivers.length})`}
          </button>
        )}
      </div>

      {/* ── Prossima stagione ── */}
      <div className="dark-card p-4">
        <p className="text-[10px] font-heading font-black uppercase tracking-widest opacity-70 flex items-center gap-1.5">
          <Timer className="w-3.5 h-3.5" /> {t("champ_nextSeason", { year: nextYear })}
        </p>
        {next ? (
          <div className="flex items-center gap-3 mt-2">
            {nextFlag && <img src={nextFlag} alt="" className="h-8 w-auto rounded-md shrink-0" />}
            <div className="min-w-0">
              <GpCountdown targetDate={next.startIso} compact />
              <p className="text-[10px] opacity-70 mt-0.5 truncate">
                {t("champ_toFirstRace")} · {next.name}{next.city ? ` · ${next.city}` : ""}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs opacity-75 mt-1.5">{t("champ_calendarSoon", { year: nextYear })}</p>
        )}
      </div>
    </div>
  );
}
