// 참여자 프로필 사진 = 마을 캐릭터. src/participants/<id>/profile.json 의 avatar 로 정한다.
// src/participants/<id>/avatar.png 로 직접 만든 캐릭터가 있으면 (scripts/avatarSheet.py --person <id> 로
// public/avatars/people/ 에 만들어 둔 그림) 그걸 먼저 쓴다.
import fs from "node:fs";
import path from "node:path";
import { getEntry } from "astro:content";
import { profileLook, type Look } from "@/features/town/avatar";

export const hasOwnPicture = (id: string) =>
  fs.existsSync(path.join(process.cwd(), "public/avatars/people", `${id}.png`)) &&
  fs.existsSync(path.join(process.cwd(), "public/avatars/people", `${id}-walk.png`));

// profile.json 의 avatar 에 직접 만든 그림 표시를 더한 값 (마을에도 이 값을 보낸다)
export const avatarRaw = <T extends Record<string, string>>(raw: T | undefined, id: string) =>
  hasOwnPicture(id) ? { ...(raw ?? {}), own: id } : raw;

export async function authorLook(id: string): Promise<Look> {
  const profile = await getEntry("profiles", id);
  return profileLook(avatarRaw(profile?.data.avatar, id), id);
}
