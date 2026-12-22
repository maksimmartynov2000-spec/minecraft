// ===================== Формы версии 7 =====================
// Мебель и декор, которые соединяются с такими же соседями; мост, поршень, эскалатор, канатная станция.
// Коробки — «лицом к +z» (f = 4), как в 30-mesh.js; locDir — сторона блока (в той же системе) → грань мира.
const locDir = (d, f) => rotFace(d, ROT_N[f] || 0);
const sameGroup = (w, x, y, z, f, id) => { const n = getId(w, x + DIRS[f][0], y + DIRS[f][1], z + DIRS[f][2]); return n === id || (!!n && !!BL[n].group && BL[n].group === BL[id].group && BL[id].group === 'kit'); };
// сосед в сторону g (грань мира) — из той же группы и повёрнут поперёк: здесь угол
function cornerAt(w, x, y, z, id, f, g) {
  if (!w) return -1;
  const X = x + DIRS[g][0], Z = z + DIRS[g][2], n = getId(w, X, y, Z);
  if (!n || BL[n].shape !== BL[id].shape || (BL[id].group !== 'kit' && n !== id)) return -1;
  const q = hface(getMeta(w, X, y, Z));
  return q >> 1 !== f >> 1 ? q : -1;
}
const BR_T = 3; // толщина моста, в шестнадцатых
function escSteps(f) { return [[0, 0, 0, 16, 8, 16], rotBox([0, 8, 0, 16, 16, 8], f)]; }
// поручни эскалатора: по бокам, где рядом нет другого эскалатора
function escPanels(w, x, y, z, id, meta) {
  const f = hface(meta), out = [];
  const t = (g) => (g === 2 ? TILE.darkiron : TILE.esc_side);
  for (const [d, lo] of [[0, 15], [1, 0]]) {
    const g = locDir(d, f);
    if (w && getId(w, x + DIRS[g][0], y, z + DIRS[g][2]) === id) continue;
    out.push({ b: rotBox([lo, 0, 8, lo + 1, 20, 16], f), tile: t }, { b: rotBox([lo, 0, 0, lo + 1, 28, 8], f), tile: t });
  }
  return out;
}
function shapeBoxes7(w, x, y, z, id, meta, f, on, up, tl, B) {
  const b = BL[id], T = TILE, a = meta & FMASK, R0 = (q) => rotBox(q, f);
  const nb = (g) => !!w && sameGroup(w, x, y, z, g, id);
  switch (b.shape) {
    // ---------- механизмы ----------
    case 'motion': { const fc = on ? T.motion_on : T.motion_off; return [B(orientBox([3, 0, 3, 13, 2, 13], a), one('steel'), { skip: a ^ 1 }), B(orientBox([4, 2, 4, 12, 4, 12], a), (g) => (g === a ? fc : T.steel))]; }
    case 'radio': {
      const lt = one('rad_' + var2(meta) + (on ? '_on' : '_off')), out = [B([2, 0, 3, 14, 5, 13], tl), B([3, 5, 4, 7, 6.4, 8], lt), B([3, 1.4, 13, 13, 3.6, 13.6], lt)];
      if (id === BID.radio_tx) out.push(B([10.4, 5, 7.4, 11.6, 14, 8.6], one('iron')), B([9.6, 14, 6.6, 12.4, 16, 9.4], lt));
      else out.push(B([10.4, 5, 7.4, 11.6, 9, 8.6], one('iron')), B([6.4, 9, 7.6, 15.6, 10, 8.4], one('iron')), B([6.4, 10, 7.6, 7.4, 15, 8.4], one('iron')), B([14.6, 10, 7.6, 15.6, 15, 8.4], one('iron')), B([10.4, 10, 7.6, 11.6, 13, 8.4], lt));
      return out;
    }
    case 'wallbox': { const t = TILE[(on ? b.texOn : b.tex).side]; return [B(R0(b.small ? [5, 5, 0, 11, 11, 1.8] : [4, 3, 0, 12, 13, 1.8]), (g) => (g === f ? t : T.stone_dark))]; }
    case 'board': return [B(R0([0, 3, 0, 16, 13, 2]), one('darkiron')), B(R0([0.8, 4, 2, 15.2, 12, 2.2]), one('stone_dark'))];
    case 'bridge': {
      // f — сторона петли. Опущен: доски вровень с верхом ячейки; поднят: стоят стеной у петли (44c-move.js)
      const n = (g) => { const d = DIRS[g], X = x + d[0], Y = y + d[1], Z = z + d[2]; return !!w && getId(w, X, Y, Z) === id && (getMeta(w, X, Y, Z) & (FMASK | UP)) === (meta & (FMASK | UP)); };
      const L = n(locDir(0, f)), Q = n(locDir(1, f)), out = [];
      out.push(B(R0(up ? [0, 0, 16 - BR_T, 16, 16, 16] : [0, 16 - BR_T, 0, 16, 16, 16]), one('bridge')));
      if (!L) out.push(B(R0(up ? [14.6, 0, 15 - BR_T, 16, 16, 16 - BR_T] : [14.6, 16, 0, 16, 17, 16]), one('darkiron')));
      if (!Q) out.push(B(R0(up ? [0, 0, 15 - BR_T, 1.4, 16, 16 - BR_T] : [0, 16, 0, 1.4, 17, 16]), one('darkiron')));
      return out;
    }
    case 'piston': {
      const pf = PIS_F(meta), body = B(orientBox([0, 0, 0, 16, 12, 16], pf), one('cobble')), rod = B(orientBox([6, 12, 6, 10, 16, 10], pf), one('planks_oak'));
      return on ? [body, rod, B(orientBox([4, 12, 4, 12, 13, 12], pf), one('iron'))] : [body, B(orientBox([0, 12.6, 0, 16, 16, 16], pf), (g) => (g === pf ? T.piston_top : T.planks_oak)), B(orientBox([1, 12, 1, 15, 12.6, 15], pf), one('darkiron'))];
    }
    case 'pistonhead': { const pf = PIS_F(meta); return [B(orientBox([0, 12.6, 0, 16, 16, 16], pf), (g) => (g === pf ? T.piston_top : T.planks_oak)), B(orientBox([6, 0, 6, 10, 12.6, 10], pf), one('planks_oak'))]; }
    case 'escalator': return escSteps(f).map((q) => B(q, (g) => (g === 2 ? T.esc_step : T.steel))).concat(escPanels(w, x, y, z, id, meta));
    case 'cable': { const s = one('steel'), out = [B([2, 0, 2, 14, 3, 14], one('concrete_gray'))]; for (let k = 0; k < 4; k++) out.push(B([6, k * 16 + (k ? 0 : 3), 6, 10, k * 16 + 16, 10], s)); return out; }
    case 'ridebase': return [B([1, 0, 1, 15, 4, 15], one('steel')), B([3, 4, 3, 13, 12, 13], tl), B([6, 12, 6, 10, 15, 10], one(on ? 'tip_on' : 'tip_off'))];
    // ---------- соединяющаяся мебель ----------
    case 'ltable': {
      const px1 = nb(0), nx1 = nb(1), pz1 = nb(4), nz1 = nb(5), out = [B([0, 13, 0, 16, 16, 16])];
      const mid = (px1 && nx1 && (x & 3) === 1) || (pz1 && nz1 && (z & 3) === 1); // у очень длинного стола — ножки и в середине
      for (const [lx, lz, qx, qz] of [[13, 13, px1, pz1], [1, 13, nx1, pz1], [13, 1, px1, nz1], [1, 1, nx1, nz1]]) if ((!qx && !qz) || (mid && !(qx && qz))) out.push(B([lx, 0, lz, lx + 2, 13, lz + 2]));
      return out;
    }
    case 'csofa': {
      const L = locDir(1, f), Q = locDir(0, f), g = cornerAt(w, x, y, z, id, f, f), wood = one('planks_dark');
      const out = [B([0, 2, 0, 16, 5.4, 16]), B(R0([0, 8, 0, 16, 15.4, 4]))];
      // подушка: чуть меньше ячейки — виден шов
      out.push(B(R0([0.25, 5.4, 4, 15.75, 8, 15.7])));
      const back = (side) => B(R0(side === 0 ? [12, 8, 4, 16, 15.4, 16] : [0, 8, 4, 4, 15.4, 16]));
      const arm = (side) => B(R0(side === 0 ? [13.4, 8, 4, 16, 11.4, 16] : [0, 8, 4, 2.6, 11.4, 16]));
      let l0 = nb(Q), l1 = nb(L);
      if (g >= 0) { const s = (g ^ 1) === Q ? 0 : 1; out.push(back(s)); if (s === 0) l0 = true; else l1 = true; }
      if (!l0) out.push(arm(0)); if (!l1) out.push(arm(1));
      for (const q of [[1, 0, 1, 3, 2, 3], [13, 0, 1, 15, 2, 3], [1, 0, 13, 3, 2, 15], [13, 0, 13, 15, 2, 15]]) out.push(B(R0(q), wood));
      return out;
    }
    case 'kit': {
      const cr = cornerAt(w, x, y, z, id, f, f) >= 0, fr = T[b.front], tp = b.key[4] === 'w' ? T.granite_polished : T.planks_birch;
      const out = [B(R0(cr ? [0, 1.6, 0, 16, 14, 16] : [0, 1.6, 0, 16, 14, 15]), (g) => (g === f && !cr ? fr : tl(g))), B(R0(cr ? [0, 0, 0, 16, 1.6, 16] : [0, 0, 0, 16, 1.6, 13.4]), one('darkiron'))];
      const ct = () => tp;
      if (b.kit === 'sink') out.push(B(R0([0, 14, 0, 16, 16, 4]), ct), B(R0([0, 14, 13, 16, 16, 16]), ct), B(R0([0, 14, 4, 2.6, 16, 13]), ct), B(R0([13.4, 14, 4, 16, 16, 13]), ct), B(R0([2.6, 14, 4, 13.4, 14.5, 13]), one('steel')), B(R0([7.3, 16, 1.6, 8.7, 20, 3]), one('iron')), B(R0([7.3, 19, 3, 8.7, 20, 7]), one('iron')));
      else out.push(B([0, 14, 0, 16, 16, 16], b.kit === 'stove' ? (g) => (g === 2 ? (on ? T.stove_top_on : T.stove_top) : T.stone_dark) : ct));
      return out;
    }
    case 'kitup': return [B(R0([0, 1, 0, 16, 16, 8]), (g) => (g === f ? T[b.front] : tl(g)))];
    case 'bar': {
      const out = [B([3, 0, 3, 13, 14.5, 13]), B([0, 14.5, 0, 16, 16, 16], one('planks_birch'))], arm = { 0: [13, 0, 3, 16, 14.5, 13], 1: [0, 0, 3, 3, 14.5, 13], 4: [3, 0, 13, 13, 14.5, 16], 5: [3, 0, 0, 13, 14.5, 3] };
      for (const g of w ? HF.filter(nb) : [0, 1]) out.push(B(arm[g]));
      return out;
    }
    case 'lbench': {
      const ok = (d) => { const g = locDir(d, f); return nb(g) && hface(getMeta(w, x + DIRS[g][0], y, z + DIRS[g][2])) >> 1 === f >> 1; };
      const l0 = ok(0), l1 = ok(1), out = [B(R0([0, 6.4, 3, 16, 8, 13]))];
      if (!l0) out.push(B(R0([12.6, 0, 4, 14.4, 6.4, 12]), one('planks_dark')));
      if (!l1) out.push(B(R0([1.6, 0, 4, 3.4, 6.4, 12]), one('planks_dark')));
      if (l0 || l1) out.push(B(R0([l1 ? 0 : 3.4, 3, 7.4, l0 ? 16 : 12.6, 4, 8.6]), one('planks_dark')));
      return out;
    }
    case 'bigrug': {
      const t = T[b.tex.side], e = T[b.tex.side + '_b'], q = { 0: nb(0), 1: nb(1), 4: nb(4), 5: nb(5) }, k = 3;
      const X0 = q[1] ? 0 : k, X1 = q[0] ? 16 : 16 - k, Z0 = q[5] ? 0 : k, Z1 = q[4] ? 16 : 16 - k, out = [B([X0, 0, Z0, X1, 1, Z1], () => t)], E = () => e;
      if (!q[5]) out.push(B([0, 0, 0, 16, 1, k], E)); if (!q[4]) out.push(B([0, 0, 16 - k, 16, 1, 16], E));
      if (!q[1]) out.push(B([0, 0, Z0, k, 1, Z1], E)); if (!q[0]) out.push(B([16 - k, 0, Z0, 16, 1, Z1], E));
      return out;
    }
    case 'art': case 'photo': return [B(orientBox([0, 0, 0, 16, 1.2, 16], a), (g) => (g === a ? T[b.tex.side] : T.planks_dark), { skip: a ^ 1 })];
    case 'decal': return [B([0, 0, 0, 16, 0.4, 16], (g) => (g === 2 ? T[b.tex.side] : -1))];
    default: return [];
  }
}
const PIS_F = (m) => { const f = m & FMASK; return f < 6 ? f : 2; };
// ---------- одна картина на несколько ячеек ----------
// Прямоугольник из связных ячеек одного вида на одной стене: {x0, y0 — левый нижний угол (если смотреть на картину), n, m — ширина и высота, cells}
const ART_MAX = 64;
function artGroup(w, x, y, z) {
  const id = getId(w, x, y, z), f = getMeta(w, x, y, z) & FMASK, ax = f < 2 ? 2 : 0; // вдоль чего тянется стена: z или x
  const seen = new Set([idx(x, y, z)]), q = [[x, y, z]], cells = [];
  while (q.length && cells.length < ART_MAX) {
    const c = q.shift(); cells.push(c);
    for (const [s, u] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [c[0] + (ax === 0 ? s : 0), c[1] + u, c[2] + (ax === 2 ? s : 0)];
      if (!inb(n[0], n[1], n[2])) continue;
      const i = idx(n[0], n[1], n[2]);
      if (seen.has(i) || w.id[i] !== id || (w.meta[i] & FMASK) !== f) continue;
      seen.add(i); q.push(n);
    }
  }
  const s = cells.map((c) => c[ax]), v = cells.map((c) => c[1]), s0 = Math.min(...s), s1 = Math.max(...s), y0 = Math.min(...v), y1 = Math.max(...v);
  return { f, ax, s0, s1, y0, y1, n: s1 - s0 + 1, m: y1 - y0 + 1, cells, right: f === 4 || f === 1 ? 1 : -1 }; // right: куда растёт «вправо» для смотрящего на картину
}
// место ячейки в картине: i — слева направо, j — сверху вниз
const artIJ = (g, x, y, z) => { const s = g.ax === 0 ? x : z; return [g.right > 0 ? s - g.s0 : g.s1 - s, g.y1 - y]; };
// прямоугольник на стене: u — слева направо, v — сверху вниз (0…1 по ячейке), d — от стены
function wallPt(f, x, y, z, u, v, d) {
  const Y = y + 1 - v;
  return f === 4 ? [x + u, Y, z + d] : f === 5 ? [x + 1 - u, Y, z + 1 - d] : f === 0 ? [x + d, Y, z + 1 - u] : [x + 1 - d, Y, z + u];
}
function artMesh(out, w, x, y, z, id, meta, l, cw) {
  const b = BL[id], f = hface(meta), sky = (l >> 4) / 15, blk = (l & 15) / 15;
  let g = null, i = 0, j = 0, n = 1, m = 1;
  if (cw) { g = artGroup(w, x, y, z); [i, j] = artIJ(g, x, y, z); n = g.n; m = g.m; }
  const quad = (tile, u0, v0, u1, v1, tu0, tv0, tu1, tv1, d) => {
    const p = [[u0, v1, tu0, tv1], [u1, v1, tu1, tv1], [u1, v0, tu1, tv0], [u0, v0, tu0, tv0]].map(([u, v, tu, tv]) => { const [X, Y, Z] = wallPt(f, x, y, z, u, v, d), [U, V] = tileUV(tile, tu, tv); return [X, Y, Z, U, V, sky, blk, 0.96]; });
    out.quad(p, false);
  };
  if (b.art) {
    // рисунок 3 × 2 плитки растянут на всю картину: режем по границам плиток
    const U = (k) => (i + k) / n * 3, V = (k) => (j + k) / m * 2, cut = (a, b0) => { const o = [a]; for (let k = Math.floor(a) + 1; k < b0 - 1e-6; k++) o.push(k); o.push(b0); return o; };
    const us = cut(U(0), U(1)), vs = cut(V(0), V(1));
    for (let p = 0; p + 1 < us.length; p++) for (let q = 0; q + 1 < vs.length; q++) {
      const tx = Math.min(2, Math.floor(us[p] + 1e-6)), ty = Math.min(1, Math.floor(vs[q] + 1e-6)), t = TILE[b.art + (ty * 3 + tx)], u = (s) => (s / 3 * n) - i, v = (s) => (s / 2 * m) - j;
      quad(t, u(us[p]), v(vs[q]), u(us[p + 1]), v(vs[q + 1]), us[p] - tx, vs[q] - ty, us[p + 1] - tx, vs[q + 1] - ty, 1 / 16);
    }
  } else quad(TILE.photo_empty, 0, 0, 1, 1, 0, 0, 1, 1, 1 / 16);
  // рамка — по внешнему краю
  const edge = (di, dj) => { if (!g) return true; const X = x + (g.ax === 0 ? di * g.right : 0), Z = z + (g.ax === 2 ? di * g.right : 0); return !(getId(w, X, y - dj, Z) === id && (getMeta(w, X, y - dj, Z) & FMASK) === f); };
  const fr = b.frame === 'gold' ? TILE.gold : TILE.planks_dark, ft = () => fr, W0 = 1.1, D0 = 1.8;
  const bx = (q) => boxMesh(out, x, y, z, rotBox(q, f), ft, l, f ^ 1, null, cw);
  // смотрящий стоит со стороны +z: слева у него −x
  if (edge(-1, 0)) bx([0, 0, 0, W0, 16, D0]);
  if (edge(1, 0)) bx([16 - W0, 0, 0, 16, 16, D0]);
  if (edge(0, -1)) bx([0, 16 - W0, 0, 16, 16, D0]);
  if (edge(0, 1)) bx([0, 0, 0, 16, W0, D0]);
}
// у картины или фото поменялась ячейка — перерисовать весь прямоугольник
function groupDirty(w, x, y, z) {
  for (const d of [[0, 0, 0], ...DIRS]) {
    const X = x + d[0], Y = y + d[1], Z = z + d[2], n = getId(w, X, Y, Z);
    if (!n || BL[n].group !== 'art') continue;
    const g = artGroup(w, X, Y, Z), a = g.cells;
    markBox(Math.min(...a.map((c) => c[0])), g.y0, Math.min(...a.map((c) => c[2])), Math.max(...a.map((c) => c[0])), g.y1, Math.max(...a.map((c) => c[2])));
  }
}
