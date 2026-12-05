// 캐릭터 이미지: /avatars/<후보 id>.svg 와 /avatars/<참여자 id>.svg (참여자 프로필 사진)
// 그림 캐릭터는 public/avatars/presets/<id>.png 를 SVG 안에 넣어 준다 (README 미리보기 등에서 같은 주소로 쓰려고)
import fs from "node:fs";
import path from "node:path";
import type { APIRoute, GetStaticPaths } from "astro";
import { PRESET_IDS, pictureOf, presetLook, type AvatarPreset, type Look } from "@/features/town/avatar";
import { authorLook } from "@/lib/avatar";
import { getAuthors } from "@/lib/authors";

export const getStaticPaths = (async () => {
  const authors = await getAuthors();
  return [
    ...PRESET_IDS.map((id) => ({ params: { id }, props: { preset: id } })),
    ...authors.filter((a) => !PRESET_IDS.includes(a.id as AvatarPreset)).map((a) => ({ params: { id: a.id }, props: { author: a.id } })),
  ];
}) satisfies GetStaticPaths;

// 동그란 배경색 위에 투명 캐릭터 그림
const pictureSvg = (url: string, bg: string) => {
  const png = fs.readFileSync(path.join(process.cwd(), "public", url));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><clipPath id="c"><circle cx="128" cy="128" r="128"/></clipPath><g clip-path="url(#c)"><rect width="256" height="256" fill="${bg}"/><image width="256" height="256" style="image-rendering:pixelated" href="data:image/png;base64,${png.toString("base64")}"/></g></svg>`;
};

export const GET: APIRoute = async ({ props }) => {
  const look: Look = props.preset ? presetLook(props.preset) : await authorLook(props.author);
  const pic = pictureOf(look);
  return new Response(pictureSvg(pic.photo, pic.bg), { headers: { "Content-Type": "image/svg+xml; charset=utf-8" } });
};
