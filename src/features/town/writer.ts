// Papers 페이지의 글쓰기 창: GitHub 로 로그인하면
//  - 논문 리뷰 올리기        → src/content/blog/<참여자>/<주소>.md
//  - 이번 주 함께 읽는 논문  → src/content/homepage/-index.md 의 this_week
//  - 내 프로필(About)        → src/content/authors/<id>.md + src/participants/<id>/profile.json
// 을 저장소에 바로 커밋한다. 커밋되면 GitHub Actions 가 사이트를 다시 배포하고(약 1분),
// 마을은 /town-posts.json 을 1분마다 확인해 새 글을 바로 보여 준다.
import { slug } from "github-slugger";
import { AVATAR_PRESETS, PRESET_IDS, avatarDataUrl, cleanLook, lookFromSeed, type Look } from "./avatar";
import type { TownAuthor, TownData, TownPost } from "./types";

const TOKEN_KEY = "ml-blog-gh-token";
const API = "https://api.github.com";

type User = { login: string; avatar: string; name: string };
type Writing = NonNullable<TownData["writing"]>;
// 글쓰기 창에 필요한 사이트 정보 (빌드 때 src/lib/writerData.ts 가 만든다)
export type WriterData = Pick<TownData, "posts" | "authors" | "thisWeek" | "writing">;
type Tab = "post" | "week" | "profile";
type ThisWeek = NonNullable<TownData["thisWeek"]>;

export type WriterHooks = {
  onPublished: (post: TownPost) => void;
  onThisWeek: (week: ThisWeek) => void;
  onProfile: (author: TownAuthor, isNew: boolean, lookChanged: boolean) => void;
  getLook: () => Look | null; // 마을에서 꾸민 내 캐릭터 (없으면 null) → 프로필 아바타로
  onOpenChange?: (open: boolean) => void;
};

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// UTF-8 ↔ base64 (GitHub contents API)
function toBase64(text: string) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const fromBase64 = (b64: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

// YAML 앞머리: 문자열은 JSON 문자열로 쓰면 YAML 에서도 그대로 읽힌다
const q = (s: string) => JSON.stringify(s);

export function buildPostMarkdown(f: {
  title: string;
  description: string;
  date: Date;
  author: string;
  category: string;
  tags: string[];
  paper: { title: string; authors: string; year: string; venue: string; url: string };
  body: string;
}) {
  const lines: string[] = ["---", `title: ${q(f.title)}`];
  if (f.description) lines.push(`description: ${q(f.description)}`);
  lines.push(
    `date: ${f.date.toISOString()}`,
    `author: ${f.author}`,
    `categories: [${q(f.category || "Others")}]`,
    `tags: [${f.tags.map(q).join(", ")}]`,
  );
  if (f.paper.title) {
    lines.push("paper:", `  title: ${q(f.paper.title)}`);
    if (f.paper.authors) lines.push(`  authors: ${q(f.paper.authors)}`);
    if (/^\d{4}$/.test(f.paper.year)) lines.push(`  year: ${f.paper.year}`);
    if (f.paper.venue) lines.push(`  venue: ${q(f.paper.venue)}`);
    if (f.paper.url) lines.push(`  url: ${q(f.paper.url)}`);
  }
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
  // 없으면 앞머리 끝(두 번째 ---) 바로 앞에 넣는다
  return md.replace(/\n---\s*\n/, `\n${block}\n---\n`);
}

function buildAuthorMarkdown(f: { name: string; description: string; github: string; music: string; body: string; existing?: string }) {
  // 기존 파일이 있으면 image·features 처럼 이 창에서 안 다루는 값은 그대로 둔다
  const keep = (key: string) => {
    const m = f.existing && new RegExp(`^${key}:[^\\n]*(?:\\n[ \\t]+[^\\n]*)*`, "m").exec(f.existing.split(/\n---\s*\n/)[0]);
    return m ? m[0] : "";
  };
  const front = [
    `title: ${q(f.name)}`,
    keep("image"),
    `description: ${q(f.description)}`,
    keep("features") || "features: []",
    f.music ? `music: ${q(f.music)}` : "",
    "social:",
    "  - name: github",
    "    icon: FaGithub",
    `    link: https://github.com/${f.github}`,
  ].filter(Boolean);
  return ["---", ...front, "---", "", f.body.trim(), ""].join("\n");
}

const lookToProfile = (l: Look) => ({
  color: l.color,
  hair: l.hair,
  hair_color: l.hairColor,
  glasses: l.glasses,
  hat: l.hat,
  outfit: l.outfit,
  face: l.face,
});

export function mountWriter(host: HTMLElement, data: WriterData, hooks: WriterHooks) {
  const cfg = data.writing as Writing;
  let token = sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || "";
  let user: User | null = null;
  let tab: Tab = "post";
  let busy = false;

  const el = document.createElement("div");
  el.className = "town-writer";
  el.hidden = true;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "글쓰기");
  host.appendChild(el);

  // ---------- GitHub API ----------
  const gh = (path: string, init: RequestInit = {}) =>
    fetch(`${API}${path}`, {
      ...init,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(init.headers ?? {}),
      },
    });
  const contents = (path: string) => `/repos/${cfg.repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
  const getFile = async (path: string) => {
    const r = await gh(`${contents(path)}?ref=${encodeURIComponent(cfg.branch)}`);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`GitHub 응답 오류 (${r.status})`);
    const j = await r.json();
    return { sha: j.sha as string, text: fromBase64(j.content) };
  };
  const putFile = async (path: string, text: string, message: string, sha?: string) => {
    const r = await gh(contents(path), {
      method: "PUT",
      body: JSON.stringify({ message, content: toBase64(text), branch: cfg.branch, ...(sha ? { sha } : {}) }),
    });
    if (r.status === 401) {
      forget();
      throw new Error("로그인이 만료됐어요. 다시 로그인해 주세요.");
    }
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(`저장하지 못했어요 (${r.status}${j.message ? `: ${j.message}` : ""})`);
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
    const me = await gh("/user");
    if (me.status === 401) return "토큰이 맞지 않거나 만료됐어요.";
    if (!me.ok) return `GitHub 응답 오류 (${me.status})`;
    const u = await me.json();
    const repo = await gh(`/repos/${cfg.repo}`);
    if (!repo.ok) return `저장소 ${cfg.repo} 에 접근할 수 없어요.`;
    const r = await repo.json();
    if (!r.permissions?.push)
      return `${u.login} 계정은 ${cfg.repo} 에 쓸 권한이 없어요. 저장소 관리자에게 협업자(Collaborator)로 추가해 달라고 해 주세요.`;
    user = { login: u.login, avatar: u.avatar_url, name: u.name || u.login };
    return null;
  };

  // features.json writing.auth_url 이 있으면 GitHub OAuth 팝업 (Decap/Sveltia 인증 서버와 같은 방식)
  const oauth = () =>
    new Promise<string>((resolve, reject) => {
      const base = cfg.authUrl!.replace(/\/$/, "");
      const origin = new URL(base).origin;
      const popup = window.open(
        `${base}/auth?provider=github&site_id=${encodeURIComponent(location.hostname)}&scope=repo`,
        "ml-blog-github-login",
        "width=600,height=720",
      );
      if (!popup) return reject(new Error("팝업이 막혔어요. 팝업을 허용해 주세요."));
      const done = (fn: () => void) => {
        window.removeEventListener("message", onMsg);
        clearInterval(watch);
        fn();
      };
      const onMsg = (e: MessageEvent) => {
        if (e.origin !== origin || typeof e.data !== "string") return;
        if (e.data === "authorizing:github") {
          popup.postMessage(e.data, origin);
          return;
        }
        const m = /^authorization:github:(success|error):(.*)$/s.exec(e.data);
        if (!m) return;
        let payload: { token?: string; message?: string } = {};
        try {
          payload = JSON.parse(m[2]);
        } catch {
          /* 무시 */
        }
        done(() => (m[1] === "success" && payload.token ? resolve(payload.token) : reject(new Error(payload.message || "로그인에 실패했어요."))));
      };
      const watch = setInterval(() => {
        if (popup.closed) done(() => reject(new Error("로그인 창이 닫혔어요.")));
      }, 500);
      window.addEventListener("message", onMsg);
    });

  // GitHub 아이디 → 참여자 id (소문자, 영문·숫자·-)
  const myId = () => slug(user!.login).replace(/[^a-z0-9-]/g, "");
  const me = () => data.authors.find((a) => a.id === myId());

  // ---------- 화면 ----------
  const card = (inner: string) => `<div class="town-writer-card">
      <button type="button" class="town-writer-close" data-w-close aria-label="닫기">✕</button>${inner}</div>`;

  const tokenForm = () => `<form data-w-token class="town-writer-token">
      <input name="token" type="password" autocomplete="off" placeholder="GitHub 토큰 (github_pat_… / ghp_…)" aria-label="GitHub 토큰" required />
      <label class="town-writer-check"><input type="checkbox" name="remember" /> 이 브라우저에 기억하기</label>
      <button type="submit" class="btn btn-primary btn-sm">로그인</button>
      <p class="town-writer-help">
        <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">토큰 만들기</a>:
        Repository access 에서 <b>${esc(cfg.repo)}</b> 만 고르고, Repository permissions 의 <b>Contents</b> 를 <b>Read and write</b> 로.
        토큰은 이 브라우저에만 저장되고 GitHub 말고는 어디에도 보내지 않아요.
      </p>
    </form>`;

  const renderLogin = (msg = "") => {
    el.innerHTML = card(`
      <p class="town-panel-kicker">✍️ 글쓰기</p>
      <p class="town-panel-title">GitHub 로 로그인</p>
      <p class="town-panel-text">로그인하면 논문 리뷰를 올리고, 이번 주 논문을 정하고, About 에 내 프로필을 등록할 수 있어요.
        저장하면 <b>${esc(cfg.repo)}</b> 저장소에 바로 올라가고 1분쯤 뒤 블로그에 반영돼요.</p>
      ${
        cfg.authUrl
          ? `<button type="button" class="btn btn-primary btn-sm" data-w-oauth>GitHub 로 로그인</button>
             <details class="town-writer-alt"><summary>토큰으로 로그인</summary>${tokenForm()}</details>`
          : tokenForm()
      }
      ${msg ? `<p class="town-writer-error">${esc(msg)}</p>` : ""}`);
  };

  const tabs = () => `<div class="town-writer-tabs" role="tablist">
      ${(
        [
          ["post", "📄 논문 리뷰"],
          ["week", "📌 이번 주 논문"],
          ["profile", me() ? "🙋 내 프로필" : "🙋 프로필 등록"],
        ] as const
      )
        .map(([k, l]) => `<button type="button" role="tab" data-w-tab="${k}" aria-selected="${tab === k}">${l}</button>`)
        .join("")}
    </div>`;

  const head = () => `<p class="town-panel-kicker">✍️ 글쓰기 · <img src="${esc(user!.avatar)}" alt="" class="town-writer-avatar" /> ${esc(user!.login)}
      <button type="button" class="town-writer-link" data-w-logout>로그아웃</button></p>${tabs()}`;

  const errorSlot = (msg: string) => (msg ? `<p class="town-writer-error">${esc(msg)}</p>` : "");

  const postForm = (msg: string) => {
    const cats = [...new Set(data.posts.map((p) => p.category))].sort();
    const mine = me();
    const authorOpts = data.authors
      .map((a) => `<option value="${esc(a.id)}"${mine?.id === a.id ? " selected" : ""}>${esc(a.name)}</option>`)
      .join("");
    return `<form data-w-post class="town-writer-form">
        <div class="town-writer-row">
          <label>글쓴이<select name="author" required>${authorOpts}</select></label>
          <label>분야<input name="category" list="town-writer-cats" placeholder="예: NLP" required /></label>
          <datalist id="town-writer-cats">${cats.map((c) => `<option value="${esc(c)}"></option>`).join("")}</datalist>
        </div>
        ${mine ? "" : `<p class="town-writer-help">아직 참여자로 등록되지 않았어요. <b>프로필 등록</b> 탭에서 먼저 등록하면 내 이름으로 올릴 수 있어요.</p>`}
        <label>글 제목<input name="title" required maxlength="120" placeholder="예: LoRA: 적은 파라미터로 대형 모델 미세조정하기" /></label>
        <label>한 줄 소개<input name="description" maxlength="160" placeholder="목록과 마을 책장에 보이는 요약" /></label>
        <fieldset class="town-writer-paper">
          <legend>논문 정보</legend>
          <label>논문 제목<input name="paperTitle" required placeholder="LoRA: Low-Rank Adaptation of Large Language Models" /></label>
          <div class="town-writer-row">
            <label>저자<input name="paperAuthors" placeholder="Hu et al." /></label>
            <label>연도<input name="paperYear" inputmode="numeric" pattern="\\d{4}" maxlength="4" placeholder="2021" /></label>
            <label>학회·저널<input name="paperVenue" placeholder="ICLR 2022" /></label>
          </div>
          <label>링크<input name="paperUrl" type="url" placeholder="https://arxiv.org/abs/…" /></label>
        </fieldset>
        <div class="town-writer-row">
          <label>글 주소<input name="slug" required pattern="[a-z0-9][a-z0-9\\-]*" placeholder="lora" title="영문 소문자·숫자·-" /></label>
          <label>태그<input name="tags" placeholder="쉼표로 구분: fine-tuning, llm" /></label>
        </div>
        <label>본문 (Markdown · 수식 $…$)<textarea name="body" rows="9" required placeholder="## 문제&#10;&#10;## 방법&#10;&#10;## 정리"></textarea></label>
        ${errorSlot(msg)}
        <div class="town-writer-actions">
          <span class="town-writer-help">이미지는 <a href="/admin/" target="_blank" rel="noopener">글쓰기 관리 화면</a>에서 넣을 수 있어요.</span>
          <button type="submit" class="btn btn-primary btn-sm" data-w-submit>올리기</button>
        </div>
      </form>`;
  };

  const weekForm = (msg: string) => {
    const w = data.thisWeek ?? {};
    const presenterId = data.authors.find((a) => a.name === w.presenter || a.id === w.presenter)?.id ?? "";
    const opts = [`<option value="">(정하지 않음)</option>`]
      .concat(data.authors.map((a) => `<option value="${esc(a.id)}"${a.id === presenterId ? " selected" : ""}>${esc(a.name)}</option>`))
      .join("");
    return `<form data-w-week class="town-writer-form">
        <p class="town-writer-help">홈 화면과 마을 광장 게시판에 보이는 "이번 주 함께 읽는 논문"을 바꿔요.</p>
        <label>논문 제목<input name="paper" required value="${esc(w.paper ?? "")}" placeholder="Denoising Diffusion Probabilistic Models" /></label>
        <label>링크<input name="link" type="url" value="${esc(w.link ?? "")}" placeholder="https://arxiv.org/abs/…" /></label>
        <div class="town-writer-row">
          <label>발표<select name="presenter">${opts}</select></label>
          <label>날짜<input name="date" type="date" /></label>
        </div>
        ${errorSlot(msg)}
        <div class="town-writer-actions"><span></span><button type="submit" class="btn btn-primary btn-sm" data-w-submit>저장</button></div>
      </form>`;
  };

  const profileForm = (msg: string, body = "") => {
    const a = me();
    return `<form data-w-profile class="town-writer-form">
        <p class="town-writer-help">About 페이지와 마을 연구실에 보이는 내 소개예요. 참여자 id 는 GitHub 아이디 <b>${esc(myId())}</b> 로 정해져요.
</p>
        <div class="town-writer-row">
          <label>이름<input name="name" required maxlength="30" value="${esc(a?.name ?? user!.login)}" /></label>
          <label>한 줄 소개<input name="description" required maxlength="80" value="${esc(a?.description ?? "")}" placeholder="논문을 읽고 정리하는 걸 좋아합니다." /></label>
        </div>
        <div class="town-writer-row">
          <label>마을 인사말<input name="greeting" maxlength="60" value="${esc(a?.greeting ?? "")}" placeholder="안녕하세요! 오늘은 어떤 논문 읽으러 왔어요?" /></label>
          <label>요즘 읽는 논문<input name="nowReading" maxlength="60" value="${esc(a?.nowReading ?? "")}" /></label>
        </div>
        <label>음악 (YouTube·Spotify 주소, 선택)<input name="music" type="url" value="${esc(a?.music ?? "")}" /></label>
        <label>자기소개 (Markdown)<textarea name="body" rows="5" placeholder="어떤 분야에 관심 있는지, 무엇을 읽고 싶은지">${esc(body)}</textarea></label>
        ${lookPicker(a)}
        ${errorSlot(msg)}
        <div class="town-writer-actions"><span></span><button type="submit" class="btn btn-primary btn-sm" data-w-submit>${a ? "저장" : "등록"}</button></div>
      </form>`;
  };

  // 프로필 사진 = 마을 캐릭터. 지금 모습 / 마을에서 꾸민 모습 / 후보 16종 중에서 고른다
  const lookPicker = (a?: TownAuthor) => {
    const id = myId();
    const opt = (value: string, look: Look, label: string, checked: boolean) =>
      `<label class="town-look" title="${esc(label)}"><input type="radio" name="look" value="${esc(value)}"${checked ? " checked" : ""} />
        <img src="${avatarDataUrl(look)}" alt="" /><span>${esc(label)}</span></label>`;
    const current = a ? cleanLook(a.look, lookFromSeed(id)) : null;
    const town = hooks.getLook();
    return `<fieldset class="town-writer-looks"><legend>프로필 사진 (마을 캐릭터와 같아요)</legend><div class="town-looks">
      ${current ? opt("keep", current, "지금 사진", true) : ""}
      ${town ? opt("town", town, "마을에서 꾸민 모습", !current) : ""}
      ${PRESET_IDS.map((p, i) => opt(p, { ...AVATAR_PRESETS[p].look }, AVATAR_PRESETS[p].name, !current && !town && i === 0)).join("")}
    </div></fieldset>`;
  };

  // 프로필 탭: 기존 자기소개 본문을 불러와 채운다
  let profileCache: { md?: { sha: string; text: string } | null; json?: { sha: string; text: string } | null } = {};
  const loadProfileFiles = async () => {
    const id = myId();
    profileCache = {
      md: await getFile(`src/content/authors/${id}.md`),
      json: await getFile(`src/participants/${id}/profile.json`),
    };
  };
  const bodyOf = (md?: string) => (md ? md.split(/\n---\s*\n/).slice(1).join("\n---\n").trim() : "");

  const render = async (msg = "") => {
    if (tab === "post") el.innerHTML = card(head() + postForm(msg));
    else if (tab === "week") el.innerHTML = card(head() + weekForm(msg));
    else {
      el.innerHTML = card(head() + `<p class="town-panel-text">프로필 불러오는 중…</p>`);
      try {
        await loadProfileFiles();
      } catch (e) {
        msg = (e as Error).message;
      }
      el.innerHTML = card(head() + profileForm(msg, bodyOf(profileCache.md?.text)));
    }
    if (tab === "post") wireSlug();
    if (tab === "week") {
      const d = el.querySelector<HTMLInputElement>("[name=date]");
      if (d && data.thisWeek?.date) {
        const iso = /\d{4}\.\d{2}\.\d{2}|\d{4}-\d{2}-\d{2}/.exec(data.thisWeek.date)?.[0];
        if (iso) d.value = iso.replace(/\./g, "-");
      }
    }
  };

  // 논문 제목을 쓰면 글 주소를 자동으로 채운다 (직접 고치면 그대로 둔다)
  const wireSlug = () => {
    const form = el.querySelector<HTMLFormElement>("[data-w-post]");
    if (!form) return;
    const slugInput = form.elements.namedItem("slug") as HTMLInputElement;
    let touched = false;
    slugInput.addEventListener("input", () => (touched = true));
    (form.elements.namedItem("paperTitle") as HTMLInputElement).addEventListener("input", (e) => {
      if (touched) return;
      const s = slug((e.target as HTMLInputElement).value.split(":")[0]).replace(/[^a-z0-9-]/g, "");
      slugInput.value = s.replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
    });
  };

  const show = async (which?: Tab) => {
    if (which) tab = which;
    el.hidden = false;
    hooks.onOpenChange?.(true);
    if (!token) return renderLogin();
    if (!user) {
      el.innerHTML = card(`<p class="town-panel-text">GitHub 확인 중…</p>`);
      const err = await verify().catch(() => "GitHub 에 연결하지 못했어요.");
      if (err) {
        forget();
        return renderLogin(err);
      }
    }
    await render();
    el.querySelector<HTMLInputElement>("form input:not([type=hidden])")?.focus();
  };
  const hide = () => {
    el.hidden = true;
    hooks.onOpenChange?.(false);
  };

  // ---------- 저장 ----------
  const val = (form: HTMLFormElement, n: string) => ((form.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "").trim();

  const savePost = async (form: HTMLFormElement) => {
    const v = (n: string) => val(form, n);
    const author = v("author");
    const id = v("slug");
    const title = v("title");
    const category = v("category") || "Others";
    const path = `src/content/blog/${author}/${id}.md`;
    if (data.posts.some((p) => p.id === id) || (await getFile(path)))
      throw new Error(`"${id}" 주소를 쓰는 글이 이미 있어요. 글 주소를 바꿔 주세요.`);
    // 빌드 시각보다 미래면 사이트가 글을 숨기므로 1분 전 시각으로 둔다
    const date = new Date(Date.now() - 60_000);
    const tags = v("tags")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const md = buildPostMarkdown({
      title,
      description: v("description"),
      date,
      author,
      category,
      tags,
      paper: { title: v("paperTitle"), authors: v("paperAuthors"), year: v("paperYear"), venue: v("paperVenue"), url: v("paperUrl") },
      body: v("body"),
    });
    await putFile(path, md, `Add review: ${v("paperTitle") || title}`);
    hooks.onPublished({
      id,
      title,
      summary: v("description") || v("body").replace(/[#*`>$\n]+/g, " ").trim().slice(0, 120),
      author,
      authorName: data.authors.find((a) => a.id === author)?.name ?? author,
      category,
      categoryUrl: `/categories/${slug(category)}`,
      date: date.toISOString(),
      url: `/blog/${id}`,
    });
  };

  const saveWeek = async (form: HTMLFormElement) => {
    const w = { paper: val(form, "paper"), link: val(form, "link"), presenter: val(form, "presenter"), date: val(form, "date") };
    const path = "src/content/homepage/-index.md";
    const file = await getFile(path);
    if (!file) throw new Error("홈 설정 파일을 찾지 못했어요.");
    await putFile(path, replaceThisWeek(file.text, w), `Set this week's paper: ${w.paper}`, file.sha);
    hooks.onThisWeek({
      paper: w.paper,
      link: w.link || undefined,
      presenter: data.authors.find((a) => a.id === w.presenter)?.name ?? (w.presenter || undefined),
      date: w.date ? w.date.replace(/-/g, ".") : undefined,
    });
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
      existing: profileCache.md?.text,
    });
    await putFile(`src/content/authors/${id}.md`, md, `${isNew ? "Add" : "Update"} profile: ${id}`, profileCache.md?.sha);
    // profile.json: 인사말·읽는 중·캐릭터만 바꾸고, 연구실 색 같은 다른 값은 그대로
    let json: Record<string, unknown> = { $schema: "../../../.astro/collections/profiles.schema.json" };
    try {
      if (profileCache.json) json = JSON.parse(profileCache.json.text);
    } catch {
      /* 깨진 파일이면 새로 쓴다 */
    }
    // 고른 캐릭터 → profile.json 의 avatar (후보면 { preset } 한 줄)
    const choice = (form.querySelector<HTMLInputElement>("input[name=look]:checked")?.value ?? "keep") as string;
    const town = hooks.getLook();
    if (choice === "town" && town) json.avatar = lookToProfile(town);
    else if (choice in AVATAR_PRESETS) json.avatar = { preset: choice };
    const look = (json.avatar as Record<string, string> | undefined) ?? me()?.look;
    json.greeting = v("greeting") || undefined;
    json.now_reading = v("nowReading") || undefined;
    await putFile(
      `src/participants/${id}/profile.json`,
      JSON.stringify(json, null, 2) + "\n",
      `${isNew ? "Add" : "Update"} town profile: ${id}`,
      profileCache.json?.sha,
    );
    hooks.onProfile(
      {
        id,
        name: v("name"),
        description: v("description"),
        music: v("music") || undefined,
        url: `/authors/${id}`,
        greeting: v("greeting") || undefined,
        nowReading: v("nowReading") || undefined,
        look,
      },
      isNew,
      choice !== "keep",
    );
  };

  // ---------- 이벤트 ----------
  el.addEventListener("click", async (e) => {
    const t = e.target as HTMLElement;
    const tabBtn = t.closest<HTMLElement>("[data-w-tab]");
    if (tabBtn) {
      tab = tabBtn.dataset.wTab as Tab;
      await render();
    } else if (t.closest("[data-w-close]")) hide();
    else if (t.closest("[data-w-logout]")) {
      forget();
      renderLogin();
    } else if (t.closest("[data-w-oauth]")) {
      try {
        token = await oauth();
        sessionStorage.setItem(TOKEN_KEY, token);
        await show();
      } catch (err) {
        renderLogin((err as Error).message);
      }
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
      await show();
      return;
    }
    const save = form.matches("[data-w-post]") ? savePost : form.matches("[data-w-week]") ? saveWeek : form.matches("[data-w-profile]") ? saveProfile : null;
    if (!save) return;
    busy = true;
    const btn = form.querySelector<HTMLButtonElement>("[data-w-submit]")!;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "저장하는 중…";
    try {
      await save(form);
      hide();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = label;
      if (!token) return renderLogin((err as Error).message);
      form.querySelector(".town-writer-error")?.remove();
      btn.closest(".town-writer-actions")!.insertAdjacentHTML("beforebegin", errorSlot((err as Error).message));
    } finally {
      busy = false;
    }
  });

  el.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      hide();
    }
  });

  return { open: show, close: hide, isOpen: () => !el.hidden, destroy: () => el.remove() };
}
