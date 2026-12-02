import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const COLUMNS = 5;

// One column of the F1 start gantry: two stacked red lights
function LightColumn({ lit }) {
  const glow = lit
    ? "0 0 14px 3px rgba(232,0,45,0.75), inset 0 0 6px rgba(255,120,120,0.6)"
    : "inset 0 2px 4px rgba(0,0,0,0.6)";
  const bg = lit ? "#ff1a3c" : "#2a0a0f";
  return (
    <div className="flex flex-col gap-2.5">
      {[0, 1].map(i => (
        <motion.div
          key={i}
          className="rounded-full"
          style={{ width: 26, height: 26, background: bg, boxShadow: glow }}
          initial={false}
          animate={{ background: bg, boxShadow: glow }}
          transition={{ duration: 0.12 }}
        />
      ))}
    </div>
  );
}

function StartGantry({ litCount, lightsOut }) {
  return (
    <div
      className="flex items-center gap-3.5 px-5 py-4 rounded-2xl"
      style={{
        background: "linear-gradient(180deg,#1a1a22,#0e0e14)",
        boxShadow: "0 12px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      {Array.from({ length: COLUMNS }).map((_, i) => (
        <LightColumn key={i} lit={!lightsOut && i < litCount} />
      ))}
    </div>
  );
}

export default function SplashScreen({ onDone }) {
  const [litCount, setLitCount] = useState(0);
  const [lightsOut, setLightsOut] = useState(false);

  useEffect(() => {
    /* Breve: è un saluto, non un'attesa. Le cinque luci si accendono in meno
       di un secondo, si spengono e si entra. Intanto la Panoramica sotto sta
       già caricando i dati. Prima durava 4,4 secondi a ogni apertura, con un
       secondo logo dopo le luci, e l'app sembrava lenta. */
    const timers = [];
    [120, 260, 400, 540, 680].forEach((ms, i) => {
      timers.push(setTimeout(() => setLitCount(i + 1), ms));
    });
    timers.push(setTimeout(() => setLightsOut(true), 1000));
    timers.push(setTimeout(onDone, 1350));
    return () => timers.forEach(clearTimeout);
  }, [onDone]);

  return (
    <AnimatePresence>
      <motion.div
        key="splash"
        initial={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-[9999] app-column overflow-hidden flex items-center justify-center"
        style={{ background: "linear-gradient(180deg, #E8002D 0%, #B80024 100%)" }}
      >
        {/* subtle track-line accents in the background */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.05]"
             style={{ backgroundImage: "repeating-linear-gradient(180deg, #fff 0 1px, transparent 1px 46px)" }} />

        <motion.div
          key="lights"
          className="flex flex-col items-center gap-6"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.4 }}
        >
          <StartGantry litCount={litCount} lightsOut={lightsOut} />
          <motion.p
            className="font-body font-semibold text-[12px] tracking-[0.3em] uppercase"
            style={{
              color: "#ffffff",
              textShadow: "0 1px 8px rgba(0,0,0,0.35)",
            }}
            animate={{ opacity: lightsOut ? [0.7, 1, 0.7] : [0.75, 1, 0.75] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          >
            {lightsOut ? "Lights out" : "GridUp"}
          </motion.p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
