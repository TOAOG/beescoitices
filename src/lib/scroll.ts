type ScrollerLike = { scrollTo: (y: number, opts?: { duration?: number; immediate?: boolean }) => void };

let scroller: ScrollerLike | null = null;

export function setScroller(s: ScrollerLike | null) {
  scroller = s;
}

export function smoothScrollTo(y: number, immediate = false) {
  if (typeof window === "undefined") return;
  if (scroller && !immediate) scroller.scrollTo(y, { duration: 1.8 });
  else window.scrollTo({ top: y, behavior: immediate ? "auto" : "smooth" });
}
