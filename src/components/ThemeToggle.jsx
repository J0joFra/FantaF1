import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { setNativeChromeTheme } from "@/lib/native";

function getInitial() {
  if (typeof window === "undefined") return false;
  try {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return true; // scuro di default (stile Campanile); il chiaro resta a un tocco
  } catch {
    return false;
  }
}

export default function ThemeToggle() {
  const { t } = useI18n();
  const [dark, setDark] = useState(getInitial);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    setNativeChromeTheme(dark);
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch { /* ignore */ }
  }, [dark]);

  return (
    <button
      onClick={() => setDark(d => !d)}
      title={dark ? t("theme_light") : t("theme_dark")}
      aria-label={t("change_theme")}
      className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-muted-foreground border border-gray-200 active:scale-95 transition-transform"
    >
      {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
