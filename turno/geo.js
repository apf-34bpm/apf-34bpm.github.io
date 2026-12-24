/* Mapa do 34º BPM: localizar ponto, coordenadas, bairros, setores citados na escala e desenho do mapa (SVG). */
(function () {
  'use strict';
  var T = window.TERR, G = window.GEO = {};
  var norm = G.norm = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };

  function pipRing(x, y, r) { var ins = false; for (var i = 0, j = r.length - 1; i < r.length; j = i++) { var xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
  function inGeo(x, y, g) { return g.some(function (p) { return pipRing(x, y, p[0]) && !p.slice(1).some(function (h) { return pipRing(x, y, h); }); }); }
  function distGeo(x, y, g) { // metros até a borda
    var k = Math.cos(y * Math.PI / 180), best = Infinity;
    g.forEach(function (p) { p.forEach(function (r) { for (var i = 0, j = r.length - 1; i < r.length; j = i++) {
      var ax = r[j][0] * k, ay = r[j][1], bx = r[i][0] * k, by = r[i][1], px = x * k, py = y, dx = bx - ax, dy = by - ay;
      var t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
      var d = Math.hypot(px - ax - t * dx, py - ay - t * dy); if (d < best) best = d; } }); });
    return best * 111320;
  }
  G.dist = function (a, b, c, d) { var R = 6371000, r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.round(Math.hypot(x, y) * R); };
  G.fmtDist = function (m) { return m < 1000 ? m + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km'; };

  G.setorPorCod = function (cod) { return T.setores.find(function (s) { return s.cod === cod; }) || null; };

  /* ponto -> Cia, setor, subsetor, BSC mais próxima; fora da área: batalhão vizinho pela divisão da RMBH */
  G.localizar = function (lat, lng) {
    var x = lng, y = lat;
    var setor = T.setores.find(function (s) { return inGeo(x, y, s.g); }) || null;
    var sub = T.subs.find(function (s) { return inGeo(x, y, s.g); }) || null;
    var aprox = false, dist = 0;
    if (!setor) { // perto da borda (até 300 m): setor mais próximo
      var best = null; T.setores.forEach(function (s) { var d = distGeo(x, y, s.g); if (!best || d < best.d) best = { s: s, d: d }; });
      if (best && best.d < 300) { setor = best.s; aprox = true; dist = Math.round(best.d); }
    }
    var bsc = T.bsc.map(function (b) { return { b: b, d: G.dist(lat, lng, b.lat, b.lng) }; }).sort(function (a, b) { return a.d - b.d; })[0];
    var fora = null;
    if (!setor) fora = T.rmbh.find(function (u) { return !/34º/.test(u.nome) && inGeo(x, y, u.g); }) || null;
    return { lat: lat, lng: lng, setor: setor, sub: sub, cia: setor ? setor.cia : null, aprox: aprox, dist: dist, bsc: setor ? bsc : null, fora: fora };
  };

  /* coordenadas digitadas, link do Google Maps ou graus/minutos/segundos */
  G.parseCoord = function (txt) {
    var s = String(txt || ''), m;
    if ((m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/))) return { lat: +m[1], lng: +m[2] };
    if ((m = s.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/))) return { lat: +m[1], lng: +m[2] };
    if ((m = s.match(/[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i))) return { lat: +m[1], lng: +m[2] };
    var dms = Array.from(s.matchAll(/(\d{1,3})\s*°\s*(\d{1,2})\s*['′]\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:"|″|'')?\s*([NSLOEW])/gi));
    if (dms.length >= 2) {
      var v = function (d) { var n = +d[1] + (+d[2]) / 60 + parseFloat(d[3].replace(',', '.')) / 3600; if (/[SOW]/i.test(d[4])) n = -n; return { n: n, ax: /[NS]/i.test(d[4]) ? 'lat' : 'lng' }; };
      var a = v(dms[0]), b = v(dms[1]), o = {}; o[a.ax] = a.n; o[b.ax] = b.n; if ('lat' in o && 'lng' in o) return o;
    }
    if ((m = s.match(/(-?\d{1,2}[.,]\d{3,})\s*[,;\s]\s*(-?\d{1,3}[.,]\d{3,})/))) { var la = +m[1].replace(',', '.'), lo = +m[2].replace(',', '.'); if (Math.abs(la) <= 90) return { lat: la, lng: lo }; }
    return null;
  };

  /* bairro escrito no endereço -> setor(es) */
  var BAB = { vl: 'vila', jd: 'jardim', sta: 'santa', sto: 'santo', s: 'sao', n: 'nossa', sra: 'senhora', pq: 'parque', cj: 'conjunto' };
  function bKey(s) { return norm(String(s || '').replace(/-/g, ' ')).split(' ').filter(Boolean).map(function (t) { return BAB[t] || t; }).filter(function (t) { return ['de', 'da', 'do', 'das', 'dos', 'e'].indexOf(t) < 0; }).join(' '); }
  var BIDX = null;
  function bIdx() {
    if (BIDX) return BIDX; BIDX = [];
    T.setores.forEach(function (s) { s.bairros.forEach(function (b) { BIDX.push({ k: bKey(b), nome: b, cod: s.cod }); }); });
    T.subs.forEach(function (s) { var m = s.cod.split('.'); var st = T.setores.filter(function (x) { return x.cia === m[1]; }).sort(function (a, b) { return +a.cod.split('.')[1] - +b.cod.split('.')[1]; })[+m[2] - 1];
      if (st && !/^praca/.test(bKey(s.nome))) BIDX.push({ k: bKey(s.nome), nome: s.nome, cod: st.cod }); });
    return BIDX;
  }
  G.acharBairro = function (txt) {
    var t = ' ' + bKey(txt) + ' ', best = null;
    bIdx().forEach(function (e) { if (e.k.length >= 3 && t.indexOf(' ' + e.k + ' ') >= 0 && (!best || e.k.length > best.k.length)) best = e; });
    if (!best) return null;
    var cods = Array.from(new Set(bIdx().filter(function (e) { return e.k === best.k; }).map(function (e) { return e.cod; })));
    return { nome: best.nome, setores: cods.map(G.setorPorCod) };
  };

  /* setores citados nas notas da escala: "Setor 34.1", "BSC Setor 34.8.1 - Castelo", nomes por extenso */
  var APELIDO = { '34.7': ['coreu', 'cor eucaristico'], '34.6': ['caicaras', 'caicara'], '34.16': ['ppl', 'pedreira'], '34.11': ['sao luis', 's luiz'], '34.10': ['sta terezinha', 'santa tereza'] };
  G.setoresDoTexto = function (txt) {
    var out = [], t = String(txt || ''), m, add = function (s) { if (s && out.indexOf(s) < 0) out.push(s); };
    var re = /\b34\.(\d{1,2})(?:\.(\d))?\b/g;
    while ((m = re.exec(t))) {
      if (/apoio\s+(?:ao|a|no)?\s*(?:setor\s*)?$/i.test(t.slice(Math.max(0, m.index - 22), m.index))) continue; // apoio a outro setor não é área da viatura
      if (m[2]) { var daCia = T.setores.filter(function (s) { return s.cia === m[1]; }).sort(function (a, b) { return +a.cod.split('.')[1] - +b.cod.split('.')[1]; }); add(daCia[+m[2] - 1]); }
      else add(G.setorPorCod('34.' + m[1]));
    }
    var n = ' ' + norm(t.replace(/apoio\s+(?:ao|a|no)\s+(?:setor\s+)?[^.;,]*/gi, ' ')) + ' ';
    T.setores.forEach(function (s) { [norm(s.nome)].concat(APELIDO[s.cod] || []).forEach(function (a) { if (a.length >= 3 && n.indexOf(' ' + a + ' ') >= 0) add(s); }); });
    return out.sort(function (a, b) { return +a.cod.split('.')[1] - +b.cod.split('.')[1]; });
  };

  /* ---------- desenho ---------- */
  var BOX = null;
  function box() { if (BOX) return BOX; var a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; T.cias.concat(T.setores).forEach(function (ci) { ci.g.forEach(function (p) { p[0].forEach(function (q) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); }); }); }); BOX = { minx: a, maxx: b, miny: c, maxy: d }; return BOX; }
  G.CIA_COR = { '8': '#c9a227', '9': '#3d7a5c', '17': '#4a5fa8', '21': '#b5503c' };
  G.svg = function (opt) {
    opt = opt || {}; var B = box(), minx = B.minx, maxx = B.maxx, miny = B.miny, maxy = B.maxy;
    if (opt.foco) { var f = opt.foco, a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; f.g.forEach(function (p) { p[0].forEach(function (q) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); }); }); var px = (b - a) * 0.5 + 0.004, py = (d - c) * 0.5 + 0.004; minx = a - px; maxx = b + px; miny = c - py; maxy = d + py; }
    (opt.pins || []).forEach(function (p) { minx = Math.min(minx, p.lng - 0.003); maxx = Math.max(maxx, p.lng + 0.003); miny = Math.min(miny, p.lat - 0.003); maxy = Math.max(maxy, p.lat + 0.003); });
    var k = Math.cos((miny + maxy) / 2 * Math.PI / 180), W = 1000, H = Math.round(W * (maxy - miny) / ((maxx - minx) * k));
    var X = function (x) { return ((x - minx) / (maxx - minx) * W).toFixed(1); }, Y = function (y) { return ((maxy - y) / (maxy - miny) * H).toFixed(1); };
    var path = function (g) { return g.map(function (p) { return p.map(function (r) { return 'M' + r.map(function (q) { return X(q[0]) + ' ' + Y(q[1]); }).join('L') + 'Z'; }).join(''); }).join(''); };
    var cen = function (g) { var big = g[0]; g.forEach(function (p) { if (p[0].length > big[0].length) big = p; }); var sx = 0, sy = 0; big[0].forEach(function (q) { sx += q[0]; sy += q[1]; }); return [sx / big[0].length, sy / big[0].length]; };
    var h = '<svg class="mapa" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Mapa da área do 34º BPM">';
    T.setores.forEach(function (s) { var sel = opt.sel === s.cod; var n = (opt.contagem || {})[s.cod];
      h += '<path d="' + path(s.g) + '" fill="' + G.CIA_COR[s.cia] + '" fill-opacity="' + (sel ? 0.6 : 0.25) + '" stroke="currentColor" stroke-opacity=".55" stroke-width="1.6" fill-rule="evenodd" data-setor="' + s.cod + '" class="mp-setor"><title>' + s.cod + ' ' + s.nome + ' · ' + s.cia + 'ª Cia' + (n != null ? ' · ' + n : '') + '</title></path>'; });
    if (opt.subs) T.subs.forEach(function (s) { h += '<path d="' + path(s.g) + '" fill="none" stroke="currentColor" stroke-opacity=".3" stroke-width=".8" stroke-dasharray="4 3" pointer-events="none"/>'; });
    T.cias.forEach(function (c) { h += '<path d="' + path(c.g) + '" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" pointer-events="none"/>'; });
    T.setores.forEach(function (s) { var c = cen(s.g), n = (opt.contagem || {})[s.cod];
      h += '<text x="' + X(c[0]) + '" y="' + Y(c[1]) + '" class="mp-lbl" text-anchor="middle" pointer-events="none">' + s.cod.replace('34.', '') + '</text>' + (n ? '<text x="' + X(c[0]) + '" y="' + (+Y(c[1]) + 22) + '" class="mp-n" text-anchor="middle" pointer-events="none">' + n + ' vtr</text>' : ''); });
    if (opt.bsc !== false) T.bsc.forEach(function (b) { h += '<circle cx="' + X(b.lng) + '" cy="' + Y(b.lat) + '" r="5" class="mp-bsc" pointer-events="none"><title>BSC ' + b.nome + '</title></circle>'; });
    (opt.pins || []).forEach(function (p) { h += '<g class="mp-pin ' + (p.cls || '') + '"' + (p.id ? ' data-pin="' + p.id + '"' : '') + '><circle cx="' + X(p.lng) + '" cy="' + Y(p.lat) + '" r="15" class="halo"/><circle cx="' + X(p.lng) + '" cy="' + Y(p.lat) + '" r="7" class="nuc"/>' + (p.t ? '<title>' + p.t + '</title>' : '') + '</g>'; });
    return h + '</svg>';
  };
})();
