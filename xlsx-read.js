/* 엑셀(.xlsx)·CSV 읽기 — 브라우저 안에서만(어디로도 안 보냄) · 첫 시트만 · 외부 라이브러리 없음
   xlsx = zip → sharedStrings.xml + 첫 sheet.xml 을 DecompressionStream('deflate-raw') 로 풀어 표(2차원 배열)로 */
var SHEET_READ = (function () {
  'use strict';
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  async function inflate(data) {
    var ds = new DecompressionStream('deflate-raw');
    var s = new Blob([data]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function unzip(buf) {
    var b = new Uint8Array(buf), eocd = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 70000); i--) if (u32(b, i) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('엑셀 파일이 아니에요(zip 끝 표시 없음)');
    var cnt = u16(b, eocd + 10), off = u32(b, eocd + 16), files = {};
    var dec = new TextDecoder('utf-8');
    for (var k = 0; k < cnt; k++) {
      if (u32(b, off) !== 0x02014b50) break;
      var method = u16(b, off + 10), csize = u32(b, off + 20), nlen = u16(b, off + 28), xlen = u16(b, off + 30), clen = u16(b, off + 32), loc = u32(b, off + 42);
      var name = dec.decode(b.subarray(off + 46, off + 46 + nlen));
      files[name] = { method: method, csize: csize, loc: loc };
      off += 46 + nlen + xlen + clen;
    }
    async function read(name) {
      var f = files[name]; if (!f) return null;
      var l = f.loc, start = l + 30 + u16(b, l + 26) + u16(b, l + 28), raw = b.subarray(start, start + f.csize);
      var out = f.method === 0 ? raw : await inflate(raw);
      return dec.decode(out);
    }
    return { names: Object.keys(files), read: read };
  }
  function colIdx(ref) { var m = /^([A-Z]+)/.exec(ref || ''), n = 0; if (!m) return 0; for (var i = 0; i < m[1].length; i++) n = n * 26 + (m[1].charCodeAt(i) - 64); return n - 1; }
  async function xlsx(buf) {
    var z = await unzip(buf), P = new DOMParser();
    var ss = [], sst = await z.read('xl/sharedStrings.xml');
    if (sst) { var d = P.parseFromString(sst, 'application/xml'), si = d.getElementsByTagName('si'); for (var i = 0; i < si.length; i++) { var ts = si[i].getElementsByTagName('t'), s = ''; for (var j = 0; j < ts.length; j++) s += ts[j].textContent; ss.push(s); } }
    var sheet = z.names.filter(function (n) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(n); }).sort(function (a, c) { return parseInt(a.replace(/\D/g, ''), 10) - parseInt(c.replace(/\D/g, ''), 10); })[0];
    if (!sheet) throw new Error('시트를 못 찾았어요');
    var x = P.parseFromString(await z.read(sheet), 'application/xml'), rows = x.getElementsByTagName('row'), out = [];
    for (var r = 0; r < rows.length; r++) {
      var cs = rows[r].getElementsByTagName('c'), line = [];
      for (var c = 0; c < cs.length; c++) {
        var t = cs[c].getAttribute('t'), v = cs[c].getElementsByTagName('v')[0], is = cs[c].getElementsByTagName('t')[0], val = '';
        if (t === 's' && v) val = ss[+v.textContent] || ''; else if (t === 'inlineStr' && is) val = is.textContent; else if (v) val = v.textContent;
        line[colIdx(cs[c].getAttribute('r'))] = val;
      }
      for (var q = 0; q < line.length; q++) if (line[q] === undefined) line[q] = '';
      out.push(line);
    }
    return out;
  }
  function csv(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
      if (ch === '"') q = true; else if (ch === ',' || ch === '\t') { row.push(cell); cell = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }
  async function file(f) {
    var buf = await f.arrayBuffer();
    if (/\.xlsx$/i.test(f.name)) return xlsx(buf);
    var t = new TextDecoder('utf-8').decode(buf);
    if (/�/.test(t)) { try { t = new TextDecoder('euc-kr').decode(buf); } catch (e) {} }
    return csv(t);
  }
  return { file: file, csv: csv, xlsx: xlsx };
})();
