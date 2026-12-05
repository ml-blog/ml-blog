// 글의 논문 링크(paper.url)로 논문 정보(제목·저자·연도·학회)를 찾아 앞부분(YAML)에 채운다.
//
//   pnpm paper:fill                  모든 글
//   pnpm paper:fill <글 파일> ...     몇 편만
//
// - arXiv 링크(arxiv.org/abs·pdf)는 arXiv, DOI 링크(doi.org/10.…, 주소 안의 10.xxxx/…)는 Crossref 에서 찾는다.
//   그 밖의 링크(OpenReview 등)는 찾지 않으니 직접 적는다.
// - 이미 적힌 항목은 바꾸지 않는다. 비어 있는 항목만 채운다.
// - paper 를 링크 한 줄로 적어도 된다: paper: "https://arxiv.org/abs/2106.09685"
// - 인터넷이 안 되거나 찾지 못하면 경고만 하고 넘어간다 (오류로 끝나지 않는다).
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const BLOG = path.join(ROOT, "src/content/blog");
const FIELDS = ["title", "authors", "year", "venue"];
const UA = "ml-blog-paper-fill (static site build script)";

// ---------- 학회·저널 약칭 ----------
// [약칭, 찾을 패턴들]. 위에서부터 찾는다 (NAACL 을 ACL 보다 먼저)
const VENUES = [
  ["NeurIPS", [/\bNeurIPS\b/i, /\bNIPS\b/, /Neural Information Processing Systems/i]],
  ["ICML", [/\bICML\b/, /International Conference on Machine Learning/i]],
  ["ICLR", [/\bICLR\b/, /International Conference on Learning Representations/i]],
  ["CVPR", [/\bCVPR\b/, /Computer Vision and Pattern Recognition/i]],
  ["ICCV", [/\bICCV\b/, /International Conference on Computer Vision\b/i]],
  ["ECCV", [/\bECCV\b/, /European Conference on Computer Vision/i]],
  ["WACV", [/\bWACV\b/, /Winter Conference on Applications of Computer Vision/i]],
  ["NAACL", [/\bNAACL\b/, /North American Chapter of the Association for Computational Linguistics/i]],
  ["EMNLP", [/\bEMNLP\b/, /Empirical Methods in Natural Language Processing/i]],
  ["ACL", [/\bACL\b/, /Annual Meeting of the Association for Computational Linguistics/i]],
  ["COLM", [/\bCOLM\b/, /Conference on Language Modeling/i]],
  ["AAAI", [/\bAAAI\b/]],
  ["IJCAI", [/\bIJCAI\b/]],
  ["KDD", [/\bKDD\b/, /Knowledge Discovery and Data Mining/i]],
  ["AISTATS", [/\bAISTATS\b/, /Artificial Intelligence and Statistics/i]],
  ["UAI", [/\bUAI\b/, /Uncertainty in Artificial Intelligence/i]],
  ["CoRL", [/\bCoRL\b/, /Conference on Robot Learning/i]],
  ["ICRA", [/\bICRA\b/, /International Conference on Robotics and Automation/i]],
  ["IROS", [/\bIROS\b/, /Intelligent Robots and Systems/i]],
  ["JMLR", [/\bJMLR\b/, /Journal of Machine Learning Research/i]],
  ["TMLR", [/\bTMLR\b/, /Transactions on Machine Learning Research/i]],
  ["TPAMI", [/\bTPAMI\b/, /Pattern Analysis and Machine Intelligence/i]],
];
// 글 몇 개에서 학회 약칭과 연도를 찾는다 → "ICLR 2022"
function venueFrom(texts, fallbackYear) {
  for (const t of texts.filter(Boolean)) {
    for (const [abbr, pats] of VENUES) {
      if (!pats.some((p) => p.test(t))) continue;
      const year = t.match(/\b(19|20)\d{2}\b/)?.[0] ?? fallbackYear;
      return year ? `${abbr} ${year}` : abbr;
    }
  }
}

// 저자: 1~2명이면 이름 그대로, 3명 이상이면 "1저자 성 et al."
const authorsText = (names) => {
  const list = names.map((n) => n.trim()).filter(Boolean);
  if (!list.length) return undefined;
  if (list.length <= 2) return list.join(", ");
  return `${list[0].split(/\s+/).at(-1)} et al.`;
};
const clean = (s) => s?.replace(/\s+/g, " ").trim();

// ---------- 링크 → 어디서 찾을지 ----------
const arxivId = (url) => url.match(/arxiv\.org\/(?:abs|pdf|html)\/([0-9]{4}\.[0-9]{4,5}|[a-z-]+(?:\.[A-Z]{2})?\/[0-9]{7})/i)?.[1];
const doiOf = (url) => decodeURIComponent(url).match(/\b(10\.\d{4,9}\/[^\s?#"]+)/)?.[1]?.replace(/\.pdf$/i, "");

async function get(url, accept) {
  const res = await fetch(url, { headers: { "User-Agent": UA, ...(accept ? { Accept: accept } : {}) } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res;
}

// arXiv: 여러 편을 한 번에 묻는다
async function fromArxiv(ids) {
  const out = new Map();
  if (!ids.length) return out;
  const xml = await (await get(`https://export.arxiv.org/api/query?id_list=${ids.join(",")}&max_results=${ids.length}`)).text();
  for (const entry of xml.split("<entry>").slice(1)) {
    const tag = (name) => clean(entry.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1]);
    const id = tag("id")?.match(/abs\/(.+?)(v\d+)?$/)?.[1];
    if (!id) continue;
    const year = tag("published")?.slice(0, 4);
    const names = [...entry.matchAll(/<name>([\s\S]*?)<\/name>/g)].map((m) => m[1]);
    out.set(id, {
      title: tag("title"),
      authors: authorsText(names),
      year: year ? Number(year) : undefined,
      venue: venueFrom([tag("arxiv:journal_ref"), tag("arxiv:comment")]),
    });
  }
  return out;
}

// DOI: Crossref
async function fromDoi(doi) {
  const m = (await (await get(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, "application/json")).json()).message;
  const year = (m.issued ?? m.published)?.["date-parts"]?.[0]?.[0];
  const container = m["container-title"]?.[0] ?? m.event?.name;
  return {
    title: clean(m.title?.[0]),
    authors: authorsText((m.author ?? []).map((a) => [a.given, a.family].filter(Boolean).join(" "))),
    year,
    venue: venueFrom([container, m.event?.name, m["short-container-title"]?.[0]], year) ?? clean(m["short-container-title"]?.[0] ?? container),
  };
}

// ---------- 앞부분(YAML) 고치기: 글자 그대로 두고 빈 항목 줄만 더한다 ----------
const yamlValue = (k, v) => (k === "year" ? String(v) : JSON.stringify(String(v)));

function fillText(text, info) {
  const lines = text.split("\n");
  const end = lines.indexOf("---", 1);
  const start = lines.findIndex((l, i) => i < end && /^paper:/.test(l));
  if (start < 0) return text;
  // paper: "링크" 한 줄이면 블록으로 바꾼다
  const inline = lines[start].match(/^paper:\s*["']?(https?:\/\/[^"'\s#]+)["']?\s*(#.*)?$/);
  if (inline) lines.splice(start, 1, "paper:", `  url: "${inline[1]}"`);
  let last = start;
  for (let i = start + 1; i < end + (inline ? 1 : 0); i++) {
    if (/^\s+\S/.test(lines[i])) last = i;
    else if (lines[i].trim() !== "") break;
  }
  // 템플릿의 "  # title: ..." 같은 자리 표시 줄이 있으면 그 줄을 바꾸고, 없으면 블록 끝에 더한다
  const add = [];
  for (const k of FIELDS.filter((k) => info[k] !== undefined && info[k] !== "")) {
    const line = `  ${k}: ${yamlValue(k, info[k])}`;
    const slot = lines.findIndex((l, i) => i > start && i <= last && new RegExp(`^\\s+#\\s*${k}:`).test(l));
    if (slot >= 0) lines[slot] = line;
    else add.push(line);
  }
  lines.splice(last + 1, 0, ...add);
  return lines.join("\n");
}

// ---------- 실행 ----------
const args = process.argv.slice(2);
const files = args.length
  ? args.map((f) => path.resolve(f)).filter((f) => !path.basename(f).startsWith("_")) // _template.md 등은 건너뛴다
  : fs
      .readdirSync(BLOG, { recursive: true })
      .filter((f) => /\.mdx?$/.test(f) && !path.basename(f).startsWith("_"))
      .map((f) => path.join(BLOG, f));

const todo = [];
for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  let data;
  try {
    data = matter(text).data;
  } catch {
    continue; // 형식 오류는 pnpm check:content 가 알려 준다
  }
  const paper = typeof data.paper === "string" ? { url: data.paper } : data.paper;
  const url = paper?.url ?? paper?.link;
  if (!url) continue;
  const missing = FIELDS.filter((k) => paper[k] === undefined || paper[k] === null || paper[k] === "");
  if (!missing.length) continue;
  todo.push({ file, text, url, missing, arxiv: arxivId(url), doi: arxivId(url) ? undefined : doiOf(url) });
}

const rel = (f) => path.relative(ROOT, f);
let arxiv = new Map();
try {
  arxiv = await fromArxiv([...new Set(todo.map((t) => t.arxiv).filter(Boolean))]);
} catch (e) {
  console.warn(`▲ arXiv 에 물어보지 못했어요 (${e.message}). 인터넷 연결을 확인하고 다시 실행하거나 직접 적어 주세요.`);
}

let changed = 0;
for (const t of todo) {
  let info;
  try {
    if (t.arxiv) info = arxiv.get(t.arxiv);
    else if (t.doi) info = await fromDoi(t.doi);
    else {
      console.warn(`▲ ${rel(t.file)}: ${t.url} 은 자동으로 찾을 수 없는 링크예요 → paper 의 ${t.missing.join(", ")} 를 직접 적기 (arXiv·DOI 링크면 자동)`);
      continue;
    }
  } catch (e) {
    console.warn(`▲ ${rel(t.file)}: ${t.url} 정보를 가져오지 못했어요 (${e.message})`);
    continue;
  }
  if (!info) {
    console.warn(`▲ ${rel(t.file)}: ${t.url} 에서 논문을 찾지 못했어요 → 링크 확인`);
    continue;
  }
  const add = Object.fromEntries(t.missing.filter((k) => info[k] !== undefined).map((k) => [k, info[k]]));
  if (!Object.keys(add).length) continue;
  fs.writeFileSync(t.file, fillText(t.text, add));
  changed++;
  console.log(`✔ ${rel(t.file)}: ${Object.entries(add).map(([k, v]) => `${k}=${v}`).join(", ")}`);
  const still = t.missing.filter((k) => !(k in add));
  if (still.length) console.log(`  (${still.join(", ")}: 못 찾았어요. 필요하면 직접 적기)`);
}
console.log(changed ? `\n글 ${changed}편에 논문 정보를 채웠어요.` : "채울 논문 정보가 없어요.");
