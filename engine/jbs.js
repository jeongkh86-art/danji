







var JBS = (function () {
  var EOK = 1e8, MAN = 1e4, INF = Infinity;
  
  var RATE = {
    cur2: [[3,.005],[6,.007],[12,.010],[25,.013],[50,.015],[94,.020],[INF,.027]], 
    cur3: [[3,.005],[6,.007],[12,.010],[25,.020],[50,.030],[94,.040],[INF,.050]], 
    y27_2: [[3,.005],[6,.007],[12,.013],[25,.015],[50,.020],[94,.027],[INF,.035]], 
    y27_3: [[3,.005],[6,.007],[12,.013],[25,.020],[50,.030],[94,.040],[INF,.050]], 
    y28:   [[3,.005],[6,.007],[12,.013],[25,.020],[50,.030],[94,.040],[INF,.050]]  
  };
  
  var PT_STD = [[0.6,.001],[1.5,.0015],[3,.0025],[INF,.004]];
  var PT_ONE = [[0.6,.0005],[1.5,.001],[3,.002],[INF,.0035]];

  
  
  
  
  var FIX = { e1: true, e3: true, e4: true, e5: true, s1: true, r1: true, r2: true };   
  function setFix(o) { var old = {}; Object.keys(FIX).forEach(function (k) { old[k] = FIX[k]; }); if (o) Object.keys(o).forEach(function (k) { if (k in FIX) FIX[k] = !!o[k]; }); return old; }
  function r4(v) { return FIX.s1 ? Math.round(v * 1e4) / 1e4 : v; }   
  function cl(v) { return isFinite(v) && v !== 0 ? +(+v).toPrecision(15) : v; }   
  function fl(v) { return FIX.e4 ? Math.floor(cl(v)) : v; }                   
  function rd(v) { return FIX.e4 ? Math.round(cl(v)) : v; }                  
  function fl10(v) { return Math.floor(cl(v) / 10) * 10; }                    
  function tr10(x) { return Math.trunc(cl(cl(x) * 1e10)) / 1e10; }          
  function prog(base, table) {
    var tax = 0, lo = 0, steps = [];
    for (var i = 0; i < table.length; i++) {
      var hi = table[i][0] * EOK, r = table[i][1];
      if (base > lo) { var part = Math.min(base, hi) - lo; tax += part * r; steps.push({ lo: lo, hi: hi, part: part, r: r }); }
      lo = hi;
    }
    return { tax: tax, steps: steps };
  }
  
  
  
  function clampR(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function ptFmv(price, one, rule) { if (rule && rule.fmvH != null) return one ? clampR(rule.fmvH, .3, .7) : clampR(rule.fmvH, .4, .8);
    if (!one || (rule && rule.fmvOne === false)) return .6; return price <= 3 * EOK ? .43 : price <= 6 * EOK ? .44 : .45; }
  
  
  
  function propTax(price, one, rule, cap, lim, sp) {
    var f = ptFmv(price, one, rule), base0 = price * f, base = (cap != null && cap < base0) ? cap : base0;
    if (FIX.e4) { base0 = Math.floor(cl(base0)); base = Math.floor(cl(base)); }
    var special = sp != null ? !!sp : (one && price <= 9 * EOK && !(rule && rule.special === false));
    var t = fl(prog(base, special ? PT_ONE : PT_STD).tax), city = fl(base * .0014), limited = false;
    if (lim && lim.tax != null && t > lim.tax) { t = fl(lim.tax); limited = true; }
    if (lim && lim.city != null && city > lim.city) { city = fl(lim.city); limited = true; }
    return { fmv: f, base: base, base0: base0, tax: t, special: special, city: city, edu: fl(t * .2), limited: limited };
  }
  
  function limRate(price, corp) { return corp ? 1.5 : price <= 3 * EOK ? 1.05 : price <= 6 * EOK ? 1.1 : 1.3; }
  
  function priorPT(prevPrice, price, one, rule) {
    var ruleOn = !(rule && rule.special === false), spNow = one && price <= 9 * EOK && ruleOn;
    var spPrev = (!spNow && ruleOn && one && prevPrice <= 9 * EOK && price > 9 * EOK) ? true : spNow;
    var r0 = rule && rule.fmvH != null ? Object.assign({}, rule) : rule; if (r0 && r0.fmvH != null) delete r0.fmvH;   
    var p = propTax(prevPrice, one, r0, null, null, spPrev);
    return { tax: p.tax, city: p.city };
  }
  function rateBy(yrs, t) { return yrs >= t[2][0] ? t[2][1] : yrs >= t[1][0] ? t[1][1] : yrs >= t[0][0] ? t[0][1] : 0; }
  var HOLD = [[5,.2],[10,.4],[15,.5]];

  
  
  
  
  function gOk(v) { return v != null && v !== '' && isFinite(+v) && +v > -1; }   
  function installment(tax) {
    var t = +tax || 0, later = t <= 250 * MAN ? 0 : t <= 500 * MAN ? t - 250 * MAN : t * .5;
    return { tax: t, can: t > 250 * MAN, later: later, now: t - later };
  }
  function calc0(inp, year) {   
    var corp = inp.owner === '법인';
    
    var hs = inp.houses.filter(function (h) { return h.price > 0 && (h.share == null || h.share > 0); });
    function sh(h) { return h.share == null ? 1 : h.share; }
    
    var one = !corp && !!inp.one && hs.length >= 1 && !inp.nonres;
    var jne = !corp && !one && !!inp.jointNoElect;            
    var ptOne = inp.ptOne != null ? !!inp.ptOne : one;         
    var hOne = function (h) { return h.ptOne != null ? !!h.ptOne && ptOne : ptOne; };   
    
    
    
    var n = one ? 1 : hs.filter(function (h) { return !h.xr; }).length;
    var sum = hs.reduce(function (a, h) { return a + r4(h.price * sh(h)); }, 0);   
    var residSum = hs.reduce(function (a, h) { return a + (h.resid && !h.ex ? r4(h.price * sh(h)) : 0); }, 0);   
    
    
    var exSum = hs.reduce(function (a, h) { return a + (h.ex && (h.crx !== false || (FIX.r1 && year >= 2027)) ? r4(h.price * sh(h)) : 0); }, 0);
    var anyAdj = hs.some(function (h) { return h.adj; });
    var notes = [];

    
    var ded, dedWhy;
    if (corp) { ded = 0; dedWhy = '법인 0원(§8①2호)'; }
    else if (jne) {
      if (year === 2026) { ded = 9 * EOK; dedWhy = '공동명의 각자 9억(§8①3호)'; }
      else if (residSum > 0) { ded = 9 * EOK; dedWhy = '공동명의 거주 각 9억(9.1 정부안)'; }
      else { ded = 6 * EOK; dedWhy = '공동명의 비거주 각 6억(9.1 정부안)'; }
    }
    else if (one) {
      if (year === 2026) { ded = 12 * EOK; dedWhy = '1세대 1주택 12억(§8①1호)'; }
      else if (residSum > 0) { ded = 14 * EOK; dedWhy = '실거주 1주택 14억(개편안)'; }
      else { ded = 12 * EOK; dedWhy = '비거주 1주택 12억(9.1 수정 · 현행 유지)'; }
    } else if (year === 2026 || inp.multi === '9억') { ded = 9 * EOK; dedWhy = '9억(§8①3호' + (year === 2026 ? ')' : ' · 종전 현행 유지 가정)'); }
    else { ded = 4 * EOK + 5 * EOK * (sum ? residSum / sum : 0); dedWhy = '4억 + 5억 × 거주주택 공시가 비중(9.1 정부안 · 국회 미통과)'; }

    
    var fmv;
    if (year === 2026) fmv = .6;
    else if (year === 2027) fmv = .7;
    else fmv = (!one && !jne && (n >= 3 || anyAdj)) ? .8 : .7;   
    var fmvBase = fmv;
    if (inp.fmvSet != null) fmv = clampR(inp.fmvSet, (FIX.r2 && year >= 2027) ? .7 : .6, 1);       
    else if (inp.fmvAdd) fmv = Math.min(1, fmv + inp.fmvAdd);    

    var base = fl(Math.max(0, sum - ded) * fmv);                

    
    var tbl, flat = null, tblName;
    if (corp) {
      flat = year === 2026 ? (n >= 3 ? .05 : .027) : year === 2027 ? (n >= 3 ? .05 : .035) : .05;
      tblName = '법인 단일 ' + (flat * 100).toFixed(1) + '%';
    } else if (year === 2026) { tbl = n >= 3 ? RATE.cur3 : RATE.cur2; tblName = n >= 3 ? '3주택 이상' : '2주택 이하'; }
    else if (year === 2027) { tbl = n >= 3 ? RATE.y27_3 : RATE.y27_2; tblName = n >= 3 ? '2027 3주택 이상' : '2027 1·2주택'; }
    else { tbl = RATE.y28; tblName = '2028 가액 기준 일원화'; }
    var calcTax = fl(flat !== null ? base * flat : prog(base, tbl).tax);

    
    
    
    
    var ptHouse = (inp.houses || []).map(function () { return null; });
    var pts = hs.map(function (h) {
      var o1 = hOne(h), f0 = ptFmv(h.price, o1, inp.ptRule), cap = h.ptCap, lim = null;
      if (cap == null && h.prevPrice > 0) cap = h.prevPrice * f0 + h.price * f0 * .05;
      if (FIX.e3) {
        var pr = h.ptPrev || (h.prevPrice > 0 ? priorPT(h.prevPrice, h.price, o1, inp.ptRule) : null), k = limRate(h.price, corp);
        if (pr) lim = { tax: pr.tax * k, city: pr.city * k };
      }
      var p = propTax(h.price, o1, inp.ptRule, cap, lim), s = sh(h);
      if (inp.noCity) p.city = 0;   
      ptHouse[(inp.houses || []).indexOf(h)] = { tax: p.tax, city: p.city, special: p.special };
      return { fmv: p.fmv, base: p.base * s, tax: p.tax * s, special: p.special, city: p.city * s, edu: p.edu * s, capped: p.base < p.base0, limited: p.limited };
    });
    var ptSum = pts.reduce(function (a, p) { return a + p.tax; }, 0);
    var h1 = hs.filter(hOne)[0];   
    var pf = ptOne && h1 ? ptFmv(h1.price, true, inp.ptRule) : ptFmv(0, false, inp.ptRule);   
    var ptStdAll = prog(sum * pf, PT_STD).tax;               
    
    var ptNum = (corp && FIX.e1 && !inp.ptNum04) ? prog(base * pf, PT_STD).tax : base * pf * .004;   
    var ptCredit;
    if (FIX.e4) ptCredit = ptStdAll > 0 ? Math.min(calcTax, Math.floor(cl(inp.ptExact ? ptSum * ptNum / ptStdAll : ptSum * tr10(ptNum / ptStdAll)))) : 0;      
    else { ptCredit = ptStdAll > 0 ? Math.min(calcTax, ptSum * ptNum / ptStdAll) : 0; ptCredit = Math.floor(ptCredit / 10) * 10; }   
    if (FIX.e1) ptCredit = Math.min(ptCredit, Math.floor(cl(ptSum)));   
    var afterPt = calcTax - ptCredit;

    
    var ageR = 0, holdR = 0, resR = 0, crRate = 0, crRaw = 0, crBase = 0, crCap = null, credit = 0;
    if (one) {
      ageR = inp.age >= 70 ? .4 : inp.age >= 65 ? .3 : inp.age >= 60 ? .2 : 0;
      holdR = rateBy(inp.hold || 0, HOLD);
      resR = residSum > 0 ? rateBy(inp.resid || 0, HOLD) : 0;
      var tenure = year === 2026 ? holdR : year === 2027 ? Math.max(holdR / 2, resR) : resR;
      crRate = Math.min(.8, ageR + tenure);
      
      crBase = fl(exSum > 0 && sum > 0 ? afterPt * (sum - exSum) / sum : afterPt);
      
      crRaw = !FIX.e4 ? crBase * crRate : (ageR + tenure > .8 ? fl(crBase * .8) : fl(crBase * ageR) + fl(crBase * tenure));
      crCap = year === 2027 ? 800 * MAN : year === 2028 ? 600 * MAN : null;
      credit = crCap === null ? crRaw : Math.min(crRaw, crCap);
    }
    var jbs = afterPt - credit;

    
    var capCut = 0, capInfo = null;
    if (!corp && inp.prev > 0) {
      var thisTot = ptSum + jbs, lim = inp.prev * 1.5;
      if (thisTot > lim) capCut = FIX.e4 ? jbs - Math.min(jbs, Math.max(0, fl(lim - ptSum))) : Math.min(jbs, thisTot - lim);   
      capInfo = { thisTot: thisTot, lim: lim };
    }
    jbs -= capCut;

    
    var agri = inp.nongTrunc ? fl(jbs * .2) : rd(jbs * .2);   
    
    var instAmt = installment(jbs).later;
    var pay = jbs + agri;
    var hold = { prop: ptSum, city: pts.reduce(function (a, p) { return a + p.city; }, 0), edu: pts.reduce(function (a, p) { return a + p.edu; }, 0) };
    hold.total = hold.prop + hold.city + hold.edu + pay;
    
    var notice = { jbs: fl10(jbs), agri: fl10(agri), prop: fl10(hold.prop), city: fl10(hold.city), edu: fl10(hold.edu) };
    notice.pay = notice.jbs + notice.agri; notice.total = notice.pay + notice.prop + notice.city + notice.edu;

    return {
      year: year, corp: corp, one: one, n: n, sum: sum, ded: ded, dedWhy: dedWhy, fmv: fmv, fmvBase: fmvBase, base: base,
      tblName: tblName, calcTax: calcTax, ptSum: ptSum, ptCredit: ptCredit, afterPt: afterPt,
      exSum: exSum, crBase: crBase, ageR: ageR, holdR: holdR, resR: resR, crRate: crRate, crRaw: crRaw, crCap: crCap, credit: credit,
      capCut: capCut, capInfo: capInfo, jbs: jbs, agri: agri, pay: pay, installment: jbs > 250 * MAN, instAmt: instAmt,
      hold: hold, ptFmvs: pts.map(function (p) { return p.fmv; }), ptFmvLegal: hs.map(function (h) { var r0 = inp.ptRule ? Object.assign({}, inp.ptRule) : null; if (r0) delete r0.fmvH; return ptFmv(h.price, hOne(h), r0); }), fmvSet: inp.fmvSet != null, anySpecial: pts.some(function (p) { return p.special; }), ptCapped: pts.some(function (p) { return p.capped; }), ptOne: ptOne,
      ptLimited: pts.some(function (p) { return p.limited; }), ptHouse: ptHouse, notice: notice
    };
  }

  
  var L_COMB = [[15,.01],[45,.02],[INF,.03]];                 
  var L_COMB27 = [[15,.01],[45,.02],[INF,.04]];               
  var L_SEP = [[200,.005],[400,.006],[INF,.007]];             
  var PTL_COMB = [[0.5,.002],[1,.003],[INF,.005]];            
  var PTL_SEP = [[2,.002],[10,.003],[INF,.004]];              
  
  
  
  function rgOk(r) { if (!r || !r.length || r.length < 2) return null; var t = r.reduce(function (a, w) { return a + (+w > 0 ? +w : 0); }, 0); return t > 0 ? r.map(function (w) { return (+w > 0 ? +w : 0) / t; }) : null; }   
  function land(inp, year, caps, prevTot) {
    caps = caps || {}; prevTot = prevTot || {};
    var lf = inp.ptFmvL != null ? clampR(inp.ptFmvL, .5, .9) : .7;   
    function part(sum, ded, tbl, ptTbl, top, ptMax, prevT, rg) {
      var ptBase = fl(sum * lf), ptRaw = fl(prog(ptBase, ptTbl).tax);  
      
      if (rg && rg.length > 1) ptRaw = rg.reduce(function (a, w) { return a + fl(prog(fl(sum * w * lf), ptTbl).tax); }, 0);
      var pt = (ptMax != null && ptRaw > ptMax) ? fl(ptMax) : ptRaw;
      var base = fl(Math.max(0, sum - ded));                   
      var t = fl(prog(base, tbl).tax);
      
      
      var cr = ptRaw > 0 ? Math.min(t, pt, FIX.e4 ? fl10(pt * tr10((base * lf * top) / ptRaw)) : pt * (base * lf * top) / ptRaw) : 0;
      var j = t - cr, capCut = 0;
      if (prevT > 0 && pt + j > prevT * 1.5) { capCut = FIX.e4 ? j - Math.min(j, Math.max(0, fl(prevT * 1.5 - pt))) : Math.min(j, pt + j - prevT * 1.5); j -= capCut; }
      return { sum: sum, ded: ded, base: base, calcTax: t, pt: pt, ptRaw: ptRaw, ptCredit: cr, jbs: j, capCut: capCut, city: inp.noCity ? 0 : fl(ptBase * .0014), edu: fl(pt * .2) };
    }
    var c = part(inp.comb || 0, 5 * EOK, year >= 2028 ? L_COMB27 : L_COMB, PTL_COMB, .005, caps.comb, prevTot.comb, rgOk(inp.combSplit));
    var s = part(inp.sep || 0, 80 * EOK, L_SEP, PTL_SEP, .004, caps.sep, prevTot.sep);
    var bBase = fl((inp.bldg || 0) * lf), bRaw = fl(bBase * .0025);   
    var bPt = (caps.bldg != null && bRaw > caps.bldg) ? fl(caps.bldg) : bRaw;
    var b = { pt: bPt, ptRaw: bRaw, city: inp.noCity ? 0 : fl(bBase * .0014), edu: fl(bPt * .2) };
    var jbs = c.jbs + s.jbs, agri = inp.nongTrunc ? fl(jbs * .2) : rd(jbs * .2);
    var hold = c.pt + s.pt + b.pt + c.city + s.city + b.city + c.edu + s.edu + b.edu + jbs + agri;
    return { comb: c, sep: s, bldg: b, jbs: jbs, agri: agri, pay: jbs + agri, hold: hold, ptFmv: lf };
  }
  
  function person(inp, year) {
    var h = (inp.houses && inp.houses.some(function (x) { return x.price > 0 && (x.share == null || x.share > 0); })) ? calc(inp, year) : null;
    var l = land(inp, year);
    var pay = (h ? h.pay : 0) + l.pay, hold = (h ? h.hold.total : 0) + l.hold;
    return { house: h, land: l, pay: pay, hold: hold };
  }

  
  
  function scenarios(hh, year) {
    var hs = hh.houses.filter(function (h) { return h.price > 0; });
    var A = hh.a, B = hh.b, out = [];
    function P(houses, who, extra) { return Object.assign({ owner: '개인', houses: houses, age: who.age, hold: who.hold, resid: who.resid, prev: null, multi: hh.multi === '9억' ? '9억' : '산식' }, extra || {}); }
    function add(key, label, people) {
      var rs = people.map(function (p) { return person(p, year); });
      out.push({ key: key, label: label, n: people.length, pay: rs.reduce(function (a, r) { return a + r.pay; }, 0), hold: rs.reduce(function (a, r) { return a + r.hold; }, 0), parts: rs });
    }
    var one = hs.length === 1;
    add('solo', '대표 단독 명의', [P(hs, A, { one: one })]);
    if (one) {
      var half = [{ price: hs[0].price, adj: hs[0].adj, resid: hs[0].resid, share: .5 }];
      add('jointElect', '부부 50:50, 1주택 특례 신청(본인 납세의무자)', [P([hs[0]], A, { one: true })]);
      add('jointElectSp', '부부 50:50, 1주택 특례 신청(배우자 납세의무자)', [P([hs[0]], B, { one: true })]);   
      add('jointNo', '부부 50:50, 특례 미신청', [P(half, A, { jointNoElect: true, ptOne: true }), P(half, B, { jointNoElect: true, ptOne: true })]);
    } else {
      var ha = [], hb = [], sa = 0, sb = 0;                      
      hs.slice().sort(function (x, y) { return y.price - x.price; }).forEach(function (h) { if (sa <= sb) { ha.push(h); sa += h.price; } else { hb.push(h); sb += h.price; } });
      add('split', '부부 각자 명의로 나눔', [P(ha, A), P(hb, B)]);
      var halves = hs.map(function (h) { return { price: h.price, adj: h.adj, resid: h.resid, share: .5 }; });
      add('jointAll', '모든 주택 부부 50:50', [P(halves, A), P(halves, B)]);
    }
    add('corp', '법인 명의', [Object.assign(P(hs, A), { owner: '법인' })]);
    return out;
  }

  
  
  
  
  function yearly(inp, o) {
    o = o || {};
    var N = Math.max(1, Math.min(30, Math.round(o.years || 4)));   
    var S = Math.round(o.start || 2026), g = o.g != null ? o.g : .03, gb = o.gb || 0;
    var reform = o.mode === 'reform', rs = Math.round(o.reformStart || 2027), keep = !!o.keepSpecial;
    function ruleYear(Y) { if (!reform || Y < rs) return 2026; return Y === rs ? 2027 : 2028; }
    function ruleLabel(Y) { var R = ruleYear(Y); return R === 2026 ? '현행' : R === 2027 ? '개편 1년차(2027안)' : '개편(2028안)'; }
    
    function ov(m, Y) { var v = m ? m[Y] : null; return v != null && v !== '' && isFinite(+v) ? +v : null; }
    function ptRule(Y) { var r = (Y >= 2027 && !keep) ? { fmvOne: false, special: false } : null, hv = ov(o.ptFmvH, Y); if (hv != null) r = Object.assign({}, r || {}, { fmvH: hv }); return r; }
    function inpAt(k, Y) {
      var f = Math.pow(1 + g, k), fb = Math.pow(1 + gb, k);
      return Object.assign({}, inp, {
        
        houses: (inp.houses || []).map(function (h) { var x = Object.assign({}, h, { price: h.price * (gOk(h.g) ? Math.pow(1 + +h.g, k) : f) }); delete x.ptCap; delete x.prevPrice; delete x.ptPrev; return x; }),   
        comb: (inp.comb || 0) * f, sep: (inp.sep || 0) * f, bldg: (inp.bldg || 0) * fb,
        age: (inp.age || 0) + k, hold: (inp.hold || 0) + k, resid: (inp.resid || 0) + k,
        ptRule: ptRule(Y), prev: null, fmvAdd: (o.fmvAdd && o.fmvAdd[Y]) || 0, fmvSet: ov(o.fmvSet, Y), ptFmvL: ov(o.ptFmvL, Y)
      });
    }
    function live(h) { return h.price > 0 && (h.share == null || h.share > 0); }
    var rows = [], cum = 0, prevX = null, prevHRaw = null, prevHRes = null, prevL = null, prevLRaw = null;
    for (var k = 0; k < N; k++) {
      var Y = S + k, R = ruleYear(Y), x = inpAt(k, Y), flags = [];
      var hs = x.houses.filter(live), hRes = null, hRaw = null;
      if (hs.length) {
        hRaw = calc(x, R);                                     
        var y = Object.assign({}, x);
        if (k === 0) {
          y.prev = inp.prev;
          
          if ((inp.houses || []).some(function (h) { return h.prevPrice > 0; })) y.houses = x.houses.map(function (h, i) { var o = inp.houses[i]; return o && o.prevPrice > 0 ? Object.assign({}, h, { prevPrice: +o.prevPrice }) : h; });
        } else {
          y.prev = prevHRaw ? prevHRaw.ptSum + prevHRaw.jbs : null;
          
          var ptOneK = x.ptOne != null ? !!x.ptOne : (x.owner !== '법인' && !!x.one && hs.length >= 1);
          
          
          var ruleOnK = !(x.ptRule && x.ptRule.special === false);
          y.houses = x.houses.map(function (h, i) {
            var oK = h.ptOne != null ? !!h.ptOne && ptOneK : ptOneK, ph = prevX.houses[i], f = ptFmv(h.price, oK, x.ptRule);   
            if (!(ph && ph.price > 0)) return h;
            var o = Object.assign({}, h, { ptCap: ph.price * f + h.price * f * .05 }), pv = prevHRes && prevHRes.ptHouse ? prevHRes.ptHouse[i] : null;
            if (FIX.e3 && Y <= 2028 && pv) {
              var spNow = oK && h.price <= 9 * EOK && ruleOnK, keepPrev = pv.special && !spNow && ruleOnK && h.price > 9 * EOK;
              o.ptPrev = (pv.special === spNow || keepPrev) ? { tax: pv.tax, city: pv.city } : (function () { var p = propTax(ph.price, oK, prevX.ptRule, null, null, spNow); return { tax: p.tax, city: p.city }; })();
            }
            return o;
          });
        }
        hRes = calc(y, R);
        if (hRes.capCut > 0) flags.push('§10 상한 −' + Math.round(hRes.capCut / MAN).toLocaleString('ko-KR') + '만');
        if (hRes.ptCapped) flags.push('재산세 과표상한');
        if (hRes.ptLimited) flags.push('재산세 세부담상한(종전 §122)');
        if (Y >= 2027 && !keep && hRes.ptOne) flags.push('1주택 재산세 특례 종료');
      }
      var lRaw = land(x, R), lRes = lRaw;
      
      
      if (k === 0 && +inp.landUp > 0 && (x.comb > 0 || x.sep > 0)) {
        var u0 = 1 + +inp.landUp, lP = land(Object.assign({}, x, { comb: x.comb / u0, sep: x.sep / u0 }), R), caps0 = {};
        if (lP.comb.pt > 0) caps0.comb = lP.comb.pt * 1.5;
        if (lP.sep.pt > 0) caps0.sep = lP.sep.pt * 1.5;
        lRes = land(x, R, caps0, { comb: lP.comb.pt + lP.comb.jbs, sep: lP.sep.pt + lP.sep.jbs });
        if (lRes.comb.pt < lRes.comb.ptRaw || lRes.sep.pt < lRes.sep.ptRaw) flags.push('§122 재산세 상한');
        if (lRes.comb.capCut + lRes.sep.capCut > 0) flags.push('§15 토지 상한');
      }
      if (k > 0 && prevL) {
        var caps = {};
        if (prevL.comb.pt > 0) caps.comb = prevL.comb.pt * 1.5;
        if (prevL.sep.pt > 0) caps.sep = prevL.sep.pt * 1.5;
        if (prevL.bldg.pt > 0) caps.bldg = prevL.bldg.pt * 1.5;
        lRes = land(x, R, caps, { comb: prevLRaw.comb.pt + prevLRaw.comb.jbs, sep: prevLRaw.sep.pt + prevLRaw.sep.jbs });
        if (lRes.comb.pt < lRes.comb.ptRaw || lRes.sep.pt < lRes.sep.ptRaw || lRes.bldg.pt < lRes.bldg.ptRaw) flags.push('§122 재산세 상한');
        if (lRes.comb.capCut + lRes.sep.capCut > 0) flags.push('§15 토지 상한');
      }
      var lProp = lRes.comb.pt + lRes.sep.pt + lRes.bldg.pt;
      var r = {
        k: k + 1, year: Y, rule: R, ruleLabel: ruleLabel(Y), age: x.age, hold: x.hold, resid: x.resid,
        houseSum: hRes ? hRes.sum : 0, landSum: x.comb + x.sep, bldgStd: x.bldg,
        jbsH: hRes ? hRes.jbs : 0, jbsL: lRes.jbs, agri: (hRes ? hRes.agri : 0) + lRes.agri,
        jbsPay: (hRes ? hRes.pay : 0) + lRes.pay,
        prop: (hRes ? hRes.hold.prop : 0) + lProp,
        local: (hRes ? hRes.hold.city + hRes.hold.edu : 0) + (lRes.hold - lProp - lRes.pay),
        total: (hRes ? hRes.hold.total : 0) + lRes.hold, house: hRes, land: lRes, flags: flags
      };
      cum += r.total; r.cum = cum;
      rows.push(r);
      prevX = x; prevHRaw = hRaw; prevHRes = hRes; prevL = lRes; prevLRaw = lRaw;
    }
    return { rows: rows, total: cum, N: N, start: S, g: g, gb: gb, mode: reform ? 'reform' : 'cur', reformStart: rs, keepSpecial: keep };
  }

  
  
  
  
  
  function household(base, objs, sp) {
    var live = (objs || []).filter(function (o) { return o.price > 0 || o.land > 0; });
    
    
    var isRentH = function (o) { return (o.type === 'house' || o.type === 'otRes') && o.ex === 'rent'; };
    var rentList = live.filter(isRentH), rentOthers = live.filter(function (o) { return (o.type === 'house' || o.type === 'otRes') && o.ex !== 'rent'; });
    var rentOut = rentList.length > 0 && rentOthers.some(function (o) { return o.resid; });
    var nhAll = rentList.length + rentOthers.length;
    var P = { me: { houses: [], comb: 0, sep: 0, bldg: 0 }, sp: { houses: [], comb: 0, sep: 0, bldg: 0 } };
    var hObjs = live.filter(function (o) { return (o.type === 'house' || o.type === 'otRes') && !(rentOut && o.ex === 'rent'); });
    
    var nh = hObjs.length, joint1 = nh === 1 && hObjs[0].owner === 'joint';
    var jointOne = joint1 && hObjs[0].elect !== false, jointNo = joint1 && hObjs[0].elect === false;
    
    
    
    
    
    var DEEM = ['temp', 'inh', 'local', 'land', 'pop', 'popw', 'unsold'], XR_ALWAYS = ['inh', 'small', 'unsold', 'pop', 'popw'], CRX = ['temp', 'inh', 'local', 'land'];
    function isDeemEx(o) { return !!o.ex && DEEM.indexOf(o.ex) >= 0; }
    
    
    
    var exList = hObjs.filter(isDeemEx), core = hObjs.filter(function (o) { return !isDeemEx(o); }), xrOnly = hObjs.filter(function (o) { return o.ex === 'small'; });
    var deem = false, exWhy = '', jointDeem = false, jointDeemNo = false, payer = null;
    if (exList.length) {
      var owners = hObjs.map(function (o) { return o.owner === 'sp' ? 'sp' : o.owner === 'joint' ? 'joint' : 'me'; });
      var sole = owners.filter(function (w) { return w !== 'joint'; }), hasJoint = owners.indexOf('joint') >= 0;
      var sameSole = sole.every(function (w) { return w === sole[0]; });
      if (core.length !== 1) exWhy = core.length === 0 ? '빼기 사유 없는 주택이 없음(§8④ 「1주택과 … 함께」)' : '빼기 사유 없는 주택 ' + core.length + '채' + (xrOnly.length ? '(소형 신축주택은 1세대 1주택 판정 주택 수에 들어감)' : '');
      else if (exList.length > 1) exWhy = '빼는 주택 ' + exList.length + '채 — 여러 채, 여러 사유를 함께 간주하는지 원문으로 못 정함';
      else if (!sameSole) exWhy = '두 주택 단독 소유자가 다름 — 영 §2의3① 「세대원 중 1명만」(책 p.121 사례①)';
      else if (hasJoint && hObjs.some(function (o) { return o.owner === 'joint' && o.elect === false; })) { jointDeemNo = true; exWhy = '부부 공동명의 주택 §10의2 특례 안 함 — 각자 9억(신청하면 책 p.121 사례 ②~⑥으로 1세대 1주택)'; }
      else { deem = true; if (hasJoint) { jointDeem = true; payer = sole.length ? sole[0] : 'me'; } }
    }
    
    
    var notOne = !!base.notOne;
    if (notOne && deem) { deem = false; jointDeem = false; payer = null; exWhy = '배우자 아닌 세대원(자녀 등)도 세대 주택 지분 소유 — 영 §2의3① 「세대원 중 1명만」(조심2026소2049)'; }
    
    
    
    var marryOne = !!base.marry && base.owner !== '법인' && !notOne && !exList.length && nh === 2 && hObjs.every(function (o) { return (o.owner === 'me' || o.owner === 'sp') && (o.share == null || o.share >= 1); }) && hObjs[0].owner !== hObjs[1].owner;
    
    
    
    
    
    var hAll = rentList.concat(rentOthers), hhO = Math.max(0, Math.round(+base.hhOther || 0));
    var ptxOf = function (o) { return !!o.ptx || (marryOne && base.marry === '5'); };
    var ptBy = hAll.some(ptxOf) || hhO > 0, ptPick = null;
    if (ptBy) {
      var ptCore = hAll.filter(function (o) { return !ptxOf(o); }), nPtCore = ptCore.length + hhO;
      if (nPtCore === 1) ptPick = ptCore[0] || null;
      else if (nPtCore === 0) ptPick = hAll.slice().sort(function (x, y) { return y.price - x.price; })[0] || null;
    }
    live.forEach(function (o) {
      if (isRentH(o)) return;   
      var s = o.share == null ? 1 : Math.max(0, Math.min(1, o.share));
      var parts = o.owner === 'joint' ? [['me', s], ['sp', FIX.s1 ? Math.round((1 - s) * 1e12) / 1e12 : 1 - s]] : [[o.owner === 'sp' ? 'sp' : 'me', s]];   
      if (jointOne && (o.type === 'house' || o.type === 'otRes')) parts = [[base.jointPayer === 'sp' ? 'sp' : 'me', 1]];   
      if (jointDeem && (o.type === 'house' || o.type === 'otRes')) parts = [[payer, 1]];   
      parts.forEach(function (pp) {
        var q = P[pp[0]], w = pp[1];
        if (!(w > 0)) return;
        if (o.type === 'house' || o.type === 'otRes') {
          var hx = { price: o.price, share: w, adj: !!o.adj, resid: !!o.resid };
          if (gOk(o.g)) hx.g = +o.g;   
          if (+o.prevPrice > 0) hx.prevPrice = +o.prevPrice;   
          if (ptBy) hx.ptOne = o === ptPick;   
          if (o.ex === 'small') hx.xr = true;
          else if (o.ex && o.ex !== 'rent') { hx.ex = o.ex; hx.crx = CRX.indexOf(o.ex) >= 0; hx.xr = XR_ALWAYS.indexOf(o.ex) >= 0 || (deem && (o.ex === 'temp' || o.ex === 'local')); }
          q.houses.push(hx);
        }
        else if (o.type === 'comb') q.comb += r4(o.price * w);
        else if (o.type === 'sep') q.sep += r4(o.price * w);
        else if (o.type === 'otBiz') { q.bldg += r4(o.price * w); q.sep += r4((o.land || 0) * w); }
      });
    });
    var one = (nh === 1 && !notOne) || deem || marryOne, people = [];
    ['me', 'sp'].forEach(function (k) {
      var q = P[k];
      if (!q.houses.length && !q.comb && !q.sep && !q.bldg) return;
      var who = k === 'me' ? base : Object.assign({}, base, { owner: '개인', age: sp.age, hold: sp.hold, resid: sp.resid, prev: null, nonres: !!sp.nonres });
      people.push({ key: k, label: k === 'me' ? '본인' : '배우자', inp: Object.assign({}, who, q, { one: one && !jointNo && q.houses.length > 0, ptOne: (ptBy ? q.houses.some(function (h) { return h.ptOne; }) : FIX.e5 ? nhAll === 1 : nhAll === 1) && (FIX.e5 ? who.owner !== '법인' && !(who.nonres && base.nonresPtOne === false) : true), jointNoElect: jointNo }) });   
    });
    return { people: people, nHouse: nh, nOt: hObjs.filter(function (o) { return o.type === 'otRes'; }).length, one: one, notOne: notOne || undefined, marryOne: marryOne || undefined, marry: marryOne ? base.marry : undefined, ptBy: ptBy || undefined, hhOther: hhO || undefined, jointOne: jointOne, jointPayer: jointOne ? (base.jointPayer === 'sp' ? 'sp' : 'me') : null, jointNo: jointNo, deem: deem, exList: exList, xrOnly: xrOnly, exWhy: exWhy, jointDeem: jointDeem, jointDeemNo: jointDeemNo, payer: payer, rentList: rentList, rentOut: rentOut };
  }

  
  
  
  var APPLY = [
    ['세제', ['현행', '현행', '현행', '현행'], ['현행', '개편 1단계', '개편 2단계', '2028안 유지(확인 필요)']],
    ['1세대 1주택 기본공제', ['12억', '12억', '12억', '12억'], ['12억', '거주 14억, 비거주 12억', '거주 14억, 비거주 12억', '거주 14억, 비거주 12억']],
    ['그 외 기본공제(법인 0)', ['9억', '9억', '9억', '9억'], ['9억', '4억 + 5억 × 거주주택 공시가 비중(9.1 정부안 · ③ 칸 「9억」이면 종전 유지 가정)', '같음', '같음']],
    ['종부세 주택분 공정시장가액비율(기본)', ['60%', '60%', '60%', '60%'], ['60%', '70%', '3주택 이상, 조정지역(1주택 제외) 80%, 그 외 70%', '2028과 같음']],
    ['종부세 주택분 세율(개인)', ['2주택 이하 0.5~2.7%, 3주택 이상 0.5~5.0%', '같음', '같음', '같음'], ['현행', '1·2주택 0.5~3.5%(6~12억 1.3%), 3주택 이상 0.5~5.0%(6~12억 1.3%)', '가액 기준 일원화 0.5~5.0%', '2028과 같음']],
    ['법인 세율', ['2.7% / 5.0%', '같음', '같음', '같음'], ['2.7% / 5.0%', '3.5% / 5.0%', '5.0%', '5.0%']],
    ['1세대 1주택 세액공제', ['연령 + 보유, 합계 80%', '같음', '같음', '같음'], ['연령 + 보유', '연령 + max(보유 × 1/2, 거주), 한도 800만', '연령 + 거주, 한도 600만', '2028과 같음']],
    ['세부담 상한(주택 §10, 토지 §15)', ['150%', '150%', '150%', '150%'], ['150%', '150%(9.1 수정 · 8.3안 200% 철회)', '150%', '150%']],
    ['종합합산 토지 세율', ['1~3%', '1~3%', '1~3%', '1~3%'], ['1~3%', '1~3%', '45억 초과 4%', '45억 초과 4%']],
    ['별도합산 토지, 토지 비율 100%', ['0.5~0.7%, 100%', '같음', '같음', '같음'], ['0.5~0.7%, 100%', '같음', '같음', '같음']],
    ['재산세 주택 공정시장가액비율', ['1주택 43~45%, 그 외 60%', '60%(영 §109①2호 단서 2026년도 한정)', '60%', '60%'], null],
    ['재산세 1주택 특례세율(§111의2)', ['9억 이하 0.05~0.35%', '끝남(2026.12.28 성립분까지)', '끝남', '끝남'], null]
  ];
  function applied(mode, keep) {
    return APPLY.map(function (r) {
      var v = (mode === 'reform' && r[2]) ? r[2] : r[1];
      if (keep && r[2] === null) v = [r[1][0], r[1][0] + '(연장 가정)', r[1][0] + '(연장 가정)', r[1][0] + '(연장 가정)'];
      return { item: r[0], y: v };
    });
  }

  
  
  
  function officetel(inp, o, ot) {
    var base = (inp.houses || []).filter(function (h) { return h.price > 0; });
    var hp = ot.housePrice > 0 ? ot.housePrice : (ot.bldg || 0) + (ot.land || 0);
    var res = Object.assign({}, inp, { houses: base.concat([{ price: hp, adj: !!ot.adj, resid: false }]) });
    if (base.length >= 1) res.one = false;                     
    var biz = Object.assign({}, inp, { houses: base, sep: (inp.sep || 0) + (ot.land || 0), bldg: (inp.bldg || 0) + (ot.bldg || 0) });
    return { housePrice: hp, nRes: base.length + 1, oneLost: base.length >= 1 && !!inp.one && inp.owner !== '법인',
      without: yearly(Object.assign({}, inp, { houses: base }), o), res: yearly(res, o), biz: yearly(biz, o) };
  }

  
  var CASES = [
    { id: 'A-15억', d: '1주택 거주 60세 10년 · 공시 15억', inp: { one: 1, p: 15, age: 60, hold: 10, resid: 10 }, exp: { 2026: [27.6, 370.5] } },
    { id: 'A-20억', d: '같은 조건 · 공시 20억', inp: { one: 1, p: 20, age: 60, hold: 10, resid: 10 }, exp: { 2026: [91.0, 573.4] } },
    { id: 'A-35억', d: '같은 조건 · 공시 35억', inp: { one: 1, p: 35, age: 60, hold: 10, resid: 10 }, exp: { 2026: [453.9, 1354.8] } },
    { id: 'A-50억', d: '같은 조건 · 공시 50억', inp: { one: 1, p: 50, age: 60, hold: 10, resid: 10 }, exp: { 2026: [937.7, 2257.1] } },
    { id: 'B-15억', d: '1주택 거주 50세 2년 · 공시 15억', inp: { one: 1, p: 15, age: 50, hold: 2, resid: 2 }, exp: { 2026: [69.1, 412.0], 2028: [26.9, 369.8] } },
    { id: 'B-20억', d: '같은 조건 · 공시 20억', inp: { one: 1, p: 20, age: 50, hold: 2, resid: 2 }, exp: { 2026: [227.5, 709.9], 2028: [190.1, 672.5] } },
    { id: 'B-35억', d: '같은 조건 · 공시 35억', inp: { one: 1, p: 35, age: 50, hold: 2, resid: 2 }, exp: { 2026: [1134.7, 2035.6], 2028: [1698.5, 2599.4] } },
    { id: 'B-50억', d: '같은 조건 · 공시 50억', inp: { one: 1, p: 50, age: 50, hold: 2, resid: 2 }, exp: { 2026: [2344.3, 3663.7], 2028: [4015.7, 5335.1] } },
    { id: '사례①', d: '1주택 거주 70세 10년 · 공시 30억(p.44)', inp: { one: 1, p: 30, age: 70, hold: 10, resid: 10 }, exp: { 2026: [154.9, 916.3], 2027: [200.3, 961.7], 2028: [281.3, 1042.7] } },
    
    
    { id: '사례③', d: '1주택 거주 70세 10년 · 공시 50억(p.44)', inp: { one: 1, p: 50, age: 70, hold: 10, resid: 10 }, exp: { 2026: [468.9, 1788.3], 2027: [1205.5, 2524.9], 2028: [3295.7, 4615.1] }, prevY: { 2027: 2026 } }
  ];
  function runCases() {
    var rows = [];
    CASES.forEach(function (c) {
      var inp = { owner: '개인', one: !!c.inp.one, houses: [{ price: c.inp.p * EOK, adj: false, resid: true }], age: c.inp.age, hold: c.inp.hold, resid: c.inp.resid, prev: null, multi: '산식' };
      Object.keys(c.exp).forEach(function (y) {
        var py = c.prevY && c.prevY[y], r0 = py ? calc(inp, py) : null, r = calc(py ? Object.assign({}, inp, { prev: r0.ptSum + r0.jbs }) : inp, +y), e = c.exp[y];
        var g1 = Math.round(r.pay / 1000) / 10, g2 = Math.round(r.hold.total / 1000) / 10;
        rows.push({ id: c.id, d: c.d, year: +y, expJ: e[0], gotJ: g1, expH: e[1], gotH: g2, ok: Math.abs(g1 - e[0]) <= 0.15 && Math.abs(g2 - e[1]) <= 0.15 });
      });
    });
    return rows;
  }
  
  
  function calc(inp, year) { var r = calc0(inp, year); r.steps = hSteps(r, inp); return r; }
  function wonT(v) { return Math.round(v).toLocaleString('ko-KR') + '원'; }
  function pc(v) { return (Math.round(v * 10000) / 100) + '%'; }
  function liveH(h) { return h.price > 0 && (h.share == null || h.share > 0); }
  
  function hSteps(r, inp) {
    var S = [], add = function (id, n, v, law, s) { S.push({ id: id, n: n, v: v, law: law || '', s: s || '' }); };
    var nh = (inp.houses || []).filter(liveH).length;
    add('hsum', '주택 공시가격 합계', r.sum, '§8①, §2 3호', nh + '채' + (r.one ? ' · 1세대 1주택' : ''));
    add('ded', '(−) 기본공제', r.ded, '§8①', r.dedWhy);
    add('fmv', '(×) 공정시장가액비율', pc(r.fmv), r.year === 2026 ? '영 §2의4' : '개편안', r.fmv !== r.fmvBase ? '기본 ' + pc(r.fmvBase) + ' + 입력 %p' : '');
    add('hbase', '과세표준', r.base, '§8①');
    add('rate', '세율', r.tblName, r.corp ? '§9②' : '§9①', r.corp ? '법인' : r.one ? '1세대 1주택' : '세율 주택 수 ' + r.n + '채');
    add('calc', '산출세액', r.calcTax, '§9①②');
    add('ptc', '(−) 재산세 중복분 공제', r.ptCredit, '§9③, 영 §4의3', '주택분 재산세 ' + wonT(r.ptSum) + (r.ptCapped ? ' · 과세표준상한(지방세법 §110③)' : '') + (r.ptLimited ? ' · 세부담상한(종전 §122)' : '') + (r.corp ? ' · 법인 분자 = 누진 표준세율' : ''));
    if (r.one) add('cr', '(−) 1세대 1주택 세액공제', r.credit, '§9⑤~⑨', '연령 ' + pc(r.ageR) + ' + 보유 ' + pc(r.holdR) + (r.year > 2026 ? ' · 거주 ' + pc(r.resR) : '') + ' → ' + pc(r.crRate) + (r.crCap ? ', 한도 ' + wonT(r.crCap) : '') + (r.exSum > 0 ? ', 주택 수 제외분 빼고 ' + wonT(r.crBase) : ''));
    if (r.capInfo) add('cap', '(−) 세부담 상한 초과분', r.capCut, '§10', '직전 연도 × 150% = ' + wonT(r.capInfo.lim));
    add('jbsH', '종합부동산세(주택분)', r.jbs);
    add('agriH', '농어촌특별세(주택분 20%)', r.agri, '농특세법 §5①8호');
    add('payH', '주택분 납부할 세액', r.pay, '§20, 영 §16①', (r.installment ? '분납 가능 ' + wonT(r.instAmt) + '(6개월 안)' : '분납 없음(종부세 250만원 이하)') + (r.notice ? ' · 고지 예상(10원 미만 버림) ' + wonT(r.notice.pay) : ''));
    return S;
  }
  
  function lSteps(l) {
    var S = [], add = function (id, n, v, law, s) { S.push({ id: id, n: n, v: v, law: law || '', s: s || '' }); };
    if (l.comb.sum > 0) add('lcomb', '종합합산 토지 종부세', l.comb.jbs, '§11~§15, §14①', '공시지가 ' + wonT(l.comb.sum) + ' − 5억 = 과세표준 ' + wonT(l.comb.base) + ' · 산출 ' + wonT(l.comb.calcTax) + ' − 재산세 공제 ' + wonT(l.comb.ptCredit) + (l.comb.capCut ? ' − 상한 ' + wonT(l.comb.capCut) : ''));
    if (l.sep.sum > 0) add('lsep', '별도합산 토지 종부세', l.sep.jbs, '§12①2호, §14④', '공시지가 ' + wonT(l.sep.sum) + ' − 80억 = 과세표준 ' + wonT(l.sep.base) + ' · 산출 ' + wonT(l.sep.calcTax) + ' − 재산세 공제 ' + wonT(l.sep.ptCredit) + (l.sep.capCut ? ' − 상한 ' + wonT(l.sep.capCut) : ''));
    if (l.comb.sum > 0 || l.sep.sum > 0) add('agriL', '농어촌특별세(토지분 20%)', l.agri, '농특세법 §5①8호');
    return S;
  }
  
  function rowSteps(r) {
    var S = [], add = function (id, n, v, law, s) { S.push({ id: id, n: n, v: v, law: law || '', s: s || '' }); };
    if (r.house) S = S.concat(r.house.steps || hSteps(r.house, { houses: [] }));
    S = S.concat(lSteps(r.land));
    add('pay', '종부세 + 농특세', r.jbsPay, '', '주택분 + 토지분');
    add('prop', '재산세(본세)', r.prop, '지방세법 §111, §111의2', '물건별');
    add('local', '도시지역분 + 지방교육세', r.local, '지방세법 §112, §151');
    add('total', '보유세 합계', r.total, '', '종부세 + 농특세 + 재산세 + 도시지역분 + 지방교육세');
    return S;
  }
  var ORD = ['hsum', 'ded', 'fmv', 'hbase', 'rate', 'calc', 'ptc', 'cr', 'cap', 'jbsH', 'agriH', 'payH', 'lcomb', 'lsep', 'agriL', 'pay', 'prop', 'local', 'total'];
  
  function mergeSteps(list) {
    if (list.length === 1) return list[0].S;
    var out = [];
    ORD.forEach(function (id) {
      var xs = list.map(function (p) { return p.S.filter(function (x) { return x.id === id; })[0] || null; });
      var f = xs.filter(Boolean)[0]; if (!f) return;
      var num = xs.every(function (x) { return !x || typeof x.v === 'number'; });
      out.push({ id: id, n: f.n, law: f.law, s: '', v: num ? xs.reduce(function (a, x) { return a + (x ? x.v : 0); }, 0) : '',
        pair: list.map(function (p, i) { return [p.label, xs[i] ? xs[i].v : '—']; }) });
    });
    return out;
  }
  
  var EXN = { temp: '일시적 2주택(새로 산 주택)', inh: '상속주택', local: '지방 저가주택', land: '부속토지만 소유(건물은 남의 것)', pop: '인구감소지역 주택', popw: '비수도권 인구감소관심지역 주택', unsold: '비수도권 준공 후 미분양주택', small: '소형 신축주택(세율 주택 수만 뺌)', rent: '합산배제 임대주택(신고한 것)' };
  
  
  var EXQ = {
    temp: '원래 1주택이던 세대가 새 집을 사서 2채 · 2026.6.1. 현재 새 집 산 지 3년 안(살 때 두 집 다 조정대상지역이면 2년) · 9.16.~9.30. 신청',
    inh: '상속받은 집 · 상속일부터 5년 안, 또는 내 지분 40% 이하, 또는 내 지분만큼 공시가격 6억원(수도권 밖 3억원) 이하 중 하나',
    local: '공시가격 4억원 이하 + 수도권 밖 시·군(광역시 구, 세종 동 빼고 · 광역시 군, 세종 읍·면은 됨) · 9.16.~9.30. 신청',
    land: '건물은 다른 사람 것이고 나는 그 땅(부속토지)만 가짐 · 다른 1채는 건물까지 내 것 · 신청 없이',
    small: '2024.1.10.~2027.12.31. 준공·취득, 전용 60㎡ 이하, 취득가액 6억원(수도권 밖 3억원) 이하, 아파트 아님 · 세율 주택 수에서만 빠짐',
    rent: '임대사업자 + 사업자 등록, 9.16.~9.30. 합산배제 신고 · 매입 장기임대 = 임대 시작 때 공시가격 6억원(수도권 밖 3억원) 이하, 10년 이상, 임대료 5% 이내',
    pop: '1주택 세대가 2024.1.4.~2026.12.31. 인구감소지역 집 1채 취득 · 수도권·광역시(군 빼고)·원래 집과 같은 시군구 빼고 · 기준시가 4억원(수도권 밖 9억원) 이하 · 9.16.~9.30. 신청',
    popw: '1주택 세대가 수도권 밖 인구감소관심지역 집 1채 취득(광역시 구 빼고) · 원래 집과 다른 시군구 · 기준시가 4억원 이하 · 9.16.~9.30. 신청',
    unsold: '1주택 세대가 2024.1.10.~2026.12.31. 수도권 밖 준공 후 미분양주택을 사업주체에게서 처음 삼 · 전용 85㎡ 이하, 취득가액 7억원 이하 · 9.16.~9.30. 신청'
  };
  
  function judge(HH, base) {
    var n = HH.nHouse, ex = HH.exList || [], xo = HH.xrOnly || [], corp = base.owner === '법인', corpT = corp ? ' · 본인 = 법인(기본공제 0, 세액공제 없음)' : '';
    
    if (n >= 1 && corp) return '법인 — 1세대 1주택 아님(세대 주택 ' + n + '채 · 기본공제 0, 세액공제 없음 · §8①, §9②)';
    if (n >= 1 && base.nonres) return '비거주자 — 1세대 1주택 아님(세대 주택 ' + n + '채 · 1세대 1주택자 = 거주자만, 영 §2의3① · 9억 공제, 세액공제 없음)';
    var otT = HH.nOt ? ' · 주거용 오피스텔 ' + HH.nOt + '채 포함' : '';
    var xoT = xo.length ? ' · 소형 신축주택 ' + xo.length + '채 = 세율 주택 수에서만 뺌(영 §4의3③3호바목1)' : '';
    if (ex.length) {
      var ew = ex.map(function (o) { return EXN[o.ex] || ''; }).join(', ');
      var tk = ex.some(function (o) { return ['pop', 'popw', 'unsold'].indexOf(o.ex) >= 0; }) ? '조특법 §71의2②·§98의9②' : '§8④';
      var crT = ex.every(function (o) { return ['pop', 'popw', 'unsold'].indexOf(o.ex) >= 0; }) ? '세액공제는 2026년분 전체분(§9⑦⑨ 제외분에 없음 · 확인 필요), 2027~ 개편안 = 그 주택분 뺌' : '세액공제는 그 주택분 빼고 §9⑦⑨';
      var jT = HH.jointDeem ? ', 공동명의 §10의2 특례 신청 = ' + (HH.payer === 'sp' ? '배우자' : '본인') + '에게 두 주택 전체 귀속(책 p.121)' : '';
      return '주택 ' + n + '채 중 ' + ex.length + '채 주택 수 제외(' + ew + ') → ' + (HH.deem ? '1세대 1주택(' + tk + jT + ' · 12억 공제, ' + crT + ')' : '1세대 1주택 아님(' + HH.exWhy + ')' + (ex.some(function (o) { return ['inh', 'pop', 'popw', 'unsold'].indexOf(o.ex) >= 0; }) ? ' · 상속주택, 인구감소(관심)지역, 준공 후 미분양은 세율 주택 수에서만 뺌(영 §4의3③3호나·바목)' : '')) + xoT + corpT;
    }
    if (HH.marryOne) return '혼인 합가 ' + (HH.marry === '5' ? '5년' : '10년') + ' 안 — 본인, 배우자 각각 1세대 1주택(혼인 전부터 각자 1채 · 종부령 §1의2④ 혼인한 날부터 10년 동안 각각 1세대 · 각자 12억 공제, 나이·보유 세액공제)' + (HH.marry === '5' ? ' · 재산세 = 시가표준액이 높은 집만 1세대 1주택(지방세법 시행령 §110의2①9호, ②2호)' : ' · 재산세 = 세대 2주택(혼인 5년 지남 · 지방세법 시행령 §110의2①9호)');   
    if (HH.notOne && n >= 1) return '1세대 1주택 아님(배우자 아닌 세대원(자녀 등)과 함께 소유 · 영 §2의3① 「세대원 중 1명만」, §10의2 특례는 배우자만 · 조심2026소2049 · 세대 주택 ' + n + '채)' + xoT + corpT;
    if (xo.length) return '1세대 1주택 아님(세대 주택 ' + n + '채 · 소형 신축주택도 1세대 1주택 판정 주택 수에 들어감)' + xoT + corpT;
    return (n === 0 ? '주택 없음(토지, 건축물만)' : n === 1 ? '1세대 1주택(세대 주택 1채' + (HH.jointOne ? ', 부부 공동 = §10의2 특례 신청, 납세의무자 ' + (HH.jointPayer === 'sp' ? '배우자' : '본인') + '(영 §5의2③)' : HH.jointNo ? ', 부부 공동 = 특례 안 함, 각자 9억' : '') + ')' : '1세대 1주택 아님(세대 주택 ' + n + '채' + otT + ')') + corpT;
  }
  
  function assumeLines(YO, objs) {
    YO = YO || {}; var L = [], Ys = [2026, 2027, 2028, 2029], pc = function (v) { return Math.round(v * 1000) / 10 + '%'; };
    var g = YO.g != null ? YO.g : .03, gb = YO.gb || 0;
    if (Math.abs(g - .03) > 1e-12) L.push('가정 : 공시가격, 공시지가 연 상승률 ' + pc(g) + '(기본 3%)');
    
    var hg = (objs || []).map(function (o, i) { return (o.type === 'house' || o.type === 'otRes' || o.type == null) && gOk(o.g) ? (o.type === 'otRes' ? '주거용 오피스텔' : '주택') + (i + 1) + ' ' + pc(+o.g) : null; }).filter(Boolean);
    if (hg.length) L.push('가정 : ' + hg.join(', ') + '(집마다 공시가격 연 상승률 · 나머지 = 공통 ' + pc(g) + ')');
    if (Math.abs(gb) > 1e-12) L.push('가정 : 건축물 시가표준액 연 변동률 ' + pc(gb) + '(기본 0%)');
    function one(m, nm, rng, lo, hi, loY) {
      var a = Ys.filter(function (y) { return m && m[y] != null && m[y] !== '' && isFinite(+m[y]); });
      if (a.length) L.push('가정 : ' + nm + ' ' + a.map(function (y) { var v = +m[y], c = clampR(v, loY ? loY(y) : lo, hi); return y + ' ' + pc(c) + (Math.abs(c - v) > 1e-12 ? '(입력 ' + pc(v) + ' → 법 범위로 맞춤)' : ''); }).join(', ') + ' · 나머지 연도 = 법정 비율 · 법 범위 ' + rng);
    }
    var refY = function (y) { return FIX.r2 && YO.mode !== 'cur' && y >= (YO.reformStart || 2027) ? .7 : .6; };   
    one(YO.fmvSet, '종부세 주택분 공정시장가액비율', '60~100%(종부세법 §8① · 개편안 연도 70~100%)', .6, 1, refY);
    one(YO.ptFmvH, '재산세 주택 공정시장가액비율', '40~80%, 1세대 1주택 30~70%(지방세법 §110①2호)', .3, .8);
    one(YO.ptFmvL, '재산세 토지, 건축물 공정시장가액비율', '50~90%(지방세법 §110①1호)', .5, .9);
    return L;
  }
  
  function notesOf(HH, YO, anySpecial) {
    var todo = [
      '개편안은 정부안(8.4~8.20 입법예고, 9.1 확정, 9.3 국회 제출) — 2026-11-22 기준 국회 미통과(종부세법 §8 현행 원문 = 1세대 1주택 12억, 그 외 9억 · 시행령 §2의4 = 60% · 같은 법 의원안 제2221784호 재정경제기획위원회 소위 심사 중) · 의안 부칙(시행일) 원문 못 찾음 · 기본 = 2027년분부터 개편안, 현행 법 그대로 = [⚠ 두 값]',
      '개편 2027년 3주택 이상 6~12억 구간 1.3% — 원문 표의 열 대응이 불명확해 1·2주택과 같게 둠',
      '개편안 일반 다주택 기본공제 — 9.1 정부안 = 4억 + 5억 × 거주주택 공시가 비중(국회 미통과 · 9.1 수정사항은 1세대 1주택 비거주 12억, 부부 공동 비거주 6억만 바꿈 · 재정경제부 개편안 「그 외 4억 + (5억 × 거주주택 비중) ’27.1.1.」) · 기본 = 이 산식, ③ 칸 「9억」으로 종전 유지 가정도 볼 수 있음',
      '재산세 중복분 공제 분자의 표준세율 적용방법(영 §4의3⑤ 시행규칙 위임, 서식 작성요령) 원문 미확인 — 개인 = 1천분의 4(책 p.114, 홈택스 개인 25건 일치), 법인(공제 0원) = 누진 표준세율(홈택스 법인 2건 역산 · 2026-11-19) · 공제액은 부과 재산세를 넘지 않게',
      '세부담 상한(종부세법 §10 · 영 §5①) 올해 총세액 = 과세표준상한을 적용한 뒤의 재산세 + 종부세(영 §5① 원문 2026-11-19 확인) · 단년 계산의 직전 연도 총세액상당액 = ③ 입력값(영 §5② 「올해 주택을 직전 연도 법·가격으로 다시 계산」한 값을 넣어야 함)',
      '정부 사례③(공시 50억, 70세 10년 거주) 2027년 = 9.1 정부안(세부담상한 150% 유지) 기준 종부세 1,205.5만원, 보유세 2,524.9만원으로 검산 · 정부 표 1,942.1만원 = 8.3 원안 세부담상한 200% 적용값(엔진 오류 아님 · 2026-11-19 세법파트 고지액 정밀대조 4장)',
      '토지분 재산세 공제(영 §5의3) 분자 표준세율 적용방법(시행규칙 위임) 원문 미확인 — 최고세율(종합 1천분의 5, 별도 1천분의 4)로 계산',
      '공동명의 특례 미신청 부부의 2028년 공정시장가액비율 — 세대 1주택이라 70%로 둠(개편안 「1세대 1주택자 제외」 문언 해석 확인 필요)',
      '공동명의 특례 미신청 재산세 중복분 공제 분모 = 지분 공시가로 계산(전체 재산세 × 지분과 누진 차이 있음)',
      '2027년 이후 재산세 1세대 1주택 공정시장가액비율 43~45%, §111의2 특례세율(2026.12.28까지 유효) 연장 여부 — 현행 그대로 둠'
    ];
    if (anySpecial) todo.push('공시 9억 이하 1세대 1주택 재산세는 §111의2 특례세율로 계산함');
    var anyPrev = (HH.people || []).some(function (p) { return (p.inp.houses || []).some(function (h) { return h.prevPrice > 0; }); });   
    todo.push(anyPrev ? '작년 공시가격을 넣은 집 = 2026년분 재산세 과세표준상한(지방세법 §110③), 종전 §122 세부담상한 반영 · 직전 연도 재산세액 상당액은 작년 공시가격으로 다시 계산한 값(실제 고지 세액이 다르면 차이)' : '작년 공시가격 칸 비움 = 올해와 같다고 봄 → 2026년분 재산세 과세표준상한(지방세법 §110③), 종전 §122 세부담상한 안 걸림 · 작년보다 공시가격이 5% 넘게 오른 집은 작년 공시가격을 넣어야 고지액과 맞음');
    todo.push('연도별 표 공시가격, 공시지가 연 상승률 ' + (YO.g * 100).toFixed(1) + '% · 건축물 시가표준액 연 변동률 ' + (YO.gb * 100).toFixed(1) + '% — 가정값(공시가격 정책, 현실화율, 건물 경과연수 감가에 따라 달라짐)');
    todo.push('연도별 표 2027년 이후 재산세 1주택 특례 — ' + (YO.keepSpecial ? '연장된다고 가정함(체크)' : '법정 유효기한대로 끝난다고 봄(영 §109①2호 단서 2026년도 한정, §111의2 2026.12.28 성립분까지) · 해마다 연장 개정돼 온 규정이라 실제와 다를 수 있음'));
    if (YO.mode === 'reform') todo.push('연도별 개편안 — 국회 통과·부칙 원문 미확인 · 2027 = 1단계, 2028 = 2단계, 2029 = 개편안에 따로 정한 것 없어 2028안 유지로 둠');
    todo.push('개편안 거주기간 — 입법예고 「부득이한 사유로 거주하지 못한 기간도 거주기간에 포함」(사유 범위 = 시행령 위임 · 원문 못 찾음) → 거주기간 칸에 그 기간을 더해 넣어야 함');
    var FA = YO.fmvAdd || {};
    if ([2026, 2027, 2028, 2029].some(function (y) { return FA[y]; })) todo.push('종부세 공정시장가액비율 + %p 입력 = 가정(영 §2의4 개정 전제, 법 §8① 범위 60~100%) · ' + [2026, 2027, 2028, 2029].map(function (y) { return y + ' +' + Math.round((FA[y] || 0) * 100) + '%p'; }).join(', '));
    todo.push('종합합산 토지 45억 초과 4% 시행 — 「26년_부동산_세제개편안_요약_v8_원문검증」 20쪽 「시행 ’28.1.1.」로 2028년분부터 고침(2026-10-28 · 종전 2027) · 개조식 원문 PDF 다시 확인 필요');
    todo.push('종부세 토지 세부담 상한(§15) 직전 연도 상당액 계산방법(시행령) 원문 미조회 — 주택(영 §5②)처럼 「올해 토지를 직전 연도 법·가격으로 다시 계산한 재산세 + 종부세」 150%로 봄');
    todo.push('오피스텔 주거용 과세 가액 — 종부세법 §2 9호 「공시되지 아니한 경우 지방세법 §4① 단서 가액(시가표준액)」 · 국세청 오피스텔 기준시가를 넣으면 근사값');
    todo.push('업무용 오피스텔 부속토지 = 전부 별도합산(지방세법 §106①2호가목 · 영 §101①2호 바닥면적 × 용도지역별 배율 이내)으로 봄 · 기준면적 초과분은 종합합산');
    todo.push('1세대 1주택 = 목록의 세대 주택 수로 자동 판정 · 간주 1주택(§8④ 일시적 2주택, 상속주택, 지방 저가주택, 부속토지 · 조특법 §71의2② 인구감소(관심)지역 주택, §98의9② 준공 후 미분양주택)과 세율 주택 수 제외(소형 신축주택 등)는 물건 줄 「주택 수에서 빼기」를 고를 때만 반영 — 요건은 고른 사람이 확인');
    var EXL = (HH.exList || []).concat(HH.xrOnly || []).map(function (o) { return o.ex; });
    if (EXL.length) {
      if (EXL.indexOf('temp') >= 0) todo.push('일시적 2주택 요건(영 §4의2①) — 종전주택 1채를 가진 1세대 1주택자가 신규주택 취득, 과세기준일(6.1.) 현재 신규주택 취득일부터 2년(종전, 신규 모두 조정대상지역 · 조정지역 공고 전 취득·계약 제외) / 3년(그 외) 안 지남 · 9.16~9.30 신청(§8⑤) · 기한 안에 종전주택 못 팔면 추징 여부 별도 확인');
      if (EXL.indexOf('inh') >= 0) todo.push('상속주택 요건(영 §4의2② · §4의3③3호나목) — 상속 원인 취득 + ① 과세기준일 현재 상속개시일부터 5년 안 지남 ② 지분율 40% 이하 ③ 지분 상당 공시가격 6억(수도권 밖 3억) 이하 중 하나 · 1세대 1주택 간주는 9.16~9.30 신청(§8⑤), 세율 주택 수 제외는 보유현황 신고 때 서류 제출(영 §4의3④) · 근거 예규 서면-2024-부동산-0152(2026.7.9.) 「세율 적용 시 주택 수에서 제외되나, 과세표준에 합산하는 주택의 범위에는 포함」');
      if (EXL.indexOf('local') >= 0) todo.push('지방 저가주택 요건(영 §4의2③) — 공시가격 4억 이하 + 수도권 밖 광역시·특별자치시 아닌 곳, 광역시 군, 세종 읍·면, 서울 뺀 수도권 인구감소지역이면서 접경지역(재정경제부령 지역) 중 하나 · 9.16~9.30 신청(§8⑤)');
      if (EXL.indexOf('pop') >= 0 || EXL.indexOf('popw') >= 0) todo.push('인구감소(관심)지역 주택 요건 — ① 1세대 1주택 간주(조특법 §71의2②③) : 1주택 보유 1세대가 2024.1.4.~2026.12.31. 인구감소지역 또는 수도권 밖 인구감소관심지역 주택 1채 취득 · 9.16~9.30 신청 · 수도권(접경지역 제외), 광역시(군 제외), 기존 주택과 같은 시·군·구 제외 · 기준시가(취득일, 과세기준일) 수도권 밖 인구감소지역 9억, 그 외 4억(책 p.102~103, p.119) · 비수도권 인구감소관심지역은 2025.11.28. 이후 취득분부터(책 p.102 · 조특법 부칙 원문 미조회) ② 세율 주택 수 제외(영 §4의3③3호바목3)·4)) : 2026.1.1. 이후 취득분만, 인구감소지역 기준시가·공시가격 4억(수도권 밖 9억), 인구감소관심지역 4억 · 보유현황 신고 때 서류 제출(영 §4의3④) · 이 시뮬레이터는 고르면 간주 여부와 무관하게 세율 주택 수에서 뺌 — 2024~2025 취득분이 간주되지 않는 경우엔 빼지 않아야 함');
      if (EXL.indexOf('unsold') >= 0) todo.push('준공 후 미분양주택 요건 — 수도권 밖, 전용 85㎡ 이하, 취득가액 7억 이하(2026 개정 · 종전 6억), 사업주체·분양사업자에게서 최초 매매계약, 사용검사·사용승인일까지 미분양으로 선착순 공급, 매매계약서 지자체 미분양확인 날인(책 p.112, p.119) · ① 1세대 1주택 간주(조특법 §98의9②③) : 1주택 보유 1세대가 2024.1.10.~2026.12.31. 취득, 9.16~9.30 신청 ② 세율 주택 수 제외(영 §4의3③3호바목2)) : 취득 2024.1.10.~2027.12.31. — [확인 필요] 책 p.112 「24.1.10.~26.12.31.」와 다름 → 법령 원문(2027.12.31.) 기준으로 둠');
      if (EXL.indexOf('small') >= 0) todo.push('소형 신축주택 요건(영 §4의3③3호바목1)) — 2024.1.10.~2027.12.31. 취득 + 같은 기간 준공, 전용 60㎡ 이하, 취득가액 6억(수도권 밖 3억) 이하, 아파트 아님(도시형 생활주택 아파트는 됨), 사업주체·분양사업자에게서 최초 매매계약(책 p.111) · 세율 주택 수에서만 뺌(과세표준에는 합산) · 1세대 1주택 판정 주택 수에는 들어감(§8④, 조특법 간주 규정에 없음) · 보유현황 신고 때 서류 제출(영 §4의3④)');
      if (EXL.some(function (k) { return ['pop', 'popw', 'unsold'].indexOf(k) >= 0; })) todo.push('인구감소(관심)지역, 준공 후 미분양 간주 1주택의 세액공제 — §9⑦⑨는 §8④ 각 호 주택분만 공제에서 뺀다고 적고 조특법 §71의2②·§98의9②는 「§8①1호 1세대 1주택자로 본다」고만 적음(책 p.122도 부속토지, 신규, 상속, 지방 저가 4종만) → 두 주택 전체분에 세액공제를 줌 · 예규·심판 못 찾음(2026-10-29 law_lookup) — 확인 필요');
      if (HH.jointDeem || HH.jointDeemNo) todo.push('부부 공동명의 + 신규주택 등 1세대 1주택 특례 — 책 p.121 사례 ②③⑤(공동 + 한 사람 단독 = 그 사람이 신청), ④⑥(둘 다 공동 = 부부 모두 신청) 기준 · 신청한 사람에게 두 주택 지분 전체를 귀속하고 그 사람 나이·보유기간으로 세액공제(영 §5의2⑥⑧) · 법 §10의2①, 영 §5의2②는 「1주택만 소유」라고만 적어 조합 사례의 조문 근거를 원문에서 직접 못 찾음 — 책(국세청) 사례 기준, 확인 필요 · 둘 다 공동이면 본인(①칸 사람)을 납세의무자로 둠(2026 귀속부터 부부 합의로 선택 · 책 p.103)');
      if (EXL.indexOf('land') >= 0) todo.push('부속토지 요건(§8④1호) — 「주택의 건물과 부속토지의 소유자가 다른 경우의 그 부속토지」 · 나머지 1주택은 부속토지만 소유한 것이 아니어야 함 · 신청 없이 적용(§8⑤는 2~4호만) · 가액 칸 = 부속토지분 공시가격 · 세율 주택 수에서는 빼지 않음(영 §4의3③3호에 없음 — 2채라 2주택 이하 세율과 같음)');
      todo.push('주택 수 제외 공통 — 세액공제(고령자, 장기보유)는 빼는 주택분 산출세액(재산세 공제 뒤 세액을 공시가격으로 안분)을 뺀 금액에만 줌(§9⑦⑨ · 재산세 공제 전 산출세액으로 안분하는 해석이면 공제가 더 작아짐) · 2027~2029 개편안에 이 부분 바꾼다는 내용 못 찾음(재정경제부 2026.8.3 자료 요약 v8 범위) → 현행 유지로 둠 · 재산세 1세대 1주택 특례(지방세법)는 목록 주택 수 그대로(종부세 §8④ 간주 미적용) · ④ 명의 비교는 주택 수 제외 반영 안 함');
      if (!HH.deem && (HH.exList || []).length) todo.push('1세대 1주택 간주 안 함 — ' + HH.exWhy + ' · 보수적으로 1세대 1주택 아님으로 계산 (일시적 2주택, 지방 저가주택은 간주될 때만 세율 주택 수에서 뺌 · 영 §4의3③3호라·마목)');
    }
    if (HH.notOne) todo.push('배우자 아닌 세대원(같은 세대 자녀 등)과 공동소유 = 1세대 1주택 아님(영 §2의3① · 조심2026소2049 2026.9.3. 동일세대 자녀 상속지분 사례, 종합부동산세과-47 2009.12.21.) · 같은 세대 여부(영 §1의2 · 30세 미만 미혼 무소득 자녀는 부모 세대, 동거봉양 합가 10년은 각각 1세대)는 사실판단 · 재산세 1세대 1주택(지방세법 시행령 §110의2④ 단서 「같은 세대 내 공동소유 = 1개」)은 세대 주택 수 그대로');
    todo.push('주거용 오피스텔 판정(실제 주거 사용, 전입 등)은 사실판단 — 지방세법 §106③ 사실상 현황');
    var dflt = [
      '토지 재산세는 한 시군구에 다 있다고 보고 합산 · 도시지역분 0.14%, 지방교육세 20% 일괄 · 토지 세부담 상한(§15) 미반영',
      '명의 비교 = 목록 주택(공동은 집 전체 가액)으로 명의만 바꾼 연간 보유세 · 명의 이전 비용(증여세, 취득세, 양도세)은 넣지 않음 · 다주택 「나눔」은 공시가 큰 집부터 합이 작은 쪽에 배정',
      '주택 재산세 세부담 상한 = 종전 §122(주택공시가격 3억 이하 105%, 6억 이하 110%, 6억 초과 130%, 법인 150%) — 지방세법 부칙(법률 제19230호, 2023.3.14.) §15 「2028년 12월 31일까지는 종전의 규정」(2026-11-19 원문 확인) · 과세표준상한(§110③)과 함께 적용해 작은 세액 · 본세, 도시지역분 각각 · 1년차 = 물건의 「작년 공시가격」으로 직전 연도 상당액을 다시 계산(영 §118 2호가 본문 · 실제 고지 세액이 있으면 그 세액이 기준이라 다를 수 있음), 2년차부터 = 직전 연도 부과 재산세 · 작년 공시가격 비움 = 올해와 같다고 봄(두 상한 안 걸림) · 조례 세율 가감은 반영 안 함',
      '끝수(국고금 관리법 §47 · 2026-11-19 홈택스 모의계산 실측) : 과세표준, 산출세액, 재산세, 세액공제(고령자, 장기보유 따로), 상한 뒤 종부세 = 원 미만 버림, 농특세 = 원 미만 반올림(홈택스 실측) · 공제할 재산세 = 비율 소수 10자리 버림 뒤 주택 원 미만, 토지 10원 미만 버림 · 결과 값 = 홈택스 모의계산과 같은 원 단위, 「고지 예상」 = 세목마다 10원 미만 버림(§47①, ③) · 분납 = 종부세법 §20 · 영 §16①(250만 초과~500만 = 250만 초과분, 500만 초과 = 50% 이하)',
      '단계표, 명의 비교의 2027·2028 열 = 기본 2026 세제개편안(정부안, 같은 공시가격) · 「개편안 가정」을 끄면 현행법 그대로 · 재산세 1주택 특례 종료(2027~)는 연도별 표에만 반영',
      '공동명의 특례 미신청 = 부부 각자 지분 공시가로 계산(영 §4의3③1호 각자 1주택), 재산세는 세대 1주택 특례비율·세율 적용 후 지분 안분',
      '공동명의 사람별 재산세, 도시지역분, 지방교육세 = 세대 세액 × 지분(지방세법 §107①1호), 원 미만 그대로 · 사람별 원 미만 처리 규정 못 찾음 [확인 필요] · 고지 예상 = 10원 미만 버림(국고금 관리법 §47①③)',
      '2027년 세액공제 = 연령 + max(보유 × 1/2, 거주), 2028년 = 연령 + 거주, 합계 80% · 한도 800만원/600만원',
      '2028년 공정시장가액비율 80% = 3주택 이상 또는 조정대상지역 주택 보유(1세대 1주택 제외), 그 외 70%',
      '법인 = §9②3호 일반 법인 세율(공익법인 등 예외 미반영)',
      '연도별 표 기본값 : 2026~2029 4년 고정, 공시가격·공시지가 연 3%, 건축물 시가표준액 0%, 2027년분부터 2026 세제개편안(정부안 9.1 · 현행 법 그대로는 선택), 종부세 주택분 비율 + 0%p, 재산세 1주택 특례 2027년부터 본칙',
      '개편안 반영 항목(2027~) : 1세대 1주택 거주 14억, 비거주 12억 / 그 외 4억 + 5억 × 거주주택 공시가 비중 / 부부 공동 미신청 거주 9억, 비거주 6억 / 공정시장가액비율 70%(2028~ 3주택 이상, 조정지역 80%), 지정 하한 70% / 세율 6~12억 1.3%, 2028~ 가액 기준 일원화 / 법인 3.5%, 5.0% / 세액공제 연령 + 거주(2027 = max(보유 ÷ 2, 거주)), 한도 800만, 600만 / 인구감소지역, 준공 후 미분양 주택분 세액공제 제외 / 종합합산 토지 45억 초과 4%(2028~) / 세부담 상한 150% 유지(9.1 수정)',
      '연도별 표 나이, 보유기간, 거주기간 = ② 사람 칸 값 + 경과 연수(같은 주택 계속 보유, 실거주 계속으로 봄)',
      '연도별 세부담 상한 : 1년차는 ③ 직전연도 입력값만 씀(본인만) · 2년차부터 주택 = 종부세법 §10(영 §5② 올해 주택을 직전 연도 법·가격으로 다시 계산한 재산세 + 종부세 × 150%) + 재산세 과세표준상한(지방세법 §110③ · 영 §109의2 직전 연도 시가표준액 × 올해 비율 + 올해 과표 × 5%) + 주택 재산세 종전 §122(105/110/130%, 2028년분까지 · 특례세율 끝나는 해는 직전 연도도 표준세율로 다시 계산 = 영 §118 3호) / 토지, 건축물 = 재산세 §122(직전 연도 부과 재산세 × 150%) + 종부세 §15 · 토지, 건축물 도시지역분은 상한 미반영',
      '오피스텔 비교 = 목록의 오피스텔 줄만 반대 용도로 바꾸고 나머지 물건은 그대로, 사람별 합산 · 주거용이면 세대 주택 수에 들어가 1세대 1주택 자동 해제 · 업무용 → 주거용으로 바꿀 때 실거주 아님, 주택 시가표준액 칸이 비면 건물분 + 토지분 · 주거용 주택 가액은 공시가격 상승률, 업무용 건물분은 건축물 변동률을 씀',
      '오피스텔 양도세, 취득세 주택 수(지방세법 §13의3 4호), 임대소득 차이는 넣지 않음 — 보유세만'
    ];
    return { flags: todo, defaults: dflt };
  }
  function sumRows(Ys) {   
    return Ys[0].rows.map(function (r, i) {
      var o = { year: r.year, houseSum: 0, jbsPay: 0, prop: 0, local: 0, total: 0 };
      Ys.forEach(function (Y) { var x = Y.rows[i]; o.houseSum += x.houseSum; o.jbsPay += x.jbsPay; o.prop += x.prop; o.local += x.local; o.total += x.total; });
      return o;
    });
  }
  
  
  
  function report(I) {
    I = I || {};
    var base = Object.assign({ owner: '개인', age: 0, hold: 0, resid: 0, prev: null, multi: '산식', jointPayer: 'me', nonres: false }, I.base || {});
    var sp = Object.assign({ age: 0, hold: 0, resid: 0 }, I.sp || {});
    var objs = (I.objs || []).filter(function (o) { return o.price > 0 || o.land > 0; });
    var YO = Object.assign({ start: 2026, years: 4, g: .03, gb: 0, fmvAdd: {}, reformStart: 2027, keepSpecial: false, mode: 'reform' }, I.yo || {});   
    var HH = household(base, objs, sp);
    var jOn = HH.jointOne || HH.jointDeem, alt = null;
    if (HH.jointOne || HH.jointNo || HH.jointDeem || HH.jointDeemNo) alt = household(base, objs.map(function (o) { return Object.assign({}, o, { elect: !jOn }); }), sp);
    if (!HH.people.length) return { empty: true, HH: HH, judge: judge(HH, base), err: ['물건(주택·토지 가액)을 넣어 주세요'] };
    var people = HH.people.map(function (p) {
      return { key: p.key, label: p.label, inp: p.inp, cur: yearly(p.inp, Object.assign({}, YO, { mode: 'cur' })), reform: yearly(p.inp, Object.assign({}, YO, { mode: 'reform' })) };
    });
    function pack(k) { var rows = sumRows(people.map(function (p) { return p[k]; })); return { rows: rows, total: rows.reduce(function (a, r) { return a + r.total; }, 0) }; }
    var C = pack('cur'), F = pack('reform');
    var now = { year: C.rows[0].year, jbsPay: C.rows[0].jbsPay, prop: C.rows[0].prop, local: C.rows[0].local, total: C.rows[0].total, houseSum: C.rows[0].houseSum };
    var altT = null;
    if (alt) altT = ['cur', 'reform'].map(function (mode) { return sumRows(alt.people.map(function (p) { return yearly(p.inp, Object.assign({}, YO, { mode: mode })); })).reduce(function (a, r) { return a + r.total; }, 0); });
    var steps = mergeSteps(people.map(function (p) { return { label: p.label, S: rowSteps(p.cur.rows[0]) }; }));
    var anySpecial = people.some(function (p) { return (p.inp.houses || []).some(liveH) && calc0(p.inp, 2026).anySpecial; });
    var N = notesOf(HH, YO, anySpecial);
    
    if (HH.marryOne) N.flags.push('혼인 합가(종부령 §1의2④, 지방세법 시행령 §110의2①9호) — 혼인 전부터 각자 1채, 혼인 뒤 더 산 집 없음, 혼인일 기준 5년·10년은 답 기준 · 배우자 = 거주자로 봄 · 2027년 이후 연도도 같은 판정(혼인 10년·5년이 지나는 해는 따로 보지 않음)');
    if (HH.ptBy) N.flags.push('재산세 1세대 1주택 집마다 판정(지방세법 시행령 §110의2) — 빼는 집(상속개시일부터 5년 안 상속주택, 인구감소(관심)지역 주택, 혼인 5년 안)은 표준세율·60%, 남은 1채만 특례' + (HH.hhOther ? ' · 같은 세대 다른 가족 단독 집 ' + HH.hhOther + '채를 세대 주택 수에 넣음(계산에는 그 집 세금 없음)' : '') + ' · 2027년 이후도 같은 판정(5년이 지나는 해는 따로 보지 않음)');
    if (base.noCity) N.flags.push('도시지역분(지방세법 §112) 0원 — 도시지역분 적용대상 지역 밖이라는 답 기준 · 집과 땅 모두 같은 답(물건마다 다르면 고지서로 확인)');
    if (rgOk(base.combSplit)) N.flags.push('땅(종합합산) 재산세 = 시·군·구별로 나눠 누진세율(지방세법 §113①1호) · 몫 ' + rgOk(base.combSplit).map(function (w) { return Math.round(w * 1000) / 10 + '%'; }).join(', ') + ' · 도시지역분, 종부세는 합계 그대로 · 배우자 몫 땅도 같은 비율로 봄');
    if (+base.landUp > 0) N.flags.push('토지 세부담 상한 1년차(지방세법 §122, 종부세법 §15) — 작년 공시지가 = 올해 ÷ (1 + ' + Math.round(base.landUp * 1000) / 10 + '%) · 직전 연도 세액 = 그 값으로 2026년 법령을 다시 적용한 상당액(고지서 금액과 다를 수 있음)');
    var dual = [];
    
    var corpH = people.filter(function (p) { return p.inp.owner === '법인' && (p.inp.houses || []).some(liveH); });
    if (corpH.length) {
      var c04 = sumRows(people.map(function (p) { return yearly(Object.assign({}, p.inp, { ptNum04: true }), Object.assign({}, YO, { mode: 'cur' })); }));
      dual.push('법인 주택 재산세 중복분 공제 분자(영 §4의3①) — 누진 표준세율(홈택스 법인 고지 2건 역산 · 이 계산) 2026년 보유세 ' + wonT(C.rows[0].total) + ' / 1천분의 4(조문 문언, 개인과 같은 방식 · 서울행법 2023구합71483 계산례) ' + wonT(c04[0].total) + ' · 표준세율 적용방법을 맡긴 시행규칙 조문 원문 못 찾음 [확인 필요]');
    }
    
    var nrP = people.filter(function (p) { return p.inp.nonres && p.inp.owner !== '법인' && (p.inp.houses || []).some(liveH); });
    if (nrP.length) {
      var nrAlt = base.nonresPtOne === false;   
      var HHn = household(Object.assign({}, base, { nonresPtOne: nrAlt }), objs, sp), nrT = sumRows(HHn.people.map(function (p) { return yearly(p.inp, Object.assign({}, YO, { mode: 'cur' })); }));
      if (Math.round(nrT[0].total) !== Math.round(C.rows[0].total)) { var L60 = '1세대 1주택 아님 60%(국세청 「해외납세자 세금상식」 p.64)', L45 = '국내 세대별 주민등록표에 1세대로 올라 있으면 1세대 1주택 43~45%(지방세법 시행령 §110의2① 문언 · 비거주자 제외 문언 없음)';
        dual.push('비거주자 1주택 재산세 공정시장가액비율 — ' + (nrAlt ? L60 : L45) + ' · 이 계산 2026년 보유세 ' + wonT(C.rows[0].total) + ' / ' + (nrAlt ? L45 : L60) + ' ' + wonT(nrT[0].total) + ' · 예규, 심판례, 행안부 회신 못 찾음 [확인 필요]'); }
    }
    
    var row0 = function (flag) { return sumRows(people.map(function (p) { return yearly(Object.assign({}, p.inp, flag), Object.assign({}, YO, { mode: 'cur', years: 1 })); }))[0]; };
    var e1r = row0({ ptExact: true });
    if (Math.round(e1r.jbsPay) !== Math.round(C.rows[0].jbsPay)) dual.push('공제할 재산세 끝수 — 홈택스 모의계산(비율 소수 10자리 버림 뒤 원 미만 버림 · 이 계산) 2026년 종부세 + 농특세 ' + wonT(C.rows[0].jbsPay) + ' / 곱한 뒤 나누기(「2026 주택과 세금」 p.101 324,000) ' + wonT(e1r.jbsPay) + ' · 법령에 끝수 단계 규정 없음 [확인 필요]');
    var n2r = row0({ nongTrunc: true });
    if (Math.round(n2r.jbsPay) !== Math.round(C.rows[0].jbsPay)) dual.push('농특세 원 미만 끝수 — 홈택스 모의계산 반올림(이 계산) 2026년 종부세 + 농특세 ' + wonT(C.rows[0].jbsPay) + ' / 국고금 관리법 §47① 끝수 버림 ' + wonT(n2r.jbsPay) + ' · 고지(10원 미만 버림)도 이에 따라 10원 차이 날 수 있음 [확인 필요]');
    
    var refMain = YO.mode !== 'cur';
    dual.push('2027년 이후 세제 — ' + (refMain ? '2026 세제개편안(정부안 9.1, 국회 미통과 · 이 계산 기본) 4년 보유세 ' + wonT(F.total) + ' / 현행 법 그대로 ' + wonT(C.total) : '현행 법 그대로(이 계산) 4년 보유세 ' + wonT(C.total) + ' / 2026 세제개편안(정부안 9.1, 국회 미통과) ' + wonT(F.total)) + '(개편안 − 현행 ' + (F.total - C.total >= 0 ? '+' : '') + wonT(F.total - C.total) + ') · 연도별 개편안 / 현행 : ' + C.rows.map(function (r, i) { return r.year + ' ' + wonT(F.rows[i].total) + ' / ' + wonT(r.total); }).slice(1).join(', ') + ' · 2026년분은 둘 다 현행');
    if (altT) dual.push((HH.jointDeem || HH.jointDeemNo ? '부부 공동명의 + 신규주택 등' : '부부 공동 1주택') + ' §10의2 특례 — 지금 ' + (jOn ? '신청' : '안 함') + ' 4년 개편안 ' + wonT(F.total) + ', 현행 ' + wonT(C.total) + ' / ' + (jOn ? '안 함(각자 9억)' : '신청(12억)') + '이면 개편안 ' + wonT(altT[1]) + ', 현행 ' + wonT(altT[0]) + ' · 신청은 9.16.~9.30.(§10의2)');
    var rc = runCases(), rok = rc.filter(function (r) { return r.ok; }).length;
    var basis = refMain ? '가정 : 2027년분부터 2026 세제개편안(정부안 9.1, 국회 미통과) 기준 · 2026년분 = 현행 법 · 현행 법 그대로 값은 [⚠ 두 값]' : '가정 : 2027년분 이후도 현행 법 그대로(선택) · 2026 세제개편안 값은 [⚠ 두 값]';
    var notes = [basis].concat(assumeLines(YO, objs)).concat(['2026년분 = 현행 법(과세기준일 2026.6.1. · §3) · 2027년 이후 = 공시가격 연 ' + (YO.g * 100).toFixed(1) + '% 가정 추정', '정부 사례 검산(재정경제부 2026.8.3 문답자료 별첨) ' + rok + ' / ' + rc.length + '건 일치(±0.1만원)']);
    return { HH: HH, judge: judge(HH, base), base: base, sp: sp, yo: YO, people: people, cur: C, reform: F, main: refMain ? F : C, mainMode: refMain ? 'reform' : 'cur', basis: basis, now: now, alt: alt, altT: altT, jOn: jOn, steps: steps, dual: dual, flags: N.flags, defaults: N.defaults, notes: notes, assume: assumeLines(YO, objs), anySpecial: anySpecial };
  }

  return { setFix: setFix, limRate: limRate, priorPT: priorPT, calc: calc, calc0: calc0, report: report, judge: judge, notesOf: notesOf, hSteps: hSteps, lSteps: lSteps, rowSteps: rowSteps, mergeSteps: mergeSteps, EXN: EXN, EXQ: EXQ, CASES: CASES, installment: installment, land: land, person: person, scenarios: scenarios, runCases: runCases, yearly: yearly, assumeLines: assumeLines, officetel: officetel, applied: applied, household: household, propTax: propTax, EOK: EOK, MAN: MAN };
})();
if (typeof module !== 'undefined') module.exports = JBS;
