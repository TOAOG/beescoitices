import { useEffect, useMemo, useRef, useState } from "react";
import { useSiteContent } from "@/lib/site-content";
import beeSilhouetteAsset from "@/assets/bee-silhouette.png.asset.json";

const INTRO_KEY = "beescoitices:intro:seen";

type Phase = "loading" | "blank" | "bee" | "expand" | "stripes" | "pollen" | "done";

export function CinematicIntro() {
  const c = useSiteContent();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [progress, setProgress] = useState(0);
  const [loaderOut, setLoaderOut] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const startedRef = useRef(false);

  // Decide whether to show intro (first visit / cache cleared).
  useEffect(() => {
    try {
      const seen = sessionStorage.getItem(INTRO_KEY);
      if (seen) {
        setEnabled(false);
        return;
      }
    } catch { /* ignore */ }
    setEnabled(true);
    // Lock scroll while intro is playing.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  // Collect asset URLs to preload.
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

  // Preload assets + fonts, then start intro sequence.
  useEffect(() => {
    if (enabled !== true || startedRef.current) return;
    startedRef.current = true;

    let cancelled = false;
    const total = Math.max(1, assets.length + 1);
    let done = 0;
    const bump = () => {
      done++;
      if (!cancelled) setProgress(Math.min(100, Math.round((done / total) * 100)));
    };

    const loadImg = (src: string) =>
      new Promise<void>((resolve) => {
        if (!src) return resolve();
        const img = new Image();
        img.onload = img.onerror = () => resolve();
        img.src = src;
      });

    const fontsReady =
      typeof document !== "undefined" && "fonts" in document
        ? (document as Document & { fonts: { ready: Promise<unknown> } }).fonts.ready.then(() => {})
        : Promise.resolve();

    const started = performance.now();
    Promise.all([
      ...assets.map((s) => loadImg(s).then(bump)),
      fontsReady.then(bump),
    ]).then(async () => {
      // Ensure at least 900ms of loader so it feels intentional.
      const elapsed = performance.now() - started;
      if (elapsed < 900) await new Promise((r) => setTimeout(r, 900 - elapsed));
      if (cancelled) return;
      setProgress(100);
      setLoaderOut(true);
      setTimeout(() => !cancelled && runSequence(), 650);
    });

    const runSequence = () => {
      setPhase("blank");
      // BEE! pop in
      setTimeout(() => !cancelled && setPhase("bee"), 250);
      // Expand to BEESCOITICES!
      setTimeout(() => !cancelled && setPhase("expand"), 1600);
      // Stripes
      setTimeout(() => !cancelled && setPhase("stripes"), 2700);
      // Pollen dissolve
      setTimeout(() => !cancelled && setPhase("pollen"), 4000);
      // Fade out and unmount
      setTimeout(() => {
        if (cancelled) return;
        setFadeOut(true);
      }, 4500);
      setTimeout(() => {
        if (cancelled) return;
        try { sessionStorage.setItem(INTRO_KEY, "1"); } catch { /* ignore */ }
        setEnabled(false);
        document.body.style.overflow = "";
      }, 5400);
    };

    return () => { cancelled = true; };
  }, [enabled, assets]);

  if (enabled !== true) return null;

  const beeSrc = c.beeImage || beeSilhouetteAsset.url;

  return (
    <div className={`intro-root ${fadeOut ? "intro-fade-out" : ""}`} aria-hidden>
      {phase === "loading" && (
        <div className={`intro-loader ${loaderOut ? "intro-loader-out" : ""}`}>
          <div className="intro-loader-logo">
            <span className="bee">Bee</span>
            <span className="rest">scoitices</span>
            <div className="intro-loader-orbit">
              <img src={beeSrc} alt="" />
            </div>
          </div>
          <div className="intro-loader-bar"><i style={{ width: `${progress}%` }} /></div>
          <div className="intro-loader-pct">{progress}%</div>
        </div>
      )}

      {phase !== "loading" && (
        <div className="intro-stage">
          {/* Stripes appear at "stripes" phase */}
          <div className={`intro-stripes ${phase === "stripes" || phase === "pollen" ? "on" : ""}`}>
            <span /><span /><span /><span /><span />
          </div>

          {/* Word */}
          <div className="intro-word-wrap">
            <span className={`intro-word ${phase === "expand" || phase === "stripes" || phase === "pollen" ? "expand" : ""}`}>
              BEE
              <span className="hidden-tail">SCOITICES</span>
              !
            </span>
          </div>

          {/* Mascot bee flies in with the BEE! text, lands on the B */}
          <img
            src={beeSrc}
            alt=""
            className={`intro-bee ${phase === "bee" || phase === "expand" || phase === "stripes" ? "fly-in" : ""} ${phase === "expand" || phase === "stripes" ? "landed" : ""}`}
          />

          {/* Pollen dissolve */}
          {phase === "pollen" && (
            <div className="intro-pollen">
              {Array.from({ length: 60 }).map((_, i) => {
                const angle = (i / 60) * Math.PI * 2 + Math.random();
                const dist = 400 + Math.random() * 500;
                const dx = Math.cos(angle) * dist;
                const dy = Math.sin(angle) * dist;
                const left = 40 + Math.random() * 20;
                const top = 40 + Math.random() * 20;
                const delay = Math.random() * 400;
                return (
                  <i
                    key={i}
                    style={{
                      left: `${left}%`,
                      top: `${top}%`,
                      animationDelay: `${delay}ms`,
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      ...({ "--dx": `${dx}px`, "--dy": `${dy}px` } as any),
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}