# tjkim6 런처 (luncher)

`web-project/` 의 기획안 001~026 을 한 화면에서 보는 런처. 샘플 페이지 · 기획서 · Stitch 시안 · 파일을 기획안마다 탭으로 본다.

## 여는 법

- **`start.command` 더블클릭** → 목록을 새로 만들고(`build.py`), 로컬 서버를 켜고, 브라우저에 <http://127.0.0.1:5600/luncher/> 를 연다. 끄기: 터미널 창에서 Ctrl+C.
- `index.html` 을 그냥 더블클릭해도 된다. 다만 목록은 마지막으로 `build.py` 를 돌린 때의 것이다.

## 고칠 것 적기 (모든 화면 왼쪽 아래 대화창)

5600 서버(`tools/feedback/server.mjs`)가 모든 화면에 대화창을 붙인다. 글을 적으면 보고 있던 화면과 자리가 함께 Firebase `web_feedback` 에 저장된다. 읽고 답하기: `node tools/feedback/feedback.mjs list`. 자세한 것은 [tools/feedback/README.md](../tools/feedback/README.md).

## 화면

| 화면 | 주소 | 내용 |
|---|---|---|
| 한눈에 보기 | `#/` | 기획안 카드 10장, 사진 보기 안내, 개요·비교 페이지·원본 엑셀 링크 |
| 전체 개요 | `#/overview` | `web-project/README.md` |
| 샘플 페이지 | `#/001/page` | 샘플을 안에 띄워 데스크톱 · 태블릿 · 휴대폰 너비로 본다 |
| 기획서 | `#/001/doc` | `00.기획서.md` 를 읽기 좋게 |
| 디자인 시안 | `#/001/design` | Stitch 시안과 샘플 스크린샷을 나란히 |
| 파일 | `#/001/files` | 폴더 안 파일 |

단축키: `1`~`9`, `0`(010) 기획안, `[` `]` 이전·다음 기획안 (011~026), `P` 샘플, `D` 기획서, `S` 시안, `F` 파일.

## 고치는 곳

| 바꿀 것 | 파일 |
|---|---|
| 기획안 이름 · 한 줄 설명 · 색 | `build.py` 의 `TITLES` |
| 화면 | `index.html`, `style.css`, `app.js` |
| 목록 (자동 생성, 직접 고치지 않음) | `docs.js` |

기획안 폴더(`web-project/006` 등)를 새로 만들면 `build.py` 가 알아서 목록에 넣는다. 포트는 5600 (tjkim5 런처 5500 과 겹치지 않게).

## 사진

소장품 사진은 구글 드라이브에 있고, 샘플은 드라이브 주소를 바로 쓴다 (`web-project/assets/photo.js`). 로그인 없이도 사진이 보인다 (`lh3.googleusercontent.com` 공개 주소). 사진을 못 불러오면 그 자리가 글자 카드로 바뀐다. 샘플 탭의 **사진 자리 점검**을 켜면 `?photos=demo` 로 열어 사진 자리에 영인본 지도를 임시로 넣는다.
