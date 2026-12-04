// 캐릭터 이미지: /avatars/<후보 id>.svg (후보 16종) 와 /avatars/<참여자 id>.svg (참여자 프로필 사진)
import type { APIRoute, GetStaticPaths } from "astro";
import { AVATAR_PRESETS, PRESET_IDS, avatarSvg, type AvatarPreset } from "@/features/town/avatar";
import { authorLook } from "@/lib/avatar";
import { getAuthors } from "@/lib/authors";

export const getStaticPaths = (async () => {
  const authors = await getAuthors();
  return [
    ...PRESET_IDS.map((id) => ({ params: { id }, props: { preset: id } })),
    ...authors.filter((a) => !PRESET_IDS.includes(a.id as AvatarPreset)).map((a) => ({ params: { id: a.id }, props: { author: a.id } })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const look = props.preset ? { ...AVATAR_PRESETS[props.preset as AvatarPreset].look } : await authorLook(props.author);
  return new Response(avatarSvg(look), { headers: { "Content-Type": "image/svg+xml; charset=utf-8" } });
};
