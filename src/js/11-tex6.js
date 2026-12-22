// ===================== Текстуры версии 6 (свои, рисуются кодом) =====================
// px(t, строки, краски) — рисунок по клеткам: буква — краска, «.» — прозрачно, пробел — не трогать.
function px(t, rows, pal, ox, oy) {
  const P = {}; for (const k of Object.keys(pal)) P[k] = hex(pal[k]);
  rows.forEach((s, y) => [...s].forEach((c, x) => { if (c === '.') put(t, x + (ox || 0), y + (oy || 0), [0, 0, 0], 0); else if (P[c]) put(t, x + (ox || 0), y + (oy || 0), P[c]); }));
}
function faceT(t, r, skin, eye, lip) {
  const S = hex(skin); fill(t, () => [mulc(S, 0.96 + r() * 0.06)]);
  px(t, ['eE    Ee', 'EE    EE', '        ', '   ss   ', ' l    l ', '  llll  '], { e: '#ffffff', E: eye, s: '#' + S.map((v) => Math.round(v * 0.84).toString(16).padStart(2, '0')).join(''), l: lip }, 4, 6);
}
// крапинки по ровному цвету; рамка со светом сверху и слева
const speck = (t, r, cols, w) => { const P = cols.map(hex); fill(t, () => { let q = r(); for (let k = 0; k < P.length; k++) { q -= w[k]; if (q < 0) return [mulc(P[k], 0.94 + r() * 0.1)]; } return [P[0]]; }); };
const bevel = (t, hi, lo) => { for (let k = 0; k < 16; k++) { put(t, k, 0, mulc(getc(t, k, 0), hi)); put(t, 0, k, mulc(getc(t, 0, k), hi)); put(t, k, 15, mulc(getc(t, k, 15), lo)); put(t, 15, k, mulc(getc(t, 15, k), lo)); } };
function roofT(t, r, a, l, d) {
  const A = hex(a), L = hex(l), D0 = hex(d);
  fill(t, (x, y) => { const row = y >> 2, lx = (x + (row & 1 ? 2 : 0)) & 3, ly = y & 3; return [ly === 3 || (lx === 0 && ly > 0) ? mulc(D0, 0.9 + r() * 0.15) : mulc(ly === 0 ? L : A, 0.93 + r() * 0.1)]; });
}
function timberT(t, r, cross) {
  terra(t, r, '#efe6d2'); const B = hex('#5a3a20');
  fill(t, (x, y) => (x < 3 || x > 12 || y < 2 || y > 13 || (cross && (Math.abs(x - y) < 2 || Math.abs(15 - x - y) < 2)) ? [mulc(B, 0.86 + r() * 0.26)] : null));
}
function crystalT(t, r, c, h) {
  const v = voronoi(r, 7), C = hex(c), L = hex(h);
  fill(t, (x, y) => { const q = v(x, y); return [q.d2 - q.d1 < 0.8 ? L : mixc(mulc(C, 0.72 + q.p.k * 0.4), L, clamp((q.dx + q.dy) * -0.06 + 0.12, 0, 0.6))]; });
}
function crystalsT(t, r, c, h) {
  const C = hex(c), L = hex(h);
  for (const [x0, top, w, lean] of [[7, 1, 3, 0], [3, 6, 2, -0.18], [11, 5, 2, 0.2], [5, 9, 2, -0.3], [9, 10, 2, 0.28]]) for (let y = 15; y >= top; y--) {
    const c0 = x0 + (15 - y) * lean, ww = y < top + w ? Math.max(1, y - top + 1) : w;
    for (let k = 0; k < ww; k++) put(t, Math.round(c0 - ww / 2 + k + 0.5), y, k === 0 ? L : k === ww - 1 ? mulc(C, 0.72) : mixc(C, L, 0.25 + r() * 0.15));
  }
}
function coralT(t, r, a, b) { const v = voronoi(r, 12), A = hex(a), B = hex(b); fill(t, (x, y) => { const c = v(x, y); return [c.d1 < 1.1 ? B : mulc(A, 0.8 + 0.12 * Math.min(2, c.d2 - c.d1) + r() * 0.08)]; }); }
function stemT(t, top, x) { const S = hex('#3d7a26'), L = hex('#5ea33a'); for (let y = top; y < 16; y++) put(t, x, y, y % 3 ? S : L); }
function xmasT(t, r, on) {
  leaves(t, r, ['#1f5a30', '#2a6e3a', '#174a26']); fill(t, (x, y) => (t[(y * 16 + x) * 4 + 3] ? null : [hex('#143f20')]));
  const L = on ? ['#ff5a4a', '#ffd84a', '#5ab8ff', '#ff9ad8', '#fff3c0'] : ['#8a3028', '#8f7a30', '#30607f', '#86527a', '#8a846a'];
  let k = 0; for (let y = 2; y < 16; y += 4) for (let x = (y >> 2) & 1 ? 1 : 3; x < 16; x += 5) { const c = hex(L[k++ % L.length]); put(t, x, y, c); if (on) put(t, x + 1, y, mixc(c, [255, 255, 255], 0.5)); }
}
function garlandT(t, on) {
  const C = ['#ff5a4a', '#ffd84a', '#5ab8ff', '#7ade6a', '#ff9ad8'];
  for (let x = 0; x < 16; x++) { const y = Math.round(3 + Math.sin(x / 15 * Math.PI) * 4); put(t, x, y, hex('#2a4a30')); if (x % 3 === 1) { const c = hex(C[(x / 3 | 0) % 5]), k = on ? c : mulc(c, 0.45); put(t, x, y + 1, k); put(t, x, y + 2, on ? mixc(k, [255, 255, 255], 0.55) : k); put(t, x, y + 3, k); } }
}
function giftT(t, r, c, b, top) { const A = hex(c), B = hex(b); fill(t, (x, y) => [x === 7 || x === 8 || (top && (y === 7 || y === 8)) ? mulc(B, 0.95 + r() * 0.08) : mulc(A, ((x + y) % 4 ? 1 : 0.9) * (0.96 + r() * 0.06))]); }

Object.assign(TEX, {
  granite(t, r) { speck(t, r, ['#a8786a', '#8c6257', '#c49a8c', '#5c4540', '#d8c4ba'], [0.42, 0.26, 0.16, 0.08, 0.08]); },
  granite_polished(t, r) { TEX.granite(t, r); bevel(t, 1.22, 0.68); },
  basalt(t, r) { const c = []; for (let x = 0; x < 16; x++) c.push(x % 4 === 0 ? 0.6 : 0.88 + r() * 0.2); fill(t, (x, y) => [mulc(hex('#4c4e55'), c[x] * (0.92 + r() * 0.14) * ((y + (x >> 2) * 5) % 13 === 0 ? 0.75 : 1))]); },
  basalt_top(t, r) { const v = voronoi(r, 8); fill(t, (x, y) => { const c = v(x, y); return [mulc(hex('#55575f'), c.d2 - c.d1 < 1 ? 0.55 : 0.8 + c.p.k * 0.3)]; }); },
  slate(t, r) { const n = vnoise(r, 4), h = []; for (let y = 0; y < 16; y++) h.push(0.8 + r() * 0.35); fill(t, (x, y) => [mulc(hex('#5b6470'), h[(y + Math.floor(n(x, y) * 2)) & 15] * (0.95 + r() * 0.08))]); },
  shellstone(t, r) {
    const n = vnoise(r, 4), A = hex('#e2cf9f'), B = hex('#cdb682'), S = hex('#f4e8c6'), K = hex('#a98f5e');
    fill(t, (x, y) => [mixc(A, B, clamp(n(x, y) * 0.8 + r() * 0.3, 0, 1))]);
    for (let k = 0; k < 9; k++) { const x = Math.floor(r() * 16), y = Math.floor(r() * 16); put(t, x, y, S); put(t, x + 1, y, S); put(t, x + 2, y + 1, S); put(t, x, y + 1, K); put(t, x + 1, y + 1, K); }
  },
  adobe(t, r) { terra(t, r, '#b98a56'); for (let k = 0; k < 16; k++) { const x = Math.floor(r() * 16), y = Math.floor(r() * 16), c = hex(r() < 0.6 ? '#dcb877' : '#8f6436'); put(t, x, y, c); put(t, x + 1, y, c); if (r() < 0.4) put(t, x + 2, y, c); } fill(t, (x, y) => ((y & 7) === 7 || (x + (y & 8)) % 16 === 0 ? [mulc(getc(t, x, y), 0.82)] : null)); },
  sand_red(t, r) { const n = vnoise(r, 4), P = ['#b8693a', '#c67846', '#d28a58', '#a3582e'].map(hex); fill(t, (x, y) => [r() < 0.08 ? P[3] : pick3(clamp(n(x, y) * 0.4 + r() * 0.6, 0, 1), P[0], P[1], P[2])]); },
  sandstone_red(t, r) { const A = hex('#bd6d3c'), h = []; for (let y = 0; y < 16; y++) h.push(0.88 + r() * 0.2); fill(t, (x, y) => [mulc(A, y === 0 || y === 15 ? 0.72 : y === 4 || y === 11 ? 0.82 : h[y] * (0.96 + r() * 0.07))]); },
  sandstone_red_top(t, r) { terra(t, r, '#c4753f'); bevel(t, 1.1, 0.8); },
  whitebricks(t, r) { bricksT(t, r, ['#e9e6df', '#dcd8cf', '#f2efe9'], '#b9b5ab'); },
  yellowbricks(t, r) { bricksT(t, r, ['#d9a94e', '#cc9a40', '#e3b862'], '#a8895a'); },
  plaster_white(t, r) { terra(t, r, '#f1eee6'); }, plaster_cream(t, r) { terra(t, r, '#efdcae'); }, plaster_peach(t, r) { terra(t, r, '#eeb48e'); },
  plaster_blue(t, r) { terra(t, r, '#a9cbe0'); }, plaster_green(t, r) { terra(t, r, '#bfd6a4'); },
  timber(t, r) { timberT(t, r, false); }, timber_x(t, r) { timberT(t, r, true); },
  logwall(t, r) { const A = hex('#8a5f36'), n = vnoise(r, 8); fill(t, (x, y) => { const k = y % 8, q = k === 7 ? 0.45 : 1.18 - Math.abs(k - 2.4) * 0.1; return [mulc(A, q * (0.9 + n(x, y) * 0.12 + r() * 0.06))]; }); for (const [x, y] of [[4, 3], [11, 11]]) { put(t, x, y, hex('#5a3a1e')); put(t, x + 1, y, hex('#6b4626')); } },
  planks_palm(t, r) { planks(t, r, '#d3a268', '#9c6f3c'); },
  boards_white(t, r) { planks(t, r, '#eceae3', '#bcb8ac'); }, boards_blue(t, r) { planks(t, r, '#4c7fae', '#33587c'); }, boards_green(t, r) { planks(t, r, '#5d8f5a', '#3d633c'); },
  boards_red(t, r) { planks(t, r, '#a83f32', '#6f261e'); }, boards_yellow(t, r) { planks(t, r, '#e8bf52', '#b08a30'); },
  parquet(t, r) { const c = {}; fill(t, (x, y) => { const v = ((x >> 3) + (y >> 3)) & 1, s = v ? x & 7 : y & 7, key = (x >> 3) + ',' + (y >> 3) + ',' + (s >> 1); if (!c[key]) c[key] = 0.86 + r() * 0.26; return [mulc(hex('#b9824a'), c[key] * ((v ? y & 7 : x & 7) === 7 || s === 7 ? 0.72 : 0.96 + r() * 0.07))]; }); },
  checker(t, r) { fill(t, (x, y) => { const k = ((x >> 3) + (y >> 3)) & 1; return [mulc(k ? hex('#eceae4') : hex('#2f3238'), ((x & 7) === 0 || (y & 7) === 0 ? 1.08 : (x & 7) === 7 || (y & 7) === 7 ? 0.86 : 0.97) + r() * 0.03)]; }); },
  tile_white(t, r) { fill(t, (x, y) => [(x & 7) === 7 || (y & 7) === 7 ? hex('#b9c2c6') : mulc(hex('#f3f6f7'), (x & 7) === 0 || (y & 7) === 0 ? 1.02 : 0.96 + r() * 0.03)]); },
  tile_blue(t, r) { const W0 = hex('#f1f4f6'), B = hex('#2c5fa8'), L = hex('#7ba4d6'); fill(t, (x, y) => { const a = Math.min(x, 15 - x), b = Math.min(y, 15 - y), m = a + b; return [mulc(m === 7 || (a === b && a < 6) ? B : m === 5 || m === 11 ? L : (a > 5 && b > 5) ? B : W0, 0.97 + r() * 0.04)]; }); },
  tile_clay(t, r) { const W0 = hex('#ecd9b4'), B = hex('#a9502e'), L = hex('#d99a52'); fill(t, (x, y) => { const a = Math.min(x, 15 - x), b = Math.min(y, 15 - y), d = Math.hypot(x - 7.5, y - 7.5); return [mulc(d < 2.2 ? B : d > 4 && d < 5.4 ? B : a + b < 3 ? B : a + b === 4 ? L : W0, 0.95 + r() * 0.06)]; }); },
  roof_blue(t, r) { roofT(t, r, '#3f6a9c', '#5a87ba', '#28456a'); }, roof_green(t, r) { roofT(t, r, '#3f7a54', '#58976c', '#275038'); }, roof_dark(t, r) { roofT(t, r, '#474a52', '#5e626b', '#2c2e34'); },
  thatch(t, r) { const P = ['#d2ab52', '#bd953f', '#e2c16c', '#a17c30'].map(hex), c = []; for (let k = 0; k < 64; k++) c.push(Math.floor(r() * 4)); fill(t, (x, y) => { const row = y >> 2, k = y & 3; return [mulc(P[c[((row * 7 + x) * 5) & 63]], k === 3 ? 0.66 : k === 0 ? 1.06 : 0.95 + r() * 0.06)]; }); },
  shingle(t, r) { const c = {}; fill(t, (x, y) => { const row = y >> 2, q = (x + (row & 1 ? 2 : 0)) % 16, key = row + ':' + (q >> 2); if (!c[key]) c[key] = 0.8 + r() * 0.36; return [mulc(hex('#8b6a48'), (y & 3) === 3 || (q & 3) === 0 ? 0.55 : c[key] * (0.95 + r() * 0.07))]; }); },
  metalroof(t, r) { fill(t, (x) => [mulc(hex('#9fb0b8'), [1.12, 1.05, 0.95, 0.72][x & 3] * (0.98 + r() * 0.04))]); },
  stained_1(t, r) { const P = ['#e0503c', '#f2b63a', '#3f8fd0', '#58a84e', '#8b4fb0'].map(hex), F = hex('#2c2a30'); fill(t, (x, y) => { const a = (x + y) >> 3, b = (x - y + 16) >> 3; if (x === 0 || y === 0 || x === 15 || y === 15 || (x + y) % 8 === 7 || (x - y + 16) % 8 === 0) return [F]; return [mixc(P[(a * 2 + b * 3) % 5], [255, 255, 255], 0.12 + r() * 0.14)]; }); },
  stained_2(t, r) { const F = hex('#2c2a30'); fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5), a = Math.floor((Math.atan2(y - 7.5, x - 7.5) + 3.1416) / 0.7854 + 0.5) & 7, f = ((Math.atan2(y - 7.5, x - 7.5) + 3.1416) / 0.7854 + 0.5) % 1; if (x === 0 || y === 0 || x === 15 || y === 15 || Math.abs(d - 3.6) < 0.45 || (d > 3.6 && f < 0.12)) return [F]; return [mixc(hex(d < 3.6 ? '#ffd24a' : a & 1 ? '#ef7b34' : '#4a9ad8'), [255, 255, 255], 0.1 + r() * 0.14)]; }); },
  snowbricks(t, r) { bricksT(t, r, ['#eef5fa', '#e2ecf4', '#f8fcff'], '#b9cddd'); },
  ice_packed(t, r) { const n = vnoise(r, 4), v = voronoi(r, 5); fill(t, (x, y) => { const c = v(x, y); return [c.d2 - c.d1 < 0.5 ? hex('#cfe4fb') : mulc(hex('#7fa9e6'), 0.9 + n(x, y) * 0.14 + r() * 0.05)]; }); },
  ore_coal(t, r) { TEX.stone(t, r); for (const [x, y] of [[2, 3], [9, 2], [5, 8], [12, 8], [3, 12], [10, 13]]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [2, 1], [1, 1]]) put(t, x + a, y + b, hex(a === 1 && b === 0 ? '#4a4a50' : '#1f1f24')); },
  ore_gold(t, r) { TEX.stone(t, r); for (const [x, y] of [[3, 2], [10, 4], [6, 8], [1, 11], [12, 12]]) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [2, 1]]) put(t, x + a, y + b, hex(a === 0 ? '#fff0a0' : a === 1 ? '#f4c83a' : '#c8962a')); },
  crystal_violet(t, r) { crystalT(t, r, '#8a4fd0', '#dcb8ff'); }, crystal_blue(t, r) { crystalT(t, r, '#3a9fd8', '#c2f0ff'); }, crystal_green(t, r) { crystalT(t, r, '#38b070', '#c8ffda'); },
  crystals_violet(t, r) { crystalsT(t, r, '#8a4fd0', '#e6ccff'); }, crystals_blue(t, r) { crystalsT(t, r, '#3a9fd8', '#d2f4ff'); }, crystals_green(t, r) { crystalsT(t, r, '#38b070', '#d6ffe2'); },
  fence_bamboo(t, r) { fill(t, (x, y) => (x % 3 === 2 && y !== 4 && y !== 11 ? [[0, 0, 0], 0] : [y === 4 || y === 11 ? mulc(hex('#8a6a34'), 0.9 + r() * 0.2) : mulc(hex('#a8b554'), (x % 3 ? 0.84 : 1.06) * (y % 7 === 0 ? 0.76 : 1))])); },
  railing(t) { const K = hex('#2b2d33'), L = hex('#4a4d56'); fill(t, (x, y) => { const c = Math.hypot((x % 8) - 3.5, y - 8); return y < 2 || y === 14 || x % 8 === 0 || (c > 2.4 && c < 3.5) ? [y === 0 ? L : K] : [[0, 0, 0], 0]; }); },
  grass_snow(t, r) { TEX.dirt(t, r); for (let x = 0; x < 16; x++) { const d = 4 + (r() < 0.5 ? 1 : 0) + (r() < 0.3 ? 1 : 0); for (let y = 0; y < d; y++) put(t, x, y, hex(r() < 0.3 ? '#dfe9f1' : '#f4f9fc')); } },
  leaves_snow(t, r) { leaves(t, r, ['#e6eff4', '#f6fafc', '#3c6a50', '#cfdfe6', '#2f5a42']); },
  cactus_top(t, r) { fill(t, (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return [mulc(hex(d > 5 ? '#4f8a3a' : (x + y) % 5 === 0 ? '#e6e0c8' : '#7cba5c'), 0.93 + r() * 0.1)]; }); },
  petal_pink(t, r) { fill(t, () => [mulc(hex('#ef7fb0'), 0.92 + r() * 0.12)]); },
  deadbush(t) { px(t, ['', '', '....b......b....', '.b...b....b..b..', '..b..b...b..b...', '...b..b..b.b....', '.b..b.bb.bb..b..', '..bb..bb.b..b...', '....bb.bbbbb....', '..b...bbb.......', '...bb.bb..bb....', '.....bbbbb......', '......bb........', '......bb........', '......cb........', '......cb........'], { b: '#8f6b3a', c: '#6d4f28' }); },
  log_palm(t, r) { const A = hex('#a98558'); fill(t, (x, y) => { const k = (y + (x > 7 ? 1 : 0)) % 4; return [mulc(A, (k === 0 ? 0.66 : k === 1 ? 1.12 : 0.96) * (0.9 + r() * 0.16))]; }); },
  log_palm_top(t, r) { fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return [mulc(hex(x === 0 || y === 0 || x === 15 || y === 15 ? '#8f6c42' : r() < 0.2 ? '#b08a55' : '#dcc08c'), 0.94 + r() * 0.1 - (d > 6 ? 0.08 : 0))]; }); },
  leaves_palm(t, r) { const P = ['#4f9a3a', '#6fb84c', '#3f8230', '#86cc5e'].map(hex); fill(t, (x, y) => { const k = (x * 2 + y) % 6, q = (x - y + 32) % 8; return k === 0 && r() < 0.75 ? [[0, 0, 0], 0] : [mulc(q === 0 ? P[2] : P[(k + (y >> 3)) % 4], 0.93 + r() * 0.12)]; }); },
  coconut(t, r) { fill(t, (x, y) => [mulc(hex('#6e4a2a'), 0.86 + r() * 0.26 - (y > 11 ? 0.1 : 0))]); },
  moss(t, r) { const n = vnoise(r, 4), P = ['#4d6e2c', '#5f823a', '#73994a', '#3f5e24'].map(hex); fill(t, (x, y) => [P[Math.floor(clamp(n(x, y) * 0.6 + r() * 0.5, 0, 0.99) * 4)]]); },
  leaves_maple(t, r) { leaves(t, r, ['#a8301e', '#c8442a', '#e0622f', '#8f2418']); }, leaves_gold(t, r) { leaves(t, r, ['#c98a1e', '#e0a52c', '#f0c244', '#b0741a']); },
  leaves_apple(t, r) { leaves(t, r, ['#3f7f2a', '#56993a', '#6cb04c']); for (const [x, y] of [[3, 3], [11, 5], [6, 10], [13, 12]]) { const A = hex('#d8382c'); put(t, x, y, A); put(t, x + 1, y, hex('#f06a50')); put(t, x, y + 1, mulc(A, 0.8)); put(t, x + 1, y + 1, A); } },
  sunflower(t) { stemT(t, 8, 7); stemT(t, 8, 8); px(t, ['....y.yy.y......', '...yyyyyyyy.....', '..yYbbbbbbYy....', '..yybBbBbbyy....', '..YybbBbBbyY....', '..yybBbbBbyy....', '..yYbbBbbbYy....', '...yyyyyyyy.....', '....y.yy.y......'], { y: '#f6c327', Y: '#dc9a14', b: '#5a3416', B: '#7a4c22' }, 1); px(t, ['gg   ', ' ggg ', '  gg '], { g: '#5ea33a' }, 3, 11); px(t, ['  gg', ' ggg', ' g  '], { g: '#5ea33a' }, 8, 10); },
  rose(t) { stemT(t, 7, 7); px(t, ['....rrr.....', '..rrRrrr....', '..rRrrRrr...', '..rrRRrRr...', '..drrrrrd...', '...ddrdd....', '....ggg.....'], { r: '#d8263a', R: '#f2596a', d: '#9c1526', g: '#3d7a26' }, 2, 1); px(t, [' gg', 'gg '], { g: '#5ea33a' }, 4, 10); px(t, ['gg ', ' gg'], { g: '#5ea33a' }, 8, 12); },
  lavender(t, r) { for (const [x, h] of [[2, 11], [5, 14], [8, 12], [11, 14], [13, 10]]) for (let i = 0; i < h; i++) put(t, x + (i > h - 6 && i % 2 ? 1 : 0), 15 - i, i > h - 7 ? hex(r() < 0.4 ? '#b79aea' : '#8a62cc') : hex('#6f9a5a')); },
  snowdrop(t) { for (const [x, y] of [[4, 6], [8, 4], [12, 7]]) { for (let k = y; k < 16; k++) put(t, x, k, hex('#4f8f3a')); put(t, x + 1, y - 1, hex('#4f8f3a')); const W0 = hex('#ffffff'), S = hex('#dbe7ee'); put(t, x + 1, y, W0); put(t, x + 2, y, W0); put(t, x + 1, y + 1, W0); put(t, x + 2, y + 1, S); put(t, x + 3, y + 1, W0); put(t, x + 2, y + 2, W0); } },
  dandelion(t) { stemT(t, 8, 5); stemT(t, 6, 10); px(t, ['.yyy.', 'yYyYy', 'yyYyy', '.yyy.'], { y: '#f8d02a', Y: '#e2a916' }, 3, 5); px(t, ['.www.', 'wWwWw', 'wwWww', 'wWwWw', '.www.'], { w: '#f4f6f4', W: '#cfd6d2' }, 8, 2); px(t, ['g   g', 'gg gg', ' ggg '], { g: '#5ea33a' }, 5, 13); },
  farmland(t, r) { TEX.dirt(t, r); fill(t, (x, y) => [mulc(getc(t, x, y), [0.62, 0.8, 1.02, 0.86][y & 3])]); },
  wheat(t, r) { for (let k = 0; k < 7; k++) { const x = 1 + k * 2 + (k & 1), h = 11 + Math.floor(r() * 4); for (let i = 0; i < h; i++) { put(t, x, 15 - i, hex(i > h - 6 ? (i & 1 ? '#f2cf5a' : '#d8a932') : '#c4a43c')); if (i > h - 6 && i & 1) put(t, x + (i & 2 ? 1 : -1), 15 - i, hex('#e2b840')); } } },
  carrots(t, r) { for (const x of [2, 7, 12]) { put(t, x, 15, hex('#ef7b22')); put(t, x + 1, 15, hex('#d8641a')); put(t, x, 14, hex('#f58f3a')); put(t, x + 1, 14, hex('#ef7b22')); for (let i = 0; i < 8; i++) { const c = hex(r() < 0.5 ? '#4f9a34' : '#6ab94a'); put(t, x - (i > 3 ? (i >> 2) : 0), 13 - i, c); put(t, x + 1 + (i > 3 ? (i >> 2) : 0), 13 - i, c); if (i % 2) { put(t, x + 2, 13 - i, c); put(t, x - 1, 13 - i, c); } } } },
  strawberry(t, r) { for (let k = 0; k < 26; k++) { const x = 1 + Math.floor(r() * 13), y = 7 + Math.floor(r() * 8), c = hex(r() < 0.5 ? '#3f8a2e' : '#5aa844'); put(t, x, y, c); put(t, x + 1, y, c); } for (const [x, y] of [[3, 11], [8, 12], [12, 10], [6, 9]]) { put(t, x, y, hex('#e8342e')); put(t, x + 1, y, hex('#f0645a')); put(t, x, y + 1, hex('#c0241f')); put(t, x, y - 1, hex('#8fd06a')); } for (const [x, y] of [[10, 7], [2, 7]]) { put(t, x, y, hex('#ffffff')); put(t, x + 1, y, hex('#f8e27a')); } },
  cabbage(t, r) { const n = vnoise(r, 4); fill(t, (x, y) => [mixc(hex('#7fb85a'), hex('#cfe8a0'), clamp(n(x, y) * 0.7 + ((x * 3 + y) % 7 === 0 ? 0.5 : 0) + r() * 0.15, 0, 1))]); },
  melon(t, r) { const n = vnoise(r, 8); fill(t, (x, y) => { const k = (x + Math.floor(n(x, y) * 2)) % 5; return [mulc(hex(k < 2 ? '#2f6a2a' : '#7ab84c'), 0.93 + r() * 0.12)]; }); },
  melon_top(t, r) { fill(t, (x, y) => { const a = Math.atan2(y - 7.5, x - 7.5), d = Math.hypot(x - 7.5, y - 7.5); return [d < 1.6 ? hex('#8f7a3a') : mulc(hex(Math.floor((a + 3.15) * 2.4) % 2 ? '#2f6a2a' : '#7ab84c'), 0.93 + r() * 0.12)]; }); },
  ivy(t, r) { const P = ['#2f6a2a', '#43863a', '#5aa04c'].map(hex); for (let x = 0; x < 16; x++) { const h = 8 + Math.floor(r() * 8); for (let y = 0; y < h; y++) if (r() < 0.82) put(t, x, y, P[Math.floor(r() * 3)]); } },
  rose_wall(t, r) { TEX.ivy(t, r); for (const [x, y] of [[2, 2], [9, 1], [13, 5], [5, 6], [10, 9], [1, 9]]) { const c = hex('#e8547a'); put(t, x, y, hex('#ffb3c4')); put(t, x + 1, y, c); put(t, x, y + 1, c); put(t, x + 1, y + 1, hex('#b83258')); } },
  bamboo(t, r) { for (const [x, o] of [[3, 0], [8, 2], [12, 4]]) for (let y = 0; y < 16; y++) { const j = (y + o) % 6 === 0; put(t, x, y, hex(j ? '#5f7a2a' : '#9cc04a')); put(t, x + 1, y, hex(j ? '#4e6622' : '#7da238')); } for (const [x, y] of [[5, 3], [10, 7], [1, 9], [13, 12], [6, 13]]) { const c = hex(r() < 0.5 ? '#5a9a3a' : '#74b850'); put(t, x, y, c); put(t, x + 1, y + 1, c); put(t, x - 1, y, c); } },
  shell(t, r) { fill(t, (x, y) => [mulc(hex((x + (y >> 1)) % 3 === 0 ? '#e2b8a0' : '#fbeadb'), 0.95 + r() * 0.06)]); },
  seastar(t, r) { fill(t, (x, y) => { const dx = x - 7.5, dy = y - 7.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + 1.5708, k = Math.cos(((a % 1.2566) + 1.2566) % 1.2566 * 5 - 0); return d < 3.1 + 3.4 * Math.max(0, k) ? [mulc(hex((x + y) % 3 === 0 ? '#ffc07a' : '#ef7a3a'), 0.93 + r() * 0.1)] : [[0, 0, 0], 0]; }); },
  coral_red(t, r) { coralT(t, r, '#d8483e', '#ffb0a0'); }, coral_yellow(t, r) { coralT(t, r, '#e8b030', '#fff0a8'); }, coral_blue(t, r) { coralT(t, r, '#3f6fd0', '#b0d0ff'); },
  glowshroom(t) { px(t, ['', '', '......cccc......', '....ccCCCCcc....', '...cCCwCCCCCc...', '...cCCCCCwCCc...', '...dcccccccdd...', '.......ss.......', '.......ss.......', '..cc...sS.......', '.cCCc..sS..ccc..', '.dccd..ss.cCCCc.', '..ss...ss.dcccd.', '..sS...ss...s...', '..ss...sS...s...', '..ss...ss...s...'], { c: '#46d8d0', C: '#9cfff2', w: '#ffffff', d: '#2a9a98', s: '#e6f4ea', S: '#b8d4c4' }); },
  skin_a(t, r) { fill(t, () => [mulc(hex('#f0c49c'), 0.96 + r() * 0.06)]); }, skin_b(t, r) { fill(t, () => [mulc(hex('#d79f6e'), 0.96 + r() * 0.06)]); }, skin_c(t, r) { fill(t, () => [mulc(hex('#8f5a38'), 0.96 + r() * 0.06)]); },
  face_a(t, r) { faceT(t, r, '#f0c49c', '#3f6a9c', '#c9705c'); }, face_b(t, r) { faceT(t, r, '#d79f6e', '#4a2c16', '#a85444'); }, face_c(t, r) { faceT(t, r, '#8f5a38', '#24140a', '#5f2e22'); },
  jeans(t, r) { fill(t, (x, y) => [mulc(hex('#3f5f8f'), (x === 7 ? 0.8 : 1) * (y === 0 ? 0.75 : 1) * (0.92 + r() * 0.14))]); },
  loco_front(t) { fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return [hex(d < 2.4 ? '#fff3b0' : d < 3.4 ? '#e2bc62' : d < 7 ? '#33363e' : '#24262c')]; }); },
  snowman_face(t, r) { TEX.snow(t, r); const K = hex('#1f1f24'); for (const [x, y] of [[5, 3], [10, 3], [5, 6], [6, 7], [7, 7], [8, 7], [9, 7], [10, 6]]) put(t, x, y, K); },
  hive_front(t, r) { TEX.boards_yellow(t, r); fill(t, (x, y) => (y >= 10 && y <= 11 && x > 4 && x < 11 ? [hex('#2a1c10')] : y === 12 && x > 3 && x < 12 ? [hex('#8a6428')] : null)); for (const [x, y] of [[4, 7], [11, 5]]) { put(t, x, y, hex('#2a1c10')); put(t, x + 1, y, hex('#ffd84a')); put(t, x, y - 1, hex('#e6f0f6')); } },
  birdhouse(t, r) { planks(t, r, '#d8bd86', '#a98d58'); fill(t, (x, y) => (Math.hypot(x - 7.5, y - 7) < 1.9 ? [hex('#1f150c')] : null)); },
  shirt_check(t, r) { const A = hex('#b8402e'), B = hex('#e8dcc0'), C = hex('#5a2a20'); fill(t, (x, y) => [mulc(x % 5 === 0 ? (y % 5 === 0 ? C : B) : y % 5 === 0 ? B : A, 0.93 + r() * 0.1)]); },
  scarecrow_face(t, r) { TEX.hay_top(t, r); const K = hex('#3a2410'); for (const [x, y] of [[6, 2], [9, 2], [5, 5], [6, 6], [7, 5], [8, 6], [9, 5], [10, 6]]) put(t, x, y, K); },
  flame(t) { px(t, ['', '.......r........', '......rr...r....', '...r..ror..r....', '...rr.roor.rr...', '..rror.oorrror..', '..roorrooorroor.', '..rooooyoooooor.', '..royooyyooyoor.', '..royyoyyyoyyor.', '..royyyywyyyyor.', '..rooyywwwyyoor.', '...ooyywwwyyoo..', '...ooyywwwyoo...', '....ooyywyoo....', '.....ooooo......'], { r: '#e8481e', o: '#ff8a22', y: '#ffd23e', w: '#fff6c8' }); },
  rope(t, r) { fill(t, (x, y) => [mulc(hex('#c9a468'), ((x + y) % 4 < 2 ? 1.06 : 0.8) * (0.95 + r() * 0.08))]); },
  beachball(t) { const P = ['#e84a3c', '#f4f4f0', '#3f8fd8', '#f4f4f0', '#f6c83a', '#f4f4f0'].map(hex); fill(t, (x, y) => [P[Math.floor((Math.atan2(y - 7.5, x - 7.5) + 3.1416) / 1.0473) % 6]]); },
  mirror_glass(t) { fill(t, (x, y) => [mixc(hex('#6aa6d8'), hex('#e6f6ff'), ((x + y) % 11) / 12)]); },
  traffic_red(t) { fill(t, () => [hex('#26282e')]); const dot0 = (cy, c) => fill(t, (x, y) => (Math.hypot(x - 7.5, y - cy) < 1.7 ? [hex(c)] : null)); dot0(2, '#ff3c30'); dot0(5.6, '#6a5a20'); dot0(9, '#1f5a30'); },
  traffic_green(t) { fill(t, () => [hex('#26282e')]); const dot0 = (cy, c) => fill(t, (x, y) => (Math.hypot(x - 7.5, y - cy) < 1.7 ? [hex(c)] : null)); dot0(2, '#5a1c18'); dot0(5.6, '#6a5a20'); dot0(9, '#46ff7a'); },
  bike_wheel(t) { fill(t, (x, y) => { const d = Math.hypot((x % 16) - 12.5, y - 12.4); const e = Math.hypot(x - 2.5, y - 12.4), m = Math.min(d, e); return m < 3.6 && m > 2.5 ? [hex('#2a2c32')] : m <= 2.5 ? [hex((x + y) % 2 ? '#c8ccd2' : '#6a6e78')] : [[0, 0, 0], 0]; }); },
  soot(t, r) { fill(t, () => [mulc(hex('#2a2422'), 0.7 + r() * 0.5)]); },
  solar(t, r) { fill(t, (x, y) => [x % 5 === 0 || y % 5 === 0 ? hex('#b9c6d4') : mulc(hex((x + y) % 5 === 2 ? '#3f6ab8' : '#1f3f86'), 0.95 + r() * 0.08)]); },
  rooster(t) { px(t, ['', '....kk..........', '...kkkk.....k...', '..kkkkk....kkk..', '....kkkk..kkkk..', '.....kkkkkkkkk..', '.....kkkkkkkk...', '......kkkkkk....', '.......kkkk.....', '........kk......', '........kk......', 'kkkkkkkkkkkkkkkk'], { k: '#2b2d33' }); },
  nightstand(t, r) { planks(t, r, '#6b4628', '#452b16'); fill(t, (x, y) => (y === 1 || y === 7 || y === 13 || x === 2 || x === 13 ? [hex('#3a2412')] : null)); for (const y of [4, 10]) { put(t, 7, y, hex('#e2bc62')); put(t, 8, y, hex('#e2bc62')); } },
  crib_bars(t) { fill(t, (x, y) => (x % 3 === 0 || y % 16 < 2 || y > 9 && y < 11 ? [hex('#f2f0ea')] : [[0, 0, 0], 0])); },
  laptop_keys(t) { fill(t, (x, y) => [y > 6 && y < 13 ? hex((x + y) % 2 ? '#3a3e46' : '#5a5f6a') : hex('#b9c0c8')]); },
  laptop_screen(t) { fill(t, (x, y) => [x < 3 || x > 12 || y > 13 || y < 8 ? hex('#20242c') : y === 9 ? hex('#9ae0ff') : y === 11 ? hex('#ffd88a') : hex('#2f6fb8')]); },
  tea(t, r) { fill(t, () => [mulc(hex('#a8602a'), 0.95 + r() * 0.1)]); },
  cookie(t, r) { fill(t, () => [r() < 0.14 ? hex('#4a2a14') : mulc(hex('#d29a52'), 0.92 + r() * 0.14)]); },
  washer_front(t, r) { TEX.enamel(t, r); fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 9); return y < 3 ? [hex(x > 10 && y === 1 ? '#5ad07a' : x < 5 && y === 1 ? '#7a8088' : '#d8dde0')] : d < 5 && d > 3.8 ? [hex('#9aa4ac')] : d <= 3.8 ? [mixc(hex('#2f4a66'), hex('#a8d0ee'), clamp((x - y + 8) / 12, 0, 1))] : null; }); },
  towel(t, r) { fill(t, (x, y) => (y < 2 ? [hex('#b9c0c8')] : x < 3 || x > 12 || y > 13 ? [[0, 0, 0], 0] : [mulc(hex(y === 10 || y === 11 ? '#f4f4f0' : '#4fa8b8'), 0.94 + r() * 0.09)])); },
  bear(t, r) { fill(t, () => [mulc(hex('#a8703e'), 0.88 + r() * 0.2)]); },
  bear_face(t, r) { TEX.bear(t, r); px(t, ['K    K', '      ', ' mmmm ', ' mKKm ', '  mm  '], { K: '#1f1510', m: '#e2c39a' }, 5, 4); },
  xmas(t, r) { xmasT(t, r, true); }, xmas_off(t, r) { xmasT(t, r, false); }, garland(t) { garlandT(t, true); }, garland_off(t) { garlandT(t, false); },
  gift_red(t, r) { giftT(t, r, '#c8302e', '#f6c83a'); }, gift_red_top(t, r) { giftT(t, r, '#c8302e', '#f6c83a', true); }, gift_blue(t, r) { giftT(t, r, '#3a62c0', '#f0f2f6'); }, gift_blue_top(t, r) { giftT(t, r, '#3a62c0', '#f0f2f6', true); },
  aquarium(t, r) { fill(t, (x, y) => [mixc(hex('#7fd0f0'), hex('#2a78b0'), clamp(y / 16 + r() * 0.05, 0, 1))]); fill(t, (x, y) => (y > 11 ? [hex(r() < 0.5 ? '#e2cf9f' : '#cdb682')] : null)); for (let k = 5; k < 12; k++) { put(t, 3 + (k & 1), k, hex('#3f9a4a')); put(t, 12 - (k & 1), k + 1, hex('#4fb05a')); } px(t, ['o oo ', 'oooKo', 'o oo '], { o: '#ff8a2a', K: '#1f1f24' }, 5, 4); px(t, ['y yy ', 'yyyKy'], { y: '#ffe04a', K: '#1f1f24' }, 8, 9); },
  globe(t, r) { const n = vnoise(r, 4); fill(t, (x, y) => [mulc(n(x, y) > 0.52 ? hex('#5aa04c') : hex('#3f86c8'), 0.94 + r() * 0.08)]); },
  chess_top(t) { fill(t, (x, y) => [x < 2 || y < 2 || x > 13 || y > 13 ? hex('#4a2f18') : hex((Math.floor((x - 2) / 1.5) + Math.floor((y - 2) / 1.5)) & 1 ? '#5a3a20' : '#ecd9b0')]); },
  guitar(t) { px(t, ['.......kk.......', '.......dd.......', '.......dd.......', '.......dd.......', '.......dd.......', '.......dd.......', '.....oodd.oo....', '....oOOddOOoo...', '....oOOddOOOo...', '.....oOddOOo....', '....oOkkkkOOo...', '...oOOkkkkOOOo..', '...oOOOkkOOOOo..', '...oOOddddOOoo..', '....ooOOOOOoo...', '.....ooooooo....'], { k: '#1f140c', d: '#4a2c14', o: '#a8622a', O: '#dc9448' }); },
  book_side(t) { fill(t, (x, y) => [hex(y % 2 ? '#efe6cc' : '#d8cba6')]); },
  rail_switch(t, r) { TEX.rail(t, r); px(t, ['ggg', 'gGg', 'ggg'], { g: '#2f8a4a', G: '#8affa8' }, 0, 7); px(t, ['ggg', 'gGg', 'ggg'], { g: '#2f8a4a', G: '#8affa8' }, 13, 7); },
  musicbox(t, r) { planks(t, r, '#8a4a2a', '#5a2c16'); bevel(t, 1.3, 0.7); },
  musicbox_front(t, r) { TEX.musicbox(t, r); px(t, ['  gg', '  g ', ' gg ', 'ggg ', ' g  '], { g: '#f2cc62' }, 6, 10); },
  musicbox_top(t, r) { TEX.musicbox(t, r); fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 3.8 ? [hex(d > 2.8 ? '#e2bc62' : (x + y) % 2 ? '#f0d890' : '#b98f3a')] : null; }); },
});
