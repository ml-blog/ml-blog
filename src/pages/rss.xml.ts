import config from "@/config/config.json";
import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection } from "astro:content";

export async function GET(context: APIContext) {
  const now = new Date();
  const posts = (
    await getCollection(
      "blog",
      ({ id, data }) =>
        !id.startsWith("-") && !data.draft && (!data.date || data.date <= now),
    )
  ).sort((a, b) => (b.data.date?.valueOf() ?? 0) - (a.data.date?.valueOf() ?? 0));

  return rss({
    title: config.site.title,
    description: config.metadata.meta_description,
    site: context.site ?? config.site.base_url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `/blog/${post.id}/`,
      categories: post.data.categories,
      author: post.data.author,
    })),
  });
}
