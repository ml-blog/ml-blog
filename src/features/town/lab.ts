// 연구실 꾸미기 설정
// 참여자마다 src/participants/<id>/lab.ts 에서 export default 로 LabConfig 를 내보내면 그 연구실에만 적용된다.
// 파일이 없으면 DEFAULT_LAB 을 쓴다. 그림은 src/participants/<id>/lab/ 폴더에 두고 파일 이름으로 부른다.
// 한 사람의 설정이 틀려도(없는 가구 종류, 없는 그림, draw 오류) 그 항목만 건너뛰고 마을은 그대로 돈다.
import type { Room } from "./interior";

export type FurnitureType = "desk" | "whiteboard" | "table" | "bookshelf" | "sofa" | "plant" | "rug" | "lamp" | "image";

export type Furniture = {
  type: FurnitureType;
  // 위치(타일, 1타일 = 32px). x 는 방 가운데에서 떨어진 거리(음수 = 왼쪽), y 는 바닥 맨 위에서 아래로.
  x: number;
  y: number;
  // rug, image 만 크기를 정할 수 있다 (타일)
  w?: number;
  h?: number;
  // 색을 바꿀 수 있는 가구 (sofa, rug, table 머그컵, whiteboard 그래프, lamp 갓)
  color?: string;
  // image: lab/ 폴더의 그림 파일 이름 (예: "cat.png")
  image?: string;
  // image: 부딪히는지 (기본 true). false 면 밟고 지나간다
  solid?: boolean;
};

// 뒷벽에 거는 장식. 부딪히지 않는다.
export type DecorType = "window" | "frame" | "clock" | "poster";

export type Decor = {
  type: DecorType;
  // x: 방 가운데에서 떨어진 거리(타일, 음수 = 왼쪽) · y: 벽 맨 위에서 아래로(타일)
  x: number;
  y: number;
  // 크기(타일). 안 적으면 종류마다 기본 크기
  w?: number;
  h?: number;
  // frame: 액자 틀 색 · poster: 바탕색 · clock: 테두리 색
  color?: string;
  // frame, poster: lab/ 폴더의 그림 파일 이름
  image?: string;
  // poster: 그림 대신 글자
  text?: string;
};

export type LabConfig = {
  name?: string; // 연구실 이름 (마을 간판·방 안 이름판). 안 적으면 "<이름> 연구실"
  color?: string; // 연구실 건물 색 (#rrggbb). profile.json 의 lab.color 보다 먼저 쓴다
  wall?: string; // 뒷벽 색
  floor?: string; // 바닥 색
  floorStyle?: "wood" | "tile" | "plain"; // 바닥 무늬 (기본 wood)
  size?: { w?: number; h?: number }; // 방 최소 크기(타일). 화면보다 작으면 화면 크기
  furniture?: Furniture[];
  decor?: Decor[];
  // 자유롭게 그리기: 매 프레임 바닥 위, 사람·가구 아래에 그려진다. t 는 초 단위 시간.
  draw?: (ctx: CanvasRenderingContext2D, room: Room, t: number) => void;
};

export const DEFAULT_LAB: Required<Pick<LabConfig, "wall" | "floor" | "furniture">> = {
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
  lamp: { w: 0.8, h: 0.5, solid: true },
  image: { w: 2, h: 2, solid: true },
};

// 벽 장식 기본 크기(타일)
export const DECOR_SIZE: Record<DecorType, { w: number; h: number }> = {
  window: { w: 2.6, h: 2 },
  frame: { w: 2, h: 1.5 },
  clock: { w: 1.2, h: 1.2 },
  poster: { w: 1.6, h: 2.2 },
};

// src/participants/*/lab.ts 를 모두 읽어 둔다 (_template 같은 _ 로 시작하는 폴더는 뺀다)
const modules = import.meta.glob<{ default: LabConfig }>("/src/participants/*/lab.ts", { eager: true });
export const LAB_CONFIGS: Record<string, LabConfig> = {};
for (const [path, mod] of Object.entries(modules)) {
  const id = path.split("/").at(-2)!;
  if (!id.startsWith("_") && mod.default) LAB_CONFIGS[id] = mod.default;
}

// src/participants/*/lab/ 의 그림. 빌드 때 주소가 정해진다
const images = import.meta.glob<string>("/src/participants/*/lab/*.{png,jpg,jpeg,gif,webp,svg}", {
  eager: true,
  query: "?url",
  import: "default",
});
const LAB_IMAGES: Record<string, Record<string, string>> = {};
for (const [path, url] of Object.entries(images)) {
  const parts = path.split("/");
  const id = parts.at(-3)!;
  (LAB_IMAGES[id] ??= {})[parts.at(-1)!] = url;
}

export const labConfig = (id: string): LabConfig => LAB_CONFIGS[id] ?? {};

// "cat.png" → 그 참여자 lab/ 폴더 그림 주소 (없으면 undefined, 개발 중이면 콘솔에 알린다)
export const labImage = (id: string, name?: string): string | undefined => {
  if (!name) return undefined;
  const url = LAB_IMAGES[id]?.[name.replace(/^\.?\/?(lab\/)?/, "")];
  if (!url && import.meta.env.DEV) console.warn(`[town] ${id}: src/participants/${id}/lab/${name} 그림이 없어요`);
  return url;
};
