// 연구실 꾸미기 설정
// 참여자마다 src/participants/<id>/lab.ts 에서 export default 로 LabConfig 를 내보내면 그 연구실에 적용된다.
// 파일이 없으면 DEFAULT_LAB 을 쓴다.
import type { Room } from "./interior";

export type FurnitureType = "desk" | "whiteboard" | "table" | "bookshelf" | "sofa" | "plant" | "rug";

export type Furniture = {
  type: FurnitureType;
  // 위치(타일, 1타일 = 32px). x 는 방 가운데에서 떨어진 거리(음수 = 왼쪽), y 는 바닥 맨 위에서 아래로.
  x: number;
  y: number;
  // rug 만 크기를 정할 수 있다 (타일)
  w?: number;
  h?: number;
  // 색을 바꿀 수 있는 가구 (sofa, rug, table 머그컵, whiteboard 그래프)
  color?: string;
};

export type LabConfig = {
  wall?: string; // 뒷벽 색
  floor?: string; // 바닥 색
  furniture?: Furniture[];
  // 자유롭게 그리기: 매 프레임 바닥 위, 사람·가구 아래에 그려진다. t 는 초 단위 시간.
  draw?: (ctx: CanvasRenderingContext2D, room: Room, t: number) => void;
};

export const DEFAULT_LAB: Required<Omit<LabConfig, "draw">> = {
  wall: "#f6eedf",
  floor: "#dcb98c",
  furniture: [
    { type: "rug", x: -4.4, y: 1.6, w: 8.8, h: 4 },
    { type: "table", x: -3, y: 2.8 },
    { type: "desk", x: -10, y: 2.8 },
    { type: "whiteboard", x: 7, y: 2.8 },
    { type: "plant", x: 10.6, y: 2.8 },
  ],
};

// 가구가 바닥에서 차지하는 크기(타일). rug 는 밟고 지나갈 수 있다.
export const FOOTPRINT: Record<FurnitureType, { w: number; h: number; solid: boolean }> = {
  desk: { w: 3, h: 1, solid: true },
  whiteboard: { w: 3, h: 1, solid: true },
  table: { w: 6, h: 1.6, solid: true },
  bookshelf: { w: 3, h: 1, solid: true },
  sofa: { w: 4, h: 1.2, solid: true },
  plant: { w: 1, h: 0.7, solid: true },
  rug: { w: 6, h: 3, solid: false },
};

// src/participants/*/lab.ts 를 모두 읽어 둔다 (_template 같은 _ 로 시작하는 폴더는 뺀다)
const modules = import.meta.glob<{ default: LabConfig }>("/src/participants/*/lab.ts", { eager: true });
export const LAB_CONFIGS: Record<string, LabConfig> = {};
for (const [path, mod] of Object.entries(modules)) {
  const id = path.split("/").at(-2)!;
  if (!id.startsWith("_") && mod.default) LAB_CONFIGS[id] = mod.default;
}

export const labConfig = (id: string): LabConfig => LAB_CONFIGS[id] ?? {};
