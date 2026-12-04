import type { FeatureMeta } from "../types";
export default {
  name: "toc",
  slots: ["aside"],
  order: 10,
  description: "본문 소제목으로 목차를 만든다. 넓은 화면은 오른쪽 고정, 모바일은 본문 위 접힌 상자",
} satisfies FeatureMeta;
