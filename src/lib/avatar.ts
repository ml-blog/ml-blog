// 참여자 프로필 사진 = 마을 캐릭터. src/participants/<id>/profile.json 의 avatar 로 정한다.
import { getEntry } from "astro:content";
import { cleanLook, lookFromSeed, type Look } from "@/features/town/avatar";

export async function authorLook(id: string): Promise<Look> {
  const profile = await getEntry("profiles", id);
  return cleanLook(profile?.data.avatar, lookFromSeed(id));
}
