// 마을·건물 안 그리기 (아늑한 픽셀풍: 굵은 외곽선 + 따뜻한 색)
import { shade } from "./avatar";
import type { Room, RoomItem } from "./interior";
import type { Rect } from "./types";
import { T, hash, seeded, type Bush, type Tree, type World } from "./world";

export const FONT = '"NanumSquare", sans-serif';
export const OL = "#4b3a33"; // 외곽선

const FIG_COLORS = ["#5b8def", "#f08a5d", "#55b48c", "#c46fd6", "#e5b93a", "#4fb3c8"];
const BOOK_COLORS = ["#c8574d", "#5b7fc4", "#7fae5a", "#e6b84a", "#8f6bb8", "#4fa6b8", "#d98a4e", "#b8647e"];

type Ctx = CanvasRenderingContext2D;

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
// 칠하고 외곽선
function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, r: number | number[] = 0, lw = 2) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = lw;
  ctx.stroke();
}
function poly(ctx: Ctx, pts: number[][], fill: string, lw = 2) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw) {
    ctx.strokeStyle = OL;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}
function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, lw = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw) {
    ctx.strokeStyle = OL;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}
function groundShadow(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  ellipse(ctx, x, y, rx, ry, "rgba(40,30,20,0.18)");
}
const fit = (ctx: Ctx, text: string, max: number) => {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + "…").width > max) s = s.slice(0, -1);
  return s + "…";
};
// 너비 max 안에서 단어 단위로 줄바꿈 (한 단어가 너무 길면 글자 단위로 자른다)
const wrap = (ctx: Ctx, text: string, max: number) => {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= max) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const ch of word) {
      if (line && ctx.measureText(line + ch).width > max) {
        lines.push(line);
        line = "";
      }
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
};
// 이름판 (흰 바탕 + 외곽선)
function plate(ctx: Ctx, cx: number, y: number, text: string, size = 11, fill = "#fffaf0", color = "#3b2d26") {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  const w = ctx.measureText(text).width + 16;
  box(ctx, cx - w / 2, y, w, size + 8, fill, 5);
  ctx.fillStyle = color;
  ctx.fillText(text, cx, y + size + 2);
}

// ================= 마을 바닥 (한 번만 그려 둔다) =================
export function renderBackground(world: World): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = world.w;
  c.height = world.h;
  const ctx = c.getContext("2d")!;
  const rnd = seeded(5);

  // 잔디
  for (let y = 0; y < world.h; y += T)
    for (let x = 0; x < world.w; x += T) {
      ctx.fillStyle = (x / T + y / T) % 2 ? "#a5d47f" : "#9fcf79";
      ctx.fillRect(x, y, T, T);
    }
  for (let i = 0; i < (world.w * world.h) / 600; i++) {
    const x = rnd() * world.w;
    const y = rnd() * world.h;
    ctx.strokeStyle = rnd() > 0.5 ? "#87bd62" : "#bfe39c";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 2, y - 4);
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x + 3, y - 5);
    ctx.stroke();
  }

  // 돌길
  for (const p of world.paths) {
    ctx.fillStyle = "#c5ae86";
    rr(ctx, p.x - 3, p.y - 3, p.w + 6, p.h + 6, 9);
    ctx.fill();
  }
  for (const p of world.paths) {
    ctx.fillStyle = "#eadcbd";
    rr(ctx, p.x, p.y, p.w, p.h, 7);
    ctx.fill();
  }
  for (const p of world.paths) {
    ctx.save();
    rr(ctx, p.x, p.y, p.w, p.h, 7);
    ctx.clip();
    ctx.strokeStyle = "#d8c7a3";
    ctx.lineWidth = 1.5;
    const s = 16;
    for (let y = p.y, row = 0; y < p.y + p.h; y += s, row++)
      for (let x = p.x - (row % 2 ? s / 2 : 0); x < p.x + p.w; x += s) {
        rr(ctx, x + 1.5, y + 1.5, s - 3, s - 3, 4);
        ctx.stroke();
      }
    ctx.restore();
  }

  // 광장: 동그란 벽돌 바닥
  const pz = world.plaza;
  ellipse(ctx, pz.x, pz.y + 4, pz.rx + 6, pz.ry + 6, "#c5ae86");
  ellipse(ctx, pz.x, pz.y, pz.rx, pz.ry, "#efe3cb");
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(pz.x, pz.y, pz.rx, pz.ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = "#dccbaa";
  ctx.lineWidth = 1.5;
  for (let k = 1; k < 9; k++) {
    ctx.beginPath();
    ctx.ellipse(pz.x, pz.y, (pz.rx * k) / 8, (pz.ry * k) / 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 14) {
    ctx.beginPath();
    ctx.moveTo(pz.x + Math.cos(a) * pz.rx * 0.25, pz.y + Math.sin(a) * pz.ry * 0.25);
    ctx.lineTo(pz.x + Math.cos(a) * pz.rx, pz.y + Math.sin(a) * pz.ry);
    ctx.stroke();
  }
  ctx.restore();

  // 연못
  const pd = world.pond;
  ellipse(ctx, pd.x, pd.y + 3, pd.rx + 5, pd.ry + 5, "#b9a27c");
  ellipse(ctx, pd.x, pd.y, pd.rx, pd.ry, "#79c3e6", 2);
  ellipse(ctx, pd.x - pd.rx * 0.25, pd.y - pd.ry * 0.3, pd.rx * 0.5, pd.ry * 0.25, "rgba(255,255,255,0.25)");
  for (const [dx, dy] of [
    [-0.55, 0.3],
    [0.45, -0.25],
    [0.2, 0.45],
  ]) {
    const lx = pd.x + dx * pd.rx;
    const ly = pd.y + dy * pd.ry;
    ctx.fillStyle = "#6fae5a";
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.arc(lx, ly, 8, 0.4, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    if (dx > 0.3) ellipse(ctx, lx + 2, ly - 2, 3, 3, "#f6a5c0");
  }
  // 갈대
  ctx.strokeStyle = "#5f9b46";
  ctx.lineWidth = 2;
  for (const s of [-1, 1])
    for (let k = 0; k < 3; k++) {
      const rx0 = pd.x + s * (pd.rx - 4) - s * k * 5;
      const ry0 = pd.y - pd.ry * 0.3 + k * 6;
      ctx.beginPath();
      ctx.moveTo(rx0, ry0);
      ctx.lineTo(rx0 + s * 2, ry0 - 14);
      ctx.stroke();
      ellipse(ctx, rx0 + s * 2, ry0 - 15, 2, 4, "#8a5a36");
    }

  // 돌
  for (const r of world.rocks) {
    ellipse(ctx, r.x, r.y + 2, r.r + 1, r.r * 0.55, "rgba(40,30,20,0.15)");
    ellipse(ctx, r.x, r.y, r.r, r.r * 0.6, "#b7b2a8", 1.5);
    ellipse(ctx, r.x - r.r * 0.3, r.y - r.r * 0.2, r.r * 0.35, r.r * 0.18, "#d6d2ca");
  }

  // 들꽃
  for (const fl of world.flowers) {
    ctx.fillStyle = "#5f9b46";
    ctx.fillRect(fl.x - 0.5, fl.y, 1.2, 5);
    ctx.fillStyle = fl.color;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(fl.x + Math.cos(a) * 2, fl.y + Math.sin(a) * 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#f6c94a";
    ctx.beginPath();
    ctx.arc(fl.x, fl.y, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

// 연못 위 오리 (매 프레임)
export function drawDuck(ctx: Ctx, pond: World["pond"], t: number) {
  const a = t * 0.25;
  const x = pond.x + Math.cos(a) * pond.rx * 0.55;
  const y = pond.y + Math.sin(a) * pond.ry * 0.45;
  const dir = -Math.sin(a) >= 0 ? 1 : -1;
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 11, 3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ellipse(ctx, x, y, 9, 6, "#ffffff", 1.5);
  ellipse(ctx, x + dir * 7, y - 7, 5, 5, "#ffffff", 1.5);
  ctx.fillStyle = "#f2a33a";
  ctx.fillRect(x + dir * 11 - (dir < 0 ? 4 : 0), y - 7, 4, 2.5);
  ctx.fillStyle = OL;
  ctx.fillRect(x + dir * 8, y - 9, 1.6, 1.6);
}

// ================= 마을 건물 =================
function windowPane(ctx: Ctx, x: number, y: number, w: number, h: number, night: boolean, arch = false) {
  box(ctx, x - 3, y - 3, w + 6, h + 6, "#fffaf0", arch ? [w / 2 + 3, w / 2 + 3, 2, 2] : 3);
  rr(ctx, x, y, w, h, arch ? [w / 2, w / 2, 0, 0] : 1);
  ctx.fillStyle = night ? "#ffd977" : "#a9d6ee";
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fillRect(x + 3, y + h * 0.35, 4, h * 0.4);
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(x + w / 2 - 1, y, 2, h);
  ctx.fillRect(x, y + h * 0.55, w, 2);
}
function door(ctx: Ctx, cx: number, bottom: number, w: number, h: number, color: string, double = false) {
  box(ctx, cx - w / 2, bottom - h, w, h, color, [w / 2, w / 2, 0, 0]);
  if (double) {
    ctx.strokeStyle = OL;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, bottom - h + 4);
    ctx.lineTo(cx, bottom);
    ctx.stroke();
  }
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath();
  ctx.arc(cx + (double ? -4 : w / 4), bottom - h * 0.42, 2, 0, Math.PI * 2);
  if (double) ctx.arc(cx + 4, bottom - h * 0.42, 2, 0, Math.PI * 2);
  ctx.fill();
}
function roofTiles(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string) {
  ctx.strokeStyle = shade(color, -0.12);
  ctx.lineWidth = 1.5;
  for (let y = y0 + 8; y < y1; y += 8) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
  }
}

export function drawLibrary(ctx: Ctx, r: Rect, night: boolean, focused: boolean) {
  const { x, y, w, h } = r;
  const cx = x + w / 2;
  const bottom = y + h;
  const wallTop = y + 62;
  groundShadow(ctx, cx, bottom + 2, w / 2 + 6, 9);
  // 계단
  box(ctx, cx - 34, bottom - 2, 68, 8, "#d6d0c4", 2, 1.5);
  // 벽
  box(ctx, x + 6, wallTop, w - 12, bottom - wallTop, "#f4ead6");
  ctx.fillStyle = "#e3d6bd";
  ctx.fillRect(x + 7, bottom - 10, w - 14, 9);
  // 지붕
  const roof = "#5c7fc4";
  poly(ctx, [[x - 6, wallTop + 4], [x + 22, y + 14], [x + w - 22, y + 14], [x + w + 6, wallTop + 4]], roof);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 6, wallTop + 4);
  ctx.lineTo(x + 22, y + 14);
  ctx.lineTo(x + w - 22, y + 14);
  ctx.lineTo(x + w + 6, wallTop + 4);
  ctx.clip();
  roofTiles(ctx, x - 6, y + 14, x + w + 6, wallTop + 4, roof);
  ctx.restore();
  // 가운데 박공 + 둥근 창
  poly(ctx, [[cx - 54, wallTop + 4], [cx, y - 6], [cx + 54, wallTop + 4]], "#fbf3e2");
  ellipse(ctx, cx, wallTop - 18, 10, 10, night ? "#ffd977" : "#a9d6ee", 2);
  ctx.strokeStyle = "#fffaf0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 10, wallTop - 18);
  ctx.lineTo(cx + 10, wallTop - 18);
  ctx.moveTo(cx, wallTop - 28);
  ctx.lineTo(cx, wallTop - 8);
  ctx.stroke();
  // 기둥
  for (const k of [0.1, 0.32, 0.68, 0.9]) {
    const px = x + w * k;
    box(ctx, px - 6, wallTop + 4, 12, bottom - wallTop - 6, "#fffdf7", 2, 1.5);
    box(ctx, px - 8, wallTop + 2, 16, 5, "#e8dfcc", 1, 1.5);
  }
  // 창문
  for (const k of [0.21, 0.79]) windowPane(ctx, x + w * k - 12, wallTop + 22, 24, 38, night, true);
  // 문
  door(ctx, cx, bottom, 42, 52, "#8b5a34", true);
  // 간판
  plate(ctx, cx, wallTop + 6, "📚 도서관", 12, focused ? "#ffd75e" : "#fffaf0");
}

export function drawExp(ctx: Ctx, r: Rect, t: number, night: boolean, focused: boolean) {
  const { x, y, w, h } = r;
  const cx = x + w / 2;
  const bottom = y + h;
  const wallTop = y + 58;
  groundShadow(ctx, cx, bottom + 2, w / 2 + 6, 9);
  // 굴뚝 + 연기
  box(ctx, x + w - 64, y + 6, 18, 34, "#b9a6d9", 2);
  for (let k = 0; k < 3; k++) {
    const p = (t * 0.4 + k / 3) % 1;
    ellipse(ctx, x + w - 55 + Math.sin(p * 6) * 4, y + 2 - p * 34, 5 + p * 6, 4 + p * 5, `rgba(255,255,255,${0.75 - p * 0.7})`);
  }
  // 벽
  box(ctx, x + 6, wallTop, w - 12, bottom - wallTop, "#f3eefa");
  ctx.fillStyle = "#e2d9ef";
  ctx.fillRect(x + 7, bottom - 10, w - 14, 9);
  // 지붕 (둥근 돔 + 처마)
  const roof = "#8f7bc8";
  poly(ctx, [[x - 6, wallTop + 4], [x + 14, y + 20], [x + w - 14, y + 20], [x + w + 6, wallTop + 4]], roof);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 6, wallTop + 4);
  ctx.lineTo(x + 14, y + 20);
  ctx.lineTo(x + w - 14, y + 20);
  ctx.lineTo(x + w + 6, wallTop + 4);
  ctx.clip();
  roofTiles(ctx, x - 6, y + 20, x + w + 6, wallTop + 4, roof);
  ctx.restore();
  // 지붕 위 관측 돔
  ctx.beginPath();
  ctx.arc(x + 58, y + 22, 18, Math.PI, 0);
  ctx.closePath();
  ctx.fillStyle = "#c9d7e8";
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 58, y + 4);
  ctx.lineTo(x + 58, y + 22);
  ctx.stroke();
  // 둥근 창
  for (const k of [0.2, 0.8]) {
    const wx = x + w * k;
    ellipse(ctx, wx, wallTop + 40, 15, 15, "#fffaf0", 2);
    ellipse(ctx, wx, wallTop + 40, 11, 11, night ? "#ffd977" : "#c7b8ec");
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillRect(wx - 6, wallTop + 34, 4, 8);
  }
  door(ctx, cx, bottom, 34, 46, "#6d5aa5");
  // 문 옆 플라스크
  const fx = cx + 34;
  const fy = bottom - 6;
  poly(ctx, [[fx - 4, fy - 22], [fx + 4, fy - 22], [fx + 4, fy - 14], [fx + 10, fy], [fx - 10, fy], [fx - 4, fy - 14]], "#ffffff", 1.5);
  poly(ctx, [[fx - 7, fy - 7], [fx + 7, fy - 7], [fx + 10, fy], [fx - 10, fy]], "#7fd3a7", 0);
  ellipse(ctx, fx + 1, fy - 26 - ((t * 20) % 10), 2, 2, "rgba(127,211,167,0.8)");
  plate(ctx, cx, wallTop + 6, "🧪 실험실", 12, focused ? "#ffd75e" : "#fffaf0");
}

// 참여자 연구실: 단순한 집 모양
export function drawLab(ctx: Ctx, r: Rect, color: string, label: string, night: boolean, focused: boolean) {
  const { x, y, w, h } = r;
  const cx = x + w / 2;
  const wallTop = y + 50;
  const bottom = y + h;
  groundShadow(ctx, cx, bottom + 2, w / 2 + 2, 8);
  box(ctx, x + 10, wallTop, w - 20, bottom - wallTop, "#f8f1e4");
  ctx.fillStyle = "#e9dcc4";
  ctx.fillRect(x + 11, bottom - 8, w - 22, 7);
  poly(ctx, [[x - 2, wallTop + 6], [cx, y - 8], [x + w + 2, wallTop + 6]], color);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 2, wallTop + 6);
  ctx.lineTo(cx, y - 8);
  ctx.lineTo(x + w + 2, wallTop + 6);
  ctx.clip();
  roofTiles(ctx, x - 2, y - 8, x + w + 2, wallTop + 6, color);
  ctx.restore();
  for (const wx of [x + 22, x + w - 22 - 26]) windowPane(ctx, wx, wallTop + 18, 26, 22, night);
  door(ctx, cx, bottom, 26, 40, shade(color, -0.22));
  ctx.font = `800 11px ${FONT}`;
  plate(ctx, cx, y + 20, fit(ctx, label, w + 10), 11, focused ? "#ffd75e" : "#fffaf0");
}

// ================= 광장·자연 =================
export function drawBoard(ctx: Ctx, r: Rect, focused: boolean, title?: string) {
  const { x, y, w, h } = r;
  groundShadow(ctx, x + w / 2, y + h + 4, w / 2, 5);
  box(ctx, x + 8, y - 10, 7, h + 14, "#7a5232", 1, 1.5);
  box(ctx, x + w - 15, y - 10, 7, h + 14, "#7a5232", 1, 1.5);
  // 지붕
  poly(ctx, [[x - 10, y - 50], [x + w / 2, y - 64], [x + w + 10, y - 50]], "#c8574d");
  // 판
  box(ctx, x - 4, y - 52, w + 8, h + 38, focused ? "#ffd75e" : "#9a6a3f", 4);
  box(ctx, x + 2, y - 46, w - 4, h + 26, "#d9b07a", 2, 1.5);
  // 메인 종이 (이번 주 논문)
  box(ctx, x + 10, y - 42, w - 54, h + 18, "#fffdf6", 1, 1.2);
  ctx.fillStyle = "#c8574d";
  ctx.beginPath();
  ctx.arc(x + 10 + (w - 54) / 2, y - 41, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#c8574d";
  ctx.font = `800 9px ${FONT}`;
  ctx.fillText("이번 주 논문", x + 15, y - 30);
  // 제목은 생략하지 않고 줄바꿈해 모두 보인다. 종이에 다 안 들어가면 글자를 조금씩 줄인다
  ctx.fillStyle = "#3b2d26";
  const room = h + 18 - 26; // 종이 안에서 제목이 쓸 수 있는 높이
  let size = 10;
  let lines: string[];
  for (;;) {
    ctx.font = `800 ${size}px ${FONT}`;
    lines = wrap(ctx, title ?? "곧 정해져요", w - 66);
    if (lines.length * (size + 2) <= room || size <= 7) break;
    size--;
  }
  lines.forEach((l, i) => ctx.fillText(l, x + 15, y - 17 + i * (size + 2)));
  // 포스트잇
  box(ctx, x + w - 40, y - 40, 28, 24, "#fff3a8", 1, 1.2);
  box(ctx, x + w - 38, y - 12, 26, 20, "#bfe3f2", 1, 1.2);
  // 이름표는 지붕 꼭대기에 걸치게 (연구실 이름표처럼)
  plate(ctx, x + w / 2, y - 73, "📌 게시판", 10);
}

export function drawFountain(ctx: Ctx, f: World["fountain"], t: number) {
  const { x, y, rx, ry } = f;
  groundShadow(ctx, x + 2, y + 10, rx + 4, ry + 4);
  ellipse(ctx, x, y + 6, rx, ry, "#b5ada0", 2);
  ellipse(ctx, x, y, rx, ry, "#ddd6ca", 2);
  ellipse(ctx, x, y + 1, rx - 8, ry - 7, "#79c3e6", 1.5);
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 2; k++) {
    const p = (t * 0.5 + k / 2) % 1;
    ctx.globalAlpha = 1 - p;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 8 + p * (rx - 18), 4 + p * (ry - 14), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  box(ctx, x - 5, y - 26, 10, 26, "#cfc8bc", 1, 1.5);
  ellipse(ctx, x, y - 26, 16, 6, "#ddd6ca", 1.5);
  ellipse(ctx, x, y - 27, 12, 4, "#79c3e6");
  for (let k = 0; k < 6; k++) {
    const p = (t * 1.2 + k / 6) % 1;
    for (const s of [-1, 1]) {
      ctx.fillStyle = `rgba(210,240,252,${0.9 - p * 0.5})`;
      ctx.beginPath();
      ctx.arc(x + s * (4 + p * 16), y - 30 - Math.sin(p * Math.PI) * 14 + p * 22, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawBench(ctx: Ctx, r: Rect) {
  groundShadow(ctx, r.x + r.w / 2, r.y + r.h + 2, r.w / 2, 4);
  box(ctx, r.x, r.y - 20, r.w, 9, "#b07a48", 2, 1.5);
  box(ctx, r.x - 2, r.y - 8, r.w + 4, 10, "#c68d57", 2, 1.5);
  ctx.fillStyle = OL;
  ctx.fillRect(r.x + 5, r.y + 2, 3, r.h - 2);
  ctx.fillRect(r.x + r.w - 8, r.y + 2, 3, r.h - 2);
}

export function drawLamp(ctx: Ctx, x: number, y: number, night: boolean, banner: string) {
  groundShadow(ctx, x, y + 2, 7, 2.5);
  box(ctx, x - 5, y - 4, 10, 6, "#3a3f4a", 2, 1.2);
  ctx.fillStyle = "#3a3f4a";
  ctx.fillRect(x - 1.5, y - 48, 3, 46);
  // 깃발
  ctx.fillRect(x, y - 40, 14, 2);
  poly(ctx, [[x + 2, y - 38], [x + 14, y - 38], [x + 14, y - 20], [x + 8, y - 24], [x + 2, y - 20]], banner, 1.2);
  // 등
  poly(ctx, [[x - 8, y - 56], [x, y - 63], [x + 8, y - 56]], "#3a3f4a", 1.2);
  box(ctx, x - 5, y - 56, 10, 10, night ? "#ffd977" : "#fff6d6", 1, 1.2);
}

export function drawTree(ctx: Ctx, tr: Tree, t: number) {
  const { x, y, r, kind } = tr;
  groundShadow(ctx, x, y + 3, r * 0.9, r * 0.32);
  poly(ctx, [[x - 4, y + 2], [x - 3, y - 14], [x + 3, y - 14], [x + 4, y + 2]], "#7a5534", 1.5);
  if (kind === "pine") {
    const layers = [
      { w: r * 1.1, top: y - r * 2.6, bot: y - 8, c: "#3f8448" },
      { w: r * 0.9, top: y - r * 3.1, bot: y - r * 1.2, c: "#4b9654" },
      { w: r * 0.65, top: y - r * 3.5, bot: y - r * 2, c: "#5aa862" },
    ];
    for (const l of layers) poly(ctx, [[x - l.w, l.bot], [x, l.top], [x + l.w, l.bot]], l.c, 1.5);
    return;
  }
  const cherry = kind === "cherry";
  const base = cherry ? "#f2a7bf" : "#4f9a55";
  const mid = cherry ? "#f7bfd1" : "#5fae62";
  const top = cherry ? "#fcd7e3" : "#76c271";
  const cy = y - r - 10;
  const sway = Math.sin(t * 1.2 + x * 0.01) * 0.8;
  ctx.beginPath();
  ctx.arc(x + sway, cy + 2, r, 0, Math.PI * 2);
  ctx.arc(x - r * 0.6 + sway, cy + 2, r * 0.72, 0, Math.PI * 2);
  ctx.arc(x + r * 0.6 + sway, cy + 2, r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = OL;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  for (const b of [
    { dx: 0, dy: 2, s: 1, c: base },
    { dx: -r * 0.6, dy: 2, s: 0.72, c: base },
    { dx: r * 0.6, dy: 2, s: 0.72, c: base },
    { dx: 0, dy: -r * 0.35, s: 0.78, c: mid },
    { dx: -r * 0.25, dy: -r * 0.55, s: 0.42, c: top },
  ])
    ellipse(ctx, x + b.dx + sway, cy + b.dy, r * b.s, r * b.s, b.c);
  if (cherry) {
    ctx.fillStyle = "#ffffff";
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(k * 1.9) * r * 0.65 + sway, cy + Math.sin(k * 2.3) * r * 0.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // 떨어지는 꽃잎
    const p = (t * 0.3 + (x % 7) / 7) % 1;
    ctx.fillStyle = "#f7b6ca";
    ctx.fillRect(x + r * 0.8 * Math.sin(p * 9), cy + r * 0.6 + p * r * 1.4, 3, 2);
  }
}

export function drawBush(ctx: Ctx, b: Bush) {
  groundShadow(ctx, b.x, b.y + 4, 13, 4);
  ctx.beginPath();
  ctx.arc(b.x - 6, b.y - 5, 8, 0, Math.PI * 2);
  ctx.arc(b.x + 6, b.y - 5, 8, 0, Math.PI * 2);
  ctx.arc(b.x, b.y - 10, 9, 0, Math.PI * 2);
  ctx.strokeStyle = OL;
  ctx.lineWidth = 3;
  ctx.stroke();
  ellipse(ctx, b.x - 6, b.y - 5, 8, 8, "#5aa860");
  ellipse(ctx, b.x + 6, b.y - 5, 8, 8, "#5aa860");
  ellipse(ctx, b.x, b.y - 10, 9, 9, "#6cbb6a");
  if (b.flowers) {
    ctx.fillStyle = (b.x + b.y) % 2 ? "#f6a5c0" : "#ffe27a";
    for (const [dx, dy] of [
      [-6, -8],
      [4, -13],
      [8, -4],
      [-1, -3],
    ]) {
      ctx.beginPath();
      ctx.arc(b.x + dx, b.y + dy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawFence(ctx: Ctx, r: Rect) {
  const n = Math.max(2, Math.round(r.w / 22));
  ctx.fillStyle = "#c99a62";
  box(ctx, r.x, r.y - 14, r.w, 4, "#d6aa72", 1, 1.2);
  box(ctx, r.x, r.y - 6, r.w, 4, "#d6aa72", 1, 1.2);
  for (let i = 0; i <= n; i++) {
    const px = r.x + (r.w / n) * i - 3;
    poly(ctx, [[px, r.y + 2], [px, r.y - 18], [px + 3, r.y - 21], [px + 6, r.y - 18], [px + 6, r.y + 2]], "#e3bb85", 1.2);
  }
}

export function drawSignpost(ctx: Ctx, x: number, y: number, text: string) {
  groundShadow(ctx, x, y + 3, 30, 4);
  box(ctx, x - 3, y - 26, 6, 30, "#7a5232", 1, 1.5);
  ctx.font = `800 11px ${FONT}`;
  const w = ctx.measureText(text).width + 22;
  box(ctx, x - w / 2, y - 44, w, 22, "#b07a48", 4);
  ctx.fillStyle = "#fff8e8";
  ctx.textAlign = "center";
  ctx.fillText(text, x, y - 29);
}

// ================= 논문 종이 =================
function paperSheet(ctx: Ctx, px: number, py: number, title: string, focused: boolean) {
  const h = hash(title);
  const pw = 46;
  const ph = 60;
  ctx.save();
  ctx.translate(px + pw / 2, py + ph / 2);
  ctx.rotate(0.05);
  ctx.fillStyle = "#e9e4da";
  ctx.fillRect(-pw / 2 + 3, -ph / 2 + 2, pw, ph);
  ctx.restore();
  if (focused) {
    ctx.shadowColor = "rgba(255,200,60,0.95)";
    ctx.shadowBlur = 14;
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + pw - 9, py);
  ctx.lineTo(px + pw, py + 9);
  ctx.lineTo(px + pw, py + ph);
  ctx.lineTo(px, py + ph);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = focused ? "#f2b632" : "rgba(75,58,51,0.45)";
  ctx.lineWidth = focused ? 2 : 1.2;
  ctx.stroke();
  ctx.fillStyle = "#e3ddd2";
  ctx.beginPath();
  ctx.moveTo(px + pw - 9, py);
  ctx.lineTo(px + pw - 9, py + 9);
  ctx.lineTo(px + pw, py + 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2b2b2b";
  ctx.fillRect(px + 6, py + 6, pw - 18, 2.6);
  ctx.fillRect(px + 10, py + 10.5, pw - 26, 2.6);
  ctx.fillStyle = "#9a9a9a";
  ctx.fillRect(px + 13, py + 15.5, pw - 26, 1.4);
  ctx.fillStyle = "#f0f0f0";
  ctx.fillRect(px + 6, py + 19.5, pw - 12, 7);
  ctx.fillStyle = "#b7b7b7";
  for (let i = 0; i < 2; i++) ctx.fillRect(px + 8, py + 21 + i * 2.6, pw - 16 - i * 6, 1.1);
  const colW = (pw - 15) / 2;
  const figCol = h & 1;
  const figRow = (h >>> 1) % 3;
  for (let col = 0; col < 2; col++) {
    const cx0 = px + 6 + col * (colW + 3);
    for (let i = 0; i < 9; i++) {
      const ly = py + 30 + i * 3.2;
      if (col === figCol && i >= figRow * 2 && i < figRow * 2 + 4) {
        if (i === figRow * 2) {
          ctx.fillStyle = FIG_COLORS[h % FIG_COLORS.length];
          ctx.globalAlpha = 0.75;
          ctx.fillRect(cx0, ly, colW, 11);
          ctx.globalAlpha = 1;
        }
        continue;
      }
      ctx.fillStyle = "#c4c4c4";
      ctx.fillRect(cx0, ly, i === 8 ? colW * 0.6 : colW, 1.2);
    }
  }
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.beginPath();
  ctx.arc(px + pw / 2 + 1, py + 3, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = FIG_COLORS[(h >>> 4) % FIG_COLORS.length];
  ctx.beginPath();
  ctx.arc(px + pw / 2, py + 2, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

// 연구실 벽: 압정으로 붙인 논문
export function drawWallPaper(ctx: Ctx, r: Rect, title: string, liked: boolean, t: number, focused: boolean) {
  const cx = r.x + r.w / 2;
  paperSheet(ctx, cx - 23, r.y, title, focused);
  if (liked) {
    ctx.fillStyle = "#f43f5e";
    heart(ctx, cx + 19, r.y + 54, 6);
    for (let k = 0; k < 3; k++) {
      const a = t * 2 + k * 2.1;
      ctx.fillStyle = `rgba(255,210,80,${0.5 + 0.5 * Math.sin(t * 6 + k)})`;
      star(ctx, cx + Math.cos(a) * 30, r.y + 20 + Math.sin(a * 1.3) * 18, 4);
    }
  }
}
function star(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 ? s / 2.5 : s;
    const a = (i * Math.PI) / 4;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.fill();
}
function heart(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y, x - s * 0.6, y - s, x, y - s * 0.3);
  ctx.bezierCurveTo(x + s * 0.6, y - s, x + s * 1.4, y, x, y + s * 0.9);
  ctx.fill();
}

// ================= 건물 안 바닥·벽 (한 번만 그려 둔다) =================
export function renderRoom(room: Room, night: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = room.w;
  c.height = room.h;
  const ctx = c.getContext("2d")!;
  const W = room.w;
  const H = room.h;
  const wallH = room.wallH;

  // 바닥
  ctx.fillStyle = room.floor;
  ctx.fillRect(0, wallH, W, H - wallH);
  if (room.floorStyle === "plain") {
    // 무늬 없음
  } else if (room.floorStyle === "tile") {
    for (let y = wallH; y < H; y += T)
      for (let x = 0; x < W; x += T)
        if ((x / T + (y - wallH) / T) % 2) {
          ctx.fillStyle = shade(room.floor, 0.05);
          ctx.fillRect(x, y, T, T);
        }
  } else {
    // 나무 마루
    const ph = 16;
    ctx.strokeStyle = shade(room.floor, -0.09);
    ctx.lineWidth = 1.2;
    for (let y = wallH, row = 0; y < H; y += ph, row++) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
      ctx.stroke();
      for (let x = ((row * 53) % 96) - 96; x < W; x += 96) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, y);
        ctx.lineTo(x + 0.5, y + ph);
        ctx.stroke();
      }
    }
  }
  const g = ctx.createLinearGradient(0, wallH, 0, wallH + 22);
  g.addColorStop(0, "rgba(60,40,20,0.16)");
  g.addColorStop(1, "rgba(60,40,20,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, wallH, W, 22);

  // 러그
  for (const f of room.furniture) {
    if (f.type !== "rug") continue;
    const r = f.rect;
    const col = f.color ?? shade(room.color, 0.3);
    box(ctx, r.x, r.y, r.w, r.h, col, 10);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    rr(ctx, r.x + 7, r.y + 7, r.w - 14, r.h - 14, 7);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 뒷벽: 벽지 + 아래 판넬 + 몰딩
  ctx.fillStyle = room.wall;
  ctx.fillRect(0, 0, W, wallH);
  ctx.fillStyle = shade(room.wall, -0.03);
  for (let x = 0; x < W; x += 24) ctx.fillRect(x, 0, 10, wallH - 34);
  ctx.fillStyle = shade(room.wall, -0.1);
  ctx.fillRect(0, wallH - 34, W, 34);
  ctx.strokeStyle = shade(room.wall, -0.18);
  ctx.lineWidth = 1.5;
  for (let x = 12; x < W; x += 40) {
    rr(ctx, x, wallH - 28, 30, 20, 2);
    ctx.stroke();
  }
  ctx.fillStyle = room.color;
  ctx.fillRect(0, wallH - 36, W, 4);
  ctx.fillStyle = shade(room.wall, -0.2);
  ctx.fillRect(0, 0, W, 6);
  ctx.fillStyle = OL;
  ctx.fillRect(0, wallH - 2, W, 2);

  // 벽에 붙은 것들
  for (const f of room.furniture) {
    if (f.type === "window") drawWindow(ctx, f.rect, night);
    else if (f.type === "flaskshelf") drawFlaskShelf(ctx, f.rect);
  }

  // 코르크 게시판 (연구실)
  const b = room.board;
  if (b) {
    box(ctx, b.x - 6, b.y - 6, b.w + 12, b.h + 12, "#9a6a3f", 4);
    ctx.fillStyle = "#d9b380";
    ctx.fillRect(b.x, b.y, b.w, b.h);
    const rnd = seeded(hash(room.scene));
    for (let i = 0; i < (b.w * b.h) / 30; i++) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(140,95,50,0.18)" : "rgba(255,240,210,0.25)";
      ctx.fillRect(b.x + rnd() * b.w, b.y + rnd() * b.h, 1.5, 1.5);
    }
  }

  // 옆벽·아랫벽
  ctx.fillStyle = "#b9a58a";
  ctx.fillRect(0, wallH, 6, H - wallH);
  ctx.fillRect(W - 6, wallH, 6, H - wallH);
  ctx.fillRect(0, H - 6, W, 6);

  // 출입문 매트
  const d = room.door;
  ctx.fillStyle = "#c8574d";
  rr(ctx, d.x - 6, H - T * 0.9, d.w + 12, T * 0.75, 5);
  ctx.fill();
  ctx.strokeStyle = "#fff3e0";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  rr(ctx, d.x - 2, H - T * 0.9 + 4, d.w + 4, T * 0.75 - 8, 3);
  ctx.stroke();
  ctx.setLineDash([]);
  return c;
}

// 방 이름판·"나가기" 매트 글자는 매 프레임 따로 그린다.
// (미리 그려 둔 방 그림에 넣으면 저해상도로 줄일 때 글자가 깨진다)
export function drawRoomLabels(ctx: Ctx, room: Room) {
  const W = room.w;
  const H = room.h;
  const b = room.board;
  if (!b && room.kind === "lab") {
    ctx.textAlign = "center";
    ctx.fillStyle = "#9a8f80";
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText("아직 붙인 논문이 없어요", W / 2, room.wallH / 2 + 6);
  }
  plate(ctx, W / 2, b ? b.y - 30 : 12, room.title, 12, "#3b2d26", "#fffaf0");
  const d = room.door;
  ctx.font = `800 10px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.fillText("나가기", d.x + d.w / 2, H - T * 0.9 + 16);
}

function drawWindow(ctx: Ctx, r: Rect, night: boolean) {
  box(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, "#fffaf0", 4);
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, night ? "#27325e" : "#9fd3f0");
  g.addColorStop(1, night ? "#4a4f86" : "#d8f0fb");
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  // 바깥 나무
  ellipse(ctx, r.x + r.w * 0.3, r.y + r.h, r.w * 0.28, r.h * 0.35, night ? "#2f5c3a" : "#7cc36f");
  ellipse(ctx, r.x + r.w * 0.75, r.y + r.h, r.w * 0.22, r.h * 0.25, night ? "#2a5034" : "#6ab463");
  if (night) {
    ctx.fillStyle = "#fff6c8";
    ctx.beginPath();
    ctx.arc(r.x + r.w * 0.75, r.y + r.h * 0.28, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(r.x + r.w / 2 - 2, r.y, 4, r.h);
  ctx.fillRect(r.x, r.y + r.h / 2 - 2, r.w, 4);
  // 커튼
  ctx.fillStyle = "#e9a0a0";
  for (const s of [0, 1]) {
    const cx = s ? r.x + r.w + 2 : r.x - 10;
    rr(ctx, cx, r.y - 8, 8, r.h + 10, 3);
    ctx.fill();
  }
  box(ctx, r.x - 10, r.y - 10, r.w + 20, 5, "#9a6a3f", 2, 1.2);
}

function drawFlaskShelf(ctx: Ctx, r: Rect) {
  box(ctx, r.x, r.y + r.h - 6, r.w, 6, "#9a6a3f", 1, 1.5);
  box(ctx, r.x, r.y + r.h * 0.42 - 6, r.w, 6, "#9a6a3f", 1, 1.5);
  const cols = ["#7fd3a7", "#f6a5c0", "#8fb6f0", "#ffd36e", "#c7a6ec"];
  for (let row = 0; row < 2; row++) {
    const base = row ? r.y + r.h - 6 : r.y + r.h * 0.42 - 6;
    for (let i = 0; i < 5; i++) {
      const fx = r.x + 10 + i * ((r.w - 20) / 4);
      const c = cols[(i + row * 2) % cols.length];
      if ((i + row) % 2) {
        box(ctx, fx - 4, base - 16, 8, 16, "#ffffff", [0, 0, 4, 4], 1.2);
        ctx.fillStyle = c;
        ctx.fillRect(fx - 3, base - 8, 6, 7);
      } else {
        poly(ctx, [[fx - 3, base - 18], [fx + 3, base - 18], [fx + 3, base - 12], [fx + 8, base], [fx - 8, base], [fx - 3, base - 12]], "#ffffff", 1.2);
        poly(ctx, [[fx - 5, base - 6], [fx + 5, base - 6], [fx + 7, base - 1], [fx - 7, base - 1]], c, 0);
      }
    }
  }
}

// ================= 건물 안 가구 (사람과 함께 y 순서로) =================
const floorShadow = (ctx: Ctx, r: Rect) => {
  ctx.fillStyle = "rgba(60,40,20,0.14)";
  rr(ctx, r.x + 2, r.y + r.h - 4, r.w, 8, 4);
  ctx.fill();
};

function drawCatShelf(ctx: Ctx, r: Rect, label: string, count: number, focused: boolean) {
  const top = r.y - T * 3.2;
  const H = r.y + r.h - top;
  floorShadow(ctx, r);
  if (focused) {
    ctx.shadowColor = "rgba(255,200,60,0.9)";
    ctx.shadowBlur = 16;
  }
  box(ctx, r.x, top, r.w, H, "#9a6a3f", 3);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  box(ctx, r.x + 5, top + 6, r.w - 10, H - 12, "#6b4529", 1, 1.2);
  const rows = 3;
  const rowH = (H - 12) / rows;
  const rnd = seeded(hash(label));
  let left = Math.max(6, count * 3);
  for (let row = 0; row < rows; row++) {
    const by = top + 6 + rowH * (row + 1);
    box(ctx, r.x + 3, by - 4, r.w - 6, 5, "#b07a48", 1, 1);
    let bx = r.x + 8;
    while (bx < r.x + r.w - 14 && left > 0) {
      const bw = 6 + Math.floor(rnd() * 4);
      const bh = rowH - 12 - Math.floor(rnd() * 8);
      const lean = rnd() > 0.92;
      ctx.save();
      ctx.translate(bx, by - 4);
      if (lean) ctx.rotate(0.18);
      box(ctx, 0, -bh, bw, bh, BOOK_COLORS[Math.floor(rnd() * BOOK_COLORS.length)], 1, 1);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fillRect(1.5, -bh + 4, bw - 3, 1.5);
      ctx.restore();
      bx += bw + 1 + (lean ? 4 : 0);
      left--;
    }
    // 서류 묶음
    if (row === 1) {
      box(ctx, r.x + r.w - 26, by - 16, 18, 12, "#fffdf6", 1, 1);
      ctx.fillStyle = "#c9c2b6";
      ctx.fillRect(r.x + r.w - 23, by - 12, 12, 1.2);
      ctx.fillRect(r.x + r.w - 23, by - 9, 9, 1.2);
    }
  }
  // 카테고리 이름판
  ctx.font = `800 10px ${FONT}`;
  plate(ctx, r.x + r.w / 2, top - 14, fit(ctx, label, r.w - 10), 10, focused ? "#ffd75e" : "#fffaf0");
}

function chair(ctx: Ctx, x: number, y: number, color = "#b07a48", back = false) {
  if (back) box(ctx, x - 9, y - 16, 18, 8, shade(color, -0.1), 3, 1.5);
  box(ctx, x - 9, y - 8, 18, 10, color, 3, 1.5);
}

function drawReadTable(ctx: Ctx, r: Rect, night: boolean) {
  for (let i = 0; i < 3; i++) chair(ctx, r.x + (r.w / 3) * (i + 0.5), r.y - 2, "#b07a48", true);
  floorShadow(ctx, r);
  box(ctx, r.x, r.y - 10, r.w, r.h + 6, "#c68d57", 5);
  ctx.fillStyle = "#b07a48";
  ctx.fillRect(r.x + 2, r.y + r.h - 8, r.w - 4, 4);
  // 펼친 책
  for (const k of [0.2, 0.8]) {
    const bx = r.x + r.w * k;
    poly(ctx, [[bx - 12, r.y + 2], [bx, r.y + 4], [bx + 12, r.y + 2], [bx + 12, r.y + 14], [bx, r.y + 16], [bx - 12, r.y + 14]], "#fffdf6", 1.2);
    ctx.fillStyle = "#c9c2b6";
    ctx.fillRect(bx - 9, r.y + 7, 7, 1.2);
    ctx.fillRect(bx + 2, r.y + 7, 7, 1.2);
  }
  // 초록 스탠드
  const lx = r.x + r.w / 2;
  box(ctx, lx - 6, r.y + 6, 12, 4, "#c7a14a", 1, 1);
  ctx.fillStyle = "#c7a14a";
  ctx.fillRect(lx - 1, r.y - 8, 2, 14);
  poly(ctx, [[lx - 12, r.y - 6], [lx - 8, r.y - 14], [lx + 8, r.y - 14], [lx + 12, r.y - 6]], "#3f8a5a", 1.5);
  if (night) ellipse(ctx, lx, r.y + 4, 22, 8, "rgba(255,220,140,0.25)");
  for (let i = 0; i < 3; i++) chair(ctx, r.x + (r.w / 3) * (i + 0.5), r.y + r.h + 12);
}

function drawKiosk(ctx: Ctx, r: Rect, focused: boolean) {
  floorShadow(ctx, r);
  box(ctx, r.x + 6, r.y - 18, r.w - 12, r.h + 18, "#7c8597", 3);
  box(ctx, r.x, r.y - 44, r.w, 30, focused ? "#ffd75e" : "#3a3f4a", 4);
  ctx.fillStyle = "#a9d6ee";
  ctx.fillRect(r.x + 4, r.y - 40, r.w - 8, 22);
  ctx.strokeStyle = OL;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(r.x + r.w / 2 - 2, r.y - 31, 5, 0, Math.PI * 2);
  ctx.moveTo(r.x + r.w / 2 + 2, r.y - 27);
  ctx.lineTo(r.x + r.w / 2 + 7, r.y - 22);
  ctx.stroke();
  ctx.font = `800 9px ${FONT}`;
  plate(ctx, r.x + r.w / 2, r.y - 62, "검색대", 9);
}

function drawLabBench(ctx: Ctx, r: Rect, t: number) {
  floorShadow(ctx, r);
  box(ctx, r.x, r.y - 8, r.w, r.h + 4, "#e8ecf2", 3);
  ctx.fillStyle = "#3a3f4a";
  ctx.fillRect(r.x + 2, r.y - 8, r.w - 4, 6);
  // 서랍
  ctx.strokeStyle = "#b9c0cc";
  ctx.lineWidth = 1.5;
  for (let k = 1; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(r.x + (r.w / 4) * k, r.y);
    ctx.lineTo(r.x + (r.w / 4) * k, r.y + r.h - 6);
    ctx.stroke();
  }
  // 현미경
  const mx = r.x + 22;
  box(ctx, mx - 8, r.y - 14, 16, 6, "#5c6575", 1, 1.2);
  poly(ctx, [[mx - 2, r.y - 14], [mx - 2, r.y - 30], [mx + 6, r.y - 36], [mx + 9, r.y - 33], [mx + 3, r.y - 27], [mx + 3, r.y - 14]], "#8f7bc8", 1.2);
  // 플라스크·시험관
  const cols = ["#7fd3a7", "#f6a5c0", "#8fb6f0"];
  for (let i = 0; i < 3; i++) {
    const fx = r.x + r.w * 0.45 + i * 18;
    poly(ctx, [[fx - 3, r.y - 30], [fx + 3, r.y - 30], [fx + 3, r.y - 22], [fx + 9, r.y - 8], [fx - 9, r.y - 8], [fx - 3, r.y - 22]], "#ffffff", 1.2);
    poly(ctx, [[fx - 6, r.y - 15], [fx + 6, r.y - 15], [fx + 9, r.y - 9], [fx - 9, r.y - 9]], cols[i], 0);
    const p = (t * 0.7 + i / 3) % 1;
    ellipse(ctx, fx + Math.sin(p * 8) * 2, r.y - 32 - p * 14, 1.8, 1.8, `rgba(255,255,255,${0.9 - p})`);
  }
  box(ctx, r.x + r.w - 20, r.y - 22, 12, 12, "#fff3a8", 1, 1);
  // 의자
  for (let i = 0; i < 2; i++) {
    const sx = r.x + (r.w / 2) * (i + 0.5);
    ctx.fillStyle = OL;
    ctx.fillRect(sx - 1.5, r.y + r.h + 4, 3, 8);
    ellipse(ctx, sx, r.y + r.h + 4, 9, 4, "#5c6575", 1.5);
  }
}

function drawFridge(ctx: Ctx, r: Rect) {
  floorShadow(ctx, r);
  box(ctx, r.x, r.y - T * 1.9, r.w, T * 1.9 + r.h, "#f4f6f9", 4);
  ctx.strokeStyle = OL;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(r.x, r.y - T * 1.1);
  ctx.lineTo(r.x + r.w, r.y - T * 1.1);
  ctx.stroke();
  ctx.fillStyle = "#9aa3b2";
  ctx.fillRect(r.x + r.w - 9, r.y - T * 1.7, 3, 14);
  ctx.fillRect(r.x + r.w - 9, r.y - T * 0.9, 3, 18);
  box(ctx, r.x + 8, r.y - T * 1.6, 12, 12, "#fff3a8", 1, 1);
  ellipse(ctx, r.x + 14, r.y - T * 0.6, 4, 4, "#f6a5c0", 1);
}

function drawOpinionBoard(ctx: Ctx, r: Rect, focused: boolean, t: number) {
  const top = r.y - T * 3;
  const H = T * 2.7;
  floorShadow(ctx, r);
  ctx.fillStyle = "#9aa3b2";
  ctx.fillRect(r.x + 14, top + H, 4, r.y + r.h - top - H);
  ctx.fillRect(r.x + r.w - 18, top + H, 4, r.y + r.h - top - H);
  if (focused) {
    ctx.shadowColor = "rgba(255,200,60,0.9)";
    ctx.shadowBlur = 16;
  }
  box(ctx, r.x, top, r.w, H, "#d1d6de", 4);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  box(ctx, r.x + 6, top + 6, r.w - 12, H - 12, "#ffffff", 2, 1.2);
  // 붙어 있는 의견 쪽지
  const notes = ["#fff3a8", "#bfe3f2", "#f9c9d6", "#c9ecc5", "#e3d4f7", "#ffe0b2"];
  const rnd = seeded(7);
  for (let i = 0; i < 10; i++) {
    const nx = r.x + 14 + (i % 5) * ((r.w - 46) / 4);
    const ny = top + 30 + Math.floor(i / 5) * 28;
    ctx.save();
    ctx.translate(nx + 10, ny + 10);
    ctx.rotate((rnd() - 0.5) * 0.25 + (i === Math.floor(t) % 10 ? Math.sin(t * 6) * 0.05 : 0));
    box(ctx, -10, -10, 22, 20, notes[i % notes.length], 1, 1);
    ctx.fillStyle = "rgba(75,58,51,0.45)";
    ctx.fillRect(-6, -4, 14, 1.4);
    ctx.fillRect(-6, 0, 10, 1.4);
    ctx.restore();
  }
  ctx.font = `800 12px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillStyle = "#6d5aa5";
  ctx.fillText("💬 의견 게시판", r.x + r.w / 2, top + 22);
}

function drawDesk(ctx: Ctx, r: Rect, night: boolean) {
  floorShadow(ctx, r);
  box(ctx, r.x, r.y - 8, r.w, r.h + 4, "#c68d57", 3);
  ctx.fillStyle = "#b07a48";
  ctx.fillRect(r.x + 2, r.y + r.h - 8, r.w - 4, 4);
  // 모니터
  box(ctx, r.x + 14, r.y - 34, 38, 26, "#3a3f4a", 3, 1.5);
  ctx.fillStyle = night ? "#5b7fb8" : "#a9d6ee";
  ctx.fillRect(r.x + 17, r.y - 31, 32, 19);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 3; i++) ctx.fillRect(r.x + 20, r.y - 27 + i * 4, 16 - i * 3, 1.5);
  ctx.fillStyle = "#3a3f4a";
  ctx.fillRect(r.x + 31, r.y - 8, 4, 4);
  // 머그·종이
  box(ctx, r.x + r.w - 22, r.y - 14, 9, 10, "#f6a5c0", 2, 1.2);
  box(ctx, r.x + 58, r.y - 10, 18, 10, "#fffdf6", 1, 1);
  chair(ctx, r.x + r.w / 2, r.y + r.h + 12, "#5c6575");
}

function drawWhiteboard(ctx: Ctx, r: Rect, color: string, memos: string[] = [], focused = false) {
  floorShadow(ctx, r);
  ctx.fillStyle = "#9aa0a8";
  ctx.fillRect(r.x + 10, r.y - 6, 3, r.h + 2);
  ctx.fillRect(r.x + r.w - 13, r.y - 6, 3, r.h + 2);
  if (focused) {
    ctx.shadowColor = "rgba(255,200,60,0.9)";
    ctx.shadowBlur = 14;
  }
  box(ctx, r.x, r.y - 50, r.w, 46, "#d1d6de", 3);
  ctx.shadowBlur = 0;
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(r.x + 4, r.y - 46, r.w - 8, 38);
  if (!memos.length) {
    // 비어 있으면 그래프 낙서
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y - 16);
    ctx.bezierCurveTo(r.x + 28, r.y - 40, r.x + 44, r.y - 14, r.x + 62, r.y - 34);
    ctx.stroke();
    ctx.strokeStyle = "#6d7380";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y - 42);
    ctx.lineTo(r.x + 8, r.y - 12);
    ctx.lineTo(r.x + r.w - 8, r.y - 12);
    ctx.stroke();
    return;
  }
  // 최근 메모 몇 장을 포스트잇으로
  const notes = ["#fff3a8", "#bfe3f2", "#f9c9d6", "#c9ecc5"];
  const shown = memos.slice(-4);
  const nw = (r.w - 12) / 2 - 2;
  shown.forEach((m, i) => {
    const nx = r.x + 6 + (i % 2) * (nw + 4);
    const ny = r.y - 45 + Math.floor(i / 2) * 18;
    ctx.fillStyle = notes[i % notes.length];
    ctx.fillRect(nx, ny, nw, 16);
    ctx.fillStyle = "#3b2d26";
    ctx.font = `700 8px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillText(fit(ctx, m, nw - 4), nx + 2, ny + 11);
  });
  if (memos.length > 4) {
    ctx.font = `800 8px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillStyle = "#6d7380";
    ctx.fillText(`+${memos.length - 4}`, r.x + r.w - 6, r.y - 52);
  }
}

function drawPlant(ctx: Ctx, r: Rect) {
  const px = r.x + r.w / 2;
  groundShadow(ctx, px, r.y + r.h, 11, 4);
  poly(ctx, [[px - 10, r.y], [px + 10, r.y], [px + 7, r.y + r.h + 2], [px - 7, r.y + r.h + 2]], "#d98a5e", 1.5);
  for (const [ox, oy, rad] of [
    [0, -14, 10],
    [-8, -5, 7],
    [8, -5, 7],
  ])
    ellipse(ctx, px + ox, r.y + oy, rad, rad, "#5aa860", 1.5);
  ellipse(ctx, px - 2, r.y - 17, 4, 4, "#76c271");
}

function drawBookshelf(ctx: Ctx, r: Rect) {
  floorShadow(ctx, r);
  box(ctx, r.x, r.y - 42, r.w, r.h + 42, "#9a6a3f", 3);
  box(ctx, r.x + 4, r.y - 38, r.w - 8, 18, "#6b4529", 1, 1);
  box(ctx, r.x + 4, r.y - 16, r.w - 8, 18, "#6b4529", 1, 1);
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 11; i++) {
      ctx.fillStyle = BOOK_COLORS[(i + row * 3) % BOOK_COLORS.length];
      const hgt = 14 - ((i + row) % 3);
      ctx.fillRect(r.x + 6 + i * 7.6, r.y - 38 + row * 22 + (18 - hgt), 6, hgt);
    }
}

function drawSofa(ctx: Ctx, r: Rect, color: string) {
  floorShadow(ctx, r);
  box(ctx, r.x, r.y - 20, r.w, r.h + 18, shade(color, -0.12), 8);
  box(ctx, r.x + 8, r.y - 6, r.w - 16, r.h, color, 6, 1.5);
  box(ctx, r.x - 2, r.y - 8, 12, r.h + 8, shade(color, -0.05), 5, 1.5);
  box(ctx, r.x + r.w - 10, r.y - 8, 12, r.h + 8, shade(color, -0.05), 5, 1.5);
  box(ctx, r.x + 18, r.y - 14, 18, 12, "#fffaf0", 4, 1.2);
}

// 참여자 lab/ 폴더 그림: 처음 부를 때 불러 두고, 다 불러오면 그때부터 그린다
const IMG_CACHE = new Map<string, HTMLImageElement>();
function labImg(url?: string) {
  if (!url) return null;
  let img = IMG_CACHE.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    IMG_CACHE.set(url, img);
  }
  return img.complete && img.naturalWidth ? img : null;
}
// 그림을 상자 안에 비율을 지켜 가운데 맞춰 그린다
function fitImage(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number, cover = false) {
  const k = cover ? Math.max(w / img.naturalWidth, h / img.naturalHeight) : Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const iw = img.naturalWidth * k;
  const ih = img.naturalHeight * k;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  ctx.restore();
}

function drawLampItem(ctx: Ctx, r: Rect, color: string, night: boolean) {
  const cx = r.x + r.w / 2;
  groundShadow(ctx, cx, r.y + r.h, 10, 4);
  ellipse(ctx, cx, r.y + r.h - 2, 9, 4, "#5c5048", 1.5);
  ctx.fillStyle = "#5c5048";
  ctx.fillRect(cx - 1.5, r.y - 44, 3, 44 + r.h - 4);
  if (night) {
    const g = ctx.createRadialGradient(cx, r.y - 44, 2, cx, r.y - 44, 40);
    g.addColorStop(0, "rgba(255,230,150,0.55)");
    g.addColorStop(1, "rgba(255,230,150,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - 40, r.y - 84, 80, 80);
  }
  poly(ctx, [[cx - 13, r.y - 36], [cx + 13, r.y - 36], [cx + 8, r.y - 56], [cx - 8, r.y - 56]], color, 1.5);
}

function drawImageItem(ctx: Ctx, f: RoomItem) {
  const r = f.rect;
  const img = labImg(f.image);
  // 바닥에 서 있는 그림: 발자리(rect) 위로 그림 높이만큼 세운다
  const top = r.y + r.h - r.w * (img ? img.naturalHeight / img.naturalWidth : 1);
  groundShadow(ctx, r.x + r.w / 2, r.y + r.h, r.w / 2.4, 5);
  if (img) ctx.drawImage(img, r.x, top, r.w, r.y + r.h - top);
  else box(ctx, r.x, r.y, r.w, r.h, "rgba(255,255,255,0.4)", 4, 1);
}

function drawFrame(ctx: Ctx, f: RoomItem) {
  const r = f.rect;
  box(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, f.color ?? "#7a5233", 3);
  ctx.fillStyle = "#fdf8ee";
  ctx.fillRect(r.x, r.y, r.w, r.h);
  const img = labImg(f.image);
  if (img) fitImage(ctx, img, r.x, r.y, r.w, r.h, true);
  else {
    // 그림이 없으면 작은 풍경화
    ctx.fillStyle = "#bfe0f2";
    ctx.fillRect(r.x, r.y, r.w, r.h * 0.6);
    poly(ctx, [[r.x, r.y + r.h], [r.x + r.w * 0.35, r.y + r.h * 0.35], [r.x + r.w * 0.7, r.y + r.h]], "#7fae5a", 0);
    poly(ctx, [[r.x + r.w * 0.4, r.y + r.h], [r.x + r.w * 0.75, r.y + r.h * 0.5], [r.x + r.w, r.y + r.h]], "#5f9450", 0);
  }
}

function drawPoster(ctx: Ctx, f: RoomItem) {
  const r = f.rect;
  const bg = f.color ?? "#fff7e0";
  ctx.save();
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
  ctx.rotate(-0.03);
  ctx.translate(-r.w / 2, -r.h / 2);
  box(ctx, 0, 0, r.w, r.h, bg, 2, 1.5);
  const img = labImg(f.image);
  if (img) fitImage(ctx, img, 3, 3, r.w - 6, r.h - 6);
  else if (f.label) {
    ctx.fillStyle = shade(bg, -0.6);
    ctx.font = `800 11px ${FONT}`;
    ctx.textAlign = "center";
    const lines = wrap(ctx, f.label, r.w - 10).slice(0, Math.max(1, Math.floor((r.h - 8) / 14)));
    const y0 = r.h / 2 - ((lines.length - 1) * 14) / 2 + 4;
    lines.forEach((l, i) => ctx.fillText(l, r.w / 2, y0 + i * 14));
  }
  // 압정
  ellipse(ctx, r.w / 2, 4, 3, 3, "#e0505e", 1);
  ctx.restore();
}

function drawClock(ctx: Ctx, f: RoomItem, t: number) {
  const r = f.rect;
  const x = r.x + r.w / 2;
  const y = r.y + r.h / 2;
  const rad = Math.min(r.w, r.h) / 2 - 2;
  ellipse(ctx, x, y, rad, rad, "#ffffff", 0);
  ctx.strokeStyle = f.color ?? OL;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.stroke();
  const now = new Date();
  const hand = (a: number, len: number, w: number, col: string) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len);
    ctx.stroke();
  };
  hand((((now.getHours() % 12) + now.getMinutes() / 60) / 12) * Math.PI * 2, rad * 0.5, 2.5, OL);
  hand((now.getMinutes() / 60) * Math.PI * 2, rad * 0.75, 1.8, OL);
  hand(((now.getSeconds() + (t % 1)) / 60) * Math.PI * 2, rad * 0.8, 1, "#e0505e");
}

function drawTable(ctx: Ctx, r: Rect, color: string) {
  for (let i = 0; i < 3; i++) chair(ctx, r.x + (r.w / 3) * (i + 0.5), r.y - 2, "#5c6575", true);
  floorShadow(ctx, r);
  box(ctx, r.x, r.y - 10, r.w, r.h + 6, "#c68d57", 6);
  for (const lx of [r.x + 16, r.x + r.w - 52]) {
    box(ctx, lx, r.y - 4, 36, 22, "#3a3f4a", 2, 1.2);
    ctx.fillStyle = "#a9d6ee";
    ctx.fillRect(lx + 3, r.y - 1, 30, 15);
  }
  ctx.save();
  ctx.translate(r.x + r.w / 2, r.y + 6);
  ctx.rotate(-0.12);
  box(ctx, -14, -10, 22, 26, "#fffdf6", 1, 1);
  ctx.restore();
  ellipse(ctx, r.x + r.w / 2 + 26, r.y + 8, 5, 5, color, 1.2);
  for (let i = 0; i < 3; i++) chair(ctx, r.x + (r.w / 3) * (i + 0.5), r.y + r.h + 12, "#5c6575");
}

export function drawItem(
  ctx: Ctx,
  f: RoomItem,
  room: Room,
  o: { night: boolean; t: number; focused: boolean; memos?: string[] },
) {
  const c = f.color ?? room.color;
  switch (f.type) {
    case "catshelf": {
      const s = room.shelves.find((x) => x.rect === f.rect);
      return drawCatShelf(ctx, f.rect, f.label ?? "", s?.posts.length ?? 0, o.focused);
    }
    case "readtable":
      return drawReadTable(ctx, f.rect, o.night);
    case "kiosk":
      return drawKiosk(ctx, f.rect, o.focused);
    case "bench":
      return drawLabBench(ctx, f.rect, o.t);
    case "fridge":
      return drawFridge(ctx, f.rect);
    case "opinion":
      return drawOpinionBoard(ctx, f.rect, o.focused, o.t);
    case "desk":
      return drawDesk(ctx, f.rect, o.night);
    case "whiteboard":
      return drawWhiteboard(ctx, f.rect, c, o.memos, o.focused);
    case "table":
      return drawTable(ctx, f.rect, c);
    case "bookshelf":
      return drawBookshelf(ctx, f.rect);
    case "sofa":
      return drawSofa(ctx, f.rect, c);
    case "plant":
      return drawPlant(ctx, f.rect);
    case "lamp":
      return drawLampItem(ctx, f.rect, f.color ?? "#f3d27a", o.night);
    case "image":
      return drawImageItem(ctx, f);
    case "frame":
      return drawFrame(ctx, f);
    case "poster":
      return drawPoster(ctx, f);
    case "clock":
      return drawClock(ctx, f, o.t);
  }
}

// ================= 이름표·말풍선 =================
export function drawNameTag(ctx: Ctx, x: number, y: number, name: string, me = false, sit = false) {
  ctx.font = `800 11px ${FONT}`;
  ctx.textAlign = "center";
  const w = ctx.measureText(name).width + 14;
  const ty = y - (sit ? 73 : 80);
  box(ctx, x - w / 2, ty, w, 17, me ? "#3b2d26" : "#fffaf0", 8.5, 1.5);
  if (me) {
    ctx.fillStyle = "#ffd75e";
    ctx.beginPath();
    ctx.moveTo(x - 4, ty + 18);
    ctx.lineTo(x, ty + 22);
    ctx.lineTo(x + 4, ty + 18);
    ctx.fill();
  }
  ctx.fillStyle = me ? "#fff" : "#3b2d26";
  ctx.fillText(name, x, ty + 12.5);
}

export function drawBubble(ctx: Ctx, x: number, y: number, text: string, big = false) {
  ctx.font = big ? `400 22px ${FONT}` : `700 12px ${FONT}`;
  ctx.textAlign = "center";
  const w = ctx.measureText(text).width + (big ? 14 : 18);
  const h = big ? 32 : 24;
  const by = y - (big ? 112 : 104);
  box(ctx, x - w / 2, by, w, h, "#ffffff", 10, 1.5);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(x - 5, by + h - 1);
  ctx.lineTo(x, by + h + 6);
  ctx.lineTo(x + 5, by + h - 1);
  ctx.fill();
  ctx.fillStyle = "#3b2d26";
  ctx.fillText(text, x, by + (big ? 24 : 16));
}

// 한국 시간 기준 낮/저녁/밤
export function dayPhase(): { label: string; overlay: string | null; night: boolean } {
  const h =
    Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", hour: "numeric", hour12: false }).format(new Date())) % 24;
  if (h >= 19 || h < 5) return { label: "🌙 밤", overlay: "rgba(20,30,70,0.42)", night: true };
  if (h >= 17) return { label: "🌇 저녁", overlay: "rgba(255,140,60,0.16)", night: false };
  if (h < 7) return { label: "🌅 새벽", overlay: "rgba(120,110,200,0.2)", night: false };
  return { label: "☀️ 낮", overlay: null, night: false };
}
