// 본문에서 첫 번째 마크다운 이미지 주소를 찾는다 (코드 블록·인라인 코드는 건너뜀).
// 썸네일을 따로 안 적은 글은 이 그림이 썸네일이 된다 (본문에서는 지우지 않는다).
export function firstImage(body: string = ""): string | undefined {
  const text = body
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, "")
    .replace(/`[^`\n]*`/g, "");
  const m = text.match(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/);
  return m?.[1];
}
