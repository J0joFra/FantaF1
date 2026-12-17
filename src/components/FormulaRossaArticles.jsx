import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import DOMPurify from "dompurify";
import { ArrowLeft, Clock, ChevronRight, ExternalLink, PenLine } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useBackHandler } from "@/lib/backStack";
import { useBannerSpace } from "@/lib/useBannerSpace";
import { getFormulaRossaArticles, getFormulaRossaArticle } from "@/lib/supabaseData";

/* ─── GLI ARTICOLI DI FORMULA ROSSA, DENTRO L'APP ─────────────────────────────
   Le altre news aprono il sito della fonte; questi si leggono qui. Il testo è
   HTML generato da un modello a partire da notizie esterne: prima di metterlo
   nella pagina passa da DOMPurify, che toglie script, stili e attributi
   pericolosi. I link si aprono fuori dall'app. */

const SITE = "https://formula-rossa.it/news/";
const DATE_LOCALE = { it: "it-IT", fr: "fr-FR", es: "es-ES", de: "de-DE", en: "en-GB" };
// Le modalità del bot (RACE_WEEKEND_MODES in F1bot/f1_aggregator.py), più il digest.
const TYPE_KEY = { preview: "fr_type_preview", qualifiche: "fr_type_quali", "pre-gara": "fr_type_prerace", "post-gara": "fr_type_postrace", recap: "fr_type_recap", digest: "fr_type_digest" };

function readMinutes(html) {
  const words = (html || "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

function clean(html) {
  const out = DOMPurify.sanitize(html || "", {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "script", "iframe", "form", "input"],
    FORBID_ATTR: ["style", "onerror", "onclick"],
  });
  // Ogni link fuori dall'app, senza dare alla pagina aperta accesso a questa.
  const box = document.createElement("div");
  box.innerHTML = out;
  box.querySelectorAll("a[href]").forEach(a => { a.target = "_blank"; a.rel = "noopener noreferrer"; });
  return box.innerHTML;
}

function Reader({ slug, onClose }) {
  const { t, lang } = useI18n();
  useBackHandler(true, onClose);
  useBannerSpace("fr-article", true);
  const { data: art, isLoading, error } = useQuery({
    queryKey: ["frArticle", slug],
    queryFn: () => getFormulaRossaArticle(slug),
    staleTime: 60 * 60 * 1000,
  });
  const html = useMemo(() => clean(art?.html_content), [art?.html_content]);
  const date = art?.published_at
    ? new Date(art.published_at).toLocaleDateString(DATE_LOCALE[lang] || "it-IT", { day: "numeric", month: "long", year: "numeric" })
    : "";

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[200] bg-background app-column overflow-y-auto"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <div className="sticky top-0 z-10 bg-gradient-to-r from-[#E8002D] to-[#C20028] text-white px-3 py-2.5 flex items-center gap-2 shadow-md">
        <button onClick={onClose} aria-label={t("fr_back")}
          className="w-9 h-9 rounded-full bg-white/15 border border-white/25 flex items-center justify-center active:scale-95 transition-transform">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-heading font-black text-sm uppercase tracking-wide truncate">Formula Rossa</span>
      </div>

      <article className="px-5 py-5 pb-16 max-w-2xl mx-auto">
        {isLoading && (
          <div className="space-y-3 animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-11/12" /><div className="h-6 bg-gray-200 rounded w-3/4" />
            <div className="h-3 bg-gray-100 rounded w-1/3 mt-4" />
            {[...Array(6)].map((_, i) => <div key={i} className="h-3 bg-gray-100 rounded w-full" />)}
          </div>
        )}
        {error && <p className="text-sm text-muted-foreground">{t("news_unavailable")}</p>}
        {art && (
          <>
            {TYPE_KEY[art.type] && (
              <span className="tag bg-primary/10 text-primary">{t(TYPE_KEY[art.type])}</span>
            )}
            <h1 className="font-heading font-black text-2xl leading-tight mt-2">{art.title}</h1>
            <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-2 flex-wrap">
              <span>{art.author || "Redazione Formula Rossa"}</span>
              {date && <span>· {date}</span>}
              <span className="inline-flex items-center gap-1">· <Clock className="w-3 h-3" /> {t("fr_minutes", { n: readMinutes(art.html_content) })}</span>
            </p>
            {lang !== "it" && <p className="text-[11px] text-muted-foreground mt-1 italic">{t("fr_italianOnly")}</p>}
            {art.excerpt && <p className="text-sm font-body font-semibold leading-relaxed mt-4">{art.excerpt}</p>}
            <div className="article-body mt-4" dangerouslySetInnerHTML={{ __html: html }} />
            <a href={SITE + encodeURIComponent(art.slug)} target="_blank" rel="noopener noreferrer"
              className="mt-8 flex items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-semibold border border-border text-primary">
              {t("fr_openSite")} <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </>
        )}
      </article>
    </motion.div>
  );
}

export default function FormulaRossaArticles() {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(null);
  const { data: list = [] } = useQuery({
    queryKey: ["frArticles"], queryFn: () => getFormulaRossaArticles(20), staleTime: 15 * 60 * 1000,
  });
  if (!list.length) return null;
  const fmt = (iso) => iso ? new Date(iso).toLocaleDateString(DATE_LOCALE[lang] || "it-IT", { day: "2-digit", month: "short" }) : "";

  return (
    <section className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <PenLine className="w-4 h-4 text-primary" />
        <h2 className="font-heading font-black text-sm uppercase tracking-wide">{t("fr_title")}</h2>
        <span className="text-[10px] text-muted-foreground ml-auto">{t("fr_inApp")}</span>
      </div>
      <div className="flex gap-3 overflow-x-auto scroll-snap-x pb-1 -mx-4 px-4">
        {list.map((a, i) => (
          <motion.button key={a.slug} onClick={() => setOpen(a.slug)}
            initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
            className="snap-start shrink-0 w-64 text-left rounded-2xl p-4 text-white shadow-md active:scale-[0.98] transition-transform flex flex-col"
            style={{ background: "linear-gradient(150deg, #E8002D 0%, #9e0020 100%)" }}>
            <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.18em] opacity-85">
              {TYPE_KEY[a.type] ? t(TYPE_KEY[a.type]) : t("fr_type_digest")}
              <span className="ml-auto font-semibold tracking-wider">{fmt(a.published_at)}</span>
            </div>
            <p className="font-heading font-black text-base leading-snug mt-2 line-clamp-3">{a.title}</p>
            {a.excerpt && <p className="text-[11px] opacity-85 leading-snug mt-1.5 line-clamp-3">{a.excerpt}</p>}
            <span className="mt-auto pt-3 inline-flex items-center gap-1 text-[11px] font-semibold">
              {t("fr_read")} <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </motion.button>
        ))}
      </div>
      <AnimatePresence>
        {open && <Reader slug={open} onClose={() => setOpen(null)} />}
      </AnimatePresence>
    </section>
  );
}
