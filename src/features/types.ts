// 기능 모듈 규칙
// - 모듈 하나 = 폴더 하나: feature.ts(이름·슬롯·순서) + Feature.astro(화면)
// - 레이아웃의 <FeatureSlot name="..."> 자리에 켜진 모듈만 그려진다
// - 켜기/끄기와 설정은 src/config/features.json 의 같은 이름 항목
export type SlotName =
  | "profile" // About 참여자 페이지 소개 아래
  | "post-top" // 글 상세 제목 아래
  | "aside" // 글 상세 오른쪽 (모바일은 본문 위)
  | "post-bottom" // 글 상세 본문 아래
  | "card-meta"; // 글 카드 메타 줄

export interface FeatureMeta {
  name: string;
  slots: SlotName[];
  order?: number;
  description?: string;
}
