// /write 글쓰기 화면: GitHub 토큰으로 로그인하면 이 저장소에 바로 커밋한다.
//  - 새 논문 리뷰        → src/content/blog/<id>/<주소>.md (+ 이미지 src/content/blog/<id>/img/)
//  - 내 글 고치기        → 같은 파일을 Markdown 그대로 고친다 (이미지 추가 가능)
//  - 이번 주 논문        → src/content/homepage/-index.md 의 this_week
//  - 프로필              → src/content/authors/<id>.md + src/participants/<id>/profile.json
// 한 번 저장 = 커밋 하나. 커밋되면 GitHub Actions 가 검사·빌드·배포를 한다 (1~2분).
import { slug } from "github-slugger";
import { AVATAR_PRESETS, BACKGROUNDS, PRESET_IDS, TOWN_ME_KEY, bgColor, presetPhotoUrl } from "@/features/town/avatar";
import kitPrompt from "@/avatars/avatar-generation-kit/prompt.md?raw";

// 아바타 생성 키트 프롬프트에서 사람이 AI에 붙여 넣을 부분만 (Character brief ~ Negative constraints)
const AVATAR_PROMPT = (() => {
  const body = kitPrompt.slice(kitPrompt.indexOf("## Character brief"), kitPrompt.indexOf("## Batch workflow")).trim();
  return `Use the attached image as the visual style reference.\n\n${body}\n`;
})();

export type WriterAuthor = {
  id: string;
  name: string;
  description?: string;
  music?: string;
  greeting?: string;
  nowReading?: string;
  preset?: string;
  background?: string;
};
export type WriterData = {
  repo: string;
  branch: string;
  authors: WriterAuthor[];
  posts: { id: string; title: string; author: string; path: string }[];
  categories: string[];
  thisWeek?: { paper?: string; link?: string; presenter?: string; date?: string };
};

type User = { login: string; avatar: string };
type Tab = "post" | "edit" | "week" | "profile";
type Upload = { file: File; name: string };

const TOKEN_KEY = "ml-blog-gh-token";
const API = "https://api.github.com";
const MAX_IMAGE = 5 * 1024 * 1024;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
// YAML 앞머리: 문자열은 JSON 문자열로 쓰면 YAML 에서도 그대로 읽힌다
const q = (s: string) => JSON.stringify(s);
// 파일·글 주소: 영문 소문자·숫자·하이픈
const cleanName = (s: string) =>
  slug(s)
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);

// UTF-8 ↔ base64 (GitHub API)
function textToBase64(text: string) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const base64ToText = (b64: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
const fileToBase64 = (f: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(new Error(`${f.name} 을(를) 읽지 못했어요.`));
    r.readAsDataURL(f);
  });

// 논문 링크 → 제목·저자·연도·학회 (브라우저에서 바로: arXiv 는 DataCite, 다른 DOI 는 Crossref)
const authorsText = (names: string[]) => {
  const list = names.map((n) => n.trim()).filter(Boolean);
  if (!list.length) return "";
  return list.length <= 2 ? list.join(", ") : `${list[0].split(/\s+/).at(-1)} et al.`;
};
const clean = (s?: string) => (s ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
export async function lookupPaper(url: string) {
  const arxiv = /arxiv\.org\/(?:abs|pdf|html)\/([0-9]{4}\.[0-9]{4,5})/i.exec(url)?.[1];
  const doi = arxiv ? `10.48550/arXiv.${arxiv}` : /(10\.\d{4,9}\/[^\s?#]+)/.exec(decodeURIComponent(url))?.[1];
  if (!doi) throw new Error("arXiv 나 DOI 링크만 자동으로 채울 수 있어요. 직접 적어 주세요.");
  if (arxiv) {
    const r = await fetch(`https://api.datacite.org/dois/${doi}`);
    if (!r.ok) throw new Error("arXiv 에서 논문을 찾지 못했어요.");
    const a = (await r.json()).data.attributes;
    return {
      title: clean(a.titles?.[0]?.title),
      authors: authorsText((a.creators ?? []).map((c: { name?: string; givenName?: string; familyName?: string }) => (c.givenName ? `${c.givenName} ${c.familyName}` : (c.name ?? "")))),
      year: String(a.publicationYear ?? ""),
      venue: "",
    };
  }
  const r = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
  if (!r.ok) throw new Error("DOI 로 논문을 찾지 못했어요.");
  const m = (await r.json()).message;
  return {
    title: clean(m.title?.[0]),
    authors: authorsText((m.author ?? []).map((a: { given?: string; family?: string }) => [a.given, a.family].filter(Boolean).join(" "))),
    year: String((m.issued ?? m.published)?.["date-parts"]?.[0]?.[0] ?? ""),
    venue: clean(m["short-container-title"]?.[0] ?? m["container-title"]?.[0]),
  };
}

export function buildPostMarkdown(f: {
  title: string;
  description: string;
  date: Date;
  author: string;
  category: string;
  tags: string[];
  paper: { title: string; authors: string; year: string; venue: string; url: string };
  thumbnail: string;
  body: string;
}) {
  // 날짜는 한국 시간으로 (예: 2026-12-05T10:30:00+09:00)
  const kst = new Date(f.date.getTime() + 9 * 3600_000).toISOString().slice(0, 19) + "+09:00";
  const lines: string[] = ["---", `title: ${q(f.title)}`];
  if (f.description) lines.push(`description: ${q(f.description)}`);
  lines.push(`date: ${kst}`, `author: ${f.author}`, `categories: [${q(f.category || "Others")}]`, `tags: [${f.tags.map(q).join(", ")}]`);
  if (f.paper.title || f.paper.url) {
    lines.push("paper:");
    if (f.paper.url) lines.push(`  url: ${q(f.paper.url)}`);
    if (f.paper.title) lines.push(`  title: ${q(f.paper.title)}`);
    if (f.paper.authors) lines.push(`  authors: ${q(f.paper.authors)}`);
    if (/^\d{4}$/.test(f.paper.year)) lines.push(`  year: ${f.paper.year}`);
    if (f.paper.venue) lines.push(`  venue: ${q(f.paper.venue)}`);
  }
  if (f.thumbnail) lines.push(`thumbnail: ${q(f.thumbnail)}`);
  lines.push("draft: false", "---", "", f.body.trim(), "");
  return lines.join("\n");
}

// 홈 -index.md 의 this_week 블록만 갈아 끼운다 (나머지 내용·주석은 그대로)
export function replaceThisWeek(md: string, w: { paper: string; link: string; presenter: string; date: string }) {
  const block = [
    "this_week:",
    `  paper: ${q(w.paper)}`,
    w.link && `  link: ${q(w.link)}`,
    w.presenter && `  presenter: ${q(w.presenter)}`,
    /^\d{4}-\d{2}-\d{2}$/.test(w.date) && `  date: ${w.date}`,
  ]
    .filter((l): l is string => typeof l === "string" && l !== "")
    .join("\n");
  const re = /^this_week:[^\n]*\n(?:[ \t]+[^\n]*\n?)*/m;
  if (re.test(md)) return md.replace(re, block + "\n");
  return md.replace(/\n---\s*\n/, `\n${block}\n---\n`);
}

// 참여자 소개 .md: 이름·한 줄 소개·음악·본문만 바꾸고 나머지(image, email, social …)는 그대로 둔다
function buildAuthorMarkdown(f: { name: string; description: string; github: string; music: string; body: string; existing?: string }) {
  const front = f.existing?.split(/\n---\s*\n/)[0].replace(/^---\s*\n/, "") ?? "";
  const keys = new Set(["title", "description", "music"]);
  const kept = front
    .split(/\n(?=[^\s#-][^\n:]*:)/)
    .filter((block) => block.trim() && !keys.has(block.split(":")[0].trim()));
  if (!kept.some((b) => b.startsWith("social:")))
    kept.push(["social:", "  - name: github", "    icon: FaGithub", `    link: https://github.com/${f.github}`].join("\n"));
  if (!kept.some((b) => b.startsWith("features:"))) kept.unshift("features: []");
  const lines = [`title: ${q(f.name)}`, `description: ${q(f.description)}`, ...(f.music ? [`music: ${q(f.music)}`] : []), ...kept];
  return ["---", ...lines, "---", "", f.body.trim(), ""].join("\n");
}

export function mountWriter(el: HTMLElement, data: WriterData) {
  let token = sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || "";
  let user: User | null = null;
  let tab: Tab = "post";
  let busy = false;
  let uploads: Upload[] = [];
  let editing: { path: string; sha: string; author: string } | null = null;

  // ---------- GitHub API ----------
  const gh = async (path: string, init: RequestInit = {}) => {
    const r = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(init.headers ?? {}),
      },
    });
    if (r.status === 401) {
      forget();
      throw new Error("로그인이 만료됐어요. 다시 로그인해 주세요.");
    }
    return r;
  };
  const ghJson = async (path: string, method = "GET", body?: unknown) => {
    const r = await gh(path, body ? { method, body: JSON.stringify(body) } : { method });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(`GitHub 오류 (${r.status}${j.message ? `: ${j.message}` : ""})`), { status: r.status });
    return j;
  };
  const repo = `/repos/${data.repo}`;
  const contents = (path: string) => `${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
  const getFile = async (path: string) => {
    const r = await gh(`${contents(path)}?ref=${encodeURIComponent(data.branch)}`);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`GitHub 오류 (${r.status})`);
    const j = await r.json();
    return { sha: j.sha as string, text: base64ToText(j.content) };
  };
  const listDir = async (path: string): Promise<string[]> => {
    const r = await gh(`${contents(path)}?ref=${encodeURIComponent(data.branch)}`);
    if (!r.ok) return [];
    const j = await r.json();
    return Array.isArray(j) ? j.map((f: { name: string }) => f.name) : [];
  };

  // 파일 여러 개를 커밋 하나로 (Git Data API). 그 사이 다른 커밋이 끼어들면 한 번 다시 한다
  type NewFile = { path: string; text?: string; base64?: string };
  const commit = async (files: NewFile[], message: string, retry = true): Promise<void> => {
    const ref = await ghJson(`${repo}/git/ref/heads/${encodeURIComponent(data.branch)}`);
    const head = ref.object.sha as string;
    const parent = await ghJson(`${repo}/git/commits/${head}`);
    const tree = await Promise.all(
      files.map(async (f) => {
        const blob = await ghJson(`${repo}/git/blobs`, "POST", { content: f.base64 ?? textToBase64(f.text ?? ""), encoding: "base64" });
        return { path: f.path, mode: "100644", type: "blob", sha: blob.sha };
      }),
    );
    const newTree = await ghJson(`${repo}/git/trees`, "POST", { base_tree: parent.tree.sha, tree });
    const c = await ghJson(`${repo}/git/commits`, "POST", { message, tree: newTree.sha, parents: [head] });
    try {
      await ghJson(`${repo}/git/refs/heads/${encodeURIComponent(data.branch)}`, "PATCH", { sha: c.sha });
    } catch (e) {
      if (retry && (e as { status?: number }).status === 422) return commit(files, message, false);
      throw e;
    }
  };

  const forget = () => {
    token = "";
    user = null;
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  };

  // 토큰 확인: 누구인지, 이 저장소에 쓸 수 있는지
  const verify = async (): Promise<string | null> => {
    const me = await fetch(`${API}/user`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" } });
    if (me.status === 401) return "토큰이 맞지 않거나 만료됐어요.";
    if (!me.ok) return `GitHub 오류 (${me.status})`;
    const u = await me.json();
    const r = await fetch(`${API}${repo}`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" } });
    if (!r.ok) return `저장소 ${data.repo} 에 접근할 수 없어요. 토큰의 Repository access 에 이 저장소가 들어 있는지 확인해 주세요.`;
    const j = await r.json();
    if (!j.permissions?.push)
      return `${u.login} 계정은 ${data.repo} 에 쓸 권한이 없어요. 저장소 관리자에게 협업자(Collaborator)로 추가해 달라고 해 주세요.`;
    user = { login: u.login, avatar: u.avatar_url };
    return null;
  };

  // GitHub 아이디 → 참여자 id (소문자, 영문·숫자·-). 이미 등록된 참여자면 그 id
  const myId = () => {
    const login = user!.login.toLowerCase();
    return data.authors.find((a) => a.id === login)?.id ?? cleanName(login);
  };
  const me = () => data.authors.find((a) => a.id === myId());

  // ---------- 화면 조각 ----------
  const errorBox = (msg: string) => (msg ? `<p class="writer-error" role="alert">${esc(msg)}</p>` : "");
  const okBox = (msg: string) => (msg ? `<p class="writer-ok" role="status">${msg}</p>` : "");

  const renderLogin = (msg = "") => {
    el.innerHTML = `<div class="writer-card writer-login">
      <h2 class="writer-title">GitHub 로 로그인</h2>
      <p class="writer-text">로그인하면 논문 리뷰를 올리고 고치고, 이번 주 논문을 정하고, 내 프로필을 등록할 수 있어요.
        저장하면 <b>${esc(data.repo)}</b> 저장소에 바로 커밋되고 1~2분 뒤 사이트에 반영돼요.</p>
      <form data-w-token class="writer-form">
        <label>GitHub 토큰<input name="token" type="password" autocomplete="off" placeholder="github_pat_…" required /></label>
        ${errorBox(msg)}
        <div class="writer-actions">
          <label class="writer-check"><input type="checkbox" name="remember" /> 이 브라우저에 기억하기</label>
          <button type="submit" class="btn btn-primary btn-sm">로그인</button>
        </div>
      </form>
      <details class="writer-help-box"><summary>토큰은 어떻게 만들어요?</summary>
        <ol>
          <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">새 토큰 만들기 (Fine-grained)</a>를 엽니다.</li>
          <li>Resource owner 는 <b>${esc(data.repo.split("/")[0])}</b>, Repository access 는 <b>Only select repositories</b> → <b>${esc(data.repo)}</b>.</li>
          <li>Repository permissions 에서 <b>Contents</b> 를 <b>Read and write</b> 로 바꾸고 만듭니다.</li>
          <li>나온 토큰(github_pat_…)을 위 칸에 붙여 넣습니다.</li>
        </ol>
        <p>토큰은 이 브라우저에만 저장되고 GitHub 말고는 어디에도 보내지 않아요. 저장소에 쓸 권한이 없으면 관리자에게 협업자로 추가해 달라고 하세요.</p>
      </details>
    </div>`;
  };

  const tabs = () => `<div class="writer-tabs" role="tablist">
      ${(
        [
          ["post", "새 리뷰"],
          ["edit", "내 글 고치기"],
          ["week", "이번 주 논문"],
          ["profile", me() ? "내 프로필" : "프로필 등록"],
        ] as const
      )
        .map(([k, l]) => `<button type="button" role="tab" data-w-tab="${k}" aria-selected="${tab === k}">${l}</button>`)
        .join("")}
    </div>`;

  const head = () => `<div class="writer-head">
      <span><img src="${esc(user!.avatar)}" alt="" class="writer-avatar" /> <b>${esc(user!.login)}</b> 로 로그인됨</span>
      <button type="button" class="writer-link" data-w-logout>로그아웃</button>
    </div>${tabs()}`;

  // 이미지 넣기: 고르면 본문 커서 자리에 ![](./img/파일) 을 넣고, 저장할 때 같이 올린다
  const imagePicker = (withThumb: boolean) => `<fieldset class="writer-box">
      <legend>그림</legend>
      <label class="writer-file">그림 파일 고르기 (png·jpg·gif·webp·svg, 5MB 이하)
        <input type="file" data-w-images accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml" multiple /></label>
      <ul class="writer-uploads" data-w-uploads></ul>
      ${
        withThumb
          ? `<label>썸네일 (목록·공유 카드 그림)<select name="thumbnail" data-w-thumb><option value="">본문의 첫 그림 (자동)</option></select></label>`
          : ""
      }
      <p class="writer-help">본문에 <code>![설명](./img/파일.png "캡션")</code> 이 들어가요. 따옴표 안 캡션은 그림 아래에 보여요. 논문 그림이면 캡션에 출처를 적어 주세요.</p>
    </fieldset>`;

  const postForm = () => {
    const mine = me();
    const authorOpts = data.authors
      .map((a) => `<option value="${esc(a.id)}"${mine?.id === a.id ? " selected" : ""}>${esc(a.name)}</option>`)
      .join("");
    return `<form data-w-post class="writer-form">
        ${mine ? "" : `<p class="writer-note">아직 참여자로 등록되지 않았어요. <button type="button" class="writer-link" data-w-tab="profile">프로필 등록</button>을 먼저 하면 내 이름으로 올릴 수 있어요.</p>`}
        <div class="writer-row">
          <label>글쓴이<select name="author" required>${authorOpts}</select></label>
          <label>분야<input name="category" list="writer-cats" placeholder="예: NLP" required /></label>
          <datalist id="writer-cats">${data.categories.map((c) => `<option value="${esc(c)}"></option>`).join("")}</datalist>
        </div>
        <label>글 제목<input name="title" required maxlength="120" placeholder="예: LoRA: 적은 파라미터로 대형 모델 미세조정하기" /></label>
        <fieldset class="writer-box">
          <legend>논문 정보</legend>
          <div class="writer-inline">
            <label>링크 (arXiv·DOI)<input name="paperUrl" type="url" placeholder="https://arxiv.org/abs/…" /></label>
            <button type="button" class="btn btn-outline-primary btn-sm" data-w-fill>링크로 채우기</button>
          </div>
          <label>논문 제목<input name="paperTitle" required placeholder="LoRA: Low-Rank Adaptation of Large Language Models" /></label>
          <div class="writer-row">
            <label>저자<input name="paperAuthors" placeholder="Hu et al." /></label>
            <label>연도<input name="paperYear" inputmode="numeric" pattern="\\d{4}" maxlength="4" placeholder="2021" /></label>
            <label>학회·저널<input name="paperVenue" placeholder="ICLR 2022" /></label>
          </div>
          <p class="writer-help">arXiv·DOI 링크를 넣고 <b>링크로 채우기</b>를 누르면 비어 있는 칸이 채워져요. 학회는 직접 적어 주세요.</p>
          <p class="writer-help" data-w-slug>글 주소는 논문 제목으로 자동으로 정해져요.</p>
        </fieldset>
        <label>태그<input name="tags" placeholder="쉼표로 구분: fine-tuning, llm" /></label>
        <label>본문 (Markdown · 수식 $…$ · 제목은 ## 부터)<textarea name="body" rows="16" required placeholder="## 문제&#10;&#10;## 방법&#10;&#10;## 논문 결과&#10;&#10;## 정리"></textarea></label>
        ${imagePicker(true)}
        <div data-w-msg></div>
        <div class="writer-actions"><span class="writer-help">올리면 바로 공개돼요.</span>
          <button type="submit" class="btn btn-primary btn-sm" data-w-submit>올리기</button></div>
      </form>`;
  };

  const editForm = () => {
    const mine = data.posts.filter((p) => p.author === myId());
    if (!mine.length) return `<p class="writer-text">아직 올린 글이 없어요. <b>새 리뷰</b> 탭에서 먼저 올려 보세요.</p>`;
    return `<form data-w-edit class="writer-form">
        <label>고칠 글<select name="post" data-w-pick><option value="">글을 고르세요</option>
          ${mine.map((p) => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join("")}</select></label>
        <div data-w-editor hidden>
          <label>글 전체 (맨 위 --- 사이는 제목·날짜·논문 정보예요)<textarea name="text" rows="22"></textarea></label>
          ${imagePicker(false)}
          <div data-w-msg></div>
          <div class="writer-actions"><span class="writer-help">썸네일을 바꾸려면 위쪽에 <code>thumbnail: "./img/파일.png"</code> 를 적어요.</span>
            <button type="submit" class="btn btn-primary btn-sm" data-w-submit>저장</button></div>
        </div>
      </form>`;
  };

  const weekForm = () => {
    const w = data.thisWeek ?? {};
    const presenterId = data.authors.find((a) => a.name === w.presenter || a.id === w.presenter)?.id ?? "";
    const opts = [`<option value="">(정하지 않음)</option>`]
      .concat(data.authors.map((a) => `<option value="${esc(a.id)}"${a.id === presenterId ? " selected" : ""}>${esc(a.name)}</option>`))
      .join("");
    const iso = w.date ? (/\d{4}[.-]\d{2}[.-]\d{2}/.exec(w.date)?.[0] ?? "").replace(/\./g, "-") : "";
    return `<form data-w-week class="writer-form">
        <p class="writer-help">홈 화면과 마을 광장 게시판에 보이는 "이번 주에 읽을 논문"을 바꿔요.</p>
        <label>논문 제목<input name="paper" required value="${esc(w.paper ?? "")}" placeholder="Denoising Diffusion Probabilistic Models" /></label>
        <label>링크<input name="link" type="url" value="${esc(w.link ?? "")}" placeholder="https://arxiv.org/abs/…" /></label>
        <div class="writer-row">
          <label>발표<select name="presenter">${opts}</select></label>
          <label>날짜<input name="date" type="date" value="${esc(iso)}" /></label>
        </div>
        <div data-w-msg></div>
        <div class="writer-actions"><span></span><button type="submit" class="btn btn-primary btn-sm" data-w-submit>저장</button></div>
      </form>`;
  };

  // 프로필 사진 = 마을 캐릭터: 후보 그림 하나 + 배경색
  const lookPicker = (a?: WriterAuthor) => {
    let town: { preset?: string; bg?: string } = {};
    try {
      town = JSON.parse(localStorage.getItem(TOWN_ME_KEY) ?? "{}")?.look ?? {};
    } catch {
      /* 무시 */
    }
    const preset = a?.preset && a.preset in AVATAR_PRESETS ? a.preset : town.preset && town.preset in AVATAR_PRESETS ? town.preset : PRESET_IDS[0];
    const bg = bgColor(a?.background) ?? (a ? undefined : bgColor(town.bg)) ?? AVATAR_PRESETS[preset].bg;
    return `<fieldset class="writer-box" data-w-look>
      <legend>프로필 사진 (마을 캐릭터와 같아요)</legend>
      <div class="writer-looks">
        ${PRESET_IDS.map(
          (p) => `<label class="writer-look" title="${esc(AVATAR_PRESETS[p].name)}">
            <input type="radio" name="preset" value="${esc(p)}"${p === preset ? " checked" : ""} />
            <span class="writer-look-pic" style="background:${esc(bg)}"><img src="${presetPhotoUrl(p)}" alt="" width="128" height="128" loading="lazy" /></span>
            <span>${esc(AVATAR_PRESETS[p].name)}</span></label>`,
        ).join("")}
      </div>
      <div class="writer-swatches" role="radiogroup" aria-label="배경색">
        ${BACKGROUNDS.map(
          (b) => `<label class="writer-swatch" title="${esc(b.name)}"><input type="radio" name="background" value="${esc(b.id)}"${b.color === bg ? " checked" : ""} />
            <span style="background:${esc(b.color)}"></span></label>`,
        ).join("")}
      </div>
      <details class="writer-help-box">
        <summary>마음에 드는 캐릭터가 없나요? 내 AI로 만들기</summary>
        <ol>
          <li><a href="/avatars/reference.png" download="ml-blog-avatar-reference.png">기준 그림</a>을 내려받습니다. 지금 후보들의 그림체예요.</li>
          <li><button type="button" class="writer-link" data-w-copy-prompt>프롬프트 복사</button> 를 누르고, "Character brief" 의 <code>{{…}}</code> 칸만 원하는 모습(이름·머리·옷·소품·동그라미 색)으로 바꿉니다.</li>
          <li>ChatGPT·Gemini 같은 이미지 생성 AI에 기준 그림을 첨부하고 프롬프트를 붙여 넣습니다. 그림체가 기준 그림과 다르면 다시 만들어 달라고 하세요.</li>
          <li>받은 그림(정사각형 PNG, 한 장에 한 명)을 저장소 관리자에게 보내면 후보로 넣어 줍니다. 들어가면 여기서 고를 수 있어요.</li>
        </ol>
      </details>
    </fieldset>`;
  };

  let profileFiles: { md: { sha: string; text: string } | null; json: { sha: string; text: string } | null } = { md: null, json: null };
  const bodyOf = (md?: string) => (md ? md.split(/\n---\s*\n/).slice(1).join("\n---\n").trim() : "");

  const profileForm = () => {
    const a = me();
    return `<form data-w-profile class="writer-form">
        <p class="writer-help">About 페이지와 마을 연구실에 보이는 내 소개예요. 참여자 id 는 GitHub 아이디로 <b>${esc(myId())}</b> 예요.</p>
        <div class="writer-row">
          <label>이름<input name="name" required maxlength="30" value="${esc(a?.name ?? user!.login)}" /></label>
          <label>한 줄 소개<input name="description" required maxlength="80" value="${esc(a?.description ?? "")}" placeholder="논문을 읽고 정리하는 걸 좋아합니다." /></label>
        </div>
        <div class="writer-row">
          <label>마을 인사말<input name="greeting" maxlength="60" value="${esc(a?.greeting ?? "")}" placeholder="안녕하세요! 오늘은 어떤 논문 읽으러 왔어요?" /></label>
          <label>요즘 읽는 논문<input name="nowReading" maxlength="60" value="${esc(a?.nowReading ?? "")}" /></label>
        </div>
        <label>음악 (YouTube·Spotify 주소, 선택)<input name="music" type="url" value="${esc(a?.music ?? "")}" /></label>
        <label>자기소개 (Markdown)<textarea name="body" rows="5" placeholder="어떤 분야에 관심 있는지, 무엇을 읽고 싶은지">${esc(bodyOf(profileFiles.md?.text))}</textarea></label>
        ${lookPicker(a)}
        <div data-w-msg></div>
        <div class="writer-actions"><span></span><button type="submit" class="btn btn-primary btn-sm" data-w-submit>${a ? "저장" : "등록"}</button></div>
      </form>`;
  };

  const render = async (msg = "") => {
    uploads = [];
    editing = null;
    const body =
      tab === "post" ? postForm() : tab === "edit" ? editForm() : tab === "week" ? weekForm() : `<p class="writer-text">프로필 불러오는 중…</p>`;
    el.innerHTML = `<div class="writer-card">${head()}${okBox(msg)}${body}</div>`;
    if (tab === "profile") {
      let err = "";
      try {
        const id = myId();
        profileFiles = { md: await getFile(`src/content/authors/${id}.md`), json: await getFile(`src/participants/${id}/profile.json`) };
      } catch (e) {
        err = (e as Error).message;
      }
      el.innerHTML = `<div class="writer-card">${head()}${okBox(msg)}${profileForm()}</div>`;
      if (err) showMsg(err);
    }
    if (tab === "post") wireSlug();
  };

  const showMsg = (msg: string) => {
    const slot = el.querySelector("[data-w-msg]");
    if (slot) slot.innerHTML = errorBox(msg);
  };

  // 글 주소: 논문 제목에서 짧은 영어 단어 1~2개.
  // "LoRA: Low-Rank …" 처럼 콜론 앞이 짧은 이름이면 그 이름(lora), 아니면 뜻 있는 앞 단어 두 개(attention-need).
  // 다른 글과 겹치면 연도, 그래도 겹치면 숫자를 붙인다.
  const postSlug = (title: string, year = "") => {
    const stop = new Set("a an the of for and or to in on at by with via from into is are be your you we our how why what when do does all toward towards using based".split(" "));
    const head = title.includes(":") ? cleanName(title.split(":")[0]) : "";
    const words = cleanName(title).split("-").filter((w) => w && !stop.has(w));
    let base = head && head.split("-").length <= 2 ? head : words.slice(0, 2).join("-");
    if (!base) base = `review-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`;
    const taken = new Set(data.posts.map((p) => p.id));
    if (!taken.has(base)) return base;
    const y = /^\d{4}$/.test(year) ? year : String(new Date().getFullYear());
    if (!taken.has(`${base}-${y}`)) return `${base}-${y}`;
    for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
  };

  // 논문 제목·글 제목을 쓰면 자동으로 정해질 글 주소를 미리 보여 준다
  const wireSlug = () => {
    const form = el.querySelector<HTMLFormElement>("[data-w-post]");
    if (!form) return;
    const out = form.querySelector<HTMLElement>("[data-w-slug]")!;
    const show = () => {
      const id = postSlug(val(form, "paperTitle") || val(form, "title"), val(form, "paperYear"));
      out.innerHTML = id ? `글 주소: <b>/blog/${esc(id)}</b> (논문 제목으로 자동)` : "글 주소는 논문 제목으로 자동으로 정해져요.";
    };
    for (const n of ["paperTitle", "title", "paperYear"]) (form.elements.namedItem(n) as HTMLInputElement).addEventListener("input", show);
  };

  // 고른 그림: 이름을 정리하고 본문 커서 자리에 넣는다
  const addImages = (input: HTMLInputElement) => {
    const form = input.closest("form")!;
    const area = form.querySelector<HTMLTextAreaElement>("textarea")!;
    const lines: string[] = [];
    for (const file of Array.from(input.files ?? [])) {
      if (file.size > MAX_IMAGE) {
        showMsg(`${file.name} 은(는) 5MB 보다 커요. 줄여서 다시 골라 주세요.`);
        continue;
      }
      const ext = (file.name.split(".").pop() ?? "png").toLowerCase().replace("jpeg", "jpg");
      let base = cleanName(file.name.replace(/\.[^.]+$/, "")) || "image";
      while (uploads.some((u) => u.name === `${base}.${ext}`)) base += "-2";
      const name = `${base}.${ext}`;
      uploads.push({ file, name });
      lines.push(`![](./img/${name})`);
    }
    input.value = "";
    if (lines.length) {
      const at = area.selectionStart ?? area.value.length;
      const text = `\n\n${lines.join("\n\n")}\n\n`;
      area.value = area.value.slice(0, at) + text + area.value.slice(at);
      area.focus();
    }
    renderUploads(form);
  };
  const renderUploads = (form: HTMLFormElement) => {
    const list = form.querySelector("[data-w-uploads]")!;
    list.innerHTML = uploads
      .map((u, i) => `<li><img src="${URL.createObjectURL(u.file)}" alt="" /><code>./img/${esc(u.name)}</code>
        <button type="button" class="writer-link" data-w-unupload="${i}">빼기</button></li>`)
      .join("");
    const thumb = form.querySelector<HTMLSelectElement>("[data-w-thumb]");
    if (thumb) {
      const cur = thumb.value;
      thumb.innerHTML =
        `<option value="">본문의 첫 그림 (자동)</option>` +
        uploads.map((u) => `<option value="./img/${esc(u.name)}"${cur === `./img/${u.name}` ? " selected" : ""}>${esc(u.name)}</option>`).join("");
    }
  };

  // 저장소에 이미 같은 이름의 그림이 있으면 이름 뒤에 숫자를 붙이고 본문의 경로도 같이 바꾼다
  const imageFiles = async (author: string, body: string) => {
    const renamed = new Map<string, string>();
    if (!uploads.length) return { files: [] as NewFile[], body, renamed };
    const taken = new Set(await listDir(`src/content/blog/${author}/img`));
    const files: NewFile[] = [];
    for (const u of uploads) {
      let name = u.name;
      for (let n = 2; taken.has(name); n++) name = u.name.replace(/(\.[^.]+)$/, `-${n}$1`);
      taken.add(name);
      if (name !== u.name) {
        body = body.split(`./img/${u.name}`).join(`./img/${name}`);
        renamed.set(`./img/${u.name}`, `./img/${name}`);
      }
      files.push({ path: `src/content/blog/${author}/img/${name}`, base64: await fileToBase64(u.file) });
    }
    return { files, body, renamed };
  };

  // ---------- 저장 ----------
  const val = (form: HTMLFormElement, n: string) => ((form.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "").trim();

  const savePost = async (form: HTMLFormElement) => {
    const v = (n: string) => val(form, n);
    const author = v("author");
    const title = v("title");
    if (!author) throw new Error("글쓴이를 골라 주세요. 참여자가 아니면 프로필 등록을 먼저 해 주세요.");
    const id = postSlug(v("paperTitle") || title, v("paperYear"));
    const path = `src/content/blog/${author}/${id}.md`;
    if (await getFile(path)) throw new Error(`"${id}" 주소를 쓰는 글이 이미 있어요. 잠시 뒤 다시 올려 주세요.`);
    const { files, body, renamed } = await imageFiles(author, v("body"));
    const thumb = renamed.get(v("thumbnail")) ?? v("thumbnail");
    const md = buildPostMarkdown({
      title,
      description: "",
      // 빌드 시각보다 미래면 사이트가 글을 숨기므로 1분 전 시각으로 둔다
      date: new Date(Date.now() - 60_000),
      author,
      category: v("category"),
      tags: v("tags")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      paper: { title: v("paperTitle"), authors: v("paperAuthors"), year: v("paperYear"), venue: v("paperVenue"), url: v("paperUrl") },
      thumbnail: thumb,
      body,
    });
    await commit([{ path, text: md }, ...files], `Add review: ${v("paperTitle") || title}`);
    data.posts.push({ id, title, author, path });
    if (!data.categories.includes(v("category"))) data.categories.push(v("category"));
    return `✅ 올렸어요 · 1~2분 뒤 <a href="/blog/${esc(id)}">/blog/${esc(id)}</a> 에 나타나요`;
  };

  const loadForEdit = async (form: HTMLFormElement, id: string) => {
    const box = form.querySelector<HTMLElement>("[data-w-editor]")!;
    box.hidden = true;
    editing = null;
    uploads = [];
    renderUploads(form);
    if (!id) return;
    const post = data.posts.find((p) => p.id === id);
    if (!post) return;
    const { author, path } = post;
    const file = await getFile(path);
    if (!file) throw new Error("글 파일을 찾지 못했어요. 이미 지워졌거나 아직 배포 전일 수 있어요.");
    editing = { path, sha: file.sha, author };
    (form.elements.namedItem("text") as HTMLTextAreaElement).value = file.text;
    box.hidden = false;
  };

  const saveEdit = async (form: HTMLFormElement) => {
    if (!editing) throw new Error("고칠 글을 먼저 골라 주세요.");
    const text = (form.elements.namedItem("text") as HTMLTextAreaElement).value;
    if (!/^---\s*\n[\s\S]*?\n---\s*\n/.test(text)) throw new Error("맨 위 --- 사이(제목·날짜 등)가 깨졌어요. --- 두 줄을 남겨 주세요.");
    const { files, body } = await imageFiles(editing.author, text);
    const id = editing.path.split("/").pop()!.replace(/\.md$/, "");
    await commit([{ path: editing.path, text: body.endsWith("\n") ? body : body + "\n" }, ...files], `Update review: ${id}`);
    return `✅ 저장했어요 · 1~2분 뒤 <a href="/blog/${esc(id)}">/blog/${esc(id)}</a> 에 반영돼요`;
  };

  const saveWeek = async (form: HTMLFormElement) => {
    const w = { paper: val(form, "paper"), link: val(form, "link"), presenter: val(form, "presenter"), date: val(form, "date") };
    const path = "src/content/homepage/-index.md";
    const file = await getFile(path);
    if (!file) throw new Error("홈 설정 파일을 찾지 못했어요.");
    await commit([{ path, text: replaceThisWeek(file.text, w) }], `Set this week's paper: ${w.paper}`);
    data.thisWeek = { paper: w.paper, link: w.link, presenter: w.presenter, date: w.date };
    return "📌 이번 주 논문을 바꿨어요 · 1~2분 뒤 홈과 마을에 반영돼요";
  };

  const saveProfile = async (form: HTMLFormElement) => {
    const v = (n: string) => val(form, n);
    const id = myId();
    if (!id) throw new Error("GitHub 아이디로 참여자 id 를 만들 수 없어요.");
    const isNew = !me();
    const md = buildAuthorMarkdown({
      name: v("name"),
      description: v("description"),
      github: user!.login,
      music: v("music"),
      body: v("body") || `ML Blog 참여자 ${v("name")}입니다.`,
      existing: profileFiles.md?.text,
    });
    // profile.json: 인사말·읽는 중·캐릭터만 바꾸고, 연구실 색·등록일 같은 다른 값은 그대로
    let json: Record<string, unknown> = { $schema: "../../../.astro/collections/profiles.schema.json" };
    try {
      if (profileFiles.json) json = JSON.parse(profileFiles.json.text);
    } catch {
      /* 깨진 파일이면 새로 쓴다 */
    }
    if (!json.joined) {
      const d = new Date(Date.now() + 9 * 3600_000);
      json.joined = d.toISOString().slice(0, 10);
    }
    const preset = (form.querySelector<HTMLInputElement>("input[name=preset]:checked")?.value ?? PRESET_IDS[0]) as string;
    const background = form.querySelector<HTMLInputElement>("input[name=background]:checked")?.value;
    json.avatar = { preset, ...(background && bgColor(background) !== AVATAR_PRESETS[preset]?.bg ? { background } : {}) };
    json.greeting = v("greeting") || undefined;
    json.now_reading = v("nowReading") || undefined;
    const files: NewFile[] = [
      { path: `src/content/authors/${id}.md`, text: md },
      { path: `src/participants/${id}/profile.json`, text: JSON.stringify(json, null, 2) + "\n" },
    ];
    // 새 참여자: 글 템플릿도 같이 만든다 (author 만 내 id 로)
    if (isNew) {
      const tpl = await getFile("src/participants/_template/post.md");
      if (tpl) files.push({ path: `src/content/blog/${id}/_template.md`, text: tpl.text.replace(/^author:.*$/m, `author: ${id}`) });
    }
    await commit(files, `${isNew ? "Add" : "Update"} ${id} profile`);
    const entry: WriterAuthor = { id, name: v("name"), description: v("description"), music: v("music") || undefined, greeting: v("greeting") || undefined, nowReading: v("nowReading") || undefined, preset, background };
    const cur = data.authors.findIndex((a) => a.id === id);
    if (cur >= 0) data.authors[cur] = entry;
    else data.authors.push(entry);
    // 마을의 내 캐릭터도 같은 모습으로
    try {
      const town = JSON.parse(localStorage.getItem(TOWN_ME_KEY) ?? "{}") ?? {};
      localStorage.setItem(TOWN_ME_KEY, JSON.stringify({ ...town, name: town.name ?? v("name"), look: { preset, ...(background ? { bg: bgColor(background) } : {}) }, v: 2 }));
    } catch {
      /* 무시 */
    }
    return isNew ? `🙋 ${esc(v("name"))} 님, 환영해요! 1~2분 뒤 About 과 마을에 나타나요` : "🙋 프로필을 저장했어요 · 1~2분 뒤 반영돼요";
  };

  const open = async () => {
    if (!token) return renderLogin();
    if (!user) {
      el.innerHTML = `<div class="writer-card"><p class="writer-text">GitHub 확인 중…</p></div>`;
      const err = await verify().catch(() => "GitHub 에 연결하지 못했어요.");
      if (err) {
        forget();
        return renderLogin(err);
      }
    }
    await render();
  };

  // ---------- 이벤트 ----------
  el.addEventListener("click", async (e) => {
    const t = e.target as HTMLElement;
    const tabBtn = t.closest<HTMLElement>("[data-w-tab]");
    if (tabBtn) {
      tab = tabBtn.dataset.wTab as Tab;
      await render();
    } else if (t.closest("[data-w-logout]")) {
      forget();
      renderLogin();
    } else if (t.closest("[data-w-fill]")) {
      const form = t.closest("form")!;
      const btn = t.closest<HTMLButtonElement>("[data-w-fill]")!;
      const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
      btn.disabled = true;
      try {
        const info = await lookupPaper(field("paperUrl").value.trim());
        const set = (n: string, v: string) => {
          if (v && !field(n).value.trim()) field(n).value = v;
        };
        set("paperTitle", info.title);
        set("paperAuthors", info.authors);
        set("paperYear", info.year);
        set("paperVenue", info.venue);
        field("paperTitle").dispatchEvent(new Event("input"));
        showMsg("");
      } catch (err) {
        showMsg((err as Error).message);
      } finally {
        btn.disabled = false;
      }
    } else if (t.closest("[data-w-copy-prompt]")) {
      const btn = t.closest<HTMLButtonElement>("[data-w-copy-prompt]")!;
      await navigator.clipboard.writeText(AVATAR_PROMPT);
      btn.textContent = "복사했어요";
      setTimeout(() => (btn.textContent = "프롬프트 복사"), 2000);
    } else if (t.closest("[data-w-unupload]")) {
      const i = Number(t.closest<HTMLElement>("[data-w-unupload]")!.dataset.wUnupload);
      const form = t.closest("form")!;
      const area = form.querySelector<HTMLTextAreaElement>("textarea")!;
      const [u] = uploads.splice(i, 1);
      area.value = area.value.replace(new RegExp(`\\n*!\\[[^\\]]*\\]\\(\\./img/${u.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^)]*\\)\\n*`), "\n\n");
      renderUploads(form);
    }
  });

  el.addEventListener("change", async (e) => {
    const t = e.target as HTMLElement;
    if (t.matches("[data-w-images]")) addImages(t as HTMLInputElement);
    else if (t.matches("[data-w-pick]")) {
      try {
        await loadForEdit(t.closest("form")!, (t as HTMLSelectElement).value);
      } catch (err) {
        showMsg((err as Error).message);
      }
    } else if (t.matches("input[name=background]")) {
      const color = bgColor((t as HTMLInputElement).value);
      if (color) el.querySelectorAll<HTMLElement>(".writer-look-pic").forEach((p) => (p.style.background = color));
    }
  });

  el.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    if (busy) return;
    if (form.matches("[data-w-token]")) {
      const fd = new FormData(form);
      token = String(fd.get("token") ?? "").trim();
      (fd.get("remember") ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
      user = null;
      await open();
      return;
    }
    const save = form.matches("[data-w-post]")
      ? savePost
      : form.matches("[data-w-edit]")
        ? saveEdit
        : form.matches("[data-w-week]")
          ? saveWeek
          : form.matches("[data-w-profile]")
            ? saveProfile
            : null;
    if (!save) return;
    busy = true;
    const btn = form.querySelector<HTMLButtonElement>("[data-w-submit]")!;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "저장하는 중…";
    try {
      const done = await save(form);
      await render(done);
      el.scrollIntoView({ block: "start", behavior: "smooth" });
    } catch (err) {
      btn.disabled = false;
      btn.textContent = label;
      if (!token) return renderLogin((err as Error).message);
      showMsg((err as Error).message);
    } finally {
      busy = false;
    }
  });

  void open();
}
