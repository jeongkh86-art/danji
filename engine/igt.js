








var IGT = (function () {
  var R = {
    
    rate: [[0, 0.10, 0], [100000000, 0.20, 10000000], [500000000, 0.30, 60000000], [1000000000, 0.40, 160000000], [3000000000, 0.50, 460000000]],
    minBase: 500000,                                      
    report: 0.03,                                         
    skip: { normal: 0.30, large: 0.40, over: 2000000000 }, 
    
    giftDed: { spouse: 600000000, adult: 50000000, minor: 20000000, relative: 10000000, other: 0, marriageBirth: 100000000 },
    
    inh: { basic: 200000000, child: 50000000, lump: 500000000, spouseMin: 500000000, spouseMax: 3000000000,
           finFloor: 20000000, finRate: 0.20, finMax: 200000000, houseMax: 600000000 },
    
    special: { deduct: 1000000000, lowLimit: 12000000000, low: 0.10, high: 0.20 },
    
    startup: { deduct: 500000000, rate: 0.10, limit: 5000000000, limitHire: 10000000000 },
    
    
    
    bizInh: [[10, 30000000000], [20, 40000000000], [30, 60000000000]],
    bizInhReform: { from: 2027, fromDate: '2027-07-01', perYear: 2000000000, cap: 100000000000, minYears: 20, fullYears: 30, follow: 10 },
    bizInhFollow: 5,   
    
    rentRate: 0.12,   
    excludedDed: 30000000, feeMax: { appraisal: 5000000, stockEval: 10000000 }
  };
  
  function rateTax(base, T) {
    T = T || R.rate;
    if (!(base > 0)) return { rate: 0, deduct: 0, tax: 0 };
    for (var i = 0; i < T.length; i++) {
      var lim = T[i + 1] ? T[i + 1][0] : Infinity;
      if (base <= lim) return { rate: T[i][1], deduct: T[i][2], tax: base * T[i][1] - T[i][2] };
    }
  }
  
  
  function bizInhCap(years) {
    var c = 0;
    for (var i = 0; i < R.bizInh.length; i++) if (years >= R.bizInh[i][0]) c = R.bizInh[i][1];
    return c;
  }
  
  function bizInhCapReform(years) {
    var F = R.bizInhReform, y = Math.floor((+years || 0) + 1e-9);
    return y >= F.minYears ? Math.min(y * F.perYear, F.cap) : 0;
  }
  
  function bizInhReformOn(ymd) { return !!ymd && String(ymd).slice(0, 10) >= R.bizInhReform.fromDate; }
  
  function bizInhCapAt(years, ymd) { return bizInhReformOn(ymd) ? bizInhCapReform(years) : bizInhCap(years); }
  
  function bizInhRule(years, ymd) {
    var F = R.bizInhReform, on = bizInhReformOn(ymd), y = Math.floor((+years || 0) + 1e-9);
    return on ? { reform: true, min: F.minYears, follow: F.follow + Math.max(0, F.fullYears - y), cap: bizInhCapReform(y) }
              : { reform: false, min: R.bizInh[0][0], follow: R.bizInhFollow, cap: bizInhCap(y) };
  }
  
  function xlRate(ref, T) {
    T = T || R.rate; var f = '', cl = '';
    for (var i = 0; i < T.length; i++) {
      var term = ref + '*' + T[i][1] + (T[i][2] ? '-' + T[i][2] : '');
      if (i === T.length - 1) { f += term; break; }
      f += 'IF(' + ref + '<=' + T[i + 1][0] + ',' + term + ','; cl += ')';
    }
    return f + cl;
  }
  function belowMin(base) { return base > 0 && base < R.minBase; }
  
  function skipRate(minor, amount) { return (minor && amount > R.skip.over) ? R.skip.large : R.skip.normal; }
  
  function specialTax(base, lowLimit) {
    var L = (typeof lowLimit === 'number') ? lowLimit : R.special.lowLimit;
    var low = Math.min(base, L), high = Math.max(0, base - low);
    return low * R.special.low + high * R.special.high;
  }
  
  function finDeduct(net) {
    if (!(net > 0)) return 0;
    if (net <= R.inh.finFloor) return net;
    return Math.min(Math.max(net * R.inh.finRate, R.inh.finFloor), R.inh.finMax);
  }
  
  function spouseDed(actual, limit) {
    return Math.min(Math.max(actual, R.inh.spouseMin), Math.max(limit, R.inh.spouseMin), R.inh.spouseMax);
  }
  
  function lumpSum(personal, soleSpouse) { return soleSpouse ? personal : Math.max(personal, R.inh.lump); }
  
  function houseDed(x) { return Math.min(x, R.inh.houseMax); }
  
  function reinheritRate(years) { return years > 10 ? 0 : (years <= 1 ? 1 : 1 - 0.1 * (Math.ceil(years) - 1)); }
  
  
  
  
  function legalShares(o) {
    o = o || {};
    var k = Math.max(0, Math.round(o.kids || 0)), p = Math.max(0, Math.round(o.parents || 0));
    var n = k > 0 ? k : p, w = k > 0 ? 'kids' : (p > 0 ? 'parents' : '');
    var sp = o.spouse ? 1.5 : 0, tot = sp + n;
    if (!(tot > 0)) return { spouse: 0, each: 0, with: w };
    return { spouse: sp / tot, each: n > 0 ? 1 / tot : 0, with: w };
  }
  
  
  function deemedInsurance(amount, paidBy, totalPremium) {
    if (!(totalPremium > 0)) return 0;
    return Math.max(0, amount) * Math.min(1, Math.max(0, paidBy) / totalPremium);
  }
  
  
  
  function insuranceGift(o) {
    o = o || {};
    var b = Math.max(0, o.benefit || 0), T = o.totalPremium || 0;
    var no1 = deemedInsurance(b, o.otherPaid || 0, T);
    var no2 = (o.giftedPaid > 0) ? Math.max(0, deemedInsurance(b, o.giftedPaid, T) - o.giftedPaid) : 0;
    return { no1: no1, no2: no2, value: no1 + no2 };
  }
  
  
  
  function giftBase(o) {
    o = o || {};
    var a = Math.max(0, o.amount || 0), t = o.type || 'normal';
    var pre = t === 'excluded' ? Math.max(0, a - R.excludedDed) : (t === 'normal' ? Math.max(0, a - Math.max(0, o.deduction || 0)) : a);
    var fee = Math.min(R.feeMax.appraisal, Math.max(0, o.appraisalFee || 0));
    (o.stockEvalFees || []).forEach(function (f) { fee += Math.min(R.feeMax.stockEval, Math.max(0, f || 0)); });
    return { beforeFee: pre, fee: fee, base: Math.max(0, pre - fee) };
  }
  
  
  function inKindLimit(o) {
    o = o || {};
    var byRatio = o.estate > 0 ? (o.tax || 0) * (o.reSec || 0) / o.estate : 0;
    var byFin = (o.tax || 0) - (o.financial || 0) - (o.listed || 0);
    return { byRatio: byRatio, byFin: byFin, limit: Math.max(0, Math.min(byRatio, byFin)) };
  }
  
  function inKindUnlisted(o) {
    o = o || {};
    var other = Math.max(0, o.otherEstate || 0);
    return { otherEstate: other, able: Math.max(0, (o.tax || 0) - other) };
  }
  
  
  function inKindPrice(price, steps) {
    var p = price;
    (steps || []).forEach(function (s) {
      p = Math.floor(s.type === 'paid' ? (p + (s.pay || 0) * s.ratio) / (1 + s.ratio) : p / (1 + s.ratio));
    });
    return p;
  }
  
  
  function dueDate(kind, y, m, d, o) {
    o = o || {};
    var add = kind === 'gift' ? 3 : (o.abroad ? 9 : 6);
    var t = new Date(Date.UTC(y, m - 1 + add + 1, 0));   
    if (o.weekend) { while (t.getUTCDay() === 0 || t.getUTCDay() === 6) t = new Date(t.getTime() + 86400000); }
    return t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate();
  }
  
  
  function useRefund(tax, from, to) {
    var F = Date.UTC(from[0], from[1] - 1, from[2]), E = Date.UTC(to[0], to[1] - 1, to[2] + 1);   
    var mo = (to[0] - from[0]) * 12 + (to[1] - from[1]);
    while (mo > 0 && Date.UTC(from[0], from[1] - 1 + mo, from[2]) > E) mo--;
    if (Date.UTC(from[0], from[1] - 1 + mo, from[2]) < E) mo++;   
    return { months: mo, refund: Math.max(0, tax) * mo / 60 };
  }
  
  
  
  
  function securedValue(o) {
    o = o || {};
    var rentConv = (o.deposit || 0) + (o.monthlyRent || 0) * 12 / R.rentRate;
    var base = o.market > 0 ? o.market : Math.max(o.std || 0, (o.deposit || o.monthlyRent) ? rentConv : 0);
    var collat = (o.securedDebt || 0) + (o.lease || 0);
    return { rentConv: rentConv, base: base, collat: collat, value: Math.max(base, collat) };
  }
  
  function divDiff(par, rate, days, shares) { return (par || 0) * (rate || 0) * (days || 0) / 365 * (shares == null ? 1 : shares); }
  
  
  function convBond(o) {
    o = o || {};
    var accrued = (o.face || 0) * (o.rate || 0) * (o.days || 0) / (o.yearDays || 365);
    var bond = (o.face || 0) + accrued;
    var stock = o.convShares ? o.convShares * (o.price || 0) - (o.divDiff || 0) : 0;
    return { accrued: accrued, bond: bond, stock: stock, value: Math.max(bond, stock) };
  }
  
  function warrantValue(price, strike, shares) { return Math.max(0, (price || 0) - (strike || 0)) * (shares || 0); }
  
  function irr(flows) {
    var lo = -0.99, hi = 10;
    var npv = function (r) { return flows.reduce(function (s, c, t) { return s + c / Math.pow(1 + r, t); }, 0); };
    for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (npv(mid) > 0) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  
  function cryptoDayAvg(list) { var a = (list || []).filter(function (x) { return x > 0; }); return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  
  
  function splitDeduction(amounts, ded) {
    var s = 0; (amounts || []).forEach(function (a) { s += Math.max(0, a || 0); });
    return (amounts || []).map(function (a) { return s > 0 ? ded * Math.max(0, a || 0) / s : 0; });
  }
  
  
  
  function startupTax(amount, prior, hire10) {
    var S = R.startup, lim = hire10 ? S.limitHire : S.limit;
    function t(x) { var b = Math.max(0, Math.min(x, lim) - S.deduct); return b * S.rate; }
    var p = Math.max(0, prior || 0), tot = p + Math.max(0, amount || 0);
    var inLim = Math.min(tot, lim);
    return { total: tot, inLimit: inLim, over: Math.max(0, tot - lim), base: Math.max(0, inLim - S.deduct),
             tax: t(tot), taxNow: t(tot) - t(p) };
  }
  
  
  
  
  function giftCreditByHeir(o) {
    var H = o.heirs || [], gb = 0, es = 0;
    H.forEach(function (h) { gb += Math.max(0, h.giftBase || 0); es += Math.max(0, h.estate || 0); });
    var rest = Math.max(0, (o.taxBase || 0) - gb), total = 0;
    var rows = H.map(function (h) {
      var direct = Math.max(0, h.giftBase || 0), indirect = es > 0 ? rest * Math.max(0, h.estate || 0) / es : 0;
      var base = direct + indirect, tax = (o.taxBase > 0) ? (o.calcTax || 0) * base / o.taxBase : 0;
      var cap = base > 0 ? tax * direct / base : 0, credit = Math.min(Math.max(0, h.giftTax || 0), cap);
      total += credit;
      return { direct: direct, indirect: indirect, base: base, tax: tax, cap: cap, credit: credit };
    });
    return { rows: rows, credit: total };
  }
  
  
  function netWithdrawal(o) {
    o = o || {};
    var reinv = Math.max(0, (o.deposited || 0) - (o.notReinvested || 0));
    return Math.max(0, (o.withdrawn || 0) - reinv);
  }
  return { R: R, rateTax: rateTax, bizInhCap: bizInhCap, bizInhCapReform: bizInhCapReform, bizInhReformOn: bizInhReformOn, bizInhCapAt: bizInhCapAt, bizInhRule: bizInhRule, xlRate: xlRate, belowMin: belowMin, skipRate: skipRate, specialTax: specialTax, finDeduct: finDeduct,
    spouseDed: spouseDed, lumpSum: lumpSum, houseDed: houseDed, reinheritRate: reinheritRate,
    legalShares: legalShares, deemedInsurance: deemedInsurance, insuranceGift: insuranceGift, netWithdrawal: netWithdrawal,
    securedValue: securedValue, divDiff: divDiff, convBond: convBond, warrantValue: warrantValue, irr: irr, cryptoDayAvg: cryptoDayAvg,
    inKindLimit: inKindLimit, inKindUnlisted: inKindUnlisted, inKindPrice: inKindPrice, dueDate: dueDate, useRefund: useRefund,
    giftBase: giftBase, splitDeduction: splitDeduction, startupTax: startupTax, giftCreditByHeir: giftCreditByHeir };
})();
if (typeof module !== 'undefined' && module.exports) module.exports.IGT = IGT;
