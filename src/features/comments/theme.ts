// giscus 댓글 창 테마: 사이트처럼 흑백, 미리보기 탭·마크다운 안내 없이 둥근 입력 상자 하나.
// giscus 는 테마 CSS 주소를 받으므로 data: 주소로 넘긴다 (글 댓글과 Town 의견 게시판이 같이 쓴다).
const GISCUS = "https://giscus.app";

const PALETTE = {
  light: { border: "#eaeaea", body: "#fff", text: "#040404", muted: "#717171", light: "#f6f6f6", focus: "#cfcfcf", ring: "rgba(0,0,0,0.04)" },
  dark: { border: "#3e3e3e", body: "#1c1c1c", text: "#fff", muted: "#b4afb6", light: "#222", focus: "#5c5c5c", ring: "rgba(255,255,255,0.05)" },
};

const BUTTONS = {
  light: `main{--color-btn-primary-text:#fff;--color-btn-primary-bg:#111;--color-btn-primary-hover-bg:#333;--color-btn-primary-selected-bg:#000;--color-btn-primary-border:#0000;--color-btn-primary-hover-border:#0000;--color-btn-primary-disabled-text:#fffc;--color-btn-primary-disabled-bg:#9a9a9a;--color-btn-primary-disabled-border:#0000;--color-accent-fg:#111;--color-accent-emphasis:#111;--color-accent-muted:#1113;--color-accent-subtle:#f2f2f2}`,
  dark: `main{--color-btn-primary-text:#111;--color-btn-primary-bg:#f2f2f2;--color-btn-primary-hover-bg:#fff;--color-btn-primary-selected-bg:#ddd;--color-btn-primary-border:#0000;--color-btn-primary-hover-border:#0000;--color-btn-primary-disabled-text:#1118;--color-btn-primary-disabled-bg:#777;--color-btn-primary-disabled-border:#0000;--color-accent-fg:#eee;--color-accent-emphasis:#eee;--color-accent-muted:#eee4;--color-accent-subtle:#2a2a2a}`,
};

const layout = (c: (typeof PALETTE)["light"]) => `
main,body{background:transparent}
.gsc-main{font-family:NanumSquare,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif}
.gsc-reactions,.gsc-header,.gsc-comment-box-tabs,.gsc-comment-box-textarea-extras{display:none!important}
.gsc-comment-box{border:1px solid ${c.border}!important;border-radius:14px!important;background:${c.body}!important;overflow:hidden;transition:border-color .15s}
.gsc-comment-box:focus-within{border-color:${c.focus}!important;box-shadow:0 0 0 3px ${c.ring}}
.gsc-comment-box-main,.gsc-comment-box-write{padding:0!important;border:0!important;background:transparent!important}
.gsc-comment-box-textarea{min-height:88px!important;padding:14px 16px 4px!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;font-size:14px!important;line-height:1.6!important;color:${c.text}!important;resize:none!important}
.gsc-comment-box-textarea::placeholder{color:${c.muted}}
.gsc-comment-box-bottom{padding:6px 10px 10px!important;border:0!important;background:transparent!important;justify-content:flex-end!important}
.gsc-comment-box-buttons .btn{height:32px;padding:0 14px!important;border-radius:999px!important;font-size:13px!important;font-weight:600!important;box-shadow:none!important}
.gsc-comment-box-buttons .btn svg{width:14px;height:14px}
.gsc-comment>div{border-color:${c.border}!important;border-radius:14px!important;background:${c.body}!important}
.gsc-comment-header{background:transparent!important;border:0!important}
.gsc-comment-footer,.gsc-reply-box{background:${c.light}!important;border-color:${c.border}!important}
`;

export const giscusTheme = (dark: boolean) => {
  const mode = dark ? "dark" : "light";
  const css = `@import url("${GISCUS}/themes/${mode}.css");${BUTTONS[mode]}${layout(PALETTE[mode])}`;
  return `data:text/css;base64,${btoa(css)}`;
};
