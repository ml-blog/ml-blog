// SNS 링크 주소를 보고 아이콘(Font Awesome 6)과 이름을 정한다.
// authors/<id>.md 의 social 에는 link 만 적으면 된다. icon·name 을 적으면 그 값을 쓴다.
// 새 사이트를 추가하려면 아래 SITES 에 한 줄 넣는다. 아이콘 이름은 https://react-icons.github.io/react-icons/icons/fa6/

type Site = { match: RegExp; icon: string; name: string };

const SITES: Site[] = [
  { match: /(^|\.)github\.com$/, icon: "FaGithub", name: "GitHub" },
  { match: /(^|\.)gitlab\.com$/, icon: "FaGitlab", name: "GitLab" },
  { match: /(^|\.)linkedin\.com$|^lnkd\.in$/, icon: "FaLinkedin", name: "LinkedIn" },
  { match: /(^|\.)(x|twitter)\.com$/, icon: "FaXTwitter", name: "X" },
  { match: /(^|\.)instagram\.com$/, icon: "FaInstagram", name: "Instagram" },
  { match: /(^|\.)threads\.(net|com)$/, icon: "FaThreads", name: "Threads" },
  { match: /(^|\.)facebook\.com$|^fb\.me$/, icon: "FaFacebook", name: "Facebook" },
  { match: /(^|\.)bsky\.app$/, icon: "FaBluesky", name: "Bluesky" },
  { match: /(^|\.)youtube\.com$|^youtu\.be$/, icon: "FaYoutube", name: "YouTube" },
  { match: /^scholar\.google\./, icon: "FaGoogleScholar", name: "Google Scholar" },
  { match: /(^|\.)orcid\.org$/, icon: "FaOrcid", name: "ORCID" },
  { match: /(^|\.)researchgate\.net$/, icon: "FaResearchgate", name: "ResearchGate" },
  { match: /(^|\.)arxiv\.org$/, icon: "FaGraduationCap", name: "arXiv" },
  { match: /(^|\.)kaggle\.com$/, icon: "FaKaggle", name: "Kaggle" },
  { match: /(^|\.)huggingface\.co$/, icon: "FaFaceSmile", name: "Hugging Face" },
  { match: /(^|\.)stackoverflow\.com$/, icon: "FaStackOverflow", name: "Stack Overflow" },
  { match: /(^|\.)medium\.com$/, icon: "FaMedium", name: "Medium" },
  { match: /(^|\.)dev\.to$/, icon: "FaDev", name: "DEV" },
  { match: /(^|\.)(velog\.io|tistory\.com|brunch\.co\.kr|substack\.com|blog\.naver\.com)$/, icon: "FaBlog", name: "Blog" },
  { match: /(^|\.)discord\.(gg|com)$/, icon: "FaDiscord", name: "Discord" },
  { match: /(^|\.)t\.me$/, icon: "FaTelegram", name: "Telegram" },
  { match: /(^|\.)spotify\.com$/, icon: "FaSpotify", name: "Spotify" },
  { match: /(^|\.)soundcloud\.com$/, icon: "FaSoundcloud", name: "SoundCloud" },
  { match: /(^|\.)(dribbble\.com)$/, icon: "FaDribbble", name: "Dribbble" },
  { match: /(^|\.)(behance\.net)$/, icon: "FaBehance", name: "Behance" },
];

export type SocialLink = { name?: string; icon?: string; link?: string };

// 프로필의 email 을 SNS 줄 맨 앞에 ✉ 아이콘으로 넣는다 (social 에 같은 주소가 이미 있으면 그대로)
export function withEmail<T extends SocialLink | undefined>(social: T[] | undefined, email?: string): (T | SocialLink)[] {
  const list = social ?? [];
  if (!email) return list;
  const has = list.some((s) => (s?.link ?? "").replace(/^mailto:/, "").toLowerCase() === email.toLowerCase());
  return has ? list : [{ link: email }, ...list];
}

// isIcon: 적힌 icon 이 실제로 있는 아이콘인지 (없으면 주소로 정한 아이콘을 쓴다)
export function resolveSocial(s: SocialLink, isIcon: (name: string) => boolean = () => true): { name: string; icon: string; link: string } {
  const link = (s.link ?? "").trim();
  let icon = "FaGlobe"; // 모르는 사이트는 지구본
  let name = "Website";
  if (/^mailto:|^[^/:]+@[^/]+\.[a-z]+$/i.test(link)) {
    icon = "FaEnvelope";
    name = "Email";
  } else if (/rss|\.xml$/.test(link) && link.startsWith("/")) {
    icon = "FaRss";
    name = "RSS";
  } else {
    try {
      const host = new URL(link).hostname.replace(/^www\./, "");
      const site = SITES.find((x) => x.match.test(host));
      if (site) ({ icon, name } = site);
      else name = host;
    } catch {
      /* 주소가 아니면 기본값 */
    }
  }
  const href = /^[^/:]+@[^/]+\.[a-z]+$/i.test(link) ? `mailto:${link}` : link;
  return { name: s.name || name, icon: s.icon && isIcon(s.icon) ? s.icon : icon, link: href };
}
