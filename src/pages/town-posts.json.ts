// 마을이 1분마다 확인하는 최신 논문 목록. 새 글이 배포되면 마을에 바로 나타난다.
import { getCollection, getEntry } from "astro:content";
import { toTownPosts } from "@/features/town/posts";
import { authorName, getAuthorMap } from "@/lib/authors";
import dateFormat from "@/lib/utils/dateFormat";

export async function GET() {
  const now = new Date();
  const posts = await getCollection(
    "blog",
    ({ id, data }) => !id.startsWith("-") && !data.draft && (!data.date || data.date <= now),
  );
  const authorMap = await getAuthorMap();
  // 이번 주 함께 읽는 논문 (광장 게시판)
  const w = (await getEntry("homepage", "-index"))?.data.this_week;
  const thisWeek = w?.paper
    ? {
        paper: w.paper,
        link: w.link,
        presenter: w.presenter ? authorName(authorMap, w.presenter) : undefined,
        date: w.date ? dateFormat(w.date) : undefined,
      }
    : undefined;
  const body = JSON.stringify({ builtAt: now.toISOString(), thisWeek, posts: toTownPosts(posts, authorMap) });
  return new Response(body, { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
