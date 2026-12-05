// 빌드 때 모으는 마을(/town) 참여자·이번 주 논문 정보
import { getCollection, getEntry } from "astro:content";
import type { TownData } from "@/features/town/types";
import { authorName, getAuthorMap, getAuthors } from "@/lib/authors";
import { avatarRaw } from "@/lib/avatar";
import dateFormat from "@/lib/utils/dateFormat";

export async function getTownAuthors(): Promise<TownData["authors"]> {
  const authors = await getAuthors();
  // 참여자별 src/participants/<id>/profile.json
  const profiles = new Map((await getCollection("profiles")).map((p) => [p.id, p.data]));
  // 연구실 순서: 등록일(joined) 순, 같은 날이면 이름 순. joined 가 없으면 맨 뒤
  const joined = (id: string) => profiles.get(id)?.joined || "9999-99-99";
  const ordered = [...authors].sort((a, b) => joined(a.id).localeCompare(joined(b.id)));
  return ordered.map((a) => {
    const profile = profiles.get(a.id);
    return {
      id: a.id,
      name: a.data.title,
      image: a.data.image,
      description: a.data.description,
      music: a.data.music,
      url: `/authors/${a.id}`,
      greeting: profile?.greeting || undefined,
      nowReading: profile?.now_reading || undefined,
      look: avatarRaw(profile?.avatar, a.id),
      lab: profile?.lab,
    };
  });
}

export async function getThisWeek(): Promise<TownData["thisWeek"]> {
  const w = (await getEntry("homepage", "-index"))?.data.this_week;
  if (!w?.paper) return undefined;
  const authorMap = await getAuthorMap();
  return {
    paper: w.paper,
    link: w.link,
    presenter: w.presenter ? authorName(authorMap, w.presenter) : undefined,
    date: w.date ? dateFormat(w.date) : undefined,
  };
}
