// 마을 캐릭터: 2등신 픽셀 아바타.
// 헤어·헤어색·안경·모자/액세서리·의상·의상색을 고를 수 있다.
import { hash } from "./world";

// 마을의 내 캐릭터가 저장되는 곳 (Papers 글쓰기에서 프로필 사진을 고르면 여기도 바꾼다)
export const TOWN_ME_KEY = "ml-blog-town-me";

export const HAIRS = ["short", "side", "bun", "long", "fluffy"] as const;
// 머리 색: 검정 #2a2426 · 갈색 #5a3a26 · 밝은 갈색 #8a5a34 · 금발 #e2b86a
export const HAIR_COLORS = ["#2a2426", "#5a3a26", "#8a5a34", "#e2b86a"] as const;
export const GLASSES = ["none", "round", "square", "thin", "sun"] as const;
export const HATS = ["none", "headphones", "cap", "beanie", "cat", "goggles"] as const;
export const OUTFITS = ["labcoat", "hoodie", "sweater", "jacket", "cardigan"] as const;
export const FACES = ["basic", "happy", "focus", "think", "idea", "sleepy"] as const;
// 의상 색: 파랑 #4f6fb0 · 초록 #55a07a · 노랑 #e5b93a · 분홍 #e0607e · 보라 #8f7bc8 · 먹색 #3a3f4a
export const COLORS = ["#4f6fb0", "#55a07a", "#e5b93a", "#e0607e", "#8f7bc8", "#3a3f4a"];

export const LABELS = {
  hair: { short: "짧은 머리", side: "옆가르마", bun: "똥머리", long: "긴 머리", fluffy: "곱슬" },
  glasses: { none: "없음", round: "동그란 안경", square: "네모 안경", thin: "얇은 안경", sun: "선글라스" },
  hat: { none: "없음", headphones: "헤드폰", cap: "모자", beanie: "비니", cat: "고양이 귀", goggles: "고글" },
  outfit: { labcoat: "실험복", hoodie: "후드티", sweater: "스웨터", jacket: "재킷", cardigan: "가디건" },
  face: { basic: "기본", happy: "신남!", focus: "집중!", think: "고민…", idea: "깨달음!", sleepy: "졸림…" },
} as const;

export type Look = {
  color: string; // 의상 색
  hair: (typeof HAIRS)[number];
  hairColor: string;
  glasses: (typeof GLASSES)[number];
  hat: (typeof HATS)[number];
  outfit: (typeof OUTFITS)[number];
  face: (typeof FACES)[number];
};

const pick = <T,>(list: readonly T[], n: number) => list[n % list.length];

// 미리 만들어 둔 캐릭터 후보. profile.json 의 avatar.preset 에 id 를 적으면 그 모습이 되고,
// 다른 항목(hair, color …)을 같이 적으면 그 항목만 바꿔 쓴다.
type PresetLook = Omit<Look, "hairColor"> & { hairColor: (typeof HAIR_COLORS)[number] };
export const AVATAR_PRESETS = {
  scholar: { name: "학자", look: { color: "#4f6fb0", hair: "long", hairColor: "#2a2426", glasses: "round", hat: "none", outfit: "labcoat", face: "basic" } },
  hacker: { name: "해커", look: { color: "#3a3f4a", hair: "short", hairColor: "#2a2426", glasses: "square", hat: "headphones", outfit: "hoodie", face: "focus" } },
  dreamer: { name: "몽상가", look: { color: "#e0607e", hair: "fluffy", hairColor: "#e2b86a", glasses: "none", hat: "cat", outfit: "cardigan", face: "happy" } },
  explorer: { name: "탐험가", look: { color: "#55a07a", hair: "side", hairColor: "#5a3a26", glasses: "none", hat: "cap", outfit: "jacket", face: "idea" } },
  thinker: { name: "사색가", look: { color: "#8f7bc8", hair: "bun", hairColor: "#2a2426", glasses: "thin", hat: "none", outfit: "sweater", face: "think" } },
  nightowl: { name: "올빼미", look: { color: "#3a3f4a", hair: "short", hairColor: "#5a3a26", glasses: "round", hat: "beanie", outfit: "hoodie", face: "sleepy" } },
  tinkerer: { name: "발명가", look: { color: "#e5b93a", hair: "fluffy", hairColor: "#8a5a34", glasses: "none", hat: "goggles", outfit: "labcoat", face: "idea" } },
  cool: { name: "쿨가이", look: { color: "#3a3f4a", hair: "side", hairColor: "#2a2426", glasses: "sun", hat: "none", outfit: "jacket", face: "basic" } },
  sunny: { name: "햇살", look: { color: "#e5b93a", hair: "long", hairColor: "#e2b86a", glasses: "none", hat: "cap", outfit: "sweater", face: "happy" } },
  bookworm: { name: "책벌레", look: { color: "#55a07a", hair: "bun", hairColor: "#5a3a26", glasses: "round", hat: "none", outfit: "cardigan", face: "focus" } },
  kitty: { name: "고양이", look: { color: "#8f7bc8", hair: "short", hairColor: "#2a2426", glasses: "none", hat: "cat", outfit: "hoodie", face: "happy" } },
  professor: { name: "교수님", look: { color: "#4f6fb0", hair: "side", hairColor: "#8a5a34", glasses: "thin", hat: "none", outfit: "labcoat", face: "think" } },
  musician: { name: "음악가", look: { color: "#e0607e", hair: "long", hairColor: "#2a2426", glasses: "none", hat: "headphones", outfit: "jacket", face: "happy" } },
  sleepy: { name: "잠꾸러기", look: { color: "#4f6fb0", hair: "fluffy", hairColor: "#2a2426", glasses: "none", hat: "beanie", outfit: "sweater", face: "sleepy" } },
  engineer: { name: "엔지니어", look: { color: "#e5b93a", hair: "short", hairColor: "#8a5a34", glasses: "square", hat: "goggles", outfit: "jacket", face: "focus" } },
  rookie: { name: "새내기", look: { color: "#55a07a", hair: "bun", hairColor: "#e2b86a", glasses: "none", hat: "none", outfit: "hoodie", face: "idea" } },
} as const satisfies Record<string, { name: string; look: PresetLook }>;
export type AvatarPreset = keyof typeof AVATAR_PRESETS;
export const PRESET_IDS = Object.keys(AVATAR_PRESETS) as AvatarPreset[];

export const lookFromSeed = (seed: string): Look => {
  const h = hash(seed);
  return {
    color: pick(COLORS, h),
    hair: pick(HAIRS, h >>> 4),
    hairColor: HAIR_COLORS[0], // 기본은 검정 머리
    glasses: "none",
    hat: "none",
    outfit: pick(OUTFITS, h >>> 21),
    face: "basic",
  };
};
export const randomLook = (): Look => lookFromSeed(String(Math.random()));

// 저장돼 있던(또는 다른 사람이 보낸) 값 중 올바른 것만 쓰고, 나머지는 fallback
export function cleanLook(raw: unknown, fallback: Look): Look {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  // avatar.preset 이 있으면 그 후보가 기본 모습
  if (typeof r.preset === "string" && r.preset in AVATAR_PRESETS) fallback = { ...AVATAR_PRESETS[r.preset as AvatarPreset].look };
  const hex = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined);
  const one = <T extends string>(v: unknown, list: readonly T[]) => (list.includes(v as T) ? (v as T) : undefined);
  return {
    color: hex(r.color) ?? fallback.color,
    hair: one(r.hair, HAIRS) ?? fallback.hair,
    hairColor: hex(r.hairColor ?? r.hair_color) ?? fallback.hairColor,
    glasses: one(r.glasses, GLASSES) ?? fallback.glasses,
    hat: one(r.hat, HATS) ?? fallback.hat,
    outfit: one(r.outfit, OUTFITS) ?? fallback.outfit,
    face: one(r.face, FACES) ?? fallback.face,
  };
}

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
const hexShade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  return "#" + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("");
};

// ---------- 픽셀 스프라이트 ----------
// 26×32 칸 그림을 글자 지도로 그린다. 바깥 외곽선은 자동으로 두른다.
const MW = 26;
const MH = 32;
const GW = MW + 2;
const GH = MH + 2;
const P = 2; // 픽셀 하나 = 2px
const OL = "#33251f";
const SKIN = "#f7d6bb";
const SKIN_SH = "#e9b99a";

// 머리카락 (h 기본, d 어두운, l 밝은)
const HAIR_MAP: Record<Look["hair"], string[]> = {
  short: [
    "........d...dd...d........",
    "......ddhd.dhhd.dhdd......",
    ".....dhhhhdhhhhdhhhhd.....",
    "....dhhhhhhhllhhhhhhhd....",
    "...dhhhhhhllhhhhhhhhhhd...",
    "...dhhhhhlhhhhhhhhhhhhd...",
    "..dhhhhhhhhhhhhhhhhhhhhd..",
    "..dhhhhhhhhhhhhhhhhhhhhd..",
    "..dhhhhdhhhhhdhhhhdhhhhd..",
    "..dhhhd.dhhhd.dhhd.dhhhd..",
    "..dhhd...dhd...dd...dhhd..",
    "...dhd..............dhd...",
    "...dd................dd...",
  ],
  side: [
    "..........................",
    ".......dddddddddddd.......",
    ".....ddhhhhhhhhhhhhdd.....",
    "....dhhhhhhhhhhhhhhhhd....",
    "...dhhhllllhhhhhhhhhhhd...",
    "...dhhllhhhhhhhhhhhhhhd...",
    "..dhhhhhhhhhhhhhhhhhhhhd..",
    "..dhhhhhhhhhhhhhhhhhhhhd..",
    "..dhhhhhhhhhhhhhhhhhhhhd..",
    "..dhhhhhhhhhhhhhd.dhhhhd..",
    "..dhhhhhhhhd.......dhhhd..",
    "...dhhhd............dhd...",
    "...dhd...............d....",
  ],
  bun: [
    "..........dddddd..........",
    ".........dhhllhhd.........",
    ".........dhhhhhhd.........",
    ".......dddhhhhhhddd.......",
    ".....ddhhhhhhhhhhhhdd.....",
    "....dhhhhllhhhhhhhhhhd....",
    "...dhhhhlhhhhhhhhhhhhhd...",
    "..dhhhhhhhhhhhhhhhhhhhhd..",
    "..dhhhhhhhhhhhhhhhhhhhhd..",
    "..dhhhhhhhhhdhhhhhhhhhhd..",
    "..dhhhd..dhd..dhd..dhhhd..",
    "..dhhd..............dhhd..",
    "..dhd................dhd..",
    "...d..................d...",
  ],
  long: [
    "..........................",
    ".......dddddddddddd.......",
    ".....ddhhhhhhhhhhhhdd.....",
    "....dhhhhhhllhhhhhhhhd....",
    "...dhhhhhllhhhhhhhhhhhd...",
    "...dhhhhlhhhhhhhhhhhhhd...",
    "..dhhhhhhhhhhhhhhhhhhhhd..",
    "..dhhhhhhhhhhhhhhhhhhhhd..",
    "..dhhhhhhhhhhdhhhhhhhhhd..",
    "..dhhhhhhhhhd.dhhhhhhhhd..",
    "..dhhhhd.dhd...dhd.dhhhd..",
    "..dhhhd..............dhhd.",
    "..dhhd................dhd.",
    "..dhhd................dhd.",
    "..dhhd................dhd.",
    "..dhhd................dhd.",
  ],
  fluffy: [
    "......d.dd.dddd.dd.d......",
    "....ddhdhhdhhhhdhhdhdd....",
    "...dhhhhhhhhhhhhhhhhhhd...",
    "..dhhhhlhhhhhllhhhhhhhhd..",
    ".dhhhhllhhhhhhhhhhhhhhhhd.",
    ".dhhhhhhhhhhhhhhhhhhhhhhd.",
    "dhhhhhhhhhhhhhhhhhhhhhhhhd",
    "dhhhdhhhhhhhhhhhhhhhhdhhhd",
    ".dhhhhdhhhdhhhhdhhhdhhhhd.",
    ".dhhhd.dhd.dhhd.dhd.dhhhd.",
    "..dhd...d...dd...d...dhd..",
    "..dhd................dhd..",
    "...d..................d...",
  ],
};

// 얼굴 (k 피부, K 그늘) — 6~17줄
const FACE = [
  "......kkkkkkkkkkkkkk......",
  ".....kkkkkkkkkkkkkkkk.....",
  ".....kkkkkkkkkkkkkkkk.....",
  ".....kkkkkkkkkkkkkkkk.....",
  ".....kkkkkkkkkkkkkkkk.....",
  "....kkkkkkkkkkkkkkkkkk....",
  "....kkkkkkkkkkkkkkkkkK....",
  "....kkkkkkkkkkkkkkkkkK....",
  ".....kkkkkkkkkkkkkkkK.....",
  ".....kkkkkkkkkkkkkkkK.....",
  "......kkkkkkkkkkkkkK......",
  "..........KKKKKK..........",
];

// 옷 (18~26줄). b 기본색, B 그늘, l 밝은, w 흰색, W 흰 그늘, i 안에 입은 옷, c 크림, k 손
const OUTFIT_MAP: Record<Look["outfit"], string[]> = {
  labcoat: [
    "......wwwwwIiiIwwwwW......",
    ".....wwwwwWiiiiWwwwwW.....",
    "....wwWwwwWiiiiWwwwWwW....",
    "....wwWwwwwWiiWwwwwWwW....",
    "....wwWwwwwwiiwwwwwWwW....",
    "....wwWwWWwwiiwwWWwWwW....",
    "....kkWwwwwwiiwwwwwWkk....",
    "......wwwwwwiiwwwwwW......",
    "......WWWWWW..WWWWWW......",
  ],
  hoodie: [
    "......bbBBBBBBBBBBbB......",
    ".....bbbbbbwbbwbbbbbB.....",
    "....bbBbbbbwbbwbbbbBbB....",
    "....bbBbbbbbbbbbbbbBbB....",
    "....bbBbbBBBBBBBBbbBbB....",
    "....bbBbbBbbbbbbBbbBbB....",
    "....kkBbbBBBBBBBBbbBkk....",
    "......bbbbbbbbbbbbbB......",
    "......BBBBBBBBBBBBBB......",
  ],
  sweater: [
    "......bbbbBBBBBBbbbB......",
    ".....bbbbbbBBBBbbbbbB.....",
    "....bbBbbbbbllbbbbbBbB....",
    "....bbBbbbbllllbbbbBbB....",
    "....bbBbbbbbllbbbbbBbB....",
    "....bbBbbbbllllbbbbBbB....",
    "....kkBbbbbbllbbbbbBkk....",
    "......bbbbbbbbbbbbbB......",
    "......BBBBBBBBBBBBBB......",
  ],
  jacket: [
    "......bbbbbwwwwbbbbB......",
    ".....bbbbbBwwwwBbbbbB.....",
    "....bbBbbbBwwwwBbbbBbB....",
    "....bbBbbbBwwwwBbbbBbB....",
    "....bbBbbbBwwwwBbbbBbB....",
    "....bbBBBbBwwwwBbBBBbB....",
    "....kkBbbbBwwwwBbbbBkk....",
    "......bbbbBwwwwBbbbB......",
    "......BBBBBwwwwBBBBB......",
  ],
  cardigan: [
    "......bbbbbccccbbbbB......",
    ".....bbbbbBccccBbbbbB.....",
    "....bbBbbbwccccBbbbBbB....",
    "....bbBbbbBccccBbbbBbB....",
    "....bbBbbbBccccBbbbBbB....",
    "....bbBbbbwccccBbbbBbB....",
    "....kkBbbbBccccBbbbBkk....",
    "......bbbbBccccBbbbB......",
    "......BBBBBBBBBBBBBB......",
  ],
};

type Pose = { frame: number; sit: boolean; eye: number };

function paint(look: Look, pose: Pose): (string | null)[][] {
  const g: (string | null)[][] = Array.from({ length: GH }, () => Array(GW).fill(null));
  const bob = pose.sit ? 2 : pose.frame % 2; // 걸을 때 위아래로 1픽셀, 앉으면 2픽셀 내려앉는다
  const e = pose.eye;
  const set = (x: number, y: number, c: string | null | undefined, dy = bob) => {
    if (!c) return;
    const gx = x + 1;
    const gy = y + 1 + dy;
    if (gx >= 0 && gx < GW && gy >= 0 && gy < GH) g[gy][gx] = c;
  };
  const map = (rows: string[], y0: number, pal: Record<string, string>, dx = 0, dy = bob) =>
    rows.forEach((r, j) => [...r].forEach((ch, i) => set(i + dx, y0 + j, pal[ch], dy)));
  const rect = (x: number, y: number, w: number, h: number, c: string, dy = bob) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c, dy);
  };

  const hc = look.hairColor;
  const hairPal = { h: hc, d: hexShade(hc, -0.16), l: hexShade(hc, 0.14) };
  const hair = HAIR_MAP[look.hair];

  // 긴 머리 뒷부분
  if (look.hair === "long") {
    rect(2, 16, 3, 9, hairPal.h);
    rect(21, 16, 3, 9, hairPal.h);
    rect(2, 16, 1, 9, hairPal.d);
    rect(23, 16, 1, 9, hairPal.d);
  }

  // 다리·신발
  const legPal = { p: "#34405e", P: "#283149", s: "#7a4f33", S: "#553521" };
  if (pose.sit) {
    map(["........pppP..pppP........", ".......sssss..sssss......."], 29, legPal, 0, 0);
  } else {
    const L = pose.frame === 1 ? -1 : 0;
    const R = pose.frame === 3 ? -1 : 0;
    map(["........pppP", "........pppP", ".......sssss", ".......SSSSS"], 27 + L, legPal, 0, 0);
    map(["..............pppP", "..............pppP", "..............sssss", "..............SSSSS"], 27 + R, legPal, 0, 0);
  }

  // 옷
  const c = look.color;
  map(OUTFIT_MAP[look.outfit], 18, {
    b: c,
    B: hexShade(c, -0.13),
    l: hexShade(c, 0.1),
    w: "#f7f7f4",
    W: "#d5d8df",
    i: c,
    I: hexShade(c, -0.13),
    c: "#fff1d6",
    k: SKIN,
  });

  // 얼굴
  map(FACE, 6, { k: SKIN, K: SKIN_SH });
  // 표정: 눈(8~9, 16~17칸)·입·볼
  const EYE = "#2a2020";
  const BLUSH = "#f4a3a0";
  const MOUTH = "#d27f6c";
  const face = look.face;
  for (const ex of [8 + e, 16 + e]) {
    switch (face) {
      case "happy": // ^ ^
        set(ex - 1, 12, EYE);
        set(ex, 11, EYE);
        set(ex + 1, 11, EYE);
        set(ex + 2, 12, EYE);
        break;
      case "focus": // 가늘게 뜬 눈
        rect(ex, 12, 2, 2, EYE);
        rect(ex, 11, 2, 1, SKIN_SH);
        break;
      case "think": // 위를 보는 눈
        rect(ex, 11, 2, 2, EYE);
        set(ex + 1, 11, "#ffffff");
        break;
      case "sleepy": // 감은 눈
        rect(ex, 13, 2, 1, EYE);
        break;
      case "idea": // 반짝이는 큰 눈
        rect(ex, 11, 2, 3, EYE);
        set(ex + 1, 11, "#ffffff");
        set(ex, 13, "#ffffff");
        break;
      default:
        rect(ex, 11, 2, 3, EYE);
        set(ex + 1, 11, "#ffffff");
    }
  }
  const blush = face === "happy" ? "#f28c8c" : BLUSH;
  rect(6 + e, 14, 2, 1, blush);
  rect(18 + e, 14, 2, 1, blush);
  switch (face) {
    case "happy": // 활짝 웃는 입
      rect(11 + e, 15, 4, 1, "#a8483f");
      rect(12 + e, 16, 2, 1, "#e98a86");
      break;
    case "focus": // 꾹 다문 입
      rect(11 + e, 15, 4, 1, MOUTH);
      break;
    case "think": // 삐뚤어진 입 + 땀방울
      set(12 + e, 15, MOUTH);
      set(13 + e, 16, MOUTH);
      set(14 + e, 15, MOUTH);
      rect(19 + e, 11, 1, 2, "#8cc8ee");
      break;
    case "idea": // 동그랗게 벌린 입
      rect(12 + e, 15, 2, 2, "#a8483f");
      break;
    case "sleepy": // 작은 입
      set(12 + e, 16, MOUTH);
      break;
    default:
      rect(12 + e, 15, 2, 1, MOUTH);
  }

  // 머리카락
  map(hair, 0, hairPal);

  // 안경
  const lens = (x: number, col: string, kind: Look["glasses"]) => {
    if (kind === "sun") {
      rect(x, 11, 4, 3, "#2a2626");
      set(x + 1, 11, "#6b6f78");
      rect(x, 10, 4, 1, col);
      return;
    }
    if (kind !== "thin") rect(x + (kind === "round" ? 1 : 0), 10, kind === "round" ? 2 : 4, 1, col);
    rect(x + (kind === "round" ? 1 : 0), 14, kind === "round" ? 2 : 4, 1, col);
    for (let y = kind === "thin" ? 12 : 11; y <= 13; y++) {
      set(x, y, col);
      set(x + 3, y, col);
    }
  };
  if (look.glasses !== "none") {
    const col = look.glasses === "round" ? "#7a4a2a" : look.glasses === "thin" ? "#8d949c" : "#2a2626";
    lens(7 + e, col, look.glasses);
    lens(15 + e, col, look.glasses);
    rect(11 + e, 11, 4, 1, col);
  }

  // 모자·액세서리
  switch (look.hat) {
    case "headphones": {
      const n = "#93a6cc";
      const N = "#6b80a8";
      rect(8, 0, 10, 1, n);
      rect(6, 1, 2, 1, n);
      rect(18, 1, 2, 1, n);
      rect(4, 2, 2, 1, n);
      rect(20, 2, 2, 1, n);
      rect(3, 3, 1, 6, n);
      rect(22, 3, 1, 6, n);
      rect(1, 9, 3, 5, N);
      rect(22, 9, 3, 5, N);
      rect(2, 10, 1, 2, n);
      rect(23, 10, 1, 2, n);
      break;
    }
    case "cap":
      rect(8, 0, 10, 1, "#c9c3e3");
      rect(6, 1, 14, 1, "#c9c3e3");
      rect(4, 2, 18, 5, "#c9c3e3");
      rect(8, 2, 3, 1, "#e6e2f4");
      rect(12, 0, 2, 1, "#a9a1cf");
      rect(3, 7, 20, 1, "#a9a1cf");
      break;
    case "beanie":
      rect(11, 0, 4, 1, "#f6ead2");
      rect(8, 1, 10, 1, "#d9b27a");
      rect(6, 2, 14, 1, "#d9b27a");
      rect(4, 3, 18, 4, "#d9b27a");
      rect(7, 3, 2, 1, "#e8c894");
      rect(3, 7, 20, 2, "#c49a5e");
      for (let x = 4; x < 23; x += 2) rect(x, 7, 1, 2, "#b0884f");
      break;
    case "cat": {
      const k = "#2b2626";
      for (const [x, w] of [
        [5, 1],
        [5, 2],
        [5, 3],
        [5, 4],
      ] as const) {
        const y = w - 1;
        rect(x, y, w, 1, k);
        rect(21 - w, y, w, 1, k);
      }
      rect(6, 2, 1, 2, "#f2a5a0");
      rect(19, 2, 1, 2, "#f2a5a0");
      break;
    }
    case "goggles":
      rect(2, 6, 22, 1, "#7a5534");
      rect(6, 4, 6, 4, "#c9a25a");
      rect(14, 4, 6, 4, "#c9a25a");
      rect(7, 5, 4, 2, "#bfe3f2");
      rect(15, 5, 4, 2, "#bfe3f2");
      set(7, 5, "#ffffff");
      set(15, 5, "#ffffff");
      break;
  }

  // 외곽선: 빈 칸 중 칠한 칸과 맞닿은 곳 (대각선 포함하지 않음)
  const out = g.map((r) => r.slice());
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      if (g[y][x]) continue;
      if (g[y - 1]?.[x] || g[y + 1]?.[x] || g[y][x - 1] || g[y][x + 1]) out[y][x] = OL;
    }
  return out;
}

// 프로필 사진용 SVG: 마을 캐릭터와 똑같은 픽셀을 그대로 옮긴다 (빌드 때·브라우저 어디서나)
// crop: bust = 머리~어깨(정사각형), full = 전신
const mixWhite = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.round(c + (255 - c) * k);
  return "#" + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("");
};
export function avatarSvg(look: Look, opts: { crop?: "bust" | "full"; background?: boolean; title?: string } = {}) {
  const g = paint(look, { frame: 0, sit: false, eye: 0 });
  const crop = opts.crop ?? "bust";
  const rows = crop === "bust" ? GW : GH; // 머리~어깨를 정사각형으로
  const out: string[] = [];
  if (opts.background !== false) out.push(`<rect width="${GW}" height="${rows}" fill="${mixWhite(look.color, 0.82)}"/>`);
  for (let y = 0; y < rows; y++) {
    let x = 0;
    while (x < GW) {
      const c = g[y]?.[x];
      if (!c) {
        x++;
        continue;
      }
      let x2 = x + 1;
      while (x2 < GW && g[y][x2] === c) x2++;
      out.push(`<rect x="${x}" y="${y}" width="${x2 - x}" height="1" fill="${c}"/>`);
      x = x2;
    }
  }
  const title = opts.title ? `<title>${opts.title.replace(/[<&>]/g, "")}</title>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GW} ${rows}" shape-rendering="crispEdges" role="img">${title}${out.join("")}</svg>`;
}
export const avatarDataUrl = (look: Look, opts: Parameters<typeof avatarSvg>[1] = {}) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(avatarSvg(look, opts))}`;

const cache = new Map<string, HTMLCanvasElement>();
function sprite(look: Look, pose: Pose) {
  const key = `${look.color}|${look.hair}|${look.hairColor}|${look.glasses}|${look.hat}|${look.outfit}|${look.face}|${pose.frame}|${pose.sit}|${pose.eye}`;
  let c = cache.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = GW * P;
  c.height = GH * P;
  const ctx = c.getContext("2d")!;
  const g = paint(look, pose);
  for (let y = 0; y < GH; y++)
    for (let x = 0; x < GW; x++) {
      if (!g[y][x]) continue;
      ctx.fillStyle = g[y][x]!;
      ctx.fillRect(x * P, y * P, P, P);
    }
  if (cache.size > 400) cache.clear();
  cache.set(key, c);
  return c;
}

// 꾸미기 창에서 쓰는 미리보기 이미지 (part: 머리 쪽만 / 몸 쪽만 / 전체)
export function previewUrl(look: Look, part: "head" | "body" | "full" = "full", scale = 2) {
  const s = sprite(look, { frame: 0, sit: false, eye: 0 });
  const [y0, h] = part === "head" ? [0, 19] : part === "body" ? [17, 17] : [0, GH];
  const c = document.createElement("canvas");
  c.width = GW * scale;
  c.height = h * scale;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s, 0, y0 * P, GW * P, h * P, 0, 0, GW * scale, h * scale);
  return c.toDataURL();
}

// x,y 는 발 위치. sit 이면 의자에 앉은 모습.
export function drawPerson(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  look: Look,
  moving: boolean,
  t: number,
  dir: number,
  opts: { sit?: boolean; seed?: string } = {},
) {
  const sit = !!opts.sit;
  ctx.fillStyle = "rgba(40,30,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const frame = moving && !sit ? Math.floor(t * 8) % 4 : 0;
  const eye = dir > 0 ? 1 : dir < 0 ? -1 : 0;
  const s = sprite(look, { frame, sit, eye });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(s, Math.round(x - (GW * P) / 2), Math.round(y - (GH - 2) * P + 2));
}
