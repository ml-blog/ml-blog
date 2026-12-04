// 본문에서 첫 번째 마크다운 이미지 주소를 찾는다 (코드 블록·인라인 코드는 건너뜀).
// remark-cover.mjs 가 본문에서 지우는 이미지와 같은 이미지를 가리켜야 한다.
export function firstImage(body: string = ""): string | undefined {
  const text = body
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, "")
    .replace(/`[^`\n]*`/g, "");
  const m = text.match(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/);
  return m?.[1];
}
