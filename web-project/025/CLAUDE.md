# 025: 수집인문학 강의 · 책 (기준)

2026-12-14 사용자 결정: 수집인문학 강의와 책 자료의 기준은 이 폴더다. tjkim4 (`/Users/jatu/app/tjkim4`) 의 같은 파일은 2026-12-14 00:35 까지만 같고, 그 뒤로는 여기를 고친다. 한국어로 일한다.

## 어디에 무엇이 있나

| 무엇 | 위치 |
|------|------|
| 강의 원본 (사이트, 영상, 책이 모두 이것을 읽는다) | `source/curriculum/lectures/<폴더>/lecture.yaml` |
| 자료 카드와 사진 | `source/curriculum/items/` |
| 고치기 전 글 (판) | `source/curriculum/versions/<강의>/vN.json` |
| 사장님 이야기 재료와 강의별 배정 | `source/wiki/19-owner-story.md` |
| 집필 지침, 강의 틀, 책 방향 | `source/wiki/13-writing-guide.md`, `11`, `14`, `15` |
| 근거 조사 노트 | `source/02-research/` |
| 책 견본 | `source/03-book/` |
| 영상 작업 폴더 (대본, 녹음, 완성본) | `source/04-video/episodes/<강의>/`, 화면에 나오는 완성본은 `video/<강의>.mp4` |
| 기준 13개, 대화창 글 | `source/requests/criteria.json`, `chat.jsonl` |
| 진행 기록 | `source/progress/` |
| 화면 코드 | `source/src/`, 열람용 파일은 025 폴더 바로 아래에 만들어진다 |

## 고칠 때 (`source/` 에서)

```sh
node tools/versions.mjs save <강의> "무엇을 고치기 전인지"   # 다시 쓰기 전에 지금 글을 보관
node tools/check_lecture.mjs <강의>                          # 원고 항목, 줄표, 자료 카드, 출처, 기준
node tools/board.mjs                                         # 기준 13개
node tools/lines.mjs <강의> <줄 번호>                         # 화면의 줄 번호로 원본 자리 찾기
npm run data                                                 # 원고를 고친 뒤
npm run build                                                # 화면 코드, 강의 목록, 영상을 바꾼 뒤
```

- 화면: `http://127.0.0.1:5600/web-project/025/`. 편집 모드와 대화창은 `편집 서버 시작.command` (5625) 를 켜야 나온다.
- 원장 찾기(`ledger.py`), 사진 받기(`photo.py`), 영상 만들기(`video.mjs`, `record_lecture.py`), 책 PDF(`book.mjs`), 화면 검사(`e2e.mjs`) 는 아직 tjkim4 에만 있다.
- Codex 도 이 폴더를 고친다. 쓰기 전에 다른 작업이 진행 중인지 본다.

## 지킬 것

- **지어내지 않는다.** 사실 문장마다 `claims` 에 상태(confirmed, sourced, view, unknown)와 직접 열어 본 출처를 단다. 모르는 것은 본문에서 단정하지 않는다. 사장님의 경험은 지어내지 않는다.
- 사장님 이야기는 `source/wiki/19-owner-story.md` 의 재료만 쓴다. 한 이야기는 한 강의에서만 길게 하고 다른 강의에서는 되짚기만 한다. 1인칭 글은 인터뷰와 기사를 고쳐 쓴 것이고 따온 말이 아니다.
- 차례(강의 제목, 여는 질문, 꼭지 제목)는 사용자가 말하기 전에는 바꾸지 않는다.
- 기준 13개를 따른다: 짧은 문단, 말하듯이, 다 아는 것은 설명하지 않기, 출처와 "모릅니다"는 claims 에만, 격언으로 끝내지 않기, "A가 아니라 B" 쓰지 않기, 묻고 바로 답하는 연출 쓰지 않기.
- 보이는 글에 긴 줄표와 화살표를 쓰지 않는다. 대상은 40~60대다.
- 값(가격, 낙찰가), 구입처, 사고파는 안내를 쓰지 않는다. 원장에서는 제목, 제작자, 연도, 크기, 설명만 쓴다.
- 모두 `status: draft` 다. `reviewed` 만 인터넷에 공개한다.
- 자동 자막에서 옮긴 말은 영상과 대조하기 전에는 그렇다고 출처에 적는다.
- 디스크가 좁다. 임시 파일은 끝나면 지운다.
