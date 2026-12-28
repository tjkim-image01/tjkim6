# 042 찾다 (v3) — 야외 플리마켓에서 고서를 찾는 과정 (어깨너머 뒷모습)

> 2026-12-20 기획

## 1. 기획 배경 (이전 버전 문제점 보완)

- **v1 (`040/resources/video/find.mp4`)**: 야외 벼룩시장(플리마켓) 배경과 현장감은 좋았으나, 대표님 정면 얼굴이 AI로 생성되어 부자연스럽고 핑퐁 역재생으로 배경 행인이 거꾸로 걸음.
- **v2 (`042/resources/find.mp4`)**: 실내 유럽 고서점 배경은 벼룩시장의 현장감보다 약하고, 대표님 얼굴이 닮지 않음.
- **v3 방향**:
  1. **야외 앤티크 플리마켓 배경 복귀**: 천막, 낡은 나무 진열대, 고서가 꽂힌 나무 상자, 흐린 아침 자연광, 흐릿하게 지나가는 방문객들로 "세계의 시장을 발로 뛰며 찾는" 현장감을 살린다.
  2. **어깨너머 뒷모습(Over-the-shoulder, 얼굴 미노출)**: AI 얼굴의 위화감과 닮지 않음 문제를 원천 차단하고, 바로 아래 `02 잇다`(`link.mp4`, 관람객 뒷모습) 및 첫 화면 `hero.mp4`(손 클로즈업)와 시각적 톤을 통일한다.
  3. **"고서를 찾는 과정" 2단계 연속 롱테이크 (S01 → S02, 총 ~15초, 720p)**:
     - **S01 (탐색 → 발견 → 꺼내기, 8초)**: 나무 상자에 빼곡히 꽂힌 낡은 가죽 장정 고서들의 책등을 손끝으로 훑어보다가, 두툼한 갈색 가죽 고서 한 권을 골라 조심스럽게 꺼내어 두 손으로 받쳐 든다.
     - **S02 (펼치기 → 확인, 8초)**: S01의 마지막 프레임에서 그대로 이어져, 고서를 천천히 펼쳐 바랜 종이 속 옛 활자와 동판 고지도 삽화를 발견하고 조용히 들여다본다.
  4. **자연스러운 루프**: 역재생(핑퐁) 없이 S01+S02 정방향 연결 후 끝→처음 1.0초 디졸브로 처리해 배경 행인이 거꾸로 걷지 않게 한다.

---

## 2. 파일 구성

- **시작 그림**: `/Users/jatu/app/tjkim6/web-project/042/flow/find_v3/res/find_v3_start.jpg`
- **S02 시작 그림 (S01 마지막 프레임)**: `/Users/jatu/app/tjkim6/web-project/042/flow/find_v3/res/s02_start.jpg`
- **결과물**: `result/S01.mp4`, `result/S02.mp4` → 편집본 `web-project/042/resources/find.mp4` (1280×720, 무음, ~15초)

---

## 3. 클립 프롬프트 (Google Flow · Omni 1.2 Flash · 720p · 16:9)

### S01 탐색과 발견 — 플리마켓 나무 상자에서 고서를 찾아 꺼내기

- **시작 파일**: `/Users/jatu/app/tjkim6/web-project/042/flow/find_v3/res/find_v3_start.jpg`

```text
S01: Duration 8 seconds. 16:9. Authentic handheld 35mm documentary footage at an early-morning outdoor antique flea market. Seen from behind over the collector's right shoulder, his face never comes into view. The middle-aged Korean man in the dark charcoal-navy jacket and cross-body bag gently checks the antique leather-bound books lined up in the wooden crate on the weathered wooden stall table. His right fingers lightly brush the adjacent spine, then grip the taller, thick worn warm-brown calfskin leather-bound book sticking up from the center of the crate. Slowly and carefully, he pulls that single tall brown leather book straight upward out of the wooden crate, brings it gently down into both bare hands over the wooden table in front of the crate, and tilts it slightly in his palms to examine its aged leather cover and worn spine. Slow, deliberate, unhurried documentary pace. The remaining books in the crate, the small stack of two books, and the folded cream paper on the table stay fixed and consistent. Softly blurred market visitors walk slowly past in the background beneath the canvas canopies. Natural overcast morning daylight, subtle organic handheld camera breathing, shallow depth of field. No faces shown, no morphing objects, no readable text, no logos, no captions. Silent.
```

### S02 펼쳐 보기 — 꺼낸 고서를 열어 안쪽의 옛 지도를 확인하기 (S01 마지막 프레임에서 이어짐)

- **시작 파일**: `/Users/jatu/app/tjkim6/web-project/042/flow/find_v3/res/s02_start.jpg`

```text
S02: Duration 8 seconds. 16:9. Authentic handheld 35mm documentary footage at an early-morning outdoor antique flea market, seamlessly continuing the exact same over-the-shoulder shot from behind the collector's right shoulder. His head stays turned downward toward the book so his face never turns to the camera. Holding the thick worn brown calfskin leather-bound antique book in both bare hands over the wooden stall table, he smoothly turns it flat onto his open palms, carefully opens the aged leather cover, and turns gently to a spread near the middle of the book. The aged cream rag paper bends softly as the book opens flat in his hands, angled naturally so the open pages are visible over his shoulder: soft blurred old printed letterpress text on the left page and a quiet, finely engraved monochrome antique map plate showing coastlines and a peninsula in delicate ink lines on the right page. He leans slightly closer to study the open antique map with quiet absorption, his thumbs resting gently along the lower margins to hold the pages steady. Slow, natural, unhurried documentary pace. No pages are torn or removed; it stays one single intact antique book. The wooden crate of books and objects on the table stay fixed and consistent. Softly blurred market visitors stroll slowly past in the background beneath the canvas canopies. Steady overcast morning daylight, subtle organic handheld camera breathing, shallow depth of field. No frontal face, no readable text, no logos, no captions. Silent.
```
