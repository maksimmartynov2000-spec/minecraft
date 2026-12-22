// ===================== Текстуры версии 7 (свои, рисуются кодом) =====================
// Большие рисунки (картины, школьная доска, карта) — функция цвета для поля 48 × 32, разрезанная на шесть плиток: имя_0 … имя_5.
const big6 = (name, f) => { for (let k = 0; k < 6; k++) TEX[name + '_' + k] = (t, r) => fill(t, (x, y) => [f(x + 16 * (k % 3), y + 16 * (k > 2 ? 1 : 0), r)]); };
const flatT = (c, n) => (t, r) => { const C = hex(c); fill(t, () => [mulc(C, 1 - (n || 0.04) + r() * 2 * (n || 0.04))]); };
const woolish = (t, r, c) => { const C = hex(c); fill(t, (x, y) => [mulc(C, ((x + y) & 1 ? 0.95 : 1.02) + (r() - 0.5) * 0.06)]); };
function steelT(t, r, c) { const C = hex(c || '#b9c0c7'); fill(t, (x, y) => [mulc(C, 0.94 + 0.05 * Math.sin(y * 2.1) + r() * 0.05)]); bevel(t, 1.12, 0.78); for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) put(t, x, y, mulc(C, 0.62)); }
function trussT(t, c) {
  const C = hex(c); fill(t, () => [[0, 0, 0], 0]);
  for (let k = 0; k < 16; k++) for (const [x, y] of [[k, 0], [k, 15], [0, k], [15, k], [k, 1], [k, 14], [1, k], [14, k]]) put(t, x, y, mulc(C, x === 0 || y === 0 ? 1.15 : x === 15 || y === 15 ? 0.72 : 0.95));
  for (let k = 2; k < 14; k++) { put(t, k, k, mulc(C, 1.02)); put(t, k, 15 - k, mulc(C, 0.88)); if (k < 13) { put(t, k + 1, k, mulc(C, 0.8)); put(t, k + 1, 15 - k, mulc(C, 0.74)); } }
  for (const [x, y] of [[7, 7], [8, 7], [7, 8], [8, 8]]) put(t, x, y, mulc(C, 1.2));
}
function mirrorT(t, r, a, b) { const A = hex(a), B = hex(b); fill(t, (x, y) => [x === 0 || y === 0 ? mulc(A, 0.6) : mixc(A, B, clamp((x - y + 12) / 34 + ((x + y * 2) % 11 === 0 ? 0.18 : 0), 0, 1))]); }
// лампа: стекло в рамке; on — горит
function lampT(t, r, c, on) { const C = hex(c); fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5) / 10; return [on ? mixc([255, 255, 255], C, clamp(d * 1.5 - 0.1, 0, 1)) : mulc(C, 0.42 + 0.12 * (1 - d) + r() * 0.04)]; }); for (let k = 0; k < 16; k++) for (const [x, y] of [[k, 0], [k, 15], [0, k], [15, k]]) put(t, x, y, mulc(C, on ? 0.7 : 0.28)); if (!on) { put(t, 4, 4, mulc(C, 0.95)); put(t, 5, 4, mulc(C, 0.85)); put(t, 4, 5, mulc(C, 0.85)); } }
const CL_COL = ['#fff2d8', '#ff4a3d', '#ff9a2e', '#ffe14a', '#4fd35f', '#46b8ff', '#9a6bff', '#ff6fc0'];
const CL_NAME = ['белая', 'красная', 'оранжевая', 'жёлтая', 'зелёная', 'голубая', 'фиолетовая', 'розовая'];
CL_COL.forEach((c, k) => { TEX['cl_' + k + '_off'] = (t, r) => lampT(t, r, c, false); TEX['cl_' + k + '_on'] = (t, r) => lampT(t, r, c, true); });
const RADIO_COL = ['#ff5a4a', '#ffd23f', '#4fd35f', '#46a8ff'];
RADIO_COL.forEach((c, k) => { TEX['rad_' + k + '_on'] = flatT(c); TEX['rad_' + k + '_off'] = flatT('#' + hex(c).map((v) => Math.round(v * 0.42).toString(16).padStart(2, '0')).join('')); });
const RUG7 = { red: ['#a3292b', '#e8c27a', '#5e1518'], blue: ['#2f4f8f', '#d9c690', '#1b2d57'], green: ['#3c6f4a', '#e3d6a4', '#22452c'], beige: ['#d8c6a2', '#8c5a3c', '#a98d65'] };
for (const [k, [a, b, d]] of Object.entries(RUG7)) {
  TEX['rug_' + k] = (t, r) => { woolish(t, r, a); const B = hex(b), DD = hex(d); fill(t, (x, y) => { const p = Math.abs(x - 7.5) + Math.abs(y - 7.5); return p < 2 ? [B] : p > 4 && p < 6 ? [mulc(B, 0.92)] : p < 4 ? [DD] : p > 13 ? [DD] : null; }); };
  TEX['rug_' + k + '_b'] = (t, r) => { woolish(t, r, d); const B = hex(b); fill(t, (x, y) => ((x >> 1) + (y >> 1)) % 4 === 0 ? [B] : null); };
}
for (const [k, c, l, h] of [['w', '#eef0ee', '#c9cdca', '#9aa09c'], ['g', '#7f9b86', '#64806c', '#d9c08a']]) {
  TEX['kit_' + k] = (t, r) => { flatT(c, 0.02)(t, r); };
  TEX['kit_' + k + '_door'] = (t, r) => { flatT(c, 0.02)(t, r); const L = hex(l), Hc = hex(h); fill(t, (x, y) => (x === 0 || x === 15 || y === 0 || y === 15 || x === 7 || x === 8 ? [L] : ((x === 2 || x === 5 || x === 10 || x === 13) && y > 1 && y < 14) || ((y === 2 || y === 13) && ((x > 1 && x < 6) || (x > 9 && x < 14))) ? [mulc(L, 1.07)] : null)); for (const x of [6, 9]) for (let y = 5; y < 9; y++) put(t, x, y, Hc); };
  TEX['kit_' + k + '_draw'] = (t, r) => { flatT(c, 0.02)(t, r); const L = hex(l), Hc = hex(h); fill(t, (x, y) => (x === 0 || x === 15 || y === 0 || y === 5 || y === 10 || y === 15 ? [L] : null)); for (const y of [2, 7, 12]) for (let x = 5; x < 11; x++) put(t, x, y, Hc); };
}
// ---------- большие картины ----------
big6('art_mount', (x, y) => {
  const s = hex('#f3b48a'), s2 = hex('#7f9fd0'), m1 = 9 + 7 * Math.abs(Math.sin(x * 0.13 + 0.4)) + 2 * Math.sin(x * 0.7), m2 = 17 + 4 * Math.sin(x * 0.21 + 2) + Math.sin(x * 0.9);
  if (Math.hypot(x - 35, y - 7) < 3.6) return hex('#fff0c0');
  if (y > 26 + Math.sin(x * 0.5) * 1.2) return (x + y) % 3 ? hex('#3f6a3a') : hex('#4f8046');
  if (y > 23) return (y + (x >> 2)) % 2 ? hex('#5b8fc4') : hex('#7fb0dc');
  if (y > m2) return mixc(hex('#3f5a55'), hex('#56796a'), (x % 5) / 5);
  if (y > m1) return y < m1 + 3.2 ? hex('#ffffff') : mixc(hex('#6f7c9c'), hex('#566384'), clamp((y - m1) / 10, 0, 1));
  return mixc(s2, s, clamp(y / 16, 0, 1));
});
big6('art_sea', (x, y) => {
  if (y < 14) { const c = mixc(hex('#8cc4ea'), hex('#e8f3f8'), y / 14); return Math.hypot((x - 9) / 2.4, y - 5) < 2 || Math.hypot((x - 37) / 3, y - 8) < 1.7 ? hex('#ffffff') : x > 21 && x < 29 && y > 3 && x - 21 < (y - 3) * 1.1 && x > 21 ? hex('#fbf6ea') : x === 20 && y > 2 ? hex('#6b4a2f') : x < 20 && x > 14 && y > 5 && 20 - x < (y - 4) * 0.8 ? hex('#f0d9b0') : c; }
  if (y < 17 && x > 12 + (y - 14) && x < 31 - (y - 14)) return y === 14 ? hex('#b3382f') : hex('#8a5a34');
  if (y > 27 - (x > 34 ? 2 : 0)) return (x * 7 + y * 5) % 9 ? hex('#ecd9a6') : hex('#d9c188');
  return (Math.sin(x * 0.7 + y * 1.9) > 0.55) ? hex('#cfeaf5') : mixc(hex('#3f8fc4'), hex('#2a6ba0'), (y - 14) / 13);
});
big6('art_city', (x, y) => {
  const hs = [14, 9, 18, 6, 12, 4, 15, 8, 11, 17, 7, 13], b = Math.floor(x / 4), top = hs[b % 12];
  if (Math.hypot(x - 40, y - 5) < 2.6) return hex('#fff3cf');
  if (y > 27) return (Math.floor(x / 2) + y) % 3 ? mixc(hex('#1c2850'), hex('#2f3f73'), (y - 27) / 5) : hex('#f2c14e');
  if (y >= top) return x % 4 !== 0 && y % 3 === 1 && (b * 7 + y * 3 + x) % 4 < 2 ? hex('#ffd77a') : mulc(hex('#2b3560'), 0.75 + (b % 3) * 0.16);
  return (x * 13 + y * 29) % 53 === 0 ? hex('#ffffff') : mixc(hex('#141b3c'), hex('#5b3f7a'), y / 24);
});
big6('art_shapes', (x, y) => {
  if (Math.hypot(x - 13, y - 13) < 8) return Math.hypot(x - 13, y - 13) < 4 ? hex('#f7efe0') : hex('#d8432f');
  if (x > 22 && x < 36 && y > 4 && y < 17) return (x + y) % 4 ? hex('#2d5f9e') : hex('#4b83c6');
  if (y > 14 && y < 28 && x - 26 > (28 - y) * 0.7 && 44 - x > (28 - y) * 0.7) return hex('#f0b429');
  if (y > 25 && y < 28) return hex('#2b2b2b');
  if (Math.abs((x - 4) - (31 - y) * 1.1) < 1.1) return hex('#2b2b2b');
  if (x > 5 && x < 12 && y > 22 && y < 30) return hex('#4c9a6a');
  return hex('#f7efe0');
});
big6('chalk', (x, y, r) => {
  const W0 = hex('#e8efe8'), Y0 = hex('#f4dd7a'), G0 = mulc(hex('#2f5a45'), 0.95 + r() * 0.08);
  // «2 + 3 = 5», треугольник, парабола
  const F = ['###.....................###', '..#...#...###.......#...#..', '.#...###...##..####.....##.', '#.....#......#..........#.#', '###.......###..####.....##.'];
  const g = F[y - 4]; if (g && g[x - 3] === '#') return W0;
  const px1 = x - 36, py1 = 27 - y; if (px1 >= -8 && px1 <= 8 && Math.abs(py1 - px1 * px1 * 0.28) < 0.75 + Math.abs(px1) * 0.24 && py1 >= 0 && py1 < 17) return Y0;
  if ((y === 27 && x > 26 && x < 46) || (x === 36 && y > 8 && y < 30)) return W0;
  if (y > 14 && y < 27 && ((x === 5) || (y === 26 && x > 4 && x < 21) || Math.abs((x - 5) - (y - 15) * 1.35) < 0.75)) return W0;
  if (y > 22 && y < 27 && x > 4 && x < 9 && (y === 23 || x === 8)) return Y0;
  return G0;
});
big6('map', (x, y) => {
  const L = [[9, 9, 7, 5], [6, 6, 4, 2.4], [13, 20, 3.4, 6.5], [15, 5, 3, 2], [25, 8, 4, 3], [25, 17, 4.6, 6], [34, 9, 10, 5], [31, 13, 3, 3], [39, 23, 4, 2.6], [37, 16, 2.4, 1.4]];
  let q = -1; L.forEach(([a, b, c, d], k) => { if (((x - a) / c) ** 2 + ((y - b) / d) ** 2 + 0.24 * Math.sin(x * 1.9 + y * 2.3) < 1) q = k; });
  if (q >= 0) return hex(['#d9a15a', '#e7d08a', '#8fbf6a', '#f0f0f0', '#c98a8a', '#e2bd62', '#9fc58a', '#d8a878', '#e0a070', '#b7cf7a'][q]);
  if (y > 29) return hex('#eef4f6');
  return x % 12 === 0 || y % 8 === 0 ? hex('#7fb4d6') : hex('#8fc3e2');
});
Object.assign(TEX, {
  truss(t) { trussT(t, '#7a828c'); },
  truss_red(t) { trussT(t, '#b5402f'); },
  glass_blue(t, r) { mirrorT(t, r, '#3f7fb5', '#a9d6f2'); },
  glass_dark(t, r) { mirrorT(t, r, '#2d3a49', '#7f95ab'); },
  windows(t, r) { flatT('#d3d0c8')(t, r); fill(t, (x, y) => { const X = x % 8, Y = y % 8; return X > 1 && X < 7 && Y > 0 && Y < 7 ? [X === 4 ? hex('#e8e6e0') : mixc(hex('#3f6f9a'), hex('#a8d0ea'), (X + 7 - Y) / 13)] : null; }); },
  steel(t, r) { steelT(t, r); },
  roof_gold(t, r) { roofT(t, r, '#e0b33a', '#f7d873', '#a87a1c'); },
  carved(t, r) {
    TEX.sandstone_top(t, r);
    px(t, ['dddddddddddddddd', 'llllllllllllllll', '                ', '  dddd    dddd  ', ' dl  ld  dl  ld ', ' d dd d  d dd d ', ' d d  d  d d  d ', ' d dddd  d dddd ', ' dl      dl     ', '  dddddd  dddddd', '                ', 'dddddddddddddddd', 'llllllllllllllll', ' d  d  d  d  d  ', ' d  d  d  d  d  ', 'dddddddddddddddd'], { d: '#a8905a', l: '#f0e2b4' });
  },
  road_line(t, r) { TEX.road(t, r); fill(t, (x, y) => ((x === 7 || x === 8) && y > 2 && y < 13 ? [mulc(hex('#f2f0e6'), 0.93 + r() * 0.07)] : null)); },
  road_line_x(t, r) { TEX.road(t, r); fill(t, (x, y) => ((y === 7 || y === 8) && x > 2 && x < 13 ? [mulc(hex('#f2f0e6'), 0.93 + r() * 0.07)] : null)); },
  zebra_x(t, r) { TEX.road(t, r); fill(t, (x, y) => (y % 8 < 4 ? [mulc(hex('#f2f0e6'), 0.92 + r() * 0.08)] : null)); },
  zebra(t, r) { TEX.road(t, r); fill(t, (x, y) => (x % 8 < 4 ? [mulc(hex('#f2f0e6'), 0.92 + r() * 0.08)] : null)); },
  motion_off(t, r) { flatT('#e9ecee', 0.02)(t, r); bevel(t, 1.04, 0.8); fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 5 ? [mixc(hex('#30363d'), hex('#6a7682'), clamp((9 - x - y + 6) / 14, 0, 1))] : null; }); },
  motion_on(t, r) { flatT('#e9ecee', 0.02)(t, r); bevel(t, 1.04, 0.8); fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 5 ? [mixc(hex('#fff0c0'), hex('#ff5a3a'), clamp(d / 5, 0, 1))] : null; }); },
  radio(t, r) { steelT(t, r, '#5d6670'); },
  codelock(t, r) { flatT('#444c55', 0.03)(t, r); bevel(t, 1.3, 0.7); fill(t, (x, y) => (y > 1 && y < 5 && x > 2 && x < 13 ? [hex('#7fd0a0')] : null)); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { put(t, 3 + i * 4, 6 + j * 3, hex('#eef2f4')); put(t, 4 + i * 4, 6 + j * 3, hex('#eef2f4')); put(t, 3 + i * 4, 7 + j * 3, hex('#c4ccd2')); put(t, 4 + i * 4, 7 + j * 3, hex('#c4ccd2')); } },
  codelock_on(t, r) { TEX.codelock(t, r); fill(t, (x, y) => (y > 1 && y < 5 && x > 2 && x < 13 ? [hex('#6bff7a')] : null)); },
  doorbell(t, r) { flatT('#e8dcc0', 0.03)(t, r); bevel(t, 1.06, 0.75); fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 2.6 ? [hex('#f2c14e')] : d < 4.2 ? [hex('#8c6a34')] : null; }); },
  doorbell_on(t, r) { TEX.doorbell(t, r); fill(t, (x, y) => (Math.hypot(x - 7.5, y - 7.5) < 2.6 ? [hex('#fffbe0')] : null)); },
  bridge(t, r) { TEX.planks_oak(t, r); const I = hex('#4a4f56'); fill(t, (x, y) => (x === 0 || x === 15 ? [mulc(I, 0.9 + r() * 0.2)] : null)); for (const y of [2, 7, 12]) for (const x of [1, 14]) put(t, x, y, hex('#c9ced4')); },
  piston_side(t, r) { TEX.cobble(t, r); fill(t, (x, y) => (y < 4 ? [mulc(hex('#c59a5c'), (y === 3 ? 0.7 : 0.94) + r() * 0.08)] : y === 4 ? [hex('#3c3f44')] : null)); },
  piston_top(t, r) { TEX.planks_oak(t, r); bevel(t, 1.1, 0.72); fill(t, (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d < 2 ? [hex('#7ec46a')] : d < 3.6 ? [hex('#54803f')] : null; }); },
  esc_step(t, r) { fill(t, (x, y) => [x === 0 || x === 15 ? hex('#f0c22e') : y < 2 ? hex('#f0c22e') : mulc(hex('#8a929b'), (x & 1 ? 0.72 : 1.05) + r() * 0.04)]); },
  esc_side(t, r) { flatT('#cfd6dc', 0.02)(t, r); fill(t, (x, y) => (y < 2 ? [hex('#23262b')] : y === 2 ? [hex('#9aa3ab')] : null)); },
  kit_oven(t, r) { flatT('#3a4046', 0.03)(t, r); fill(t, (x, y) => (y < 4 ? [y === 1 && x % 4 === 2 ? hex('#e8edf0') : hex('#c4cbd1')] : y === 5 && x > 2 && x < 13 ? [hex('#dfe5e9')] : x > 2 && x < 13 && y > 6 && y < 14 ? [mixc(hex('#14171a'), hex('#5a4632'), (y - 7) / 9)] : null)); },
  photo_empty(t, r) { flatT('#ece6d8', 0.02)(t, r); px(t, ['                ', '                ', '     kkkk       ', '  kkkkkkkkkkkk  ', '  k          k  ', '  k   bbbb   k  ', '  k  b    b  k  ', '  k  b bb b  k  ', '  k  b    b  k  ', '  k   bbbb   k  ', '  k          k  ', '  kkkkkkkkkkkk  '], { k: '#a89c84', b: '#a89c84'}, 0, 2); },
  coffee_front(t, r) { steelT(t, r, '#c4cbd1'); fill(t, (x, y) => (x > 3 && x < 12 && y > 3 && y < 12 ? [hex('#2c3036')] : null)); },
  coffee_panel(t, r) { steelT(t, r, '#c4cbd1'); for (const [x, c] of [[4, '#e0483c'], [7, '#4fd35f'], [10, '#f2c14e']]) { put(t, x, 6, hex(c)); put(t, x + 1, 6, hex(c)); put(t, x, 7, hex(c)); put(t, x + 1, 7, hex(c)); } },
  showglass(t) { fill(t, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? [hex('#dbe6ec')] : (x + y) % 13 === 3 ? [hex('#ffffff')] : [[0, 0, 0], 0])); },
  chalk_menu(t, r) { flatT('#2f3a36', 0.05)(t, r); px(t, ['   yyyyyyyyy    ', '                ', '  www ww    pp  ', '                ', '  ww www    pp  ', '                ', '  wwww w    pp  ', '                ', '    bb          ', '   b  bb        ', '   b  b b  yyy  ', '   b  bb        ', '    bb          '], { y: '#f4dd7a', w: '#e8efe8', p: '#f0a0b0', b: '#a8d8f0' }, 0, 1); },
  croissant(t, r) { fill(t, (x) => [mulc(hex('#d99a45'), (x % 4 === 0 ? 0.78 : 1.02) + r() * 0.08)]); },
  pizza(t, r) { fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return [d > 6.6 ? hex('#d9a35a') : mulc(hex('#f2c04a'), 0.94 + r() * 0.1)]; }); for (const [x, y] of [[4, 5], [9, 4], [6, 9], [11, 8], [8, 12], [4, 11]]) { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(t, x + a, y + b, hex('#c73a2c')); } for (const [x, y] of [[7, 6], [10, 11], [3, 8], [12, 5]]) put(t, x, y, hex('#4c8a3a')); },
  goods_1(t, r) { const C = ['#d8432f', '#f0b429', '#3f7fc4', '#4c9a4a', '#e8edf0', '#a34fa0', '#e07a2e']; fill(t, (x, y) => { const k = Math.floor(x / 3), yy = y % 8; return [x % 3 === 2 || yy === 0 ? hex('#3a332c') : yy === 3 || yy === 4 ? hex('#fbf6ea') : mulc(hex(C[(k * 3 + (y >> 3) * 2) % 7]), 0.95 + r() * 0.08)]; }); },
  goods_2(t, r) { const C = ['#4c9a4a', '#d8432f', '#f0b429', '#8a5a34', '#46a8c4']; fill(t, (x, y) => { const k = Math.floor(x / 4), X = x % 4, yy = y % 8; return [X === 3 ? hex('#3a332c') : yy < 2 ? (X === 1 ? hex('#d9dfe3') : hex('#3a332c')) : yy === 5 ? hex('#fbf6ea') : mulc(hex(C[(k * 2 + (y >> 3)) % 5]), 0.95 + r() * 0.08)]; }); },
  oranges(t, r) { const v = voronoi(r, 9); fill(t, (x, y) => { const c = v(x, y); return [c.d2 - c.d1 < 0.8 ? hex('#a8560f') : mulc(hex('#f0902a'), 0.85 + 0.2 * clamp(1 - c.d1 / 4, 0, 1))]; }); },
  freezer_front(t, r) { flatT('#e8edf0', 0.02)(t, r); fill(t, (x, y) => (x === 7 || x === 8 || x === 0 || x === 15 || y === 0 || y === 15 ? [hex('#c4cbd1')] : y % 5 === 0 ? [hex('#f4f8fa')] : [y % 5 > 1 && (x + (y > 5 ? 1 : 0)) % 4 < 3 ? hex(['#5aa8d8', '#e0483c', '#f2c14e', '#f0f4f6', '#8fce7a'][(Math.floor(x / 4) + Math.floor(y / 5) * 2) % 5]) : hex('#9fc4d8')])); },
  atm_front(t, r) { flatT('#2f8f5a', 0.03)(t, r); px(t, ['  kkkkkkkkkkkk  ', '  k wwwwwwww k  ', '  kkkkkkkkkkkk  ', '                ', '   g g g  sss   ', '   g g g        ', '   g g g  sss   '], { k: '#22262b', w: '#e8edf0', g: '#dfe5e9', s: '#9fe0b8' }, 0, 2); },
  atm_top(t, r) { flatT('#2f8f5a', 0.03)(t, r); fill(t, (x, y) => (x > 1 && x < 14 && y > 4 && y < 14 ? [y < 6 || x < 3 || x > 12 || y > 12 ? hex('#22262b') : (x + y) % 5 === 0 ? hex('#bff0ff') : hex('#4f9fd0')] : null)); },
  sale(t, r) { flatT('#d8352a', 0.03)(t, r); bevel(t, 1.2, 0.75); px(t, ['ww   w', 'ww  w ', '   w  ', '  w   ', ' w  ww', 'w   ww'], { w: '#ffffff' }, 5, 5); for (let x = 3; x < 13; x++) { put(t, x, 2, hex('#ffe14a')); put(t, x, 13, hex('#ffe14a')); } },
  paper(t, r) { flatT('#fbf8ee', 0.01)(t, r); fill(t, (x, y) => (y % 3 === 1 && x > 1 && x < 14 ? [hex('#9fb4cf')] : null)); },
  locker(t, r) { steelT(t, r, '#6f93b8'); fill(t, (x, y) => (x === 7 || x === 8 ? [hex('#48627d')] : (y === 3 || y === 5) && (x % 8 > 1 && x % 8 < 6) ? [hex('#48627d')] : y > 7 && y < 10 && (x === 6 || x === 14) ? [hex('#e8edf0')] : null)); },
  whiteboard(t, r) { flatT('#f7f9fa', 0.01)(t, r); px(t, ['  r             ', '  rr  bbbb      ', '  r r           ', '  rrrr bbb      ', '                ', '  g   g   g     ', '   g g g g      ', '    g   g       '], { r: '#e0483c', b: '#3f7fc4', g: '#4c9a4a' }, 0, 3); },
  treadbelt(t, r) { fill(t, (x, y) => [mulc(hex('#2c3036'), (y % 4 === 0 ? 1.5 : 1) * (0.9 + r() * 0.15))]); },
  hoopboard(t, r) { flatT('#f7f9fa', 0.01)(t, r); fill(t, (x, y) => (x === 0 || x === 15 || y === 0 || y === 15 ? [hex('#2c3036')] : ((x === 4 || x === 11) && y > 5 && y < 13) || ((y === 6 || y === 12) && x > 3 && x < 12) ? [hex('#e0483c')] : null)); },
  hoopnet(t) { fill(t, (x, y) => (((x + y) % 4 === 0 || (x - y + 32) % 4 === 0) && x > (y >> 2) && x < 15 - (y >> 2) ? [hex('#f4f6f7')] : [[0, 0, 0], 0])); },
  gymmat(t, r) { woolish(t, r, '#3f6fb5'); fill(t, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? [hex('#2b4f86')] : null)); },
  basketball(t, r) { flatT('#e07a2e', 0.05)(t, r); fill(t, (x, y) => (x === 8 || y === 8 || Math.abs(Math.hypot(x - 0, y - 8) - 5) < 0.6 || Math.abs(Math.hypot(x - 16, y - 8) - 5) < 0.6 ? [hex('#3a2412')] : null)); },
  wallbars(t, r) { const P = hex('#c99a5c'); fill(t, (x, y) => (x < 2 || x > 13 ? [mulc(P, 0.85 + r() * 0.12)] : y % 4 < 2 ? [mulc(P, (y % 4 ? 0.86 : 1.08) + r() * 0.05)] : [[0, 0, 0], 0])); },
  workbench(t, r) { TEX.planks_oak(t, r); px(t, ['   ggggg        ', '                ', ' ssssssssss  k  ', ' s           k  ', '             k  ', '    kk     kkkkk', '   kkkk         '], { g: '#7a8088', s: '#c4cbd1', k: '#4a3422' }, 0, 3); },
  toolboard(t, r) { flatT('#c9a56a', 0.05)(t, r); bevel(t, 1.1, 0.7); fill(t, (x, y) => (x % 3 === 1 && y % 3 === 1 ? [hex('#a07c46')] : null)); px(t, ['  sss    rr     ', '   w     rr  b  ', '   w      s  b  ', '   w      s bbb ', '   w     s  bbb ', '                ', ' ssssssss    y  ', ' ssssssw     y  ', '        ww  yyy ', '           sssss'], { s: '#7a8088', w: '#7a4a24', r: '#d8432f', b: '#3f7fc4', y: '#f0b429' }, 0, 3); },
  tire(t, r) { fill(t, (x, y) => [mulc(hex('#2a2c30'), ((x + (y > 7 ? 2 : 0)) % 4 === 0 ? 0.65 : 1.1) + r() * 0.06)]); },
  tire_top(t, r) { fill(t, (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return [d < 3.4 ? hex('#101114') : d < 4.4 ? hex('#8a929b') : mulc(hex('#2f3237'), 0.95 + r() * 0.12)]; }); },
  gears(t) { fill(t, () => [[0, 0, 0], 0]); const g = (cx, cy, R0, n, c) => { const C = hex(c); fill(t, (x, y) => { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (d < R0 * 0.3) return null; return d < R0 - 1 || (d < R0 + 0.5 && Math.cos(a * n) > 0.1) ? [mulc(C, 1.15 - d / R0 * 0.35)] : null; }); }; g(5.5, 6, 5, 8, '#b9853a'); g(11.5, 11.5, 3.9, 7, '#8a929b'); g(12.4, 3.6, 2.7, 6, '#8a929b'); },
  bunting(t) { fill(t, () => [[0, 0, 0], 0]); const C = ['#e0483c', '#f2c14e', '#46a8ff', '#4fd35f']; for (let x = 0; x < 16; x++) put(t, x, 2 + (x % 8 === 3 || x % 8 === 4 ? 1 : 0), hex('#f4efe0')); for (let k = 0; k < 4; k++) for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) if (x >= y / 3 && x < 4 - y / 3) put(t, k * 4 + x, 3 + y, hex(C[k])); },
  confetti(t, r) { fill(t, () => [[0, 0, 0], 0]); const C = ['#e0483c', '#f2c14e', '#46a8ff', '#4fd35f', '#ff6fc0', '#9a6bff']; for (let k = 0; k < 34; k++) { const x = Math.floor(r() * 16), y = Math.floor(r() * 16), c = hex(C[k % 6]); put(t, x, y, c); if (r() < 0.4) put(t, x + 1, y, c); } },
  pinata(t, r) { const C = ['#ff6fc0', '#f2c14e', '#46b8ff', '#4fd35f']; fill(t, (x, y) => [mulc(hex(C[(y >> 2) % 4]), (y % 4 === 3 || (x + (y >> 2)) % 3 === 0 ? 0.84 : 1.02) + r() * 0.06)]); },
  web(t) { fill(t, () => [[0, 0, 0], 0]); const w0 = hex('#eef2f4'); for (let k = 0; k < 16; k++) { put(t, k, k, w0); put(t, 15 - k, k, w0); put(t, 7, k, w0); put(t, k, 7, w0); } for (const R0 of [3, 6]) for (let k = -R0; k <= R0; k++) for (const [x, y] of [[7 + k, 7 - R0 + Math.round(Math.abs(Math.abs(k) - R0 / 2) * -0.3 + 0.6)], [7 + k, 7 + R0], [7 - R0, 7 + k], [7 + R0, 7 + k]]) if (x >= 0 && y >= 0 && x < 16 && y < 16) put(t, x, y, mulc(w0, 0.92)); },
  ghost_face(t, r) { woolish(t, r, '#f4f6f8'); px(t, ['  kk    kk  ', '  kk    kk  ', '  kk    kk  ', '            ', ' p   kk   p ', '    kkkk    ', '     kk     '], { k: '#23262b', p: '#f3b8c4' }, 2, 4); },
  bone(t, r) { flatT('#ece7d6', 0.05)(t, r); },
  skull(t, r) { flatT('#ece7d6', 0.04)(t, r); px(t, ['  kkk  kkk  ', '  kkk  kkk  ', '  kkk  kkk  ', '     kk     ', '     kk     ', '            ', '  k k k k k ', '  kkkkkkkkk ', '  k k k k k '], { k: '#2a2622' }, 2, 4); },
  grave(t, r) { TEX.stone(t, r); px(t, ['    kkkkkkkk    ', '                ', '     kk  kk     ', '     k k k k    ', '     kk  kk     ', '     k k k      ', '                ', '   kkkkkkkkkk   '], { k: '#4a4c50' }, 0, 3); },
  potion(t, r) { const v = voronoi(r, 8); fill(t, (x, y) => { const c = v(x, y); return [c.d1 < 1.2 ? hex('#e6ff9a') : mulc(hex('#7fdc3a'), 0.85 + 0.2 * r())]; }); },
  bats(t) { fill(t, () => [[0, 0, 0], 0]); const B = ['k     k', 'kk k kk', 'kkkkkkk', ' k kkk ', '    k  ']; px(t, B.map((s) => s.replace(/ /g, '.')), { k: '#26222e' }, 0, 2); px(t, B.map((s) => s.replace(/ /g, '.')), { k: '#332c3f' }, 9, 0); px(t, B.map((s) => s.replace(/ /g, '.')), { k: '#26222e' }, 6, 9); },
  // ---------- аттракционы и канатка ----------
  tent_red(t, r) { fill(t, (x) => [mulc(hex((x >> 2) & 1 ? '#f6f1e4' : '#d8352a'), 0.95 + r() * 0.07)]); },
  tent_blue(t, r) { fill(t, (x) => [mulc(hex((x >> 2) & 1 ? '#f6f1e4' : '#2f7fc8'), 0.95 + r() * 0.07)]); },
  ride_trim(t) { fill(t, (x, y) => [y < 3 || y > 12 ? hex('#e6b93c') : Math.hypot((x % 8) - 3.5, y - 7.5) < 2.4 ? hex('#fff3c0') : hex('#b3282c')]); },
  ride_trim_on(t) { fill(t, (x, y) => [y < 3 || y > 12 ? hex('#ffd85a') : Math.hypot((x % 8) - 3.5, y - 7.5) < 2.4 ? hex('#ffffff') : hex('#e8443a')]); },
  ride_floor(t, r) { fill(t, (x, y) => [mulc(hex((x + y) % 16 < 8 ? '#c98a4a' : '#e0ac68'), 0.95 + r() * 0.07)]); },
  horse(t, r) { flatT('#f6f3ea', 0.03)(t, r); },
  horse_face(t, r) { flatT('#f6f3ea', 0.03)(t, r); px(t, ['k      k', '        ', '        ', '        ', '  pppp  ', '  p  p  '], { k: '#23262b', p: '#e8b8b0' }, 4, 4); },
  bulb_on(t) { fill(t, (x, y) => [Math.hypot(x - 7.5, y - 7.5) < 5 ? hex('#ffffff') : hex('#ffe68a')]); },
  bulb_off(t) { fill(t, () => [hex('#b8a878')]); },
});
