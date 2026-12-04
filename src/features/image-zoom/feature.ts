import type { FeatureMeta } from "../types";
export default {
  name: "image-zoom",
  slots: ["post-bottom"],
  order: 2,
  description: "본문 이미지를 누르면 크게 본다. 캡션은 rehype-figure 플러그인이 만든다",
} satisfies FeatureMeta;
