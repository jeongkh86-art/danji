













var IGTC = (function () {
  var G = (typeof IGT !== 'undefined' && IGT) || (typeof require === 'function' ? require('./상증세_엔진.js').IGT : null);
  var C = (typeof CIT !== 'undefined' && CIT) || (typeof require === 'function' ? require('./법인세_엔진.js').CIT : null);
  if (!G || !C) throw new Error('IGTC : 상증세_엔진.js(IGT) · 법인세_엔진.js(CIT) 가 먼저 있어야 함');
  var R = {
    sumFloor: 10000000,                 
    inh: {
      minorPerYear: 10000000,           
      minorAge: 19,
      elderly: 50000000,                
      disabledPerYear: 10000000,        
      funeralMin: 5000000, funeralMax: 10000000, bonganMax: 5000000,   
      limitFloor: 500000000             
    },
    fee: { appraisal: 5000000, stockEval: 10000000 },   
    sp45: { ctrl: 0.30, threshold: 100000000, lowRate: 0.30, lowAmt: 300000000, selfFrom: '1900-01-01' }   ,   
    presume: { y1: 200000000, y2: 500000000, rate: 0.20, cap: 200000000 },   
    s35: { relRate: 30, relCap: 300000000, othRate: 30, othDed: 300000000 }   
  };
  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var n = parseFloat(String(v).replace(/[,\s원]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function has(v) { return v !== undefined && v !== null && v !== ''; }
  function w(x) { return Math.round(x).toLocaleString('ko-KR') + '원'; }
  function baseTax(b) { return G.rateTax(num(b), G.R.rate); }
  
  
  function pay10(x) { return Math.max(0, Math.floor((x + 1e-6) / 10) * 10); }
  
  var REL = {
    spouse:   { ded: 'spouse',   lab: '배우자',                      law: '§53 1호' },
    parent:   { ded: 'lineal',   lab: '직계존속(부모 등)',            law: '§53 2호' },
    child:    { ded: 'lineal_adult', lab: '직계비속(자녀 등)',        law: '§53 3호' },
    grand:    { ded: 'lineal',   lab: '조부모 등(세대생략)',          law: '§53 2호 · §57' },
    relative: { ded: 'relative', lab: '기타친족(4촌 이내 혈족, 3촌 이내 인척)', law: '§53 4호' },
    other:    { ded: 'other',    lab: '그 밖의 사람',                 law: '§53(공제 없음)' }
  };
  function dedCap(key, minor) {
    var D = G.R.giftDed;
    if (key === 'spouse') return D.spouse;
    if (key === 'lineal') return minor ? D.minor : D.adult;
    if (key === 'lineal_adult') return D.adult;
    if (key === 'lineal_minor') return D.minor;
    if (key === 'relative') return D.relative;
    return D.other;
  }

  
  function giftSpecial(o) {
    var st = o.special === 'startup', amt = Math.max(0, num(o.amount) - num(o.debt)), sp = Math.max(0, num(o.specialPrior));
    var ratio = st ? 1 : (has(o.bizRatio) ? Math.min(1, Math.max(0, num(o.bizRatio))) : 1);
    var spAmt = Math.floor(amt * ratio + 1e-6), lim, ded, inLim, base, tax, rate;
    if (st) { var S = G.startupTax(spAmt, sp, !!o.hire10); lim = o.hire10 ? G.R.startup.limitHire : G.R.startup.limit; ded = G.R.startup.deduct;
      inLim = Math.max(0, Math.min(spAmt, lim - sp)); base = Math.max(0, Math.min(sp + inLim, lim) - ded); tax = Math.max(0, S.taxNow); rate = G.R.startup.rate; }
    else { lim = G.bizInhCap(num(o.bizYears)); ded = G.R.special.deduct; inLim = Math.max(0, Math.min(spAmt, lim - sp)); base = Math.max(0, sp + inLim - ded);
      tax = Math.max(0, G.specialTax(base) - (sp > 0 ? G.specialTax(Math.max(0, sp - ded)) : 0)); rate = base > G.R.special.lowLimit ? G.R.special.high : G.R.special.low; }
    tax = Math.floor(tax + 1e-6);
    var over = Math.max(0, amt - inLim), gen = over > 0 ? gift(Object.assign({}, o, { special: null, amount: over, debt: 0 })) : null;
    var payable = tax + (gen ? gen.payableTax : 0);
    var nm = st ? '창업자금 과세특례(조특법 §30의5)' : '가업승계 주식 과세특례(조특법 §30의6)', law = st ? '조특법 §30의5①' : '조특법 §30의6①', L = [];
    L.push({ k: '증여재산가액', v: amt, law: '§47①' });
    if (!st && ratio < 1) L.push({ k: '  그중 가업자산상당액(' + Math.round(ratio * 10000) / 100 + '%)', v: spAmt, law: '조특령 §27의6⑩' });
    if (sp > 0) L.push({ k: '+ 앞서 받은 같은 특례 증여(합산)', v: sp, law: st ? '조특법 §30의5①' : '조특법 §30의6①' });
    L.push({ k: '= ' + nm + ' 과세가액' + (lim > 0 ? '(한도 ' + w(lim) + ')' : '(부모 경영 10년 미만 — 특례 안 됨)'), v: sp + inLim, law: law });
    L.push({ k: '− 특례 공제', v: Math.min(sp + inLim, ded), law: law });
    L.push({ k: '= 과세표준(특례분)', v: base, law: law });
    L.push({ k: '× 세율', v: rate, rate: true, deduct: 0, law: law });
    L.push({ k: '= 산출세액(특례분)' + (sp > 0 ? ' — 앞 특례분 세액 뺌' : ''), v: tax, law: law, sub: '신고세액공제 없음(조특법 §30의5⑪' + (st ? '' : ' · §30의6⑤ 준용') + ')' });
    if (gen) { L.push({ k: '한도·가업자산 밖 몫 = 일반 증여', v: over, law: '상증법 §47 · §53 · §56' }); L.push({ k: '  일반 증여 납부할 세액', v: gen.payableTax, law: '§56 · §58 · §69' }); }
    L.push({ k: '= 납부할 세액', v: payable, law: '', big: true });
    var payable10 = pay10(payable);
    if (payable10 !== Math.floor(payable + 1e-6)) L.push({ k: '  고지·납부 금액(10원 미만 버림)', v: payable10, law: '국고금 관리법 §47①' });
    return { kind: 'gift', special: { kind: o.special, limit: lim, inLimit: inLim, prior: sp, ratio: ratio, base: base, tax: tax, over: over, general: gen }, grossGift: amt, priorGifts: 0, taxableTotal: sp + inLim,
      deduction: Math.min(sp + inLim, ded), taxBase: base, belowTaxMinimum: false, marginalRate: rate, progressiveDeduct: 0, calculatedTax: tax + (gen ? gen.calculatedTax : 0),
      genSkip: false, genSkipSurcharge: 0, prepaidTax: gen ? gen.prepaidTax : 0, reportCredit: gen ? gen.reportCredit : 0, payableTax: payable, payable10: payable10, lines: L };
  }

  
  function gift(o) {
    o = o || {};
    if (o.special === 'startup' || o.special === 'biz') return giftSpecial(o);   
    var rel = REL[o.rel] ? o.rel : null;
    var key = o.dedKey || (rel ? REL[rel].ded : 'other');
    var minor = !!o.minor;
    var skip = (o.skip !== undefined) ? !!o.skip : (rel === 'grand' && !o.parentDead);
    var gross = Math.max(0, num(o.amount) - num(o.debt));
    var prior = num(o.prior), priorIn = prior;
    var priorBelowFloor = prior > 0 && prior < R.sumFloor;
    if (priorBelowFloor) prior = 0;
    var taxableTotal = gross + prior;
    var cap = dedCap(key, minor);
    
    var smallDed = 0;
    if (priorBelowFloor) { var cl0 = Math.max(0, cap - num(o.usedDed)); smallDed = Math.min(has(o.priorDed) ? Math.max(0, num(o.priorDed)) : priorIn, priorIn, cl0); }
    var deduction = Math.max(0, cap - num(o.usedDed) - smallDed);
    var capLeft = deduction;
    var priorDedIn = has(o.priorDed) ? Math.max(0, num(o.priorDed)) : null;
    var priorDedRaw = priorDedIn; if (priorDedIn !== null && priorDedIn > capLeft) priorDedIn = capLeft;   
    if (priorDedIn !== null && prior > 0) deduction = Math.min(priorDedIn, prior) + Math.min(Math.max(0, cap - num(o.usedDed) - priorDedIn), gross);
    var mbOK = !!o.marriage && (rel ? (rel === 'parent' || rel === 'grand') : true);   
    var mb = mbOK ? Math.max(0, G.R.giftDed.marriageBirth - num(o.marriageUsed)) : 0;   
    var dedGen = deduction;
    deduction += mb;
    deduction = Math.min(deduction, taxableTotal);
    var taxBase = Math.max(0, Math.floor(taxableTotal - deduction + 1e-6));   
    var b = baseTax(taxBase), calculated = Math.max(0, b.tax);
    var belowMin = G.belowMin(taxBase);
    if (belowMin) calculated = 0;
    var surcharge = 0, skipGross = 0, priorSur = 0, priorSurAssumed = false, sRate = 0;
    
    var priorGross = (prior > 0 && has(o.priorGross)) ? Math.max(prior, num(o.priorGross)) : prior;
    if (skip) {
      skipGross = Math.max(0, num(o.amount)) + priorGross;
      sRate = G.skipRate(minor, skipGross);
      if (has(o.priorSurcharge)) priorSur = Math.max(0, num(o.priorSurcharge));
      else if (prior > 0) {
        var uIn = (priorDedIn !== null) ? priorDedIn : capLeft;
        var psBase = Math.max(0, prior - Math.min(prior, uIn));
        priorSur = (psBase >= G.R.minBase) ? Math.max(0, baseTax(psBase).tax) * G.skipRate(minor, priorGross) : 0;
        priorSurAssumed = priorSur > 0;
      }
      surcharge = Math.max(0, calculated * sRate - priorSur);
    }
    var beforeCredit = calculated + surcharge;
    var prepaid = num(o.priorTax);
    var pBase = Math.max(0, prior - Math.min(prior, priorDedIn !== null ? priorDedIn : capLeft));
    var prepaidCap = taxBase > 0 ? calculated * Math.min(1, pBase / taxBase) : 0;
    var prepaidIn = prepaid > 0 ? prepaid : 0, prepaidCapped = false, prepaidAuto = false;
    if (prepaid > 0) { if (prepaid > prepaidCap) { prepaid = prepaidCap; prepaidCapped = true; } }
    else if (prior > 0 && taxBase > 0 && pBase > 0 && !has(o.priorTax)) { prepaid = Math.min(Math.max(0, baseTax(pBase).tax), prepaidCap); prepaidAuto = true; }   
    else prepaid = 0;
    var afterPrepaid = Math.max(0, beforeCredit - prepaid);
    var reportCredit = Math.floor(afterPrepaid * G.R.report + 1e-6);   
    var payable = Math.max(0, afterPrepaid - reportCredit);
    var L = [];
    
    if (num(o.debt) > 0) { L.push({ k: '증여재산가액', v: num(o.amount), law: '§47①' }); L.push({ k: '− 인수채무(부담부증여)', v: Math.min(num(o.debt), num(o.amount)), law: '§47①' }); }
    else L.push({ k: '증여재산가액', v: gross, law: '§47①' });
    if (priorIn > 0) L.push({ k: priorBelowFloor ? '10년 내 같은 사람 증여 — 1천만원 미만, 합산 안 함' : '+ 10년 내 같은 사람 증여 합산', v: prior, law: '§47②' });
    L.push({ k: '= 증여세 과세가액', v: taxableTotal, law: '§47' });
    L.push({ k: '− 증여재산공제(' + (rel ? REL[rel].lab : key) + ')', v: dedGen > taxableTotal ? taxableTotal : dedGen, law: rel ? REL[rel].law : '§53', sub: '한도 ' + w(cap) + (num(o.usedDed) > 0 ? ', 10년 안에 다른 사람에게서 쓴 공제 ' + w(num(o.usedDed)) + ' 뺌' + (num(o.usedDed) > cap ? '(한도 ' + w(cap) + '보다 많이 넣음 → 남은 공제 0 · 넣은 값 확인 필요)' : '') : '') + (smallDed > 0 ? ', 1천만원 미만이라 합산 안 한 같은 사람 증여 때 쓴 공제 ' + w(smallDed) + ' 뺌(§53 10년 통산)' : '') + (priorDedRaw !== null && priorDedRaw > priorDedIn ? ', 앞 증여 때 쓴 공제 ' + w(priorDedRaw) + ' 넣음 → 한도 안 ' + w(priorDedIn) + '으로 봄(§53 10년 통산 · 넣은 값 확인 필요)' : '') });
    if (mb > 0) L.push({ k: '− 혼인·출산 증여재산공제', v: deduction - Math.min(dedGen, taxableTotal), law: '§53의2' });
    L.push({ k: '= 과세표준', v: taxBase, law: '§55①' });
    L.push({ k: '× 세율', v: b.rate, rate: true, deduct: b.deduct, law: '§56(§26 세율)' });
    L.push({ k: '= 산출세액' + (belowMin ? '(과세표준 50만원 미만 — 부과 안 함)' : ''), v: calculated, law: belowMin ? '§55②' : '§56' });
    if (skip) L.push({ k: '+ 세대생략 할증(' + Math.round(sRate * 100) + '%)', v: surcharge, law: '§57 · 령 §46의3', sub: priorSur > 0 ? '종전 할증 ' + w(priorSur) + ' 뺌' : '' });
    if (prepaid > 0 || prior > 0) L.push({ k: '− 납부세액공제(10년 내 합산분)', v: prepaid, law: '§58', sub: '한도 ' + w(prepaidCap) });
    L.push({ k: '− 신고세액공제(' + Math.round(G.R.report * 100) + '%)', v: reportCredit, law: '§69' });
    L.push({ k: '= 납부할 세액', v: payable, law: '', big: true });
    var payable10 = pay10(payable);
    if (payable10 !== Math.floor(payable + 1e-6)) L.push({ k: '  고지·납부 금액(10원 미만 버림)', v: payable10, law: '국고금 관리법 §47①' });
    return {
      kind: 'gift', grossGift: gross, priorGifts: prior, priorInput: priorIn, priorBelowFloor: priorBelowFloor, taxableTotal: taxableTotal,
      deductionCap: cap, deductionGeneral: Math.min(dedGen, taxableTotal), marriageDeduction: deduction - Math.min(dedGen, taxableTotal), deduction: deduction,
      taxBase: taxBase, belowTaxMinimum: belowMin, marginalRate: b.rate, progressiveDeduct: b.deduct, calculatedTax: calculated,
      genSkip: skip, genSkipRate: skip ? sRate : 0, genSkipSurcharge: surcharge, genSkipGross: skipGross, priorGrossUsed: priorGross !== prior, priorSurcharge: priorSur, priorSurchargeAssumed: priorSurAssumed,
      prepaidTax: prepaid, prepaidTaxInput: prepaidIn, prepaidTaxCap: prepaidCap, prepaidTaxCapped: prepaidCapped, prepaidTaxAuto: prepaidAuto, priorGiftTaxBase: pBase,
      priorDeductionAssumed: prior > 0 && priorDedIn === null, priorDedCapped: priorDedRaw !== null && priorDedRaw > priorDedIn ? { input: priorDedRaw, used: priorDedIn } : null, usedDedOver: num(o.usedDed) > cap, smallPriorDed: smallDed, reportCredit: reportCredit, payableTax: payable, payable10: payable10, effectiveRate: gross > 0 ? payable / gross : 0, lines: L
    };
  }

  
  
  function jointPrep(o) {
    var J = o.priorJoint; if (!J || !(num(o.prior) > 0) || !(has(J.tax) || has(J.base) || num(J.other) > 0)) return { o: o, info: null };
    var p = Math.max(0, num(o.prior)), ot = Math.max(0, num(J.other)), tot = p + ot, sh = tot > 0 ? p / tot : 1, n = Object.assign({}, o);
    var ded = has(J.ded) ? Math.max(0, num(J.ded)) : G.R.giftDed.adult, jb = has(J.base) ? Math.max(0, num(J.base)) : Math.max(0, tot - Math.min(tot, ded));
    
    var ord = J.order === 'dead' || J.order === 'spouse' ? J.order : 'same', dTot = Math.max(0, tot - Math.min(tot, jb)), dDead, dSp;
    if (ord === 'dead') { dDead = Math.min(p, dTot); dSp = Math.min(ot, dTot - dDead); }
    else if (ord === 'spouse') { dSp = Math.min(ot, dTot); dDead = Math.min(p, dTot - dSp); }
    else { dDead = null; dSp = null; }
    n.priorBase = ord === 'same' ? Math.floor(jb * sh + 1e-6) : Math.max(0, p - dDead); delete n.priorDed;
    var taxSeq = null;
    if (has(J.tax)) {
      n.priorTax = Math.floor(Math.max(0, num(J.tax)) * sh + 1e-6);
      if (ord === 'dead') taxSeq = Math.min(num(J.tax), Math.max(0, baseTax(n.priorBase).tax));
      else if (ord === 'spouse') taxSeq = Math.max(0, num(J.tax) - Math.max(0, baseTax(Math.max(0, ot - dSp)).tax));
    }
    return { o: n, info: { share: sh, other: ot, order: ord, dedTotal: dTot, dedDead: ord === 'same' ? Math.max(0, p - n.priorBase) : dDead, dedSpouse: ord === 'same' ? null : dSp, jointTax: has(J.tax) ? num(J.tax) : null, jointBase: jb, baseAssumed: !has(J.base), tax: has(J.tax) ? n.priorTax : null, taxSeq: taxSeq, base: n.priorBase } };
  }
  
  function presumedInherit(p) {
    p = p || {}; var P = R.presume, a = Math.max(0, num(p.amount)), u = Math.min(a, Math.max(0, num(p.unexplained))), two = num(p.within) === 2;
    var th = two ? P.y2 : P.y1, hit = a >= th, ded = Math.min(a * P.rate, P.cap), amt = hit && u >= ded ? Math.floor(u - ded + 1e-6) : 0;
    return { amount: amt, hit: hit, th: th, ded: ded, unexplained: u, base: a, within: two ? 2 : 1 };
  }
  function inherit(o) {
    o = o || {}; var JP = jointPrep(o); o = JP.o;
    var PZ = o.presumedCalc ? presumedInherit(o.presumedCalc) : null;   
    var gross = num(o.estate) + (PZ ? PZ.amount : 0), prior = num(o.prior), debts = num(o.debts);
    var funeralGiven = has(o.funeral) || has(o.bongan);
    var funeralAssumed = !funeralGiven && !o.noFuneral;
    var fD = funeralAssumed ? R.inh.funeralMin : 0, fB = 0;
    if (funeralGiven) { fD = Math.min(R.inh.funeralMax, Math.max(R.inh.funeralMin, Math.max(0, num(o.funeral)))); fB = Math.min(R.inh.bonganMax, Math.max(0, num(o.bongan))); }
    var funeralDeduct = fD + fB;
    var taxable = Math.max(0, gross - debts - funeralDeduct + prior);
    var kids = Math.max(0, Math.round(num(o.kids))), parents = Math.max(0, Math.round(num(o.parents)));
    var childDed = kids * G.R.inh.child;
    var minorYrs = Math.max(0, Math.ceil(num(o.minorYears)));
    var minorDed = minorYrs * R.inh.minorPerYear;
    var elderlyDed = Math.max(0, Math.round(num(o.elderly))) * R.inh.elderly;
    var disYrs = Math.max(0, Math.ceil(num(o.disabledYears)));
    var disDed = disYrs * R.inh.disabledPerYear;
    var dBasic = G.R.inh.basic + childDed + minorDed + elderlyDed + disDed;
    var mode = o.deductMode || 'auto';
    var hasSp = !!o.spouse;
    var soleSpouse = hasSp && kids === 0 && parents === 0;
    if (soleSpouse) mode = 'personal';
    var personal = mode === 'personal' ? dBasic : mode === 'lump' ? G.R.inh.lump : G.lumpSum(dBasic, false);
    var lumpUsed = mode !== 'personal' && personal === G.R.inh.lump && dBasic <= G.R.inh.lump;
    
    var spBaseC = has(o.priorHeir) ? Math.max(0, num(o.priorHeir)) : prior;
    var spBase = Math.max(0, gross - Math.max(0, num(o.presumed)) - (PZ ? PZ.amount : 0) - debts - Math.max(0, num(o.bequestNonHeir)) + spBaseC);
    var spLegalRaw = 0, share = null;
    
    if (hasSp) { share = G.legalShares({ spouse: true, kids: kids, parents: kids ? 0 : parents }); spLegalRaw = Math.floor(spBase * share.spouse + 1e-6); }
    var spE = Math.max(0, num(o.spousePriorBase)), spLegal = Math.max(0, spLegalRaw - spE);
    var spActual = has(o.spouseActual) ? num(o.spouseActual) : spLegalRaw;
    var spouseDeduct = hasSp ? Math.floor(G.spouseDed(spActual, spLegal) + 1e-6) : 0;   
    var finDeduct = num(o.financial) > 0 ? G.finDeduct(num(o.financial)) : 0;
    var houseDeduct = G.houseDed(num(o.house));
    var before = personal + spouseDeduct + finDeduct + houseDeduct;
    var priorPos = Math.max(0, prior), priorBase, priorBaseAssumed = false;
    if (has(o.priorBase)) priorBase = Math.min(priorPos, Math.max(0, num(o.priorBase)));
    else if (has(o.priorDed)) priorBase = Math.max(0, priorPos - Math.max(0, num(o.priorDed)));
    else { priorBase = Math.max(0, priorPos - Math.min(priorPos, G.R.giftDed.adult)); priorBaseAssumed = priorPos > 0; }
    var l1 = Math.max(0, num(o.bequestNonHeir)), l2 = Math.max(0, num(o.renounced)), l3 = taxable > R.inh.limitFloor ? priorBase : 0;
    var limit = Math.max(0, taxable - l1 - l2 - l3);
    var totalDeduct = Math.min(before, limit), limitApplied = before > limit;
    var fee = Math.min(R.fee.appraisal, Math.max(0, num(o.appraisalFee)));
    var taxBase = Math.max(0, Math.floor(taxable - totalDeduct - fee + 1e-6));   
    var b = baseTax(taxBase), calculated = Math.max(0, b.tax), belowMin = G.belowMin(taxBase);
    if (belowMin) calculated = 0;
    
    var skipDen = gross + (has(o.priorHeir) ? Math.max(0, num(o.priorHeir)) : prior);
    var skipShare = has(o.skipShare) ? Math.min(1, Math.max(0, num(o.skipShare))) : (o.skipAuto && num(o.skipEstate) > 0 && skipDen > 0 ? Math.min(1, num(o.skipEstate) / skipDen) : 0);
    var sRate = G.skipRate(!!o.skipMinor && has(o.skipEstate), num(o.skipEstate));
    var surcharge = skipShare > 0 ? calculated * skipShare * sRate : 0;
    var beforeCredit = calculated + surcharge;
    var gIn = Math.max(0, num(o.priorTax)), gCap = 0, gBlocked = false;
    
    var nhB = 0, nhT = 0, gCapH = 0, gCapN = 0, gSplit = false;
    if (o.priorNonHeir && (num(o.priorNonHeir.base) > 0 || num(o.priorNonHeir.tax) > 0)) { gSplit = true; nhB = Math.min(priorBase, Math.max(0, num(o.priorNonHeir.base))); nhT = Math.min(gIn, Math.max(0, num(o.priorNonHeir.tax))); }
    if (gIn > 0) { if (taxable <= R.inh.limitFloor) gBlocked = true; else if (taxBase > 0) {
      if (!gSplit) gCap = calculated * Math.min(1, priorBase / taxBase);
      else { var tDen = taxBase - nhB; gCapH = tDen > 0 ? calculated * Math.min(1, (priorBase - nhB) / tDen) : 0; gCapN = calculated * Math.min(1, nhB / taxBase); gCap = gCapH + gCapN; } } }
    var giftCredit = gBlocked ? 0 : gSplit ? Math.min(Math.min(gIn - nhT, gCapH) + Math.min(nhT, gCapN), beforeCredit) : Math.min(gIn, gCap, beforeCredit);
    
    var RI = o.reinherit, reRate = 0, reRaw = 0, reCap = 0, reCredit = 0;
    if (RI && num(RI.prevTax) > 0 && num(RI.prevEstate) > 0 && num(RI.reAmt) > 0) {
      reRate = G.reinheritRate(Math.max(0, num(RI.years))); reRaw = Math.floor(num(RI.prevTax) * Math.min(1, num(RI.reAmt) / num(RI.prevEstate)) * reRate + 1e-6);
      reCap = Math.max(0, beforeCredit - giftCredit); reCredit = Math.min(reRaw, reCap); }
    var afterCredit = Math.max(0, beforeCredit - giftCredit - reCredit);
    var reportCredit = Math.floor(afterCredit * G.R.report + 1e-6);   
    var payable = Math.max(0, afterCredit - reportCredit);
    var L = [];
    L.push({ k: '상속재산가액', v: gross, law: '§7~§15' });
    if (PZ && PZ.base > 0) L.push({ k: '  그중 추정상속재산(용도 입증 못 한 처분·인출·채무)' + (PZ.amount ? '' : ' — 추정 안 함'), v: PZ.amount, law: '§15① · 령 §11④',
      sub: (PZ.within === 2 ? '2년 안 ' : '1년 안 ') + w(PZ.base) + (PZ.hit ? '(기준 ' + w(PZ.th) + ' 이상)' : '(기준 ' + w(PZ.th) + ' 미만 — 추정 안 함)') + ', 입증 못 한 ' + w(PZ.unexplained) + ' − MIN(20%, 2억원) ' + w(PZ.ded) });
    L.push({ k: '− 공과금, 채무', v: debts, law: '§14①1·3호' });
    L.push({ k: '− 장례비용' + (funeralAssumed ? '(모름 → 최소 500만원)' : ''), v: funeralDeduct, law: '§14①2호 · 령 §9②' });
    if (prior > 0) L.push({ k: '+ 사전증여재산(상속인 10년, 그 밖 5년)', v: prior, law: '§13①' });
    L.push({ k: '= 상속세 과세가액', v: taxable, law: '§13' });
    L.push({ k: soleSpouse ? '− 기초공제 + 인적공제(배우자 단독상속 — 일괄공제 안 됨)' : lumpUsed ? '− 일괄공제' : '− 기초공제 + 인적공제(일괄공제보다 큼)', v: personal, law: soleSpouse ? '§18 · §20 · §21②' : '§18 · §20 · §21①',
      sub: '기초 ' + w(G.R.inh.basic) + (childDed ? ', 자녀 ' + kids + '명 ' + w(childDed) : '') + (minorDed ? ', 미성년 ' + w(minorDed) : '') + (elderlyDed ? ', 65세 이상 ' + w(elderlyDed) : '') + (disDed ? ', 장애인 ' + w(disDed) : '') + ' = ' + w(dBasic) + (soleSpouse ? '' : ', 일괄공제 ' + w(G.R.inh.lump) + '과 큰 쪽') });
    if (hasSp) L.push({ k: '− 배우자상속공제', v: spouseDeduct, law: '§19①④', sub: '실제 받는 금액 ' + w(spActual) + ', 법정상속분 한도 ' + w(spLegal) + ', 최소 ' + w(G.R.inh.spouseMin) + ', 최대 ' + w(G.R.inh.spouseMax) });
    if (finDeduct) L.push({ k: '− 금융재산상속공제', v: finDeduct, law: '§22' });
    if (houseDeduct) L.push({ k: '− 동거주택상속공제', v: houseDeduct, law: '§23의2' });
    if (limitApplied) L.push({ k: '공제 종합한도 적용 → 공제 합계', v: totalDeduct, law: '§24', sub: '공제 전 ' + w(before) + ', 한도 ' + w(limit) });
    if (fee) L.push({ k: '− 감정평가수수료', v: fee, law: '§25①2호' });
    L.push({ k: '= 과세표준', v: taxBase, law: '§25' });
    L.push({ k: '× 세율', v: b.rate, rate: true, deduct: b.deduct, law: '§26' });
    L.push({ k: '= 산출세액' + (belowMin ? '(과세표준 50만원 미만 — 부과 안 함)' : ''), v: calculated, law: belowMin ? '§25②' : '§26' });
    if (surcharge) L.push({ k: '+ 세대생략 할증(' + Math.round(sRate * 100) + '%)', v: surcharge, law: '§27' });
    if (JP.info) { var JI = JP.info, ordLab = JI.order === 'dead' ? '피상속인 증여가 먼저 → 공제를 피상속인 몫에서 먼저 뺌' : JI.order === 'spouse' ? '배우자 증여가 먼저 → 공제를 배우자 몫에서 먼저 빼고 남은 공제만 피상속인 몫' : '같은 날(동시) 증여 → 공제를 증여가액 비율로 안분';   
      L.push({ k: '  사전증여 = 배우자 증여와 합산 신고분 → 피상속인 몫(증여가액 비율 ' + Math.round(JI.share * 10000) / 100 + '%)', v: JI.tax != null ? JI.tax : JI.base, law: '§28① · 재산세과-81', sub: (JI.jointTax != null ? '합산 산출세액 ' + w(JI.jointTax) + ' → 피상속인 몫 ' + w(JI.tax) + '(증여가액 비율 안분), ' : '') + '증여재산공제 ' + w(JI.dedTotal) + ' 배분 = ' + ordLab + '(상증령 §46①) → 피상속인 몫 공제 ' + w(JI.dedDead) + ', 과세표준 ' + w(JI.base) + '(합산 과세표준 ' + w(JI.jointBase) + (JI.baseAssumed ? ' · 모름 → 합산 가액 − 성년 공제' : '') + ' · §24 3호, §28②)' });
      if (JI.taxSeq != null && JI.taxSeq !== JI.tax) L.push({ k: '  ⚠ 증여세액공제 산출세액을 증여 순서로 나누면', v: JI.taxSeq, law: '§28① · 서울고법 2026누3401 은 배척', sub: (JI.order === 'spouse' ? '합산 산출세액 − 먼저 받은 배우자 증여 단독 산출세액' : '먼저 받은 피상속인 증여 단독 산출세액') + ' · 본값 = 증여가액 비율 안분 ' + w(JI.tax) + '(재산세과-81, 2013.03.18. · 서울고법 2026누3401, 2026.10.08.)' }); }
    if (gIn > 0) L.push({ k: '− 증여세액공제' + (gBlocked ? '(과세가액 5억원 이하 — 공제 안 됨)' : ''), v: giftCredit, law: gSplit ? '§28② 후단, 영 §20의4' : '§28', sub: gBlocked ? '' : gSplit ? '상속인 몫 한도 ' + w(gCapH) + '(§28② 후단) + 상속인 아닌 사람 몫 한도 ' + w(gCapN) : '한도 ' + w(gCap) });
    if (reRaw > 0) L.push({ k: '− 단기재상속 세액공제(' + Math.round(reRate * 100) + '%)', v: reCredit, law: '§30', sub: '전 산출세액 ' + w(num(RI.prevTax)) + ' × 재상속분 ' + w(num(RI.reAmt)) + ' ÷ 전 상속재산 ' + w(num(RI.prevEstate)) + ' × ' + Math.round(reRate * 100) + '% = ' + w(reRaw) + ', 한도 ' + w(reCap) + '(산출세액 − 증여세액공제 · §30③)' });
    L.push({ k: '− 신고세액공제(' + Math.round(G.R.report * 100) + '%)', v: reportCredit, law: '§69' });
    L.push({ k: '= 납부할 세액', v: payable, law: '', big: true });
    var payable10 = pay10(payable);
    if (payable10 !== Math.floor(payable + 1e-6)) L.push({ k: '  고지·납부 금액(10원 미만 버림)', v: payable10, law: '국고금 관리법 §47①' });
    return {
      kind: 'inherit', presumedCalc: PZ, reinheritCredit: reCredit, reinheritRaw: reRaw, reinheritRate: reRate, genSkipShare: skipShare, genSkipRate: skipShare > 0 ? sRate : 0, priorJoint: JP.info, grossEstate: gross, debts: debts, funeralDeduction: funeralDeduct, funeralAssumed: funeralAssumed, priorGifts: prior, taxableEstate: taxable,
      personalDeduction: personal, personalBasic: dBasic, lumpUsed: lumpUsed, soleSpouse: soleSpouse, childDeduction: childDed, minorDeduction: minorDed, elderlyDeduction: elderlyDed, disabledDeduction: disDed,
      spouseDeduction: spouseDeduct, spouseActual: spActual, spouseLegalShare: spLegal, spouseLimitBase: spBase, spouseShareRate: share ? share.spouse : 0,
      financialDeduction: finDeduct, houseDeduction: houseDeduct, deductionBeforeLimit: before, deductionLimit: limit, deductionLimitApplied: limitApplied, totalDeduction: totalDeduct,
      priorGiftTaxBase: priorBase, priorGiftBaseAssumed: priorBaseAssumed, appraisalDeduction: fee, taxBase: taxBase, belowTaxMinimum: belowMin, marginalRate: b.rate, progressiveDeduct: b.deduct,
      calculatedTax: calculated, genSkipSurcharge: surcharge, giftTaxCredit: giftCredit, giftTaxCreditCap: gCap, giftTaxCreditBlocked: gBlocked, giftTaxCreditSplit: gSplit ? { heirCap: gCapH, nonHeirCap: gCapN, nonHeirBase: nhB, nonHeirTax: nhT } : null,
      reportCredit: reportCredit, payableTax: payable, payable10: payable10, effectiveRate: taxable > 0 ? payable / taxable : 0, lines: L
    };
  }

  
  var SH = {
    self: { lab: '증여자 본인', fam: true, ded: null }, spouse: { lab: '배우자', fam: true, ded: 'spouse' },
    adultChild: { lab: '성년 자녀', fam: true, ded: 'adult' }, minorChild: { lab: '미성년 자녀', fam: true, ded: 'minor' },
    adultGrand: { lab: '성년 손자녀(세대생략)', fam: true, ded: 'adult', skip: true }, minorGrand: { lab: '미성년 손자녀(세대생략)', fam: true, ded: 'minor', skip: true, minor: true },
    relative: { lab: '기타친족', fam: true, ded: 'relative' }, other: { lab: '친족 아닌 주주', fam: false, ded: 'other' },
    parent: { lab: '부모(증여자의 직계존속)', fam: true, ded: 'adult' }   
  };
  SH.minorChild.minor = true;
  
  
  
  function credited(cur, prior, rel, useSkip, used, px) {
    if (px && (has(px.priorTax) || has(px.priorDed) || has(px.priorSur) || has(px.priorGross))) {
      var s0 = SH[rel] || SH.adultChild, KEY = { adult: 'lineal_adult', minor: 'lineal_minor', spouse: 'spouse', relative: 'relative', other: 'other' };
      if (!s0.ded) return { ded: 0, base: 0, rawTax: 0, total: 0, priorCredit: 0, finalTax: 0 };
      var gg = gift({ amount: cur, dedKey: KEY[s0.ded], minor: !!s0.minor, skip: !!s0.skip, prior: prior || 0, priorTax: has(px.priorTax) ? px.priorTax : undefined, priorDed: has(px.priorDed) ? px.priorDed : undefined,
        priorSurcharge: has(px.priorSur) ? px.priorSur : undefined, priorGross: has(px.priorGross) ? px.priorGross : undefined, usedDed: used || 0 });
      var tot = gg.calculatedTax + (useSkip ? gg.genSkipSurcharge : 0);
      return { ded: gg.deduction, base: gg.taxBase, rawTax: gg.calculatedTax, total: tot, priorCredit: Math.min(gg.prepaidTax, tot), finalTax: Math.max(0, tot - gg.prepaidTax), gift: gg };
    }
    prior = prior || 0; var small = prior > 0 && prior < R.sumFloor ? prior : 0; if (small) prior = 0;   
    var s = SH[rel] || SH.adultChild, ded = s.ded ? Math.max(0, G.R.giftDed[s.ded] - Math.max(0, num(used))) : 0;
    ded = Math.max(0, ded - Math.min(small, ded));   
    var comb = cur + prior, base = Math.max(0, comb - ded);
    var gt = function (x) { return x > 0 ? Math.max(0, baseTax(x).tax) : 0; };
    var ts = function (x, g) { var t = gt(x); if (s.skip) t *= 1 + G.skipRate(!!s.minor, g === undefined ? x : g); return t; };
    var raw = gt(base), total = useSkip ? ts(base, comb) : raw;
    var pBase = Math.max(0, prior - Math.min(prior, ded));
    var alone = useSkip ? ts(pBase, prior) : gt(pBase);
    var pro = base > 0 ? total * (pBase / base) : 0;
    var credit = prior > 0 ? Math.min(alone, pro) : 0;
    return { ded: ded, base: base, rawTax: raw, total: total, priorCredit: credit, finalTax: Math.max(0, total - credit) };
  }
  
  function corpTax(amount, other, loss, small, sme) {
    var base = Math.max(0, amount), loss0 = Math.max(0, loss || 0);
    var offset18 = Math.min(loss0, base), taxable = base - offset18;
    var grossIncome = (other || 0) + taxable;
    var isSme = !small && sme !== false;
    var capRate = isSme ? 1 : 0.8;
    var used13 = Math.min(loss0 - offset18, grossIncome * capRate);
    if (!(used13 > 0)) used13 = 0;
    var total = Math.max(0, grossIncome - used13);
    var st = C.steps(total, { small: !!small });
    var ap = (total > 0 && grossIncome > 0) ? Math.min(1, taxable / grossIncome) : 0;
    return { offset18: offset18, taxable: taxable, grossIncome: grossIncome, lossUsed13: used13, lossCapRate: capRate, totalIncome: total,
      steps: st.steps, subtotal: st.subtotal, withLocal: st.withLocal, apportion: ap, national: st.subtotal * ap, nationalWithLocal: st.withLocal * ap };
  }
  
  function corpTaxHS(amount, other, loss, small, sme) {   
    var r = corpTax(0, Math.max(0, other || 0) + Math.max(0, amount), loss, small, sme), gi = r.grossIncome;
    var ap = (r.totalIncome > 0 && gi > 0) ? Math.min(1, Math.max(0, amount) / gi) : 0;
    return Object.assign({}, r, { taxable: Math.max(0, amount), offset18: 0, apportion: ap, national: r.subtotal * ap, nationalWithLocal: r.withLocal * ap });
  }
  function corpGift(o) {
    o = o || {};
    var LB = null;
    if (o.lowBuy) { var lv = Math.max(0, Math.round(num(o.lowBuy.fmv))), lp = Math.max(0, Math.round(num(o.lowBuy.price))), ld = Math.max(0, lv - lp);
      LB = { fmv: lv, price: lp, diff: ld, th: Math.floor(lv * R.sp45.lowRate + 1e-6), amt: R.sp45.lowAmt }; LB.hit = ld > 0 && (ld >= LB.th || ld >= LB.amt); }
    
    var HS = null;
    if (!LB && o.highSell) { var hv = Math.max(0, Math.round(num(o.highSell.fmv))), hp = Math.max(0, Math.round(num(o.highSell.price))), hd = Math.max(0, hp - hv);
      HS = { fmv: hv, price: hp, diff: hd, th: Math.floor(hv * R.sp45.lowRate + 1e-6), amt: R.sp45.lowAmt }; HS.hit = hd > 0 && (hd >= HS.th || hd >= HS.amt); }
    var gross = LB ? (LB.hit ? LB.diff : 0) : HS ? (HS.hit ? HS.diff : 0) : Math.max(0, num(o.amount)), small = !!o.small;
    var ct = HS ? corpTaxHS(gross, num(o.other), num(o.loss), small, o.sme) : corpTax(LB ? 0 : gross, num(o.other), num(o.loss), small, o.sme);
    if (LB) ct = Object.assign({}, ct, { subtotal: 0, withLocal: 0, national: 0 });   
    
    var FL = function (v) { return Math.floor(+(Math.max(0, +v || 0)).toPrecision(15)); };   
    var national = LB ? 0 : (typeof o.national === 'number' && o.national >= 0) ? o.national : FL(ct.national);
    var net = Math.max(0, gross - national);
    var H = (o.holders || []).map(function (h) { return { ratio: Math.max(0, num(h.ratio)), rel: SH[h.rel] ? h.rel : 'other', prior: num(h.prior), used: Math.max(0, num(h.usedDed)),
      px: { priorTax: has(h.priorTax) ? num(h.priorTax) : undefined, priorDed: has(h.priorDed) ? num(h.priorDed) : undefined, priorSur: has(h.priorSur) ? num(h.priorSur) : undefined, priorGross: has(h.priorGross) ? num(h.priorGross) : undefined } }; });
    var famRatio = H.reduce(function (a, h) { return a + (SH[h.rel].fam ? h.ratio : 0); }, 0);
    var special = famRatio >= R.sp45.ctrl - 1e-12;
    var date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : (function () { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); })();
    var selfR = H.reduce(function (a, h) { return a + (h.rel === 'self' ? h.ratio : 0); }, 0), othMax = H.reduce(function (a, h) { return h.rel !== 'self' && SH[h.rel].fam ? Math.max(a, h.ratio) : a; }, 0);
    var selfCtrl = selfR > 0 && selfR >= othMax - 1e-12, oldNoTax = selfCtrl && date < R.sp45.selfFrom && !o.ignoreOld;
    var alt = oldNoTax && special ? corpGift(Object.assign({}, o, { ignoreOld: true })) : null;
    if (oldNoTax) special = false;
    var rows = H.map(function (h) {
      var s = SH[h.rel], ratio = h.ratio, isGift = special && s.fam && h.rel !== 'self';
      var alloc = FL(gross * ratio), deemed = FL(net * ratio), corpShare = FL(national * ratio);
      var over = isGift && deemed >= R.sp45.threshold;
      var r = { rel: h.rel, relLabel: s.lab, ratio: ratio, prior: h.prior, usedDed: h.used, alloc: alloc, deemed: isGift ? deemed : 0, corpShare: corpShare, target: isGift, over: over,
        ded: 0, base: 0, rateTax: 0, preSkipTax: 0, cap: 0, capApplied: false, limitedTax: 0, skipAdd: 0, priorCredit: 0, beforeCredit: 0, reportCredit: 0, payable: 0, directTax: 0 };
      if (!isGift) return r;
      var direct = credited(alloc, h.prior, h.rel, true, h.used, h.px);
      r.directTax = FL(FL(direct.finalTax) * (1 - G.R.report));
      
      var capCalc = credited(over ? alloc : 0, h.prior, h.rel, true, h.used, h.px);
      r.cap = Math.max(0, FL(capCalc.finalTax) - (over ? corpShare : 0));
      var st = credited(over ? deemed : 0, h.prior, h.rel, true, h.used, h.px), stT = FL(st.finalTax);
      var pre = FL(credited(over ? deemed : 0, h.prior, h.rel, false, h.used, h.px).finalTax);
      r.ded = st.ded; r.base = st.base; r.priorCredit = st.priorCredit; r.rateTax = st.rawTax; r.rawStructTax = stT; r.preSkipTax = pre;
      r.beforeCredit = over ? Math.min(stT, r.cap) : 0; r.capApplied = over && stT > r.cap;
      r.limitedTax = stT > 0 ? FL(r.beforeCredit * pre / stT) : 0;
      r.skipAdd = r.beforeCredit - r.limitedTax;
      r.reportCredit = Math.floor(r.beforeCredit * G.R.report + 1e-6); r.payable = Math.floor((r.beforeCredit - r.reportCredit) / 10 + 1e-9) * 10;
      var rk = G.rateTax(st.base, G.R.rate); r.marginalRate = st.base > 0 ? rk.rate : 0;
      return r;
    });
    var sum = function (k) { return rows.reduce(function (a, c) { return a + (c[k] || 0); }, 0); };
    var L = [];
    if (LB) { L.push({ k: '시가 − 대가(싸게 산 금액)', v: LB.diff, law: '상증령 §34의5④1호다목' }); L.push({ k: LB.hit ? '차액 ≥ 시가 30% 또는 3억원 → 현저히 낮은 대가' : '차액 < 시가 30%, 3억원 → 증여의제 없음', v: LB.th, law: '상증령 §34의5⑦' }); L.push({ k: '법인세 상당액(싸게 산 부동산 = 그해 법인세 없음)', v: 0, law: '상증령 §34의5④2호 · 서면-2024-법규재산-4676' }); }
    else if (HS) { L.push({ k: '대가 − 시가(비싸게 받은 금액)', v: HS.diff, law: '상증령 §34의5④1호다목' }); L.push({ k: HS.hit ? '차액 ≥ 시가 30% 또는 3억원 → 현저히 높은 대가' : '차액 < 시가 30%, 3억원 → 증여의제 없음', v: HS.th, law: '상증령 §34의5⑦' }); L.push({ k: '이익으로 보는 금액(비싸게 받은 금액 = 법인 처분이익에 들어감)', v: gross, law: '법인세법 §15①' }); }
    else L.push({ k: '법인이 받은 재산(자산수증이익)', v: gross, law: '법인세법 §15①' });
    if (ct.offset18) L.push({ k: '− 이월결손금 보전 충당(익금불산입)', v: ct.offset18, law: '법인세법 §18 6호' });
    if (!LB) L.push({ k: '+ 그 밖 각 사업연도 소득', v: num(o.other), law: '법인세법 §14' });
    if (!LB) {
      if (ct.lossUsed13) L.push({ k: '− 이월결손금 공제(' + Math.round(ct.lossCapRate * 100) + '% 한도)', v: ct.lossUsed13, law: '법인세법 §13①1호' });
      L.push({ k: '= 과세표준', v: ct.totalIncome, law: '법인세법 §13' });
      L.push({ k: '법인세 산출세액(' + (small ? '소규모 성실신고 법인' : '일반 법인') + ')', v: ct.subtotal, law: '법인세법 §55①' });
      L.push({ k: '법인 실부담(지방소득세 10% 포함)', v: ct.withLocal, law: '지방세법 §103의20' });
      L.push({ k: '법인세 상당액(산출세액 × 이 ' + (HS ? '이익' : '증여 이익') + ' ÷ 소득금액)', v: national, law: '상증령 §34의5④2호' });
    }
    L.push({ k: '특정법인의 이익(' + (LB ? '싸게 산 금액' : HS ? '비싸게 받은 금액' : '증여가액') + ' − 법인세 상당액)', v: net, law: '상증령 §34의5④' });
    L.push({ k: '지배주주등 지분 합계 ' + (famRatio >= R.sp45.ctrl - 1e-12 ? '30% 이상 → 특정법인' : '30% 미만 → 특정법인 아님(주주 증여세 없음)'), v: famRatio, pct: true, law: '§45의5①' });
    if (oldNoTax) L.push({ k: '⚠ ' + date + ' 거래 = 2025.12.31. 이전 · 증여자 본인이 지배주주 → 거래상대방(「지배주주의 특수관계인」)이 아님 → 주주 증여의제 없음(구 §45의5① 문언) · 과세하면 주주 증여세 ' + w(alt ? alt.giftTaxTotal : 0), v: alt ? alt.giftTaxTotal : 0, law: '구 §45의5① · 법률 제21219호' });
    var corpW = LB ? 0 : ct.withLocal;
    return { kind: 'corp', gross: gross, corp: ct, national: national, net: net, famRatio: famRatio, special: special, rows: rows, lowBuy: LB, highSell: HS, date: date, selfCtrl: selfCtrl, oldNoTax: oldNoTax,
      altGiftTotal: alt ? alt.giftTaxTotal : null, altTotalBurden: alt ? alt.totalBurden : null,
      corpTaxNational: LB ? 0 : ct.subtotal, corpTaxWithLocal: corpW, giftTaxTotal: sum('payable'), directTaxTotal: sum('directTax'), anyOver: rows.some(function (c) { return c.over; }),
      totalBurden: corpW + sum('payable'), lines: L };
  }

  
  function lowBuy(o) {
    o = o || {};
    var S = R.s35, V = Math.max(0, Math.round(num(o.fmv))), P = Math.max(0, Math.round(num(o.price))), related = o.related !== false;
    var direct = related && !!o.direct, paid = o.paid !== false, d = V - P;
    var r = { fmv: V, price: P, diff: d, related: related, direct: direct, paid: paid, presumed: false, hit: false, th: 0, ded: 0, value: 0, minPrice: null, law: '' };
    if (direct && !paid) {
      r.presumed = true; r.hit = true; r.value = V; r.minPrice = null;
      r.law = '상증법 §44① : 배우자·직계존비속에게 양도한 재산 = 증여 추정(대가 지급 사실 입증 못 함 · §44③5호) → 재산가액 전부 증여재산가액';
      return r;
    }
    if (related) {
      r.th = Math.min(Math.floor(V * S.relRate / 100), S.relCap); r.ded = r.th;
      r.hit = d > 0 && d >= r.th; r.value = r.hit ? d - r.th : 0; r.minPrice = Math.max(0, V - r.th);
      r.law = '상증법 §35① · 시행령 §26② : 차액 ≥ MIN(시가 30%, 3억원) → 차액 − MIN(시가 30%, 3억원)';
    } else {
      r.th = Math.floor(V * S.othRate / 100); r.ded = S.othDed;
      r.hit = !o.reason && d > 0 && d >= r.th; r.value = r.hit ? Math.max(0, d - r.ded) : 0;
      r.minPrice = o.reason ? 0 : Math.max(0, V - Math.min(V, Math.max(r.ded, r.th - 1)));
      r.law = '상증법 §35② · 시행령 §26③④ : 거래 관행상 정당한 사유 없이 차액 ≥ 시가 30% → 차액 − 3억원' + (o.reason ? ' · 정당한 사유 있음 → 적용 안 함' : '');
    }
    return r;
  }
  
  function lowGift(o, g) {
    var b = lowBuy(o), t = b.value > 0 ? gift(Object.assign({}, g || {}, { amount: b.value, debt: 0 })) : null;
    return { b: b, tax: t, payable: t ? t.payableTax : 0, payable10: t ? t.payable10 : 0 };
  }
  return { R: R, REL: REL, SH: SH, num: num, gift: gift, giftSpecial: giftSpecial, presumedInherit: presumedInherit, inherit: inherit, corpTax: corpTax, corpGift: corpGift, credited: credited, lowBuy: lowBuy, lowGift: lowGift };
})();
if (typeof module !== 'undefined' && module.exports) module.exports.IGTC = IGTC;
