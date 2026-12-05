import type { FeatureMeta } from "../types";
export default {
  name: "prev-next",
  slots: ["post-bottom"],
  order: 95, // 댓글(90) 아래
  description: "같은 작성자의 이전 글·다음 글",
} satisfies FeatureMeta;
