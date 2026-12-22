// ===================== Текстуры: рисуются кодом при запуске (16×16, свои) =====================
// Каждый рисунок — функция (t, r): t — плитка 16×16 RGBA, r — случайные числа по зерну (рисунок всегда одинаковый).
// Все плитки складываются в одну картинку-атлас 256×1024 (16 плиток в ряд, до 1024 плиток). TILE[имя] — номер плитки.
const TS = 16, ATLAS_W = 256, ATLAS_H = 1024, ATLAS_COLS = 16;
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
// ---------- с версии 2 ----------
Object.assign(TEX, {
  log_spruce(t, r) {
    const A = hex('#4a3320'), DK = hex('#2e1f12'), LT = hex('#5e4229');
    const col = []; for (let x = 0; x < TS; x++) col.push(r());
    fill(t, (x, y) => { const g = col[x]; return [g < 0.3 ? mulc(DK, 0.9 + r() * 0.2) : mixc(A, LT, clamp(g * 0.7 + (r() - 0.5) * 0.3 + ((y + x * 3) % 5 === 0 ? -0.2 : 0), 0, 1))]; });
  },
  log_spruce_top(t, r) {
    const R1 = hex('#8c6a44'), R2 = hex('#6f5232'), BK = hex('#3d2a18');
    fill(t, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? [mulc(BK, 0.85 + r() * 0.3)] : [mulc(Math.floor(Math.hypot(x - 7.5, y - 7.5) * 1.1) % 2 ? R2 : R1, 0.94 + r() * 0.1)]));
  },
  leaves_spruce(t, r) { leaves(t, r, ['#1d3f24', '#26502d', '#2f5d34', '#3a6b3d']); },
  log_sakura(t, r) {
    const A = hex('#5a3a3a'), DK = hex('#3a2424'), LT = hex('#74504c');
    fill(t, (x, y) => { const q = r(); return [q < 0.12 ? DK : mulc(mixc(A, LT, (Math.sin(y * 0.9 + x * 0.2) + 1) * 0.35), 0.9 + q * 0.2)]; });
    for (let k = 0; k < 5; k++) { const y = Math.floor(r() * TS), x0 = Math.floor(r() * TS); for (let i = 0; i < 3; i++) put(t, x0 + i, y, hex('#8a6a64')); }
  },
  log_sakura_top(t, r) {
    const R1 = hex('#c49a86'), R2 = hex('#a67c6a'), BK = hex('#5a3a3a');
    fill(t, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? [mulc(BK, 0.85 + r() * 0.3)] : [mulc(Math.floor(Math.hypot(x - 7.5, y - 7.5)) % 2 ? R2 : R1, 0.95 + r() * 0.08)]));
  },
  leaves_sakura(t, r) { leaves(t, r, ['#e48fb3', '#f0a7c4', '#f7c1d6', '#d6739c']); for (let k = 0; k < 6; k++) put(t, Math.floor(r() * 16), Math.floor(r() * 16), hex('#fff0f6')); },
  planks_spruce(t, r) { planks(t, r, '#7a5636', '#4e341e'); },
  planks_sakura(t, r) { planks(t, r, '#e2b2a4', '#b5807a'); },
  marble(t, r) {
    const A = hex('#f1eee8'), V = hex('#b9b4ad'), n = vnoise(r, 4);
    fill(t, (x, y) => { const v = Math.abs(Math.sin((x * 0.6 + y * 0.35) + n(x, y) * 5)); return [v < 0.09 ? mixc(V, A, v * 6) : mulc(A, 0.97 + r() * 0.04)]; });
  },
  marble_tiles(t, r) {
    const A = hex('#efebe4'), B = hex('#dcd6cc'), E = hex('#b8b1a6');
    fill(t, (x, y) => { if (x === 0 || y === 0 || x === 8 || y === 8) return [mulc(E, 0.95 + r() * 0.08)]; return [mulc(((x < 8) ^ (y < 8)) ? B : A, 0.97 + r() * 0.05)]; });
  },
  darkbricks(t, r) { bricksT(t, r, ['#4a2c26', '#56342c', '#3f2520', '#5e3a30'], '#2a2a2a'); },
  mossy_cobble(t, r) { TEX.cobble(t, r); moss(t, r, 0.38); },
  mossy_stonebricks(t, r) { TEX.stonebricks(t, r); moss(t, r, 0.3); },
  terra(t, r) { terra(t, r, '#a15a39'); },
  terra_white(t, r) { terra(t, r, '#d2b2a1'); },
  terra_red(t, r) { terra(t, r, '#8f3d2e'); },
  terra_yellow(t, r) { terra(t, r, '#ba8524'); },
  copper(t, r) { metal(t, r, '#c06a45', '#e8a07a', '#8a4428', 0.04); },
  copper_old(t, r) {
    metal(t, r, '#5fa68a', '#8fd0b4', '#3f7a64', 0);
    for (let k = 0; k < 18; k++) put(t, Math.floor(r() * 16), Math.floor(r() * 16), mixc(hex('#c06a45'), hex('#5fa68a'), r() * 0.5));
  },
  bars(t) {
    fill(t, (x, y) => {
      if (x === 2 || x === 7 || x === 12) return [hex(y % 5 === 0 ? '#5a5f66' : '#7d838c')];
      if (y === 1 || y === 14) return [hex('#5a5f66')];
      return [[0, 0, 0], 0];
    });
  },
  ladder(t, r) {
    const W0 = hex('#9c7446'), D0 = hex('#6b4c2a');
    fill(t, (x, y) => {
      if (x === 2 || x === 3 || x === 12 || x === 13) return [mulc(x === 3 || x === 13 ? D0 : W0, 0.92 + r() * 0.14)];
      if (y % 4 === 1 && x > 3 && x < 12) return [mulc(W0, 0.95 + r() * 0.1)];
      if (y % 4 === 2 && x > 3 && x < 12) return [mulc(D0, 0.95 + r() * 0.1)];
      return [[0, 0, 0], 0];
    });
  },
  wardrobe(t, r) {
    planks(t, r, '#5c3f25', '#392614');
    const F = hex('#3a2615'), K = hex('#d8b25a');
    fill(t, (x, y) => {
      if (x === 0 || x === 15 || y === 0 || y === 15 || x === 7 || x === 8) return [mulc(F, 0.9 + r() * 0.2)];
      if ((x === 6 || x === 9) && (y === 7 || y === 8)) return [K];
      if ((x === 2 || x === 13 || y === 2 || y === 13) && x > 1 && x < 14) return [mulc(hex('#4a3220'), 0.95 + r() * 0.1)];
      return null;
    });
  },
  chest_side(t, r) { chest(t, r, false); },
  chest_front(t, r) { chest(t, r, true); },
  chest_top(t, r) {
    planks(t, r, '#a5733a', '#6e4a22');
    fill(t, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? [hex('#4a3016')] : null));
  },
  barrel_side(t, r) {
    const A = hex('#8a6038'), D0 = hex('#5c3d20'), I = hex('#5a5f66');
    fill(t, (x, y) => {
      if (y === 2 || y === 13) return [mulc(I, 0.9 + r() * 0.2)];
      if (x % 4 === 0) return [mulc(D0, 0.95 + r() * 0.1)];
      return [mulc(A, (0.9 + 0.08 * Math.sin(y * 0.4)) * (0.94 + r() * 0.1))];
    });
  },
  barrel_top(t, r) {
    const A = hex('#9a6c40'), D0 = hex('#5c3d20'), I = hex('#5a5f66');
    fill(t, (x, y) => {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 7.2) return [mulc(I, 0.9 + r() * 0.1)];
      if (d > 6.2) return [mulc(D0, 0.95 + r() * 0.1)];
      return [mulc(A, (y % 4 === 0 ? 0.8 : 1) * (0.94 + r() * 0.1))];
    });
  },
  pot(t, r) {
    const A = hex('#a0573a'), L = hex('#c06e4c'), D0 = hex('#7a3f28');
    fill(t, (x, y) => [mulc(y < 3 ? L : y > 12 ? D0 : A, 0.92 + r() * 0.14)]);
  },
  cactus(t, r) {
    const A = hex('#4f8a3a'), L = hex('#6aab4c'), D0 = hex('#2f5e24');
    fill(t, (x, y) => [x % 5 === 0 ? D0 : (x + y * 3) % 7 === 0 ? hex('#e6e0c8') : mulc(x % 5 === 2 ? L : A, 0.93 + r() * 0.1)]);
  },
  fern(t, r) {
    const A = hex('#2f6a2a'), B = hex('#5aa046');
    for (const [x0, lean] of [[7, 0], [5, -1], [10, 1], [3, -1], [12, 1]]) {
      let x = x0;
      for (let i = 0; i < 12; i++) {
        if (i > 2 && i % 3 === 0) x += lean;
        put(t, x, 15 - i, mixc(A, B, i / 12));
        if (i > 3 && i % 2 === 0) { put(t, x - 1, 15 - i, mixc(A, B, i / 14)); put(t, x + 1, 15 - i, mixc(A, B, i / 14)); }
      }
    }
  },
  painting_1(t, r) {
    painting(t, r, (x, y) => {
      if (y < 7) return mixc(hex('#7fb4ea'), hex('#cfe6ff'), y / 7);
      const m = 12 - Math.abs(x - 5) * 1.4, m2 = 12 - Math.abs(x - 10) * 1.1;
      if (y > m || y > m2) return y > 11 ? hex('#4c8a2a') : (y < 8 && x > 3 && x < 7 ? hex('#eef4f8') : hex('#6e7c8a'));
      return mixc(hex('#7fb4ea'), hex('#cfe6ff'), 0.8);
    });
  },
  painting_2(t, r) {
    painting(t, r, (x, y) => {
      if (Math.hypot(x - 10, y - 5) < 2.2) return hex('#ffd36a');
      if (y < 9) return mixc(hex('#f29a6a'), hex('#ffcf9a'), y / 9);
      return (x + y * 2) % 5 === 0 ? hex('#7aa8f2') : hex('#2b5cc0');
    });
  },
  painting_3(t, r) {
    painting(t, r, (x, y) => {
      if (Math.hypot(x - 5, y - 6) < 2) return hex('#d0271f');
      if (Math.hypot(x - 10, y - 5) < 2) return hex('#f6d43c');
      if (Math.hypot(x - 8, y - 9) < 1.6) return hex('#ed8dac');
      if (y > 8 && (x === 5 || x === 10 || x === 8)) return hex('#3d7a26');
      if (y > 12) return hex('#7a4e2c');
      return hex('#efe6d2');
    });
  },
  lantern(t, r) {
    const F = hex('#2e3238'), G = hex('#ffcf6a'), H = hex('#fff3c0');
    fill(t, (x, y) => {
      if (x < 2 || x > 13 || y < 2 || y > 13) return [mulc(F, 0.9 + r() * 0.2)];
      if (x === 7 || x === 8) return [mulc(F, 1.1)];
      return [mixc(G, H, clamp(1 - Math.hypot(x - 7.5, y - 8) / 6 + r() * 0.1, 0, 1))];
    });
  },
  chain(t) { fill(t, (x, y) => (x >= 6 && x <= 9 ? [hex((y >> 1) % 2 ? '#454a52' : '#6a707a')] : [[0, 0, 0], 0])); },
  candle(t, r) { const A = hex('#efe4c8'); fill(t, (x, y) => [mulc(A, (x < 3 ? 0.85 : 1) * (0.95 + r() * 0.08))]); },
  lamppost(t, r) { const A = hex('#2f3439'); fill(t, (x, y) => [mulc(A, (x < 4 ? 1.25 : x > 11 ? 0.8 : 1) * (0.92 + r() * 0.14))]); },
  pumpkin_side(t, r) {
    const A = hex('#d8801c'), L = hex('#ec9a30'), D0 = hex('#a85c10');
    fill(t, (x, y) => { const k = x % 4; return [mulc(k === 0 ? D0 : k === 2 ? L : A, (y === 0 || y === 15 ? 0.85 : 1) * (0.94 + r() * 0.1))]; });
  },
  pumpkin_top(t, r) {
    TEX.pumpkin_side(t, r);
    fill(t, (x, y) => (x >= 6 && x <= 9 && y >= 6 && y <= 9 ? [hex(x === 6 || y === 6 ? '#6a8a2a' : '#4a6a1a')] : null));
  },
  jack_face(t, r) {
    TEX.pumpkin_side(t, r);
    const G = hex('#ffe08a'), D0 = hex('#ffb33a');
    const eye = (cx) => { for (let y = 4; y <= 6; y++) for (let x = cx - (6 - y); x <= cx + (6 - y); x++) put(t, x, y, y === 6 ? D0 : G); };
    eye(4); eye(11);
    for (let x = 3; x <= 12; x++) { put(t, x, 10, G); put(t, x, 11, D0); }
    for (const x of [3, 6, 9, 12]) put(t, x, 9, G);
    for (const x of [5, 8, 11]) put(t, x, 12, D0);
  },
  bush(t, r) { leaves(t, r, ['#2f6a24', '#3f7f2c', '#4f9236', '#62a544']); },
  bush_flower(t, r) {
    leaves(t, r, ['#2f6a24', '#3f7f2c', '#4f9236', '#62a544']);
    for (let k = 0; k < 9; k++) { const x = 1 + Math.floor(r() * 14), y = 1 + Math.floor(r() * 14); put(t, x, y, hex('#f4f0ff')); put(t, x + 1, y, hex('#e8a7cf')); put(t, x, y + 1, hex('#e8a7cf')); }
  },
  tulip(t, r) { flower(t, r, '#ea5b8c', '#b8366a', '#ea5b8c'); },
  cornflower(t, r) { flower(t, r, '#4a7fe0', '#2a4fae', '#1c2f6e'); },
  daisy(t, r) { flower(t, r, '#ffffff', '#d8d8d8', '#f2c22a'); },
  peony(t, r) { flower(t, r, '#f2a6c8', '#d47aa6', '#fbd3e4'); },
  mushroom_red(t) { mushroom(t, '#c8281c', '#ffffff'); },
  mushroom_brown(t) { mushroom(t, '#8a5a32', '#b88a5a'); },
  reeds(t, r) {
    const A = hex('#5d8a3a'), B = hex('#8ab35a'), H = hex('#6a4426');
    for (const x of [2, 5, 8, 11, 14]) {
      const h = 10 + Math.floor(r() * 6);
      for (let i = 0; i < h; i++) put(t, x, 15 - i, mixc(A, B, i / h));
      if (r() < 0.7) for (let i = h - 4; i < h - 1; i++) { put(t, x, 15 - i, H); put(t, x + 1, 15 - i, mulc(H, 0.8)); }
    }
  },
  lily(t, r) {
    const A = hex('#3f8a2a'), L = hex('#5fae3c');
    fill(t, (x, y) => {
      const d = Math.hypot(x - 7.5, y - 7.5), an = Math.atan2(y - 7.5, x - 7.5);
      if (d > 7 || (an > 0.15 && an < 0.65)) return [[0, 0, 0], 0];
      if (Math.hypot(x - 4.5, y - 4.5) < 1.6) return [hex('#f7c1d6')];
      return [mulc(d > 5.5 ? A : L, 0.92 + r() * 0.12)];
    });
  },
});
WOOL.forEach(([k], i) => { TEX['concrete_' + k] = (t, r) => { const C = hex(CONCRETE[i]); fill(t, (x, y) => [mulc(C, 0.97 + r() * 0.05)]); }; });
// ---------- с версии 3: кухня, гостиная, сад, замок, восток, сказка, море, транспорт ----------
// рамка и заливка: f(x, y) → цвет или null (прозрачно)
function sign(t, r, pic) {
  planks(t, r, '#a5733a', '#7a5228');
  fill(t, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? [hex('#4a3016')] : null));
  fill(t, (x, y) => { const c = x > 1 && x < 14 && y > 1 && y < 14 ? pic(x, y) : null; return c ? [c] : null; });
}
function cloth(t, r, base, emblem) {
  const C = hex(base);
  fill(t, (x, y) => {
    if (y === 0) return [hex('#3a2a1a')];
    const e = emblem && emblem(x, y);
    if (e) return [e];
    return [mulc(C, (x % 3 === 0 ? 0.93 : 1) * (0.95 + r() * 0.07))];
  });
}
Object.assign(TEX, {
  enamel(t, r) { metal(t, r, '#e6e9ea', '#ffffff', '#b9bfc2', 0); },
  stove_top(t, r) {
    TEX.enamel(t, r);
    const D0 = hex('#2c2f33'), R = hex('#5a5f66');
    for (const [cx, cy] of [[4.5, 4.5], [11, 4.5], [4.5, 11], [11, 11]]) fill(t, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d < 3 ? [d > 2.2 ? R : D0] : null; });
  },
  stove_front(t, r) {
    TEX.enamel(t, r);
    const D0 = hex('#2c2f33'), G = hex('#5b4630'), K = hex('#c8ccd0');
    fill(t, (x, y) => {
      if (y === 2 && x % 4 === 2) return [D0];
      if (y >= 5 && y <= 13 && x >= 2 && x <= 13) return [x === 2 || x === 13 || y === 5 || y === 13 ? D0 : y === 6 ? K : mixc(G, hex('#f0a040'), y > 10 ? 0.4 : 0.1)];
      return null;
    });
  },
  counter_top(t, r) { const A = hex('#dcd6cc'), n = vnoise(r, 4); fill(t, (x, y) => [mulc(r() < 0.06 ? hex('#a8a096') : A, 0.94 + n(x, y) * 0.08)]); },
  cabinet_front(t, r) {
    planks(t, r, '#d9c7a2', '#b39f78');
    const F = hex('#8a7552'), K = hex('#5a5f66');
    fill(t, (x, y) => {
      if (y < 3) return [mulc(hex('#dcd6cc'), 0.95 + r() * 0.05)];
      if (x === 0 || x === 15 || y === 15 || x === 7 || x === 8 || y === 3) return [F];
      if ((x === 5 || x === 10) && y > 5 && y < 9) return [K];
      return null;
    });
  },
  sink_top(t, r) {
    TEX.counter_top(t, r);
    const S = hex('#c0c6cc'), D0 = hex('#8a9096');
    fill(t, (x, y) => {
      if (x >= 2 && x <= 13 && y >= 4 && y <= 13) return [x === 2 || y === 4 ? D0 : (x === 8 && y === 9) ? hex('#3a3f44') : mulc(S, 0.95 + r() * 0.06)];
      if (x >= 7 && x <= 8 && y >= 1 && y <= 3) return [hex('#9aa0a6')];
      return null;
    });
  },
  fridge_front(t, r) {
    metal(t, r, '#e8eef0', '#ffffff', '#b7c0c4', 0);
    fill(t, (x, y) => (y === 5 ? [hex('#9aa4a8')] : (x === 13 && (y === 2 || y === 3 || (y >= 7 && y <= 11))) ? [hex('#8a9296')] : null));
  },
  crate(t, r) {
    planks(t, r, '#b08850', '#7a5a30');
    const F = hex('#6a4a24');
    fill(t, (x, y) => (x < 2 || y < 2 || x > 13 || y > 13 || Math.abs(x - y) < 1.2 ? [mulc(F, 0.9 + r() * 0.2)] : null));
  },
  wicker(t, r) {
    const A = hex('#c49a5a'), D0 = hex('#8a6430');
    fill(t, (x, y) => { const w = ((x >> 1) + (y >> 2)) & 1; return [mulc((x + (y >> 2)) % 2 ? A : D0, (w ? 1.05 : 0.92) * (0.94 + r() * 0.1))]; });
  },
  mushroom_cap(t, r) {
    const C = hex('#c8281c'), W0 = hex('#f6f0e6');
    const sp = [[3, 3, 2], [11, 4, 2.3], [7, 10, 2.5], [13, 12, 1.6], [2, 12, 1.4]];
    fill(t, (x, y) => [sp.some(([a, b, d]) => Math.hypot(x - a, y - b) < d) ? mulc(W0, 0.95 + r() * 0.05) : mulc(C, 0.92 + r() * 0.12)]);
  },
  mushroom_stem(t, r) { const A = hex('#e8dcc4'); fill(t, (x, y) => [mulc(A, (x % 5 === 0 ? 0.9 : 1) * (0.94 + r() * 0.08))]); },
  hedge(t, r) {
    const n = vnoise(r, 4), P = ['#2b5e22', '#356e29', '#447f32', '#548f3c'].map(hex);
    fill(t, (x, y) => [mulc(P[Math.floor(clamp(n(x, y) * 0.6 + r() * 0.5, 0, 0.999) * 4)], 0.92 + r() * 0.12)]);
  },
  paving(t, r) {
    const A = ['#9a948a', '#aaa498', '#8a857c'].map(hex), M = hex('#6c675f'), col = {};
    fill(t, (x, y) => {
      if (x % 8 === 0 || y % 8 === 0) return [mulc(M, 0.9 + r() * 0.15)];
      const k = (x >> 3) + ':' + (y >> 3);
      if (!col[k]) col[k] = A[Math.floor(r() * 3)];
      return [mulc(col[k], 0.92 + r() * 0.12)];
    });
  },
  road(t, r) { const A = hex('#3b3d40'); fill(t, (x, y) => [mulc(A, r() < 0.08 ? 1.35 : 0.9 + r() * 0.16)]); },
  fireplace(t, r) {
    bricksT(t, r, ['#8a3a26', '#9c4630', '#7a3220'], '#5a4a40');
    fill(t, (x, y) => {
      if (x < 3 || x > 12 || y < 5) return null;
      if (y > 12 && (x + y) % 3 === 0) return [hex('#4a2a14')];
      const f = clamp((15 - y) / 9 - Math.abs(x - 7.5) / 9 + r() * 0.25, 0, 1);
      return [f > 0.55 ? mixc(hex('#ffb030'), hex('#fff2a0'), f - 0.5) : f > 0.25 ? hex('#e05a18') : hex('#1c1410')];
    });
  },
  clock(t, r) {
    fill(t, (x, y) => {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 7.6) return [[0, 0, 0], 0];
      if (d > 6.4) return [mulc(hex('#7a5228'), 0.9 + r() * 0.2)];
      if (d > 4.6 && (Math.round(Math.atan2(y - 7.5, x - 7.5) / (Math.PI / 6) * 100) % 100 === 0)) return [hex('#2a2a2a')];
      if ((x === 7 || x === 8) && y >= 3 && y <= 8) return [hex('#2a2a2a')];
      if (y === 8 && x >= 8 && x <= 11) return [hex('#2a2a2a')];
      return [mulc(hex('#f4ecd8'), 0.97 + r() * 0.04)];
    });
  },
  clock_tall(t, r) {
    planks(t, r, '#6a4426', '#4a2e18');
    fill(t, (x, y) => {
      const d = Math.hypot(x - 7.5, y - 4.5);
      if (d < 3.6) return [d > 2.9 ? hex('#d8b25a') : (x === 7 && y >= 2 && y <= 4) || (y === 4 && x >= 7 && x <= 9) ? hex('#222222') : hex('#f4ecd8')];
      if (x >= 5 && x <= 10 && y >= 9 && y <= 14) return [x === 5 || x === 10 || y === 9 || y === 14 ? hex('#3a2414') : (x === 7 || x === 8) && y < 12 ? hex('#c8a050') : Math.hypot(x - 7.5, y - 12.5) < 1.4 ? hex('#d8b25a') : hex('#2a1a10')];
      return null;
    });
  },
  mirror(t, r) {
    fill(t, (x, y) => {
      if (x === 0 || y === 0 || x === 15 || y === 15) return [hex('#c8a050')];
      const k = (x + y) % 9 < 2 && x > 2 && y > 2 ? 0.25 : 0;
      return [mixc(mixc(hex('#a8c4d4'), hex('#e6f2f8'), y / 15), [255, 255, 255], k)];
    });
  },
  sign_cafe(t, r) {
    sign(t, r, (x, y) => {
      if (y >= 7 && y <= 12 && x >= 3 && x <= 9) return y === 12 ? hex('#d8d0c0') : hex('#f4f0e8');
      if ((x === 10 || x === 11) && y >= 8 && y <= 10 && !(x === 10 && y === 9)) return hex('#f4f0e8');
      if (y === 13 && x >= 2 && x <= 11) return hex('#f4f0e8');
      if ((x === 5 || x === 7) && y >= 3 && y <= 5 && (x + y) % 2 === 0) return hex('#e8e0d0');
      return null;
    });
  },
  sign_bread(t, r) {
    sign(t, r, (x, y) => {
      const d = Math.hypot((x - 7.5) / 5.5, (y - 8.5) / 3.4);
      if (d < 1) return (x === 5 || x === 8 || x === 11) && y < 9 ? hex('#f4d49a') : mixc(hex('#e09a40'), hex('#b8682a'), d);
      return null;
    });
  },
  sign_flowers(t, r) {
    sign(t, r, (x, y) => {
      for (const [cx, cy, c] of [[5, 6, '#e8506a'], [10, 5, '#f6d43c'], [8, 9, '#ffffff']]) if (Math.hypot(x - cx, y - cy) < 1.9) return Math.hypot(x - cx, y - cy) < 0.8 ? hex('#f2c22a') : hex(c);
      if (y >= 10 && (x === 5 || x === 10 || x === 8)) return hex('#3d7a26');
      return null;
    });
  },
  banner_red(t, r) { cloth(t, r, '#a8241e', (x, y) => (Math.abs(x - 7.5) + Math.abs(y - 8) < 4 ? hex('#e8c050') : y > 13 && (x + y) % 3 === 0 ? hex('#7a1814') : null)); },
  banner_blue(t, r) { cloth(t, r, '#2a3a9a', (x, y) => ((x >= 6 && x <= 9 && y >= 3 && y <= 13) || (y >= 6 && y <= 8 && x >= 3 && x <= 12) ? hex('#f0f0f0') : null)); },
  curtain_red(t, r) { const A = hex('#9c2a2a'); fill(t, (x, y) => [mulc(A, (y === 0 ? 0.6 : 0.82 + 0.18 * Math.abs(Math.sin(x * 0.8))) * (0.96 + r() * 0.06))]); },
  lifebuoy(t, r) {
    fill(t, (x, y) => {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 7.4 || d < 3.6) return [[0, 0, 0], 0];
      const a = Math.atan2(y - 7.5, x - 7.5) + Math.PI;
      return [mulc(Math.floor(a / (Math.PI / 2) + 0.5) % 2 ? hex('#f4f4f4') : hex('#e2401c'), d > 6.5 || d < 4.3 ? 0.85 : 1)];
    });
  },
  anchor(t, r) {
    const A = hex('#3c4148'), H = hex('#6a717a');
    fill(t, (x, y) => {
      const ring = Math.abs(Math.hypot(x - 7.5, y - 2.5) - 1.6) < 0.7;
      const shaft = (x === 7 || x === 8) && y >= 3 && y <= 13;
      const bar = y === 5 && x >= 4 && x <= 11;
      const arc = y >= 9 && Math.abs(Math.hypot(x - 7.5, y - 7) - 6) < 0.9 && y <= 14;
      const tip = (y === 9 || y === 10) && (x === 1 || x === 2 || x === 13 || x === 14);
      return ring || shaft || bar || arc || tip ? [x < 8 ? H : A] : [[0, 0, 0], 0];
    });
  },
  wheel(t, r) {
    fill(t, (x, y) => {
      const d = Math.hypot(x - 7.5, y - 7.5), a = Math.atan2(y - 7.5, x - 7.5);
      if (d > 7.6) return [[0, 0, 0], 0];
      if (d > 6.2) return [mulc(hex('#4a2e18'), 0.9 + r() * 0.2)];
      if (d < 1.8) return [hex('#3a3f44')];
      if (Math.abs(Math.sin(a * 4)) < 0.22) return [mulc(hex('#8a6038'), 0.95 + r() * 0.1)];
      return [[0, 0, 0], 0];
    });
  },
  painting_4(t, r) {
    painting(t, r, (x, y) => {
      if (y > 9) return (x + y) % 4 === 0 ? hex('#c0a070') : hex('#a07a4a');
      const cat = Math.hypot((x - 8) / 3.5, (y - 8) / 2.6) < 1 || Math.hypot(x - 10, y - 5) < 2 || ((x === 9 || x === 11) && y === 2) || (x === 5 && y >= 6 && y <= 9);
      if (cat) return (x === 10 && y === 5) ? hex('#7ad070') : hex('#f0a040');
      return mixc(hex('#3a5a7a'), hex('#6a8aaa'), y / 10);
    });
  },
  tatami(t, r) {
    const A = hex('#b8b878'), L = hex('#cccc8c'), E = hex('#3a4a2a');
    fill(t, (x, y) => [x === 0 || x === 15 ? E : mulc(y % 2 ? A : L, 0.95 + r() * 0.08)]);
  },
  rail(t, r) {
    const S = hex('#6a4a2a'), M = hex('#8a9096');
    fill(t, (x, y) => {
      if (x === 3 || x === 12) return [mulc(M, 1.1)];
      if (x === 4 || x === 11) return [mulc(M, 0.8)];
      if (y % 4 < 2 && x >= 1 && x <= 14) return [mulc(S, 0.9 + r() * 0.2)];
      return [[0, 0, 0], 0];
    });
  },
  rug(t, r) {
    fill(t, (x, y) => {
      const e = Math.min(x, y, 15 - x, 15 - y);
      if (e === 0) return [hex('#e8d8b0')];
      if (e === 1) return [hex('#7a1a1a')];
      if (Math.abs(x - 7.5) + Math.abs(y - 7.5) < 4) return [hex((x + y) % 2 ? '#e8c060' : '#2a4a7a')];
      return [mulc(hex(e === 2 ? '#2a4a7a' : '#a8282a'), 0.94 + r() * 0.08)];
    });
  },
  shoji(t, r) {
    const F = hex('#6a4426'), P = hex('#f2ecd8');
    fill(t, (x, y) => [x === 0 || x === 15 || y === 0 || y === 15 || x === 5 || x === 10 || y === 4 || y === 8 || y === 12 ? mulc(F, 0.9 + r() * 0.15) : mulc(P, 0.97 + r() * 0.04), (x === 0 || x === 15 || y === 0 || y === 15 || x === 5 || x === 10 || y % 4 === 0) ? 255 : 235]);
  },
  tv_screen(t, r) {
    fill(t, (x, y) => {
      if (x === 0 || y === 0 || x === 15 || y === 15) return [hex('#1a1c1f')];
      const sky = mixc(hex('#3a6ab0'), hex('#8ac0e8'), y / 12);
      if (y > 9) return [hex(x % 5 === 0 ? '#3a7a2a' : '#4c8a2a')];
      if (Math.hypot(x - 11, y - 4) < 1.8) return [hex('#ffe070')];
      return [mulc(sky, 0.96 + r() * 0.06)];
    });
  },
  tv_frame(t, r) { const A = hex('#25282c'); fill(t, (x, y) => [mulc(A, 0.92 + r() * 0.14)]); },
  porcelain(t, r) { const A = hex('#f2f4f4'); fill(t, (x, y) => [mulc(A, (y === 0 ? 1 : 0.94) + r() * 0.05)]); },
  books(t, r) {
    const C = ['#8a2a22', '#2a4a7a', '#3a6a2a', '#c8a040', '#5a2a6a', '#2a6a6a', '#7a4a2a'].map(hex);
    let x = 0;
    while (x < 16) {
      const w = 1 + Math.floor(r() * 2), h = 9 + Math.floor(r() * 6), c = C[Math.floor(r() * C.length)];
      for (let i = 0; i < w && x < 16; i++, x++) for (let y = 16 - h; y < 16; y++) put(t, x, y, mulc(c, (y === 16 - h + 2 || y === 13 ? 0.7 : 1) * (0.95 + r() * 0.06)));
    }
  },
  vase_blue(t, r) { const A = hex('#2a5aa8'), W0 = hex('#f0f4f8'); fill(t, (x, y) => [((y === 4 || y === 10) || (y > 5 && y < 9 && (x + y) % 4 === 0)) ? W0 : mulc(A, (x < 3 ? 1.12 : 0.95) + r() * 0.05)]); },
  vase_white(t, r) { const A = hex('#eee8dc'); fill(t, (x, y) => [mulc(y === 3 ? hex('#c8a050') : A, (x < 3 ? 1.04 : 0.93) + r() * 0.05)]); },
  bouquet(t, r) {
    const S = hex('#3d7a26');
    for (const [x0, h] of [[4, 10], [7, 13], [10, 11], [12, 8], [6, 7]]) for (let i = 0; i < h; i++) put(t, x0 + (i > h - 3 ? 0 : 0), 15 - i, S);
    for (const [cx, cy, c] of [[4, 5, '#ea5b8c'], [7, 2, '#f6d43c'], [10, 4, '#ffffff'], [12, 7, '#4a7fe0'], [6, 8, '#f2a6c8']]) {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (Math.abs(dx) + Math.abs(dy) < 2) put(t, cx + dx, cy + dy, dx || dy ? hex(c) : hex('#f2c22a'));
    }
  },
  awning_red(t, r) { fill(t, (x, y) => [mulc(hex((x >> 2) % 2 ? '#f4f0e8' : '#c8302a'), 0.94 + r() * 0.08)]); },
  awning_blue(t, r) { fill(t, (x, y) => [mulc(hex((x >> 2) % 2 ? '#f4f0e8' : '#2a6ab0'), 0.94 + r() * 0.08)]); },
  mailbox(t, r) { metal(t, r, '#c8302a', '#e85a4a', '#8a1a14', 0); fill(t, (x, y) => (y >= 5 && y <= 6 && x >= 3 && x <= 12 ? [hex('#2a1a1a')] : null)); },
  darkiron(t, r) { metal(t, r, '#3c4046', '#5a6068', '#23262a', 0.02); },
  brew(t, r) { const A = hex('#5ac83a'), H = hex('#b8f080'); fill(t, (x, y) => [r() < 0.1 ? H : mulc(A, 0.88 + 0.12 * Math.sin(x * 0.9 + y * 0.6))]); },
  paper_lantern(t, r) {
    const A = hex('#e0402a'), H = hex('#ffb070');
    fill(t, (x, y) => [y < 2 || y > 13 ? hex('#2a2a2a') : mulc(mixc(A, H, clamp(1 - Math.abs(x - 7.5) / 8, 0, 1) * 0.6), y % 3 === 0 ? 0.85 : 1)]);
  },
  bonsai(t, r) {
    const T0 = hex('#6a4426'), L = ['#2f6a24', '#4f9236', '#3f7f2c'].map(hex);
    for (let i = 0; i < 9; i++) { put(t, 7 + (i > 4 ? 1 : 0) - (i > 7 ? 2 : 0), 15 - i, T0); put(t, 8 + (i > 4 ? 1 : 0) - (i > 7 ? 2 : 0), 15 - i, mulc(T0, 0.8)); }
    for (const [cx, cy, rr] of [[5, 6, 3], [11, 5, 2.6], [8, 3, 2.4]]) fill(t, (x, y) => (Math.hypot((x - cx) / 1.3, y - cy) < rr * 0.75 ? [L[Math.floor(r() * 3)]] : null));
  },
  flag_cloth(t, r) { fill(t, (x, y) => [mulc(hex(y < 5 ? '#f4f4f4' : y < 11 ? '#2a6ab0' : '#c8302a'), 0.94 + r() * 0.08)]); },
  lampshade(t, r) { const A = hex('#f2dca0'); fill(t, (x, y) => [mulc(A, (y % 4 === 0 ? 0.88 : 1) * (0.95 + r() * 0.06))]); },
  piano_keys(t, r) {
    fill(t, (x, y) => {
      if (y < 6) return [hex('#18181a')];
      if (y < 11 && [1, 3, 6, 8, 10, 13, 15].includes(x)) return [hex('#101012')];
      return [x % 2 ? hex('#f0f0ee') : hex('#d8d8d4')];
    });
  },
  lacquer(t, r) { const A = hex('#1c1c20'); fill(t, (x, y) => [mulc(A, (x + y) % 11 === 0 ? 2.4 : 0.92 + r() * 0.14)]); },
  cake_side(t, r) { fill(t, (x, y) => [y < 3 ? hex('#fbf4ec') : y === 7 || y === 8 ? hex('#e05a7a') : mulc(hex('#c88a50'), 0.92 + r() * 0.1)]); },
  cake_top(t, r) {
    fill(t, (x, y) => [mulc(hex('#fbf4ec'), 0.96 + r() * 0.05)]);
    for (const [x, y] of [[4, 4], [11, 5], [7, 8], [3, 11], [12, 11], [8, 13]]) put(t, x, y, hex('#d8283a'));
  },
  coals(t, r) { fill(t, (x, y) => [r() < 0.35 ? mixc(hex('#ff7a20'), hex('#ffd060'), r()) : mulc(hex('#2a2220'), 0.8 + r() * 0.4)]); },
  toro(t, r) { const A = hex('#9a968c'), n = vnoise(r, 4); fill(t, (x, y) => [mulc(r() < 0.07 ? hex('#5f823a') : A, 0.88 + n(x, y) * 0.16)]); },
  toro_light(t, r) { TEX.toro(t, r); fill(t, (x, y) => (x >= 4 && x <= 11 && y >= 4 && y <= 11 ? [mixc(hex('#ffcf6a'), hex('#fff3c0'), 1 - Math.hypot(x - 7.5, y - 7.5) / 5)] : null)); },
  bin(t, r) { metal(t, r, '#5a7a5a', '#7a9a7a', '#3a5a3a', 0); fill(t, (x, y) => (x % 4 === 1 && y > 2 && y < 14 ? [hex('#3a5a3a')] : null)); },
  stone_dark(t, r) { const A = hex('#5a5a5e'), n = vnoise(r, 4); fill(t, (x, y) => [mulc(A, 0.85 + n(x, y) * 0.2 + r() * 0.06)]); },
});
// ---------- с версии 5: табличка, механизмы, выключенный свет, вагонетка, животные ----------
// буквы 3×5 для подписей на блоках логики
const GLYPH35 = { И: ['1.1', '1.1', '111', '111', '1.1'], Л: ['.11', '1.1', '1.1', '1.1', '1.1'], Н: ['1.1', '1.1', '111', '1.1', '1.1'], Е: ['111', '1..', '11.', '1..', '111'] };
function label35(t, text, ink) {
  const w = text.length * 4 - 1, x0 = Math.floor((16 - w) / 2);
  [...text].forEach((ch, k) => GLYPH35[ch].forEach((row, j) => [...row].forEach((c, i) => { if (c === '1') put(t, x0 + k * 4 + i, 6 + j, ink); })));
}
function logicT(t, r, col, text) {
  const A = hex('#c9c6bd'), C = hex(col);
  fill(t, (x, y) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return [mulc(A, 0.72)];
    if (x >= 1 && x <= 14 && y >= 4 && y <= 12) return [mulc(C, 0.94 + r() * 0.1)];
    return [mulc(A, 0.94 + r() * 0.1)];
  });
  label35(t, text, hex('#ffffff'));
}
function offOf(t, r, name, k) { TEX[name](t, r); for (let i = 0; i < t.length; i += 4) { const g = (t[i] + t[i + 1] + t[i + 2]) / 3; for (let c = 0; c < 3; c++) t[i + c] = (t[i + c] * 0.35 + g * 0.65) * k; } }
Object.assign(TEX, {
  sign_board(t, r) {
    planks(t, r, '#c9a468', '#9c7a44');
    const F = hex('#7a5a30');
    fill(t, (x, y) => (x === 0 || x === 15 || y === 0 || y === 15 ? [mulc(F, 0.9 + r() * 0.2)] : null));
  },
  timer_top(t, r) {
    const A = hex('#b9b4a8'), W = hex('#f4efe2'), K = hex('#2a2c30');
    fill(t, (x, y) => {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d > 6.8) return [mulc(A, 0.9 + r() * 0.12)];
      if (d > 5.7) return [K];
      if ((x === 7 && y >= 3 && y <= 8) || (y === 8 && x >= 7 && x <= 10)) return [hex('#c0392b')];
      if ((Math.abs(x - 7.5) < 0.6 && (y === 2 || y === 13)) || (Math.abs(y - 7.5) < 0.6 && (x === 2 || x === 13))) return [K];
      return [mulc(W, 0.96 + r() * 0.05)];
    });
  },
  logic_and(t, r) { logicT(t, r, '#2f6fb4', 'И'); },
  logic_or(t, r) { logicT(t, r, '#2f8f4a', 'ИЛИ'); },
  logic_not(t, r) { logicT(t, r, '#b4532f', 'НЕ'); },
  sensor_off(t, r) { sensorT(t, r, false); },
  sensor_on(t, r) { sensorT(t, r, true); },
  note_side(t, r) {
    planks(t, r, '#8a4f3a', '#5c3022');
    const F = hex('#4a2418');
    fill(t, (x, y) => (x === 0 || x === 15 || y === 0 || y === 15 ? [mulc(F, 0.9 + r() * 0.2)] : (y >= 6 && y <= 9 && x >= 4 && x <= 11 && y % 2 === 0) ? [mulc(F, 0.8)] : null));
  },
  note_top(t, r) {
    TEX.note_side(t, r);
    const N = hex('#ffe6b0');
    fill(t, (x, y) => {
      if (x === 0 || x === 15 || y === 0 || y === 15) return null;
      if (Math.hypot((x - 5.5) * 0.9, y - 11) < 2 || Math.hypot((x - 10.5) * 0.9, y - 10) < 2 || ((x === 7 || x === 12) && y >= 3 && y <= 10) || (y >= 3 && y <= 4 && x >= 7 && x <= 12)) return [N];
      return [mulc(hex('#7a4230'), 0.92 + r() * 0.14)];
    });
  },
  lift_top(t, r) {
    metal(t, r, '#8f979f', '#b9c0c6', '#5d646b', 0.02);
    const Y = hex('#f2c230'), K = hex('#2b2d30');
    fill(t, (x, y) => {
      const e = Math.min(x, y, 15 - x, 15 - y);
      if (e === 0) return [((x + y) >> 1) % 2 ? Y : K];
      const up = y >= 3 && y <= 6 && Math.abs(x - 7.5) < (y - 2.2), dn = y >= 9 && y <= 12 && Math.abs(x - 7.5) < (12.8 - y);
      return up || dn ? [hex('#f7f3e4')] : null;
    });
  },
  sgate(t, r) {
    const F = hex('#4a4f57'), P = hex('#7d5a34');
    fill(t, (x, y) => {
      if (x === 0 || x === 15 || y === 0 || y === 15 || y === 7 || y === 8) return [mulc(F, 0.9 + r() * 0.2)];
      if (Math.abs((y < 8 ? x : 15 - x) - (y < 8 ? y : y - 8) * 2) < 1.1) return [mulc(F, 1.05)];
      return [mulc(P, (x % 4 === 0 ? 0.75 : 0.95) + r() * 0.1)];
    });
  },
  rail_curve(t, r) {
    // поворот от края +z (низ плитки) к краю +x (правый край): дуги с центром в углу (16, 16)
    const S = hex('#6a4a2a'), M = hex('#8a9096');
    fill(t, (x, y) => {
      const dx = 16 - (x + 0.5), dy = 16 - (y + 0.5), d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) / (Math.PI / 2);
      if (d >= 3 && d < 4) return [mulc(M, 1.1)]; if (d >= 4 && d < 5) return [mulc(M, 0.8)];
      if (d >= 12 && d < 13) return [mulc(M, 1.1)]; if (d >= 11 && d < 12) return [mulc(M, 0.8)];
      if (d >= 1 && d < 15 && (a * 4) % 1 < 0.42) return [mulc(S, 0.9 + r() * 0.2)];
      return [[0, 0, 0], 0];
    });
  },
  rail_station(t, r) {
    TEX.rail(t, r);
    const Y = hex('#e8b020'), K = hex('#d9d4c6');
    fill(t, (x, y) => ((x >= 5 && x <= 10 && y >= 3 && y <= 12) ? [x === 5 || x === 10 || y === 3 || y === 12 ? Y : mulc(K, 0.95 + r() * 0.08)] : null));
  },
  firework(t, r) { const A = hex('#c8322a'), B = hex('#f4e8c8'), C = hex('#2f58b4'); fill(t, (x, y) => { const k = ((x + y) >> 2) % 3; return [mulc(k === 0 ? A : k === 1 ? B : C, 0.94 + r() * 0.1)]; }); },
  fireplace_off(t, r) {
    bricksT(t, r, ['#8a3a26', '#9c4630', '#7a3220'], '#5a4a40');
    fill(t, (x, y) => {
      if (x < 3 || x > 12 || y < 5) return null;
      if (y > 11 && Math.abs(((x + y * 2) % 5) - 2) < 1.2) return [mulc(hex('#4a2f1a'), 0.8 + r() * 0.4)];
      return [mulc(hex('#1c1410'), 0.8 + r() * 0.5)];
    });
  },
  stove_top_on(t, r) {
    TEX.stove_top(t, r);
    for (const [cx, cy] of [[4.5, 4.5], [11, 11]]) fill(t, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d < 3 ? [d > 2.2 ? hex('#ff7a2a') : d > 1.2 ? hex('#d8401a') : hex('#ffb050')] : null; });
  },
  wardrobe_open(t, r) {
    const F = hex('#3a2615'), D0 = hex('#1d130b'), C = ['#b84a3a', '#3a6ab0', '#e8d8b0', '#4a8a4a', '#8a5ab0'].map(hex);
    fill(t, (x, y) => {
      if (x === 0 || x === 15 || y === 0 || y === 15) return [mulc(F, 0.9 + r() * 0.2)];
      if (y === 2) return [hex('#b0a890')];
      if (y >= 3 && y <= 10 && x % 3 !== 0) { const k = C[Math.floor((x - 1) / 3) % 5]; return [mulc(k, (x % 3 === 1 ? 1 : 0.8) * (0.94 + r() * 0.1))]; }
      if (y >= 13 && x >= 2 && x <= 6) return [mulc(hex('#7a4a22'), 0.9 + r() * 0.2)];
      if (y >= 13 && x >= 9 && x <= 13) return [mulc(hex('#d8c8a0'), 0.9 + r() * 0.1)];
      return [D0];
    });
  },
  fridge_open(t, r) {
    const W = hex('#dfe9ee'), S = hex('#9fb4be');
    fill(t, (x, y) => {
      if (x === 0 || x === 15 || y === 0 || y === 15) return [hex('#b7c0c4')];
      if (y === 5 || y === 10) return [S];
      const row = y < 5 ? 0 : y < 10 ? 1 : 2, h = row === 0 ? 5 - y : row === 1 ? 10 - y : 15 - y;
      const it = [[[2, 4, '#e04a3a', 3], [6, 8, '#f0c030', 2], [10, 13, '#ffffff', 3]], [[2, 6, '#e8d090', 2], [8, 9, '#4a9a3a', 4], [11, 13, '#d86a2a', 3]], [[2, 5, '#6ab04a', 3], [7, 10, '#c84a6a', 2], [12, 13, '#5a8ad0', 4]]][row].find((q) => x >= q[0] && x <= q[1] && h <= q[3]);
      return [it ? mulc(hex(it[2]), 0.92 + r() * 0.12) : mulc(W, 0.97 + r() * 0.04)];
    });
  },
  jack_off(t, r) { TEX.jack_face(t, r); for (let i = 0; i < t.length; i += 4) if (t[i] > 240 && t[i + 1] > 170) { t[i] = 58; t[i + 1] = 32; t[i + 2] = 14; } },
  lampshade_off(t, r) { offOf(t, r, 'lampshade', 0.72); },
  lantern_off(t, r) { offOf(t, r, 'lantern', 0.6); },
  paper_lantern_off(t, r) { offOf(t, r, 'paper_lantern', 0.8); },
  coals_off(t, r) { fill(t, (x, y) => [mulc(hex(r() < 0.3 ? '#4a4644' : '#2a2624'), 0.8 + r() * 0.4)]); },
  tv_off(t, r) { fill(t, (x, y) => [x === 0 || y === 0 || x === 15 || y === 15 ? hex('#1a1c1f') : mulc(hex('#2a3038'), 0.9 + (x + y < 13 && x + y > 9 ? 0.35 : 0) + r() * 0.06)]); },
  chest_in(t, r) { fill(t, (x, y) => [x < 1 || y < 1 || x > 14 || y > 14 ? hex('#4a3016') : r() < 0.3 ? mixc(hex('#e8b830'), hex('#fff0a0'), r()) : mulc(hex('#3a2610'), 0.7 + r() * 0.5)]); },
  cart_side(t, r) {
    metal(t, r, '#6a7078', '#949ba3', '#454a50', 0);
    fill(t, (x, y) => ((x === 3 || x === 12 || y === 3 || y === 12) && x > 1 && y > 1 && x < 14 && y < 14 ? [mulc(hex('#4c5259'), 0.95 + r() * 0.1)] : null));
  },
  cart_in(t, r) { fill(t, (x, y) => [mulc(hex('#3a3e44'), 0.85 + r() * 0.2)]); },
  cat_fur(t, r) { const A = hex('#e0944a'), B = hex('#c0702a'); fill(t, (x, y) => [mulc(x % 5 < 2 ? B : A, 0.93 + r() * 0.12)]); },
  cat_face(t, r) {
    TEX.cat_fur(t, r);
    const W = hex('#f6ead8'), K = hex('#20262a'), G = hex('#7ac04a');
    fill(t, (x, y) => {
      if (y >= 9 && x >= 4 && x <= 11) return [y === 9 && (x === 7 || x === 8) ? hex('#e07a7a') : (y === 11 && x >= 6 && x <= 9 ? hex('#a86a5a') : W)];
      if (y >= 5 && y <= 7 && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12))) return [x === 4 || x === 11 ? K : G];
      return null;
    });
  },
  hen_body(t, r) { const n = vnoise(r, 4), A = hex('#f4f0e4'), B = hex('#ddd4be'); fill(t, (x, y) => [mulc(((x + (y >> 1)) % 4 === 0 && y % 3 === 0) ? B : A, 0.92 + n(x, y) * 0.1)]); },
  hen_face(t, r) {
    TEX.hen_body(t, r);
    const K = hex('#1a1a1a');
    for (const x of [3, 4, 11, 12]) for (const y of [4, 5]) put(t, x, y, K);
  },
  hen_yellow(t, r) { fill(t, () => [mulc(hex('#f0a820'), 0.92 + r() * 0.12)]); },
  comb_red(t, r) { fill(t, () => [mulc(hex('#d8362a'), 0.9 + r() * 0.15)]); },
  sheep_wool(t, r) { const v = voronoi(r, 16), A = hex('#f1ede2'); fill(t, (x, y) => { const c = v(x, y); return [mulc(A, 0.86 + Math.min(0.14, c.d1 * 0.05) + r() * 0.04 - (c.d2 - c.d1 < 0.5 ? 0.08 : 0))]; }); },
  sheep_skin(t, r) { fill(t, () => [mulc(hex('#4a3f38'), 0.9 + r() * 0.18)]); },
  sheep_face(t, r) {
    TEX.sheep_skin(t, r);
    const W = hex('#f4f4f0'), K = hex('#141414');
    for (const x of [2, 3, 12, 13]) for (const y of [5, 6, 7]) put(t, x, y, x === 3 || x === 12 ? K : W);
    for (const x of [6, 9]) put(t, x, 12, K);
  },
  fish_a(t, r) { fishT(t, r, '#f07a28', '#fff2e0'); },
  fish_b(t, r) { fishT(t, r, '#3a86c8', '#f4e060'); },
  bfly_a(t, r) { bflyT(t, r, '#f2a020', '#3a1c0a'); },
  bfly_b(t, r) { bflyT(t, r, '#5aa8f0', '#18305a'); },
  bfly_c(t, r) { bflyT(t, r, '#f7f3e6', '#c0a860'); },
  bird(t, r) { const A = hex('#f2f4f5'), G = hex('#8a949c'); fill(t, (x, y) => [mulc(y > 12 ? G : A, 0.94 + r() * 0.08)]); },
});
function sensorT(t, r, on) {
  const F = hex('#5c4630'), S = on ? hex('#31407a') : hex('#8fb3d8'), M = on ? hex('#fff3c0') : hex('#c9d8e6');
  fill(t, (x, y) => {
    if (x < 2 || y < 2 || x > 13 || y > 13) return [mulc(F, 0.9 + r() * 0.2)];
    const d = Math.hypot(x - 7.5, y - 7.5), c = Math.hypot(x - 9.8, y - 6.2);
    if (d < 4.4 && c > 3.6) return [M];
    if (on && ((x === 11 && y === 5) || (x === 10 && y === 8) || (x === 12 && y === 10))) return [hex('#ffffff')];
    return [mulc(S, 0.92 + r() * 0.12)];
  });
}
function fishT(t, r, a, b) { const A = hex(a), B = hex(b); fill(t, (x, y) => [y > 10 ? mulc(B, 0.95) : (x % 6 < 2 ? mulc(B, 0.95 + r() * 0.05) : mulc(A, 0.92 + r() * 0.14))]); }
function bflyT(t, r, a, b) {
  const A = hex(a), B = hex(b);
  fill(t, (x, y) => {
    const d = Math.hypot((x - 7.5) / 8, (y - 7.5) / 8);
    if (d > 1.02) return [[0, 0, 0], 0];
    return [d > 0.82 || Math.hypot(x - 9, y - 5) < 1.4 ? B : mulc(A, 0.94 + r() * 0.1)];
  });
}
function bricksT(t, r, pal, mortar) {
  const P = pal.map(hex), M = hex(mortar), col = {};
  fill(t, (x, y) => {
    const row = y >> 2, off = row & 1 ? 4 : 0;
    if ((y & 3) === 3 || (x + off) % 8 === 0) return [mulc(M, 0.9 + r() * 0.15)];
    const key = row + ':' + Math.floor((x + off) / 8);
    if (!col[key]) col[key] = P[Math.floor(r() * P.length)];
    return [mulc(col[key], 0.9 + r() * 0.16)];
  });
}
function moss(t, r, amount) {
  const n = vnoise(r, 4), M = [hex('#4d6e2c'), hex('#5f823a'), hex('#3f5e24')];
  fill(t, (x, y) => (n(x, y) + r() * 0.25 < amount + 0.12 ? [M[Math.floor(r() * 3)]] : null));
}
function terra(t, r, c) {
  const A = hex(c), n = vnoise(r, 4);
  fill(t, (x, y) => [mulc(A, 0.93 + n(x, y) * 0.08 + (r() - 0.5) * 0.05)]);
}
function chest(t, r, front) {
  planks(t, r, '#a5733a', '#6e4a22');
  const B = hex('#4a3016'), K = hex('#d8b25a');
  fill(t, (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15 || y === 5) return [B];
    if (front && x >= 7 && x <= 8 && y >= 4 && y <= 7) return [y === 7 ? hex('#a8822a') : K];
    return null;
  });
}
function painting(t, r, pic) {
  const F = hex('#6b4826'), G = hex('#c8a050');
  fill(t, (x, y) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return [mulc(F, 0.9 + r() * 0.2)];
    if (x === 1 || y === 1 || x === 14 || y === 14) return [G];
    return [mulc(pic(x, y), 0.95 + r() * 0.08)];
  });
}
function mushroom(t, cap, dots) {
  const C = hex(cap), D0 = hex(dots), S = hex('#ece2cc');
  for (let y = 9; y < 16; y++) { put(t, 7, y, S); put(t, 8, y, mulc(S, 0.85)); }
  for (let y = 4; y <= 9; y++) for (let x = 3; x <= 12; x++) {
    const d = Math.hypot((x - 7.5) / 5, (y - 9) / 5);
    if (d < 1 && y <= 9) put(t, x, y, d > 0.82 ? mulc(C, 0.75) : C);
  }
  for (const [x, y] of [[5, 6], [9, 5], [10, 8], [7, 8]]) put(t, x, y, D0);
}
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
