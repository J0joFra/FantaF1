import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Trophy, Crown, Medal, Flag, Timer } from "lucide-react";
import GpCountdown from "@/components/GpCountdown";
import { useI18n } from "@/lib/i18n";
import { getTeamColor } from "@/lib/f1Utils";
import { flagUrl } from "@/lib/flagUtils";
import {
  getDriverStandings, getDriverSeasonStats, getConstructorStandings,
  getConstructorSeasonStats, getNextRace,
} from "@/lib/supabaseData";

/* ─── LA PAGINA DEI CAMPIONI ──────────────────────────────────────────────────
   A campionato finito Scenari non ha più niente da calcolare: nessun rivale da
   battere, nessun punto ancora in palio. La pagina diventa la targa della
   stagione: il campione del mondo, il campione costruttori, il podio del
   Mondiale, la classifica finale e il conto alla rovescia alla prossima. */

const GOLD = "#f5c542";

function Stat({ value, label }) {
  return (
    <div className="text-center">
      <p className="font-heading font-black text-2xl leading-none">{value}</p>
      <p className="text-[9px] uppercase tracking-widest opacity-70 mt-1">{label}</p>
    </div>
  );
}

export default function SeasonChampions({ season }) {
  const { t } = useI18n();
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
                <div key={d.id}>
                  <p className="text-xl">{medal}</p>
                  <p className="font-heading font-black text-xs leading-tight truncate">{d.driver_name}</p>
                  <p className="text-[10px] text-muted-foreground">{Math.round(d.points)} {t("pts")}</p>
                  <div className={`${h} mt-1 rounded-t-lg`} style={{ background: getTeamColor(d.team), opacity: place === 1 ? 1 : 0.75 }} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Classifica finale ── */}
      <div className="app-card overflow-hidden">
        <p className="font-heading font-black text-sm uppercase tracking-wide px-4 pt-4 pb-2 flex items-center gap-2">
          <Flag className="w-4 h-4 text-primary" /> {t("champ_finalStandings")}
        </p>
        <div className="divide-y divide-gray-100">
          {drivers.slice(0, 10).map((d, i) => (
            <div key={d.id} className="flex items-center gap-3 px-4 py-2">
              <span className="w-5 text-center font-heading font-black text-xs text-muted-foreground">{i + 1}</span>
              <span className="w-1 h-6 rounded-full" style={{ background: getTeamColor(d.team) }} />
              <div className="min-w-0 flex-1">
                <p className="font-heading font-bold text-sm truncate">{d.driver_name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{d.team}</p>
              </div>
              <span className="text-[10px] text-muted-foreground">{(stats[d.id]?.wins ?? 0)}🏆</span>
              <span className="font-heading font-black text-sm w-12 text-right">{Math.round(d.points)}</span>
            </div>
          ))}
        </div>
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
