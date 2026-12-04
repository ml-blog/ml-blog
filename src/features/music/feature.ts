import type { FeatureMeta } from "../types";
export default {
  name: "music",
  slots: ["profile"],
  order: 10,
  description: "참여자 파일의 music 주소(YouTube·Spotify·SoundCloud)를 플레이어로 보여준다. 자동 재생 없음",
} satisfies FeatureMeta;
