// mwkwon 연구실 꾸미기 — 자세한 설명은 src/participants/README.md
import type { LabConfig } from "@/features/town/lab";

export default {
  wall: "#f8f1ea",
  floor: "#e2c6a4",
  furniture: [
    { type: "rug", x: 3, y: 2.6, w: 7, h: 3.4, color: "#f2d4c9" },
    { type: "sofa", x: 4.5, y: 3.4, color: "#b85c4b" },
    { type: "desk", x: -9, y: 1.2 },
    { type: "desk", x: -9, y: 4.2 },
    { type: "whiteboard", x: 4.2, y: 0.5 }, // 게시판 오른쪽 대각선
    { type: "plant", x: 10, y: 0.8 },
    { type: "plant", x: -12, y: 0.8 },
  ],
  // 자유롭게 그리기: 벽에 건 액자
  draw(ctx, room) {
    const x = 60;
    const y = room.wallH / 2 - 22;
    ctx.fillStyle = "#5a3d24";
    ctx.fillRect(x - 4, y - 4, 64, 48);
    ctx.fillStyle = "#fdf6e3";
    ctx.fillRect(x, y, 56, 40);
    // 초구 위의 점들
    ctx.strokeStyle = "#b85c4b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x + 28, y + 20, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#b85c4b";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + 28 + Math.cos(a) * 14, y + 20 + Math.sin(a) * 14, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  },
} satisfies LabConfig;
