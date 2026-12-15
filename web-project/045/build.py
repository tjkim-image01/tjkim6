"""세 편의 마크다운 원고와 사진으로 정적 열람판을 만든다."""
from html import escape
from pathlib import Path
import re

BASE = Path(__file__).resolve().parent
episodes = [
    dict(no='001', time='1909~1910년 · 서울', kind='자동차가 온 날', cover='art/gate.jpg',
         desc='전차라면 쇠길 밖으로만 비키면 됐다. 그런데 시커먼 안경을 쓴 사내가 둥근 테를 돌리자, 수레가 덕칠이 쪽으로 꺾였다.',
         item='〈르 프티 주르날〉 삽화 부록 80면', code='APKC241209232', image='print.jpg',
         caption='1909년 3월 7일 · 프랑스 신문 부록 80면',
         quote='한국의 한 도시에 처음 자동차가 들어왔을 때 일어난 소동.',
         cite='삽화 아래 프랑스어 설명을 옮긴 말',
         record='서울에서는 1899년부터 전차가 다녔다. 로버트 네프는 이 그림을 1909년 토머스 코언이 몰았던 미국 화이트사의 증기자동차와 연결한다. 이듬해 서울에 들어온 프랑스 차들이 고장 나 소 여러 마리가 끌고 갔다는 일화도 소개한다.',
         made='신문이 그린 장면을 서울 장터의 아침으로 옮겼다. 덕칠이, 생선 장수, 구체적인 대화와 두 해에 걸친 만남은 창작이다. 삽화는 당시 프랑스 신문이 그린 광경이다. 우리나라 최초의 자동차가 어느 차였는지는 기록마다 다르다.',
         sources=[('국립고궁박물관 · 같은 호의 삽화와 기사','https://www.gogung.go.kr/gogung/pgm/psgudMng/view.do?cl=&gubunCd=&menuNo=8000653&pageIndex=&pn=&psgudSn=365240&searchClCd=&searchCondition=&searchKeyword='),
                  ('우리역사넷 · 전차가 다니던 서울','https://contents.history.go.kr/front/km/view.do?levelId=km_004_0060_0010_0010'),
                  ('로버트 네프 · 서울의 증기자동차와 이듬해의 일화','https://www.koreatimes.co.kr/lifestyle/koreanheritage/20180405/the-first-steam-engine-car-in-joseon')]),
    dict(no='002', time='1912년 4월 · 북대서양', kind='타이타닉 실화', cover='art/mail.jpg',
         desc='아내가 아프다는 소식에 그윈은 배를 바꿔 탔다. 집에 며칠이라도 빨리 갈 수 있었다. 그 배의 이름은 타이타닉이었다.',
         item='J. Salmon 발행 타이타닉 엽서', code='APKC230615122A', image='back.jpg',
         caption='R.M.S. TITANIC · 엽서 뒷면',
         quote='대서양 한가운데서 빙산과 충돌하여 침몰. 1912년 4월 15일.',
         cite='왼쪽 위 인쇄 문구의 끝 두 줄을 옮긴 말',
         record='배 안 우체국과 다섯 직원, 그윈의 승선 변경과 가족 이야기는 아래 기록에 근거한다. 1912년 4월 22일자 지역 신문은 아내의 마지막 편지 내용을 전했다. 아들 윌리엄 서스턴은 1909년 4월 18일에 태어났다. 생존자들이 뉴욕에 도착한 날이 꼭 3년 뒤였다.',
         made='플로렌스가 주소를 고쳐 쓰는 모습, 분류실에서 봉투를 건네는 동작, 자루를 드는 세부 묘사는 재구성했다. TJ의 엽서는 사고 사실이 인쇄된 기념 엽서다. 그윈 가족이 주고받은 편지와는 별개다.',
         sources=[('스미스소니언 국립우편박물관 · 배에 실린 우편물','https://postalmuseum.si.edu/object/npm_1998.2017.2'),
                  ('국립우편박물관 · 타이타닉의 다섯 우편 직원','https://postalmuseum.si.edu/exhibition/fire-ice-hindenburg-and-titanic-exhibition-ice-the-titanic-disaster/titanic%E2%80%99s-mail-clerks'),
                  ('그윈 가족과 아들의 생년월일','https://www.encyclopedia-titanica.org/titanic-victim/william-logan-gwynn.html'),
                  ('그윈의 편지에 남은 아들의 애칭','https://www.encyclopedia-titanica.org/william-logan-gwinn-letters-to-florence-16687.html'),
                  ('애즈버리파크 이브닝 프레스 · 1912년 4월 22일','https://www.encyclopedia-titanica.org/mail-clerk-gwinn-died-at-his-post.html'),
                  ('영국 조사위원회 · 조지프 휘트의 증언 10910','https://www.titanicinquiry.org/BOTInq/BOTInq09Wheat01.php'),
                  ('영국 조사위원회 · 애니 로빈슨의 증언 13277','https://www.titanicinquiry.org/BOTInq/BOTInq11Robinson01.php'),
                  ('미국 국립문서기록관리청 · 4월 18일 뉴욕 도착','https://www.archives.gov/publications/prologue/2012/spring/titanic.html')]),
    dict(no='003', time='1938년 6월 · 신촌 이화여전', kind='두 통의 편지', cover='art/rehearsal.jpg',
         desc='아래층에서 학생들이 내일 시험 볼 곡을 연습한다. 위층에서 선생님은 미국에 있는 친구에게 시험 같은 건 왜 있는지 모르겠다고 쓴다.',
         item='메리 영의 타자 편지와 손편지', code='APKC260221109', image='exams.jpg',
         caption='6월 22일 · 로런스에게 보낸 손편지 뒷장',
         quote='내일부터 시험입니다. 학생들은 시험 보기를 싫어하고, 선생들은 시험 내기를 싫어하지요. 그렇다면 도대체 이런 게 왜 있을까요?',
         cite='“Our exams begin tomorrow.”로 시작하는 대목을 옮긴 말',
         record='소장 목록에는 1939년으로 적혔으나 두 편지 상단에서 각각 1938년 6월 20일과 22일을 읽을 수 있다. 타자 편지에서 귀향 계획, 연습실 위의 생활, 정원과 병 이야기를, 손편지에서 호칭 농담과 시험 이야기를 옮겼다. 우표가 붙은 봉투의 짝은 단정하지 않았다.',
         made='메리 영은 실제 이화여전의 음악 선교사였다. 학생이 같은 소절을 다섯 번 친 일과 시험 당일의 대화는 두 편지 사이를 상상해 쓴 장면이다. 편지에 적힌 4,300시간은 계산 방법을 따로 추정하지 않았다.',
         sources=[('이화여자대학교 · 신촌 캠퍼스와 음악관','https://www.ewha.ac.kr/ewha/intro/history-campus.do'),
                  ('한국학술지인용색인 · 이화여자전문학교 선교사 음악교사 연구','https://kci.go.kr/kciportal/landing/article.kci?arti_id=ART001832217')])
]
for e in episodes:
    title, e['body'] = (BASE / 'story' / e['no'] / 'story.md').read_text().strip().split('\n\n', 1)
    e['title'] = title.removeprefix('# ')


def shell(title, inside, no=''):
    root = '../../' if no else ''
    menu = ''.join(f'<a href="{root}story/{s["no"]}/index.html" aria-label="{s["no"]} {s["title"]}"'
                   + (' aria-current="page"' if no == s['no'] else '') + f'>{s["no"]}</a>' for s in episodes)
    return f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · TJ KIM 종이극장</title><meta name="robots" content="noindex"><link rel="icon" href="data:,">
<link rel="stylesheet" href="{root}theatre.css"><script defer src="{root}reader.js"></script></head>
<body class="e{no}"><header><a class="logo" href="{root}index.html">종이극장 <small>TJ KIM COLLECTION</small></a>
<nav aria-label="바로 읽기">{menu}</nav></header>{inside}
<footer><a href="{root}index.html">종이극장 · 전체 이야기</a><a href="#top">맨 위로 ↑</a></footer></body></html>'''


def card(e):
    return f'''<a class="episode e{e['no']}" href="story/{e['no']}/index.html">
<img src="story/{e['no']}/{e['cover']}" alt=""><div><span class="tag">{e['no']} &nbsp; / &nbsp; {e['kind']}</span>
<h2>{e['title']}</h2><p>{e['desc']}</p><b>이야기 읽기 &nbsp; →</b></div></a>'''


def frame(e):
    return f'''<figure class="stage"><div class="screen">
<img src="flow/res/start.jpg" alt="{e['title']} 만화 장면"><img class="real" src="flow/res/end.jpg" alt="{e['item']} 실물 사진 일부">
</div><figcaption><button class="play">전환 재생</button><label>만화<input type="range" min="0" max="100" value="0" aria-label="만화에서 소장품 사진으로 전환">실물</label></figcaption>
<small>{e['item']} · TJ KIM {e['code']}</small></figure>'''


def note(which):
    title,quote = {
        'morning':('6월 20일 · 아침 여섯 시',
                   '지금은 아침 여섯 시입니다. 한 주에 4,300시간에 달하는 연습이 오늘도 시작됐어요. 밤 아홉 시 십오 분까지 계속됩니다. 그 위에 사는 우리 귀에는 온갖 음악 소리가 뒤섞여 들려오지요.'),
        'winter':('6월 20일 · 편지를 맺기 직전',
                  '지난 12월 초에 디프테리아와 연쇄상구균 감염을 심하게 앓느라 오래 소식을 전하지 못했습니다. 하마터면 그 침묵이 더 길어질 뻔했어요. 신속한 치료와 정성 어린 간호, 기도 덕분에 살았습니다. 감사하게도 아주 잘 회복했습니다.')
    }[which]
    return f'''<figure class="excerpt"><a href="letter.jpg" target="_blank" rel="noopener"><img src="{which}.jpg" alt="{title} 원문"></a>
<figcaption><small>{title} · 타자 편지 발췌 번역</small><blockquote>{quote}</blockquote>
<a href="letter.jpg" target="_blank" rel="noopener">편지 전체 보기 ↗</a></figcaption></figure>'''


def object_view(e):
    media = {
        '001': '<a href="print.jpg" target="_blank" rel="noopener"><img src="print.jpg" alt="성문 아래 빨간 차를 피해 흩어지는 사람과 짐승들"></a>',
        '002': '<img src="back.jpg" alt="침몰 날짜와 비어 있는 주소 칸이 보이는 엽서 뒷면"><img hidden src="front.jpg" alt="타이타닉과 R.M.S.가 그려진 앞면">',
        '003': '<a href="exams.jpg" target="_blank" rel="noopener"><img src="exam-lines.jpg" alt="메리 영이 시험 이야기를 적은 손편지 원문"></a>'
    }[e['no']]
    controls = {
        '001': '<a href="print.jpg" target="_blank" rel="noopener">신문 전면 크게 보기 ↗</a>',
        '002': '<button aria-pressed="false">배 그림으로 돌리기</button><a href="back.jpg" target="_blank" rel="noopener">엽서 크게 보기 ↗</a>',
        '003': '<a href="lawrence.jpg" target="_blank" rel="noopener">손편지 앞장 ↗</a><a href="exams.jpg" target="_blank" rel="noopener">손편지 뒷장 ↗</a>'
    }[e['no']]
    return f'''<figure class="object"><div class="paper">{media}</div><figcaption>
<small>{e['caption']}</small><blockquote>{e['quote']}</blockquote><small>{e['cite']}</small></figcaption>
<div class="tools">{controls}</div></figure>'''


def sources(e):
    return ''.join(f'<a href="{escape(url)}" target="_blank" rel="noopener">{name} ↗</a>' for name,url in e['sources'])


def article(e, nxt):
    parts = []
    for block in e['body'].split('\n\n'):
        if block == '<!-- transition -->':
            parts.append(frame(e))
        elif block == '<!-- object -->':
            parts.append(object_view(e))
        elif block.startswith('<!-- note:'):
            parts.append(note(block[10:-4]))
        elif block.startswith('## '):
            parts.append('<h2>' + escape(block[3:]) + '</h2>')
        elif block.startswith('!['):
            alt, src = re.fullmatch(r'!\[(.+?)\]\((.+?)\)', block).groups()
            parts.append(f'<figure><img src="{src}" alt="{alt}"></figure>')
        else:
            parts.append(f'<p>{escape(block)}</p>')
    return f'''<main><article><div class="heading"><span class="tag">{e['no']} &nbsp; / &nbsp; {e['kind']}</span>
<h1>{e['title']}</h1><small>{e['time']} &nbsp; · &nbsp; 역사 이야기 · 장면 재구성</small></div>
<img class="cover" alt="{e['title']} 만화 표지" src="{e['cover']}">
<section class="prose">{''.join(parts)}</section>
<aside><span class="tag">이야기가 끝난 뒤</span><h2>{e['item']}</h2><small>TJ KIM &nbsp; {e['code']}</small>
<p><b>기록</b>　{e['record']}</p><p><b>상상</b>　{e['made']}</p>
<details class="sources"><summary>참고한 기록</summary>{sources(e)}</details>
<details><summary>장면 제작 노트</summary><p>그림은 AI로 제작한 만화 시안이다. 실물은 TJ 소장품 사진이다. Flow용 두 프레임을 준비했고, 이 페이지에서는 전환 속도와 구도를 시험할 수 있다.</p>
<div class="files"><a href="flow/res/start.jpg">시작 그림</a><a href="flow/res/end.jpg">마지막 사진</a><a href="flow/flow.md">Flow 연출안</a><a href="story.md">원고</a></div></details></aside>
</article><a class="next" href="../{nxt['no']}/index.html"><img src="../{nxt['no']}/{nxt['cover']}" alt=""><div><span class="tag">이어 읽기 &nbsp; {nxt['no']}</span><h2>{nxt['title']} →</h2></div></a></main>'''


home = '''<main class="home"><div class="intro"><h1>종이극장</h1>
<p>자동차를 처음 본 서울의 나무 장수부터<br>타이타닉의 우편 직원, 이화여전의 음악 선생님까지.</p></div>'''
home += ''.join(map(card, episodes)) + '''<details><summary>기획 의도와 제작 방식</summary>
<p>장터의 소동은 프랑스 신문의 삽화에, 배 안 우체국은 엽서의 R.M.S. 세 글자에, 선생님의 농담은 편지 뒷장에 남았습니다. 세 장면에서 만화가 실제 TJ 소장 사진으로 바뀝니다.</p>
<p>당시 기록을 바탕으로 인물의 하루를 재구성했습니다. 각 편 끝에 역사 기록과 상상한 부분을 구분했습니다. 만화는 AI 시안이며 전환은 Flow 제작 전 구도를 보는 웹 미리보기입니다.</p>
<a href="00.기획서.md">기획서 원문 ↗</a></details></main>'''
(BASE / 'index.html').write_text(shell('역사 단편 만화', home))
for i, e in enumerate(episodes):
    (BASE / 'story' / e['no'] / 'index.html').write_text(shell(e['title'], article(e, episodes[(i+1) % len(episodes)]), e['no']))
