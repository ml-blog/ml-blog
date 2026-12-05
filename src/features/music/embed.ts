// 음악 주소 → 임베드 정보. 알 수 없는 주소는 undefined (일반 링크로 표시)
export const toEmbed = (
  raw?: string,
): { src: string; height: number; provider: string } | undefined => {
  if (!raw) return;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "");
  if (host === "youtube.com" || host === "music.youtube.com") {
    const id = url.searchParams.get("v");
    const list = url.searchParams.get("list");
    if (id) return { provider: "YouTube", height: 200, src: `https://www.youtube-nocookie.com/embed/${id}` };
    if (list) return { provider: "YouTube", height: 200, src: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}` };
  }
  if (host === "youtu.be") {
    return { provider: "YouTube", height: 200, src: `https://www.youtube-nocookie.com/embed${url.pathname}` };
  }
  if (host === "open.spotify.com") {
    const m = url.pathname.match(/\/(track|album|playlist|episode|artist)\/([A-Za-z0-9]+)/);
    if (m) return { provider: "Spotify", height: m[1] === "track" || m[1] === "episode" ? 80 : 352, src: `https://open.spotify.com/embed/${m[1]}/${m[2]}` };
  }
  if (host === "soundcloud.com") {
    return {
      provider: "SoundCloud",
      height: 166,
      src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(raw)}&auto_play=false&visual=false`,
    };
  }
};
