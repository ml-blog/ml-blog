import { getCollection, type CollectionEntry } from "astro:content";

export type Author = CollectionEntry<"authors">;

// 참여자 목록 (파일명 = 참여자 id). -index 와 초안은 뺀다.
export const getAuthors = async (): Promise<Author[]> => {
  const list = await getCollection(
    "authors",
    ({ id, data }) => !id.startsWith("-") && !data.draft,
  );
  return list.sort((a, b) => a.data.title.localeCompare(b.data.title));
};

export const getAuthorMap = async () =>
  new Map((await getAuthors()).map((a) => [a.id, a]));

export const authorName = (map: Map<string, Author>, id: string) =>
  map.get(id)?.data.title ?? id;
