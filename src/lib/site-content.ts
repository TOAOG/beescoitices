import { useEffect, useState } from "react";
import heroDefault from "@/assets/hero-bee.jpg";
import g1 from "@/assets/gallery-1.jpg";
import g2 from "@/assets/gallery-2.jpg";
import g3 from "@/assets/gallery-3.jpg";
import g4 from "@/assets/gallery-4.jpg";

export type GalleryItem = { id: string; src: string; caption: string };

export type SiteContent = {
  brand: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCta: string;
  heroImage: string;
  aboutTitle: string;
  aboutText: string;
  gallery: GalleryItem[];
  contactTitle: string;
  contactText: string;
  whatsappNumber: string;
  whatsappMessage: string;
};

export const defaultContent: SiteContent = {
  brand: "Beescoitices",
  heroTitle: "Doces & Salgados que dão um zumbido de felicidade 🐝",
  heroSubtitle:
    "Direto da nossa colmeia para a sua mesa: brigadeiros, bolos de mel, salgadinhos e muito mais — feitos com carinho e mel de verdade.",
  heroCta: "Fazer pedido pelo WhatsApp",
  heroImage: heroDefault,
  aboutTitle: "Quem somos?",
  aboutText:
    "A Beescoitices nasceu do amor por doces caseiros e pela natureza. Inspirados nas abelhinhas trabalhadoras, criamos receitas únicas que misturam o sabor do mel com a tradição brasileira de doces e salgados. Cada produto é feito artesanalmente, com ingredientes selecionados, para adoçar momentos especiais e abastecer festas inesquecíveis.",
  gallery: [
    { id: "1", src: g1, caption: "Donut de mel" },
    { id: "2", src: g2, caption: "Salgadinhos quentinhos" },
    { id: "3", src: g3, caption: "Bolo de mel" },
    { id: "4", src: g4, caption: "Caixa de brigadeiros" },
  ],
  contactTitle: "Entre em contato",
  contactText: "Faça seu pedido ou tire dúvidas pelo WhatsApp. Respondemos rapidinho!",
  whatsappNumber: "5511999999999",
  whatsappMessage: "Olá Beescoitices! Gostaria de fazer um pedido 🍯",
};

const STORAGE_KEY = "beescoitices:content:v1";

function read(): SiteContent {
  if (typeof window === "undefined") return defaultContent;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultContent;
    const parsed = JSON.parse(raw);
    return { ...defaultContent, ...parsed };
  } catch {
    return defaultContent;
  }
}

export function saveContent(content: SiteContent) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
  window.dispatchEvent(new Event("beesuki:content"));
}

export function resetContent() {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event("beesuki:content"));
}

export function useSiteContent() {
  const [content, setContent] = useState<SiteContent>(defaultContent);
  useEffect(() => {
    setContent(read());
    const handler = () => setContent(read());
    window.addEventListener("beesuki:content", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("beesuki:content", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);
  return content;
}

export function buildWhatsappUrl(number: string, message: string) {
  const clean = number.replace(/\D/g, "");
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export const ADMIN_USER = "Beescoitices";
export const ADMIN_PASS = "Dreemurr10!";
const AUTH_KEY = "beescoitices:auth";

export function login(user: string, pass: string) {
  if (user === ADMIN_USER && pass === ADMIN_PASS) {
    sessionStorage.setItem(AUTH_KEY, "1");
    return true;
  }
  return false;
}
export function logout() {
  sessionStorage.removeItem(AUTH_KEY);
}
export function isLoggedIn() {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(AUTH_KEY) === "1";
}