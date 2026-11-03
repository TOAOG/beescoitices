import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { SiteContent } from "@/lib/site-content";

type Props = {
  content: SiteContent;
  whatsappUrl: string;
  t: (value: string) => string;
};

const scenes = [
  { id: "varanda", label: "A varanda", number: "01" },
  { id: "cozinha", label: "A cozinha", number: "02" },
  { id: "mesa", label: "A mesa posta", number: "03" },
  { id: "despensa", label: "A despensa", number: "04" },
  { id: "caderno", label: "Nosso caderno", number: "05" },
];

function HouseMark() {
  return (
    <svg viewBox="0 0 720 420" role="img" aria-label="Ilustração de uma cozinha acolhedora com uma colmeia" className="house-mark">
      <defs>
        <pattern id="wallpaper" width="34" height="34" patternUnits="userSpaceOnUse">
          <circle cx="17" cy="17" r="2" fill="#a66b3f" opacity=".22" />
          <path d="M17 7v20M7 17h20" stroke="#a66b3f" strokeWidth="1" opacity=".13" />
        </pattern>
        <linearGradient id="windowLight" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff3bd" />
          <stop offset="1" stopColor="#e9a84f" />
        </linearGradient>
      </defs>
      <path d="M30 390V112Q360 -80 690 112V390Z" fill="#f5dfb4" stroke="#74462f" strokeWidth="8" />
      <path d="M45 145Q360 -34 675 145V380H45Z" fill="url(#wallpaper)" />
      <path d="M65 160V70H230V160" fill="#8b5435" stroke="#74462f" strokeWidth="7" />
      <rect x="78" y="82" width="139" height="65" rx="3" fill="url(#windowLight)" />
      <path d="M147 82V147M78 114H217" stroke="#8b5435" strokeWidth="7" />
      <path d="M485 175V78H635V175" fill="#9a6038" stroke="#74462f" strokeWidth="7" />
      <path d="M500 92H620V160H500Z" fill="#f0c879" />
      <path d="M535 92V160M580 92V160" stroke="#8b5435" strokeWidth="5" />
      <path d="M90 275H630V370H90Z" fill="#9a6038" stroke="#74462f" strokeWidth="8" />
      <path d="M112 291H608V352H112Z" fill="#d8a36a" />
      <path d="M140 370V395M580 370V395" stroke="#74462f" strokeWidth="12" strokeLinecap="round" />
      <path d="M265 275V205Q360 130 455 205V275Z" fill="#f4c65f" stroke="#74462f" strokeWidth="7" />
      <path d="M290 235L310 212L330 235L350 212L370 235L390 212L410 235L430 212" fill="none" stroke="#9a6038" strokeWidth="5" />
      <path d="M315 275V245H405V275" fill="#fff0d0" stroke="#74462f" strokeWidth="5" />
      <path d="M350 245V275" stroke="#74462f" strokeWidth="4" />
      <path d="M255 195Q360 120 465 195" fill="none" stroke="#74462f" strokeWidth="8" strokeLinecap="round" />
      <path d="M335 150Q360 120 385 150" fill="none" stroke="#d18a31" strokeWidth="7" strokeLinecap="round" />
      <circle cx="360" cy="111" r="24" fill="#e6a43d" stroke="#74462f" strokeWidth="5" />
      <path d="M360 87V135M336 111H384" stroke="#fff0d0" strokeWidth="4" />
      <path d="M125 270Q110 230 140 210Q170 230 155 270" fill="#6e8c54" stroke="#49613b" strokeWidth="4" />
      <path d="M585 270Q570 230 600 210Q630 230 615 270" fill="#6e8c54" stroke="#49613b" strokeWidth="4" />
      <path d="M110 280Q140 260 170 280M570 280Q600 260 630 280" stroke="#49613b" strokeWidth="5" fill="none" />
      <path d="M60 385H660" stroke="#74462f" strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}

function BeeGuide() {
  return (
    <span className="house-bee" aria-hidden="true">
      <span className="house-bee-wing house-bee-wing--left" />
      <span className="house-bee-wing house-bee-wing--right" />
      <span className="house-bee-body">🐝</span>
    </span>
  );
}

export function IllustratedHouseExperience({ content, whatsappUrl, t }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeScene, setActiveScene] = useState("varanda");
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const gallery = content.gallery ?? [];
  const extraImages = content.carousel ?? [];
  const products = useMemo(() => gallery, [gallery]);

  useEffect(() => {
    const nodes = scenes.map((scene) => document.getElementById(scene.id)).filter(Boolean) as HTMLElement[];
    if (!nodes.length || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveScene(visible.target.id);
    }, { rootMargin: "-25% 0px -45% 0px", threshold: [0.1, 0.3, 0.55] });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.body.classList.add("house-experience-active");
    return () => document.body.classList.remove("house-experience-active");
  }, []);

  const jumpTo = (id: string) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <main className="house-experience">
      <header className="house-header">
        <a href="#varanda" className="house-brand" aria-label={content.brand}>
          <span className="house-brand-bee">🐝</span>
          <span>{content.brand}</span>
          <small>feito com carinho, como em casa</small>
        </a>
        <nav className={`house-nav ${menuOpen ? "is-open" : ""}`} aria-label="Navegação principal">
          {scenes.map((scene) => (
            <button key={scene.id} type="button" className={activeScene === scene.id ? "is-active" : ""} onClick={() => jumpTo(scene.id)}>
              <span>{scene.number}</span>{t(scene.label)}
            </button>
          ))}
          <Button asChild className="house-nav-order">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">Fazer encomenda ↗</a>
          </Button>
        </nav>
        <button type="button" className="house-menu-toggle" aria-expanded={menuOpen} aria-label={menuOpen ? "Fechar navegação" : "Abrir navegação"} onClick={() => setMenuOpen((open) => !open)}>
          <span /><span />
        </button>
      </header>

      <div className="house-progress" aria-hidden="true"><span style={{ width: `${(scenes.findIndex((scene) => scene.id === activeScene) + 1) / scenes.length * 100}%` }} /></div>

      <section id="varanda" className="house-scene house-entry">
        <div className="house-entry-copy">
          <p className="house-eyebrow"><span>✳</span> um convite para entrar</p>
          <h1>{content.brand}<span>.</span></h1>
          <p className="house-lead">{t(content.heroSubtitle)}</p>
          <div className="house-actions">
            <Button asChild size="lg"><a href={whatsappUrl} target="_blank" rel="noopener noreferrer">{t(content.heroCta)} ↗</a></Button>
            <button type="button" className="house-text-link" onClick={() => jumpTo("mesa")}>Conhecer as delícias <span>↓</span></button>
          </div>
          <p className="house-handnote">Pode chegar. O café está quase pronto.</p>
        </div>
        <div className="house-entry-art">
          <div className="house-sunburst" />
          <HouseMark />
          {content.heroImage && <img className="house-entry-photo" src={content.heroImage} alt={content.heroTitle || content.brand} />}
          <span className="house-sticker house-sticker--one">feito à mão</span>
          <span className="house-sticker house-sticker--two">desde sempre ♡</span>
          <BeeGuide />
        </div>
        <button type="button" className="house-scroll-cue" onClick={() => jumpTo("cozinha")}>Entre na casa <span>↓</span></button>
      </section>

      <section id="cozinha" className="house-scene house-kitchen">
        <div className="house-section-number">02 / O coração da casa</div>
        <div className="house-kitchen-layout">
          <div className="house-kitchen-art" aria-hidden="true">
            <div className="house-kitchen-shelf"><i>✿</i><i>♧</i><i>✿</i></div>
            <div className="house-recipe-card"><span>receita de família</span><strong>Um tantinho<br />de carinho</strong><small>e uma colher de mel</small></div>
            <div className="house-honey-pot"><span>🍯</span></div>
            <div className="house-flower-pot">🌼</div>
          </div>
          <div className="house-prose">
            <p className="house-eyebrow">feito devagar, feito com afeto</p>
            <h2>{t(content.aboutTitle)}</h2>
            <p>{t(content.aboutText)}</p>
            {content.aboutImage && <img className="house-about-photo" src={content.aboutImage} alt={content.aboutTitle} loading="lazy" />}
            <button type="button" className="house-text-link" onClick={() => jumpTo("caderno")}>Conheça nossa história <span>→</span></button>
          </div>
        </div>
      </section>

      <section id="mesa" className="house-scene house-table">
        <div className="house-section-number">03 / A mesa está posta</div>
        <div className="house-scene-heading">
          <p className="house-eyebrow">um lugar para cada vontade</p>
          <h2>{t(content.galleryTitle)}</h2>
          <p>{t(content.gallerySubtitle)}</p>
        </div>
        {products.length ? (
          <div className="house-product-grid">
            {products.map((product, index) => (
              <button type="button" className={`house-product-card ${selectedProduct === index ? "is-selected" : ""}`} key={product.id} onClick={() => setSelectedProduct(selectedProduct === index ? null : index)} aria-expanded={selectedProduct === index}>
                <span className="house-product-image"><img src={product.src} alt={product.caption} loading="lazy" /><i>ver detalhe ↗</i></span>
                <span className="house-product-caption"><small>da nossa cozinha · {String(index + 1).padStart(2, "0")}</small><strong>{t(product.caption)}</strong>{product.description && <span>{t(product.description)}</span>}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="house-empty-note">Estamos preparando a mesa. Em breve, nossas delícias estarão por aqui. 🍯</div>
        )}
      </section>

      <section id="despensa" className="house-scene house-pantry">
        <div className="house-section-number">04 / A despensa da colmeia</div>
        <div className="house-pantry-heading">
          <p className="house-eyebrow">um potinho de cada coisa</p>
          <h2>{t(content.carouselTitle)}</h2>
          <p>{t(content.carouselSubtitle)}</p>
        </div>
        {extraImages.length > 0 && (
          <div className="house-pantry-gallery">
            {extraImages.map((src, index) => (
              <figure key={`${src}-${index}`}><img src={src} alt={`Delícia artesanal Beescoitices ${index + 1}`} loading="lazy" /><figcaption>feito com carinho <span>✳</span></figcaption></figure>
            ))}
          </div>
        )}
        <div className="house-pantry-note"><span>🍯</span><p>Tem sempre espaço para mais uma gostosura.<br /><strong>Escolha a sua e chama a gente!</strong></p></div>
      </section>

      <section id="caderno" className="house-scene house-notebook">
        <div className="house-section-number">05 / Antes de ir...</div>
        <div className="house-notebook-card">
          <div className="house-notebook-stamp">B</div>
          <p className="house-eyebrow">uma última prosa na cozinha</p>
          <h2>{t(content.contactTitle)}</h2>
          <p>{t(content.contactText)}</p>
          <Button asChild size="lg"><a href={whatsappUrl} target="_blank" rel="noopener noreferrer">Chamar no WhatsApp ↗</a></Button>
          <small>Encomendas, festas, presentes e bons momentos.</small>
        </div>
        <footer className="house-footer">
          <span>© {new Date().getFullYear()} {content.brand}</span>
          <span>Feito com ❤ e 🍯 por Giovanni Oliveira</span>
        </footer>
      </section>

      <a className="house-floating-order" href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Fazer encomenda pelo WhatsApp">☏ <span>Encomendar</span></a>
      <div className="house-side-index" aria-label="Progresso da visita">{scenes.map((scene) => <button key={scene.id} type="button" aria-label={scene.label} aria-current={activeScene === scene.id ? "step" : undefined} onClick={() => jumpTo(scene.id)} />)}</div>
    </main>
  );
}
