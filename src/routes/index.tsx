import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { buildWhatsappUrl, useSiteContent } from "@/lib/site-content";
import Lenis from "lenis";
import beeSilhouetteAsset from "@/assets/bee-silhouette.png.asset.json";
import { CinematicIntro } from "@/components/CinematicIntro";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { Menu, X, Languages, Loader2 } from "lucide-react";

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

const NAV_SECTIONS = [
  { id: "galeria", label: "Cardápio" },
  { id: "sobre", label: "Quem somos" },
  { id: "delicias", label: "Mais delícias" },
  { id: "contato", label: "Contato" },
];

function useActiveSection(ids: string[]) {
  const [activeId, setActiveId] = useState<string>("");
  useEffect(() => {
    const onScroll = () => {
      const probe = window.innerHeight * 0.35;
      let current = "";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probe && rect.bottom > probe) current = id;
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids.join(",")]);
  return activeId;
}

function SiteHeader({
  brand,
  wa,
  progressRef,
  hasCarousel,
}: {
  brand: string;
  wa: string;
  progressRef: RefObject<HTMLDivElement | null>;
  hasCarousel: boolean;
}) {
  const { t, lang, setLang, translating } = useI18n();
  const [open, setOpen] = useState(false);
  const links = NAV_SECTIONS.filter((s) => s.id !== "delicias" || hasCarousel);
  const active = useActiveSection(links.map((l) => l.id));

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background/90 backdrop-blur">
      <div className="container mx-auto grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 lg:flex lg:justify-between">
        <a href="#top" className="flex min-w-0 items-center gap-2" onClick={() => setOpen(false)}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary text-2xl">
            🐝
          </span>
          <span className="truncate text-lg font-extrabold tracking-tight sm:text-xl">
            {brand}
          </span>
        </a>

        <nav className="hidden items-center gap-6 text-sm font-medium lg:flex">
          {links.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              className={`relative shrink-0 py-1 transition-colors ${
                active === l.id ? "text-accent" : "hover:text-accent"
              }`}
            >
              {t(l.label)}
              <span
                className={`absolute -bottom-0.5 left-0 h-0.5 rounded-full bg-accent transition-all duration-300 ${
                  active === l.id ? "w-full opacity-100" : "w-0 opacity-0"
                }`}
              />
            </a>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 gap-1.5"
            onClick={() => setLang(lang === "pt" ? "en" : "pt")}
            aria-label="Trocar idioma / Switch language"
          >
            {translating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Languages className="h-4 w-4" />
            )}
            {lang === "pt" ? "EN" : "PT"}
          </Button>
          <Button asChild size="sm" className="hidden shrink-0 gap-2 lg:inline-flex">
            <a href={wa} target="_blank" rel="noopener noreferrer">
              <WhatsappIcon className="h-4 w-4" />
              WhatsApp
            </a>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0 px-2 lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Fechar menu" : "Abrir menu"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={`overflow-hidden border-t border-border bg-background/95 backdrop-blur transition-[max-height,opacity] duration-300 lg:hidden ${
          open ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <nav className="container mx-auto flex flex-col gap-1 px-4 py-3 text-sm font-medium">
          {links.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              onClick={() => setOpen(false)}
              className={`rounded-lg px-3 py-2 transition-colors ${
                active === l.id
                  ? "bg-primary/20 text-accent"
                  : "hover:bg-muted"
              }`}
            >
              {t(l.label)}
            </a>
          ))}
          <Button asChild size="sm" className="mt-2 gap-2">
            <a href={wa} target="_blank" rel="noopener noreferrer">
              <WhatsappIcon className="h-4 w-4" />
              WhatsApp
            </a>
          </Button>
        </nav>
      </div>

      <div
        ref={progressRef}
        className="absolute bottom-0 left-0 h-1 w-full origin-left bg-accent will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />
    </header>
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
      <div className="relative z-10 pt-16">
      <FlyingBee image={c.beeImage} intervalSec={c.beeIntervalSec} />
      {/* Header */}
      <SiteHeader
        brand={c.brand}
        wa={wa}
        progressRef={progressRef}
        hasCarousel={c.carousel.length > 0}
      />

      {/* Hero */}
      <section
        id="top"
        className="relative scroll-mt-16 overflow-hidden border-b-4 border-secondary"
        style={{ background: "var(--gradient-honey)" }}
      >
        <div aria-hidden className="hex-texture pointer-events-none absolute inset-0 opacity-30" />
        <div className="container relative mx-auto flex min-h-[88vh] flex-col items-center justify-center px-4 py-20 text-center sm:py-32 md:py-56">
          <div className="reveal in-view flex flex-col items-center">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border-2 border-secondary/60 bg-secondary px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-wider text-secondary-foreground shadow-[var(--shadow-honey)] sm:text-xs">
              {t("🍪 Um mundo de delícias te espera!")}
            </span>
            {c.heroImage && (
              <div
                className="ornate-circle ornate-circle--plain mb-10 h-40 w-40 border-4 border-secondary sm:h-56 sm:w-56 md:h-72 md:w-72"
              >
                <img
                  src={c.heroImage}
                  alt={c.heroTitle}
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
            )}
            <h1 className="relative mx-auto max-w-[95vw] whitespace-nowrap text-4xl font-extrabold leading-[1] tracking-tight sm:text-6xl md:text-8xl lg:text-9xl">
              <span
                className="relative inline-block align-baseline text-primary"
                style={{ textShadow: "0 4px 0 var(--hive)", verticalAlign: "baseline" }}
              >
                <img
                  src={beeSilhouetteAsset.url}
                  alt=""
                  aria-hidden
                  className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[380%] w-auto max-w-none -translate-x-1/2 -translate-y-1/2 opacity-70"
                />
                <span className="relative">Bee</span>
              </span>
              <span className="align-baseline text-secondary" style={{ verticalAlign: "baseline" }}>scoitices</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base text-secondary/80 sm:text-lg md:text-xl">
              {t(c.heroSubtitle)}
            </p>
            <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
              <Button asChild size="lg" variant="secondary" className="gap-2">
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  <WhatsappIcon />
                  {t(c.heroCta)}
                </a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#galeria">{t("Ver cardápio")}</a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section
        id="galeria"
        className="section-fade-top gingham container mx-auto scroll-mt-20 rounded-[2rem] px-4 py-24 sm:py-40 md:py-[22rem] reveal-blur"
      >
        <div className="mb-12 text-center reveal sm:mb-20">
          <h2 className="text-2xl font-extrabold sm:text-3xl md:text-4xl">{t(c.galleryTitle)}</h2>
          <p className="mt-2 text-muted-foreground">{t(c.gallerySubtitle)}</p>
          <div aria-hidden className="stitch-divider mt-6" />
        </div>

        {c.gallery.length > 0 && (
          <div className="grid gap-8 md:grid-cols-[2fr,3fr] reveal">
            <div
              ref={mainViewRef}
              className="ornate-frame relative aspect-square self-start overflow-hidden"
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
                <p className="text-lg font-bold">{t(c.gallery[active]?.caption ?? "")}</p>
                {c.gallery[active]?.description && (
                  <p className="mt-1 text-sm text-secondary-foreground/80">
                    {t(c.gallery[active]?.description ?? "")}
                  </p>
                )}
              </div>
            </div>
            <HiveGallery
              items={c.gallery}
              active={active}
              onSelect={handleThumbClick}
            />
          </div>
        )}
      </section>

      {/* About */}
      <section
        id="sobre"
        className="relative scroll-mt-20 overflow-hidden border-y border-border reveal-zoom"
        style={{ background: "var(--hive)" }}
      >
        <div aria-hidden className="hex-texture pointer-events-none absolute inset-0 opacity-[0.08]" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(60% 55% at 15% 20%, color-mix(in oklab, var(--plum) 45%, transparent), transparent 70%), radial-gradient(55% 50% at 85% 80%, color-mix(in oklab, var(--honey) 35%, transparent), transparent 70%)",
          }}
        />
        <div className="container relative mx-auto grid gap-10 px-4 py-24 sm:py-40 md:grid-cols-2 md:items-center md:py-[22rem]">
          <div className="reveal-left flex items-center justify-center">
            {c.aboutImage ? (
              <img
                src={c.aboutImage}
                alt={c.aboutTitle}
                className="max-h-64 w-auto object-contain sm:max-h-80"
              />
            ) : (
              <div className="grid h-48 w-48 place-items-center rounded-3xl border-2 border-dashed border-primary/40 text-center text-primary/60 sm:h-64 sm:w-64">
                {t("Adicione um PNG no admin")}
              </div>
            )}
          </div>
          <div className="reveal-right text-secondary-foreground">
            <h2 className="text-2xl font-extrabold text-primary sm:text-3xl md:text-4xl">
              {t(c.aboutTitle)}
            </h2>
            <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-primary/90 sm:text-lg">
              {t(c.aboutText)}
            </p>
          </div>
        </div>
      </section>

      {/* Carousel */}
      {c.carousel.length > 0 && (
        <section
          id="delicias"
          className="section-fade-top scroll-mt-20 border-b border-border py-24 sm:py-40 md:py-[20rem] reveal-blur"
        >
          <div className="mb-12 text-center reveal sm:mb-16">
            <h2 className="text-2xl font-extrabold sm:text-3xl md:text-4xl">{t(c.carouselTitle)}</h2>
            <p className="mt-2 text-muted-foreground">{t(c.carouselSubtitle)}</p>
          <div aria-hidden className="stitch-divider mt-6" />
          </div>
          <DraggableCarousel images={c.carousel} />
        </section>
      )}

      {/* Contact — seção independente */}
      <section
        id="contato"
        className="section-fade-top relative scroll-mt-20 overflow-hidden border-y border-border py-28 sm:py-40 md:py-56 reveal-zoom"
        style={{ background: "var(--gradient-honey)" }}
      >
        <div aria-hidden className="hex-texture pointer-events-none absolute inset-0 opacity-40" />
        <div className="container relative mx-auto max-w-4xl px-4 text-center">
          <p className="reveal inline-flex items-center gap-2 rounded-full border border-secondary/30 bg-background/70 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-secondary sm:text-sm">
            🍯 {t("Pedidos abertos")}
          </p>
          <h2 className="reveal mt-6 text-3xl font-extrabold leading-tight text-secondary sm:text-5xl md:text-6xl">
            {t(c.contactTitle)}
          </h2>
          <p className="reveal mx-auto mt-5 max-w-2xl text-base leading-relaxed text-secondary/80 sm:text-xl">
            {t(c.contactText)}
          </p>
          <div aria-hidden className="stitch-divider mx-auto mt-10 max-w-sm" />

          <div className="reveal mt-10 flex flex-col items-center gap-4">
            <Button
              asChild
              size="lg"
              className="h-16 w-full max-w-sm gap-3 rounded-full px-10 text-lg font-extrabold shadow-lg transition-transform hover:scale-[1.03] sm:w-auto sm:text-xl"
            >
              <a href={wa} target="_blank" rel="noopener noreferrer">
                <WhatsappIcon className="h-7 w-7" />
                {t("Chamar no WhatsApp")}
              </a>
            </Button>
            <p className="text-xs text-secondary/70 sm:text-sm">
              {t("Resposta rapidinho • Encomendas para festas e presentes")}
            </p>
          </div>

          <div className="reveal mx-auto mt-14 grid max-w-3xl gap-4 sm:grid-cols-3">
            {[
              { icon: "🎂", title: "Feito na hora", text: "Receitas caseiras, sem pressa." },
              { icon: "🛵", title: "Combinamos a entrega", text: "Retirada ou entrega no bairro." },
              { icon: "💛", title: "Do jeitinho da vó", text: "Carinho em cada mordida." },
            ].map((f) => (
              <div
                key={f.title}
                className="rounded-2xl border border-secondary/20 bg-background/70 p-5 text-center backdrop-blur-sm"
              >
                <div className="text-2xl">{f.icon}</div>
                <h3 className="mt-2 font-extrabold text-secondary">{t(f.title)}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t(f.text)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="relative border-t border-border bg-secondary pt-14 pb-10 text-secondary-foreground">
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

type Burst = { id: number; x: number; y: number; emoji: string };

function FlyingBee({ image, intervalSec }: { image: string; intervalSec: number }) {
  const [flying, setFlying] = useState(true);
  const [pos, setPos] = useState({ x: -80, y: 100 });
  const [rot, setRot] = useState(0);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [inHero, setInHero] = useState(true);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setInHero(window.scrollY < window.innerHeight * 0.85);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
            transition: "transform 80ms linear, opacity 700ms ease, scale 700ms ease",
            opacity: inHero ? 1 : 0,
            scale: inHero ? "1" : "0.7",
            pointerEvents: inHero ? "auto" : "none",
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
