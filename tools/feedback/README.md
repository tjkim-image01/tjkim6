# 고칠 것 적기 (화면 요구사항)

042 · 049 · 050 · 008 · 032 · 038의 고객 문의는 [매장 관리자](../shop/README.md)에서 별도로 관리한다. `data-tj-inquiry`가 있는 화면과 매장 관리자에는 수정용 대화창을 넣지 않는다.

나머지 화면 왼쪽 아래에 대화창 단추가 있다. 글을 적으면 **보고 있던 화면과 자리**가 함께 Firebase 에 저장된다. 나중에 DB 만 읽고 반영한다.

## 쓰는 사람

1. 왼쪽 아래 둥근 단추를 누른다.
2. "보고 있는 곳"에 지금 화면의 꼭지와 위치가 자동으로 나온다.
3. 더 정확히 가리키려면 **화면에서 짚기**를 누르고 사진이나 글을 누른다.
4. 글을 적고 **적어 두기** (Cmd+Enter 또는 Ctrl+Enter).
5. 아래 목록에서 대기 · 반영함 · 보류와 답을 본다. 자리 글을 누르면 적었던 곳으로 간다.

런처 안에서 샘플을 볼 때는 안쪽 화면 기준으로 붙는다.

## 밖에서 (공개 사이트)

공개 사이트 `https://tjkim-image01.github.io/tjkim6/` 에서도 같은 단추가 나오고 같은 DB 에 저장된다.

- 누구나 새 글을 쓸 수 있다. 로그인은 없다.
- **링크를 연 누구나 이름과 글, 처리 상태, 답변을 읽을 수 있다.** 이 화면 탭은 현재 페이지, 전체 탭은 기기나 페이지 구분 없이 모든 글을 보여 준다. 글에 개인정보를 적지 않는다.
- 공개 목록은 `web_feedback_public`에서 읽는다. 이름과 본문, 상태, 답변, 작성 시각, 페이지 경로와 스크롤 위치만 담는다. 기기 정보, 전체 URL, 화면에서 선택한 문구와 사진 등은 원본에만 둔다.
- 답 달기, 고치기, 지우기는 이 PC 의 도구로만 한다.
- 화면 주소는 어디서 적든 같게 남는다 (`/web-project/021/index.html`). 적은 곳은 `origin` 칸에 있다.

## 반영하는 사람 (Claude)

```sh
node tools/feedback/feedback.mjs list                  # 대기 글
node tools/feedback/feedback.mjs list --plan 021       # 기획안 하나만
node tools/feedback/feedback.mjs show <id>             # 모든 칸
node tools/feedback/feedback.mjs reply <id> "한 일" --files web-project/021/index.html
node tools/feedback/feedback.mjs hold <id> "사용자가 정해야 하는 까닭"
```

작업을 시작할 때 `list` 를 먼저 읽는다. 반영한 뒤에는 꼭 `reply` 로 답을 단다.

## 저장하는 칸 (Firestore `tjkim-collection` · 컬렉션 `web_feedback`)

| 칸 | 내용 |
|---|---|
| `text`, `author` | 적은 글, 이름(안 적어도 됨) |
| `status` | `open` 대기 · `done` 반영함 · `hold` 보류 |
| `created_at`, `updated_at` | 적은 때, 바뀐 때 |
| `plan`, `page_path`, `page_url`, `page_title` | 기획안 번호, 화면 주소(폴더 주소는 `index.html` 을 붙임), 전체 주소, 제목 |
| `site`, `origin` | 늘 `tjkim6`, 적은 곳 (`http://127.0.0.1:5600` 또는 공개 사이트 주소) |
| `via`, `host_path` | 런처 같은 다른 화면 안에서 적었으면 `frame` 과 그 바깥 주소 |
| `view` | `scroll_y`, `scroll_pct`(위에서 몇 %), `viewport_w`, `viewport_h`, `doc_h`, `device`(`pc` · `phone`) |
| `where` | `heading`(보던 꼭지 제목), `trail`(큰 제목부터 차례로), `heading_id`, `section_id`, `visible_text`(화면 가운데 글) |
| `target` | 짚은 곳: `selector`, `tag`, `text`, `src`, `rect`(문서 기준 x, y, w, h). 안 짚었으면 `null` |
| `selection` | 적을 때 마우스로 골라 둔 글 |
| `reply`, `replied_at`, `replied_by`, `changed_files` | 답, 답한 때, 답한 쪽, 고친 파일 |
| `ua` | 브라우저 |

## 구조

- `server.mjs`: 이 PC 의 5600 서버. 파일을 그대로 보여 주고, 대화창이 아직 안 들어간 HTML 에는 끝에 `widget.js` 를 붙이고, `/__feedback/*` 로 DB 를 읽고 쓴다 (모든 글의 목록과 상태가 보인다).
- `widget.js`: 대화창. 화면 스타일과 섞이지 않게 따로 그린다. 이 PC 에서는 5600 서버를 거치고, 밖에서는 Firestore 에 원본과 공개용 글을 한 번에 쓴다.
- `store.mjs`: 이 PC 에서 DB 에 닿는 길. 관리자 키는 `web-project/035/db/설정.json` 의 경로로만 읽는다. 키는 저장소에 없다.
- DB 에 닿지 않으면 `outbox.jsonl` 에 보관하고 `feedback.mjs flush` 로 올린다.
- `embed.mjs`: 공개 사이트에는 서버가 없으므로 HTML 파일 끝에 대화창을 직접 넣는다. **화면을 새로 만들었으면 `node tools/feedback/embed.mjs` 를 돌리고 커밋한다.** 여러 번 돌려도 되고 `--remove` 로 모두 뺀다. 025 는 빌드가 끝나면 스스로 돌린다.
- 보안 규칙은 `web-project/035/db/firestore.rules`에 있다. 브라우저는 원본을 읽을 수 없고, 공개용 글은 원본과 일치해야 함께 저장할 수 있다. 시험: `web-project/035/db` 에서 `npm run test:rules`.
- 켜기: `luncher/start.command` 또는 `node tools/feedback/server.mjs`. 점으로 시작하는 파일(`.mcp.json` 등)은 내보내지 않는다.
- 읽기 한도를 아끼려고 서버가 목록을 20초 기억한다. 명령으로 단 답은 그 뒤에 화면에 보인다.
