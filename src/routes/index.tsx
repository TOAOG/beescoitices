import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { buildWhatsappUrl, useSiteContent } from "@/lib/site-content";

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
      {
        property: "og:description",
        content: "Brigadeiros, bolos de mel e salgadinhos feitos com carinho.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const c = useSiteContent();
  const wa = buildWhatsappUrl(c.whatsappNumber, c.whatsappMessage);
  const [active, setActive] = useState(0);
  const mainViewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (c.gallery.length === 0) return;
    const id = setInterval(
      () => setActive((i) => (i + 1) % c.gallery.length),
      6500,
    );
    return () => clearInterval(id);
  }, [c.gallery.length]);

  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in-view");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [c.gallery.length]);

  const handleThumbClick = (i: number) => {
    setActive(i);
    mainViewRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <FlyingBee image={c.beeImage} intervalSec={c.beeIntervalSec} />
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <a href="#top" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-secondary text-2xl">
              🐝
            </span>
            <span className="text-xl font-extrabold tracking-tight">
              {c.brand}
            </span>
          </a>
          <nav className="hidden gap-6 text-sm font-medium md:flex">
            <a href="#galeria" className="hover:text-accent">Galeria</a>
            <a href="#sobre" className="hover:text-accent">Quem somos</a>
            <a href="#contato" className="hover:text-accent">Contato</a>
          </nav>
          <Button asChild variant="default" size="sm">
            <a href={wa} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section
        id="top"
        className="relative overflow-hidden border-b border-border"
        style={{ background: "var(--gradient-honey)" }}
      >
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, oklch(0.18 0.02 80 / 0.15) 0 8px, transparent 9px), radial-gradient(circle at 70% 60%, oklch(0.18 0.02 80 / 0.1) 0 6px, transparent 7px)",
            backgroundSize: "60px 60px",
          }}
        />
        <div className="container relative mx-auto grid gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div className="flex flex-col justify-center reveal in-view">
            <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-secondary px-4 py-1 text-xs font-semibold uppercase tracking-wider text-secondary-foreground">
              🍪 Um mundo de delícias te espera!
            </span>
            <h1 className="text-4xl font-extrabold leading-tight text-secondary md:text-6xl">
              {c.heroTitle}
            </h1>
            <p className="mt-5 max-w-xl text-lg text-secondary/80">
              {c.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  {c.heroCta}
                </a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#galeria">Ver cardápio</a>
              </Button>
            </div>
          </div>
          <div className="relative reveal in-view" style={{ animationDelay: "0.2s" }}>
            {c.heroImage && (
              <div
                className="overflow-hidden rounded-3xl border-4 border-secondary"
                style={{ boxShadow: "var(--shadow-honey)" }}
              >
                <img
                  src={c.heroImage}
                  alt={c.heroTitle}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section id="galeria" className="container mx-auto px-4 py-20">
        <div className="mb-10 text-center reveal">
          <h2 className="text-3xl font-extrabold md:text-4xl">Nossa Colmeia de Sabores</h2>
          <p className="mt-2 text-muted-foreground">
            Uma seleção das nossas delícias mais pedidas.
          </p>
        </div>

        {c.gallery.length > 0 && (
          <div className="grid gap-6 md:grid-cols-[2fr,3fr] reveal">
            <div
              ref={mainViewRef}
              className="relative aspect-square overflow-hidden rounded-3xl border-4 border-secondary"
              style={{ boxShadow: "var(--shadow-honey)" }}
            >
              {c.gallery.map((g, i) => (
                <img
                  key={g.id}
                  src={g.src}
                  alt={g.caption}
                  loading="lazy"
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                    i === active ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))}
              <div className="absolute bottom-0 left-0 right-0 bg-secondary/90 px-4 py-3 text-secondary-foreground">
                <p className="text-lg font-bold">{c.gallery[active]?.caption}</p>
                {c.gallery[active]?.description && (
                  <p className="mt-1 text-sm text-secondary-foreground/80">
                    {c.gallery[active]?.description}
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3">
              {c.gallery.map((g, i) => (
                <button
                  key={g.id}
                  onClick={() => handleThumbClick(i)}
                  className={`group relative aspect-square overflow-hidden rounded-2xl border-2 transition ${
                    i === active
                      ? "border-accent ring-4 ring-accent/40"
                      : "border-border hover:border-accent"
                  }`}
                >
                  <img
                    src={g.src}
                    alt={g.caption}
                    loading="lazy"
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* About */}
      <section
        id="sobre"
        className="border-y border-border"
        style={{ background: "var(--hive)" }}
      >
        <div className="container mx-auto grid gap-10 px-4 py-20 md:grid-cols-2 md:items-center reveal">
          <div className="flex items-center justify-center">
            {c.aboutImage ? (
              <img
                src={c.aboutImage}
                alt={c.aboutTitle}
                className="max-h-80 w-auto object-contain"
              />
            ) : (
              <div className="grid h-64 w-64 place-items-center rounded-3xl border-2 border-dashed border-primary/40 text-primary/60">
                Adicione um PNG no admin
              </div>
            )}
          </div>
          <div className="text-secondary-foreground">
            <h2 className="text-3xl font-extrabold text-primary md:text-4xl">
              {c.aboutTitle}
            </h2>
            <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-primary/90">
              {c.aboutText}
            </p>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contato" className="container mx-auto px-4 py-20">
        <div className="mx-auto max-w-2xl rounded-3xl border-4 border-secondary bg-card p-8 text-center md:p-12 reveal"
          style={{ boxShadow: "var(--shadow-honey)" }}
        >
          <h2 className="text-3xl font-extrabold md:text-4xl">{c.contactTitle}</h2>
          <p className="mt-3 text-muted-foreground">{c.contactText}</p>
          <Button
            asChild
            size="lg"
            className="mt-8 h-14 px-8 text-lg font-bold"
          >
            <a href={wa} target="_blank" rel="noopener noreferrer">
              💬 Chamar no WhatsApp
            </a>
          </Button>
          <p className="mt-4 text-sm text-muted-foreground">
            {c.whatsappNumber}
          </p>
        </div>
      </section>

      <footer className="border-t border-border bg-secondary py-8 text-center text-secondary-foreground">
        <p className="text-sm">
          © {new Date().getFullYear()} {c.brand}, idealizado por{" "}
          <a
            href="https://melpoletini.lovable.app"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline hover:text-accent"
          >
            Mel Thayanne Poletini de Paula
          </a>
          !
        </p>
        <p className="mt-1 text-sm">
          Desenvolvido com ❤ e 🍯 por{" "}
          <a
            href="https://toaogigio.lovable.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline hover:text-accent"
          >
            Giovanni Oliveira
          </a>
        </p>
      </footer>
    </div>
  );
}

type Burst = { id: number; x: number; y: number; emoji: string };

function FlyingBee({ image, intervalSec }: { image: string; intervalSec: number }) {
  const [flying, setFlying] = useState(true);
  const [pos, setPos] = useState({ x: -80, y: 100 });
  const [rot, setRot] = useState(0);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    let waypoints: { x: number; y: number }[] = [];
    let segIdx = 0;
    let segStart = 0;
    let segDur = 0;
    const speed = 0.12; // px per ms

    const startFlight = () => {
      const w = window.innerWidth;
      const h = Math.min(window.innerHeight, 800);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const startX = dir === 1 ? -80 : w + 80;
      const endX = dir === 1 ? w + 80 : -80;
      const pts = [{ x: startX, y: 80 + Math.random() * (h - 200) }];
      const steps = 4 + Math.floor(Math.random() * 3);
      for (let i = 1; i < steps; i++) {
        pts.push({
          x: startX + ((endX - startX) * i) / steps + (Math.random() - 0.5) * 120,
          y: 60 + Math.random() * (h - 180),
        });
      }
      pts.push({ x: endX, y: 80 + Math.random() * (h - 200) });
      waypoints = pts;
      segIdx = 0;
      segStart = performance.now();
      const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      segDur = d / speed;
      setPos(pts[0]);
      setFlying(true);
    };

    const tick = (t: number) => {
      if (cancelled) return;
      if (!waypoints.length) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const a = waypoints[segIdx];
      const b = waypoints[segIdx + 1];
      if (!b) {
        setFlying(false);
        waypoints = [];
        setTimeout(startFlight, intervalSec * 1000);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const p = Math.min(1, (t - segStart) / segDur);
      const x = a.x + (b.x - a.x) * p;
      const y = a.y + (b.y - a.y) * p;
      setPos({ x, y });
      const angle = Math.atan2(b.y - a.y, b.x - a.x) * (180 / Math.PI);
      setRot(angle + 90);
      if (p >= 1) {
        segIdx++;
        segStart = t;
        const next = waypoints[segIdx + 1];
        if (next) {
          const d = Math.hypot(next.x - b.x, next.y - b.y);
          segDur = d / speed;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    startFlight();
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [intervalSec]);

  const handleClick = () => {
    const emojis = ["❤️", "💛", "🍯", "💖", "🐝"];
    const newBursts: Burst[] = Array.from({ length: 7 }, (_, i) => ({
      id: Date.now() + i,
      x: pos.x + (Math.random() - 0.5) * 40,
      y: pos.y + (Math.random() - 0.5) * 40,
      emoji: emojis[Math.floor(Math.random() * emojis.length)],
    }));
    setBursts((b) => [...b, ...newBursts]);
    setTimeout(() => {
      setBursts((b) => b.filter((x) => !newBursts.find((n) => n.id === x.id)));
    }, 1500);
  };

  if (!image) return null;

  return (
    <>
      {flying && (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Abelhinha"
          className="fixed z-[100] cursor-pointer border-0 bg-transparent p-0"
          style={{
            left: 0,
            top: 0,
            transform: `translate(${pos.x}px, ${pos.y}px) rotate(${rot}deg)`,
            transition: "transform 80ms linear",
          }}
        >
          <img src={image} alt="" className="h-12 w-12 select-none md:h-16 md:w-16" draggable={false} />
        </button>
      )}
      {bursts.map((b) => (
        <span
          key={b.id}
          className="pointer-events-none fixed z-[101] text-2xl bee-burst"
          style={{ left: b.x, top: b.y }}
        >
          {b.emoji}
        </span>
      ))}
    </>
  );
}
