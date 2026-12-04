// 마을에 올릴 논문 목록 (빌드 때 /town 페이지와 /town-posts.json 이 같이 쓴다)
import type { CollectionEntry } from "astro:content";
import { authorName, type Author } from "@/lib/authors";
import { plainify, slugify } from "@/lib/utils/textConverter";
import type { TownPost } from "./types";

export function toTownPosts(posts: CollectionEntry<"blog">[], authorMap: Map<string, Author>): TownPost[] {
  return posts.map((p) => ({
    id: p.id,
    title: p.data.title,
    summary: p.data.description || plainify(p.body?.slice(0, 120) ?? ""),
    author: p.data.author,
    authorName: authorName(authorMap, p.data.author),
    category: p.data.categories?.[0] ?? "Others",
    categoryUrl: `/categories/${slugify(p.data.categories?.[0] ?? "Others")}`,
    date: (p.data.date ?? new Date(0)).toISOString(),
    url: `/blog/${p.id}`,
  }));
}
