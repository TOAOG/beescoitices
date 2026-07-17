import { useEffect, useMemo, useRef, useState } from "react";
import { useSiteContent } from "@/lib/site-content";
import beeSilhouetteAsset from "@/assets/bee-silhouette.png.asset.json";

const INTRO_KEY = "beescoitices:intro:seen";

type Phase = "loading" | "bee" | "expand" | "stripes" | "pollen";

// Precompute pollen particles once (stable, no per-frame work).
const POLLEN = Array.from({ length: 48 }).map((_, i) => {
  const angle = (i / 48) * Math.PI * 2 + Math.random();
  const dist = 380 + Math.random() * 460;
  return {
    dx: Math.cos(angle) * dist,
    dy: Math.sin(angle) * dist,
    left: 40 + Math.random() * 20,
    top: 40 + Math.random() * 20,
    delay: Math.random() * 350,
  };
});

export function CinematicIntro() {
  const c = useSiteContent();
  // Default to visible so the FIRST paint is the yellow loader — no FOUC.
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState<Phase>("loading");
  const [progress, setProgress] = useState(0);
  const [loaderOut, setLoaderOut] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const timers = useRef<number[]>([]);

  const beeSrc = c.beeImage || beeSilhouetteAsset.url;

  // Assets to preload (stable list captured once per content change).
  const assets = useMemo(() => {
    const list = new Set<string>();
    if (c.heroImage) list.add(c.heroImage);
    if (c.aboutImage) list.add(c.aboutImage);
    if (c.beeImage) list.add(c.beeImage);
    c.gallery.forEach((g) => g.src && list.add(g.src));
    c.carousel.forEach((s) => s && list.add(s));
    list.add(beeSilhouetteAsset.url);
    return Array.from(list);
  }, [c]);

  useEffect(() => {
    // If already played this session, skip immediately.
    let seen = false;
    try { seen = !!sessionStorage.getItem(INTRO_KEY); } catch { /* ignore */ }
    if (seen) {
      setVisible(false);
      return;
    }

    let cancelled = false;
    const push = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => { if (!cancelled) fn(); }, ms);
      timers.current.push(id);
    };

    // Lock scroll while intro plays.
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Preload assets with a hard cap so we NEVER get stuck.
    const HARD_CAP_MS = 4000;
    const PER_IMG_MS = 2500;
    const started = performance.now();

    const loadImg = (src: string) =>
      new Promise<void>((resolve) => {
        if (!src) return resolve();
        const img = new Image();
        let settled = false;
        const done = () => { if (!settled) { settled = true; resolve(); } };
        const to = window.setTimeout(() => {
          if (!settled) console.warn("[intro] asset timeout:", src);
          done();
        }, PER_IMG_MS);
        timers.current.push(to);
        img.onload = img.onerror = () => { window.clearTimeout(to); done(); };
        img.src = src;
      });

    const fontsReady: Promise<void> =
      typeof document !== "undefined" && "fonts" in document
        ? (document as Document & { fonts: { ready: Promise<unknown> } })
            .fonts.ready.then(() => {}, () => {})
        : Promise.resolve();

    // Smooth progress driven by rAF — no setState spam per asset.
    let raf = 0;
    let allDone = false;
    const tick = () => {
      if (cancelled) return;
      const elapsed = performance.now() - started;
      // Target = min of (elapsed ratio vs cap, actual load state).
      const timeRatio = Math.min(1, elapsed / HARD_CAP_MS);
      const target = allDone ? 1 : Math.min(0.92, timeRatio);
      setProgress((p) => {
        const next = p + (target * 100 - p) * 0.15;
        return next > 99.5 ? 100 : next;
      });
      if (!allDone || (allDone && elapsed < HARD_CAP_MS + 2000)) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);

    const loadAll = Promise.all([
      ...assets.map(loadImg),
      fontsReady,
    ]).then(() => { allDone = true; });

    const cap = new Promise<void>((resolve) => {
      const id = window.setTimeout(() => { allDone = true; resolve(); }, HARD_CAP_MS);
      timers.current.push(id);
    });

    Promise.race([loadAll, cap]).then(() => {
      if (cancelled) return;
      setProgress(100);
      // Short pause so 100% is visible, then fade loader out and start sequence.
      push(() => setLoaderOut(true), 220);
      push(() => {
        setPhase("bee");
        push(() => setPhase("expand"), 1350);
        push(() => setPhase("stripes"), 2450);
        push(() => setPhase("pollen"), 3650);
        push(() => setFadeOut(true), 4150);
        push(() => {
          try { sessionStorage.setItem(INTRO_KEY, "1"); } catch { /* ignore */ }
          document.body.style.overflow = prevOverflow;
          setVisible(false);
        }, 5000);
      }, 700);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
      document.body.style.overflow = prevOverflow;
    };
    // Run once on mount; assets are captured for the initial run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  return (
    <div className={`intro-root ${fadeOut ? "intro-fade-out" : ""}`} aria-hidden>
      {phase === "loading" && (
        <div className={`intro-loader ${loaderOut ? "intro-loader-out" : ""}`}>
          <div className="intro-loader-bar"><i style={{ width: `${progress}%` }} /></div>
          <div className="intro-loader-pct">{Math.round(progress)}%</div>
        </div>
      )}

      {phase !== "loading" && (
        <div className="intro-stage">
          <div className={`intro-stripes ${phase === "stripes" || phase === "pollen" ? "on" : ""}`}>
            <span /><span /><span /><span /><span />
          </div>

          <div className="intro-word-wrap">
            <span className={`intro-word ${phase === "expand" || phase === "stripes" || phase === "pollen" ? "expand" : ""}`}>
              BEE
              <span className="hidden-tail">SCOITICES</span>
              !
            </span>
          </div>

          <img
            src={beeSrc}
            alt=""
            className={`intro-bee ${phase === "bee" || phase === "expand" || phase === "stripes" ? "fly-in" : ""} ${phase === "expand" || phase === "stripes" ? "landed" : ""}`}
          />

          {phase === "pollen" && (
            <div className="intro-pollen">
              {POLLEN.map((p, i) => (
                <i
                  key={i}
                  style={{
                    left: `${p.left}%`,
                    top: `${p.top}%`,
                    animationDelay: `${p.delay}ms`,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    ...({ "--dx": `${p.dx}px`, "--dy": `${p.dy}px` } as any),
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}