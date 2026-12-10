import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { buildWhatsappUrl, useSiteContent } from "@/lib/site-content";
import Lenis from "lenis";
import { CinematicIntro } from "@/components/CinematicIntro";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { Languages, Loader2 } from "lucide-react";
import { House } from "@/components/house/House";
import { setScroller } from "@/lib/scroll";

function useHiveCols() {
  const [cols, setCols] = useState(4);
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      setCols(w >= 1024 ? 4 : w >= 640 ? 3 : 2);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return cols;
}

type HiveItem = { id: string; src: string; caption: string };
function HiveGallery({
  items,
  active,
  onSelect,
}: {
  items: HiveItem[];
  active: number;
  onSelect: (i: number) => void;
}) {
  const cols = useHiveCols();
  const rows: { item: HiveItem; index: number }[][] = [];
  // Alternate row capacity so the honeycomb interlocks: full row, then
  // a shifted row with one less cell that sits in the valleys.
  let i = 0;
  let r = 0;
  while (i < items.length) {
    const cap = r % 2 === 0 ? cols : Math.max(1, cols - 1);
    rows.push(items.slice(i, i + cap).map((item, k) => ({ item, index: i + k })));
    i += cap;
    r++;
  }
  return (
    <div className="hive pb-16">
      {rows.map((row, rIdx) => {
        return (
          <div key={rIdx} className="hive-row">
            {row.map(({ item, index }) => (
              <button
                key={item.id}
                onClick={() => onSelect(index)}
                aria-label={item.caption}
                className={`hive-cell hex-clip group relative overflow-hidden transition ${
                  index === active ? "ring-4 ring-accent" : "hover:opacity-90"
                }`}
                style={{ background: "var(--hive)" }}
              >
                <img
                  src={item.src}
                  alt={item.caption}
                  loading="lazy"
                  className="h-full w-full object-cover transition group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function WhatsappIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
      <path d="M19.11 17.205c-.372 0-1.088 1.39-1.518 1.39a.63.63 0 0 1-.315-.1c-.802-.402-1.504-.817-2.163-1.447-.545-.516-1.146-1.29-1.46-1.963a.426.426 0 0 1-.073-.215c0-.33.99-.945.99-1.49 0-.143-.73-2.09-.832-2.335-.143-.372-.214-.487-.6-.487-.187 0-.36-.043-.53-.043-.302 0-.53.115-.746.315-.688.645-1.032 1.318-1.06 2.264v.114c-.015.99.472 1.977 1.017 2.78 1.23 1.82 2.606 3.41 4.554 4.34.616.287 2.035.888 2.72.888.817 0 2.542-.515 2.542-1.834 0-.688-.16-1.16-.833-1.203-.24-.014-.487-.087-.72-.087zM16.005 6.166C10.526 6.166 6.055 10.638 6.055 16.13c0 1.834.502 3.638 1.462 5.185L6 26.32l5.18-1.475a9.895 9.895 0 0 0 4.825 1.234c5.478 0 9.94-4.474 9.94-9.95 0-5.478-4.462-9.963-9.94-9.963zm0 18.204a8.13 8.13 0 0 1-4.24-1.176l-.298-.187-3.079.876.87-2.977-.2-.316a8.123 8.123 0 0 1-1.276-4.4c0-4.516 3.706-8.208 8.223-8.208 4.516 0 8.208 3.692 8.208 8.208 0 4.517-3.692 8.18-8.208 8.18z"/>
    </svg>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Beescoitices — Doces & Salgados artesanais 🐝" },
      {
        name: "description",
        content:
          "Beescoitices: doces, salgados e bolos artesanais com tema de abelhinhas. Faça seu pedido pelo WhatsApp.",
      },
      { property: "og:title", content: "Beescoitices — Doces & Salgados artesanais" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: "Brigadeiros, bolos de mel e salgadinhos feitos com carinho.",
      },
    ],
  }),
  component: IndexRoute,
});

function IndexRoute() {
  return (
    <I18nProvider>
      <Index />
    </I18nProvider>
  );
}


/** Discreet corner controls: reading progress thread + language switch. */
function HouseCorner({ progressRef }: { progressRef: RefObject<HTMLDivElement | null> }) {
  const { lang, setLang, translating } = useI18n();
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-ink/10">
        <div ref={progressRef} className="h-full w-full origin-left bg-primary will-change-transform" style={{ transform: "scaleX(0)" }} />
      </div>
      <button
        type="button"
        onClick={() => setLang(lang === "pt" ? "en" : "pt")}
        aria-label={lang === "pt" ? "Switch to English" : "Mudar para português"}
        className="corner-chip fixed right-4 top-4 z-50 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold"
      >
        {translating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
        {lang === "pt" ? "EN" : "PT"}
      </button>
    </>
  );
}

function Index() {
  const c = useSiteContent();
  const { t } = useI18n();
  const wa = buildWhatsappUrl(c.whatsappNumber, c.whatsappMessage);
  const [active, setActive] = useState(0);
  const progressRef = useRef<HTMLDivElement>(null);
  const mainViewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    setScroller(lenis);
    const paint = () => {
      const h = document.documentElement;
      const total = h.scrollHeight - h.clientHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, h.scrollTop / total)) : 0;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${p})`;
      }
    };
    let raf = 0;
    const tick = (t: number) => {
      lenis.raf(t);
      paint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    paint();
    return () => {
      cancelAnimationFrame(raf);
      setScroller(null);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    if (c.gallery.length === 0) return;
    const id = setInterval(
      () => setActive((i) => (i + 1) % c.gallery.length),
      6500,
    );
    return () => clearInterval(id);
  }, [c.gallery.length]);

  useEffect(() => {
    const els = document.querySelectorAll(
      ".reveal, .reveal-left, .reveal-right, .reveal-zoom, .reveal-blur",
    );
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in-view");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [c.gallery.length]);

  const handleThumbClick = (i: number) => {
    setActive(i);
    mainViewRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <CinematicIntro />
      {/* Global honeycomb texture */}
      <div
        aria-hidden
        className="hex-texture pointer-events-none fixed inset-0 z-0 opacity-[0.12]"
      />
      <div className="relative z-10">
      <HouseCorner progressRef={progressRef} />

      <House
        c={c}
        t={t}
        wa={wa}
        whatsappIcon={(cls) => <WhatsappIcon className={cls} />}
        renderCarousel={(imgs) => <DraggableCarousel images={imgs} />}
      />

      <footer id="rodape" className="relative border-t border-border bg-secondary pt-14 pb-10 text-secondary-foreground">
        <div className="container mx-auto grid gap-10 px-4 sm:grid-cols-2 md:grid-cols-3">
          <div>
            <p className="text-2xl font-extrabold">
              <span className="text-primary">Bee</span>scoitices
            </p>
            <p className="mt-3 max-w-xs text-sm text-secondary-foreground/70">
              {t("Doces e salgados artesanais, feitos com carinho de casa de vó.")}
            </p>
          </div>

          <nav aria-label={t("Navegação do rodapé")}>
            <h3 className="text-sm font-bold uppercase tracking-widest text-primary">
              {t("Navegue")}
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              {[
                { href: "#top", label: "Início" },
                { href: "#galeria", label: "Cardápio" },
                { href: "#sobre", label: "Quem somos?" },
                { href: "#delicias", label: "Mais delícias" },
                { href: "#contato", label: "Contato" },
              ].map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="text-secondary-foreground/80 hover:text-primary">
                    {t(l.label)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-primary">
              {t("Fale com a gente")}
            </h3>
            <Button
              asChild
              size="lg"
              className="mt-4 h-12 gap-2 rounded-full px-6 font-bold"
            >
              <a href={wa} target="_blank" rel="noopener noreferrer">
                <WhatsappIcon className="h-5 w-5" />
                {t("WhatsApp")}
              </a>
            </Button>
          </div>
        </div>

        <div className="container mx-auto mt-12 border-t border-secondary-foreground/15 px-4 pt-6 text-center">
          <p className="text-sm">
            © {new Date().getFullYear()} {c.brand}, {t("idealizado por")}{" "}
            <a
              href="https://melpoletini.lovable.app"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline hover:text-primary"
            >
              Mel Thayanne Poletini de Paula
            </a>
            !
          </p>
          <p className="mt-1 text-sm">
            {t("Desenvolvido com ❤ e 🍯 por")}{" "}
            <a
              href="https://toaogigio.lovable.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline hover:text-primary"
            >
              Giovanni Oliveira
            </a>
          </p>
        </div>
      </footer>
      </div>
    </div>
  );
}

function DraggableCarousel({ images }: { images: string[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const pausedRef = useRef(false);
  const draggingRef = useRef(false);
  const dragStartX = useRef(0);
  const dragStartY = useRef(0);
  const axisRef = useRef<"none" | "x" | "y">("none");
  const velocityRef = useRef(0);
  const lastMoveX = useRef(0);
  const lastMoveT = useRef(0);
  const dragStartOffset = useRef(0);
  const movedRef = useRef(0);
  const widthRef = useRef(0);
  const [zoomed, setZoomed] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const zoomTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);

  // Loop the images so drag/scroll is seamless
  const loop = [...images, ...images, ...images];

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const speed = 30; // px/sec

    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      // width of one full copy of images
      widthRef.current = track.scrollWidth / 3;
      offsetRef.current = widthRef.current; // start in middle copy
    };
    measure();
    window.addEventListener("resize", measure);

    const tick = (t: number) => {
      const dt = (t - last) / 1000;
      last = t;
      if (!pausedRef.current && !draggingRef.current && widthRef.current > 0) {
        // inércia após soltar o dedo
        if (Math.abs(velocityRef.current) > 2) {
          offsetRef.current -= velocityRef.current * dt;
          velocityRef.current *= Math.pow(0.0025, dt);
        } else {
          velocityRef.current = 0;
          offsetRef.current += speed * dt;
        }
      }
      // wrap to keep offset within [0, width*2]
      if (widthRef.current > 0) {
        while (offsetRef.current >= widthRef.current * 2) offsetRef.current -= widthRef.current;
        while (offsetRef.current < 0) offsetRef.current += widthRef.current;
      }
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${-offsetRef.current}px,0,0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
    };
  }, [images.length]);

  const onPointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    axisRef.current = e.pointerType === "touch" ? "none" : "x";
    dragStartX.current = e.clientX;
    dragStartY.current = e.clientY;
    dragStartOffset.current = offsetRef.current;
    movedRef.current = 0;
    velocityRef.current = 0;
    lastMoveX.current = e.clientX;
    lastMoveT.current = performance.now();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - dragStartX.current;
    const dy = e.clientY - dragStartY.current;

    // No touch, decide o eixo: se o gesto for vertical, deixa a página rolar
    if (axisRef.current === "none") {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        axisRef.current = "y";
        draggingRef.current = false;
        return;
      }
      axisRef.current = "x";
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
    }

    movedRef.current = Math.max(movedRef.current, Math.abs(dx));
    offsetRef.current = dragStartOffset.current - dx;

    const now = performance.now();
    const elapsed = now - lastMoveT.current;
    if (elapsed > 8) {
      velocityRef.current = ((e.clientX - lastMoveX.current) / elapsed) * 1000;
      lastMoveX.current = e.clientX;
      lastMoveT.current = now;
    }
  };
  const endDrag = (e: React.PointerEvent) => {
    const wasDragging = draggingRef.current;
    draggingRef.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    if (!wasDragging) {
      axisRef.current = "none";
      return;
    }
    const isTouch = e.pointerType === "touch";
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-src]");
    if (movedRef.current <= (isTouch ? 12 : 8) && target?.dataset.src) {
      velocityRef.current = 0;
      openZoom(target.dataset.src, isTouch);
    } else {
      velocityRef.current = Math.max(-2500, Math.min(2500, velocityRef.current));
    }
    axisRef.current = "none";
  };

  const openZoom = (src: string, isTouch = false) => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setClosing(false);
    setZoomed(src);
    pausedRef.current = true;
    if (zoomTimer.current) window.clearTimeout(zoomTimer.current);
    // No mobile a imagem fica aberta até o usuário fechar; no desktop fecha sozinha.
    if (!isTouch) zoomTimer.current = window.setTimeout(closeZoom, 3000);
  };


  function closeZoom() {
    if (zoomTimer.current) window.clearTimeout(zoomTimer.current);
    setClosing(true);
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setZoomed(null);
      setClosing(false);
      pausedRef.current = false;
    }, 320);
  }

  useEffect(() => {
    return () => {
      if (zoomTimer.current) window.clearTimeout(zoomTimer.current);
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, []);

  return (
    <>
      <div
        className="relative cursor-grab overflow-hidden select-none active:cursor-grabbing"
        style={{ touchAction: "pan-y" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <div ref={trackRef} className="flex w-max gap-6 will-change-transform">
          {loop.map((src, i) => (
            <button
              type="button"
              key={i}
              data-src={src}
              className="ornate-frame h-64 w-64 shrink-0 overflow-hidden md:h-80 md:w-80"
              style={{ boxShadow: "var(--shadow-honey)" }}
            >
              <img
                src={src}
                alt=""
                className="h-full w-full object-cover pointer-events-none"
                loading="lazy"
                draggable={false}
              />
            </button>
          ))}
        </div>
      </div>
      {zoomed &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className={`fixed inset-0 z-[9998] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-8 ${
              closing ? "zoom-overlay-out" : "zoom-overlay-in"
            }`}
            style={{ touchAction: "none" }}
            onClick={closeZoom}
          >
            <button
              type="button"
              aria-label="Fechar imagem"
              onClick={(ev) => {
                ev.stopPropagation();
                closeZoom();
              }}
              className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 border-secondary bg-primary text-xl font-bold text-secondary shadow-lg"
            >
              ×
            </button>
            <img
              src={zoomed}
              alt=""
              className={`max-h-[82svh] w-auto max-w-[94vw] rounded-2xl border-4 border-secondary object-contain sm:max-h-[90vh] sm:rounded-3xl ${
                closing ? "zoom-img-out" : "zoom-img-in"
              }`}
              style={{ boxShadow: "var(--shadow-honey)" }}
              onClick={(ev) => ev.stopPropagation()}
            />
          </div>,
          document.body,
        )}

    </>
  );
}
