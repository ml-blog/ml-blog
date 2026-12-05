import presetList from "../../avatars/avatars.json";
// 아바타 = 그림 후보 하나(preset) + 동그란 배경색(bg). 옷·머리 꾸미기는 없다.
// 후보 그림: src/avatars/<id>.png + avatars.json → python3 scripts/avatarSheet.py --all
//   public/avatars/presets/<id>.png  프로필 사진 (128칸 픽셀, 투명)
//   public/avatars/sprites/<id>.png  마을에서 걷는 상반신 (104칸 격자)
// 참여자가 직접 만든 그림(--person <id>)은 public/avatars/people/<id>.png · <id>-walk.png
import { hash } from "./world";

// 마을의 내 이름·캐릭터를 저장하는 localStorage 키 (글쓰기 화면의 프로필 사진과 같이 쓴다)
export const TOWN_ME_KEY = "ml-blog-town-me";

export type AvatarPreset = string;
export type Look = {
  // 그림 캐릭터 후보 id
  preset: AvatarPreset;
  // 참여자가 직접 만든 그림 (참여자 id). preset 보다 먼저 쓴다
  own?: string;
  // 그림 뒤 동그란 배경색 (#rrggbb). 없으면 후보마다 정해 둔 색
  bg?: string;
};

const avatarList = presetList as {
  backgrounds: { id: string; name: string; color: string }[];
  avatars: { id: string; name?: string; paws?: string; bg?: string }[];
};
// 배경색 후보: profile.json 의 avatar.background 에 id(예: "mint") 나 "#rrggbb" 를 적는다
export const BACKGROUNDS = avatarList.backgrounds;
export const DEFAULT_BG = BACKGROUNDS[0]?.color ?? "#ececef";
// 배경 id 나 #rrggbb → #rrggbb (모르는 값이면 undefined)
export const bgColor = (v: unknown) =>
  typeof v !== "string"
    ? undefined
    : /^#[0-9a-f]{6}$/i.test(v)
      ? v.toLowerCase()
      : BACKGROUNDS.find((b) => b.id === v)?.color;
export const AVATAR_PRESETS: Record<string, { name: string; paws?: string; bg: string }> = Object.fromEntries(
  avatarList.avatars.map((p) => [p.id, { name: p.name || p.id, bg: bgColor(p.bg) ?? DEFAULT_BG, ...(p.paws ? { paws: p.paws } : {}) }]),
);
export const PRESET_IDS: AvatarPreset[] = Object.keys(AVATAR_PRESETS);
const isPreset = (v: unknown): v is AvatarPreset => typeof v === "string" && Object.hasOwn(AVATAR_PRESETS, v);

export const presetLook = (id: AvatarPreset): Look => ({ preset: id, bg: AVATAR_PRESETS[id]?.bg });
// 같은 seed 면 늘 같은 후보 (손님·프로필을 안 정한 참여자)
export const presetFromSeed = (seed: string): Look => presetLook(PRESET_IDS[hash(seed) % PRESET_IDS.length]);
export const randomLook = (): Look => presetFromSeed(String(Math.random()));

// 저장돼 있던(또는 다른 사람이 보낸) 값 중 올바른 것만 쓰고, 후보가 없으면 fallback
export function cleanLook(raw: unknown, fallback: Look): Look {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const base = isPreset(r.preset) ? presetLook(r.preset) : fallback;
  const bg = bgColor(r.background ?? r.bg);
  const own = typeof r.own === "string" && /^[a-z0-9][a-z0-9-]*$/.test(r.own) ? r.own : undefined;
  return { ...base, ...(bg ? { bg } : {}), ...(own ? { own } : {}) };
}

// profile.json 의 avatar → 모습. preset 을 안 적었으면 id 로 정해지는 후보
export const profileLook = (raw: unknown, id: string): Look => cleanLook(raw, presetFromSeed(id));

// 프로필 사진·걷는 그림 주소 (직접 만든 그림 → 후보 그림 순)와 사진 뒤 배경색
export const presetPhotoUrl = (id: AvatarPreset) => `/avatars/presets/${id}.png`;
export const pictureOf = (look: Look) =>
  look.own
    ? { photo: `/avatars/people/${look.own}.png`, walk: `/avatars/people/${look.own}-walk.png`, bg: look.bg ?? DEFAULT_BG }
    : { photo: presetPhotoUrl(look.preset), walk: `/avatars/sprites/${look.preset}.png`, bg: look.bg ?? AVATAR_PRESETS[look.preset]?.bg ?? DEFAULT_BG };

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// ---------- 마을에서 걷는 그림 캐릭터 ----------
const P = 2; // 마을 픽셀 하나 = 2px (다리·그림자)
const WALK_CELL = 0.5; // 걷는 그림 한 칸 = 월드 0.5 (화면 1px, 고해상도 화면 2px). 원래 해상도 층에 그려 흐려지지 않는다

const pictures = new Map<string, HTMLImageElement>();
// 불러오다 끊기거나 실패한 그림은 잠시 뒤 다시 받는다.
// (실패한 그림을 그대로 들고 있으면 그 캐릭터는 이름표만 뜨고 몸이 영영 안 그려진다)
const retryAt = new Map<string, number>();
function picture(url: string): HTMLImageElement | null {
  let img = pictures.get(url);
  if (!img && Date.now() >= (retryAt.get(url) ?? 0)) {
    img = new Image();
    img.onerror = () => {
      pictures.delete(url);
      retryAt.set(url, Date.now() + 1500);
    };
    img.src = url;
    pictures.set(url, img);
  }
  return img && img.complete && img.naturalWidth ? img : null;
}

// 꾸미기 창·버튼에 쓰는 프로필 사진 주소
export const photoUrl = (look: Look) => pictureOf(look).photo;
// 그림을 불러온 뒤에 할 일 (꾸미기 창 다시 그리기 등)
export function whenPictureReady(look: Look, fn: () => void) {
  const url = pictureOf(look).photo;
  picture(url);
  const img = pictures.get(url);
  if (img && !(img.complete && img.naturalWidth)) img.addEventListener("load", fn, { once: true });
}

// 마을은 월드를 저해상도 층에 그린다. 캐릭터 그림은 그 층에 그리면 흐려지니, game.ts 가 hiResDraw 를 정해 두면
// 그림만 따로 모아 원래 해상도로 덧그린다 (글자와 같은 방식)
type Blit = (ctx: CanvasRenderingContext2D, img: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => boolean;
let hiResDraw: Blit | null = null;
export const setHiResDraw = (fn: Blit | null) => {
  hiResDraw = fn;
};
const blit: Blit = (ctx, img, sx, sy, sw, sh, dx, dy, dw, dh) => {
  if (hiResDraw?.(ctx, img, sx, sy, sw, sh, dx, dy, dw, dh)) return true;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  return true;
};

// 사람 캐릭터 전신 그림. 단위는 모두 그림 칸이고, 자세(서기·왼발·오른발·앉기)마다 한 번 만들어 두고 다시 쓴다.
//  1) 동그란 사진의 둥근 아래 끝(CUT 칸)을 자르고, 둥근 아래 외곽선은 지운다
//  2) 그 뒤에 옷의 대표 색으로 웃옷 아랫단(밝은 면·어두운 면·1칸 외곽선)을 그려 몸통을 잇는다
//  3) 골반·바지·신발을 같은 칸 크기로 붙인다
type Pose = "stand" | "left" | "right" | "sit";
const CUT = 8;
const UP = 12; // 웃옷 아랫단이 사진 뒤로 올라가는 칸
const HEM = 10; // 사진 아래로 내려오는 웃옷 칸
const LEG = 22; // 웃옷 아래 끝 ~ 발바닥
const SIT_LEG = 12;
const BOB = 4; // 걸을 때 몸이 들썩이는 높이
const LIFT = 4; // 걸을 때 드는 발 높이
const LINE = "#3b2d26";
const PANTS = ["#34405e", "#46557c", "#28314a"]; // 바탕·밝은 면·어두운 면
const SHOE = ["#553521", "#74502f"];
const mix = (c: number[], t: number, k: number) => `rgb(${c.map((v) => Math.round(v + (t - v) * k)).join(",")})`;
const figures = new WeakMap<HTMLImageElement, Map<Pose, HTMLCanvasElement>>();
function figureOf(img: HTMLImageElement, pose: Pose) {
  let byPose = figures.get(img);
  if (!byPose) figures.set(img, (byPose = new Map()));
  const hit = byPose.get(pose);
  if (hit) return hit;
  const w = img.width;
  const sh = img.height - CUT;

  // 1) 잘라 낸 사진 + 옷 대표 색 (아래 6줄 가운데 절반에서 가장 많은 색)
  const top = document.createElement("canvas");
  top.width = w;
  top.height = sh;
  const tg = top.getContext("2d")!;
  tg.drawImage(img, 0, 0);
  const px = tg.getImageData(0, 0, w, sh);
  const d = px.data;
  const lum = (i: number) => d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
  const groups = new Map<number, number[]>();
  for (let y = sh - 6; y < sh; y++)
    for (let x = w >> 2; x < (3 * w) >> 2; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 128 || lum(i) < 70) continue;
      const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
      const g = groups.get(key) ?? [0, 0, 0, 0];
      g[0] += d[i];
      g[1] += d[i + 1];
      g[2] += d[i + 2];
      g[3]++;
      groups.set(key, g);
    }
  const best = [...groups.values()].sort((p, q) => q[3] - p[3])[0] ?? [200, 200, 200, 1];
  const cloth = best.slice(0, 3).map((v) => v / best[3]);
  // 둥근 아래 외곽선 지우기 (아래쪽 16줄 안에서 열마다 맨 아래 어두운 칸 두 개)
  for (let x = 0; x < w; x++) {
    let yb = -1;
    for (let y = sh - 1; y >= 0; y--)
      if (d[(y * w + x) * 4 + 3] >= 128) {
        yb = y;
        break;
      }
    if (yb < sh - 16) continue;
    for (const y of [yb, yb - 1]) if (y >= 0 && lum((y * w + x) * 4) < 90) d[(y * w + x) * 4 + 3] = 0;
  }
  tg.putImageData(px, 0, 0);

  const leg = pose === "sit" ? SIT_LEG : LEG;
  const H = BOB + sh + HEM + 1 + leg;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = H;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const rect = (color: string, x: number, y: number, rw: number, rh: number) => {
    if (rw <= 0 || rh <= 0) return;
    g.fillStyle = color;
    g.fillRect(x, y, rw, rh);
  };
  // 걸음 사이 자세에서는 몸이 BOB 칸 올라간다 (발은 그대로 땅에)
  const t0 = pose === "left" || pose === "right" ? 0 : BOB;
  const base = mix(cloth, 0, 0);
  const light = mix(cloth, 255, 0.18);
  const dark = mix(cloth, 0, 0.22);

  // 2) 웃옷 아랫단: 사진 뒤 UP 칸 + 아래로 HEM 칸 (3줄마다 1칸씩 좁아진다, 맨 아래 2줄은 단)
  const xa = Math.round(w * 0.2);
  const xb = Math.round(w * 0.8) - 1;
  rect(LINE, xa - 1, t0 + sh - UP, xb - xa + 3, UP);
  rect(base, xa, t0 + sh - UP, xb - xa + 1, UP);
  rect(light, xa, t0 + sh - UP, 2, UP);
  rect(dark, xb - 2, t0 + sh - UP, 3, UP);
  let x0 = xa;
  let x1 = xb;
  for (let r = 0; r < HEM; r++) {
    x0 = xa + Math.floor(r / 3);
    x1 = xb - Math.floor(r / 3);
    const y = t0 + sh + r;
    rect(LINE, x0 - 1, y, x1 - x0 + 3, 1);
    rect(r >= HEM - 2 ? dark : base, x0, y, x1 - x0 + 1, 1);
    if (r < HEM - 2) {
      rect(light, x0, y, 2, 1);
      rect(dark, x1 - 2, y, 3, 1);
    }
  }
  const yb = t0 + sh + HEM;
  rect(LINE, x0 - 1, yb, x1 - x0 + 3, 1);

  // 3) 골반 + 다리 두 개 (사이에 2칸 선) + 신발
  let hw = x1 - x0 + 1 - 6;
  hw -= hw % 2;
  const hx = Math.round(w / 2) - hw / 2;
  const hipTop = yb - 1;
  const lw = (hw - 2) / 2;
  const legs: [number, number][] = [
    [hx, pose === "left" ? LIFT : 0],
    [hx + lw + 2, pose === "right" ? LIFT : 0],
  ];
  for (const [lx, up] of legs) rect(LINE, lx - 1, hipTop, lw + 2, H - up - hipTop);
  rect(LINE, hx - 1, hipTop, hw + 2, 4);
  rect(PANTS[0], hx, hipTop, hw, 3);
  for (const [lx, up] of legs) {
    const shoeTop = H - up - 5;
    rect(PANTS[0], lx, hipTop, lw, shoeTop - hipTop - 1);
    rect(PANTS[1], lx + 1, hipTop + 1, 2, shoeTop - hipTop - 3);
    rect(PANTS[2], lx + lw - 3, hipTop, 3, shoeTop - hipTop - 1);
    rect(SHOE[0], lx, shoeTop, lw + 1, 4);
    rect(SHOE[1], lx + 1, shoeTop, lw >> 1, 1);
  }
  // 사진은 맨 위에 (웃옷 아랫단의 윗부분을 덮는다)
  g.drawImage(top, 0, t0);
  byPose.set(pose, c);
  return c;
}

// x,y 는 발 위치. sit 이면 의자에 앉은 모습. 그림을 아직 못 불러왔으면 그림자만 그린다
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
  if (drawPicture(ctx, x, y, look, moving, t, dir, !!opts.sit)) return;
  ctx.fillStyle = "rgba(40,30,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

// 상반신 그림 + 걷는 픽셀 다리. 그림을 아직 못 불러왔으면 false (그림자만 그린다)
function drawPicture(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  look: Look,
  moving: boolean,
  t: number,
  _dir: number,
  sit: boolean,
) {
  const img = picture(pictureOf(look).walk);
  if (!img) return false;
  // 그림 한 칸을 WALK_CELL 만큼 그린다. 모든 캐릭터가 같은 104칸 격자(WALK_CELLS)라 픽셀 크기가 같다
  const k = WALK_CELL;
  const w = img.width * k;
  const frame = moving && !sit ? Math.floor(t * 8) % 4 : 0;
  const bob = sit ? 4 : frame % 2 ? -P : 0;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "rgba(40,30,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // 동물 후보(paws)는 짧고 통통한 털색 다리 + 흰 발, 사람은 바지 + 신발
  const paws: string | undefined = !look.own && look.preset ? AVATAR_PRESETS[look.preset]?.paws : undefined;
  if (paws) {
    // 강아지·고양이: 엎드린 네 발 자세. 옆으로 긴 몸통 위에 얼굴 그림을 얹고, 몸은 가는 방향의 뒤로 늘어진다
    const line = "#3a3238";
    const back = _dir ? -_dir : 1;
    const bx = Math.round(x + back * 14);
    const by = Math.round(y - 7 + (sit ? 2 : 0));
    const stepA = frame === 1 ? 2 : 0;
    const stepB = frame === 3 ? 2 : 0;
    // 꼬리 (살랑살랑)
    const wag = Math.round(Math.sin(t * (moving ? 14 : 4)) * 2);
    ctx.fillStyle = line;
    ctx.fillRect(bx + back * 21 - (back < 0 ? 4 : 0), by - 11 + wag, 5, 10);
    ctx.fillStyle = paws;
    ctx.fillRect(bx + back * 21 - (back < 0 ? 3 : -1), by - 10 + wag, 3, 8);
    // 다리 4개 (몸통 아래로 짧게, 걸을 때 번갈아 든다)
    const leg = (lx: number, lift: number) => {
      const lh = sit ? 2 : 5;
      ctx.fillStyle = line;
      ctx.fillRect(Math.round(lx - 1), by + 3 - lift, 7, lh + 2);
      ctx.fillStyle = paws;
      ctx.fillRect(Math.round(lx), by + 3 - lift, 5, lh - 1);
      ctx.fillStyle = "#fbf7f2";
      ctx.fillRect(Math.round(lx), by + 2 + lh - lift, 5, 2);
    };
    leg(x - 9, stepA);
    leg(x + 4, stepB);
    leg(bx + back * 7 - 2, stepB);
    leg(bx + back * 15 - 2, stepA);
    // 몸통
    ctx.fillStyle = line;
    ctx.beginPath();
    ctx.ellipse(bx, by, 21, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = paws;
    ctx.beginPath();
    ctx.ellipse(bx, by, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fbf7f2";
    ctx.fillRect(bx - 12, by + 3, 24, 2);
    // 얼굴 그림: 몸통 앞쪽 위에 얹는다 (아래 가슴 부분은 몸통에 묻힌다)
    const iw = img.width;
    const ih = Math.round(img.height * 0.82);
    const hx = Math.round(x - w / 2);
    const hy = Math.round(by + 5 - ih * k + (sit ? 0 : bob));
    blit(ctx, img, 0, 0, iw, ih, hx, hy, w, ih * k);
    return true;
  }
  // 사람: 전신 그림(figureOf)을 발 위치에 맞춰 그대로 올린다
  const fig = figureOf(img, sit ? "sit" : frame === 1 ? "left" : frame === 3 ? "right" : "stand");
  const fw = fig.width * k;
  const fh = fig.height * k;
  blit(ctx, fig, 0, 0, fig.width, fig.height, Math.round(x - fw / 2), Math.round(y - fh), fw, fh);
  return true;
}
