// ===================== Рисунок подвижного версии 7 (в общий меш 52-life.js) =====================
// Блок в пути (поршень), мост вокруг петли, ступени эскалатора, канатная дорога, аттракционы.
const lt8 = (T) => (T.sky * 15 << 4) | Math.round(T.blk * 15);
function movingBlock(out, x, y, z, id, meta) {
  const T = tAt(x + 0.5, y, z + 0.5, 0), l = lt8(T), b = BL[id];
  if (b.shape === 'cube') boxMesh(out, x, y, z, [0, 0, 0, 16, 16, 16], (f) => cubeTile(b, meta, f), l);
  else shapeMesh(out, G.w, x, y, z, id, meta, l);
}
function bridgeMesh(out, e) {
  const k = smooth(e.t), a = (e.up ? k : 1 - k) * Math.PI / 2, T = tAt(e.pv[0], e.pv[1] + 0.5, e.pv[2], yawOf(e.f ^ 1)), s = e.la === 0 ? T.c : -T.s;
  const at = e.cells[0]; const L = tAt(at[0] + 0.5, e.pv[1], at[2] + 0.5, 0); T.y = e.pv[1]; T.sky = L.sky; T.blk = L.blk; T.rx = a; T.py = 0;
  const ls = e.lanes.map((q) => q[0]), l0 = Math.min(...ls), l1 = Math.max(...ls);
  for (const [l, n] of e.lanes) {
    const x = (l + 0.5) * s; part(out, T, [x - 0.5, -3 / 16, -(n + 1), x + 0.5, 0, -n], 'bridge');
    for (const [q, lim] of [[-0.5, l0], [0.41, l1]]) if (l === lim) { const X = (l + 0.5) * s + (s > 0 ? q : -q - 0.09); part(out, T, [X, 0, -(n + 1), X + 0.09, 1 / 16, -n], 'darkiron'); }
  }
}
function pushMesh(out, e) {
  const k = 1 - smooth(e.t);
  for (const [x, y, z, id, m] of e.cells) movingBlock(out, x - e.d[0] * k, y - e.d[1] * k, z - e.d[2] * k, id, m);
}
function escMesh(out, w, x, y, z, m, t) {
  const f = hface(m), k = var2(m), d = DIRS[f ^ 1], T = tAt(x + 0.5, y + 0.6, z + 0.5, yawOf(f ^ 1)); T.y = y;
  const next = getId(w, x + d[0], y + 1, z + d[2]) === BID.escalator, ph = k === 2 || eco() ? 0 : ((t * ESC_V / 0.5) % 1 + 1) % 1, p = k === 1 ? 1 - ph : ph;
  for (const n of [-1, 0, 1]) {
    const a = Math.max(0, n / 2 + p / 2), b = Math.min(1, n / 2 + p / 2 + 0.5); if (b - a < 0.004) continue;
    const top = n / 2 + p / 2 + 0.5, h = next ? top : Math.min(1, top);
    part(out, T, [-0.5, Math.max(0, h - 0.62), 0.5 - b, 0.5, h, 0.5 - a], { t: 'esc_step', a: 'steel' });
  }
}
// ---------- канатная дорога ----------
const CAB_T = ['boards_red', 'wool_lightblue'];
function cableMesh(out, p, t) {
  const yaw = Math.atan2(-(p.b[0] - p.a[0]), -(p.b[2] - p.a[2])), mv = eco() ? 0 : t;
  for (const s of [p.a, p.b]) {
    const T = tAt(s[0] + 0.5, s[1] + 3, s[2] + 0.5, yaw); T.y = s[1];
    part(out, T, [-0.32, 3.85, -0.32, 0.32, 4.15, 0.32], 'darkiron');
    const Q = { ...T }; // колесо, которое ведёт канат
    for (let k = 0; k < 4; k++) { const a = yaw + mv * CABLE.v / CABLE.side + k * Math.PI / 4; Q.c = Math.cos(a); Q.s = Math.sin(a); part(out, Q, [-1.12, 3.7 + k * 0.003, -0.46, 1.12, 3.82 + k * 0.003, 0.46], k % 2 ? 'steel' : 'boards_red'); }
  }
  const N = clamp(Math.round(p.L / 4), 4, 16);
  for (const q of [-CABLE.side, CABLE.side]) for (let k = 0; k < N; k++) {
    const a = ropeAt(p, k / N, q), b = ropeAt(p, (k + 1) / N, q), h = Math.hypot(b[0] - a[0], b[2] - a[2]), L = Math.hypot(h, b[1] - a[1]), T = tAt(a[0], a[1], a[2], yaw);
    T.sky = Math.max(T.sky, 0.4); T.rx = Math.atan2(b[1] - a[1], h); T.py = 0; part(out, T, [-0.035, -0.035, -L, 0.035, 0.035, 0], 'darkiron');
  }
  for (const k of [0, 1]) {
    const c = cabinAt(p, k, t), T = tAt(c.x, c.y - 1.6, c.z, c.yaw), A = CAB_T[k], P = (b, m) => part(out, T, b, m); T.y = c.y; T.sky = Math.max(T.sky, 0.3);
    P([-0.05, -0.95, -0.05, 0.05, 0.08, 0.05], 'darkiron'); P([-0.72, -1.0, -0.86, 0.72, -0.9, 0.86], A);
    P([-0.66, -3.0, -0.8, 0.66, -2.92, 0.8], 'planks_oak');
    for (const x of [-0.66, 0.58]) { P([x, -2.92, -0.8, x + 0.08, -2.2, 0.8], A); P([x + 0.02, -2.2, -0.72, x + 0.06, -1.0, 0.72], 'glass'); }
    for (const z of [-0.8, 0.72]) { P([-0.58, -2.92, z, 0.58, -2.2, z + 0.08], A); P([-0.58, -2.2, z + 0.02, 0.58, -1.0, z + 0.06], 'glass'); }
    for (const [x, z] of [[-0.66, -0.8], [0.58, -0.8], [-0.66, 0.72], [0.58, 0.72]]) P([x, -2.2, z, x + 0.08, -1.0, z + 0.08], 'steel');
    P([-0.58, -2.55, 0.42, 0.58, -2.46, 0.72], 'planks_birch');
  }
}
// ---------- аттракционы ----------
const RCOL = ['wool_red', 'wool_yellow', 'wool_lightblue', 'wool_lime', 'wool_magenta', 'wool_orange', 'wool_blue', 'wool_white'];
function rideMesh(out, w, i) {
  const [x, y, z] = cellXYZ(i), key = BL[w.id[i]].key, K = RIDE[key], s = rideState(w, i), f = hface(w.meta[i]), on = !!(w.meta[i] & ON), bulb = on ? 'bulb_on' : 'bulb_off', trim = on ? 'ride_trim_on' : 'ride_trim';
  const lit = (T) => { if (on) T.blk = Math.max(T.blk, 0.75); return T; }, base = (h, yaw) => { const T = lit(tAt(x + 0.5, y + h, z + 0.5, yaw)); T.y = y; return T; };
  const glow = (T, b) => { const q = T.blk; if (on) T.blk = 1; part(out, T, b, bulb); T.blk = q; };
  if (key === 'carousel') {
    for (let k = 0; k < 4; k++) {
      const T = base(1.4, -s.a - k * Math.PI / 4), e = k * 0.004;
      part(out, T, [-3.12, 0.02, -1.29, 3.12, 0.3 + e, 1.29], { t: 'ride_floor', a: trim });
      part(out, T, [-3.12, 4.5, -1.29, 3.12, 4.86 + e, 1.29], trim);
      part(out, T, [-2.6, 4.86, -1.07, 2.6, 5.12 + e, 1.07], 'tent_red'); part(out, T, [-1.8, 5.12, -0.75, 1.8, 5.42 + e, 0.75], 'tent_red'); part(out, T, [-0.95, 5.42, -0.4, 0.95, 5.74 + e, 0.4], 'tent_red');
      for (const u of [-3.17, 3.09]) for (const v of [-0.86, 0, 0.86]) glow(T, [u, 4.6, v - 0.06, u + 0.08, 4.74, v + 0.06]);
      if (k < 2) part(out, T, [-0.62, 0.3, -0.62 + k * 0.3, 0.62, 4.5, 0.62 - k * 0.3], k ? 'gold' : 'tent_blue');
    }
    part(out, base(1.4, 0), [-0.09, 5.74, -0.09, 0.09, 6.2, 0.09], 'gold');
    for (let k = 0; k < K.seats; k++) {
      const q = rideSeat(w, i, k), T = lit(tAt(q.x, q.y, q.z, q.yaw)), H = 'horse', c = RCOL[k], P = (b, t, rx, py, pz) => part(out, T, b, t, rx, py, pz);
      if (!(G.mySeat && G.mySeat[0] === i && G.mySeat[1] === k)) P([-0.035, y + 0.3 - q.y, -0.035, 0.035, y + 4.5 - q.y, 0.035], 'gold'); // свой шест не закрывает вид
      P([-0.16, -0.34, -0.42, 0.16, 0, 0.42], H); P([-0.18, -0.06, -0.16, 0.18, 0.03, 0.2], c);
      P([-0.1, -0.12, -0.6, 0.1, 0.36, -0.34], H, 0.35, 0, -0.42); P([-0.11, 0.22, -0.86, 0.11, 0.46, -0.44], { f: 'horse_face', a: H }); P([-0.04, 0.02, -0.44, 0.04, 0.5, -0.32], c, 0.35, 0, -0.42);
      for (const [lx, lz, a] of [[-0.11, -0.34, 0.7], [0.11, -0.34, 0.35], [-0.11, 0.34, -0.6], [0.11, 0.34, -0.3]]) P([lx - 0.05, -0.82, lz - 0.05, lx + 0.05, -0.3, lz + 0.05], H, a, -0.3, lz);
      P([-0.04, -0.4, 0.4, 0.04, -0.02, 0.5], c, -0.4, -0.02, 0.42);
    }
    return;
  }
  const l = DIRS[rotFace(f, 1)], ly = Math.atan2(-l[0], -l[2]);
  if (key === 'ferris') {
    const T = base(3, ly), R0 = K.R; T.y = y + K.cy;
    for (const q of [-1, 1]) for (const a of [-0.42, 0.42]) part(out, T, [q * 0.98 - 0.11, -K.cy - 0.2, -0.13, q * 0.98 + 0.11, 0.1, 0.13], 'steel', a, 0, 0);
    part(out, T, [-1.15, -0.24, -0.24, 1.15, 0.24, 0.24], 'darkiron');
    const seg = R0 * Math.tan(Math.PI / 16) + 0.05;
    for (let k = 0; k < 16; k++) {
      const a = s.a + k * Math.PI / 8;
      for (const q of [-0.56, 0.5]) { part(out, T, [q, -R0 - 0.08, -seg, q + 0.06, -R0 + 0.08, seg], k % 2 ? 'wool_white' : 'boards_red', a, 0, 0); if (k % 2 === 0) part(out, T, [q + 0.01, -R0, -0.045, q + 0.05, 0, 0.045], 'steel', a, 0, 0); }
      if (k % 2 === 0) part(out, T, [-0.6, -R0 - 0.045, -0.045, 0.6, -R0 + 0.045, 0.045], 'darkiron', a, 0, 0);
      const bq = T.blk; if (on) T.blk = 1; for (const q of [-0.64, 0.56]) part(out, T, [q, -R0 - 0.07, -0.07, q + 0.08, -R0 + 0.07, 0.07], bulb, a + Math.PI / 16, 0, 0); T.blk = bq;
    }
    for (let k = 0; k < K.seats; k++) {
      const q = rideSeat(w, i, k), C = lit(tAt(q.x, q.y, q.z, q.yaw)), c = RCOL[k], P = (b, t) => part(out, C, b, t);
      P([-0.62, -0.5, -0.46, 0.62, -0.42, 0.46], 'planks_oak'); P([-0.62, -0.42, 0.38, 0.62, 0.36, 0.46], c); P([-0.62, -0.42, -0.46, 0.62, -0.06, -0.38], c);
      for (const X of [-0.62, 0.54]) { P([X, -0.42, -0.38, X + 0.08, 0.02, 0.38], c); P([X + 0.02, 0.02, -0.03, X + 0.06, 1.3, 0.03], 'darkiron'); P([X + 0.02, 1.36, -0.03, X + 0.06, K.hang + 0.05, 0.03], 'darkiron'); }
      P([-0.5, -0.12, 0.02, 0.5, 0, 0.38], 'planks_birch'); P([-0.74, 1.28, -0.5, 0.74, 1.38, 0.5], c); P([-0.5, 1.38, -0.32, 0.5, 1.46, 0.32], 'wool_white');
    }
    return;
  }
  // качели-лодка
  const T = base(3, ly), a = Math.sin(s.a) * K.amp * s.v, L = K.L; T.y = y + K.py;
  for (const q of [-1, 1]) for (const g of [-0.36, 0.36]) part(out, T, [q * 1.12 - 0.1, -K.py - 0.15, -0.12, q * 1.12 + 0.1, 0.1, 0.12], 'planks_dark', g, 0, 0);
  part(out, T, [-1.35, -0.13, -0.13, 1.35, 0.13, 0.13], 'gold');
  for (const q of [-1.25, 1.17]) glow(T, [q, 0.14, -0.08, q + 0.08, 0.3, 0.08]);
  T.rx = a; T.py = 0;
  const P = (b, t, rx, py, pz) => part(out, T, b, t, rx, py, pz);
  for (const q of [-0.72, 0.66]) for (const g of [-0.4, 0.4]) P([q, -L + 0.35, -0.045, q + 0.06, 0, 0.045], 'darkiron', g, 0, 0);
  P([-0.62, -L, -1.7, 0.62, -L + 0.14, 1.7], 'planks_oak');
  for (const q of [-0.7, 0.6]) P([q, -L, -1.75, q + 0.1, -L + 0.78, 1.75], 'boards_red');
  for (const n of [-1, 1]) {
    const z0 = n < 0 ? -2.25 : 1.7; P([-0.56, -L + 0.16, z0, 0.56, -L + 0.96, z0 + 0.55], 'boards_red'); P([-0.4, -L + 0.5, n < 0 ? -2.6 : 2.2, 0.4, -L + 1.3, n < 0 ? -2.2 : 2.6], 'gold');
    P([-0.18, -L + 1.1, n < 0 ? -2.72 : 2.36, 0.18, -L + 1.75, n < 0 ? -2.36 : 2.72], n < 0 ? 'gold' : 'boards_red');
  }
  P([-0.24, -L + 1.65, -3.05, 0.24, -L + 2.02, -2.4], 'gold');
  for (const n of [-1, 0, 1]) P([-0.6, -L + 0.46, n * 1.05 - 0.2, 0.6, -L + 0.6, n * 1.05 + 0.2], 'planks_birch');
  for (const q of [-0.72, 0.64]) for (const n of [-1.2, -0.4, 0.4, 1.2]) glow(T, [q, -L + 0.8, n - 0.06, q + 0.08, -L + 0.92, n + 0.06]);
}
// всё подвижное версии 7
const ESC_DRAW = 220;
function life7(out, cam, opt) {
  const w = G.w, far = Math.min(cam.fogFar, 220), t = opt.time;
  for (const e of w.ents) if (e.k === 'bridge') bridgeMesh(out, e); else if (e.k === 'push') pushMesh(out, e);
  let esc = null;
  for (const i of w.mech) if (w.id[i] === BID.escalator) { const [x, y, z] = cellXYZ(i), d = Math.hypot(x - cam.pos[0], y - cam.pos[1], z - cam.pos[2]); if (d < far) (esc = esc || []).push([d, x, y, z, w.meta[i]]); }
  if (esc) { if (esc.length > ESC_DRAW) { esc.sort((a, b) => a[0] - b[0]); esc.length = ESC_DRAW; } for (const [, x, y, z, m] of esc) escMesh(out, w, x, y, z, m, t); }
  for (const p of cablePairs(w)) cableMesh(out, p, t);
  if (w.rides.size) { ridesSync(w); for (const i of w.rides) { const [x, , z] = cellXYZ(i); if (Math.hypot(x - cam.pos[0], z - cam.pos[2]) < far) rideMesh(out, w, i); } }
}
// двигается ли что-нибудь из этого само (кадр нужен и без касаний)
const life7Moves = (w) => { if (cablePairs(w).length) return true; for (const i of w.mech) if (w.id[i] === BID.escalator && var2(w.meta[i]) !== 2) return true; return false; };

// ---------- табло и фото ----------
const CLOCK = { text: '', tex: null };
const boardText = (t) => (t ? t : fmtHour(Math.floor(ST.tod * 6) / 6)); // без текста — часы, шаг 10 минут
function boardCanvas(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'), clk = /^\d?\d:\d\d$/.test(text);
  g.fillStyle = '#0d1512'; g.fillRect(0, 0, 256, 128);
  let fs = clk ? 92 : 70; const words = text.split(/\s+/).filter(Boolean); let lines = [text];
  for (; fs > 20; fs -= 3) {
    g.font = '700 ' + fs + 'px ui-monospace, Menlo, Consolas, monospace'; lines = ['']; let ok = true;
    for (const wd of words) { const cur = lines[lines.length - 1], nx = cur ? cur + ' ' + wd : wd; if (g.measureText(nx).width <= 238) lines[lines.length - 1] = nx; else { if (cur) lines.push(wd); else lines[lines.length - 1] = wd; if (g.measureText(wd).width > 238) ok = false; } }
    if (ok && lines.length * fs * 1.06 <= 118) break;
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = clk ? '#ff5a30' : '#4dff88'; g.shadowBlur = 9; g.fillStyle = clk ? '#ff7a4a' : '#7dffac';
  lines.forEach((l, i) => g.fillText(l, 128, 67 + (i - (lines.length - 1) / 2) * fs * 1.06, 242));
  g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < 128; y += 4) g.fillRect(0, y, 256, 1);
  return c;
}
function canvasTex(c, old) {
  const gl = R.gl, tex = old || gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}
function boardTexture(text) {
  if (!text) { const t = boardText(''); if (CLOCK.text !== t || !CLOCK.tex) { CLOCK.tex = canvasTex(boardCanvas(t), CLOCK.tex); CLOCK.text = t; } return CLOCK.tex; }
  const k = 'led:' + text; let r = LIFE.signTex.get(k); if (!r) LIFE.signTex.set(k, r = canvasTex(boardCanvas(text)));
  return r;
}
