// 본문 해시태그 규칙: 공백·줄 시작·여는 괄호 뒤의 "#단어" 만 태그로 본다.
// "# 제목"(띄어쓰기)은 소제목, 코드 블록·인라인 코드 안의 #은 무시한다.
import { HASHTAG_RE } from "./pattern.mjs";

export const extractHashtags = (body = ""): string[] => {
  const withoutCode = body
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, "")
    .replace(/`[^`\n]*`/g, "")
    .replace(/\$\$[\s\S]*?\$\$/g, "")
    .replace(/\[[^\]]*\]\([^)]*\)/g, "");
  const tags = new Set<string>();
  for (const m of withoutCode.matchAll(HASHTAG_RE)) tags.add(m[2]);
  return [...tags];
};
