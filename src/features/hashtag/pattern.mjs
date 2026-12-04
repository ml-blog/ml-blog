// 공백·줄 시작·여는 괄호 뒤의 "#단어" (문자가 하나 이상 포함돼야 함)
export const HASHTAG_RE =
  /(^|[\s(（])#((?=[\p{L}\p{N}_-]*\p{L})[\p{L}\p{N}_-]+)/gu;

// 태그 페이지 주소와 같은 규칙(github-slugger)으로 slug 를 만든다
export { slug as tagSlug } from "github-slugger";
