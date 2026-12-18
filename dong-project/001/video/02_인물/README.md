# 02 인물 · 사장님 캐릭터

## 만들 것

- 사장님 정면 사진을 기준으로 얼굴 생김새가 유지되는 실사형 기준 이미지와 애니메이션 캐릭터 시트.
- 정면 상반신 기본 포즈, 눈 뜸·반쯤 감음·감음, 입 닫힘·작게 열림·크게 열림, 필요한 표정과 손동작.
- 머리카락, 눈, 입, 몸통을 분리한 원화 또는 투명 레이어와 위치 기준점. 얼굴의 윤곽과 안경 등 식별 특징은 프레임마다 고정한다.

## 입력과 완료 기준

정면의 선명한 사진과 원하는 복장·외모 기준이 필요하다. 생성한 가상 인물은 사장님의 실제 얼굴이 아니다. 기준 이미지와 시트를 검토해 닮은 정도와 화풍을 확정한 뒤 애니메이션에 사용한다. 파일 이름 예: `portrait-reference.png`, `character-front.png`, `mouth-open.png`, `eyes-closed.png`. 임시 이미지는 `concept-` 접두어를 사용한다.

## 임시 화면 시안

`concept-가상인물-고서점.png`는 내장 이미지 생성 도구로 만든 가상 인물·배경 일체형 그림이다. 사장님 얼굴을 참고하지 않았으며 분리 레이어나 립싱크 원화가 아니다. 생성 지시: 참고 영상 프레임의 따뜻한 역광과 선명한 손그림 애니메이션 톤을 참고하여, 유럽 고서점에서 정면을 보고 설명하는 가상의 한국인 중년 수집가를 16:9 화면의 오른쪽에 배치하고 왼쪽에 열린 고서와 책장을 그린다. 글자와 로고는 넣지 않는다.

## 사진 기반 정면 캐릭터 v1

`대표님-정면-캐릭터-v1.png`는 사이트 `web-project/021/index.html`에서 확인한 대표님 사진과 같은 인터뷰의 원본 `web-project/038/resources/real/대표사진/원본/C1_세로_4x5.jpg`, `C2_가로_손포함.jpg`를 얼굴 참고로 사용해 내장 이미지 생성 도구로 만든 단일 정면 상반신 이미지다. 참고 영상의 프레임은 화풍에만 참고했다. 사진의 연령감, 얼굴 윤곽, 머리, 체크 셔츠, 남색 재킷, 목에 건 안경을 유지하고 얼굴을 정면으로 돌렸다. 배경은 투명하다. 사진 출처가 표시된 사이트에는 공개 전 사용 허락이 필요하다고 적혀 있다. 생성 지시: 사진 속 성숙한 얼굴을 젊게 미화하지 않고 닮은 특징을 유지하면서 따뜻한 손그림 애니메이션 톤의 정면 설명 캐릭터 한 명을 투명 배경에 표현한다.

## 정면 캐릭터 v2 · 약한 만화화

`대표님-정면-캐릭터-v2-만화.png`는 v1을 내장 이미지 생성 도구로 편집한 한 장의 투명 배경 이미지다. 생성 지시: 인물의 닮은 정도와 연령감, 얼굴 윤곽과 정면 자세, 머리와 의상, 목에 건 안경을 유지하며 선과 음영을 부드러운 2D 애니메이션 느낌으로 약하게 단순화한다. 어려 보이게 만들거나 눈을 과장하지 않는다.

## 40대 만화 강사 v1

`강사-40대-만화-v1.png`는 사진에 얽매이지 않고 40대 느낌의 가상 강사로 새로 만든 단일 투명 이미지다. 내장 이미지 생성 도구에 기존 캐릭터는 머리와 인상의 느슨한 참고로, 고서점 그림은 화풍·따뜻한 조명의 참고로 전달했다. 정면 상반신, 차분한 표정과 입을 다문 기본 자세를 요청했다.

## 3D 애니메이션 톤 강사

`강사-3D애니-v1.png`는 기존 40대 만화 강사를 내장 이미지 생성 도구로 편집한 투명 배경 이미지다. 지시: 갈색 재킷과 머플러, 정면 자세를 유지하며 디즈니·픽사풍의 부드럽고 단순한 입체 애니메이션 캐릭터로 표현하고 과도한 재질 묘사를 줄인다.

`강사-30대-3D애니-v1.png`는 기존 3D 애니메이션 캐릭터를 내장 이미지 생성 도구로 편집했다. 지시: 성인 30대의 젊은 강사로 바꾸되 정면 자세, 표정, 의상과 간결한 입체 애니메이션 톤을 유지한다.

## 일본 애니메이션 강사

`강사-일본애니-닫은입.png`는 기존 30대 강사를 참고작의 2D 일본 애니메이션 톤으로 내장 이미지 생성 도구를 이용해 다시 그린 것이다. `강사-일본애니-살짝열린입.png`는 같은 이미지를 입만 살짝 열도록 편집한 셀이다. 지시: 정면 얼굴·의상·프레이밍·투명 배경을 유지하고 과장 없이 자연스럽게 말하는 아주 작은 입 열림만 만든다.

## 일본 애니메이션 대화입 v2

[강사-일본애니-대화입.png](강사-일본애니-대화입.png)는 원래 닫힌 얼굴에 새로 그린 입을 맞춘 투명 상반신이다. [입술 원화](강사-일본애니-대화입-원화.png)는 살짝 열린 입에서 코 아래와 턱을 포함한 영역을 확대해 내장 image_gen으로 편집했다. 합성할 때 입꼬리 두 곳을 기준으로 정렬하고 볼의 점과 코, 얼굴 외곽은 처음 그림을 썼다.

생성 지시 원문

> In-place anime animation cel edit of this cropped lower face. Keep the exact same 3:2 frame, close crop, nose, chin, cheek mole, position, warm peach skin tone, style and lighting. REDRAW ONLY the mouth for the next frame of a soft-spoken Japanese anime lecturer's speech. Keep both mouth corners fixed at the exact same positions. His lips part a bit more, approximately twice the current gap height at the center, still a slender tapered opening (gap about 16 percent of mouth width). Natural asymmetric gently curved top lip line, newly drawn lower lip just a little lower, a fine sliver of warm ivory upper teeth in the center and dark muted burgundy behind, soft salmon tongue shadow near the bottom. Leave a delicate highlight under the lower lip. Relaxed, speaking conversationally, no big smile or surprise, no round O, no heavy lip outlines, no lipstick or individual teeth. One image, no text, no panels. Keep the framing identical.
