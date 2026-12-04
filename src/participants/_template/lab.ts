// 내 연구실 꾸미기 — 이 폴더를 내 id 로 복사해서 고치세요. 자세한 설명은 src/participants/README.md
import type { LabConfig } from "@/features/town/lab";

export default {
  wall: "#f6eedf", // 뒷벽 색
  floor: "#dcb98c", // 바닥 색 (나무 마루)
  // 가구 종류: desk, whiteboard, table, bookshelf, sofa, plant, rug
  // x: 방 가운데에서 떨어진 거리(타일, 음수 = 왼쪽) · y: 바닥 맨 위에서 아래로(타일)
  furniture: [
    { type: "rug", x: -4.4, y: 1.6, w: 8.8, h: 4 },
    { type: "table", x: -3, y: 2.8 },
    { type: "desk", x: -10, y: 2.8 },
    { type: "whiteboard", x: 7, y: 2.8 }, // 다가가서 Enter 로 메모를 붙일 수 있어요
    { type: "plant", x: 10.6, y: 2.8 },
  ],
  // (선택) 캔버스에 직접 그리기. 매 프레임 불리며 바닥 위, 사람·가구 아래에 그려진다.
  // draw(ctx, room, t) {
  //   ctx.fillStyle = "#e0505e";
  //   ctx.fillRect(40, 40, 30, 30);
  // },
} satisfies LabConfig;
