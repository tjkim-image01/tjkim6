# 모션과 재생성

## 인사동 편

002에서 아래 명령을 실행한다. insa.wav가 있으면 첫 줄을 생략할 수 있다. 음성 재생성에는 Rubber Band와 FFmpeg가 필요하다.

    sh 05_모션/voice-insa.sh
    node 05_모션/render.mjs insa
    node 05_모션/render.mjs insa movie

film.js의 insadong()이 얼굴과 눈, 입을 합성한다. 손과 젊은 독자 원화는 불러오지 않는다. 900번째 프레임부터는 초상 그리기를 건너뛴다. 프레임 번호는 0부터 시작한다.

## 첫 번째 편

002 폴더에서 아래 명령을 실행한다. 차례대로 장면 사진과 영상을 같은 이름으로 다시 쓴다.

```sh
node 05_모션/render.mjs
node 05_모션/render.mjs movie
```

Node.js, FFmpeg, Playwright와 WebGL2를 지원하는 Chromium이 필요하다. 현재 Mac의 Playwright 모듈과 Chromium 실행 경로는 render.mjs에 있다. 다른 설치본은 PLAYWRIGHT_DIR와 CHROME_BIN 환경 변수로 지정할 수 있다. 글꼴은 AppleMyungjo와 Apple SD Gothic Neo를 사용한다.

## 움직임을 조절할 곳

- film.js의 host가 오른쪽 아래 초상이다. 열린 입과 감은 눈을 원화에서 잘라 가장자리를 부드럽게 한 뒤 겹친다. 입이 열리면 안쪽 그림도 함께 보인다. 발화 강도에 따라 열림을 바꾸며 발음별 모양은 구분하지 않는다.
- gestures의 시작과 끝은 초 단위다. 마지막 값 0은 펼친 손, 1은 검지다. 0.44초 동안 팔꿈치를 축으로 들어 올리고 되돌린다. 이와 별도로 강조 시점에 상체가 작게 움직인다.
- scenes에서 장면 전환을 조정한다. 소품은 빠르게 들어와 감속하고, 글은 읽는 동안 정지한다. 표지가 열릴 때는 서점과 책상에서 같은 책의 위치를 맞춘다.
- fold.js는 WebGL2로 실물 지도를 네 면으로 나누어 각도와 음영을 계산한다. 완전히 펼쳐지면 원본 지도에 붉은 선을 그린다.
- render.mjs는 음성 분석, Playwright 프레임 호출과 FFmpeg 인코딩을 담당한다. 각 프레임을 바로 전송해 중간 이미지가 디스크에 쌓이지 않는다.

## 참고한 제작 기록

- /Users/jatu/app/3dtest/project/002/src/render.mjs 및 film.js의 브라우저 프레임 렌더링과 그림 교체 방식
- /Users/jatu/app/tjsites/site001-bira/src/components/Chars.tsx와 pages/HomePage.tsx의 태진 캐릭터 포즈 전환
- 영상생성연습/ref/기법문서의 고해상도 원화 교대와 2.5D 멀티플레인 기록
- [HyperFrames 모션 가이드](https://github.com/heygen-com/hyperframes/blob/main/skills/hyperframes/references/motion.md)의 진입 감속과 동작 겹치기, [Remotion 전환 가이드](https://github.com/remotion-dev/skills/blob/main/skills/remotion-best-practices/remotion-markup/transitions.md)의 장면과 오버레이 타이밍 분리를 참고해 JavaScript로 구현했다.
