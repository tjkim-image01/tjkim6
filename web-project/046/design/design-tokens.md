# Design Tokens · 수집인문학 아카데미 (046)

Stitch 프로젝트 `projects/5772103611625318666` · 디자인 시스템 `assets/1afe8e9a4b174b7f9061d1fc1f0bfecd`에서 확정한 토큰입니다.

## 색상 팔레트 (단일 포인트 · 쿨 갤러리 라이트)
- `--bg-canvas`: `#F7F9FB` (쿨 오프화이트 전체 바탕)
- `--bg-surface`: `#FFFFFF` (순백색 카드·네비게이션)
- `--bg-subtle`: `#EEF3F8` (보조 칩·인용 상자·검색창 배경)
- `--border-hairline`: `#E2E8F0` (1px 헤어라인 테두리)
- `--border-strong`: `#CBD5E1` (호버·구분선)
- `--ink-primary`: `#161C22` (본문·제목 기본 먹색)
- `--ink-secondary`: `#475569` (부제·설명)
- `--ink-muted`: `#64748B` (메타·시간표시)
- `--accent-navy`: `#13294B` (주 포인트 · 활성 버튼·활성 필터·게임 배너)
- `--accent-cobalt`: `#1E4D8C` (호버·강조 링크·재생 진행 바)
- `--accent-soft`: `#E8F0FB` (활성 씬 하이라이트·알약 배경)
- `--success-bg`: `#ECFDF5`, `--success-ink`: `#065F46`, `--success-border`: `#A7F3D0` (퀴즈·게임 정답 상태)
- `--danger-bg`: `#FEF2F2`, `--danger-ink`: `#991B1B`, `--danger-border`: `#FECACA` (오답 상태)

## 서체 및 가독성 (40~60대 최적화)
- 기본 폰트: `'Pretendard Variable', 'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', sans-serif`
- 디스플레이 제목: `clamp(1.75rem, 3vw, 2.5rem)` · 700 · line-height `1.28`
- 섹션 제목: `1.375rem` ~ `1.625rem` · 700
- 강의 읽기 본문: `17.5px` · line-height `1.8` · 단락 간격 `1.1rem` · 최대 너비 `65ch`
- 원문 인용(외국어·한자): 독립 블록, `16px` · font-weight `600` · `#13294B` 좌측 3px 포인트 선

## 형태 및 여백 (Shape Consistency Lock)
- 컨테이너 최대 너비: `1280px` (좌우 여백 데스크톱 `32px`, 모바일 `16px`)
- 카드 라운드: `12px` · 버튼/인풋 라운드: `8px` · 필터/배지 라운드: `9999px` (pill)
- 그림자: 기본 없음(1px 헤어라인으로 깊이 표현), 호버 시 `0 6px 20px rgba(19, 41, 75, 0.06)`
- 상단 내비게이션: 높이 `68px`, 단일 줄 고정 (`sticky top: 0`)
