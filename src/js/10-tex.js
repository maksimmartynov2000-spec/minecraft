// ===================== Текстуры: рисуются кодом при запуске (16×16, свои) =====================
// Каждый рисунок — функция (t, r): t — плитка 16×16 RGBA, r — случайные числа по зерну (рисунок всегда одинаковый).
// Все плитки складываются в одну картинку-атлас 256×128 (16 плиток в ряд). TILE[имя] — номер плитки.
const TS = 16, ATLAS_W = 256, ATLAS_H = 128, ATLAS_COLS = 16;
const TILE = {};
const TILE_LIST = [];

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function put(t, x, y, c, a) {
  const i = (((y & 15) << 4) + (x & 15)) << 2;
  t[i] = c[0]; t[i + 1] = c[1]; t[i + 2] = c[2]; t[i + 3] = a === undefined ? 255 : a;
}
const getc = (t, x, y) => { const i = (((y & 15) << 4) + (x & 15)) << 2; return [t[i], t[i + 1], t[i + 2]]; };
// бесшовный шум: сетка period×period случайных значений, гладкая интерполяция
function vnoise(r, period) {
  const g = [];
  for (let i = 0; i < period * period; i++) g.push(r());
  const at = (i, j) => g[((j % period + period) % period) * period + ((i % period + period) % period)];
  return (x, y) => {
    const fx = (x / TS) * period, fy = (y / TS) * period;
    const i = Math.floor(fx), j = Math.floor(fy), u = smooth(fx - i), v = smooth(fy - j);
    return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v);
  };
}
// клетки Вороного с переносом через край (булыжник, гравий, светильник)
function voronoi(r, n) {
  const pts = [];
  for (let i = 0; i < n; i++) pts.push({ x: r() * TS, y: r() * TS, k: r() });
  return (x, y) => {
    let d1 = 1e9, d2 = 1e9, best = null;
    for (const p of pts) {
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const dx = x + 0.5 - (p.x + ox * TS), dy = y + 0.5 - (p.y + oy * TS);
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < d1) { d2 = d1; d1 = d; best = { p, dx, dy }; } else if (d < d2) d2 = d;
      }
    }
    return { d1, d2, p: best.p, dx: best.dx, dy: best.dy };
  };
}
const pick3 = (v, a, b, c) => (v < 0.33 ? a : v < 0.7 ? b : c);
const fill = (t, f) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const c = f(x, y); if (c) put(t, x, y, c[0], c[1]); } };

const TEX = {
  bedrock(t, r) { const n = vnoise(r, 4); fill(t, (x, y) => [mulc(hex('#4a4a4a'), 0.45 + 0.6 * n(x, y) * (0.6 + r() * 0.5))]); },
  grass_top(t, r) {
    const n = vnoise(r, 4), G0 = hex('#4c8a2a'), G1 = hex('#5f9e35'), G2 = hex('#73b142'), G3 = hex('#8cc95a');
    fill(t, (x, y) => [r() < 0.05 ? G3 : pick3(clamp(n(x, y) * 0.55 + r() * 0.5, 0, 1), G0, G1, G2)]);
  },
  dirt(t, r) {
    const n = vnoise(r, 4), D0 = hex('#6b4a2f'), D1 = hex('#7c573a'), D2 = hex('#8e6744'), DK = hex('#523822'), LT = hex('#a08063');
    fill(t, (x, y) => { const q = r(); return [q < 0.07 ? DK : q < 0.1 ? LT : pick3(clamp(n(x, y) * 0.5 + r() * 0.5, 0, 1), D0, D1, D2)]; });
  },
  grass_side(t, r) {
    TEX.dirt(t, r);
    const G = [hex('#4c8a2a'), hex('#5f9e35'), hex('#73b142')];
    for (let x = 0; x < TS; x++) {
      const d = 2 + (r() < 0.55 ? 1 : 0) + (r() < 0.3 ? 1 : 0);
      for (let y = 0; y < d; y++) put(t, x, y, G[Math.floor(r() * 3)]);
      if (r() < 0.5) put(t, x, d, mixc(G[0], getc(t, x, d), 0.5));
    }
  },
  stone(t, r) {
    const n1 = vnoise(r, 4), n2 = vnoise(r, 8), A = hex('#6e6e6e'), B = hex('#9c9c9c');
    fill(t, (x, y) => [mixc(A, B, clamp(0.25 + 0.4 * n1(x, y) + 0.25 * n2(x, y) + (r() - 0.5) * 0.25, 0, 1))]);
    for (let k = 0; k < 4; k++) {
      let x = Math.floor(r() * TS), y = Math.floor(r() * TS);
      const len = 2 + Math.floor(r() * 4), dx = r() < 0.5 ? 1 : -1;
      for (let i = 0; i < len; i++) { put(t, x, y, mulc(getc(t, x, y), 0.72)); x += r() < 0.6 ? dx : 0; y += 1; }
    }
  },
  cobble(t, r) {
    const v = voronoi(r, 9), base = hex('#8a8a8a'), M = hex('#4e4e4e');
    fill(t, (x, y) => {
      const c = v(x, y);
      if (c.d2 - c.d1 < 1.15) return [mulc(M, 0.9 + r() * 0.2)];
      const k = (0.72 + c.p.k * 0.38) * (1 - c.dy * 0.035 - c.dx * 0.01) * (0.93 + r() * 0.14);
      return [mulc(base, k)];
    });
  },
  sand(t, r) {
    const n = vnoise(r, 4), A = hex('#d1c38f'), B = hex('#dccf9e'), C = hex('#e7dcb0'), S = hex('#bfae78');
    fill(t, (x, y) => [r() < 0.08 ? S : pick3(clamp(n(x, y) * 0.4 + r() * 0.6, 0, 1), A, B, C)]);
  },
  gravel(t, r) {
    const v = voronoi(r, 16), P = ['#8a8580', '#6f6a66', '#a0978e', '#7d746a', '#5c5753', '#948c85'].map(hex), M = hex('#46423f');
    fill(t, (x, y) => { const c = v(x, y); return [c.d2 - c.d1 < 0.8 ? M : mulc(P[Math.floor(c.p.k * P.length)], (1 - c.dy * 0.05) * (0.92 + r() * 0.14))]; });
  },
  clay(t, r) {
    const n = vnoise(r, 4), A = hex('#a0a6b6');
    fill(t, (x, y) => [mulc(A, 0.92 + 0.05 * Math.sin(y * 1.2 + n(x, y) * 4) + (r() - 0.5) * 0.06)]);
  },
  snow(t, r) {
    const A = hex('#eef4f8'), B = hex('#dfe9f1'), C = hex('#ffffff');
    fill(t, () => [pick3(r(), B, A, C)]);
  },
  ice(t, r) {
    const n = vnoise(r, 4), A = hex('#8fbaf0'), W = hex('#d8eaff');
    fill(t, (x, y) => { const s = (x + y + Math.floor(n(x, y) * 3)) % 9; return [s === 0 ? W : s === 1 ? mixc(A, W, 0.5) : mulc(A, 0.93 + r() * 0.12)]; });
  },
  log_oak(t, r) {
    const n = vnoise(r, 8), A = hex('#5e4528'), DK = hex('#3c2b18'), LT = hex('#75583a');
    const groove = []; for (let x = 0; x < TS; x++) groove.push(r());
    fill(t, (x, y) => {
      const g = groove[x], m = n(x, y);
      if (g < 0.28 && m > 0.35) return [mulc(DK, 0.9 + r() * 0.2)];
      return [mixc(A, LT, clamp(g * 0.6 + m * 0.4 + (r() - 0.5) * 0.2, 0, 1))];
    });
  },
  log_oak_top(t, r) {
    const n = vnoise(r, 4), R1 = hex('#b08a55'), R2 = hex('#977040'), BK = hex('#5e4528');
    fill(t, (x, y) => {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (x === 0 || y === 0 || x === 15 || y === 15) return [mulc(BK, 0.85 + r() * 0.3)];
      return [mulc(Math.floor(d * 0.95 + n(x, y) * 0.8) % 2 ? R2 : R1, 0.94 + r() * 0.1)];
    });
  },
  log_birch(t, r) {
    const n = vnoise(r, 4), W = hex('#dcdad2'), G = hex('#b9b6ad'), K = hex('#2e2b28');
    fill(t, (x, y) => [mixc(W, G, clamp(n(x, y) * 0.5 + r() * 0.3 - 0.1, 0, 1))]);
    for (let k = 0; k < 7; k++) {
      const y = Math.floor(r() * TS), x0 = Math.floor(r() * TS), len = 2 + Math.floor(r() * 4);
      for (let i = 0; i < len; i++) put(t, x0 + i, y, i === 0 || i === len - 1 ? hex('#5d5a54') : K);
      if (r() < 0.4) put(t, x0 + 1, y + 1, hex('#5d5a54'));
    }
  },
  log_birch_top(t, r) {
    const A = hex('#d8c79c'), B = hex('#c4b183'), W = hex('#e4e2da');
    fill(t, (x, y) => {
      if (x === 0 || y === 0 || x === 15 || y === 15) return [mulc(W, 0.9 + r() * 0.15)];
      return [mulc(Math.floor(Math.hypot(x - 7.5, y - 7.5)) % 2 ? B : A, 0.95 + r() * 0.08)];
    });
  },
  leaves_oak(t, r) { leaves(t, r, ['#2f6420', '#3e7a25', '#4d8c2e', '#5c9b38']); },
  leaves_birch(t, r) { leaves(t, r, ['#557f2c', '#679838', '#78a945', '#89b955']); },
  water(t, r) {
    const A = hex('#2b5cc0'), B = hex('#3a6fd6'), H = hex('#7aa8f2');
    fill(t, (x, y) => { const yy = (y + Math.round(Math.sin(x * 0.8) * 1.4) + 16) % 6; return [yy === 0 ? H : yy === 1 ? B : mulc(A, 0.95 + r() * 0.1)]; });
  },
  tallgrass(t, r) {
    const A = hex('#3f7a24'), B = hex('#7cbb4a');
    for (let k = 0; k < 8; k++) {
      let x = 1 + Math.floor(r() * 14);
      const h = 6 + Math.floor(r() * 9), lean = r() < 0.5 ? -1 : 1;
      for (let i = 0; i < h; i++) {
        if (i > 3 && r() < 0.25) x += lean;
        put(t, x, 15 - i, mixc(A, B, i / h));
      }
    }
  },
  flower_red(t, r) { flower(t, r, '#d0271f', '#951a14', '#f3c13a'); },
  flower_yellow(t, r) { flower(t, r, '#f6d43c', '#c9a21a', '#c46a16'); },
  planks_oak(t, r) { planks(t, r, '#a8834f', '#7a5c35'); },
  planks_birch(t, r) { planks(t, r, '#cdb884', '#9e8a5c'); },
  planks_dark(t, r) { planks(t, r, '#5c3f25', '#392614'); },
  bricks(t, r) {
    const P = ['#9b3f2d', '#a84a34', '#8f3a28', '#b0533b'].map(hex), M = hex('#b2aba1');
    const col = {};
    fill(t, (x, y) => {
      const row = y >> 2, off = row & 1 ? 4 : 0;
      if ((y & 3) === 3 || (x + off) % 8 === 0) return [mulc(M, 0.9 + r() * 0.15)];
      const key = row + ':' + Math.floor((x + off) / 8);
      if (!col[key]) col[key] = P[Math.floor(r() * P.length)];
      return [mulc(col[key], 0.9 + r() * 0.16)];
    });
  },
  stonebricks(t, r) {
    const n = vnoise(r, 8), A = hex('#868686'), M = hex('#575757');
    fill(t, (x, y) => {
      const row = y >> 3, off = row & 1 ? 8 : 0, ly = y & 7, lx = (x + off) & 15;
      if (ly === 7 || lx === 0) return [mulc(M, 0.9 + r() * 0.15)];
      const k = ly === 0 || lx === 1 ? 1.12 : ly === 6 || lx === 15 ? 0.86 : 1;
      return [mulc(A, k * (0.9 + n(x, y) * 0.15 + r() * 0.06))];
    });
  },
  smoothstone(t, r) {
    const A = hex('#a9a9a9'), E = hex('#8a8a8a');
    fill(t, (x, y) => [x === 0 || y === 0 || x === 15 || y === 15 ? E : mulc(A, 0.96 + r() * 0.07)]);
  },
  sandstone(t, r) {
    const n = vnoise(r, 8), A = hex('#dacb94'), TOP = hex('#e6daa8'), BOT = hex('#c6b47c');
    fill(t, (x, y) => {
      if (y < 3) return [mulc(TOP, 0.96 + r() * 0.07)];
      if (y > 12) return [mulc(BOT, 0.95 + r() * 0.08)];
      return [mulc(A, 0.93 + 0.06 * Math.sin(y * 2.1 + n(x, y) * 2) + r() * 0.05)];
    });
  },
  sandstone_top(t, r) {
    const A = hex('#e0d39f'), E = hex('#cdbd87');
    fill(t, (x, y) => [x === 0 || y === 0 || x === 15 || y === 15 ? E : r() < 0.07 ? hex('#cfc08a') : mulc(A, 0.97 + r() * 0.06)]);
  },
  glass(t) {
    const F = hex('#cfe2ea'), C = hex('#f2fbff'), S = hex('#ffffff');
    fill(t, (x, y) => {
      const edge = x === 0 || y === 0 || x === 15 || y === 15;
      if (edge) return [(x === 0 || x === 15) && (y === 0 || y === 15) ? C : F, 255];
      const d = x + y;
      if ((d === 6 || d === 7) && x >= 2 && x <= 6) return [S, 255];
      if (d === 10 && x >= 4 && x <= 7) return [S, 255];
      return [hex('#e8f4ff'), 36]; // почти прозрачное: днём не рисуется, ночью со светом за ним — светится (окна)
    });
  },
  bookshelf(t, r) {
    planks(t, r, '#a8834f', '#7a5c35');
    const B = ['#8f2a1f', '#2c5a8f', '#3d7a3a', '#c49a2a', '#6a3a8a', '#a85a20', '#2f2f4f', '#7a2a4a'].map(hex), BK = hex('#2a1d10');
    for (const [y0, y1] of [[1, 6], [9, 14]]) {
      for (let y = y0; y <= y1; y++) for (let x = 1; x < 15; x++) put(t, x, y, BK);
      let x = 1;
      while (x < 15) {
        const w = r() < 0.6 ? 1 : 2, h = y1 - y0 + 1 - Math.floor(r() * 3), c = B[Math.floor(r() * B.length)];
        for (let i = 0; i < w && x < 15; i++, x++) for (let y = y1 - h + 1; y <= y1; y++) put(t, x, y, mulc(c, (i ? 0.85 : 1) * (y === y1 - h + 1 ? 1.15 : 1)));
        if (r() < 0.2) x++;
      }
    }
  },
  gold(t, r) { metal(t, r, '#f2c83a', '#fff0a0', '#c08e18', 0.05); },
  iron(t, r) { metal(t, r, '#d6d6d6', '#f6f6f6', '#a6a6a6', 0); },
  quartz(t, r) {
    const A = hex('#ece6dd'), E = hex('#d9d0c2');
    fill(t, (x, y) => [x === 0 || y === 0 || x === 15 || y === 15 ? E : mulc(A, 0.98 + r() * 0.04)]);
  },
  obsidian(t, r) {
    const n = vnoise(r, 4), A = hex('#140d1f'), P1 = hex('#3a2552'), P2 = hex('#5e3f80');
    fill(t, (x, y) => { const q = r(); return [q < 0.06 ? P2 : q < 0.18 + n(x, y) * 0.1 ? P1 : mulc(A, 0.8 + r() * 0.5)]; });
  },
  roof(t, r) {
    const A = hex('#b9573a'), L = hex('#d27352'), D = hex('#7a3220');
    fill(t, (x, y) => {
      const row = y >> 2, lx = (x + (row & 1 ? 2 : 0)) & 3, ly = y & 3;
      if (ly === 3 || (lx === 0 && ly > 0)) return [mulc(D, 0.9 + r() * 0.15)];
      return [mulc(ly === 0 ? L : A, 0.93 + r() * 0.1)];
    });
  },
  hay_side(t, r) {
    const A = hex('#d8b43c'), B = hex('#b8922a'), S = hex('#7a5a16');
    const cols = []; for (let x = 0; x < TS; x++) cols.push(0.85 + r() * 0.25);
    fill(t, (x, y) => [y === 3 || y === 12 ? mulc(S, 0.9 + r() * 0.2) : y === 2 || y === 4 || y === 11 || y === 13 ? B : mulc(A, cols[x] * (0.95 + r() * 0.08))]);
  },
  hay_top(t, r) {
    const A = hex('#d8b43c'), B = hex('#a9852a');
    fill(t, (x, y) => [r() < 0.25 ? B : mulc(A, 0.88 + r() * 0.24)]);
  },
  glow(t, r) {
    const v = voronoi(r, 10), P = ['#ffe08a', '#f6c453', '#fff3c2', '#ffd06a'].map(hex), M = hex('#a8742a');
    fill(t, (x, y) => { const c = v(x, y); return [c.d2 - c.d1 < 0.9 ? M : mulc(P[Math.floor(c.p.k * P.length)], 0.95 + r() * 0.08)]; });
  },
  torch(t) {
    fill(t, (x, y) => {
      if (x < 7 || x > 8) return [[0, 0, 0], 0];
      if (y === 6) return [hex(x === 7 ? '#ffb020' : '#ff9a10')];
      if (y === 7) return [hex(x === 7 ? '#fff3b0' : '#ffd84a')];
      if (y >= 8) return [hex(x === 7 ? '#8a623a' : '#6b4a2a')];
      return [[0, 0, 0], 0];
    });
  },
  torch_top(t) { fill(t, (x, y) => [hex(x === 7 && y === 7 ? '#ffffff' : '#ffd84a')]); },
  lamp_off(t, r) { lamp(t, r, '#3b2a1c', '#5e4a32', '#6f6047'); },
  lamp_on(t, r) { lamp(t, r, '#8a5a2a', '#ffd36a', '#fff1c0'); },
  stick(t, r) { fill(t, (x, y) => [mulc(hex('#7a5532'), 0.88 + r() * 0.24)]); },
  tip_on(t, r) { fill(t, () => [mulc(hex('#ff6a2a'), 0.92 + r() * 0.12)]); },
  tip_off(t, r) { fill(t, () => [mulc(hex('#6a1c12'), 0.9 + r() * 0.2)]); },
  wire_off(t, r) { fill(t, () => [mulc(hex('#7a2416'), 0.85 + r() * 0.25)]); },
  wire_on(t, r) { fill(t, (x, y) => [mixc(hex('#ff4a1f'), hex('#ffc23a'), clamp(r() * 0.7 + (x % 4 === 0 ? 0.3 : 0), 0, 1))]); },
  door_bottom(t, r) {
    door(t, r);
    put(t, 12, 2, hex('#2a2a2a')); put(t, 12, 3, hex('#4a4a4a'));
  },
  door_top(t, r) {
    door(t, r);
    const G = hex('#a9d2ec'), H = hex('#e6f4ff'), F = hex('#5e4226');
    for (let y = 3; y <= 11; y++) for (let x = 3; x <= 12; x++) {
      const bar = x === 7 || x === 8 || y === 7;
      put(t, x, y, bar ? F : x + y === 9 || x + y === 18 ? H : mulc(G, 0.95 + r() * 0.08));
    }
  },
  trapdoor(t, r) {
    planks(t, r, '#8f6a3e', '#6b4c2a');
    const F = hex('#6b4c2a');
    fill(t, (x, y) => {
      if (x < 2 || y < 2 || x > 13 || y > 13 || x === 7 || x === 8 || y === 7 || y === 8) return [mulc(F, 0.9 + r() * 0.2)];
      if (x >= 3 && x <= 5 && y >= 3 && y <= 5) return [[0, 0, 0], 0];
      if (x >= 10 && x <= 12 && y >= 3 && y <= 5) return [[0, 0, 0], 0];
      if (x >= 3 && x <= 5 && y >= 10 && y <= 12) return [[0, 0, 0], 0];
      if (x >= 10 && x <= 12 && y >= 10 && y <= 12) return [[0, 0, 0], 0];
      return null;
    });
  },
};
function leaves(t, r, pal) {
  const n = vnoise(r, 4), P = pal.map(hex);
  fill(t, (x, y) => {
    const m = n(x, y);
    if (r() < 0.12 + m * 0.12) return [[0, 0, 0], 0];
    return [mulc(P[Math.floor(clamp(m * 0.5 + r() * 0.6, 0, 0.999) * P.length)], 0.95 + r() * 0.1)];
  });
}
function flower(t, r, petal, edge, center) {
  const S = hex('#3d7a26'), L = hex('#5ea33a'), P = hex(petal), E = hex(edge), C = hex(center);
  for (let y = 7; y < 16; y++) put(t, 7, y, S), put(t, 8, y, y > 12 ? S : L);
  put(t, 5, 11, L); put(t, 6, 11, S); put(t, 6, 12, S); put(t, 9, 10, L); put(t, 10, 10, S); put(t, 9, 11, S);
  for (let y = 2; y <= 7; y++) for (let x = 5; x <= 10; x++) {
    const d = Math.hypot(x - 7.5, y - 4.5);
    if (d < 2.9) put(t, x, y, d > 2.2 ? E : P);
  }
  put(t, 7, 4, C); put(t, 8, 4, C); put(t, 7, 5, C); put(t, 8, 5, mulc(C, 0.85));
}
function planks(t, r, base, line) {
  const A = hex(base), L = hex(line), n = vnoise(r, 8);
  for (let k = 0; k < 4; k++) {
    const kc = 0.92 + r() * 0.14, seam = Math.floor(r() * 16), ph = r() * 6;
    for (let y = k * 4; y < k * 4 + 4; y++) for (let x = 0; x < TS; x++) {
      if ((y & 3) === 3 || ((x === seam) && (y & 3) !== 3)) { put(t, x, y, mulc(L, 0.9 + r() * 0.15)); continue; }
      put(t, x, y, mulc(A, kc * (0.93 + 0.07 * Math.sin(x * 0.55 + ph + n(x, y) * 3) + (r() - 0.5) * 0.06)));
    }
  }
}
function metal(t, r, base, hi, lo, sparkle) {
  const A = hex(base), H = hex(hi), L = hex(lo);
  fill(t, (x, y) => {
    if (x === 0 || y === 0) return [H];
    if (x === 15 || y === 15) return [L];
    if (x === 1 || y === 1) return [mixc(A, H, 0.4)];
    if (x === 14 || y === 14) return [mixc(A, L, 0.4)];
    if (r() < sparkle) return [mixc(H, [255, 255, 255], 0.6)];
    return [mulc(A, 0.95 + 0.03 * Math.sin(y * 2.3) + r() * 0.05)];
  });
}
function lamp(t, r, frame, pane, glow) {
  const F = hex(frame), P = hex(pane), G = hex(glow);
  fill(t, (x, y) => {
    if (x < 2 || y < 2 || x > 13 || y > 13 || x === 7 || x === 8 || y === 7 || y === 8) return [mulc(F, 0.9 + r() * 0.2)];
    const lx = x < 7 ? x - 2 : x - 9, ly = y < 7 ? y - 2 : y - 9;
    return [mixc(P, G, clamp((lx >= 1 && lx <= 3 && ly >= 1 && ly <= 3 ? 0.6 : 0.1) + r() * 0.25, 0, 1))];
  });
}
function door(t, r) {
  const A = hex('#9c7446'), F = hex('#6b4c2a');
  fill(t, (x, y) => {
    if (x < 2 || x > 13 || y < 1 || y > 14) return [mulc(F, 0.9 + r() * 0.2)];
    if (x === 5 || x === 10) return [mulc(F, 1.15)];
    return [mulc(A, 0.92 + r() * 0.14)];
  });
}
function wool(t, r, color) {
  const C = hex(color);
  fill(t, (x, y) => {
    const knit = ((x >> 1) + (y >> 1)) & 1 ? 1.04 : 0.96, row = y % 4 === 3 ? 0.94 : 1;
    return [mulc(C, knit * row * (0.95 + r() * 0.08))];
  });
}
for (const [k, , c] of WOOL) TEX['wool_' + k] = (t, r) => wool(t, r, c);

// Рисует все плитки в один атлас (RGBA). Работает и без браузера (для проверок).
function buildAtlas() {
  const data = new Uint8ClampedArray(ATLAS_W * ATLAS_H * 4);
  const avg = {};
  let i = 0;
  for (const name of Object.keys(TEX)) {
    const t = new Uint8ClampedArray(TS * TS * 4);
    let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    TEX[name](t, rng(h || 1));
    TILE[name] = i; TILE_LIST.push(name);
    const ox = (i % ATLAS_COLS) * TS, oy = Math.floor(i / ATLAS_COLS) * TS;
    let sr = 0, sg = 0, sb = 0, sn = 0;
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      const s = (y * TS + x) * 4, d = ((oy + y) * ATLAS_W + ox + x) * 4;
      for (let c = 0; c < 4; c++) data[d + c] = t[s + c];
      if (t[s + 3] > 127) { sr += t[s]; sg += t[s + 1]; sb += t[s + 2]; sn++; }
    }
    avg[name] = sn ? [sr / sn, sg / sn, sb / sn] : [128, 128, 128];
    i++;
  }
  if (i > (ATLAS_W / TS) * (ATLAS_H / TS)) throw new Error('атлас переполнен');
  return { data, avg, tile: (x, y, name) => { const k = TILE[name]; const s = (((Math.floor(k / ATLAS_COLS) * TS + y) * ATLAS_W) + (k % ATLAS_COLS) * TS + x) * 4; return [data[s], data[s + 1], data[s + 2], data[s + 3]]; } };
}
// атлас строится один раз: им пользуются и WebGL, и значки блоков
let ATLAS = null;
const getAtlas = () => ATLAS || (ATLAS = buildAtlas());
