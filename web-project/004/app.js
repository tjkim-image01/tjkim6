/* TJKIM COLLECTION · Rental & Space — 기획안 004 샘플 스크립트
   데이터: ../assets/maps.js (window.TMECCA_MAPS · 영인본 16점), ../assets/items-sample.js (window.TJ_ITEMS · 글만),
           ../assets/items-photo.js (window.TJ_PHOTO_ITEMS · 드라이브 사진 있는 원본), ../assets/photo.js (window.TJPhoto)
   드라이브 사진은 권한 있는 브라우저에서만 보인다 → 실패하면 종이 카드 · 영인본으로 대신한다.
   네트워크 요청 없음. 요금·일정·사례는 모두 시안용 예시. */
(function () {
  "use strict";

  const MAPS = (window.TMECCA_MAPS || []).slice();
  const ITEMS = window.TJ_ITEMS || [];
  const PHOTO = window.TJ_PHOTO_ITEMS || [];
  const TJP = window.TJPhoto || { tag: () => "", src: () => "", demo: false, onMissing() {} };
  const REGIONS = (window.TMECCA_REGIONS || [{ key: "all", label: "전체" }]).concat([{ key: "print", label: "판화 · 포스터" }]);
  const IMG = "../assets/img/";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const man = (won) => { const v = Math.round(won / 1000) / 10; return (Number.isInteger(v) ? v : v.toFixed(1)) + "만원"; };

  /* ---------------------------------------------------------
     1. 작품 데이터에 등급 · 액자 · 분위기 붙이기 (시안용 배정)
     --------------------------------------------------------- */
  const GRADE = { 1: "B", 2: "C", 3: "B", 4: "C", 5: "B", 6: "A", 7: "B", 8: "B", 9: "A", 10: "B", 11: "B", 12: "C", 13: "B", 14: "A", 15: "C", 16: "A" };
  const MONTH_FEE = { A: 150000, B: 120000, C: 90000 };
  const DAY_FEE = { A: 50000, B: 40000, C: 30000 };
  const DECOR = [6, 8, 9, 11, 14, 15];
  const CALM = [2, 4, 5, 12];
  const MOOD = { 7: "한국해 표기", 5: "울릉도·우산도", 16: "서울 옛 지도", 10: "한반도 첫 등장", 6: "섬으로 그린 코리아" };
  const FRAMES = [
    { key: "S", short: 50, long: 70 },
    { key: "M", short: 60, long: 90 },
    { key: "L", short: 90, long: 110 }
  ];
  function dims(sizeStr) {
    const t = String(sizeStr || "").replace(/(\d),(\d)/g, "$1.$2");
    const m = t.match(/([\d.]+)\s*[x×]\s*([\d.]+)\s*cm/i) || t.match(/([\d.]+)\D+([\d.]+)/);
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : null;
  }
  function frameFor(sizeStr, portrait) {
    const n = dims(sizeStr) || [40, 50];
    const a = n[0], b = n[1];
    const s = Math.min(a, b) + 12, l = Math.max(a, b) + 12; // 매트 6cm씩
    const f = FRAMES.find((F) => s <= F.short && l <= F.long);
    if (!f) return { key: "XL", label: "맞춤 액자" };
    return { key: f.key, label: portrait ? `${f.short}×${f.long}cm` : `${f.long}×${f.short}cm` };
  }
  MAPS.forEach((m) => {
    m.portrait = m.h > m.w;
    m.grade = GRADE[m.id] || "B";
    m.frame = frameFor(m.size, m.portrait);
    m.decor = DECOR.includes(m.id);
    m.calm = CALM.includes(m.id) || m.color === "흑백";
    m.regionLabel = (REGIONS.find((r) => r.key === m.region) || {}).label || m.region;
    m.mood = MOOD[m.id] || (m.decor ? "장식적" : m.calm ? "차분한 톤" : "");
  });
  MAPS.forEach((m) => { m.key = "r" + m.id; m.kind = "replica"; });
  const byId = (id) => MAPS.find((m) => m.id === +id);

  /* 1-b. 드라이브 사진이 있는 원본 (지도 · 판화) 큐레이션 — 대여 후보 (시안) */
  const KOR = /cor[eé]a|coree|korea|조선|한국|seoul|서울|kau-li/i;
  const JPN = /japon|japan|iapon|giapon|일본|nippon|japonia/i;
  const ASIA = /chin|asie|asia|tartar|중국|아시아|inde\b|india|indes/i;
  function regionOf(i) {
    if (i.cat === "PRINT") return "print";
    const k = KOR.test(i.title), j = JPN.test(i.title);
    if (k && j) return "korea-japan";
    if (k) return "korea";
    if (j) return "japan";
    if (ASIA.test(i.title)) return "asia";
    return "world";
  }
  function cleanTitle(t) {
    return String(t)
      .replace(/^1988 Seoul Olympic Game: Art Poster: 1988 서울올림픽:\s*/i, "1988 서울올림픽 아트포스터 · ")
      .replace(/^Ukioe:\s*/i, "우키요에 · ")
      .replace(/^Paul Jacoulet:\s*/i, "폴 자쿨레 · ")
      .replace(/^Le Petit Journal[^:]*:\s*/i, "르 프티 주르날 · ")
      .replace(/\s+/g, " ").trim();
  }
  const pick = (arr, n) => (arr.length <= n ? arr : Array.from({ length: n }, (_, k) => arr[Math.floor((k * arr.length) / n)]));
  function dedupe(arr) {
    const seen = new Set();
    return arr.filter((i) => { const k = i.title.toLowerCase().replace(/[^a-z0-9가-힣]/g, "").slice(0, 80); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  const hangable = (i) => {
    if (!(i.cat === "MAP" || i.cat === "PRINT") || !i.img || !i.img.length) return false;
    if (/reproduction|영인|replica|facsimile|postcard|엽서|photo of|christmas card/i.test(i.title)) return false;
    if (/없고|만\s?있다|결손|손상|\bonly\b|missing|damaged|\(no original/i.test(i.title)) return false; // 내부 메모가 붙은 제목은 빼기
    const d = dims(i.size);
    if (!d) return false;
    const mx = Math.max(d[0], d[1]), mn = Math.min(d[0], d[1]);
    return mx >= 25 && mx <= 150 && mx / mn <= 2.8;
  };
  const POOL = dedupe(PHOTO.filter(hangable)).sort((a, b) => (a.yearNum || 9999) - (b.yearNum || 9999));
  const ORIG_SRC = [].concat(
    pick(POOL.filter((i) => i.cat === "MAP" && KOR.test(i.title) && i.yearNum >= 1550 && i.yearNum <= 1910), 16),
    pick(POOL.filter((i) => i.cat === "MAP" && !KOR.test(i.title) && i.yearNum >= 1550 && i.yearNum <= 1800), 10),
    pick(POOL.filter((i) => i.cat === "PRINT" && /jacoulet|자쿨레/i.test(i.title + i.maker)), 8),
    pick(POOL.filter((i) => i.cat === "PRINT" && /ukio|ukiyo|우키요/i.test(i.title)), 6),
    pick(POOL.filter((i) => i.cat === "PRINT" && /petit journal/i.test(i.title)), 4),
    pick(POOL.filter((i) => i.cat === "PRINT" && /olymp/i.test(i.title) && /poster/i.test(i.title)), 6)
  );
  const TIER_GRADE = { A: "C", B: "C", C: "B", D: "A" };
  const ORIGINALS = ORIG_SRC.map((i) => {
    const d = dims(i.size) || [40, 50];
    const portrait = d[1] > d[0];
    const region = regionOf(i);
    const jac = /jacoulet/i.test(i.title), oly = /olymp/i.test(i.title), uki = /ukio|ukiyo/i.test(i.title);
    return {
      key: "o" + i.no, kind: "original", no: i.no, cat: i.cat, pid: i.img[0], nimg: i.nimg || i.img.length,
      ko: cleanTitle(i.title), latin: i.title, maker: i.maker || "작자 미상", makerEn: (i.maker || "작자 미상").split(/[,(]/)[0].trim().slice(0, 40),
      year: i.yearNum || 0, yearLabel: String(i.year || "연도 미상").slice(0, 14), size: i.size, color: i.cond ? `상태 ${i.cond}` : "원본",
      desc: (i.desc || "").slice(0, 420) + ((i.desc || "").length > 420 ? "…" : ""),
      region, regionLabel: (REGIONS.find((r) => r.key === region) || {}).label || region,
      portrait, frame: frameFor(i.size, portrait), grade: TIER_GRADE[i.tier] || "A",
      decor: region === "world" || region === "asia" || jac || oly, calm: false,
      mood: jac ? "목판화" : oly ? "현대 미술" : uki ? "3폭 판화" : i.kor ? "한국 관련" : ""
    };
  });
  const CATALOG = MAPS.concat(ORIGINALS);
  const byKey = (k) => CATALOG.find((m) => m.key === String(k)) || byId(String(k).replace(/^r/, ""));

  /* ---------------------------------------------------------
     2. 추천 조건
     --------------------------------------------------------- */
  const PURPOSES = [
    { key: "office", label: "사무실 · 회의실" },
    { key: "cafe", label: "카페 · 식당" },
    { key: "hotel", label: "호텔 · 라운지" },
    { key: "clinic", label: "병원 · 클리닉" },
    { key: "film", label: "촬영 소품 (일 단위)" }
  ];
  const SIZES = [
    { key: "s", label: "작은 벽 · 2m 이하", short: "작은 벽(2m 이하)", min: 1, max: 2 },
    { key: "m", label: "중간 벽 · 2~4m", short: "중간 벽(2~4m)", min: 3, max: 4 },
    { key: "l", label: "큰 벽 · 로비 4m 이상", short: "큰 벽(4m 이상)", min: 5, max: 8 }
  ];
  const PERIODS_MONTH = [
    { key: "1m", label: "1개월 (단기)", n: 1, adj: 1.2 },
    { key: "3m", label: "3개월", n: 3, adj: 1 },
    { key: "6m", label: "6개월", n: 6, adj: 0.9 },
    { key: "12m", label: "12개월", n: 12, adj: 0.85 }
  ];
  const PERIODS_DAY = [
    { key: "1d", label: "1일", n: 1, adj: 1 },
    { key: "3d", label: "3일", n: 3, adj: 1 },
    { key: "7d", label: "1주", n: 7, adj: 0.85 }
  ];
  const REGION_W = {
    office: { korea: 3, "korea-japan": 3, asia: 1, japan: 1, world: 0 },
    cafe: { world: 3, asia: 2, japan: 2, "korea-japan": 1, korea: 0 },
    hotel: { world: 2, korea: 2, "korea-japan": 2, asia: 1, japan: 1 },
    clinic: { korea: 2, "korea-japan": 2, world: 1, asia: 1, japan: 1 },
    film: { korea: 3, "korea-japan": 2, asia: 1, japan: 1, world: 1 }
  };
  const NOTES = {
    office: "사무실 · 회의실에는 한국이 그려진 지도를 먼저 권합니다 — 손님과의 대화 소재가 됩니다. 원본은 습도 · 조명을 점검한 뒤 설치합니다.",
    cafe: "카페 · 식당은 햇빛과 습기 때문에 <b>영인본(복제본)</b>을 권합니다. 원본은 전시장에 두고, 걸린 작품의 QR 이름표로 이야기를 잇습니다.",
    hotel: "호텔 · 라운지는 장식성이 큰 세계지도와 서울 옛 지도를 섞어 거는 구성을 권합니다. 객실 복도는 영인본, 로비는 원본 상담 가능.",
    clinic: "병원 · 클리닉 대기실에는 차분한 흑백 · 단색 지도를 먼저 보여 드립니다. 위생 관리가 쉬운 아크릴 액자로 바꿀 수 있습니다.",
    film: "촬영 소품은 <b>일 단위 · 보증금 별도</b>입니다. 시대 고증이 필요하면 근대 포스터 · 삐라 · 옛 잡지도 함께 문의하세요."
  };

  const state = { purpose: "office", size: "m", period: "3m", region: "all", kind: "all", shown: 12 };
  const periods = () => (state.purpose === "film" ? PERIODS_DAY : PERIODS_MONTH);
  const periodObj = () => periods().find((p) => p.key === state.period) || periods()[0];

  function score(m) {
    const p = state.purpose, s = state.size;
    const PRINT_W = { office: 1, cafe: 2, hotel: 3, clinic: 2, film: 2 };
    let v = m.region === "print" ? PRINT_W[p] : (REGION_W[p] || {})[m.region] || 0;
    const orig = m.kind === "original";
    if (p === "cafe" && !orig) v += 2;          // 카페 · 식당은 영인본 권장
    if (p === "clinic" && !orig) v += 1;
    if ((p === "office" || p === "hotel") && orig) v += 1;
    if (p === "film" && orig) v += 2;           // 촬영은 시대 고증 원본
    if (m.frame.key === "XL") v -= 1;
    if (p === "cafe" && m.decor) v += 2;
    if (p === "hotel") { if (m.decor) v += 1; if (m.grade === "A") v += 1; if (m.id === 16) v += 1; }
    if (p === "office" && m.calm) v += 1;
    if (p === "clinic") { if (m.calm) v += 2; if (m.decor) v -= 1; }
    if (p === "film" && m.year >= 1850) v += 2;
    if (s === "s") { if (m.portrait) v += 1; if (m.frame.key === "L") v -= 2; }
    if (s === "l") { if (!m.portrait) v += 1; if (m.frame.key !== "S") v += 1; }
    return v;
  }
  function priceOf(m) {
    const per = periodObj();
    if (state.purpose === "film") {
      const d = DAY_FEE[m.grade];
      return { base: d, unit: "일", main: `일 ${man(d)}부터`, sub: per.n > 1 ? `${per.label} 약 ${man(d * per.n * per.adj)} · 보증금 별도` : "보증금 별도", monthly: 0, total: d * per.n * per.adj };
    }
    const f = MONTH_FEE[m.grade];
    const eff = f * per.adj;
    const sub = per.adj === 1 ? `${per.label} 기준 · 3개월마다 교체` : per.adj > 1 ? `단기 ${per.label} 월 ${man(eff)}` : `${per.label} 약정 시 월 ${man(eff)}`;
    return { base: f, unit: "월", main: `월 ${man(f)}부터`, sub, monthly: eff, total: eff * per.n };
  }

  /* ---------------------------------------------------------
     3. 선택 상자 채우기 · 동기화
     --------------------------------------------------------- */
  function fillSelects() {
    const sets = { purpose: PURPOSES, size: SIZES, period: periods() };
    if (!periods().some((p) => p.key === state.period)) state.period = state.purpose === "film" ? "3d" : "3m";
    $$("select[data-sync]").forEach((sel) => {
      const k = sel.dataset.sync;
      sel.innerHTML = sets[k].map((o) => `<option value="${o.key}">${esc(o.label)}</option>`).join("");
      sel.value = state[k];
    });
  }
  $$("select[data-sync]").forEach((sel) => {
    sel.addEventListener("change", () => {
      state[sel.dataset.sync] = sel.value;
      if (sel.dataset.sync === "purpose") fillSelects();
      else $$(`select[data-sync="${sel.dataset.sync}"]`).forEach((s) => (s.value = sel.value));
      state.shown = 12;
      renderArt();
    });
  });
  $("#searchBar").addEventListener("submit", (e) => {
    e.preventDefault();
    state.shown = 12;
    renderArt();
    $("#rental").scrollIntoView({ behavior: "smooth" });
    const sz = SIZES.find((s) => s.key === state.size);
    toast(`${labelOf(PURPOSES, state.purpose)} · ${sz.short} — 추천 ${sz.max}점을 골랐어요`);
  });
  const labelOf = (arr, k) => (arr.find((o) => o.key === k) || {}).label || k;

  /* region chips */
  $("#regionChips").innerHTML = REGIONS.map((r) => `<button type="button" class="chip${r.key === "all" ? " is-on" : ""}" data-region="${r.key}">${esc(r.label)}</button>`).join("");
  $("#regionChips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-region]");
    if (!b) return;
    state.region = b.dataset.region;
    state.shown = 12;
    $$(".chip", $("#regionChips")).forEach((c) => c.classList.toggle("is-on", c === b));
    renderArt();
  });
  $("#kindSeg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-kind]");
    if (!b) return;
    state.kind = b.dataset.kind;
    state.shown = 12;
    $$("#kindSeg button").forEach((c) => c.classList.toggle("is-on", c === b));
    renderArt();
  });
  $("#artMore").addEventListener("click", () => { state.shown += 12; renderArt(); });

  /* ---------------------------------------------------------
     4. 작품 격자
     --------------------------------------------------------- */
  function paperHTML(title, year, label = "원본") {
    return `<div class="paper-ph"><span>${esc(label)}</span><strong>${esc(title)}</strong><em>${esc(year)}</em><small>사진 준비 중</small></div>`;
  }
  const FAILED = new Set();
  function frameHTML(m, cls = "frame-black", w = 600) {
    if (m.pid && FAILED.has(m.pid)) {
      return `<figure class="frame ${cls} auto is-paper${m.portrait ? " is-portrait" : ""}"><div class="mat">${paperHTML(m.ko, m.yearLabel)}</div></figure>`;
    }
    if (m.pid) {
      return `<figure class="frame ${cls} auto${m.portrait ? " is-portrait" : ""}" data-ph="card" data-title="${esc(m.ko)}" data-year="${esc(m.yearLabel)}"><div class="mat">${TJP.tag(m.pid, { w, alt: m.ko + " (원본 사진)" })}</div></figure>`;
    }
    return `<figure class="frame ${cls}"><div class="mat"><img src="${IMG + m.file}" alt="${esc(m.ko)} (${esc(m.yearLabel)}) 영인본" loading="lazy"></div></figure>`;
  }
  const kindPill = (m) => (m.kind === "original" ? `<span class="pill pill-orig">원본</span>` : `<span class="pill pill-line" style="background:#fbf9f4">영인본</span>`);
  function renderArt() {
    const sz = SIZES.find((s) => s.key === state.size);
    const ranked = CATALOG.filter((m) => state.kind === "all" || m.kind === state.kind)
      .map((m, i) => ({ m, s: score(m), i }))
      .sort((a, b) => b.s - a.s || "ABC".indexOf(a.m.grade) - "ABC".indexOf(b.m.grade) || a.i - b.i);
    const top = ranked.slice(0, sz.max).map((r) => r.m.key);
    const all = ranked.filter((r) => state.region === "all" || r.m.region === state.region);
    const list = all.slice(0, state.shown);
    const more = all.length - list.length;
    $("#artMore").hidden = more <= 0;
    $("#artMore").textContent = `작품 더 보기 (+${Math.min(12, more)}) · ${list.length} / ${all.length}점`;
    $("#artCount").textContent = `대여 후보 ${CATALOG.length}점 — 원본 ${ORIGINALS.length} · 영인본 ${MAPS.length}`;

    // summary
    const per = periodObj();
    const topMaps = top.map(byKey);
    const sum = topMaps.reduce((a, m) => a + priceOf(m).total, 0);
    const monthly = topMaps.reduce((a, m) => a + priceOf(m).monthly, 0);
    const money = state.purpose === "film"
      ? `추천 ${sz.max}점 × ${per.label} 예시 합계 약 <b>${man(sum)}</b> (보증금 별도)`
      : `추천 ${sz.max}점 기준 예시 월 약 <b>${man(monthly)}</b> · ${per.label} 합계 약 ${man(sum)}`;
    $("#recoSummary").innerHTML =
      `<span class="rs-main">${esc(labelOf(PURPOSES, state.purpose))} · ${esc(sz.short)} → 추천 <b>${sz.min}~${sz.max}점</b></span>` +
      `<span>${money}</span><span class="pill pill-example">예시 요금</span>` +
      `<span class="rs-note">${NOTES[state.purpose]}</span>`;

    if (!list.length) {
      $("#artGrid").innerHTML = `<p class="empty">이 지역에는 지금 대여 가능한 작품이 없습니다. 다른 지역을 골라 보세요.</p>`;
      return;
    }
    $("#artGrid").innerHTML = list.map(({ m }) => {
      const rank = top.indexOf(m.key);
      const pr = priceOf(m);
      const inB = basket.has("art-" + m.key);
      return `<article class="art-card">
        <div class="art-badges">
          ${rank >= 0 ? `<span class="pill pill-green">추천 ${rank + 1}</span>` : ""}
          ${kindPill(m)}
        </div>
        <button type="button" class="art-media ${m.portrait ? "portrait" : ""}" data-detail="${m.key}" aria-label="${esc(m.ko)} 자세히 보기">
          ${frameHTML(m)}
        </button>
        <div class="art-body">
          <div class="art-tags"><span>${esc(m.regionLabel)}</span><span>${esc(m.yearLabel)}</span><span>등급 ${m.grade}</span>${m.mood ? `<span>${esc(m.mood)}</span>` : ""}</div>
          <h3 class="art-title">${esc(m.ko)}</h3>
          <p class="art-maker">${esc(m.makerEn)}${m.kind === "original" ? "" : ", " + esc(m.yearLabel)}</p>
          <div class="art-meta">
            <span>액자 ${m.frame.key} · ${m.frame.label}</span>
            <span class="art-price">${pr.main} <small>예시</small></span>
          </div>
          <p class="art-sub">${esc(pr.sub)}</p>
          <div class="art-actions">
            <button type="button" class="btn btn-ghost${inB ? " is-added" : ""}" data-add-art="${m.key}">${inB ? "담김 ✓" : "견적 담기"}</button>
            <button type="button" class="btn btn-outline" data-try="${m.key}">벽에 걸어 보기</button>
          </div>
        </div>
      </article>`;
    }).join("");
  }
  $("#artGrid").addEventListener("click", (e) => {
    const d = e.target.closest("[data-detail]");
    const a = e.target.closest("[data-add-art]");
    const t = e.target.closest("[data-try]");
    if (d) openArtModal(byKey(d.dataset.detail));
    if (a) toggleArt(byKey(a.dataset.addArt));
    if (t) { tryPick(t.dataset.try); $("#tryon").scrollIntoView({ behavior: "smooth" }); }
  });

  function artBasketItem(m) {
    const pr = priceOf(m);
    return {
      key: "art-" + m.key, type: m.kind === "original" ? "작품 · 원본" : "작품 · 영인본", art: true, title: m.ko, thumb: m.file, pid: m.pid,
      sub: `등급 ${m.grade} · 액자 ${m.frame.key} ${m.frame.label} · ${pr.main} (예시)`,
      monthly: state.purpose === "film" ? 0 : MONTH_FEE[m.grade],
      daily: state.purpose === "film" ? DAY_FEE[m.grade] : 0
    };
  }
  function toggleArt(m, forceAdd) {
    const k = "art-" + m.key;
    if (basket.has(k) && !forceAdd) { basket.remove(k); toast(`‘${m.ko}’를 바구니에서 뺐어요`); }
    else if (!basket.has(k)) { basket.add(artBasketItem(m)); toast(`‘${m.ko}’를 견적 바구니에 담았어요`, true); }
    else toast("이미 바구니에 있어요", true);
    renderArt();
  }

  function openArtModal(m) {
    const pr = priceOf(m);
    const inB = basket.has("art-" + m.key);
    const orig = m.kind === "original";
    openModal(`
      <div class="md-grid">
        <div class="md-media ${m.portrait ? "portrait" : ""}">${frameHTML(m, "frame-walnut", 1000)}</div>
        <div class="md-body">
          <div style="display:flex;gap:6px;flex-wrap:wrap">${orig ? `<span class="pill pill-orig">원본</span>` : `<span class="pill pill-line">영인본 · 복제본</span>`}<span class="pill">등급 ${m.grade}</span><span class="pill">${esc(m.regionLabel)}</span></div>
          <h3 id="modalTitle">${esc(m.ko)}</h3>
          ${orig ? (m.latin !== m.ko ? `<p class="md-latin">${esc(m.latin)}</p>` : "") : `<p class="md-latin">${esc(m.latin)}</p>`}
          <table class="md-table">
            ${orig ? `<tr><th>소장 번호</th><td>${esc(m.no)} · 사진 ${m.nimg}장</td></tr>` : ""}
            <tr><th>제작</th><td>${orig ? esc(m.maker) : `${esc(m.maker)} (${esc(m.makerEn)})`}, ${esc(m.yearLabel)}</td></tr>
            <tr><th>${orig ? "크기" : "원본 크기"}</th><td>${esc(m.size)} · ${esc(m.color)}</td></tr>
            <tr><th>대여 액자</th><td>${m.frame.key} 규격 ${m.frame.label} (매트 포함)</td></tr>
            <tr><th>예시 요금</th><td><b>${pr.main}</b> · ${esc(pr.sub)}</td></tr>
          </table>
          ${m.desc ? `<p class="md-desc">${esc(m.desc)}</p>` : ""}
          <p class="fine" style="margin-top:0">${orig
            ? "원본 종이 자료 — 직사광선 · 습기 없는 곳에만 설치합니다. 설명은 소장 목록 표기 그대로이며, 사진은 소장자 드라이브 사진입니다. 요금은 시안용 예시입니다."
            : "해설 출처: tmecca.com 게시 자료. 요금은 시안용 예시입니다."}</p>
          <div class="md-actions">
            <button type="button" class="btn btn-outline" data-md-try="${m.key}">벽에 걸어 보기</button>
            <button type="button" class="btn btn-green" data-md-add="${m.key}">${inB ? "바구니에 있음 ✓" : "견적 바구니에 담기"}</button>
          </div>
        </div>
      </div>`);
  }

  /* ---------------------------------------------------------
     5. 히어로 벽 작품 바꾸기
     --------------------------------------------------------- */
  $$(".hero-swap button").forEach((b) => b.addEventListener("click", () => {
    const m = byId(b.dataset.hero);
    $$(".hero-swap button").forEach((x) => x.classList.toggle("is-on", x === b));
    const img = $("#heroImg");
    img.style.opacity = 0;
    setTimeout(() => {
      img.src = IMG + m.file;
      img.alt = `${m.ko} (${m.yearLabel}) 영인본`;
      $("#heroFrame").classList.toggle("landscape", !m.portrait);
      $("#heroLabel").innerHTML = `<strong>${esc(m.ko)}</strong><span>${esc(m.makerEn)} · ${esc(m.yearLabel)}</span><em>영인본 · 액자 ${m.frame.key} ${m.frame.label}</em>`;
      img.style.opacity = 1;
    }, 220);
  }));
  $("#heroImg").style.transition = "opacity .25s";

  /* ---------------------------------------------------------
     6. 내 공간에 걸어 보기
     --------------------------------------------------------- */
  const stage = $("#tryStage"), piece = $("#tryPiece"), handle = $("#tryHandle"), size = $("#trySize");
  const tryState = { key: "r7", frame: "black" };
  const TRY_ORIG = pick(ORIGINALS.filter((m) => m.frame.key !== "XL"), 12);
  $("#tryThumbs").innerHTML = MAPS.map((m) => `<button type="button" data-pick="${m.key}" title="${esc(m.ko)}" aria-label="${esc(m.ko)} (영인본)"><img src="${IMG + m.file}" alt="" loading="lazy"></button>`).join("");
  $("#tryOrigThumbs").innerHTML = TRY_ORIG.map((m) => `<button type="button" data-pick="${m.key}" data-ph="thumb" title="${esc(m.ko)}" aria-label="${esc(m.ko)} (원본)">${TJP.tag(m.pid, { w: 160, alt: "" })}</button>`).join("");
  function updateOrigGroup() {
    const n = $$("#tryOrigThumbs button").length;
    $("#tryOrigNote").hidden = n > 0;
    $("#tryOrigThumbs").hidden = n === 0;
  }
  updateOrigGroup();
  $$("#tryThumbs, #tryOrigThumbs").forEach((g) => g.addEventListener("click", (e) => { const b = e.target.closest("[data-pick]"); if (b) tryPick(b.dataset.pick); }));
  const tryImg = $("#tryImg");
  tryImg.addEventListener("error", () => {
    const m = byKey(tryState.key);
    if (!m || !m.pid) return;
    if (!tryImg.dataset.tried) { tryImg.dataset.tried = "1"; tryImg.src = "https://lh3.googleusercontent.com/d/" + encodeURIComponent(m.pid) + "=w1000"; return; }
    const bad = $(`#tryOrigThumbs [data-pick="${m.key}"]`);
    if (bad) { bad.remove(); updateOrigGroup(); }
    toast("원본 사진을 불러오지 못해 영인본으로 바꿨어요");
    tryPick("r7");
  });
  function tryPick(key) {
    let m = byKey(key);
    if (m.pid && !$(`#tryOrigThumbs [data-pick="${m.key}"]`) && !TJP.demo) {
      // 그 원본 사진이 이미 실패했으면(또는 목록에 없으면) 영인본으로
      const ok = !document.querySelector(`img.is-missing[data-pid="${m.pid}"]`);
      if (!ok) { toast("원본 사진을 볼 수 없어 영인본으로 걸어 봅니다"); m = byKey("r7"); }
    }
    tryState.key = m.key;
    delete tryImg.dataset.tried;
    tryImg.src = m.pid ? TJP.src(m.pid, 1000) : IMG + m.file;
    tryImg.alt = m.ko;
    $$("#tryThumbs button, #tryOrigThumbs button").forEach((b) => b.classList.toggle("is-on", b.dataset.pick === m.key));
    $("#tryInfo").innerHTML = `<b>${esc(m.ko)}</b> · ${esc(m.yearLabel)} · ${m.kind === "original" ? "원본" : "영인본"}<br>실제 액자 ${m.frame.key} 규격 ${m.frame.label} · 등급 ${m.grade} · 월 ${man(MONTH_FEE[m.grade])}부터 <span class="pill pill-example">예시 요금</span>`;
    requestAnimationFrame(clampPiece);
  }
  $("#frameSeg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-frame]");
    if (!b) return;
    tryState.frame = b.dataset.frame;
    $$("#frameSeg button").forEach((x) => x.classList.toggle("is-on", x === b));
    const f = $(".frame", piece);
    f.className = "frame frame-" + b.dataset.frame + ($("#tryMat").checked ? "" : " no-mat");
  });
  $("#tryMat").addEventListener("change", (e) => { $(".frame", piece).classList.toggle("no-mat", !e.target.checked); requestAnimationFrame(clampPiece); });
  size.addEventListener("input", () => { piece.style.width = size.value + "%"; clampPiece(); });
  $("#tryReset").addEventListener("click", () => { piece.style.left = "38%"; piece.style.top = "16%"; piece.style.width = "24%"; size.value = 24; clampPiece(); });
  $("#tryFile").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) { toast("이미지 파일을 골라 주세요"); return; }
    const r = new FileReader();
    r.onload = () => {
      const p = $("#tryPhoto");
      p.src = r.result; p.hidden = false;
      $("#tryPlaceholder").hidden = true;
      toast("벽 사진을 불러왔어요 — 작품을 끌어다 놓아 보세요");
    };
    r.readAsDataURL(f);
  });
  $("#tryAdd").addEventListener("click", () => toggleArt(byKey(tryState.key), true));

  function clampPiece() {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    if (!sw) return;
    const pw = piece.offsetWidth, ph = piece.offsetHeight;
    let x = (parseFloat(piece.style.left) / 100) * sw, y = (parseFloat(piece.style.top) / 100) * sh;
    x = Math.min(Math.max(x, -pw * 0.3), sw - pw * 0.7);
    y = Math.min(Math.max(y, -ph * 0.3), sh - ph * 0.7);
    piece.style.left = (x / sw) * 100 + "%";
    piece.style.top = (y / sh) * 100 + "%";
  }
  let drag = null;
  piece.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const resize = e.target === handle;
    piece.setPointerCapture(e.pointerId);
    piece.classList.add("selected", resize ? "resizing" : "dragging");
    drag = { resize, sx: e.clientX, sy: e.clientY, x: piece.offsetLeft, y: piece.offsetTop, w: piece.offsetWidth };
  });
  piece.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (drag.resize) {
      const w = Math.min(Math.max(drag.w + Math.max(dx, dy * 0.8), sw * 0.08), sw * 0.9);
      piece.style.width = (w / sw) * 100 + "%";
      size.value = Math.round((w / sw) * 100);
    } else {
      piece.style.left = ((drag.x + dx) / sw) * 100 + "%";
      piece.style.top = ((drag.y + dy) / sh) * 100 + "%";
    }
    clampPiece();
  });
  const endDrag = () => { drag = null; piece.classList.remove("dragging", "resizing"); };
  piece.addEventListener("pointerup", endDrag);
  piece.addEventListener("pointercancel", endDrag);
  document.addEventListener("pointerdown", (e) => { if (!piece.contains(e.target)) piece.classList.remove("selected"); });
  window.addEventListener("resize", clampPiece);

  /* ---------------------------------------------------------
     7. 전시 패키지
     --------------------------------------------------------- */
  const txt = (i) => (i.title + " " + i.desc);
  const PACKAGES = [
    {
      id: "p1", title: "섬에서 반도로", sub: "서양 고지도 속 코레아", count: 20, kind: "옛 지도",
      src: "Maps 한국 관련 597점 중 1500~1800년대",
      cover: { type: "img", file: "06-orbis-terrarum.jpg" },
      unit: 0.75, rows: [1, 2],
      match: (i) => i.cat === "MAP" && /cor[eé]a|coree|korea|조선/i.test(i.title) && !/reproduction/i.test(i.title) && i.yearNum >= 1500 && i.yearNum < 1900,
      story: "코리아가 섬이었다가, 길쭉한 반도가 되었다가, 지금 모양이 되기까지 — 300년의 변화를 벽 하나에 차례로 겁니다."
    },
    {
      id: "p2", title: "동해, 이름의 역사", sub: "Sea of Korea · Mer de Corée", count: 15, kind: "옛 지도 · 지구본",
      src: "Sea of Korea / Mer de Corée 표기 지도, 동해 지구본",
      cover: { type: "img", file: "07-japan-korea-1794.jpg" },
      unit: 0.75, rows: [1, 2],
      match: (i) => /sea of cor|sea of korea|mer de cor|corean sea|동해|east sea|gulf of cor/i.test(txt(i)),
      story: "서양 지도들이 동해를 어떻게 불렀는지 — COREAN SEA, Mer de Corée 표기를 직접 확인하는 전시."
    },
    {
      id: "p3", title: "청일·러일전쟁, 판화로 본 조선", sub: "1894–1905 우키요에", count: 15, kind: "목판화",
      src: "1894~1905 우키요에",
      cover: { type: "triptych" },
      unit: 1.1, rows: [1],
      match: (i) => i.cat === "PRINT" && /ukio|ukiyo|우키요|청일|러일|일청|일로|sino-japanese|russo-japanese|japan-china war/i.test(txt(i)) && (i.yearNum >= 1890 && i.yearNum <= 1910 || /19 ?c/i.test(i.year)),
      story: "일본이 전쟁을 선전하려고 찍은 3폭 판화 속에 그려진 조선 — 같은 장면을 다르게 읽는 법을 함께 보여 줍니다."
    },
    {
      id: "p4", title: "1988 서울올림픽 아트포스터", sub: "박서보 · 시라가 가즈오 외", count: 12, kind: "포스터",
      src: "박서보 · 시라가 가즈오 등 공식 아트포스터",
      cover: { type: "rings" },
      unit: 0.8, rows: [1],
      match: (i) => /olymp|올림픽/i.test(i.title) && /1988|seoul|서울/i.test(i.title + i.year) && (i.cat === "PRINT" || !i.img),
      story: "올림픽을 위해 국내외 작가들이 만든 공식 아트포스터 — 기업 로비 · 체육 행사에 어울리는 현대 미술 전시."
    },
    {
      id: "p5", title: "하늘에서 뿌린 종이", sub: "한국전쟁 삐라", count: 20, kind: "삐라 · 전단",
      src: "Prints 의 1950~1953 삐라 (tjsites 삐라 상점과 연결)",
      cover: { type: "leaflets" },
      unit: 0.42, rows: [2],
      match: (i) => /삐라|leaflet|propaganda/i.test(i.title) && /korean war|한국전쟁|유엔|\bUN\b|195\d/i.test(i.title + " " + i.maker + " " + i.year),
      story: "전쟁 중 하늘에서 뿌려진 심리전 전단 — 작은 종이 한 장에 담긴 말과 그림을 2단으로 촘촘히 겁니다."
    },
    {
      id: "p6", title: "어린왕자 세계 여행", sub: "세계 각국 판본", count: 30, kind: "책 · 진열장",
      src: "세계 각국 어린왕자 판본 (Books)",
      cover: { type: "prince" },
      unit: 0, rows: [],
      match: (i) => /petit prince|어린왕자|little prince|소왕자|principito|kleine prinz/i.test(i.title),
      story: "같은 이야기, 서른 개의 언어 — 나라별 표지를 진열장에 펼쳐 놓는 도서관 · 학교용 전시."
    }
  ];
  PACKAGES.forEach((p) => {
    p.photos = dedupe(PHOTO.filter(p.match));
    const have = new Set(p.photos.map((i) => i.no));
    p.found = dedupe(ITEMS.filter(p.match).filter((i) => !have.has(i.no)));
  });

  function collageHTML(p) {
    const ph = p.photos.slice(0, 3);
    if (!ph.length) return "";
    return `<div class="collage n${ph.length}">${ph.map((i) => `<div class="cl-tile" data-ph="collage">${TJP.tag(i.img[0], { w: 520, alt: cleanTitle(i.title) })}</div>`).join("")}<span class="cover-note cl-note">소장품 사진</span></div>`;
  }
  function coverHTML(p) {
    return baseCoverHTML(p) + collageHTML(p);
  }
  function baseCoverHTML(p) {
    const c = p.cover;
    if (c.type === "img") {
      const m = MAPS.find((x) => x.file === c.file);
      return `<div class="cover-img">${frameHTML(m, "frame-walnut")}<span class="cover-note">대표 이미지 · 영인본</span></div>`;
    }
    if (c.type === "triptych") return `<div class="cover-triptych"><i></i><i></i><i></i><span class="cover-note">시안용 그래픽</span></div>`;
    if (c.type === "rings") return `<div class="cover-rings"><div class="poster"><span class="lines"></span></div><span class="cover-note">시안용 그래픽</span></div>`;
    if (c.type === "leaflets") return `<div class="cover-leaflets"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><span class="cover-note">시안용 그래픽</span></div>`;
    const stars = [[12, 18], [28, 8], [80, 12], [88, 40], [64, 22], [8, 52], [40, 30], [72, 60]].map(([x, y]) => `<span class="star" style="left:${x}%;top:${y}%"></span>`).join("");
    return `<div class="cover-prince">${stars}<span class="planet"></span><span class="figure"></span><span class="cover-note">시안용 그래픽</span></div>`;
  }
  function wallOf(p) {
    if (!p.rows.length) {
      const cases = Math.ceil(p.count / 5);
      const len = cases * 1.2 + (cases - 1) * 0.6;
      return { m: len, lines: [`진열장 ${cases}대 (1.2m, 5권씩) · 바닥 동선 약 ${len.toFixed(1)}m`, "해설 벽 패널 약 4m"] };
    }
    const gap = 0.4;
    const lines = p.rows.map((r) => {
      const per = Math.ceil(p.count / r);
      const len = per * p.unit + (per - 1) * gap;
      return { r, len };
    });
    return {
      m: Math.min(...lines.map((l) => l.len)),
      lines: lines.map((l) => `${l.r}단 걸기 약 ${l.len.toFixed(1)}m (액자 폭 ${p.unit}m + 간격 ${gap}m)`)
    };
  }
  $("#pkgGrid").innerHTML = PACKAGES.map((p) => `
    <button type="button" class="pkg-card" data-pkg="${p.id}" aria-label="${esc(p.title)} 자세히 보기">
      <div class="pkg-cover">${coverHTML(p)}</div>
      <div class="pkg-body">
        <div class="pkg-kicker"><span class="pill">${esc(p.kind)}</span><span>${esc(p.sub)}</span></div>
        <h3 class="pkg-title">${esc(p.title)}</h3>
        <p class="pkg-src">${esc(p.src)}</p>
        <div class="pkg-foot"><span class="pkg-count">${p.count}<small>점</small></span><span class="more">자세히 보기 →</span></div>
      </div>
    </button>`).join("");
  $("#pkgGrid").addEventListener("click", (e) => { const c = e.target.closest("[data-pkg]"); if (c) openPkgModal(c.dataset.pkg); });

  function openPkgModal(id) {
    const p = PACKAGES.find((x) => x.id === id);
    const w = wallOf(p);
    const panels = Math.ceil(p.count / 5) + 2;
    const found = p.found.slice(0, Math.max(0, 6 - Math.min(12, p.photos.length)));
    const grid = p.photos.slice(0, 12);
    const inB = basket.has("pkg-" + p.id);
    openModal(`
      <div class="md-grid">
        <div class="md-media pkg-media" style="padding:0">${coverHTML(p)}</div>
        <div class="md-body">
          <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="pill">${esc(p.kind)}</span><span class="pill pill-line">전시 패키지</span></div>
          <h3 id="modalTitle">${esc(p.title)}</h3>
          <p class="md-latin">${esc(p.sub)}</p>
          <p class="md-desc">${esc(p.story)}</p>
          <div class="md-stats">
            <div><b>${p.count}</b><span>작품 수</span></div>
            <div><b>${panels}</b><span>해설 패널</span></div>
            <div><b>${w.m.toFixed(0)}m</b><span>필요한 벽 길이 (추정)</span></div>
          </div>
          <div class="md-wall">
            <strong>필요한 벽 길이 추정</strong>
            <div class="wall-bar"><span style="width:${Math.min(100, (w.m / 25) * 100)}%"></span></div>
            ${w.lines.map((l) => `<div>${esc(l)}</div>`).join("")}
            <div class="art-sub">공간 도면을 보내 주시면 배치도를 그려 드립니다.</div>
          </div>
          <p class="md-sub">포함</p>
          <ul class="md-list"><li>해설 패널 ${panels}장</li><li>설치</li><li>철수</li><li>강연 1회</li><li>QR 해설 이름표</li><li>운송 · 전시 보험</li></ul>
          <p class="md-sub">근거 소장품 — ${esc(p.src)}</p>
          ${grid.length ? `<div class="md-photos">${grid.map((i) => `<figure class="mp-tile" data-ph="grid" data-title="${esc(cleanTitle(i.title))}" data-year="${esc(i.year)}"><div class="mp-img">${FAILED.has(i.img[0]) ? `<div class="mp-paper">${esc(cleanTitle(i.title))}</div>` : TJP.tag(i.img[0], { w: 360, alt: cleanTitle(i.title) })}</div><figcaption>${esc(cleanTitle(i.title).replace(/^1988 서울올림픽 아트포스터 · /, ""))} <small>${esc(i.year)}</small></figcaption></figure>`).join("")}</div>
            <p class="art-sub">사진이 있는 소장품 ${PHOTO.length.toLocaleString()}점에서 찾은 ${p.photos.length}점 중 ${grid.length}점 (목록 표기 그대로)</p>` : ""}
          ${found.length ? `<ul class="md-items">${found.map((i) => `<li>${esc(i.title)} <small>${esc(i.year)}</small></li>`).join("")}</ul>
            <p class="art-sub">사진 없는 목록 샘플에서 찾은 ${p.found.length}점 중 일부</p>` : ""}
          ${!grid.length && !found.length ? `<p class="art-sub">샘플 목록에는 아직 없음 — 전체 9,136점 목록에서 선별합니다.</p>` : ""}
          <p class="md-sub">대상</p>
          <p class="md-desc" style="margin:0">도서관 · 지자체 · 학교 · 기업 로비 · 축제 · 패키지별 견적 (운송 거리와 기간에 따라 달라짐)</p>
          <div class="md-actions">
            <label class="field"><span>전시 기간</span>
              <select id="pkgPeriod"><option>2주</option><option selected>1개월</option><option>2개월</option><option>3개월</option></select>
            </label>
            <button type="button" class="btn btn-green" data-md-pkg="${p.id}" style="align-self:flex-end">${inB ? "바구니에 있음 ✓" : "견적 바구니에 담기"}</button>
          </div>
        </div>
      </div>`);
  }

  /* ---------------------------------------------------------
     8. 전시 공간 달력 (기준일 2026-12-12, 시안)
     --------------------------------------------------------- */
  const TODAY = new Date(2026, 11, 12);
  const CAL_MONTHS = [[2026, 11], [2027, 0]];
  const BOOKED = { "2026-12": [13, 17, 19, 20, 24, 26, 31], "2027-1": [1, 2, 9, 16, 17, 23, 30] };
  const SLOTS = [{ key: "am", label: "오전", time: "10–13시" }, { key: "pm", label: "오후", time: "14–17시" }, { key: "ev", label: "저녁", time: "18–21시" }];
  const SPACE_USE = [{ key: "meet", label: "소모임", rate: 50000 }, { key: "class", label: "클래스 · 강연", rate: 50000 }, { key: "shoot", label: "촬영", rate: 90000 }];
  const DOW = ["일", "월", "화", "수", "목", "금", "토"];
  const cal = { idx: 0, date: null, slots: [], use: "meet", people: "~6명" };

  const slotTaken = (d, s) => (s === "pm" && d.getDate() % 4 === 0) || (s === "ev" && d.getDate() % 5 === 0) || (s === "am" && d.getDay() === 6);
  function dayStatus(d) {
    if (d < TODAY) return "closed";
    if (d.getDay() === 1) return "closed";
    const k = `${d.getFullYear()}-${d.getMonth() + 1}`;
    if ((BOOKED[k] || []).includes(d.getDate())) return "booked";
    return "ok";
  }
  function renderCal() {
    const [y, mo] = CAL_MONTHS[cal.idx];
    $("#calTitle").textContent = `${y}년 ${mo + 1}월`;
    $("#calPrev").disabled = cal.idx === 0;
    $("#calNext").disabled = cal.idx === CAL_MONTHS.length - 1;
    const first = new Date(y, mo, 1).getDay();
    const days = new Date(y, mo + 1, 0).getDate();
    let h = DOW.map((d, i) => `<span class="dow${i === 0 ? " sun" : ""}">${d}</span>`).join("");
    for (let i = 0; i < first; i++) h += "<span></span>";
    for (let d = 1; d <= days; d++) {
      const dt = new Date(y, mo, d);
      const st = dayStatus(dt);
      const sel = cal.date && +cal.date === +dt;
      const isToday = +dt === +TODAY;
      const lab = st === "booked" ? "마감" : st === "closed" ? (dt.getDay() === 1 && dt >= TODAY ? "휴관" : "지난 날") : "예약 가능";
      h += `<button type="button" class="${st === "booked" ? "is-booked" : st === "closed" ? "is-closed" : ""}${sel ? " is-sel" : ""}${isToday ? " is-today" : ""}" data-day="${d}" ${st !== "ok" ? "disabled" : ""} aria-label="${mo + 1}월 ${d}일 ${lab}" aria-pressed="${sel ? "true" : "false"}">${d}</button>`;
    }
    $("#calGrid").innerHTML = h;
  }
  $("#calPrev").addEventListener("click", () => { cal.idx = Math.max(0, cal.idx - 1); renderCal(); });
  $("#calNext").addEventListener("click", () => { cal.idx = Math.min(CAL_MONTHS.length - 1, cal.idx + 1); renderCal(); });
  $("#calGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-day]");
    if (!b || b.disabled) return;
    const [y, mo] = CAL_MONTHS[cal.idx];
    cal.date = new Date(y, mo, +b.dataset.day);
    cal.slots = SLOTS.filter((s) => !slotTaken(cal.date, s.key)).slice(0, 1).map((s) => s.key);
    renderCal(); renderBooking();
  });
  const fmtDate = (d) => `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`;
  function renderBooking() {
    const box = $("#bookingForm");
    if (!cal.date) { box.innerHTML = `<p class="hint">달력에서 빈 날짜를 골라 주세요<br><small>기준일 2026년 12월 12일 · 시안용 일정</small></p>`; return; }
    const use = SPACE_USE.find((u) => u.key === cal.use);
    const hours = cal.slots.length * 3;
    const sum = hours * use.rate;
    box.innerHTML = `
      <div class="slots">${SLOTS.map((s) => { const taken = slotTaken(cal.date, s.key); return `<button type="button" data-slot="${s.key}" class="${cal.slots.includes(s.key) ? "is-on" : ""}" ${taken ? "disabled" : ""}><b>${s.label}</b>${s.time}${taken ? " · 마감" : ""}</button>`; }).join("")}</div>
      <div class="bk-row">
        <label class="field"><span>용도</span><select id="bkUse">${SPACE_USE.map((u) => `<option value="${u.key}" ${u.key === cal.use ? "selected" : ""}>${u.label}</option>`).join("")}</select></label>
        <label class="field"><span>인원</span><select id="bkPeople">${["~6명", "7~12명", "13~20명"].map((p) => `<option ${p === cal.people ? "selected" : ""}>${p}</option>`).join("")}</select></label>
      </div>
      <div class="bk-summary">
        <strong>${fmtDate(cal.date)}</strong>
        ${cal.slots.length ? cal.slots.map((k) => { const s = SLOTS.find((x) => x.key === k); return `${s.label} ${s.time}`; }).join(" · ") : "시간대를 골라 주세요"}<br>
        서울 전시장 · ${use.label} · ${esc(cal.people)}
        <div class="sum"><span>예시 요금 (${hours}시간 × ${man(use.rate)})</span><span>${hours ? man(sum) : "—"}</span></div>
      </div>
      <button type="button" class="btn btn-green btn-block" id="bkAdd" ${cal.slots.length ? "" : "disabled style=\"opacity:.5\""}>대관 문의 바구니에 담기</button>`;
  }
  $("#bookingForm").addEventListener("click", (e) => {
    const s = e.target.closest("[data-slot]");
    if (s && !s.disabled) {
      const k = s.dataset.slot;
      cal.slots = cal.slots.includes(k) ? cal.slots.filter((x) => x !== k) : SLOTS.map((x) => x.key).filter((x) => x === k || cal.slots.includes(x));
      renderBooking();
    }
    if (e.target.id === "bkAdd") {
      const use = SPACE_USE.find((u) => u.key === cal.use);
      const d = cal.date;
      const key = `space-${d.getFullYear()}${d.getMonth() + 1}${d.getDate()}`;
      const slotsTxt = cal.slots.map((k) => SLOTS.find((x) => x.key === k).label).join("·");
      basket.remove(key);
      basket.add({ key, type: "공간", title: `전시 공간 대관 · ${fmtDate(d)}`, sub: `${slotsTxt} ${cal.slots.length * 3}시간 · ${use.label} · ${cal.people} · 예시 ${man(cal.slots.length * 3 * use.rate)}`, glyph: "S", fixed: cal.slots.length * 3 * use.rate });
      toast("대관 문의를 바구니에 담았어요", true);
    }
  });
  $("#bookingForm").addEventListener("change", (e) => {
    if (e.target.id === "bkUse") cal.use = e.target.value;
    if (e.target.id === "bkPeople") cal.people = e.target.value;
    renderBooking();
  });

  /* ---------------------------------------------------------
     9. 예시 시나리오 (가상의 사례)
     --------------------------------------------------------- */
  const CASES = [
    { kind: "카페 · 식당", title: "창가 맞은편 4m 벽에 장식 세계지도 3점", wall: "linear-gradient(180deg,#c9cfbf,#b7bfac)", floor: "#8e7558", maps: [15, 6, 11], period: 6, text: "햇빛이 드는 공간이라 영인본으로. 3개월마다 다른 대륙의 지도로 교체." },
    { kind: "사무실 · 회의실", title: "회의실 한쪽 벽에 조선왕국전도 한 쌍", wall: "linear-gradient(180deg,#3f5b50,#34503f)", floor: "#5b4a3a", maps: [1, 3], period: 12, text: "같은 지도의 다른 채색본을 나란히. 손님과 이야기를 여는 소재가 됩니다." },
    { kind: "호텔 · 라운지", title: "로비 라운지에 도성도와 프톨레마이오스", wall: "linear-gradient(180deg,#e4dccd,#d6ccb9)", floor: "#6f5843", maps: [16, 14], period: 6, text: "서울 옛 지도와 고대 세계지도를 마주 보게. QR 이름표로 투숙객에게 이야기 전달." },
    { kind: "촬영 소품", title: "1890년대 관청 세트에 옛 지도 2점", wall: "linear-gradient(180deg,#b9a98c,#a8977a)", floor: "#5e4c38", maps: [7, 2], days: 3, text: "시대 고증용 소품으로 3일 대여. 보증금 별도, 촬영 후 회수." }
  ];
  $("#caseGrid").innerHTML = CASES.map((c, i) => {
    const ms = c.maps.map(byId);
    let money;
    if (c.days) money = `${c.days}일 · 예시 약 ${man(ms.reduce((a, m) => a + DAY_FEE[m.grade], 0) * c.days)} (보증금 별도)`;
    else { const adj = c.period >= 12 ? 0.85 : c.period >= 6 ? 0.9 : 1; money = `${c.period}개월 · 예시 월 약 ${man(ms.reduce((a, m) => a + MONTH_FEE[m.grade], 0) * adj)}`; }
    const frames = ms.map((m) => `<figure class="frame ${i === 1 ? "frame-gold" : i === 2 ? "frame-walnut" : "frame-black"}" style="width:${m.portrait ? 22 : 34}%"><div class="mat"><img src="${IMG + m.file}" alt="" loading="lazy"></div></figure>`).join("");
    return `<article class="case-card">
      <div class="case-scene" style="background:${c.wall}">
        <span class="tag-scenario">예시 시나리오</span>
        ${frames}
        <span class="floorline" style="background:${c.floor}"></span>
      </div>
      <div class="case-body">
        <span class="case-kind">${esc(c.kind)}</span>
        <h3>${esc(c.title)}</h3>
        <p>${esc(c.text)}</p>
        <p class="case-meta">${money} · 가상의 예시</p>
      </div>
    </article>`;
  }).join("");

  /* ---------------------------------------------------------
     10. 견적 바구니
     --------------------------------------------------------- */
  const LS = "tjkim004-basket";
  const basket = {
    items: (() => { try { return JSON.parse(localStorage.getItem(LS)) || []; } catch (e) { return []; } })(),
    has(k) { return this.items.some((i) => i.key === k); },
    add(it) { if (!this.has(it.key)) this.items.push(it); this.save(); },
    remove(k) { this.items = this.items.filter((i) => i.key !== k); this.save(); },
    clear() { this.items = []; this.save(); },
    save() {
      try { localStorage.setItem(LS, JSON.stringify(this.items)); } catch (e) { /* file:// 등 */ }
      $$("[data-basket-count]").forEach((el) => { el.textContent = this.items.length; });
      const c = $(".basket-btn .basket-count");
      c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
      if (drawer.classList.contains("is-open") && step === 1) renderDrawer();
    }
  };
  const drawer = $("#drawer"), scrim = $("#scrim");
  let step = 1, lastFocus = null;
  function openDrawer() {
    lastFocus = document.activeElement;
    step = 1; renderDrawer();
    scrim.hidden = false; drawer.classList.add("is-open"); drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    setTimeout(() => $("[data-close-drawer]").focus(), 50);
  }
  function closeDrawer() {
    drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); scrim.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  }
  $$("[data-open-basket]").forEach((b) => b.addEventListener("click", openDrawer));
  $("[data-close-drawer]").addEventListener("click", closeDrawer);
  scrim.addEventListener("click", closeDrawer);

  const form = { name: "", org: "", phone: "", email: "", region: "서울", start: "2027-01-04", memo: "", agree: false };
  function renderDrawer() {
    $$("#drawerSteps li").forEach((li, i) => li.classList.toggle("is-on", i < step));
    const body = $("#drawerBody");
    if (step === 1) {
      const it = basket.items;
      if (!it.length) {
        body.innerHTML = `<div class="bk-empty"><p>바구니가 비어 있어요.</p><p>작품 · 전시 패키지 · 공간 대관을 담아 한 번에 견적을 받아 보세요.</p></div>
          <div class="drawer-foot"><a class="btn btn-outline" href="#rental" data-close-link>작품 고르러 가기</a></div>`;
        return;
      }
      const arts = it.filter((i) => i.art || i.type === "작품");
      const monthly = arts.reduce((a, i) => a + (i.monthly || 0), 0);
      const daily = arts.reduce((a, i) => a + (i.daily || 0), 0);
      const pk = it.filter((i) => i.type === "패키지").length;
      const sp = it.filter((i) => i.type === "공간").reduce((a, i) => a + (i.fixed || 0), 0);
      body.innerHTML = it.map((i) => `
        <div class="bk-item">
          <div class="bk-thumb" data-ph="bk" data-title="${esc(i.title)}">${i.thumb ? `<img src="${IMG + i.thumb}" alt="">` : i.pid ? TJP.tag(i.pid, { w: 120, alt: "" }) : esc(i.glyph || "P")}</div>
          <div><p>${esc(i.type)}</p><h4>${esc(i.title)}</h4><p>${esc(i.sub)}</p></div>
          <button type="button" class="bk-remove" data-remove="${esc(i.key)}">빼기</button>
        </div>`).join("") + `
        <div class="bk-total">
          ${arts.length ? `<div class="line"><span>작품 ${arts.length}점 ${monthly ? "월" : "일"} 합계 (예시)</span><b>${man(monthly || daily)}~</b></div>` : ""}
          ${pk ? `<div class="line"><span>전시 패키지 ${pk}건</span><b>패키지별 견적</b></div>` : ""}
          ${sp ? `<div class="line"><span>공간 대관 (예시)</span><b>${man(sp)}</b></div>` : ""}
          <p class="art-sub" style="margin-top:6px">모든 금액은 시안용 예시 요금입니다. 액자 · 설치 · 운송 포함 여부는 견적서에서 확정됩니다.</p>
        </div>
        <div class="drawer-foot">
          <button type="button" class="btn btn-outline" data-close-drawer2>계속 고르기</button>
          <button type="button" class="btn btn-green" data-next>견적 요청하기 →</button>
        </div>`;
    } else if (step === 2) {
      body.innerHTML = `
        <form id="quoteForm" novalidate style="display:flex;flex-direction:column;gap:12px">
          <p class="art-sub">담은 것 ${basket.items.length}건에 대한 견적을 요청합니다. <b>*</b> 표시는 꼭 적어 주세요.</p>
          <label class="field"><span>이름 *</span><input name="name" value="${esc(form.name)}" autocomplete="name" placeholder="홍길동"></label>
          <label class="field"><span>회사 · 기관</span><input name="org" value="${esc(form.org)}" autocomplete="organization" placeholder="(선택)"></label>
          <div class="bk-row">
            <label class="field"><span>연락처 *</span><input name="phone" value="${esc(form.phone)}" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000"></label>
            <label class="field"><span>이메일 *</span><input name="email" type="email" value="${esc(form.email)}" autocomplete="email" placeholder="name@example.com"></label>
          </div>
          <div class="bk-row">
            <label class="field"><span>설치 지역</span><select name="region">${["서울", "경기 · 인천", "그 밖의 지역"].map((r) => `<option ${r === form.region ? "selected" : ""}>${r}</option>`).join("")}</select></label>
            <label class="field"><span>희망 시작일</span><input name="start" type="date" value="${esc(form.start)}" min="2026-12-12"></label>
          </div>
          <label class="field"><span>공간 · 요청 메모</span><textarea name="memo" rows="3" placeholder="벽 크기, 햇빛, 원하는 분위기 등">${esc(form.memo)}</textarea></label>
          <label class="check"><input type="checkbox" name="agree" ${form.agree ? "checked" : ""}> 견적 안내를 위한 개인정보 수집에 동의합니다 *</label>
          <p class="err" id="formErr" style="color:#b0493a;font-size:13px" hidden></p>
          <div class="drawer-foot">
            <button type="button" class="btn btn-outline" data-prev>← 이전</button>
            <button type="submit" class="btn btn-green">견적 요청 보내기</button>
          </div>
          <p class="art-sub">시안 페이지 — 입력한 내용은 어디에도 전송되지 않습니다.</p>
        </form>`;
      const f = $("#quoteForm");
      f.addEventListener("input", () => readForm(f));
      f.addEventListener("submit", (e) => {
        e.preventDefault(); readForm(f);
        const errs = [];
        $$(".field", f).forEach((x) => x.classList.remove("invalid"));
        const bad = (n, msg) => { errs.push(msg); f.elements[n].closest(".field").classList.add("invalid"); };
        if (!form.name.trim()) bad("name", "이름");
        if ((form.phone.match(/\d/g) || []).length < 9) bad("phone", "연락처");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) bad("email", "이메일");
        if (!form.agree) errs.push("개인정보 동의");
        if (errs.length) { const er = $("#formErr"); er.hidden = false; er.textContent = `확인해 주세요: ${errs.join(", ")}`; return; }
        step = 3; renderDrawer();
      });
    } else {
      const no = `Q-20261212-${String(Math.floor(1000 + Math.random() * 9000))}`;
      body.innerHTML = `
        <div class="done">
          <div class="tick">✓</div>
          <h3>견적 요청이 접수되었습니다</h3>
          <span class="ticket">${no}</span>
          <p>${esc(form.name)}님, 담아 주신 ${basket.items.length}건을 살펴보고<br>영업일 2일 안에 ${esc(form.email)}로 추천 시안과 견적을 보내 드립니다.</p>
          <p class="art-sub">※ 시안 페이지라 실제로 전송되지 않았습니다.</p>
        </div>
        <div class="drawer-foot"><button type="button" class="btn btn-green" data-finish>바구니 비우고 닫기</button></div>`;
    }
  }
  function readForm(f) {
    ["name", "org", "phone", "email", "region", "start", "memo"].forEach((k) => (form[k] = f.elements[k].value));
    form.agree = f.elements.agree.checked;
  }
  $("#drawerBody").addEventListener("click", (e) => {
    const r = e.target.closest("[data-remove]");
    if (r) { basket.remove(r.dataset.remove); renderDrawer(); renderArt(); }
    if (e.target.closest("[data-next]")) { step = 2; renderDrawer(); }
    if (e.target.closest("[data-prev]")) { step = 1; renderDrawer(); }
    if (e.target.closest("[data-close-drawer2]") || e.target.closest("[data-close-link]")) closeDrawer();
    if (e.target.closest("[data-finish]")) { basket.clear(); renderArt(); closeDrawer(); toast("바구니를 비웠어요"); }
  });

  /* ---------------------------------------------------------
     11. 모달 · 토스트 · 메뉴
     --------------------------------------------------------- */
  const modal = $("#modal");
  let modalFocus = null;
  function openModal(html) {
    modalFocus = document.activeElement;
    $("#modalBody").innerHTML = html;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    $(".modal-box", modal).scrollTop = 0;
    setTimeout(() => $(".modal-close").focus(), 30);
  }
  function closeModal() {
    modal.hidden = true;
    if (!drawer.classList.contains("is-open")) document.body.style.overflow = "";
    if (modalFocus) modalFocus.focus();
  }
  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.closest("[data-close-modal]")) return closeModal();
    const add = e.target.closest("[data-md-add]");
    const tr = e.target.closest("[data-md-try]");
    const pk = e.target.closest("[data-md-pkg]");
    if (add) { const m = byKey(add.dataset.mdAdd); toggleArt(m, true); add.textContent = "바구니에 있음 ✓"; }
    if (tr) { closeModal(); tryPick(tr.dataset.mdTry); $("#tryon").scrollIntoView({ behavior: "smooth" }); }
    if (pk) {
      const p = PACKAGES.find((x) => x.id === pk.dataset.mdPkg);
      const per = $("#pkgPeriod").value;
      basket.remove("pkg-" + p.id);
      basket.add({ key: "pkg-" + p.id, type: "패키지", title: `${p.title} — ${p.sub}`, sub: `${p.count}점 · ${per} · 해설 패널·설치·철수·강연 1회 포함 · 패키지별 견적`, glyph: p.count });
      pk.textContent = "바구니에 있음 ✓";
      toast(`‘${p.title}’ 패키지를 담았어요`, true);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!modal.hidden) closeModal();
    else if (drawer.classList.contains("is-open")) closeDrawer();
    else if ($("#mainNav").classList.contains("is-open")) toggleMenu(false);
  });

  let toastT;
  function toast(msg, withLink) {
    const t = $("#toast");
    t.innerHTML = esc(msg) + (withLink ? `<button type="button" data-toast-open>바구니 보기</button>` : "");
    t.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("show"), 2600);
  }
  $("#toast").addEventListener("click", (e) => { if (e.target.closest("[data-toast-open]")) { $("#toast").classList.remove("show"); if (!modal.hidden) closeModal(); openDrawer(); } });

  function toggleMenu(open) {
    const nav = $("#mainNav"), btn = $("#menuBtn");
    const o = open == null ? !nav.classList.contains("is-open") : open;
    nav.classList.toggle("is-open", o);
    btn.setAttribute("aria-expanded", String(o));
  }
  $("#menuBtn").addEventListener("click", () => toggleMenu());
  $$("#mainNav a").forEach((a) => a.addEventListener("click", () => toggleMenu(false)));

  /* ---------------------------------------------------------
     12. 드라이브 사진이 안 뜰 때 (권한 없는 브라우저) — 자리별로 대신하기
     --------------------------------------------------------- */
  TJP.onMissing = (img) => {
    if (img.dataset.pid) FAILED.add(img.dataset.pid);
    const missing = FAILED.size;
    const host = img.closest("[data-ph]");
    if (!host) { img.remove(); return; }
    const kind = host.dataset.ph;
    if (kind === "card") {
      host.classList.add("is-paper");
      $(".mat", host).innerHTML = paperHTML(host.dataset.title, host.dataset.year);
    } else if (kind === "thumb") {
      const wasOn = host.classList.contains("is-on");
      host.remove(); updateOrigGroup();
      if (wasOn) tryPick("r7");
    } else if (kind === "collage") {
      const cl = host.parentElement;
      host.remove();
      if (cl && !cl.querySelector(".cl-tile")) cl.remove();
      else if (cl) cl.className = "collage n" + cl.querySelectorAll(".cl-tile").length;
    } else if (kind === "grid") {
      $(".mp-img", host).innerHTML = `<div class="mp-paper">${esc(host.dataset.title)}</div>`;
    } else if (kind === "bk") {
      host.textContent = "원";
    }
    const st = $("#photoState");
    if (st) { st.hidden = false; st.innerHTML = `원본 사진 ${missing}장을 이 브라우저에서 볼 수 없어 종이 카드로 대신했습니다 — 소장품 사진은 권한이 있는 계정(소장자 크롬)에서만 보입니다.`; }
  };
  if (TJP.demo) {
    const st = $("#photoState");
    st.hidden = false;
    st.innerHTML = `<b>사진 배치 점검 모드</b> (?photos=demo) — 원본 사진 자리에 영인본 지도를 돌려 넣었습니다. 사진 내용은 작품과 맞지 않습니다.`;
    document.body.classList.add("is-demo");
  }

  /* ---------------------------------------------------------
     시작
     --------------------------------------------------------- */
  fillSelects();
  basket.save();
  renderArt();
  tryPick("r7");
  renderCal();
  renderBooking();
})();
