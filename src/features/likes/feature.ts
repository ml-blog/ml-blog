import type { FeatureMeta } from "../types";
export default {
  name: "likes",
  slots: ["card-meta", "post-bottom"],
  order: 10,
  description:
    "giscus 리액션을 글 단위 좋아요로 쓴다. 숫자는 src/data/likes.json(1시간마다 집계)에서 읽는다",
} satisfies FeatureMeta;
