


var CGT = (typeof CGT !== 'undefined' && CGT) ? CGT : require('./양도세_엔진.js').CGT;

var HTX = (function () {
  var R = {
    
    basic: CGT.htxTable(),
    
    basic21: [[12000000, 6, 0], [46000000, 15, 1080000], [88000000, 24, 5220000], [150000000, 35, 14900000],
              [300000000, 38, 19400000], [500000000, 40, 25400000], [1000000000, 42, 35400000], [Infinity, 45, 65400000]],
    
    basic18: [[12000000, 6, 0], [46000000, 15, 1080000], [88000000, 24, 5220000], [150000000, 35, 14900000],
              [300000000, 38, 19400000], [500000000, 40, 25400000], [Infinity, 42, 35400000]],
    
    basic17: [[12000000, 6, 0], [46000000, 15, 1080000], [88000000, 24, 5220000], [150000000, 35, 14900000], [500000000, 38, 19400000], [Infinity, 40, 29400000]],
    basic14: [[12000000, 6, 0], [46000000, 15, 1080000], [88000000, 24, 5220000], [150000000, 35, 14900000], [Infinity, 38, 19400000]],
    basic12: [[12000000, 6, 0], [46000000, 15, 1080000], [88000000, 24, 5220000], [300000000, 35, 14900000], [Infinity, 38, 23900000]],
    basic10: [[12000000, 6, 0], [46000000, 15, 1080000], [88000000, 24, 5220000], [Infinity, 35, 14900000]],
    basic09: [[12000000, 6, 0], [46000000, 16, 1200000], [88000000, 25, 5340000], [Infinity, 35, 14140000]],
    basic08: [[12000000, 8, 0], [46000000, 17, 1080000], [88000000, 26, 5220000], [Infinity, 35, 13140000]],
    basic05: [[10000000, 8, 0], [40000000, 17, 900000], [80000000, 26, 4500000], [Infinity, 35, 11700000]],   
    sp09From: '2009-03-16', sp09To: '2012-12-31', 
    old21: '2021-06-01',      
    heavy18: '2018-04-01',    
    hiPrice: 1200000000,      
    basicDed: CGT.R.basicDed, 
    efile: 20000,             
    graceEnd: '2026-05-09',   
    heavyFrom21: '2021-06-01' 
  };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function addY(s, n) { 
    var y = +s.slice(0, 4) + n, m = +s.slice(5, 7), d = +s.slice(8, 10);
    var last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return y + '-' + pad(m) + '-' + pad(Math.min(d, last));
  }
  function fullYears(a, b) { 
    if (!a || !b || b < a) return 0;
    var n = 0; while (addY(a, n + 1) <= b) n++; return n;
  }
  function span(a, b) { 
    var y = fullYears(a, b), base = addY(a, y), m = 0;
    while (true) { var nx = addMonth(base, m + 1); if (nx <= b) m++; else break; }
    return { y: y, m: m };
  }
  function addMonth(s, k) {
    var y = +s.slice(0, 4), m = +s.slice(5, 7) + k, d = +s.slice(8, 10);
    y += Math.floor((m - 1) / 12); m = ((m - 1) % 12) + 1;
    var last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return y + '-' + pad(m) + '-' + pad(Math.min(d, last));
  }
  function mulDiv(a, b, c) { 
    if (a <= 0 || b <= 0) return 0;
    return Number(BigInt(Math.round(a)) * BigInt(Math.round(b)) / BigInt(Math.round(c)));
  }
  
  function tableFor(saleDate) {
    if (!saleDate || saleDate >= '2023-01-01') return { t: R.basic, y: '2023년 이후' };
    if (saleDate >= '2021-01-01') return { t: R.basic21, y: '2021~2022년' };
    if (saleDate >= '2018-01-01') return { t: R.basic18, y: '2018~2020년', old: true };
    
    if (saleDate >= '2017-01-01') return { t: R.basic17, y: '2017년', old: true };
    if (saleDate >= '2014-01-01') return { t: R.basic14, y: '2014~2016년', old: true };
    if (saleDate >= '2012-01-01') return { t: R.basic12, y: '2012~2013년', old: true };
    if (saleDate >= '2010-01-01') return { t: R.basic10, y: '2010~2011년', old: true };
    if (saleDate >= '2009-01-01') return { t: R.basic09, y: '2009년', old: true };
    if (saleDate >= '2008-01-01') return { t: R.basic08, y: '2008년', old: true };
    return { t: R.basic05, y: saleDate >= '2005-01-01' ? '2005~2007년' : '2005~2007년(2004년 이전 미반영)', old: true };
  }
  function bracket(base, T) { T = T || R.basic; for (var i = 0; i < T.length; i++) if (base <= T[i][0]) return T[i]; }
  
  function taxOf(base, c, T) {
    if (base <= 0) return { nat: 0, loc: 0, pct: c.flat || bracket(0, T)[1] + (c.add || 0), ded: 0 };
    if (c.flat) return { nat: Math.floor(base * c.flat / 100), loc: Math.floor(base * c.flat / 1000), pct: c.flat, ded: 0 };
    var b = bracket(base, T), p = b[1] + (c.add || 0);
    return { nat: Math.floor((base * p - b[2] * 100) / 100), loc: Math.floor((base * p - b[2] * 100) / 1000), pct: p, ded: b[2] };
  }
  
  function ltRate(holdY, resY, table2) {
    if (holdY < 3) return { t: 0, hold: 0, res: 0, pct: 0 };
    if (table2) {
      var h = holdY >= 10 ? 40 : holdY * 4;
      var r = resY >= 10 ? 40 : resY >= 3 ? resY * 4 : resY >= 2 ? 8 : 0;
      return { t: 2, hold: h, res: r, pct: h + r };
    }
    var p = CGT.lt1Pct(holdY);   
    return { t: 1, hold: p, res: 0, pct: p };
  }
  
  
  
  
  var LT1OLD = [0, 0, 0, 10, 12, 15, 18, 21, 24, 27, 30];
  function ltRateAt(holdY, resY, table2, saleDate) {
    if (!saleDate || saleDate >= '2021-01-01') return ltRate(holdY, resY, table2);
    if (holdY < 3) return { t: 0, hold: 0, res: 0, pct: 0 };
    if (table2) { var h8 = Math.min(80, Math.floor(holdY) * 8); return { t: 2, hold: h8, res: 0, pct: h8, old: true }; }
    var p1 = saleDate >= '2019-01-01' ? CGT.lt1Pct(holdY) : LT1OLD[Math.min(10, Math.floor(holdY))];
    return { t: 1, hold: p1, res: 0, pct: p1, old: true };
  }
  
  function hiAt(saleDate) { return !saleDate || saleDate >= '2021-12-08' ? R.hiPrice : saleDate >= '2008-10-07' ? 900000000 : 600000000; }
  
  function heavyCount(I) {
    var c = I.count, selfLocal = I.region === 'local' && +I.stdPrice > 0 && +I.stdPrice <= 300000000;
    c -= Math.max(0, Math.min(c - 1, Math.round(+I.localN || 0)));
    if (+I._cntSub > 0) c -= Math.max(0, Math.min(c - 1, Math.round(+I._cntSub)));   
    if (selfLocal) c = Math.max(1, c - 1);   
    if (+I._n12 > 0) c -= Math.max(0, Math.min(c - 1, Math.round(+I._n12)));   
    if (I._self12) c = Math.max(1, c - 1);
    return { n: c, selfLocal: selfLocal, self12: !!I._self12 };
  }
  
  
  function reformHeavyAdd(I, holdY, n3) {
    if (!I.reform26 || holdY < 2) return null;
    if (I.saleDate >= '2026-01-01' && I.saleDate <= '2026-12-31') return n3 ? 10 : 5;
    if (I.saleDate >= '2027-01-01' && I.saleDate <= '2027-12-31') return n3 ? 10 : 5;
    if (I.saleDate >= '2028-01-01' && I.saleDate <= '2028-12-31') return n3 ? 15 : 10;
    return null;
  }
  function heavyInfo(I, holdY, ntOK, acqDate) {
    if (I.kind !== 'house') return { on: false, why: '주택만 중과 대상' };
    if (!I.adjSale) return { on: false, why: '양도 주택이 조정대상지역 아님' };
    if (I.count < 2) return { on: false, why: '1주택' };
    var HC = heavyCount(I);
    if (HC.selfLocal) return { on: false, auto: true, why: '수도권·광역시·특별자치시 밖 기준시가 3억원 이하 주택 — 중과 제외(소득세법 시행령 §167의3①1호 · §167의10①1호)' };
    if (HC.self12) return { on: false, auto: true, why: '§167의3①12호 주택(소형 신축, 준공 후 미분양, 인구감소지역 등) — 주택 수 제외, 중과 제외(시행령 §167의3①12호 · §167의10①12호)' };
    if (I._hxExcl) return { on: false, auto: true, excl: true, why: I._hxExcl };   
    if (HC.n < 2) return { on: false, auto: true, why: '지방 기준시가 3억원 이하 ' + (I.count - HC.n) + '채를 주택 수에서 빼면 1주택 — 중과 아님(시행령 §167의3① · §167의10① 괄호)' };
    if (HC.n === 2 && I.region && +I.stdPrice > 0 && +I.stdPrice <= 100000000 && !I.redev)
      return { on: false, auto: true, why: '1세대 2주택 · 양도 당시 기준시가 1억원 이하(정비구역 밖) — 중과 제외(시행령 §167의10①9호)' };
    I = Object.assign({}, I, { count: HC.n });   
    if (I.count === 2 && I.temp2 && ntOK) return { on: false, why: '일시적 2주택 등 1세대1주택 비과세 특례 주택(시행령 §167의10①15호)' };
    if (I._spec10 && I.count >= 3 && I.saleDate >= '2017-08-03' && I.saleDate < R.heavy18) { var s9 = !!acqDate && acqDate >= R.sp09From && acqDate <= R.sp09To; return { on: true, add: 10, old: true, spec: true, sp09: s9, why: '지정지역(투기지역) 3주택 이상 → 기본세율 + 10%p(2017.8.3.~2018.3.31. 양도 · 옛 소득세법 §104④ · 책 800 · 옛 원문 미대조)' + (s9 ? ' — 단, 2009.3.16.~2012.12.31. 취득 주택 : 기본세율(법률 제9270호 부칙 §14①) · 장특 배제' : '') }; }   
    if (I.saleDate < R.heavy18) return { on: false, why: '2018.4.1. 전 양도분 — 조정대상지역 중과 없음(책 p.63 표)' };
    var sp09 = !!acqDate && acqDate >= R.sp09From && acqDate <= R.sp09To;
    var sp09why = ' — 단, 2009.3.16.~2012.12.31. 취득 주택 : 세율은 기본세율(법률 제9270호 부칙 §14①, 재산세제과-1422 2023.12.26.), 장기보유특별공제는 배제(소득세법 §95② 괄호, 재산세제과-477 2024.04.23., 조심 2024서4698 2024.12.16.)';
    if (I.saleDate < R.heavyFrom21) { 
      var a0 = I.count >= 3 ? 20 : 10;
      return { on: true, add: a0, sp09: sp09, old: true, why: (I.count >= 3 ? '조정대상지역 3주택 이상' : '조정대상지역 2주택') + ' → 기본세율 + ' + a0 + '%p(2018.4.1.~2021.5.31. 양도분)' + (sp09 ? sp09why : '') };
    }
    var add = I.count >= 3 ? 30 : 20;
    var rA = reformHeavyAdd(I, holdY, I.count >= 3);
    if (rA !== null && !sp09 && !(holdY >= 2 && (I.saleDate <= R.graceEnd || I.transit)))
      return { on: true, add: rA, reform: true, y26: I.saleDate < '2027-01-01', why: (I.count >= 3 ? '조정대상지역 3주택 이상' : '조정대상지역 2주택') + ' → 기본세율 + ' + rA + '%p(개정안 가정 · 보유 2년 이상 ' + I.saleDate.slice(0, 4) + '년 양도 한시 완화' + (I.saleDate < '2027-01-01' ? ' — 2026년 양도분 특례 : 2027.1.1. 이후 예정·확정 신고 때 적용' : '') + ' · 국회 미통과)' };
    if (sp09 && !(holdY >= 2 && (I.saleDate <= R.graceEnd || I.transit)))
      return { on: true, add: add, sp09: true, why: (I.count >= 3 ? '조정대상지역 3주택 이상' : '조정대상지역 2주택') + sp09why };
    if (holdY >= 2 && (I.saleDate <= R.graceEnd || I.transit))
      return { on: false, grace: true, add: add, why: I.saleDate <= R.graceEnd ? '보유 2년 이상 + 2026.5.9.까지 양도 → 중과 한시 배제' : '보유 2년 이상 + 경과규정(토지거래허가 신청·계약 후 기한 내 양도) → 중과 한시 배제' };
    return { on: true, add: add, why: (I.count >= 3 ? '조정대상지역 3주택 이상' : '조정대상지역 2주택') + ' → 기본세율 + ' + add + '%p' + (holdY < 2 ? '(보유 2년 미만이라 한시 배제 대상 아님)' : '') };
  }

  
  
  function oneCore(I, sc) {
    var r = { label: sc.label, acq: sc.acq, acqDate: sc.acqDate, exp: sc.exp, sale: I.sale };
    var holdY = fullYears(sc.acqDate, I.saleDate), sp = span(sc.acqDate, I.saleDate);
    var holdYR = sc.rateFrom ? fullYears(sc.rateFrom, I.saleDate) : holdY;   
    var ntHY = I._ntHoldFrom ? fullYears(I._ntHoldFrom, I.saleDate) : holdY, ntNeed = I._ntNeedY || 2;   
    var resYr = (I.resY || 0) + (I.resM || 0) / 12, resYf = Math.floor(resYr + 1e-9);
    r.holdY = holdY; r.hold = sp; r.resYr = resYr;
    var isHouse = I.kind === 'house', isLand = I.kind === 'land' || I.kind === 'nonbiz';
    var TB = tableFor(I.saleDate); r.table = TB.y;
    r.gain = I.sale - sc.acq - sc.exp;
    
    var oneH = isHouse && !I.unreg && (I.count === 1 || (I.count === 2 && I.temp2));
    
    var ss = isHouse && !!I.sangsaeng;
    var resNeed = !!I.adjAcq && !ss && !I._resWaive, resOK = resYr >= 2, resOKnt = resYr + (+I._resAdd || 0) >= 2;   
    
    
    
    var nrOK = !I.nonres || !!I.emig2y;
    var ntOK = oneH && (I._ntFree || (ntHY >= ntNeed && (!resNeed || resOKnt))) && !I._noNT && nrOK;   
    r.nt = { applicable: isHouse, one: oneH, holdOK: ntHY >= ntNeed, resNeed: resNeed, resOK: resOKnt, ok: ntOK, unreg: !!I.unreg, ss: ss };
    if (holdYR !== holdY) r.holdYR = holdYR;
    if (I._ntHoldFrom || I._ntNeedY || I._ntFree) { r.nt.holdY = ntHY; r.nt.need = ntNeed; if (I._ntFree) r.nt.free = true; }
    if (I.nonres) { r.nt.nonres = true; r.nt.emig2y = !!I.emig2y; }   
    r.heavy = heavyInfo(I, holdY, ntOK, sc.acqDate);
    if (r.gain <= 0) { r.loss = true; r.taxGain = 0; r.lt = { t: 0, pct: 0, amt: 0 }; r.income = 0; r.ded = 0; r.base = 0; r.cands = []; r.nat = 0; r.efile = 0; r.natPay = 0; r.loc = 0; r.total = 0; return r; }
    
    
    var W = (+I.whole > I.sale) ? Math.round(+I.whole) : I.sale; r.whole = W;
    var HP = hiAt(I.saleDate);   
    if (ntOK && W <= HP) { r.exempt = true; r.taxGain = 0; r.lt = { t: 0, pct: 0, amt: 0 }; r.income = 0; r.ded = 0; r.base = 0; r.cands = []; r.nat = 0; r.efile = 0; r.natPay = 0; r.loc = 0; r.total = 0; return r; }
    r.hi = ntOK; 
    r.taxGain = r.hi ? mulDiv(r.gain, W - HP, W) : r.gain;
    
    var lt, ltWhy = '';
    if (I.unreg) { lt = { t: 0, pct: 0 }; ltWhy = '미등기 양도 — 배제'; }
    else if (I.kind === 'bunyang') { lt = { t: 0, pct: 0 }; ltWhy = '분양권 — 공제 대상 아님'; }
    else if (I.kind === 'ipju') { lt = { t: 0, pct: 0 }; ltWhy = '조합원입주권 — 관리처분계획 인가 전 양도차익분만 공제 대상(이 판 미반영)'; }
    else if (I.reform26 && I.kind === 'nonbiz' && I.saleDate >= '2028-01-01') { lt = { t: 0, pct: 0, reformNb: true }; ltWhy = '개정안 가정 비사업용 토지 — 장기보유특별공제 배제(소득세법 §95④ 신설안 · 2028.1.1. 이후 양도 · 국회 미통과)'; }   
    else if (r.heavy.on) { lt = { t: 0, pct: 0 }; ltWhy = r.heavy.sp09 ? '조정대상지역 다주택(2009.3.16.~2012.12.31. 취득, 세율만 기본) — 배제(§95② 괄호, 재산세제과-477)' : '다주택 중과 주택 — 배제'; }
    else if (holdY < 3) { lt = { t: 0, pct: 0 }; ltWhy = '보유 3년 미만'; }
    else if (I.reform26 && isHouse && I.saleDate >= '2028-01-01') {
      
      var y28 = I.saleDate < '2029-01-01', one2 = oneH && (resOK || ss) && !I._noNT && !I.nonres;
      
      var RC = I.resCredit || {}, cMv = Math.min(3, Math.max(0, +RC.move || 0)), cSp = Math.max(0, +RC.spec || 0), cRd = Math.max(0, +RC.redev || 0) / 2, cRt = Math.max(0, +RC.rent || 0);
      var resCf = Math.floor(resYr + cMv + cSp + cRd + 1e-9), rentP = Math.min(30, Math.floor(cRt + 1e-9) * 2), crW = [];
      if (cMv) crW.push('주거이전 ' + cMv + '년'); if (cSp) crW.push('특례주택 함께 보유 ' + cSp + '년'); if (cRd) crW.push('공사기간 1/2 ' + cRd + '년'); if (rentP) crW.push('등록임대 ' + Math.floor(cRt + 1e-9) + '년 × 2% = ' + rentP + '%');
      var crTxt = crW.length ? ' · 거주기간 인정(소득령 §159의4 신설안) ' + crW.join(', ') + ' → 공제율 거주 ' + resCf + '년' : '';
      if (one2) { var rr = Math.min(y28 ? 60 : 80, resCf * (y28 ? 6 : 8)), hh = y28 ? Math.min(20, holdY * 2) : 0;
        if (rentP) rr = Math.min(y28 ? 60 : 80, rr + rentP);
        lt = { t: 2, hold: hh, res: rr, pct: hh + rr, reform: true }; ltWhy = '개정안 가정 장기거주 소득공제 1세대 1주택(' + (y28 ? '2028년 거주 6%, 보유 2%' : '2029년~ 거주 8%') + ' · 국회 미통과)' + crTxt; }
      else { var rr2 = resYf >= 2 ? Math.min(30, resCf * 2 + rentP) : (rentP ? Math.min(30, rentP) : 0), hh2 = y28 ? Math.min(15, holdY) : 0, pp = Math.max(rr2, hh2);
        lt = { t: 1, hold: pp === rr2 ? 0 : hh2, res: pp === rr2 ? rr2 : 0, pct: pp, reform: true }; ltWhy = '개정안 가정 다주택자 주택(' + (y28 ? '2028년 MAX(거주 2%, 보유 1%)' : '2029년~ 거주 2%만') + ' · 국회 미통과)' + (oneH ? ' · 1주택 거주 2년 미만 [확인 필요]' : '') + crTxt; }
      if (crW.length) lt.credit = { move: cMv, spec: cSp, redev: cRd, rentPct: rentP, resYears: resCf };
    }
    else {
      var t2 = oneH && (resOK || ss || I.saleDate < '2020-01-01') && !I._noNT && !I.nonres;   
      lt = ltRateAt(holdY, resYf, t2, I.saleDate);
      ltWhy = lt.t === 2 ? (resOK ? '표2 1세대1주택(거주 2년 이상)' : '표2 1세대1주택(상생임대주택 — 거주요건 면제, 시행령 §155의3①, 서면-2022-부동산-3063 2023.05.15.)') : (I.nonres && oneH ? '표1 보유기간별(비거주자 — 표2 배제, 소득세법 §121② 단서)' : '표1 보유기간별');
    }
    if (I.kind === 'nonbiz' && I._nbHist && I._nbHist.lt && !I.unreg) {   
      if (I._nbHist.lt === 'none') { lt = { t: 0, pct: 0 }; ltWhy = '비사업용 토지 2015.12.31. 이전 양도 — 장기보유특별공제 없음(책 707~709 · 옛 §95② 원문 미대조)'; }
      else if (I._nbHist.lt === '2016') { var h16 = fullYears(sc.acqDate > '2016-01-01' ? sc.acqDate : '2016-01-01', I.saleDate); lt = ltRateAt(h16, 0, false, I.saleDate); ltWhy = '비사업용 토지 2016년 양도 — 보유기간 2016.1.1.부터 기산 ' + h16 + '년(옛 §95④ 단서 · 책 707 · 옛 원문 미대조)'; }
    }
    lt.why = ltWhy;
    if (I._ltHook && !I.unreg && I.kind !== 'bunyang' && I.kind !== 'ipju') { var LH = I._ltHook({ lt: lt, gain: r.gain, holdY: holdY, resY: resYf, oneH: oneH, saleDate: I.saleDate }); if (LH) { lt = LH; ltWhy = LH.why; } }   
    lt.full = lt.full != null ? lt.full : lt.pct ? Math.floor(r.gain * lt.pct / 100) : 0;
    lt.amt = r.hi ? mulDiv(lt.full, W - HP, W) : lt.full;
    if (lt.reform) { var capLt = I.saleDate < '2029-01-01' ? 2000000000 : 1000000000;   
      if (lt.amt > capLt) { lt.capCut = lt.amt - capLt; lt.amt = capLt; lt.why += ' · 물건별 한도 ' + (capLt / 100000000) + '억원'; } }
    r.lt = lt;
    r.income = r.taxGain - lt.amt;
    if (+I._incCut > 0) { r.lossCut = Math.min(Math.max(0, r.income), Math.round(+I._incCut)); r.income -= r.lossCut; }   
    
    var bd = R.basicDed;
    if (I.reform26 && isHouse && oneH && I.saleDate >= '2027-01-01' && resYr >= 10 && W <= 3000000000 && !I.related && !I.nonres) { bd = 25000000; r.bdReform = true; }
    r.ded = I.unreg || I._noDed ? 0 : Math.min(bd, Math.max(0, r.income));
    r.base = Math.max(0, r.income - r.ded);
    
    var c = [], pre21 = I.saleDate < R.old21;
    if (I.kind === 'bunyang' && I.saleDate < R.old21) {   
      if (I.bunAdj && I.saleDate >= '2018-01-01') c.push({ n: '조정대상지역 분양권(2018.1.1.~2021.5.31. 양도 · 옛 §104①4호) 50%', flat: 50, k: 'f50' });
      else if (holdYR < 1) c.push({ n: '분양권(부동산 취득 권리) 보유 1년 미만(2021.5.31. 이전 양도)', flat: 50, k: 'f50' });
      else if (holdYR < 2) c.push({ n: '분양권(부동산 취득 권리) 보유 1년 이상 2년 미만(2021.5.31. 이전 양도)', flat: 40, k: 'f40' });
    }
    else if (I.kind === 'bunyang') c.push(holdYR < 1 ? { n: '분양권 1년 미만', flat: 70, k: 'f70' } : { n: '분양권 1년 이상', flat: 60, k: 'f60' });
    else if (isLand) {
      
      if (holdYR < 1) c.push({ n: '주택 외 토지·건물 보유 1년 미만', flat: CGT.shortPct(holdYR, 'land'), k: 'f' + CGT.shortPct(holdYR, 'land') });
      else if (holdYR < 2) c.push({ n: '주택 외 토지·건물 보유 1년 이상 2년 미만', flat: CGT.shortPct(holdYR, 'land'), k: 'f' + CGT.shortPct(holdYR, 'land') });
      
      if (holdYR < 2 && I.kind !== 'nonbiz') c.push({ n: '기본세율(§104①1호 — 단기세율과 큰 세액 · §104① 후단)', add: 0, k: 'b' });
      if (I.kind === 'nonbiz' && I._nbHist && I._nbHist.rate === 'b') c.push({ n: '비사업용 토지 — ' + I._nbHist.why, add: 0, k: 'b' });   
      else if (I.kind === 'nonbiz' && I._nbHist && I._nbHist.rate === 'f60') c.push({ n: '비사업용 토지 — ' + I._nbHist.why, flat: 60, k: 'f60' });
      else if (I.kind === 'nonbiz' && I.reform26 && I.saleDate >= '2028-01-01') c.push({ n: '비사업용 토지(기본세율 + 20%p · 개정안 가정 §104①8호 상향안 · 2028.1.1. 이후 양도 · 국회 미통과)', add: 20, k: 'nbR' });   
      else if (I.kind === 'nonbiz') c.push({ n: '비사업용 토지(기본세율 + 10%p · §104①8호)', add: 10, k: 'nb' });
      if (I.kind === 'nonbiz' && I._desig) c.push({ n: '지정지역 비사업용 토지(기본세율 + 20%p · §104④3호)', add: 20, k: 'nb20' });   
    }
    else if (pre21) { 
      if (holdYR < 1) c.push({ n: (isHouse ? '주택' : '조합원입주권') + ' 보유 1년 미만(2021.5.31. 이전 양도)', flat: 40, k: 'f40' });
    }
    else if (holdYR < 1) c.push({ n: (isHouse ? '주택' : '조합원입주권') + ' 보유 1년 미만', flat: CGT.shortPct(holdYR, 'house'), k: 'f' + CGT.shortPct(holdYR, 'house') });
    else if (holdYR < 2) c.push({ n: (isHouse ? '주택' : '조합원입주권') + ' 보유 1년 이상 2년 미만', flat: CGT.shortPct(holdYR, 'house'), k: 'f' + CGT.shortPct(holdYR, 'house') });
    if (r.heavy.on && !r.heavy.sp09) c.push({ n: '다주택 중과(기본세율 + ' + r.heavy.add + '%p)', add: r.heavy.add, k: 'h' + r.heavy.add });
    if (r.heavy.on && r.heavy.sp09) c.push({ n: '기본세율(2009.3.16.~2012.12.31. 취득 주택 — 중과 대신 · 부칙 §14①)', add: 0, k: 'b' });
    if (I.unreg) c.push({ n: '미등기 양도', flat: 70, k: 'f70' });
    if (!c.length) c.push({ n: '기본세율', add: 0, k: 'b' });
    if (I._rateHook && !I.unreg) c = I._rateHook(c) || c;   
    var best = null;
    c.forEach(function (x) { var t = taxOf(r.base, x, TB.t); x.nat = t.nat; x.loc = t.loc; x.pct = t.pct; x.dedAmt = t.ded; if (!best || x.nat > best.nat) best = x; });
    if (TB.y !== '2023년 이후') c.forEach(function (x) { if (!x.flat) x.n += ' · ' + TB.y + ' 세율표'; });
    best.pick = true; r.cands = c; r.rate = best;
    r.nat = best.nat;
    r.efile = I.efile ? Math.min(R.efile, r.nat) : 0;
    r.natPay = r.nat - r.efile;
    r.loc = best.loc;
    r.total = r.natPay + r.loc;
    return r;
  }
  
  function one(I, sc) {
    var r = oneCore(I, sc);
    var F = I.fake;
    if (!F || !F.on || !r.nt || !r.nt.ok || r.loss) return r;
    var alt = oneCore(Object.assign({}, I, { _noNT: true }), sc);
    var diff = Math.max(0, Math.round(+F.diff || 0));
    var add = Math.max(0, Math.min(alt.nat, diff, alt.nat - r.nat));
    r.fake = { altNat: alt.nat, diff: diff, add: add };
    if (add > 0) {
      r.nat += add;
      r.efile = I.efile ? Math.min(R.efile, r.nat) : 0;
      r.natPay = r.nat - r.efile;
      r.loc += Math.floor(add / 10);
      r.total = r.natPay + r.loc;
      if (r.exempt) { r.exempt = false; r.fakeOnly = true; }
    }
    return r;
  }
  
  function splitPay(pay) {
    if (pay <= 10000000) return null;
    var later = pay <= 20000000 ? pay - 10000000 : Math.floor(pay / 2);
    return { now: pay - later, later: later };
  }
  
  
  var KIND = { b: { add: 0, n: '기본세율' }, nb: { add: 10, n: '비사업용 토지(+10%p)' }, nb20: { add: 20, n: '지정지역 비사업용 토지(+20%p)' }, nbR: { add: 20, n: '비사업용 토지(+20%p · 개정안)' }, h15: { add: 15, n: '중과 +15%p(개정안)' }, h5: { add: 5, n: '중과 +5%p(개정안)' }, h10: { add: 10, n: '중과 +10%p' }, h20: { add: 20, n: '중과 +20%p' }, h30: { add: 30, n: '중과 +30%p' },
    f40: { flat: 40, n: '단일 40%' }, f50: { flat: 50, n: '단일 50%' }, f60: { flat: 60, n: '단일 60%' }, f70: { flat: 70, n: '단일 70%' } };
  function multi(items, saleDate) {
    var TB = tableFor(saleDate);
    var L = items.map(function (x, i) { return Object.assign({ i: i }, x, { income: Math.max(0, Math.round(+x.income || 0)) }); });
    var left = R.basicDed;
    L.slice().sort(function (a, b) { return (a.saleDate || '') < (b.saleDate || '') ? -1 : (a.saleDate || '') > (b.saleDate || '') ? 1 : a.i - b.i; })
      .forEach(function (x) { x.ded = x.unreg ? 0 : Math.min(left, x.income); left -= x.ded; });
    L.forEach(function (x) { x.base = x.income - x.ded; });
    var sumBase = L.reduce(function (s, x) { return s + x.base; }, 0);
    var m1 = taxOf(sumBase, { add: 0 }, TB.t).nat;
    
    var G = {};
    L.forEach(function (x) { (G[x.k] = G[x.k] || []).push(x); });
    var m2 = 0, groups = [];
    Object.keys(G).forEach(function (k) {
      var b = G[k].reduce(function (s, x) { return s + x.base; }, 0), kk = KIND[k] || KIND.b;
      var t = taxOf(b, kk, TB.t).nat; m2 += t;
      groups.push({ k: k, n: kk.n, names: G[k].map(function (x) { return x.name; }), base: b, nat: t });
    });
    var nat = Math.max(m1, m2);
    return { items: L, sumBase: sumBase, m1: m1, m2: m2, groups: groups, nat: nat, pick: m1 >= m2 ? 1 : 2, table: TB.y };
  }

  function calc0(I) {
    if (I && I.kind === 'ipju' && I.rd) return redevCalc(I);   
    I = Object.assign({}, I);
    ['sale', 'acq', 'exp'].forEach(function (k) { I[k] = Math.round(+I[k] || 0); });
    I.count = Math.max(1, Math.round(+I.count || 1));
    var err = [];
    if (!I.acqDate || !I.saleDate) err.push('취득일, 양도일 입력 필요');
    else if (I.saleDate < I.acqDate) err.push('양도일이 취득일보다 앞섬');
    if (I.sale <= 0) err.push('양도가액 입력 필요');
    if (I.gift && I.gift.on && (!I.gift.acqDate || I.gift.acqDate > I.acqDate)) err.push('증여자 취득일 = 증여일 이전이어야 함');
    if (err.length) return { err: err };
    
    var SPJ = null;
    if (I.kind === 'house' && I.sp && I.sp.type) { SPJ = RD.special(I.sp, I.saleDate); I.temp2 = SPJ.ok; if (SPJ.ok && SPJ.free) I._ntFree = true; }
    
    
    
    var OL = null, XO = I._outLand;
    if (I.kind === 'house' && XO && XO.xs > 0 && XO.xs < 1) {
      var ss = function (v) { return Math.round((+v || 0) * XO.xs); }, sa = function (v) { return Math.round((+v || 0) * XO.xa); };
      OL = Object.assign({}, XO, { sale: ss(I.sale), acq: sa(I.acq), exp: sa(I.exp) });
      var JO = Object.assign({}, I, { whole: 0, kind: XO.nonbiz ? 'nonbiz' : 'land', sale: OL.sale, acq: OL.acq, exp: OL.exp, adjSale: false, adjAcq: false, temp2: false, sangsaeng: false, fake: null, gift: { on: false }, landX: null, _mix: null, _outLand: null, sp: null, others: [] });
      if (XO.nonbiz && !JO._nbHist && typeof YS !== 'undefined' && YS.nbHist) { var NHo = YS.nbHist(JO); if (NHo) JO._nbHist = NHo; }
      I.sale -= OL.sale; I.acq -= OL.acq; I.exp -= OL.exp;
      if (I.gift && I.gift.on) I.gift = Object.assign({}, I.gift, { acq: Math.round((+I.gift.acq || 0) * (1 - XO.xa)), tax: Math.round((+I.gift.tax || 0) * (1 - XO.xa)) });
      OL.res = one(JO, { label: '주택 부수토지 밖 땅', acq: JO.acq, acqDate: I.acqDate, exp: JO.exp, rateFrom: I._rateFrom });
    }
    
    var LX = null, X = I.landX;
    if (I.kind === 'house' && X && X.on) {
      var la = +X.landArea || 0, ba = +X.bldArea || 0, mu = +X.mult || 0, lp = Math.min(100, Math.max(0, +X.landPct || 0));
      var lim = ba * mu, over = la > lim && la > 0 ? (la - lim) / la : 0, x = over * lp / 100;
      LX = { landArea: la, bldArea: ba, mult: mu, landPct: lp, limit: lim, overArea: Math.max(0, la - lim), ratio: x };
      if (x > 0) {
        var sc = function (v) { return Math.round((+v || 0) * x); };
        LX.sale = sc(I.sale); LX.acq = sc(I.acq); LX.exp = sc(I.exp);
        var J = Object.assign({}, I, { whole: 0, kind: X.nonbiz ? 'nonbiz' : 'land', sale: LX.sale, acq: LX.acq, exp: LX.exp, adjSale: false, adjAcq: false, temp2: false, sangsaeng: false, fake: null, gift: { on: false }, landX: null });
        I.sale -= LX.sale; I.acq -= LX.acq; I.exp -= LX.exp;
        if (I.gift && I.gift.on) I.gift = Object.assign({}, I.gift, { acq: Math.round((+I.gift.acq || 0) * (1 - x)), tax: Math.round((+I.gift.tax || 0) * (1 - x)) });
        LX.res = one(J, { label: '부수토지 배율 초과분', acq: J.acq, acqDate: I.acqDate, exp: J.exp, rateFrom: I._rateFrom });
      }
    }
    
    var NX = null, XA = I._nbArea;
    if (I.kind === 'land' && XA && XA.ratio > 0 && XA.ratio < 1) {
      var sn = function (v) { return Math.round((+v || 0) * XA.ratio); };
      NX = Object.assign({}, XA, { sale: sn(I.sale), acq: sn(I.acq), exp: sn(I.exp) });
      var JN = Object.assign({}, I, { whole: 0, kind: 'nonbiz', sale: NX.sale, acq: NX.acq, exp: NX.exp, fake: null, gift: { on: false }, landX: null, _nbArea: null, others: [] });
      I.sale -= NX.sale; I.acq -= NX.acq; I.exp -= NX.exp;
      if (I.gift && I.gift.on) I.gift = Object.assign({}, I.gift, { acq: Math.round((+I.gift.acq || 0) * (1 - XA.ratio)), tax: Math.round((+I.gift.tax || 0) * (1 - XA.ratio)) });
      NX.res = one(JN, { label: '비사업용 면적 부분', acq: JN.acq, acqDate: I.acqDate, exp: JN.exp, rateFrom: I._rateFrom });
    }
    
    var MX = null, XM = I._mix;
    if (I.kind === 'house' && XM && XM.ratio > 0) {
      var sm = function (v) { return Math.round((+v || 0) * XM.ratio); };
      MX = Object.assign({}, XM, { sale: sm(I.sale), acq: sm(I.acq), exp: sm(I.exp) });
      var JM = Object.assign({}, I, { whole: 0, kind: 'land', sale: MX.sale, acq: MX.acq, exp: MX.exp, adjSale: false, adjAcq: false, temp2: false, sangsaeng: false, fake: null, gift: { on: false }, landX: null, _mix: null });
      I.sale -= MX.sale; I.acq -= MX.acq; I.exp -= MX.exp;
      if (XM.wholeForHi && !(+I.whole > 0)) I.whole = 0;
      MX.res = one(JM, { label: '겸용주택 주택 외 부분', acq: JM.acq, acqDate: I.acqDate, exp: JM.exp, rateFrom: I._rateFrom });
    }
    var B = one(I, { label: '증여받은 가액 기준', acq: I.acq, acqDate: I.acqDate, exp: I.exp, rateFrom: I._rateFrom });
    var out = { I: I, res: B, gift: null };
    if (I.gift && I.gift.on) {
      var g = I.gift, gAcq = Math.round(+g.acq || 0), gTax = Math.round(+g.tax || 0);
      var yrs = I.acqDate >= '2023-01-01' ? 10 : 5;
      var within = addY(I.saleDate, -yrs) <= I.acqDate;
      var A = one(I, { label: '이월과세(증여자 취득 기준)', acq: gAcq, acqDate: g.acqDate, exp: Math.max(0, I.exp - Math.round(+g.expOut || 0)) + gTax });   
      var why, apply = false;
      if (!within) why = '증여일부터 ' + yrs + '년 지나 양도 — 대상 아님';
      else if (g.dead && (g.rel === 'spouse' || I.saleDate >= '2026-01-01')) why = '양도 당시 증여자 사망 — 배제(' + (g.rel === 'spouse' ? '배우자' : '직계존비속 · 2026.1.1. 이후 양도분(소득세법 부칙 제21221호 §7 · 원문 확인)') + ')';
      else if (A.nt.ok) why = '적용하면 1세대1주택 비과세(고가주택 포함) 대상이 됨 — 미적용(소득세법 §97의2②2호)';
      else if (A.natPay < B.natPay) why = '적용 세액이 미적용 세액보다 적음 — 미적용(소득세법 §97의2②3호)';
      else { apply = true; why = '양도일부터 소급 ' + yrs + '년 내 증여 — 적용'; }
      out.gift = { years: yrs, within: within, apply: apply, why: why, A: A, B: B };
      if (apply) out.res = A;
    }
    out.landX = LX;
    if (OL) out.outLand = OL;
    if (MX) out.mixed = MX;
    if (NX) out.nbArea = NX;
    
    var others = (I.others || []).filter(function (o) { return o && +o.income > 0; });
    if ((OL && OL.res) || (LX && LX.res) || (MX && MX.res) || (NX && NX.res) || others.length) {
      var r0 = out.res, its = [{ name: '이 자산', saleDate: I.saleDate, income: r0.income || 0, k: (r0.rate && r0.rate.k) || 'b', unreg: !!I.unreg, nat: r0.nat || 0 }];
      if (OL && OL.res) its.push({ name: '주택 부수토지 밖 땅', saleDate: I.saleDate, income: OL.res.income || 0, k: (OL.res.rate && OL.res.rate.k) || 'b', nat: OL.res.nat || 0 });
      if (LX && LX.res) its.push({ name: '부수토지 배율 초과분', saleDate: I.saleDate, income: LX.res.income || 0, k: (LX.res.rate && LX.res.rate.k) || 'b', nat: LX.res.nat || 0 });
      if (MX && MX.res) its.push({ name: '겸용주택 주택 외 부분', saleDate: I.saleDate, income: MX.res.income || 0, k: (MX.res.rate && MX.res.rate.k) || 'b', nat: MX.res.nat || 0 });
      if (NX && NX.res) its.push({ name: '비사업용 면적 부분', saleDate: I.saleDate, income: NX.res.income || 0, k: (NX.res.rate && NX.res.rate.k) || 'b', nat: NX.res.nat || 0 });
      others.forEach(function (o, i) { its.push({ name: o.name || ('다른 양도 ' + (i + 1)), saleDate: o.saleDate || I.saleDate, income: Math.round(+o.income || 0), k: o.k || 'b', unreg: !!o.unreg }); });
      var M = multi(its, I.saleDate);
      M.efile = I.efile ? Math.min(R.efile, M.nat) : 0;
      M.natPay = M.nat - M.efile; M.loc = Math.floor(M.nat / 10); M.total = M.natPay + M.loc;
      M.split = splitPay(M.natPay);
      out.multi = M;
    }
    out.split = splitPay(out.res.natPay || 0);
    if (SPJ) out.sp = SPJ;
    out.flags = flags(I, out);
    return out;
  }

  function flags(I, out) {
    var f = [], r = out.res;
    if (I.nonres) f.push(I.emig2y ? '비거주자 양도 · 해외이주 2년 예외 — 비과세만 적용, 12억 초과분은 장기보유특별공제 표1만(소득세법 §121② 단서, 시행령 §180의2① 단서, §154①2호 나·다) · 이민 뒤 새로 산 주택, 상속·증여받은 주택은 예외 안 됨' : '비거주자 양도 — 1세대1주택 비과세, 장기보유특별공제 표2 없음(소득세법 §121② 단서, 시행령 §180의2①) · 법인 등이 사면 양도가액 10%와 양도차익 20% 중 적은 금액 원천징수(§156①5호)');
    if (I.saleDate < '2023-01-01') f.push('2023.1.1. 전 양도분 — ' + (r.table || '') + ' 기본세율표 적용(2021~2022년 표 = 「2026 세금절약 가이드 Ⅱ」 p.63, 2020년 이전은 최고 42%) · 옛 소득세법 §55① 원문은 미대조');
    if (I.saleDate < '2021-12-08' && I.kind === 'house') f.push('2021.12.8. 전 양도분 고가주택 기준 = 9억원(2008.10.7.~ · 그 전 6억원) — hiAt() 로 계산(시행령 §156 옛 판 · 소득세법 부칙 제18578호 §7④ · 원문 확인)');
    if (I.saleDate < R.old21 && (I.kind === 'house' || I.kind === 'ipju')) f.push('2021.5.31. 이전 양도 주택·조합원입주권 : 1년 미만 40%, 1~2년 기본세율(「2026 세금절약 가이드 Ⅱ」 p.61 표) · 옛 소득세법 §104①2호, 3호 원문은 미대조');
    if (I.saleDate < R.old21 && I.kind === 'bunyang') f.push('2021.5.31. 이전 양도 분양권 : 조정대상지역(2018.1.1. 이후 양도) 50%, 그 밖 1년 미만 50%·1~2년 40%·2년 이상 기본세율(옛 §104①1~4호 · 책 53 · 옛 원문 미대조 [확인 필요]) · 조정대상지역이면 bunAdj');
    if (I.saleDate < R.heavy18 && I.kind === 'house') f.push('2018.1.1. 전 양도분은 이 계산기 범위 밖(세율표, 단기세율 다름)');
    if (r.heavy && r.heavy.old) f.push('2018.4.1.~2021.5.31. 양도 다주택 중과 가산율(+10%p, +20%p)은 책 p.63 표 기준 · 옛 §104⑦ 원문, 그때 중과 제외 주택 범위는 미대조');
    if (r.heavy && r.heavy.sp09) f.push('2009.3.16.~2012.12.31. 취득 주택 특례 : 재산세제과-1422(2023.12.26.)는 회신일 이후 결정·경정분부터 적용 · 취득일(잔금청산일) 증빙 확인');
    if (r.nt && r.nt.ss) f.push('상생임대주택 요건(직전 임대 1년 6개월 이상, 2021.12.20.~2026.12.31. 체결 상생임대차 임대료 5% 이내 인상, 2년 이상 임대, 임대 종료일부터 1년과 2029.12.31. 중 빠른 날까지 양도, 특례적용신고서 제출) 서류로 확인(시행령 §155의3①, ⑤)');
    if (I.kind === 'nonbiz') f.push('비사업용 토지 해당 여부(소득세법 §104의3, 시행령 §168의6~§168의14 기간 기준) 확인 · 지정지역이면 10%p 더 가산(§104④3호, 이 계산 미반영)');
    if (I.kind === 'land') f.push('주택 외 토지·건물 : 비사업용 토지면 「비사업용 토지」 탭으로 다시 계산');
    if (out.landX && out.landX.ratio > 0) f.push('부수토지 배율 초과분 = 초과 면적 비율 × 토지가액 비율로 양도가액, 취득가액, 필요경비를 나눔(실제 안분 기준 — 감정가액, 기준시가 비율 등 — 확인 필요) · 초과분은 비사업용 토지일 수 있음(§104의3) · 고가주택 12억원 판정 금액은 확인 필요 · 2022.1.1. 전 양도분은 수도권 주거·상업·공업지역 배율이 5배였음');
    if (r.fake) f.push('허위계약서 : 비과세 적용 전 산출세액 ' + r.fake.altNat.toLocaleString('ko-KR') + '원, 차액 ' + r.fake.diff.toLocaleString('ko-KR') + '원 중 적은 금액만큼 비과세 배제(소득세법 §91②1호)');
    if (out.multi) f.push('같은 해 여러 건 : 기본공제는 먼저 양도한 자산부터(§103②) · 감면소득이 있으면 감면 외 소득에서 먼저 공제(이 계산 미반영) · 각 자산의 세율 구분은 입력값 그대로');
    var sp = (out.multi ? out.multi.split : out.split);
    if (sp) f.push('분할납부 가능 : 납부기한 지난 뒤 2개월 안에 ' + sp.later.toLocaleString('ko-KR') + '원까지(소득세법 §112, 시행령 §175)');
    if (I.transit) f.push('경과규정 : 2026.5.9.까지 토지거래허가 신청 → 허가 → 매매계약·계약금 수령 → 2026.9.9.(2025.10.16. 조정대상지역 지정 지역 2026.11.9.)까지 양도, 허가 비대상은 2026.5.9.까지 계약금 수령 + 계약일부터 4개월(같은 지역 6개월) 내 양도 · 서류로 확인(시행령 §167의10①12의2호 나·다목, 책 p.190, p.293, p.307)');
    if (out.sp) { f.push((out.sp.ok ? '✓ ' : '✗ ') + out.sp.law + ' 특례 ' + (out.sp.ok ? '충족 — 1세대1주택으로 봄' : '미충족') + (out.sp.free ? ' · 보유·거주기간 제한 없음' : '') + ' · 특례적용신고서(§156의2⑫, §156의3⑨) 제출' + (I.count !== 2 ? ' · ⚠ 주택 수 칸 ' + I.count + ' — 특례는 주택 수 2(주택 + 입주권·분양권)일 때만 1주택으로 봄' : '')); if (out.sp.post) f.push(out.sp.post.why); }
    else if (I.temp2) f.push('일시적 2주택 등 특례 요건(종전주택 취득 1년 이상 지난 뒤 신규 취득, 신규 취득일부터 3년 내 종전주택 양도 등) 충족 여부 확인(시행령 §155① · 책 p.230)');
    if (r.heavy && r.heavy.on) f.push('주택 수에서 빼는 주택, 중과 제외 주택(장기임대주택, 지방 기준시가 3억원 이하 등)이 있으면 중과가 아닐 수 있음(책 p.295~317)' + (I.region ? '' : ' · 소재지·기준시가 칸을 넣으면 지방 3억원 이하, 기준시가 1억원 이하는 자동 판정'));
    if (r.heavy && r.heavy.auto) f.push('중과 제외 자동 판정 : ' + r.heavy.why + ' · 소재지(읍·면, 광역시 군 여부), 양도 당시 기준시가, 정비구역 여부를 서류로 확인');
    if (I.reform26) f.push('⚠ 개정안 가정 켬 — 2026 세제개편안 정부안(재정경제부 2026.8.3. 상세본 · 9.1. 국무회의 의결 · 국회 미통과) : 중과 한시 완화(2027·2028 양도, 보유 2년 이상), 장기거주 소득공제(2028~), 기본공제 2,500만원(2027~, 10년 거주 30억원 이하 1주택) · 2026년 양도분 특례(보유 2년 이상 중과 주택 +5%p/+10%p · 2027.1.1. 이후 신고 때), 비사업용 토지 +20%p·장특 배제(2028~), 거주기간 인정특례(2028~ · resCredit) 반영 · 고령 1주택 감면(§71의3), 매입임대 아파트(§97의11), 제3자 사업승계 감면(§30의8) = 감면 칸(relief.list)에서 고름 · 인별 연간 공제한도는 미반영 · 국회 통과 내용과 다를 수 있음');
    if (I.kind === 'ipju') f.push('원조합원 입주권 : 관리처분계획 인가 전 양도차익분 장기보유특별공제, 청산금 안분은 반영하지 않음(시행령 §166 · 책 p.208~211)');
    if (r.hi) f.push('공동소유면 12억원 기준을 지분별로 나누지 않고 전체 양도가액으로 안분 후 지분만큼 나눔(책 p.207) — 지분별 금액은 직접 나눔');
    if (out.gift && !out.gift.apply && out.gift.within && !(I.gift && I.gift.dead)) f.push('이월과세 미적용 시 증여 후 우회양도 부당행위계산(소득세법 §101②) 해당 여부 별도 확인');
    if (r.ded > 0) f.push('양도소득 기본공제 250만원은 같은 해 다른 부동산 등 양도와 합쳐 연 1회(소득세법 §103①)');
    if (I.kind === 'house' && I.adjAcq && r.nt.one && !r.nt.resOK && !r.nt.ss) f.push('취득 당시 조정대상지역 거주요건 면제 사유(공고 전 계약, 상생임대주택 등) 해당 여부 확인(시행령 §154①5호, §155의3 · 책 p.222~226)');
    var s = r.hold;
    if (s && (s.m === 11 || (s.m === 0))) f.push('보유기간이 연 단위 경계 근처(' + s.y + '년 ' + s.m + '개월) — 잔금청산일, 등기접수일 중 빠른 날 다시 확인');
    f.push('끝수 : 원 미만 버림 · 지방소득세는 지방자치단체 조례로 표준세율 50% 범위 가감 가능(지방세법 §103의3④)');
    return f;
  }


  
  var fl = function (x) { return Math.floor(x + 1e-7); };
  var BK = {};
  
  
  
  
  BK.land1990 = function (q) {
    var den = (q.g908 + q.gPrev) / 2; if (den > q.g908) den = q.g908;
    var ratio = q.gAcq / den; if (q.same && ratio > 1) ratio = 1;
    var per = (q.same && q.gAcq / den >= 1) ? q.pub : fl(q.pub * q.gAcq / den);
    return { den: den, ratio: ratio, perM2: per, std: q.area ? fl(per * q.area) : null };
  };
  
  
  BK.bldg = function (q) {
    var per = Math.floor(q.price * (q.struct / 100) * (q.use / 100) * (q.loc / 100) * q.resid * (q.adj || 1) / 1000 + 1e-7) * 1000;
    return { perRaw: q.price * (q.struct / 100) * (q.use / 100) * (q.loc / 100) * q.resid * (q.adj || 1), perM2: per, std: fl(per * (q.area || 0) * (q.rate || 1)) };
  };
  
  BK.ratio = function (base, num, den) {
    var a = [].concat(num).reduce(function (s, x) { return s + x; }, 0), b = [].concat(den).reduce(function (s, x) { return s + x; }, 0);
    return fl(base * a / b);
  };
  
  BK.areaStd = function (items) { return items.reduce(function (s, x) { return s + fl(x[0] * x[1]); }, 0); };
  
  BK.interp = function (q) { return fl(q.acq + (q.hi - q.lo) * q.months / q.period); };
  
  BK.ppi = function (std, ppiAcq, ppiBase) { return fl(std * ppiAcq / ppiBase); };
  
  BK.stdAt = function (list, date) { var v = null; list.slice().sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).forEach(function (x) { if (x[0] <= date) v = x[1]; }); return v; };
  
  BK.convAcq = function (sale, stdAcq, stdSale) { return fl(sale * stdAcq / stdSale); };
  
  
  BK.convExpense = function (q) {
    var ded = fl(q.stdAcq * (q.rate == null ? 0.03 : q.rate)), a = q.convAcq + ded, b = (q.capex || 0) + (q.sellExp || 0);
    return { deemed: ded, convWay: a, actualWay: b, expense: Math.max(a, b), pick: a >= b ? 'conv' : 'actual' };
  };
  
  BK.hwanji = function (right, given) { return { dec: Math.max(0, right - given), inc: Math.max(0, given - right) }; };
  
  BK.hwanjiStd = function (q) { var a = q.pre84 ? q.rightArea : q.acqArea; return { acqArea: a, acq: fl(a * q.unitAcq), sale: fl(q.saleArea * q.unitSale) }; };
  
  BK.fifo = function (lots, qty) {
    var out = [], left = qty;
    lots.slice().sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).forEach(function (x) { if (left > 0) { var u = Math.min(left, x[1]); out.push([x[0], u]); left -= u; } });
    return out;
  };
  
  
  
  
  
  BK.unfair = function (q) {
    var rel = q.related !== false, d = q.price - q.fmv, o = {};
    o.diff = d;
    if (q.corp) { o.bonus = Math.max(0, q.fmv - q.price); o.buyerAcq = q.price + o.bonus; o.corpSale = q.price + o.bonus; return o; }
    if (d > 0) {
      var th = rel ? Math.min(q.fmv * 0.3, 300000000) : 300000000, hit = rel ? d >= th : d >= q.fmv * 0.3;
      o.giftDed = th; o.gift = hit ? Math.max(0, d - th) : 0; o.sellerTransfer = q.price - o.gift;
    }
    var th2 = Math.min(fl(q.fmv * 0.05), 300000000);
    o.unfairBuy = rel && d > 0 && d >= th2; o.buyerAcq = o.unfairBuy ? q.fmv : q.price;
    o.unfairSell = rel && d < 0 && -d >= th2; o.sellerTransferUnfair = o.unfairSell ? q.fmv : q.price;
    return o;
  };
  
  
  BK.detour = function (q) {
    var dt = q.donorTax, base = null;
    if (dt == null) {
      var tot = q.incomes.reduce(function (s, x) { return s + x; }, 0); base = Math.max(0, tot - R.basicDed);
      var all = taxOf(base, { add: 0 }, tableFor(q.saleDate).t).nat; dt = fl(all * q.target / tot); q._all = all;
    }
    var sum = q.giftTax + q.doneeTax;
    return { base: base, donorTax: dt, sum: sum, unfair: dt > sum ? 1 : 0, allTax: q._all };
  };
  
  
  BK.bondLoss = function (q) { var a = q.face - q.bankPrice, b = q.face - (q.dealerPrice == null ? q.bankPrice : q.dealerPrice); return { bank: a, dealer: b, allowed: Math.min(a, b) }; };
  
  BK.giftTaxShare = function (q) { var v = fl(q.tax * q.part / q.total); return { share: v, allowed: q.gain != null ? Math.min(v, q.gain) : v }; };
  
  BK.burdenCarry = function (q) {
    var r = q.debt / q.gift, sb = fl(q.sale * r), sg = q.sale - sb;
    var aB = fl(q.gift * r), aG = fl(q.donorAcq * (1 - r));
    return { ratio: r, burdenGain: sb - aB, giftGain: sg - aG, total: sb - aB + sg - aG, wrongCarry: q.sale - q.donorAcq };
  };
  
  
  
  
  
  BK.redev = function (q) {
    
    var o = { sale: q.sale }, saleDate = q.saleDate, R3 = q.res || null;
    var pre = q.value - q.acq - (q.exp || 0);                       
    var W = +q.hiBase > 0 ? Math.round(+q.hiBase) : q.sale; o.hiBase = W;
    var HP = hiAt(saleDate), hiR = q.exempt && W > HP ? function (g) { return mulDiv(g, W - HP, W); } : function (g) { return g; };
    o.hiPct = q.exempt && W > HP ? (W - HP) / W : 1;
    if (q.exempt && W <= HP) {   
      var F0 = BK.redev(Object.assign({}, q, { exempt: false })); F0.exemptAll = true; F0.nat = 0; F0.ltAmt = 0; F0.hiPct = 1; return F0;
    }
    var rp = R3 ? (+R3.pre || 0) : 0, rm = R3 ? (+R3.mid || 0) : 0, rn = R3 ? (+R3.nw || 0) : 0;
    
    function LR(hold, resJ, resR, t2) {
      var ok = !!t2 && (!R3 || saleDate < '2020-01-01' || resJ >= 2);
      var L = ltRateAt(hold, ok ? Math.floor(resR + 1e-9) : 0, ok, saleDate);
      L.t2want = !!t2; L.t2ok = ok; return L;
    }
    var t2 = !!q.table2, pt = q.prevType || 'house';
    o.lts = [];   
    function part(n, g, from, to, resJ, resR, tt) {
      var h = fullYears(from, to), L = LR(h, resJ, resR, tt), a = g > 0 ? fl(g * L.pct / 100) : 0;   
      if (g < 0) o.lossPart = (o.lossPart || []).concat([n]);
      o.lts.push({ n: n, gain: g, from: from, to: to, hold: h, pct: L.pct, t: L.t, hp: L.hold, rp: L.res, amt: a, t2want: L.t2want, t2ok: L.t2ok }); return a;
    }
    if (q.mode === 'recv') {
      o.cashGain = fl(pre * q.cash / q.value);                         
      o.oldGain = fl(pre * (q.value - q.cash) / q.value);
      o.rightGain = q.sale - (q.value - q.cash) - (q.rexp || 0);
      o.expense = (q.rexp || 0) + fl((q.exp || 0) * (q.value - q.cash) / q.value);
      o.gain = o.oldGain + o.rightGain;
      o.taxGain = hiR(o.gain);
      if (q.sell === 'house') {   
        o.ltAmt = part('전체 양도차익(종전 취득일~양도일 통산)', o.taxGain, q.acqDate, saleDate, rp + rm + rn, rp + rm + rn, t2);
        o.ltPct = o.lts[0].pct;
      } else {
        o.ltAmt = part('관리처분계획인가 전 양도차익(× (권리가액 − 청산금) ÷ 권리가액)', hiR(o.oldGain), q.acqDate, q.apprDate, rp + rm, rp, t2); o.ltPct = o.lts[0].pct;
      }
    } else if (q.sell === 'right') {
      o.oldGain = pre; o.rightGain = q.sale - (q.value + q.cash) - (q.rexp || 0);
      o.expense = (q.rexp || 0) + (q.exp || 0);
      o.gain = o.oldGain + o.rightGain; o.taxGain = hiR(o.gain);
      o.ltAmt = part('관리처분계획인가 전 양도차익', hiR(o.oldGain), q.acqDate, q.apprDate, rp + rm, rp, t2); o.ltPct = o.lts[0].pct;
    } else {
      var post = q.sale - q.value - q.cash - (q.rexp || 0);
      o.preGain = pre; o.postGain = post;
      o.postOld = fl(post * q.value / (q.value + q.cash)); o.postCash = post - o.postOld;
      o.oldGain = pre + o.postOld; o.cashGain = o.postCash;
      o.expense = (q.exp || 0) + (q.rexp || 0) + q.cash;
      o.gain = o.oldGain + o.cashGain;
      var cFrom = q.cashDate || q.apprDate;
      o.oldHi = hiR(pre) + hiR(o.postOld); o.cashHi = hiR(o.postCash); o.preHi = hiR(pre); o.postOldHi = hiR(o.postOld);
      
      var LI = q.landInc, landG = 0;
      if (LI && +LI.std > 0 && o.postCash > 0) { landG = fl(o.postCash * LI.std / (+LI.std + (+LI.bld || 0))); o.landPart = landG; }
      var cashB = o.postCash - landG;
      var rn2 = rn, t2c = t2 && (!R3 || saleDate < '2020-01-01' || rn >= 2);   
      if (t2 && pt !== 'house') {
        
        var hp = pt === 'mixed' ? Math.max(0, Math.min(100, +q.housePct || 0)) / 100 : 0;
        var preH = fl(o.preHi * hp), preS = o.preHi - preH, poH = fl(o.postOldHi * hp), poS = o.postOldHi - poH;
        var aS = 0;
        if (pt === 'land') {   
          var h1 = fullYears(q.acqDate, saleDate), L1 = ltRateAt(h1, 0, false, saleDate), L2 = LR(fullYears(q.apprDate, saleDate), rn, rn, t2);
          var useT1 = L1.pct >= L2.pct;
          aS = useT1 ? part('인가 전 차익(나대지 · 표1 취득일~양도일)', preS, q.acqDate, saleDate, 0, 0, false) : part('인가 전 차익(나대지 · 표2 인가일~양도일)', preS, q.apprDate, saleDate, rn, rn, t2);
        } else aS = part('인가 전 차익 중 상가분(표1 · 취득일~인가일)', preS, q.acqDate, q.apprDate, 0, 0, false);
        aS += part('인가 후 차익 중 기존 상가·토지 상응분(표2 · 인가일~양도일)', poS, q.apprDate, saleDate, rn, rn, t2);
        if (preH + poH > 0) aS += part('기존건물분 중 주택분(표2 · 취득일~양도일)', preH + poH, q.acqDate, saleDate, rp + rm + rn, rp + rm + rn, t2);
        o.ltOld = aS; o.ltPctOld = null;
      } else {
        o.ltOld = part('기존건물분 양도차익(인가 전 + 인가 후 × 권리가액 비율)', o.oldHi, q.acqDate, saleDate, rp + rm + rn, rp + rm + rn, t2); o.ltPctOld = o.lts[o.lts.length - 1].pct;
      }
      o.ltCash = part('청산금납부분 양도차익' + (landG ? '(대지 증가분 뺀 것)' : ''), hiR(cashB), cFrom, saleDate, rn2, rn2, t2c); o.ltPctCash = o.lts[o.lts.length - 1].pct;
      if (landG) {
        var lf = LI.rule === 'B' && LI.doneDate ? LI.doneDate : cFrom;
        o.ltLand = part('청산금납부분 중 대지 증가분(' + (LI.rule === 'B' ? 'B 사용승인일' : 'A 인가일') + '부터)', hiR(landG), lf, saleDate, rn2, rn2, t2c);
        o.ltCash += o.ltLand;
      }
      o.ltAmt = o.ltOld + o.ltCash; o.taxGain = o.oldHi + o.cashHi;
    }
    o.acqShown = q.sale - o.gain - o.expense;                         
    o.income = o.taxGain - o.ltAmt; o.ded = Math.min(R.basicDed, Math.max(0, o.income)); o.base = Math.max(0, o.income - o.ded);
    var T = tableFor(saleDate); o.table = T.y; o.nat = taxOf(o.base, { add: 0 }, T.t).nat;
    o.credit = q.credit ? BK.presetCredit(o.nat, saleDate).credit : 0; o.natPay = o.nat - o.credit; o.loc = fl(o.natPay / 10); o.total = o.natPay + o.loc;
    o.total10 = Math.floor(o.natPay / 10) * 10 + Math.floor(o.loc / 10) * 10;   
    return o;
  };
  
  
  BK.redevCash = function (q) {
    var o = { sale: q.cash }, saleDate = q.saleDate, R3 = q.res || null;
    o.ratio = q.cash / q.value;
    o.acqPart = fl(q.acq * q.cash / q.value); o.expPart = fl((q.exp || 0) * q.cash / q.value);
    o.expense = o.expPart + (q.rexp || 0);
    o.gain = q.cash - o.acqPart - o.expense;
    var W = +q.hiBase > 0 ? Math.round(+q.hiBase) : q.value; o.hiBase = W;
    var HP = hiAt(saleDate);
    if (q.exempt && W <= HP) { o.exemptAll = true; o.nat = 0; return o; }
    o.hiPct = q.exempt && W > HP ? (W - HP) / W : 1;
    o.taxGain = q.exempt && W > HP ? mulDiv(o.gain, W - HP, W) : o.gain;
    var rr = R3 ? (+R3.pre || 0) + (+R3.mid || 0) : 0, h = fullYears(q.acqDate, saleDate);
    var ok = !!q.table2 && (!R3 || saleDate < '2020-01-01' || rr >= 2), L = ltRateAt(h, ok ? Math.floor(rr + 1e-9) : 0, ok, saleDate);
    o.ltAmt = fl(Math.max(0, o.taxGain) * L.pct / 100); o.ltPct = L.pct;
    o.lts = [{ n: '청산금 양도차익(종전 취득일~청산금 양도일)', gain: o.taxGain, from: q.acqDate, to: saleDate, hold: h, pct: L.pct, t: L.t, hp: L.hold, rp: L.res, amt: o.ltAmt, t2want: !!q.table2, t2ok: ok }];
    o.income = o.taxGain - o.ltAmt; o.ded = Math.min(R.basicDed, Math.max(0, o.income)); o.base = Math.max(0, o.income - o.ded);
    var T = tableFor(saleDate); o.table = T.y; o.nat = taxOf(o.base, { add: 0 }, T.t).nat; o.natPay = o.nat; o.loc = fl(o.nat / 10); o.total = o.natPay + o.loc;
    o.total10 = Math.floor(o.natPay / 10) * 10 + Math.floor(o.loc / 10) * 10;
    return o;
  };
  
  BK.presetCredit = function (nat, saleDate) {
    if (saleDate < '2010-01-01') return { rate: 10, credit: fl(nat / 10) };
    if (saleDate < '2011-01-01') { var cap = fl(taxOf(46000000, { add: 0 }, R.basic10).nat * 5 / 100); return { rate: 5, cap: cap, credit: Math.min(fl(nat * 5 / 100), cap) }; }
    return { rate: 0, credit: 0 };
  };
  BK.presetCreditBase = function (base, saleDate) { return BK.presetCredit(taxOf(base, { add: 0 }, tableFor(saleDate).t).nat, saleDate); };
  
  
  BK.lossOffset = function (groups) {
    var G = {}; groups.forEach(function (g) { (G[g.k] = G[g.k] || { k: g.k, rate: g.rate, income: 0 }).income += g.income; });
    var L = Object.keys(G).map(function (k) { return G[k]; });
    var loss = L.filter(function (x) { return x.income < 0; }).reduce(function (s, x) { return s + x.income; }, 0);
    var pos = L.filter(function (x) { return x.income > 0; }), sp = pos.reduce(function (s, x) { return s + x.income; }, 0);
    var out = {};
    L.forEach(function (x) {
      var a = x.income > 0 ? fl(-loss * x.income / sp) : 0, net = x.income > 0 ? x.income - a : 0;
      out[x.k] = { first: x.income, alloc: -a, net: net, tax: x.rate != null ? fl(net * x.rate / 100) : null };
    });
    return out;
  };
  
  function lastDay(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function wkShift(s) { 
    var d = new Date(s + 'T00:00:00Z'), w = d.getUTCDay(); if (w === 6) d.setUTCDate(d.getUTCDate() + 2); else if (w === 0) d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  }
  function monthEndPlus(y, m, k) { var mm = m + k, yy = y + Math.floor((mm - 1) / 12); mm = ((mm - 1) % 12) + 1; return yy + '-' + pad(mm) + '-' + pad(lastDay(yy, mm)); }
  
  
  BK.presetDue = function (saleDate, kind) {
    var y = +saleDate.slice(0, 4), m = +saleDate.slice(5, 7), endM = m;
    if (kind === 'stock') endM = saleDate >= '2018-01-01' ? (m <= 6 ? 6 : 12) : Math.ceil(m / 3) * 3;
    return wkShift(monthEndPlus(y, endM, 2));
  };
  
  BK.addDue = function (date) { return monthEndPlus(+date.slice(0, 4), +date.slice(5, 7), 2); };
  
  
  BK.lateFile = function (q) {
    var rate = q.rate == null ? 0.2 : q.rate, sd = q.items[q.items.length - 1].saleDate, T = tableFor(sd).t, left = R.basicDed;
    var its = q.items.map(function (x) { var d = Math.min(left, x.income); left -= d; var b = x.income - d; return { income: x.income, base: b, nat: taxOf(b, { add: 0 }, T).nat }; });
    var sumInc = its.reduce(function (s, x) { return s + x.income; }, 0), sumBase = Math.max(0, sumInc - R.basicDed), all = taxOf(sumBase, { add: 0 }, T).nat;
    var sumNat = its.reduce(function (s, x) { return s + x.nat; }, 0);
    its.forEach(function (x) { x.pen = q.preFiled ? 0 : fl(x.nat * rate); x.pay = x.nat + x.pen; });
    var finPen = fl((all - sumNat) * rate), preDone = its.reduce(function (s, x) { return s + x.pay; }, 0);
    return { items: its, sumBase: sumBase, all: all, finPen: finPen, penTotal: its.reduce(function (s, x) { return s + x.pen; }, 0) + finPen, prePaid: preDone, finPay: all + finPen + its.reduce(function (s, x) { return s + x.pen; }, 0) - preDone };
  };
  
  
  BK.fakeReduce = function (cut, diff) { var x = Math.min(cut, diff); return { cutOff: x, final: cut - x }; };
  
  
  BK.newHouse5y = function (q) { var e = q.exempt5y != null ? q.exempt5y : fl(q.income * (q.std5 - q.stdAcq) / (q.stdSale - q.stdAcq)); return { exempt: e, taxable: q.income - e }; };
  
  
  BK.mixedLand = function (q) {
    var all = q.house > q.other, foot = q.house + q.other;
    var land = all ? q.land : fl(q.land * q.house / foot), cap = (all ? foot : q.house) * q.mult;
    return { allHouse: all ? 1 : 0, houseLand: land, exemptArea: Math.min(land, cap) };
  };
  
  BK.houseLandUnclear = function (q) { var a = Math.min(q.land, q.floor * (q.mult || 10)); return { houseLand: a, rest: q.land - a }; };
  
  
  BK.mixedUseLand = function (q) {
    var r1 = function (x) { return q.round ? Math.round(x * 10) / 10 : x; };
    var hl = r1(q.land * q.houseArea / q.total), sl = r1(q.land - hl), foot = r1(q.floor * q.houseArea / q.total), cap = r1(foot * q.mult);
    return { houseLand: hl, shopLand: sl, houseFoot: foot, houseCap: cap, houseNonbiz: r1(hl - cap), shopCap: q.shopFloor * (q.shopMult || q.mult), shopOver: r1(sl - q.shopFloor * (q.shopMult || q.mult)) };
  };
  
  BK.bareLand = function (area, cap) { cap = cap || 660; return { biz: Math.min(area, cap), nonbiz: Math.max(0, area - cap) }; };
  
  BK.ranch = function (q) {
    var o = { over: 0, items: {} };
    Object.keys(q.per).forEach(function (k) { var s = q.heads * q.per[k], d = q.actual[k] - s; o.items[k] = { std: s, diff: d }; if (d > 0) o.over += d; });
    return o;
  };
  
  BK.revenueRatio = function (q) {
    var cur = q.rev / q.land, two = q.prevRev != null ? (q.rev + q.prevRev) / (q.land + q.prevLand) : null;
    var r = two == null ? cur : Math.max(cur, two);
    return { cur: cur * 100, two: two == null ? null : two * 100, ratio: r * 100, biz: r * 100 >= q.std ? 1 : 0 };
  };
  BK.revAnnual = function (rev, days, yearDays) { return fl(rev * (yearDays || 365) / days); };
  
  
  
  function dDiff(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); }
  BK.nonbiz = function (q) {
    var total = dDiff(q.acq, q.sale), hy = fullYears(q.acq, q.sale);
    var inWin = function (from) { return q.nonbiz.reduce(function (s, p) { var a = p[0] > from ? p[0] : from, b = p[1] < q.sale ? p[1] : q.sale; return s + Math.max(0, dDiff(a, b)); }, 0); };
    var all = inWin(q.acq), y5 = addY(q.sale, -5), y3 = addY(q.sale, -3), n5 = inWin(y5 > q.acq ? y5 : q.acq), n3 = inWin(y3 > q.acq ? y3 : q.acq);
    var d2 = dDiff(addY(q.sale, -2), q.sale), d1 = dDiff(addY(q.sale, -1), q.sale);
    var c40 = all > total * (q.ratio != null ? q.ratio : 0.4), ok;   
    if (hy >= 5) ok = n5 > d2 && n3 > d1 && c40;
    else if (hy >= 3) ok = all > dDiff(addY(q.acq, 3), q.sale) && n3 > d1 && c40;
    else ok = (hy >= 2 ? all > dDiff(addY(q.acq, 2), q.sale) : true) && c40;
    return { totalDays: total, nonbizDays: all, bizDays: total - all, nonbizPct: all / total * 100, bizPct: (total - all) / total * 100, last5: n5, last3: n3, holdY: hy, nonbiz: ok ? 1 : 0 };
  };

  
  function addD(s, n) { var t = new Date(s + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); }
  var RD = {};
  RD.BIZ = { redev: '재개발사업(도정법)', rebuild: '재건축사업(도정법)', small_rebuild: '소규모재건축사업(소규모주택정비법)', garo: '가로주택정비사업(소규모주택정비법)',
    jayul: '자율주택정비사업(소규모주택정비법)', small_redev: '소규모재개발사업(소규모주택정비법)', env: '주거환경개선사업', private: '임의재건축(정비법 밖)' };
  RD.small = function (b) { return b === 'small_rebuild' || b === 'garo' || b === 'jayul' || b === 'small_redev'; };
  
  RD.isRight = function (b) { return b !== 'env' && b !== 'private'; };
  
  RD.convDate = function (d) {
    var b = d.biz || 'rebuild', o = { cfm: [] };
    if (RD.small(b)) { o.date = d.implDate || d.apprDate; o.basis = '사업시행계획인가일(소규모주택정비법 §29 · 소득세법 §89①4호)'; }
    else if (b === 'rebuild' && d.planDate && d.planDate <= '2003-06-29') { o.date = d.planDate; o.basis = '사업계획승인일(2003.6.29. 이전 · 옛 주택건설촉진법 · 서면4팀-562)'; o.cfm.push('2003.6.29. 이전 사업계획승인 재건축 권리변환일 = 책·예규 기준(부칙 원문 미대조)'); }
    else if (b === 'rebuild' && d.implDate && d.implDate >= '2003-06-30' && d.implDate <= '2005-05-30') { o.date = d.implDate; o.basis = '사업시행인가일(2003.6.30.~2005.5.30. 재건축)';
      o.cfm.push('⚠ 2003.6.30.~2005.5.30. 사업시행인가 재건축 : 인가 전 취득 기존주택이 입주권인지(예규·고법) 주택인지(조심2025전3077) 다툼 — 책은 대법 계류 중'); }
    else { o.date = d.apprDate; o.basis = '관리처분계획인가일(최초 인가일 · 경미한 변경은 최초, 무효·취소 뒤 재인가는 새 인가일 — 사전법령해석재산2020-612)'; }
    
    o.judge = d.demoDate && o.date && d.demoDate < o.date ? d.demoDate : o.date;
    return o;
  };
  
  RD.countIncl = function (q) {
    if (q.type === 'bun') {
      var a = q.acqDate || '', b = q.acqAlt || '', A = a >= '2021-01-01', B = b ? b >= '2021-01-01' : A;
      return { incl: A, alt: B !== A ? B : null, why: (A ? '산입' : '산입 안 함') + ' — 2021.1.1. 이후 취득 분양권만 주택 수 포함(소득세법 §88 10호 · 부칙) · 취득일 = 분양계약일(대법 2024두54560, 2026.03.12)' + (B !== A ? ' · ⚠ 청약당첨일(예규) 기준이면 ' + (B ? '산입' : '산입 안 함') : ''), cfm: true };
    }
    var bz = q.biz || 'rebuild', d = q.rightAcq || '';
    if (!RD.isRight(bz)) return { incl: false, why: RD.BIZ[bz] + ' — 조합원입주권 아님(소득세법 §88 9호) · 주택 수 판정은 실제 건물 상태로', cfm: true };
    if (bz === 'redev' || bz === 'rebuild') return { incl: d >= '2006-01-01', why: (d >= '2006-01-01' ? '산입' : '산입 안 함') + ' — 2006.1.1. 이후 관리처분계획인가로 취득한 입주권부터 주택 수 포함(소득세법 부칙 제7837호 §12① · 원문 확인)', cfm: true };
    if (bz === 'small_rebuild') return { incl: d >= '2018-02-09', why: (d >= '2018-02-09' ? '산입' : '산입 안 함') + ' — 소규모재건축 2018.2.9. 이후 인가분부터(책 · 부칙 원문 미대조)', cfm: true };
    return { incl: d >= '2022-01-01', why: (d >= '2022-01-01' ? '산입' : '산입 안 함') + ' — 자율·가로·소규모재개발 2022.1.1. 이후 취득분부터(소득세법 부칙 제18578호 §7① 「시행 이후 취득하는 조합원입주권」 · 그 조 시행일 2022.1.1.은 책 · 확인 필요)', cfm: true };
  };
  function stepOK(L, t, ok, why) { L.push({ t: t, ok: ok, why: why || '' }); return ok; }
  
  RD.rightExempt = function (p) {
    var L = [], ok = true;
    ok = stepOK(L, '양도일 현재 거주자', !p.nonres, p.nonres ? '비거주자 — 비과세 없음(§121②)' : '') && ok;
    ok = stepOK(L, '조합원입주권 해당 사업', RD.isRight(p.biz), RD.BIZ[p.biz] || '') && ok;
    ok = stepOK(L, '원조합원(권리변환일 현재 기존주택 소유)', p.origin === 'orig', p.origin === 'orig' ? '' : '승계 입주권 — §89①4호 괄호 요건 없음') && ok;
    ok = stepOK(L, '종전부동산 = 주택', p.prevType === 'house', p.prevType === 'house' ? '' : '상가·나대지·겸용(주택 외 > 주택)은 주택 부분만 또는 대상 아님 [확인 필요]') && ok;
    ok = stepOK(L, '권리변환일 현재 1세대1주택', !!p.prevOne, '') && ok;
    var hEnd = (+p.resMid > 0 && p.demoDate && p.demoDate > p.judgeDate) ? p.demoDate : p.judgeDate, hy = fullYears(p.acqDate, hEnd);
    ok = stepOK(L, '기존주택 보유 2년 이상', hy >= 2, '취득일 ~ ' + hEnd + (hEnd !== p.judgeDate ? '(인가 후 멸실 전 거주 포함)' : '') + ' ' + hy + '년') && ok;
    var rr = (+p.resPre || 0) + (+p.resMid || 0);
    if (p.prevAdj) ok = stepOK(L, '거주 2년 이상(취득 당시 조정대상지역)', rr >= 2, '종전주택 거주 ' + rr.toFixed(1) + '년(인가 후 멸실 전 포함)') && ok;
    if (p.pair11 === 'first') ok = stepOK(L, '1+1 입주권·2주택→1입주권', false, '먼저 양도하는 것 = 과세(같은 날 양도 = 먼저 양도로 보는 1개 과세 · 책 170~173쪽, 사전법령해석재산2017-528)') && ok;
    ok = stepOK(L, '다른 조합원입주권 없음', !(+p.otherRights > 0), '') && ok;
    var bunBlock = +p.bun > 0 && !(p.bunAcq && p.bunAcq < '2022-01-01');
    if (+p.bun > 0) ok = stepOK(L, '분양권 없음', !bunBlock, bunBlock ? '2022.1.1. 이후 취득 분양권 보유 — 비과세 불가' : '2021.12.31. 이전 취득 분양권 — 분양권 요건 미적용(소득세법 부칙 제18578호 §7③ 「2022.1.1. 이후 취득 분양권」 · 원문 확인)') && ok;
    var oh = +p.otherHouses || 0, mok, mwhy;
    if (oh === 0) { mok = true; mwhy = '가목 — 다른 주택 없음'; }
    else if (oh === 1) { var lim = p.otherHouseAcq ? addY(p.otherHouseAcq, 3) : ''; mok = !!p.naReason || (!!lim && p.saleDate <= lim);
      mwhy = '나목 — 1주택 취득일부터 3년 이내 양도' + (lim ? '(기한 ' + lim + ')' : '(그 주택 취득일 입력 필요)') + (p.naReason ? ' · 3년 넘었으나 소령 §155 사유' : ''); }
    else { mok = false; mwhy = '다른 주택 2채 이상'; }
    ok = stepOK(L, '양도일 현재 보유 물건(§89①4호 가·나목)', mok, mwhy) && ok;
    return { ok: ok, steps: L, holdY: hy, res: rr };
  };
  
  RD.houseExempt = function (p) {
    var L = [], ok = true;
    ok = stepOK(L, '양도일 현재 거주자', !p.nonres || !!p.emig2y, p.nonres ? (p.emig2y ? '해외이주 2년 예외 — 비과세만(표2 없음)' : '비거주자 — 비과세 없음') : '') && ok;
    ok = stepOK(L, '1세대1주택', !!p.one, p.oneWhy || '') && ok;
    ok = stepOK(L, '미등기 아님', !p.unreg, '') && ok;
    if (p.free) { stepOK(L, '보유·거주기간', true, '대체주택 특례 — 보유·거주기간 제한 없음(소령 §156의2⑤ 후단)'); return { ok: ok, steps: L, holdY: null, res: null }; }
    var hy = fullYears(p.holdFrom, p.holdTo);
    ok = stepOK(L, '보유 2년 이상', hy >= 2, p.holdFrom + ' ~ ' + p.holdTo + ' ' + hy + '년' + (p.holdNote ? ' · ' + p.holdNote : '')) && ok;
    if (p.resNeed) ok = stepOK(L, '거주 2년 이상(취득 당시 조정대상지역)', p.res >= 2, '거주 ' + p.res.toFixed(1) + '년' + (p.resNote ? ' · ' + p.resNote : '')) && ok;
    return { ok: ok, steps: L, holdY: hy, res: p.res };
  };
  
  
  
  RD.special = function (sp, saleDate) {
    var L = [], ok = true, T = sp.type, isB = T === 'b2' || T === 'b3';
    var nm = isB ? '분양권' : '조합원입주권', free = false, post = null;
    function one(rAcq) {
      var L2 = [], k = true;
      if (T !== 'r5') {
        var y1 = sp.oldAcq ? addY(sp.oldAcq, 1) : '';
        k = stepOK(L2, '종전주택 취득일부터 1년 이상 지난 뒤 ' + nm + ' 취득', !!sp.waive1y || (!!y1 && !!rAcq && rAcq >= y1), sp.waive1y ? '소령 §154①1호·2호가목·3호 사유 — 1년 요건 없음' : (y1 ? nm + ' 취득일 ' + (rAcq || '?') + ' · 기준 ' + y1 + ' 이후' : '종전주택 취득일 입력 필요')) && k;
      }
      if (T === 'r3' || T === 'b2') {
        var y3 = rAcq ? addY(rAcq, 3) : '';
        k = stepOK(L2, nm + ' 취득일부터 3년 이내 종전주택 양도', !!sp.late3y || (!!y3 && saleDate <= y3), sp.late3y ? '3년 넘었으나 재정경제부령 부득이 사유' : (y3 ? '기한 ' + y3 + ' · 양도일 ' + saleDate : nm + ' 취득일 입력 필요')) && k;
      }
      if (T === 'r4' || T === 'b3') {
        var y3b = rAcq ? addY(rAcq, 3) : '';
        if (y3b && saleDate <= y3b) stepOK(L2, '참고', true, '3년 이내 양도 — ' + (T === 'r4' ? '§156의2③' : '§156의3②') + '(일시적) 요건도 확인');
      }
      return { ok: k, steps: L2 };
    }
    if (T === 'r5') {
      ok = stepOK(L, '원조합원 · 1주택 세대가 그 주택 재개발·재건축 시행기간 거주 목적', !!sp.origOne, '대체주택 취득일 현재 1주택(기획재정부 2023.10.23. 해석 · 책) · 원조합원만') && ok;
      ok = stepOK(L, '사업시행인가일 이후 대체주택 취득', !!sp.implDate && !!sp.altAcq && sp.altAcq >= sp.implDate, '인가일 ' + (sp.implDate || '?') + ' · 대체주택 취득일 ' + (sp.altAcq || '?')) && ok;
      ok = stepOK(L, '대체주택 1년 이상 거주', (+sp.altRes || 0) >= 1, '거주 ' + (+sp.altRes || 0).toFixed(1) + '년') && ok;
      free = true;
    } else {
      var A = one(sp.rAcq); L = L.concat(A.steps); ok = A.ok;
      if (isB && sp.rAcqAlt && sp.rAcqAlt !== sp.rAcq) { var B = one(sp.rAcqAlt); post = { altOk: B.ok, why: '⚠ 분양권 취득일 : 기본 = 분양계약일 ' + sp.rAcq + '(대법 2024두54560 · 주택 수 판정 판결) → ' + (ok ? '충족' : '미충족') + ' / 청약당첨일 ' + sp.rAcqAlt + '(예규) → ' + (B.ok ? '충족' : '미충족') + (B.ok !== ok ? ' — 결론이 갈림 [확인 필요]' : '') }; }
    }
    if (T === 'r4' || T === 'b3' || T === 'r5') {
      var dn = sp.doneDate || '';
      var c2 = !dn || saleDate <= addY(dn, 3);
      ok = stepOK(L, '신축주택 완성 전 또는 완성 후 3년 이내 ' + (T === 'r5' ? '대체주택' : '종전주택') + ' 양도', c2, dn ? '완성일 ' + dn + ' · 기한 ' + addY(dn, 3) : '완성 전 양도') && ok;
      var mv = sp.moveDate || '', c3 = !!sp.stay1y && (!mv || !dn || mv <= addY(dn, 3));
      ok = stepOK(L, '완성 후 3년 이내 세대전원 이사 + 1년 이상 계속 거주' + (T === 'r5' ? '(취학·근무 국외 출국 예외)' : ''), c3, (mv ? '이사일 ' + mv : '이사 예정') + ' · 못 지키면 사유 발생 달 말일부터 2개월 이내 신고·납부(소령 ' + (isB ? '§156의3⑩' : '§156의2⑬') + ')') && ok;
    }
    var law = { r3: '소령 §156의2③', r4: '소령 §156의2④', r5: '소령 §156의2⑤', b2: '소령 §156의3②', b3: '소령 §156의3③' }[T] || '';
    return { type: T, law: law, ok: ok, free: free, steps: L, post: post };
  };
  
  function rdCands(kindR, holdY, saleDate, heavy, unreg, base) {
    var TB = tableFor(saleDate), c = [], nm = kindR === 'house' ? '주택' : '조합원입주권';
    if (saleDate < R.old21) { if (holdY < 1) c.push({ n: nm + ' 보유 1년 미만(2021.5.31. 이전 양도)', flat: 40, k: 'f40' }); }
    else if (holdY < 1) c.push({ n: nm + ' 보유 1년 미만', flat: CGT.shortPct(holdY, 'house'), k: 'f' + CGT.shortPct(holdY, 'house') });
    else if (holdY < 2) c.push({ n: nm + ' 보유 1년 이상 2년 미만', flat: CGT.shortPct(holdY, 'house'), k: 'f' + CGT.shortPct(holdY, 'house') });
    if (heavy && heavy.on && !heavy.sp09) c.push({ n: '다주택 중과(기본세율 + ' + heavy.add + '%p)', add: heavy.add, k: 'h' + heavy.add });
    if (heavy && heavy.on && heavy.sp09) c.push({ n: '기본세율(2009.3.16.~2012.12.31. 취득 주택 — 부칙 §14①)', add: 0, k: 'b' });
    if (unreg) c.push({ n: '미등기 양도', flat: 70, k: 'f70' });
    if (!c.length) c.push({ n: '기본세율', add: 0, k: 'b' });
    var best = null;
    c.forEach(function (x) { var t = taxOf(base, x, TB.t); x.nat = t.nat; x.loc = t.loc; x.pct = t.pct; x.dedAmt = t.ded; if (!best || x.nat > best.nat) best = x; });
    if (TB.y !== '2023년 이후') c.forEach(function (x) { if (!x.flat) x.n += ' · ' + TB.y + ' 세율표'; });
    best.pick = true; return { cands: c, best: best, table: TB.y };
  }
  
  function redevCalc(I0) {
    var I = Object.assign({}, I0), d = Object.assign({}, I.rd || {}), F = [], err = [], cf = [];
    ['sale', 'acq', 'exp'].forEach(function (k) { I[k] = Math.round(+I[k] || 0); });
    I.count = Math.max(1, Math.round(+I.count || 1));
    var Mn = function (v) { return Math.round(+v || 0); };
    var obj = d.obj || 'right', biz = d.biz || 'rebuild', pt = d.prevType || 'house';
    var value = Mn(d.value), cash = Mn(d.cash), rexp = Mn(d.rexp), ct = d.cashType || 'none';
    if (ct === 'none') cash = 0;
    var CV = RD.convDate(d), conv = CV.date;
    if (!conv) err.push('권리변환일 입력 필요 — 관리처분계획인가일(소규모 = 사업시행계획인가일)');
    if (!I.acqDate) err.push('종전부동산 취득일 입력 필요');
    var origin = d.origin === 'orig' || d.origin === 'succ' ? d.origin : (I.acqDate && conv && I.acqDate < conv ? 'orig' : 'succ');
    if (obj === 'cash') { if (d.xferDate) I.saleDate = addD(d.xferDate, 1); if (ct !== 'recv') err.push('지급받은 청산금 양도 = 청산금 「지급받음」 + 금액 입력 필요'); }
    if (!I.saleDate) err.push('양도일 입력 필요');
    if (obj === 'cashout') {
      
      var cd = d.clearDate || I.saleDate, before = !conv || cd < conv;
      F.push('현금청산 : 청산 확정 ' + cd + (before ? ' — 관리처분계획인가 전 → 종전부동산(주택) 양도로 계산' : ' — 관리처분계획인가 후 → 조합원입주권 양도로 계산') + ' · 양도시기 = 대금청산일(소송이면 종결 방식별 · 사전법규재산2022-660·-659) · 조정대상지역 2년 미만 보유여도 현금청산 소송은 소령 §155 사유(§89①4호 나목) [확인 필요]');
      if (before) {
        var J0 = Object.assign({}, I, { kind: 'house', rd: null, resY: Math.floor((+d.resPre || 0) + (+d.resMid || 0)), resM: Math.round((((+d.resPre || 0) + (+d.resMid || 0)) % 1) * 12) });
        var o0 = calc(J0); if (o0.err) return o0;
        o0.flags = F.concat(o0.flags); o0.rd = { obj: 'cashout', asHouse: true, conv: CV, origin: origin };
        if (d.s77 && d.s77.on) s77apply(o0.res, d, I, o0.flags);
        return o0;
      }
      obj = 'right';
    }
    if (obj !== 'cash' && I.sale <= 0) err.push('양도가액 입력 필요');
    if (origin === 'orig' && value <= 0) err.push('권리가액(종전자산 평가액 × 비례율) 입력 필요');
    if (origin === 'orig' && ct === 'recv' && value > 0 && cash >= value) err.push('받은 청산금이 권리가액 이상 — 받은 청산금 = 권리가액 − 조합원 분양가라 권리가액보다 작아야 함');   
    
    if (obj !== 'cash' && conv && I.saleDate && conv > I.saleDate) err.push('권리변환일(' + conv + ')이 양도일보다 늦음 — 양도일에는 아직 조합원입주권이 아님(종전 주택·토지 양도로 따로 계산)');
    if (origin === 'orig' && conv && I.acqDate && I.acqDate > conv) err.push('원조합원인데 종전부동산 취득일(' + I.acqDate + ')이 권리변환일(' + conv + ')보다 늦음 — 권리변환일 뒤에 샀으면 승계조합원');
    if (origin === 'orig' && obj === 'house' && !d.doneDate) F.push('신축 준공(사용승인)일을 넣으면 신축 거주·완성일 판정이 정확해짐');
    if (err.length) return { err: err };
    
    var sale = I.sale;
    if (ct === 'refund') { sale += Mn(d.refund); cash = 0; F.push('입주권 + 분담금 환급예정액 일괄양도 : 양도가액 = 매매대금 + 환급예정액 ' + Mn(d.refund).toLocaleString('ko-KR') + '원, 양도시기 = 잔금청산일, 고가 판정 = 둘의 합(조심2023서3442 2023.05.08, 심사양도2024-27 2024.08.14 · 책 213~215쪽 · 원문 미대조)'); }
    
    var acq = I.acq, exp = I.exp, cvInfo = null;
    if (d.conv && d.conv.on && origin === 'orig') {
      var sa = Mn(d.conv.stdAcq), sb = Mn(d.conv.stdAppr);
      if (sa > 0 && sb > 0 && value > 0) { acq = BK.convAcq(value, sa, sb); exp = fl(sa * 0.03); cvInfo = { acq: acq, deemed: exp, stdAcq: sa, stdAppr: sb };
        F.push('취득가액 환산 = 권리가액 × 취득일 기준시가 ÷ 권리변환일 기준시가(소령 §166③) · 인가 전 차익 필요경비 = 개산공제 3%(소령 §163⑥ · 미등기 0.3%), 인가 후는 실제 경비(사전법령해석재산2015-436) · 환산가액 가산세(§114의2 · 건물 신축·증축 5년 내)는 미반영'); }
      else F.push('취득가액 모름 : 취득일·권리변환일 기준시가를 모두 넣어야 환산함 — 지금은 입력 취득가액으로 계산');
    }
    
    var bdn = d.burden && d.burden.on && Mn(d.burden.giftVal) > 0 && Mn(d.burden.debt) > 0 ? { gv: Mn(d.burden.giftVal), debt: Math.min(Mn(d.burden.debt), Mn(d.burden.giftVal)) } : null;
    var hiBase = Mn(d.hiBase);
    if (bdn) {
      var br = bdn.debt / bdn.gv, sc = function (x) { return fl(x * br); };
      sale = bdn.debt; acq = sc(acq); exp = sc(exp); value = sc(value); cash = sc(cash); rexp = sc(rexp); if (!hiBase) hiBase = bdn.gv; bdn.ratio = br;
      F.push('부담부증여 : 양도가액 = 인수 채무 ' + bdn.debt.toLocaleString('ko-KR') + '원 · 취득가액·권리가액·청산금·경비 = × 채무 ÷ 증여가액(' + (br * 100).toFixed(2) + '%) · 고가 판정 = 증여가액 전체 · 증여 부분은 증여세(채무 = 인수 이주비·중도금 대출·미납 분담금 · 심사양도2008-176, 책 64쪽 · 원문 미대조)');
    }
    var rs = { pre: +d.resPre || 0, mid: +d.resMid || 0, nw: +d.resNew || 0 };
    var res = { kind: 'ipju', label: '재개발·재건축', sale: sale, acqDate: I.acqDate, rd: true }, J = null, oneH = I.count === 1 || (I.count === 2 && !!I.temp2);
    var spJ = null;
    if (I.sp && I.sp.type && (obj === 'house' || obj === 'cash')) { spJ = RD.special(I.sp, I.saleDate); oneH = I.count === 1 || (I.count === 2 && spJ.ok); }
    
    if (obj === 'right') {
      J = RD.rightExempt({ nonres: I.nonres, biz: biz, origin: origin, prevType: pt, prevOne: d.prevOne !== false, judgeDate: CV.judge, demoDate: d.demoDate, acqDate: I.acqDate,
        resPre: rs.pre, resMid: rs.mid, prevAdj: !!d.prevAdj, pair11: d.pair11, otherRights: d.otherRights, bun: d.bun, bunAcq: d.bunAcq, otherHouses: d.otherHouses, otherHouseAcq: d.otherHouseAcq, naReason: d.naReason, saleDate: I.saleDate });
    } else if (obj === 'house') {
      var hf = origin === 'orig' && pt === 'house' ? I.acqDate : (d.doneDate || I.acqDate);
      var rsum = origin === 'orig' ? (pt === 'house' ? rs.pre + rs.mid + rs.nw : rs.nw) : rs.nw;
      J = RD.houseExempt({ nonres: I.nonres, emig2y: I.emig2y, one: oneH, oneWhy: I.count === 1 ? '주택 수 1' : (I.count === 2 && (spJ ? spJ.ok : I.temp2) ? '특례로 1주택 간주' : '주택 수 ' + I.count), unreg: I.unreg, free: !!(spJ && spJ.ok && spJ.free),
        holdFrom: hf, holdTo: I.saleDate, holdNote: origin === 'orig' ? (pt === 'house' ? '종전주택 + 공사기간 + 신축 통산(집행기준 89-154-26)' : '종전 상가·나대지 — 주택 보유는 사용승인일부터로 봄 [확인 필요]') : '승계조합원 — 신축 사용승인일 등부터',
        resNeed: !!I.adjAcq && !I.sangsaeng, res: rsum, resNote: origin === 'orig' && pt === 'house' ? '종전(인가 후 멸실 전 포함) + 신축 · 공사기간 제외' : '신축 거주만' });
    } else {
      var hEnd = (rs.mid > 0 && d.demoDate && d.demoDate > CV.judge) ? d.demoDate : CV.judge;
      J = RD.houseExempt({ nonres: I.nonres, emig2y: I.emig2y, one: oneH, oneWhy: '청산금 양도일 현재 주택 수 ' + I.count + '(신축 포함)', unreg: false, holdFrom: I.acqDate, holdTo: hEnd,
        holdNote: '종전 취득일 ~ 권리변환일(+ 인가 후 멸실 전 거주) · 기획재정부 재산세제과-62(2014.01.21)', resNeed: !!I.adjAcq, res: rs.pre + rs.mid, resNote: '종전주택(인가 후 멸실 전 포함)' });
      if (pt !== 'house') { J.ok = false; J.steps.push({ t: '종전부동산 = 주택', ok: false, why: '상가·나대지 청산금 — 1세대1주택 비과세 대상 아님' }); }
      if (origin !== 'orig') { J.ok = false; J.steps.push({ t: '원조합원', ok: false, why: '승계조합원 청산금 — 비과세 판정 불가(책 208~213쪽, 참고용)' }); }
    }
    var exempt = !!(J && J.ok);
    if (I._rdNoEx) exempt = false;   
    var t2 = exempt && !I.nonres;   
    res.nt = { ok: exempt, steps: J ? J.steps : [] };
    
    var o, kindR = obj === 'right' ? 'ipju' : 'house';
    if (origin === 'succ' && obj !== 'cash') {
      
      var g = sale - acq - exp - rexp, W2 = hiBase || sale, HP2 = hiAt(I.saleDate);
      o = { sale: sale, gain: g, expense: exp + rexp, acqShown: acq };
      if (exempt && W2 <= HP2) o.exemptAll = true;
      else {
        o.hiBase = W2; o.hiPct = exempt && W2 > HP2 ? (W2 - HP2) / W2 : 1;
        o.taxGain = exempt && W2 > HP2 ? mulDiv(g, W2 - HP2, W2) : g;
        if (obj === 'right') { o.ltAmt = 0; o.lts = [{ n: '승계 조합원입주권 — 장기보유특별공제 없음(소득세법 §95② 괄호 「조합원으로부터 취득한 것은 제외」)', gain: o.taxGain, hold: 0, pct: 0, amt: 0 }]; }
        else { var hf2 = d.doneDate || I.acqDate, h2 = fullYears(hf2, I.saleDate), ok2 = t2 && (I.saleDate < '2020-01-01' || rs.nw >= 2), L2 = ltRateAt(h2, ok2 ? Math.floor(rs.nw + 1e-9) : 0, ok2, I.saleDate);
          o.ltAmt = fl(Math.max(0, o.taxGain) * L2.pct / 100); o.lts = [{ n: '승계조합원 신축주택(사용승인일 등 ~ 양도일)', gain: o.taxGain, from: hf2, to: I.saleDate, hold: h2, pct: L2.pct, t: L2.t, hp: L2.hold, rp: L2.res, amt: o.ltAmt, t2want: t2, t2ok: ok2 }]; }
      }
      F.push('승계조합원 : 취득가액 = 승계 대가(프리미엄 포함) + 낸 분담금 + 취득세 등 · ' + (obj === 'house' ? '신축 취득일 = 사용승인서 교부일·임시사용승인일·사실상 사용일 중 빠른 날(소령 §162①4호 · ⚠ 잔금청산일 대안 — 책 c2)' : '세율 보유기간 = 승계 취득일(잔금청산일)부터'));
    } else if (obj === 'cash') {
      if (origin === 'succ') {
        var sg = cash - Mn(d.succRefund) - rexp;
        o = { sale: cash, gain: sg, expense: rexp, acqShown: Mn(d.succRefund), taxGain: sg, ltAmt: 0, lts: [] };
        var hS = fullYears(I.acqDate, I.saleDate);
        if (hS >= 3 && sg > 0) { var LS = ltRateAt(hS, 0, false, I.saleDate); o.ltAmt = fl(sg * LS.pct / 100); o.lts.push({ n: '승계조합원 청산금(승계 취득일~청산금 양도일 · 예규 없음, 책 견해)', gain: sg, from: I.acqDate, to: I.saleDate, hold: hS, pct: LS.pct, t: 1, amt: o.ltAmt }); }
        F.push('⚠ 승계조합원 청산금 = 받은 청산금 − 승계 때 낸 환급예정액(사실상 증가분 과세) — 확립된 예규·판례 부족, 책 스스로 참고용(사전법규재산2023-450 2024.06.27 · 책 204~213쪽) [확인 필요]');
      } else o = BK.redevCash({ value: value, cash: cash, acq: acq, exp: exp, rexp: rexp, acqDate: I.acqDate, saleDate: I.saleDate, exempt: exempt, table2: t2, res: rs, hiBase: hiBase });
    } else {
      o = BK.redev({ mode: ct === 'recv' ? 'recv' : 'pay', sell: obj === 'right' ? 'right' : 'house', sale: sale, acq: acq, exp: exp, rexp: rexp, value: value, cash: ct === 'recv' || ct === 'pay' ? cash : 0,
        acqDate: I.acqDate, apprDate: conv, saleDate: I.saleDate, exempt: exempt, table2: t2, res: rs, hiBase: hiBase, prevType: pt, housePct: d.housePct,
        landInc: d.landInc && +d.landInc.std > 0 ? Object.assign({}, d.landInc, { doneDate: d.doneDate }) : null });
    }
    
    var rateFrom = I.acqDate;
    if (obj === 'house' && (origin === 'succ' || pt !== 'house')) rateFrom = d.doneDate || I.acqDate;
    var holdY = fullYears(rateFrom, I.saleDate);
    res.holdY = holdY; res.hold = span(rateFrom, I.saleDate); res.acqDate = rateFrom; res.rateFrom = rateFrom;
    var heavy = { on: false, why: obj === 'right' ? '조합원입주권 양도 — 중과 없음(소득세법 §104⑦ = 주택 양도만)' : '' };
    if (obj !== 'right') {
      heavy = heavyInfo(Object.assign({}, I, { kind: 'house', temp2: oneH && I.count === 2 }), holdY, exempt, rateFrom);
      if (obj === 'cash' && d.preNotice && heavy.on) heavy = { on: false, why: '조정대상지역 공고 전 청산금 지급 약정·계약금 수령 — 중과 배제(사전법규재산2022-258 등 · 책 199~200쪽 · 원문 미대조)' };
    }
    res.heavy = heavy;
    res.gain = o.gain; res.parts = o; res.exempt = !!o.exemptAll;
    res.whole = o.hiBase || sale; res.hi = exempt && !o.exemptAll;
    if (o.exemptAll) { Object.assign(res, { taxGain: 0, lt: { t: 0, pct: 0, amt: 0, why: '' }, income: 0, ded: 0, base: 0, cands: [], nat: 0, efile: 0, natPay: 0, loc: 0, total: 0, total10: 0 }); }
    else if (o.gain <= 0 && (o.taxGain || 0) <= 0) { Object.assign(res, { loss: true, taxGain: 0, lt: { t: 0, pct: 0, amt: 0, why: '' }, income: 0, ded: 0, base: 0, cands: [], nat: 0, efile: 0, natPay: 0, loc: 0, total: 0, total10: 0 }); }
    else {
      var ltAmt = o.ltAmt || 0, ltWhy = '';
      if (I.unreg) { ltAmt = 0; ltWhy = '미등기 — 배제'; }
      else if (heavy.on) { ltAmt = 0; ltWhy = '다주택 중과 — 배제(§95②)'; }
      res.taxGain = o.taxGain; res.lt = { amt: ltAmt, parts: o.lts || [], why: ltWhy, pct: o.lts && o.lts.length === 1 ? o.lts[0].pct : null };
      res.income = o.taxGain - ltAmt;
      res.ded = I.unreg ? 0 : Math.min(R.basicDed, Math.max(0, res.income));
      res.base = Math.max(0, res.income - res.ded);
      var RC = rdCands(kindR, holdY, I.saleDate, heavy, I.unreg, res.base);
      res.cands = RC.cands; res.rate = RC.best; res.table = RC.table; res.nat = RC.best.nat;
      res.red = 0; if (d.s77 && d.s77.on) s77apply(res, d, I, F);
      res.efile = I.efile ? Math.min(R.efile, res.nat - res.red) : 0;
      res.natPay = res.nat - res.red - res.efile;
      res.loc = Math.max(0, RC.best.loc - (res.locRed || 0));   
      res.total = res.natPay + res.loc;
      res.total10 = Math.floor(res.natPay / 10) * 10 + Math.floor(res.loc / 10) * 10;   
    }
    var out = { I: I, res: res, rd: { obj: obj, biz: biz, conv: CV, origin: origin, exempt: J, sp: spJ, cv: cvInfo, burden: bdn } };
    
    var others = (I.others || []).filter(function (x) { return x && +x.income > 0; });
    if (others.length && !res.exempt && !res.loss) {
      var its = [{ name: '이 자산', saleDate: I.saleDate, income: res.income || 0, k: (res.rate && res.rate.k) || 'b', unreg: !!I.unreg }];
      others.forEach(function (x, i) { its.push({ name: x.name || ('다른 양도 ' + (i + 1)), saleDate: x.saleDate || I.saleDate, income: Math.round(+x.income || 0), k: x.k || 'b', unreg: !!x.unreg }); });
      var MM = multi(its, I.saleDate); MM.efile = I.efile ? Math.min(R.efile, MM.nat) : 0; MM.natPay = MM.nat - MM.efile; MM.loc = Math.floor(MM.nat / 10); MM.total = MM.natPay + MM.loc; MM.split = splitPay(MM.natPay);
      out.multi = MM;
    }
    out.split = splitPay(res.natPay || 0);
    
    CV.cfm.forEach(function (x) { F.push(x); });
    F.push('권리변환일 = ' + conv + ' — ' + CV.basis + (CV.judge !== conv ? ' · 인가일 전 철거 → 비과세 판정일 = 철거일 ' + CV.judge + '(§89①4호 괄호)' : ''));
    F.push((origin === 'orig' ? '원조합원' : '승계조합원') + (d.origin === 'auto' || !d.origin ? ' 자동 판정(종전 취득일 ' + (origin === 'orig' ? '<' : '≥') + ' 권리변환일)' : ' 직접 고름'));
    if (!RD.isRight(biz)) F.push('⚠ ' + RD.BIZ[biz] + ' — 소득세법 §88 9호 조합원입주권이 아님 → 이 계산(§166) 대상이 아닐 수 있음 · 주택·토지 양도로 다시 확인');
    if (obj === 'right') F.push('세율 : 조합원입주권 단기세율 = 주택과 같음(§104①2·3호) · 보유기간 = 종전 취득일부터 통산(사전법령해석재산2021-1152 · 서면4팀-3967) · 다주택 중과 없음');
    if (obj === 'house') F.push('세율·한시배제 보유기간 = ' + (rateFrom === I.acqDate ? '종전 취득일부터(소령 §167의10 해당 호 괄호 「신축주택 … 기존건물 취득일부터 기산」)' : '사용승인일 등부터') + ' · 청산금 납부로 늘어난 부수토지는 신축 준공일부터(부동산거래관리-102) — 이 계산은 한 기간으로 봄');
    if (obj === 'house' && I.unreg) F.push('미등기 : 준공 후 이전고시 전이라 등기 못 한 신축 양도는 미등기 아님(집행기준 91-168-4, 사전법령해석재산2017-550 · 시행령 §168①2호 「법률의 규정으로 양도 당시 취득 등기가 불가능한 자산」 · 원문 확인) — 이 경우 미등기 체크를 끄세요');
    if (o.lossPart && o.lossPart.length) F.push('부분 양도차손 — ' + o.lossPart.join(', ') + ' : 손실 부분 장기보유특별공제 = 0, 다른 부분 차익과 합산(통산)해 양도차익 계산 [확인 필요]');   
    if (obj === 'house' && ct === 'pay' && rs.mid > 0 && t2) F.push('신축 청산금 납부 — 기존건물분 거주에 인가 후 멸실 전 거주를 넣음(종전주택 거주로 봄) [확인 필요]');
    if (obj === 'house' && ct === 'pay' && t2 && rs.nw < 2 && I.saleDate >= '2020-01-01') F.push('청산금납부분 : 신축 거주 2년 미만 → 표1(대법 2025두34147 2026.01.08 · 사전법규재산2022-1126)');
    if (obj === 'right' && t2) F.push('표2 판정 = 인가 후 멸실 전 거주 포함, 공제율 = 인가일까지 거주만(사전-2023-법규재산-0141 2023.11.30)');
    if (o.hiBase && o.hiBase !== sale) F.push('고가 판정 금액 = ' + o.hiBase.toLocaleString('ko-KR') + '원(' + (obj === 'cash' ? '권리가액 — 청산금 액수 아님 · 책 239쪽' : '입력값') + ')');
    if (d.landInc && +d.landInc.std > 0) F.push('⚠ 대지 증가분 장특 기산 : A 인가일(서면4팀-2702 2007.09.14 · §166⑤2호 가목 문언) / B 사용승인일(조심2014서4762 2014.12.03) — 지금 ' + (d.landInc.rule === 'B' ? 'B' : 'A(기본)') + ' · 세율 기산 = 사용승인일(부동산거래관리-102) · 분모(증가 토지 + 신축 건물 전체 기준시가 = 책 저자 제2안)');
    if (pt !== 'house') F.push('종전부동산 ' + ({ shop: '상가', land: '나대지', mixed: '겸용주택(주택 외 > 주택)' }[pt]) + ' — 부분별 장특(책 173~181쪽 예규) · 세율 기산(준공일 가능성) [확인 필요]');
    if (d.pair11 && d.pair11 !== 'none') F.push('1+1 입주권·2주택→1입주권 : 주택별 양도차익 안분 방법 = 조합원공급계약서 기재대로(서면법규재산2021-1176), 취득가액 = 종전 취득가액 × 해당 권리가액 ÷ 총 권리가액(기획재정부재산-627) — 금액은 그 1개 몫으로 넣으세요 [확인 필요]');
    if (d.route && d.route !== 'buy') F.push({ inh_same: '동일세대 상속', inh_sep: '별도세대 상속', gift_same: '동일세대 증여', gift_sep: '별도세대 증여' }[d.route] + ' : 취득일 = ' + (d.route.indexOf('inh') === 0 ? '상속개시일' : '증여받은 날(권리의무승계일 원칙)') + ', 취득가액 = ' + (d.route.indexOf('inh') === 0 ? '상속세 평가액' : '증여세 평가액(권리가액 + 납입액 + 프리미엄)') + (d.route.indexOf('same') > 0 ? ' · 동일세대면 비과세 보유·거주 통산' : '') + ' · 증여 후 5·10년 내 양도면 이월과세(§97의2) 따로 · 서면4팀-1348, 대법 2008두7472(책 377~399쪽 · 원문 미대조)');
    if (spJ) { F.push((spJ.ok ? '✓ ' : '✗ ') + spJ.law + ' 특례 ' + (spJ.ok ? '충족' : '미충족') + ' — 서류(특례적용신고서 §156의2⑫ · §156의3⑨)로 확인'); if (spJ.post) F.push(spJ.post.why); }
    if (obj === 'right' && J && J.ok) F.push('입주권 비과세 나목 3년·1년 경계일 = 초일 불산입으로 셈 [확인 필요]');
    if (I.nonres) F.push('비거주자 — 1세대1주택 비과세·표2 없음(§121② 단서, 시행령 §180의2①)');
    var ci = RD.countIncl({ type: 'right', biz: biz, rightAcq: origin === 'orig' ? conv : I.acqDate });
    if (obj === 'right') F.push('이 입주권의 다른 주택 양도 때 주택 수 산입 : ' + ci.why);
    F.push('지방소득세 = 양도소득세 산출세액(과세표준 × 세율)의 10%(지방세법 §103의3) · 납부할 세액 = 국세·지방세 각각 10원 미만 버림(국고금 관리법 §47① · 지방세기본법 §59(국고금 관리법 §47 준용) · 지방회계법 §55 · 원문 확인) · 조례 가감(§103의3④) 미반영');
    if (out.split) F.push('분할납부 가능 : 납부기한 지난 뒤 2개월 안에 ' + out.split.later.toLocaleString('ko-KR') + '원까지(소득세법 §112, 시행령 §175)');
    out.flags = F;
    return out;
  }
  
  function s77apply(r, d, I, F) {
    var s = d.s77 || {}, rate = [15, 20, 35, 45].indexOf(+s.rate) >= 0 ? +s.rate : 15;
    var nd = s.notifDate && s.notifDate < I.saleDate ? s.notifDate : I.saleDate, lim = addY(nd, -2);
    var ok = !!s.infra && I.saleDate <= '2026-12-31' && !!I.acqDate && I.acqDate <= lim && (d.obj !== 'right');
    var why = [];
    if (!s.infra) why.push('정비기반시설 수반 정비구역 · 사업시행자에게 양도 체크 필요');
    if (I.saleDate > '2026-12-31') why.push('2026.12.31. 이후 양도');
    if (!(I.acqDate <= lim)) why.push('취득일이 ' + nd + '부터 소급 2년(' + lim + ') 뒤');
    if (d.obj === 'right') why.push('입주권 양도엔 감면 없음(부동산거래관리-1164)');
    r.red = ok ? fl(r.nat * rate / 100) : 0; r.s77 = { ok: ok, rate: rate, red: r.red, nong: ok ? fl(r.red * 20 / 100) : 0, why: why.join(' · ') };
    var lm7 = (s.locMode || YS.locDefault(I.saleDate));
    r.locRed = ok && r.red > 0 && lm7 === 'law' ? Math.floor(r.red / 10) : 0; if (r.locRed && r.loc != null) r.loc = Math.max(0, r.loc - r.locRed);
    if (r.natPay != null) { r.natPay = r.nat - r.red - (r.efile || 0); r.total = r.natPay + r.loc; }
    F.push('조특법 §77①2호 감면 ' + (ok ? rate + '% 적용 ' + r.red.toLocaleString('ko-KR') + '원' : '미적용 — ' + why.join(' · ')) + ' · 농어촌특별세 = 감면세액 × 20% ' + (ok ? r.s77.nong.toLocaleString('ko-KR') + '원(납부세액에 안 넣음 · 농특세법 §5①1호)' : '') + (ok && r.locRed ? ' · 지방소득세 감면 ' + r.locRed.toLocaleString('ko-KR') + '원(감면액 10% · 지방세특례제한법 §167의2① · 원문 확인)' : '') + ' · 연간 감면 한도(조특법 §133) 미반영 [확인 필요]');
  }


  
  var YS = {};
  var won0 = function (v) { return Math.round(v || 0).toLocaleString('ko-KR') + '원'; };
  YS.HELP = {
    reform26: '2026 세제개편안 정부안 가정(참 · 국회 미통과 · 기본 끔 = 현행법) — 중과 한시 완화(2026년 양도분 특례 신고 때 · 2027 · 2028, 보유 2년↑), 장기거주 소득공제(2028~), 기본공제 2,500만원(2027~), 비사업용 토지 +20%p·장특 배제(2028~) · 감면 칸 §71의3 고령 1주택 · §97의11 매입임대 아파트 · §30의8 제3자 사업승계는 이 칸을 켜야 적용',
    resCredit: '거주기간 인정특례(소득령 §159의4 신설안 · reform26 + 2028.1.1. 이후 양도 주택 · 공제율 산정에만) — move 부득이한 사유 주거이전 년(최장 3) · spec 특례주택(인구감소지역 등)과 함께 보유한 년 · redev 재개발·재건축 공사기간 년(1/2 인정) · rent 등록임대주택 임대기간 년(연 2%, 최대 30%)',
    sp: '① 1세대1주택 특례 판정 — type : t2 일시적 2주택(§155①) · inh 상속주택(§155②) · coinh 공동상속 소수지분(§155③) · care 동거봉양(§155④) · marry 혼인(§155⑤) · heritage 국가유산(§155⑥) · rural 농어촌주택(§155⑦) · unavoid 수도권 밖 부득이(§155⑧) · rent 장기임대 거주주택(§155⑳) / (재개발 r3·r4·r5·b2·b3 = 종전 RD.special)',
    'sp.t2': 'oldAcq 종전주택 취득일(기본 = acqDate) · newAcq 신규주택 취득일 · oldAdj 신규 취득일 현재 종전주택 조정대상지역 · newAdj 신규주택 조정대상지역 · preNotice 공고일 이전 신규 취득·계약금 지급 · waive1y §154①1·2가·3호 사유(1년 요건 없음) · late3y §155⑱ 사유(매각의뢰·경매·공매·현금청산·매도청구 소송) · relocate §155⑯ 공공기관·법인 지방 이전(3년 → 5년) · rule current(기본 · 현행 문언) | prev3(2026.9.30. 판 3년)',
    'sp.inh': 'inhD 상속개시일 · genAcq 일반주택 취득일(기본 = acqDate · 상속개시 당시 보유분만) · gift2y 상속개시 전 2년 안 피상속인에게 증여받은 일반주택 · sameHH 상속개시 당시 동일세대 · careBefore 동거봉양 합가 전부터 보유 · list[{hold, res, live, std}] 피상속인 주택 여럿이면 선순위 판정(pick = 상속받은 주택 번호)',
    'sp.coinh': 'myPct 본인 지분 % · maxPct 최대 지분 % · tieLive 최대지분 같을 때 거주 여부 · tieOldest 최연장자 여부',
    'sp.care': 'mergeD 합가일 · age60 직계존속 60세 이상(한 사람 이상) 또는 요양급여 · bothOne 각 1주택 보유',
    'sp.marry': 'marryD 혼인일 · bothOne 각 1주택(또는 1주택 직계존속 봉양 무주택자)',
    'sp.rural': 'ruralKind inh 상속(피상속인 5년 거주) | farmOut 이농(5년 거주) | farmIn 귀농 · ruralAcq 농어촌주택 취득일(귀농 = 5년 안 양도) · area 수도권 밖 읍(도시지역 밖)·면 · res5 5년 거주',
    'sp.unavoid': 'resolveD 부득이한 사유 해소일 · outCap 수도권 밖 주택',
    'sp.rent': 'res2 거주주택 보유 중 거주 2년 이상 · reg 양도일 현재 사업자등록 + 민간임대 등록 · rent5 임대료 증가 5% 이하 (판정만 · 서류 확인)',
    hold: '④ 보유·거주기간 기산 — kind buy | inh 상속 | self 자가건설 · decAcqD 피상속인 취득일(세율 보유기간 · §104②1호) · sameHH 동일세대 상속(비과세 보유·거주 통산 · §154⑧3호) · sameFrom 동일세대 보유 시작일(기본 decAcqD) · sameRes 동일세대 거주(년) · nrConv {on, convD} 비거주자 → 거주자(§154⑧2호 · ① 3년) · rebuild {on, origAcqD, origRes} 멸실 재건축 통산(§154⑧1호) · convHouseD 주택 외 건물 주거용 전환일(§154⑤) · resWaive none | rent5 건설임대 5년(①1호) | expr 수용(①2호가) | abroad 1년 이상 국외 취학·근무(①2호다) | unavoid 1년 이상 거주 부득이(①3호) | preAdj 조정 공고 전 무주택 계약(①5호 · 거주만) · exprNoticeD 사업인정고시일(expr)',
    hx2: '② 중과 제외·주택 수 제외 — excl 중과 제외 사유 코드(YS.HEAVY_EXCL) · inhD(7호) · mortD(8호) · suitD(2주택 7호 판결 확정일) · self12 이 주택이 §167의3①12호 · n12 다른 주택 중 12호 수 · permit {type na 토지거래허가 대상 | da 비대상, applyD 허가 신청일, permitOK 허가 받음, contractD 계약·계약금일, region6m 표 지역(6개월)} → 한시배제 12의2호 나·다목 날짜 판정',
    cost: '③ 취득가액·필요경비 — mode real 실지거래가액(기본) | trade 매매사례가액 | appr 감정가액 | conv 환산취득가액 | std 기준시가 · acqExp 취득 부대비용(취득세 등) · capex 자본적지출 · sellCost 양도비 · saleStd 양도 당시 기준시가 · acqStd 취득 당시 기준시가 · depr 사업소득 필요경비 산입 감가상각비(§97③) · deemedRate 개산공제율(기본 = 토지·건물 3% · 미등기 0.3% · 지상권·전세권 7% · 그 밖 1%) · expr {on, comp 보상액, compStd 보상액 산정 기초 기준시가}(§164⑨) · newBuild {on, kind new|ext, buildD 신축·증축일, area 증축 바닥면적, bldVal 가산세 대상 건물 환산·감정가액(기본 = 취득가액 전체)} · penExempt keep(기본 · 비과세여도 가산) | drop',
    mix: '⑤ 겸용주택 — on · houseArea 주택 연면적 · otherArea 주택 외 연면적 · houseValPct 주택 부분 가액 비율 %(기본 = 연면적 비율) · (부수토지 배율 자동 = landX.zone capRes 3배 | capGreen 5배 | outCap 5배 | nonUrban 10배)',
    relief: '⑥⑦ 조특법 감면 — s69 {on, farmY 자경 연수, reside 재촌, transfer3 경영이양 직불 공사·농업법인 양도(3년), inclD 주거지역 등 편입일, cityInclOver3 시 주거·상업·공업 편입 3년 지남(감면 제외), stdAcq, stdIncl, stdSale 기준시가} · s77 {on, type 1 공익사업 | 3 수용, notifD 사업인정고시일, bondPct 채권 비율 %, bondRate 20|35|45, farm 자경농지(농특세 비과세)} · etc [{law, rate %, income 감면소득금액, group A|B|none, nongFree}] · priorYear {A, B} 같은 해 이미 받은 감면 · prior4y {A, B} 직전 4개 과세기간 감면 · locMode none(기본 · 지방소득세 감면 미반영) | same',
    sec: '⑧ 주식·기타자산·파생 — kind stock | other | deriv | trust · type major 대주주 | minor 소액(장외) | foreign 국외주식 · sme 중소기업 · market kospi|kosdaq|konex|unlisted · pct 직전 사업연도 말 지분율 % · value 시가총액(원) → 대주주 자동(§157) · otherType goodwill|member|special|reCorp|ichuk · nbHeavy 비사업용 토지 50% 이상 법인(§104①9호) · dedUsed 같은 해 같은 군에서 이미 쓴 기본공제 · lossSame 같은 해 같은 군 양도차손 · derivRate 10(기본 · 탄력세율 §167의9) | 20',
    pen: '⑨ 가산세 — file ok | none 무신고 | under 과소신고 · fraud gen | fraud 부정 | offshore 역외 · filedTax 과소신고 때 신고한 납부세액 · dueD 법정신고·납부기한(기본 = 예정신고기한 BK.presetDue) · payD 실제 납부일 · noticeD 납부고지일 · designD 지정납부기한 · lateD 기한 후 신고일 · amendD 수정신고일 · preTax 이미 낸 세액(예정신고 등) · locOn 지방소득세 가산세도(지방세기본법 §53~§55 · 2026-11-16) · loc 지방소득세(기본 = 계산값) · locFiledTax 신고한 지방소득세 · locDueD 지방 기한(기본 = 국세 기한 + 2개월) · locPayD 지방 납부일 · locNoticeD 지방 고지일',
    bunAdj: '분양권 — 2018.1.1.~2021.5.31. 양도 조정대상지역 분양권 50%(옛 §104①4호 · 참/거짓 · 2026-11-16)',
    nb: '⑩ 비사업용 토지 판정 — jimok farm 농지 | forest 임야 | ranch 목장 | bare 나대지·잡종지 | houseLand 주택부수토지 | villa 별장 · biz [[시작, 끝]] 사업용으로 본 기간(농지 = 재촌·자경, 임야 = 재촌, 목장 = 축산, 나대지 = 재산세 별도합산·분리과세 등) · unavoid [[시작, 끝]] 부득이 사유 기간(§168의14①) · saleDeem 판정 양도일(경매 최초 기일 등 §168의14②) · uncond 무조건 사업용 코드(YS.NB_UNCOND) · decInhD 상속·증여일(코드 1의2·4나) · notifD 사업인정고시일(3가·3나) · designated 지정지역(§104④3호 +10%p) · designPre 지정 공고 전 계약'
  };
  YS.HEAVY_EXCL = {
    '2': ['장기임대주택(§167의3①2호)', '서류 판정 — 2026.10.1. 개정 문언(가·나목) [확인 필요]'],
    '3': ['감면대상 장기임대주택(§167의3①3호 · 조특법 §97·§97의2·§98, 5년 이상 임대 국민주택)', '서류 판정'],
    '4': ['장기사원용 주택(§167의3①4호 · 무상제공 10년 이상)', '서류 판정'],
    '5': ['조특법 감면주택(§167의3①5호 · §77, §98의2·§98의3, §98의5~§98의8, §99, §99의2, §99의3)', '서류 판정'],
    '6': ['국가유산주택(§167의3①6호)', '서류 판정'],
    '7': ['상속받은 주택 5년 이내(§167의3①7호)', 'inhD'],
    '8': ['저당권 실행·대물변제 취득 3년 이내(§167의3①8호)', 'mortD'],
    '8의2': ['장기어린이집(§167의3①8호의2)', '서류 판정'],
    '10': ['1~8의2호 주택 외 1주택만 보유 — 그 1주택(§167의3①10호 · 2주택 §167의10①10호)', '서류 판정'],
    '11': ['조정대상지역 공고일 이전 매매계약·계약금 수령(§167의3①11호 · §167의10①11호)', '서류 판정'],
    '2h3': ['2주택 — 취학·근무·질병 등 부득이 다른 시·군 이전 주택(§167의10①3호)', '서류 판정 · 2주택만'],
    '2h4': ['2주택 — §155⑧ 수도권 밖 부득이 주택(§167의10①4호)', '서류 판정 · 2주택만'],
    '2h7': ['2주택 — 소유권 소송 중·판결 확정 3년 이내(§167의10①7호)', 'suitD · 2주택만']
  };
  YS.NB_UNCOND = {
    '1의2': '직계존속·배우자가 8년 이상 재촌·자경한 농지·임야·목장을 상속·증여(양도 당시 도시지역 — 녹지·개발제한구역 밖 — 제외 · §168의14③1의2호)',
    '3가': '협의매수·수용 — 사업인정고시일 2006.12.31. 이전(§168의14③3호가)',
    '3나': '협의매수·수용 — 취득일(상속 = 피상속인 취득일)이 사업인정고시일부터 5년 이전(§168의14③3호나)',
    '4가': '종중 농지(2005.12.31. 이전 취득 · §168의14③4호가)',
    '4나': '상속 농지(도시지역 편입) 상속개시일부터 5년 이내 양도(§168의14③4호나)',
    '5': '그 밖 재정경제부령 부득이 사유(§168의14③5호 · 소득칙 §83의5)'
  };
  var MD = function (s, k) { return addMonth(s, k); };
  var minD = function (a, b) { return !a ? b : !b ? a : a < b ? a : b; };
  
  BK.exprStd = function (q) { var low = Math.min(+q.comp, +q.compStd); return low < +q.std ? +q.std - (+q.std - low) : +q.std; };
  
  
  
  YS.locDefault = function (saleDate) { return saleDate && saleDate >= '2015-01-01' && saleDate <= '2026-12-31' ? 'law' : 'none'; };
  
  YS.t2Years = function (q, saleDate, rule) {
    var adj = !!q.oldAdj && !!q.newAdj && !q.preNotice, na = q.newAcq || '';
    var both = function (from) { return adj && (!from || (!!na && na >= from)); };
    if (saleDate >= '2026-10-01') {
      if (rule === 'prev3') return { y: 3, why: '2026.9.30. 판 §155① 3년(비교값)' };
      if (both('2026-08-04')) return { y: 2, why: '현행 §155①1호 — 조정대상지역 종전주택 보유 중 2026.8.4. 이후 조정대상지역 신규 취득 → 2년(부칙 제36737호 §2① · 원문 확인)', cur: true };
      return { y: 3, why: adj ? '조정→조정이지만 신규 취득 ' + (na || '?') + ' = 2026.8.3. 이전(또는 그 전 계약금) → 종전 §155① 3년(부칙 제36737호 §2② · 원문 확인)' : '현행 §155①2호 → 3년', cur: true };
    }
    if (saleDate >= '2023-01-12') return { y: 3, why: '2023.1.12. 이후 양도 — 지역 구분 없이 3년(2023.2.28. 개정 · 부칙 제33267호 §8 · 원문 확인)' };
    if (saleDate >= '2022-05-10') return both('2018-09-14') ? { y: 2, why: '2022.5.10.~2023.1.11. 양도 — 조정→조정 2년(전입 요건 없음 · 2022.5.31. 판 §155①2호 · 부칙 제32654호 §3 · 원문 확인)', old: true } : { y: 3, why: '2022.5.10.~2023.1.11. 양도 3년' + (adj ? '(신규 2018.9.13. 이전 취득 = 종전 규정 · 부칙 제29242호 §2② · 원문 확인)' : '') + '(원문 확인)', old: true };
    if (saleDate >= '2018-10-23') {
      if (saleDate >= '2020-02-11' && both('2019-12-17')) return { y: 1, why: '2020.2.11.~2022.5.9. 양도 + 2019.12.17. 이후 조정→조정 신규 취득 — 1년 + 1년 안 세대전원 전입(부칙 제30395호 §15 · 원문 확인)', old: true, move1y: true };
      if (both('2018-09-14')) return { y: 2, why: '2018.10.23. 이후 양도 + 2018.9.14. 이후 조정→조정 신규 취득 — 2년(부칙 제29242호 §2 · 원문 확인)', old: true };
      return { y: 3, why: '3년(2018.10.23. 판 §155① · 원문 확인)', old: true };
    }
    if (saleDate >= '2012-06-29') return { y: 3, why: '2012.6.29. 이후 양도 3년(부칙 제23887호 §2 · 원문 확인)', old: true };
    if (saleDate >= '2008-11-28') return { y: 2, why: '2008.11.28.~2012.6.28. 양도 2년(부칙 제21138호 §2 · 원문 확인)', old: true };
    if (saleDate >= '2002-03-30') return { y: 1, why: '2002.3.30.~2008.11.27. 양도 1년(2002.3.30. 판 · 부칙 제17555호 · 원문 확인 · 그때 경과조치는 계산 안 함)', old: true };
    return { y: 2, why: '2002.3.29. 이전 양도 2년(부칙 제17555호 ③ 「종전 2년」 · 원문 확인)', old: true };
  };
  YS.pickSenior = function (list) {   
    var L = (list || []).map(function (x, i) { return Object.assign({ i: i }, x); });
    L.sort(function (a, b) { return (+b.hold || 0) - (+a.hold || 0) || (+b.res || 0) - (+a.res || 0) || (b.live ? 1 : 0) - (a.live ? 1 : 0) || (+b.std || 0) - (+a.std || 0); });
    return L.length ? L[0].i : -1;
  };
  YS.sp155 = function (sp, I) {
    var L = [], ok = true, T = sp.type, sd = I.saleDate, dual = null, law = '';
    var st = function (t, k, w) { L.push({ t: t, ok: !!k, why: w || '' }); ok = ok && !!k; return !!k; };
    if (T === 't2') {
      law = '소령 §155①';
      var oa = sp.oldAcq || I.acqDate, y1 = oa ? addY(oa, 1) : '';
      var no1y = sd < '2012-06-29';   
      st('종전주택 취득일부터 1년 이상 지난 뒤 신규주택 취득', no1y || !!sp.waive1y || !!sp.relocate || (!!sp.newAcq && !!y1 && sp.newAcq >= y1), no1y ? '2012.6.28. 이전 양도 — 1년 요건 없음(그때 §155① 문언)' : sp.waive1y ? '§154①1호·2호가목·3호 사유 — 1년 요건 없음' : sp.relocate ? '§155⑯ — 1년 요건 없음' : '신규 취득일 ' + (sp.newAcq || '?') + ' · 기준 ' + (y1 || '?') + ' 이후');
      if (I.hold && I.hold.kind === 'inh' && I.hold.sameHH) {   
        var dA = I.hold.decAcqD || '', alt = dA && sp.newAcq ? (sp.newAcq >= addY(dA, 1)) : null, cur = !!sp.newAcq && !!y1 && sp.newAcq >= y1;
        L.push({ t: '⚠ 1년 요건 기산일 — 동일세대 상속주택', ok: null, why: '상속개시일(취득일 칸)부터 1년으로 판정(조문 문언 · 소령 §162①5호) · §154⑧3호 통산 = §154① 보유·거주기간에만 적힘 · 피상속인 취득일과 합치는지 예규·심판·판례 근거 못 찾음 [확인 필요]' + (alt !== null && alt !== cur ? ' · 피상속인 취득일 ' + dA + ' 기준이면 ' + (alt ? '충족' : '미충족') + ' — 결론 갈림' : '') });
      }
      var YY = YS.t2Years(sp, sd, sp.rule), yrs = YY.y; if (sp.relocate && yrs === 3) yrs = 5;
      var lim = sp.newAcq ? addY(sp.newAcq, yrs) : '';
      st('신규 취득일부터 ' + yrs + '년 이내 종전주택 양도', !!sp.late3y || (!!lim && sd <= lim), sp.late3y ? '§155⑱ 사유(매각의뢰·경매·공매·현금청산·매도청구 소송) — 기한 지나도 인정' : (lim ? '기한 ' + lim + ' · ' + YY.why + (sp.relocate && yrs === 5 ? ' · §155⑯ 5년' : '') : '신규주택 취득일 입력 필요'));
      if (YY.move1y) L.push({ t: '신규주택 1년 안 세대전원 전입', ok: null, why: '2020.2.11.~2022.5.9. 양도분 요건(§155①2호가목) — 서류 확인' });
      if (YY.cur && yrs === 2 && !sp.late3y) {   
        var lim3 = addY(sp.newAcq, 3), ok3 = sd <= lim3;
        if (ok3 !== (sd <= lim)) L.push({ t: '참고 : 옛 3년이면 ' + (ok3 ? '충족' : '미충족'), ok: null, why: '신규 2026.8.4. 이후 취득이라 현행 2년 적용(부칙 제36737호 §2①) — 2026.8.3. 이전 계약금 지급 증빙이 있으면 preNotice 체크 → 3년' });
      }
    } else if (T === 'inh') {
      law = '소령 §155②';
      var inhD = sp.inhD || '', ga = sp.genAcq || I.acqDate;
      st('일반주택 = 상속개시 당시 보유 주택', !!inhD && !!ga && ga <= inhD, '일반주택 취득일 ' + (ga || '?') + ' · 상속개시일 ' + (inhD || '?') + ' (상속개시 뒤 취득 일반주택 = 대상 아님)');
      st('상속개시 전 2년 안 피상속인에게 증여받은 주택 아님', !sp.gift2y, '');
      if (sp.sameHH) st('동일세대 상속 — 동거봉양 합가 전부터 보유한 주택만 상속주택', !!sp.careBefore, '§155② 단서');
      if (sp.list && sp.list.length > 1) { var pk = YS.pickSenior(sp.list); st('선순위 상속주택(소유기간 → 거주기간 → 상속개시 당시 거주 → 기준시가)', pk === (+sp.pick || 0), '선순위 = ' + (pk + 1) + '번째 주택 · 상속받은 것 = ' + ((+sp.pick || 0) + 1) + '번째'); }
    } else if (T === 'coinh') {
      law = '소령 §155③';
      var my = +sp.myPct || 0, mx = +sp.maxPct || 0, isMax = my >= mx && my > 0;
      var owner = isMax && (my > mx || sp.tieLive || sp.tieOldest);
      st('본인 = 공동상속주택 소유자로 보는 사람 아님(소수지분자)', !owner, '본인 지분 ' + my + '% · 최대 지분 ' + mx + '%' + (isMax && my === mx ? ' · 최대지분 같음 → 거주자 → 최연장자 순' : ''));
      if (sp.sameHHinh) dual = '⚠ 동일세대원에게서 상속받은 공동상속주택 소수지분 : 국세청 서면-2021-법규재산-0843(2023.09.08. · §155② 단서 동거봉양 합가 때만 특례) · 사전법령해석재산2021-199(2021.05.31.) 특례 불가 / 조심2018중424(2018.04.19.) 가능 — 기본 = 국세청(불가)';
      if (sp.sameHHinh) st('동일세대원 상속 아님(국세청 해석 기본)', false, '⚠ 위 두 결론');
    } else if (T === 'care') {
      law = '소령 §155④';
      var md = sp.mergeD || '', cy = sd >= '2018-02-13' ? 10 : sd >= '2009-02-04' ? 5 : 2;   
      st('1주택 세대 + 1주택 60세 이상 직계존속(배우자 직계존속, 요양급여 60세 미만 포함) 합가', !!sp.age60 && sp.bothOne !== false, '');
      st('합가일부터 ' + cy + '년 이내 먼저 양도하는 주택', !!md && sd <= addY(md, cy), md ? '기한 ' + addY(md, cy) : '합가일 입력 필요');
    } else if (T === 'marry') {
      law = '소령 §155⑤';
      var mr = sp.marryD || '', my2 = sd >= '2024-11-12' ? 10 : sd >= '2009-02-04' ? 5 : 2;   
      st('1주택자끼리 혼인(또는 1주택 직계존속 봉양 무주택자와 혼인)', sp.bothOne !== false, '');
      st('혼인일부터 ' + my2 + '년 이내 먼저 양도하는 주택', !!mr && sd <= addY(mr, my2), mr ? '기한 ' + addY(mr, my2) : '혼인일 입력 필요');
    } else if (T === 'heritage') {
      law = '소령 §155⑥'; st('지정·등록 국가유산 주택 + 일반주택 각 1개 — 일반주택 양도', true, '서류 확인');
    } else if (T === 'rural') {
      law = '소령 §155⑦';
      st('수도권 밖 읍(도시지역 밖)·면 소재 주택', !!sp.area, '');
      var rk = sp.ruralKind || 'inh';
      if (rk === 'inh') st('상속주택 — 피상속인 취득 후 5년 이상 거주', !!sp.res5, '');
      else if (rk === 'farmOut') st('이농주택 — 이농인 취득 후 5년 이상 거주', !!sp.res5, '');
      else { var r5 = sp.ruralAcq ? addY(sp.ruralAcq, 5) : ''; st('귀농주택 취득일부터 5년 이내 일반주택 양도', !!r5 && sd <= r5, r5 ? '기한 ' + r5 + ' · 귀농 후 3년 영농 사후관리(§155⑫)' : '귀농주택 취득일 입력 필요'); }
    } else if (T === 'unavoid') {
      law = '소령 §155⑧';
      st('부득이한 사유로 취득한 수도권 밖 주택', !!sp.outCap, '');
      st('사유 해소일부터 3년 이내 일반주택 양도', !!sp.resolveD && sd <= addY(sp.resolveD, 3), sp.resolveD ? '기한 ' + addY(sp.resolveD, 3) : '해소일 입력 필요(해소 전이면 해소 예정일)');
    } else if (T === 'rent') {
      law = '소령 §155⑳';
      st('거주주택 보유기간 중 거주 2년 이상', !!sp.res2, '');
      st('양도일 현재 장기임대주택 사업자등록 + 민간임대주택 등록 임대 중', !!sp.reg, '2020.7.10. 이전 등록 신청 등 장기임대주택 범위(§155⑳ 괄호, §167의3①2호) 서류 확인');
      st('임대료 등 증가율 5% 이하', !!sp.rent5, '');
    } else return null;
    if (I.count !== 2 && T !== 'coinh') L.push({ t: '주택 수', ok: null, why: '⚠ 주택 수 칸 ' + I.count + ' — 특례는 2주택(일반주택 + 특례주택)일 때 1주택으로 봄 · 3주택 이상 겹침은 판정 안 함' });
    return { type: T, law: law, ok: ok, steps: L, dual: dual };
  };
  
  YS.heavyExcl = function (h, I) {
    var c = h.excl, E = YS.HEAVY_EXCL[c]; if (!E) return null;
    var sd = I.saleDate, ok = true, why = E[0];
    if (/^2h/.test(c) && I.count !== 2) return { ok: false, why: E[0] + ' — 2주택일 때만(지금 ' + I.count + '주택)' };
    if (c === '7') { ok = !!h.inhD && sd <= addY(h.inhD, 5); why += ok ? ' · 상속일 ' + h.inhD + ' + 5년 안' : ' — 상속받은 날부터 5년 지남 또는 상속일 없음'; }
    if (c === '8') { ok = !!h.mortD && sd <= addY(h.mortD, 3); why += ok ? ' · 취득일 ' + h.mortD + ' + 3년 안' : ' — 취득일부터 3년 지남 또는 날짜 없음'; }
    if (c === '2h7') { ok = !h.suitD || sd <= addY(h.suitD, 3); why += h.suitD ? ' · 판결 확정 ' + h.suitD + ' + 3년' + (ok ? ' 안' : ' 지남') : ' · 소송 진행 중'; }
    
    var steps = null, dual = null, judged = false, has = function (v) { return v !== undefined && v !== null && v !== ''; };
    if (c === '2' && h.lease && Object.keys(h.lease).length) { var LJ = YS.leaseJudge(h.lease, I, '2'); ok = LJ.ok; steps = LJ.steps; judged = true; }
    if (c === '3' && (has(h.y5) || h.lease)) { var LJ3 = YS.leaseJudge(Object.assign({}, h.lease || {}, { y5: h.y5 }), I, '3'); ok = LJ3.ok; steps = LJ3.steps; judged = true; }
    if (c === '4' && has(h.freeY)) { ok = +h.freeY >= 10; why += ' · 무상 제공 ' + h.freeY + '년(10년 이상)'; judged = true; }
    if (c === '8의2' && has(h.dcY)) { var e6 = h.dcEnd ? MD(h.dcEnd, 6) : ''; ok = +h.dcY >= 5 && (!h.dcEnd || sd <= e6); why += ' · 어린이집 ' + h.dcY + '년(5년 이상)' + (h.dcEnd ? ' · 사용 끝 ' + h.dcEnd + ' + 6개월 = ' + e6 + (sd <= e6 ? ' 안' : ' 지남') : ' · 사용 중'); judged = true; }
    if (c === '11' && h.noticeD) { ok = !!h.conD && h.conD <= h.noticeD && sd >= '2018-08-28'; why += ' · 공고일 ' + h.noticeD + ' · 계약·계약금 ' + (h.conD || '?') + (sd < '2018-08-28' ? ' · 2018.8.27. 이전 양도는 이 호 없음' : ''); judged = true; }
    if (c === '2h3' && h.need) { var N = h.need; ok = N.same !== false && +N.std > 0 && +N.std <= 3e8 && +N.resY >= 1 && (!N.endD || sd <= addY(N.endD, 3)); why += ' · 같은 시·군 ' + (N.same !== false ? '○' : '×') + ' · 취득 당시 기준시가 ' + won0(+N.std || 0) + '(3억원 이하) · 거주 ' + (N.resY || 0) + '년(1년 이상) · 해소일 ' + (N.endD ? N.endD + ' + 3년' : '해소 전'); judged = true; }
    if (c === '2h5') { var my = sd >= '2018-04-01' ? 10 : 5; ok = sd < '2023-02-28' && !!h.mergeD && sd <= addY(h.mergeD, my); why += sd >= '2023-02-28' ? ' — 2023.2.28. 이후 양도 : 이 호 삭제 → §155④ 특례(15호)로' : ' · 합가일 ' + (h.mergeD || '?') + ' + ' + my + '년'; judged = true; }
    if (c === '2h6') { ok = sd < '2023-02-28' && !!h.marryD && sd <= addY(h.marryD, 5); why += sd >= '2023-02-28' ? ' — 2023.2.28. 이후 양도 : 이 호 삭제 → §155⑤ 특례(15호)로' : ' · 혼인일 ' + (h.marryD || '?') + ' + 5년'; judged = true; }
    if (c === '2h8') { ok = sd < '2023-02-28' && !!h.newAcq && (!!h.late3y || sd <= addY(h.newAcq, 3)); why += sd >= '2023-02-28' ? ' — 2023.2.28. 이후 양도 : 이 호 삭제 → §155① 특례(15호)로' : ' · 신규 취득 ' + (h.newAcq || '?') + ' + 3년' + (h.late3y ? '(매각의뢰·경매·공매 — 기한 예외)' : '');
      var oa = h.oldAcq || I.acqDate; if (ok && h.newAcq && oa && h.newAcq < addY(oa, 1)) dual = '⚠ 옛 §167의10①8호 : 종전주택 취득 1년 안에 신규 취득 — 사전-2021-법령해석재산-0869(2021.12.31.) 중과 / 사전-2019-법령해석재산-0603(2019.12.3.) 적용 · 기본 = 문언(1년 요건 없음 → 중과 제외) [확인 필요]';
      judged = true; }
    if (judged && I._hxArt) why += ' · ' + I._hxArt;
    var RX = { ok: ok, why: why + (!judged && E[1] && /서류/.test(E[1]) ? ' — ' + E[1] : '') }; if (steps) RX.steps = steps; if (dual) RX.dual = dual; return RX;
  };
  YS.transit = function (p, saleDate) {   
    var L = [], ok = true, m = p.region6m ? 6 : 4, st = function (t, k, w) { L.push({ t: t, ok: !!k, why: w || '' }); ok = ok && !!k; };
    if (p.type === 'na') {
      st('2026.5.9.까지 토지거래허가 신청', !!p.applyD && p.applyD <= '2026-05-09', '신청일 ' + (p.applyD || '?'));
      st('토지거래허가 받음', !!p.permitOK, '');
      st('매매계약 체결·계약금 수령(증빙)', !!p.contractD, '계약일 ' + (p.contractD || '?'));
      if (p.contractD) { var lim = p.contractD >= '2026-05-10' ? (p.region6m ? '2026-11-09' : '2026-09-09') : MD(p.contractD, m);
        st('기한 내 양도', saleDate <= lim, '기한 ' + lim + (p.contractD >= '2026-05-10' ? '(2026.5.10. 이후 계약 — 나목4) 단서)' : '(계약일부터 ' + m + '개월)')); }
    } else {
      st('2026.5.9.까지 매매계약 체결·계약금 수령(증빙)', !!p.contractD && p.contractD <= '2026-05-09', '계약일 ' + (p.contractD || '?'));
      if (p.contractD) { var lim2 = MD(p.contractD, m); st('계약일부터 ' + m + '개월 이내 양도', saleDate <= lim2, '기한 ' + lim2); }
    }
    return { ok: ok, steps: L, law: '소령 §167의10①12의2호 ' + (p.type === 'na' ? '나목' : '다목') };
  };
  
  YS.cost = function (I) {
    var q = I.cost, mode = q.mode || 'real', F = [], D = [], o = { mode: mode };
    var Mn = function (v) { return Math.round(+v || 0); };
    var saleStd = Mn(q.saleStd), acqStd = Mn(q.acqStd);
    if (q.expr && q.expr.on && saleStd > 0) { var es = BK.exprStd({ std: saleStd, comp: Mn(q.expr.comp) || saleStd, compStd: Mn(q.expr.compStd) || saleStd }); if (es !== saleStd) F.push('수용 양도 당시 기준시가 = MIN(기준시가 ' + won0(saleStd) + ', 보상액, 보상액 산정 기초 기준시가) = ' + won0(es) + '(시행령 §164⑨1호)'); saleStd = es; o.saleStd = es; }
    var kd = I.kind, dr = q.deemedRate != null ? +q.deemedRate : (kd === 'right2' ? 7 : (kd === 'house' || kd === 'land' || kd === 'nonbiz' || kd === 'bunyang' || kd === 'ipju') ? (I.unreg ? 0.3 : 3) : 1);
    if (q.deemedRate == null) D.push('개산공제율 ' + dr + '%(시행령 §163⑥ · ' + (dr === 3 ? '토지·건물' : dr === 0.3 ? '미등기' : dr === 7 ? '지상권·전세권·등기임차권' : '그 밖 자산') + ')');
    var deemed = Math.floor(acqStd * dr / 100), capex = Mn(q.capex), sellC = Mn(q.sellCost), aex = Mn(q.acqExp), depr = Mn(q.depr);
    var acq = I.acq, exp;
    if (mode === 'std') {
      if (!(saleStd > 0 && acqStd > 0)) { F.push('기준시가 방식 : 양도·취득 당시 기준시가 둘 다 필요 — 입력 취득가액으로 계산'); return null; }
      o.sale = saleStd; acq = acqStd; exp = deemed; o.deemed = deemed;
      F.push('기준시가 방식 : 양도가액 = 양도 당시 기준시가, 취득가액 = 취득 당시 기준시가(소득세법 §100①) · 필요경비 = 개산공제 ' + dr + '%(§97②2호, 시행령 §163⑥)');
      if (depr) F.push('감가상각비 ' + won0(depr) + ' : 기준시가 방식이라 취득가액에서 빼지 않음(책 649~651 · §97③ 문언은 「제2항에 따라 필요경비를 계산할 때」 [확인 필요])');
    } else if (mode === 'conv') {
      if (!(saleStd > 0 && acqStd > 0)) { F.push('환산취득가액 : 양도·취득 당시 기준시가 둘 다 필요 — 입력 취득가액으로 계산'); return null; }
      acq = mulDiv(I.sale, acqStd, saleStd); o.conv = acq; o.deemed = deemed;
      var a1 = acq + deemed, b1 = capex + sellC;
      exp = a1 >= b1 ? deemed : b1 - acq; o.expPick = a1 >= b1 ? 'conv' : 'actual';
      F.push('환산취득가액 = 양도가액 × 취득 당시 기준시가 ÷ 양도 당시 기준시가 = ' + won0(o.conv) + '(시행령 §176의2②2호) · 필요경비 = MAX(환산 + 개산공제 ' + won0(a1) + ', 자본적지출 + 양도비 ' + won0(b1) + ')(소득세법 §97②2호 단서)');
    } else if (mode === 'trade' || mode === 'appr') {
      exp = deemed; o.deemed = deemed;
      F.push((mode === 'trade' ? '매매사례가액' : '감정가액') + ' 취득가액 : 필요경비 = 개산공제 ' + dr + '% ' + won0(deemed) + '(§97②2호 본문, 시행령 §163⑥)' + (acqStd ? '' : ' · 취득 당시 기준시가 없음 → 개산공제 0 [확인 필요]'));
    } else { acq = I.acq + aex; exp = (capex || sellC || aex) ? capex + sellC : Math.round(+I.exp || 0); }
    if (depr && mode !== 'std') { acq = Math.max(0, acq - depr); F.push('사업소득 필요경비에 넣은 감가상각비 ' + won0(depr) + ' → 취득가액에서 뺌(소득세법 §97③)'); }
    o.acq = acq; o.exp = exp; o.capex = capex; o.sellCost = sellC; o.acqExp = aex; o.depr = depr;
    
    var nbq = q.newBuild;
    if (nbq && nbq.on && (mode === 'conv' || mode === 'appr')) {
      var bd = nbq.buildD || '', in5 = !!bd && I.saleDate <= addY(bd, 5), extOK = nbq.kind !== 'ext' || +nbq.area > 85;
      var base = Mn(nbq.bldVal) || (mode === 'conv' ? o.conv : I.acq);
      if (!Mn(nbq.bldVal)) D.push('환산가액 가산세 대상 = 취득가액 전체 ' + won0(base) + '(건물분만 넣으려면 newBuild.bldVal)');
      o.pen114 = in5 && extOK ? Math.floor(base * 5 / 100) : 0;
      F.push('환산·감정가액 가산세(소득세법 §114의2) : ' + (o.pen114 ? won0(base) + ' × 5% = ' + won0(o.pen114) + ' 결정세액에 더함(산출세액 없어도 · ②)' : (in5 ? '' : '신축·증축일부터 5년 지남 또는 날짜 없음 — ') + (extOK ? '' : '증축 85㎡ 이하 — ') + '대상 아님'));
      o.penMode = q.penExempt === 'drop' ? 'drop' : 'keep';
    }
    return { o: o, F: F, D: D };
  };
  
  YS.hold = function (I) {
    var h = I.hold, F = [], sd = I.saleDate;
    if (h.kind === 'inh' && h.decAcqD) { I._rateFrom = h.decAcqD; F.push('상속 자산 세율 보유기간 = 피상속인 취득일 ' + h.decAcqD + '부터(소득세법 §104②1호) · 장기보유특별공제, 비과세 보유기간 = 상속개시일(취득일 칸)부터(§95④)'); }
    if (h.kind === 'inh' && h.sameHH) { var sf = h.sameFrom || h.decAcqD; if (sf) { I._ntHoldFrom = sf; I._resAdd = (+I._resAdd || 0) + (+h.sameRes || 0); F.push('동일세대 상속 : 상속개시 전 동일세대로 보유·거주한 기간 통산(시행령 §154⑧3호) — 비과세 판정 보유 ' + sf + '부터, 거주 +' + (+h.sameRes || 0) + '년 · 장기보유특별공제 표2 기간엔 넣지 않음'); } }
    if (h.rebuild && h.rebuild.on && h.rebuild.origAcqD) { I._ntHoldFrom = h.rebuild.origAcqD; I._resAdd = (+I._resAdd || 0) + (+h.rebuild.origRes || 0); F.push('멸실 재건축 주택 : 멸실 주택 보유·거주 통산(시행령 §154⑧1호) — 비과세 판정 보유 ' + h.rebuild.origAcqD + '부터'); }
    if (h.nrConv && h.nrConv.on && h.nrConv.convD) {
      var nh = fullYears(I.acqDate, h.nrConv.convD);
      if (nh >= 3 && h.nrConv.lived !== false) { I._ntNeedY = 3; F.push('비거주자 3년 이상 보유·거주 상태로 거주자 전환 : 보유·거주 통산, 비과세 보유 3년 필요(시행령 §154①, ⑧2호)'); }
      else { I._ntHoldFrom = h.nrConv.convD; F.push('비거주자 → 거주자 전환(비거주 보유 ' + nh + '년 — 3년 미만 또는 거주 안 함) : 비과세 보유기간 = 거주자 전환일 ' + h.nrConv.convD + '부터로 봄(책 187~205 · 원문 = §154⑧2호 반대해석 [확인 필요])'); }
    }
    if (h.convHouseD) { I._ntHoldFrom = h.convHouseD; F.push('주택 외 건물 주거용 전환 : 비과세 보유기간 = 사실상 주거용 사용일 ' + h.convHouseD + '부터(시행령 §154⑤) · 장기보유특별공제 §95⑤ 혼합 공제율은 미반영 [확인 필요]'); }
    var w = h.resWaive || 'none';
    if (w === 'rent5') { I._ntFree = true; F.push('건설임대·공공매입임대 임차일부터 세대전원 5년 이상 거주 후 분양전환 양도 — 보유·거주 제한 없음(시행령 §154①1호)'); }
    if (w === 'expr') { var en = h.exprNoticeD || ''; if (!en || I.acqDate < en) { I._ntFree = true; F.push('협의매수·수용(사업인정고시일 전 취득) — 보유·거주 제한 없음(시행령 §154①2호가 · 잔존주택 5년 안 양도 포함)'); } else F.push('수용 면제 안 됨 — 사업인정고시일(' + en + ') 뒤 취득'); }
    if (w === 'abroad') { I._ntFree = true; F.push('1년 이상 국외 취학·근무로 세대전원 출국 + 출국일 1주택 + 출국일부터 2년 안 양도 — 보유·거주 제한 없음(시행령 §154①2호다)'); }
    if (w === 'unavoid') { var ry = (+I.resY || 0) + (+I.resM || 0) / 12; if (ry >= 1) { I._ntFree = true; F.push('1년 이상 거주 주택을 취학·근무·질병 등 부득이한 사유로 양도 — 보유·거주 제한 없음(시행령 §154①3호 · 소득칙 §71③)'); } else F.push('부득이 사유 면제 안 됨 — 거주 1년 미만(시행령 §154①3호)'); }
    if (w === 'preAdj') { I._resWaive = true; F.push('조정대상지역 공고일 이전 매매계약·계약금 지급 + 그날 무주택 세대 — 거주요건 면제(시행령 §154①5호)'); }
    return F;
  };
  
  YS.LXZ = { capRes: [3, '수도권 도시지역 주거·상업·공업지역 3배'], capGreen: [5, '수도권 도시지역 녹지지역 5배'], outCap: [5, '수도권 밖 도시지역 5배'], nonUrban: [10, '도시지역 밖 10배'] };
  YS.mix = function (I) {
    var m = I.mix, F = [], ha = +m.houseArea || 0, oa = +m.otherArea || 0;
    if (!(ha > 0) || !(oa >= 0)) return { F: ['겸용주택 : 주택·주택 외 연면적 입력 필요'] };
    var pct = m.houseValPct != null && m.houseValPct !== '' ? Math.min(100, Math.max(0, +m.houseValPct)) : ha / (ha + oa) * 100;
    var whole = Math.max(+I.whole || 0, I.sale), HP = hiAt(I.saleDate), hi = whole > HP, post22 = I.saleDate >= '2022-01-01', ratio, why;
    if (ha > oa && !(hi && post22)) { ratio = 0; why = '주택 연면적 > 주택 외 → 전부 주택(시행령 §154③ 본문)' + (hi ? ' · 2021.12.31. 이전 양도' : ' · 12억원 이하'); }
    else if (ha > oa) { ratio = 1 - pct / 100; why = '2022.1.1. 이후 양도 고가 겸용주택(전체 ' + won0(whole) + ' > 12억원) → 주택 부분만 주택(시행령 §160① 괄호, §156②) · 주택 외 부분 ' + (ratio * 100).toFixed(2) + '% 따로 과세'; }
    else { ratio = 1 - pct / 100; why = '주택 연면적 ≤ 주택 외 → 주택 부분만 주택(시행령 §154③ 단서) · 부수토지 = 전체 토지 × 주택 연면적 비율(§154④)'; }
    F.push('겸용주택 : ' + why + ' · 가액 비율 = ' + (m.houseValPct != null && m.houseValPct !== '' ? '입력 ' + pct + '%' : '연면적 비율 ' + pct.toFixed(2) + '%(기본)') + ' · 실제 안분 = 기준시가·감정가액 비율 [확인 필요]');
    if (ha > oa && hi && post22) F.push('고가 겸용주택 주택 부분 12억원 판정·안분 금액 : 판정 = 전체 가액(§156②), 안분 = 주택 부분 양도가액으로 계산 [확인 필요]');
    return { ratio: ratio, F: F, pct: pct, houseArea: ha, otherArea: oa, wholeForHi: ha > oa && hi && post22 };
  };
  
  YS.s69Part = function (q, income) {   
    if (!q.inclD) return { part: income, why: '편입 없음 — 양도소득금액 전부' };
    var a = +q.stdAcq || 0, b = +q.stdIncl || 0, c = +q.stdSale || 0;
    if (!(c > a)) return { part: income, why: '기준시가 3칸 없음 — 전부로 계산 [확인 필요]', cfm: true };
    return { part: Math.min(income, mulDiv(income, Math.max(0, b - a), c - a)), why: '양도소득금액 × (편입일 기준시가 − 취득 기준시가) ÷ (양도 기준시가 − 취득 기준시가)(조특령 §66⑦)' };
  };
  
  YS.stdPart = function (inc, a, b, c) {   
    a = +a || 0; b = +b || 0; c = +c || 0;
    if (!a && !b && !c) return { part: inc, cfm: true, why: '기준시가 칸 없음 — 소득 전부로 계산 [확인 필요]' };
    var num = b - a, den = c - a, why = '× (' + won0(b) + ' − ' + won0(a) + ') ÷ (' + won0(c) + ' − ' + won0(a) + ')';
    if (den <= 0) return num > 0 ? { part: inc, why: why + ' · 양도 기준시가 ≤ 취득, 기준일 > 취득 → 전부(부동산거래관리과-525 2010.4.7.)' } : { part: 0, why: why + ' · 0(법규재산2014-2035 2014.11.20.)' };
    if (num <= 0) return { part: 0, why: why + ' · 분자 0 이하 → 0(사전-2018-법령해석재산-0721)' };
    return { part: Math.min(inc, mulDiv(inc, num, den)), why: why + (num > den ? ' · 안분값 > 소득 → 과세대상소득금액 한도(조특법 각 조 후단)' : '') };
  };
  var inclPart = function (q, inc, CK, nm) {   
    if (!q.inclD) return { part: inc, why: '편입 없음 — 소득 전부' };
    var P = YS.s69Part(q, inc); if (P.cfm) CK.push(nm + ' 감면소득 : ' + P.why);
    return { part: P.part, why: P.why + ' · 편입일·환지예정지 지정일 중 먼저 온 날(대법 2016두57038)' };
  };
  var inR = function (d, a, b) { return !!d && d >= a && d <= b; };
  var decAcq = function (I) { return (I.hold && I.hold.kind === 'inh' && I.hold.decAcqD) ? I.hold.decAcqD : I.acqDate; };
  var Fm = function (k, label, t, d) { return [k, label, t || 'c', d == null ? '' : d]; };
  var INCL = [Fm('inclD', '주거지역 등 편입·환지예정지 지정일', 'd'), Fm('stdAcq', '취득 기준시가', 'm'), Fm('stdIncl', '편입일 기준시가', 'm'), Fm('stdSale', '양도 기준시가(수용 = 보상 산정 기초)', 'm'), Fm('cityInclOver3', '시 주거·상업·공업지역 편입(환지예정지 지정) 3년 지남 — 감면 제외', 'c', 0)];
  var STD5 = [Fm('stdAcq', '취득 당시 기준시가', 'm'), Fm('std5', '취득일부터 5년 되는 날 기준시가', 'm'), Fm('stdSale', '양도 당시 기준시가', 'm')];
  YS.RLAW = {
    '69의2': { law: '조특법 §69의2 축사용지', g: ['A'], free: 1, kind: 'tax', f: [Fm('useY', '직접 축산 연수', 'n', 8), Fm('reside', '축사용지 소재지 거주(같은·연접 시군구, 30km)', 'c', 1), Fm('close', '폐업을 위한 양도(축산기간 및 폐업확인서)', 'c', 1), Fm('area', '축사용지 면적(㎡ · 비우면 전부)', 'n'), Fm('totArea', '양도 토지 전체 면적(㎡)', 'n')].concat(INCL) },
    '69의3': { law: '조특법 §69의3 어업용 토지등', g: ['A'], free: 1, kind: 'tax', f: [Fm('useY', '직접 어업 사용 연수', 'n', 8), Fm('reside', '소재지 거주', 'c', 1)].concat(INCL) },
    '69의4': { law: '조특법 §69의4 자경산지', g: ['A'], free: 1, kind: 'tax', f: [Fm('apprD', '산림경영계획 인가일', 'd'), Fm('mgmtY', '직접 경영 연수(비우면 인가일~양도일)', 'n'), Fm('reside', '산지 소재지 거주', 'c', 1)].concat(INCL) },
    '70': { law: '조특법 §70 농지대토', g: ['A', 'A70'], free: 1, kind: 'tax', f: [Fm('oldY', '종전 농지 재촌 경작 연수', 'n', 4), Fm('reside', '농지 소재지 거주', 'c', 1), Fm('newAcqD', '신규 농지 취득일', 'd'), Fm('expr', '종전 농지 협의매수·수용(2년)', 'c', 0), Fm('oldA', '종전 농지 면적(㎡)', 'n'), Fm('newA', '신규 농지 면적(㎡)', 'n'), Fm('oldV', '종전 농지 양도가액', 'm'), Fm('newV', '신규 농지 취득가액', 'm'), Fm('newStartD', '신규 농지 경작 개시일', 'd'), Fm('unavoid', '질병·휴경 등 부득이(경작 개시 2년)', 'c', 0), Fm('sumY', '종전 + 신규 합산 경작 연수(사후관리)', 'n')].concat(INCL) },
    '66': { law: '조특법 §66 영농조합법인 현물출자', g: ['A'], free: 1, kind: 'tax', f: [Fm('inkD', '현물출자일', 'd'), Fm('farmY', '직접 경작 연수', 'n', 4), Fm('reside', '농지 소재지 거주', 'c', 1), Fm('debt', '법인이 인수한 채무', 'm')].concat(INCL) },
    '68': { law: '조특법 §68 농업회사법인 현물출자', g: ['A'], free: 1, kind: 'tax', f: [Fm('inkD', '현물출자일', 'd'), Fm('farmY', '직접 경작 연수', 'n', 4), Fm('reside', '농지 소재지 거주', 'c', 1), Fm('debt', '법인이 인수한 채무', 'm')].concat(INCL) },
    '67': { law: '조특법 §67④ 영어조합·어업회사법인 현물출자', g: ['A'], free: 1, kind: 'tax', f: [Fm('inkD', '현물출자일', 'd'), Fm('useY', '육상해수양식·수산종자생산 직접 사용 연수', 'n', 4), Fm('reside', '소재지 거주', 'c', 1), Fm('debt', '법인이 인수한 채무', 'm')].concat(INCL) },
    '70의2': { law: '조특법 §70의2 경영회생 농지 환매', g: [], free: 0, kind: 'refund', f: [Fm('paid', '한국농어촌공사 양도 때 낸 양도소득세', 'm'), Fm('farmer', '농업인 · 직접 경작·축산 농지등', 'c', 1), Fm('lease', '공사에서 임차해 직접 경작·축산', 'c', 1), Fm('buyback', '임차기간 안 환매', 'c', 1)] },
    '85의10': { law: '조특법 §85의10 국가에 양도하는 산지', g: ['Ax'], free: 0, kind: 'tax', f: [Fm('outCity', '도시지역 밖 산지', 'c', 1), Fm('toState', '국유림법 §18 국가에 양도', 'c', 1)] },
    '77의2': { law: '조특법 §77의2 대토보상', g: ['B', 'B2'], free: 0, kind: 'tax', f: [Fm('mode', '방식', 's:red=세액감면 40%|defer=과세이연', 'red'), Fm('notifD', '사업인정고시일', 'd'), Fm('daeto', '대토보상액', 'm'), Fm('totComp', '총보상액', 'm')] },
    '77의3': { law: '조특법 §77의3 개발제한구역', g: ['B'], free: 0, kind: 'tax', f: [Fm('type', '구분', 's:in=구역 안 매수청구·협의매수(①)|out=해제된 토지 협의매수·수용(②)', 'in'), Fm('zoneD', '개발제한구역 지정일', 'd'), Fm('buyD', '매수청구일·협의매수일(①)', 'd'), Fm('releaseD', '해제일(②)', 'd'), Fm('notifD', '사업인정고시일(②)', 'd'), Fm('ez', '해제 전 경제자유구역 등 지정(5년)', 'c', 0), Fm('reside', '취득일~매수청구일(고시일) 소재지 거주', 'c', 1)] },
    '85의7': { law: '조특법 §85의7 공익사업 공장 이전', g: [], free: 0, kind: 'defer', f: [Fm('runY', '사업인정고시일부터 소급 가동 연수', 'n', 2), Fm('land5', '2년 미만 가동 — 1년 가동 + 5년 보유 토지', 'c', 0), Fm('area', '이전 지역 요건(시행령 지역)', 'c', 1), Fm('move', '양도일부터 3년(부득이 6년) 안 지방공장 취득·사업 개시', 'c', 1), Fm('newV', '지방공장 취득가액', 'm'), Fm('oldV', '기존공장 양도가액(비우면 양도가액)', 'm')] },
    '85의8': { law: '조특법 §85의8 중소기업 공장 이전', g: [], free: 0, kind: 'defer', f: [Fm('runY', '공장시설 갖추고 사업한 연수', 'n', 2), Fm('sme', '중소기업', 'c', 1), Fm('area', '수도권과밀억제권역 밖 이전 또는 같은 산업단지 안 이전', 'c', 1), Fm('move', '이전 방법(신규 2년 안 기존 양도 · 기존 양도 3년 안 신규)', 'c', 1), Fm('newV', '신규공장 취득가액', 'm'), Fm('oldV', '기존공장 양도가액(비우면 양도가액)', 'm')] },
    '85의9': { law: '조특법 §85의9 물류시설 이전', g: [], free: 0, kind: 'defer', f: [Fm('useY', '사업인정고시일부터 소급 사용 연수', 'n', 5), Fm('area', '이전 지역 요건', 'c', 1), Fm('move', '이전 방법(2년 · 3년, 부득이 6년)', 'c', 1), Fm('newV', '지방물류시설 취득가액', 'm'), Fm('oldV', '기존물류시설 양도가액(비우면 양도가액)', 'm')] },
    '83': { law: '조특법 §83 박물관 등 이전(2022.12.31. 일몰)', g: [], free: 0, kind: 'defer', f: [Fm('runY', '운영 연수', 'n', 3), Fm('move', '이전 요건(2년 · 1년, 건설 3년)', 'c', 1), Fm('newV', '신규시설 취득가액', 'm'), Fm('oldV', '종전시설 양도가액(비우면 양도가액)', 'm')] },
    '97': { law: '조특법 §97 장기임대주택', g: [], free: 0, kind: 'tax', house: 1, f: [Fm('kindR', '임대주택', 's:gen=일반(본문 · 50%/10년 100%)|build=건설임대(단서 100%)|buy=매입임대 1995.1.1. 이후 취득·임대, 미입주(단서 100%)', 'gen'), Fm('startD', '임대개시일', 'd'), Fm('rentY', '임대기간(년)', 'n', 5), Fm('n5', '5호 이상 임대', 'c', 1), Fm('small', '국민주택(부수토지 연면적 2배 이내)', 'c', 1), Fm('built', '1986.1.1.~2000.12.31. 신축 또는 1985.12.31. 이전 신축 공동주택 1986.1.1. 미입주', 'c', 1)] },
    '97의2': { law: '조특법 §97의2 신축임대주택', g: [], free: 0, kind: 'tax', house: 1, f: [Fm('rentY', '임대기간(년)', 'n', 5), Fm('n2', '신축임대주택 1호 포함 2호 이상 임대', 'c', 1), Fm('small', '국민주택', 'c', 1), Fm('period', '1999.8.20.~2001.12.31. 신축(건설임대) · 계약금 지급(매입임대) 요건', 'c', 1), Fm('reg', '임대사업자 등록', 'c', 1)] },
    '97의3': { law: '조특법 §97의3 장기일반민간임대주택 장특 특례', g: [], free: 0, kind: 'lt', house: 1, f: [Fm('build', '민간건설임대(2027.12.31.까지 등록) — 끄면 매입임대(2020.12.31.까지)', 'c', 0), Fm('regD', '장기일반·공공지원 등록일', 'd'), Fm('rentY', '등록 후 계속 임대기간(년)', 'n', 10), Fm('rent5', '임대료·보증금 5% 증액 제한 준수', 'c', 1), Fm('small', '국민주택규모 이하', 'c', 1), Fm('std', '임대개시일 기준시가(2018.9.14. 이후 취득분)', 'm'), Fm('cap', '수도권(6억원 · 밖 3억원)', 'c', 1), Fm('aptX', '2020.7.11. 이후 아파트 장기일반 등록 신청·단기 → 장기 변경 신고', 'c', 0), Fm('stdAcq', '취득일 기준시가', 'm'), Fm('stdStart', '임대개시일 기준시가', 'm'), Fm('stdEnd', '임대기간 마지막 날 기준시가', 'm'), Fm('stdSale', '양도일 기준시가', 'm')] },
    '97의4': { law: '조특법 §97의4 장기임대주택 장특 추가공제', g: [], free: 0, kind: 'lt', house: 1, f: [Fm('regD', '임대 등록일(2018.3.31. 이전)', 'd'), Fm('rentY', '임대기간(년)', 'n', 6), Fm('std', '임대개시일 기준시가', 'm'), Fm('cap', '수도권(6억원 · 밖 3억원)', 'c', 1)] },
    '97의5': { law: '조특법 §97의5 장기일반민간임대주택 100% 감면', g: [], free: 0, kind: 'tax', house: 1, f: [Fm('contractD', '취득일(계약금 납부일 · 비우면 취득일)', 'd'), Fm('reg3m', '취득일부터 3개월 안 장기일반·공공지원 등록', 'c', 1), Fm('rentY', '등록 후 계속 임대기간(년)', 'n', 10), Fm('rent5', '임대료 5% 증액 제한 준수', 'c', 1), Fm('stdAcq', '취득 당시 기준시가', 'm'), Fm('stdEnd', '임대기간 마지막 날 기준시가', 'm'), Fm('stdSale', '양도 당시 기준시가', 'm')] },
    '98': { law: '조특법 §98 미분양 국민주택(20% 세율)', g: [], free: 0, kind: 'rate', house: 1, f: [Fm('unsold', '서울 밖 미분양 국민주택 · 시장 등 확인 · 최초 분양', 'c', 1)] },
    '98의2': { law: '조특법 §98의2 지방 미분양주택', g: [], free: 0, kind: 'rate', house: 1, f: [Fm('unsold', '수도권 밖 미분양·신규분양주택(사업주체 최초 계약)', 'c', 1)] },
    '98의3': { law: '조특법 §98의3 서울 밖 미분양주택', g: [], free: 7, kind: 'tax', house: 1, f: [Fm('dense', '수도권과밀억제권역(60%)', 'c', 0), Fm('unsold', '미분양주택 유형(사업주체 최초 계약 · 자기건설 등) · 확인 날인', 'c', 1), Fm('areaOK', '과밀억제권역이면 대지 660㎡ · 연면적 149㎡ 이내', 'c', 1)].concat(STD5) },
    '98의4': { law: '조특법 §98의4 비거주자 주택 취득', g: [], free: 0, kind: 'tax', house: 1, f: [Fm('nrBoth', '취득일·양도일 모두 국내사업장 없는 비거주자', 'c', 1), Fm('notUnsold', '§98의3 미분양주택 아님', 'c', 1)] },
    
    '71의3': { law: '조특법 §71의3 고령 1주택자 한시 감면(2026 세제개편안 · 국회 미통과)', g: [], free: 0, kind: 'tax', house: 1, f: [Fm('age65', '양도일 기준 만 65세 이상', 'c', 1), Fm('capArea', '수도권 소재 주택', 'c', 1), Fm('res2', '양도일 현재 2년 이상 계속 거주 중', 'c', 1), Fm('third', '특수관계인(직계비속 등 친족, 지배법인 등) 외 제3자에게 양도', 'c', 1), Fm('move6', '양도 후 6개월 안 비수도권 이주(본인, 배우자 주민등록 + 실제 거주)', 'c', 1), Fm('share', '지분·분할양도 비율(%) — 감면 한도 안분', 'n', 100)] },
    '97의11': { law: '조특법 §97의11 조정대상지역 매입임대 아파트 과세특례(2026 세제개편안 · 국회 미통과)', g: [], free: 0, kind: 'lt', house: 1, f: [Fm('auto', '임대의무기간 종료 후 자동 등록말소된 조정대상지역 매입임대 아파트(4년 단기, 8년 장기일반)', 'c', 1), Fm('baseD', '기산일(의무임대종료일, 조정대상지역 지정 공고일, 재건축·재개발 이전고시일 중 가장 늦은 날)', 'd'), Fm('stdAcq', '취득일 기준시가', 'm'), Fm('stdStart', '임대개시일 기준시가', 'm'), Fm('stdEnd', '임대기간 마지막 날 기준시가', 'm'), Fm('stdSale', '양도일 기준시가', 'm')] },
    '30의8': { law: '조특법 §30의8 제3자 사업승계 주식·사업용자산 양도 감면(2026 세제개편안 · 국회 미통과)', g: [], free: 0, kind: 'tax', stock: 1, f: [Fm('mgmtY', '매도자 경영연수(년 · 피승계기업 계속 경영)', 'n', 20), Fm('age60', '매도자 = 60세 이상 최대주주 또는 최대출자자', 'c', 1), Fm('bizOK', '피승계기업 = 가업상속공제 대상 업종 주된 사업 + 중소기업 또는 중견기업(3년 평균 매출액 5천억원 미만)', 'c', 1), Fm('buyer', '매수자 = 같은 대분류 업종 10년 이상 경영한 개인·기업 또는 5년 이상 근무한 임직원', 'c', 1), Fm('ratio', '사업승계 위해 일정 비율 이상 양도(유형·비율 = 대통령령)', 'c', 1)] },
    '98의5': { law: '조특법 §98의5 수도권 밖 미분양주택', g: [], free: 7, kind: 'tax', house: 1, f: [Fm('offer', '입주자 모집공고 분양가격', 'm'), Fm('price', '계약 매매가격', 'm'), Fm('unsold', '2010.2.11. 현재 수도권 밖 미분양 · 최초 계약', 'c', 1)].concat(STD5) },
    '98의6': { law: '조특법 §98의6 준공후미분양주택(2011)', g: [], free: 0, kind: 'tax', house: 1, f: [Fm('type', '유형', 's:1=사업주체가 2년 이상 임대한 주택 취득(①1호)|2=취득 후 5년 이상 임대(①2호)', '1'), Fm('std', '취득 당시 기준시가(6억원 이하)', 'm'), Fm('area', '연면적·전용면적(㎡ · 149㎡ 이하)', 'n'), Fm('rentOK', '임대 요건(2011.12.31. 이전 임대계약 · 등록)', 'c', 1)].concat(STD5) },
    '98의7': { law: '조특법 §98의7 미분양주택(2012)', g: [], free: 0, kind: 'tax', house: 1, f: [Fm('contractD', '최초 매매계약일(비우면 취득일)', 'd'), Fm('unsold', '2012.9.24. 현재 미분양 · 사업주체 최초 계약', 'c', 1)].concat(STD5) },
    '98의8': { law: '조특법 §98의8 준공후미분양주택(2015)', g: [], free: 0, kind: 'inc', house: 1, f: [Fm('contractD', '최초 매매계약일(비우면 취득일)', 'd'), Fm('area', '연면적·전용면적(㎡ · 135㎡ 이하)', 'n'), Fm('rent5', '5년 이상 임대 · 등록 · 2015.12.31. 이전 임대계약', 'c', 1)].concat(STD5) },
    '99': { law: '조특법 §99 신축주택(1998~1999)', g: [], free: 0, kind: 'inc', house: 1, f: [Fm('period', '1998.5.22.~1999.6.30.(국민주택 1999.12.31.) 최초 계약·사용승인', 'c', 1), Fm('hi', '고가주택(감면 제외)', 'c', 0), Fm('redev', '재개발·재건축 신축(종전주택 기준시가로 안분)', 'c', 0), Fm('stdOldAcq', '종전주택 취득 당시 기준시가', 'm')].concat(STD5) },
    '99의2': { law: '조특법 §99의2 신축주택 등(2013)', g: [], free: 0, kind: 'tax', house: 1, f: [Fm('contractD', '최초 매매계약일(비우면 취득일)', 'd'), Fm('area', '연면적·전용면적(㎡ · 85㎡ 이하면 가액 무관)', 'n'), Fm('seller', '사업주체 등 · 1세대1주택자 주택 최초 계약', 'c', 1), Fm('stamp', '시장·군수·구청장 확인 날인', 'c', 1)].concat(STD5) },
    '99의3': { law: '조특법 §99의3 신축주택(2000~2003)', g: [], free: 0, kind: 'inc', house: 1, f: [Fm('contractD', '최초 계약·계약금 납부일(자기건설 = 사용승인일 · 비우면 취득일)', 'd'), Fm('area', '지역 요건(고가주택·서울·과천·5대 신도시 2003.1.1. 이후 등 제외)', 'c', 1), Fm('hi', '고가주택(감면 제외)', 'c', 0), Fm('redev', '재개발·재건축 신축(종전주택 기준시가로 안분)', 'c', 0), Fm('stdOldAcq', '종전주택 취득 당시 기준시가', 'm')].concat(STD5) },
    '99의4': { law: '조특법 §99의4 농어촌주택·고향주택', g: [], free: 0, kind: 'count', house: 1, f: [Fm('kindH', '구분', 's:rural=농어촌주택|home=고향주택', 'rural'), Fm('ruralAcqD', '농어촌주택등 취득일', 'd'), Fm('std', '취득 당시 기준시가(주택 + 토지)', 'm'), Fm('hanok', '한옥(4억원)', 'c', 0), Fm('area', '지역 요건(읍·면 · 인구 20만 이하 시 동 · 수도권·도시지역·조정·허가구역·관광단지 밖 / 고향 = 별표 시)', 'c', 1), Fm('notNear', '일반주택과 같거나 연접한 읍·면·동(시) 아님', 'c', 1), Fm('preOwned', '양도 주택 = 농어촌주택등 취득 전부터 보유', 'c', 1)] },
    '71의2': { law: '조특법 §71의2 인구감소지역주택', g: [], free: 0, kind: 'count', house: 1, f: [Fm('popAcqD', '인구감소지역주택 취득일', 'd'), Fm('zone', '지역', 's:pop=수도권 밖 인구감소지역|popCap=수도권 인구감소지역(접경·광역시 군)|concern=수도권 밖 인구감소관심지역', 'pop'), Fm('std', '취득 당시 기준시가(주택 + 토지)', 'm'), Fm('sameSgg', '종전 주택과 같은 시군구(제외)', 'c', 0), Fm('bunyang', '분양권으로 취득(제외)', 'c', 0), Fm('preOwned', '양도 주택 = 인구감소지역주택 취득 전부터 보유', 'c', 1)] },
    '98의9': { law: '조특법 §98의9 수도권 밖 준공후미분양주택', g: [], free: 0, kind: 'count', house: 1, f: [Fm('newAcqD', '준공후미분양주택 취득일', 'd'), Fm('area', '전용면적(㎡ · 85㎡ 이하)', 'n'), Fm('price', '취득가액(7억원 · 2026.2.26. 이전 취득 6억원)', 'm'), Fm('outCap', '수도권 밖', 'c', 1), Fm('seller', '사업주체·시공자에게서 최초 계약 · 사용승인까지 미분양', 'c', 1), Fm('preOwned', '양도 주택 = 미분양주택 취득 전부터 보유', 'c', 1)] },
    'exH': { law: '감면주택 주택 수 제외(조특법 각 조 「소유주택으로 보지 아니한다」)', g: [], free: 0, kind: 'count', house: 1, f: [Fm('of', '다른 주택의 감면 조문', 's:97=§97|97의2=§97의2|98=§98(조특령 §98②)|98의2=§98의2|98의3=§98의3|98의5=§98의5|98의6=§98의6|98의7=§98의7|98의8=§98의8|99의2=§99의2|99=§99(2007.12.31.까지 양도)|99의3=§99의3(2007.12.31.까지 양도)', '98의3'), Fm('n', '그 감면주택 수', 'n', 1)] },
    '14': { law: '조특법 §14 창업기업 등 출자 주식 비과세', g: [], free: 7, kind: 'exempt', stock: 1, f: [Fm('type', '출자 유형(①각 호)', 's:2=벤처투자조합 등 출자|4=벤처기업 직접 출자(3년)|8=크라우드펀딩(3년)|etc=그 밖 호', '4'), Fm('acqOK', '그 호 취득 기간(2028.12.31.까지 등)', 'c', 1), Fm('method', '설립 시 납입 · 7년 안 유상증자 등 §13② 방법', 'c', 1), Fm('hold3', '출자일부터 3년 지남(4호 · 8호)', 'c', 1), Fm('noRel', '특수관계 없음', 'c', 1), Fm('still', '양도일 현재 벤처기업 주식(4호 · 서면자본거래 2024-2703)', 'c', 1)] },
    '16의4': { law: '조특법 §16의4 벤처 주식매수선택권 양도세 과세특례', g: [], free: 0, kind: 'pre', stock: 1, f: [Fm('apply', '적격 선택권 · 특례 신청(2027.12.31. 이전 부여)', 'c', 1), Fm('exPrice', '행사 당시 실제 매수가액', 'm'), Fm('grantFMV', '부여 당시 시가', 'm'), Fm('c162', '§16의2 비과세 금액(C)', 'm'), Fm('d162', '시가 이하 발행이익 중 §16의2 비과세(D)', 'm')] },
    '16의5': { law: '조특법 §16의5 산업재산권 현물출자(2020.12.31. 일몰)', g: [], free: 0, kind: 'pre', stock: 1, f: [Fm('inD', '현물출자일', 'd'), Fm('ipAcq', '산업재산권 취득가액', 'm')] },
    '121의28': { law: '조특법 §121의28③ 주주 자산양도 대금 법인 증여', g: [], free: 0, kind: 'tax', f: [Fm('plan', '사업재편계획 승인 · 채무상환 전액 사용', 'c', 1), Fm('giftD', '법인에 증여한 날', 'd'), Fm('giftV', '법인에 증여한 양도대금', 'm')] },
    '121의30': { law: '조특법 §121의30 기업 간 주식등 교환', g: [], free: 0, kind: 'defer', stock: 1, f: [Fm('stage', '단계', 's:swap=교환(주식 전부 양도 · 과세이연)|sell=받은 교환양수법인 주식 처분', 'swap'), Fm('plan', '사업재편계획 · 특수관계 아닌 법인', 'c', 1), Fm('deferInc', '과세이연소득(처분 때)', 'm'), Fm('soldN', '처분한 교환양수법인 주식 수', 'n'), Fm('totN', '양수한 교환양수법인 주식 수', 'n')] },
    '121의34': { law: '조특법 §121의34 기회발전특구 이전', g: [], free: 0, kind: 'defer', f: [Fm('bizY', '수도권 계속 사업 연수', 'n', 3), Fm('sme', '중소기업(2년)', 'c', 0), Fm('move', '이전 방법(신규 2년 안 종전 양도 · 종전 양도 3년 안 신규)', 'c', 1), Fm('newV', '신규사업용부동산 취득가액', 'm'), Fm('oldV', '종전사업용부동산 양도가액(비우면 양도가액)', 'm')] },
    '31': { law: '조특법 §31 중소기업 간 통합 이월과세', g: [], free: 0, kind: 'defer', f: [Fm('sme', '중소기업 · 소비성서비스업 아님', 'c', 1), Fm('allAssets', '사업장별 주된 자산 모두 승계 · 사업 동일성', 'c', 1), Fm('stockV', '통합으로 취득한 주식가액', 'm'), Fm('netV', '소멸 사업장 순자산가액', 'm'), Fm('apply', '이월과세 적용신청', 'c', 1)] },
    '32': { law: '조특법 §32 법인전환 이월과세', g: [], free: 0, kind: 'defer', f: [Fm('method', '방법', 's:inkind=현물출자|transfer=사업 양도·양수(설립일부터 3개월 안 포괄 양도)', 'inkind'), Fm('capital', '신설 법인 자본금', 'm'), Fm('netV', '전환 사업장 순자산가액', 'm'), Fm('notConsum', '소비성서비스업 아님 · 사업장 전부 전환', 'c', 1), Fm('apply', '이월과세 적용신청서 제출(필수 · 대법 2016두48386)', 'c', 1)] },
    '97의9': { law: '조특법 §97의9 프로젝트 부동산투자회사 현물출자', g: [], free: 0, kind: 'defer', f: [Fm('inD', '현물출자일', 'd'), Fm('within5', '설립 신고 수리일부터 5년 안', 'c', 1)] },
    '97의10': { law: '조특법 §97의10 공공매입임대주택 건설용 토지', g: [], free: 0, kind: 'tax', f: [Fm('agree', '공공주택사업자와 약정한 주택건설사업자에게 토지 양도', 'c', 1)] },
    'k89': { law: '소득세법 §89①2호 농지 교환·분합 비과세', g: [], free: 1, kind: 'exempt', f: [Fm('exType', '유형(시행령 §153①)', 's:1=국가·지자체 사업|2=국가·지자체 토지와|3=경작상 필요(새 농지 3년 재촌 경작)|4=농어촌정비법 등', '3'), Fm('v1', '내 토지가액', 'm'), Fm('v2', '상대 토지가액', 'm'), Fm('farm3y', '③ 새 농지 3년 이상 재촌 경작', 'c', 1)] }
  };
  YS.RHOUSE = ['97', '97의2', '97의3', '97의4', '97의5', '98', '98의2', '98의3', '98의4', '98의5', '98의6', '98의7', '98의8', '99', '99의2', '99의3'];
  
  YS.RJ = function (c, q, I, ctx) {
    var L = [], ok = true, S = I.saleDate, A = I.acqDate, inc = ctx.inc, CK = ctx.CK, D = ctx.D, nm = (YS.RLAW[c] || {}).law || c;
    if (YS.RLAW[c]) { var dfl = []; q = Object.assign({}, q); YS.RLAW[c].f.forEach(function (x) { if (q[x[0]] === undefined && x[3] !== '' && x[3] != null) { q[x[0]] = x[2] === 'c' ? !!x[3] : x[3]; dfl.push(x[0] + ' ' + (x[2] === 'c' ? (x[3] ? '참' : '거짓') : x[3])); } });
      if (dfl.length) D.push(nm + ' 칸 기본값 : ' + dfl.join(', ')); }
    var st = function (t, k, w) { L.push({ t: t, ok: !!k, why: w || '' }); if (!k) ok = false; return !!k; };
    var o = { rate: 100, part: inc, why: '' }, N = function (k) { return +q[k] || 0; };
    var land = function () { st('시 주거·상업·공업지역 편입(환지예정지 지정) 3년 지난 토지 아님(대규모개발 등 예외 · 조특령 §66④)', !q.cityInclOver3); var P = inclPart(q, inc, CK, nm); o.part = P.part; o.why = P.why; };
    var r5 = function (m, base) {   
      var w5 = S <= addY(A, 5); L.push({ t: '취득일부터 5년 ' + (w5 ? '안' : '지남') + ' 양도', ok: true, why: '5년 되는 날 ' + addY(A, 5) });
      if (w5) return true;
      var P = YS.stdPart(inc, q.stdAcq, q.std5, q.stdSale); if (P.cfm) D.push(nm + ' 5년간 소득 = 기준시가 칸 없어 소득 전부'); o.mode = 'inc'; o.part = Math.floor(P.part * (m || 100) / 100); o.why = '5년간 소득 = 양도소득금액 ' + P.why + (m && m !== 100 ? ' × ' + m + '%' : '') + ' → 과세대상소득금액에서 뺌'; return false;
    };
    switch (c) {
      case '69의2': st('축사용지 소재지 거주(조특령 §66의2①)', q.reside); st('8년 이상 직접 축산', N('useY') >= 8, N('useY') + '년'); st('폐업을 위한 양도', q.close); st('2011.7.25.~2028.12.31. 양도', inR(S, '2011-07-25', '2028-12-31')); land();
        if (N('area') > 0 && N('totArea') > 0) { o.part = mulDiv(o.part, Math.min(N('area'), N('totArea')), N('totArea')); o.why += ' · 축사용지 면적 ' + N('area') + ' ÷ 전체 ' + N('totArea') + '㎡'; } break;
      case '69의3': st('어업용 토지등 소재지 거주(조특령 §66의3①)', q.reside); st('8년 이상 직접 어업 사용', N('useY') >= 8, N('useY') + '년'); st('2018.1.1.~2028.12.31. 양도', inR(S, '2018-01-01', '2028-12-31')); land(); break;
      case '69의4': { var y = q.mgmtY !== '' && q.mgmtY != null ? N('mgmtY') : (q.apprD ? fullYears(q.apprD, S) : 0);
        o.rate = y >= 50 ? 50 : y >= 40 ? 40 : y >= 30 ? 30 : y >= 20 ? 20 : y >= 10 ? 10 : 0;
        st('산지 소재지 거주(조특령 §66의4①)', q.reside); st('산림경영계획 인가 후 10년 이상 직접 경영', y >= 10, y + '년 → ' + o.rate + '%(10년 단위 10~50%)'); st('2018.1.1. 이후 양도', S >= '2018-01-01'); land(); break; }
      case '70': { var post = S >= '2014-07-01', need = post ? 4 : 3, lim = q.expr ? 2 : 1;
        st('농지 소재지 거주(조특령 §67①)', q.reside); st('종전 농지 ' + need + '년 이상 재촌 경작', N('oldY') >= need, N('oldY') + '년' + (post ? '' : ' · 2014.6.30. 이전 양도 3년'));
        if (q.newAcqD) { var okT = q.newAcqD >= S ? q.newAcqD <= addY(S, lim) : S <= addY(q.newAcqD, 1); st(q.newAcqD >= S ? '종전 양도일부터 ' + lim + '년 안 신규 취득' : '신규 취득일부터 1년 안 종전 양도', okT, '신규 취득일 ' + q.newAcqD); }
        else st('신규 농지 취득일', false, '칸 없음');
        var aOK = N('oldA') > 0 && (post ? N('newA') * 3 >= N('oldA') * 2 : N('newA') * 2 >= N('oldA')), vOK = N('oldV') > 0 && (post ? N('newV') * 2 >= N('oldV') : N('newV') * 3 >= N('oldV'));
        st('신규 농지 = 종전 면적 ' + (post ? '2/3' : '1/2') + ' 이상 또는 가액 ' + (post ? '1/2' : '1/3') + ' 이상', aOK || vOK, '면적 ' + N('newA') + ' / ' + N('oldA') + '㎡ · 가액 ' + won0(N('newV')) + ' / ' + won0(N('oldV')));
        if (q.newStartD && q.newAcqD) { var b0 = q.newAcqD >= S ? q.newAcqD : S, l2 = q.unavoid ? 2 : 1; st('신규 농지 경작 개시 ' + l2 + '년 안', q.newStartD <= addY(b0, l2), '개시일 ' + q.newStartD); }
        if (q.sumY !== '' && q.sumY != null) st('종전 + 신규 합산 8년 이상 경작(사후관리 · 조특령 §67⑥)', N('sumY') >= 8, N('sumY') + '년'); else CK.push('§70 사후관리 : 신규 농지 경작 개시 1년(부득이 2년), 종전 + 신규 합산 8년 경작 — 못 채우면 감면세액 + 이자상당액(1일 22/100,000) 추징(§70④) [확인 필요]');
        st('2006.1.1. 이후 양도', S >= '2006-01-01'); land(); break; }
      case '66': case '68': case '67': {
        var d = q.inkD || S, fish = c === '67';
        st((fish ? '어업용 토지등 ' : '농지 ') + '소재지 거주', q.reside);
        if (fish) { st('4년 이상 직접 사용(2016.2.5. 이후 양도)', N('useY') >= 4 || S < '2016-02-05', N('useY') + '년'); st('2026.12.31. 이전 현물출자', d <= '2026-12-31'); }
        else { st('4년 이상 직접 경작(2014.2.21. 이후 출자)', N('farmY') >= 4 || d < '2014-02-21', N('farmY') + '년');
          if (d >= '2026-01-01') { st('2026.12.31. 이전 현물출자', d <= '2026-12-31'); o.mode = 'defer'; o.ratio = 1; o.sched = '법인이 그 자산을 양도할 때 법인세로 납부(이월과세 §2①6호 · §' + c + (c === '66' ? '⑦' : '③') + ') · 출자일부터 3년 안 지분 50% 이상 처분 → 이월과세액 양도소득세로 납부(§66⑨)'; o.why = '2026.1.1. 이후 현물출자 = 이월과세(2025.12.23. 개정 · 감면 종합한도 밖)'; break; }
          L.push({ ok: null, why: '', t: '§' + c + ' 2025.12.31. 이전 현물출자 감면 = 삭제 전 §' + (c === '66' ? '66④' : '68②') + '(조특법 부칙 제21223호 §37① · §38① = 2026.1.1. 전 현물출자는 종전 규정 · 원문 확인)' }); }
        land(); if (N('debt') > 0 && I.sale > 0) { var ex = mulDiv(inc, N('debt'), I.sale); o.part = Math.max(0, o.part - ex); o.why += ' · 인수 채무 소득 ' + won0(ex) + ' 뺌(양도소득금액 × 채무 ÷ 양도가액 · 조특령 §63⑮ · §65⑦)'; }
        CK.push('§' + c + ' 사후관리 : 출자일부터 3년 안 출자지분 양도 → 감면세액 × 양도지분 비율 + 이자상당액(1일 22/100,000) 납부 [확인 필요]'); break; }
      case '70의2': st('농업인 · 직접 경작·축산 농지등', q.farmer); st('한국농어촌공사에서 임차해 직접 경작·축산', q.lease); st('임차기간 안 환매', q.buyback);
        o.refund = N('paid'); o.part = 0; o.why = '공사에 양도할 때 낸 양도소득세 환급(가산세 제외 · 서면-2014-법령해석재산-22197) · 환매 농지를 다시 양도하면 취득가액·취득시기 = 공사 양도 전(§70의2②) — 취득가액·취득일 칸에 그 값으로'; break;
      case '85의10': st('도시지역 밖 산지 2년 이상 보유', q.outCity && fullYears(A, S) >= 2, '보유 ' + fullYears(A, S) + '년'); st('국유림법 §18 국가에 양도', q.toState); st('2022.12.31. 이전 양도(일몰)', inR(S, '2010-01-01', '2022-12-31')); o.rate = 10; break;
      case '77의2': { var nd = q.notifD && q.notifD < S ? q.notifD : S, af = (I.gift && I.gift.on && I.gift.acqDate) ? I.gift.acqDate : decAcq(I);
        st('사업인정고시일(전 양도 = 양도일)부터 소급 2년 이전 취득', af <= addY(nd, -2), '취득일 ' + af + ' · 기준 ' + addY(nd, -2)); st('2026.12.31. 이전 양도', S <= '2026-12-31'); st('거주자(대토보상일 현재)', !I.nonres);
        if (N('totComp') > 0) { o.part = mulDiv(inc, Math.min(N('daeto'), N('totComp')), N('totComp')); o.why = '대토보상 몫 = 양도소득금액 × ' + won0(N('daeto')) + ' ÷ 총보상액 ' + won0(N('totComp')); } else { o.why = '총보상액 칸 없음 — 전부 대토보상으로 계산'; D.push('§77의2 대토보상 비율 = 전부(totComp 비움)'); }
        if (q.mode === 'defer') { o.mode = 'defer'; o.ratio = null; o.sched = '대토 양도 때 = 대토 취득가액 − 과세이연금액으로 과세(조특령 §73) · 종합한도·농특세 밖(사전법규재산2022-534)'; }
        else { o.rate = 40; if (S < '2020-01-01') CK.push('§77의2 2019.12.31. 이전 양도 감면율(40% 전 판) [확인 필요]'); }
        CK.push('§77의2 사후관리 : 전매금지 위반 현금 전환 · 등기 후 3년 안 양도 → 감면세액 전액 + 이자상당액, 그 밖 현금 전환·3년 안 증여·상속 → 현금보상과의 차액(§77의2③) [확인 필요]'); break; }
      case '77의3': { var af3 = decAcq(I), base = q.type === 'out' ? q.notifD : q.buyD;
        var r40 = !!q.zoneD && af3 <= q.zoneD, r25 = !!base && af3 <= addY(base, -20);
        o.rate = r40 ? 40 : r25 ? 25 : 0;
        st('개발제한구역 지정일 이전 취득(40%) 또는 ' + (q.type === 'out' ? '사업인정고시일' : '매수청구·협의매수일') + '부터 20년 이전 취득(25%)', o.rate > 0, '취득일 ' + af3 + (af3 !== A ? '(피상속인 · ③)' : '') + ' → ' + o.rate + '%');
        st('취득일~' + (q.type === 'out' ? '사업인정고시일' : '매수청구일') + ' 소재지 거주(조특령 §74①)', q.reside);
        if (q.type === 'out') st('해제일부터 ' + (q.ez ? 5 : 1) + '년 안 사업인정고시', !!q.releaseD && !!q.notifD && q.notifD <= addY(q.releaseD, q.ez ? 5 : 1), '해제 ' + (q.releaseD || '없음') + ' · 고시 ' + (q.notifD || '없음'));
        st('2028.12.31.까지 양도', S <= '2028-12-31'); break; }
      case '85의7': case '85의8': case '85의9': case '83': {
        var oldV = N('oldV') || I.sale, y7 = c === '85의9' ? N('useY') : N('runY');
        if (c === '85의7') { st('사업인정고시일부터 소급 2년 이상 가동(또는 1년 가동 + 5년 보유 토지)', y7 >= 2 || q.land5, y7 + '년'); st('2026.12.31.까지 사업시행자에게 양도', S <= '2026-12-31'); CK.push('§85의7 과 §77 동시 해당 = 하나만 선택(§127⑧)'); }
        if (c === '85의8') { st('2년 이상 공장시설 갖추고 사업한 중소기업', y7 >= 2 && q.sme, y7 + '년'); st('2009.1.1.~2028.12.31. 양도', inR(S, '2009-01-01', '2028-12-31')); }
        if (c === '85의9') { st('사업인정고시일부터 소급 5년 이상 사용 물류시설', y7 >= 5, y7 + '년'); st('2010.1.1.~2026.12.31. 양도', inR(S, '2010-01-01', '2026-12-31')); }
        if (c === '83') { st('3년 이상 운영', y7 >= 3, y7 + '년'); st('2017.1.1.~2022.12.31. 양도(일몰)', inR(S, '2017-01-01', '2022-12-31')); }
        if (c !== '83') st('이전 지역 요건', q.area); st('이전 방법·기한', q.move);
        o.mode = 'defer'; o.ratio = Math.min(1, N('newV') / oldV); o.part = mulDiv(inc, Math.round(o.ratio * 1e6), 1e6);
        o.why = '분할납부 대상 = 세액 × MIN(1, 새 시설 취득가액 ' + won0(N('newV')) + ' ÷ 기존 양도가액 ' + won0(oldV) + ')';
        o.sched = c === '85의9' ? '확정신고기한 종료일 이후 3년 되는 날부터 3년 균분(3년 거치 3년 분할)' : c === '83' ? '3년 거치 5년 분할(책 543)' : '확정신고기한 종료일 이후 5년 되는 날부터 5년 균분(5년 거치 5년 분할)';
        CK.push(nm + ' 분할납부 대상 세액 = 양도차익 × 비율에 대한 세액 → 산출세액 비례로 계산(시행령 식 미대조) [확인 필요] · 이전 안 함·3년 안 폐업 → 분할납부할 세액 + 이자상당액(§33③ 후단)'); break; }
      case '97': st('2000.12.31. 이전 임대개시', !!q.startD && q.startD <= '2000-12-31', q.startD || '칸 없음'); st('5호 이상 임대(조특령 §97①)', q.n5); st('국민주택 · 부수토지 2배', q.small); st('신축 시기 요건(①1호 · 2호)', q.built); st('5년 이상 임대', N('rentY') >= 5, N('rentY') + '년'); st('거주자(비거주자 불가 · 재산-338)', !I.nonres);
        o.rate = N('rentY') >= 10 || q.kindR === 'build' || q.kindR === 'buy' ? 100 : 50; o.why = q.kindR === 'gen' && N('rentY') < 10 ? '일반 임대 5년 이상 50%' : '100%(' + (N('rentY') >= 10 ? '10년 이상' : '건설·매입임대 5년 이상') + ')'; break;
      case '97의2': st('5년 이상 임대', N('rentY') >= 5, N('rentY') + '년'); st('신축임대주택 1호 포함 2호 이상', q.n2); st('국민주택', q.small); st('1999.8.20.~2001.12.31. 요건', q.period); st('임대사업자 등록', q.reg); o.rate = 100; break;
      case '97의3': { var lim3 = q.build ? '2027-12-31' : '2020-12-31', pre23 = !!q.regD && q.regD <= '2022-12-31', ry = N('rentY');
        var pct = ry >= 10 ? 70 : (pre23 && ry >= 8 ? 50 : 0);
        var sd97 = I.saleDate || '';   
        if (sd97 && sd97 < '2015-01-01') pct = ry >= 8 ? 60 : 0; else if (sd97 && sd97 < '2016-01-01') pct = ry >= 10 ? 60 : ry >= 8 ? 50 : 0;
        st('등록 ' + lim3.slice(0, 4) + '.12.31.까지(' + (q.build ? '민간건설임대 · 현행 ①' : '매입임대 · 2020.12.31. 판') + ')', !!q.regD && q.regD <= lim3, q.regD || '칸 없음'); st('2020.7.11. 이후 아파트 등록·단기 변경 아님', !q.aptX);
        st('임대료·보증금 5% 증액 제한(②2호)', q.rent5); st('국민주택규모', q.small);
        if (A >= '2018-09-14') st('임대개시일 기준시가 ' + (q.cap ? '6억원' : '3억원') + ' 이하(2018.9.14. 이후 취득)', N('std') > 0 && N('std') <= (q.cap ? 6e8 : 3e8), won0(N('std')));
        st(pre23 ? '8년 이상 50% · 10년 이상 70%(2022.12.31. 이전 등록 · 책 368)' : '10년 이상 계속 임대(70%)', pct > 0, ry + '년 → ' + pct + '%');
        if (pre23) L.push({ t: '§97의3 2022.12.31. 이전 등록분 = 종전 규정(8년 50% · 10년 70%)', ok: null, why: '조특법 부칙 제19199호 §38 · 원문 확인' });
        var g4 = q.stdAcq || q.stdStart || q.stdEnd || q.stdSale; if (!g4) D.push('§97의3 임대기간 중 양도차익 = 양도차익 전부(기준시가 4칸 비움)');
        o.ltFn = function (H) { var g = H.gain, rg = g;
          if (g4) { var dn = N('stdSale') - N('stdAcq'), nu = N('stdEnd') - N('stdStart'); rg = dn > 0 ? Math.max(0, Math.min(g, mulDiv(g, Math.max(0, nu), dn))) : g; }
          var L1 = ltRateAt(H.holdY, 0, false, H.saleDate), rest = g - rg;
          return { t: 1, pct: rg === g ? pct : null, hold: pct, res: 0, full: fl(rg * pct / 100) + fl(rest * L1.pct / 100), why: '조특법 §97의3 임대기간 중 양도차익 ' + won0(rg) + ' × ' + pct + '%' + (rest > 0 ? ' + 나머지 ' + won0(rest) + ' × 표1 ' + L1.pct + '%(사전법규재산2026-439)' : '') }; };
        CK.push('§97의3 은 §97의4 · §97의5 와 중복 안 됨(§97의3② · §97의5②)'); break; }
      case '97의4': { var ry4 = N('rentY'), add = ry4 >= 10 ? 10 : ry4 >= 9 ? 8 : ry4 >= 8 ? 6 : ry4 >= 7 ? 4 : ry4 >= 6 ? 2 : 0;
        st('6년 이상 임대', add > 0, ry4 + '년 → 추가 ' + add + '%p'); st('2018.3.31. 이전 등록(소령 §167의3①2호 가·다목 장기임대주택)', !!q.regD && q.regD <= '2018-03-31', q.regD || '칸 없음');
        st('임대개시일 기준시가 ' + (q.cap ? '6억원' : '3억원') + ' 이하', N('std') > 0 && N('std') <= (q.cap ? 6e8 : 3e8), won0(N('std')));
        if (I.reform26 && I.nonres && S >= '2029-01-01') st('거주자(2029.1.1. 이후 양도 비거주자 제외 · 2026 세제개편안 정부안, 국회 미통과)', false, '비거주자');   
        o.ltFn = function (H) { if (H.lt.t === 2) return null; var p = (H.lt.pct || 0) + add; return { t: 1, hold: H.lt.pct || 0, res: 0, pct: p, add: add, why: '표1 ' + (H.lt.pct || 0) + '% + 조특법 §97의4 추가 ' + add + '%p(임대 ' + ry4 + '년)' }; };
        CK.push('§97의4 : 1세대1주택 표2 대상이면 적용 안 함(①단서) · 장특 합계 한도 문언 없음 [확인 필요]'); break; }
      case '97의5': { var cd = q.contractD || A; st('2015.1.1.~2018.12.31. 매입임대 취득(계약금 납부 포함)', inR(cd, '2015-01-01', '2018-12-31'), cd); st('취득일부터 3개월 안 장기일반·공공지원 등록', q.reg3m); st('등록 후 10년 이상 계속 임대', N('rentY') >= 10, N('rentY') + '년'); st('임대료 5% 증액 제한', q.rent5);
        var P5 = YS.stdPart(inc, q.stdAcq, q.stdEnd, q.stdSale); if (P5.cfm) D.push('§97의5 임대기간 중 소득 = 소득 전부(기준시가 칸 비움)'); o.part = P5.part; o.why = '임대기간 중 소득 = 양도소득금액 ' + P5.why + '(조특령 §97의5②)'; break; }
      case '98': { st('1995.11.1.~1997.12.31. 또는 1998.3.1.~1998.12.31. 취득', inR(A, '1995-11-01', '1997-12-31') || inR(A, '1998-03-01', '1998-12-31'), A); st('5년 이상 보유·임대', fullYears(A, S) >= 5); st('서울 밖 미분양 국민주택', q.unsold);
        o.rateFn = function () { return [{ n: '조특법 §98 미분양 국민주택 20%(①1호)', flat: 20, k: 'f20' }]; }; CK.push('§98 : 종합소득세 계산 방법(①2호) 선택은 계산 안 함 · 세율 특례라 농특세 감면 정의(농특세법 §2①) 밖으로 봄 [확인 필요]'); break; }
      case '98의2': st('2008.11.3.~2010.12.31. 취득(계약금 납부 포함)', inR(A, '2008-11-03', '2010-12-31'), A); st('수도권 밖 미분양·신규분양주택', q.unsold);
        o.rateFn = function () { return [{ n: '기본세율(조특법 §98의2①2호)', add: 0, k: 'b' }]; };
        o.ltFn = function (H) { var L2 = ltRateAt(H.holdY, 0, true, H.saleDate); return { t: 2, hold: L2.hold, res: 0, pct: L2.hold, why: '조특법 §98의2①1호 표2 보유기간별 공제율 ' + L2.hold + '%' }; };
        CK.push('§98의2 장특 = 표2 「보유기간별 공제율」만(거주기간별 공제율은 문언에 없음 · 2021.1.1. 이후 표2 나뉨) [확인 필요]'); break;
      case '98의3': { var nr = !!I.nonres; st((nr ? '2009.3.16.' : '2009.2.12.') + '~2010.2.11. 최초 계약 취득(계약금 납부 포함)', inR(A, nr ? '2009-03-16' : '2009-02-12', '2010-02-11'), A); st('서울 밖(지정지역 제외) 미분양주택 요건', q.unsold); if (q.dense) st('과밀억제권역 대지 660㎡ · 연면적 149㎡ 이내', q.areaOK);
        o.rate = q.dense ? 60 : 100; r5(q.dense ? 60 : 100); o.rateFn = function () { return [{ n: '기본세율(조특법 §98의3④2호)', add: 0, k: 'b' }]; }; o.noHeavy = '조특법 §98의3④ 기본세율'; break; }
      case '98의4': st('2009.3.16.~2010.2.11. 취득', inR(A, '2009-03-16', '2010-02-11'), A); st('취득일·양도일 모두 국내사업장 없는 비거주자(기준-2022-법무재산-0187)', q.nrBoth && !!I.nonres); st('§98의3 미분양주택 아님', q.notUnsold); o.rate = 10;
        if (I.reform26) { st('2028.12.31. 이전 양도(2026 세제개편안 양도기한 신설안 · 국회 미통과)', S <= '2028-12-31', S); CK.push('§98의4 양도기한(2028.12.31.) 신설안 : 상세본에 적용시기 문구 없음 [확인 필요]'); }   
        break;
      case '71의3': { var y3 = S.slice(0, 4), rY3 = (+I.resY || 0) + (+I.resM || 0) / 12, sh3 = Math.min(100, Math.max(0, q.share === '' || q.share == null ? 100 : N('share')));
        st('개정안 가정 켬(reform26 · 2026 세제개편안 정부안, 국회 미통과)', !!I.reform26); st('2027.1.1.~2028.12.31. 양도', inR(S, '2027-01-01', '2028-12-31'), S);
        st('양도일 기준 만 65세 이상', q.age65); st('1세대 1주택', I.count === 1 || !!I.temp2, '주택 수 ' + I.count); st('수도권 소재 주택', q.capArea);
        st('양도일 현재 2년 이상 계속 거주 중', q.res2); st('보유기간 중 총 5년 이상 거주', rY3 >= 5, '거주 ' + (Math.round(rY3 * 100) / 100) + '년');
        st('특수관계인 외 제3자에게 양도', q.third && !I.related); st('양도 후 6개월 안 비수도권 이주', q.move6);
        o.rate = y3 === '2028' ? 30 : 50; o.capOwn = Math.floor((y3 === '2028' ? 3e8 : 5e8) * sh3 / 100); o.why = '양도소득 전부 · ' + y3 + '년 양도 ' + o.rate + '%, 한도 ' + won0(o.capOwn) + (sh3 < 100 ? '(지분·분할 ' + sh3 + '% 안분)' : '');
        CK.push('§71의3 사후관리(개정안) : 양도 후 6개월 안 비수도권 미이주, 5년 안 수도권 주택 취득·수도권 이주, 5년 안 같은 주택 세대원 재매수 → 2개월 안 감면세액 + 이자상당가산액(1일 0.022%) 납부');
        CK.push('§71의3 농어촌특별세 비과세 여부, 지방소득세 감면(지특법), 감면 종합한도(§133) 포함 여부 = 개정안 문구 없음 → 농특세 20%, 한도 = 이 조 한도만으로 계산 [확인 필요]'); break; }
      case '97의11': { var bD = q.baseD || '', lo = bD ? addY(bD, 1) : '', hi = bD ? addY(bD, 2) : '';
        st('개정안 가정 켬(reform26 · 2026 세제개편안 정부안, 국회 미통과)', !!I.reform26); st('2028.1.1.~2028.12.31. 양도', inR(S, '2028-01-01', '2028-12-31'), S);
        st('임대의무기간 종료 후 자동 등록말소된 조정대상지역 매입임대 아파트', q.auto); st('양도 당시 조정대상지역', !!I.adjSale);
        st('기산일부터 1년 지나 2년 이내 양도', !!bD && S > lo && S <= hi, bD ? '기산일 ' + bD + ' → ' + lo + ' 다음 날 ~ ' + hi : '기산일 칸 없음');
        var n11 = Math.round(+I.count || 1) >= 3, add11 = n11 ? 15 : 10;
        var g11 = q.stdAcq || q.stdStart || q.stdEnd || q.stdSale; if (!g11) D.push('§97의11 임대기간 중 양도차익 = 양도차익 전부(기준시가 4칸 비움)');
        o.rateFn = function () { return [{ n: '조특법 §97의11 중과세율 1/2(기본세율 + ' + add11 + '%p · 개정안)', add: add11, k: 'h' + add11 }]; }; o.noHeavy = '조특법 §97의11 중과세율 1/2 적용(개정안)';
        o.ltFn = function (H) { var g = H.gain, rg = g;
          if (g11) { var dn = N('stdSale') - N('stdAcq'), nu = N('stdEnd') - N('stdStart'); rg = dn > 0 ? Math.max(0, Math.min(g, mulDiv(g, Math.max(0, nu), dn))) : g; }
          var rest = g - rg, rp = (H.lt && H.lt.pct) || 0;
          return { t: 1, pct: rg === g ? 30 : null, hold: 30, res: 0, full: fl(rg * 30 / 100) + fl(rest * rp / 100), why: '조특법 §97의11 임대기간 중 양도차익 ' + won0(rg) + ' × 우대 30%(개정안)' + (rest > 0 ? ' + 나머지 ' + won0(rest) + ' × ' + rp + '%' : '') }; };
        CK.push('§97의11 : 임대기간 밖 양도차익의 공제율, 2029.1.1. 이후 「중과 전면 적용·우대공제 배제」(v8 요약 표)는 상세본 조문 문구로 확인 못 함 [확인 필요] · 법인 = 추가과세 10%(이 계산 밖)'); break; }
      case '30의8': { var my = Math.floor(N('mgmtY'));
        st('개정안 가정 켬(reform26 · 2026 세제개편안 정부안, 국회 미통과)', !!I.reform26); st('2028.1.1.~2030.12.31. 양도', inR(S, '2028-01-01', '2030-12-31'), S);
        st('매도자 피승계기업 20년 이상 계속 경영', my >= 20, my + '년'); st('매도자 60세 이상 최대주주(최대출자자)', q.age60); st('가업상속공제 대상 업종 + 중소·중견(매출 5천억원 미만)', q.bizOK);
        st('매수자 요건(같은 대분류 업종 10년 경영 또는 5년 근무 임직원)', q.buyer); st('사업승계 위해 일정 비율 이상 양도', q.ratio);
        o.rate = 20; o.capOwn = my * 50000000; o.why = '양도소득 전부 · 20% 세액감면, 한도 경영연수 ' + my + '년 × 5천만원 = ' + won0(o.capOwn) + '(감면 종합한도와 별도)';
        CK.push('§30의8 사후관리(개정안) : 매도자가 5년 안 다시 사들이면 감면세액 + 이자상당액 추징 · 사업승계 유형·양도 비율 = 대통령령(미정) · 농어촌특별세 = 20%로 계산 [확인 필요]'); break; }
      case '98의5': { var off = N('offer'), cut = off > 0 ? (off - N('price')) / off * 100 : 0; o.rate = cut <= 10 ? 60 : cut <= 20 ? 80 : 100;
        st('2011.4.30.까지 최초 계약 취득', A <= '2011-04-30', A); st('2010.2.11. 현재 수도권 밖 미분양주택', q.unsold); L.push({ t: '분양가격 인하율 ' + (Math.round(cut * 100) / 100) + '% → 감면율 ' + o.rate + '%', ok: true, why: '10% 이하 60 · 20% 이하 80 · 초과 100(①각 호)' });
        if (!off) D.push('§98의5 분양가격 인하율 0% → 60%(offer 비움)'); CK.push('§98의5 취득 시작일 = 책 2010.5.14.(시행일) · 원문은 「2011.4.30.까지」만 [확인 필요]');
        r5(o.rate); o.rateFn = function () { return [{ n: '기본세율(조특법 §98의5③)', add: 0, k: 'b' }]; }; o.noHeavy = '조특법 §98의5③ 기본세율'; break; }
      case '98의6': st('준공후미분양 · 취득 당시 기준시가 6억원 이하', N('std') > 0 && N('std') <= 6e8, won0(N('std'))); st('연면적 149㎡ 이하', N('area') > 0 && N('area') <= 149, N('area') + '㎡'); st('임대 요건(' + (q.type === '2' ? '①2호 5년 임대' : '①1호 2년 임대 주택 취득') + ')', q.rentOK);
        o.rate = 50; if (r5(50) && q.type === '2') { o.rate = 0; L.push({ t: '①2호 = 5년 안 양도 세액감면 없음(1호만)', ok: true }); }
        o.rateFn = function () { return [{ n: '기본세율(조특법 §98의6③)', add: 0, k: 'b' }]; }; o.noHeavy = '조특법 §98의6③ 기본세율'; break;
      case '98의7': { var c7 = q.contractD || A; st('2012.9.24.~2012.12.31. 최초 계약(계약금 납부)', inR(c7, '2012-09-24', '2012-12-31'), c7); st('취득가액 9억원 이하', I.acq <= 9e8, won0(I.acq)); st('2012.9.24. 현재 미분양', q.unsold); r5(100); break; }
      case '98의8': { var c8 = q.contractD || A; st('2015.1.1.~2015.12.31. 최초 계약', inR(c8, '2015-01-01', '2015-12-31'), c8); st('취득가액 6억원 이하', I.acq <= 6e8, won0(I.acq)); st('연면적 135㎡ 이하', N('area') > 0 && N('area') <= 135, N('area') + '㎡'); st('5년 이상 임대 · 등록', q.rent5);
        var P8 = YS.stdPart(inc, q.stdAcq, q.std5, q.stdSale); if (P8.cfm) D.push('§98의8 5년간 소득 = 소득 전부(기준시가 칸 비움)'); o.part = Math.floor(P8.part * 50 / 100); o.why = '5년간 소득 × 50% → 과세대상소득금액에서 뺌 · ' + P8.why; break; }
      case '99': case '99의3': {
        if (c === '99') st('1998.5.22.~1999.6.30.(국민주택 1999.12.31.) 요건', q.period); else { var c9 = q.contractD || A; st('2000.11.1.~2003.6.30. 최초 계약·사용승인(①각 호 · 책 449 표)', inR(c9, '2000-11-01', '2003-06-30'), c9); st('지역 요건', q.area); }
        st('고가주택 아님(①단서)', !q.hi); st('거주자(주택건설사업자 제외)', !I.nonres);
        var w5 = S <= addY(A, 5);
        if (S <= '2015-12-31') { o.rate = 100; o.why = '2015.12.31. 이전 양도 = 양도소득세 100% 감면(책 419)'; break; }
        o.mode = 'inc';
        if (w5) { if (q.redev) { var P0 = YS.stdPart(inc, q.stdOldAcq, q.stdAcq, q.stdSale); o.part = Math.max(0, inc - P0.part); o.why = '5년 안 = 신축 취득 뒤 소득 = 양도소득금액 × (양도 − 신축 취득) ÷ (양도 − 종전 취득) 기준시가'; } else { o.part = inc; o.why = '5년 안 양도 = 취득일~양도일 소득 전부 뺌'; } }
        else { var a0 = q.redev ? N('stdOldAcq') : N('stdAcq'), dn9 = N('stdSale') - a0, nu9 = N('std5') - N('stdAcq');
          if (!(N('stdSale') || N('std5'))) { o.part = inc; D.push(nm + ' 5년간 소득 = 소득 전부(기준시가 칸 비움)'); o.why = '기준시가 칸 없음 — 전부 [확인 필요]'; }
          else { o.part = dn9 > 0 && nu9 > 0 ? Math.min(inc, mulDiv(inc, nu9, dn9)) : (dn9 <= 0 && nu9 > 0 ? inc : 0); o.why = '5년간 소득 = 양도소득금액 × (5년 되는 날 ' + won0(N('std5')) + ' − 취득 ' + won0(N('stdAcq')) + ') ÷ (양도 ' + won0(N('stdSale')) + ' − ' + (q.redev ? '종전주택 ' : '') + '취득 ' + won0(a0) + ')'; } }
        break; }
      case '99의2': { var c2 = q.contractD || A; st('2013.4.1.~2013.12.31. 최초 계약(계약금 지급 포함)', inR(c2, '2013-04-01', '2013-12-31'), c2); st('취득가액 6억원 이하 또는 85㎡ 이하', I.acq <= 6e8 || (N('area') > 0 && N('area') <= 85), won0(I.acq) + ' · ' + N('area') + '㎡'); st('사업주체 등 · 1세대1주택자 주택', q.seller); st('확인 날인(서면-2019-법령해석재산-2267)', q.stamp);
        r5(100); CK.push('§99의2 농어촌특별세 — 책에 언급 없음, 농특세법 시행령 §4⑦ 비과세 목록에 없어 20% 과세로 계산 [확인 필요]'); break; }
      case '99의4': { var home = q.kindH === 'home', ra = q.ruralAcqD || '';
        st('취득 ' + (home ? '2009.1.1.' : '2003.8.1.') + '~2028.12.31.', inR(ra, home ? '2009-01-01' : '2003-08-01', '2028-12-31'), ra || '칸 없음');
        var lim4 = q.hanok ? 4e8 : 3e8; st('취득 당시 기준시가 ' + (q.hanok ? '4억원' : '3억원') + ' 이하', N('std') > 0 && N('std') <= lim4, won0(N('std'))); if (S < '2023-01-01') CK.push('§99의4 2022.12.31. 이전 양도 가액 기준(2억원 등 연혁) [확인 필요]');
        st('지역 요건', q.area); st('일반주택과 같거나 연접한 곳 아님', q.notNear); st('양도 주택 = 농어촌주택등 취득 전부터 보유', q.preOwned);
        if (ra && fullYears(ra, S) < 3) CK.push('§99의4 농어촌주택등 3년 보유 전 양도 — 뒤에 3년 못 채우면 줄어든 세액 추징(조특령 §99의4 · 수용·상속·멸실 제외)');
        o.n = 1; break; }
      case '71의2': { var pa = q.popAcqD || '', lim7 = q.zone === 'pop' ? (pa >= '2025-08-14' ? 9e8 : 4e8) : 4e8;
        st('2024.1.4.~2026.12.31. 취득', inR(pa, '2024-01-04', '2026-12-31'), pa || '칸 없음'); if (q.zone === 'concern') st('인구감소관심지역 = 2025.11.28. 이후 취득(책 352)', pa >= '2025-11-28');
        st('취득 당시 기준시가 ' + won0(lim7) + ' 이하', N('std') > 0 && N('std') <= lim7, won0(N('std'))); st('종전 주택과 다른 시군구', !q.sameSgg); st('분양권 취득 아님(사전법규재산2026-596)', !q.bunyang); st('양도 주택 = 취득 전부터 보유 · 1주택(입주권·분양권) 1세대', q.preOwned && (+I.count || 1) <= 2);
        o.n = 1; break; }
      case '98의9': { var na = q.newAcqD || '', lim9 = na <= '2026-02-26' ? 6e8 : 7e8;
        st('2024.1.10.~2026.12.31. 취득', inR(na, '2024-01-10', '2026-12-31'), na || '칸 없음'); st('수도권 밖', q.outCap); st('전용 85㎡ 이하', N('area') > 0 && N('area') <= 85, N('area') + '㎡'); st('취득가액 ' + won0(lim9) + ' 이하', N('price') > 0 && N('price') <= lim9, won0(N('price'))); st('사업주체 최초 계약 · 미분양', q.seller); st('양도 주택 = 미분양주택 취득 전부터 보유 · 1주택 1세대', q.preOwned && (+I.count || 1) <= 2);
        o.n = 1; break; }
      case 'exH': { var of = q.of || '98의3', nn = Math.max(0, Math.round(N('n')));
        if (of === '99' || of === '99의3') st('그 밖 주택을 2007.12.31.까지 양도(§' + of + '②)', S <= '2007-12-31');
        st('감면주택 ' + nn + '채', nn > 0); o.n = nn; o.why = '§' + of + ' 감면주택 = 소유주택으로 보지 않음'; break; }
      case '14': st('주식 양도', /stock|other/.test(I.kind) || I.kind === 'stock'); st('그 호 취득 기간', q.acqOK); st('§13② 출자 방법', q.method); if (q.type === '4' || q.type === '8') st('출자일부터 3년 지남', q.hold3); st('특수관계 없음', q.noRel); if (q.type === '4') st('양도일 현재 벤처기업 주식', q.still); o.why = '양도소득으로 보지 않음(§14①) · 농특세 비과세(농특세법 시행령 §4⑦1호)'; break;
      case '16의4': st('적격 주식매수선택권 · 특례 신청 · 2027.12.31. 이전 부여', q.apply);
        o.acq = Math.max(N('exPrice'), N('grantFMV')) + N('c162') - N('d162'); o.why = '취득가액 = MAX(실제 매수가액, 부여 당시 시가) + (C − D)(§16의4 · 양도소득금액 = A − B − (C − D))'; break;
      case '16의5': st('2016.1.1.~2020.12.31. 현물출자(일몰)', inR(q.inD || '', '2016-01-01', '2020-12-31'), q.inD || '칸 없음'); o.acq = N('ipAcq'); o.why = '양도차익 = 주식 양도가액 − 산업재산권 취득가액(§16의5)'; break;
      case '121의28': st('사업재편계획 · 채무상환', q.plan); st('2026.12.31. 이전 증여', !!q.giftD && q.giftD <= '2026-12-31', q.giftD || '칸 없음');
        o.part = I.sale > 0 ? mulDiv(inc, Math.min(N('giftV'), I.sale), I.sale) : 0; o.why = '양도차익상당액 = 양도소득금액 × 증여금액 ' + won0(N('giftV')) + ' ÷ 양도가액(조특령 §116의32 · 책 555 식 판독 흐림)'; CK.push('§121의28③ 농특세 — 시행령 §4 비과세 목록에 없어 20% 과세로 계산 · 법인 사후관리 사유 때 법인이 주주 감면세액 납부(④) [확인 필요]'); break;
      case '121의30': st('사업재편계획 · 특수관계 아닌 교환양수법인', q.plan);
        if (q.stage === 'sell') { o.mode = 'pre'; o.acq = I.acq - (N('totN') > 0 ? mulDiv(N('deferInc'), N('soldN'), N('totN')) : 0); o.why = '처분 주식 취득가액 = 취득가액 − 과세이연소득 × 처분 주식 수 ÷ 양수 주식 수(조특령 §116의34⑤1호)'; }
        else { st('2026.12.31. 이전 교환', S <= '2026-12-31'); o.ratio = 1; o.sched = '교환양수법인 주식 처분·상속·증여 때까지 이연 · 5년 안 사후관리 사유 → 반기 말일부터 2개월 안 + 이자상당가산액(1일 22/100,000)'; } break;
      case '121의34': { var need3 = q.sme ? 2 : 3, ov = N('oldV') || I.sale; st('수도권 ' + need3 + '년 이상 계속 사업', N('bizY') >= need3, N('bizY') + '년'); st('이전 방법·기한', q.move); st('2026.12.31.까지 양도', S <= '2026-12-31');
        o.ratio = Math.min(1, N('newV') / ov); o.part = mulDiv(inc, Math.round(o.ratio * 1e6), 1e6); o.why = '양도차익상당액 = 양도차익 × 신규 취득가액 ' + won0(N('newV')) + ' ÷ 종전 양도가액 ' + won0(ov) + '(1 한도 [확인 필요])'; o.sched = '신규사업용부동산 처분 연도에 납부'; break; }
      case '31': st('중소기업 · 소비성서비스업 아님', q.sme); st('주된 자산 모두 승계 · 사업 동일성', q.allAssets); st('통합 주식가액 ≥ 순자산가액(조특령 §28①)', N('stockV') >= N('netV') && N('netV') > 0, won0(N('stockV')) + ' / ' + won0(N('netV'))); st('이월과세 적용신청', q.apply);
        o.ratio = 1; o.sched = '통합법인이 그 자산을 양도할 때 법인세로 납부 · 5년 안 사업 폐지·주식 50% 처분 → 이월과세액 양도소득세로 납부'; break;
      case '32': st('사업용고정자산(주택·주택 취득 권리 제외 · ①단서)', I.kind !== 'house' && I.kind !== 'ipju' && I.kind !== 'bunyang'); st('신설 법인 자본금 ≥ 순자산가액(②)', N('capital') >= N('netV') && N('netV') > 0, won0(N('capital')) + ' / ' + won0(N('netV'))); st('소비성서비스업 아님 · 사업장 전부', q.notConsum); st('이월과세 적용신청서(대법 2016두48386)', q.apply);
        o.ratio = 1; o.sched = '전환법인이 그 자산을 양도할 때 법인세로 납부(그 해 다른 양도 없다고 본 산출세액) · 설립일부터 5년 안 사업 폐지·주식 50% 처분 → 양도소득세로 납부'; break;
      case '97의9': st('2026.1.1.~2028.12.31. 현물출자', inR(q.inD || S, '2026-01-01', '2028-12-31')); st('설립 신고 수리일부터 5년 안', q.within5); st('토지·건물', I.kind !== 'ipju' && I.kind !== 'bunyang');
        o.ratio = 1; o.sched = '받은 주식 처분·해산 등 사유 달 말일부터 2개월(증여 3개월, 상속 6개월) 안 납부 · 공모 전 처분 등 이자상당가산액'; CK.push('§97의9 = 2025.12.23. 신설(책은 「§97의9」로 공공매입임대 토지와 같은 번호 · 현행 공공매입임대 토지는 §97의10)'); break;
      case '97의10': st('공공매입임대 건설 약정자에게 주택 건설용 토지 양도', q.agree); st('2021.3.16.~2027.12.31. 양도', inR(S, '2021-03-16', '2027-12-31')); o.rate = 10; break;
      case 'k89': { var v1 = N('v1'), v2 = N('v2'), mx = Math.max(v1, v2), df = Math.abs(v1 - v2);
        st('쌍방 가액 차이 ≤ 큰 편의 1/4(시행령 §153①)', mx > 0 && df * 4 <= mx, '차이 ' + won0(df) + ' / ' + won0(mx)); if (q.exType === '3') st('새 농지 3년 이상 재촌 경작', q.farm3y); o.why = '농지 교환·분합 비과세(소득세법 §89①2호) — 조특법 감면 아님(농특세 없음)'; break; }
      default: st('조문 코드 모름 — ' + c, false);
    }
    o.ok = ok; o.L = L; return o;
  };
  YS.capsFor = function (S, py, p4) {
    var Y = function (k) { return +py[k] || 0; }, P = function (k) { return +p4[k] || 0; };
    if (S >= '2025-01-01') return [
      { n: '§133①1호 과세기간 1억원', lim: 1e8, used: Y('A') + Y('x'), on: ['A', 'Ax'] },
      { n: '§133①2호나 5개 과세기간 2억원', lim: 2e8, used: Y('A') + P('A'), on: ['A'] },
      { n: '§133①2호가 §70 5개 과세기간 1억원', lim: 1e8, used: Y('d70') + P('d70'), on: ['A70'] },
      { n: '§133②1호 과세기간 2억원', lim: 2e8, used: Y('B'), on: ['B'] },
      { n: '§133②2호 5개 과세기간 3억원', lim: 3e8, used: Y('B') + P('B'), on: ['B'] }];
    if (S < '2018-01-01') { var H = YS.capHist(S); return [
      { n: '§133 과세기간 ' + (H.y / 1e8) + '억원(' + H.when + ' 양도 · 책 476)', lim: H.y, used: Y('A') + Y('x') + Y('B'), on: ['A', 'Ax', 'B'] }].concat(H.f ? [
      { n: '§133 5개 과세기간 ' + (H.f / 1e8) + '억원(' + H.when + ' 양도 · 책 476)', lim: H.f, used: Y('A') + P('A') + Y('B') + P('B') - Y('b3') - P('b3'), on: ['A', 'B2'] }] : []).concat(S >= '2006-01-01' ? [
      { n: '§133 §70 5개 과세기간 1억원', lim: 1e8, used: Y('d70') + P('d70'), on: ['A70'] }] : []); }
    return [   
      { n: '§133①1호 과세기간 1억원(§77·§77의2·§77의3 포함 · 2024.12.31. 판)', lim: 1e8, used: Y('A') + Y('x') + Y('B'), on: ['A', 'Ax', 'B'] },
      { n: '§133①2호나 5개 과세기간 2억원(§77·§77의2 포함 · 2024.12.31. 판)', lim: 2e8, used: Y('A') + P('A') + Y('B') + P('B') - Y('b3') - P('b3'), on: ['A', 'B2'] },
      { n: '§133①2호가 §70 5개 과세기간 1억원', lim: 1e8, used: Y('d70') + P('d70'), on: ['A70'] }];
  };
  YS.capHist = function (S) {   
    if (S < '2002-01-01') return { y: 3e8, f: 0, when: '1996.1.1.~2001.12.31.' };
    if (S < '2004-01-01') return { y: 2e8, f: 0, when: '2002.1.1.~2003.12.31.' };
    if (S < '2006-01-01') return { y: 1e8, f: 0, when: '2004.1.1.~2005.12.31.' };
    if (S < '2009-01-01') return { y: 1e8, f: 1e8, when: '2006.1.1.~2008.12.31.' };
    if (S < '2016-01-01') return { y: 2e8, f: 3e8, when: '2009.1.1.~2015.12.31.' };
    return { y: 1e8, f: 3e8, when: '2016.1.1.~2017.12.31.' };
  };
  
  YS.compStdPick = function (notifD, priceD, pubs) {
    var c = (pubs || []).filter(function (x) { return x.pub <= priceD && (priceD < notifD || x.base < notifD); });
    if (!c.length) return null;
    c.sort(function (a, b) { return priceD < notifD ? (a.pub < b.pub ? 1 : -1) : (a.base < b.base ? 1 : -1); });
    return Object.assign({ rule: priceD < notifD ? '사업인정 전 협의 = 가격시점 당시 공시된 것 중 가격시점과 가장 가까운 것(§70③)' : '사업인정 후 = 고시일 전 공시기준일 · 협의·재결 당시 공시된 것 중 고시일과 가장 가까운 것(§70④)' }, c[0]);
  };
  YS.reliefPre = function (I, F, CK, DU, D) {   
    var q = I.relief, out = [], fx = [];
    (q.list || []).forEach(function (e) { var T = YS.RLAW[e.c]; if (!T) return;
      var ck = [], dd = [], J0 = YS.RJ(e.c, e, I, { inc: 0, CK: ck, D: dd }), kind = J0.mode || T.kind;
      if (kind !== 'count' && kind !== 'lt' && kind !== 'rate' && kind !== 'pre' && !J0.rateFn && !J0.noHeavy) return;
      if (kind === 'count' || kind === 'lt' || kind === 'rate' || kind === 'pre') { ck.forEach(function (x) { CK.push(x); }); dd.forEach(function (x) { D.push(x); }); }
      var it = { c: e.c, law: T.law, kind: kind, ok: J0.ok, steps: J0.L, partWhy: J0.why, nongFree: !!T.free, rate: 0, part: 0, red: 0, pre: true };
      if (!J0.ok) { if (kind === 'count' || kind === 'lt' || kind === 'rate' || kind === 'pre') out.push(it); return; }
      if (kind === 'count') { if (I.kind === 'house' || I.kind === 'ipju') { var n0 = Math.max(1, Math.round(+I.count || 1)); I.count = Math.max(1, n0 - (J0.n || 1)); it.why = '주택 수 ' + n0 + ' → ' + I.count; fx.push(T.law + ' : ' + it.why); } out.push(it); }
      if (kind === 'lt' || J0.ltFn) { var prev = I._ltHook; I._ltHook = prev ? function (H) { var a = prev(H); return J0.ltFn(a ? Object.assign({}, H, { lt: a }) : H) || a; } : J0.ltFn; if (kind === 'lt') out.push(it); }
      if (J0.rateFn) { I._rateHook = J0.rateFn; if (kind === 'rate') out.push(it); }
      if (J0.noHeavy || J0.rateFn) { I._hxExcl = J0.noHeavy || T.law + ' — 기본세율(중과 배제)'; }
      if (kind === 'pre') { if (J0.acq != null) { fx.push(T.law + ' : 취득가액 ' + won0(I.acq) + ' → ' + won0(J0.acq)); I.acq = J0.acq; } out.push(it); }
    });
    fx.forEach(function (x) { F.push('✓ ' + x); });
    return out;
  };
  YS.relief = function (r, I, F, CK, DU, D) {
    var q = I.relief, out = { items: [], total: 0, nong: 0 };
    D = D || [];
    if (!r || r.loss || r.exempt || !(r.nat > 0)) return null;
    if (I.unreg) { F.push('미등기 양도자산 — 조특법 감면 배제(조특법 §129②)'); return null; }
    var inc = r.income, py = q.priorYear || {}, p4 = q.prior4y || {};
    var caps = YS.capsFor(I.saleDate, py, p4).map(function (x) { return Object.assign({}, x, { left: Math.max(0, x.lim - x.used) }); });
    if (I.saleDate < '2018-01-01') CK.push('2017.12.31. 이전 양도 감면 한도 = 책 476 연도별 한도(과세기간·5년) · 대상 조문 범위(책 571~579 일람표 A − MAX(B…F))는 2018 판으로 묶음 [확인 필요]');
    var items = [], ctx = { inc: inc, CK: CK, D: D };
    if (q.s69 && q.s69.on) {
      var s = q.s69, L = [], ok = true, st = function (t, k, w) { L.push({ t: t, ok: !!k, why: w || '' }); ok = ok && !!k; };
      st('농지 소재지 재촌(같은·연접 시군구 또는 30km 이내 · 조특령 §66①)', !!s.reside, '');
      st((s.transfer3 ? '3년' : '8년') + ' 이상 직접 경작(소득 3,700만원 이상 과세기간 빼고 · 조특령 §66⑬⑭)', (+s.farmY || 0) >= (s.transfer3 ? 3 : 8), '자경 ' + (+s.farmY || 0) + '년' + (s.transfer3 ? ' · 경영이양 직불 농지 공사·농업법인 2026.12.31.까지 양도' : ''));
      st('시 주거·상업·공업지역 편입 3년 지난 농지 아님(조특령 §66④1호)', !s.cityInclOver3, '');
      if (s.transfer3) st('2026.12.31.까지 양도', I.saleDate <= '2026-12-31', '');
      var P = YS.s69Part(s, inc); if (P.cfm) CK.push('§69 감면소득 : ' + P.why);
      items.push({ c: '69', law: '조특법 §69 자경농지', kind: 'tax', rate: 100, part: P.part, g: ['A'], nongFree: true, ok: ok, steps: L, partWhy: P.why });
    }
    var LS = (q.list || []).map(function (e) { var T = YS.RLAW[e.c]; if (!T) return null; var J = YS.RJ(e.c, e, I, ctx), kind = J.mode || T.kind;
      if (kind === 'count' || kind === 'lt' || kind === 'rate' || kind === 'pre') return null;
      if (kind === 'tax' && J.rate <= 0 && J.ok) { J.ok = false; J.L.push({ t: '감면율 0%', ok: false }); }
      return { c: e.c, law: T.law, kind: kind, rate: J.rate, part: Math.min(inc, Math.max(0, J.part)), g: T.g, nongFree: !!T.free, freeWhy: T.free === 7 ? '(농특세법 §4 12호, 시행령 §4⑦1호)' : '', ok: J.ok, steps: J.L, partWhy: J.why, ratio: J.ratio, sched: J.sched, refund: J.refund, capOwn: J.capOwn };
    }).filter(Boolean);
    items = items.concat(LS.filter(function (x) { return x.kind === 'tax' && (x.g || []).indexOf('A') >= 0; }), LS.filter(function (x) { return x.kind === 'tax' && (x.g || []).indexOf('Ax') >= 0; }));
    if (q.s77 && q.s77.on) {
      var t = q.s77, L2 = [], ok2 = true, st2 = function (x, k, w) { L2.push({ t: x, ok: !!k, why: w || '' }); ok2 = ok2 && !!k; };
      var nd = t.notifD && t.notifD < I.saleDate ? t.notifD : I.saleDate, lim = addY(nd, -2);
      var acqFor = (I.hold && I.hold.kind === 'inh' && I.hold.decAcqD) ? I.hold.decAcqD : (I.gift && I.gift.on && I.gift.acqDate ? I.gift.acqDate : I.acqDate);
      st2('사업인정고시일(전 양도 = 양도일)부터 소급 2년 이전 취득', !!acqFor && acqFor <= lim, '취득일 ' + acqFor + (acqFor !== I.acqDate ? '(피상속인·증여자 취득일 · §77⑨)' : '') + ' · 기준 ' + lim + ' 이전');
      st2('2026.12.31. 이전 양도', I.saleDate <= '2026-12-31', '');
      var bp = Math.min(100, Math.max(0, +t.bondPct || 0)), br = [20, 35, 45].indexOf(+t.bondRate) >= 0 ? +t.bondRate : 20;
      var rate = (15 * (100 - bp) + br * bp) / 100, p77 = inc, w77 = bp ? '현금 15% × ' + (100 - bp) + '% + 채권 ' + br + '% × ' + bp + '%' : '현금 보상 15%';
      var d2 = LS.filter(function (x) { return x.c === '77의2' && x.ok; })[0];
      if (d2) { p77 = Math.max(0, inc - d2.part); w77 += ' · 대토보상 몫 ' + won0(d2.part) + ' 뺀 현금·채권 몫(사전법규재산2022-534)'; }
      items.push({ c: '77', law: '조특법 §77 공익사업 ' + (t.type === 3 || t.type === '3' ? '수용' : '협의양도'), kind: 'tax', rate: rate, part: p77, g: ['B', 'B2'], nongFree: !!t.farm, ok: ok2, steps: L2, partWhy: w77, own77: !!d2 });
    }
    items = items.concat(LS.filter(function (x) { return x.kind === 'tax' && (x.g || []).indexOf('B') >= 0; }), LS.filter(function (x) { return x.kind === 'tax' && !(x.g || []).length; }));
    (q.etc || []).forEach(function (e) { items.push({ law: e.law || '그 밖 감면', kind: 'tax', rate: +e.rate || 0, part: Math.min(inc, Math.round(+e.income || 0)), g: e.group === 'A' ? ['A'] : e.group === 'B' ? ['B', 'B2'] : e.group === 'Ax' ? ['Ax'] : [], nongFree: !!e.nongFree, ok: true, steps: [] }); });
    var incI = LS.filter(function (x) { return x.kind === 'inc'; }), defI = LS.filter(function (x) { return x.kind === 'defer'; }), exI = LS.filter(function (x) { return x.kind === 'exempt'; }), rfI = LS.filter(function (x) { return x.kind === 'refund'; });
    if (!items.length && !incI.length && !defI.length && !exI.length && !rfI.length) return null;
    
    var exOK = exI.filter(function (x) { return x.ok; })[0];
    if (exOK) { exOK.red = r.nat; exOK.nong = exOK.nongFree ? 0 : Math.floor(r.nat * 20 / 100); out.items = exI; out.total = r.nat; out.nong = exOK.nong; out.exempt = true;
      F.push('✓ ' + exOK.law + ' — 비과세 : ' + exOK.partWhy); return out; }
    exI.forEach(function (x) { x.red = 0; out.items.push(x); });
    
    var exInc = 0;
    incI.forEach(function (x) { if (!x.ok) { x.red = 0; return; } var a = Math.min(x.part, inc - exInc); x.part = a; exInc += a; });
    if (exInc > 0) {
      var nat0 = r.nat, TB = tableFor(I.saleDate), tx = inc - exInc, ded2 = Math.min(r.ded, tx), base2 = Math.max(0, tx - ded2), best = null;
      (r.cands || []).forEach(function (c) { var T2 = taxOf(base2, c, TB.t); c.nat = T2.nat; c.loc = T2.loc; c.pct = T2.pct; c.dedAmt = T2.ded; c.pick = false; if (!best || c.nat > best.nat) best = c; });
      if (best) { best.pick = true; r.rate = best; r.nat = best.nat; r.loc = best.loc; }
      r.exInc = exInc; r.ded = ded2; r.base = base2; r.incTaxable = tx;
      var dif = nat0 - r.nat;
      incI.forEach(function (x) { if (!x.ok) return; x.red = exInc > 0 ? Math.floor(dif * x.part / exInc) : 0; x.nong = x.nongFree ? 0 : Math.floor(x.red * 20 / 100); });
      out.exInc = exInc; out.incDiff = dif;
    }
    incI.forEach(function (x) { out.items.push(x); });
    
    var base = r.base, nat = r.nat, inc2 = inc - exInc, ded = r.ded;
    var taxOK = items.filter(function (x) { return x.ok; });
    var reliefInc = Math.min(inc2, taxOK.reduce(function (s, x) { return s + Math.min(x.part, inc2); }, 0)), nonRel = inc2 - reliefInc, C = Math.max(0, ded - nonRel);
    var used = 0, left = nat, covered = 0, cutPool = 0, first = null;
    
    var sumP = taxOK.reduce(function (s, x) { return s + Math.min(x.part, inc2); }, 0), CiM = null;
    if (taxOK.length > 1 && sumP <= inc2) { CiM = {}; var lc = C; taxOK.slice().sort(function (a, b) { return a.rate - b.rate; }).forEach(function (x) { var v = Math.min(lc, Math.min(x.part, inc2)); CiM[taxOK.indexOf(x)] = v; lc -= v; }); }
    items.forEach(function (x) {
      if (!x.ok) { x.red = 0; out.items.push(x); return; }
      x.part = Math.min(x.part, inc2);
      var f90 = function (p) { var Ci = CiM && p === x.part ? CiM[taxOK.indexOf(x)] : (reliefInc > 0 ? Math.floor(C * p / reliefInc) : 0); x.Ci = Ci; return base > 0 ? Math.floor(nat * Math.max(0, p - Ci) / base * x.rate / 100) : 0; };
      var raw;
      if (!first || x.own77) { raw = f90(x.part); covered += x.part; if (!first) first = x; }
      else if (covered + x.part > inc2 + 1) {   
        var rem = Math.max(0, inc2 - covered); raw = (rem > 0 ? f90(rem) : 0) + (cutPool > 0 ? Math.floor(cutPool * x.rate / 100) : 0); covered = Math.min(inc2, covered + rem); cutPool = 0; x.after = true;
        if (rem > 0) CK.push(x.law + ' : 앞 감면이 덮지 않은 나머지 소득 ' + won0(rem) + '에 적용(§127⑦ 단서를 소득 기준으로 읽음) [확인 필요]');
      } else { raw = f90(x.part); covered += x.part; }
      if (x.Ci == null) x.Ci = reliefInc > 0 ? Math.floor(C * x.part / reliefInc) : 0;
      var red = Math.min(raw, left), hit = [];
      if (x.capOwn != null && red > x.capOwn) { hit.push(x.law.replace(/^조특법 /, '').replace(/\(.*$/, '') + ' 감면 한도 ' + won0(x.capOwn)); red = x.capOwn; }   
      caps.forEach(function (k) { if ((x.g || []).some(function (g) { return k.on.indexOf(g) >= 0; })) { if (red > k.left) hit.push(k.n); red = Math.min(red, k.left); } });
      caps.forEach(function (k) { if ((x.g || []).some(function (g) { return k.on.indexOf(g) >= 0; })) k.left -= red; });
      x.raw = raw; x.red = red; x.capCut = raw - red > 0 && x.rate >= 100 ? raw - red : 0; x.capHit = hit;
      if (x.capCut) cutPool += x.capCut;
      x.nong = x.nongFree ? 0 : Math.floor(red * 20 / 100);
      left -= red; used += red; out.items.push(x);
    });
    
    var defer = 0;
    defI.forEach(function (x) { if (!x.ok) { x.red = 0; out.items.push(x); return; }
      var avail = Math.max(0, nat - used - defer), amt = x.ratio != null ? Math.floor(avail * x.ratio) : (inc2 > 0 ? Math.floor(avail * Math.min(x.part, inc2) / inc2) : 0);
      x.defer = amt; x.red = 0; x.nong = 0; defer += amt; out.items.push(x); });
    rfI.forEach(function (x) { x.red = 0; x.nong = 0; out.items.push(x); if (x.ok && x.refund) out.refund = (out.refund || 0) + x.refund; });
    
    if (q.fake && used > 0) { var dfk = Math.abs((+q.fake.contractV || 0) - (+q.fake.realV || 0)); if (dfk > 0) { var cut = Math.min(used, dfk); used -= cut; out.fakeCut = cut; F.push('✗ 허위계약서 — 감면세액에서 ' + won0(cut) + ' 뺌(조특법 §129① · 소득세법 §91②2호)');
      var k2 = cut; out.items.slice().reverse().forEach(function (x) { if (k2 > 0 && x.kind === 'tax' && x.red > 0) { var d = Math.min(x.red, k2); x.red -= d; k2 -= d; x.nong = x.nongFree ? 0 : Math.floor(x.red * 20 / 100); } }); } }
    out.total = used; out.defer = defer; out.nong = out.items.reduce(function (s, x) { return s + (x.nong || 0); }, 0); out.C = C; out.nonRel = nonRel;
    out.items.forEach(function (x) {
      var head = (x.ok ? '✓ ' : '✗ ') + x.law + ' — ';
      if (!x.ok) { F.push(head + '요건 미충족' + (x.steps && x.steps.length ? ' : ' + x.steps.filter(function (s) { return !s.ok; }).map(function (s) { return s.t + (s.why ? '(' + s.why + ')' : ''); }).join(', ') : '')); return; }
      if (x.kind === 'inc') F.push(head + '감면소득 ' + won0(x.part) + ' 과세대상소득금액에서 뺌 → 세액 ' + won0(x.red) + ' 줄어듦' + (x.nongFree ? ' · 농특세 비과세' + (x.freeWhy || '(농특세법 시행령 §4①1호)') : ' · 농어촌특별세 ' + won0(x.nong) + '(줄어든 세액 × 20% · 농특세법 §5①1호·③)') + (x.partWhy ? ' · ' + x.partWhy : ''));
      else if (x.kind === 'defer') F.push(head + '이번 신고에 안 내는 세액 ' + won0(x.defer) + (x.partWhy ? ' · ' + x.partWhy : '') + (x.sched ? ' · ' + x.sched : '') + ' · 지방소득세 이연 [확인 필요]');
      else if (x.kind === 'refund') F.push(head + '환급 ' + won0(x.refund || 0) + ' · ' + x.partWhy);
      else if (x.kind === 'exempt') F.push(head + '요건 충족');
      else { var gB = (x.g || []).indexOf('B') >= 0, newC = x.c && x.c !== '69' && x.c !== '77';
        F.push(head + '감면 ' + won0(x.red) + '(산출세액 × (감면소득 ' + won0(x.part) + ' − 기본공제 ' + won0(x.Ci) + ') ÷ 과세표준 × ' + x.rate + '% · 소득세법 §90①)' + (x.raw > x.red ? ' · 한도로 ' + won0(x.raw - x.red) + ' 잘림(' + (newC && x.capHit && x.capHit.length ? x.capHit.join(', ') : '조특법 §133' + (gB ? '②' : '①')) + ')' : '') + (x.nongFree ? ' · 농어촌특별세 비과세' + (x.freeWhy || '(농특세법 §4 2호, 시행령 §4①1호)') : ' · 농어촌특별세 ' + won0(x.nong) + '(감면세액 × 20% · 농특세법 §5①1호)') + (newC && !(x.g || []).length ? ' · 감면 종합한도(§133) 밖' : '') + (x.partWhy ? ' · ' + x.partWhy : '')); }
    });
    if (items.length) {
      var lmQ = q.locMode || YS.locDefault(I.saleDate);
      if (lmQ === 'law') F.push('지방소득세 감면 = 소득세 감면액(§127~§129 · §133 적용 뒤)의 10%(지방세특례제한법 §167의2① · 2026.12.31.까지 · 원문 확인)');
      else if (lmQ === 'none') CK.push(I.saleDate > '2026-12-31' ? '2027.1.1. 이후 양도 : 지방세특례제한법 §167의2①(조특법 감면액 10% 지방소득세 감면) 적용 기한 2026.12.31. 지남 — 감면 전 산출세액 10%로 계산 · 연장 여부 [확인 필요]' : '지방소득세 = 감면 전 산출세액 10%(locMode none 선택값 · 법 기본은 감면액 10% 감면 = 지특법 §167의2①)');
      if (taxOK.length > 1) CK.push('둘 이상 감면 : 같은 토지 같은 부분은 하나만 선택(조특법 §127⑦), 한도로 잘린 나머지에 다른 감면(§127⑦ 단서 · 책 568쪽 「판단된다」) [확인 필요]');
      CK.push(I.saleDate >= '2025-01-01' ? '감면 종합한도 §133 : ① 그룹(§69 등) 과세기간 1억원·5개 과세기간 2억원, ② 그룹(§77 등) 2억원·3억원 — 직전 4개 과세기간 감면 = relief.prior4y 입력값 · 1년 내 분할·2년 내 동일인 양도는 한 과세기간(§133③)'
        : '감면 종합한도 §133(2024.12.31. 판) : 과세기간 1억원(§77·§77의2·§77의3 포함), 5개 과세기간 2억원(§77의3 제외), §70 5개 과세기간 1억원 — 직전 4개 과세기간 감면 = relief.prior4y 입력값(§77의3 몫 b3) · 1년 내 분할·2년 내 동일인 양도는 한 과세기간');
    }
    return out;
  };
  
  YS.HELP['relief.list'] = '조특법 감면 전부(2026-11-16 묶음 1) — list [{c: 조문 코드, …칸}] · 코드 : ' + Object.keys(YS.RLAW).map(function (c) { return c + ' ' + YS.RLAW[c].law.replace(/^조특법 /, ''); }).join(' · ') + ' · 그 밖 relief 칸 : priorYear {A §66~§70 등, B §77·§77의2·§77의3, x §33·§43·§85의10, d70 §70 몫, b3 §77의3 몫} · prior4y {A, B, d70, b3} · fake {contractV 계약서 가액, realV 실지가액}(§129①) · nongCount tax(기본 · 주택 수 제외 특례 농특세 20%) | free · 하나만 고르는 조문 둘 이상 = 각각 계산해 세 부담 적은 쪽(reliefAlt)';
  Object.keys(YS.RLAW).forEach(function (c) { var T = YS.RLAW[c];
    YS.HELP['relief.list ' + c] = T.law + ' [' + T.kind + (T.g.length ? ' · 한도 ' + T.g.join('/') : ' · 한도 밖') + (T.free ? ' · 농특세 비과세' : (T.kind === 'tax' || T.kind === 'inc' || T.kind === 'lt' || T.kind === 'count' ? ' · 농특세 20%' : '')) + '] — ' + T.f.map(function (x) { return x[0] + ' ' + x[1] + (x[2] === 'm' ? '(원)' : x[2] === 'd' ? '(날짜)' : x[2] === 'n' ? '(수)' : x[2] === 'c' ? '(참/거짓)' : '(' + x[2].slice(2).replace(/=[^|]*/g, '').split('|').join('|') + ')') + (x[3] !== '' && x[3] != null ? ' 기본 ' + x[3] : ''); }).join(' · ');
  });
  YS.reliefBase = function (PRE, ob, o, I, DU, CK) {   
    if (!ob || ob.err || !ob.res || !o.res) return;
    var d0 = Math.max(0, (ob.res.nat || 0) - (o.res.nat || 0)), it = PRE.filter(function (x) { return x.ok && (x.kind === 'lt' || x.kind === 'rate' || x.kind === 'count'); })[0];
    it.red = d0; it.baseNat = ob.res.nat || 0; it.baseTotal = ob.res.total || 0; it.partWhy = (it.partWhy ? it.partWhy + ' · ' : '') + '특례 없이 산출세액 ' + won0(it.baseNat) + ' → ' + won0(o.res.nat || 0);
    var nm = (I.relief && I.relief.nongCount) || 'tax';
    if (it.kind === 'rate') it.nong = 0;
    else if (it.kind === 'count') { var n20 = Math.floor(d0 * 20 / 100); it.nong = nm === 'free' ? 0 : n20;
      if (d0 > 0) DU.push('⚠ ' + it.law + ' 주택 수 제외로 줄어든 세액 ' + won0(d0) + '의 농어촌특별세 : 20% ' + won0(n20) + '(농특세법 §2①1호 「비과세」 · §5③ · 시행령 §4 비과세 목록에 없음 — 기본) / 0원(relief.nongCount free) [확인 필요]'); }
    else { it.nong = it.nongFree ? 0 : Math.floor(d0 * 20 / 100); if (d0 > 0) CK.push(it.law + ' 장특 특례로 줄어든 세액 × 20% 농어촌특별세(농특세법 §2①1호 소득공제 · §5③) [확인 필요]'); }
    it.red = 0; it.eff = d0;   
  };
  YS.reliefAlt = function (I0) {   
    var q = I0 && I0.relief; if (!q || !q.list || I0._rlOne) return null;
    var hs = q.list.filter(function (e) { return YS.RHOUSE.indexOf(e.c) >= 0; }), V = [];
    var mk = function (name, rel) { return { name: name, rel: rel }; };
    if (hs.length > 1) hs.forEach(function (e) { V.push(mk(YS.RLAW[e.c].law, Object.assign({}, q, { list: q.list.filter(function (x) { return x === e || YS.RHOUSE.indexOf(x.c) < 0; }) }))); });
    var f7 = q.list.filter(function (e) { return e.c === '85의7'; })[0];
    if (!V.length && f7 && q.s77 && q.s77.on) { V.push(mk('조특법 §77', Object.assign({}, q, { list: q.list.filter(function (x) { return x !== f7; }) }))); V.push(mk('조특법 §85의7', Object.assign({}, q, { s77: null }))); }
    if (V.length < 2) return null;
    var R2 = V.map(function (v) { var o = calc(Object.assign({}, I0, { relief: v.rel, _rlOne: true })); var r = o && o.res; return { name: v.name, o: o, cost: !r || o.err ? Infinity : (r.total || 0) + (r.defer || 0) + (r.nong || 0) }; });
    var B = R2.slice().sort(function (a, b) { return a.cost - b.cost; })[0], o = B.o;
    o.reliefAlt = R2.map(function (x) { return { law: x.name, cost: x.cost }; });
    (o.dual = o.dual || []).push('⚠ 하나만 선택(조특법 §127⑦⑧⑨ · §97의3② · §97의5②) : ' + R2.map(function (x) { return x.name + ' 세 부담 ' + (x.cost === Infinity ? '계산 안 됨' : won0(x.cost)); }).join(' / ') + ' → 적은 ' + B.name + ' 적용(기본 · 세 부담 = 납부 + 이연 + 농특세)');
    return o;
  };
  
  YS.major = function (q) {   
    var t = { kospi: 1, kosdaq: 2, konex: 4, unlisted: 4 }[q.market || 'unlisted'] || 4, pct = +q.pct || 0, v = +q.value || 0;
    return { major: pct >= t || v >= 5000000000, why: (q.market || 'unlisted') + ' 기준 지분 ' + t + '% 또는 시가총액 50억원 — 지분 ' + pct + '%, 시가총액 ' + won0(v) + '(시행령 §157①②③)' };
  };
  var STK = [[300000000, 20, 0], [Infinity, 25, 15000000]];   
  function secCalc(I0) {
    var I = Object.assign({}, I0), q = Object.assign({}, I.sec || {}), F = [], CK = [], DU = [], D = [];
    ['sale', 'acq', 'exp'].forEach(function (k) { I[k] = Math.round(+I[k] || 0); });
    if (!I.acqDate || !I.saleDate) return { err: ['취득일, 양도일 입력 필요'] };
    if (I.sale <= 0) return { err: ['양도가액 입력 필요'] };
    var cost = I.cost ? YS.cost(I) : null; if (cost) { if (cost.o.sale) I.sale = cost.o.sale; I.acq = cost.o.acq; I.exp = cost.o.exp; F = F.concat(cost.F); D = D.concat(cost.D); }
    var holdY = fullYears(I._rateFrom || I.acqDate, I.saleDate), r = { label: '주식등', acq: I.acq, acqDate: I.acqDate, exp: I.exp, sale: I.sale, holdY: holdY, hold: span(I.acqDate, I.saleDate) };
    r.gain = I.sale - I.acq - I.exp; r.lt = { t: 0, pct: 0, amt: 0, why: '주식·기타자산·파생상품 — 장기보유특별공제 없음(§95② = 토지·건물·조합원입주권)' }; r.taxGain = r.gain;
    var grp = { stock: '주식등(§94①3호)', other: '부동산 등 군(기타자산 §94①4호)', deriv: '파생상품등(§94①5호)', trust: '신탁 수익권(§94①6호)' }[I.kind];
    var loss = Math.max(0, Math.round(+q.lossSame || 0));
    r.income = r.gain - loss; if (loss) F.push('같은 해 같은 군(' + grp + ') 양도차손 ' + won0(loss) + ' 통산(소득세법 §102②)');
    if (r.income <= 0) { Object.assign(r, { loss: true, income: Math.max(0, r.income), ded: 0, base: 0, cands: [], nat: 0, efile: 0, natPay: 0, loc: 0, total: 0, total10: 0 }); return { I: I, res: r, flags: F.concat(['양도차손 — 같은 군(' + grp + ') 다른 자산 소득에서만 통산(§102①)']), _CK: CK, _DU: DU, _D: D, sec: { group: grp } }; }
    var dleft = Math.max(0, R.basicDed - Math.round(+q.dedUsed || 0));
    r.ded = Math.min(dleft, r.income); r.base = r.income - r.ded;
    if (q.dedUsed == null) D.push('같은 군에서 이미 쓴 기본공제 0원(sec.dedUsed)');
    var c = [], TB = tableFor(I.saleDate), info = {};
    if (I.kind === 'stock') {
      var tp = q.type || 'major';
      if (q.market && (q.pct != null || q.value != null) && tp !== 'foreign') { var MJ = YS.majorAt(Object.assign({}, q, I.sec3 ? { venture: I.sec3.venture, unlistedRule: I.sec3.unlistedRule } : {}), I.saleDate, DU); info.major = MJ; tp = MJ.major ? 'major' : 'minor'; F.push('대주주 판정 : ' + (MJ.major ? '대주주' : '대주주 아님') + ' — ' + MJ.why + ' · 최대주주 등 특수관계 합산 여부는 입력 지분에 넣음'); }
      else if (!q.type) D.push('주식 구분 = 대주주(sec.type)');
      if (tp === 'major') {
        if (holdY < 1 && !q.sme) c.push({ n: '대주주 1년 미만 · 중소기업 외(§104①11호가1)', flat: 30, k: 's30' });
        else c.push({ n: '대주주(§104①11호가2) — 3억원 이하 20%, 초과 25%', T: STK, k: 's20' });
      } else if (tp === 'minor') { c.push(q.sme ? { n: '소액주주 중소기업(§104①11호나1)', flat: 10, k: 's10' } : { n: '소액주주 그 밖(§104①11호나2)', flat: 20, k: 's20f' }); CK.push('소액주주 상장주식은 장외 양도분만 과세(§94①3호가2) · 비상장 K-OTC 소액 중소·중견 양도는 비과세 — 과세 대상인지 확인'); }
      else { c.push(q.sme ? { n: '국외주식 중소기업(§104①12호가)', flat: 10, k: 's10' } : { n: '국외주식 그 밖(§104①12호나)', flat: 20, k: 's20f' }); CK.push('국외주식 : 외국납부세액공제(§118의6 준용 여부) · 환율(양도·취득일 기준환율) 미반영 [확인 필요]'); }
      if (q.sme == null) D.push('중소기업 아님(sec.sme)');
    } else if (I.kind === 'other') {
      var ot = q.otherType || 'special';
      c.push({ n: '기타자산 기본세율(§104①1호 · ' + ({ goodwill: '영업권', member: '회원권·이용권', special: '특정주식(§94①4호다)', reCorp: '부동산과다법인 주식(§94①4호라)', ichuk: '이축권' }[ot] || ot) + ')', add: 0, k: 'b' });
      if (q.nbHeavy) c.push({ n: '비사업용 토지 과다 법인 주식(§104①9호 · 기본세율 + 10%p)', add: 10, k: 'nb' });
      CK.push('기타자산 : 보유기간 단기세율 없음(§104①2·3호 = 토지·건물·부동산 권리만) · 특정주식 = 과점주주 50% 초과 + 부동산 등 50% 이상 + 3년 내 50% 이상 양도(시행령 §158①②) · 부동산과다법인 = 골프장 등 사업 + 80% 이상(§158⑥⑦⑧) 판정은 서류로');
    } else if (I.kind === 'deriv') {
      var dr = +q.derivRate === 20 ? 20 : +q.derivRate === 5 ? 5 : 10; if (q.derivRate == null && I.saleDate < '2018-04-01') { dr = 5; F.push('파생상품 2016.1.1.~2018.3.31. 양도 = 탄력세율 5%(시행령 §167의9 2017.6.1. 판 5% · 2018.4.1. 판 10% · 원문 확인)'); } else if (q.derivRate == null) D.push('파생상품 세율 10%(탄력세율 시행령 §167의9 · 법정 20%)');
      if (I.saleDate < '2016-01-01') CK.push('파생상품 양도소득 과세 = 2016.1.1. 이후 거래분부터(책 155) — 그 전 양도는 과세 대상 아님 [확인 필요]');
      c.push({ n: '파생상품등(§104①13호 · 탄력세율 §104⑥, 시행령 §167의9 ' + dr + '%)', flat: dr, k: 'd' + dr });
    } else { c.push({ n: '신탁 수익권(§104①14호) — 3억원 이하 20%, 초과 25%', T: STK, k: 't20' }); }
    var best = null;
    c.forEach(function (x) { var t = x.T ? taxOf(r.base, { add: 0 }, x.T) : taxOf(r.base, x, TB.t); x.nat = t.nat; x.loc = t.loc; x.pct = t.pct; x.dedAmt = t.ded; if (!best || x.nat > best.nat) best = x; });
    best.pick = true; r.cands = c; r.rate = best; r.nat = best.nat;
    r.efile = I.efile ? Math.min(R.efile, r.nat) : 0; r.natPay = r.nat - r.efile; r.loc = best.loc; r.total = r.natPay + r.loc;
    F.push('기본공제 250만원은 군별로 따로(소득세법 §103① 2~4호 · ' + grp + ') · 지방소득세 = 산출세액의 10%');
    F.push('예정신고기한 : 주식 = 양도일이 속하는 반기 말일부터 2개월, 파생상품 = 확정신고만(소득세법 §105①2·3호) · 증권거래세 미반영');
    return { I: I, res: r, flags: F, _CK: CK, _DU: DU, _D: D, sec: Object.assign({ group: grp }, info) };
  }
  
  YS.penalty = function (q, T, saleDate, kind) {
    var o = { lines: [] }, fr = q.fraud || 'gen', file = q.file || 'ok';
    var due = q.dueD || BK.presetDue(saleDate, kind === 'stock' ? 'stock' : 're'); o.dueD = due;
    var rateN = fr === 'offshore' ? 60 : fr === 'fraud' ? 40 : 20, rateU = fr === 'offshore' ? 60 : fr === 'fraud' ? 40 : 10;
    var filed = Math.max(0, Math.round(+q.filedTax || 0)), unfiled = file === 'none' ? T : file === 'under' ? Math.max(0, T - filed) : 0;
    var red = function (d, tbl) { if (!d) return 0; for (var i = 0; i < tbl.length; i++) if (d <= MD(due, tbl[i][0])) return tbl[i][1]; return 0; };
    if (file === 'none') {
      var p = Math.floor(unfiled * rateN / 100), cut = red(q.lateD, [[1, 50], [3, 30], [6, 20]]);
      o.file = p - Math.floor(p * cut / 100); o.lines.push('무신고가산세 = 무신고납부세액 ' + won0(unfiled) + ' × ' + rateN + '%(국기법 §47의2①' + (fr === 'gen' ? '2호' : '1호') + ')' + (cut ? ' − 기한 후 신고 감면 ' + cut + '%(§48②2호)' : '') + ' = ' + won0(o.file));
    } else if (file === 'under') {
      var p2 = Math.floor(unfiled * rateU / 100), cut2 = red(q.amendD, [[1, 90], [3, 75], [6, 50], [12, 30], [18, 20], [24, 10]]);
      o.file = p2 - Math.floor(p2 * cut2 / 100); o.lines.push('과소신고가산세 = 과소신고납부세액 ' + won0(unfiled) + ' × ' + rateU + '%(국기법 §47의3①' + (fr === 'gen' ? '2호' : '1호가') + ')' + (cut2 ? ' − 수정신고 감면 ' + cut2 + '%(§48②1호)' : '') + ' = ' + won0(o.file) + (fr !== 'gen' ? ' · 부정 아닌 부분 10%는 나눠 넣어야 함 [확인 필요]' : ''));
    } else o.file = 0;
    var paid = Math.max(0, Math.round(q.preTax != null && q.preTax !== '' ? +q.preTax : (file === 'under' ? filed : 0))), unpaid = Math.max(0, T - paid);
    o.late = 0;
    if (unpaid > 0 && q.payD && q.payD > due) {
      var end = minD(q.payD, q.noticeD), days = Math.max(0, Math.round((Date.parse(end + 'T00:00:00Z') - Date.parse(due + 'T00:00:00Z')) / 86400000) - 1);
      o.late = Math.floor(unpaid * days * 22 / 100000); o.days = days;
      o.lines.push('납부지연가산세 = 미납세액 ' + won0(unpaid) + ' × ' + days + '일(법정납부기한 다음 날 ~ ' + (end === q.payD ? '납부일' : '납부고지일') + ' 전날) × 1일 10만분의 22(국기법 §47의4①1호, 국기령 §27의4①) = ' + won0(o.late));
      if (q.designD && q.payD > q.designD) {
        var p3 = Math.floor(unpaid * 3 / 100), mo = 0; while (MD(q.designD, mo + 1) < q.payD && mo < 60) mo++;
        var p4 = unpaid >= 1500000 ? Math.floor(unpaid * mo * 67 / 10000) : 0;
        o.late += p3 + p4; o.lines.push('지정납부기한 지나 미납 : 3% ' + won0(p3) + ' + 월 1만분의 67 × ' + mo + '개월 ' + won0(p4) + '(§47의4①1의2·3호, ⑦ 5년 한도, ⑧ 150만원 미만 월분 없음)');
      }
    }
    o.total = (o.file || 0) + o.late; o.unpaid = unpaid; o.payNow = unpaid + o.total;
    if (q.loc) {   
      var LT = Math.max(0, Math.round(+q.loc || 0)), lf = q.locFiledTax != null ? Math.max(0, Math.round(+q.locFiledTax)) : (file === 'under' ? Math.floor(filed / 10) : 0), lun = file === 'none' ? LT : file === 'under' ? Math.max(0, LT - lf) : 0;
      var lr = file === 'none' ? (fr === 'gen' ? 20 : 40) : file === 'under' ? (fr === 'gen' ? 10 : 40) : 0, L = { file: Math.floor(lun * lr / 100), late: 0 };
      var ld = q.locDueD || YS.dueShift(addMonth(due, 2), q.holidays || ''), lpd = q.locPayD || q.payD || '';   
      if (lpd && lpd > ld) { var le = minD(lpd, q.locNoticeD), lds = Math.max(0, dDiff(ld, le)) , lup = Math.max(0, LT - (file === 'under' ? lf : 0)); L.late = Math.min(Math.floor(lup * lds * 22 / 100000), Math.floor(lup * 75 / 100)); L.days = lds;
        if (q.locNoticeD && lpd > q.locNoticeD) { var m2 = 0; while (MD(q.locNoticeD, m2 + 1) < lpd && m2 < 60) m2++; L.late += Math.floor(lup * 3 / 100) + (lup >= 450000 ? Math.floor(lup * m2 * 66 / 10000) : 0); } }
      L.total = L.file + L.late; L.due = ld; o.loc = L;
      o.lines.push('지방소득세 가산세 : ' + (lr ? (file === 'none' ? '무신고' : '과소신고') + ' ' + won0(lun) + ' × ' + lr + '%(지방세기본법 §' + (file === 'none' ? '53' : '54') + ') = ' + won0(L.file) : '신고 가산세 없음') + (L.late ? ' · 납부지연 ' + won0(L.late) + '(1일 10만분의 22 × 다음 날 ~ 납부일 일수 · 75% 한도 §55① · 시행령 §34①' + (q.locNoticeD ? ' + 고지 후 3% · 월 1만분의 66(45만원 미만 제외)' : '') + ')' : '') + ' → ' + won0(L.total) + ' · 지방소득세 신고기한 ' + ld + '(국세 기한 + 2개월 · 지방세법 §103의5①) · 역외 60% 구분 없음');
    }
    o.lines.push('가산세 합계 ' + won0(o.total) + ' · 이미 낸 세액 ' + won0(paid) + ' 빼고 더 낼 국세 ' + won0(o.payNow) + ' · 지방소득세 가산세(지방세기본법)는 미반영');
    return o;
  };
  

  
  
  var PU = {
    norm: function (A, lo, hi) {
      var L = (A || []).filter(function (p) { return p && p[0] && p[1] && p[0] <= p[1]; }).map(function (p) { return [p[0] < lo ? lo : p[0], p[1] > hi ? hi : p[1]]; }).filter(function (p) { return p[0] <= p[1]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
      var M = []; L.forEach(function (p) { if (M.length && p[0] <= addD(M[M.length - 1][1], 1)) { if (p[1] > M[M.length - 1][1]) M[M.length - 1][1] = p[1]; } else M.push([p[0], p[1]]); });
      return M;
    },
    inter: function (A, B) { var o = []; A.forEach(function (a) { B.forEach(function (b) { var s = a[0] > b[0] ? a[0] : b[0], e = a[1] < b[1] ? a[1] : b[1]; if (s <= e) o.push([s, e]); }); }); return o; },
    minus: function (A, B) {
      var o = A.map(function (p) { return [p[0], p[1]]; });
      B.forEach(function (b) { var n = []; o.forEach(function (a) { if (b[1] < a[0] || b[0] > a[1]) { n.push(a); return; } if (a[0] < b[0]) n.push([a[0], addD(b[0], -1)]); if (a[1] > b[1]) n.push([addD(b[1], 1), a[1]]); }); o = n; });
      return o;
    },
    comp: function (A, lo, hi) { return PU.minus([[lo, hi]], PU.norm(A, lo, hi)); },
    days: function (A) { return A.reduce(function (s, p) { return s + dDiff(p[0], p[1]) + 1; }, 0); }
  };
  YS.PU = PU;
  var per1 = function (p) { return p && p[0] ? [[p[0], p[1] || '9999-12-31']] : []; };   
  var perL = function (v) { if (!v) return []; if (typeof v === 'string') return []; if (v.length && typeof v[0] === 'string') return per1(v); return v.filter(function (p) { return p && p[0]; }).map(function (p) { return [p[0], p[1] || '9999-12-31']; }); };
  var numL = function (v) { return Array.isArray(v) ? v.map(Number) : String(v || '').split(/[,\s]+/).filter(Boolean).map(Number); };
  
  
  
  YS.RANCH = { hanwoo: [1, 7.5, 5, 0.5, 0.25, '한우·육우 사육'], hanwooFat: [1, 7.5, 5, 0.2, 0.1, '한우·육우 비육'], dairy: [1, 11, 7, 0.5, 0.25, '유우 목장'], sheep: [10, 8, 3, 0.5, 0.25, '양 목장'], deer: [10, 66, 16, 0.5, 0.25, '사슴 목장'], rabbit: [100, 33, 7, 0.2, 0.1, '토끼 사육'], pig: [5, 50, 13, 0, 0, '돼지 양돈'], poultry: [100, 33, 16, 0, 0, '가금 양계'], mink: [5, 7, 7, 0, 0, '밍크 사육'] };
  YS.NBF = {
    farm: [
      ['farm.res', '재촌 기간(같은·연접 시·군·구, 직선 30km · §168의8②)', 'pp'],
      ['farm.self', '자경 기간(비우면 재촌 기간 · 조특령 §66⑬)', 'pp'],
      ['farm.over', '사업소득 + 총급여 3,700만원 이상 연도(쉼표 · 자경 제외 · 조특령 §66⑭)', 't'],
      ['farm.deem', '사업용 의제(§168의8③)', 's:=없음|1=1호 농지법 §6②2·9·10가·다|2=2호 상속 3년|3=3호 이농 3년|4=4호 전용허가·협의 농지|5=5호 농지법 §6②10라~바|6=6호 종중(2005.12.31. 이전 취득)|7=7호 질병·고령 등 부득이 + 임대|8=8호 비영리 직접 사용|9=9호 농어촌공사 8년 이상 수탁|9의2=9의2호 평택 수용 대체 농지|10=10호 기재부령', ''],
      ['farm.deemD', '의제 시작(상속개시일 · 이농일 · 사유 발생일 · 사용 시작)', 'd'],
      ['farm.deemTo', '의제 끝(비우면 양도일)', 'd'],
      ['farm.pre5', '7호 : 사유 발생일 소급 5년 이상 재촌·자경 + 그 뒤 재촌 + 농지법 §23 임대·사용대', 'c', true]
    ],
    forest: [
      ['forest.res', '재촌 기간(주민등록 + 사실상 거주 · §168의9②)', 'pp'],
      ['forest.pub', '공익·보호 임야(§168의9①)', 's:=없음|1=1호 산림보호구역·채종림·시험림|2=2호 산림경영계획 시업·특수산림사업지구|3=3호 사찰림·동유림|4=4호 공원자연보존·환경지구|5=5호 도시공원|6=6호 문화·자연유산 보호구역|7=7호 전통사찰보존지|8=8호 개발제한구역|9=9호 군사기지·시설 보호구역|10=10호 접도구역|11=11호 철도보호지구|12=12호 홍수관리구역|13=13호 상수원보호구역|14=14호 기재부령', ''],
      ['forest.pubP', '그 지정 기간(비우면 보유 전체)', 'p'],
      ['forest.biz', '거주·사업 관련 임야(§168의9③)', 's:=없음|1=1호 임업후계자 임산물 생산|2=2호 종·묘 생산업자|3=3호 자연휴양림|4=4호 수목원|5=5호 산림계 고유목적|6=6호 비영리 직접 사용|7=7호 상속 3년|8=8호 종중(2005.12.31. 이전 취득)|9=9호 기재부령', ''],
      ['forest.bizP', '그 사용 기간(7호 = 상속개시일부터 · 비우면 보유 전체)', 'p']
    ],
    ranch: [
      ['ranch.direct', '축산업 경영 기간(§104의3①3호)', 'pp'],
      ['ranch.kind', '가축 종류(별표 1의3 · 고르면 두당 기준면적 자동)', 's:=직접 입력|hanwoo=한우·육우 사육(말·노새·당나귀 포함)|hanwooFat=한우·육우 비육|dairy=유우(젖소) 목장|sheep=양 목장|deer=사슴 목장|rabbit=토끼 사육(친칠라 포함)|pig=돼지 양돈(개 포함)|poultry=가금 양계|mink=밍크 사육(여우 포함)', ''],
      ['ranch.heads', '가축 두수(별표 1의3 2호 · 최근 과세기간 최고사육두수 평균 등)', 'n'],
      ['ranch.per', '두당 기준면적 축사·부대시설·초지·사료포(㎡, 쉼표)', 't'],
      ['ranch.actual', '실제 면적 축사·부대시설·초지·사료포(㎡, 쉼표)', 't'],
      ['ranch.area', '목장 전체 면적(㎡ · 비우면 실제 면적 합)', 'n'],
      ['ranch.deem', '거주·사업 관련 목장용지(§168의10②)', 's:=없음|1=1호 상속 3년|2=2호 종중(2005.12.31. 이전 취득)|3=3호 비영리 직접 사용|4=4호 기재부령', ''],
      ['ranch.deemD', '상속개시일(1호) · 사용 시작(3·4호)', 'd']
    ],
    houseLand: [
      ['houseLand.land', '주택 부속토지 면적(㎡)', 'n'],
      ['houseLand.floor', '주택 정착면적(㎡)', 'n'],
      ['houseLand.zone', '용도지역(§168의12)', 's:capRes=수도권 도시지역 주거·상업·공업 3배|capGreen=수도권 도시지역 녹지 5배|outCap=수도권 밖 도시지역 5배|nonUrban=도시지역 밖 10배', 'capRes'],
      ['houseLand.use', '주택이 있던 기간(비우면 보유 전체)', 'p']
    ],
    villa: [
      ['villa.use', '별장으로 쓴 기간(비우면 보유 전체)', 'p'],
      ['villa.eup', '읍·면 소재(§104의3①6호 단서)', 'c'],
      ['villa.floor', '건물 연면적(㎡)', 'n'],
      ['villa.land', '부속토지 면적(㎡)', 'n'],
      ['villa.std', '건물 + 부속토지 기준시가', 'm'],
      ['villa.excl', '조특법 §99의4①1호가1)~4) 지역(수도권, 도시지역, 조정대상지역, 허가구역, 관광단지 등)', 'c']
    ],
    bare: [
      ['bare.tax', '재산세 비과세·면제·별도합산·분리과세 기간(§104의3①4호가·나)', 'pp'],
      ['bare.area', '토지 면적(㎡)', 'n'],
      ['bare.bldFloor', '건축물 바닥면적(㎡ · 별도합산 기준면적)', 'n'],
      ['bare.zone', '용도지역(지방세법 시행령 §101②)', 's:=건축물 없음|exRes=전용주거 5배|semiCom=준주거·상업 3배|genInd=일반주거·공업 4배|green=녹지 7배|unplan=미계획 4배|nonUrban=도시지역 밖 7배', ''],
      ['bare.low2', '건축물 시가표준액 < 부속토지 시가표준액 2%(바닥면적만 별도합산 · 지방세법 시행령 §101①2호나)', 'c'],
      ['bare.etc', '거주·사업 관련 토지(§168의11①)', 's:=없음|1=1호 체육시설|2가=2호가 부설주차장|2나=2호나 업무용자동차 주차장|2다=2호다 주차장운영업(수입 3%)|3=3호 사업시행자 조성(완료 후 2년)|4=4호 청소년수련시설(정원 × 200㎡)|5=5호 예비군훈련장|6=6호 휴양시설업|7=7호 하치장·야적장(최대 사용 × 120%)|8=8호 골재채취장|9=9호 폐기물처리업|10=10호 광천지(수입 4%)|11=11호가·나 양어장·지소|11다=11호다 양어장·지소(수입 4%)|12=12호 블록·석물 등(수입 비율)|13=13호 무주택 1세대 1필지 나지(660㎡)|14=14호 기재부령', ''],
      ['bare.etcP', '그 사용 기간(13호 = 무주택 기간 · 비우면 보유 전체)', 'p'],
      ['bare.cap', '기준면적(㎡ · 1·2가·2나·5·6호) · 수용정원(4호) · 최대 사용면적(7호)', 'n'],
      ['bare.doneD', '조성 완료일(3호)', 'd'],
      ['bare.ind', '12호 업종(칙 §83의4⑮)', 's:block=블록·석물·토관 제조 20%|garden=조경작물식재·화훼판매 7%|acad=자동차·중장비 정비·운전 학원 10%|acadF=농업 학원 7%|retail=⑭ 도매·소매 10%', 'block'],
      ['bare.rev', '연도별 수입금액·토지 기준시가(연도:수입:기준시가, 쉼표 · 2다·10·11다·12호)', 't']
    ]
  };
  YS.NBC = [   
    ['urban.city', '특별시·광역시(군 제외)·특별자치시·특별자치도(행정시 읍·면 제외)·시(도농복합 읍·면 제외) 지역', 'c'],
    ['urban.zone', '용도지역(농지 §104의3①1호나 · 목장 3호가 · 임야 §168의9①2호)', 's:=모름|res=도시지역 주거·상업·공업|green=녹지(보전녹지 외)·개발제한구역|cons=보전녹지|none=도시지역 밖', ''],
    ['urban.inD', '도시지역 편입일(비우면 취득 때부터)', 'd'],
    ['hard0.c', '부득이 사유(§168의14① · 칙 §83의5①)', 's', ''],
    ['hard0.p', '그 기간(시작 = 사유일 · 끝 비우면 양도일)', 'p'],
    ['deemSale.c', '판정 양도일 의제(§168의14② · 칙 §83의5②)', 's:=없음|auction=경매 — 최초 경매기일|pubsale=공매 — 최초 공매일|kamco=자산관리공사 매각 위임일|notice=일간신문 3곳 이상 3일 이상 매각 공고 — 최초 공고일', ''],
    ['deemSale.d', '그날', 'd'],
    ['ancY', '1의2 : 직계존속·배우자 재촌·자경 연수', 'n'],
    ['leaveD', '5-2 : 이농일', 'd'],
    ['farmY', '5-6 : 직접 경작 연수', 'n'],
    ['areaPct', '비사업용 면적 부분 가액 비율(%, 비우면 면적 비율)', 'n'],
    ['sp09', '2009.3.16.~2012.12.31. 취득 = 기본세율(법률 제9270호 부칙 §14①)', 's:on=적용(기본)|off=안 함', 'on'],
    ['designPre', '지정지역 공고일 전 매매계약·계약금 수령(§104④3호 단서)', 'c']
  ];
  YS.NB_HARD = {
    r1: ['§168의14①1호 취득 후 법령상 사용 금지·제한 기간', 'p'],
    r2: ['§168의14①2호 취득 후 문화유산·자연유산 보호구역 지정 기간', 'p'],
    r3: ['§168의14①3호 1·2호 토지 상속 — 상속개시일부터', 'p'],
    k1: ['칙 §83의5①1호 인가·허가 신청 후 건축허가 제한 기간(매매업 매매용 제외)', 'p'],
    k2: ['①2호 건축자재 수급조절 착공 제한 기간(매매업 매매용 제외)', 'p'],
    k3: ['①3호 사업장 진입도로(사도·불특정다수 도로) 기간', 'p'],
    k4: ['①4호 건축허가 때 공공공지 제공 — 착공일 ~ 제공 끝', 'p'],
    k5: ['①5호 나지 취득 후 착공 — 취득일부터 2년 + 착공일 ~ 준공(공사 중)', 'p'],
    k6: ['①6호 저당권 실행·채권변제·잔여재산 분배 취득 — 취득일부터 2년', '-'],
    k7: ['①7호 취득 후 소유권 소송 계속 기간', 'p'],
    k8: ['①8호 환지방식 도시개발 — 건축 가능한 날부터 2년', 'd'],
    k9: ['①9호 건축물 멸실·철거·무너짐 — 그날부터 5년(2025.3.21. 전 양도 2년)', 'd'],
    k10: ['①10호 2년 이상 사업 사용 후 휴업·폐업·이전 — 그날부터 2년', 'd'],
    k11: ['①11호 천재지변 황지(소급 2년 재촌·자경) — 사유 발생일부터 2년 · 별지 제92호 신청', 'd'],
    k12: ['①12호 도시계획 변경 등 정당한 사유 기간', 'p']
  };
  YS.NB_DEEMSALE = { auction: '§168의14②1호 경매 — 최초 경매기일', pubsale: '§168의14②2호 공매 — 최초 공매일', kamco: '칙 §83의5②1호 한국자산관리공사 매각 위임일', notice: '칙 §83의5②2·3호 일간신문 3곳 이상 3일 이상 매각 공고(시가 이하 · 70% 이상 6월 뒤 결제 · 1년 안 계약) — 최초 공고일' };
  Object.assign(YS.NB_UNCOND, {
    '1': '2006.12.31. 이전 상속 농지·임야·목장 — 2009.12.31.까지 양도(§168의14③1호)',
    '2': '2006.12.31. 이전 20년 이상 소유 농지·임야·목장 — 2009.12.31.까지 양도(§168의14③2호)',
    '5-1': '공장 소음·분진·악취 피해지역 — 소유자 요구로 취득한 공장 인접 토지(칙 §83의5④1호)',
    '5-2': '2006.12.31. 이전 이농 — 이농 당시 농지 2009.12.31.까지 양도(칙 ④2호)',
    '5-3': '기업구조조정촉진법 부실징후기업 약정 양도(2008.12.31. 이전 취득 · 칙 ④3호)',
    '5-4': '채권은행협의회 운영협약 관리대상기업 특별약정 양도(칙 ④4호)',
    '5-5': '산업집적법 §39 산업용지 관리기관 양도(칙 ④5호)',
    '5-6': '방조제공사 보상 농지 최초 취득 + 8년 이상 직접 경작(칙 ④6호)',
    '5-7': '채무자회생법 §242 회생계획인가 결정에 따른 양도(칙 ④7호)'
  });
  YS.NB_UNCOND['3나'] = '협의매수·수용 — 취득일(상속 = 피상속인 취득일, §97의2① = 증여자 취득일)이 사업인정고시일부터 5년 이전(2021.5.4. 전 고시 = 2년 · §168의14③3호나)';
  YS.NB_UNCOND['1의2'] = '직계존속·배우자가 8년 이상 재촌·자경한 농지·임야·목장(칙 §83의5③)을 상속·증여(양도 당시 도시지역 — 녹지·개발제한구역 밖 — 제외 · §168의14③1의2호)';
  YS.NB_UNCOND['5'] = '그 밖 재정경제부령 부득이 사유(§168의14③5호 · 칙 §83의5④ — 5-1~5-7 로 고르기)';
  var yEnd = function (d, n) { return addY(d, n); };
  
  YS.nbBuild = function (q, I, acq, sale, F, CK, D) {
    var J = q.jimok, o = { biz: [], hard: [], over: 0, steps: [] }, U = q.urban || {}, S = function (t, k, w) { o.steps.push({ t: t, ok: k == null ? null : !!k, why: w || '' }); };
    var whole = [[acq, sale]], g3 = sale >= '2015-02-03' ? 3 : 2, urbanRes = !!U.city && U.zone === 'res', inD = U.inD && U.inD > acq ? U.inD : acq;
    var clip = function (A) { return PU.norm(A, acq, sale); };
    if (J === 'farm' && q.farm && (perL(q.farm.res).length || q.farm.deem)) {
      var f = q.farm, res = clip(perL(f.res)), self = f.self && perL(f.self).length ? clip(perL(f.self)) : res, b = PU.inter(res, self);
      var ov = numL(f.over).filter(function (y) { return y > 1900; });
      if (ov.length && sale >= '2016-02-17') { b = PU.minus(b, ov.map(function (y) { return [y + '-01-01', y + '-12-31']; })); S('사업소득 + 총급여 3,700만원 이상 과세기간 자경 제외 ' + ov.join(', '), null, '조특령 §66⑭ · 2016.2.17. 이후 양도(책 722)'); }
      S('재촌·자경 기간 ' + PU.days(b) + '일', null, '§168의8② · 재촌 ' + PU.days(res) + '일 · 자경 ' + PU.days(self) + '일');
      var dm = f.deem, dp = [];
      if (dm) {
        var d0 = f.deemD || acq, d1 = f.deemTo || sale;
        if (dm === '2' || dm === '3') dp = [[d0, yEnd(d0, 3)]];
        else if (dm === '6') { dp = acq <= '2005-12-31' ? whole : []; if (!dp.length) S('6호 종중 — 2005.12.31. 이전 취득 아님', false); }
        else if (dm === '7') { dp = f.pre5 === false ? [] : [[d0, d1]]; if (f.pre5 === false) S('7호 — 사유 전 5년 재촌·자경·임대 요건 안 맞음', false); CK.push('§168의8③7호 부득이 사유 : 별지 서류(§168의8⑦) 신고기한 안 제출 · 사유 = 질병·고령·징집·취학·선거 공직취임 등 [확인 필요]'); }
        else dp = [[d0, d1]];
        dp = clip(dp); if (dp.length) S('§168의8③' + dm + '호 사업용 의제 ' + PU.days(dp) + '일', true, dm === '2' ? '상속개시일부터 3년' : dm === '3' ? '이농일부터 3년' : '');
      }
      var bz = PU.norm(b.concat(dp), acq, sale);
      if (urbanRes) {
        var pre1 = dp.length > 0 || PU.days(PU.inter(b, [[addY(inD, -1), inD]])) >= dDiff(addY(inD, -1), inD) + 1;
        var cutFrom = pre1 ? addD(yEnd(inD, g3), 1) : inD;
        bz = PU.minus(bz, [[cutFrom, sale]]);
        S('시 지역 도시지역(주거·상업·공업) 농지 — ' + (pre1 ? '편입일 ' + inD + '부터 ' + g3 + '년 지난 뒤 비사업용(§104의3①1호나 단서, §168의8⑤⑥)' : '편입 전 1년 재촌·자경 아님 → 편입일부터 비사업용(§168의8⑤1호)'), !pre1 ? false : null, g3 === 2 ? '2015.2.2. 이전 양도 2년(책 723)' : '');
      } else if (U.zone === 'green') S('녹지지역·개발제한구역 — 도시지역 기준 적용 안 함(§168의8④)', true);
      o.biz = bz;
    }
    if (J === 'forest' && q.forest && (perL(q.forest.res).length || q.forest.pub || q.forest.biz)) {
      var fo = q.forest, rs = clip(perL(fo.res)), pb = [], bz2 = [];
      if (rs.length) S('임야 재촌 기간 ' + PU.days(rs) + '일', null, '§168의9② 주민등록 + 사실상 거주');
      if (fo.pub) {
        pb = clip(perL(fo.pubP).length ? perL(fo.pubP) : whole);
        if (fo.pub === '2' && (U.zone === 'res' || U.zone === 'green')) { pb = PU.minus(pb, [[addD(yEnd(inD, 3), 1), sale]]); S('§168의9①2호 — 도시지역(보전녹지 밖) 편입 3년 지난 기간 제외', null); }
        S('§168의9①' + fo.pub + '호 공익·보호 임야 ' + PU.days(pb) + '일', true);
      }
      if (fo.biz) {
        var c3 = fo.biz, p3 = perL(fo.bizP);
        if (c3 === '7') bz2 = [[(p3[0] && p3[0][0]) || acq, yEnd((p3[0] && p3[0][0]) || acq, 3)]];
        else if (c3 === '8') { bz2 = acq <= '2005-12-31' ? whole : []; if (!bz2.length) S('③8호 종중 — 2005.12.31. 이전 취득 아님', false); }
        else bz2 = p3.length ? p3 : whole;
        bz2 = clip(bz2); S('§168의9③' + c3 + '호 거주·사업 관련 임야 ' + PU.days(bz2) + '일', bz2.length > 0);
      }
      o.biz = PU.norm(rs.concat(pb, bz2), acq, sale);
    }
    if (J === 'ranch' && q.ranch && (perL(q.ranch.direct).length || q.ranch.deem || +q.ranch.heads > 0)) {
      var ra = q.ranch, dr = clip(perL(ra.direct)), rd = [];
      S('축산업 경영 기간 ' + PU.days(dr) + '일', null, '§104의3①3호가·나(소유자 직접 · 부부 공동 = 양도집행 104의3-168의10-4)');
      if (ra.deem) {
        var r0 = ra.deemD || acq;
        rd = ra.deem === '1' ? [[r0, yEnd(r0, 3)]] : ra.deem === '2' ? (acq <= '2005-12-31' ? whole : []) : [[r0, sale]];
        rd = clip(rd); S('§168의10②' + ra.deem + '호 ' + PU.days(rd) + '일', rd.length > 0);
      }
      var rb = PU.norm(dr.concat(rd), acq, sale);
      if (urbanRes && sale >= '2008-02-22') { rb = PU.minus(rb, [[addD(yEnd(inD, g3), 1), sale]]); S('시 지역 도시지역(주거·상업·공업) 목장 — 편입일 ' + inD + '부터 ' + g3 + '년 지난 뒤 비사업용(§104의3①3호가 · §168의10⑤)', null); }
      o.biz = rb;
      var pr = numL(ra.per), ac = numL(ra.actual), rk = YS.RANCH[ra.kind];
      if (rk && pr.length !== 4) { pr = [rk[1] / rk[0], rk[2] / rk[0], rk[3] * 10000 / rk[0], rk[4] * 10000 / rk[0]]; S('두당 기준면적 = 별표 1의3 ' + rk[5] + ' ' + rk[0] + '두당 축사 ' + rk[1] + '㎡ · 부대시설 ' + rk[2] + '㎡ · 초지 ' + rk[3] + 'ha · 사료포 ' + rk[4] + 'ha(원문 확인)', null); }
      if (+ra.heads > 0 && pr.length === 4 && ac.length === 4) {
        var KK = ['축사', '부대시설', '초지', '사료포'], per = {}, act = {}; KK.forEach(function (k, i) { per[k] = pr[i]; act[k] = ac[i]; });
        var RR = BK.ranch({ heads: +ra.heads, per: per, actual: act }), tot = +ra.area > 0 ? +ra.area : ac.reduce(function (s, x) { return s + x; }, 0);
        o.over = tot > 0 ? Math.min(1, RR.over / tot) : 0; o.overArea = RR.over; o.area = tot;
        S('기준면적 초과 ' + RR.over.toLocaleString('ko-KR') + '㎡ / ' + tot.toLocaleString('ko-KR') + '㎡(초과분만 합 · 미달 상계 안 함 · §168의10③ 별표 1의3)', RR.over > 0 ? false : true, KK.map(function (k) { return k + ' 기준 ' + RR.items[k].std.toLocaleString('ko-KR') + '㎡'; }).join(' · '));
      }
    }
    if (J === 'houseLand' && q.houseLand && +q.houseLand.land > 0 && +q.houseLand.floor > 0) {
      var hl = q.houseLand, z = hl.zone || 'capRes', mu = YS.LXZ[z] ? YS.LXZ[z][0] : 3;
      if (z === 'capRes' && sale < '2022-01-01') mu = 5;
      o.biz = clip(perL(hl.use).length ? perL(hl.use) : whole);
      if (+hl.land > 0 && +hl.floor > 0) {
        var capA = +hl.floor * mu, ova = Math.max(0, +hl.land - capA);
        o.over = ova / +hl.land; o.overArea = ova; o.area = +hl.land;
        S('주택 정착면적 ' + hl.floor + '㎡ × ' + mu + '배 = ' + capA + '㎡ · 초과 ' + ova + '㎡ = 비사업용(§104의3①5호 · §168의12)', ova > 0 ? false : true, mu === 5 && z === 'capRes' ? '2021.12.31. 이전 양도 5배(책 740)' : (YS.LXZ[z] || [0, ''])[1]);
      }
    }
    if (J === 'villa' && q.villa && (perL(q.villa.use).length || q.villa.eup || +q.villa.floor > 0 || +q.villa.land > 0)) {
      var v = q.villa, cap = sale >= '2015-02-03' ? 200000000 : 100000000;
      var rural = !!v.eup && +v.floor > 0 && +v.floor <= 150 && +v.land > 0 && +v.land <= 660 && +v.std > 0 && +v.std <= cap && !v.excl;
      if (v.eup) S('농어촌주택(§104의3①6호 단서 · §168의13) : 읍·면 · 연면적 150㎡ · 부속토지 660㎡ · 기준시가 ' + (cap / 1e8) + '억원 이하 · 제외지역 아님', rural, '연면적 ' + (v.floor || '?') + ' · 토지 ' + (v.land || '?') + ' · 기준시가 ' + won0(+v.std || 0) + (cap === 1e8 ? ' · 2015.2.2. 이전 양도 1억원(책 743)' : ''));
      o.biz = rural ? whole : PU.comp(clip(perL(v.use).length ? perL(v.use) : whole), acq, sale);
      if (!rural) S('별장 부속토지 — 별장으로 쓴 기간 비사업용(§104의3①6호)', null, sale < '2015-01-01' ? '2014.12.31. 이전 양도는 별장 건물도 판정(책 742)' : '');
    }
    if (J === 'bare' && q.bare && (perL(q.bare.tax).length || q.bare.etc || +q.bare.bldFloor > 0)) {
      var bb = q.bare, tx = clip(perL(bb.tax)), ep = [], capE = 0, area = +bb.area || 0;
      if (tx.length) S('재산세 비과세·면제·별도합산·분리과세 기간 ' + PU.days(tx) + '일', true, '§104의3①4호가·나');
      var BZ = { exRes: 5, semiCom: 3, genInd: 4, green: 7, unplan: 4, nonUrban: 7 };
      var capB = +bb.bldFloor > 0 && BZ[bb.zone] ? (bb.low2 ? +bb.bldFloor : +bb.bldFloor * BZ[bb.zone]) : 0;
      if (capB) S('별도합산 기준면적 = 바닥면적 ' + bb.bldFloor + '㎡' + (bb.low2 ? '(시가표준액 2% 미달 — 바닥면적만)' : ' × ' + BZ[bb.zone] + '배') + ' = ' + capB + '㎡', null, '지방세법 시행령 §101①2호 · ②');
      var c = bb.etc;
      if (c) {
        var ap = perL(bb.etcP), base = clip(ap.length ? ap : whole), REV = { '2다': 3, '10': 4, '11다': 4, '12': { block: 20, garden: 7, acad: 10, acadF: 7, retail: 10 }[bb.ind || 'block'] };
        if (REV[c] != null) {
          var rows = String(bb.rev || '').split(/[,\s]+/).filter(Boolean).map(function (x) { var a = x.split(':'); return { y: +a[0], rev: +a[1], land: +a[2] }; }).filter(function (x) { return x.y && x.land > 0; }).sort(function (a, b) { return a.y - b.y; });
          if (Array.isArray(bb.rev)) rows = bb.rev.slice().sort(function (a, b) { return a.y - b.y; });
          if (rows.length) {
            rows.forEach(function (x, i) { var p = i > 0 && rows[i - 1].y === x.y - 1 ? rows[i - 1] : null, RR2 = BK.revenueRatio({ rev: x.rev, land: x.land, prevRev: p ? p.rev : null, prevLand: p ? p.land : null, std: REV[c] });
              if (RR2.biz) ep.push([x.y + '-01-01', x.y + '-12-31']); S(x.y + '년 수입금액 비율 ' + RR2.ratio.toFixed(2) + '% (기준 ' + REV[c] + '%)', !!RR2.biz, '§168의11② 큰 쪽 · 당해 ' + RR2.cur.toFixed(2) + '%' + (RR2.two != null ? ' · 직전 합산 ' + RR2.two.toFixed(2) + '%' : '')); });
            ep = PU.inter(PU.norm(ep, acq, sale), base);
          } else { ep = base; CK.push('§168의11①' + c + '호 수입금액 비율(' + REV[c] + '%) 판정 칸(bare.rev) 비움 — 사용 기간 전체를 사업용으로 봄 [확인 필요]'); }
        } else if (c === '3') { ep = bb.doneD ? clip([[acq, yEnd(bb.doneD, 2)]]) : base; S('3호 사업시행자 조성 토지 — 조성 완료일 ' + (bb.doneD || '?') + '부터 2년 지나면 제외', !!bb.doneD); }
        else ep = base;
        if (c === '4' && +bb.cap > 0) capE = +bb.cap * 200;
        else if (c === '7' && +bb.cap > 0) capE = +bb.cap * 1.2;
        else if (c === '13') { capE = 660; CK.push('§168의11①13호 : 주택 없는 1세대 1필지 · 주택 신축 가능(칙 §83의4⑯) · 2필지 이상이면 제외신청서(별지 제91호) 선택, 없으면 세대주 → 배우자 → 연장자 · 큰 필지 순(⑰) [확인 필요]'); }
        else if (/^(1|2가|2나|5|6)$/.test(c) && +bb.cap > 0) capE = +bb.cap;
        if (c === '5' && U.zone === 'res') { ep = []; S('5호 예비군훈련장 — 도시지역 주거·상업·공업 안이면 제외(§168의11①5호나)', false); }
        S('§168의11①' + c + '호 사업용 ' + PU.days(ep) + '일' + (capE ? ' · 기준면적 ' + capE + '㎡' : ''), ep.length > 0);
      }
      o.biz = PU.norm(tx.concat(ep), acq, sale);
      var capAll = Math.max(capB, capE);
      if (area > 0 && capAll > 0 && area > capAll) { o.over = (area - capAll) / area; o.overArea = area - capAll; o.area = area; S('기준면적 넘는 ' + (area - capAll) + '㎡ = 비사업용(§104의3①4호 · §168의11⑤ 초과부분)', false); }
    }
    
    (q.hard || []).forEach(function (h) {
      if (!h || !h.c || !YS.NB_HARD[h.c]) return;
      var c = h.c, p = [], a = h.from || h.d || '', b = h.to || '', w = YS.NB_HARD[c][0];
      if (c === 'k5') { p = [[acq, yEnd(acq, 2)]]; if (a) p.push([a, b || sale]); }
      else if (c === 'k6') p = [[acq, yEnd(acq, 2)]];
      else if (c === 'k8' || c === 'k10' || c === 'k11') { if (a) p = [[a, yEnd(a, 2)]]; }
      else if (c === 'k9') { if (a) p = [[a, yEnd(a, sale >= '2025-03-21' ? 5 : 2)]]; if (sale < '2025-03-21') F.push('칙 §83의5①9호 멸실 후 기간 : 2025.3.21. 전 양도 = 2년(시행규칙 부칙 제1124호 §4 · 원문 확인)'); }
      else if (c === 'r3') { if (a) p = [[a > acq ? a : acq, b || sale]]; }
      else if (a) p = [[a, b || sale]];
      p = clip(p); o.hard = o.hard.concat(p);
      S(w + ' ' + PU.days(p) + '일', p.length > 0, p.map(function (x) { return x[0] + '~' + x[1]; }).join(', '));
      if (c === 'r1') CK.push('§168의14①1호 : 토지 본래 용도(농지 = 경작) 사용이 법령으로 실제 금지·제한된 기간만(대법원 2023두34637 2023.6.29. · 기재부 조세정책과-22039 2024.11.5. — 도시개발구역·주거지역 편입만으로는 아님) · 취득 전 이미 제한된 토지 제외 [확인 필요]');
    });
    return o;
  };
  
  YS.HXC = [
    ['adj.designD', '조정대상지역 지정 공고일(양도 주택 소재지)', 'd'],
    ['adj.releaseD', '조정대상지역 해제일', 'd'],
    ['rights', '주택 수 칸 중 조합원입주권·분양권 수(§167의4 · §167의11)', 'n'],
    ['bunOld', '그중 2020.12.31. 이전 취득 분양권 수(주택 수 제외)', 'n'],
    ['localR', '지방 가액 3억원 이하 입주권·분양권 수(§167의4②1호 · §167의11②1호)', 'n'],
    ['coinhMinor', '다른 주택 중 공동상속주택 소수지분 수(§167의3②2호)', 'n'],
    ['coinhSelf', '이 주택이 공동상속주택 소수지분(§167의3②2호)', 'c'],
    ['marry.d', '혼인일(§167의3⑨ · §167의4⑤ · 2주택 = 2023.2.27. 이전 양도 6호)', 'd'],
    ['marry.spouseN', '양도일 현재 배우자 쪽 주택(·입주권·분양권) 수', 'n'],
    ['marry.newD', '혼인 뒤 5년 안 새로 취득한 날', 'd'],
    ['nEx', '다른 주택 중 중과 제외 주택 수(3주택 = §167의3①2~8의2호 · 2주택 = §167의10①1~7호) → 10호 일반주택', 'n'],
    ['spec', '지정지역(투기지역) 3주택 이상 — 2017.8.3.~2018.3.31. 양도 +10%p(옛 §104④)', 'c'],
    ['improve', '주거환경개선사업 시행자에게 양도(9호 단서 괄호)', 'c']
  ];
  YS.HX12F = [
    ['k12.type', '이 주택 §167의3①12호 판정', 's:=판정 안 함|ga=가 소형 신축주택|na=나 준공 후 미분양주택|da=다 인구감소지역 주택|ra=라 인구감소관심지역 주택', ''],
    ['k12.acqD', '취득일(비우면 취득일 칸)', 'd'],
    ['k12.area', '전용면적(㎡)', 'n'],
    ['k12.price', '취득가액(비우면 취득가액 칸)', 'm'],
    ['k12.doneD', '준공일(가목)', 'd'],
    ['k12.std', '주택 + 토지 기준시가(취득일 · 다·라목)', 'm'],
    ['k12.capOut', '수도권 밖', 'c'],
    ['k12.apt', '아파트(도시형 생활주택 제외)', 'c'],
    ['k12.excl', '다목 : 수도권(접경지역 밖) · 광역시(군 제외) / 라목 : 광역시(군 제외)', 'c'],
    ['k12.sameSgg', '취득 전 보유 주택(입주권·분양권 = 공급 주택)과 같은 시·군·구', 'c']
  ];
  YS.HXF = {
    '2': [
      ['lease.mok', '장기임대주택 목(§167의3①2호)', 's:ga=가 민간매입 5년(2018.3.31.까지 등록)|na=나 기존사업자 매입 5년|da=다 건설 5년|ra=라 미분양 매입 5년|ma=마 장기일반 매입 10년|ba=바 장기일반 건설 10년|sa=사 자진말소 1년 안 양도|a=아 단기 매입 6년|ja=자 단기 건설 6년', 'ma'],
      ['lease.base', '사목 : 원래 목', 's:ga=가|da=다|ra=라|ma=마', 'ma'],
      ['lease.regD', '사업자등록 + 임대사업자 등록일', 'd'],
      ['lease.startD', '임대개시일', 'd'],
      ['lease.years', '임대기간(년 · 비우면 임대개시일 ~ 양도일)', 'n'],
      ['lease.std', '기준시가(임대개시일 · 나·라목 = 취득 당시)', 'm'],
      ['lease.rise', '임대료 증가율(%)', 'n'],
      ['lease.units', '임대 호수', 'n'],
      ['lease.cancelD', '등록 말소일(자진 = 사목 · 자동 = ⑪1호)', 'd'],
      ['lease.dl', '⑪2·3호 기한 늦추는 날(2027년 이후 조정 신규 지정 공고일 · 이전고시일)', 'd'],
      ['lease.capOut', '수도권 밖', 'c'],
      ['lease.area', '대지 298㎡ · 연면적 149㎡ 이하(다·라·바·자목)', 'c', true],
      ['lease.apt', '아파트(장기일반 매입 · 단기 매입) — ⑪ 2027.12.31. 양도기한', 'c'],
      ['lease.auto', '임대의무기간 끝나 자동말소(민특법 §6⑤) — 임대기간 요건 갖춘 것으로 봄', 'c'],
      ['lease.half', '사목 : 임대의무기간 1/2 이상 임대', 'c', true],
      ['lease.newAdj', '마·아목 : 1주택 이상 보유 중 새로 취득한 조정대상지역 주택(공고 전 취득·계약 제외)', 'c'],
      ['lease.apt0711', '라·마목 : 2020.7.11. 이후 등록 신청한 아파트 장기일반 매입 · 단기', 'c'],
      ['lease.conv0711', '라·마·바목 : 단기 → 장기일반 2020.7.11. 이후 변경 신고', 'c'],
      ['lease.unsold', '라목 : 2008.6.11.~2009.6.30. 최초 분양계약 미분양 · 수도권 밖 · 같은 시·군 5호 이상', 'c', true]
    ],
    '3': [['y5', '5년 이상 임대한 국민주택(조특법 §97·§97의2·§98 감면)', 'c', true], ['lease.apt', '아파트 장기일반 매입 · 단기 매입 — 2027.12.31. 양도기한(⑪)', 'c'], ['lease.dl', '⑪ 기한 늦추는 날', 'd']],
    '4': [['freeY', '종업원 무상 제공 기간(년 · 특수관계인 제외)', 'n']],
    '8의2': [['dcY', '어린이집 사용 기간(년 · 인가·위탁 합산)', 'n'], ['dcEnd', '어린이집으로 쓰지 않게 된 날(비우면 지금도 사용)', 'd']],
    '11': [['noticeD', '조정대상지역 공고일', 'd'], ['conD', '매매계약 체결·계약금 수령일', 'd']],
    '2h3': [['need.why', '사유(칙 · §167의10①3호)', 's:study=취학(유치원·초·중 제외)|work=근무상 형편|ill=1년 이상 질병 요양|bully=학교폭력 전학', 'work'], ['need.same', '학교·직장·요양 장소와 같은 시·군', 'c', true], ['need.std', '취득 당시 기준시가', 'm'], ['need.resY', '취득 후 거주(년)', 'n'], ['need.endD', '사유 해소일(비우면 해소 전)', 'd']],
    '2h5': [['mergeD', '합가일', 'd']],
    '2h6': [['marryD', '혼인일', 'd']],
    '2h8': [['oldAcq', '종전주택 취득일(비우면 취득일 칸)', 'd'], ['newAcq', '신규주택 취득일', 'd'], ['late3y', '3년 안 매각의뢰·경매·공매 진행', 'c']]
  };
  Object.assign(YS.HEAVY_EXCL, {
    '13': ['§155·조특법 1세대1주택 특례 + §154① 요건 충족 주택(§167의3①13호 · 2주택 §167의10①15호 · §167의4③7호 · §167의11①13호)', '서류 판정'],
    '2h5': ['2주택 — 동거봉양 합가 10년(옛 §167의10①5호 · 2023.2.28. 삭제 → 전 양도분만)', 'mergeD · 2주택만'],
    '2h6': ['2주택 — 혼인 합가 5년(옛 §167의10①6호 · 2023.2.28. 삭제 → 전 양도분만)', 'marryD · 2주택만'],
    '2h8': ['2주택 — 일시적 2주택 신규 취득 3년(옛 §167의10①8호 · 2023.2.28. 삭제 → 전 양도분만)', 'newAcq · 2주택만']
  });
  
  YS.leaseJudge = function (L, I, code) {
    var st = [], ok = true, sd = I.saleDate, S = function (t, k, w) { st.push({ t: t, ok: !!k, why: w || '' }); ok = ok && !!k; };
    var mok = code === '3' ? '3' : (L.mok || 'ma'), m = mok === 'sa' ? (L.base || 'ma') : mok;
    var yrs = L.years !== '' && L.years != null && !isNaN(+L.years) && +L.years > 0 ? +L.years : (L.startD ? fullYears(L.startD, sd) : null);
    var need = { ga: 5, na: 5, da: 5, ra: 5, ma: (L.regD && L.regD < '2020-08-18') ? 8 : 10, ba: 10, a: 6, ja: 6 }[m];
    if (code === '3') { S('5년 이상 임대한 국민주택(조특법 §97·§97의2·§98 감면)', L.y5 !== false); }
    else {
      if (mok === 'sa') { S('자진말소(민특법 §6①11호) — 임대의무기간 1/2 이상 임대', L.half !== false); S('말소일부터 1년 안 양도', !!L.cancelD && sd <= addY(L.cancelD, 1), '말소일 ' + (L.cancelD || '?')); }
      else if (L.auto) S('임대의무기간 끝나 자동말소 — 임대기간 요건 갖춘 것으로 봄(§167의3①2호 단서)', true);
      else if (need) S('임대기간 ' + need + '년 이상', yrs != null && yrs >= need, yrs == null ? '임대개시일 없음' : yrs + '년' + (m === 'ma' && need === 8 ? ' · 2020.8.18. 전 등록 신청 8년(시행령 부칙 제31083호 §4② · 원문 확인)' : ''));
      var capV = { ga: L.capOut ? 3e8 : 6e8, na: 3e8, da: 6e8, ra: 3e8, ma: L.capOut ? 3e8 : 6e8, ba: (L.regD && L.regD >= '2025-02-28') ? 9e8 : 6e8, a: L.capOut ? 2e8 : 4e8, ja: 6e8 }[m];
      if (+L.std > 0) S('기준시가 ' + (m === 'na' || m === 'ra' ? '취득 당시' : '임대개시일') + ' ' + (capV / 1e8) + '억원 이하', +L.std <= capV, won0(+L.std) + (m === 'ba' && capV === 6e8 ? ' · 2025.2.27. 이전 등록 6억원(령 부칙 제35349호 · 책 804)' : ''));
      else st.push({ t: '기준시가 ' + (capV / 1e8) + '억원 이하', ok: null, why: '칸 비움 — 서류 확인' });
      if (m !== 'na' && m !== 'ra') S('임대료 증가율 5% 이하', !(+L.rise > 5), L.rise != null && L.rise !== '' ? L.rise + '%' : '칸 비움 = 5% 이하로 봄');
      if (m === 'ga' || m === 'da') S('2018.3.31.까지 사업자등록등', !L.regD || L.regD <= '2018-03-31', '등록일 ' + (L.regD || '칸 비움'));
      if (m === 'na') S('2003.10.29. 이전 사업자등록등 · 국민주택 2호 이상', (!L.regD || L.regD <= '2003-10-29') && !(+L.units > 0 && +L.units < 2), '등록일 ' + (L.regD || '칸 비움'));
      if (m === 'da' || m === 'ba' || m === 'ja') S('건설임대 2호 이상', !(+L.units > 0 && +L.units < 2));
      if (m === 'da' || m === 'ra' || m === 'ba' || m === 'ja') S('대지 298㎡ · 연면적 149㎡ 이하', L.area !== false);
      if (m === 'ra') S('미분양(2008.6.11.~2009.6.30. 계약) · 수도권 밖 · 같은 시·군 5호 이상', L.unsold !== false);
      if (m === 'ma' && L.newAdj) S('1주택 이상 보유 중 새로 취득한 조정대상지역 장기일반 아님(마목1)', false, '2018.9.14. 이후 취득분(부칙 · 책 804)');
      if (m === 'a' && L.newAdj) S('1주택 이상 보유 중 세대원이 새로 취득한 조정대상지역 단기 아님(아목4)', false);
      if ((m === 'ma' || m === 'ra') && L.apt0711) S('2020.7.11. 이후 등록 신청 아파트 장기일반 매입·단기 아님', false);
      if ((m === 'ma' || m === 'ra' || m === 'ba') && L.conv0711) S('단기 → 장기일반 2020.7.11. 이후 변경 신고 아님', false);
    }
    if (L.apt && (m === 'ga' || m === 'na' || m === 'ra' || m === 'ma' || code === '3') && mok !== 'sa') {
      var dl = '2027-12-31', why = '⑪ 본문 2027.12.31.';
      if (L.cancelD && L.auto && L.cancelD >= '2027-01-01' && addY(L.cancelD, 1) > dl) { dl = addY(L.cancelD, 1); why = '⑪1호 말소일부터 1년'; }
      if (L.dl && addY(L.dl, 1) > dl) { dl = addY(L.dl, 1); why = '⑪2·3호 공고일·이전고시일부터 1년'; }
      S('아파트 매입임대 양도기한 ' + dl + ' 안 양도(§167의3⑪ · 2026.10.1. 시행)', sd <= dl, why);
    }
    return { ok: ok, steps: st };
  };
  
  YS.k12Judge = function (k, I) {
    var st = [], ok = true, S = function (t, v, w) { st.push({ t: t, ok: !!v, why: w || '' }); ok = ok && !!v; };
    var ad = k.acqD || I.acqDate, pr = +k.price > 0 ? +k.price : +I.acq || 0, t = k.type;
    if (t === 'ga') {
      S('2024.1.10.~2027.12.31. 취득', ad >= '2024-01-10' && ad <= '2027-12-31', ad);
      S('전용 60㎡ 이하', +k.area > 0 && +k.area <= 60, (k.area || '?') + '㎡');
      S('취득가액 ' + (k.capOut ? '3억' : '6억') + '원 이하', pr > 0 && pr <= (k.capOut ? 3e8 : 6e8), won0(pr));
      S('2024.1.10.~2027.12.31. 준공', !!k.doneD && k.doneD >= '2024-01-10' && k.doneD <= '2027-12-31', k.doneD || '?');
      S('아파트 아님', !k.apt);
    } else if (t === 'na') {
      S('2024.1.10.~2027.12.31. 취득', ad >= '2024-01-10' && ad <= '2027-12-31', ad);
      S('전용 85㎡ 이하', +k.area > 0 && +k.area <= 85, (k.area || '?') + '㎡');
      var lim = ad >= '2026-02-27' ? 7e8 : 6e8;
      S('취득가액 ' + (lim / 1e8) + '억원 이하', pr > 0 && pr <= lim, won0(pr) + (lim === 6e8 ? ' · 2026.2.26. 이전 취득 6억원(령 부칙 제36129호 §11 · 책 801)' : ''));
      S('수도권 밖', !!k.capOut);
    } else if (t === 'da' || t === 'ra') {
      S('2026.1.1. 이후 취득', ad >= '2026-01-01', ad);
      if (t === 'ra') S('수도권 밖', !!k.capOut);
      S(t === 'da' ? '인구감소지역(수도권 비접경 · 광역시 동 제외)' : '인구감소관심지역(광역시 동 제외)', !k.excl);
      S('취득 전 보유 주택과 다른 시·군·구', !k.sameSgg);
      var cap = t === 'da' && k.capOut ? 9e8 : 4e8;
      S('기준시가 ' + (cap / 1e8) + '억원 이하(취득일)', +k.std > 0 && +k.std <= cap, won0(+k.std || 0));
    } else return null;
    if (t === 'ga' || t === 'na') st.push({ t: '재정경제부령 요건(사업주체 등에게서 최초 취득 · 미분양 확인 등)', ok: null, why: '서류 확인' });
    return { ok: ok, steps: st, law: '§167의3①12호' + { ga: '가', na: '나', da: '다', ra: '라' }[t] + '목' };
  };
  
  YS.hxArt = function (n, rights) { return n >= 3 ? (rights > 0 ? '§167의4' : '§167의3') : (rights > 0 ? '§167의11' : '§167의10'); };
  
  YS.hx2Pre = function (H, I, F, CK, DU, D, X) {
    var sd = I.saleDate, sub = 0, why = [];
    if (H.adj && H.adj.designD) { var inA = H.adj.designD <= sd && !(H.adj.releaseD && sd >= H.adj.releaseD); if (I.adjSale !== inA) F.push('조정대상지역 날짜 판정 : 지정 ' + H.adj.designD + (H.adj.releaseD ? ' · 해제 ' + H.adj.releaseD : '') + ' → 양도일 ' + (inA ? '조정대상지역' : '조정대상지역 아님') + '(체크 칸 대신 · 주택법 §63의2)'); I.adjSale = inA;
      CK.push('조정대상지역 지정·해제 날짜 = 입력값(국토교통부 공고 정본 표 없음) · 해제일 당일 양도 = 해제 뒤로 봄 [확인 필요]'); }
    if (+H.bunOld > 0) { sub += +H.bunOld; why.push('2020.12.31. 이전 취득 분양권 ' + H.bunOld + '개(분양권 주택 수 산입 = 2021.1.1. 이후 취득분 · 소득세법 부칙 제17477호 §4 · 시행령 부칙 제31442호 §10 · 원문 확인)'); }
    if (+H.localR > 0) { sub += +H.localR; why.push('지방 가액 3억원 이하 입주권·분양권 ' + H.localR + '개(§167의4②1호 · §167의11②1호)'); }
    if (+H.coinhMinor > 0) { sub += +H.coinhMinor; why.push('공동상속주택 소수지분 ' + H.coinhMinor + '채(§167의3②2호 — 최대지분 상속인 소유로 셈)'); }
    var M = H.marry;
    if (M && M.d && +M.spouseN > 0) {
      var in5 = sd <= addY(M.d, 5), newOK = !(M.newD && M.newD >= M.d && M.newD <= addY(M.d, 5) && sd >= M.newD), c0 = Math.max(1, Math.round(+I.count || 1));
      if (c0 >= 3 && in5 && newOK) { sub += +M.spouseN; why.push('혼인 합가 5년 안 — 배우자 쪽 ' + M.spouseN + '채 차감(' + ((+H.rights || 0) > 0 ? '§167의4⑤' : '§167의3⑨') + ' · 배우자 세대 주택 전부 = 재산세제과-1400 2023.12.18.)'); }
      else F.push('혼인 합가 주택 수 차감 안 함 — ' + (c0 < 3 ? '혼인일 현재 3주택 이상일 때만(2주택 = 2023.2.27. 이전 양도 옛 §167의10①6호)' : !in5 ? '혼인일부터 5년 지남' : '혼인 뒤 5년 안 새로 취득한 주택의 취득일 이후 양도(§167의3⑨ 단서)'));
    }
    if (sub > 0) { I._cntSub = sub; F.push('주택 수에서 뺌 ' + sub + ' : ' + why.join(' · ')); }
    if (H.coinhSelf) { I._hxExcl = '공동상속주택 소수지분 — 주택 수 제외 · 그 지분 양도 중과 아님(§167의3②2호 · 재산세제과-290 2008.2.19. · 재산세제과-1188 2022.9.22. · 책 797~798)'; F.push('공동상속주택 소수지분 : 동일세대원에게 상속받은 소수지분 양도도 중과 아님(기획재정부 재산세제과-1035, 2023.09.04. · 서면-2021-법규재산-0843, 2023.09.08. · 원문 확인)'); }
    if (H.k12 && H.k12.type) { var K = YS.k12Judge(H.k12, I); if (K) { X.k12 = K; if (K.ok) I._self12 = true; F.push((K.ok ? '✓ ' : '✗ ') + K.law + ' ' + (K.ok ? '충족 — 주택 수 제외 · 중과 제외' : '미충족') + ' — ' + K.steps.filter(function (s) { return s.ok === false; }).map(function (s) { return s.t + '(' + s.why + ')'; }).join(', ')); } }
    if (H.spec) I._spec10 = true;
    if (H.improve) I.redev = false;
  };

  
  YS.nbJudge = function (q, I) {
    var acq = I.acqDate, sale = q.saleDeem || I.saleDate, L = [], F = [], CK = [], D = [];
    if (q.deemSale && q.deemSale.c && q.deemSale.d && YS.NB_DEEMSALE[q.deemSale.c]) { sale = q.deemSale.d; F.push('판정 양도일 의제 ' + sale + ' — ' + YS.NB_DEEMSALE[q.deemSale.c] + '(시행령 §168의14②)'); }
    var unc = q.uncond && YS.NB_UNCOND[q.uncond] ? q.uncond : '';
    if (unc) {
      var ok = true, w = YS.NB_UNCOND[unc], sd = I.saleDate, U = q.urban || {};
      if (unc === '1') ok = !!q.decInhD && q.decInhD <= '2006-12-31' && sd <= '2009-12-31';
      if (unc === '1의2') { ok = !(+q.ancY > 0 && +q.ancY < 8) && U.zone !== 'res'; if (!(+q.ancY > 0)) CK.push('§168의14③1의2호 : 직계존속·배우자 8년 재촌·자경(칙 §83의5③ · 부모 기간 합산 = 재산세제과-898 · 조부 → 부 → 자녀 = 부 기간만 재산세제과-901 · 대습상속 아닌 손자 유증 불가 사전-2024-법규재산-0820) [확인 필요]'); }
      if (unc === '2') ok = acq <= '1986-12-31' && sd <= '2009-12-31';
      if (unc === '3가') ok = !!q.notifD && q.notifD <= '2006-12-31';
      if (unc === '3나') { var a0 = (I.hold && I.hold.decAcqD) || acq, ny = q.notifD && q.notifD < '2021-05-04' ? 2 : 5; ok = !!q.notifD && a0 <= addY(q.notifD, -ny); if (ny === 2) F.push('§168의14③3호나 : 2021.5.3. 이전 사업인정고시 = 2년(시행령 부칙 제31659호 §4 · 원문 확인)'); }
      if (unc === '4가') ok = acq <= '2005-12-31';
      if (unc === '4나') ok = !!q.decInhD && I.saleDate <= addY(q.decInhD, 5);
      if (unc === '5-2') ok = !!q.leaveD && q.leaveD <= '2006-12-31' && sd <= '2009-12-31';
      if (unc === '5-3') ok = acq <= '2008-12-31';
      if (unc === '5-6') ok = !(+q.farmY > 0 && +q.farmY < 8);
      if (ok) return { nonbiz: 0, uncond: unc, why: '무조건 사업용 : ' + w, steps: [], CK: CK };
      F.push('무조건 사업용 요건 안 맞음 : ' + w);
    }
    var Bd = YS.nbBuild(q, I, acq, sale, F, CK, D);
    var B = (q.biz || []).concat(q.unavoid || []).concat(Bd.biz).concat(Bd.hard).filter(function (p) { return p && p[0] && p[1]; }).map(function (p) { return [p[0] < acq ? acq : p[0], p[1] > sale ? sale : p[1]]; }).filter(function (p) { return p[0] <= p[1]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
    var M = []; B.forEach(function (p) { if (M.length && p[0] <= addD(M[M.length - 1][1], 1)) { if (p[1] > M[M.length - 1][1]) M[M.length - 1][1] = p[1]; } else M.push([p[0], p[1]]); });
    
    var NB = [], cur = acq;
    M.forEach(function (p) { var prevEnd = cur === acq ? acq : cur; var gapEnd = addD(p[0], -1); if (gapEnd > prevEnd) NB.push([prevEnd, gapEnd]); cur = p[1]; });
    if (cur < addD(sale, -1)) NB.push([cur, sale]);
    if (!M.length) NB = [[acq, sale]];
    var r80 = sale < '2015-02-03';
    var J = BK.nonbiz(r80 ? { acq: acq, sale: sale, nonbiz: NB, ratio: 0.2 } : { acq: acq, sale: sale, nonbiz: NB });
    if (r80) F.push('2015.2.2. 이전 양도 — 사업용 기간 비율 80%(비사업용 20% 초과 · §168의6 2015.1.1. 판 · 부칙 제26067호 §2② · 원문 확인)');
    J.periodsNonbiz = NB; J.why = (J.nonbiz ? '비사업용 토지' : '비사업용 아님') + ' — 보유 ' + J.holdY + '년 · 사업용 ' + J.bizPct.toFixed(1) + '% · 직전 5년 비사업용 ' + J.last5 + '일 · 직전 3년 ' + J.last3 + '일(시행령 §168의6 기간기준 · 일수)';
    if (Bd.steps.length) J.steps = Bd.steps;
    if (Bd.over > 0) { J.over = Bd.over; J.overArea = Bd.overArea; J.area = Bd.area; }
    J.F = F; J.CK = CK; return J;
  };
  
  YS.nbHist = function (I) {
    var s = I.saleDate, a = I.acqDate, nb = I.nb || {}, r = null;
    if (s >= '2007-01-01' && s <= '2009-03-15') r = { rate: 'f60', lt: 'none', why: '2007.1.1.~2009.3.15. 양도 60%(소득세법 §104①2의7호 2008.3.21. 판 원문 확인)' };
    else if (s >= '2009-03-16' && s <= '2015-12-31') r = { rate: 'b', lt: 'none', why: '2009.3.16.~2015.12.31. 양도 기본세율(책 707 · 옛 원문 미대조)' };
    else if (a >= '2009-03-16' && a <= '2012-12-31' && nb.sp09 !== 'off') r = { rate: 'b', why: '2009.3.16.~2012.12.31. 취득 — 기본세율(보유 2년 미만 단기세율)(법률 제9270호 부칙 §14① · 사전-2017-법령해석재산-0299 2018.10.22.)' };
    if (s >= '2016-01-01' && s <= '2016-12-31') r = Object.assign(r || { why: '2016년 양도 기본세율 + 10%p' }, { lt: '2016' });
    return r;
  };
  
  (function () {
    var ty = function (x) { var t = x[2]; return t === 'd' ? '(날짜)' : t === 'n' ? '(수)' : t === 'm' ? '(원)' : t === 'c' ? '(참/거짓)' : t === 'p' ? '([[시작, 끝]])' : t === 'pp' ? '([[시작, 끝], …])' : t === 't' ? '(글자)' : t.slice(0, 2) === 's:' ? '(' + t.slice(2).split('|').map(function (o) { return o.split('=')[0] || '빈칸'; }).join('|') + ')' : ''; };
    var line = function (L) { return L.map(function (x) { return x[0] + ' ' + x[1] + ty(x) + (x[3] !== undefined && x[3] !== '' ? ' 기본 ' + x[3] : ''); }).join(' · '); };
    YS.HELP.nb += ' · (묶음 2) 지목별 칸 = nb.farm · nb.forest · nb.ranch · nb.houseLand · nb.villa · nb.bare(help 따로) · 공통 = nb.common · 부득이 hard [{c, from, to}] = nb.hard · 기준면적 넘는 부분 = 비사업용 별개 자산(§104⑤ 후단)';
    Object.keys(YS.NBF).forEach(function (j) { YS.HELP['nb.' + j] = line(YS.NBF[j]); });
    YS.HELP['nb.common'] = line(YS.NBC.filter(function (x) { return !/^hard0/.test(x[0]); })) + ' · uncond 코드 : ' + Object.keys(YS.NB_UNCOND).join(' · ');
    YS.HELP['nb.hard'] = 'hard [{c, from, to}] (기간 = from~to · 날짜 하나 = from) · c : ' + Object.keys(YS.NB_HARD).map(function (k) { return k + ' ' + YS.NB_HARD[k][0]; }).join(' · ');
    YS.HELP.hx2 += ' · (묶음 2) 주택 수·조정대상지역 = hx2.count · 12호 판정 = hx2.k12 · 호별 요건 칸 = hx2.excl.<코드> · 장기임대 = hx2.excl.2';
    YS.HELP['hx2.count'] = line(YS.HXC);
    YS.HELP['hx2.k12'] = line(YS.HX12F);
    Object.keys(YS.HXF).forEach(function (c) { YS.HELP['hx2.excl.' + c] = (YS.HEAVY_EXCL[c] ? YS.HEAVY_EXCL[c][0] + ' — ' : '') + line(YS.HXF[c]); });
  })();

  
  
  var B3K = {
    ntx: '⑪ 비과세 · 양도 아님(소득세법 §88 1호 · §89①1·2·5호)', tm: '⑫ 취득·양도시기(소득세법 §98 · 시행령 §162)', acq3: '⑬ 취득가액 특례(시행령 §163⑨⑩ · §176의2③④ · §97의2④ · §100②③)',
    uf: '⑭ 부당행위계산 · 고가양도(소득세법 §101① · §96③ · 시행령 §167 · §163⑩2호)', dt: '⑮ 증여 후 우회양도(소득세법 §101②~④)', gx: '⑯ 이월과세 세부(소득세법 §97의2 · 시행령 §163의2)',
    exp3: '⑰ 필요경비 세부(소득세법 §97 · 시행령 §163)', hh: '⑱ 1세대 판정(소득세법 §88 6호 · 시행령 §152의3 · §155⑮)', ss: '⑲ 상생임대주택(시행령 §155의3)',
    sp3: '⑳ 1세대1주택 특례 나머지(시행령 §155⑩~㉓ · §155의2 · §156의2⑥~⑪ · §161)', lossIn: '㉑ 양도차손 통산(소득세법 §102② · 시행령 §167의2)', fd: '㉒ 신고·납부 기한 · 분할납부 · 제척기간(소득세법 §105 §110 §112 · 국기법 §5 §26의2 §45의2)',
    nrWh: '㉓ 비거주자 양도 원천징수(소득세법 §156①5호)', share: '㉔ 공동소유 지분(책 94~95 · 207)', rd3: '㉕ 재개발·재건축 나머지(1+1 · 2주택 → 1입주권 · 상가·나대지 · 합가·혼인 입주권)',
    sec3: '㉖ 주식·기타자산·파생·신탁 세부(소득세법 §94 · 시행령 §157 §158 §167의8 §167의9)', fx: '㉗ 국외자산 양도(소득세법 §118의2~§118의8)', ex: '㉘ 국외전출세(소득세법 §118의9~§118의18)'
  };
  var B3F = {
    ntx: [['type', '사유', 's:=없음|bankrupt=파산선고 처분(§89①1호)|farm=농지 교환·분합(§89①2호)|cadastral=지적재조사 면적 감소 조정금(§89①5호)|hwanji=환지처분 지목·지번 변경, 보류지 충당(§88 1호가)|border=경계 변경 토지 교환(§88 1호나)|trust=위탁자 지배 신탁 설정(§88 1호다)', ''],
      ['farmKind', '농지 교환·분합 사유', 's:1=국가·지자체 사업(§153①1호)|2=국가·지자체 토지와 교환(2호)|3=경작상 필요 교환(3호 · 3년 거주·경작)|4=농어촌정비법·농지법 등(4호)', '1'],
      ['valA', '교환 농지 가액 A', 'm'], ['valB', '교환 농지 가액 B', 'm'], ['cult3y', '새 농지 농지소재지 3년 이상 거주·경작(수용·사망 통산 §153⑤⑥)', 'c'],
      ['urban3y', '시 주거·상업·공업지역 편입 3년 지난 농지(§153④1호)', 'c'], ['hwanji3y', '농지 외 환지예정지 지정 3년 지남(§153④2호)', 'c'], ['splitPct', '경계 교환 분할 면적 ÷ 분할 전 전체 면적 %(20% 이하)', 'n']],
    tm: [['acqKind', '취득 원인', 's:=대금청산일(취득일 칸)|unclear=대금청산일 불분명|preReg=청산 전 소유권이전등기|install=장기할부|self=자기 건설 건축물|inh=상속|gift=증여|adverse=점유취득시효|unfinished=미완성·미확정 자산|hwanji=환지(환지 전 토지)|cadastral=지적재조사 증가 면적', ''],
      ['aPay', '취득 대금청산일', 'd'], ['aReg', '취득 등기·등록접수일(명의개서일)', 'd'], ['aDeliver', '인도일', 'd'], ['aUse', '사용수익일', 'd'], ['aApprove', '사용승인서 교부일', 'd'], ['aTempUse', '임시사용승인일', 'd'], ['aFactUse', '사실상 사용일', 'd'], ['aNoPermit', '건축허가 없이 건축', 'c'],
      ['aEvent', '상속개시일 · 증여받은 날', 'd'], ['aPossess', '점유 개시일', 'd'], ['aDone', '목적물 완성·확정일', 'd'], ['aOrig', '환지 전 · 종전 토지 취득일', 'd'],
      ['saleKind', '양도 원인', 's:=대금청산일(양도일 칸)|unclear=대금청산일 불분명|preReg=청산 전 소유권이전등기|install=장기할부|expr=공익사업 수용|exprSuit=수용 — 소유권 소송 보상금 공탁|unfinished=미완성·미확정 자산|hwanjiInc=환지 증감 면적|spc=특정주식 과점주주 50% 이상 양도', ''],
      ['sPay', '양도 대금청산일', 'd'], ['sReg', '양도 등기·등록접수일', 'd'], ['sDeliver', '양도 인도일', 'd'], ['sUse', '양수자 사용수익일', 'd'], ['sExprStart', '수용 개시일', 'd'], ['sSuitEnd', '소유권 소송 판결 확정일', 'd'], ['sDone', '양도 목적물 완성일', 'd'], ['sHwanjiD', '환지처분 공고일', 'd'], ['s50D', '과점주주 양도 합계 50% 이상 되는 날', 'd'],
      ['useChgD', '매매계약 뒤 잔금 전 용도변경·멸실 특약 — 매매계약일', 'd'], ['deemOff', '의제취득일(1985.1.1. · 주식 1986.1.1.) 치환 안 함', 'c']],
    acq3: [['inhV', '상속·증여 재산 상증법 평가액(§163⑨ · 결정·경정가액 우선)', 'm'], ['inhKind', '상속·증여', 's:inh=상속|gift=증여', 'inh'], ['pre90', '1990.8.30. 전 상속·증여 토지 / 건물 기준시가 고시 전 상속·증여 건물(§163⑨1·2호)', 'c'], ['std164', '§164④~⑦ 환산 기준시가', 'm'],
      ['taxAdj', '상증법 증여·증여의제로 과세된 가액 가감(§163⑩1호 · 빼면 −)', 'm'], ['corpDisp', '특수관계법인에게서 취득 — 상여·배당 처분액(§163⑩2호)', 'm'],
      ['deemV', '의제취득일 현재 매매사례·감정·환산가액(§176의2④1호)', 'm'], ['deemReal', '의제취득일 전 실지취득가액·매매사례·감정가액(④2호)', 'm'], ['ppiRate', '취득일 ~ 의제취득일 전날 생산자물가상승률 %', 'n'],
      ['biz', '가업상속공제 적용 자산(§97의2④)', 'c'], ['bizDecAcq', '피상속인 취득가액', 'm'], ['bizInhV', '상속개시일 현재 자산가액', 'm'], ['bizRate', '개인가업 가업상속공제적용률 %(공제금액 ÷ 가업상속재산)', 'n'], ['bizCorp', '법인가업(적용률 = 사업무관자산 뺀 자산 ÷ 총자산 · §163의2③2호)', 'c'], ['bizTot', '법인 총자산가액(상증법 평가)', 'm'], ['bizNon', '사업무관자산(상증령 §15⑤2호)', 'm'],
      ['split', '토지·건물 함께 거래 — 기준시가 안분(§100②③)', 'c'], ['spLand', '계약서 토지 가액', 'm'], ['spBldg', '계약서 건물 가액', 'm'], ['spLandStd', '토지 기준시가', 'm'], ['spBldgStd', '건물 기준시가', 'm'], ['spExc', '다른 법령으로 구분 · 철거 후 토지만 사용(§166⑧)', 'c'], ['spPart', '이 계산 대상', 's:all=전체|land=토지분|bldg=건물분', 'all'],
      ['auto', '실지거래가액 확인 안 됨 — 추계 순서 자동(§176의2③)', 'c'], ['tradeV', '매매사례가액(취득일 전후 3개월)', 'm'], ['tradeD', '매매사례 거래일', 'd'], ['appr1', '감정가액 1', 'm'], ['appr2', '감정가액 2', 'm'], ['apprD', '감정평가기준일', 'd'], ['acqStd', '취득 당시 기준시가', 'm'], ['saleStd', '양도 당시 기준시가', 'm']],
    uf: [['type', '유형', 's:=없음|lowSell=특수관계인에게 시가보다 낮게 양도(§101① · §167③④)|highBuy=특수관계인에게서 시가보다 높게 취득(§167④)|highSellCorp=특수관계법인에 고가양도 — 상여·배당 처분(§96③1호)|highSell=특수관계법인 외 자에게 고가양도(§96③2호)|corpLow=특수관계법인에게서 저가 취득 — 처분액(§163⑩2호)', ''],
      ['fmv', '시가(양도·취득일 전후 3개월 · 상증법 준용 §167⑤)', 'm'], ['listed', '주권상장법인 주식(법인세법 시가 · 3억원·5% 기준 없음 §167⑦)', 'c'], ['corpOK', '개인·법인 거래 — 법인세법 §52 부당행위 아님(§167⑥)', 'c'],
      ['giftV', '상증법 §35 증여재산가액(§96③2호가)', 'm'], ['disp', '법인세법 §67 배당·기타소득 처분액(§96③2호나 · §161의3 / §163⑩2호)', 'm']],
    dt: [['on', '특수관계인에게 증여받은 자산을 수증자가 10년 안 양도(이월과세 대상 배우자·직계존비속 제외)', 'c'], ['giftD', '증여일(등기부 소유기간 기준 §97의2③ 준용)', 'd'], ['donorAcq', '증여자 취득가액', 'm'], ['donorAcqD', '증여자 취득일', 'd'], ['donorExp', '증여자 필요경비', 'm'],
      ['giftTax', '수증자 증여세(산출세액 − 공제·감면)', 'm'], ['donorOther', '증여자 같은 해 다른 양도소득금액', 'm'], ['real', '양도소득이 수증자에게 실질 귀속(§101② 단서)', 'c']],
    gx: [['expr', '협의매수·수용으로 양도', 'c'], ['exprNotice', '사업인정고시일(고시일 소급 2년 이전 증여 → 배제 §97의2②1호)', 'd'], ['donorCapex', '증여자가 지출한 자본적지출·양도비(§97의2①2호)', 'm'],
      ['giftTaxAll', '증여세 산출세액(상증법 §56)', 'm'], ['giftVal', '이 자산 증여세 과세가액', 'm'], ['giftTotal', '증여세 과세가액 합계(상증법 §47)', 'm']],
    exp3: [['eAcqTax', '취득세·등록 비용 등 취득 부대비용', 'm'], ['eBroker', '양도 중개수수료·신고서 작성비 등 양도비', 'm'], ['eLegal', '소유권 확보 소송비·화해비용(자본적지출)', 'm'], ['eCondemn', '수용 보상금 증액 소송비', 'm'], ['eCondemnInc', '증액된 보상금(소송비 한도)', 'm'],
      ['eDev', '개발부담금', 'm'], ['eRebuild', '재건축부담금', 'm'], ['eDemolish', '토지 사용 목적 건물 철거비 · 철거 건물 취득가액', 'm'], ['eBond', '국민주택채권 매각차손', 'm'], ['eBondCap', '같은 날 금융기관 양도 때 차손(한도)', 'm'],
      ['eInterest', '취득 자금 이자(필요경비 아님)', 'm'], ['eRepair', '수익적 지출 수선비(필요경비 아님)', 'm'], ['eLateTax', '취득세 가산세 등(필요경비 아님)', 'm'], ['eNoProof', '2018.4.1. 이후 지출 자본적지출 중 적격증빙·금융거래 증명 없는 것', 'm'], ['eVatDed', '매입세액 공제받은 부가가치세', 'm'],
      ['eLtg', '토지초과이득세', 'm'], ['eLtgD', '토지초과이득세 결정일', 'd']],
    hh: [['on', '1세대 요건 판정', 'c'], ['spouse', '배우자', 's:yes=있음|none=없음(미혼)|dead=사별|divorced=이혼', 'yes'], ['age', '양도일 현재 나이', 'n'], ['income40', '소득 = 기준 중위소득 12개월 환산 40% 이상 + 주택·토지 관리·유지 독립생계(§152의3 3호)', 'c'],
      ['minor', '미성년자', 'c'], ['minorExc', '미성년자 혼인·가족 사망 등 1세대 구성 불가피(§152의3 3호 단서)', 'c'], ['factDiv', '법률상 이혼 뒤 생계 같이(사실상 이혼 아님 · §88 6호 괄호)', 'c'],
      ['dgUnits', '다가구주택(건축법 시행령 별표1 1호다)', 'c'], ['dgSplit', '다가구 구획별로 나눠 양도(구획 = 각 1주택 · §155⑮)', 'c']],
    ss: [['on', '상생임대주택 요건 판정', 'c'], ['pStart', '직전 임대차 시작', 'd'], ['pEnd', '직전 임대차 끝', 'd'], ['pDep', '직전 보증금', 'm'], ['pRent', '직전 월세', 'm'], ['succ', '직전 임대차 = 취득으로 임대인 지위 승계한 계약', 'c'],
      ['nContract', '상생 임대차 계약일(계약금 받은 날)', 'd'], ['nStart', '상생 임대 시작', 'd'], ['nEnd', '상생 임대 끝', 'd'], ['nDep', '상생 보증금', 'm'], ['nRent', '상생 월세', 'm'], ['conv', '보증금·월세 전환율 %(민간임대주택법 §44④)', 'n']],
    sp3: [['type', '특례', 's:=없음|mort=장기저당담보주택(§155의2①)|mortCare=장기저당담보주택 직계존속 합가(§155의2②)|daycare=장기어린이집 + 거주주택(§155⑳3호)|dereg=장기임대 등록 말소 뒤 5년 안 거주주택(§155㉓)|rsv=직전거주주택보유주택(§155⑳ 후단 · §161)|guinong=귀농주택 + 일반주택(§155⑦3호 · ⑩⑪⑫)|undiv=상속주택 협의분할 미등기(§155⑲)|ri6=상속 조합원입주권 + 일반주택(§156의2⑥)|ri7=상속주택·입주권·분양권 + 일반주택 + 입주권(§156의2⑦)|ri8=동거봉양 합가 + 입주권(§156의2⑧)|ri9=혼인 + 입주권(§156의2⑨)|ri10=국가유산주택 + 일반주택 + 입주권(§156의2⑩)|ri11=이농주택 + 일반주택 + 입주권(§156의2⑪)', ''],
      ['age60', '대출 계약일 현재 가입자 60세 이상', 'c'], ['y10', '계약기간 10년 이상 · 매월·분기 수령', 'c'], ['lump', '만기에 주택 처분 일시상환', 'c'], ['early', '계약기간 만료 전 양도(배제 §155의2③)', 'c'],
      ['mergeD', '합가일', 'd'], ['marryD', '혼인일', 'd'], ['parent60', '직계존속 60세 이상(한 사람 이상)', 'c'], ['firstSale', '합가·혼인 뒤 먼저 양도하는 주택', 'c'], ['cond4', '1주택 + 입주권 세대 주택 요건(최초 입주권 = 사업시행인가 뒤 취득 1년 거주 · 승계 = 입주권 취득 전부터 소유 · 분양권 = 분양권 취득 전부터 소유)', 'c'], ['mix4', '양도 주택 = 1주택 + 입주권 세대 주택(⑧4호 · ⑨3호)', 'c'],
      ['res2', '거주주택 보유 중 거주 2년 이상(직전거주주택보유주택 = 등록일 뒤)', 'c'], ['dcOpen', '양도일 현재 고유번호 + 장기어린이집 운영', 'c'],
      ['deregD', '장기임대 등록 말소일(2호 이상이면 최초 말소일)', 'd'], ['deregType', '말소 유형', 's:self=의무기간 내 자진말소(1/2 이상 임대)|auto=의무기간 종료 자동말소|other=그 밖', 'auto'], ['reg0710', '2020.7.10. 이전 임대사업자등록 신청', 'c'],
      ['priorSaleD', '직전거주주택 양도일', 'd'], ['stdAcq', '이 주택 취득 당시 기준시가', 'm'], ['stdPrior', '직전거주주택 양도 당시 이 주택 기준시가', 'm'], ['stdSale', '이 주택 양도 당시 기준시가', 'm'],
      ['giAcq', '귀농주택 취득일', 'd'], ['giHi', '귀농주택 취득 당시 고가주택 아님', 'c'], ['gi660', '대지 660㎡ 이내', 'c'], ['gi1000', '1,000㎡ 이상 농지 소유자·배우자 그 농지소재지 취득(또는 어업인)', 'c'], ['giMove', '세대전원 이사·거주', 'c'], ['giFirst', '귀농 뒤 처음 양도하는 일반주택(§155⑪)', 'c'], ['gi3y', '귀농일부터 3년 영농·거주 지킴(못 지키면 2개월 안 추징 §155⑫)', 'c'],
      ['undivPct', '법정상속분 %(협의분할 미등기)', 'n'], ['maxPct', '최대 지분 %', 'n'], ['decNo', '피상속인 상속개시 당시 주택·분양권 없음(⑥)', 'c'], ['genOld', '일반주택 = 상속개시 당시 보유(2년 안 피상속인 증여 주택 아님)', 'c'],
      ['base', '⑦⑩⑪ 적용할 특례', 's:r3=일시적 1주택 1입주권 3년(③)|r4=3년 지나 실거주(④)|r5=대체주택(⑤)', 'r3'], ['oldAcq', '종전(일반)주택 취득일', 'd'], ['rAcq', '상속 외 조합원입주권 취득일', 'd'], ['doneDate', '신축 완성일', 'd'], ['moveDate', '신축 이사일', 'd'], ['stay1y', '신축 1년 이상 계속 거주', 'c'],
      ['implDate', '사업시행인가일', 'd'], ['altAcq', '대체주택 취득일', 'd'], ['altRes', '대체주택 거주 연수', 'n'], ['origOne', '대체주택 취득일 현재 1주택 원조합원', 'c']],
    lossIn: [['loss', '같은 해 같은 군 다른 자산 양도차손', 'm'], ['thisSame', '이 자산 = 차손 자산과 같은 세율', 'c'], ['sameOthers', '차손 자산과 같은 세율 다른 자산 소득금액(이 자산 뺌)', 'm'], ['diffOthers', '다른 세율 자산 소득금액(이 자산 뺌)', 'm'], ['fromExempt', '차손 자산 = 1세대1주택 비과세 주택', 'c']],
    fd: [['on', '신고·납부 기한 계산', 'c'], ['type', '양도 유형', 's:=일반|burden=부담부증여 채무분(달 말일부터 3개월 §105①3호)|permit=토지거래허가 전 대금청산(허가일·해제일 §105①1호 단서)|death=예정신고 전 사망(상속인 · 상속개시일 달 말일부터 6개월)', ''],
      ['permitD', '토지거래허가일 · 허가구역 해제일', 'd'], ['holidays', '공휴일·대체공휴일(쉼표로 YYYY-MM-DD)', 't'], ['deathD', '양도자 사망일', 'd'], ['preCount', '같은 해 누진세율 자산 예정신고 횟수', 'n'], ['fraud', '부정행위', 'c'], ['offshore', '역외거래', 'c'], ['noFile', '법정신고기한까지 신고 안 함', 'c']],
    nrWh: [['on', '비거주자 양도 — 양수자 원천징수(§156①5호 · 비과세·과세미달 증명 시 안 함 ⑮)', 'c'], ['pay', '지급금액', 'm'], ['known', '취득가액·양도비용 확인됨(양도차익 20%와 비교)', 'c']],
    share: [['pct', '본인 지분 %', 'n'], ['acqOwn', '이 지분 취득가액(따로 산 값, 증여재산가액 · 비우면 전체 취득가액 × 지분)', 'm']],   
    rd3: [['op', '1+1 — 이 주택 몫으로 계산(기획재정부재산-627 2023.05.02.)', 'c'], ['opTotal', '종전 권리가액 합계(평가액)', 'm'], ['opPart', '이 주택에 쓴 종전 권리가액', 'm'], ['opExtra', '이 주택 추가분담금(청산금 납부)', 'm'],
      ['opSucc', '승계조합원 1+1(사전법규재산2024-36 2025.04.03.)', 'c'], ['opSuccAcq', '입주권 취득금액 + 이후 분양금 합계', 'm'], ['opSuccPct', '이 주택 분양가액 비율 %', 'n'],
      ['two', '2주택 → 1입주권(선택 1주택분만 비과세 · 서면법령해석재산2015-1770)', 'c'], ['twoSel', '비과세 고른 종전주택 평가액', 'm'], ['twoTotal', '종전주택 2채 평가액 합계', 'm'],
      ['prevShop', '종전부동산 상가·나대지 — 신축 세율 보유기간 기산', 's:=종전 취득일(기본)|done=준공일(저자 의견 ⚠)', ''], ['mergeSell', '합가·혼인 전 보유 입주권 먼저 양도', 's:=해당 없음|care=동거봉양 합가|marry=혼인', '']],
    sec3: [['onMarket', '대주주 아닌 자 상장주식 증권시장 양도(과세 대상 아님 §94①3호가2)', 'c'], ['kotc', 'K-OTC 장외매매 — 대주주 아닌 자 중소·중견기업 주식(§94①3호나 단서)', 'c'], ['mid', '중견기업', 'c'], ['venture', 'K-OTC 벤처기업 주식(비상장 대주주 시가총액 40억원)', 'c'],
      ['unlistedRule', '비상장 대주주 시가총액 기준', 's:law=10억원(시행령 §167의8①2호나 · 원문 확인)|book50=50억원(책 142 표 — 상장 기준을 옮긴 것, 비교용)', 'law'],
      ['spc', '특정주식·부동산과다법인 판정(§94①4호다·라 · 시행령 §158)', 'c'], ['reRatio', '법인 자산총액 중 부동산 등 비율 %', 'n'], ['holderPct', '주주 1인 + 기타주주 소유 비율 %', 'n'], ['sold3y', '과점주주가 3년 안 양도한 합계 %', 'n'], ['golf', '골프장·스키장·휴양시설·부동산업(§158⑧)', 'c'], ['nbOver', '비사업용 토지 50% 이상 법인(§104①9호 +10%p)', 'c'],
      ['goodAlone', '영업권만 따로 양도(기타소득 §21①7호)', 'c'], ['ichukSep', '이축권 가액 따로 감정해 신고(기타소득 · §94①4호마 단서)', 'c'], ['memberStock', '주식 보유만으로 시설물 이용권(§94①4호나 괄호)', 'c'],
      ['trustCtl', '신탁 수익권 양도로 신탁재산 지배·통제 이전(신탁재산 양도 §94①6호 단서)', 'c'], ['trustSec', '자본시장법 수익증권·투자신탁 수익권(신탁 수익권 제외)', 'c'],
      ['giftOn', '배우자·직계존비속에게 증여받은 주식(1년 이월과세 §97의2①)', 'c'], ['giftAcq', '증여자 취득가액', 'm'], ['giftAcqD', '증여자 취득일', 'd'], ['giftD', '증여일', 'd'], ['giftTax', '증여세 상당액', 'm']],
    fx: [['res5', '양도일까지 계속 5년 이상 국내 주소·거소(§118의2)', 'c', true], ['type', '자산', 's:re=토지·건물|right=부동산 권리(취득 권리·지상권·전세권·임차권)|other=기타자산(영업권·회원권·특정주식 등)', 're'], ['cur', '통화', 't', 'USD'],
      ['fSale', '양도가액(외화)', 'n'], ['rSale', '양도대금 받은 날 기준환율·재정환율(원)', 'n'], ['fAcq', '취득가액(외화)', 'n'], ['rAcq', '취득대금 지급한 날 환율(원)', 'n'], ['fExp', '자본적지출·양도비(외화)', 'n'], ['rExp', '지출한 날 환율(원 · 비우면 양도일 환율)', 'n'],
      ['loanFx', '외화차입금 환차익(양도소득에서 뺌)', 'm'], ['ftc', '외국 납부 양도소득세(원)', 'm'], ['ftcMode', '외국납부세액', 's:credit=세액공제(§118의6①1호)|expense=필요경비 산입(2호)', 'credit'],
      ['allFor', '같은 해 국외자산 양도소득금액 합계(비우면 이 자산)', 'm'], ['dedUsed', '같은 해 국외자산 기본공제 이미 쓴 금액', 'm'], ['desig', '지정지역 비사업용 토지(§118의5② → §104④ +10%p)', 'c']],
    ex: [['res10', '출국일 10년 전부터 국내 주소·거소 합계 연수(5년 이상)', 'n'], ['major', '출국일이 속하는 연도 직전 연도 말 대주주(시행령 §178의8 → §167의8①)', 'c'],
      ['n1', '주식 1 이름', 't'], ['v1', '주식 1 출국일 시가', 'm'], ['a1', '주식 1 취득가액', 'm'], ['e1', '주식 1 필요경비', 'm'], ['act1', '주식 1 출국 뒤 실제 양도가액', 'm'], ['f1', '주식 1 국외주식(2027.1.1. 이후 출국분)', 'c'], ['s1', '주식 1 중소기업', 'c'],
      ['n2', '주식 2 이름', 't'], ['v2', '주식 2 출국일 시가', 'm'], ['a2', '주식 2 취득가액', 'm'], ['e2', '주식 2 필요경비', 'm'], ['act2', '주식 2 실제 양도가액', 'm'], ['f2', '주식 2 국외주식', 'c'], ['s2', '주식 2 중소기업', 'c'],
      ['ftc', '실제 양도 때 외국에 낸 양도세', 'm'], ['ftcBlock', '외국이 외납공제 허용 또는 취득가액 조정(§118의13② 배제)', 'c'], ['nrWh', '국내원천 원천징수세액(§118의14 · 외납공제와 택일)', 'm'], ['face', '보유현황 미신고·누락 액면가(2% · §118의15④)', 'm'],
      ['agent', '납세관리인 신고(신고기한 = 다음 해 5월 확정신고 기간)', 'c'], ['defer', '납부유예(납세담보 + 납세관리인 §178의12①)', 'c'], ['payD', '유예 뒤 납부일', 'd'], ['study', '국외유학(유예 10년)', 'c'], ['back', '5년 안 미양도 재입국 · 거주자 증여 · 상속(1년 안 환급·취소 신청)', 'c']]
  };
  var B3KIND = { ntx: 'house bunyang ipju land nonbiz stock other foreign', tm: 'house bunyang ipju land nonbiz stock other deriv trust foreign', acq3: 'house bunyang ipju land nonbiz stock other trust', uf: 'house bunyang ipju land nonbiz stock other trust',
    dt: 'house bunyang land nonbiz stock other', gx: 'house bunyang land nonbiz', exp3: 'house bunyang ipju land nonbiz other foreign', hh: 'house ipju', ss: 'house', sp3: 'house', lossIn: 'house bunyang ipju land nonbiz',
    fd: 'house bunyang ipju land nonbiz stock other deriv trust foreign exit', nrWh: 'house bunyang ipju land nonbiz', share: 'house bunyang land nonbiz', rd3: 'ipju', sec3: 'stock other deriv trust', fx: 'foreign', ex: 'exit' };
  YS.B3K = B3K; YS.B3F = B3F; YS.B3KIND = B3KIND;
  YS.HELP.kind = 'kind — house 주택 · bunyang 분양권 · ipju 조합원입주권(rd) · land 토지·건물 · nonbiz 비사업용 토지 · stock 주식 · other 기타자산 · deriv 파생상품 · trust 신탁 수익권 · foreign 국외자산(fx · §118의2) · exit 국외전출세(ex · §118의9 · saleDate = 출국일)';
  Object.keys(B3F).forEach(function (g) { YS.HELP[g] = B3K[g] + ' — ' + B3F[g].map(function (x) { return x[0] + ' ' + x[1] + (x[2] === 'm' ? '(원)' : x[2] === 'd' ? '(날짜)' : x[2] === 'n' ? '(수)' : x[2] === 'c' ? '(참/거짓)' : x[2] === 't' ? '(글자)' : '(' + x[2].slice(2).split('|').map(function (o) { return o.split('=')[0]; }).filter(Boolean).join('|') + ')') + (x[3] !== undefined && x[3] !== '' ? ' 기본 ' + x[3] : ''); }).join(' · ') + ' · 쓰는 kind : ' + B3KIND[g]; });
  YS.HELP.ex += ' · items [{name, value, acq, exp, actual, foreign, sme}] 로 줘도 됨(3개 이상)';
  var b3M = function (v) { return Math.round(+v || 0); }, b3has = function (v) { return v !== undefined && v !== null && v !== ''; };
  var b3min = function () { var a = [].slice.call(arguments).filter(Boolean).sort(); return a[0] || ''; }, b3max = function () { var a = [].slice.call(arguments).filter(Boolean).sort(); return a[a.length - 1] || ''; };
  var STKK = { stock: 1, other: 1, deriv: 1, trust: 1 };

  
  YS.ntxJudge = function (q, I) {
    var t = q.type; if (!t) return null;
    if (t === 'bankrupt') return { ok: true, why: '파산선고에 의한 처분 — 비과세(소득세법 §89①1호)' };
    if (t === 'cadastral') return { ok: true, why: '지적재조사 경계 확정 면적 감소 조정금 — 비과세(§89①5호)' };
    if (t === 'hwanji') return { ok: true, notXfer: true, why: '환지처분 지목·지번 변경 · 보류지 충당 — 양도 아님(§88 1호가 · 시행령 §152①②)' };
    if (t === 'trust') return { ok: true, notXfer: true, why: '위탁자 지배 신탁(신탁 해지·수익자 변경 가능) — 양도 아님(§88 1호다)' };
    if (t === 'border') { var p = +q.splitPct || 0, okb = p > 0 && p <= 20; return { ok: okb, notXfer: okb, why: '경계 변경 토지 교환 — 분할 면적 ' + p + '%(20% 이하 · 시행령 §152③2호) → ' + (okb ? '양도 아님(§88 1호나) · 입증자료 제출 §152④' : '20% 넘음 또는 비율 없음 — 양도') }; }
    if (t === 'farm') {
      var a = b3M(q.valA), b = b3M(q.valB), big = Math.max(a, b), dif = Math.abs(a - b), L = [], ok = true;
      var st = function (tt, k, w) { L.push(tt + (k ? ' ○' : ' ×') + (w ? '(' + w + ')' : '')); ok = ok && k; };
      st('교환·분합 쌍방 가액 차액 ≤ 큰 편 가액 1/4', big > 0 && dif * 4 <= big, '차액 ' + won0(dif) + ' · 큰 편 ' + won0(big));
      if ((q.farmKind || '1') === '3') st('새 농지 3년 이상 농지소재지 거주·경작', !!q.cult3y, '시행령 §153①3호 단서 · 3년 안 수용·사망은 통산 ⑤⑥');
      st('시 주거·상업·공업지역 편입 3년 지난 농지 아님', !q.urban3y, '§153④1호'); st('농지 외 환지예정지 지정 3년 지난 농지 아님', !q.hwanji3y, '§153④2호');
      return { ok: ok, why: '농지 교환·분합 비과세(§89①2호 · 시행령 §153①' + (q.farmKind || '1') + '호) — ' + L.join(', ') };
    }
    return null;
  };
  
  YS.tmJudge = function (q, I) {
    var L = [], acq = I.acqDate, sale = I.saleDate, ak = q.acqKind || '', sk = q.saleKind || '', o = {};
    var set = function (side, v, why) { if (!v) { L.push((side === 'a' ? '취득' : '양도') + '시기 날짜 칸 모자람 — ' + why + ' [확인 필요]'); return; } if (side === 'a') acq = v; else sale = v; L.push((side === 'a' ? '취득' : '양도') + '시기 = ' + v + ' — ' + why); };
    if (ak === 'unclear') set('a', q.aReg, '대금청산일 불분명 → 등기·등록접수일 또는 명의개서일(시행령 §162①1호)');
    else if (ak === 'preReg') set('a', q.aReg, '대금청산 전 소유권이전등기 → 등기접수일(§162①2호)');
    else if (ak === 'install') set('a', b3min(q.aReg, q.aDeliver, q.aUse), '장기할부 → 등기접수일·인도일·사용수익일 중 빠른 날(§162①3호)');
    else if (ak === 'self') set('a', q.aNoPermit ? q.aFactUse : b3min(q.aApprove, q.aFactUse, q.aTempUse), q.aNoPermit ? '허가 없이 건축 → 사실상 사용일(§162①4호 후단)' : '자기 건설 → 사용승인서 교부일, 그 전 사실상 사용·임시사용승인이면 빠른 날(§162①4호)');
    else if (ak === 'inh' || ak === 'gift') set('a', q.aEvent, ak === 'inh' ? '상속 → 상속개시일(§162①5호)' : '증여 → 증여받은 날(§162①5호 · 등기접수일)');
    else if (ak === 'adverse') set('a', q.aPossess, '점유취득시효 → 점유 개시일(§162①6호)');
    else if (ak === 'unfinished') set('a', b3max(q.aPay, q.aDone), '대금청산일까지 미완성 → 완성·확정일(§162①8호 · 건물은 4호 준용)');
    else if (ak === 'hwanji') set('a', q.aOrig, '환지 → 환지 전 토지 취득일(§162①9호 본문)');
    else if (ak === 'cadastral') set('a', q.aOrig, '지적재조사 증가 면적 → 종전 토지 취득일(§162①9의2호)');
    else if (q.aPay) set('a', q.aPay, '대금청산일(소득세법 §98 본문 · 양수자 부담 양도세는 대금에서 뺌)');
    if (sk === 'unclear') set('s', q.sReg, '대금청산일 불분명 → 등기·등록접수일(§162①1호)');
    else if (sk === 'preReg') set('s', q.sReg, '대금청산 전 이전등기 → 등기접수일(§162①2호)');
    else if (sk === 'install') set('s', b3min(q.sReg, q.sDeliver, q.sUse), '장기할부 → 빠른 날(§162①3호)');
    else if (sk === 'expr') set('s', b3min(q.sPay, q.sExprStart, q.sReg), '수용 → 대금청산일·수용개시일·이전등기접수일 중 빠른 날(§162①7호)');
    else if (sk === 'exprSuit') set('s', q.sSuitEnd, '소유권 소송으로 보상금 공탁 → 판결 확정일(§162①7호 단서)');
    else if (sk === 'unfinished') set('s', b3max(q.sPay, q.sDone), '미완성 자산 → 완성·확정일(§162①8호)');
    else if (sk === 'hwanjiInc') set('s', q.sHwanjiD ? addD(q.sHwanjiD, 1) : '', '환지 권리면적 증감 → 환지처분 공고일 다음 날(§162①9호 단서)');
    else if (sk === 'spc') set('s', q.s50D, '특정주식 → 과점주주 양도 합계 50% 이상 되는 날, 양도가액은 실제 양도한 날 가액(§162①10호)');
    else if (q.sPay) set('s', q.sPay, '대금청산일(§98 본문)');
    if (q.useChgD) { o.judgeD = q.useChgD >= '2025-02-28' ? q.useChgD : ''; L.push('매매계약 뒤 잔금 전 용도변경·멸실 특약 : ' + (q.useChgD >= '2025-02-28' ? '2025.2.28. 이후 계약 → 1세대1주택·주택 판정 = 매매계약일 기준' : '2025.2.27. 이전 계약 → 양도일 기준(용도변경 2022.10.21.~ · 멸실 2022.12.20.~)') + '(시행령 부칙 제35349호 §13 = 2025.2.28. 이후 매매계약분부터 · 원문 확인)'); }
    if (!q.deemOff && acq) {
      var stk = STKK[I.kind] && I.kind !== 'other', dd = stk ? '1986-01-01' : '1985-01-01';
      if (acq < dd) { L.push('의제취득일 : ' + acq + ' 취득 → ' + dd + ' 취득으로 봄(법률 제4803호 부칙 §8 · 시행령 §162⑥⑦ · ' + (stk ? '주식등 1985.12.31. 이전' : '토지·건물·부동산 권리·기타자산 1984.12.31. 이전') + ')'); o.deemFrom = acq; acq = dd; o.deemed = true; }
    }
    o.acq = acq; o.sale = sale; o.steps = L; return o;
  };
  
  YS.acq3Apply = function (q, I, F, CK, DU, D) {
    var v;
    if (b3M(q.inhV) > 0) {
      v = b3M(q.inhV); var why = (q.inhKind === 'gift' ? '증여일' : '상속개시일') + ' 현재 상증법 §60~§66 평가액 ' + won0(v) + ' = 취득 당시 실지거래가액(시행령 §163⑨)';
      if (q.pre90 && b3M(q.std164) > v) { v = b3M(q.std164); why += ' → §163⑨1·2호 : §164④~⑦ 환산 기준시가가 더 커 ' + won0(v); }
      if (b3M(q.taxAdj)) { v += b3M(q.taxAdj); why += ' · 상증법 증여·증여의제 과세 가액 ' + won0(b3M(q.taxAdj)) + ' 가감(§163⑩1호)'; }
      I.acq = v; F.push('상속·증여 취득가액 : ' + why); if (I.gift && I.gift.on) CK.push('이월과세(§97의2) 대상이면 취득가액 = 증여자 취득가액 — 상속·증여 평가액 칸과 함께 넣음 [확인 필요]');
    }
    if (b3M(q.corpDisp) > 0) { I.acq += b3M(q.corpDisp); F.push('특수관계법인에게서 취득 — 상여·배당 처분액 ' + won0(b3M(q.corpDisp)) + ' 취득가액에 더함(시행령 §163⑩2호)'); }
    if (I._deemed && (b3M(q.deemV) > 0 || b3M(q.deemReal) > 0)) {
      var v1 = b3M(q.deemV), v2 = b3M(q.deemReal) > 0 ? Math.floor(b3M(q.deemReal) * (1 + (+q.ppiRate || 0) / 100)) : 0;
      I.acq = Math.max(v1, v2); F.push('의제취득일 취득가액 = MAX(의제취득일 현재 매매사례·감정·환산가액 ' + won0(v1) + ', 실지취득가액 × (1 + 생산자물가상승률 ' + (+q.ppiRate || 0) + '%) ' + won0(v2) + ') = ' + won0(I.acq) + '(시행령 §176의2④)');
      if (!b3has(q.ppiRate) && v2) D.push('생산자물가상승률 0%(acq3.ppiRate)');
    }
    if (q.biz) {
      var rate = q.bizCorp ? (b3M(q.bizTot) > 0 ? Math.max(0, b3M(q.bizTot) - b3M(q.bizNon)) / b3M(q.bizTot) : 0) : Math.min(100, Math.max(0, +q.bizRate || 0)) / 100;
      var BZ = CGT.bizInheritAcq({ decAcq: b3M(q.bizDecAcq), inhValue: b3M(q.bizInhV), rate: rate, transfer: I.sale });
      I.acq = Math.floor(BZ.acq); F.push('가업상속공제 자산 취득가액 = 피상속인 취득가액 ' + won0(b3M(q.bizDecAcq)) + ' × 적용률 ' + (rate * 100).toFixed(2) + '% + 상속개시일 가액 ' + won0(b3M(q.bizInhV)) + ' × (1 − 적용률) = ' + won0(I.acq) + '(소득세법 §97의2④ · 시행령 §163의2③' + (q.bizCorp ? '2호 법인가업' : '1호 개인가업') + ')');
      CK.push('가업상속공제 자산 : 법인가업 = 가업상속공제 받은 주식등만(시행령 §163의2④2호 · 대법 2026두30294 책 57) · 피상속인 보유기간 세율 기산 = 피상속인 취득일(§104②1호 hold.decAcqD)');
    }
    if (q.split) {
      var ls = b3M(q.spLandStd), bs = b3M(q.spBldgStd), tot = b3M(q.spLand) + b3M(q.spBldg) || I.sale;
      if (ls + bs > 0) {
        var la = mulDiv(tot, ls, ls + bs), lbk = b3M(q.spLand), gap = la > 0 ? Math.abs(lbk - la) / la : 0, use = q.spExc ? 'book' : (!lbk || gap >= 0.3 ? 'std' : 'book');
        var land = use === 'std' ? la : lbk, bldg = tot - land;
        F.push('토지·건물 함께 거래 : 기준시가 안분 토지 ' + won0(la) + ' · 계약서 토지 ' + won0(lbk) + '(차이 ' + (gap * 100).toFixed(1) + '%) → ' + (q.spExc ? '다른 법령 구분·철거 후 토지만 사용 — 계약서 가액(시행령 §166⑧)' : use === 'std' ? '30% 이상 차이 또는 구분 없음 → 불분명으로 봄, 기준시가 안분(소득세법 §100②③ · 시행령 §166⑥ 부가령 §64①)' : '30% 미만 — 계약서 가액') + ' · 토지 ' + won0(land) + ' / 건물 ' + won0(bldg));
        if (q.spPart === 'land' || q.spPart === 'bldg') { var part = q.spPart === 'land' ? land : bldg; I.sale = part; CK.push('일괄 거래 중 ' + (q.spPart === 'land' ? '토지' : '건물') + '분만 계산 : 취득가액·필요경비도 같은 몫으로 넣어야 함(공통 비용 = 가액 비례 §100② 후단)'); }
      }
    }
    if (q.auto) {
      var near = function (d) { return !!d && !!I.acqDate && d >= addMonth(I.acqDate, -3) && d <= addMonth(I.acqDate, 3); }, stk2 = STKK[I.kind], std = b3M(q.acqStd), sstd = b3M(q.saleStd), a1 = b3M(q.appr1), a2 = b3M(q.appr2), pick = '', val = 0;
      if (b3M(q.tradeV) > 0 && (near(q.tradeD) || !q.tradeD) && !(I.kind === 'stock' && I.sec && I.sec.market && I.sec.market !== 'unlisted')) { pick = 'trade'; val = b3M(q.tradeV); }
      else if (!stk2 && a1 > 0 && (near(q.apprD) || !q.apprD) && (a2 > 0 || (std > 0 && std <= 1000000000))) { pick = 'appr'; val = a2 > 0 ? Math.floor((a1 + a2) / 2) : a1; }
      else if (std > 0 && sstd > 0) pick = 'conv'; else if (std > 0) pick = 'std';
      if (pick) {
        I.cost = Object.assign({}, I.cost || {}, { mode: pick, acqStd: std || (I.cost && I.cost.acqStd), saleStd: sstd || (I.cost && I.cost.saleStd) }); if (val) I.acq = val;
        F.push('취득가액 추계 순서(시행령 §176의2③ 1 매매사례 → 2 감정(둘 이상 평균 · 기준시가 10억원 이하 1곳) → 3 환산 → 4 기준시가) → ' + { trade: '1 매매사례가액 ' + won0(val), appr: '2 감정가액 ' + won0(val) + (a2 > 0 ? '(2곳 평균)' : '(기준시가 10억원 이하 1곳)'), conv: '3 환산취득가액', std: '4 기준시가' }[pick] + ' · 특수관계인 거래가액 등 부당한 사례는 뺌(③ 단서)');
        if (q.tradeD && !near(q.tradeD)) CK.push('매매사례 거래일 ' + q.tradeD + ' — 취득일 전후 3개월 밖이라 쓰지 않음');
      } else CK.push('추계 순서 자동 : 매매사례·감정·기준시가 칸이 모자라 입력 취득가액 그대로');
      if (I._deemed) CK.push('의제취득일 전 취득 자산 추계 = §176의2④(acq3.deemV · deemReal) 큰 값');
    }
  };
  
  
  YS.ufTh = function (fmv, listed) { return listed ? 1 : Math.min(300000000, Math.floor(b3M(fmv) * 5 / 100)); };
  YS.ufApply = function (q, I, F, CK, DU) {
    var t = q.type; if (!t) return;
    var fmv = b3M(q.fmv), th = YS.ufTh(fmv, q.listed), why;
    if ((t === 'lowSell' || t === 'highBuy') && !(fmv > 0)) { CK.push('부당행위계산 : 시가 칸 필요'); return; }
    if (t === 'lowSell') {
      var d = fmv - I.sale, hit = d > 0 && d >= th && !q.corpOK;
      F.push((hit ? '✓ ' : '✗ ') + '저가양도 부당행위(소득세법 §101① · 시행령 §167③1호) : 시가 ' + won0(fmv) + ' − 대가 ' + won0(I.sale) + ' = ' + won0(Math.max(0, d)) + (q.listed ? '(상장주식 — 금액 기준 없음 §167⑦)' : ' · 기준 MIN(3억원, 시가 5%) ' + won0(th)) + (q.corpOK ? ' · 법인세법 §52 적용 안 되는 법인 거래 — 배제(§167⑥)' : '') + (hit ? ' → 양도가액 = 시가(§167④)' : ' → 부당행위 아님'));
      if (hit) { I.sale = fmv; CK.push('저가양수자 : 시가와 대가 차액(30% 또는 3억원 이상) 증여세(상증법 §35①) 별도'); }
    } else if (t === 'highBuy') {
      var d2 = I.acq - fmv, hit2 = d2 > 0 && d2 >= th && !q.corpOK;
      F.push((hit2 ? '✓ ' : '✗ ') + '고가취득 부당행위(§167③1호 · ④) : 취득가액 ' + won0(I.acq) + ' − 시가 ' + won0(fmv) + ' = ' + won0(Math.max(0, d2)) + ' · 기준 ' + won0(th) + (hit2 ? ' → 취득가액 = 시가' : ' → 그대로'));
      if (hit2) I.acq = fmv;
    } else if (t === 'highSellCorp') {
      if (!(fmv > 0)) { CK.push('§96③1호 : 법인세법 §52 시가 칸 필요'); return; }
      F.push('특수관계법인에 고가양도 + 상여·배당 처분 → 양도가액 = 법인세법 §52 시가 ' + won0(fmv) + '(소득세법 §96③1호 · 처분액은 종합소득)'); I.sale = fmv;
    } else if (t === 'highSell') {
      var g = b3M(q.giftV), ds = I.saleDate >= '2026-01-01' ? b3M(q.disp) : 0, au = false; if (!b3has(q.giftV) && fmv > 0 && I.sale > fmv) { g = BK.unfair({ price: I.sale, fmv: fmv, related: true }).gift || 0; au = true; } I.sale = Math.max(0, I.sale - g - ds);
      F.push('특수관계법인 외 자에게 고가양도 → 양도가액 − 증여재산가액 ' + won0(g) + (au ? '(상증법 §35① 특수관계 : (대가 − 시가) − MIN(시가 30%, 3억원) 자동)' : '') + (ds ? ' − 배당·기타소득 처분액 ' + won0(ds) + '(§96③2호나 · 시행령 §161의3)' : '') + ' = ' + won0(I.sale) + '(소득세법 §96③2호)');
      if (b3M(q.disp) && I.saleDate < '2026-01-01') F.push('§96③2호나(배당·기타소득 처분액 차감)는 2026.1.1. 이후 양도분부터(소득세법 부칙 제21221호 §6 · 원문 확인) → 이 양도는 처분액 안 뺌');
    } else if (t === 'corpLow') {
      var ad = b3M(q.disp) || (fmv > I.acq ? fmv - I.acq : 0); I.acq += ad;
      F.push('특수관계법인에게서 저가 취득 → 취득가액 + 상여·배당 처분액 ' + won0(ad) + (b3M(q.disp) ? '' : '(처분액 칸 없어 시가 − 대가로 봄 [확인 필요])') + ' = ' + won0(I.acq) + '(시행령 §163⑩2호)');
    }
  };
  
  YS.gxApply = function (q, I, F, CK, DU) {
    var g = I.gift; if (!g || !g.on) return;
    g = I.gift = Object.assign({}, g);
    if (q.expr && q.exprNotice && I.acqDate <= addY(q.exprNotice, -2)) { g.on = false; F.push('이월과세 배제 : 사업인정고시일 ' + q.exprNotice + ' 소급 2년 이전(' + addY(q.exprNotice, -2) + ' 이전) 증여 + 협의매수·수용(소득세법 §97의2②1호)'); return; }
    if (b3M(q.giftTaxAll) > 0 && b3M(q.giftTotal) > 0) { var sh = BK.giftTaxShare({ tax: b3M(q.giftTaxAll), part: b3M(q.giftVal) || b3M(q.giftTotal), total: b3M(q.giftTotal) }); g.tax = sh.share; F.push('증여세 상당액 = 증여세 산출세액 ' + won0(b3M(q.giftTaxAll)) + ' × 이 자산 과세가액 ÷ 증여세 과세가액 = ' + won0(sh.share) + '(시행령 §163의2② · 한도 = 양도가액 − 취득가액 − 자본적지출 등)'); }
    if (b3M(q.donorCapex) > 0) { if (I.saleDate >= '2024-01-01') { g.tax = b3M(g.tax) + b3M(q.donorCapex); F.push('증여자가 지출한 자본적지출·양도비 ' + won0(b3M(q.donorCapex)) + ' 필요경비 포함(소득세법 §97의2①2호 · 2024.1.1. 이후 양도분 = 부칙 제19933호 §8 · 원문 확인)'); } else F.push('증여자 자본적지출 ' + won0(b3M(q.donorCapex)) + ' 미포함 — 2023.12.31. 이전 양도(§97의2①2호는 2024.1.1. 이후 양도분부터 · 부칙 제19933호 §8 · 원문 확인)'); }
    if (g.dead && g.rel !== 'spouse' && I.saleDate < '2026-01-01') F.push('직계존비속 사망 이월과세 배제(§97의2① 괄호) = 2026.1.1. 이후 양도분부터(소득세법 부칙 제21221호 §7 · 원문 확인) → 이 양도는 이월과세 판정 그대로');
  };
  
  YS.exp3Apply = function (q, I, F, CK, D) {
    var inc = [['eAcqTax', '취득 부대비용'], ['eBroker', '양도비'], ['eLegal', '소유권 확보 소송비'], ['eDev', '개발부담금'], ['eRebuild', '재건축부담금'], ['eDemolish', '철거비·철거 건물 취득가액']], add = 0, L = [];
    inc.forEach(function (x) { var v = b3M(q[x[0]]); if (v) { add += v; L.push(x[1] + ' ' + won0(v)); } });
    if (b3M(q.eCondemn)) { var c = b3has(q.eCondemnInc) ? Math.min(b3M(q.eCondemn), b3M(q.eCondemnInc)) : b3M(q.eCondemn); add += c; L.push('보상금 증액 소송비 ' + won0(c) + (b3has(q.eCondemnInc) ? '(증액 보상금 한도)' : '')); }
    if (b3M(q.eBond)) { var bd = b3has(q.eBondCap) ? Math.min(b3M(q.eBond), b3M(q.eBondCap)) : b3M(q.eBond); add += bd; L.push('국민주택채권 매각차손 ' + won0(bd) + '(같은 날 금융기관 양도 차손 한도 · 시행령 §163⑤1호다)'); }
    var no = [['eInterest', '취득 자금 이자'], ['eRepair', '수익적 지출 수선비'], ['eLateTax', '가산세'], ['eNoProof', '증빙 없는 자본적지출(2018.4.1. 이후 · 시행령 §163③ 본문)'], ['eVatDed', '공제받은 매입세액']], N = [];
    no.forEach(function (x) { var v = b3M(q[x[0]]); if (v) N.push(x[1] + ' ' + won0(v)); });
    if (b3M(q.eLtg)) {
      var ld = q.eLtgD || '', y = ld ? fullYears(ld, I.saleDate) + (addY(ld, fullYears(ld, I.saleDate)) < I.saleDate ? 0.5 : 0) : -1;
      if (ld && (I.saleDate <= addY(ld, 3))) I._ltgCredit = b3M(q.eLtg); else if (ld && I.saleDate <= addY(ld, 6)) I._ltgCredit = Math.floor(b3M(q.eLtg) * 60 / 100); else { add += b3M(q.eLtg); L.push('토지초과이득세 ' + won0(b3M(q.eLtg)) + '(결정일부터 6년 지남 → 필요경비)'); }
      if (I._ltgCredit) F.push('토지초과이득세 ' + won0(b3M(q.eLtg)) + ' : 결정일 ' + ld + ' → 양도일 ' + (I.saleDate <= addY(ld, 3) ? '3년 안 = 전액' : '3~6년 = 60%') + ' 세액공제 ' + won0(I._ltgCredit) + '(책 678~679 · 옛 소득세법 §97 · 토초세법 폐지 1998.12.28. — 옛 원문 미대조 [확인 필요])');
    }
    if (add) {
      var C = I.cost, three = C && (!C.mode || C.mode === 'real' || C.mode === 'conv') && (b3M(C.capex) || b3M(C.sellCost) || b3M(C.acqExp) || C.mode === 'conv');
      if (three) I.cost = Object.assign({}, C, { capex: b3M(C.capex) + add }); else I.exp = b3M(I.exp) + add;
      F.push('필요경비 세부 더함 ' + won0(add) + ' : ' + L.join(', ') + (three ? ' → 자본적지출 칸에 합산(cost)' : ' → 필요경비 칸에 합산') + '(소득세법 §97①2·3호 · 시행령 §163③⑤)');
      if (C && (C.mode === 'trade' || C.mode === 'appr' || C.mode === 'std')) CK.push('매매사례·감정·기준시가 방식 = 필요경비는 개산공제만(§97②2호) — 세부 경비는 빼야 함');
    }
    if (N.length) F.push('필요경비 아님(넣지 않음) : ' + N.join(', ') + '(소득세법 시행령 §163 · 통칙 97-0-3 등)');
  };
  
  YS.hhJudge = function (q, I, F, CK) {
    var sp = q.factDiv ? 'yes' : (q.spouse || 'yes'), age = +q.age || 0, ok, why;
    if (sp === 'yes') { ok = true; why = '배우자 있음(주소 따로여도 같은 1세대)'; }
    else if (age >= 30) { ok = true; why = '배우자 없음 · 30세 이상(시행령 §152의3 1호)'; }
    else if (sp === 'dead' || sp === 'divorced') { ok = true; why = '배우자 ' + (sp === 'dead' ? '사망' : '이혼') + '(§152의3 2호)'; }
    else if (q.income40 && (!q.minor || q.minorExc)) { ok = true; why = '소득 기준 중위소득 40% 이상 + 독립생계(§152의3 3호)'; }
    else { ok = false; why = '배우자 없음 · 30세 미만 · 소득 요건 없음' + (q.minor && !q.minorExc ? ' · 미성년자' : ''); }
    F.push((ok ? '✓ ' : '✗ ') + '1세대 판정(소득세법 §88 6호 · 시행령 §152의3) : ' + why + (ok ? '' : ' → 1세대 아님 — 1세대1주택 비과세·장기보유특별공제 표2 안 됨(부모 세대원으로 봄)'));
    if (!ok) I._noNT = true;
    if (q.factDiv) CK.push('법률상 이혼 뒤 생계 같이 = 배우자로 봄(§88 6호 괄호 · 2019.2.12. 이후)');
    if (q.dgUnits) F.push('다가구주택 : ' + (q.dgSplit ? '구획별로 나눠 양도 — 구획마다 1주택(시행령 §155⑮ 본문) → 주택 수 칸에 구획 수' : '하나의 매매단위로 양도 — 전체 1주택(§155⑮ 단서)') + ' · 3개 층 이하·660㎡ 이하·19세대 이하(건축법 시행령 별표1) 넘으면 공동주택 [확인 필요]');
    CK.push('1세대 : 같은 주소·생계 직계존비속(배우자 포함)·형제자매 · 취학·질병·근무·사업 일시 퇴거 포함 — 세대 분리는 주민등록이 아니라 실질(생계)로 판정');
  };
  
  YS.ssJudge = function (q, I, F, CK, DU) {
    var mo = function (a, b) { if (!a || !b || b < a) return 0; var n = 0; while (addMonth(a, n + 1) <= addD(b, 1)) n++; return addMonth(a, n) < addD(b, 1) ? n + 1 : n; };
    var L = [], ok = true, st = function (t, k, w) { L.push(t + (k ? ' ○' : ' ×') + (w ? '(' + w + ')' : '')); ok = ok && !!k; };
    var pm = mo(q.pStart, q.pEnd), nm = mo(q.nStart, q.nEnd), cr = +q.conv || 0;
    var cv = function (dep, rent) { return b3M(dep) + (b3M(rent) && cr > 0 ? Math.floor(b3M(rent) * 12 * 100 / cr) : 0); };
    var mixed = (b3M(q.pRent) || b3M(q.nRent)), base = mixed ? cv(q.pDep, q.pRent) : b3M(q.pDep), nw = mixed ? cv(q.nDep, q.nRent) : b3M(q.nDep), inc = base > 0 ? (nw - base) / base * 100 : 0;
    st('직전 임대차 = 취득 뒤 본인이 맺은 계약(승계 계약 아님)', !q.succ, '§155의3①1호 괄호');
    st('상생 임대차 2021.12.20.~2026.12.31. 계약(계약금 증빙)', !!q.nContract && q.nContract >= '2021-12-20' && q.nContract <= '2026-12-31', '계약일 ' + (q.nContract || '?'));
    st('임대료 증가율 5% 이하', base > 0 && inc <= 5 + 1e-9, (mixed ? '전환율 ' + cr + '% 환산 ' : '보증금 ') + won0(base) + ' → ' + won0(nw) + ' · ' + inc.toFixed(2) + '%' + (mixed && !cr ? ' · 전환율 없음 → 월세 빼고 계산 [확인 필요]' : ''));
    st('직전 임대 1년 6개월 이상', pm >= 18, pm + '개월(월력 · 1개월 미만 = 1개월 §155의3③)');
    st('상생 임대 2년 이상', nm >= 24, nm + '개월');
    var endD = q.nEnd || (q.nStart ? addD(addY(q.nStart, 2), -1) : ''), lim = endD ? (endD <= '2026-12-31' ? '2027-12-31' : b3min(addY(endD, 1), '2029-12-31')) : '';
    st('양도 기한 안 양도', !!lim && I.saleDate <= lim, '기한 ' + (lim || '?') + '(임대기간 끝 + 1년과 2029.12.31. 중 빠른 날 · 2026.12.31. 이전 끝나면 2027.12.31.)');
    F.push((ok ? '✓ ' : '✗ ') + '상생임대주택(시행령 §155의3①) : ' + L.join(', ') + (ok ? ' → 비과세·표2·거주주택 거주요건 면제' : ''));
    if (ok) I.sangsaeng = true; else I.sangsaeng = false;
    CK.push('상생임대 : 특례적용신고서 + 직전·상생 임대차계약서(§155의3⑤) · 임차인 사정 재계약 합산(④)');
  };
  
  YS.sp3Judge = function (q, I, F, CK, DU, X) {
    var T = q.type, L = [], ok = true, sd = I.saleDate, law = '';
    var st = function (t, k, w) { L.push({ t: t, ok: !!k, why: w || '' }); ok = ok && !!k; return !!k; };
    var cnt = Math.max(1, Math.round(+I.count || 1));
    if (T === 'mort') { law = '시행령 §155의2①'; st('가입자 계약일 현재 60세 이상', q.age60); st('계약기간 10년 이상 · 매월·분기 수령', q.y10); st('만기 처분 일시상환 조건', q.lump); st('계약기간 만료 전 양도 아님', !q.early, '③'); if (ok) I._resWaive = true; }
    else if (T === 'mortCare') { law = '시행령 §155의2②'; st('직계존속 장기저당담보주택 + 본인 1주택 합가', !!q.mergeD, '합가일 ' + (q.mergeD || '?')); st('먼저 양도하는 주택', q.firstSale); st('계약기간 만료 전 양도 아님', !q.early); if (ok) { I.temp2 = true; CK.push('장기저당담보주택은 거주기간 제한 없음(§155의2② 후단) · 특례적용신고서 + 대출계약서(④)'); } }
    else if (T === 'daycare') { law = '시행령 §155⑳3호'; st('거주주택 보유 중 거주 2년 이상', q.res2); st('양도일 현재 고유번호 + 장기어린이집 운영', q.dcOpen); if (ok) I.temp2 = true; CK.push('운영기간요건 채우기 전 양도도 특례(㉑) · 뒤에 못 채우면 2개월 안 차액 신고(㉒)'); }
    else if (T === 'dereg') {
      law = '시행령 §155㉓'; var lim = q.deregD ? addY(q.deregD, 5) : '';
      st('2020.7.10. 이전 임대사업자등록 신청 장기임대주택', q.reg0710, '§155⑳ 괄호');
      st('말소 유형 = 의무기간 내 자진말소(1/2 이상 임대) 또는 의무기간 종료 자동말소', q.deregType === 'self' || q.deregType === 'auto' || !q.deregType, '㉓1·2호');
      st('최초 말소일부터 5년 이내 거주주택 양도', !!lim && sd <= lim, lim ? '기한 ' + lim : '말소일 필요');
      st('거주주택 거주 2년 이상', q.res2);
      if (ok) I.temp2 = true;
    }
    else if (T === 'rsv') { law = '시행령 §155⑳ 후단 · §161'; st('거주주택 거주 2년 이상(등록일 뒤 거주)', q.res2); st('직전거주주택 양도일 · 기준시가 3칸', !!q.priorSaleD && b3M(q.stdSale) > b3M(q.stdAcq), ''); if (ok) { I.temp2 = true; X.rsv = q; } }
    else if (T === 'guinong') {
      law = '시행령 §155⑦3호 · ⑩⑪⑫'; var g5 = q.giAcq ? addY(q.giAcq, 5) : '';
      st('귀농주택 취득일부터 5년 이내 일반주택 양도', !!g5 && sd <= g5, g5 ? '기한 ' + g5 : '취득일 필요');
      st('취득 당시 고가주택 아님', q.giHi, '⑩2호'); st('대지 660㎡ 이내', q.gi660, '⑩3호'); st('1,000㎡ 이상 농지 소유자·배우자 농지소재지 취득 · 어업인', q.gi1000, '⑩4호'); st('세대전원 이사·거주', q.giMove, '⑩5호'); st('귀농 뒤 처음 양도하는 일반주택', q.giFirst, '⑪');
      if (ok) I.temp2 = true; if (!q.gi3y) DU.push('⚠ 귀농 사후관리(§155⑫) : 귀농일부터 3년 영농·거주 안 하면 그 사유 발생 달 말일부터 2개월 안 「특례 안 받았으면 낼 세액 − 낸 세액」 신고·납부 (지금 = 지킴으로 표시 안 함 → 확인)');
    }
    else if (T === 'undiv') {
      law = '시행령 §155⑲ · ③'; var my = +q.undivPct || 0, mx = +q.maxPct || 0;
      st('협의분할 미등기 → 법정상속분 ' + my + '%로 소유 판정 — 최대 지분자 아님', my > 0 && my < mx, '최대 지분 ' + mx + '%');
      if (ok) { I.temp2 = true; if (cnt > 2) I.count = cnt - 1; }
      CK.push('양도 뒤 제척기간 안 협의분할 등기로 특례 깨지면 등기일 달 말일부터 2개월 안 추가 납부(§155⑲ 단서)');
    }
    else if (/^ri/.test(T)) {
      var nn = T.slice(2), base = q.base || 'r3', RS = null;
      law = '시행령 §156의2' + ({ 6: '⑥', 7: '⑦', 8: '⑧', 9: '⑨', 10: '⑩', 11: '⑪' }[nn] || '');
      if (nn === '6') { st('피상속인 상속개시 당시 주택·분양권 없음(입주권만)', q.decNo); st('일반주택 = 상속개시 당시 보유(2년 안 피상속인 증여 아님)', q.genOld); if (ok) { I.temp2 = true; if (cnt > 2) I.count = 2; } }
      else if (nn === '8' || nn === '9') {
        var dd = nn === '8' ? q.mergeD : q.marryD, lim10 = dd ? addY(dd, 10) : '';
        if (nn === '8') st('60세 이상 직계존속(한 사람 60세 미만 포함) 동거봉양 합가', q.parent60);
        st((nn === '8' ? '합가일' : '혼인일') + '부터 10년 이내 먼저 양도하는 주택', !!lim10 && sd <= lim10 && q.firstSale !== false, lim10 ? '기한 ' + lim10 : '날짜 필요');
        if (q.mix4) st('1주택 + 입주권 세대 주택 요건(' + (nn === '8' ? '⑧4호' : '⑨3호') + ')', q.cond4, '최초 입주권 = 사업시행인가 뒤 취득 1년 거주 · 승계 입주권·분양권 = 그 취득 전부터 소유');
        if (ok) { I.temp2 = true; I.count = 2; }
      } else {
        if (nn === '7' || nn === '10' || nn === '11') { if (nn === '7' && base !== 'r5') st('일반주택 = 상속개시 당시 보유(⑦ 후단)', q.genOld); RS = RD.special({ type: base, oldAcq: q.oldAcq || I.acqDate, rAcq: q.rAcq, doneDate: q.doneDate, moveDate: q.moveDate, stay1y: q.stay1y, implDate: q.implDate, altAcq: q.altAcq, altRes: q.altRes, origOne: q.origOne }, sd);
          RS.steps.forEach(function (s) { L.push(s); if (s.ok === false) ok = false; }); ok = ok && RS.ok; }
        if (ok) { I.temp2 = true; I.count = 2; if (RS && RS.free) I._ntFree = true; }
      }
      if (ok) CK.push('조합원입주권 소유자 1세대1주택 특례적용신고서(§156의2⑫) · ④⑤ 사후 요건 못 지키면 2개월 안 신고(⑬)');
    } else return null;
    var S = { type: T, law: law, ok: ok, steps: L };
    F.push((ok ? '✓ ' : '✗ ') + law + ' 특례 ' + (ok ? '충족' : '미충족') + ' — ' + L.map(function (s) { return s.t + (s.why ? '(' + s.why + ')' : '') + (s.ok ? ' ○' : s.ok === false ? ' ×' : ''); }).join(', '));
    return S;
  };
  
  YS.rsvPost = function (o, I, q, F) {
    var r = o.res; if (!r || r.loss) return;
    var oa = calc0(Object.assign({}, I, { temp2: false, _noNT: true, count: Math.max(2, +I.count || 2) })); if (oa.err) return;
    var ra = oa.res, sa = b3M(q.stdAcq), sp = b3M(q.stdPrior), ss = b3M(q.stdSale), rt = Math.max(0, Math.min(1, (sp - sa) / (ss - sa)));
    var full1 = ra.income || 0, inc1 = Math.min(full1, Math.floor(full1 * rt + 1e-7)), inc2 = 0, W = r.whole || I.sale, HP = hiAt(I.saleDate);
    if (W > HP && r.gain > 0) { var full2 = r.gain - Math.floor(r.gain * ((r.lt && r.lt.pct) || 0) / 100); inc2 = Math.min(full2, mulDiv(mulDiv(full2, ss - sp, ss - sa), W - HP, W)); }
    var TB = tableFor(I.saleDate), inc = inc1 + inc2, ded = Math.min(R.basicDed, inc), base = inc - ded, c = { add: 0 }, t = taxOf(base, c, TB.t);
    Object.assign(r, { exempt: inc <= 0, rsv: { ratio: rt, inc1: inc1, inc2: inc2 }, income: inc, ded: ded, base: base, nat: t.nat, loc: t.loc, rate: { n: '기본세율(직전거주주택보유주택 과세분)', k: 'b', pct: t.pct, dedAmt: t.ded, pick: true }, cands: [{ n: '기본세율', k: 'b', nat: t.nat, pick: true }] });
    r.efile = I.efile ? Math.min(R.efile, r.nat) : 0; r.natPay = r.nat - r.efile; r.total = r.natPay + r.loc; r.total10 = null;
    F.push('직전거주주택보유주택(시행령 §161①) : 양도소득금액(표1) ' + won0(full1) + ' × (직전거주주택 양도 당시 기준시가 ' + won0(sp) + ' − 취득 당시 ' + won0(sa) + ') ÷ (양도 당시 ' + won0(ss) + ' − 취득 당시) = ' + won0(inc1) + (inc2 ? ' + 고가주택 직전 양도 뒤 분(표2 · §161②2호) ' + won0(inc2) : '') + ' → 과세표준 ' + won0(base) + ' · 직전 양도일 뒤 분 = 1세대1주택 비과세');
  };
  
  YS.lossCut = function (q, income) {
    var L = b3M(q.loss), so = b3M(q.sameOthers), dfo = b3M(q.diffOthers); if (!(L > 0) || !(income > 0) || q.fromExempt) return 0;
    if (q.thisSame) { var tot = income + so, c1 = Math.min(L, tot); return mulDiv(c1, income, tot); }
    var rem = Math.max(0, L - so), tot2 = income + dfo; return mulDiv(Math.min(rem, tot2), income, tot2);
  };
  
  YS.dueShift = function (d, hol) { var H = ',' + (hol || '').replace(/\s/g, '') + ','; for (var i = 0; i < 15; i++) { var w = new Date(d + 'T00:00:00Z').getUTCDay(); if (w === 0 || w === 6 || d.slice(5) === '05-01' || H.indexOf(',' + d + ',') >= 0) d = addD(d, 1); else break; } return d; };
  YS.fdCalc = function (q, I, r, F, CK, DU) {
    var sd = I.saleDate, y = +sd.slice(0, 4), m = +sd.slice(5, 7), stk = I.kind === 'stock', hol = q.holidays || '', o = {}, bd;
    if (q.type === 'burden') { bd = monthEndPlus(y, m, 3); o.why = '부담부증여 채무분 — 양도일 달 말일부터 3개월(§105①3호)'; }
    else if (q.type === 'permit' && q.permitD) { bd = monthEndPlus(+q.permitD.slice(0, 4), +q.permitD.slice(5, 7), 2); o.why = '토지거래허가 전 대금청산 — 허가일(해제일) 달 말일부터 2개월(§105①1호 단서)'; }
    else if (stk) { var em = sd >= '2018-01-01' ? (m <= 6 ? 6 : 12) : Math.ceil(m / 3) * 3; bd = monthEndPlus(y, em, 2); o.why = '주식 — 양도일 반기 말일부터 2개월(§105①2호)'; }
    else if (I.kind === 'deriv') { bd = ''; o.why = '파생상품 — 예정신고 없음, 확정신고만(§105① 괄호)'; }
    else { bd = monthEndPlus(y, m, 2); o.why = '양도일 달 말일부터 2개월(§105①1호)'; }
    if (q.type === 'death' && q.deathD) { bd = monthEndPlus(+q.deathD.slice(0, 4), +q.deathD.slice(5, 7), 6); o.why = '예정신고 전 사망 — 상속인 상속개시일 달 말일부터 6개월(§105 · §74 준용 · 책 848 [확인 필요])'; }
    o.pre = bd ? YS.dueShift(bd, hol) : '';
    var fy = q.type === 'permit' && q.permitD ? +q.permitD.slice(0, 4) : y;
    o.fin = YS.dueShift((fy + 1) + '-05-31', hol);
    o.locPre = bd ? YS.dueShift(addMonth(bd, 2), hol) : '';
    o.locFin = YS.dueShift(addMonth((fy + 1) + '-05-31', 2), hol);
    o.finNeed = (+q.preCount || 0) >= 2;
    var pb = bd || (fy + 1) + '-05-31'; o.split = r && r.natPay > 10000000 ? { amt: splitPay(r.natPay).later, until: YS.dueShift(monthEndPlus(+pb.slice(0, 4), +pb.slice(5, 7), 2), hol) } : null;
    var bar = q.offshore ? (q.fraud ? 15 : q.noFile ? 10 : 7) : (q.fraud ? 10 : q.noFile ? 7 : 5);
    o.barYears = bar; o.barEnd = addD(addY(addD(o.fin, 1), bar), -1); o.claimEnd = addY(o.fin, 5);
    F.push('신고·납부 기한 : 예정 ' + (o.pre || '없음') + '(' + o.why + ') · 확정 ' + o.fin + '(다음 해 5.1.~5.31. §110①)' + (o.finNeed ? ' — 누진세율 자산 예정신고 2회 이상 → 확정신고 해야 함(§110④ 단서)' : ' — 예정신고 했으면 확정신고 안 해도 됨(§110④)') + ' · 토·일·공휴일·노동절이면 다음 날(국기법 §5①)');
    F.push('지방소득세(양도소득분) 신고 : 예정 ' + (o.locPre || '없음') + ' · 확정 ' + o.locFin + '(국세 신고기한 + 2개월 · 지방세법 §103의5① · §103의7①)');
    if (o.split) F.push('분할납부 : 납부할 세액 1천만원 초과 → ' + won0(o.split.amt) + '까지 납부기한 지난 뒤 2개월 안(' + o.split.until + ' · 소득세법 §112 · 시행령 §175) · 물납 없음(옛 §113 삭제)');
    F.push('부과제척기간 ' + bar + '년(국기법 §26의2 ' + (q.fraud ? '②2호 부정' : q.noFile ? '②1호 무신고' : '①') + (q.offshore ? ' · 역외' : '') + ') → ' + o.barEnd + '까지(확정신고기한 다음 날부터 · 국기령 §12의3①1호 · 예정신고기한은 기산 안 함) · 경정청구 = 법정신고기한 지난 뒤 5년(' + o.claimEnd + ' · §45의2①) · 후발사유 = 안 날부터 3개월(②)');
    CK.push('공휴일·대체공휴일은 fd.holidays 에 넣은 날만 이월(토·일·5.1. 노동절은 자동)');
    return o;
  };
  
  YS.foreignCalc = function (I0) {
    var I = Object.assign({}, I0), q = Object.assign({ res5: true, ftcMode: 'credit', type: 're' }, I.fx || {}), F = [], CK = [], DU = [], D = [], X = {};
    var done = function (o) { YS.b3Post(o, I, F, CK, DU, D, X); Object.keys(X).forEach(function (k) { if (o[k] === undefined) o[k] = X[k]; }); return finish(o, I0, I, CK, DU, D, X); };
    YS.b3Pre(I, F, CK, DU, D, X);
    if (!I.acqDate || !I.saleDate) return { err: ['취득일, 양도일 입력 필요'] };
    if (I.fx && I.fx.res5 == null) D.push('양도일까지 계속 5년 이상 국내 거주(fx.res5)');
    var fxm = function (a, r) { return Math.floor((+a || 0) * (+r || 0) + 1e-7); };
    var sale = +q.fSale > 0 ? fxm(q.fSale, q.rSale) : b3M(I.sale), acq = +q.fAcq > 0 ? fxm(q.fAcq, q.rAcq) : b3M(I.acq), exp = +q.fExp > 0 ? fxm(q.fExp, q.rExp || q.rSale) : b3M(I.exp);
    if (+q.fSale > 0) F.push('외화 환산(시행령 §178의5①) : 양도가액 ' + q.fSale + ' ' + (q.cur || '') + ' × ' + q.rSale + ' = ' + won0(sale) + ' · 취득가액 ' + (q.fAcq || 0) + ' × ' + (q.rAcq || 0) + ' = ' + won0(acq) + (+q.fExp > 0 ? ' · 경비 ' + q.fExp + ' × ' + (q.rExp || q.rSale) + ' = ' + won0(exp) : '') + ' — 받은 날·지출한 날 기준환율·재정환율(장기할부 = §162①3호 날)');
    var ftc = b3M(q.ftc), expA = q.ftcMode === 'expense' ? ftc : 0, loan = b3M(q.loanFx);
    if (sale <= 0) return { err: ['양도가액(외화·환율 또는 원) 입력 필요'] };
    I.sale = sale; I.acq = acq; I.exp = exp + expA;
    var r = { label: '국외자산', acq: acq, acqDate: I.acqDate, exp: exp + expA, sale: sale, holdY: fullYears(I.acqDate, I.saleDate), hold: span(I.acqDate, I.saleDate), table: tableFor(I.saleDate).y };
    r.gain = sale - acq - exp - expA - loan; r.taxGain = r.gain; r.lt = { t: 0, pct: 0, amt: 0, why: '국외자산 — 장기보유특별공제 없음(소득세법 §118의8 단서)' };
    if (loan) F.push('외화차입금 환차익 ' + won0(loan) + ' 양도소득에서 뺌(§118의2 단서)');
    if (expA) F.push('외국납부세액 필요경비 산입 ' + won0(ftc) + '(§118의6①2호)');
    if (!q.res5) { Object.assign(r, { notTax: true, income: 0, ded: 0, base: 0, cands: [], nat: 0, efile: 0, natPay: 0, loc: 0, total: 0, total10: 0, exempt: true }); F.push('국외자산 과세 대상 아님 — 양도일까지 계속 5년 이상 국내 주소·거소 아님(§118의2 괄호)'); return done({ I: I, res: r, flags: F, foreign: { taxable: false } }); }
    if (r.gain <= 0) { Object.assign(r, { loss: true, income: 0, ded: 0, base: 0, cands: [], nat: 0, efile: 0, natPay: 0, loc: 0, total: 0 }); F.push('국외자산 양도차손 — 국내자산 소득과 통산 안 함(국외자산끼리만 · §118의8 → §102 준용)'); return done({ I: I, res: r, flags: F, foreign: {} }); }
    r.income = r.gain; r.ded = Math.min(Math.max(0, R.basicDed - b3M(q.dedUsed)), r.income); r.base = r.income - r.ded;
    var TB = tableFor(I.saleDate), c = [{ n: '국외자산 기본세율(§118의5① · §55①)', add: 0, k: 'b' }];
    if (q.desig) c.push({ n: '지정지역 비사업용 토지(§118의5② → §104④ +10%p)', add: 10, k: 'nb' });
    var best = null; c.forEach(function (x) { var t = taxOf(r.base, x, TB.t); x.nat = t.nat; x.loc = t.loc; x.pct = t.pct; x.dedAmt = t.ded; if (!best || x.nat > best.nat) best = x; }); best.pick = true; r.cands = c; r.rate = best; r.nat = best.nat; r.loc = best.loc;
    var cred = 0;
    if (ftc && q.ftcMode !== 'expense') { var C = b3M(q.allFor) || r.income, lim = mulDiv(r.nat, r.income, C); cred = Math.min(ftc, lim); F.push('외국납부세액공제(§118의6①1호) = MIN(외국 납부세액 ' + won0(ftc) + ', 한도 산출세액 ' + won0(r.nat) + ' × 이 자산 소득금액 ÷ 국외자산 소득금액 합계 ' + won0(C) + ' = ' + won0(lim) + ') = ' + won0(cred) + ' · 신청서 = 신고기한 안(시행령 §178의7②)'); if (b3M(q.allFor) > r.income) CK.push('국외자산 여러 건 : 한도 A = 국외자산 전체 산출세액 — 이 계산은 이 자산 산출세액으로 봄 [확인 필요]'); }
    r.ftc = cred; r.efile = I.efile ? Math.min(R.efile, Math.max(0, r.nat - cred)) : 0; r.natPay = r.nat - cred - r.efile; r.total = r.natPay + r.loc;
    F.push('기본공제 250만원 = 국외자산 따로(§118의7①) · 감면소득 외 먼저(②) · 세율 = 기본세율만(보유기간 단기세율·미등기 70% 없음)');
    F.push('예정·확정 신고, 분할납부, 부당행위계산, 환산가액 가산세 = 국내 규정 준용(§118의8) · 지방소득세 = 산출세액의 10%(외국납부세액공제 지방세 반영 미대조 [확인 필요])');
    CK.push('국외 시가 : 실지거래가액 확인 안 되면 외국정부 평가가액 → 전후 6개월 실거래 → 감정 → 보상가액 → 상증법 준용(시행령 §178의3) · 국외주식은 §94①3호다(주식 탭 · 국외주식)');
    return done({ I: I, res: r, flags: F, foreign: { sale: sale, acq: acq, exp: exp, ftc: cred } });
  };
  
  var EXR = { T: [[300000000, 20, 0], [Infinity, 25, 15000000]], fSme: 10, fOther: 20, foreignFrom: '2027-01-01', pen: 2, rate: 31, years: 5, study: 10, resid: 5 };
  YS.exitCalc = function (I0) {
    var I = Object.assign({}, I0), q = Object.assign({}, I.ex || {}), F = [], CK = [], DU = [], D = [], X = {}, date = I.saleDate || '';
    var done = function (o) { YS.b3Post(o, I, F, CK, DU, D, X); Object.keys(X).forEach(function (k) { if (o[k] === undefined) o[k] = X[k]; }); return finish(o, I0, I, CK, DU, D, X); };
    if (!date) return { err: ['출국일(양도일 칸) 입력 필요'] };
    var withF = date >= EXR.foreignFrom, items = q.items || [1, 2, 3].map(function (i) { return b3M(q['v' + i]) > 0 ? { name: q['n' + i] || ('주식 ' + i), value: b3M(q['v' + i]), acq: b3M(q['a' + i]), exp: b3M(q['e' + i]), actual: b3has(q['act' + i]) && b3M(q['act' + i]) > 0 ? b3M(q['act' + i]) : null, foreign: !!q['f' + i], sme: !!q['s' + i] } : null; }).filter(Boolean);
    if (!items.length) return { err: ['국외전출 주식 출국일 시가 입력 필요(ex.v1)'] };
    var L = items.map(function (x) { var g = b3M(x.value) - b3M(x.acq) - b3M(x.exp); return { name: x.name, value: b3M(x.value), acq: b3M(x.acq), exp: b3M(x.exp), gain: g, foreign: !!x.foreign, sme: !!x.sme, actual: x.actual == null || x.actual === '' ? null : b3M(x.actual), out: !!x.foreign && !withF }; });
    var inc = L.filter(function (x) { return !x.out; }), Dm = inc.filter(function (x) { return !x.foreign; }), Fm = inc.filter(function (x) { return x.foreign; }), sum = function (A, k) { return A.reduce(function (s, x) { return s + x[k]; }, 0); };
    var req = (+q.res10 || 0) >= EXR.resid && !!q.major, r = { label: '국외전출 주식등', sale: sum(inc, 'value'), acq: sum(inc, 'acq'), exp: sum(inc, 'exp'), acqDate: '', table: '' };
    r.gain = sum(inc, 'gain'); r.taxGain = r.gain; r.lt = { t: 0, pct: 0, amt: 0, why: '국외전출세 — 장기보유특별공제 없음' }; r.hold = { y: 0, m: 0 }; r.holdY = 0; I.sale = r.sale; I.acq = r.acq; I.exp = r.exp;
    if (!req) r.notTax = '국외전출자 요건 미충족(§118의9①) — 낼 세액 없음';
    F.push((req ? '✓ ' : '✗ ') + '국외전출자 요건(§118의9①) : 출국일 10년 전부터 국내 주소·거소 ' + (+q.res10 || 0) + '년(5년 이상) · 직전 연도 말 대주주 ' + (q.major ? '○' : '×'));
    if (L.some(function (x) { return x.out; })) F.push('국외주식 : 2027.1.1. 이후 출국분부터 포함(법률 제21221호 부칙) — 이번 계산에서 뺌');
    if (!req || r.gain <= 0) { Object.assign(r, { exempt: !req, loss: req && r.gain <= 0, income: 0, ded: 0, base: 0, cands: [], nat: 0, efile: 0, natPay: 0, loc: 0, total: 0, total10: 0 }); return done({ I: I, res: r, flags: F, exit: { applies: req, items: L } }); }
    var income = Math.max(0, r.gain), incD = Math.max(0, sum(Dm, 'gain')), incF = Math.max(0, sum(Fm, 'gain')), tot = incD + incF, shD = tot > 0 ? income * incD / tot : 0, shF = income - shD;
    var ded = Math.min(R.basicDed, income), dD = Math.min(ded, shD), bD = Math.floor(shD - dD + 1e-7), bF = Math.floor(shF - (ded - dD) + 1e-7);
    var tD = taxOf(bD, { add: 0 }, EXR.T), tF = 0;
    if (bF > 0) { var sF = sum(Fm.filter(function (x) { return x.gain > 0; }), 'gain'); Fm.forEach(function (x) { if (x.gain > 0) tF += bF * x.gain / sF * (x.sme ? EXR.fSme : EXR.fOther) / 100; }); }
    var nat = tD.nat + Math.floor(tF + 1e-7), rateD = tD.pct;
    var adj = 0; inc.forEach(function (x) { if (x.actual != null && x.actual < x.value) adj += (x.value - x.actual) * (x.foreign ? (x.sme ? EXR.fSme : EXR.fOther) : rateD) / 100; }); adj = Math.min(Math.floor(adj + 1e-7), nat);
    var cap = nat - adj, fx = 0;
    if (b3M(q.ftc) > 0 && !b3M(q.nrWh) && !q.ftcBlock) { var num = 0, den = 0; inc.forEach(function (x) { var act = x.actual != null ? x.actual : x.value; num += Math.min(x.value, act) - x.acq - x.exp; den += act - x.acq - x.exp; }); fx = den > 0 ? Math.floor(b3M(q.ftc) * Math.max(0, num) / den + 1e-7) : 0; }
    var fc = Math.min(fx, cap), nc = Math.min(b3M(q.nrWh), cap), pen = Math.floor(b3M(q.face) * EXR.pen / 100 + 1e-7);
    Object.assign(r, { income: income, ded: ded, base: income - ded, baseD: bD, baseF: bF, nat: nat, adjust: adj, ftc: fc, nrCredit: nc, penExit: pen, cands: [{ n: '국외전출세(§118의11) — 3억원 이하 20%, 초과 6천만원 + 25%', k: 'x', nat: nat, pick: true }] });
    r.rate = r.cands[0]; r.rate.pct = rateD; r.efile = 0;
    r.natPay = Math.max(0, nat - adj - fc - nc) + pen; r.loc = Math.floor(r.natPay / 10); r.total = r.natPay + r.loc;
    F.push('과세표준 = 출국일 시가 합계 ' + won0(r.sale) + ' − 필요경비 ' + won0(r.acq + r.exp) + ' − 기본공제 ' + won0(ded) + ' = ' + won0(r.base) + '(§118의10 · 종합·퇴직·다른 양도소득과 따로 ⑤)');
    if (adj) F.push('조정공제(§118의12) = (출국일 시가 − 실제 양도가액) × 세율 = ' + won0(adj) + ' · 실제 양도일부터 2년 안 경정청구(§118의15⑤)');
    if (fc) F.push('외국납부세액공제(§118의13①) = ' + won0(fc) + '(낸 세액 × [MIN(시가, 실제) − 경비] ÷ (실제 − 경비) · 한도 산출 − 조정공제)');
    if (nc) F.push('비거주자 국내원천소득 세액공제(§118의14) ' + won0(nc) + ' — 외납공제와 택일');
    if (pen) F.push('보유현황 미신고·누락 가산세 = 액면가 ' + won0(b3M(q.face)) + ' × 2% = ' + won0(pen) + '(§118의15④ · 산출세액에 더함 · 재전입 환급 때도 환급 안 함 §118의17③)');
    var y = +date.slice(0, 4), m = +date.slice(5, 7), due = YS.dueShift(q.agent ? (y + 1) + '-05-31' : monthEndPlus(y, m, 3), '');
    X.exitDue = due; F.push('신고·납부기한 ' + due + '(' + (q.agent ? '납세관리인 신고 — 다음 해 5월 확정신고 기간' : '출국일 달 말일부터 3개월') + ' · §118의15② · 보유현황·납세관리인 = 출국일 전날까지 ①) · 지방소득세 같은 기한(지방세법 §103의7⑥)');
    if (q.defer) {
      var dueN = monthEndPlus(y, m, 3), yrs = q.study ? EXR.study : EXR.years, endY = addY(date, yrs), lastPay = monthEndPlus(+endY.slice(0, 4), +endY.slice(5, 7), 3);
      var days = q.payD ? Math.max(0, dDiff(dueN, q.payD)) : 0, intr = Math.floor(r.natPay * days * EXR.rate / 1000 / 365 + 1e-7);
      r.deferInt = intr; X.exitDefer = { years: yrs, lastPay: lastPay, days: days, interest: intr };
      F.push('납부유예(§118의16 · 담보 + 납세관리인) : ' + yrs + '년 안 실제 양도 → 양도일 달 말일부터 3개월 안 납부 · 안 팔면 ' + lastPay + '까지 · 이자상당액 = 세액 × ' + days + '일 × 연 1천분의 31 ÷ 365 = ' + won0(intr) + '(시행령 §178의12③ · 국기칙 §19의3 · 신청일 이율)');
    }
    if (q.back) F.push('재전입·거주자 증여·상속(5년 안) : 사유 발생일부터 1년 안 환급·유예 취소 신청(§118의17 · 증여·상속 환급은 환급가산금 없음 ④)');
    CK.push('출국일 시가 : 거래가액 → 없으면 상장 = 기준시가, 비상장 = 전후 3개월 매매사례 → 기준시가(시행령 §178의9) · 대주주 = §167의8①(직전 연도 말)');
    if (L.some(function (x) { return x.foreign; }) && withF) CK.push('국외주식 포함 출국 : 국내·국외 소득 비율로 과세표준 나눔 · 기본공제 국내 몫부터(조문에 나눔 규정 없음 [확인 필요] · 비거주자 엔진과 같음)');
    return done({ I: I, res: r, flags: F, exit: { applies: true, items: L, due: due } });
  };
  
  YS.MAJ = [['2024-01-01', { kospi: [1, 50e8], kosdaq: [2, 50e8], konex: [4, 50e8], unlisted: [4, 10e8] }, '2024.1.1.~(현행 시행령 §157①② · §167의8①2호)'],
    ['2020-04-01', { kospi: [1, 10e8], kosdaq: [2, 10e8], konex: [4, 10e8], unlisted: [4, 10e8] }, '2020.4.1.~2023.12.31.(시행령 §157④ · §167의8 2021.6.1. 판 원문 확인)'],
    ['2018-04-01', { kospi: [1, 15e8], kosdaq: [2, 15e8], konex: [4, 10e8], unlisted: [4, 15e8] }, '2018.4.1.~2020.3.31.(시행령 §157④ · §167의8 2019.6.1. 판 원문 확인)'],
    ['2017-01-01', { kospi: [1, 25e8], kosdaq: [2, 20e8], konex: [4, 10e8], unlisted: [4, 25e8] }, '2017.1.1.~2018.3.31.(시행령 §157④ 2017.6.1. 판 원문 확인 · 2016 이전 양도도 이 줄)']];
  YS.majorAt = function (q, saleDate, DU) {
    var mk = q.market || 'unlisted', row = YS.MAJ[0];
    for (var i = 0; i < YS.MAJ.length; i++) if (!saleDate || saleDate >= YS.MAJ[i][0]) { row = YS.MAJ[i]; break; }
    if (saleDate && saleDate < YS.MAJ[YS.MAJ.length - 1][0]) row = YS.MAJ[YS.MAJ.length - 1];
    var t = (row[1][mk] || row[1].unlisted).slice(), pct = +q.pct || 0, v = +q.value || 0, alt = null;
    if (mk === 'unlisted' && row === YS.MAJ[0]) { if (q.venture) t[1] = 40e8; if (q.unlistedRule === 'book50') { t[1] = 50e8; } }   
    var maj = pct >= t[0] || v >= t[1];
    if (alt && pct < t[0] && v >= t[1] && v < alt && DU) DU.push('⚠ 비상장 대주주 시가총액 기준 : 현행 시행령 §167의8①2호나 10억원 → 대주주 / 책 142 표 50억원 → 대주주 아님 — 기본 = 현행 문언(sec.unlistedRule)');
    var MKN = { kospi: '코스피', kosdaq: '코스닥', konex: '코넥스', unlisted: '비상장' };   
    return { major: maj, why: (MKN[mk] || mk) + ' 기준 지분 ' + t[0] + '% 또는 시가총액 ' + (t[1] / 1e8) + '억원, ' + row[2] + ' — 지분 ' + pct + '%, 시가총액 ' + won0(v) + '(직전 사업연도 말 · 특수관계 합산 = 입력값)' };
  };
  
  YS.secPre = function (I, F, CK, DU, D) {
    var q3 = I.sec3 || {}, q = I.sec = Object.assign({}, I.sec || {}), zero = function (why) { var r = { label: '주식등', sale: b3M(I.sale), acq: b3M(I.acq), exp: b3M(I.exp), acqDate: I.acqDate, gain: b3M(I.sale) - b3M(I.acq) - b3M(I.exp), exempt: true, notTax: why, taxGain: 0, lt: { t: 0, pct: 0, amt: 0, why: '' }, income: 0, ded: 0, base: 0, cands: [], nat: 0, efile: 0, natPay: 0, loc: 0, total: 0, total10: 0 }; F.push(why); return { I: I, res: r, flags: [], sec: { group: '과세 대상 아님' } }; };
    if (I.kind === 'stock' && q3.memberStock) { I.kind = 'other'; q.otherType = 'member'; F.push('주식 보유만으로 시설물 이용권 → 기타자산(소득세법 §94①4호나 괄호 · ② 3호·4호 모두 = 4호)'); }
    if (I.kind === 'stock' && q3.spc) {
      var re = +q3.reRatio || 0, hp = +q3.holderPct || 0, s3 = +q3.sold3y || 0, ra = q3.golf && re >= 80, da = re >= 50 && hp > 50 && s3 >= 50;
      F.push((ra || da ? '✓ ' : '✗ ') + '특정주식·부동산과다법인 판정 : ' + (q3.golf ? '라목 골프장·스키장·휴양시설·부동산업 + 부동산 등 ' + re + '%(80% 이상 · 시행령 §158⑧)' : '다목 부동산 등 ' + re + '%(50% 이상) · 과점주주 ' + hp + '%(50% 초과 §158①) · 3년 안 양도 ' + s3 + '%(50% 이상 ②)') + (ra || da ? ' → 기타자산(§94①4호' + (ra ? '라' : '다') + ' · ② 주식 규정보다 먼저) · 세율 = 기본세율' + (q3.nbOver ? ' + 10%p(비사업용 토지 50% 이상 §104①9호)' : '') + ' · 양도시기 = 50% 이상 양도되는 날(§162①10호)' : ' → 일반 주식'));
      if (ra || da) { I.kind = 'other'; q.otherType = ra ? 'reCorp' : 'special'; if (q3.nbOver) q.nbHeavy = true; CK.push('부동산 등 비율 = 자산총액(장부가 · 토지·건물은 기준시가 큰 값, 무형자산·1년 안 차입·증자 현금 뺌 §158④⑤) 중 부동산 등 + 다른 법인 주식 × 그 법인 비율(§158⑥⑦)'); }
    }
    if (I.kind === 'other' && q3.goodAlone) return zero('영업권만 따로 양도 — 양도소득 아님 · 기타소득(소득세법 §21①7호 · 필요경비 60% 시행령 §87 1의2호 · 이 계산 밖)');
    if (I.kind === 'other' && q3.ichukSep) return zero('이축권 가액을 따로 감정해 신고 — 양도소득 아님 · 기타소득(§94①4호마 단서 · 이 계산 밖)');
    if (I.kind === 'trust' && q3.trustSec) return zero('자본시장법 수익증권·투자신탁 수익권 — 신탁 수익권 양도소득 아님(§94①6호 괄호 · 배당·집합투자 과세)');
    if (I.kind === 'trust' && q3.trustCtl) CK.push('신탁 수익권 양도로 신탁재산 지배·통제 이전 = 신탁재산 자체 양도(§94①6호 단서) → 신탁재산 종류(토지·건물 등) 탭으로 다시 계산');
    if (I.kind === 'stock' && (q3.onMarket || q3.kotc)) {
      var mj = q.market && (q.pct != null || q.value != null) ? YS.majorAt(Object.assign({}, q, { venture: q3.venture, unlistedRule: q3.unlistedRule }), I.saleDate, DU).major : (q.type || 'major') === 'major';
      if (!mj && q3.onMarket && q.market && q.market !== 'unlisted') return zero('대주주 아닌 자가 증권시장에서 양도한 상장주식 — 양도소득세 과세 대상 아님(소득세법 §94①3호가2) · 증권거래세만');
      if (!mj && q3.kotc && (q.sme || q3.mid)) return zero('대주주 아닌 자가 K-OTC 장외매매로 양도한 중소·중견기업 주식 — 과세 대상 아님(§94①3호나 단서)');
      if (mj) F.push('대주주 — 장내·K-OTC 양도도 과세(§94①3호가1)');
    }
    return null;
  };
  
  YS.stockGift = function (so, I, F, CK, DU, D) {
    var q3 = I.sec3 || {}; if (I.kind !== 'stock' || !q3.giftOn) return so;
    var gd = q3.giftD || I.acqDate, w = !!gd && addY(I.saleDate, -1) <= gd;
    if (!w) { F.push('주식 이월과세 대상 아님 — 증여일 ' + gd + '부터 1년 지나 양도(§97의2① 괄호)'); return so; }
    if (gd < '2025-01-01') { F.push('주식 이월과세 대상 아님 — 2024.12.31. 이전 증여받은 주식(§97의2① 주식 괄호 = 2025.1.1. 이후 증여받는 자산부터 · 소득세법 부칙 제20615호 §8 · 원문 확인)'); return so; }
    var IA = Object.assign({}, I, { acq: b3M(q3.giftAcq), acqDate: q3.giftAcqD || I.acqDate, _rateFrom: q3.giftAcqD || I.acqDate, exp: b3M(I.exp) + b3M(q3.giftTax), sec3: Object.assign({}, q3, { giftOn: false }) }), sa = secCalc(IA);
    if (sa.err) return so;
    var nA = (sa.res.nat || 0), nB = (so.res.nat || 0), ap = nA >= nB;
    F.push((ap ? '✓ ' : '✗ ') + '주식 이월과세(§97의2① · 양도일 소급 1년 안 배우자·직계존비속 증여) : 적용 산출세액 ' + won0(nA) + ' / 미적용 ' + won0(nB) + (ap ? ' → 적용 — 취득가액·보유기간 = 증여자 기준(§104②2호), 증여세 상당액 필요경비' : ' → 적용 세액이 적어 미적용(§97의2②3호)'));
    if (ap) { sa.giftStock = { applied: true, A: nA, B: nB }; return sa; }
    so.giftStock = { applied: false, A: nA, B: nB }; return so;
  };
  
  YS.b3Pre = function (I, F, CK, DU, D, X) {
    if (I.tm) { var TM = YS.tmJudge(I.tm, I); X.tm = TM; TM.steps.forEach(function (s) { F.push('취득·양도시기 : ' + s); }); if (TM.acq) I.acqDate = TM.acq; if (TM.sale) I.saleDate = TM.sale; if (TM.deemed) I._deemed = true; }
    if (I.share && +I.share.pct > 0 && +I.share.pct < 100) { var p = +I.share.pct; if (I.kind === 'house' && !(+I.whole > 0)) I.whole = b3M(I.sale); ['sale', 'acq', 'exp'].forEach(function (k) { I[k] = k === 'acq' && b3has(I.share.acqOwn) ? b3M(I.share.acqOwn) : Math.floor(b3M(I[k]) * p / 100); }); if (b3has(I.share.acqOwn)) F.push('공유자 지분 취득가액 = 입력값 ' + won0(b3M(I.share.acqOwn)) + '(따로 산 값 또는 증여재산가액 · 전체 × 지분으로 나누지 않음 · 2026-11-16 공유자 관계)'); F.push('공동소유 지분 ' + p + '% : 양도가액·취득가액·필요경비 = 지분만큼 · 고가주택 12억원 판정 = 주택 전체 양도가액(책 207) · 기본공제는 공유자마다 250만원'); }
    if (I.acq3) YS.acq3Apply(I.acq3, I, F, CK, DU, D);
    if (I.uf) YS.ufApply(I.uf, I, F, CK, DU);
    if (I.gx) YS.gxApply(I.gx, I, F, CK, DU);
    if (I.exp3) YS.exp3Apply(I.exp3, I, F, CK, D);
    if (I.hh && I.hh.on && (I.kind === 'house' || I.kind === 'ipju')) YS.hhJudge(I.hh, I, F, CK);
    if (I.ss && I.ss.on && I.kind === 'house') YS.ssJudge(I.ss, I, F, CK, DU);
    if (I.sp3 && I.sp3.type && I.kind === 'house') { var S3 = YS.sp3Judge(I.sp3, I, F, CK, DU, X); if (S3) X.sp3 = S3; }
    if (I.ntx && I.ntx.type) { var NX = YS.ntxJudge(I.ntx, I); if (NX) { X.ntx = NX; F.push((NX.ok ? '✓ ' : '✗ ') + NX.why); } }
    if (I.kind === 'ipju' && I.rd && I.rd3) {
      var q = I.rd3, d = I.rd = Object.assign({}, I.rd);
      if (q.op && b3M(q.opTotal) > 0 && b3M(q.opPart) > 0) { var tt = b3M(q.opTotal), pp = b3M(q.opPart); I.acq = Math.floor(b3M(I.acq) * pp / tt + 1e-7); I.exp = Math.floor(b3M(I.exp) * pp / tt + 1e-7); d.value = pp; if (b3M(q.opExtra) > 0) { d.cashType = 'pay'; d.cash = b3M(q.opExtra); }
        F.push('1+1 : 이 주택 취득가액 = 종전 취득가액 × 이 주택 권리가액 ' + won0(pp) + ' ÷ 종전 권리가액 합계 ' + won0(tt) + ' = ' + won0(I.acq) + (b3M(q.opExtra) ? ' + 추가분담금 ' + won0(b3M(q.opExtra)) + '(청산금납부분 · 장특 = 인가일부터)' : '') + ' · 기존건물분 장특 = 종전 취득일부터(기획재정부재산-627 2023.05.02. · 서면법규재산2021-1176)'); CK.push('1+1 어느 주택이 평가액 상계분(B)·추가분담금분(C)인지 = 조합원공급계약서 기재(서면법규재산2021-1176) · 단기세율 보유기간 = 둘 다 종전 취득일(저자 의견) [확인 필요]'); }
      if (q.opSucc && b3M(q.opSuccAcq) > 0 && +q.opSuccPct > 0) { I.acq = Math.floor(b3M(q.opSuccAcq) * (+q.opSuccPct) / 100 + 1e-7); F.push('승계조합원 1+1 : 취득가액 = (입주권 취득금액 + 이후 분양금) ' + won0(b3M(q.opSuccAcq)) + ' × 이 주택 분양가 비율 ' + q.opSuccPct + '% = ' + won0(I.acq) + '(사전법규재산2024-36 2025.04.03.)'); }
      if (q.prevShop === 'done') DU.push('⚠ 종전 상가·나대지 신축 세율 보유기간 : 기본 = 종전 취득일 / 저자 의견 = 준공일 기산(예규 없음 · 책 c3a [18]~[20]) — 단기세율 결론이 갈리면 확인');
      if (q.mergeSell === 'care') DU.push('⚠ 동거봉양 합가 전 보유 입주권 먼저 양도 : 재산-1204(2009.06.17.) 불가 / 서면4팀-2582(2005.12.22.) · 국심2006서3136(2006.12.04.) 인정 — 기본 = 국세청 최근(불가)');
      if (q.mergeSell === 'marry') DU.push('⚠ 혼인 전 보유 입주권 먼저 양도 : 서면4팀-1387(2007.04.30.) 불가 / 조심2010서1322(2010.12.20.) §155⑤ 인정 — 기본 = 국세청(불가)');
      if (q.two) X.two = q;
    }
  };
  
  YS.b3Post = function (o, I, F, CK, DU, D, X) {
    var r = o.res; if (!r) return;
    if (X.ntx && X.ntx.ok) { Object.assign(r, { exempt: true, ntx: X.ntx.why, taxGain: 0, lt: { t: 0, pct: 0, amt: 0, why: '' }, income: 0, ded: 0, base: 0, cands: [], nat: 0, efile: 0, natPay: 0, loc: 0, total: 0, total10: 0, red: 0, nong: 0 }); delete o.multi; delete o.landX; delete o.mixed; }
    if (X.rsv && !(X.ntx && X.ntx.ok)) YS.rsvPost(o, I, X.rsv, F);
    if (X.two) {
      var q = X.two, ts = b3M(q.twoSel), tt = b3M(q.twoTotal);
      if (ts > 0 && tt > ts) {
        var pS = ts / tt, sc = function (J, f) { J = Object.assign({}, J); J.rd = Object.assign({}, J.rd); ['sale', 'acq', 'exp'].forEach(function (k) { J[k] = Math.floor(b3M(J[k]) * f + 1e-7); }); ['value', 'cash', 'rexp'].forEach(function (k) { if (J.rd[k]) J.rd[k] = Math.floor(b3M(J.rd[k]) * f + 1e-7); }); return J; };
        var JA = sc(I, pS); JA.rd.hiBase = b3M(I.rd.hiBase) || b3M(I.sale); var oA = calc0(JA), oB = calc0(Object.assign(sc(I, 1 - pS), { _rdNoEx: true }));
        if (!oA.err && !oB.err) {
          var rA = oA.res, rB = oB.res, inc = (rA.income || 0) + (rB.income || 0), ded = Math.min(R.basicDed, inc), base = inc - ded, TB = tableFor(I.saleDate), c = rB.rate || { add: 0, n: '기본세율', k: 'b' }, t = taxOf(base, c, TB.t);
          Object.assign(r, { two: { pct: pS, exemptPart: rA.income || 0, taxPart: rB.income || 0 }, exempt: inc <= 0, income: inc, ded: ded, base: base, nat: t.nat, loc: t.loc, rate: Object.assign({}, c, { nat: t.nat, pct: t.pct, pick: true }) });
          r.efile = I.efile ? Math.min(R.efile, r.nat) : 0; r.natPay = r.nat - r.efile; r.total = r.natPay + r.loc; r.total10 = null;
          F.push('2주택 → 1입주권 : 비과세 고른 종전주택 몫 ' + (pS * 100).toFixed(2) + '%(평가액 ' + won0(ts) + ' ÷ ' + won0(tt) + ') 소득 ' + won0(rA.income || 0) + '(12억원 판정 = 전체 양도가액) + 나머지 주택 몫 과세 ' + won0(rB.income || 0) + ' → 과세표준 ' + won0(base) + '(서면법령해석재산2015-1770 2016.01.22. · 조심2023인9292)');
          DU.push('⚠ 2주택 → 1입주권 주택별 양도차익 안분 : 기본 = 종전주택 평가액 비율(책에 방법 없음) [확인 필요]');
        }
      } else CK.push('2주택 → 1입주권 : 고른 주택 평가액 · 2채 평가액 합계 필요(rd3.twoSel · twoTotal)');
    }
    if (I._ltgCredit && r.natPay > 0) { var lc = Math.min(I._ltgCredit, r.natPay); r.ltgCredit = lc; r.natPay -= lc; r.total = r.natPay + r.loc; r.total10 = null; }
    if (I.nrWh && I.nrWh.on) {
      var pay = b3M(I.nrWh.pay) || b3M(I.sale), w1 = Math.floor(pay / 10), w2 = I.nrWh.known && r.gain > 0 ? Math.floor(r.gain / 5) : Infinity, wh = Math.min(w1, w2);
      o.nrWh = { pay: pay, wh: wh, loc: Math.floor(wh / 10) };
      F.push('비거주자 원천징수(양수자 · 소득세법 §156①5호) = ' + (w2 < Infinity ? 'MIN(지급금액 10% ' + won0(w1) + ', 양도차익 20% ' + won0(w2) + ')' : '지급금액 10%') + ' = ' + won0(wh) + ' + 지방소득세 ' + won0(o.nrWh.loc) + ' · 양도자 신고 때 기납부세액으로 뺌 · 비과세·과세미달 증명 시 원천징수 안 함(⑮)');
    }
    if (I.fd && I.fd.on) o.filing = YS.fdCalc(I.fd, I, r, F, CK, DU);
    if (I.dt && I.dt.on && !(X.ntx && X.ntx.ok)) {
      var q2 = I.dt, gd = q2.giftD || I.acqDate, yrs = gd >= '2023-01-01' ? 10 : 5, within = addY(I.saleDate, -yrs) <= gd;
      var JD = Object.assign({}, I, { acq: b3M(q2.donorAcq), acqDate: q2.donorAcqD || I.acqDate, exp: (q2.donorExp != null && q2.donorExp !== '') ? b3M(q2.donorExp) : b3M(I.exp),    gift: { on: false }, dt: null, _nbHist: undefined, others: b3M(q2.donorOther) ? [{ name: '증여자 다른 양도', income: b3M(q2.donorOther), k: 'b', saleDate: I.saleDate }] : [] });
      
      if (JD.kind === 'nonbiz' || JD._nbArea) { var NHd = YS.nbHist(JD); if (NHd) JD._nbHist = NHd; }
      var od = calc0(JD);
      if (!od.err) {
        var donorTax = od.multi ? (od.multi.nat ? mulDiv(od.multi.nat, od.res.income || 0, (od.res.income || 0) + b3M(q2.donorOther)) : 0) : (od.res.nat || 0) - (od.res.red || 0);
        var doneeTax = (r.nat || 0) - (r.red || 0), sumT = b3M(q2.giftTax) + doneeTax, unfair = within && !q2.real && donorTax > sumT;
        o.detour = { within: within, years: yrs, donorBase: od.multi ? od.multi.sumBase : od.res.base, donorTax: donorTax, giftTax: b3M(q2.giftTax), doneeTax: doneeTax, unfair: unfair };
        F.push((unfair ? '✓ ' : '✗ ') + '증여 후 우회양도(소득세법 §101②) : 증여일 ' + gd + ' + ' + yrs + '년 ' + (within ? '안' : '지남') + ' · 증여자 직접 양도 세액 ' + won0(donorTax) + (od.multi ? '(다른 양도소득과 합산 세액을 소득금액 비율로 나눔)' : '') + ' vs 수증자 증여세 ' + won0(b3M(q2.giftTax)) + ' + 양도세 ' + won0(doneeTax) + ' = ' + won0(sumT) + (q2.real ? ' · 수증자 실질 귀속(② 단서) — 적용 안 함' : '') + (unfair ? ' → 증여자가 양도한 것으로 봄 · 수증자 증여세 부과 안 함(③) · 증여자·수증자 연대납세(국기법 §25)' : ' → 수증자 양도'));
        if (unfair) { o.detour.donee = r; o.res = od.res; o.res.detour = true; }
        if (gd < '2023-01-01') DU.push('⚠ 우회양도 기간 : 현행 §101② 10년 — 2022.12.31. 이전 증여분 5년(부칙) 으로 계산 [확인 필요]');
      }
    }
  };
  YS.b3Defaults = function (I0) {
    var D = [];
    if (I0.fx && I0.fx.ftc && !I0.fx.ftcMode) D.push('외국납부세액 = 세액공제 방법(fx.ftcMode credit)');
    if (I0.fx && I0.fx.fExp && !I0.fx.rExp) D.push('경비 환율 = 양도일 환율(fx.rExp)');
    if (I0.sec3 && I0.sec && I0.sec.market === 'unlisted' && !I0.sec3.unlistedRule) D.push('비상장 대주주 시가총액 기준 10억원(현행 시행령 §167의8①2호나 · sec3.unlistedRule law)');
    if (I0.acq3 && I0.acq3.split && !I0.acq3.spPart) D.push('일괄 거래 = 전체 계산(acq3.spPart all)');
    if (I0.ss && I0.ss.on && (I0.ss.pRent || I0.ss.nRent) && !I0.ss.conv) D.push('상생임대 전환율 없음 → 월세 빼고 보증금만 비교(ss.conv)');
    if (I0.rd3 && I0.rd3.two) D.push('2주택 → 1입주권 안분 = 종전주택 평가액 비율');
    if (I0.ex && !I0.ex.agent) D.push('국외전출 납세관리인 신고 안 함 → 출국일 달 말일부터 3개월 신고(ex.agent)');
    if (I0.fd && I0.fd.on && !I0.fd.holidays) D.push('공휴일 목록 없음 — 토·일·노동절만 이월(fd.holidays)');
    return D;
  };

  var SP155 = { t2: 1, inh: 1, coinh: 1, care: 1, marry: 1, heritage: 1, rural: 1, unavoid: 1, rent: 1 };
  function calc(I0) {
    if (!I0) return { err: ['입력 없음'] };
    if (I0.kind === 'foreign') return YS.foreignCalc(I0);   
    if (I0.kind === 'exit') return YS.exitCalc(I0);         
    var ALT = YS.reliefAlt(I0); if (ALT) return ALT;   
    var I = Object.assign({}, I0), F = [], CK = [], DU = [], D = [], X = {};
    if (I.kind === 'stock' || I.kind === 'other' || I.kind === 'deriv' || I.kind === 'trust') {
      YS.b3Pre(I, F, CK, DU, D, X);   
      var SX = YS.secPre(I, F, CK, DU, D); if (SX) { YS.b3Post(SX, I, F, CK, DU, D, X); SX.flags = F; return finish(SX, I0, I, CK, DU, D, X); }
      var Fh0 = I.hold ? YS.hold(I) : [];
      if (I.relief && I.relief.list) X.rlPre = YS.reliefPre(I, Fh0, CK, DU, D);
      var so = secCalc(I); if (so.err) return so;
      if (I.lossIn && so.res && so.res.income > 0) { var LS = YS.lossCut(I.lossIn, so.res.income); if (LS > 0) { I.sec = Object.assign({}, I.sec, { lossSame: LS }); var so2 = secCalc(I); if (!so2.err) { so = so2; F.push('양도차손 통산(시행령 §167의2①) : 같은 군 차손 중 이 자산 몫 ' + won0(LS) + '(같은 세율 먼저 → 다른 세율 소득금액 비율)'); } } }
      so = YS.stockGift(so, I, F, CK, DU, D); var P3 = []; YS.b3Post(so, I, P3, CK, DU, D, X); so.flags = F.concat(Fh0, so.flags, P3);
      CK = CK.concat(so._CK || []); DU = DU.concat(so._DU || []); D = D.concat(so._D || []); delete so._CK; delete so._DU; delete so._D;
      return finish(so, I0, I, CK, DU, D, X);
    }
    YS.b3Pre(I, F, CK, DU, D, X);   
    
    if (I.hold && (I.kind === 'house' || I.kind === 'land' || I.kind === 'nonbiz' || I.kind === 'bunyang')) F = F.concat(YS.hold(I));
    
    if (I.kind === 'house' && I.sp && SP155[I.sp.type]) {
      var S = YS.sp155(I.sp, Object.assign({}, I, { count: Math.max(1, Math.round(+I.count || 1)) }));
      if (S) { X.sp155 = S; I.temp2 = S.ok; if (I.sp.type === 'coinh' && S.ok && Math.round(+I.count || 1) > 2) I.count = Math.round(+I.count) - 1; I.sp = null;
        F.push((S.ok ? '✓ ' : '✗ ') + S.law + ' 특례 ' + (S.ok ? '충족 — 1세대1주택으로 봄' : '미충족') + ' · 특례적용신고서·서류로 확인'); if (S.dual) (/⚠/.test(S.dual) ? DU : CK).push(S.dual); }
    }
    
    if (I.kind === 'house' && I.hx2) {
      var H = I.hx2; YS.hx2Pre(H, I, F, CK, DU, D, X);   
      if (+H.n12 > 0) { I._n12 = +H.n12; F.push('다른 주택 중 §167의3①12호(소형 신축·준공 후 미분양·인구감소지역 등) ' + H.n12 + '채 주택 수 제외(시행령 §167의3① 괄호 · §167의10① 괄호)'); }
      if (H.self12) I._self12 = true;
      var cnt0 = Math.max(1, Math.round(+I.count || 1)), HCe = heavyCount(Object.assign({}, I, { count: cnt0 })), rts = Math.round(+H.rights || 0);
      var cnt = (HCe.selfLocal || HCe.self12) ? HCe.n + 1 : HCe.n; I._hxArt = YS.hxArt(cnt, rts);
      if (H.excl) { var EX = YS.heavyExcl(H, Object.assign({}, I, { count: cnt })); X.hxExcl = EX; if (EX && EX.ok && !I._hxExcl) I._hxExcl = EX.why; else if (EX && !EX.ok) F.push('중과 제외 사유 미충족 : ' + EX.why); if (EX && EX.dual) DU.push(EX.dual); }
      if (!I._hxExcl && +H.nEx > 0 && cnt >= 2 && !(cnt === 2 && rts > 0)) {   
        var ten = cnt - Math.round(+H.nEx) <= 1, tl = I._hxArt + ({ '§167의3': '①10호', '§167의10': '①10호', '§167의4': '③4호' }[I._hxArt] || '');
        X.hx10 = { ok: ten, why: '일반주택 ' + tl + ' — 주택 ' + cnt + ' − 중과 제외 ' + H.nEx + ' = ' + (cnt - Math.round(+H.nEx)) };
        if (ten) I._hxExcl = '중과 제외 주택 외 1주택만 보유 — 그 일반주택(' + tl + ' · 임대의무기간 채우기 전 양도도 같음 §167의3④ · 사후 요건 깨지면 2개월 안 차액 신고 ⑤)'; F.push((ten ? '✓ ' : '✗ ') + X.hx10.why);
      }
      if (H.permit && H.permit.type) { var TR = YS.transit(H.permit, I.saleDate); X.transit = TR; I.transit = TR.ok; F.push((TR.ok ? '✓ ' : '✗ ') + '한시배제 경과규정 ' + TR.law + ' ' + (TR.ok ? '충족' : '미충족') + ' — ' + TR.steps.map(function (s) { return s.t + (s.why ? '(' + s.why + ')' : '') + (s.ok ? ' ○' : ' ×'); }).join(', ') + ' · 경계일(「4개월 이내」 = 계약일 + 4개월 같은 날까지) [확인 필요]'); }
    }
    
    if (I.cost && I.kind !== 'ipju') { var C = YS.cost(I); if (C) { X.cost = C.o; if (C.o.sale) { I.sale = C.o.sale; } I.acq = C.o.acq; I.exp = C.o.exp; } F = F.concat(C ? C.F : []); D = D.concat(C ? C.D : []); if (!C) F.push('취득가액 방식 칸이 모자라 실지거래가액으로 계산'); }
    
    if (I.kind === 'house' && I.outLand && I.outLand.on) {
      var OLi = I.outLand, oSL = +OLi.saleStd || 0, oST = +OLi.saleTot || 0, oAL = +OLi.acqStd || 0, oAT = +OLi.acqTot || 0;
      var xs = oST > 0 ? oSL / oST : 0, xa = oAT > 0 && oAL >= 0 ? oAL / oAT : xs;
      if (!(xs > 0 && xs < 1)) F.push('주택 부수토지 밖 땅 : 판 때 기준시가(이 땅 / 집 전체 합계) 칸이 비었거나 비율이 0~100% 밖 — 따로 계산 안 함');
      else if (I.mix && I.mix.on) CK.push('주택 부수토지 밖 땅 + 겸용주택 함께 : 겸용주택 계산이 주택 외 부분(건물, 땅)을 이미 나눔 — 주택 부수토지 밖 땅 칸은 계산에 안 넣음 [확인 필요]');
      else {
        I._outLand = { xs: xs, xa: xa, nonbiz: !!OLi.nonbiz, saleStd: oSL, saleTot: oST, acqStd: oAL, acqTot: oAT };
        X.outLandIn = I._outLand;
        F.push('주택 부수토지 밖 땅(개별주택가격에 안 든 땅) = 주택과 따로 ' + (OLi.nonbiz ? '비사업용 토지(+10%p)' : '토지(기본세율)') + ' — 1세대1주택 비과세, 고가주택 12억원 판정, 장기보유특별공제 표2(80%) 밖 · 양도가액 × 판 때 기준시가 비율 ' + (xs * 100).toFixed(4) + '%(' + won0(oSL) + ' / ' + won0(oST) + '), 취득가액, 필요경비 × 산 때 비율 ' + (xa * 100).toFixed(4) + '%' + (oAT > 0 ? '(' + won0(oAL) + ' / ' + won0(oAT) + ')' : '(산 때 칸 없음 → 판 때 비율)') + ' — 소득세법 §100②, 시행령 §166⑥(부가세법 시행령 §64①1호 기준시가 비율) · 사전-2016-법령해석재산-0437(2017.05.01.) 「주택 및 그 부수토지와 그 외 토지를 일괄양도 … 자산별 기준시가 비율로 안분」');
        if (!(oAT > 0)) D.push('주택 부수토지 밖 땅 산 때 비율 = 판 때 기준시가 비율(outLand.acqStd · acqTot)');
        D.push('주택 부수토지 밖 땅 필요경비 = 산 때 기준시가 비율로 나눔(양도비, 그 땅에만 든 비용이면 실제 귀속 — §100② 후단 「해당 자산의 가액에 비례」)');
        if (I.landX && I.landX.on) CK.push('주택 부수토지 밖 땅 + 부수토지 배율 초과 함께 : 배율 칸 「부수토지 면적」 = 주택 부수토지(산정 대지면적)만 넣어야 함(밖 땅 면적 빼고) [확인 필요]');
        if (+I.whole > 0) CK.push('공유 지분 「집 전체 양도가액(whole)」 칸 = 주택 부분만(밖 땅 빼고) 넣어야 고가주택 판정이 맞음 [확인 필요]');
        if (+I.stdPrice > 0) CK.push('양도 당시 기준시가(stdPrice · 중과 제외 3억원 판정) = 주택 + 부수토지만(밖 땅 빼고) [확인 필요]');
        if (OLi.nonbiz) CK.push('주택 부수토지 밖 땅 비사업용 = 답(판정 이미 앎) — 판정 질문(지목별 기간, 재산세 종합합산 여부 등)은 이 땅만 「토지」로 따로 넣어 판정 [확인 필요]');
      }
    }
    
    if (I.kind === 'house' && I.mix && I.mix.on) { var MXr = YS.mix(I); F = F.concat(MXr.F); if (MXr.ratio > 0) I._mix = MXr; X.mix = MXr; if (I.landX && I.landX.on) CK.push('겸용주택 + 부수토지 배율 초과 함께 : 배율 초과 면적은 주택 부분 부수토지(§154④)로 넣어야 함 [확인 필요]'); }
    if (I.kind === 'house' && I.landX && I.landX.on && I.landX.zone && YS.LXZ[I.landX.zone]) {
      var z = YS.LXZ[I.landX.zone], mu = z[0];
      if (I.landX.zone === 'capRes' && I.saleDate < '2022-01-01') mu = 5;
      I.landX = Object.assign({}, I.landX, { mult: mu });
      F.push('부수토지 배율 자동 : ' + z[1] + (mu !== z[0] ? ' → 2021.12.31. 이전 양도 5배(시행령 §154⑦ 2021.12.31. 판 · 부칙 제30395호 §1 3호 = 2022.1.1. 시행 · 원문 확인)' : '') + '(시행령 §154⑦) · 수용이면 사업인정고시일 전날 용도지역 · 배율 초과분 = 중과 대상 아님(사전-2026-법규재산-0075 · 책 52쪽 · 원문 미대조)');
    }
    
    if ((I.kind === 'land' || I.kind === 'nonbiz') && I.nb && (I.nb.jimok || I.nb.biz || I.nb.uncond)) {
      var NJ = YS.nbJudge(I.nb, I); X.nb = NJ; var was = I.kind; I.kind = NJ.nonbiz ? 'nonbiz' : 'land';
      F = F.concat(NJ.F || []); CK = CK.concat(NJ.CK || []);
      if (!NJ.nonbiz && NJ.over > 0) {   
        var ap = +I.nb.areaPct > 0 ? Math.min(100, +I.nb.areaPct) / 100 : NJ.over;
        if (ap >= 1) I.kind = 'nonbiz'; else { I._nbArea = { ratio: ap, area: NJ.area, overArea: NJ.overArea }; F.push('기준면적 넘는 ' + NJ.overArea + '㎡ / ' + NJ.area + '㎡ = 비사업용 부분 ' + (ap * 100).toFixed(2) + '%' + (+I.nb.areaPct > 0 ? '(가액 비율 입력)' : '(면적 비율)') + ' → 따로 계산해 합산(소득세법 §104⑤ 후단)'); if (!(+I.nb.areaPct > 0)) D.push('비사업용 면적 부분 가액 = 면적 비율(nb.areaPct · 기준시가 비율 등이면 입력)'); }
      } F.push((NJ.nonbiz ? '✗ ' : '✓ ') + '비사업용 토지 판정(' + ({ farm: '농지', forest: '임야', ranch: '목장용지', bare: '나대지·잡종지', houseLand: '주택부수토지', villa: '별장' }[I.nb.jimok] || '토지') + ') : ' + NJ.why + (was !== I.kind ? ' → 「' + (I.kind === 'nonbiz' ? '비사업용 토지' : '주택 외 토지') + '」로 계산' : ''));
      if (I.kind === 'nonbiz' || I._nbArea) { var NHs = YS.nbHist(I); if (NHs) { I._nbHist = NHs; F.push('비사업용 토지 세율·장특 연혁 : ' + (NHs.why || '') + (NHs.lt === '2016' ? ' · 2016년 양도 장특 보유기간 2016.1.1.부터' : NHs.lt === 'none' ? ' · 장기보유특별공제 없음' : '')); if (NHs.rate === 'b' && I.nb.designated) CK.push('2009.3.16.~2012.12.31. 취득 + 지정지역 : 부칙 §14①(§104①4~9호 대신 기본세율)과 §104④3호 관계 [확인 필요]'); } }
      if ((I.kind === 'nonbiz' || I._nbArea) && I.nb.designated && !I.nb.designPre) { I._desig = true; F.push('지정지역 비사업용 토지 : 기본세율 + 20%p 후보(소득세법 §104④3호) · 지금 지정지역이 있는지(§104의2 고시) [확인 필요]'); }
      CK.push('사업용 기간 = 지목별 요건(농지 재촌·자경 §168의8, 임야 재촌 §168의9, 목장 축산·기준면적 §168의10, 그 밖 토지 재산세 별도합산·분리과세 §168의11)을 서류로 확인해 넣은 값 · 면적 일부만 비사업용이면 면적 비율 안분 [확인 필요]');
    }
    if (I.kind === 'nonbiz' && !I._nbHist) { var NH0 = YS.nbHist(I); if (NH0) { I._nbHist = NH0; F.push('비사업용 토지 세율·장특 연혁 : ' + (NH0.why || '') + (NH0.lt === '2016' ? ' · 2016년 양도 장특 보유기간 2016.1.1.부터' : NH0.lt === 'none' ? ' · 장기보유특별공제 없음' : '')); } }   
    
    var Ib = Object.assign({}, I);
    if (I.relief && I.relief.list) X.rlPre = YS.reliefPre(I, F, CK, DU, D);
    var o = calc0(I); if (o.err) return o;
    if (I.lossIn && o.res && o.res.income > 0) { var LC = YS.lossCut(I.lossIn, o.res.income); if (LC > 0) { var oL = calc0(Object.assign({}, I, { _incCut: LC })); if (!oL.err) { o = oL; F.push('양도차손 통산(소득세법 §102② · 시행령 §167의2①) : 같은 군 차손 ' + won0(+I.lossIn.loss) + ' 중 이 자산 몫 ' + won0(LC) + ' 뺌 — ' + (I.lossIn.thisSame ? '같은 세율 자산 먼저(1호), 같은 세율 자산끼리 소득금액 비율' : '같은 세율 자산 ' + won0(+I.lossIn.sameOthers || 0) + ' 먼저 뺀 나머지를 다른 세율 자산 소득금액 비율로(2호)') + ' · 감면소득 섞이면 비율 안분(②)'); } } }
    else if (I.lossIn && I.lossIn.fromExempt) F.push('양도차손 통산 안 함 — 차손 자산이 1세대1주택 비과세 주택(비과세 자산 차손은 통산 대상 아님 · 책 584)');
    if (X.rlPre && X.rlPre.some(function (x) { return x.ok && (x.kind === 'lt' || x.kind === 'rate' || x.kind === 'count'); })) YS.reliefBase(X.rlPre, calc0(Ib), o, I, DU, CK);
    YS.b3Post(o, I, F, CK, DU, D, X);   
    o.flags = F.concat(o.flags || []);
    Object.keys(X).forEach(function (k) { if (k !== 'rlPre') o[k] = X[k]; });
    var FO = finish(o, I0, I, CK, DU, D, X);
    
    if (X.outLandIn && FO.outLand && FO.outLand.res) {
      var AL = calc(Object.assign({}, I0, { outLand: null })), t10 = function (q) { if (!q || q.err) return null; var m = q.multi || q.res; return m ? (m.total10 != null ? m.total10 : m.total) : null; };
      var vA = t10(FO), vB = t10(AL);
      FO.outLandAlt = { sep: vA, asHouse: vB };
      (FO.flags = FO.flags || []).push('[확인 필요] 주택 부수토지 밖 땅 = 따로 토지로 계산(개별주택가격 산정 대지면적 밖) — 실제로 마당 등 주택과 같이 쓰는 땅이면 서류(사진, 현황측량)로 확인');   
    }
    return FO;
  }
  function finish(o, I0, I, CK, DU, D, X) {
    var r = o.res, F = o.flags || [];
    
    if (I.relief && r && !r.rd && !o.rd) {
      var RL = YS.relief(r, I, F, CK, DU, D), PRE = (X && X.rlPre) || [];
      if (PRE.length) { RL = RL || { items: [], total: 0, nong: 0 }; RL.items = PRE.concat(RL.items); RL.nong = RL.items.reduce(function (s, x) { return s + (x.nong || 0); }, 0); }
      if (RL && (RL.total > 0 || RL.exInc || RL.defer || RL.exempt)) { o.relief = RL; if (RL.total > 0) { r.red = RL.total; r.nong = RL.nong; } else if (RL.nong > 0) r.nong = RL.nong;
        if (RL.defer) r.defer = RL.defer; if (RL.exInc) r.exInc = RL.exInc;
        r.efile = I.efile ? Math.min(R.efile, Math.max(0, r.nat - (r.red || 0))) : 0; r.natPay = r.nat - (r.red || 0) - r.efile - (RL.defer || 0);
        var lm = I.relief.locMode || YS.locDefault(I.saleDate);
        if (lm === 'same' && RL.total > 0) r.loc = Math.floor(r.loc * (r.nat - r.red) / r.nat);
        else if (lm === 'law' && RL.total > 0) { r.locRed = Math.floor(r.red / 10); r.loc = Math.max(0, r.loc - r.locRed); }
        if (RL.exempt) r.loc = 0;
        r.total = r.natPay + r.loc; o.split = splitPay(r.natPay);
        F = F.filter(function (x) { return !/^분할납부 가능 : /.test(String(x)); }); if (o.split) F.push('분할납부 가능 : 납부기한 지난 뒤 2개월 안에 ' + o.split.later.toLocaleString('ko-KR') + '원까지(소득세법 §112, 시행령 §175 · 감면·이연 뒤 세액 기준)'); }
      else if (RL) { o.relief = RL; if (RL.nong > 0) r.nong = RL.nong; }
      if (RL && RL.refund) F.push('조특법 §70의2 환급 예정 ' + won0(RL.refund) + '(이번 계산 세액과 별도)');
      if (o.multi && RL) CK.push('같은 해 여러 건 + 감면 : 감면은 이 자산 단독 계산 기준(§104⑤ 괄호 「감면세액을 차감한 세액이 더 큰 경우」) — 합산 표엔 감면 미반영 [확인 필요]');
    }
    
    if (o.cost && o.cost.pen114) {
      var keep = o.cost.penMode !== 'drop', add = (r.exempt && !keep) ? 0 : o.cost.pen114;
      r.pen114 = add; r.natPay += add; r.total += add;
      if (r.exempt) DU.push('⚠ 환산가액 가산세 + 1세대1주택 비과세 : 「산출세액 없어도 적용」(소득세법 §114의2② 문언) → ' + won0(o.cost.pen114) + ' / 책 872~874 해석 사례 = 비과세분 제외 → 0원 — 기본 = 문언(가산) [확인 필요]');
    }
    
    if (I.pen && r && !(r.exempt && !(r.pen114 > 0))) {
      var T = o.multi ? o.multi.natPay : r.natPay;
      var P = YS.penalty(I.pen.locOn ? Object.assign({}, I.pen, { loc: I.pen.loc || (o.multi ? o.multi.loc : r.loc) }) : I.pen, T, I.saleDate, I.kind); o.pen = P; P.lines.forEach(function (x) { F.push(x); });
      r.penTotal = P.total; r.payNow = P.payNow;
    }
    
    if (r && r.total10 == null) r.total10 = Math.floor((r.natPay || 0) / 10) * 10 + Math.floor((r.loc || 0) / 10) * 10;
    if (o.multi && o.multi.total10 == null) o.multi.total10 = Math.floor(o.multi.natPay / 10) * 10 + Math.floor(o.multi.loc / 10) * 10;
    o.flags = F;
    o.steps = YS.steps(o);
    o.defaults = D.concat(YS.defaults(I0, o), YS.b3Defaults(I0));
    var C = YS.classify(F);
    o.checks = C.checks.concat(CK); o.dual = C.dual.concat(DU); o.notes = C.notes;
    return o;
  }
  YS.classify = function (F) {
    var c = { checks: [], dual: [], notes: [] };
    (F || []).forEach(function (x) { x = String(x);
      if (/⚠/.test(x)) c.dual.push(x);
      else if (/원문 확인/.test(x) && !/확인 필요|미대조/.test(x)) c.notes.push(x);   
      else if (/^✓ |^분할납부|^끝수 |^양도소득 기본공제 250만원은|^같은 해 여러 건|^기본공제 250만원은 군별|^예정신고기한|^가산세 합계|^무신고가산세|^과소신고가산세|^납부지연가산세|^지정납부기한|^세율·한시배제|^이 입주권의|^지방소득세 = |^비사업용 토지 세율·장특 연혁|^기준면적 넘는 |^주택 수에서 뺌 |^조정대상지역 날짜 판정|^판정 양도일 의제/.test(x)) c.notes.push(x);
      else c.checks.push(x); });
    return c;
  };
  YS.defaults = function (I0, o) {
    var D = [], k = I0.kind, has = function (x) { return I0[x] !== undefined && I0[x] !== null && I0[x] !== ''; };
    if (!has('exp') && !I0.cost) D.push('필요경비 0원(exp)');
    if ((k === 'house' || (k === 'ipju' && I0.rd)) && !has('count')) D.push('주택 수 1(count)');
    if (k === 'house' && !has('resY') && !has('resM')) D.push('거주기간 0년(resY · resM)');
    if (k === 'house' && !has('adjAcq')) D.push('취득 당시 조정대상지역 아님 — 거주 2년 요건 없음(adjAcq)');
    if (k === 'house' && !has('adjSale')) D.push('양도 당시 조정대상지역 아님 — 중과 판정 안 함(adjSale)');
    if (k === 'house' && !has('region')) D.push('소재지 모름 — 지방 3억원·기준시가 1억원 중과 제외 판정 안 함(region · stdPrice)');
    if (!has('efile')) D.push('전자신고세액공제 안 넣음(efile)');
    if (!has('reform26')) D.push('개정안 가정 끔 = 현행법(reform26)');
    if (I0.pen && !I0.pen.dueD) D.push('가산세 법정기한 = 예정신고기한 ' + (o.pen ? o.pen.dueD : '') + '(pen.dueD · 소득세법 §105①)');
    if (I0.relief && !I0.relief.prior4y) D.push('직전 4개 과세기간 감면세액 0원(relief.prior4y)');
    if (I0.sp && I0.sp.type === 't2' && !I0.sp.rule) D.push('일시적 2주택 기간 = 현행 문언(sp.rule current)');
    if (I0.sp && I0.sp.type === 't2' && !I0.sp.oldAcq) D.push('종전주택 취득일 = 취득일 칸(sp.oldAcq)');
    if (I0.mix && I0.mix.on && (I0.mix.houseValPct == null || I0.mix.houseValPct === '')) D.push('겸용주택 주택 부분 가액 비율 = 연면적 비율(mix.houseValPct)');
    return D;
  };
  YS.steps = function (o) {
    var r = o.res, S = []; if (!r) return S;
    var add = function (label, value, note) { S.push({ label: label, value: value, note: note || '' }); };
    var P = r.parts;
    if (r.rd && P) {   
      add('양도가액', P.sale != null ? P.sale : r.sale);
      if (P.preGain != null) { add('관리처분계획인가 전 차익', P.preGain, '§166①'); add('인가 후 차익', P.postGain); }
      add('양도차익', P.gain);
    } else {
      add('양도가액', o.I.sale, o.cost && o.cost.mode === 'std' ? '양도 당시 기준시가 · §100①' : '실지거래가액 · 소득세법 §96');
      add('취득가액', -(r.acq || 0), o.cost ? ({ real: '실지거래가액', trade: '매매사례가액', appr: '감정가액', conv: '환산취득가액 · 시행령 §176의2②', std: '취득 당시 기준시가' }[o.cost.mode] || '') + (o.cost.depr ? ' · 감가상각비 차감 §97③' : '') : (r.label === '이월과세(증여자 취득 기준)' ? '증여자 취득가액 · §97의2①1호' : '실지거래가액 · §97①1호'));
      add('필요경비', -(r.exp || 0), o.cost && o.cost.deemed != null && o.cost.mode !== 'real' ? '개산공제 등 · §97②2호, 시행령 §163⑥' : '자본적지출, 양도비 · §97');
      add('양도차익', Math.max(0, r.gain || 0));
    }
    if (r.loss) { add('양도차손 — 세액 없음', 0); return S; }
    if (r.exempt) { add('1세대1주택 비과세', 0, '12억원 이하 · §89①'); if (r.pen114) add('환산가액 가산세', r.pen114, '§114의2'); return S; }
    if (r.hi) add('과세 양도차익(12억원 초과분 안분)', r.taxGain, '시행령 §160①');
    add('장기보유특별공제' + (r.lt && r.lt.pct != null ? ' ' + r.lt.pct + '%' : ''), -((r.lt && r.lt.amt) || 0), (r.lt && r.lt.why) || '§95②');
    add('양도소득금액', r.income);
    if (r.exInc) add('감면소득(과세대상소득금액에서 뺌)', -r.exInc, o.relief ? o.relief.items.filter(function (x) { return x.kind === 'inc' && x.ok; }).map(function (x) { return x.law; }).join(', ') : '조특법');
    add('기본공제', -(r.ded || 0), '§103①');
    add('과세표준', r.base);
    if (r.rate) add('세율', r.rate.pct, r.rate.n + (r.rate.flat ? '' : ' · 누진공제 ' + won0(r.rate.dedAmt)) + ' (값 = %)');
    add('산출세액', r.nat);
    if (r.red) add('감면세액', -r.red, o.relief ? o.relief.items.filter(function (x) { return x.red && (!x.kind || x.kind === 'tax' || x.kind === 'exempt'); }).map(function (x) { return x.law; }).join(', ') : '조특법 §77');
    if (r.defer) add('과세이연·분할납부(이번 신고에 안 냄)', -r.defer, o.relief ? o.relief.items.filter(function (x) { return x.kind === 'defer' && x.ok; }).map(function (x) { return x.law; }).join(', ') : '조특법');
    if (r.efile) add('전자신고세액공제', -r.efile, '조특법 §104의8①');
    if (r.pen114) add('환산가액 가산세', r.pen114, '소득세법 §114의2');
    add('양도소득세', r.natPay);
    add('지방소득세', r.loc, '지방세법 §103의3');
    add('합계(양도소득세 + 지방소득세)', r.total);
    add('납부할 세액(각 10원 미만 버림)', r.total10, '국고금 관리법 §47①');
    if (r.nong) add('농어촌특별세(별도)', r.nong, '감면세액 × 20% · 농특세법 §5①1호');
    if (o.relief && o.relief.refund) add('조특법 §70의2 환급(별도)', o.relief.refund, '공사 양도 때 낸 양도소득세');
    if (o.pen) { add('가산세', o.pen.total, '국기법 §47의2~4'); add('더 낼 국세(가산세 포함, 기납부 차감)', o.pen.payNow); }
    return S;
  };

  return { R: R, calc: calc, calc0: calc0, ys: YS, help: function () { return YS.HELP; }, one: one, multi: multi, splitPay: splitPay, tableFor: tableFor, ltRate: ltRate, taxOf: taxOf, fullYears: fullYears, addY: addY, span: span, heavyInfo: heavyInfo,
    ltRateAt: ltRateAt, hiAt: hiAt, heavyCount: heavyCount, bk: BK, rd: RD, redevCalc: redevCalc };
})();
if (typeof module !== 'undefined') module.exports = HTX;
