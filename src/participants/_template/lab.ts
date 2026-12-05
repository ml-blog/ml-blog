// 내 연구실 꾸미기 — 이 폴더를 내 id 로 복사해서 고치세요. 자세한 설명은 src/participants/README.md
// 고치면서 보려면 pnpm dev 후 http://localhost:4321/town?lab=<내 id>
// 이 파일은 내 연구실에만 적용돼요. 틀린 항목은 건너뛰고 마을은 그대로 돌아가요.
import type { LabConfig } from "@/features/town/lab";

export default {
  // name: "비전 연구실", // 마을 간판·방 이름판 (비우면 "<내 이름> 연구실")
  // color: "#6c8a4f", // 연구실 건물 색 (비우면 캐릭터 배경색에 맞춘 색)
  wall: "#f6eedf", // 뒷벽 색
  floor: "#dcb98c", // 바닥 색
  // floorStyle: "wood", // 바닥 무늬: wood(나무 마루) · tile(격자) · plain(무늬 없음)
  // size: { w: 24, h: 16 }, // 방 최소 크기(타일)

  // 가구 종류: desk, whiteboard, table, bookshelf, sofa, plant, rug, lamp, image
  // x: 방 가운데에서 떨어진 거리(타일, 음수 = 왼쪽) · y: 바닥 맨 위에서 아래로(타일)
  furniture: [
    { type: "rug", x: -4.4, y: 1.6, w: 8.8, h: 4 },
    { type: "table", x: -3, y: 2.8 },
    { type: "desk", x: -10, y: 2.8 },
    { type: "whiteboard", x: 7, y: 2.8 }, // 다가가서 Enter 로 메모를 붙일 수 있어요
    { type: "plant", x: 10.6, y: 2.8 },
    // { type: "image", x: 4, y: 4, w: 1.5, image: "cat.png" }, // 내 그림 (lab/cat.png)
  ],

  // 뒷벽 장식 종류: window, frame, clock, poster
  // x: 방 가운데에서 떨어진 거리(타일) · y: 벽 맨 위에서 아래로(타일)
  decor: [
    // { type: "window", x: -9, y: 0.9 },
    // { type: "frame", x: 8, y: 1, image: "photo.jpg" }, // 액자 (lab/photo.jpg, 비우면 풍경화)
    // { type: "poster", x: 11, y: 0.8, text: "Attention!" },
    // { type: "clock", x: -12, y: 1.2 },
  ],

  // (선택) 캔버스에 직접 그리기. 매 프레임 불리며 바닥 위, 사람·가구 아래에 그려진다.
  // draw(ctx, room, t) {
  //   ctx.fillStyle = "#e0505e";
  //   ctx.fillRect(40, 40, 30, 30);
  // },
} satisfies LabConfig;
