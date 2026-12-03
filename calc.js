/* 단지 리포트 계산 묶음 — 엔진(engine/*.js · 세금 계산 엔진 원본 글자 그대로)만 부른다. 손계산 없음.
   브라우저와 대조 시험(node vm)이 같은 파일을 쓴다. 금액 = 원, 날짜 = YYYY-MM-DD */
var DANJI_CALC = (function () {
  'use strict';
  function n(v) { v = +v; return isFinite(v) ? v : 0; }

  /* 1. 매도 — 주택 양도소득세(지방소득세 포함) · HTX.calc 그대로 */
  function sell(o) {
    var I = { kind: 'house', sale: Math.round(n(o.sale)), acq: Math.round(n(o.acq)), acqDate: o.acqDate, saleDate: o.saleDate, exp: Math.round(n(o.exp)),
      count: Math.max(1, Math.round(n(o.count) || 1)), temp2: !!o.temp2, resY: Math.floor(n(o.resY)), resM: 0, adjSale: !!o.adjSale, adjAcq: !!o.adjAcq };
    if (o.whole) I.whole = Math.round(n(o.whole));
    var r = HTX.calc(I);
    if (!r || r.err) return { err: (r && r.err) || ['계산 못 함'] };
    var x = r.res || {};
    return { total: x.total10 != null ? x.total10 : x.total, nat: x.nat, loc: x.loc, exempt: !!(x.exempt || (x.total === 0 && x.gain > 0 && !x.taxGain)), loss: !!x.loss,
      rate: x.rate && x.rate.n ? x.rate.n : '', hold: x.holdY, flags: r.flags || [], checks: r.checks || [], dual: r.dual || [], I: I };
  }

  /* 2. 매수 — 취득세(지방교육세, 농특세 포함) · ACQ.calc 그대로 */
  function buy(o) {
    var I = { kind: 'house', cause: 'buy', owner: o.corp ? 'corp' : 'person', date: o.date, adj: !!o.adj, cap: o.cap !== false,
      price: Math.round(n(o.price)), area: n(o.area), nH: Math.round(n(o.nH)), temp2: !!o.temp2 };
    if (o.first) I.relief = 'first';
    var r = ACQ.calc(I);
    if (!r || r.err) return { err: (r && r.err) || ['계산 못 함'] };
    return { total: r.total, acq: r.acq, edu: r.edu, nong: r.nongT, rate: ACQ.pct(r.sumRate), mode: r.mode, red: r.red && r.red.ok ? r.red : null, flags: r.flags || [], I: I };
  }

  /* 3. 보유 — 재산세(도시지역분, 지방교육세) + 종부세(농특세) · JBS.report 그대로 · 2026년분 현행, 2027년 이후 현행 / 개편안(정부안) 두 값 */
  function hold(o) {
    var objs = (o.prices || []).filter(function (p) { return n(p) > 0; }).map(function (p) {
      return { type: 'house', price: Math.round(n(p)), land: 0, share: 1, owner: 'me', elect: true, ex: '', adj: !!o.adj, resid: false };
    });
    if (!objs.length) return { err: ['공시가격 없음'] };
    var R = JBS.report({ base: { owner: '개인', age: n(o.age), hold: n(o.hold), resid: 0, prev: null, multi: '산식', jointPayer: 'me', nonres: false },
      objs: objs, sp: { age: 0, hold: 0, resid: 0 }, yo: { g: 0.03, gb: 0, fmvAdd: {}, keepSpecial: false } });
    if (!R || R.err) return { err: (R && R.err) || ['계산 못 함'] };
    var row = function (rows, y) { for (var i = 0; i < rows.length; i++) if (rows[i].year === y) return rows[i]; return null; };
    var y = {};
    [2026, 2027, 2028].forEach(function (k) { var c = row(R.cur.rows, k), f = row(R.reform.rows, k); y[k] = { cur: c ? c.total : null, curJ: c ? c.jbsPay : null, ref: f ? f.total : null, refJ: f ? f.jbsPay : null }; });
    return { judge: R.judge, now: R.now, y: y, flags: R.flags || [], dual: R.dual || [] };
  }

  /* 4. 팔기 vs 증여 vs 부담부증여 — 부모(1채 또는 2채 보유) → 성년 자녀 1명(무주택)
     팔기 = 양도세(HTX) / 증여 = 증여세(IGTC.gift) + 자녀 취득세(ACQ.calc 증여)
     부담부증여 = 부모 양도세(HTX · 채무분 : 양도가액 = 채무, 취득가액 = 취득가 × 채무 ÷ 증여가액, 고가 판정 = 집 전체)
                + 자녀 증여세(IGTC.gift 채무 차감) + 자녀 취득세(ACQ.burden) — 서버 부담부증여 계산(house-burden)과 같은 조립 */
  function compare(o) {
    var V = Math.round(n(o.value)), D = Math.min(Math.round(n(o.debt)), V), A = Math.round(n(o.acq));
    var base = { acqDate: o.acqDate, saleDate: o.date, resY: o.resY, adjSale: o.adj, adjAcq: o.adjAcq, temp2: false };
    var out = {};
    [1, 2].forEach(function (cnt) {
      var s = sell(Object.assign({}, base, { sale: V, acq: A, exp: o.exp, count: cnt }));
      var gTax = IGTC.gift({ amount: V, rel: 'child' });
      var gAcq = ACQ.calc({ kind: 'house', cause: 'gift', owner: 'person', date: o.date, adj: !!o.adj, cap: o.cap !== false, price: V, std: Math.round(n(o.std)), area: n(o.area), nH: 0, donorOne: cnt === 1 });
      var bx = D > 0 ? sell(Object.assign({}, base, { sale: D, acq: Math.round(A * D / V), exp: 0, count: cnt, whole: V })) : { total: 0 };
      var bTax = IGTC.gift({ amount: V, debt: D, rel: 'child' });
      var bAcq = ACQ.burden({ kind: 'house', owner: 'person', price: V, debt: D, std: Math.round(n(o.std)), adj: !!o.adj, cap: o.cap !== false, area: n(o.area), date: o.date, nH: 0, donorOne: cnt === 1 });
      var pick = function (t) { return t ? (t.payableTax != null ? t.payableTax : 0) : 0; };
      out[cnt] = {
        팔기: { 양도세: s.err ? null : s.total, 증여세: 0, 취득세: 0 },
        증여: { 양도세: 0, 증여세: pick(gTax), 취득세: gAcq.err ? null : gAcq.total },
        부담부증여: { 양도세: bx.err ? null : bx.total, 증여세: pick(bTax), 취득세: bAcq.err ? null : bAcq.total },
      };
      ['팔기', '증여', '부담부증여'].forEach(function (k) { var r = out[cnt][k]; r.합계 = (r.양도세 || 0) + (r.증여세 || 0) + (r.취득세 || 0); });
    });
    return out;
  }

  /* 5. 대출 한도 — LOAN 그대로 */
  function loan(o) {
    var I = { price: Math.round(n(o.price)), income: Math.round(n(o.income)), own: Math.round(n(o.own)), cap: o.cap !== false, reg: !!o.reg, buyer: o.buyer || 'none',
      rate: n(o.rate), years: n(o.years) || 30, method: 'equal', rateType: o.rateType || 'mixed', fixYears: 5, sector: 'bank', existing: [] };
    var c = LOAN.calc(I), need = LOAN.incomeNeeded(I), mp = LOAN.maxPrice(I);
    return { calc: c, need: need, max: mp, I: I };
  }
  return { sell: sell, buy: buy, hold: hold, compare: compare, loan: loan };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DANJI_CALC;
