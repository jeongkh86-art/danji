













var CIT = (function () {
  var R = {
    cur: [[0, 0.10, 0], [200000000, 0.20, 20000000], [20000000000, 0.22, 420000000], [300000000000, 0.25, 9420000000]],
    y2023: [[0, 0.09, 0], [200000000, 0.19, 20000000], [20000000000, 0.21, 420000000], [300000000000, 0.24, 9420000000]],
    local: 0.10,
    smallFrom: 2025
  };
  
  function table(o) {
    o = o || {};
    if (o.T) return o.T;
    var y = +o.year;
    return (y >= 2023 && y <= 2025) ? R.y2023 : R.cur;
  }
  function isSmall(o) { return !!(o && o.small) && !(+o.year && +o.year < R.smallFrom); }
  function locRate(o) { return (o && o.local != null && o.local !== false) ? (o.local === true ? R.local : +o.local) : 0; }
  
  function row(x, o) {
    var T = table(o), r = T[0];
    for (var i = 0; i < T.length; i++) if (x > T[i][0]) r = T[i];
    var sm = isSmall(o) && T[1];
    if (sm && r === T[0]) r = T[1];
    return { rate: r[1], deduct: sm ? Math.max(0, r[2] - T[1][2]) : r[2] };
  }
  function tax(x, o) {
    if (!(x > 0)) return 0;
    var r = row(x, o);
    return x * r.rate - r.deduct;
  }
  
  function brackets(o) {
    var T = table(o), u = (o && o.unit) || 1;
    var rows = T.map(function (r, i) { return { limit: T[i + 1] ? (u === 1 ? T[i + 1][0] : T[i + 1][0] / u) : Infinity, rate: r[1] }; });
    return isSmall(o) ? rows.slice(1) : rows;
  }
  function steps(x, o) {
    var B = brackets(o), out = [], prev = 0, sub = 0;
    if (x > 0) {
      for (var i = 0; i < B.length; i++) {
        if (x > prev) { var amt = Math.min(x, B[i].limit) - prev, t = amt * B[i].rate; out.push({ from: prev, limit: B[i].limit, amount: amt, rate: B[i].rate, tax: t }); sub += t; prev = B[i].limit; }
        else break;
      }
    }
    return { steps: out, subtotal: sub, withLocal: sub * (1 + R.local) };
  }
  
  
  function xlTax(ref, o) {
    var T = table(o), sm = isSmall(o) && T[1], cut = sm ? T[1][2] : 0, rows = sm ? T.slice(1) : T, f = '', cl = '';
    for (var i = 0; i < rows.length; i++) {
      var d = Math.max(0, rows[i][2] - cut), term = ref + '*' + rows[i][1] + (d ? '-' + d : '');
      if (i === rows.length - 1) { f += term; break; }
      f += 'IF(' + ref + '<=' + rows[i + 1][0] + ',' + term + ','; cl += ')';
    }
    return f + cl;
  }
  
  function marginal(x, o) {
    var r = row(x, o).rate, l = locRate(o);
    return l ? r * (1 + l) : r;
  }
  return { R: R, table: table, row: row, tax: tax, xlTax: xlTax, brackets: brackets, steps: steps, marginal: marginal };
})();
if (typeof module !== 'undefined' && module.exports) module.exports.CIT = CIT;
