#!/usr/bin/env python3
"""040 (회사 홈페이지 · 아이덴티티판) 에서 첫 화면만 바꾼 041 · 042 · 043 의 index.html 을 만든다.
   본문 · 스타일 · 동작은 040 것을 그대로 가져다 쓰고(../040/…), 첫 화면만 각 폴더의 hero.css · hero.js 가 맡는다.
   040 의 본문을 고친 뒤에는 다시 돌린다:  python3 tools/make_hero_variants.py
"""
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent / 'web-project'
SRC = (WEB / '040' / 'index.html').read_text(encoding='utf-8')

TEXT = '''  <div class="wrap hero__in">
    <p class="eyebrow eyebrow--brass">Since 1998 · Seoul</p>
    <p class="hero__en" lang="en" aria-hidden="true"><span class="ln"><span>Korea,</span></span><span class="ln"><span>on paper.</span></span></p>
    <h1 id="heT">세계에 흩어진 종이 속에서<br><em>한국</em>을 찾습니다.</h1>
%s
    <div class="hero__btns">
      <a class="btn btn--light" href="#path">걸어온 길 보기</a>
    </div>
  </div>'''
SUB = '    <p class="hero__sub">책에서 시작해 지도, 판화, 포스터, 전단까지.<br>한국의 역사가 담긴 자료를 찾아, 필요한 곳에 잇습니다.</p>'

PIECES = [  # 파일, 단계, 설명 (040 의 사진 설명과 같은 이름을 쓴다)
    ('duhalde', 0, '뒤 알드의 중국 지리서 (파리, 1735)'), ('hamel', 0, '『하멜 표류기』 프랑스어판 표제지 (파리, 1670)'),
    ('vaugondy', 1, '로베르 드 보공디 「일본 제국도」 (1778년판)'),
    ('laperouse', 2, '라페루즈 탐험 지도첩 (1797) — 제주도 · 울릉도(Dagelet)'),
    ('petitjournal', 3, '『르 프티 주르날』 화보 (1894)'), ('pavillon', 3, '『르 프티 주르날』 1900년 12월 16일 — 파리 만국박람회 한국관'), ('ukiyoe', 3, '일본 다색 목판화 (1894)'),
    ('leaflet-blue', 4, '한국전쟁 시기 전단'), ('leaflet-comic', 4, '한국전쟁 유엔군 전단 (1950년대)'), ('leaflet-order', 4, '한국전쟁 시기 전단'),
]
STEPS = ['책', '고지도', '독도 · 동해', '포스터 · 판화', '삐라']

HERO = {}
HERO['041'] = '''<section class="hero hero--col" aria-labelledby="heT">
  <div class="stage" id="stage" role="img" aria-label="책, 옛 지도, 울릉도 해도, 화보와 판화, 전쟁 전단. 소장품 사진 열 장이 수집해 온 순서대로 한 장씩 놓인다.">
%s
  </div>
''' % '\n'.join('    <figure class="pc pc--%s" data-step="%d"><img src="resources/cut/%s.webp" alt="" title="%s"></figure>' % (n, s, n, t) for n, s, t in PIECES) + (TEXT % (
    '    <ol class="steps" id="steps" aria-label="수집해 온 순서">\n' + '\n'.join('      <li data-step="%d">%s</li>' % (i, s) for i, s in enumerate(STEPS)) + '\n    </ol>\n'
    '    <p class="hero__sub">한국의 역사가 담긴 자료를 찾아, 필요한 곳에 잇습니다.</p>')) + '''
  <button type="button" class="hero__ctl" id="heroCtl" hidden>다시 보기</button>
  <p class="hero__cap">소장품 실물 사진 10점 · 사진을 오려 놓았을 뿐 그림은 손대지 않았습니다</p>
</section>
'''
VID = '''<section class="hero hero--vid" aria-labelledby="heT">
  <figure class="hero__fig">
    <video id="heroVid" muted playsinline preload="auto" poster="resources/hero-poster.jpg"%s aria-label="%s">
      <source src="resources/hero.mp4" type="video/mp4">
    </video>
  </figure>
''' + (TEXT % SUB) + '''
  <button type="button" class="hero__ctl" id="heroCtl" aria-pressed="true">영상 멈춤</button>
  <p class="hero__cap"><b class="ai">AI 영상</b> %s</p>
</section>
'''
# 042: 단추도 AI 표기도 없이 영상만 계속 반복한다 (2026-12-13 사용자 결정)
HERO['042'] = (VID % (' loop', '흰 장갑을 낀 손이 옛 책 사이에 접혀 있던 지도를 펼치고 손끝으로 해안선을 따라가는 장면', '')) \
    .replace('  <button type="button" class="hero__ctl" id="heroCtl" aria-pressed="true">영상 멈춤</button>\n', '') \
    .replace('  <p class="hero__cap"><b class="ai">AI 영상</b> </p>\n', '')
assert 'heroCtl' not in HERO['042'] and 'hero__cap' not in HERO['042']
HERO['043'] = VID % (' loop', '옛 지도 위로 빛이 천천히 지나가는 장면 (소장품 사진을 AI 로 움직인 영상)',
                     '소장품 사진(당빌 「조선왕국도」, 1737)을 AI 로 움직였습니다 · 움직이는 동안 <u>글자와 지형이 실물과 다르게 바뀝니다</u>')

NOTE = {
    '041': '기획안 041 샘플 — 040 과 본문은 같고 <b>첫 화면만 A안</b>: 소장품 실물 사진을 오려 코드로 움직임 (AI 없음)',
    '042': '기획안 042 샘플 — 040 과 본문은 같고 <b>첫 화면만 B안</b>: ChatGPT 로 만든 그림을 Flow 로 움직인 <b>AI 연출 영상</b>',
    '043': '기획안 043 샘플 — 040 과 본문은 같고 <b>첫 화면만 C안</b>: 소장품 실물 사진 한 장을 Flow 로 움직인 <b>AI 영상</b>',
}

for num in ('041', '042', '043'):
    s = SRC
    a, b = s.index('<!-- A1 첫 화면 -->'), s.index('<!-- A2 하는 일 -->')
    s = s[:a] + '<!-- A1 첫 화면 (%s) -->\n' % num + HERO[num] + '\n' + s[b:]
    n0 = s.index('<div class="note-bar">'); n1 = s.index('</div>', n0)
    s = s[:n0] + '<div class="note-bar">\n  ' + NOTE[num] + '\n  <a href="../../luncher/">← 기획안 목록</a>\n' + s[n1:]
    s = s.replace('(기획안 040 샘플)', '(기획안 %s 샘플)' % num)
    for attr in ('src', 'poster', 'href'):
        s = s.replace('%s="resources/' % attr, '%s="../040/resources/' % attr)
    s = s.replace('"../040/resources/cut/', '"resources/cut/').replace('"../040/resources/hero', '"resources/hero')
    s = s.replace('href="style.css">', 'href="../040/style.css">\n  <link rel="stylesheet" href="hero.css">')
    for js in ('vendor/gsap.min.js', 'vendor/ScrollTrigger.min.js', 'app.js', 'motion.js'):
        assert 'src="%s"' % js in s, js
        s = s.replace('src="%s"' % js, 'src="../040/%s"' % js)
    s = s.replace('<script src="../040/motion.js"></script>', '<script src="../040/motion.js"></script>\n<script src="hero.js"></script>')
    assert 'hero.js' in s and 'hero.css' in s
    (WEB / num / 'index.html').write_text(s, encoding='utf-8')
    print(num, len(s))
