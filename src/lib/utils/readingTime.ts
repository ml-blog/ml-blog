// 읽는 시간(분). 한국어는 공백 기준 단어 수가 부정확해 글자 수로 계산한다.
const readingTime = (content: string): string => {
  const text = content
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, "")
    .replace(/\$\$[\s\S]*?\$\$/g, "");
  const chars = text.replace(/\s/g, "").length;
  const minutes = Math.max(1, Math.ceil(chars / 500));
  return `${minutes}분`;
};

export default readingTime;
