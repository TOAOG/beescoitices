import { useCallback, useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { SiteContent } from "@/lib/site-content";
import { smoothScrollTo } from "@/lib/scroll";
import { BeeSprite } from "./BeeSprite";
import { HOUSE, passageAt, passagesFrom, turn, type Heading, type RoomId } from "./navigation";
import porchImg from "@/assets/house/porch.webp";
import porchSm from "@/assets/house/porch-sm.webp";
import kitchenImg from "@/assets/house/kitchen.webp";
import kitchenSm from "@/assets/house/kitchen-sm.webp";
import tableImg from "@/assets/house/table.webp";
import tableSm from "@/assets/house/table-sm.webp";
import pantryImg from "@/assets/house/pantry.webp";
import pantrySm from "@/assets/house/pantry-sm.webp";

type T = (s: string) => string;

export const ROOMS = [
  { id: "top", label: "Varanda", icon: "🏡" },
  { id: "sobre", label: "Cozinha", icon: "🥣" },
  { id: "galeria", label: "Mesa", icon: "🍽️" },
  { id: "delicias", label: "Despensa", icon: "🫙" },
  { id: "contato", label: "Caderno", icon: "📒" },
] as const;

const BUBBLES = [
  "Oi! Eu sou a Bee. Vem, a porta tá aberta! 🍯",
  "Psiu… o caderno de receitas guarda a nossa história.",
  "Toque num prato pra ver a ficha!",
  "Abra os potes da despensa!",
  "Bateu vontade? Manda um zap pra gente!",
];

// Hotspot coordinates, in % of the 3:2 illustration.
const PLATES = [
  [50, 21.5], [34.3, 46.5], [66.2, 46.5], [22.2, 72], [50, 72.5], [78.3, 71.5],
] as const;
const CUBBIES = [
  [60.4, 12.5], [73.9, 24.1], [87.4, 12.5], [60.4, 35.8], [73.9, 47.5], [87.4, 35.8],
] as const;
// Sleeping cat in the kitchen (x, y in %).
const CAT = [13.2, 87.5] as const;
// Door of the porch (left, top, width, height in %).
const DOOR = { l: 31.2, t: 9.2, w: 37.2, h: 58 };

const SEG_VH = 1.5; // scroll length per room, in viewport heights
const N = ROOMS.length - 1;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Bee guide keyframes at r = k/2: [x%, y%, scale]
const BEE_KEYS: [number, number, number][] = [
  [64, 26, 1],
  [50, 36, 0.5],
  [72, 56, 1.05],
  [46, 82, 1.5],
  [62, 20, 0.9],
  [90, 44, 1.25],
  [34, 24, 1],
  [60, 74, 1.4],
  [72, 22, 1.1],
];

/** A playful object in the illustration: tap it and it answers with a bubble + emojis. */
function Fun({ t, x, y, w, h, label, lines, emojis, children }: {
  t: T; x: number; y: number; w: number; h: number; label: string; lines: string[]; emojis: string[]; children?: (active: boolean) => ReactNode;
}) {
  const [s, setS] = useState<{ n: number; line: string } | null>(null);
  useEffect(() => {
    if (!s) return;
    const id = setTimeout(() => setS(null), 2600);
    return () => clearTimeout(id);
  }, [s]);
  const tap = () => setS((p) => { const n = (p?.n ?? -1) + 1; return { n, line: lines[n % lines.length] }; });
  const top = y - h / 2;
  return (
    <>
      <button type="button" onClick={tap} className="hotspot fun-spot absolute rounded-[50%]" style={hot(x, y, w, h)} aria-label={t(label)} />
      {children?.(!!s)}
      {s && (
        <span key={s.n} aria-live="polite">
          <span className="cat-bubble" style={{ left: `${x}%`, top: `${top}%` }}>{t(s.line)}</span>
          {[-1.5, 0.5, 2].map((dx, i) => (
            <span key={i} aria-hidden className="cat-heart" style={{ left: `${x + dx * 2}%`, top: `${top + 3}%`, animationDelay: `${i * 0.18}s`, ["--dx" as string]: `${dx}cqw` }}>
              {emojis[i % emojis.length]}
            </span>
          ))}
        </span>
      )}
    </>
  );
}

/** The guide bee: the admin's PNG when provided, otherwise the drawn one. */
function BeeArt({ image, className = "" }: { image?: string; className?: string }) {
  if (image) return <img src={image} alt="" aria-hidden draggable={false} className={`${className} object-contain`} />;
  return <BeeSprite className={className} />;
}

/** Blurred room illustration filling the screen behind viewers. */
function SceneBackdrop({ src }: { src: string }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <img src={src} alt="" className="blur-fill" />
    </div>
  );
}

type Props = {
  c: SiteContent;
  t: T;
  wa: string;
  whatsappIcon: (cls?: string) => ReactNode;
  renderCarousel: (images: string[]) => ReactNode;
};

function useHouseMode() {
  const [mode, setMode] = useState<"stacked" | "stage" | "explore">("explore");
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const upd = () => setMode(!wide.matches ? "explore" : calm.matches ? "stacked" : "stage");
    upd();
    wide.addEventListener("change", upd);
    calm.addEventListener("change", upd);
    return () => {
      wide.removeEventListener("change", upd);
      calm.removeEventListener("change", upd);
    };
  }, []);
  return mode;
}

export function House(props: Props) {
  const mode = useHouseMode();
  const [active, setActive] = useState(0);
  const [product, setProduct] = useState<number | null>(null);
  const [jar, setJar] = useState<number | null>(null);
  const [recipeOpen, setRecipeOpen] = useState(false);
  const goToRef = useRef<(i: number) => void>(() => {});

  const goTo = useCallback((i: number) => goToRef.current(i), []);
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0]));
  useEffect(() => {
    setVisited((v) => (v.has(active) ? v : new Set(v).add(active)));
  }, [active]);
  const paused = product !== null || jar !== null || recipeOpen;
  const dialogs = {
    openProduct: setProduct,
    openJar: setJar,
    openRecipe: () => setRecipeOpen(true),
  };

  return (
    <>
      <a
        href="#rodape"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-20 focus:z-[60] focus:rounded-md focus:bg-paper focus:px-4 focus:py-2"
      >
        {props.t("Pular a casa e ir para o rodapé")}
      </a>
      {mode === "explore" ? (
        <>
          <ExploreHouse {...props} {...dialogs} active={active} setActive={setActive} goToRef={goToRef} paused={paused} visited={visited} />
          {/* Scrolling past the explorer walks the same house as on desktop, ending at the farewell. */}
          <ScrollTour {...props} {...dialogs} />
        </>
      ) : mode === "stage" ? (
        <StageHouse {...props} {...dialogs} active={active} setActive={setActive} goToRef={goToRef} />
      ) : (
        <StackedHouse {...props} {...dialogs} active={active} setActive={setActive} goToRef={goToRef} />
      )}
      <NightHouse t={props.t} />
      <HiveMenu t={props.t} active={active} goTo={goTo} visited={visited} />
      <a
        href={props.wa}
        target="_blank"
        rel="noopener noreferrer"
        className={`order-pill fixed right-5 z-40 inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold sm:text-base ${mode === "explore" ? "explore-corner h-14 w-14 justify-center !px-0" : "bottom-5"}`}
      >
        {props.whatsappIcon("h-5 w-5")}
        <span className={mode === "explore" ? "sr-only" : ""}>{props.t("Encomendar")}</span>
      </a>

      <ProductSheet c={props.c} t={props.t} index={product} setIndex={setProduct} whatsappIcon={props.whatsappIcon} />
      <JarLightbox c={props.c} t={props.t} index={jar} setIndex={setJar} />
      <Dialog open={recipeOpen} onOpenChange={setRecipeOpen}>
        <DialogContent
          className="paper-sheet max-h-[85vh] max-w-2xl overflow-y-auto"
          overlayClassName="scene-overlay"
          backdrop={<SceneBackdrop src={kitchenSm} />}
        >
          <DialogTitle className="font-display text-3xl text-ink">{props.t(props.c.aboutTitle)}</DialogTitle>
          <DialogDescription className="sr-only">{props.t("Caderno de receitas")}</DialogDescription>
          {props.c.aboutImage && (
            <div className="relative mx-auto h-56 w-full overflow-hidden rounded-xl">
              <img src={props.c.aboutImage} alt="" aria-hidden className="blur-fill" />
              <img src={props.c.aboutImage} alt="" className="relative mx-auto h-full w-auto object-contain" />
            </div>
          )}
          <p className="whitespace-pre-line text-base leading-relaxed text-ink sm:text-lg">{props.t(props.c.aboutText)}</p>
        </DialogContent>
      </Dialog>
    </>
  );
}

type SceneProps = Props & {
  active: number;
  setActive: (i: number) => void;
  goToRef: React.MutableRefObject<(i: number) => void>;
  openProduct: (i: number) => void;
  openJar: (i: number) => void;
  openRecipe: () => void;
};

/* ---------------------------- Illustrated rooms --------------------------- */

function SceneBox({
  src,
  srcSm,
  alt,
  cover,
  children,
  imgStyle,
}: {
  src: string;
  srcSm: string;
  alt: string;
  cover?: boolean;
  children?: ReactNode;
  imgStyle?: CSSProperties;
}) {
  return (
    <div className={`scene-box ${cover ? "scene-box--cover" : "relative w-full"}`}>
      <img
        style={imgStyle}
        src={src}
        srcSet={`${srcSm} 860w, ${src} 1536w`}
        sizes={cover ? "max(100vw, 150vh)" : "100vw"}
        alt={alt}
        loading={cover ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        className="absolute inset-0 h-full w-full select-none object-cover"
      />
      {children}
    </div>
  );
}

function hot(x: number, y: number, w: number, h?: number): CSSProperties {
  return {
    left: `${x}%`,
    top: `${y}%`,
    width: `${w}cqw`,
    height: h ? `${h}cqw` : `${w}cqw`,
    transform: "translate(-50%, -50%)",
  };
}

function PorchArt({
  c,
  t,
  cover,
  onEnter,
  doorRef,
  doorOpen,
}: {
  c: SiteContent;
  t: T;
  cover?: boolean;
  onEnter: () => void;
  doorRef?: React.RefObject<HTMLDivElement | null>;
  doorOpen?: boolean;
}) {
  const doorBg: CSSProperties = {
    backgroundImage: `url(${porchImg})`,
    backgroundSize: `${(100 / DOOR.w) * 100}% ${(100 / DOOR.h) * 100}%`,
    backgroundPosition: `${(DOOR.l / (100 - DOOR.w)) * 100}% ${(DOOR.t / (100 - DOOR.h)) * 100}%`,
  };
  const hole = `radial-gradient(ellipse ${DOOR.w / 2 - 0.4}% ${DOOR.h / 2 - 0.4}% at ${DOOR.l + DOOR.w / 2}% ${DOOR.t + DOOR.h / 2}%, transparent 98%, #000 100%)`;
  const holeStyle: CSSProperties | undefined = cover ? { maskImage: hole, WebkitMaskImage: hole } : undefined;
  return (
    <SceneBox src={porchImg} srcSm={porchSm} alt={t("Varanda da casa Beescoitices, com porta redonda e vitral de colmeia")} cover={cover} imgStyle={holeStyle}>
      {/* the door: kitchen glimpse behind, leaf swings on its hinge */}
      <div
        className="absolute"
        style={{ left: `${DOOR.l}%`, top: `${DOOR.t}%`, width: `${DOOR.w}%`, height: `${DOOR.h}%`, perspective: "900px" }}
      >
        {!cover && (
          <div className="door-portal absolute inset-0 overflow-hidden">
            <img src={kitchenSm} alt="" aria-hidden className="h-full w-full object-cover" style={{ objectPosition: "45% 40%" }} />
          </div>
        )}
        <div
          ref={doorRef}
          className={`door-leaf absolute inset-0 ${doorOpen ? "door-leaf--open" : ""}`}
          style={doorBg}
        />
        <button
          type="button"
          onClick={onEnter}
          className="hotspot absolute inset-0 rounded-[50%]"
          aria-label={t("Abrir a porta e entrar na cozinha")}
        />
      </div>
      <Fun t={t} x={21.5} y={72} w={7} h={9} label="Dar oi para o passarinho" lines={["Piu piu! 🎶", "Bom dia! ☀️", "Vim pelas migalhas 🍪"]} emojis={["🎵", "🎶", "🪶"]} />
      <Fun t={t} x={83.7} y={69} w={9} h={14} label="Espiar a moringa da abelha" lines={["Água fresquinha 💧", "Bzz! Moro aqui 🐝", "Com mel fica melhor 🍯"]} emojis={["💧", "🐝", "🍯"]} />
      <Fun t={t} x={77} y={50} w={13} h={13} label="Cheirar os gerânios" lines={["Hmm, que cheirinho! 🌸", "Atchim! 🤧", "A vó rega todo dia 🌿"]} emojis={["🌸", "🌺", "🦋"]} />
      <Fun t={t} x={77.3} y={32.8} w={13} h={18} label="Bater na janela" lines={["Toc toc! 🪟", "Tem alguém em casa? 👀", "Cheiro de bolo saindo! 🍰"]} emojis={["✨", "🍰", "👀"]} />
      {/* hanging sign */}
      <div
        aria-hidden
        className="absolute grid place-items-center font-display font-black text-paper"
        style={{ ...hot(78.8, 18.5, 14, 5.6), fontSize: "1.65cqw", letterSpacing: "0.02em" }}
      >
        {c.brand}
      </div>
      {c.heroImage && (
        <div className="hex-clip absolute overflow-hidden" style={hot(19.5, 33.6, 11.6, 13.2)}>
          <img src={c.heroImage} alt={t(c.heroTitle)} className="h-full w-full object-cover" />
        </div>
      )}
    </SceneBox>
  );
}

function KitchenArt({ c, t, cover, openRecipe }: { c: SiteContent; t: T; cover?: boolean; openRecipe: () => void }) {
  return (
    <SceneBox src={kitchenImg} srcSm={kitchenSm} alt={t("Cozinha da vó com fogão a lenha, armário verde e caderno de receitas")} cover={cover}>
      {c.aboutImage && (
        <div className="absolute grid place-items-center overflow-hidden bg-paper" style={hot(68.3, 14.6, 5.4, 7.2)}>
          <img src={c.aboutImage} alt="" aria-hidden className="h-full w-full object-contain p-[0.3cqw]" />
        </div>
      )}
      <button
        type="button"
        onClick={openRecipe}
        className="hotspot hotspot--glow absolute rounded-[1cqw]"
        style={hot(82.6, 71.5, 21, 7.5)}
        aria-label={t("Abrir o caderno de receitas: ") + t(c.aboutTitle)}
      />
      <button
        type="button"
        onClick={openRecipe}
        className="hotspot hotspot--glow absolute rounded-[0.4cqw]"
        style={hot(84.1, 29.5, 6.4, 8)}
        aria-label={t("Ler o bilhete no armário")}
      />
      <Fun t={t} x={CAT[0]} y={CAT[1]} w={17} h={9} label="Fazer carinho no gato" lines={["Miau! 😺", "Prrrr… 💛", "Psiu, tô cochilando!", "Miau? Tem bolo? 🍰"]} emojis={["❤️", "💛", "❤️"]}>
        {(on) => !on && (
          <>
            <span className="cat-zzz" style={{ left: `${CAT[0] + 3}%`, top: `${CAT[1] - 9}%`, fontSize: "1.3cqw" }} aria-hidden>z</span>
            <span className="cat-zzz" style={{ left: `${CAT[0] + 4.4}%`, top: `${CAT[1] - 12}%`, fontSize: "1.7cqw", animationDelay: "1.2s" }} aria-hidden>z</span>
          </>
        )}
      </Fun>
      <Fun t={t} x={37} y={16} w={22} h={18} label="Bater nas panelas" lines={["Plim! Plom! 🎶", "Hora do almoço! 🍲", "Brilhando de limpas ✨"]} emojis={["🎶", "🥁", "✨"]} />
      <Fun t={t} x={26.7} y={44} w={11} h={10} label="Destampar a panela" lines={["Cuidado, tá quente! 🔥", "Sopa da vó 🍲", "Tsss… 💨"]} emojis={["💨", "♨️", "🔥"]} />
      <Fun t={t} x={42} y={69.5} w={9} h={7} label="Mexer nos ovos" lines={["Ovinhos do quintal 🐔", "Cuidado pra não quebrar! 🥚", "Cocoricó! 🐓"]} emojis={["🐣", "🥚", "🐔"]} />
      <Fun t={t} x={89.5} y={50} w={11} h={14} label="Cheirar as margaridas" lines={["Bem-me-quer… 🌼", "Malmequer… 🌼", "Bem-me-quer! 💛"]} emojis={["🌼", "🐝", "🌼"]} />
      <Fun t={t} x={7} y={21} w={11} h={22} label="Mexer na planta" lines={["Ei, faz cócegas! 🌿", "Tô crescendo! 🌱", "Me rega, vó 💧"]} emojis={["🍃", "🌱", "🍃"]} />
    </SceneBox>
  );
}

function TableArt({ c, t, cover, openProduct }: { c: SiteContent; t: T; cover?: boolean; openProduct: (i: number) => void }) {
  return (
    <SceneBox src={tableImg} srcSm={tableSm} alt={t("Mesa vista de cima com toalha xadrez e pratos")} cover={cover}>
      {PLATES.map(([x, y], i) => {
        const g = c.gallery[i];
        if (!g) return null;
        return (
          <button
            key={g.id}
            type="button"
            onClick={() => openProduct(i)}
            className="plate-btn absolute rounded-full"
            style={hot(x, y, 19.4)}
            aria-label={t(g.caption) || t("Produto")}
          >
            <img
              src={g.src}
              alt=""
              loading="lazy"
              className="plate-food absolute left-1/2 top-1/2 h-[64%] w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full object-cover"
            />
            {cover && g.caption && (
              <span className="plate-tag absolute left-1/2 top-[96%] -translate-x-1/2 whitespace-nowrap" style={{ fontSize: "0.95cqw" }}>
                {t(g.caption)}
              </span>
            )}
          </button>
        );
      })}
    </SceneBox>
  );
}

function jarStart(k: number, n: number) {
  if (n === 0 || k >= Math.min(6, n)) return -1;
  return n >= 6 ? Math.floor((k * n) / 6) : k;
}

function PantryArt({ c, t, cover, openJar }: { c: SiteContent; t: T; cover?: boolean; openJar: (i: number) => void }) {
  const n = c.carousel.length;
  return (
    <SceneBox src={pantryImg} srcSm={pantrySm} alt={t("Despensa com prateleiras hexagonais cheias de potes")} cover={cover}>
      {CUBBIES.map(([x, y], k) => {
        const start = jarStart(k, n);
        if (start < 0) return null;
        return (
          <button
            key={k}
            type="button"
            onClick={() => openJar(start)}
            className="jar-btn absolute"
            style={hot(x, y, 18, 15.6)}
            aria-label={`${t("Abrir pote")} ${k + 1} — ${t(c.carouselTitle)}`}
          />
        );
      })}
      <Fun t={t} x={8.7} y={85} w={12} h={18} label="Fazer carinho no gato" lines={["Miau? Tem pote pra mim? 😺", "Prrrr… 💛", "Tô de olho no mel 👀"]} emojis={["❤️", "🐾", "💛"]} />
      <Fun t={t} x={75} y={74} w={13} h={8} label="Pegar um limão" lines={["Azedinho! 🍋", "Vira limonada 🥤", "Bolo de limão? 🍰"]} emojis={["🍋", "💦", "🍋"]} />
      <Fun t={t} x={11.6} y={28} w={9} h={30} label="Cheirar as ervas secas" lines={["Alecrim e lavanda 🌿", "Pra chá da tarde ☕", "Atchim! 🤧"]} emojis={["🌿", "☕", "🍃"]} />
      <Fun t={t} x={60} y={70} w={10} h={14} label="Cheirar as flores do jarro" lines={["Flores do quintal 🌼", "Hmm, que cheiro! 🌸"]} emojis={["🌼", "🦋", "🌸"]} />
    </SceneBox>
  );
}

function Notebook({ c, t, wa, whatsappIcon }: Pick<Props, "c" | "t" | "wa" | "whatsappIcon">) {
  const feats = [
    { icon: "🎂", title: "Feito na hora", text: "Receitas caseiras, sem pressa." },
    { icon: "🛵", title: "Combinamos a entrega", text: "Retirada ou entrega no bairro." },
    { icon: "💛", title: "Do jeitinho da vó", text: "Carinho em cada mordida." },
  ];
  return (
    <div className="notebook mx-auto grid w-full max-w-5xl md:grid-cols-2">
      <div className="notebook-page notebook-page--left p-6 sm:p-10">
        <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-rust">🍯 {t("Pedidos abertos")}</p>
        <h2 className="mt-3 font-display text-3xl font-black leading-tight text-ink sm:text-5xl">{t(c.contactTitle)}</h2>
        <p className="mt-4 text-base leading-relaxed text-ink/80 sm:text-lg">{t(c.contactText)}</p>
        <ul className="mt-6 space-y-3">
          {feats.map((f) => (
            <li key={f.title} className="flex gap-3">
              <span className="text-xl" aria-hidden>{f.icon}</span>
              <span>
                <strong className="font-display text-ink">{t(f.title)}</strong>
                <span className="block text-sm text-ink/70">{t(f.text)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="notebook-page notebook-page--right flex flex-col items-center justify-center gap-5 p-6 text-center sm:p-10">
        <p className="font-display text-xl italic text-ink/80">{t("Anote aí o nosso recado:")}</p>
        <Button asChild size="lg" className="h-16 w-full max-w-xs gap-3 rounded-full text-lg font-extrabold shadow-lg transition-transform hover:scale-[1.03]">
          <a href={wa} target="_blank" rel="noopener noreferrer">
            {whatsappIcon("h-7 w-7")}
            {t("Chamar no WhatsApp")}
          </a>
        </Button>
        <p className="text-sm text-ink/70">{t("Resposta rapidinho • Encomendas para festas e presentes")}</p>
        <div aria-hidden className="mt-2 h-px w-40 border-t-2 border-dashed border-ink/30" />
        <p className="font-display text-lg text-ink">— {c.brand} 🐝</p>
      </div>
    </div>
  );
}

/* ----------------------------- Desktop stage ------------------------------ */

function ScrollTour(p: Props & Pick<SceneProps, "openProduct" | "openJar" | "openRecipe">) {
  const [active, setActive] = useState(0);
  const goToRef = useRef<(i: number) => void>(() => {});
  return <StageHouse {...p} active={active} setActive={setActive} goToRef={goToRef} secondary />;
}

function StageHouse(p: SceneProps & { secondary?: boolean }) {
  const { c, t, wa, whatsappIcon, active, setActive, goToRef, secondary } = p;
  const trackRef = useRef<HTMLDivElement>(null);
  const L = {
    porch: useRef<HTMLDivElement>(null),
    door: useRef<HTMLDivElement>(null),
    kitchen: useRef<HTMLDivElement>(null),
    table: useRef<HTMLDivElement>(null),
    pantry: useRef<HTMLDivElement>(null),
    notebook: useRef<HTMLDivElement>(null),
    vineL: useRef<HTMLDivElement>(null),
    vineR: useRef<HTMLDivElement>(null),
    chair: useRef<HTMLDivElement>(null),
    post: useRef<HTMLDivElement>(null),
    bee: useRef<HTMLButtonElement>(null),
    beeFlip: useRef<HTMLDivElement>(null),
  };
  const activeRef = useRef(0);
  const settledRef = useRef(true);
  const [settled, setSettled] = useState(true);
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number; e: string }[]>([]);
  const beePos = useRef({ x: 64, y: 26, s: 1, vx: 0 });

  const trackTop = () => (trackRef.current ? trackRef.current.getBoundingClientRect().top + window.scrollY : 0);
  const seg = () => window.innerHeight * SEG_VH;

  useEffect(() => {
    goToRef.current = (i: number) => {
      // Non-adjacent rooms: cut close to the destination, then let the camera finish the move.
      const cur = activeRef.current;
      if (Math.abs(i - cur) > 1) smoothScrollTo(trackTop() + (i - Math.sign(i - cur) * 0.6) * seg(), true);
      smoothScrollTo(trackTop() + i * seg() + 2);
    };
  });

  useEffect(() => {
    let raf = 0;
    let mx = 0, my = 0, tmx = 0, tmy = 0;
    const onMove = (e: PointerEvent) => {
      tmx = (e.clientX / window.innerWidth) * 2 - 1;
      tmy = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const set = (el: HTMLElement | null, tr: string, op: number) => {
      if (!el) return;
      el.style.transform = tr;
      el.style.opacity = String(op);
      el.style.visibility = op <= 0.001 ? "hidden" : "visible";
    };

    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);
      const r = Math.min(N, Math.max(0, (window.scrollY - trackTop()) / seg()));
      const i = Math.min(N - 1, Math.floor(r));
      const f = r - i;
      const pr = r >= N ? N : i + smooth(clamp01((f - 0.22) / 0.56));
      mx = lerp(mx, tmx, 0.06);
      my = lerp(my, tmy, 0.06);
      const par = `translate3d(${-mx * 12}px, ${-my * 9}px, 0)`;

      // One continuous camera: each layer lives only while the camera is near it.
      const vis = (el: HTMLElement | null, on: boolean) => {
        if (el) el.style.visibility = on ? "visible" : "hidden";
      };

      // 0 -> 1  Porch: the door swings, the camera walks through the real doorway.
      const open = smooth(clamp01(pr / 0.32));
      if (L.door.current) L.door.current.style.transform = `rotateY(${-open * 112}deg)`;
      const walk = clamp01((pr - 0.22) / 0.78);
      const push = walk * walk * walk; // accelerate through the frame
      if (pr < 1) {
        set(L.porch.current, `${par} scale(${1 + push * 7.5})`, 1 - clamp01((pr - 0.9) / 0.1));
      } else vis(L.porch.current, false);
      set(L.vineL.current, `translate3d(${-push * 60 - mx * 30}vw, ${push * 12}vh, 0) scale(${1 + push * 3})`, 1 - clamp01((pr - 0.55) / 0.3));
      set(L.vineR.current, `translate3d(${push * 60 - mx * 30}vw, ${push * 16}vh, 0) scale(${1 + push * 3})`, 1 - clamp01((pr - 0.55) / 0.3));

      // Kitchen is behind the door all along (seen through it), farther away -> slower parallax.
      // 1 -> 2  The camera tilts down over the counter: kitchen pans up as the table rises in.
      const kk = pr < 1 ? 0 : clamp01(pr - 1);
      const pan1 = smooth(clamp01(kk / 0.8));
      const near1 = smooth(clamp01((kk - 0.45) / 0.55));
      if (pr < 2) {
        const dolly = pr < 1 ? 1.6 - 0.6 * smooth(walk) : 1 + pan1 * 0.12;
        set(
          L.kitchen.current,
          `${par} perspective(1600px) translateY(${-pan1 * 100}%) rotateX(${pan1 * 18}deg) scale(${dolly})`,
          1,
        );
      } else vis(L.kitchen.current, false);
      const ch = clamp01((pr - 1.2) / 0.7);
      set(L.chair.current, `translate3d(${-mx * 40}px, ${lerp(110, -130, ch)}vh, 0)`, ch > 0 && ch < 1 ? 1 : 0);

      // Table arrives from below, flattening to the overhead view, then the camera leans in.
      // 2 -> 3  Lateral dolly to the pantry; the camera rises from top-down back to eye level.
      const lat = pr < 2 ? 0 : smooth(clamp01((pr - 2) / 0.85));
      const bob = Math.sin(lat * Math.PI) * 0.08;
      if (pr > 1 && pr < 3) {
        const tr =
          pr < 2
            ? `${par} perspective(1600px) translateY(${(1 - pan1) * 100}%) rotateX(${-(1 - pan1) * 22}deg) scale(${0.96 + 0.06 * near1})`
            : `${par} perspective(1600px) translateX(${-lat * 100}%) rotateY(${lat * 14}deg) scale(${1.02 - bob})`;
        set(L.table.current, tr, 1);
      } else vis(L.table.current, false);
      const po = clamp01((pr - 2.1) / 0.7);
      set(L.post.current, `translate3d(${lerp(120, -60, po)}vw, 0, 0)`, po > 0 && po < 1 ? 1 : 0);

      // 3 -> 4  Camera pushes in to the drawer, which opens into the notebook.
      const dr = pr < 3 ? 0 : smooth(clamp01(pr - 3));
      if (pr > 2 && pr < 4.01) {
        const tr =
          pr < 3
            ? `${par} perspective(1600px) translateX(${(1 - lat) * 100}%) rotateY(${-(1 - lat) * 14}deg) scale(${1 - bob})`
            : `${par} scale(${1 + dr * 2.4})`;
        set(L.pantry.current, tr, 1 - clamp01((pr - 3.55) / 0.35));
      } else vis(L.pantry.current, false);
      const z = smooth(clamp01((pr - 3.25) / 0.75));
      set(
        L.notebook.current,
        `translate3d(${-mx * 6}px, ${(1 - z) * 40 - my * 5}%, 0) rotate(${(1 - z) * -7}deg) scale(${0.35 + 0.65 * z})`,
        clamp01((pr - 3.3) / 0.3),
      );

      // Active room + "settled" state
      const near = Math.round(pr);
      const isSettled = Math.abs(pr - near) < 0.12;
      if (near !== activeRef.current) {
        activeRef.current = near;
        setActive(near);
      }
      if (isSettled !== settledRef.current) {
        settledRef.current = isSettled;
        setSettled(isSettled);
      }

      // Bee guide: follows raw scroll (leads the camera), with springy motion
      const k = r * 2;
      const k0 = Math.min(BEE_KEYS.length - 1, Math.floor(k));
      const k1 = Math.min(BEE_KEYS.length - 1, k0 + 1);
      const kt = smooth(k - k0);
      const tx = lerp(BEE_KEYS[k0][0], BEE_KEYS[k1][0], kt);
      const ty = lerp(BEE_KEYS[k0][1], BEE_KEYS[k1][1], kt);
      const ts = lerp(BEE_KEYS[k0][2], BEE_KEYS[k1][2], kt);
      const b = beePos.current;
      const nx = lerp(b.x, tx, 0.045);
      b.vx = lerp(b.vx, nx - b.x, 0.2);
      b.y = lerp(b.y, ty, 0.045);
      b.x = nx;
      b.s = lerp(b.s, ts, 0.05);
      const bobY = Math.sin(time / 420) * 1.1;
      const bobX = Math.cos(time / 700) * 0.6;
      if (L.bee.current) {
        L.bee.current.style.transform = `translate3d(${b.x + bobX}vw, ${b.y + bobY}vh, 0) translate(-50%, -50%) scale(${b.s}) rotate(${Math.max(-25, Math.min(25, b.vx * 60))}deg)`;
      }
      if (L.beeFlip.current) {
        if (b.vx < -0.02) L.beeFlip.current.style.transform = "scaleX(-1)";
        else if (b.vx > 0.02) L.beeFlip.current.style.transform = "scaleX(1)";
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard: arrows / PageUp / PageDown jump between rooms while inside the house.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const tg = e.target as HTMLElement | null;
      if (tg && (tg.closest("input, textarea, select, [contenteditable]") || tg.closest("[role=dialog]"))) return;
      if (document.querySelector("[role=dialog]")) return;
      const top = trackTop();
      const end = top + N * seg();
      if (window.scrollY < top - 10 || window.scrollY > end + 10) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const id = ROOMS[activeRef.current]?.id as RoomId;
        const ps = passagesFrom(id).find((x) => x.heading === (e.key === "ArrowLeft" ? "left" : "right"));
        if (ps) {
          e.preventDefault();
          goToRef.current(ROOMS.findIndex((r) => r.id === ps.to));
        }
        return;
      }
      const fwd = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
      const back = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
      if (!fwd && !back) return;
      const cur = activeRef.current;
      if (fwd && cur >= N) return; // let the page continue to the footer
      if (back && cur <= 0) return;
      e.preventDefault();
      goToRef.current(cur + (fwd ? 1 : -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const burst = () => {
    const el = L.bee.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const emojis = ["❤️", "💛", "🍯", "💖", "🐝"];
    const items = Array.from({ length: 8 }, (_, i) => ({
      id: Date.now() + i,
      x: rect.left + rect.width / 2 + (Math.random() - 0.5) * 50,
      y: rect.top + rect.height / 2 + (Math.random() - 0.5) * 40,
      e: emojis[Math.floor(Math.random() * emojis.length)],
    }));
    setBursts((b) => [...b, ...items]);
    setTimeout(() => setBursts((b) => b.filter((x) => !items.some((n) => n.id === x.id))), 1500);
  };

  const panel = (i: number) => (active === i && settled ? "stage-panel stage-panel--on" : "stage-panel");

  return (
    <div ref={trackRef} className="relative" style={{ height: `calc(100vh + ${N * SEG_VH * 100}vh)` }}>
      {ROOMS.map((room, i) => (
        <div
          key={room.id}
          id={secondary ? undefined : room.id}
          aria-hidden
          className="pointer-events-none absolute inset-x-0"
          style={{ top: `${i * SEG_VH * 100}vh`, height: `${SEG_VH * 100}vh` }}
        />
      ))}
      <div className="house-stage sticky top-0 h-screen overflow-hidden">
        <div ref={L.notebook} className="scene-layer notebook-desk grid place-items-center px-10 pt-16" style={{ opacity: 0, visibility: "hidden" }}>
          <div className={active === 4 ? "" : "pointer-events-none"}>
            <Notebook c={c} t={t} wa={wa} whatsappIcon={whatsappIcon} />
          </div>
        </div>
        <div ref={L.pantry} className={`scene-layer ${active === 3 ? "" : "pointer-events-none"}`} style={{ opacity: 0, visibility: "hidden", transformOrigin: "62% 88%" }}>
          <PantryArt c={c} t={t} cover openJar={p.openJar} />
        </div>
        <div ref={L.table} className={`scene-layer ${active === 2 ? "" : "pointer-events-none"}`} style={{ opacity: 0, visibility: "hidden" }}>
          <TableArt c={c} t={t} cover openProduct={p.openProduct} />
        </div>
        <div ref={L.kitchen} className={`scene-layer ${active === 1 ? "" : "pointer-events-none"}`} style={{ transformOrigin: "50% 45%" }}>
          <KitchenArt c={c} t={t} cover openRecipe={p.openRecipe} />
        </div>
        <div ref={L.porch} className={`scene-layer ${active === 0 ? "" : "pointer-events-none"}`} style={{ transformOrigin: `${DOOR.l + DOOR.w / 2}% ${DOOR.t + DOOR.h / 2}%` }}>
          <PorchArt c={c} t={t} cover onEnter={() => goToRef.current(1)} doorRef={L.door} />
        </div>

        {/* Foreground objects passing in front of the camera */}
        <div ref={L.vineL} aria-hidden className="fg-vine fg-vine--l pointer-events-none absolute -left-10 bottom-0 h-[70vh] w-[24vw]" />
        <div ref={L.vineR} aria-hidden className="fg-vine fg-vine--r pointer-events-none absolute -right-10 bottom-0 h-[60vh] w-[22vw]" />
        <div ref={L.chair} aria-hidden className="fg-chair pointer-events-none absolute left-[8vw] top-0 h-[90vh] w-[38vw]" style={{ visibility: "hidden" }} />
        <div ref={L.post} aria-hidden className="fg-post pointer-events-none absolute inset-y-0 left-0 w-[14vw]" style={{ visibility: "hidden" }} />

        {/* Room panels */}
        <div className={`${panel(0)} left-10 bottom-10 max-w-md`}>
          <div className="paper-card p-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-rust">{t("🍪 Um mundo de delícias te espera!")}</p>
            <h1 className="mt-2 font-display text-5xl font-black leading-none tracking-tight text-ink">
              <span className="text-honey-ink">Bee</span>scoitices
            </h1>
            {c.heroTitle && <p className="mt-2 font-display text-lg italic leading-snug text-ink">{t(c.heroTitle)}</p>}
            <p className="mt-3 text-sm leading-relaxed text-ink/80">{t(c.heroSubtitle)}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button asChild className="gap-2 rounded-full">
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  {whatsappIcon("h-4 w-4")}
                  {t(c.heroCta)}
                </a>
              </Button>
              <Button variant="outline" className="rounded-full border-ink/40 bg-paper" onClick={() => goToRef.current(1)}>
                {t("Entrar na casa")} ↓
              </Button>
            </div>
          </div>
        </div>
        <div className={`${panel(1)} left-10 top-24 max-w-sm`}>
          <div className="paper-card p-6">
            <h2 className="font-display text-3xl font-black text-ink">{t(c.aboutTitle)}</h2>
            <p className="mt-3 line-clamp-5 whitespace-pre-line text-sm leading-relaxed text-ink/80">{t(c.aboutText)}</p>
            <Button variant="outline" className="mt-4 rounded-full border-ink/40 bg-paper" onClick={p.openRecipe}>
              📖 {t("Abrir o caderno de receitas")}
            </Button>
          </div>
        </div>
        <div className={`${panel(2)} left-8 top-24 max-w-[17rem]`}>
          <div className="paper-card px-5 py-4">
            <h2 className="font-display text-3xl font-black text-ink">{t(c.galleryTitle)}</h2>
            <p className="text-sm text-ink/75">{t(c.gallerySubtitle)}</p>
            {c.gallery.length > PLATES.length && (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {c.gallery.slice(PLATES.length).map((g, j) => (
                  <button key={g.id} type="button" onClick={() => p.openProduct(PLATES.length + j)} className="tag-btn">
                    {t(g.caption) || t("Produto")}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className={`${panel(3)} bottom-10 left-10 max-w-sm`}>
          <div className="paper-card p-6">
            <h2 className="font-display text-3xl font-black text-ink">{t(c.carouselTitle)}</h2>
            <p className="mt-2 text-sm text-ink/75">
              {c.carousel.length ? t("Toque nos potes das prateleiras para abrir.") : t(c.carouselSubtitle)}
            </p>
            {c.carousel.length > 0 && (
              <Button variant="outline" className="mt-4 rounded-full border-ink/40 bg-paper" onClick={() => p.openJar(0)}>
                🫙 {t("Ver todas")}
              </Button>
            )}
          </div>
        </div>

        {/* Bee guide */}
        <button
          ref={L.bee}
          type="button"
          onClick={burst}
          className="bee-guide absolute left-0 top-0 z-30 h-24 w-28 border-0 bg-transparent p-0"
          aria-label={t("Abelhinha guia — clique para receber carinho")}
        >
          <div ref={L.beeFlip} className="h-full w-full transition-transform duration-500">
            <BeeArt image={c.beeImage} className="h-full w-full drop-shadow-md" />
          </div>
          <span className={`bee-bubble ${settled ? "bee-bubble--on" : ""}`} aria-live="polite">
            {t(BUBBLES[active] ?? "")}
          </span>
        </button>

        {/* Passages from this room (same graph as mobile): free, non-linear paths */}
        <nav aria-label={t("Passagens deste cômodo")} className={`stage-panel ${settled ? "stage-panel--on" : ""} bottom-6 left-1/2 flex -translate-x-1/2 gap-2`}>
          {passagesFrom(ROOMS[active]?.id as RoomId).map((ps) => (
            <button key={ps.to + ps.heading} type="button" className="tag-btn whitespace-nowrap" onClick={() => goToRef.current(ROOMS.findIndex((r) => r.id === ps.to))}>
              {ps.heading === "left" ? "← " : ps.heading === "right" ? "" : "↑ "}
              {t(ROOMS.find((r) => r.id === ps.to)?.label ?? "")}
              {ps.heading === "right" ? " →" : ""}
            </button>
          ))}
        </nav>
        {!secondary && <button
          type="button"
          onClick={() => smoothScrollTo(trackTop() + N * seg() + window.innerHeight)}
          className="absolute right-[5.5rem] top-4 z-30 rounded-full border border-ink/30 bg-paper/80 px-3 py-1 text-xs font-bold text-ink backdrop-blur hover:bg-paper"
        >
          {t("Pular passeio")} ⤓
        </button>}
        <p className="sr-only" aria-live="polite">
          {t("Você está em")}: {t(ROOMS[active]?.label ?? "")}
        </p>
      </div>
      {bursts.map((b) => (
        <span key={b.id} className="bee-burst pointer-events-none fixed z-[101] text-2xl" style={{ left: b.x, top: b.y }}>
          {b.e}
        </span>
      ))}
    </div>
  );
}

/* --------------------------- Mobile / reduced motion ---------------------- */

function StackedHouse(p: SceneProps) {
  const { c, t, wa, whatsappIcon, active, setActive, goToRef } = p;
  const [doorOpen, setDoorOpen] = useState(false);
  const porchRef = useRef<HTMLElement>(null);

  useEffect(() => {
    goToRef.current = (i: number) => {
      const el = document.getElementById(ROOMS[i].id);
      if (el) smoothScrollTo(el.getBoundingClientRect().top + window.scrollY - 64);
    };
  });

  useEffect(() => {
    const els = ROOMS.map((r) => document.getElementById(r.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            const idx = els.indexOf(e.target as HTMLElement);
            if (idx >= 0) setActive(idx);
          }
        });
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    els.forEach((el) => io.observe(el));
    // Door opens as the visitor walks up the porch steps.
    const onScroll = () => {
      const el = porchRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setDoorOpen(r.top < -r.height * 0.18);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [setActive]);

  const sectionCls = "relative scroll-mt-16";
  return (
    <div className="house-stacked">
      <section id="top" ref={porchRef} className={`${sectionCls} pb-10`}>
        <PorchArt c={c} t={t} onEnter={() => goToRef.current(1)} doorOpen={doorOpen} />
        <div className="relative z-10 mx-4 -mt-8 sm:mx-auto sm:max-w-lg">
          <div className="paper-card p-5 text-center">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.2em] text-rust">{t("🍪 Um mundo de delícias te espera!")}</p>
            <h1 className="mt-2 font-display text-5xl font-black leading-none tracking-tight text-ink">
              <span className="text-honey-ink">Bee</span>scoitices
            </h1>
            {c.heroTitle && <p className="mt-2 font-display text-lg italic leading-snug text-ink">{t(c.heroTitle)}</p>}
            <p className="mt-3 text-sm leading-relaxed text-ink/80">{t(c.heroSubtitle)}</p>
            <div className="mt-5 flex flex-col gap-2">
              <Button asChild size="lg" className="gap-2 rounded-full">
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  {whatsappIcon("h-5 w-5")}
                  {t(c.heroCta)}
                </a>
              </Button>
              <Button variant="outline" size="lg" className="rounded-full border-ink/40 bg-paper" onClick={() => goToRef.current(1)}>
                {t("Entrar na casa")} ↓
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Corridor t={t} label="Passando pela porta…" />

      <section id="sobre" className={`${sectionCls} reveal-zoom`}>
        <KitchenArt c={c} t={t} openRecipe={p.openRecipe} />
        <div className="relative z-10 mx-4 -mt-6 sm:mx-auto sm:max-w-lg">
          <div className="paper-card p-5">
            <h2 className="font-display text-3xl font-black text-ink">{t(c.aboutTitle)}</h2>
            <p className="mt-3 line-clamp-6 whitespace-pre-line text-sm leading-relaxed text-ink/80">{t(c.aboutText)}</p>
            <Button variant="outline" className="mt-4 w-full rounded-full border-ink/40 bg-paper" onClick={p.openRecipe}>
              📖 {t("Abrir o caderno de receitas")}
            </Button>
          </div>
        </div>
      </section>

      <Corridor t={t} label="Puxando uma cadeira…" />

      <section id="galeria" className={`${sectionCls} reveal`}>
        <div className="px-4 pb-4 text-center">
          <h2 className="font-display text-3xl font-black text-ink">{t(c.galleryTitle)}</h2>
          <p className="text-sm text-ink/75">{t(c.gallerySubtitle)}</p>
        </div>
        <TableArt c={c} t={t} openProduct={p.openProduct} />
        {c.gallery.length > 0 && (
          <div className="mx-4 mt-4 flex flex-wrap justify-center gap-2">
            {c.gallery.map((g, i) => (
              <button key={g.id} type="button" onClick={() => p.openProduct(i)} className="tag-btn">
                {t(g.caption) || t("Produto")}
              </button>
            ))}
          </div>
        )}
      </section>

      <Corridor t={t} label="Rumo à despensa…" />

      <section id="delicias" className={`${sectionCls} reveal-right`}>
        <div className="px-4 pb-4 text-center">
          <h2 className="font-display text-3xl font-black text-ink">{t(c.carouselTitle)}</h2>
          <p className="text-sm text-ink/75">{t(c.carouselSubtitle)}</p>
        </div>
        <PantryArt c={c} t={t} openJar={p.openJar} />
        {c.carousel.length > 0 && <div className="mt-6">{p.renderCarousel(c.carousel)}</div>}
      </section>

      <Corridor t={t} label="Abrindo o caderno…" />

      <section id="contato" className={`${sectionCls} notebook-desk px-3 py-12 sm:px-6`}>
        <div className="reveal-zoom">
          <Notebook c={c} t={t} wa={wa} whatsappIcon={whatsappIcon} />
        </div>
      </section>

      <MobileBee t={t} active={active} image={c.beeImage} />
    </div>
  );
}

function Corridor({ t, label }: { t: T; label: string }) {
  return (
    <div aria-hidden className="corridor flex items-center justify-center gap-3 py-10 text-sm italic text-ink/60">
      <span className="corridor-trail" />
      <span className="font-display">{t(label)}</span>
      <span className="corridor-trail" />
    </div>
  );
}

const MOBILE_BEE = [
  [72, 18], [14, 30], [70, 26], [16, 34], [74, 20],
] as const;

function MobileBee({ t, active, image, pos, line, contained }: { t: T; active: number; image?: string; pos?: readonly [number, number]; line?: string; contained?: boolean }) {
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number; e: string }[]>([]);
  const [talk, setTalk] = useState(true);
  useEffect(() => {
    setTalk(true);
    const id = setTimeout(() => setTalk(false), 4200);
    return () => clearTimeout(id);
  }, [active, line]);
  const [x, y] = pos ?? MOBILE_BEE[active] ?? MOBILE_BEE[0];
  const u = contained ? "%" : "vw";
  const v = contained ? "%" : "vh";
  const onClick = (e: React.MouseEvent) => {
    const emojis = ["❤️", "💛", "🍯", "💖", "🐝"];
    const items = Array.from({ length: 7 }, (_, i) => ({
      id: Date.now() + i,
      x: e.clientX + (Math.random() - 0.5) * 40,
      y: e.clientY + (Math.random() - 0.5) * 30,
      e: emojis[Math.floor(Math.random() * emojis.length)],
    }));
    setBursts((b) => [...b, ...items]);
    setTalk(true);
    setTimeout(() => setBursts((b) => b.filter((x) => !items.some((n) => n.id === x.id))), 1500);
  };
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className={`mobile-bee ${contained ? "absolute" : "fixed"} z-30 h-14 w-16 border-0 bg-transparent p-0`}
        style={{ left: `${x}${u}`, top: `${y}${v}`, transform: `scaleX(${x < 50 ? 1 : -1})` }}
        aria-label={t("Abelhinha guia — clique para receber carinho")}
      >
        <BeeArt image={image} className="bee-hover h-full w-full drop-shadow" />
      </button>
      <span
        className={`bee-bubble bee-bubble--fixed ${contained ? "!absolute" : ""} ${talk ? "bee-bubble--on" : ""}`}
        style={{ left: `${Math.min(x, 52)}${u}`, top: `calc(${y}${v} + 3.8rem)` }}
        aria-live="polite"
      >
        {t(line ?? BUBBLES[active] ?? "")}
      </span>
      {bursts.map((b) => (
        <span key={b.id} className="bee-burst pointer-events-none fixed z-[101] text-2xl" style={{ left: b.x, top: b.y }}>
          {b.e}
        </span>
      ))}
    </>
  );
}

/* ------------------------------ Night & menu ------------------------------ */

function NightHouse({ t }: { t: T }) {
  return (
    <section id="despedida" aria-label={t("A casa à noite")} className="night-house relative overflow-hidden">
      <div className="relative mx-auto aspect-[3/2] max-h-[80vh] w-full max-w-6xl">
        <img src={porchSm} srcSet={`${porchSm} 860w, ${porchImg} 1536w`} sizes="100vw" alt="" aria-hidden loading="lazy" className="night-img absolute inset-0 h-full w-full object-cover" />
        <span className="night-glow" style={{ left: "19.5%", top: "33.6%" }} />
        <span className="night-glow" style={{ left: "77%", top: "35%" }} />
        <span className="night-glow night-glow--door" style={{ left: "50%", top: "26%" }} />
        <div className="night-fade absolute inset-0" />
      </div>
      <p className="relative -mt-16 pb-10 text-center font-display text-xl italic text-paper sm:-mt-24 sm:text-2xl">
        {t("Volte sempre — a luz da cozinha fica acesa pra você.")} 🐝
      </p>
    </section>
  );
}

function HiveMenu({ t, active, goTo, visited }: { t: T; active: number; goTo: (i: number) => void; visited: Set<number> }) {
  const [open, setOpen] = useState(false);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    if (open) btns.current[active]?.focus();
  }, [open, active]);
  const onKey = (e: React.KeyboardEvent) => {
    const idx = btns.current.findIndex((b) => b === document.activeElement);
    if (e.key === "Escape") setOpen(false);
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      btns.current[(idx + 1) % ROOMS.length]?.focus();
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      btns.current[(idx - 1 + ROOMS.length) % ROOMS.length]?.focus();
    }
  };
  return (
    <div className="hive-dock fixed bottom-5 left-5 z-40" onKeyDown={onKey}>
      <nav
        aria-label={t("Mapa da casa")}
        className={`hive-map absolute bottom-16 left-0 ${open ? "hive-map--open" : ""}`}
        aria-hidden={!open}
      >
        <p className="mb-2 font-display text-sm font-bold text-ink">{t("Mapa da casa")}</p>
        <p className="mb-2 text-[0.65rem] text-ink/70">{t("Toque num cômodo para ir direto. ✦ = ainda não visitado")}</p>
        <ul className="hive-grid">
          {ROOMS.map((r, i) => (
            <li key={r.id}>
              <button
                ref={(el) => {
                  btns.current[i] = el;
                }}
                type="button"
                tabIndex={open ? 0 : -1}
                aria-current={active === i ? "location" : undefined}
                onClick={() => {
                  goTo(i);
                  setOpen(false);
                }}
                className={`hive-cell ${active === i ? "hive-cell--on" : visited.has(i) ? "hive-cell--seen" : "hive-cell--new"}`}
              >
                <span aria-hidden className="text-lg">{r.icon}</span>
                <span className="text-[0.65rem] font-bold leading-tight">{t(r.label)}</span>
                <span className="sr-only">{active === i ? t("(você está aqui)") : visited.has(i) ? t("(já visitado)") : t("(ainda não explorado)")}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={t("Abrir o mapa da casa")}
        className="hive-toggle grid h-14 w-14 place-items-center"
      >
        <span aria-hidden className="text-2xl">{open ? "✕" : "🐝"}</span>
      </button>
    </div>
  );
}

/* --------------------------------- Dialogs -------------------------------- */

function ProductSheet({
  c,
  t,
  index,
  setIndex,
  whatsappIcon,
}: {
  c: SiteContent;
  t: T;
  index: number | null;
  setIndex: (i: number | null) => void;
  whatsappIcon: (cls?: string) => ReactNode;
}) {
  const n = c.gallery.length;
  const g = index !== null ? c.gallery[index] : undefined;
  const msg = g ? `${c.whatsappMessage} (${g.caption})` : c.whatsappMessage;
  const wa = `https://wa.me/${c.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
  return (
    <Dialog open={!!g} onOpenChange={(o) => !o && setIndex(null)}>
      <DialogContent
        className="paper-sheet max-h-[90vh] max-w-3xl overflow-y-auto p-0"
        overlayClassName="scene-overlay"
        backdrop={<SceneBackdrop src={tableSm} />}
        onKeyDown={(e) => {
          if (index === null || n < 2) return;
          if (e.key === "ArrowRight") setIndex((index + 1) % n);
          if (e.key === "ArrowLeft") setIndex((index - 1 + n) % n);
        }}
      >
        {g && (
          <div className="grid md:grid-cols-2">
            <div className="relative p-4 md:p-6">
              <div className="catalog-photo relative overflow-hidden">
                <img src={g.src} alt="" aria-hidden className="blur-fill" />
                <img src={g.src} alt={t(g.caption)} className="relative aspect-square w-full object-contain" />
              </div>
            </div>
            <div className="flex flex-col p-6 pt-0 md:pl-0 md:pt-8">
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-rust">
                {t("Ficha nº")} {String((index ?? 0) + 1).padStart(2, "0")}
              </p>
              <DialogTitle className="mt-2 font-display text-3xl font-black text-ink">{t(g.caption) || t("Produto")}</DialogTitle>
              <div aria-hidden className="my-4 h-px border-t-2 border-dashed border-ink/25" />
              <DialogDescription className="whitespace-pre-line text-base leading-relaxed text-ink/80">
                {g.description ? t(g.description) : t("Feito com carinho, do jeitinho da vó.")}
              </DialogDescription>
              <div className="mt-auto flex flex-col gap-3 pt-6">
                <Button asChild size="lg" className="gap-2 rounded-full">
                  <a href={wa} target="_blank" rel="noopener noreferrer">
                    {whatsappIcon("h-5 w-5")}
                    {t("Encomendar pelo WhatsApp")}
                  </a>
                </Button>
                {n > 1 && (
                  <div className="flex justify-between gap-2">
                    <Button variant="outline" className="rounded-full border-ink/30 bg-paper" onClick={() => setIndex(((index ?? 0) - 1 + n) % n)}>
                      ← {t("Anterior")}
                    </Button>
                    <Button variant="outline" className="rounded-full border-ink/30 bg-paper" onClick={() => setIndex(((index ?? 0) + 1) % n)}>
                      {t("Próximo")} →
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function JarLightbox({ c, t, index, setIndex }: { c: SiteContent; t: T; index: number | null; setIndex: (i: number | null) => void }) {
  const n = c.carousel.length;
  const src = index !== null ? c.carousel[index] : undefined;
  return (
    <Dialog open={!!src} onOpenChange={(o) => !o && setIndex(null)}>
      <DialogContent
        className="paper-sheet max-h-[92vh] max-w-4xl overflow-y-auto"
        overlayClassName="scene-overlay"
        backdrop={<SceneBackdrop src={pantrySm} />}
        onKeyDown={(e) => {
          if (index === null || n < 2) return;
          if (e.key === "ArrowRight") setIndex((index + 1) % n);
          if (e.key === "ArrowLeft") setIndex((index - 1 + n) % n);
        }}
      >
        <DialogTitle className="font-display text-2xl font-black text-ink">{t(c.carouselTitle)}</DialogTitle>
        <DialogDescription className="sr-only">
          {t("Imagem")} {(index ?? 0) + 1} / {n}
        </DialogDescription>
        {src && (
          <div className="jar-open relative overflow-hidden rounded-xl">
            <img src={src} alt="" aria-hidden className="blur-fill" />
            <img key={src} src={src} alt={`${t(c.carouselTitle)} ${(index ?? 0) + 1}`} className="jar-open-img relative mx-auto max-h-[62vh] w-auto object-contain" />
            {n > 1 && (
              <>
                <button type="button" className="lb-arrow left-1" onClick={() => setIndex(((index ?? 0) - 1 + n) % n)} aria-label={t("Anterior")}>‹</button>
                <button type="button" className="lb-arrow right-1" onClick={() => setIndex(((index ?? 0) + 1) % n)} aria-label={t("Próximo")}>›</button>
              </>
            )}
          </div>
        )}
        {n > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {c.carousel.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`${t("Imagem")} ${i + 1}`}
                className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 ${i === index ? "border-rust" : "border-transparent opacity-70"}`}
              >
                <img src={s} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------ Mobile: first-person explore -------------------- */

const roomIndex = (id: RoomId) => ROOMS.findIndex((r) => r.id === id);
const BEE_AT: Record<Heading, [number, number]> = { left: [66, 7], center: [44, 7], right: [22, 7] };

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const upd = () => setR(mq.matches);
    upd();
    mq.addEventListener("change", upd);
    return () => mq.removeEventListener("change", upd);
  }, []);
  return r;
}

type Phase = "idle" | "out" | "in";

function ExploreHouse(p: SceneProps & { paused: boolean; visited: Set<number> }) {
  const { c, t, wa, whatsappIcon, setActive, goToRef, paused, visited } = p;
  const reduced = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 390, h: 640 });
  const [room, setRoom] = useState<RoomId>("top");
  const [heading, setHeading] = useState<Heading>("center");
  const [history, setHistory] = useState<{ room: RoomId; heading: Heading }[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [origin, setOrigin] = useState("50% 50%");
  const [bump, setBump] = useState<"" | "l" | "r" | "f">("");
  const [line, setLine] = useState(BUBBLES[0]);
  const busy = phase !== "idle";

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => setActive(roomIndex(room)), [room, setActive]);

  // The art keeps its 3:2 shape at full height (never cropped vertically); the
  // camera looks left/right across it. A small extra zoom gives wide screens room to turn.
  const artH = size.h;
  const artW = Math.max(artH * 1.5, size.w * 1.22);
  const artHH = artW / 1.5;
  const range = Math.max(0, artW - size.w);
  const focus = HOUSE[room].focus[heading] ?? 50;
  const offX = Math.min(range, Math.max(0, (focus / 100) * artW - size.w / 2));
  const offY = (artHH - artH) / 2;

  const go = useCallback(
    (to: RoomId, enter: Heading, at: [number, number] | null, push = true) => {
      if (busy) return;
      const isNew = !visited.has(roomIndex(to));
      const label = ROOMS[roomIndex(to)]?.label ?? "";
      const arrive = () => {
        if (push) setHistory((h) => [...h, { room, heading }]);
        setRoom(to);
        setHeading(enter);
        setLine(isNew ? `Oba, cômodo novo: ${label}!` : BUBBLES[roomIndex(to)] ?? "");
      };
      if (reduced) return arrive();
      setOrigin(at ? `${at[0]}% ${at[1]}%` : "50% 50%");
      setPhase("out");
      setTimeout(() => {
        arrive();
        setPhase("in");
        setTimeout(() => setPhase("idle"), 650);
      }, 620);
    },
    [busy, reduced, room, heading, visited],
  );

  useEffect(() => {
    goToRef.current = (i: number) => {
      const id = ROOMS[i]?.id as RoomId | undefined;
      if (id && id !== room) go(id, "center", null);
    };
  });

  const nudge = (k: "l" | "r" | "f") => {
    setBump(k);
    setTimeout(() => setBump(""), 420);
  };
  const look = (dir: -1 | 1) => {
    if (busy || paused) return;
    const h = turn(room, heading, dir);
    if (!h) {
      nudge(dir < 0 ? "l" : "r");
      setLine("Desse lado é só parede 🧱");
      return;
    }
    setHeading(h);
    const ps = passageAt(room, h);
    setLine(ps ? `${ps.via} → ${ROOMS[roomIndex(ps.to)]?.label}` : "Hmm, nada de passagem por aqui.");
  };
  const ahead = passageAt(room, heading);
  const farewell = room === "contato";
  const forward = () => {
    if (busy || paused) return;
    if (farewell) {
      const el = document.getElementById("despedida");
      if (el) smoothScrollTo(el.getBoundingClientRect().top + window.scrollY, true);
      return;
    }
    if (!ahead) {
      nudge("f");
      setLine("Não tem passagem nessa direção. Olhe pros lados!");
      return;
    }
    go(ahead.to, ahead.enter, ahead.at);
  };
  const back = () => {
    const prev = history[history.length - 1];
    if (!prev || busy) return;
    setHistory((h) => h.slice(0, -1));
    go(prev.room, prev.heading, null, false);
  };

  // Keyboard, while the house is on screen and no viewer is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (paused || e.altKey || e.ctrlKey || e.metaKey || document.querySelector("[role=dialog]")) return;
      const r = boxRef.current?.getBoundingClientRect();
      if (!r || r.bottom < 100 || r.top > window.innerHeight - 100) return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      if (e.key === "ArrowLeft") look(-1);
      else if (e.key === "ArrowRight") look(1);
      else if (e.key === "ArrowUp") forward();
      else if (e.key === "Backspace") back();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Horizontal swipe = turn the head. Vertical stays native (page scroll to the footer).
  const sw = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: React.PointerEvent) => (sw.current = { x: e.clientX, y: e.clientY });
  const onUp = (e: React.PointerEvent) => {
    const s = sw.current;
    sw.current = null;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) look(dx > 0 ? -1 : 1);
  };

  const cam =
    phase === "out"
      ? `translate3d(${-offX}px, ${-offY}px, 0) scale(1.7)`
      : `translate3d(${-offX}px, ${-offY}px, 0)`;
  const roomName = t(ROOMS[roomIndex(room)]?.label ?? "");
  const [bx, by] = BEE_AT[heading];

  return (
    <section
      id="casa"
      aria-label={t("Casa ilustrada — explore com as setas")}
      className="explore relative flex h-[100svh] flex-col overflow-hidden"
    >
      {ROOMS.map((r) => (
        <span key={r.id} id={r.id} aria-hidden className="pointer-events-none absolute left-0 top-0" />
      ))}
      <div
        ref={boxRef}
        className={`explore-view relative min-h-0 flex-1 overflow-hidden ${bump ? `explore-bump--${bump}` : ""}`}
        style={{ touchAction: "pan-y" }}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (sw.current = null)}
        inert={paused || undefined}
      >
        <div
          className={`explore-cam ${phase === "in" ? "explore-cam--in" : ""} ${phase === "out" ? "explore-cam--out" : ""}`}
          style={{ width: artW, height: artHH, transform: cam, transformOrigin: `${offX + size.w / 2}px ${offY + artH / 2}px` }}
        >
          <div className="explore-breathe h-full w-full" style={{ transformOrigin: origin }}>
            {room === "top" && <PorchArt c={c} t={t} onEnter={() => go("sobre", "center", [50, 38])} doorOpen={phase === "out"} />}
            {room === "sobre" && <KitchenArt c={c} t={t} openRecipe={p.openRecipe} />}
            {room === "galeria" && <TableArt c={c} t={t} openProduct={p.openProduct} />}
            {room === "delicias" && <PantryArt c={c} t={t} openJar={p.openJar} />}
            {room === "contato" && (
              <div className="notebook-desk h-full w-full" />
            )}
          </div>
        </div>
        {/* near layer: passes faster than the room when the head turns (parallax) */}
        {room === "top" && (
          <>
            <div aria-hidden className="fg-vine fg-vine--l explore-fg pointer-events-none absolute -left-6 bottom-0 h-[55%] w-[34%]" style={{ transform: `translateX(${-offX * 0.35}px)` }} />
            <div aria-hidden className="fg-vine fg-vine--r explore-fg pointer-events-none absolute -right-6 bottom-0 h-[45%] w-[30%]" style={{ transform: `translateX(${(range - offX) * 0.35}px)` }} />
          </>
        )}
        {room === "contato" && (
          <div className="absolute inset-0 overflow-y-auto overscroll-contain px-3 pb-6 pt-16" style={{ touchAction: "pan-y" }}>
            <Notebook c={c} t={t} wa={wa} whatsappIcon={whatsappIcon} />
          </div>
        )}

        {/* where am I */}
        <div className="absolute inset-x-3 top-3 z-20 flex items-start gap-2 pr-16">
          <span className="corner-chip px-3 py-1.5 font-display text-sm font-bold">
            {ROOMS[roomIndex(room)]?.icon} {roomName}
          </span>
          {history.length > 0 && (
            <button type="button" onClick={back} className="corner-chip px-3 py-1.5 text-xs font-extrabold">
              ↩ {t("Voltar")}
            </button>
          )}
        </div>
        {room === "delicias" && c.carousel.length > 0 && (
          <button type="button" onClick={() => p.openJar(0)} className="tag-btn absolute bottom-3 left-1/2 z-20 -translate-x-1/2">
            🫙 {t("Ver todas")}
          </button>
        )}
        {room === "top" && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
            <div className="explore-hero paper-card pointer-events-auto max-w-sm px-4 py-3 text-center">
              <h1 className="font-display text-3xl font-black leading-none text-ink">
                <span className="text-honey-ink">Bee</span>scoitices
              </h1>
              {c.heroTitle && <p className="mt-1 font-display text-sm italic text-ink">{t(c.heroTitle)}</p>}
              <p className="sr-only">{t(c.heroSubtitle)}</p>
            </div>
          </div>
        )}
        {room === "sobre" && <p className="sr-only">{t(c.aboutTitle)}: {t(c.aboutText)}</p>}

        {room !== "contato" && <MobileBee t={t} active={roomIndex(room)} image={c.beeImage} pos={[bx, by]} line={line} contained />}
      </div>

      {/* walking controls: a paper strip at the bottom, out of the art's way */}
      <div className="explore-controls relative z-30 flex shrink-0 items-center justify-center gap-3" inert={paused || undefined}>
        <button type="button" onClick={() => look(-1)} disabled={busy} className="walk-btn" aria-label={t("Olhar para a esquerda")}>
          <ArrowGlyph dir="l" />
        </button>
        <button
          type="button"
          onClick={forward}
          disabled={busy}
          className={`walk-btn walk-btn--go ${ahead || farewell ? "" : "walk-btn--blocked"}`}
          aria-label={farewell ? t("Sair da casa — Volte sempre") : ahead ? `${t(ahead.via)} — ${t(ROOMS[roomIndex(ahead.to)]?.label ?? "")}` : t("Não há passagem nessa direção")}
        >
          <span aria-hidden className="walk-steps">👣</span>
          <span className="walk-label">{farewell ? t("Sair") : ahead ? t(ROOMS[roomIndex(ahead.to)]?.label ?? "") : "—"}</span>
        </button>
        <button type="button" onClick={() => look(1)} disabled={busy} className="walk-btn" aria-label={t("Olhar para a direita")}>
          <ArrowGlyph dir="r" />
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {t("Você está em")}: {roomName}. {ahead ? `${t(ahead.via)}: ${t(ROOMS[roomIndex(ahead.to)]?.label ?? "")}` : ""}
      </p>
          </section>
  );
}

/** Hand-drawn looking arrow (wobbly stroke, like ink on paper). */
function ArrowGlyph({ dir }: { dir: "l" | "r" }) {
  return (
    <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden style={{ transform: dir === "l" ? "scaleX(-1)" : undefined }}>
      <path d="M7 21c7-.6 15-1.4 23-.6M22 11.5c3.4 3 6.4 6 8.6 8.9-2.6 3-5.4 6-8.8 8.6" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
