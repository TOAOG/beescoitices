/**
 * The house as a graph of rooms. Every passage here exists in the artwork
 * (door, chair, drawer). Desktop and mobile controllers both read this.
 */
export type RoomId = "top" | "sobre" | "galeria" | "delicias" | "contato";
export type Heading = "left" | "center" | "right";
export const HEADINGS: Heading[] = ["left", "center", "right"];

export type Passage = {
  to: RoomId;
  /** what the visitor walks through, shown on the forward button */
  via: string;
  /** point in the artwork (% of the 3:2 art) the camera walks into */
  at: [number, number];
  /** heading assumed when arriving */
  enter: Heading;
  transition: "door" | "chair" | "drawer" | "walk";
};

export type RoomNode = {
  /** horizontal focus (% of the art) for each heading the camera can look at */
  focus: Partial<Record<Heading, number>>;
  passages: Partial<Record<Heading, Passage>>;
};

export const HOUSE: Record<RoomId, RoomNode> = {
  top: {
    focus: { left: 18, center: 50, right: 82 },
    passages: { center: { to: "sobre", via: "Entrar pela porta", at: [50, 38], enter: "center", transition: "door" } },
  },
  sobre: {
    focus: { left: 14, center: 50, right: 84 },
    passages: { left: { to: "galeria", via: "Puxar a cadeira", at: [4, 66], enter: "center", transition: "chair" } },
  },
  galeria: {
    focus: { left: 20, center: 50, right: 80 },
    passages: {
      left: { to: "sobre", via: "Levantar pela cadeira da esquerda", at: [3, 52], enter: "left", transition: "chair" },
      right: { to: "delicias", via: "Levantar pela cadeira da direita", at: [97, 52], enter: "right", transition: "chair" },
    },
  },
  delicias: {
    focus: { left: 16, center: 62, right: 88 },
    passages: {
      left: { to: "sobre", via: "Sair pela porta verde", at: [3, 45], enter: "center", transition: "door" },
      center: { to: "contato", via: "Abrir a gaveta", at: [64, 89], enter: "center", transition: "drawer" },
      right: { to: "galeria", via: "Sentar na cadeira", at: [95, 80], enter: "right", transition: "chair" },
    },
  },
  contato: { focus: { center: 50 }, passages: {} },
};

/** Headings this room actually has, in left→right order. */
export function headingsOf(room: RoomId): Heading[] {
  return HEADINGS.filter((h) => HOUSE[room].focus[h] !== undefined);
}

/** Turn one step; returns null when there is nothing more to see that way. */
export function turn(room: RoomId, heading: Heading, dir: -1 | 1): Heading | null {
  const hs = headingsOf(room);
  const next = hs[hs.indexOf(heading) + dir];
  return next ?? null;
}

export function passageAt(room: RoomId, heading: Heading): Passage | null {
  return HOUSE[room].passages[heading] ?? null;
}

export function passagesFrom(room: RoomId): (Passage & { heading: Heading })[] {
  return HEADINGS.flatMap((h) => {
    const p = HOUSE[room].passages[h];
    return p ? [{ ...p, heading: h }] : [];
  });
}
