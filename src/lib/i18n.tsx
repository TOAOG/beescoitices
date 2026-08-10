import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { translateTexts } from "./translate.functions";

export type Lang = "pt" | "en";

const CACHE_KEY = "beescoitices:i18n:en:v1";
const LANG_KEY = "beescoitices:lang";

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (text: string) => string;
  translating: boolean;
};

const I18nContext = createContext<Ctx>({
  lang: "pt",
  setLang: () => {},
  t: (s) => s,
  translating: false,
});

export function useI18n() {
  return useContext(I18nContext);
}

/** Translate any string (hardcoded or admin-provided) on the fly. */
export function useT() {
  return useI18n().t;
}

function loadCache(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("pt");
  const [dict, setDict] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState(false);
  const pending = useRef<Set<string>>(new Set());
  const requested = useRef<Set<string>>(new Set());
  const flushTimer = useRef<number | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "pt") setLangState(saved);
    setDict(loadCache());
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  const flush = useCallback(async () => {
    const texts = Array.from(pending.current);
    pending.current.clear();
    if (texts.length === 0) return;
    setTranslating(true);
    try {
      // Chunk so huge pages don't blow the model context.
      for (let i = 0; i < texts.length; i += 40) {
        const chunk = texts.slice(i, i + 40);
        const res = await translateTexts({ data: { texts: chunk, target: "en" } });
        const next: Record<string, string> = {};
        chunk.forEach((src, idx) => {
          next[src] = res.translations[idx] ?? src;
        });
        setDict((d) => {
          const merged = { ...d, ...next };
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(merged));
          } catch {
            /* quota — keep in memory only */
          }
          return merged;
        });
      }
    } catch (e) {
      console.warn("translation failed", e);
      texts.forEach((t) => requested.current.delete(t));
    } finally {
      setTranslating(false);
    }
  }, []);

  const queue = useCallback(
    (text: string) => {
      if (requested.current.has(text)) return;
      requested.current.add(text);
      pending.current.add(text);
      if (flushTimer.current) window.clearTimeout(flushTimer.current);
      flushTimer.current = window.setTimeout(() => void flush(), 120);
    },
    [flush],
  );

  const t = useCallback(
    (text: string) => {
      if (lang === "pt" || !text || !text.trim()) return text;
      if (text.startsWith("data:") || /^https?:\/\//.test(text)) return text;
      const hit = dict[text];
      if (hit) return hit;
      if (typeof window !== "undefined") queue(text);
      return text;
    },
    [lang, dict, queue],
  );

  const value = useMemo(
    () => ({ lang, setLang, t, translating }),
    [lang, setLang, t, translating],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
