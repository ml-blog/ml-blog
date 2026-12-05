// 건물 안: 도서관 · 실험실 · 참여자 연구실
import { DECOR_SIZE, DEFAULT_LAB, FOOTPRINT, labConfig, labImage, type DecorType, type FurnitureType, type LabConfig } from "./lab";
import type { Building, Interactable, Rect, Seat, TownAuthor, TownPost } from "./types";
import { T, postsByCategory } from "./world";

// 방 안 물건. lab.ts 의 가구 종류 + 도서관·실험실 전용 물건
export type ItemType =
  | FurnitureType
  | Exclude<DecorType, "window"> // 연구실 벽 장식 (액자·시계·포스터)
  | "catshelf" // 도서관 카테고리 책장
  | "readtable" // 도서관 열람 테이블
  | "kiosk" // 논문 검색대
  | "window" // 창문 (벽)
  | "flaskshelf" // 실험 도구 선반 (벽)
  | "bench" // 실험대
  | "fridge"
  | "opinion"; // 의견 게시판

export type RoomItem = { type: ItemType; rect: Rect; color?: string; label?: string; image?: string };

export type Room = {
  kind: Building["kind"];
  scene: string; // "library" | "exp" | "lab:<id>"
  building: Building;
  title: string;
  color: string;
  author?: TownAuthor;
  w: number;
  h: number;
  wallH: number;
  wall: string;
  floor: string;
  floorStyle: "wood" | "tile" | "plain";
  config: LabConfig;
  furniture: RoomItem[];
  board: Rect | null; // 연구실 코르크 게시판
  papers: { post: TownPost; rect: Rect }[];
  shelves: { category: string; url: string; posts: TownPost[]; rect: Rect }[];
  seats: Seat[];
  door: Rect;
  solids: Rect[];
  interactables: Interactable[];
  spawn: { x: number; y: number };
};

export const WALL_ITEMS: ItemType[] = ["window", "flaskshelf", "frame", "clock", "poster"];

// 방 틀: 크기, 벽, 출입문
function frame(b: Building, wT: number, hT: number, wallPx: number, extra: Partial<Room>): Room {
  const W = Math.round(wT) * T;
  const H = Math.round(hT) * T;
  const door = { x: W / 2 - T, y: H - T, w: T * 2, h: T };
  return {
    kind: b.kind,
    scene: b.id,
    building: b,
    title: b.label,
    color: b.color,
    author: b.author,
    w: W,
    h: H,
    wallH: wallPx,
    wall: "#f6eedf",
    floor: "#dcb98c",
    floorStyle: b.kind === "exp" ? "tile" : "wood",
    config: {},
    furniture: [],
    board: null,
    papers: [],
    shelves: [],
    seats: [],
    door,
    solids: [
      { x: 0, y: 0, w: W, h: wallPx },
      { x: -T, y: 0, w: T + 6, h: H },
      { x: W - 6, y: 0, w: T, h: H },
      { x: 0, y: H - 4, w: door.x, h: T },
      { x: door.x + door.w, y: H - 4, w: W - door.x - door.w, h: T },
      { x: 0, y: H + 4, w: W, h: T },
    ],
    interactables: [{ kind: "exit", rect: door }],
    spawn: { x: W / 2, y: H - T * 2.2 },
    ...extra,
  };
}

function place(room: Room, type: ItemType, rect: Rect, opts: { solid?: boolean; color?: string; label?: string; image?: string } = {}) {
  room.furniture.push({ type, rect, color: opts.color, label: opts.label, image: opts.image });
  if (opts.solid ?? !WALL_ITEMS.includes(type)) room.solids.push(rect);
}

function addSeat(room: Room, s: Seat) {
  room.seats.push(s);
  room.interactables.push({ kind: "seat", rect: { x: s.x - 14, y: s.y - 20, w: 28, h: 24 }, seat: s });
}

// 테이블 둘레 의자 (위·아래)
function tableSeats(room: Room, r: Rect, n: number, scope: string | null, above = true) {
  for (let i = 0; i < n; i++) {
    const x = r.x + (r.w / n) * (i + 0.5);
    if (above) addSeat(room, { x, y: r.y - 7, scope });
    addSeat(room, { x, y: r.y + r.h + 15, scope });
  }
}

// ---------- 도서관 ----------
export function buildLibrary(b: Building, posts: TownPost[], minW: number, minH: number, catUrl: (c: string) => string): Room {
  const cats = postsByCategory(posts);
  const SW = 3.4;
  const shelvesW = Math.max(1, cats.length) * (SW + 0.6) - 0.6;
  const wT = Math.max(18, shelvesW + 7, minW / T);
  const hT = Math.max(13, minH / T);
  const wallH = Math.round(T * 4.4);
  const room = frame(b, wT, hT, wallH, { wall: "#f3e6cf", floor: "#d6b088" });
  const W = room.w;
  const H = room.h;

  // 뒷벽 책장 (카테고리마다 하나)
  const x0 = W / 2 - (shelvesW * T) / 2;
  cats.forEach(([category, ps], i) => {
    const rect = { x: x0 + i * (SW + 0.6) * T, y: wallH, w: SW * T, h: T * 0.7 };
    const sorted = [...ps].sort((a, z) => z.date.localeCompare(a.date));
    place(room, "catshelf", rect, { label: category });
    room.shelves.push({ category, url: catUrl(category), posts: sorted, rect });
    room.interactables.push({ kind: "catshelf", rect, category, url: catUrl(category), posts: sorted });
  });
  // 창문
  if (x0 > T * 4.4) {
    place(room, "window", { x: T * 1.2, y: wallH - T * 3.2, w: T * 2.6, h: T * 2 });
    place(room, "window", { x: W - T * 3.8, y: wallH - T * 3.2, w: T * 2.6, h: T * 2 });
  }
  // 검색대
  const kiosk = { x: T * 1.2, y: wallH + T * 1.4, w: T * 1.4, h: T * 0.8 };
  place(room, "kiosk", kiosk);
  room.interactables.push({ kind: "kiosk", rect: kiosk });

  // 열람 테이블 + 초록 러그
  const n = Math.max(1, Math.min(3, Math.floor((W / T - 4) / 7)));
  const tw = 5 * T;
  const gap = 2 * T;
  const tx0 = W / 2 - (n * tw + (n - 1) * gap) / 2;
  const ty = Math.min(wallH + T * 4.2, H - T * 4.6);
  place(room, "rug", { x: tx0 - T, y: ty - T * 1.3, w: n * tw + (n - 1) * gap + T * 2, h: T * 4 }, { solid: false, color: "#8fb889" });
  for (let i = 0; i < n; i++) {
    const r = { x: tx0 + i * (tw + gap), y: ty, w: tw, h: T * 1.4 };
    place(room, "readtable", r);
    tableSeats(room, r, 3, null);
  }
  // 화분
  place(room, "plant", { x: T * 0.9, y: H - T * 2.2, w: T, h: T * 0.7 });
  place(room, "plant", { x: W - T * 1.9, y: H - T * 2.2, w: T, h: T * 0.7 });
  if (cats.length) {
    place(room, "plant", { x: x0 - T * 1.4, y: wallH + 4, w: T, h: T * 0.7 });
    place(room, "plant", { x: x0 + shelvesW * T + T * 0.4, y: wallH + 4, w: T, h: T * 0.7 });
  }
  return room;
}

// ---------- 실험실 (의견을 남기는 곳) ----------
export function buildExp(b: Building, minW: number, minH: number): Room {
  const wT = Math.max(19, minW / T);
  const hT = Math.max(13, minH / T);
  const wallH = Math.round(T * 4.4);
  const room = frame(b, wT, hT, wallH, { wall: "#ece8f3", floor: "#d9d4e2" });
  const W = room.w;
  const H = room.h;

  const board = { x: W / 2 - T * 3.5, y: wallH, w: T * 7, h: T * 0.6 };
  place(room, "opinion", board);
  room.interactables.push({ kind: "opinion", rect: board });
  place(room, "window", { x: T * 1.2, y: wallH - T * 3.2, w: T * 2.6, h: T * 2 });
  place(room, "flaskshelf", { x: W - T * 6.4, y: wallH - T * 2.6, w: T * 3, h: T * 1.6 });
  place(room, "fridge", { x: W - T * 2.6, y: wallH, w: T * 1.6, h: T * 0.9 });

  // 실험대 두 개 + 의자
  const by = Math.min(wallH + T * 4, H - T * 4.4);
  for (const bx of [W / 2 - T * 7.5, W / 2 + T * 3.5]) {
    const r = { x: bx, y: by, w: T * 4, h: T * 1.2 };
    place(room, "bench", r);
    tableSeats(room, r, 2, null, false);
  }
  place(room, "plant", { x: T * 0.9, y: H - T * 2.2, w: T, h: T * 0.7 });
  place(room, "plant", { x: W - T * 1.9, y: H - T * 2.2, w: T, h: T * 0.7 });
  return room;
}

// ---------- 참여자 연구실 ----------
export function buildLab(b: Building, minW: number, minH: number): Room {
  const author = b.author!;
  const cfg = labConfig(author.id);
  const posts = [...b.posts].sort((a, z) => z.date.localeCompare(a.date));
  const PW = 58;
  const PH = 72;
  const n = posts.length;
  const maxCols = Math.max(3, Math.floor((Math.max(18, minW / T) - 8) * (T / PW)));
  const cols = Math.max(1, Math.min(n, maxCols));
  const rows = Math.max(1, Math.ceil(n / cols));
  const size = cfg.size ?? {};
  const wT = Math.max(16, (cols * PW) / T + 6, minW / T, Math.min(80, size.w ?? 0));
  const boardW = cols * PW + 16;
  const boardH = rows * PH + 12;
  const boardY = 36;
  const wallH = n ? Math.max(T * 4, Math.ceil((boardY + boardH + 22) / T) * T) : T * 4;
  const hT = Math.max(wallH / T + 9, minH / T, Math.min(60, size.h ?? 0));
  const room = frame(b, wT, hT, wallH, {
    config: cfg,
    wall: cfg.wall ?? DEFAULT_LAB.wall,
    floor: cfg.floor ?? DEFAULT_LAB.floor,
    floorStyle: cfg.floorStyle ?? "wood",
  });
  const W = room.w;
  const H = room.h;

  if (n) {
    const board = { x: W / 2 - boardW / 2, y: boardY, w: boardW, h: boardH };
    room.board = board;
    posts.forEach((post, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, n - row * cols);
      const rx = W / 2 - (inRow * PW) / 2;
      const rect = { x: rx + col * PW + 6, y: board.y + 8 + row * PH, w: PW - 12, h: 60 };
      room.papers.push({ post, rect });
      // 벽 아래쪽에서 다가가면 집을 수 있게 바닥 쪽 띠를 상호작용 영역으로 둔다
      room.interactables.push({ kind: "shelf", rect: { x: rect.x, y: wallH - 6, w: rect.w, h: 6 }, post });
    });
  }

  // 뒷벽 장식: 벽 안에 들어오게 맞추고, 논문 게시판과 겹치면 옆으로 비켜 둔다
  for (const d of cfg.decor ?? []) {
    const ds = DECOR_SIZE[d.type];
    if (!ds) {
      console.warn(`[town] ${author.id}/lab.ts: 없는 벽 장식 종류 "${d.type}"`);
      continue;
    }
    const w = Math.min((d.w ?? ds.w) * T, W - 16);
    const h = Math.min((d.h ?? ds.h) * T, wallH - 44);
    let x = Math.max(8, Math.min(W - 8 - w, W / 2 + d.x * T - w / 2));
    const y = Math.max(10, Math.min(wallH - 40 - h, d.y * T));
    const bd = room.board;
    if (bd && x < bd.x + bd.w + 14 && x + w > bd.x - 14 && y < bd.y + bd.h + 8) {
      x = x + w / 2 < bd.x + bd.w / 2 ? bd.x - 14 - w : bd.x + bd.w + 14;
      x = Math.max(8, Math.min(W - 8 - w, x));
    }
    place(room, d.type, { x, y, w, h }, { solid: false, color: d.color, label: d.text, image: labImage(author.id, d.image) });
  }

  for (const f of cfg.furniture ?? DEFAULT_LAB.furniture) {
    const fp = FOOTPRINT[f.type];
    if (!fp) {
      console.warn(`[town] ${author.id}/lab.ts: 없는 가구 종류 "${f.type}"`);
      continue;
    }
    const sized = f.type === "rug" || f.type === "image";
    const w = Math.min((sized && f.w ? f.w : fp.w) * T, W - 16);
    const h = Math.min((sized && f.h ? f.h : fp.h) * T, H - wallH - T * 3);
    let x = Math.max(8, Math.min(W - 8 - w, W / 2 + f.x * T));
    // 화이트보드가 논문 게시판 바로 아래를 막으면 게시판 오른쪽으로 비켜 둔다
    if (f.type === "whiteboard" && room.board) {
      const bd = room.board;
      if (x < bd.x + bd.w + 12 && x + w > bd.x - 12) x = Math.min(W - 8 - w, bd.x + bd.w + 16);
    }
    const y = Math.max(wallH + (f.type === "rug" ? 0 : 6), Math.min(H - T * 2.6 - h, wallH + f.y * T));
    const rect = { x, y, w, h };
    place(room, f.type, rect, {
      solid: f.type === "image" ? (f.solid ?? true) : fp.solid,
      color: f.color,
      image: f.type === "image" ? labImage(author.id, f.image) : undefined,
    });
    if (f.type === "whiteboard") room.interactables.push({ kind: "memo", rect, lab: author.id });
    if (f.type === "desk") addSeat(room, { x: x + w / 2, y: y + h + 15, scope: author.id });
    if (f.type === "table") tableSeats(room, rect, 3, author.id);
    if (f.type === "sofa")
      for (const k of [0.3, 0.7]) addSeat(room, { x: x + w * k, y: y + h - 2, z: y + h + 1, up: { x: x + w * k, y: y + h + 18 }, scope: author.id });
  }
  return room;
}
