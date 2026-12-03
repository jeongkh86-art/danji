





var CGT = (function () {
  var R = {
    
    basic: [[0, 0.06, 0], [14000000, 0.15, 1260000], [50000000, 0.24, 5760000], [88000000, 0.35, 15440000],
            [150000000, 0.38, 19940000], [300000000, 0.40, 25940000], [500000000, 0.42, 35940000], [1000000000, 0.45, 65940000]],
    
    shortLand: [50, 40],
    shortHouse: [70, 60],
    
    lt1: { minY: 3, perY: 2, maxPct: 30 },
    
    basicDed: 2500000
  };
  
  function basicTax(base, T) {
    T = T || R.basic;
    if (!(base > 0)) return { rate: 0, deduct: 0, tax: 0 };
    for (var i = 0; i < T.length; i++) {
      var lim = T[i + 1] ? T[i + 1][0] : Infinity;
      if (base <= lim) return { rate: T[i][1] * 100, deduct: T[i][2], tax: Math.max(0, base * T[i][1] - T[i][2]) };
    }
  }
  
  
  function shortPct(holdY, kind) {
    var S = (kind === 'house' || kind === 'ipju') ? R.shortHouse : R.shortLand;
    return holdY < 1 ? S[0] : (holdY < 2 ? S[1] : 0);
  }
  
  function tax(base, hold, T, kind) {
    if (!(base > 0)) return { rate: 0, deduct: 0, tax: 0 };
    var r = basicTax(base, T);
    var sr = (typeof hold === 'number' && isFinite(hold)) ? shortPct(hold, kind) / 100 : 0;
    if (sr > 0 && base * sr > r.tax) return { rate: sr * 100, deduct: 0, tax: base * sr, shortTerm: true };
    return r;
  }
  
  function lt1Pct(holdY) {
    return holdY >= R.lt1.minY ? Math.min(R.lt1.maxPct, Math.floor(holdY) * R.lt1.perY) : 0;
  }
  
  function calc(q) {
    var bd = (typeof q.basicDed === 'number') ? q.basicDed : R.basicDed;
    var gain = Math.max(0, (q.transfer || 0) - (q.acq || 0));
    var ltdRate = lt1Pct(q.hold), ltdAmt = gain * ltdRate / 100;
    var base = (q.transfer || 0) > 0 ? Math.max(0, gain - ltdAmt - bd) : 0;
    var t = tax(base, q.hold, q.T, q.kind);
    return { gain: gain, ltdRate: ltdRate, ltdAmt: ltdAmt, base: base, rate: t.rate, deduct: t.deduct, tax: t.tax, shortTerm: !!t.shortTerm };
  }
  
  function steps(T) {
    T = T || R.basic;
    return T.map(function (r, i) { return [T[i + 1] ? T[i + 1][0] : Infinity, r[1], r[2]]; });
  }
  
  function htxTable(T) {
    T = T || R.basic;
    return T.map(function (r, i) { return [T[i + 1] ? T[i + 1][0] : Infinity, Math.round(r[1] * 10000) / 100, r[2]]; });
  }
  
  
  
  
  function vatSplit(q) {
    var price = +q.price || 0, bldg = +q.bldg || 0, rate = q.vatRate != null ? +q.vatRate : 0.1;
    if (q.vatSeparate) { var v = Math.round(bldg * rate); return { vat: v, bldgSupply: bldg, receive: price + v, transfer: price, sellerBurden: 0 }; }
    var sup = Math.round(bldg / (1 + rate)), vat = bldg - sup;
    return { vat: vat, bldgSupply: sup, receive: price, transfer: price - vat, sellerBurden: vat };
  }
  
  
  
  function burdenSplit(q) {
    var g = +q.gift || 0, d = Math.min(+q.debt || 0, g), r = g > 0 ? d / g : 0, val = q.value != null ? +q.value : g;
    return { ratio: r, transfer: Math.floor(val * r), acq: Math.floor((+q.acq || 0) * r), giftBase: g - d };
  }
  
  
  
  
  function bizInheritAcq(q) {
    var r = Math.max(0, Math.min(1, +q.rate || 0)), da = +q.decAcq || 0, iv = +q.inhValue || 0, tr = +q.transfer || 0;
    var acq = da * r + iv * (1 - r);
    return { rate: r, acq: acq, gain: tr - acq, decGain: (iv - da) * r, heirGain: tr - iv };
  }
  return { R: R, basicTax: basicTax, shortPct: shortPct, tax: tax, lt1Pct: lt1Pct, calc: calc, steps: steps, htxTable: htxTable,
    vatSplit: vatSplit, burdenSplit: burdenSplit, bizInheritAcq: bizInheritAcq };
})();
if (typeof module !== 'undefined' && module.exports) module.exports.CGT = CGT;
