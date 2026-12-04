# 참여자 폴더

참여자마다 `src/participants/<참여자 id>/` 폴더가 하나씩 있습니다. `<참여자 id>`는 `src/content/authors/<id>.md`의 파일 이름과 같아야 합니다.

| 파일 | 하는 일 |
| --- | --- |
| `profile.json` | Town(마을)에서 보이는 내 캐릭터 색, 연구실 색, 인사말, 요즘 읽는 논문 |
| `lab.ts` | (선택) Town 안 내 연구실 꾸미기: 벽·바닥 색, 가구 배치, 직접 그리기 |
| `theme.css` | (선택) 내 About 페이지와 내 글에만 적용되는 스타일 |
| `features/` | (선택) 내 페이지에만 켜는 개인 기능 |

이름, 소개, 프로필 사진, 음악 주소, SNS는 `src/content/authors/<id>.md`에 둡니다.

## 새 참여자 추가

1. `src/content/authors/<id>.md`를 만듭니다. 기존 파일을 복사하면 됩니다.
2. `_template` 폴더를 `<id>` 이름으로 복사하고 `profile.json`과 `lab.ts`를 고칩니다.

`profile.json`이 없거나 일부 항목이 비어 있어도 괜찮습니다. 빈 항목은 id에서 정해지는 기본 모습으로 채워집니다.

## profile.json 항목

- `greeting`: 마을에서 말을 걸면 하는 인사말
- `now_reading`: 요즘 읽는 논문
- `avatar`: 마을 캐릭터 모습. 비운 항목은 id에서 정해지는 기본값이 쓰입니다.
  - `hair`: `short`(짧은 머리) | `side`(옆가르마) | `bun`(똥머리) | `long`(긴 머리) | `fluffy`(곱슬)
  - `hair_color`: 머리 색 (`#rrggbb`)
  - `glasses`: `none` | `round` | `square` | `thin` | `sun`(선글라스)
  - `hat`: `none` | `headphones` | `cap` | `beanie` | `cat`(고양이 귀) | `goggles`
  - `outfit`: `labcoat`(실험복) | `hoodie` | `sweater` | `jacket` | `cardigan`
  - `face`: `basic`(기본) | `happy`(신남) | `focus`(집중) | `think`(고민) | `idea`(깨달음) | `sleepy`(졸림)
  - `color`: 의상 색 (`#rrggbb`). 실험복이면 안에 입은 옷 색
- `lab.color`: 내 연구실 건물 색 (`#rrggbb`). 연구실에 들어가면 내가 쓴 글이 벽에 붙어 있어요.

VS Code에서 열면 첫 줄의 `$schema` 덕분에 항목 자동완성과 검사가 됩니다. 이 기능은 `pnpm dev`를 한 번 실행한 뒤부터 동작합니다.

## lab.ts (연구실 꾸미기)

연구실에 들어가면 뒷벽 코르크 게시판에 내가 쓴 글이 붙어 있습니다. 그 밖의 방 모습은 `lab.ts`로 바꿉니다. 파일이 없으면 기본 배치가 쓰입니다.

```ts
import type { LabConfig } from "@/features/town/lab";

export default {
  wall: "#eef3f8",   // 뒷벽 색
  floor: "#e9eaec",  // 바닥 색
  furniture: [
    { type: "table", x: -3, y: 2.8 },
    { type: "sofa", x: 5, y: 3.4, color: "#b85c4b" },
    { type: "rug", x: -4, y: 1.6, w: 8, h: 4, color: "#cfe0f0" },
  ],
  draw(ctx, room, t) {
    // 캔버스에 직접 그리기 (선택)
  },
} satisfies LabConfig;
```

- `furniture[].type`: `desk` | `whiteboard` | `table` | `bookshelf` | `sofa` | `plant` | `rug`
- `x`: 방 가운데에서 떨어진 거리. 단위는 타일(32px)이고, 음수면 왼쪽입니다.
- `y`: 바닥 맨 위(벽이 끝나는 곳)에서 아래로 떨어진 거리. 단위는 타일입니다.
- `w`, `h`: `rug`만 크기를 정할 수 있습니다.
- `color`: `sofa`, `rug`, `table`(머그컵), `whiteboard`(그래프)의 색입니다. 비우면 `profile.json`의 `lab.color`를 씁니다.
- 가구는 부딪히는 물체가 됩니다. `rug`만 밟고 지나갈 수 있습니다.
- `whiteboard`에 다가가면 메모를 붙일 수 있습니다. 최근 메모 4장이 화이트보드에 포스트잇으로 보입니다. 메모는 지금 각자의 브라우저에만 저장됩니다.
- `desk`, `table`, `sofa`에 앉으면 내 글 중에서 읽을 논문을 추천합니다.
- 가구가 방 밖으로 나가면 방 안쪽으로 맞춰집니다.

`draw(ctx, room, t)`는 매 프레임 불립니다. 바닥 위, 사람과 가구 아래에 그려집니다.

- `ctx`: Canvas 2D 컨텍스트
- `room.w`, `room.h`: 방 크기(px)
- `room.wallH`: 뒷벽 높이(px)
- `room.board`: 게시판 위치
- `room.color`: 연구실 색
- `t`: 초 단위 시간 (애니메이션용)

예시는 `khroh/lab.ts`(벽시계)와 `mwkwon/lab.ts`(액자)를 보세요. 저장하면 개발 서버(`pnpm dev`)에 바로 반영됩니다.
