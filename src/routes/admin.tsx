import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import {
  isLoggedIn,
  login,
  logout,
  saveContent,
  useSiteContentState,
  type GalleryItem,
  type SiteContent,
} from "@/lib/site-content";
import porchFallback from "@/assets/house/porch.webp";
import kitchenFallback from "@/assets/house/kitchen.webp";
import tableFallback from "@/assets/house/table.webp";
import pantryFallback from "@/assets/house/pantry.webp";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [
    { title: "Admin — Beescoitices" },
    { name: "description", content: "Administração do conteúdo e das ilustrações da casa Beescoitices." },
    { property: "og:title", content: "Admin — Beescoitices" },
    { property: "og:description", content: "Administração do conteúdo e das ilustrações da casa Beescoitices." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminPage,
});

function AdminPage() {
  const [authed, setAuthed] = useState(false);
  useEffect(() => setAuthed(isLoggedIn()), []);
  return authed ? <AdminEditor onLogout={() => setAuthed(false)} /> : <LoginForm onSuccess={() => setAuthed(true)} />;
}

function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm border-2 border-secondary">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl">
            🐝 Beescoitices Admin
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (login(user, pass)) {
                toast.success("Bem-vindo(a)!");
                onSuccess();
              } else {
                setErr("Usuário ou senha inválidos");
              }
            }}
            className="space-y-4"
          >
            <div>
              <Label htmlFor="u">Usuário</Label>
              <Input id="u" value={user} onChange={(e) => setUser(e.target.value)} autoFocus />
            </div>
            <div>
              <Label htmlFor="p">Senha</Label>
              <Input id="p" type="password" value={pass} onChange={(e) => setPass(e.target.value)} />
            </div>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <Button type="submit" className="w-full">Entrar</Button>
            <Link to="/" className="block text-center text-sm text-muted-foreground hover:text-accent">
              ← Voltar ao site
            </Link>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function readAsDataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

/**
 * Redimensiona e comprime a imagem no navegador antes de guardar.
 * Isso reduz o payload em ~10-30x, deixando o "Salvar" muito mais rápido
 * e evitando erros por conteúdo grande demais.
 */
async function fileToDataUrl(file: File, maxSize = 1400): Promise<string> {
  const original = await readAsDataUrl(file);
  if (typeof document === "undefined") return original;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = original;
    });
    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return original;
    ctx.drawImage(img, 0, 0, w, h);
    // PNG transparente mantém alpha em webp; webp é bem menor que png/jpeg.
    const out = canvas.toDataURL("image/webp", 0.82);
    return out.startsWith("data:image/webp") && out.length < original.length
      ? out
      : original;
  } catch {
    return original;
  }
}

type HouseImageKey = "housePorchImage" | "houseKitchenImage" | "houseTableImage" | "housePantryImage";

function HouseImageField({
  field,
  label,
  fileName,
  value,
  fallback,
  onChange,
}: {
  field: HouseImageKey;
  label: string;
  fileName: string;
  value: string;
  fallback: string;
  onChange: (key: HouseImageKey, value: string) => void;
}) {
  const inputId = `house-image-${field}`;
  const current = value || fallback;
  return (
    <div className="rounded-lg border bg-background/60 p-4">
      <Label htmlFor={inputId}>{label}</Label>
      <div className="mt-3 grid gap-4 sm:grid-cols-[minmax(0,16rem)_1fr] sm:items-start">
        <img src={current} alt={`Ilustração atual: ${label}`} className="aspect-[3/2] w-full rounded-md border object-cover" />
        <div className="flex min-w-0 flex-col gap-2">
          <input
            id={inputId}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) onChange(field, await fileToDataUrl(file, 1536));
              e.target.value = "";
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <label htmlFor={inputId} className="cursor-pointer">Substituir imagem</label>
            </Button>
            <Button asChild variant="outline" size="sm">
              <a href={current} download={fileName} target="_blank" rel="noopener noreferrer">Baixar atual</a>
            </Button>
            {value && (
              <Button variant="ghost" size="sm" onClick={() => onChange(field, "")}>
                Restaurar original
              </Button>
            )}
          </div>
          <Input
            aria-label={`URL da imagem: ${label}`}
            placeholder="ou cole uma URL"
            value={value.startsWith("data:") ? "" : value}
            onChange={(e) => onChange(field, e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            {value ? "Imagem personalizada pronta para salvar." : "Usando a ilustração original."}
          </p>
        </div>
      </div>
    </div>
  );
}

function AdminEditor({ onLogout }: { onLogout: () => void }) {
  const { content: current, loaded } = useSiteContentState();
  const [draft, setDraft] = useState<SiteContent>(current);
  const dirty = useRef(false);
  // Keep mirroring the persisted content until the user starts editing, so the
  // editor always shows what is really saved (server state arrives async).
  useEffect(() => {
    if (!dirty.current) setDraft(current);
  }, [current, loaded]);
  const heroFileRef = useRef<HTMLInputElement>(null);

  const update = <K extends keyof SiteContent>(k: K, v: SiteContent[K]) => {
    dirty.current = true;
    setDraft((d) => ({ ...d, [k]: v }));
  };

  const updateGallery = (id: string, patch: Partial<GalleryItem>) => {
    dirty.current = true;
    setDraft((d) => ({
      ...d,
      gallery: d.gallery.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
  };

  const removeGallery = (id: string) => {
    dirty.current = true;
    setDraft((d) => ({ ...d, gallery: d.gallery.filter((g) => g.id !== id) }));
  };

  const addGallery = () => {
    dirty.current = true;
    setDraft((d) => ({
      ...d,
      gallery: [
        ...d.gallery,
        { id: crypto.randomUUID(), src: "", caption: "Nova imagem", description: "" },
      ],
    }));
  };

  const addCarousel = async (file: File) => {
    const src = await fileToDataUrl(file);
    dirty.current = true;
    setDraft((d) => ({ ...d, carousel: [...d.carousel, src] }));
  };
  const removeCarousel = (idx: number) => {
    dirty.current = true;
    setDraft((d) => ({ ...d, carousel: d.carousel.filter((_, i) => i !== idx) }));
  };

  const moveCarousel = (from: number, to: number) => {
    if (from === to || to < 0) return;
    dirty.current = true;
    setDraft((d) => {
      const next = [...d.carousel];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return { ...d, carousel: next };
    });
  };

  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    const toastId = toast.loading("Salvando alterações…");
    const res = await saveContent(draft);
    setSaving(false);
    if (res.ok) {
      dirty.current = false;
      setLastSavedAt(new Date());
      toast.success("Alterações salvas com sucesso!", { id: toastId });
    } else {
      const msg = res.error?.includes("Senha")
        ? "Sessão expirada: entre novamente para salvar."
        : res.error || "Erro desconhecido ao salvar.";
      setSaveError(msg);
      toast.error(`Não foi possível salvar: ${msg}`, { id: toastId });
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      {!loaded ? (
        <div className="flex items-center justify-center gap-2 bg-primary/20 py-2 text-center text-sm">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-secondary border-t-transparent" />
          Sincronizando conteúdo salvo…
        </div>
      ) : (
        <div className="bg-muted py-2 text-center text-xs text-muted-foreground">
          {saveError
            ? `⚠️ ${saveError}`
            : lastSavedAt
              ? `✅ Salvo às ${lastSavedAt.toLocaleTimeString("pt-BR")}`
              : dirty.current
                ? "✏️ Alterações não salvas"
                : "✅ Conteúdo sincronizado com o servidor"}
        </div>
      )}
      <header className="sticky top-0 z-10 border-b border-border bg-secondary text-secondary-foreground">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <h1 className="flex items-center gap-2 text-xl font-bold">🐝 Painel Beescoitices</h1>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/">Ver site</Link>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                logout();
                onLogout();
              }}
            >
              Sair
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto space-y-6 px-4 py-8">
        <Card>
          <CardHeader><CardTitle>Marca</CardTitle></CardHeader>
          <CardContent>
            <Label>Nome da marca</Label>
            <Input value={draft.brand} onChange={(e) => update("brand", e.target.value)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Hero (Topo da página)</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Título</Label>
              <Textarea value={draft.heroTitle} onChange={(e) => update("heroTitle", e.target.value)} />
            </div>
            <div>
              <Label>Subtítulo</Label>
              <Textarea value={draft.heroSubtitle} onChange={(e) => update("heroSubtitle", e.target.value)} />
            </div>
            <div>
              <Label>Texto do botão</Label>
              <Input value={draft.heroCta} onChange={(e) => update("heroCta", e.target.value)} />
            </div>
            <div>
              <Label>Imagem do hero</Label>
              <div className="mt-2 flex items-start gap-4">
                <img src={draft.heroImage} alt="hero" className="h-32 w-48 rounded-lg border object-cover" />
                <div className="flex flex-col gap-2">
                  <input
                    ref={heroFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) update("heroImage", await fileToDataUrl(f));
                    }}
                  />
                  <Button variant="outline" onClick={() => heroFileRef.current?.click()}>
                    Enviar imagem
                  </Button>
                  <Input
                    placeholder="ou cole uma URL"
                    value={draft.heroImage.startsWith("data:") ? "" : draft.heroImage}
                    onChange={(e) => update("heroImage", e.target.value)}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Galeria — Cardápio</CardTitle>
              <Button size="sm" onClick={addGallery}>+ Adicionar</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Título da seção</Label>
                <Input value={draft.galleryTitle} onChange={(e) => update("galleryTitle", e.target.value)} />
              </div>
              <div>
                <Label>Subtítulo da seção</Label>
                <Input value={draft.gallerySubtitle} onChange={(e) => update("gallerySubtitle", e.target.value)} />
              </div>
            </div>
            {draft.gallery.map((g) => (
              <div key={g.id} className="flex items-start gap-4 rounded-lg border p-3">
                {g.src ? (
                  <img src={g.src} alt={g.caption} className="h-24 w-24 rounded-md border object-cover" />
                ) : (
                  <div className="grid h-24 w-24 place-items-center rounded-md border bg-muted text-muted-foreground">
                    sem imagem
                  </div>
                )}
                <div className="flex-1 space-y-2">
                  <Input
                    placeholder="Legenda"
                    value={g.caption}
                    onChange={(e) => updateGallery(g.id, { caption: e.target.value })}
                  />
                  <Textarea
                    placeholder="Descrição do doce/salgado"
                    value={g.description}
                    onChange={(e) => updateGallery(g.id, { description: e.target.value })}
                  />
                  <div className="flex gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      id={`f-${g.id}`}
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) updateGallery(g.id, { src: await fileToDataUrl(f) });
                      }}
                    />
                    <Button asChild variant="outline" size="sm">
                      <label htmlFor={`f-${g.id}`} className="cursor-pointer">Enviar imagem</label>
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => removeGallery(g.id)}>
                      Remover
                    </Button>
                  </div>
                  <Input
                    placeholder="ou URL da imagem"
                    value={g.src.startsWith("data:") ? "" : g.src}
                    onChange={(e) => updateGallery(g.id, { src: e.target.value })}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Quem somos?</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Título</Label>
              <Input value={draft.aboutTitle} onChange={(e) => update("aboutTitle", e.target.value)} />
            </div>
            <div>
              <Label>Texto</Label>
              <Textarea
                rows={6}
                value={draft.aboutText}
                onChange={(e) => update("aboutText", e.target.value)}
              />
            </div>
            <div>
              <Label>Imagem PNG (Quem somos)</Label>
              <div className="mt-2 flex items-start gap-4">
                {draft.aboutImage ? (
                  <img src={draft.aboutImage} alt="about" className="h-32 w-32 rounded-lg border object-contain bg-muted" />
                ) : (
                  <div className="grid h-32 w-32 place-items-center rounded-lg border bg-muted text-xs text-muted-foreground">sem imagem</div>
                )}
                <div className="flex flex-col gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    id="about-img"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) update("aboutImage", await fileToDataUrl(f));
                    }}
                  />
                  <Button asChild variant="outline">
                    <label htmlFor="about-img" className="cursor-pointer">Enviar PNG</label>
                  </Button>
                  <Input
                    placeholder="ou cole uma URL"
                    value={draft.aboutImage.startsWith("data:") ? "" : draft.aboutImage}
                    onChange={(e) => update("aboutImage", e.target.value)}
                  />
                  {draft.aboutImage && (
                    <Button variant="outline" size="sm" onClick={() => update("aboutImage", "")}>
                      Remover
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Carrossel (abaixo de "Quem somos?")</CardTitle>
              <div>
                <input
                  type="file"
                  accept="image/*"
                  id="carousel-add"
                  className="hidden"
                  multiple
                  onChange={async (e) => {
                    const files = Array.from(e.target.files ?? []);
                    for (const f of files) await addCarousel(f);
                    e.target.value = "";
                  }}
                />
                <Button asChild size="sm">
                  <label htmlFor="carousel-add" className="cursor-pointer">+ Adicionar imagens</label>
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Título da seção</Label>
                <Input value={draft.carouselTitle} onChange={(e) => update("carouselTitle", e.target.value)} />
              </div>
              <div>
                <Label>Subtítulo da seção</Label>
                <Input value={draft.carouselSubtitle} onChange={(e) => update("carouselSubtitle", e.target.value)} />
              </div>
            </div>
            {draft.carousel.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma imagem no carrossel ainda.</p>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">
                  Arraste as imagens para reordenar. A ordem só é aplicada ao site depois de salvar.
                </p>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                  {draft.carousel.map((src, i) => (
                    <div
                      key={`${i}-${src.slice(-20)}`}
                      draggable
                      onDragStart={() => setDragIdx(i)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setOverIdx(i);
                      }}
                      onDragLeave={() => setOverIdx((o) => (o === i ? null : o))}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIdx !== null) moveCarousel(dragIdx, i);
                        setDragIdx(null);
                        setOverIdx(null);
                      }}
                      onDragEnd={() => {
                        setDragIdx(null);
                        setOverIdx(null);
                      }}
                      className={`relative cursor-grab rounded-md ring-offset-2 transition active:cursor-grabbing ${
                        dragIdx === i ? "opacity-40" : ""
                      } ${overIdx === i && dragIdx !== i ? "ring-2 ring-accent" : ""}`}
                    >
                      <img
                        src={src}
                        alt=""
                        draggable={false}
                        className="pointer-events-none aspect-square w-full rounded-md border object-cover"
                      />
                      <span className="absolute left-1 top-1 rounded bg-secondary/90 px-1.5 text-xs font-bold text-secondary-foreground">
                        {i + 1}
                      </span>
                      <Button
                        variant="destructive"
                        size="sm"
                        className="absolute right-1 top-1 h-6 px-2 text-xs"
                        onClick={() => removeCarousel(i)}
                      >
                        ✕
                      </Button>
                      <div className="mt-1 flex justify-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-6 px-2 text-xs"
                          disabled={i === 0}
                          onClick={() => moveCarousel(i, i - 1)}
                        >
                          ←
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-6 px-2 text-xs"
                          disabled={i === draft.carousel.length - 1}
                          onClick={() => moveCarousel(i, i + 1)}
                        >
                          →
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Abelhinha voadora 🐝</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Imagem PNG da abelhinha</Label>
              <div className="mt-2 flex items-start gap-4">
                {draft.beeImage ? (
                  <img src={draft.beeImage} alt="bee" className="h-20 w-20 rounded-lg border object-contain bg-muted" />
                ) : (
                  <div className="grid h-20 w-20 place-items-center rounded-lg border bg-muted text-xs text-muted-foreground">sem PNG</div>
                )}
                <div className="flex flex-col gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    id="bee-img"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) update("beeImage", await fileToDataUrl(f));
                    }}
                  />
                  <Button asChild variant="outline">
                    <label htmlFor="bee-img" className="cursor-pointer">Enviar PNG</label>
                  </Button>
                  <Input
                    placeholder="ou cole uma URL"
                    value={draft.beeImage.startsWith("data:") ? "" : draft.beeImage}
                    onChange={(e) => update("beeImage", e.target.value)}
                  />
                  {draft.beeImage && (
                    <Button variant="outline" size="sm" onClick={() => update("beeImage", "")}>
                      Remover
                    </Button>
                  )}
                </div>
              </div>
            </div>
            <div>
              <Label>Intervalo entre voos (segundos)</Label>
              <Input
                type="number"
                min={5}
                value={draft.beeIntervalSec}
                onChange={(e) => update("beeIntervalSec", Number(e.target.value) || 20)}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ilustrações da casa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="text-sm text-muted-foreground">
              Baixe a arte atual para editar ou envie uma nova imagem. Use proporção 3:2 (paisagem); as áreas interativas continuam nas posições da arte original. Clique em “Salvar alterações” ao terminar.
            </p>
            <HouseImageField field="housePorchImage" label="Casa e varanda" fileName="beescoitices-varanda.webp" value={draft.housePorchImage} fallback={porchFallback} onChange={update} />
            <HouseImageField field="houseKitchenImage" label="Cozinha" fileName="beescoitices-cozinha.webp" value={draft.houseKitchenImage} fallback={kitchenFallback} onChange={update} />
            <HouseImageField field="houseTableImage" label="Mesa" fileName="beescoitices-mesa.webp" value={draft.houseTableImage} fallback={tableFallback} onChange={update} />
            <HouseImageField field="housePantryImage" label="Despensa" fileName="beescoitices-despensa.webp" value={draft.housePantryImage} fallback={pantryFallback} onChange={update} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Contato (WhatsApp)</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Título da seção</Label>
              <Input value={draft.contactTitle} onChange={(e) => update("contactTitle", e.target.value)} />
            </div>
            <div>
              <Label>Texto</Label>
              <Textarea value={draft.contactText} onChange={(e) => update("contactText", e.target.value)} />
            </div>
            <div>
              <Label>Número (com DDI, só dígitos — ex: 5511999999999)</Label>
              <Input
                value={draft.whatsappNumber}
                onChange={(e) => update("whatsappNumber", e.target.value)}
              />
            </div>
            <div>
              <Label>Mensagem pré-preenchida</Label>
              <Textarea
                value={draft.whatsappMessage}
                onChange={(e) => update("whatsappMessage", e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        <div className="sticky bottom-4 flex justify-end gap-3">
          <input
            type="file"
            accept="application/json"
            id="import-json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const text = await f.text();
                const data = JSON.parse(text) as Partial<SiteContent>;
                setDraft((d) => ({ ...d, ...data }));
                toast.success("JSON importado. Clique em Salvar para aplicar.");
              } catch {
                toast.error("Arquivo inválido.");
              }
              e.target.value = "";
            }}
          />
          <Button asChild variant="outline">
            <label htmlFor="import-json" className="cursor-pointer">Importar JSON</label>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              const blob = new Blob([JSON.stringify(draft, null, 2)], {
                type: "application/json",
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "beescoitices-content.json";
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Exportar JSON
          </Button>
          <Button variant="outline" disabled={saving} onClick={() => setDraft(current)}>
            Descartar
          </Button>
          <Button size="lg" disabled={saving || !loaded} onClick={handleSave}>
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Salvando…
              </span>
            ) : (
              "💾 Salvar alterações"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}