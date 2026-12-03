/* 단지 리포트 화면 — 자료 = data/*.json(맥에서 받은 공공 자료), 계산 = calc.js(엔진 그대로) · 서버·외부로 보내는 코드 없음 */
(function () {
  'use strict';
  var BRAND = '단지 리포트';          // 꼬리말 이름
  var AGENT = '동부대림공인중개사사무소 대표 문선희';                     // 중개사 이름(비우면 안 보임)
  var BASE_DATE = '2027-03-31';       // 세금 계산 기준일 가정(양도일, 취득일, 증여일)
  var RATE = 4.98;                    // 주담대 금리 가정 = 한국은행 예금은행 주담대 신규취급액 가중평균 2026.10.
  var TAXDEF = {                      // 평형별 세금 가정(취득가, 취득일) — 없으면 아래 규칙
    'jukjeon-centreville:85': { acq: 3.6e8, acqDate: '2016-05-20' },
    'jukjeon-premierforet:84': { acq: 6.0e8, acqDate: '2024-11-29' }
  };
  var $ = function (s) { return document.querySelector(s); };
  var S = { list: null, d: null, id: null, py: null, fl: '', ask: null, cache: {} };

  /* ── 글자 모양 ── */
  function won(v) { return v == null || !isFinite(v) ? '—' : Math.round(v).toLocaleString('ko-KR') + '원'; }
  function eokW(v) { return v == null || !isFinite(v) ? '—' : (v / 1e8).toFixed(2) + '억'; }
  function eokM(man) { return man == null || !isFinite(man) ? '—' : (man / 1e4).toFixed(2) + '억'; }
  function manW(v) { return v == null ? '—' : Math.round(v / 1e4).toLocaleString('ko-KR') + '만원'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function med(a) { var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; }
  function dot(d) { return d ? d.replace(/-/g, '.') : ''; }
  function addDays(d, k) { var t = new Date(d + 'T00:00:00'); t.setDate(t.getDate() + k); return t.toISOString().slice(0, 10); }
  function yearsBetween(a, b) { var x = new Date(a), y = new Date(b); return Math.max(0, Math.floor((y - x) / (365.2425 * 864e5))); }
  function inBand(f) { if (!S.fl) return true; if (S.fl === 'lo') return f >= 1 && f <= 5; if (S.fl === 'mid') return f >= 6 && f <= 10; return f >= 11; }
  var FLN = { '': '전체 층', lo: '저층(1~5층)', mid: '중층(6~10층)', hi: '고층(11층 이상)' };

  /* ── 자료 ── */
  function load(name) { return fetch('data/' + encodeURIComponent(name), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(name + ' ' + r.status); return r.json(); }); }
  function pick(id) {
    S.id = id;
    var go = function (d) { S.d = d; S.py = (d.평형[0] || {}).key; S.fl = ''; $('#pFl').value = ''; chips(); render(); };
    if (S.cache[id]) go(S.cache[id]); else load(id + '.json').then(function (d) { S.cache[id] = d; go(d); }).catch(err);
  }
  function err(e) { $('#app').innerHTML = '<section class="card"><p class="warn">자료를 못 읽었어요 — ' + esc(e.message || e) + '</p></section>'; }
  function chips() {
    $('#pDanji').innerHTML = S.list.단지.map(function (x) { return '<button class="chip' + (x.id === S.id ? ' on' : '') + '" data-id="' + esc(x.id) + '">' + esc(x.표시이름) + '</button>'; }).join('');
    $('#pPy').innerHTML = (S.d ? S.d.평형 : []).map(function (p) { return '<button class="chip' + (p.key === S.py ? ' on' : '') + '" data-py="' + esc(p.key) + '">' + esc(p.이름) + '</button>'; }).join('');
  }

  /* ── 이 평형 숫자 모음 ── */
  function facts() {
    var d = S.d, py = S.py, P = d.평형.filter(function (p) { return p.key === py; })[0] || {};
    var all = d.매매.filter(function (t) { return t.py === py; });
    var ts = all.filter(function (t) { return inBand(t.f); });
    var last = d.매매.length ? d.매매[d.매매.length - 1].d : d.받은날;
    var y1from = addDays(d.받은날, -365);
    var y1 = ts.filter(function (t) { return t.d >= y1from; });
    var recent3 = ts.slice(-3), useAll = recent3.length < 3;
    if (useAll) recent3 = all.slice(-3);
    var basePrice = recent3.length ? med(recent3.map(function (t) { return t.p; })) * 1e4 : null;
    var years = Object.keys(d.공시).sort(), ly = years[years.length - 1];
    var gs = function (y) {
      var g = (d.공시[y] || {})[py]; if (!g) return null;
      if (!S.fl) return g.med;
      var v = []; Object.keys(g.fl).forEach(function (f) { if (inBand(+f)) v.push(g.fl[f]); });
      return v.length ? med(v) : g.med;
    };
    var rents = d.전세.filter(function (t) { return t.py === py; });
    var dep = rents.length ? med(rents.map(function (t) { return t.dep; })) * 1e4 : null;
    return { P: P, all: all, ts: ts, y1: y1, recent3: recent3, useAll: useAll, basePrice: basePrice, years: years, ly: ly, gs: gs, std: gs(ly), rents: rents, dep: dep, last: last,
      val: (d.시가추정 || {})[py] || null };
  }

  /* ── 그림(SVG) ── */
  function priceChart(ts, from, to) {
    var W = 400, H = 240, L = 46, R = 8, T = 12, B = 26;
    if (!ts.length) return '<p class="note">이 조건 거래 없음</p>';
    var t0 = new Date(from).getTime(), t1 = new Date(to).getTime();
    var ps = ts.map(function (t) { return t.p / 1e4; }), lo = Math.floor(Math.min.apply(null, ps) * 2) / 2 - 0.5, hi = Math.ceil(Math.max.apply(null, ps) * 2) / 2 + 0.5;
    var x = function (d) { return L + (new Date(d).getTime() - t0) / (t1 - t0) * (W - L - R); }, y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); };
    var g = '';
    for (var v = Math.ceil(lo); v <= hi; v += (hi - lo > 6 ? 2 : 1)) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#E2D8C6"/><text x="' + (L - 6) + '" y="' + (y(v) + 5) + '" text-anchor="end" font-size="18" fill="#6B6558">' + v + '억</text>';
    var Y0 = new Date(from).getFullYear(), Y1 = new Date(to).getFullYear();
    for (var yy = Y0 + 1; yy <= Y1; yy++) { var xx = x(yy + '-01-01'); g += '<line x1="' + xx + '" x2="' + xx + '" y1="' + T + '" y2="' + (H - B) + '" stroke="#EFE7D8"/><text x="' + xx + '" y="' + (H - 8) + '" text-anchor="middle" font-size="18" fill="#6B6558">' + yy + '</text>'; }
    // 분기 가운데값 선
    var q = {}; ts.forEach(function (t) { var k = t.d.slice(0, 4) + 'Q' + (Math.floor((+t.d.slice(5, 7) - 1) / 3) + 1); (q[k] = q[k] || []).push(t.p / 1e4); });
    var qs = Object.keys(q).sort().map(function (k) { var m = (+k.slice(5) - 1) * 3 + 2; return [k.slice(0, 4) + '-' + String(m).padStart(2, '0') + '-15', med(q[k])]; });
    var line = qs.map(function (p, i) { return (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1); }).join(' ');
    var dots = ts.map(function (t) { return '<circle cx="' + x(t.d).toFixed(1) + '" cy="' + y(t.p / 1e4).toFixed(1) + '" r="4" fill="' + (/직거래/.test(t.t || '') ? '#B4462F' : '#2F5B9A') + '" fill-opacity=".55"/>'; }).join('');
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="실거래 가격 흐름">' + g + dots + '<path d="' + line + '" fill="none" stroke="#1F2A44" stroke-width="2.5"/></svg>' +
      '<div class="legend"><span><i style="background:#2F5B9A"></i>거래 한 건</span><span><i style="background:#B4462F"></i>직거래</span><span><i style="background:#1F2A44"></i>분기 가운데값</span></div>';
  }
  function volChart(ts, from, to) {
    var W = 400, H = 140, L = 8, R = 8, T = 18, B = 24;
    var qk = [], y0 = +from.slice(0, 4), q0 = Math.floor((+from.slice(5, 7) - 1) / 3), y1 = +to.slice(0, 4), q1 = Math.floor((+to.slice(5, 7) - 1) / 3);
    for (var y = y0, q = q0; y < y1 || (y === y1 && q <= q1); q++) { if (q > 3) { q = 0; y++; if (y > y1) break; } qk.push(y + 'Q' + (q + 1)); }
    var c = {}; ts.forEach(function (t) { var k = t.d.slice(0, 4) + 'Q' + (Math.floor((+t.d.slice(5, 7) - 1) / 3) + 1); c[k] = (c[k] || 0) + 1; });
    var mx = Math.max(1, Math.max.apply(null, qk.map(function (k) { return c[k] || 0; })));
    var bw = (W - L - R) / qk.length, g = '';
    qk.forEach(function (k, i) {
      var v = c[k] || 0, h = v / mx * (H - T - B), xx = L + i * bw;
      g += '<rect x="' + (xx + 2) + '" y="' + (H - B - h) + '" width="' + Math.max(2, bw - 4) + '" height="' + h + '" fill="#33415F" rx="2"/>';
      if (v) g += '<text x="' + (xx + bw / 2) + '" y="' + (H - B - h - 3) + '" font-size="18" text-anchor="middle" fill="#1F2A44">' + v + '</text>';
      if (/Q1/.test(k)) g += '<text x="' + (xx + 2) + '" y="' + (H - 8) + '" font-size="18" fill="#6B6558">' + k.slice(0, 4) + '</text>';
    });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="분기별 거래량">' + g + '</svg>';
  }
  function barH(rows) { // [[이름, 값(원)], …]
    var W = 400, rh = 34, H = rows.length * rh + 6, L = 132, mx = Math.max.apply(null, rows.map(function (r) { return r[1] || 0; })) || 1, g = '';
    rows.forEach(function (r, i) { var w = (r[1] || 0) / mx * (W - L - 72); g += '<text x="0" y="' + (i * rh + 24) + '" font-size="18" fill="#1F2A44">' + esc(r[0]) + '</text><rect x="' + L + '" y="' + (i * rh + 6) + '" width="' + Math.max(1, w) + '" height="24" fill="' + (r[2] || '#33415F') + '" rx="3"/><text x="' + (L + w + 6) + '" y="' + (i * rh + 24) + '" font-size="18" fill="#1F2A44">' + eokW(r[1]) + '</text>'; });
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg>';
  }

  /* ── 입력칸 값 ── */
  var V = {};   // 칸 이름 → 값(억 또는 숫자)
  function defaults(F) {
    var key = S.id + ':' + S.py, td = TAXDEF[key], price = F.basePrice || 0;
    var acqDate = td ? td.acqDate : (S.d.준공 && S.d.준공 >= 2016 ? S.d.준공 + '-11-30' : '2016-05-20');
    var acq = td ? td.acq : Math.round(price * 0.6 / 1e6) * 1e6;
    return { sale: price, acq: acq, acqDate: acqDate, date: BASE_DATE, resY: yearsBetween(acqDate, BASE_DATE), adjAcq: false, exp: 1e7,
      debt: F.dep || 0, std: F.std || 0, age: 55, hold: yearsBetween(acqDate, BASE_DATE), other: 0,
      income: 8e7, own: 3e8, buyer: 'none', rate: RATE, td: !!td };
  }
  function inp(name, label, val, kind) {
    if (kind === 'eok') return '<div class="f"><span>' + label + '</span><span><input class="num" type="number" step="0.01" data-k="' + name + '" value="' + (val / 1e8).toFixed(2) + '"> 억</span></div>';
    if (kind === 'man') return '<div class="f"><span>' + label + '</span><span><input class="num" type="number" step="100" data-k="' + name + '" data-u="man" value="' + Math.round(val / 1e4) + '"> 만원</span></div>';
    if (kind === 'date') return '<div class="f"><span>' + label + '</span><input type="date" data-k="' + name + '" value="' + val + '"></div>';
    if (kind === 'chk') return '<div class="f"><span>' + label + '</span><input type="checkbox" data-k="' + name + '"' + (val ? ' checked' : '') + '></div>';
    if (kind && kind.sel) return '<div class="f"><span>' + label + '</span><select data-k="' + name + '">' + kind.sel.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === val ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>';
    return '<div class="f"><span>' + label + '</span><input class="num" type="number" step="' + (kind === 'pct' ? '0.01' : '1') + '" data-k="' + name + '" value="' + val + '"></div>';
  }
  function readInputs() {
    document.querySelectorAll('[data-k]').forEach(function (el) {
      var k = el.getAttribute('data-k');
      if (el.type === 'checkbox') V[k] = el.checked;
      else if (el.type === 'date' || el.tagName === 'SELECT') V[k] = el.value;
      else if (el.getAttribute('data-u') === 'man') V[k] = (+el.value || 0) * 1e4;
      else if (el.step === '0.01' && k !== 'rate') V[k] = Math.round((+el.value || 0) * 1e8);
      else V[k] = +el.value || 0;
    });
  }

  /* ── 화면 ── */
  function render() {
    var d = S.d, F = facts();
    V = defaults(F);
    $('#ttl').textContent = d.표시이름 + ' 단지 리포트';
    $('#sub').textContent = d.주소.replace(/^경기도 |^서울특별시 /, '') + (d.준공 ? ', ' + d.준공 + '년 준공' : '') + ' — ' + F.P.이름 + (S.fl ? ', ' + FLN[S.fl] : '');
    $('#dataDate').textContent = '자료 받은 날 ' + dot(d.받은날) + ' / 매매 ' + d.기간.매매 + ' 신고분, 전세 ' + d.기간.전세 + ' 신고분';
    var h = '';
    h += '<div id="printSum" class="print-only"></div>' + sumCard(F) + tradeCard(F) + priceCard(F) + valCard(F) + '<div id="calcCards"></div>' + askCard(F) + srcCard(F);
    $('#app').innerHTML = h;
    calcCards(F);
    bindAsk(F);
  }

  function sumCard(F) {
    var ts = F.ts, ps = ts.map(function (t) { return t.p; });
    var mx = ts.length ? ts.reduce(function (a, b) { return b.p > a.p ? b : a; }) : null, mn = ts.length ? ts.reduce(function (a, b) { return b.p < a.p ? b : a; }) : null;
    var small = F.y1.length < 10;
    var ratio = F.basePrice && F.std ? (F.basePrice / F.std) : null;
    return '<section class="card" id="s-sum"><h2>한눈에<small>' + esc(F.P.이름) + ', ' + FLN[S.fl] + '</small></h2>' +
      '<div class="kpis">' +
      '<div class="kpi"><span>최근 3건 가운데' + (F.useAll ? '(전체 층)' : '') + '</span><b>' + eokM(F.basePrice / 1e4) + '</b></div>' +
      '<div class="kpi"><span>3년 최고 / 최저</span><b>' + (mx ? eokM(mx.p) + ' / ' + eokM(mn.p) : '—') + '</b></div>' +
      '<div class="kpi"><span>' + F.ly + '년 공시가격</span><b>' + eokW(F.std) + '</b></div>' +
      '<div class="kpi"><span>시가 추정(참고)</span><b>' + (F.val && F.val.결론 ? eokM(F.val.결론.가운데) : '—') + '</b></div>' +
      '</div>' +
      '<p class="lead">- 최근 1년 거래 ' + F.y1.length + '건' + (small ? '<span class="tag">표본 적음</span>' : '') + (ratio ? ', 실거래 ÷ 공시가격 ' + ratio.toFixed(2) + '배' : '') + (F.dep && F.basePrice ? ', 전세가율 ' + Math.round(F.dep / F.basePrice * 100) + '%' : '') + '</p>' +
      '<p class="note">- 마지막 신고 거래 ' + dot(F.last) + ' / 신고 기한 30일 → 최근 한 달 거래는 덜 올라옴</p></section>';
  }

  function tradeCard(F) {
    var d = S.d, from = addDays(d.받은날, -365 * 3), to = d.받은날, ts = F.ts;
    var mx = ts.length ? ts.reduce(function (a, b) { return b.p > a.p ? b : a; }) : null, mn = ts.length ? ts.reduce(function (a, b) { return b.p < a.p ? b : a; }) : null;
    var rows = ts.slice().reverse().slice(0, 20).map(function (t) { return '<tr><td>' + dot(t.d) + '</td><td>' + t.f + '층</td><td>' + t.a + '㎡</td><td>' + eokM(t.p) + '</td><td class="l">' + esc((t.t || '').replace('거래', '')) + '</td></tr>'; }).join('');
    var byY = {}; ts.forEach(function (t) { (byY[t.d.slice(0, 4)] = byY[t.d.slice(0, 4)] || []).push(t.p); });
    var yr = Object.keys(byY).sort().map(function (y) { var a = byY[y]; return '<tr><td>' + y + '</td><td>' + a.length + '건</td><td>' + eokM(med(a)) + '</td><td>' + eokM(Math.max.apply(null, a)) + '</td><td>' + eokM(Math.min.apply(null, a)) + '</td></tr>'; }).join('');
    return '<section class="card" id="s-trade"><h2>1. 실거래<small>매매 3년, ' + esc(F.P.이름) + ', ' + FLN[S.fl] + '</small></h2>' +
      '<p class="lead">- 3년 ' + ts.length + '건' + (mx ? ', 최고 ' + eokM(mx.p) + '(' + dot(mx.d) + ' ' + mx.f + '층), 최저 ' + eokM(mn.p) + '(' + dot(mn.d) + ' ' + mn.f + '층)' : '') + (F.y1.length < 10 ? '<span class="tag">표본 적음 — 1년 ' + F.y1.length + '건</span>' : '') + '</p>' +
      priceChart(ts, from, to) +
      '<div class="tw"><table><tr><th>연도</th><th>건수</th><th>가운데값</th><th>최고</th><th>최저</th></tr>' + yr + '</table></div>' +
      '<h3 class="lead">분기별 거래량</h3>' + volChart(ts, from, to) +
      '<div class="long"><h3 class="lead">최근 거래 ' + Math.min(20, ts.length) + '건</h3><div class="tw"><table><tr><th>계약일</th><th>층</th><th>전용</th><th>금액</th><th>구분</th></tr>' + rows + '</table></div></div>' +
      '<p class="note">- 신고 기한 = 계약 후 30일 → 최근 한 달 거래는 아직 덜 올라옴<br>- 해제된 거래 뺌, 직거래 포함(특수관계 거래 가능성 → 시세 판단 때 주의)<br>- 1년 거래 10건 미만 = 「표본 적음」 → 한두 건이 가격을 흔듦</p></section>';
  }

  function priceCard(F) {
    var d = S.d, rows = F.years.map(function (y) {
      var g = F.gs(y), tr = F.all.filter(function (t) { return t.d.slice(0, 4) === y && inBand(t.f); }), m = tr.length ? med(tr.map(function (t) { return t.p; })) * 1e4 : null;
      var G = (d.공시[y] || {})[S.py];
      return '<tr><td>' + y + '년</td><td>' + eokW(g) + '</td><td>' + (G ? eokW(G.min) + ' ~ ' + eokW(G.max) : '—') + '</td><td>' + (m ? eokW(m) + ' (' + tr.length + '건)' : '—') + '</td><td>' + (m && g ? (m / g).toFixed(2) + '배 / ' + Math.round(g / m * 100) + '%' : '—') + '</td></tr>';
    }).join('');
    var chartRows = F.years.map(function (y) { return [y + '년 공시', F.gs(y), '#B09250']; });
    return '<section class="card" id="s-price"><h2>2. 공시가격<small>공동주택가격 흐름, 시세 대비</small></h2>' +
      '<p class="lead">- ' + F.ly + '년 ' + esc(F.P.이름) + ' 공시가격 가운데 ' + eokW(F.std) + (S.fl ? '(' + FLN[S.fl] + ')' : '') + '</p>' +
      barH(chartRows) +
      '<div class="tw"><table><tr><th>연도</th><th>공시 가운데</th><th>같은 평형 범위</th><th>그해 실거래 가운데</th><th>실거래÷공시 / 공시÷실거래</th></tr>' + rows + '</table></div>' +
      '<p class="note">- 공동주택가격 = 매년 1월 1일 기준, 4월 말 공시(국토교통부) → 재산세, 종부세, 증여 취득세 판정에 씀<br>- 동, 호마다 다름 → 정확한 값은 그 호 공시가격으로</p></section>';
  }

  function valCard(F) {
    var v = F.val;
    if (!v || !v.결론) return '<section class="card" id="s-val"><h2>3. 시가 추정<small>참고</small></h2><p class="note">- 이 평형 시가 추정 값 없음' + (v && v.오류 ? ' — ' + esc(v.오류) : '') + '</p></section>';
    var m = v.방법.map(function (x) { return '<tr><td class="l">' + esc(x.이름) + '</td><td>' + Math.round((x.비중 || 0) * 100) + '%</td><td>' + eokM(x.값) + '</td><td>' + (x.건수 || '—') + '</td></tr>'; }).join('');
    var basis = v.방법.filter(function (x) { return x.비중 > 0; }).map(function (x) { return x.근거.slice(0, 2).map(function (b) { return '- ' + esc(b); }).join('<br>'); }).join('<br>');
    return '<section class="card" id="s-val"><h2>3. 시가 추정<small>참고, 감정평가 아님</small></h2>' +
      '<p class="lead">- ' + eokM(v.결론.가운데) + ' (범위 ' + eokM(v.결론.낮음) + ' ~ ' + eokM(v.결론.높음) + ')</p>' +
      '<div class="tw"><table><tr><th>방법</th><th>비중</th><th>값</th><th>사례</th></tr>' + m + '</table></div>' +
      '<p class="note long">' + basis + '</p>' +
      (v.확인필요.length ? '<p class="note">- 확인 필요 : ' + v.확인필요.map(esc).join(' / ') + '</p>' : '') +
      '<p class="note">- 부동산 시가 추정 엔진(' + esc(v.판) + ') 결과, 전용 ' + v.면적 + '㎡ 기준 / 동, 향, 층, 수리 상태 보정 안 함</p></section>';
  }

  /* ── 계산 카드(입력에 따라 다시 그림) ── */
  function calcCards(F) {
    var box = document.getElementById('calcCards');
    box.innerHTML = loanCard(F) + sellCard(F) + cmpCard(F) + buyCard(F) + holdCard(F);
    box.querySelectorAll('[data-k]').forEach(function (el) { el.addEventListener('change', function () { readInputs(); refresh(F); }); });
    readInputs(); refresh(F);
  }
  var A = function (s) { return '<p class="assume">가정 : ' + s + '</p>'; };
  function loanCard(F) {
    return '<section class="card" id="s-loan"><h2>4. 대출 한도<small>LTV, 스트레스 DSR</small></h2>' +
      '<div class="form">' + inp('lprice', '집값', V.sale, 'eok') + inp('income', '연소득', V.income, 'man') + inp('own', '자기자금', V.own, 'eok') +
      inp('buyer', '사는 사람', V.buyer, { sel: [['none', '무주택'], ['first', '생애최초'], ['one', '1주택(처분 조건)']] }) + inp('rate', '금리(연 %)', V.rate, 'pct') + '</div>' +
      '<div id="o-loan"></div>' +
      A('30년 원리금균등, 혼합형(5년 고정), 은행, 기존 대출 없음, 금리 ' + RATE + '% = 한국은행 예금은행 주담대 신규취급액 가중평균(2026.10.), ' + (S.d.가정.규제지역 ? '규제지역' : '비규제지역') + (S.d.가정.수도권 ? ', 수도권' : '')) +
      '<p class="warn">확인 필요 — DSR 기준은 2018 금융위원회 자료 기준, 은행업감독규정 원문 미확인 / 은행 내규, 신용점수에 따라 실제 한도는 더 낮을 수 있음</p></section>';
  }
  function sellCard(F) {
    return '<section class="card" id="s-sell"><h2>5. 매도 — 양도소득세<small>지방소득세 포함</small></h2>' +
      '<div class="form">' + inp('sale', '파는 값', V.sale, 'eok') + inp('acq', '산 값', V.acq, 'eok') + inp('acqDate', '산 날', V.acqDate, 'date') + inp('date', '파는 날', V.date, 'date') +
      inp('resY', '거주 기간(년)', V.resY) + inp('adjAcq', '살 때 조정대상지역', V.adjAcq, 'chk') + '</div>' +
      '<div id="o-sell"></div>' +
      A('필요경비 1,000만원, 파는 날 현재 ' + (S.d.가정.조정대상지역 ? '조정대상지역' : '비조정지역') + ', 단독 명의' + (V.td ? '' : ', 산 값 = 파는 값의 60%, 산 날 = ' + dot(V.acqDate) + '(입력 없을 때 기본값)') + ', 파는 값 기본 = 최근 3건 가운데') +
      '</section>';
  }
  function cmpCard(F) {
    return '<section class="card" id="s-cmp"><h2>6. 팔기 vs 증여 vs 부담부증여<small>부모 → 성년 자녀 1명</small></h2>' +
      '<div class="form">' + inp('debt', '넘기는 전세보증금(채무)', V.debt, 'eok') + inp('std', '공시가격', V.std, 'eok') + '</div>' +
      '<div id="o-cmp"></div>' +
      A('증여일 = 파는 날, 집값 = 파는 값, 부모 산 값, 산 날, 거주 = 매도 칸 그대로, 자녀 무주택, 보증금 기본 = 최근 1년 같은 평형 전세 가운데' + (F.dep ? '(' + eokW(F.dep) + ', ' + F.rents.length + '건)' : '(전세 신고 없음 → 0)')) +
      '<p class="note">- 팔기 = 현금이 부모에게 / 증여 = 집이 자녀에게 → 목적이 다름<br>- 부담부증여 채무분 = 자녀 상환 능력 증명 전제, 토지거래허가 대상 여부 확인 필요</p></section>';
  }
  function buyCard(F) {
    return '<section class="card" id="s-buy"><h2>7. 매수 — 취득세<small>지방교육세, 농특세 포함</small></h2>' +
      '<div class="form">' + inp('bprice', '사는 값', V.sale, 'eok') + '</div><div id="o-buy"></div>' +
      A('취득일 = ' + dot(V.date) + ', 전용 ' + F.P.전용 + '㎡, ' + (S.d.가정.조정대상지역 ? '조정대상지역' : '비조정지역') + ', 일시적 2주택 = 기한 안 처분 전제') + '</section>';
  }
  function holdCard(F) {
    return '<section class="card" id="s-hold"><h2>8. 보유세 — 재산세 + 종부세<small>2026년분, 2027년 이후</small></h2>' +
      '<div class="form">' + inp('hstd', '이 집 공시가격', V.std, 'eok') + inp('other', '다른 주택 공시가격 합', V.other, 'eok') + inp('age', '나이(만)', V.age) + inp('hold', '보유 기간(년)', V.hold) + '</div>' +
      '<div id="o-hold"></div>' +
      A('단독 명의, 공시가격 연 3% 상승, 2027년 이후 = 현행법 / 2026 세제개편안(정부안, 국회 미통과) 두 값') + '</section>';
  }

  function refresh(F) {
    var C = DANJI_CALC, g = S.d.가정;
    // 대출
    try {
      var o = { price: V.lprice, income: V.income, own: V.own, cap: g.수도권, reg: g.규제지역, buyer: V.buyer, rate: V.rate };
      var L = C.loan(o), c = L.calc;
      var inc = [4e7, 6e7, 8e7, 1e8, 1.5e8].map(function (x) { var r = C.loan(Object.assign({}, o, { income: x })); return '<tr' + (x === V.income ? ' class="hi"' : '') + '><td>' + manW(x) + '</td><td>' + eokW(r.calc.dsrAmt) + '</td><td>' + eokW(r.calc.maxLoan) + '</td><td>' + eokW(r.max.price) + '</td></tr>'; }).join('');
      document.getElementById('o-loan').innerHTML = c.err ? '<p class="warn">' + esc(c.err.join(', ')) + '</p>' :
        '<p class="lead">- 최대 대출 ' + eokW(c.maxLoan) + '(막는 것 = ' + esc(c.bind) + '), 첫해 월 상환 ' + won(c.monthlyPay) + '</p>' +
        '<p class="lead">- 이 집 최대 대출 받으려면 연소득 ' + (L.need.err ? '—' : manW(L.need.income)) + ' 이상, 필요 현금 ' + (L.need.err ? '—' : eokW(L.need.cash)) + '</p>' +
        '<div class="tw"><table><tr><th>연소득</th><th>DSR 한도</th><th>최대 대출</th><th>자기자금으로 살 수 있는 최고 가격</th></tr>' + inc + '</table></div>' +
        '<p class="note">- LTV ' + Math.round(c.ltv * 100) + '%' + (c.cap ? ', 금액 상한 ' + eokW(c.cap) : '') + ', 스트레스 금리 ' + c.stressRate.toFixed(2) + '% 로 원리금 역산 → 두 한도 중 작은 값</p>';
    } catch (e) { document.getElementById('o-loan').innerHTML = '<p class="warn">계산 못 함 — ' + esc(e.message) + '</p>'; }
    // 매도
    var base = { sale: V.sale, acq: V.acq, acqDate: V.acqDate, saleDate: V.date, exp: 1e7, resY: V.resY, adjSale: g.조정대상지역, adjAcq: V.adjAcq };
    var sc = [['1주택', { count: 1 }], ['일시적 2주택', { count: 2, temp2: true }], ['2주택', { count: 2 }], ['3주택 이상', { count: 3 }]];
    var srows = sc.map(function (s) { var r = C.sell(Object.assign({}, base, s[1])); return '<tr><td>' + s[0] + '</td><td>' + (r.err ? '—' : r.exempt ? '비과세' : r.loss ? '양도차손' : won(r.total)) + '</td><td class="l">' + esc(r.err ? r.err.join(', ') : (r.exempt ? '' : r.rate)) + '</td></tr>'; }).join('');
    var one = C.sell(Object.assign({}, base, { count: 1 }));
    document.getElementById('o-sell').innerHTML = '<p class="lead">- 같은 ' + eokW(V.sale) + ' 매도라도 주택 수, 거주 여부로 세액이 갈림</p><div class="tw"><table><tr><th>보유 주택(판정)</th><th>양도세 + 지방소득세</th><th>세율</th></tr>' + srows + '</table></div>' +
      (one.checks && one.checks.length ? '<p class="note long">- 확인 필요 : ' + one.checks.slice(0, 3).map(esc).join(' / ') + '</p>' : '');
    // 비교
    var cm = C.compare({ value: V.sale, debt: V.debt, acq: V.acq, acqDate: V.acqDate, date: V.date, resY: V.resY, adj: g.조정대상지역, cap: g.수도권, adjAcq: V.adjAcq, std: V.std, area: F.P.전용, exp: 1e7 });
    var crow = function (lab, r) { return '<tr><td>' + lab + '</td><td>' + eokW(r.양도세) + '</td><td>' + eokW(r.증여세) + '</td><td>' + eokW(r.취득세) + '</td><td><b>' + eokW(r.합계) + '</b></td></tr>'; };
    var ct = '';
    [[1, '부모 1주택'], [2, '부모 2주택']].forEach(function (p) { ['팔기', '증여', '부담부증여'].forEach(function (k) { ct += crow(p[1] + ' ' + k, cm[p[0]][k]); }); });
    var bars = []; [[1, '1주택 '], [2, '2주택 ']].forEach(function (p) { ['팔기', '증여', '부담부증여'].forEach(function (k) { bars.push([p[1] + (k === '부담부증여' ? '부담부' : k), cm[p[0]][k].합계, k === '팔기' ? '#6B6558' : k === '증여' ? '#B09250' : '#1F2A44']); }); });
    document.getElementById('o-cmp').innerHTML = barH(bars) + '<div class="tw"><table><tr><th>방법</th><th>양도세(부모)</th><th>증여세(자녀)</th><th>취득세(자녀)</th><th>합계</th></tr>' + ct + '</table></div>' +
      '<p class="note">- 원 단위 : ' + ['팔기', '증여', '부담부증여'].map(function (k) { return '2주택 ' + k + ' ' + won(cm[2][k].합계); }).join(', ') + '</p>';
    // 매수
    var bp = V.bprice, bb = { price: bp, area: F.P.전용, date: V.date, adj: g.조정대상지역, cap: g.수도권 };
    var bc = [['무주택 → 1주택', {}], ['생애최초(감면)', { first: true }], ['일시적 2주택', { nH: 1, temp2: true }], ['1주택자 추가(2주택)', { nH: 1 }], ['2주택자 추가(3주택)', { nH: 2 }], ['법인', { corp: true }]];
    document.getElementById('o-buy').innerHTML = '<div class="tw"><table><tr><th>사는 사람</th><th>세율(합계)</th><th>취득세 합계</th></tr>' + bc.map(function (b) {
      var r = C.buy(Object.assign({}, bb, b[1])); return '<tr><td>' + b[0] + '</td><td>' + (r.err ? '—' : esc(r.rate)) + '</td><td>' + (r.err ? esc(r.err.join(', ')) : won(r.total)) + (r.red ? '<br><span class="note">' + esc(r.red.n) + ' ' + won(r.red.amt) + ' 감면</span>' : '') + '</td></tr>'; }).join('') + '</table></div>';
    // 보유
    var h1 = C.hold({ prices: [V.hstd], adj: g.조정대상지역, age: V.age, hold: V.hold });
    var h2 = V.other > 0 ? C.hold({ prices: [V.hstd, V.other], adj: g.조정대상지역, age: V.age, hold: V.hold }) : null;
    var hrow = function (lab, h) { if (h.err) return '<tr><td>' + lab + '</td><td colspan="4">' + esc(h.err.join(', ')) + '</td></tr>'; return '<tr><td>' + lab + '</td><td>' + won(h.y[2026].cur) + '<br><span class="note">종부세 ' + won(h.y[2026].curJ) + '</span></td><td>' + won(h.y[2027].cur) + '</td><td>' + won(h.y[2027].ref) + '</td><td>' + won(h.y[2028].ref) + '</td></tr>'; };
    document.getElementById('o-hold').innerHTML = '<div class="tw"><table><tr><th>보유</th><th>2026 보유세</th><th>2027 현행법</th><th>2027 개편안</th><th>2028 개편안</th></tr>' + hrow('이 집 1채(' + eokW(V.hstd) + ')', h1) + (h2 ? hrow('2채(합 ' + eokW(V.hstd + V.other) + ')', h2) : '') + '</table></div>' +
      '<p class="note">- 보유세 = 재산세 + 도시지역분 + 지방교육세 + 종부세 + 농특세 / 판정 : ' + esc(h1.judge || '') + '<br>- 2027년 이후 개편안 = 정부안(국회 미통과) → 현행법 값과 두 값으로 봄</p>';
    var pe = document.getElementById('printSum'); if (pe) pe.innerHTML = printSum(F);
  }

  /* ── PDF(인쇄)용 고객 요약 2장 — 화면 칸 값 그대로 다시 계산(엔진) ── */
  function printSum(F) {
    var C = DANJI_CALC, g = S.d.가정, d = S.d, ts = F.ts;
    var mx = ts.length ? ts.reduce(function (a, b) { return b.p > a.p ? b : a; }) : null, mn = ts.length ? ts.reduce(function (a, b) { return b.p < a.p ? b : a; }) : null;
    var byY = {}; ts.forEach(function (t) { (byY[t.d.slice(0, 4)] = byY[t.d.slice(0, 4)] || []).push(t.p); });
    var yr = Object.keys(byY).sort().map(function (y) { var a = byY[y]; return '<tr><td>' + y + '</td><td>' + a.length + '건</td><td>' + eokM(med(a)) + '</td><td>' + eokM(Math.max.apply(null, a)) + '</td><td>' + eokM(Math.min.apply(null, a)) + '</td><td>' + eokW(F.gs(y)) + '</td></tr>'; }).join('');
    var base = { sale: V.sale, acq: V.acq, acqDate: V.acqDate, saleDate: V.date, exp: 1e7, resY: V.resY, adjSale: g.조정대상지역, adjAcq: V.adjAcq };
    var sl = [['1주택', { count: 1 }], ['2주택', { count: 2 }], ['3주택 이상', { count: 3 }]].map(function (x) { var r = C.sell(Object.assign({}, base, x[1])); return '<tr><td>' + x[0] + '</td><td>' + (r.err ? '—' : r.exempt ? '비과세' : won(r.total)) + '</td></tr>'; }).join('');
    var bb = { price: V.bprice, area: F.P.전용, date: V.date, adj: g.조정대상지역, cap: g.수도권 };
    var by = [['무주택 → 1주택', {}], ['생애최초', { first: true }], ['1주택자 추가', { nH: 1 }]].map(function (x) { var r = C.buy(Object.assign({}, bb, x[1])); return '<tr><td>' + x[0] + '</td><td>' + (r.err ? '—' : won(r.total)) + '</td></tr>'; }).join('');
    var cm = C.compare({ value: V.sale, debt: V.debt, acq: V.acq, acqDate: V.acqDate, date: V.date, resY: V.resY, adj: g.조정대상지역, cap: g.수도권, adjAcq: V.adjAcq, std: V.std, area: F.P.전용, exp: 1e7 });
    var ct = ''; [[1, '1주택'], [2, '2주택']].forEach(function (p) { ['팔기', '증여', '부담부증여'].forEach(function (k) { var r = cm[p[0]][k]; ct += '<tr><td>' + p[1] + ' ' + k + '</td><td>' + eokW(r.양도세) + '</td><td>' + eokW(r.증여세) + '</td><td>' + eokW(r.취득세) + '</td><td><b>' + eokW(r.합계) + '</b></td></tr>'; }); });
    var h1 = C.hold({ prices: [V.hstd], adj: g.조정대상지역, age: V.age, hold: V.hold });
    var L = C.loan({ price: V.lprice, income: V.income, own: V.own, cap: g.수도권, reg: g.규제지역, buyer: V.buyer, rate: V.rate });
    var v = F.val && F.val.결론 ? F.val.결론 : null;
    var bn = { none: '무주택', first: '생애최초', one: '1주택' }[V.buyer] || '';
    return '<section class="card ps"><h2>' + esc(d.표시이름) + ' ' + esc(F.P.이름) + ' 단지 리포트<small>' + FLN[S.fl] + ', 자료 ' + dot(d.받은날) + '</small></h2>' +
      '<div class="kpis"><div class="kpi"><span>최근 3건 가운데</span><b>' + eokM(F.basePrice / 1e4) + '</b></div><div class="kpi"><span>3년 최고 / 최저</span><b>' + (mx ? eokM(mx.p) + ' / ' + eokM(mn.p) : '—') + '</b></div><div class="kpi"><span>' + F.ly + '년 공시가격</span><b>' + eokW(F.std) + '</b></div><div class="kpi"><span>시가 추정(참고)</span><b>' + (v ? eokM(v.가운데) : '—') + '</b></div></div>' +
      '<p class="note">- 최근 1년 거래 ' + F.y1.length + '건' + (F.y1.length < 10 ? '(표본 적음)' : '') + (F.dep && F.basePrice ? ', 전세가율 ' + Math.round(F.dep / F.basePrice * 100) + '%' : '') + (v ? ', 시가 추정 범위 ' + eokM(v.낮음) + ' ~ ' + eokM(v.높음) : '') + ' / 신고 기한 30일 → 최근 한 달 거래 덜 올라옴</p>' +
      '<h3 class="lead">실거래와 공시가격(연도별)</h3><table><tr><th>연도</th><th>건수</th><th>가운데</th><th>최고</th><th>최저</th><th>공시가격</th></tr>' + yr + '</table>' +
      '<h3 class="lead">대출 한도(' + bn + ', 연소득 ' + manW(V.income) + ', 집값 ' + eokW(V.lprice) + ')</h3><p class="note">- 최대 대출 ' + eokW(L.calc.maxLoan) + '(막는 것 = ' + esc(L.calc.bind || '') + '), 이 집 최대 대출 받으려면 연소득 ' + (L.need.err ? '—' : manW(L.need.income)) + ' 이상</p>' +
      '<div class="two"><div><h3 class="lead">매도 양도세(' + eokW(V.sale) + ')</h3><table><tr><th>주택 수</th><th>양도세 + 지방소득세</th></tr>' + sl + '</table></div>' +
      '<div><h3 class="lead">매수 취득세(' + eokW(V.bprice) + ')</h3><table><tr><th>사는 사람</th><th>취득세 합계</th></tr>' + by + '</table></div></div>' +
      '<h3 class="lead">팔기 vs 증여 vs 부담부증여(보증금 ' + eokW(V.debt) + ', 성년 자녀)</h3><table><tr><th>방법</th><th>양도세</th><th>증여세</th><th>취득세</th><th>합계</th></tr>' + ct + '</table>' +
      '<p class="note">- 보유세(1채, 2026년분) ' + (h1.err ? '—' : won(h1.y[2026].cur) + ', 2027년 현행법 ' + won(h1.y[2027].cur) + ' / 개편안 ' + won(h1.y[2027].ref)) + '</p>' +
      '<p class="assume">가정 : 세금 기준일 ' + dot(V.date) + ', 산 값 ' + eokW(V.acq) + '(' + dot(V.acqDate) + '), 거주 ' + V.resY + '년, 필요경비 1,000만원, ' + (g.조정대상지역 ? '조정대상지역' : '비조정지역') + ', 단독 명의 / 대출 금리 ' + V.rate + '%, 30년, 혼합형 5년 고정 / 보유세 2027년 이후 개편안 = 정부안(국회 미통과)<br>확인 필요 : DSR 기준 2018 금융위원회 자료 기준(은행업감독규정 원문 미확인)</p></section>';
  }

  /* ── 매물 호가(중개사 파일 · 브라우저 안에서만) ── */
  function askCard(F) {
    return '<section class="card" id="s-ask"><h2>9. 매물 호가<small>중개사 파일 넣기</small></h2>' +
      '<div class="drop no-print"><input type="file" id="askFile" accept=".csv,.xlsx,.txt"><br>엑셀(.xlsx) 또는 CSV — 칸 이름 : 단지, 평형(또는 전용), 층, 호가(억 또는 만원)<br>파일은 이 기기 브라우저 안에서만 읽음 → 어디로도 보내지 않음, 새로고침하면 사라짐 ' +
      '<button class="btn ghost" id="askTpl" type="button">빈 양식 받기(CSV)</button></div><div id="o-ask"></div></section>';
  }
  function bindAsk(F) {
    var fi = document.getElementById('askFile');
    if (fi) fi.addEventListener('change', function () { if (!fi.files[0]) return; SHEET_READ.file(fi.files[0]).then(function (rows) { S.ask = rows; showAsk(); }).catch(function (e) { document.getElementById('o-ask').innerHTML = '<p class="warn">못 읽음 — ' + esc(e.message) + '</p>'; }); });
    var tb = document.getElementById('askTpl');
    if (tb) tb.addEventListener('click', function () {
      var csv = '﻿단지,평형,층,호가(억),메모\n' + S.d.표시이름 + ',' + S.py + ',10,7.80,\n';
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = '매물양식.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
    if (S.ask) showAsk();
  }
  function parseMoney(s) {
    s = String(s || '').replace(/[,\s원]/g, ''); if (!s) return null;
    var m = /^([\d.]+)억([\d.]*)(만)?$/.exec(s); if (m) return +m[1] * 1e8 + (m[2] ? +m[2] * 1e4 : 0);
    var v = parseFloat(s); if (!isFinite(v)) return null;
    return v < 1000 ? v * 1e8 : v < 1e6 ? v * 1e4 : v;   // 7.8 = 억, 78000 = 만원, 780000000 = 원
  }
  function showAsk() {
    var rows = S.ask || [], F = facts(); if (!rows.length) return;
    var hd = rows[0].map(function (h) { return String(h).replace(/\s/g, ''); });
    var col = function (re) { for (var i = 0; i < hd.length; i++) if (re.test(hd[i])) return i; return -1; };
    var cD = col(/단지|아파트|이름/), cP = col(/평형|전용|면적|타입/), cF = col(/층/), cA = col(/호가|가격|금액|매매가/), cM = col(/메모|비고/);
    if (cA < 0) { document.getElementById('o-ask').innerHTML = '<p class="warn">「호가」 칸을 못 찾음 — 첫 줄에 칸 이름(단지, 평형, 층, 호가)을 넣어 주세요</p>'; return; }
    var nm = S.d.표시이름.replace(/\s/g, ''), nm2 = S.d.이름.replace(/\s/g, '');
    var list = rows.slice(1).map(function (r) {
      var dn = cD >= 0 ? String(r[cD] || '').replace(/\s/g, '') : '', p = cP >= 0 ? parseFloat(String(r[cP]).replace(/[^\d.]/g, '')) : null;
      return { dn: dn, p: p, f: cF >= 0 ? parseInt(String(r[cF]).replace(/[^\d]/g, ''), 10) || null : null, a: parseMoney(r[cA]), m: cM >= 0 ? r[cM] : '' };
    }).filter(function (x) { return x.a; });
    var mine = list.filter(function (x) { return (!x.dn || nm.indexOf(x.dn) >= 0 || x.dn.indexOf(nm) >= 0 || nm2.indexOf(x.dn) >= 0 || x.dn.indexOf(nm2) >= 0) && (!x.p || Math.abs(x.p - (+S.py)) <= 3 || Math.abs(x.p - F.P.전용) <= 3); });
    var bp = F.basePrice;
    var tr = mine.map(function (x) { return '<tr><td>' + (x.f ? x.f + '층' : '—') + '</td><td>' + eokW(x.a) + '</td><td>' + (bp ? ((x.a / bp - 1) * 100).toFixed(1) + '%' : '—') + '</td><td class="l">' + esc(x.m) + '</td></tr>'; }).join('');
    var am = mine.length ? med(mine.map(function (x) { return x.a; })) : null;
    document.getElementById('o-ask').innerHTML = '<p class="lead">- 이 평형 매물 ' + mine.length + '건' + (am ? ', 호가 가운데 ' + eokW(am) + (bp ? '(최근 실거래 가운데 대비 ' + ((am / bp - 1) * 100).toFixed(1) + '%)' : '') : '') + ' / 파일 전체 ' + list.length + '건</p>' +
      (mine.length ? '<div class="tw"><table><tr><th>층</th><th>호가</th><th>실거래 대비</th><th>메모</th></tr>' + tr + '</table></div>' : '<p class="note">- 이 단지, 평형에 맞는 줄 없음 → 단지, 평형 칸 확인</p>');
  }

  function srcCard(F) {
    var d = S.d;
    return '<section class="card" id="s-src"><h2>가정, 출처</h2>' +
      '<p class="note">■ 가정(기본값 — 위 칸에서 바꿀 수 있음)<br>- 세금 기준일 ' + dot(BASE_DATE) + ', 필요경비 1,000만원, 단독 명의, 성년 자녀 1명(무주택)<br>- 지역 : ' + (d.가정.조정대상지역 ? '조정대상지역' : '비조정지역') + ', ' + (d.가정.규제지역 ? '규제지역(LTV 40%)' : '비규제지역') + (d.가정.수도권 ? ', 수도권' : '') + '<br>- 보유세 : 공시가격 연 3% 상승, 2027년 이후 개편안 = 정부안(국회 미통과)<br>- 대출 : 금리 ' + RATE + '%, 30년 원리금균등, 혼합형 5년 고정, 은행</p>' +
      '<p class="note">■ 출처<br>- 국토교통부 아파트 매매, 전월세 실거래가(공공데이터포털) — 매매 ' + d.기간.매매 + ', 전세 ' + d.기간.전세 + ' 신고분, 단지 = 「' + esc(d.이름) + '」, ' + esc(d.주소) + '<br>- 국토교통부 공동주택가격(브이월드)<br>- 세금 = 주택 양도세, 취득세, 종부세, 재산세, 상속세, 증여세 계산 엔진(브라우저 안에서 계산) / 대출 = 대출 한도 엔진 / 시가 추정 = 부동산 시가 추정 엔진(맥에서 미리 계산)<br>- 네이버 부동산, KB시세 = 쓰지 않음</p></section>';
  }

  /* ── 시작 ── */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-id]'); if (b) { pick(b.getAttribute('data-id')); return; }
    var p = e.target.closest('[data-py]'); if (p) { S.py = p.getAttribute('data-py'); chips(); render(); }
  });
  $('#pFl').addEventListener('change', function () { S.fl = this.value; render(); });
  $('#bPdf').addEventListener('click', function () { window.print(); });
  $('#brand').textContent = BRAND;
  if (AGENT) $('#agentLine').textContent = '담당 중개사 : ' + AGENT;
  load('목록.json').then(function (L) {
    S.list = L;
    var q = /[?&]d=([^&]+)/.exec(location.search), id = q && L.단지.some(function (x) { return x.id === decodeURIComponent(q[1]); }) ? decodeURIComponent(q[1]) : (L.단지[0] || {}).id;
    if (!id) return err('단지 목록이 비어 있음');
    pick(id);
  }).catch(err);
})();
