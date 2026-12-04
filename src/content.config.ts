import { glob } from "astro/loaders";
import { PRESET_IDS } from "./features/town/avatar";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";

const commonFields = {
  title: z.string(),
  description: z.string(),
  meta_title: z.string().optional(),
  // z.coerce.date() handles both Date objects and ISO string dates from frontmatter (Zod 4)
  date: z.coerce.date().optional(),
  image: z.string().optional(),
  draft: z.boolean(),
};

// Post collection schema (Papers)
// 글은 src/content/blog/<참여자 id>/<글>.md 에 두고, 주소는 /blog/<글>/ 로 만든다.
const blogCollection = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "src/content/blog",
    generateId: ({ entry }) =>
      entry
        .split("/")
        .pop()!
        .replace(/\.(md|mdx)$/, ""),
  }),
  schema: z.object({
    title: z.string(),
    meta_title: z.string().optional(),
    description: z.string().optional(),
    date: z.coerce.date().optional(),
    image: z.string().optional(),
    // 참여자 id (src/content/authors/<id>.md 의 파일명)
    author: z.string().default("admin"),
    // Use factory functions for mutable array defaults (Zod 4 best practice)
    categories: z.array(z.string()).default(() => ["others"]),
    tags: z.array(z.string()).default(() => []),
    // 논문 정보 박스 (선택)
    paper: z
      .object({
        title: z.string(),
        authors: z.string().optional(),
        year: z.coerce.number().optional(),
        venue: z.string().optional(),
        url: z.string().optional(),
      })
      .optional(),
    draft: z.boolean().optional(),
  }),
});

// Author collection schema
const authorsCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/authors" }),
  schema: z.object({
    ...commonFields,
    social: z
      .array(
        z
          .object({
            name: z.string().optional(),
            icon: z.string().optional(),
            link: z.string().optional(),
          })
          .optional(),
      )
      .optional(),
    // YouTube·Spotify·SoundCloud 주소
    music: z.string().optional(),
    // src/participants/<id>/features/ 중 켤 개인 기능 이름
    features: z.array(z.string()).default(() => []),
    draft: z.boolean().optional(),
  }),
});

// 참여자 프로필 (마을 캐릭터·연구실·인사말)
// 파일: src/participants/<참여자 id>/profile.json — 참여자를 추가할 때 _template/profile.json 을 복사해 쓴다.
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "#rrggbb 형식의 색이어야 해요");
const profilesCollection = defineCollection({
  loader: glob({
    pattern: "*/profile.json",
    base: "src/participants",
    generateId: ({ entry }) => entry.split("/")[0],
  }),
  schema: z.object({
    // 마을에서 건넬 인사말
    greeting: z.string().optional(),
    // 요즘 읽고 있는 논문/책
    now_reading: z.string().optional(),
    // 마을 캐릭터 (비운 항목은 id 로 정해지는 기본값). 고를 수 있는 값은 src/participants/README.md
    avatar: z
      .object({
        // 캐릭터 후보 id (/avatars/<id>.svg 로 볼 수 있다). 아래 항목을 같이 적으면 그 항목만 바꾼다
        preset: z.enum(PRESET_IDS as [string, ...string[]]),
        // 의상 색. 마을 편집기 색: 파랑 #4f6fb0 · 초록 #55a07a · 노랑 #e5b93a · 분홍 #e0607e · 보라 #8f7bc8 · 먹색 #3a3f4a
        color: hex.describe("의상 색 (#rrggbb). 마을 편집기 색: 파랑 #4f6fb0, 초록 #55a07a, 노랑 #e5b93a, 분홍 #e0607e, 보라 #8f7bc8, 먹색 #3a3f4a. 다른 색도 됩니다"),
        hair: z.enum(["short", "side", "bun", "long", "fluffy"]),
        // 머리 색. 마을 편집기 색: 검정 #2a2426 · 갈색 #5a3a26 · 밝은 갈색 #8a5a34 · 금발 #e2b86a
        hair_color: hex.describe("머리 색 (#rrggbb). 마을 편집기 색: 검정 #2a2426, 갈색 #5a3a26, 밝은 갈색 #8a5a34, 금발 #e2b86a. 다른 색도 됩니다"),
        glasses: z.enum(["none", "round", "square", "thin", "sun"]),
        hat: z.enum(["none", "headphones", "cap", "beanie", "cat", "goggles"]),
        outfit: z.enum(["labcoat", "hoodie", "sweater", "jacket", "cardigan"]),
        face: z.enum(["basic", "happy", "focus", "think", "idea", "sleepy"]),
      })
      .partial()
      .default(() => ({})),
    // 연구실 건물 색
    lab: z
      .object({ color: hex.describe("연구실 건물 색 (#rrggbb). 아무 색이나 됩니다") })
      .partial()
      .default(() => ({})),
  }),
});

// Pages collection schema
const pagesCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/pages" }),
  schema: z.object({
    ...commonFields,
  }),
});

// about collection schema
const aboutCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/about" }),
  schema: z.object({
    ...commonFields,
  }),
});

// contact collection schema
const contactCollection = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "src/content/contact" }),
  schema: z.object({
    ...commonFields,
  }),
});

// Homepage collection schema
const homepageCollection = defineCollection({
  loader: glob({ pattern: "**/-*.{md,mdx}", base: "src/content/homepage" }),
  schema: z.object({
    banner: z.object({
      title: z.string(),
      content: z.string(),
      image: z.string().optional(),
      buttons: z
        .array(
          z.object({
            label: z.string(),
            link: z.string(),
            primary: z.boolean().default(false),
          }),
        )
        .default(() => []),
    }),
    // 이번 주 함께 읽는 논문 (paper를 비우면 숨김)
    this_week: z
      .object({
        paper: z.string().optional(),
        link: z.string().optional(),
        presenter: z.string().optional(),
        date: z.coerce.date().optional(),
      })
      .optional(),
    latest_posts: z.coerce.number().default(3),
  }),
});

// Export collections
export const collections = {
  // Pages
  homepage: homepageCollection,
  blog: blogCollection,
  authors: authorsCollection,
  profiles: profilesCollection,
  pages: pagesCollection,
  about: aboutCollection,
  contact: contactCollection,
};
