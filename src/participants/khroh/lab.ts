// khroh 연구실 꾸미기 — 자세한 설명은 src/participants/README.md
import type { LabConfig } from "@/features/town/lab";

export default {
  wall: "#eef3f8",
  floor: "#d9c4a6",
  // x: 방 가운데에서 떨어진 거리(타일, 음수 = 왼쪽) · y: 바닥 맨 위에서 아래로(타일)
  furniture: [
    { type: "rug", x: -4.4, y: 1.6, w: 8.8, h: 4, color: "#cfe0f0" },
    { type: "table", x: -3, y: 2.8 },
    { type: "desk", x: -10, y: 2.8 },
    { type: "bookshelf", x: 7, y: 0.8 },
    { type: "whiteboard", x: 10.6, y: 2.8 },
    { type: "plant", x: -12, y: 0.8 },
  ],
  // 자유롭게 그리기: 벽시계
  draw(ctx, room, t) {
    const x = room.w - 70;
    const y = room.wallH / 2;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#2b2f3a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const now = new Date();
    const hand = (a: number, len: number, w: number) => {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len);
      ctx.stroke();
    };
    hand(((now.getHours() % 12) / 12) * Math.PI * 2, 9, 2.5);
    hand((now.getMinutes() / 60) * Math.PI * 2, 13, 1.8);
    ctx.strokeStyle = "#e0505e";
    hand(t * (Math.PI / 30), 14, 1);
  },
} satisfies LabConfig;
