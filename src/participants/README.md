# 참여자 폴더

참여자마다 `src/participants/<참여자 id>/` 폴더가 하나씩 있습니다. `<참여자 id>`는 `src/content/authors/<id>.md`의 파일 이름과 같아야 합니다.

| 파일 | 하는 일 |
| --- | --- |
| `_template/post.md` | 새 참여자 글 폴더에 넣을 글 템플릿 원본 |
| `profile.json` | Town(마을)에서 보이는 내 캐릭터 색, 연구실 색, 인사말, 요즘 읽는 논문 |
| `lab.ts` | (선택) Town 안 내 연구실 꾸미기: 벽·바닥 색, 가구 배치, 직접 그리기 |
| `theme.css` | (선택) 내 About 페이지와 내 글에만 적용되는 스타일 |
| `features/` | (선택) 내 페이지에만 켜는 개인 기능 |

이름, 소개, 프로필 사진, 음악 주소, SNS는 `src/content/authors/<id>.md`에 둡니다.

## 논문 리뷰 올리기

글 쓰는 법은 저장소 맨 위 [README](../../README.md)에 있습니다. 내 글 폴더는 `src/content/blog/<참여자 id>/`이고, 그 안의 `_template.md`를 복사해서 씁니다.

## 새 참여자 추가

1. `src/content/authors/<id>.md`를 만듭니다. 기존 파일을 복사하면 됩니다.
2. `_template` 폴더를 `<id>` 이름으로 복사하고 `profile.json`과 `lab.ts`를 고칩니다.
3. 글 폴더 `src/content/blog/<id>/`를 만들고 `_template/post.md`를 `_template.md`로 복사한 뒤 `author:`를 `<id>`로 바꿉니다.

`profile.json`이 없거나 일부 항목이 비어 있어도 괜찮습니다. 빈 항목은 id에서 정해지는 기본 모습으로 채워집니다.

## profile.json 항목

- `greeting`: 마을에서 말을 걸면 하는 인사말
- `joined`: 처음 등록한 날 (`YYYY-MM-DD`). 마을 연구실이 이 순서로 놓여서 새 연구실은 아래쪽 줄 맨 끝에 생깁니다.
- `now_reading`: 요즘 읽는 논문
- `avatar`: 프로필 사진이자 마을 캐릭터. **그림 후보(`preset`)와 배경색(`background`)만** 고릅니다 (옷·머리 꾸미기는 없어요).
  - 이 그림이 그대로 **프로필 사진**이 됩니다 (홈, About, 작성자 페이지, 마을 집 카드).
  - `preset`: 그림 캐릭터 후보. 안 적으면 id로 정해지는 후보가 쓰입니다.
    `researcher`(연구원) · `musician`(음악가) · `scholar`(모범생) · `clip`(머리핀) · `hacker`(해커) · `artist`(예술가) · `student`(학생) · `scientist`(과학자) · `traveler`(여행자) · `analyst`(분석가) · `engineer`(엔지니어) · `thinker`(사색가) · `sporty`(활동가) · `explorer`(탐험가) · `reader`(독서가) · `barista`(커피 한 잔).
  - `background`: 캐릭터 뒤 동그란 배경색. 배경 후보 id(`rose` `peach` `cream` `pink` `lavender` `sky` `mint` `gray`)나 `"#rrggbb"`. 안 적으면 후보의 기본 배경 (색 코드는 저장소 `README.md`의 "배경색 고르기").
  - 후보 그림은 `src/avatars/<preset>.png`에 있습니다. 새 후보를 만들려면 저장소 `README.md`의 "새 아바타 만들기"(`src/avatars/avatar-generation-kit/`)를 보세요.
- 직접 만든 캐릭터 그림(선택): `avatar.png`(앞모습 상반신)를 이 폴더에 넣고 `python3 scripts/avatarSheet.py --person <id>`를 실행하면 프로필 사진과 마을 캐릭터가 그 그림이 됩니다. `avatar`보다 먼저 쓰여요.
- `lab.color`: (선택) 내 연구실 건물 색 (`#rrggbb`). 비우면 캐릭터 배경색을 마을에 어울리게 진하게 한 색이에요. 연구실에 들어가면 내가 쓴 글이 벽에 붙어 있어요.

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
- `color`: `sofa`, `rug`, `table`(머그컵), `whiteboard`(그래프)의 색입니다. 비우면 연구실 건물 색을 씁니다.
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
