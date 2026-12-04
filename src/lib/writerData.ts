// 빌드 때 모으는 참여자·이번 주 논문·글 목록. 마을(/town)과 Papers 글쓰기 창이 같이 쓴다.
import { getCollection, getEntry } from "astro:content";
import features from "@/config/features.json";
import { toTownPosts } from "@/features/town/posts";
import type { TownData } from "@/features/town/types";
import type { WriterData } from "@/features/town/writer";
import { authorName, getAuthorMap, getAuthors } from "@/lib/authors";
import { getSinglePage } from "@/lib/contentParser.astro";
import dateFormat from "@/lib/utils/dateFormat";

export async function getTownAuthors(): Promise<TownData["authors"]> {
  const authors = await getAuthors();
  // 참여자별 src/participants/<id>/profile.json
  const profiles = new Map((await getCollection("profiles")).map((p) => [p.id, p.data]));
  return authors.map((a) => {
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
      look: profile?.avatar,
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

// features.json 의 writing 이 꺼져 있으면 undefined (글쓰기 버튼을 그리지 않는다)
export async function getWriterData(): Promise<WriterData | undefined> {
  const w = features.writing;
  if (!w?.enable) return undefined;
  return {
    posts: toTownPosts(await getSinglePage("blog"), await getAuthorMap()),
    authors: await getTownAuthors(),
    thisWeek: await getThisWeek(),
    writing: { repo: w.repo, branch: w.branch, authUrl: w.auth_url || undefined },
  };
}
