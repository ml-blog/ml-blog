import { getCollection, type CollectionEntry } from "astro:content";

export type Author = CollectionEntry<"authors">;

// 참여자 목록 (파일명 = 참여자 id). -index 와 초안은 뺀다.
// 순서는 모든 화면(About, 메뉴, Papers, 마을 연구실, Write)에서 같다:
// profile.json 의 등록일(joined) 순, 같은 날이면 이름 순, joined 가 없으면 맨 뒤.
export const getAuthors = async (): Promise<Author[]> => {
  const list = await getCollection(
    "authors",
    ({ id, data }) => !id.startsWith("-") && !data.draft,
  );
  const profiles = new Map((await getCollection("profiles")).map((p) => [p.id, p.data]));
  const joined = (id: string) => profiles.get(id)?.joined || "9999-99-99";
  return list.sort(
    (a, b) => joined(a.id).localeCompare(joined(b.id)) || a.data.title.localeCompare(b.data.title),
  );
};

export const getAuthorMap = async () =>
  new Map((await getAuthors()).map((a) => [a.id, a]));

export const authorName = (map: Map<string, Author>, id: string) =>
  map.get(id)?.data.title ?? id;
