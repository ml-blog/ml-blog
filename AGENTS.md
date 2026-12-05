<!-- BEGIN:content-review-rules -->

# 커밋 전 검토: 글·프로필을 올리기 전에 알아서 고치기

이 저장소는 참여자가 Markdown 글과 `profile.json` 을 직접 고쳐서 `main` 에 push 하면 GitHub Pages 로 배포된다.
사용자가 글 작성·프로필 등록·커밋·push 를 부탁하면, **커밋하기 전에 반드시 아래 순서로 검토하고 오류를 고친다.**
내용(문장, 주장, 수식의 의미)은 바꾸지 않는다. 형식 오류만 고치고, 의미가 걸린 결정은 사용자에게 묻는다.

## 어디에 무엇이 있나

| 무엇 | 위치 |
| --- | --- |
| 논문 리뷰 글 | `src/content/blog/<참여자 id>/<글 주소>.md` (파일 이름 = 글 주소 `/blog/<글 주소>/`) |
| 웹 글쓰기 화면 (/write) | `src/features/writer/` (GitHub 토큰으로 로그인해 글·이미지·프로필·이번 주 논문을 커밋 하나로 저장) + `src/pages/write.astro` |
| 논문 정보 자동 채우기 | `pnpm paper:fill` (`scripts/paperFill.js`): `paper.url` 의 arXiv·DOI 로 title·authors·year·venue 채움 |
| 글 템플릿 | 각 글 폴더의 `_template.md` (원본: `src/participants/_template/post.md`). `_` 로 시작하는 파일은 사이트에 안 올라간다 |
| 참여자 소개 | `src/content/authors/<id>.md` |
| 아바타·연구실·인사말 | `src/participants/<id>/profile.json` |
| 캐릭터 후보 그림 | `src/avatars/<id>.png` (배경 투명) + `src/avatars/avatars.json` (backgrounds: 배경색 후보, avatars: 순서·이름·기본 배경 bg) → `public/avatars/presets·sprites·round/` (`scripts/avatarSheet.py --all`) |
| 직접 만든 캐릭터 그림 (선택) | `src/participants/<id>/avatar.png` → `public/avatars/people/` (`scripts/avatarSheet.py --person <id>`) |
| 이번 주 논문 | `src/content/homepage/-index.md` 의 `this_week` |
| 글 이미지 | 글 옆 `src/content/blog/<id>/img/` (본문에서는 `./img/파일.png`). 예전 글은 `public/images/posts/` + `/images/posts/파일.png` 도 그대로 된다 |
| 형식 규칙 | `src/content.config.ts` (스키마), 사용법은 `README.md`, `src/participants/README.md` |

## 검토 순서

1. `git status` 로 바뀐 파일을 본다. 새 글·프로필이 있으면 템플릿 주석과 비교해 빠진 항목을 확인한다.
2. 글의 `paper` 에 링크(`url`)가 있고 `title`·`authors`·`year`·`venue` 중 빈 것이 있으면 `pnpm paper:fill` 을 실행한다 (인터넷 필요).
   - arXiv·DOI 링크면 비어 있는 항목만 채운다. 이미 적힌 값은 바꾸지 않는다. 채운 값을 사용자에게 보여 준다.
   - `paper: "링크"` 한 줄로 적었으면 블록으로 바꿔 채워 준다.
   - 다른 링크(OpenReview 등)이거나 못 찾은 항목은 사용자에게 묻는다. `venue` 는 못 찾아도 비워 둬도 된다.
3. `pnpm check:content` 를 실행한다. 각 줄의 `→` 뒤가 고치는 방법이다.
   - `✖` 오류: 모두 고친다. 고친 뒤 다시 실행해 오류 0 을 확인한다.
   - `▲` 경고: 형식 문제(템플릿 흔적, `#` 제목, 분야 철자)는 고친다. 미래 날짜, `draft: true` 처럼 의도일 수 있는 것은 사용자에게 확인한다.
4. 글·프로필 말고 코드(`src/**/*.ts`, `.astro`, 설정)도 바뀌었으면 `pnpm check` (astro check) 와 `pnpm build` 까지 통과시킨다.
   글·프로필만 바뀌었어도 확실히 하려면 `pnpm build` 를 돌린다 (스키마 오류는 여기서 난다).
5. 고친 내용을 짧게 정리해 사용자에게 알린 뒤 커밋한다.

## 알아서 고쳐도 되는 것

- 파일 이름: 영문 소문자·숫자·하이픈으로 (`My_Review.md` → `my-review.md`). 다른 글과 겹치면 뒤에 연도 등을 붙인다.
- 앞부분(YAML):
  - 맨 첫 줄은 `---`. 앞의 빈 줄·BOM 제거.
  - `:` `#` 따옴표가 들어간 값은 큰따옴표로 감싸고, 안의 큰따옴표는 `\"` 로.
  - `categories`, `tags` 는 목록으로 (`categories: NLP` → `categories: ["NLP"]`).
  - 분야 이름은 기존 철자에 맞춘다 (`nlp` → `NLP`). 기존 분야는 `pnpm check:content` 경고나 다른 글에서 확인.
  - `author` 는 글이 있는 폴더 이름(참여자 id)과 같게. 오타면 바로잡는다.
  - `draft` 는 따옴표 없는 `true`/`false`. 없으면 `draft: false` 를 넣는다 (작성 중이라고 했으면 `true`).
  - `date` 가 없으면 오늘 날짜를 `YYYY-MM-DDT00:00:00+09:00` 로 넣는다. 없는 날짜(13월 등)는 사용자에게 묻는다.
  - `paper.year` 는 네 자리 숫자. `paper.title` 이 없으면 링크가 있으면 `pnpm paper:fill`, 링크도 없으면 `paper` 블록을 지우거나 사용자에게 묻는다.
- 본문:
  - `# 제목` (h1) → `## 제목`.
  - 새 글의 이미지는 그 글 폴더의 `img/` 에 두고 `./img/파일.png` 로 쓴다. 파일이 저장소 다른 곳(바탕화면 경로, 글과 같은 폴더 등)에 있으면 `src/content/blog/<id>/img/` 로 옮기고 경로를 고친다.
    파일 이름은 영문 소문자·숫자·하이픈으로 바꾼다 (본문 경로도 같이). 아예 없으면 사용자에게 묻는다.
    이미 `/images/posts/...` 로 잘 쓰고 있는 예전 글은 옮기지 않는다.
  - 짝이 안 맞는 `$$` 는 문맥을 보고 닫는다. 애매하면 묻는다.
  - 템플릿 안내 주석(`<!-- 여기부터 본문... -->`)과 예시 문장이 남아 있으면 지운다.
  - `/ml-blog/` 로 시작하는 내부 링크는 앞의 `/ml-blog` 를 뺀다 (사이트는 루트 `https://ml-blog.github.io/`).
- `profile.json`:
  - JSON 문법 (마지막 쉼표, 주석, 작은따옴표) 수정.
  - `avatar` 는 `preset`·`background` 만 쓴다. 예전 꾸미기 항목(`hair`, `color`, `hat`, `item` …)이 있으면 지우고 알린다 (꾸미기 기능은 없어졌다).
  - 없는 `preset` 값은 가장 비슷한 후보로 고치고 무엇으로 바꿨는지 알린다. `background` 색은 `"#rrggbb"` 나 배경 후보 id.
  - `joined` (등록일 `YYYY-MM-DD`) 가 없거나 비어 있으면 그 참여자를 처음 커밋하는 날짜(보통 오늘)를 넣는다. 이미 있는 날짜는 바꾸지 않는다.
- 캐릭터 후보 그림: `src/avatars/` 의 그림을 넣거나 바꾸거나 지웠으면 `python3 scripts/avatarSheet.py --all` 을 실행하고
  `src/avatars/avatars.json`, `public/avatars/presets/`, `public/avatars/sprites/`, `public/avatars/round/` 를 같이 커밋한다.
  새 후보를 만들 때는 `src/avatars/avatar-generation-kit/README.md` 의 그림 규칙·순서를 따른다 (reference.jpg + prompt.md 로 생성 → `process_avatars.py` 로 다듬기 → `--import`). 키트의 `raw/`·`output/` 은 커밋하지 않는다.
  사용자가 배경이 칠해진 동그란 그림을 주면 `python3 scripts/avatarSheet.py --import <id>=<그림>` 으로 들여온다 (픽셀 격자에 맞춰 또렷하게, 투명 캐릭터 + bg 색). 파일 이름은 영문 소문자·숫자·하이픈으로 바꾼다.
  새 후보는 `avatars.json` 에 `"name": "<id>"`, 첫 배경색으로 들어가니 사용자에게 이름·배경을 물어 고친다. 그림에 배경색이 칠해져 있으면 투명 배경 그림을 달라고 한다. 동물 그림이면 `"animal": true` 를 넣고 다시 실행한다.
  쓰는 사람이 있는 후보를 지우면 그 사람 `preset` 이 오류가 되니 사용자에게 먼저 묻는다.
  `profile.json` 의 `avatar.background` 는 배경 후보 id 나 `"#rrggbb"`. 배경색 후보가 바뀌면 `README.md` "배경색 고르기" 표도 맞춘다.
  후보 목록이 바뀌면 `README.md` 의 후보 표(`<table>`, 한 줄에 8개, 동그란 미리보기 `public/avatars/round/<id>.png`)도 `avatars.json` 순서·이름에 맞춰 고친다.
- 직접 만든 캐릭터 그림 (선택): 참여자가 `src/participants/<id>/avatar.png` (앞모습 상반신, 동그란 그림이나 단색 배경 정사각형) 를 넣었거나 바꿨으면
  `python3 scripts/avatarSheet.py --person <id>` 를 실행한다 (필요하면 `pip install pillow numpy scipy`).
  `public/avatars/people/<id>.png` (프로필 사진) 와 `<id>-walk.png` (마을에서 걷는 캐릭터: 상반신 그림 + 픽셀 다리) 가 만들어지니 같이 커밋한다.
  이 그림이 있으면 `profile.json` 의 `avatar` 보다 먼저 쓰인다. 만든 걷는 그림을 열어 배경이 남지 않았는지 확인하고, 남았으면 사용자에게 알린다.
  그림이 앞모습이 아니거나 사람·동물 상반신이 아니면 사용자에게 묻는다.
- 새 참여자: `src/content/authors/<id>.md`, `src/participants/<id>/` (`_template` 복사), `src/content/blog/<id>/_template.md` (`author:` 를 id 로) 세 가지가 다 있는지 확인한다.
  - 마을(Town) 연구실은 `authors/<id>.md` 만 있으면 자동으로 생긴다. 위치는 광장 아래 연구실 줄로, `profile.json` 의 `joined` 순서대로 한 줄에 4개씩 놓이고 새 참여자는 맨 끝(줄이 차면 아래 새 줄)에 온다. 그래서 새 참여자의 `profile.json` 에 `joined` 를 꼭 넣는다 (위 항목).
  - 연구실 위치를 손으로 정하는 설정은 없다. `src/features/town/world.ts` 를 고쳐서 옮기지 않는다.

## 하지 말 것

- 글의 문장·주장·수식 내용 고치기, 요약 새로 쓰기 (사용자가 부탁한 경우 제외).
- 다른 참여자의 글·프로필 수정.
- `_template.md` 를 글로 바꾸거나 지우기.
- 스키마(`src/content.config.ts`)를 느슨하게 바꿔서 오류를 없애기.
- `pnpm check:content` 오류가 남은 채로 커밋·push.

## 커밋

- 커밋 메시지는 영어로 짧게. 예: `Add review: LoRA`, `Update khroh profile`.
- 글·이미지·프로필 변경만 담는다. 빌드 결과물(`dist/`, `.astro/`, `.json/`)은 커밋하지 않는다.
- push 하면 GitHub Actions 가 `pnpm check:content` → 빌드 → 배포를 한다. 실패하면 Actions 로그의 `✖` 줄을 보고 같은 방법으로 고친다.

<!-- END:content-review-rules -->

<!-- BEGIN:astro-agent-rules -->

# Astro: ALWAYS read docs before coding

Before any Astro work, connect to the "Astro docs" MCP server configured in `.mcp.json` to find and read the relevant documentation. Your training data is outdated — the docs are the source of truth.

<!-- END:astro-agent-rules -->

<!-- BEGIN:astro-template-guidance-rules -->

# Astro Template Architecture: ALWAYS read template guidance

Before modifying the template structure, styles, pages, or configuration, trigger the `astro-template-guidance` skill to read the relevant architectural documentation. This ensures you follow the project's established conventions instead of inventing your own.

<!-- END:astro-template-guidance-rules -->
