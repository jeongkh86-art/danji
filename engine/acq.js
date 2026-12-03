








var ACQ = (function () {
  var P = 1000;                      
  var R = {
    base: 2 * P,                     
    lo: 600000000, hi: 900000000,    
    giftHeavy: 300000000,            
    luxStd: 900000000,               
    lowCap: 100000000, lowNon: 200000000, 
    reliefMax: 1200000000,           
    firstCut: 2000000, firstSmall: 3000000, firstEnd: '2028-12-31',
    
    firstFrom: '2020-07-10', firstNowFrom: '2022-06-21', firstSmallFrom: '2025-01-01',
    lawAsOf: '2026-01-01',           
    birthCut: 5000000, birthEnd: '2028-12-31', birthFrom: '2024-01-01',
    nongArea: 85,                    
    nongAreaRural: 100,              
    
    lowStdMax: 100000000,            
    undueAmt: 300000000, undueRate: 5,   
    famAmt: 300000000, famRate: 30,  
    selfFrom: '2024-01-10', selfTo: '2027-12-31', selfUnsoldTo: '2025-12-31', 
    penNo: 20, penNoFraud: 40, penUnder: 10, penUnderFraud: 40, 
    penDay: 22, penDayD: 100000, penCap: 75, 
    penSell: 80,                     
    
    holFixed: ['01-01', '03-01', '05-05', '06-06', '08-15', '10-03', '10-09', '12-25'], 
    holNew: ['05-01', '07-17'], holNewFrom: '2026-05-11', 
    holSub: ['03-01', '05-05', '08-15', '10-03', '10-09', '12-25'], 
    holSubNew: ['05-01', '07-17'],   
    cut10: 10,                       
    
    hLo: 1 * P, hHi: 3 * P,          
    hrDiv: 300000000, hrSub: 3,      
    sBuy: 4 * P, sBuyFarm: 3 * P,    
    sGift: 3.5 * P,                  
    sInh: 2.8 * P, sInhFarm: 2.3 * P, 
    sNew: 2.8 * P,                   
    heavyStd: 4 * P,                 
    h8Add: 4 * P, h12Add: 8 * P,     
    luxAdd: 8 * P,                   
    hqAdd: 4 * P,                    
    estSub: 4 * P, metroMul: 3,      
    nongStd: 2 * P                   
  };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function lastDay(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function addDays(s, n) { var t = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10) + n)); return ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  
  function dow(s) { return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))).getUTCDay(); }
  function isHol(s, extra) {
    var md = s.slice(5), w = dow(s);
    if (w === 0 || w === 6) return true;
    if ((extra || []).indexOf(s) >= 0) return true;
    if (R.holFixed.indexOf(md) >= 0) return true;
    if (s >= R.holNewFrom && R.holNew.indexOf(md) >= 0) return true;
    {   
      for (var k = 1; k <= 3; k++) { var h = addDays(s, -k), hw = dow(h), hm = h.slice(5);
        if ((R.holSub.indexOf(hm) >= 0 || (h >= R.holNewFrom && R.holSubNew.indexOf(hm) >= 0)) && (hw === 0 || hw === 6)) {
          var d = addDays(h, 1); while (dow(d) === 0 || dow(d) === 6 || R.holFixed.indexOf(d.slice(5)) >= 0 || (d >= R.holNewFrom && R.holNew.indexOf(d.slice(5)) >= 0)) d = addDays(d, 1);
          if (d === s) return true; } }
    }
    return false;
  }
  function nextBiz(s, extra) { var d = s, n = 0; while (isHol(d, extra) && n < 15) { d = addDays(d, 1); n++; } return d; }
  function floor10(v) { return Math.floor(Math.round(v) / R.cut10) * R.cut10; }
  function addY(s, n) { var y = +s.slice(0, 4) + n, m = +s.slice(5, 7), d = +s.slice(8, 10); return ymd(y, m, Math.min(d, lastDay(y, m))); }
  function monthEndPlus(s, k) { 
    var y = +s.slice(0, 4), m = +s.slice(5, 7) + k; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12) + 1; return ymd(y, m, lastDay(y, m));
  }
  function mulDiv(a, b, c) { return Number(BigInt(Math.round(a)) * BigInt(Math.round(b)) / BigInt(c)); } 
  function won0(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }
  function pct(r) { var s = (r / P).toFixed(3).replace(/0+$/, '').replace(/\.$/, ''); return s + '%'; }

  
  function houseRate(v) {
    if (v <= R.lo) return R.hLo;
    if (v > R.hi) return R.hHi;
    var N = 2 * v - R.hrSub * R.hrDiv, D = R.hrDiv / 100;          
    return Math.floor((2 * N + D) / (2 * D)) * 10;   
  }

  
  function exCheck(I) {
    var k = I.ex, ok = true, why = '';
    if (k === 'low') { var lim = I.cap ? R.lowCap : R.lowNon; ok = I.std > 0 && I.std <= lim; why = ok ? '' : '시가표준액 ' + (I.cap ? '1억원' : '2억원') + ' 이하 아님(시가표준액 입력 확인)'; }
    if (k === 'unsold') { ok = !I.cap && I.area <= 85 && I.price <= 600000000 && I.date >= '2026-01-01' && I.date <= '2026-12-31'; why = ok ? '' : '수도권 밖, 85㎡ 이하, 6억원 이하, 2026.1.1.~12.31. 취득 중 못 맞춘 것 있음'; }
    if (k === 'popRent') { ok = I.date >= '2026-01-01' && I.date <= '2026-12-31'; why = ok ? '' : '2026.1.1.~12.31. 취득분만'; }
    return { ok: ok, why: why };
  }

  
  function selfCheck(I) {
    var k = I.selfEx, ok = true, w = [];
    if (k === 'newSmall' || k === 'oldSmall') {
      if (!(I.date >= R.selfFrom && I.date <= R.selfTo)) { ok = false; w.push('2024.1.10.~2027.12.31. 유상승계취득 아님'); }
      if (!(I.area > 0 && I.area <= 60)) { ok = false; w.push('전용 60㎡ 이하 아님(면적 입력 확인)'); }
      var cap = I.cap === false ? 300000000 : 600000000;
      if (!(I.price <= cap)) { ok = false; w.push('취득당시가액 ' + (I.cap === false ? '3억원' : '6억원(수도권)') + ' 이하 아님'); }
    } else if (k === 'unsold') {
      if (!(I.date >= R.selfFrom && I.date <= R.selfUnsoldTo)) { ok = false; w.push('2024.1.10.~2025.12.31. 최초 유상승계취득 아님'); }
      if (I.cap !== false) { ok = false; w.push('수도권 밖 아님'); }
      if (!(I.area > 0 && I.area <= 85)) { ok = false; w.push('전용 85㎡ 이하 아님'); }
      if (!(I.price <= 600000000)) { ok = false; w.push('취득당시가액 6억원 이하 아님'); }
    } else return null;
    var n = { newSmall: '신축 소형주택(다가구·연립·다세대·도시형, 영 §28의4②1호)', oldSmall: '소형 기축주택 + 60일 안 임대등록(영 §28의4②2호)', unsold: '지방 준공 후 미분양 아파트(영 §28의4②3호)' }[k];
    return { ok: ok, why: w, n: n };
  }
  var HXN = { inh: '상속 5년 안(영 §28의4⑥3호)', low: '시가표준액 1억원 이하 주택(⑥1호가 · 정비구역 등 제외)', off: '시가표준액 1억원 이하 오피스텔(⑥4호)', land: '시가표준액 1억원 이하 부속토지만(⑥5호)',
    small: '2024.1.10.~ 소형 신축·기축, 신축 오피스텔 등(⑥7~9호)', etc: '그 밖(가정어린이집·노인복지·사원임대·주택건설사업자 신축 보유·혼인 전 주택 등 ⑥1·2·6호)' };

  
  function calc(Iin) {
    if (Iin && !Iin._sub && !Iin._decl && Iin.cause === 'buy' && Iin.related && !(+Iin.part > 0) && !(Iin.fam && !Iin.famProof)) {   
      var mv0 = Math.round(+Iin.mv || 0), pr0 = Math.round(+Iin.price || 0), gp0 = mv0 - pr0;
      if (pr0 > 0 && gp0 > 0 && (gp0 >= R.undueAmt || gp0 * 100 >= mv0 * R.undueRate)) {
        var d = calc0(Object.assign({}, Iin, { _decl: 1 }));
        if (d.err) return d;
        var m = calc0(Object.assign({}, Iin, { price: mv0, related: false, _decl: 1 }));
        if (m.err) return m;
        m.undue = { gap: gp0, total: m.total, base: m.base, rate: m.rate, add: m.total - d.total, adopted: 'mv', decl: { total: d.total, total10: d.total10, base: d.base, rate: d.rate } };
        m.declared = d;
        if (d.famLow) m.famLow = d.famLow;
        m.dual = (m.dual || []).concat((d.dual || []).filter(function (s) { return /^배우자·직계존비속 저가 매매/.test(s); }));
        m.dual.unshift('특수관계인 저가 취득 — 차액 ' + won0(gp0) + (gp0 >= R.undueAmt ? '(3억원 이상)' : '(시가인정액의 5% 이상)') + ' : 시가인정액 ' + won0(mv0) + ' 기준(본값 · 지방자치단체가 부당행위로 결정할 때) ' + won0(m.total) + ' / 신고가액(사실상취득가격) ' + won0(pr0) + ' 기준 ' + won0(d.total) + '(−' + won0(m.total - d.total) + ') — §10의3②, 영 §18의2 「결정할 수 있다」');
        (m.notes = m.notes || []).unshift('취득당시가액 = 시가인정액 ' + won0(mv0) + '(특수관계인에게서 싸게 산 부당행위 · §10의3② · 영 §18의2) — 실제 낸 값 ' + won0(pr0));
        m.baseSrc = 'undueMv';
        return m;
      }
    }
    return calc0(Iin);
  }

  function calc0(Iin) {
    var I = JSON.parse(JSON.stringify(Iin));
    ['price', 'std', 'mv'].forEach(function (k) { I[k] = Math.round(+I[k] || 0); });
    I.share = +I.share || 100; I.area = +I.area || 0;
    var err = [];
    if (!(I.price > 0)) err.push('가액을 넣어 주세요');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(I.date || '')) err.push('취득일을 넣어 주세요');
    if (I.share <= 0 || I.share > 100) err.push('지분은 0 초과 100 이하');
    if (err.length) return { err: err };

    
    var bx = { src: '', notes: [], dual: [], defaults: [] };
    
    if (I.cause === 'buy' && I.fam && !I.famProof && !I.part) {
      bx.src = 'fam'; I.cause = 'gift'; I.famGift = true;
      if (I.mv > 0) I.price = I.mv; else bx.defaults.push('시가인정액 칸 비움 → 매매 대가를 시가인정액으로 둠');
    }
    var house = I.kind === 'house', c = I.cause, corp = I.owner === 'corp';
    
    var base = +I.part > 0 ? Math.round(+I.part) : Math.floor(I.price * I.share / 100);
    var baseSrc = +I.part > 0 ? 'part' : { buy: 'real', gift: 'mv', inh: 'std', 'new': 'real' }[c] || 'real';
    
    var lowStd = c === 'gift' && !(+I.part > 0) && I.std > 0 && I.std <= R.lowStdMax;
    if (lowStd) {
      if (I.basePick === 'std') { base = Math.floor(I.std * I.share / 100); baseSrc = 'std'; }
      else if (!I.basePick) bx.defaults.push('시가표준액 1억원 이하 무상취득 — 과세표준 고르기 칸 비움 → 시가인정액(가액 칸)으로 계산 · 시가표준액을 고르면 ' + won0(Math.floor(I.std * I.share / 100)) + '(§10의2②2호)');
    }
    var S, hb = false, why = [], mode = 'std', sp15 = false, lux = false, metro = '';
    var t2 = null, exr = null, cnt = null, cntRaw = null, cntX = null;

    if (house) {
      if (c === 'buy') { S = houseRate(I.price); hb = true; why.push('주택 유상 표준세율 ' + pct(S) + (I.price > R.lo && I.price <= R.hi ? '(6억원 초과 9억원 이하 구간식)' : '') + ', §11①8호'); }
      else if (c === 'gift') { S = R.sGift; why.push('무상취득 표준세율 3.5%, §11①2호'); }
      else if (c === 'inh') { S = R.sInh; why.push('상속 표준세율 2.8%, §11①1호나목'); }
      else { S = R.sNew; why.push('원시취득 표준세율 2.8%, §11①3호'); }
      var adj = !!I.adj && !I.preAdj;
      if (I.adj && I.preAdj) why.push('조정대상지역 지정고시일 전 계약 → 지정 전 취득으로 봄(§13의2④)');

      if (c === 'buy') {
        
        var hxSum = 0, hxL = [];
        if (I.hx) Object.keys(HXN).forEach(function (k) { var v = Math.max(0, Math.round(+I.hx[k] || 0)); if (v) { hxSum += v; hxL.push(HXN[k] + ' ' + v); } });
        var sx = I.selfEx ? selfCheck(I) : null;
        cntRaw = 1 + (+I.nH || 0) + (+I.nI || 0) + (+I.nB || 0) + (+I.nO || 0);
        cnt = Math.max(1, cntRaw - (+I.nX || 0) - hxSum - (sx && sx.ok ? 1 : 0));
        cntX = { raw: cntRaw, nX: +I.nX || 0, hx: hxSum, hxL: hxL, self: sx };
        if (hxL.length) why.push('주택 수 제외 ' + hxSum + '(' + hxL.join(', ') + '), 영 §28의4⑥');
        if (sx && sx.ok) why.push(sx.n + ' → 이번 취득 주택은 주택 수에서 뺌(기존 주택 수 세율), 영 §28의4②');
        var firstOK = !corp && I.relief === 'first' && I.price <= R.reliefMax && I.date <= R.firstEnd && I.date >= R.firstNowFrom;   
        if (I.ex) exr = exCheck(I);
        var exOK = exr && exr.ok;
        if (corp) {
          if (exOK && !I.corpNew) why.push('법인이지만 중과 제외 주택 → 표준세율(영 §28의2, 「2026 주택과 세금」 p.47)');
          else { mode = 'h12'; why.push('법인 주택 유상취득 12%(4% + 2% × 4), §13의2①1호' + (exOK && I.corpNew ? ', 중과 제외 주택이지만 대도시 신설 5년 안 법인 → 높은 세율(§13②, §16⑤)' : '')); }
        } else if (firstOK) {
          why.push('생애최초 감면 대상 → 중과세율 적용 안 함(지특법 §36의3① 괄호)');
        } else if (exOK) {
          why.push('중과 제외 주택 → 주택 수와 무관하게 표준세율(영 §28의2)');
        } else {
          if (adj) {
            if (cnt === 2) {
              if (I.temp2) { why.push('조정대상지역 2주택이지만 일시적 2주택 → 표준세율(§13의2①2호 괄호, 영 §28의5)'); t2 = { years: I.prevAdj ? 2 : 3 }; t2.until = addY(I.date, t2.years); }
              else { mode = 'h8'; why.push('조정대상지역 1세대 2주택 8%(4% + 2% × 2), §13의2①2호'); }
            } else if (cnt >= 3) { mode = 'h12'; why.push('조정대상지역 1세대 ' + cnt + '주택 12%(4% + 2% × 4), §13의2①3호'); }
            else why.push('1세대 1주택 → 표준세율');
          } else {
            if (cnt === 3) { mode = 'h8'; why.push('조정대상지역 밖 1세대 3주택 8%, §13의2①2호'); }
            else if (cnt >= 4) { mode = 'h12'; why.push('조정대상지역 밖 1세대 ' + cnt + '주택 12%, §13의2①3호'); }
            else why.push('조정대상지역 밖 ' + cnt + '주택 → 표준세율');
          }
        }
      } else if (c === 'gift' && I.divSplit) {
        
        sp15 = true; why.push('이혼 재산분할 특례 3.5% − 2% = 1.5%, §15①6호' + (adj && I.std >= R.giftHeavy ? ' · 조정대상지역 3억원 이상이어도 무상 중과 제외(영 §28의6②2호)' : ''));
      } else if (c === 'gift') {
        if (adj && I.std >= R.giftHeavy && !(I.donorOne && !corp)) { mode = 'h12'; why.push('조정대상지역 시가표준액 3억원 이상 주택 무상취득 12%, §13의2②, 영 §28의6①'); }
        else if (adj && I.std >= R.giftHeavy) why.push('조정대상지역 3억원 이상이지만 1세대 1주택자로부터 배우자·직계존비속 증여 → 중과 제외(영 §28의6②)');
        else if (adj) why.push('조정대상지역이지만 시가표준액 3억원 미만 → 3.5%');
      } else if (c === 'inh' && I.inhNone) { sp15 = true; why.push('무주택 가구 1주택 상속 특례 2.8% − 2% = 0.8%, §15①2호가목'); }
      
      if (corp && c !== 'buy' && mode === 'std' && (I.corpNew || I.metro === 'est' || I.metro === 'both')) { metro = 'est'; why.push('대도시 설립·전입 5년 안 법인 주택 ' + ({ gift: '무상', inh: '상속', 'new': '원시' }[c] || '') + '취득 → 표준세율 × 3 − 4%, §13②'); }
      if (I.lux) { lux = true; why.push('고급주택 + 8%(2% × 4), §13⑤3호' + (mode !== 'std' ? ', §13의2③' : '')); }
    } else {
      var farm = !!I.farm;
      if (c === 'buy') { S = farm ? R.sBuyFarm : R.sBuy; why.push((farm ? '농지 유상 3%, §11①7호가목' : '부동산 유상 4%, §11①7호나목')); }
      else if (c === 'gift') { S = R.sGift; why.push('무상취득 3.5%, §11①2호'); if (I.divSplit) { sp15 = true; why.push('이혼 재산분할 특례 3.5% − 2% = 1.5%, §15①6호'); } }
      else if (c === 'inh') { S = farm ? R.sInhFarm : R.sInh; why.push(farm ? '농지 상속 2.3%, §11①1호가목' : '상속 2.8%, §11①1호나목'); if (farm && I.selfFarm) { sp15 = true; why.push('자경농지 상속 특례 2.3% − 2%, §15①2호나목'); } }
      else { S = R.sNew; why.push('원시취득 2.8%, §11①3호'); }
      if (corp && I.metro) {
        metro = I.metro;
        
        
        var hqLand = !!I.hqLand && c !== 'new';
        if ((metro === 'hq' || metro === 'both') && c !== 'new' && !hqLand) { why.push('§13① 본점 중과는 신축·증축 건축물과 그 부속토지만 — 신축·증축 건축물의 부속토지가 아니라 ' + (metro === 'both' ? '§13②만 적용' : '적용 안 함')); metro = metro === 'both' ? 'est' : ''; }
        if (hqLand && (metro === 'hq' || metro === 'both')) why.push('본점·주사무소용 신축·증축 건축물의 부속토지 → §13① 「건축물 … 과 그 부속토지」');
        if (metro === 'hq') why.push('과밀억제권역 본점 신축' + (hqLand ? ' 부속토지' : '') + ' + 4%(2% × 2), §13①');
        if (metro === 'est') why.push('대도시 법인 중과 표준세율 × 3 − 4%, §13②');
        if (metro === 'both') why.push('§13①, ② 동시 = 표준세율 × 3, §13⑥');
      }
    }

    
    function acqRate(s, heavyStd) {
      var r;
      if (mode === 'h8') r = heavyStd + R.h8Add;
      else if (mode === 'h12') r = heavyStd + R.h12Add;
      else if (sp15) r = s - R.base;               
      else r = s;
      if (metro === 'hq') r = s + R.hqAdd;
      if (metro === 'est') r = R.metroMul * s - R.estSub;
      if (metro === 'both') r = R.metroMul * s;
      if (lux) r += R.luxAdd;
      return r;
    }
    var rate = acqRate(S, R.heavyStd);
    var eRate;
    if (mode !== 'std') eRate = (R.heavyStd - R.base) / 5;                 
    else { eRate = hb ? S / 10 : Math.max(S - R.base, 0) / 5; if (metro === 'est' || metro === 'both') eRate *= R.metroMul; }
    var nongEx = '';
    var nA = I.rural ? R.nongAreaRural : R.nongArea;   
    if (house && I.area <= nA) nongEx = '전용 ' + I.area + '㎡ — 국민주택규모(' + nA + '㎡' + (I.rural ? ' · 수도권 밖 도시지역 아닌 읍·면, 주택법 §2 6호' : '') + ') 이하 주택 비과세(농특세법 §4 11호, 영 §4⑤)';
    else if (sp15 && I.divSplit) nongEx = '§15①6호 재산분할 — 농특세 = 표준세율 2%로 계산한 취득세(2% − 중과기준세율 2% = 0)의 10%(농특세법 §5①6호 문언) → 0';
    else if (sp15) nongEx = '§15①2호 특례 취득 비과세(농특세법 §4 10의4호)';
    var nRate = nongEx ? 0 : acqRate(R.nongStd, R.nongStd) / 10;

    var acq0 = mulDiv(base, rate, 100 * P), edu = mulDiv(base, eRate, 100 * P), nong = mulDiv(base, nRate, 100 * P);

    
    var red = null;
    if (house && c === 'buy' && !corp && I.relief) {
      var tax11 = mulDiv(base, S, 100 * P), ok = true, rw = [];
      if (I.price > R.reliefMax) { ok = false; rw.push('취득당시가액 12억원 초과'); }
      if (I.relief === 'first') {
        if (I.date > R.firstEnd) { ok = false; rw.push('2028.12.31. 뒤 취득'); }
        
        if (I.date < R.firstFrom) { ok = false; rw.push('2020.7.10. 전 취득 — 생애최초 감면(지특법 §36의3)은 2020.7.10. 이후 취득분부터(부칙 2020.8.12. 제17474호 §4)'); }
        else if (I.date < R.firstNowFrom) { ok = false; rw.push('2022.6.21. 전 취득 — 지금 감면(12억원 이하, 200만원 공제)은 2022.6.21. 이후 취득분부터(부칙 2023.3.14. 제19232호 §5) · 그때 법(부부 합산소득 7천만원 이하, 3억원(수도권 4억원) 이하, 1.5억원 이하 면제 · 초과 50% 경감)은 이 계산기에 없음 [확인 필요]'); }
        var smallOld = I.small && I.date < R.firstSmallFrom;   
        var cut0 = I.small && !smallOld ? R.firstSmall : R.firstCut, cut = cut0, jn = '';
        if (smallOld) bx.notes.push('소형주택 300만원 한도(지특법 §36의3①1호)는 2025.1.1. 이후 납세의무 성립분부터(부칙 2024.12.31. 제20632호 §2) → 그 전 취득은 200만원');
        
        
        if (I.share < 100) {
          if (I.coRelief !== '' && I.coRelief != null && isFinite(+I.coRelief)) { cut = Math.max(0, cut0 - Math.max(0, Math.round(+I.coRelief))); jn = '총 한도 ' + won0(cut0) + ' − 다른 공동 취득자 감면 ' + won0(Math.max(0, Math.round(+I.coRelief))); }
          else if (I.coFirst === 'n') jn = '다른 공동 취득자 감면 없음 → 총 한도 ' + won0(cut0) + ' 그대로';
          else {
            cut = Math.floor(cut0 * I.share / 100); jn = '총 한도 ' + won0(cut0) + ' × 지분 ' + I.share + '%';
            if (I.coFirst !== 'y') bx.defaults.push('공동 취득 — 다른 공동 취득자도 생애최초 감면을 받는지 칸 비움 → 받는 것으로 보고 총 한도 ' + won0(cut0) + '(지특법 §36의3②)를 지분 비율로 나눔 = ' + won0(cut));
          }
        }
        red = { n: '생애최초 주택 구입 감면(지특법 §36의3①' + (I.small && !smallOld ? '1호' : '2호') + (jn ? ', ②' : '') + ')', cut: cut };
        if (jn) { red.cut0 = cut0; red.joint = jn; }   
      } else {
        var b = I.birthD || '';
        if (!b) { ok = false; rw.push('출산일 없음'); }
        else {
          if (b > R.birthEnd) { ok = false; rw.push('2028.12.31. 뒤 출산'); }
          if (I.date < R.birthFrom) { ok = false; rw.push('2024.1.1. 전 취득'); }
          if (I.date > addY(b, 5) || I.date < addY(b, -1)) { ok = false; rw.push('출산일부터 5년 안(출산 전 1년 안 포함) 취득 아님'); }
        }
        red = { n: '출산·양육 주택 취득 감면(지특법 §36의5①)', cut: R.birthCut };
      }
      red.tax11 = tax11; red.ok = ok; red.why = rw;
      red.amt = ok ? Math.min(tax11, red.cut, acq0) : 0;
      red.nong = (ok && !nongEx) ? Math.floor(red.amt * 20 / 100) : 0;   
    }
    var acq = acq0 - (red ? red.amt : 0);
    var nongT = nong + (red ? red.nong : 0);
    
    var exempt17 = base > 0 && base <= 500000;
    if (exempt17) { acq = 0; edu = 0; nongT = 0; }
    var total = acq + edu + nongT;

    
    var due, dueWhy;
    if (c === 'inh') { due = monthEndPlus(I.date, I.abroad ? 9 : 6); dueWhy = '상속개시일이 속하는 달의 말일부터 ' + (I.abroad ? '9' : '6') + '개월'; }
    else if (c === 'gift') { due = monthEndPlus(I.date, 3); dueWhy = '취득일(증여계약일)이 속하는 달의 말일부터 3개월'; }
    else if (I.burden) { due = monthEndPlus(I.date, 3); dueWhy = '부담부 증여 — 취득일이 속하는 달의 말일부터 3개월'; }
    else { due = addDays(I.date, 60); dueWhy = '취득일부터 60일'; }
    var dueRaw = due; due = nextBiz(dueRaw, I.holidays);
    if (due !== dueRaw) dueWhy += ' · 그 날(' + dueRaw + ')이 토·일·공휴일 → 다음 날(지방세기본법 §24①)';

    var out = { I: I, base: base, S: S, rate: rate, eRate: eRate, nRate: nRate, nongEx: nongEx, mode: mode, sp15: sp15, lux: lux, metro: metro,
      acq0: acq0, acq: acq, edu: edu, nong: nong, nongT: nongT, total: total, red: red, why: why, cnt: cnt, t2: t2, exr: exr,
      sumRate: rate + eRate + nRate, due: due, dueWhy: dueWhy, dueRaw: dueRaw };
    
    out.acq10 = floor10(acq); out.edu10 = floor10(edu); out.nong10 = floor10(nongT); out.total10 = out.acq10 + out.edu10 + out.nong10;
    
    if (exempt17) out.exempt17 = true; if (exempt17) bx.defaults.push('취득가액 50만원 이하 → 취득세 면세점(지방세법 §17①) · 1년 안에 붙은 토지, 건축물을 또 취득하면 합쳐서 판정(§17②)');
    out.baseSrc = baseSrc; out.lowStd = lowStd; out.cntX = cntX; out.famGift = !!I.famGift;
    out.dual = bx.dual; out.defaults = bx.defaults;
    if (sp15 && I.divSplit && !(house && I.area <= (I.rural ? R.nongAreaRural : R.nongArea))) {   
      var nAlt = mulDiv(base, R.nongStd / 10, 100 * P);   
      out.nongAlt = nAlt; out.dual.push('재산분할 농어촌특별세 : 0원(농특세법 §5①6호 문언 · 표준세율 2%로 계산한 취득세가 §15① 특례 뒤 0) = 합계 ' + won0(total) + ' / 과세로 볼 때(§4 10의4호 비과세는 지방세법 §15①1~3호만 · 6호 재산분할은 빠짐) ' + won0(nAlt) + ' = 합계 ' + won0(total + nAlt) + ' · 예규, 심판례, 판례 못 찾음');
    }
    if (red && red.ok && red.amt > 0 && edu > 0) {   
      var eduR = edu - mulDiv(edu, red.amt, acq0);
      out.dual.push('지방교육세 : 조문 문언(지방세법 §151①1호다목1)은 감면율을 정한 경우만 → 공제액 방식 감면은 본문) = ' + won0(edu) + ' / 감면 비율만큼 줄인 값(일부 계산기) = ' + won0(eduR) + '(차이 ' + won0(edu - eduR) + ') · 예규, 심판례 못 찾음 — 문언 기준 값으로 둠');
    }
    var sub = function (o2) { o2 = Object.assign({}, Iin, o2, { _sub: 1 }); delete o2.pen; return calc0(o2); };
    if (!Iin._sub) {
      
      if (t2) { var h2 = sub({ temp2: false }); if (!h2.err) { t2.heavyRate = h2.rate; t2.extra = h2.total - total; t2.extraAcq = h2.acq - acq; } }
      
      if (c === 'buy' && I.related && !Iin._decl && I.mv > I.price && !(+I.part > 0)) {
        var gap = I.mv - I.price, hit = gap >= R.undueAmt || gap * 100 >= I.mv * R.undueRate;
        if (hit) { var u = sub({ price: I.mv, related: false }); out.undue = { gap: gap, total: u.total, base: u.base, rate: u.rate, add: u.total - total };
          out.dual.push('특수관계인 저가 취득 — 차액 ' + won0(gap) + (gap >= R.undueAmt ? '(3억원 이상)' : '(시가인정액의 5% 이상)') + ' : 신고가액(사실상취득가격) 기준 ' + won0(total) + ' / 지방자치단체가 부당행위로 시가인정액 ' + won0(I.mv) + ' 기준 결정 시 ' + won0(u.total) + '(+' + won0(u.total - total) + ') — §10의3②, 영 §18의2 「결정할 수 있다」'); }
        else bx.notes.push('특수관계인 거래지만 차액 ' + won0(gap) + ' < 3억원이고 시가인정액의 5% 미만 → 부당행위 아님(영 §18의2)');
      }
      
      if (c === 'buy' && I.fam && I.famProof && I.mv > I.price && !(+I.part > 0)) {
        var g2 = I.mv - I.price;
        if (g2 >= R.famAmt || g2 * 100 >= I.mv * R.famRate) { var fg = sub({ fam: true, famProof: false });
          out.famLow = { gap: g2, total: fg.total, rate: fg.rate };
          out.dual.push('배우자·직계존비속 저가 매매 — 차액 ' + won0(g2) + ' : 유상(대가 증명) ' + won0(total) + ' / 증여로 볼 때(§7⑪4호 단서, 2026 개정 · 「2026 주택과 세금」 p.24 「차액 3억원 또는 30% 이상」) ' + won0(fg.total) + ' — 위임 시행령 조문 원문 못 찾음 [확인 필요]'); }
      }
    }
    if (I.pen && !Iin._sub) out.pen = penalty(I.pen, out);
    out.notes = bx.notes;
    out.steps = steps(I, out, { house: house, c: c, corp: corp, hb: hb, cnt: cnt });
    out.flags = flags(I, out);
    return out;
  }

  
  
  
  function daysBetween(a, b) { return Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86400000); }
  function addM(s, k) { var y = +s.slice(0, 4), m = +s.slice(5, 7) + k, d = +s.slice(8, 10); y += Math.floor((m - 1) / 12); m = ((m - 1) % 12) + 1; return ymd(y, m, Math.min(d, lastDay(y, m))); }
  function penalty(p, o) {
    var due = o.due, acq = o.acq, edu = o.edu, L = [], t = { acqRep: 0, acqDay: 0, eduDay: 0, sell: 0 };
    var ok = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ''); };
    var payD = ok(p.payD) ? p.payD : (ok(p.asOf) ? p.asOf : ''), repD = ok(p.reportD) ? p.reportD : '';
    if (!payD && !repD) return { err: '신고일·납부일(또는 계산 기준일)을 넣어 주세요', total: 0, lines: [] };
    var noRep = !repD || repD > due, rAmt = p.reportAmt === '' || p.reportAmt == null ? acq : Math.max(0, Math.round(+p.reportAmt));
    if (p.sellNoReport && noRep) {
      t.sell = mulDiv(acq, R.penSell, 100);
      L.push('신고 없이 매각 : 산출세액 ' + won0(acq) + ' × 80% = ' + won0(t.sell) + ' (§21② — 무신고·납부지연 가산세 대신)');
    } else {
      if (noRep) {
        var r0 = p.fraud ? R.penNoFraud : R.penNo, a0 = mulDiv(acq, r0, 100), cut = 0, cutW = '';
        if (repD) { var m1 = addM(due, 1), m3 = addM(due, 3), m6 = addM(due, 6);
          cut = repD <= m1 ? 50 : repD <= m3 ? 30 : repD <= m6 ? 20 : 0; cutW = cut ? ' − 기한 후 신고 ' + (repD <= m1 ? '1개월' : repD <= m3 ? '3개월' : '6개월') + ' 안 감면 ' + cut + '%(지방세기본법 §57②2호)' : ''; }
        t.acqRep = a0 - mulDiv(a0, cut, 100);
        L.push((repD ? '기한 후 신고' : '무신고') + ' 가산세 : ' + won0(acq) + ' × ' + r0 + '%' + cutW + ' = ' + won0(t.acqRep) + ' (지방세기본법 §53' + (p.fraud ? '②' : '①') + ')');
      } else if (rAmt < acq) {
        var r1 = p.fraud ? R.penUnderFraud : R.penUnder; t.acqRep = mulDiv(acq - rAmt, r1, 100);
        L.push('과소신고 가산세 : (' + won0(acq) + ' − 신고 ' + won0(rAmt) + ') × ' + r1 + '% = ' + won0(t.acqRep) + ' (지방세기본법 §54' + (p.fraud ? '②' : '①') + ')');
      }
      
      var unpaid = payD && payD > due ? (noRep ? acq : Math.max(0, acq - rAmt)) : 0, dd = payD ? Math.max(0, daysBetween(due, payD)) : 0;
      if (unpaid > 0 && dd > 0) {
        var x = mulDiv(unpaid * dd, R.penDay, R.penDayD), cap = mulDiv(unpaid, R.penCap, 100);
        t.acqDay = Math.min(x, cap);
        L.push('납부지연 가산세(취득세) : ' + won0(unpaid) + ' × ' + dd + '일 × 22/100,000 = ' + won0(x) + (x > cap ? ' → 한도 75% ' + won0(cap) : '') + ' (지방세기본법 §55①1호, 영 §34①)');
      }
    }
    var eUnpaid = payD && payD > due && noRep && !(p.sellNoReport) ? edu : 0, ed = payD ? Math.max(0, daysBetween(due, payD)) : 0;   
    if (eUnpaid > 0 && ed > 0) { var ex = mulDiv(eUnpaid * ed, R.penDay, R.penDayD), ec = mulDiv(eUnpaid, R.penCap, 100); t.eduDay = Math.min(ex, ec);
      L.push('납부지연 가산세(지방교육세) : ' + won0(eUnpaid) + ' × ' + ed + '일 × 22/100,000 = ' + won0(t.eduDay) + ' — 지방교육세는 신고불성실 가산세 없음 (§153①②)'); }
    
    t.nongDay = 0;
    var nUnpaid = payD && payD > due && noRep && !(p.sellNoReport) ? (o.nongT || 0) : 0;
    if (nUnpaid > 0 && ed > 0) { var nd = Math.min(ed, 1826); t.nongDay = mulDiv(nUnpaid * nd, R.penDay, R.penDayD);
      L.push('납부지연 가산세(농어촌특별세) : ' + won0(nUnpaid) + ' × ' + nd + '일 × 22/100,000 = ' + won0(t.nongDay) + ' — 국세기본법 §47의4①1호 · 농특세 무신고 가산세 없음(§47의2① 괄호)'); }
    var tot = t.acqRep + t.acqDay + t.eduDay + t.sell + t.nongDay;
    var tot10 = floor10(t.acqRep + t.acqDay + t.sell) + floor10(t.eduDay) + floor10(t.nongDay);
    return { lines: L, parts: t, total: tot, total10: tot10, days: ed, payD: payD, reportD: repD, noReport: noRep, payNow: o.total + tot, payNow10: (o.total10 != null ? o.total10 : o.total) + tot10 };
  }

  
  function steps(I, o, x) {
    var S = [], add = function (id, n, v, law, s) { S.push({ id: id, n: n, v: v, law: law || '', s: s || '' }); };
    var BL = { real: ['사실상취득가격', '§10의3①'], mv: ['시가인정액', '§10의2①'], std: [x.c === 'inh' ? '시가표준액(상속)' : '시가표준액(1억원 이하 선택)', x.c === 'inh' ? '§10의2②1호' : '§10의2②2호, 영 §14의2'], part: ['나눈 몫(부담부증여)', '§10의2⑥, 영 §14의4'] };
    var bl = BL[o.baseSrc] || BL.real; if (x.c === 'new' && o.baseSrc === 'real') bl = ['사실상취득가격(원시)', '§10의4'];
    if (I.tradeLaw && o.baseSrc === 'real') bl = [I.tradeName || '교환·대물변제 취득당시가액', I.tradeLaw];   
    add('base', '과세표준', o.base, bl[1], bl[0] + (I.share < 100 ? ' × 지분 ' + I.share + '%' : '') + (o.famGift ? ' · 배우자·직계존비속 매매 → 증여(§7⑪)' : ''));
    if (x.house && x.c === 'buy') { var cx = o.cntX, xn = cx ? cx.nX + cx.hx + (cx.self && cx.self.ok ? 1 : 0) : 0;
      add('cnt', x.corp ? '취득자 = 법인' : '1세대 주택 수', x.corp ? '주택 수 무관' : o.cnt + '주택', x.corp ? '§13의2①1호' : '§13의3, 영 §28의4', !x.corp && xn ? '이번 주택 포함 ' + cx.raw + '개 − 제외 ' + xn : (x.corp ? '' : '이번 주택 포함')); }
    add('std', '표준세율', pct(o.S), x.house && x.c === 'buy' ? '§11①8호' : x.c === 'inh' ? '§11①1호' : x.c === 'gift' ? '§11①2호' : x.c === 'new' ? '§11①3호' : '§11①7호');
    var hv = o.mode === 'h8' ? '8% 중과' : o.mode === 'h12' ? '12% 중과' : '중과 아님';
    if (x.house && (x.c === 'buy' || x.c === 'gift')) add('heavy', '주택 중과 판정', hv, x.c === 'gift' ? '§13의2②, 영 §28의6' : '§13의2①, 영 §28의2·§28의5', o.t2 ? '일시적 2주택' : '');
    if (o.sp15) add('sp15', '세율 특례(− 2%)', pct(o.rate), I.divSplit ? '§15①6호' : '§15①2호');
    if (o.lux) add('lux', '고급주택 + 8%', '중과', '§13⑤3호' + (o.mode !== 'std' ? ', §13의2③' : ''));
    if (o.metro) add('metro', '과밀억제권역 법인 중과', { hq: '§13① + 4%', est: '§13② × 3 − 4%', both: '§13⑥ × 3' }[o.metro], '§13①②⑥, §16⑤');
    add('rate', '적용 세율(취득세)', pct(o.rate), '', '합계 ' + pct(o.sumRate) + ' = 취득세 ' + pct(o.rate) + ' + 지방교육세 ' + pct(o.eRate) + ' + 농특세 ' + pct(o.nRate));
    add('acq0', '산출세액', o.acq0, '과세표준 × 세율');
    if (o.red) add('red', '감면', o.red.ok ? -o.red.amt : '요건 미달', I.relief === 'first' ? '지특법 §36의3' : '지특법 §36의5');
    if (o.exempt17) add('ex17', '면세점', '취득가액 50만원 이하 → 부과 안 함', '§17①', '1년 안 인접 토지·건축물 취득은 합쳐 판정(§17②)');
    add('acq', '취득세', o.acq);
    add('edu', '지방교육세', o.edu, '§151①1호');
    add('nong', '농어촌특별세', o.nongT, '농특세법 §5①', o.nongEx ? '비과세' : '');
    add('total', '납부할 세액', o.total, '', '취득세 + 지방교육세 + 농특세');
    if (o.total10 !== o.total) add('total10', '납부할 세액(세목별 10원 미만 버림)', o.total10, '국고금 관리법 §47①, 지방세기본법 §59', '취득세 ' + won0(o.acq10) + ' + 지방교육세 ' + won0(o.edu10) + ' + 농특세 ' + won0(o.nong10));
    add('due', '신고·납부 기한', o.due, '§20①' + (o.dueRaw && o.dueRaw !== o.due ? ', 지방세기본법 §24①' : ''), o.dueWhy);
    if (o.pen && !o.pen.err) add('pen', '가산세', o.pen.total, '지방세기본법 §53~55', '가산세 포함 ' + won0(o.pen.payNow));
    return S;
  }

  
  
  
  function burden(Iin) {
    var I = JSON.parse(JSON.stringify(Iin)), V = Math.round(+I.price || 0), D0 = Math.round(+I.debt || 0), D = Math.min(D0, V), f = [], dual = [], dflt = [];
    if (!(V > 0)) return { err: ['시가인정액(전체)을 넣어 주세요'] };
    if (D0 > V) f.push('채무부담액 ' + won0(D0) + ' > 시가인정액 → 시가인정액 한도로 둠(영 §14의4①)');
    var share = +I.share || 100, debtAsGift = !!I.fam && !I.famProof;
    var Vs = Math.floor(V * share / 100), Ds = Math.min(D, Vs);
    var base = { kind: I.kind || 'house', owner: I.owner || 'person', price: V, share: 100, burden: true };
    var giftPart = debtAsGift ? Vs : Vs - Ds;
    var g = giftPart > 0 ? calc(Object.assign({}, I, base, { cause: 'gift', part: giftPart, fam: false, relief: '' })) : null;
    var b = (!debtAsGift && Ds > 0) ? calc(Object.assign({}, I, base, { cause: 'buy', price: Ds, part: Ds, fam: false, inhNone: false })) : null;
    if ((g && g.err) || (b && b.err)) return { err: (g && g.err) || b.err };
    if (debtAsGift && D > 0) f.push('배우자·직계존비속 부담부 증여 — 채무 인수 대가(취득자 소득, 재산 처분 등) 증명이 없으면 채무분도 증여로 봄(§7⑫ 단서 → §7⑪) · 증명하면 「대가 증명」을 켜서 채무분 유상으로');
    if (!debtAsGift && D > 0) f.push('채무부담액 = 취득일이 속하는 달 말일부터 3개월 안 인수를 입증한 채무(저당권·금융채무·임대보증금 등, 영 §14의4②) · 유상분 세율 판정 가액 = 채무부담액(§11①8 취득당시가액, §10의2⑥ · 전체 주택 가액 환산은 지분 취득만)');
    var tot = (g ? g.total : 0) + (b ? b.total : 0), S = [], pr = function (k, fm) { return [['무상분', g ? fm(g[k]) : '—'], ['유상분', b ? fm(b[k]) : '—']]; }, id = function (v) { return v; };
    var add = function (i2, n, v, law, s2, pair) { S.push({ id: i2, n: n, v: v, law: law || '', s: s2 || '', pair: pair || null }); };
    add('split', '과세표준 나누기', Vs, '§7⑫, §10의2⑥, 영 §14의4', debtAsGift ? '채무분도 증여(§7⑪)' : '시가인정액 − 채무부담액 / 채무부담액', [['무상분', giftPart], ['유상분', b ? Ds : 0]]);
    if (b && (I.kind || 'house') === 'house') add('cnt', '유상분 1세대 주택 수', b.cnt + '주택', '§13의3, 영 §28의4');
    add('std', '표준세율', '', '§11①2호 · §11①8호', '', pr('S', pct));
    add('heavy', '중과 판정', '', '§13의2①②', '', [['무상분', g ? (g.mode === 'std' ? '중과 아님' : '12% 중과') : '—'], ['유상분', b ? (b.mode === 'h8' ? '8% 중과' : b.mode === 'h12' ? '12% 중과' : '중과 아님') : '—']]);
    add('rate', '적용 세율(취득세)', '', '', '', pr('rate', pct));
    add('acq', '취득세', (g ? g.acq : 0) + (b ? b.acq : 0), '', '', pr('acq', id));
    add('edu', '지방교육세', (g ? g.edu : 0) + (b ? b.edu : 0), '§151①1호', '', pr('edu', id));
    add('nong', '농어촌특별세', (g ? g.nongT : 0) + (b ? b.nongT : 0), '농특세법 §5①', '', pr('nongT', id));
    add('total', '납부할 세액', tot, '', '무상분 + 유상분');
    add('due', '신고·납부 기한', (g || b).due, '§20①', '취득일이 속하는 달의 말일부터 3개월');
    return { steps: S, V: V, D: D, share: share, debtAsGift: debtAsGift, gift: g, buy: b, giftPart: giftPart, buyPart: b ? Ds : 0, total: tot, total10: (g ? g.total10 : 0) + (b ? b.total10 : 0),
      acq: (g ? g.acq : 0) + (b ? b.acq : 0), edu: (g ? g.edu : 0) + (b ? b.edu : 0), nongT: (g ? g.nongT : 0) + (b ? b.nongT : 0),
      due: (g || b).due, dueWhy: '부담부 증여 — 취득일이 속하는 달의 말일부터 3개월(§20①)', flags: f, dual: dual, defaults: dflt };
  }

  function flags(I, o) {
    var f = [], house = I.kind === 'house', c = I.cause;
    
    if (I.date && I.date < R.lawAsOf) f.push('취득일 ' + I.date.replace(/-/g, '.') + '. — 이 계산은 ' + R.lawAsOf.slice(0, 4) + '년 현행 세율, 중과, 감면 규정 그대로 · 그때 법(예 다주택 중과 §13의2 = 2020.8.12. 신설, 생애최초 감면 = 2020.7.10. 이후분)과 다를 수 있음 [확인 필요]');
    var tdy = I.today || (function () { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); })();
    if (o.due && o.due < tdy && !o.pen) f.push('신고·납부 기한 ' + o.due.replace(/-/g, '.') + '.이 이미 지남 → 무신고, 납부지연 가산세 대상(지방세기본법 §53, §55) — 특수 사례 「늦게 신고·납부함(가산세)」에 신고·납부일을 넣으면 가산세까지 계산');
    
    if (o.cntX && o.cntX.self && !o.cntX.self.ok) f.push(o.cntX.self.n + ' 요건 미달 — ' + o.cntX.self.why.join(', ') + ' → 이번 주택을 주택 수에서 빼지 않음');
    if (o.cntX && o.cntX.self && o.cntX.self.ok) f.push(o.cntX.self.n + ' : 주택 유형(건축물대장), 최초 유상승계 여부, 임대등록(2호 = 60일 안 · 임대의무기간 안 매각·증여 시 제외) 서류 확인(영 §28의4②)');
    if (o.cntX && o.cntX.hx) f.push('주택 수 제외(영 §28의4⑥) 항목별 요건 확인 — 상속 = 상속개시일부터 5년(입주권·분양권이 주택이 되면 5년 안이라도 주택), 1억원 이하 = 주택 수 산정일 현재 시가표준액, 공동상속은 지분 가장 큰 상속인(같으면 거주자 → 연장자) 주택(⑤, 「2026 주택과 세금」 p.39~43)');
    if (o.famGift) f.push('배우자·직계존비속에게서 산 주택 → 대가 지급 증명(취득자 소득, 소유재산 처분·담보, 상속·증여재산, 그 밖 재산) 없으면 증여로 봄 — 증명 서류가 있으면 「대가 증명」을 켜면 유상으로 다시 계산(§7⑪4호)');
    if (o.lowStd) f.push('시가표준액 1억원 이하 무상취득 = 시가인정액과 시가표준액 중 납세자가 정한 가액(§10의2②2호, 영 §14의2 · 지분이면 전체 지분 시가표준액, 부속토지만이면 전체 주택 시가표준액)');
    if (I.cause === 'gift' && I.kind !== 'house' && !o.lowStd && !(+I.part > 0)) f.push('무상취득 과세표준 = 시가인정액(취득일 전 6개월~후 3개월 매매·감정·경매·공매가액, 영 §14①) · 산정이 어려우면 시가표준액(§10의2②3호) · 감정가액 신고는 감정기관 둘(시가표준액 10억원 이하는 하나, 영 §14의3①)');
    if (o.pen && !o.pen.err) f.push('가산세 : 과소신고·신고 없이 매각 때 지방교육세·농어촌특별세 납부지연 가산세는 계산 안 함 · 정당한 사유 감면(지방세기본법 §57①), 고지 뒤 3%·월 0.66%(§55①3·4호)는 반영 안 함 [확인 필요] · 농특세 납부지연 = 국세기본법 §47의4(무신고 가산세 없음 §47의2① 괄호)');
    if (o.pen || o.dueRaw !== o.due) f.push('신고·납부 기한 특례(지방세기본법 §24①) : 토·일, 양력 공휴일(1.1., 3.1., 5.5., 6.6., 8.15., 10.3., 10.9., 12.25. · 2026.5.11.부터 5.1. 노동절, 7.17. 제헌절)과 그 대체공휴일만 자동 — 설·추석·부처님 오신 날·선거일·임시공휴일은 자동 반영 안 됨 — 기한 끝날이 이런 날이면 다음 날로 직접 확인 [확인 필요]');
    if (o.total10 !== o.total) f.push('낼 돈 = 세목마다 10원 미만 버림 ' + won0(o.total10) + '(국고금 관리법 §47①, 지방세기본법 §59) · 원 단위 합계 ' + won0(o.total));
    if (o.t2 && o.t2.extra > 0) f.push('일시적 2주택 기한 안 못 팔면 추가 납부 ' + won0(o.t2.extra) + '(중과 ' + pct(o.t2.heavyRate) + ' − 이번 신고) — 사유발생일부터 60일 안 신고·납부하면 가산세 없음(2026 개정, 「2026 주택과 세금」 p.24)');
    if (I.kind === 'house' && I.adj) f.push('조정대상지역 지정 현황(2025.10.16. 현재 37곳 · 「2026 주택과 세금」 p.308) : 서울 전 지역, 경기 과천·광명·성남 분당·수정·중원·수원 영통·장안·팔달·안양 동안·용인 수지·의왕·하남 — 그 뒤 지정·해제는 국토교통부 공고로 확인');
    if (o.exr && !o.exr.ok) f.push('중과 제외 주택으로 골랐지만 요건 미달 — ' + o.exr.why + ' → 중과 판정에서 빼지 않음');
    if (o.exr && o.exr.ok && ['rural', 'demolish', 'etc', 'popRent'].indexOf(I.ex) >= 0) f.push('중과 제외 주택 요건(용도, 기간 안 멸실·사용·등록 등)은 서류로 확인, 못 맞추면 중과세율로 추징(영 §28의2 각 호 단서)');
    if (o.t2) f.push('일시적 2주택 : ' + o.t2.until.replace(/-/g, '.') + '.까지(신규 주택 취득일부터 ' + o.t2.years + '년) 종전 주택등 처분, 못 팔면 사유발생일부터 60일 안 8%와 차액 신고·납부(2026 개정, 가산세 없음, 「2026 주택과 세금」 p.24, p.47), [확인 필요] 현행 영 §28의5①(2026.10.1. 시행 원문)은 「종전, 신규 모두 조정대상지역이면 2년」, 「2026 주택과 세금」 p.32~33은 「3년」 → 법령 원문 기준으로 둠');
    if (house && c === 'buy' && I.owner !== 'corp' && o.cnt >= 2) f.push('주택 수 ' + o.cnt + ' = 1세대(배우자, 미혼 30세 미만 자녀 포함, 소득 있는 30세 미만 자녀, 65세 이상 부모 동거봉양 합가는 별도 세대) 기준, 주택 수에서 빼는 것 요건 확인(영 §28의3, §28의4, 「2026 주택과 세금」 p.35~44)');
    if (house && c === 'buy' && I.adj) f.push('조정대상지역 여부는 취득일(잔금일) 현재, 지정고시일 전 계약은 지정 전 취득으로 봄, 해제는 잔금일 기준(「2026 주택과 세금」 p.32)');
    if (house && c === 'gift') f.push('증여 과세표준 = 시가인정액(매매사례가액, 감정가액 등, §10의2①), 3억원 판정은 시가표준액(공시가격, 지분 증여도 전체 주택 기준), 증여 중과 판정 때는 1억원 이하 등 중과 제외 주택과 주택 수 제외 규정을 안 씀(「2026 주택과 세금」 p.48~49)');
    if (house && c === 'buy') f.push('배우자, 직계존비속에게서 산 경우 증여로 봄, 대가 지급(소득, 재산 처분 등) 증명 시 유상, 2026 개정 : 대가와 시가인정액 차액이 3억원 이상 또는 30% 이상인 저가 매매는 증여(3.5%, 조정 3억원 이상은 12%)로 봄(§7⑪, 「2026 주택과 세금」 p.24) — 해당하면 원인을 「무상」으로 바꿔 비교');
    if (o.red) {
      if (!o.red.ok) f.push(o.red.n + ' 요건 미달 — ' + o.red.why.join(', ') + ' → 감면 안 함');
      else {
        f.push(o.red.n + ' 요건(무주택, 거주, 1가구 1주택 등)과 3년 안 매각·증여·임대 시 추징(§36의3④, §36의5②) 확인');
        f.push('감면 때 지방교육세는 줄이지 않고 계산(감면율이 아닌 정액 공제 — §151①1호다목1) 문언 「감면율을 정하는 경우」 · 예규, 심판례 못 찾음 · 줄인 값은 [⚠ 두 값])' + (o.nongEx ? '' : ', 농어촌특별세 = 10% 분(표준세율 2% 기준) + 감면세액 20%로 둠 [확인 필요]'));
      }
      if (I.relief === 'first') f.push('생애최초 기한 : 「2026 주택과 세금」 p.52~53 본문은 「~2025.12.31.」, 요약표 p.22와 현행 지특법 §36의3①은 「2028.12.31.까지」 → 법령 원문 기준');
      if (I.relief === 'first' && o.red.joint) f.push('공동 취득 생애최초 : 그 주택 총 감면액 ' + won0(o.red.cut0) + ' 이하(지특법 §36의3②) → 이 사람 한도 ' + won0(o.red.cut) + '(' + o.red.joint + ') · 공동 취득자끼리 나누는 방법은 법에 없음(지분 비율로 봄) → 관할 지자체 확인 · 감면 여부는 사람마다 판단(법제처 22-0447, 2022.11.25.)');
    }
    if (o.lux) f.push('고급주택 요건(시가표준액 9억원 초과 + 면적·시설) 확인, 고급주택 농어촌특별세는 「표준세율 2% + 8%」 × 10%로 계산([확인 필요])');
    if (o.metro) f.push('과밀억제권역 중과 : 법인 설립·전입 5년 안 취득, 대도시 중과 제외 업종(영 §26), 사업용 여부, 산업단지 해당 여부 확인, 책에 사례 없음, 법령 원문만으로 계산(§13①②⑥, §151①1호가목) — [확인 필요]');
    if (o.metro && I.hqLand && (I.metro === 'hq' || I.metro === 'both') && c !== 'new') f.push('§13① 부속토지 : 본점·주사무소 사업용(영 §25 — 사무소용, 복지후생시설 제외) 건축물을 신축·증축하는 경우만 · 토지를 먼저 사고 5년 안에 본점 건축물을 신축하면 §13① 세율로 추징(§16①1호), 이미 §13② 로 낸 토지는 차액만 추가(조심 2020지0532, 2021.06.24.) · 본점용·다른 용도 겸용이면 부속토지를 면적으로 안분 [확인 필요]');
    if (!house && c === 'buy' && I.owner === 'corp' && !I.metro) f.push('법인이 대도시(수도권 과밀억제권역)에서 설립 5년 안이면 §13② 중과 여부 확인');
    if (!house) f.push('주택 외 세율 = 법령 원문(§11①, §151, 농특세법 §5)으로 계산');
    if (o.I.share < 100) f.push('지분 취득 : 세율 판정은 전체 주택 가액, 과세표준은 지분만큼으로 둠(§11①8호 후단은 시가표준액 비율로 환산 — 직접 확인)');
    if (house && o.nongEx && I.area > 0) f.push('국민주택규모 = 전용 85㎡(수도권 밖 도시지역 아닌 읍·면 100㎡, 주택법 §2 6호), 부속토지는 용도지역별 배율 안만 비과세(농특세법 시행령 §4⑤)');
    f.push('끝수 : 원 미만 버림, 납부할 세액은 세목마다 10원 미만 버림 반영, 지방교육세 조례 가감(§151②)은 반영 안 함');
    return f;
  }

  
  function split(tot, hb, hl, cb, cl) {
    var h = hb + hl, cm = cb + cl, all = h + cm; if (!(all > 0)) return null;
    var hEx = Math.floor(tot * h / all), cEx = tot - hEx;
    var hP = Math.round(h * 1000 / all), cP = 1000 - hP;   
    return { h: h, c: cm, all: all, hEx: hEx, cEx: cEx, hP: hP, cP: cP, hBook: Math.round(tot * hP / 1000), cBook: Math.round(tot * cP / 1000) };
  }

  
  
  
  function sumRate(o) {
    o = o || {};
    var r = calc({ kind: o.kind || 'land', cause: o.cause || 'buy', owner: o.owner || 'person', metro: o.metro || '', hqLand: !!o.hqLand, adj: !!o.adj, std: o.std || 0,
      area: o.area || 0, nH: o.nH || 0, price: o.price || 1000000000, date: o.date || '2026-01-01' });
    if (r.err) throw new Error('ACQ.sumRate: ' + r.err.join(', '));
    var D = 100 * P;
    return { sum: r.sumRate / D, main: r.rate / D, edu: r.eRate / D, nong: r.nRate / D };
  }

  
  
  function xlTable() {
    var D = 100 * P, r = function (v) { return v / D; };
    return [
      ['G', '세율'], ['BASE', '중과기준세율', '§6 19호', r(R.base), 'r'],
      ['HLO', '주택 유상 6억원 이하', '§11①8호가목', r(R.hLo), 'r'], ['HHI', '주택 유상 9억원 초과', '§11①8호다목', r(R.hHi), 'r'],
      ['LO', '주택 유상 구간 아래(이하)', '§11①8호', R.lo, 'w'], ['HI', '주택 유상 구간 위(이하)', '§11①8호', R.hi, 'w'],
      ['HRDIV', '6억~9억 구간식 나누는 값(3억원)', '§11①8호나목 (가액 × 2/3억원 − 3) × 1/100', R.hrDiv, 'w'], ['HRSUB', '6억~9억 구간식 빼는 값', '§11①8호나목', R.hrSub, 'n'],
      ['SBUY', '주택 외 유상', '§11①7호나목', r(R.sBuy), 'r'], ['SBUYF', '농지 유상', '§11①7호가목', r(R.sBuyFarm), 'r'],
      ['SGIFT', '무상취득(증여)', '§11①2호', r(R.sGift), 'r'], ['SINH', '상속', '§11①1호나목', r(R.sInh), 'r'], ['SINHF', '농지 상속', '§11①1호가목', r(R.sInhFarm), 'r'],
      ['SNEW', '원시취득(신축)', '§11①3호', r(R.sNew), 'r'],
      ['G', '중과, 특례'], ['HEAVYSTD', '중과 산식 표준세율(1천분의 40)', '§13의2①②', r(R.heavyStd), 'r'], ['H8ADD', '8% 중과 = 중과기준세율 × 2', '§13의2①2호', r(R.h8Add), 'r'],
      ['H12ADD', '12% 중과 = 중과기준세율 × 4', '§13의2①1·3호, ②', r(R.h12Add), 'r'], ['LUXADD', '고급주택 + 중과기준세율 × 4', '§13⑤3호', r(R.luxAdd), 'r'],
      ['HQADD', '과밀억제권역 본점 신축 + 중과기준세율 × 2', '§13①', r(R.hqAdd), 'r'], ['METROMUL', '대도시 법인 표준세율 배수', '§13②⑥', R.metroMul, 'n'],
      ['ESTSUB', '대도시 법인 빼는 세율(중과기준세율 × 2)', '§13②', r(R.estSub), 'r'], ['NSTD', '농특세 계산용 표준세율', '농특세법 §5①6호', r(R.nongStd), 'r'],
      ['GIFTHEAVY', '무상 중과 시가표준액(이상)', '영 §28의6①', R.giftHeavy, 'w'], ['LOWSTD', '무상 시가표준액 선택 가능(이하)', '§10의2②2호, 영 §14의2', R.lowStdMax, 'w'],
      ['NONGAREA', '농특세 비과세 국민주택규모(㎡ 이하)', '농특세법 §4 11호', R.nongArea, 'n'],
      ['G', '감면'], ['RMAX', '생애최초, 출산·양육 취득당시가액(이하)', '지특법 §36의3①, §36의5①', R.reliefMax, 'w'], ['FCUT', '생애최초 감면 한도', '지특법 §36의3①2호', R.firstCut, 'w'],
      ['FSMALL', '생애최초 소형주택 감면 한도', '지특법 §36의3①1호', R.firstSmall, 'w'], ['BCUT', '출산·양육 감면 한도', '지특법 §36의5①', R.birthCut, 'w'],
      ['G', '가산세'], ['PNO', '무신고', '지방세기본법 §53①', R.penNo, 'p'], ['PNOF', '무신고(부정행위)', '지방세기본법 §53②', R.penNoFraud, 'p'],
      ['PU', '과소신고', '지방세기본법 §54①', R.penUnder, 'p'], ['PUF', '과소신고(부정행위)', '지방세기본법 §54②', R.penUnderFraud, 'p'],
      ['PDAY', '납부지연 1일(분자)', '지방세기본법 §55①1호, 영 §34①', R.penDay, 'n'], ['PDAYD', '납부지연 1일(분모)', '영 §34①', R.penDayD, 'n'],
      ['PCAP', '납부지연 한도(미납세액의)', '지방세기본법 §55①', R.penCap, 'p'], ['PSELL', '신고 없이 매각(산출세액의)', '§21②', R.penSell, 'p']
    ].map(function (a) { return a.length === 2 ? { sec: a[1] } : { k: a[0], n: a[1], law: a[2], v: a[3], fmt: a[4] }; });
  }

  
  
  
  function tradeBase(o) {
    o = o || {}; var n = function (k) { return Math.max(0, Math.round(+o[k] || 0)); }, mvIn = n('mvIn');
    if (o.type === 'dpay') { var dv = n('dpay') + n('payOut'), b1 = Math.max(dv, mvIn);
      return { base: b1, a: dv, b: mvIn, why: '대물변제 취득당시가액 = 대물변제액 ' + won0(dv) + (dv < mvIn ? ' < 시가인정액 → 시가인정액 ' + won0(mvIn) : ''), law: '영 §18의4①1호가목' }; }
    var out = Math.max(0, n('mvOut') + n('payOut') + n('debtIn') - n('payIn') - n('debtOut')), b2 = Math.max(mvIn, out);
    return { base: b2, a: mvIn, b: out, why: '교환 취득당시가액 = MAX(받는 부동산 시가인정액 ' + won0(mvIn) + ', 내주는 부동산 시가인정액 ± 정산금·채무 ' + won0(out) + ') = ' + won0(b2), law: '영 §18의4①1호나목' };
  }

  return { R: R, P: P, calc: calc, tradeBase: tradeBase, xlTable: xlTable, burden: burden, penalty: penalty, selfCheck: selfCheck, HXN: HXN, houseRate: houseRate, split: split, pct: pct, addY: addY, monthEndPlus: monthEndPlus, addDays: addDays, sumRate: sumRate, won0: won0 };
})();
if (typeof module !== 'undefined') module.exports = ACQ;
