// GitHub Pages 처럼 하위 경로(/ml-blog/)에 배포할 때, 빌드 결과물 속
// 루트 경로 링크("/blog/...", "/images/...")에 base 경로를 붙인다.
// BASE_PATH 환경변수가 없거나 "/" 이면 아무것도 하지 않는다 (로컬 개발·빌드는 그대로).
import fs from "node:fs";
import path from "node:path";

const base = (process.env.BASE_PATH || "/").replace(/\/+$/, "");
if (!base) process.exit(0);

const dist = path.resolve("dist");
// dist 맨 위에 실제로 있는 파일·폴더 이름만 고친다 (엉뚱한 "/" 문자열은 건드리지 않음)
const top = fs
  .readdirSync(dist)
  .filter((n) => n !== base.slice(1))
  .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const re = new RegExp(`([\"'\`(=,;\\s])/(${top.join("|")})(?=[/\"'\`)?#\\s,]|$)`, "g");

const exts = new Set([".html", ".js", ".css", ".xml", ".json", ".txt", ".webmanifest"]);
let changed = 0;
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (exts.has(path.extname(e.name))) {
      const src = fs.readFileSync(p, "utf8");
      let out = src.replace(re, `$1${base}/$2`);
      // 홈 링크 href="/"
      if (p.endsWith(".html")) out = out.replace(/(\shref=["'])\/(["'])/g, `$1${base}/$2`);
      if (out !== src) {
        fs.writeFileSync(p, out);
        changed++;
      }
    }
  }
}
walk(dist);
console.log(`basePathRewrite: ${base} → ${changed} files`);
