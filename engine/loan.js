







var LOAN = (function () {
  var EOK = 1e8;
  var R = {
    asOf: '2026-12-03',
    
    ltv: {
      reg:    { none: 0.40, first: 0.70, one: 0.40, multi: 0.00 },   
      capNon: { none: 0.70, first: 0.70, one: 0.70, multi: 0.00 },   
      local:  { none: 0.70, first: 0.80, one: 0.70, multi: 0.60 }    
    },
    
    capTiers: [[15 * EOK, 6 * EOK], [25 * EOK, 4 * EOK], [Infinity, 2 * EOK]],
    dsr: { bank: 0.40, nonbank: 0.50 },     
    dsrFloor: 1 * EOK,                      
    
    stress: { base: 1.5, capReg: 3.0, local: 0.75 },
    
    
    stressW: { var: 1.0, fixed: 0.0 },
    stressMix: { cap: { mixed: [0.8, 0.6, 0.4, 0], periodic: [0.4, 0.3, 0.2, 0.2] }, local: { mixed: [0.6, 0.4, 0.2, 0], periodic: [0.3, 0.2, 0.1, 0.1] } },
    bulletYears: 10,                        
    creditYears: 5,                         
    src: ['금융위원회 보도자료 2025.6.27.(fsc.go.kr/no010101/84824)', '금융위원회 보도자료 2025.10.15.(fsc.go.kr/no010101/85432)', '금융위원회 스트레스 DSR 3단계 안내 2025.7.1.(fsc.go.kr/edu/news/84634)', '금융위원회 2026.8.13. 가계부채 종합대책(fsc.go.kr/no040000?cnId=3374)'],
    unsure: ['DSR 적용 대상(총대출 1억 초과), 원리금 산정 별표 현행 원문 못 봄', '생애최초 규제지역 70% = 금융위 FAQ, 기사 기준', '지방 스트레스 0.75%p 유예 2026.12.31. 뒤 방침 못 찾음']
  };

  function num(v, d) { v = +v; return isFinite(v) ? v : (d || 0); }
  
  function annualPay(L, rate, years, method) {
    var i = rate / 100 / 12, n = Math.round(years * 12);
    if (L <= 0) return 0;
    if (method === 'principal') {             
      var p = L / n, s = 0;
      for (var k = 0; k < 12 && k < n; k++) s += p + (L - p * k) * i;
      return s;
    }
    if (method === 'bullet') {                
      return L * rate / 100 + L / Math.min(years, R.bulletYears);
    }
    if (i === 0) return L / n * 12;           
    var m = L * i / (1 - Math.pow(1 + i, -n));
    return m * 12;
  }
  
  function principalFor(A, rate, years, method) {
    if (A <= 0) return 0;
    var one = annualPay(1e8, rate, years, method) / 1e8;    
    return A / one;
  }
  function existingAnnual(list) {
    var s = 0, rows = [];
    (list || []).forEach(function (x) {
      var t = x.type || 'other', bal = num(x.bal), r = num(x.rate), y = num(x.years, 1), a;
      if (x.annual != null) a = num(x.annual);
      else if (t === 'credit') a = bal / R.creditYears + bal * r / 100;
      else if (t === 'jeonse') a = bal * r / 100;                   
      else a = annualPay(bal, r, y, x.method || 'equal');
      s += a; rows.push({ type: t, bal: bal, annual: a });
    });
    return { sum: s, rows: rows };
  }
  function region(o) { return o.reg ? 'reg' : (o.cap ? 'capNon' : 'local'); }
  
  function stressAdd(o) {
    var capArea = !!(o.reg || o.cap), b = capArea ? Math.max(R.stress.base, R.stress.capReg) : R.stress.local;   
    if (o.stress != null) b = num(o.stress);
    var t = o.rateType || 'var', w;
    if (R.stressW[t] != null) w = R.stressW[t];
    else {
      var sh = num(o.fixYears, 5) / num(o.years, 30), k = sh < 0.3 ? 0 : sh < 0.5 ? 1 : sh < 0.7 ? 2 : 3;
      var tab = R.stressMix[capArea ? 'cap' : 'local'][t] || [1, 1, 1, 1];
      w = tab[k];
    }
    return { base: b, w: w, add: b * w };
  }
  function capAmt(price, o) {
    if (!(o.cap || o.reg)) return Infinity;
    for (var k = 0; k < R.capTiers.length; k++) if (price <= R.capTiers[k][0]) return R.capTiers[k][1];
    return R.capTiers[R.capTiers.length - 1][1];
  }
  function ltvOf(o) {
    var t = R.ltv[region(o)], b = o.buyer || 'none';
    return o.ltv != null ? num(o.ltv) : (t[b] != null ? t[b] : t.none);
  }
  
  
  
  
  function calc(o) {
    o = o || {};
    var price = num(o.price), inc = num(o.income), rate = num(o.rate, 4.0), years = num(o.years, 30), method = o.method || 'equal';
    var steps = [], flags = [], err = [];
    if (!(price > 0)) err.push('price(주택 가격)');
    if (err.length) return { err: err };
    var ltv = ltvOf(o), ltvAmt = Math.floor(price * ltv + 1e-6);   
    var cap = capAmt(price, o);
    var dsrR = o.dsr != null ? num(o.dsr) : R.dsr[o.sector === 'nonbank' ? 'nonbank' : 'bank'];
    var st = stressAdd(o), rs = rate + st.add;
    var ex = existingAnnual(o.existing);
    var room = inc * dsrR - ex.sum;
    var dsrAmt = room > 0 ? Math.floor(principalFor(room, rs, years, method)) : 0;
    var ltvCap = Math.min(ltvAmt, cap);
    var exBal = (o.existing || []).reduce(function (s, x) { return s + num(x.bal); }, 0);
    var dsrApplies = ltvCap + exBal > R.dsrFloor;
    var maxLoan = Math.min(ltvCap, dsrApplies ? dsrAmt : Infinity);
    
    if (!dsrApplies) flags.push('총대출 ' + Math.round((ltvCap + exBal) / 1e4).toLocaleString('ko-KR') + '만원 = 1억 이하 → DSR 안 봄');
    maxLoan = Math.max(0, Math.floor(maxLoan / 1e6) * 1e6);   
    var bind = maxLoan >= ltvCap - 1e6 ? (cap < ltvAmt ? '금액 상한' : 'LTV') : 'DSR';
    if (ltv === 0) bind = 'LTV 0%(주담대 불가)';
    var pay = annualPay(maxLoan, rate, years, method);
    var own = num(o.own);
    steps.push({ n: 'LTV 한도', v: ltvAmt, s: '가격 ' + price + ' × ' + (ltv * 100) + '% (' + region(o) + ', ' + (o.buyer || 'none') + ')' });
    steps.push({ n: '금액 상한', v: cap, s: cap === Infinity ? '해당 없음(수도권·규제지역 밖)' : '수도권·규제지역 시가 구간별' });
    steps.push({ n: 'DSR 여유 원리금', v: room, s: '연소득 ' + inc + ' × ' + (dsrR * 100) + '% − 기존 원리금 ' + Math.round(ex.sum) });
    steps.push({ n: '스트레스 금리', v: rs, s: '약정 ' + rate + '% + ' + st.base + '%p × ' + (st.w * 100) + '%' });
    steps.push({ n: 'DSR 한도', v: dsrAmt, s: years + '년 ' + method + ' 스트레스 금리로 역산' });
    steps.push({ n: '최대 대출', v: maxLoan, s: '작은 값 = ' + bind });
    return {
      price: price, ltv: ltv, ltvAmt: ltvAmt, cap: cap, ltvCap: ltvCap, dsr: dsrR, stress: st, stressRate: rs,
      existing: ex, room: room, dsrAmt: dsrAmt, dsrApplies: dsrApplies, maxLoan: maxLoan, bind: bind,
      firstYearPay: pay, monthlyPay: pay / 12, own: own, budget: maxLoan + own, need: Math.max(0, price - maxLoan),
      short: Math.max(0, price - maxLoan - own), steps: steps, flags: flags.concat(R.unsure)
    };
  }
  
  function incomeNeeded(o) {
    var c = calc(Object.assign({}, o, { income: 1e12 }));
    if (c.err) return c;
    var L = o.loan != null ? Math.min(num(o.loan), c.ltvCap) : c.ltvCap;
    var st = c.stressRate, ex = existingAnnual(o.existing).sum;
    var A = annualPay(L, st, num(o.years, 30), o.method || 'equal');
    var inc = (A + ex) / c.dsr;
    return { loan: L, stressRate: st, annualStress: A, income: Math.ceil(inc / 1e5) * 1e5, cash: c.price - L, ltvCap: c.ltvCap };
  }
  
  function maxPrice(o) {
    var lo = 0, hi = 200 * EOK;
    for (var k = 0; k < 80; k++) {
      var mid = (lo + hi) / 2, c = calc(Object.assign({}, o, { price: mid }));
      if (c.maxLoan + num(o.own) >= mid) lo = mid; else hi = mid;
    }
    var p = Math.floor(lo / 1e6) * 1e6, c2 = calc(Object.assign({}, o, { price: p }));
    return { price: p, loan: c2.maxLoan, bind: c2.bind };
  }
  return { R: R, calc: calc, annualPay: annualPay, principalFor: principalFor, incomeNeeded: incomeNeeded, maxPrice: maxPrice, existingAnnual: existingAnnual, capAmt: capAmt, ltvOf: ltvOf };
})();
if (typeof module !== 'undefined') module.exports = LOAN;
