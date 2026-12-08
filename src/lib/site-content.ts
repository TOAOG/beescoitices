import { useEffect, useState } from "react";
import { get as idbGet, set as idbSet, del as idbDel } from "idb-keyval";
import { getSiteContent, saveSiteContentFn } from "./site-content.functions";

export type GalleryItem = {
  id: string;
  src: string;
  caption: string;
  description: string;
};

export type SiteContent = {
  brand: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCta: string;
  heroImage: string;
  aboutTitle: string;
  aboutText: string;
  aboutImage: string;
  galleryTitle: string;
  gallerySubtitle: string;
  gallery: GalleryItem[];
  carouselTitle: string;
  carouselSubtitle: string;
  carousel: string[];
  contactTitle: string;
  contactText: string;
  whatsappNumber: string;
  whatsappMessage: string;
  beeImage: string;
  beeIntervalSec: number;
  housePorchImage: string;
  houseKitchenImage: string;
  houseTableImage: string;
  housePantryImage: string;
};

export const defaultContent: SiteContent = {
  brand: "Beescoitices",
  heroTitle: "Doces & Salgados que dão um zumbido de felicidade 🐝",
  heroSubtitle:
    "Direto da nossa colmeia para a sua mesa: brigadeiros, bolos de mel, salgadinhos e muito mais — feitos com carinho e mel de verdade.",
  heroCta: "Fazer pedido pelo WhatsApp",
  heroImage: "",
  aboutTitle: "Quem somos?",
  aboutText:
    "A Beescoitices nasceu do amor por doces caseiros e pela natureza. Inspirados nas abelhinhas trabalhadoras, criamos receitas únicas que misturam o sabor do mel com a tradição brasileira de doces e salgados. Cada produto é feito artesanalmente, com ingredientes selecionados, para adoçar momentos especiais e abastecer festas inesquecíveis.",
  aboutImage: "",
  galleryTitle: "Nossa Colmeia de Sabores",
  gallerySubtitle: "Uma seleção das nossas delícias mais pedidas.",
  gallery: [],
  carouselTitle: "Mais delícias",
  carouselSubtitle: "Arraste para explorar ou clique para ampliar.",
  carousel: [],
  contactTitle: "Entre em contato",
  contactText: "Faça seu pedido ou tire dúvidas pelo WhatsApp. Respondemos rapidinho!",
  whatsappNumber: "5511999999999",
  whatsappMessage: "Olá Beescoitices! Gostaria de fazer um pedido 🍯",
  beeImage: "",
  beeIntervalSec: 20,
  housePorchImage: "",
  houseKitchenImage: "",
  houseTableImage: "",
  housePantryImage: "",
};

const STORAGE_KEY = "beescoitices:content:v1";

let cache: SiteContent = defaultContent;
let loaded = false;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  // Migrate any legacy localStorage payload, then load from IndexedDB.
  try {
    const legacy = localStorage.getItem(STORAGE_KEY);
    if (legacy) {
      cache = { ...defaultContent, ...JSON.parse(legacy) };
    }
  } catch {
    // ignore
  }
  // Optimistic: use IDB cache first (fast paint), then fetch server state.
  idbGet(STORAGE_KEY)
    .then((v) => {
      if (v && typeof v === "object") {
        cache = { ...defaultContent, ...(v as Partial<SiteContent>) };
        listeners.forEach((fn) => fn());
      }
    })
    .catch(() => {});
  getSiteContent()
    .then((res) => {
      const server = res?.content as Partial<SiteContent> | null;
      if (server && typeof server === "object" && Object.keys(server).length > 0) {
        cache = { ...defaultContent, ...server };
        idbSet(STORAGE_KEY, cache).catch(() => {});
      }
    })
    .catch((e) => {
      console.warn("getSiteContent failed, using local cache", e);
    })
    .finally(() => {
      loaded = true;
      listeners.forEach((fn) => fn());
    });
}

export async function saveContent(
  content: SiteContent,
): Promise<{ ok: boolean; error?: string }> {
  const password = sessionStorage.getItem(AUTH_PASS_KEY) ?? "";
  try {
    await saveSiteContentFn({
      data: { password, content: content as unknown as { [k: string]: never } },
    });
    cache = content;
    listeners.forEach((fn) => fn());
    try { await idbSet(STORAGE_KEY, content); } catch { /* ignore */ }
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    return { ok: true };
  } catch (e) {
    console.error("saveContent failed", e);
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: msg };
  }
}

export async function resetContent() {
  cache = defaultContent;
  listeners.forEach((fn) => fn());
  try { await idbDel(STORAGE_KEY); } catch { /* ignore */ }
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

export function useSiteContent() {
  // Start from defaultContent so SSR and first client render match.
  // Swap to the persisted cache after mount to avoid hydration mismatches.
  const [content, setContent] = useState<SiteContent>(defaultContent);
  useEffect(() => {
    setContent(cache);
    const fn = () => setContent(cache);
    listeners.add(fn);
    if (loaded) fn();
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return content;
}

/** Same as useSiteContent but also reports whether the server state arrived. */
export function useSiteContentState() {
  const [state, setState] = useState<{ content: SiteContent; loaded: boolean }>({
    content: defaultContent,
    loaded: false,
  });
  useEffect(() => {
    const fn = () => setState({ content: cache, loaded });
    fn();
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return state;
}

export function buildWhatsappUrl(number: string, message: string) {
  const clean = number.replace(/\D/g, "");
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export const ADMIN_USER = "Beescoitices";
export const ADMIN_PASS = "Dreemurr10!";
const AUTH_KEY = "beescoitices:auth";
const AUTH_PASS_KEY = "beescoitices:auth:pass";

export function login(user: string, pass: string) {
  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    sessionStorage.setItem(AUTH_KEY, "1");
    sessionStorage.setItem(AUTH_PASS_KEY, pass);
    return true;
  }
  return false;
}
export function logout() {
  sessionStorage.removeItem(AUTH_KEY);
  sessionStorage.removeItem(AUTH_PASS_KEY);
}
export function isLoggedIn() {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(AUTH_KEY) === "1";
}