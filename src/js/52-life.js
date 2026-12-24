// ===================== Живой мир: погода и время, животные и вагонетки на экране, дым, дождь, рыбки, светлячки =====================
// Движение животных, вагонеток и лифта — в 44-ents.js, время и цвета неба — в 21-sky.js; здесь — рисунок и «мелочь», которая живёт
// только на экране (в мир не сохраняется). В режиме экономии батареи всё это замирает: кадр рисуется, только когда что-то изменилось.
const WX = { cover: 0, rain: 0, snowf: 0, snow: 0, wet: 0, now: 'clear', wind: 0, t: 0 };
const LIFE = {
  dots: [], emit: [], emitAt: 0, bugs: [], fish: [], flies: [], falls: [], findAt: 0, signTex: new Map(),
  buf: null, dotBuf: null, mesh: null, arr: new Float32Array(42 * 256), n: 0,
};
const DOT_MAX = 900;
const eco = () => ST.eco === true;
const reduced = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

// ---------- время и погода ----------
// сразу или плавно (солнце пробегает по небу) поставить час
function setTod(h, ms) {
  h = hourNorm(h);
  if (!ms) { ST.todAnim = null; ST.tod = h; } else { const from = hourNorm(ST.tod); let d = h - from; if (d <= 0) d += 24; ST.todAnim = { from, d, to: h, t0: now(), ms }; }
  need();
}
// раз в кадр; true — картинка изменилась
function skyTick(dt) {
  let ch = false;
  if (ST.todAnim) {
    const a = ST.todAnim, k = clamp((now() - a.t0) / a.ms, 0, 1);
    ST.tod = hourNorm(a.from + a.d * smooth(k)); ch = true;
    if (k >= 1) { ST.tod = a.to; ST.todAnim = null; }
  } else if (ST.timeGo && !ST.photo) {
    ST.tod = hourNorm(ST.tod + todRate(ST.tod) * dt);
    if (Math.abs(ST.tod - (ST.todDrawn || 0)) > (eco() ? 0.1 : 0.01)) ch = true;
  }
  WX.t += dt;
  const want = ST.wx === 'auto' ? autoWeather(WX.t, G.w ? G.w.seed : 1, G.w && G.w.type) : ST.wx;
  if (want !== WX.now) { WX.now = want; ch = true; }
  const go = (k, to, sp) => { const d = to - WX[k]; if (Math.abs(d) < 0.002) { if (d) { WX[k] = to; ch = true; } return; } WX[k] += clamp(d, -dt * sp, dt * sp); ch = true; };
  const wet = want !== 'clear';
  go('cover', wet ? 1 : 0, 0.4);
  go('rain', want === 'rain' && WX.cover > 0.6 ? 1 : 0, 0.5); go('snowf', want === 'snow' && WX.cover > 0.6 ? 1 : 0, 0.5);
  go('snow', want === 'snow' && WX.cover > 0.6 ? 1 : 0, want === 'snow' ? 0.09 : 0.14); go('wet', WX.rain > 0.5 ? 1 : 0, 0.3);
  if (!eco()) WX.wind += dt * 2.2;
  G.dark = dayOf(ST.tod) * (1 - 0.25 * WX.cover) < 0.35;
  return ch;
}
// погода сразу на месте (мир открыли; снимок)
function wxJump() {
  WX.t = 0; WX.now = ST.wx === 'auto' ? 'clear' : ST.wx;
  const s = WX.now === 'snow', r = WX.now === 'rain';
  WX.cover = s || r ? 1 : 0; WX.rain = r ? 1 : 0; WX.snowf = s ? 1 : 0; WX.snow = s ? 1 : 0; WX.wet = r ? 1 : 0;
  G.dark = dayOf(ST.tod) * (1 - 0.25 * WX.cover) < 0.35;
}
const skyOpt = () => ({ sky: skyAt(ST.tod, WX.cover), cov: 0.26 + 0.74 * WX.cover, wind: WX.wind, snow: WX.snow, wet: WX.wet, rain: WX.rain, snowf: WX.snowf, time: ST.time });

// ---------- точки: дым, брызги, искры ----------
function dot(p) { if (LIFE.dots.length < DOT_MAX) LIFE.dots.push(p); }
const rnd = (a, b) => a + Math.random() * (b - a);
function smokeAt(x, y, z, k) { dot({ x: x + rnd(-0.12, 0.12), y, z: z + rnd(-0.12, 0.12), vx: rnd(0.1, 0.3), vy: rnd(0.6, 0.95) * k, vz: rnd(-0.05, 0.12), g: 0, life: 0, max: rnd(2.2, 3.4) * k, s0: 0.1 * k, s1: 0.42 * k, c: Math.random() < 0.5 ? [0.72, 0.72, 0.74] : [0.6, 0.6, 0.63], a: 0.5 }); }
function fireworkAt(x, y, z) {
  const pal = [[1, 0.35, 0.3], [1, 0.8, 0.25], [0.4, 0.8, 1], [0.5, 1, 0.5], [0.95, 0.5, 1], [1, 1, 0.95]];
  const c = pal[Math.floor(Math.random() * pal.length)], c2 = pal[Math.floor(Math.random() * pal.length)];
  dot({ x: x + 0.5, y: y + 0.9, z: z + 0.5, vx: rnd(-0.7, 0.7), vy: rnd(14, 17), vz: rnd(-0.7, 0.7), g: 5, life: 0, max: rnd(1.1, 1.45), s0: 0.13, s1: 0.13, c: [1, 0.9, 0.6], a: 1, glow: true, rocket: true, c1: c, c2 });
}
function burst(p) {
  const n = 84, ring = Math.random() < 0.35;
  for (let i = 0; i < n; i++) {
    const u = ring ? rnd(-0.08, 0.08) : rnd(-1, 1), a = Math.random() * 6.283, q = Math.sqrt(1 - u * u), v = ring ? 8.5 : rnd(5, 8.5);
    dot({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * q * v, vy: u * v, vz: Math.sin(a) * q * v, g: 3.2, drag: 1.5, life: 0, max: rnd(1.1, 1.9), s0: 0.17, s1: 0.05, c: Math.random() < 0.6 ? p.c1 : p.c2, a: 1, glow: true, tw: Math.random() * 9 });
  }
  sfx('boom', null, Math.hypot(p.x - camNow().pos[0], p.y - camNow().pos[1], p.z - camNow().pos[2]));
}
// рисунки из точек: сердечко и нота
const GLYPHS = { heart: ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'], note: ['..XX', '..X.', '..X.', 'XXX.', 'XX..'], zzz: ['XXX', '..X', '.X.', 'X..', 'XXX'] };
function glyphDot(kind, x, y, z, c, s) { dot({ x, y, z, vx: rnd(-0.15, 0.15), vy: rnd(0.55, 0.8), vz: rnd(-0.15, 0.15), g: 0, life: 0, max: 1.5, s0: s || 0.05, s1: s || 0.05, c, a: 1, glyph: GLYPHS[kind], glow: true }); }
function dotsStep(dt) {
  const l = LIFE.dots, born = [];
  let k = 0;
  for (const p of l) {
    p.life += dt;
    if (p.life >= p.max || (p.floor !== undefined && p.y < p.floor && p.vy < 0)) { if (p.rocket) born.push(p); continue; }
    p.vy -= p.g * dt;
    if (p.drag) { const q = Math.exp(-p.drag * dt); p.vx *= q; p.vy *= q; p.vz *= q; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    if (p.rocket && Math.random() < dt * 60) born.push({ trail: true, x: p.x, y: p.y, z: p.z });
    l[k++] = p;
  }
  l.length = k;
  for (const b of born) { if (b.trail) dot({ x: b.x, y: b.y, z: b.z, vx: rnd(-0.3, 0.3), vy: rnd(-1.5, -0.4), vz: rnd(-0.3, 0.3), g: 1, life: 0, max: 0.45, s0: 0.08, s1: 0.02, c: [1, 0.7, 0.35], a: 0.9, glow: true }); else burst(b); }
}

// ---------- что вокруг: где дымит, где цветы, вода и трава ----------
function focusPt() { return CAM.mode === 'walk' ? [CAM.p.x, CAM.p.y + 1, CAM.p.z] : [CAM.t[0], CAM.t[1], CAM.t[2]]; }
const FLOWERS = new Set(BL.filter((b) => b.shape === 'cross' && /tulip|daisy|cornflower|peony|flower|lavender|rose|snowdrop|dandelion/.test(b.key)).map((b) => b.id));
function lifeFind(t) {
  const w = G.w, f = focusPt(), S = WX;
  if (t > LIFE.emitAt) {
    LIFE.emitAt = t + 600;
    const list = [];
    for (const i of w.mech) {
      const id = w.id[i], on = !!(w.meta[i] & ON);
      const k = id === BID.fireplace || id === BID.grill ? (on ? '' : 'smoke') : id === BID.fountain ? (on ? 'water' : '') : id === BID.stove ? (on ? 'steam' : '') : BL[id].fx === 'smoke' ? (BL[id].sw && on ? '' : 'smoke') : '';
      if (!k) continue;
      const [x, y, z] = cellXYZ(i), d = Math.hypot(x - f[0], z - f[2]);
      if (d < 90) list.push({ k, id, x, y, z, d, a: Math.random() });
    }
    list.sort((p, q) => p.d - q.d); LIFE.emit = list.slice(0, 16);
    fallsFind(f);
    for (const o of LIFE.falls) LIFE.emit.push({ k: 'fall', id: BID.water, x: o[0], y: o[1], z: o[2], a: Math.random() });
  }
  if (t < LIFE.findAt) return;
  LIFE.findAt = t + 500;
  const day = !G.dark, clear = S.rain < 0.2 && S.snowf < 0.2, near = (o, r) => Math.hypot(o.x - f[0], o.z - f[2]) < r;
  LIFE.bugs = day && clear ? LIFE.bugs.filter((o) => near(o, 34) && FLOWERS.has(getId(w, Math.floor(o.x), o.y, Math.floor(o.z)))) : [];
  LIFE.flies = !day && clear ? LIFE.flies.filter((o) => near(o, 26)) : [];
  LIFE.fish = LIFE.fish.filter((o) => near(o, 44) && getId(w, Math.floor(o.x), Math.floor(o.y), Math.floor(o.z)) === BID.water);
  for (let n = 0; n < 70; n++) {
    const r = rnd(1, 30), a = Math.random() * 6.283, x = Math.floor(f[0] + Math.cos(a) * r), z = Math.floor(f[2] + Math.sin(a) * r);
    if (x < 1 || z < 1 || x > W - 2 || z > D - 2) continue;
    const y = topOf(w, x, z) - 1, id = getId(w, x, y, z);
    if (day && clear && LIFE.bugs.length < 8 && FLOWERS.has(id) && !LIFE.bugs.some((o) => Math.floor(o.x) === x && Math.floor(o.z) === z)) LIFE.bugs.push({ x: x + 0.5, y, z: z + 0.5, p: Math.random() * 99, v: Math.floor(Math.random() * 3) });
    if (!day && clear && LIFE.flies.length < 18 && r < 22 && (id === BID.grass || BL[id].shape === 'cross')) LIFE.flies.push({ x: x + 0.5, y: y + rnd(1.2, 2.4), z: z + 0.5, p: Math.random() * 99 });
    if (LIFE.fish.length < 12 && id === BID.water && getId(w, x, y - 1, z) === BID.water && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([q, s]) => getId(w, x + q, y - 1, z + s) === BID.water)) LIFE.fish.push({ x: x + 0.5, y: y - rnd(0.3, 0.7), z: z + 0.5, p: Math.random() * 99, r: rnd(0.5, 1), s: Math.random() < 0.5 ? 1 : -1, v: Math.floor(Math.random() * 2) });
  }
}
// водопад: столб воды в три блока и выше с открытым боком; брызги — там, где он падает. Ищем наугад, найденное помним
function fallFoot(w, x, z) {
  let y = topOf(w, x, z) - 1; if (getId(w, x, y, z) !== BID.water) return -1;
  const open = (Y) => HF.some((g) => { const X = x + DIRS[g][0], Z = z + DIRS[g][2]; return inb(X, Y, Z) && getId(w, X, Y, Z) === 0; });
  y--; let n = 0;
  while (y > 0 && getId(w, x, y, z) === BID.water && open(y)) { y--; n++; }
  return n >= 3 ? y + 1 : -1;
}
function fallsFind(f) {
  const w = G.w, l = LIFE.falls = LIFE.falls.filter((o) => Math.hypot(o[0] - f[0], o[2] - f[2]) < 80 && fallFoot(w, o[0], o[2]) === o[1]);
  for (let n = 0; n < 60 && l.length < 8; n++) {
    const near = l.length && Math.random() < 0.5 ? l[0] : null, r = near ? 3 : rnd(0, 60), a = Math.random() * 6.283;
    const x = Math.floor((near ? near[0] : f[0]) + Math.cos(a) * r), z = Math.floor((near ? near[2] : f[2]) + Math.sin(a) * r);
    if (x < 1 || z < 1 || x > W - 2 || z > D - 2 || l.some((o) => o[0] === x && o[2] === z)) continue;
    const y = fallFoot(w, x, z); if (y > 0) l.push([x, y, z]);
  }
}
function emitStep(dt) {
  for (const e of LIFE.emit) {
    e.a += dt * (e.k === 'fall' ? 12 : e.k === 'water' ? 34 : e.k === 'steam' ? 1.4 : 2.4);
    while (e.a >= 1) {
      e.a -= 1;
      if (e.k === 'fall') { const a = Math.random() * 6.283, v = rnd(0.3, 1.1); dot({ x: e.x + 0.5 + Math.cos(a) * 0.55, y: e.y + 0.1, z: e.z + 0.5 + Math.sin(a) * 0.55, vx: Math.cos(a) * v, vy: rnd(0.8, 2.4), vz: Math.sin(a) * v, g: 4, life: 0, max: rnd(0.6, 1.1), s0: 0.06, s1: 0.16, c: [0.92, 0.97, 1], a: 0.55 }); continue; }
      if (e.k === 'water') { const a = Math.random() * 6.283, v = rnd(0.5, 1.05); dot({ x: e.x + 0.5, y: e.y + 0.86, z: e.z + 0.5, vx: Math.cos(a) * v, vy: rnd(3, 3.7), vz: Math.sin(a) * v, g: 9.5, life: 0, max: 1.4, s0: 0.05, s1: 0.045, c: Math.random() < 0.4 ? [0.85, 0.94, 1] : [0.45, 0.68, 0.95], a: 0.85, floor: e.y + 0.42 }); }
      else if (e.id === BID.fireplace) smokeAt(e.x + 0.5, topOf(G.w, e.x, e.z) + 0.05, e.z + 0.5, 1);
      else smokeAt(e.x + 0.5, e.y + (e.id === BID.firepit ? 0.7 : 1.02), e.z + 0.5, e.id === BID.stove || e.id === BID.grill ? 0.55 : 0.9);
    }
  }
}
// всё на dt; true — есть чему двигаться на экране
function lifeTick(dt, t) {
  const w = G.w, who = CAM.mode === 'walk' ? CAM.p : null, live = !eco();
  w.petsOff = ST.pets === false;
  w.folkOff = ST.folk === false;
  const h = ST.tod;
  let mv = entsStep(w, dt, who, { pets: live && !w.petsOff, folk: live && !w.folkOff, night: h >= 20.8 || h < 6.3, rain: WX.rain > 0.5 });
  if (LIFE.dots.length) { dotsStep(dt); mv = true; }
  if (!live && !mv && cablePairs(w).length) mv = true; // кабинки идут и в экономном режиме
  if (!live) return mv;
  lifeFind(t); emitStep(dt); entsFx(dt);
  return true;
}
function lifeReset() { LIFE.dots.length = 0; LIFE.emit = []; LIFE.bugs = []; LIFE.fish = []; LIFE.flies = []; LIFE.falls = []; LIFE.emitAt = LIFE.findAt = 0; }

// ---------- рисунок: коробочки с поворотом ----------
function lifeSetup() { const gl = R.gl; LIFE.buf = gl.createBuffer(); LIFE.dotBuf = gl.createBuffer(); LIFE.signTex.clear(); CLOCK.tex = null; PHOTO.tex.clear(); LIFE.signBuf = gl.createBuffer(); }
const QF = [
  (b) => [[b[3], b[4], b[5]], [b[3], b[4], b[2]], [b[3], b[1], b[2]], [b[3], b[1], b[5]]],
  (b) => [[b[0], b[4], b[2]], [b[0], b[4], b[5]], [b[0], b[1], b[5]], [b[0], b[1], b[2]]],
  (b) => [[b[0], b[4], b[2]], [b[3], b[4], b[2]], [b[3], b[4], b[5]], [b[0], b[4], b[5]]],
  (b) => [[b[0], b[1], b[5]], [b[3], b[1], b[5]], [b[3], b[1], b[2]], [b[0], b[1], b[2]]],
  (b) => [[b[0], b[4], b[5]], [b[3], b[4], b[5]], [b[3], b[1], b[5]], [b[0], b[1], b[5]]],
  (b) => [[b[3], b[4], b[2]], [b[0], b[4], b[2]], [b[0], b[1], b[2]], [b[3], b[1], b[2]]],
];
const QUV = [[0, 0], [1, 0], [1, 1], [0, 1]], QI = [0, 1, 2, 0, 2, 3];
// T — где стоит: {x, y, z, c, s — косинус и синус поворота, sky, blk, rx, py, pz — наклон всего вокруг точки}
function partAt(T, q, rx, py, pz) {
  let [x, y, z] = q;
  if (rx) { const c = Math.cos(rx), s = Math.sin(rx), dy = y - py, dz = z - pz; y = py + dy * c - dz * s; z = pz + dy * s + dz * c; }
  if (T.rx) { const c = Math.cos(T.rx), s = Math.sin(T.rx), dy = y - T.py; const ny = T.py + dy * c - z * s; z = dy * s + z * c; y = ny; }
  return [T.x + x * T.c + z * T.s, T.y + y, T.z - x * T.s + z * T.c];
}
// tile — ключ плитки или {f: перёд, t: верх, a: остальное}. Считается каждый кадр для всех жителей — поэтому без временных списков.
const QC = QF.map((f) => f([0, 1, 2, 3, 4, 5])), PVX = new Float64Array(12); // какие из шести чисел коробочки — углы грани
function part(out, T, b, tile, rx, py, pz) {
  const cr = rx ? Math.cos(rx) : 1, sr = rx ? Math.sin(rx) : 0, ct = T.rx ? Math.cos(T.rx) : 1, st = T.rx ? Math.sin(T.rx) : 0;
  for (let f = 0; f < 6; f++) {
    const n = TILE[typeof tile === 'string' ? tile : (f === 5 && tile.f) || (f === 2 && tile.t) || tile.a], q = QC[f];
    for (let i = 0; i < 4; i++) {
      const x = b[q[i][0]]; let y = b[q[i][1]], z = b[q[i][2]];
      if (rx) { const dy = y - py, dz = z - pz; y = py + dy * cr - dz * sr; z = pz + dy * sr + dz * cr; }
      if (T.rx) { const dy = y - T.py; y = T.py + dy * ct - z * st; z = dy * st + z * ct; }
      PVX[i * 3] = T.x + x * T.c + z * T.s; PVX[i * 3 + 1] = T.y + y; PVX[i * 3 + 2] = T.z - x * T.s + z * T.c;
    }
    const u0 = ((n % ATLAS_COLS) + 0.0005) * TU, v0 = (Math.floor(n / ATLAS_COLS) + 0.0005) * TV, sh = FACE_SHADE[f];
    for (let k = 0; k < 6; k++) { const i = QI[k]; out.v(PVX[i * 3], PVX[i * 3 + 1], PVX[i * 3 + 2], u0 + QUV[i][0] * 0.999 * TU, v0 + QUV[i][1] * 0.999 * TV, T.sky, T.blk, sh); }
  }
}
function flat4(out, T, pts, tile, rx, py, pz) { const n = TILE[tile], p = pts.map((q) => partAt(T, q, rx, py, pz)); for (const i of QI) { const [u, v] = tileUV(n, QUV[i][0], QUV[i][1]); out.v(p[i][0], p[i][1], p[i][2], u, v, T.sky, T.blk, 0.95); } }
function tAt(x, y, z, yaw) { const X = Math.floor(x), Y = Math.floor(y + 0.3), Z = Math.floor(z), l = inb(X, Y, Z) ? G.w.light[idx(X, Y, Z)] : 0xF0; return { x, y, z, c: Math.cos(yaw), s: Math.sin(yaw), sky: (l >> 4) / 15, blk: (l & 15) / 15, rx: 0, py: 0 }; }
const SHEEP_T = ['sheep_wool', 'wool_brown', 'wool_gray', 'sheep_wool'];
function petMesh(out, e) {
  const T = tAt(e.x, e.y, e.z, e.yaw), mv = e.walk > 0, sw = mv ? Math.sin(e.anim * 9 * Math.sqrt(e.walk)) : 0, idle = Math.sin(e.anim * 1.3);
  const happy = e.pet > 0 ? Math.abs(Math.sin(e.pet * 9)) * 0.06 : 0; T.y += happy;
  if (e.k === 'cat') {
    const F = 'cat_fur', leg = (x, z, a) => part(out, T, [x - 0.04, 0, z - 0.04, x + 0.04, 0.24, z + 0.04], F, a, 0.24, z);
    part(out, T, [-0.12, 0.2, -0.26, 0.12, 0.43, 0.28], F);
    const nod = mv ? 0 : idle * 0.06;
    part(out, T, [-0.15, 0.36, -0.5, 0.15, 0.63, -0.22], { f: 'cat_face', a: F }, nod, 0.45, -0.24);
    for (const x of [-0.14, 0.05]) part(out, T, [x, 0.62, -0.4, x + 0.09, 0.72, -0.35], F, nod, 0.45, -0.24);
    part(out, T, [-0.035, 0.36, 0.26, 0.035, 0.43, 0.62], F, -0.75 + Math.sin(e.anim * 2.1) * 0.22, 0.4, 0.26);
    leg(-0.08, -0.19, sw * 0.6); leg(0.08, -0.19, -sw * 0.6); leg(-0.08, 0.2, -sw * 0.6); leg(0.08, 0.2, sw * 0.6);
  } else if (e.k === 'hen') {
    const B = e.v % 2 ? 'wool_brown' : 'hen_body', peck = !mv && Math.sin(e.anim * 0.9 + e.home[0]) > 0.55 ? 0.95 + Math.sin(e.anim * 14) * 0.18 : 0;
    part(out, T, [-0.15, 0.17, -0.2, 0.15, 0.44, 0.2], B);
    part(out, T, [-0.09, 0.34, 0.17, 0.09, 0.56, 0.27], B);
    const hd = (b, t) => part(out, T, b, t, -peck, 0.36, -0.14);
    hd([-0.09, 0.36, -0.31, 0.09, 0.66, -0.13], { f: 'hen_face', a: 'hen_body' }); hd([-0.045, 0.49, -0.41, 0.045, 0.56, -0.31], 'hen_yellow');
    hd([-0.025, 0.66, -0.3, 0.025, 0.74, -0.15], 'comb_red'); hd([-0.03, 0.41, -0.36, 0.03, 0.49, -0.31], 'comb_red');
    const fl = e.pet > 0 ? Math.sin(e.anim * 30) * 0.1 + 0.08 : 0;
    part(out, T, [0.15, 0.22 + fl, -0.13, 0.19 + fl, 0.4 + fl, 0.14], B); part(out, T, [-0.19 - fl, 0.22 + fl, -0.13, -0.15, 0.4 + fl, 0.14], B);
    for (const [x, a] of [[-0.07, sw], [0.07, -sw]]) part(out, T, [x - 0.02, 0, -0.03, x + 0.02, 0.18, 0.01], 'hen_yellow', a * 0.6, 0.18, 0);
  } else {
    const F = SHEEP_T[e.v % 4], graze = !mv && Math.sin(e.anim * 0.45 + e.home[1]) > 0.2 ? 0.75 + Math.sin(e.anim * 6) * 0.07 : 0;
    part(out, T, [-0.29, 0.34, -0.42, 0.29, 0.9, 0.46], F);
    const hd = (b, t) => part(out, T, b, t, -graze, 0.75, -0.4);
    hd([-0.15, 0.6, -0.74, 0.15, 0.93, -0.4], { f: 'sheep_face', a: 'sheep_skin' }); hd([-0.17, 0.86, -0.64, 0.17, 1.0, -0.38], F);
    hd([-0.23, 0.8, -0.5, -0.15, 0.88, -0.42], 'sheep_skin'); hd([0.15, 0.8, -0.5, 0.23, 0.88, -0.42], 'sheep_skin');
    for (const [x, z, a] of [[-0.17, -0.29, sw], [0.17, -0.29, -sw], [-0.17, 0.32, -sw], [0.17, 0.32, sw]]) part(out, T, [x - 0.06, 0, z - 0.06, x + 0.06, 0.36, z + 0.06], 'sheep_skin', a * 0.55, 0.36, z);
  }
}
function cartMesh(out, e) {
  const p = cartPos(G.w, e), T = tAt(p.x, p.y, p.z, p.yaw), S = { a: 'cart_side' };
  e.tilt = lerp(e.tilt || 0, p.slope * Math.PI / 4, 0.25);
  T.rx = e.tilt; T.py = 0.1;
  if (e.lead) part(out, T, [-0.05, 0.2, -0.64, 0.05, 0.27, -0.42], 'darkiron'); // сцепка
  if (e.loco) { if (e.flip) { T.c = -T.c; T.s = -T.s; T.rx = -T.rx; } locoMesh(out, T); return; }
  for (const [x, z] of [[-0.36, -0.28], [0.3, -0.28], [-0.36, 0.28], [0.3, 0.28]]) part(out, T, [x, 0, z - 0.1, x + 0.06, 0.2, z + 0.1], 'darkiron');
  part(out, T, [-0.42, 0.12, -0.48, 0.42, 0.2, 0.48], { a: 'cart_side', t: 'cart_in' });
  part(out, T, [-0.42, 0.2, -0.48, -0.35, 0.66, 0.48], S); part(out, T, [0.35, 0.2, -0.48, 0.42, 0.66, 0.48], S);
  part(out, T, [-0.35, 0.2, -0.48, 0.35, 0.66, -0.41], S); part(out, T, [-0.35, 0.2, 0.41, 0.35, 0.66, 0.48], S);
}
// паровозик: труба впереди, будка сзади; кузов смотрит вперёд (−z), а если едет задом — flip
function locoMesh(out, T) {
  const P = (b, t) => part(out, T, b, t), K = 'darkiron';
  for (const [x, z] of [[-0.42, -0.3], [0.34, -0.3], [-0.42, 0.02], [0.34, 0.02], [-0.42, 0.33], [0.34, 0.33]]) P([x, 0, z - 0.11, x + 0.08, 0.24, z + 0.11], K);
  P([-0.38, 0.16, -0.5, 0.38, 0.28, 0.5], K); P([-0.32, 0.06, -0.58, 0.32, 0.2, -0.48], 'boards_red');
  P([-0.25, 0.28, -0.46, 0.25, 0.74, 0.12], { f: 'loco_front', a: 'wool_green' }); P([-0.27, 0.3, -0.26, 0.27, 0.76, -0.2], 'gold'); P([-0.27, 0.3, -0.02, 0.27, 0.76, 0.04], 'gold');
  P([-0.08, 0.74, -0.38, 0.08, 1.02, -0.22], K); P([-0.12, 1.02, -0.42, 0.12, 1.1, -0.18], 'gold'); P([-0.07, 0.74, -0.08, 0.07, 0.86, 0.06], 'gold');
  P([-0.38, 0.28, 0.12, 0.38, 0.62, 0.48], 'boards_red'); for (const [x, z] of [[-0.38, 0.12], [0.31, 0.12], [-0.38, 0.41], [0.31, 0.41]]) P([x, 0.62, z, x + 0.07, 1.14, z + 0.07], 'boards_red');
  P([-0.45, 1.14, 0.04, 0.45, 1.21, 0.56], K);
}
const BOAT_T = [['planks_oak', 'planks_spruce'], ['boards_red', 'planks_birch'], ['wool_lightblue', 'planks_birch'], ['planks_birch', 'planks_oak']];
function boatMesh(out, e, t) {
  const sp = e.sp || 0, T = tAt(e.x, e.y + 0.88 + Math.sin(t * 1.5 + e.x) * 0.02, e.z, e.yaw), [A, B] = BOAT_T[(e.v | 0) % 4], P = (b, k, rx, py, pz) => part(out, T, b, k, rx, py, pz);
  T.rx = -Math.min(0.06, sp * 0.012); T.py = 0;
  P([-0.36, -0.12, -0.66, 0.36, 0.07, 0.7], B);
  P([-0.45, -0.06, -0.62, -0.36, 0.32, 0.7], A); P([0.36, -0.06, -0.62, 0.45, 0.32, 0.7], A);
  P([-0.36, -0.06, 0.62, 0.36, 0.32, 0.72], A); P([-0.36, -0.06, -0.74, 0.36, 0.34, -0.6], A); P([-0.24, -0.02, -0.88, 0.24, 0.37, -0.74], A); P([-0.1, 0.04, -1.0, 0.1, 0.4, -0.88], A);
  P([-0.36, 0.15, 0.06, 0.36, 0.21, 0.32], B); P([-0.36, 0.15, -0.42, 0.36, 0.21, -0.24], B);
  const row = sp > 0.3 ? Math.sin(e.anim * 4.2) * 0.42 : 0.18;
  for (const x of [-0.53, 0.47]) { P([x, 0.31, -0.62, x + 0.06, 0.36, 0.55], 'planks_dark', row, 0.33, 0); P([x - 0.03, 0.29, -0.86, x + 0.09, 0.4, -0.56], A, row, 0.33, 0); }
}
// ---------- жители ----------
// наряды: [верх, низ, волосы, кожа, шляпа]
const LOOK = {
  man: [['wool_green', 'jeans', 'wool_brown', 'a'], ['wool_red', 'wool_gray', 'wool_black', 'b'], ['wool_lightblue', 'jeans', 'wool_yellow', 'a', 'hay_side'], ['wool_orange', 'wool_brown', 'wool_lightgray', 'a'], ['wool_white', 'wool_blue', 'wool_black', 'c'], ['wool_purple', 'wool_gray', 'wool_brown', 'b', 'wool_black']],
  woman: [['wool_magenta', 'wool_magenta', 'wool_black', 'b'], ['wool_lightblue', 'wool_white', 'wool_yellow', 'a'], ['wool_green', 'wool_lime', 'wool_orange', 'a'], ['wool_red', 'wool_red', 'wool_brown', 'a', 'hay_side'], ['wool_yellow', 'wool_orange', 'wool_black', 'c'], ['wool_white', 'wool_purple', 'wool_lightgray', 'b']],
  kid: [['wool_yellow', 'wool_blue', 'wool_orange', 'a'], ['wool_red', 'jeans', 'wool_brown', 'a'], ['wool_lime', 'wool_brown', 'wool_yellow', 'b'], ['wool_pink', 'wool_magenta', 'wool_black', 'a'], ['wool_cyan', 'wool_gray', 'wool_black', 'c'], ['wool_white', 'jeans', 'wool_red', 'a', 'wool_red']],
};
function folkMesh(out, e) {
  const P0 = FOLK[e.k], K = P0.k, [top, low, hair, sk, hat] = LOOK[e.k][(e.v | 0) % FOLK_LOOKS], skin = 'skin_' + sk, dress = e.k === 'woman' || (e.k === 'kid' && e.nm % 2 === 1);
  const T = tAt(e.x, e.y, e.z, e.yaw), sit = e.st === 'sit' || e.st === 'ride', lie = e.st === 'sleep', mv = e.walk > 0 && !sit && !lie, sw = mv ? Math.sin(e.anim * 7.5) * 0.62 : 0, br = Math.sin(e.anim * 1.6) * 0.012;
  if (sit) T.y -= 0.64 * K;
  if (lie) { T.y += 0.13; T.rx = Math.PI / 2; T.py = 0; }
  const P = (b, t, rx, py, pz) => part(out, T, b.map((v) => v * K), t, rx, (py || 0) * K, (pz || 0) * K), kk = e.k === 'kid' ? 1.18 : 1, hd = (b, t) => { const c = 1.28; P([b[0] * kk, c + (b[1] - c) * kk, b[2] * kk, b[3] * kk, c + (b[4] - c) * kk, b[5] * kk], t, nod, 1.3, 0); };
  const nod = lie ? 0 : e.talk > 0 ? Math.sin(e.anim * 4) * 0.07 : 0;
  // ноги: сидя — вперёд и вниз
  for (const [x, s] of [[-0.18, sw], [0.02, -sw]]) {
    const leg = dress ? skin : low;
    if (sit) { P([x, 0.58, -0.44, x + 0.16, 0.74, 0.09], dress ? low : leg); P([x, 0.1, -0.44, x + 0.16, 0.58, -0.28], leg); P([x - 0.01, 0.04, -0.52, x + 0.17, 0.12, -0.26], 'planks_dark'); }
    else { P([x, 0.07, -0.08, x + 0.16, 0.74, 0.08], leg, s, 0.74, 0); P([x - 0.01, 0, -0.14, x + 0.17, 0.09, 0.09], 'planks_dark', s, 0.74, 0); }
  }
  if (dress && !sit) P([-0.25, 0.36, -0.18, 0.25, 0.78, 0.18], low);
  P([-0.21, 0.7, -0.12, 0.21, 1.28 + br, 0.12], top);
  const wave = e.hi > 0 && !lie, arm = (x, a) => { P([x, 0.92, -0.07, x + 0.12, 1.26, 0.07], top, a, 1.2, 0); P([x + 0.01, 0.66, -0.06, x + 0.11, 0.92, 0.06], skin, a, 1.2, 0); };
  arm(-0.33, sit ? 0.55 : e.talk > 0 ? 0.5 + Math.sin(e.anim * 5) * 0.3 : -sw * 0.9); arm(0.21, wave ? 2.75 + Math.sin(e.anim * 11) * 0.3 : sit ? 0.55 : sw * 0.9);
  hd([-0.19, 1.28, -0.19, 0.19, 1.67, 0.19], { f: 'face_' + sk, a: skin });
  if (lie) { // глаза закрыты, сверху одеяло
    hd([-0.15, 1.43, -0.2, 0.15, 1.53, -0.18], skin); for (const x of [-0.12, 0.04]) hd([x, 1.45, -0.206, x + 0.08, 1.462, -0.19], 'wool_brown');
    const q = e.bed && BL[getId(G.w, e.bed[0], e.bed[1], e.bed[2])]; if (q && q.wool) P([-0.36 / K, -0.03, -0.17, 0.36 / K, 1.02, 0.1], q.wool);
  }
  hd([-0.205, 1.58, -0.2, 0.205, 1.74, 0.205], hair); hd([-0.205, 1.36, 0.09, 0.205, 1.6, 0.21], hair);
  if (dress) hd([-0.2, 1.04, 0.12, 0.2, 1.6, 0.225], hair); else if (e.k === 'man' && e.nm % 3 === 0) hd([-0.17, 1.24, -0.215, 0.17, 1.38, -0.17], hair);
  if (hat) { hd([-0.32, 1.66, -0.32, 0.32, 1.71, 0.32], hat); hd([-0.17, 1.71, -0.17, 0.17, 1.86, 0.17], hat); }
}
// дым паровоза, след лодки, сон
function entsFx(dt) {
  for (const e of G.w.ents) {
    if (e.k === 'cart' && e.loco) {
      const f = trainOf(e); if (!f.on || f.wait > 0 || (ST.ride && ST.ride.e === e)) continue; // едете в паровозике сами — дым не закрывает вид
      e.puff = (e.puff || 0) + dt * 4.5; if (e.puff < 1) continue; e.puff = 0;
      const p = cartPos(G.w, e), s = e.flip ? -1 : 1; smokeAt(p.x - Math.sin(p.yaw) * 0.3 * s, p.y + 1.15, p.z - Math.cos(p.yaw) * 0.3 * s, 0.7);
    } else if (e.k === 'boat' && e.sp > 0.8) {
      e.puff = (e.puff || 0) + dt * e.sp * 5; while (e.puff > 1) { e.puff--; const q = rnd(-0.4, 0.4), s = Math.sin(e.yaw), c = Math.cos(e.yaw); dot({ x: e.x + s * 0.8 + c * q, y: e.y + 0.9, z: e.z + c * 0.8 - s * q, vx: rnd(-0.2, 0.2), vy: rnd(0.2, 0.7), vz: rnd(-0.2, 0.2), g: 2.5, life: 0, max: 0.8, s0: 0.05, s1: 0.1, c: [0.9, 0.96, 1], a: 0.7 }); }
    } else if (e.st === 'sleep' && !G.w.folkOff) {
      e.puff = (e.puff || 0) + dt / 2.6; if (e.puff < 1) continue; e.puff = 0;
      const d = DIRS[e.bf ^ 1], h = FOLK[e.k].h; glyphDot('zzz', e.x + d[0] * h, e.y + 0.55, e.z + d[2] * h, [0.75, 0.88, 1], CAM.mode === 'orbit' ? 0.03 : 0.022);
    }
  }
}
function smallLife(out, t) {
  // бабочки: две створки крыльев над цветком
  for (const o of LIFE.bugs) {
    const a = t * 0.9 + o.p, X = o.x + Math.sin(a) * 0.55 + Math.sin(a * 2.3) * 0.2, Y = o.y + 0.95 + Math.sin(a * 1.7) * 0.28, Z = o.z + Math.cos(a * 0.8) * 0.55, T = tAt(X, Y, Z, a * 1.1);
    const f = 0.35 + 0.85 * Math.abs(Math.sin(t * 9 + o.p)), k = ['bfly_a', 'bfly_b', 'bfly_c'][o.v], cx = Math.cos(f) * 0.17, sy = Math.sin(f) * 0.17;
    flat4(out, T, [[0, 0, -0.11], [cx, sy, -0.13], [cx, sy, 0.1], [0, 0, 0.09]], k); flat4(out, T, [[0, 0, -0.11], [-cx, sy, -0.13], [-cx, sy, 0.1], [0, 0, 0.09]], k);
  }
  for (const o of LIFE.fish) {
    const a = (t * 0.55 + o.p) * o.s, yaw = -a - (o.s > 0 ? 0 : Math.PI), T = tAt(o.x + Math.cos(a) * o.r, o.y, o.z + Math.sin(a) * o.r, o.s > 0 ? -a + Math.PI : yaw + Math.PI), k = o.v ? 'fish_b' : 'fish_a';
    T.sky = Math.max(T.sky, 0.75);
    part(out, T, [-0.05, -0.09, -0.2, 0.05, 0.09, 0.14], k);
    const w = Math.sin(t * 8 + o.p) * 0.08; flat4(out, T, [[0, 0.02, 0.13], [w, 0.13, 0.28], [w, -0.12, 0.28], [0, -0.03, 0.13]], k);
  }
  // чайки кружат высоко; в дождь, в снег и ночью их нет
  if (!G.dark && WX.cover < 0.4) for (let i = 0; i < 5; i++) {
    const R0 = 13 + i * 5, a = t * (0.16 + i * 0.02) * (i % 2 ? 1 : -1) + i * 2.1, dir = i % 2 ? 1 : -1;
    const x = W / 2 + Math.cos(i * 1.9) * W * 0.16 + Math.cos(a) * R0, z = D / 2 + Math.sin(i * 1.9) * D * 0.16 + Math.sin(a) * R0, y = 41 + i * 2.2 + Math.sin(t * 0.4 + i) * 1.4;
    const T = { x, y, z, c: Math.cos(-a + (dir > 0 ? Math.PI : 0)), s: Math.sin(-a + (dir > 0 ? Math.PI : 0)), sky: 1, blk: 0, rx: 0, py: 0 };
    const gl = Math.sin(t * 0.7 + i * 3) > 0.3 ? 0.12 : Math.sin(t * 7 + i) * 0.55, cx = Math.cos(gl), sy = Math.sin(gl);
    part(out, T, [-0.09, -0.08, -0.34, 0.09, 0.09, 0.3], 'bird'); part(out, T, [-0.035, 0, -0.45, 0.035, 0.05, -0.33], 'hen_yellow');
    for (const q of [1, -1]) { flat4(out, T, [[0.06 * q, 0.05, -0.16], [0.62 * cx * q, 0.05 + 0.62 * sy, -0.12], [0.62 * cx * q, 0.05 + 0.62 * sy, 0.14], [0.06 * q, 0.05, 0.16]], 'bird'); flat4(out, T, [[0.62 * cx * q, 0.05 + 0.62 * sy, -0.12], [1.05 * cx * q, 0.05 + 0.8 * sy, 0.05], [1.0 * cx * q, 0.05 + 0.78 * sy, 0.13], [0.62 * cx * q, 0.05 + 0.62 * sy, 0.14]], 'bird'); }
  }
}
// вызывается из glFrame, программа блоков уже включена
function lifeSolid(cam, opt) {
  const gl = R.gl, w = G.w, out = LIFE.mesh = LIFE.mesh || new MeshBuf();
  out.n = 0;
  for (const e of w.ents) {
    if (isPet(e)) { if (!w.petsOff && Math.hypot(e.x - cam.pos[0], e.z - cam.pos[2]) < cam.fogFar) petMesh(out, e); }
    else if (e.k === 'cart') cartMesh(out, e);
    else if (e.k === 'boat') boatMesh(out, e, eco() ? 0 : opt.time);
    else if (isFolk(e)) { if (!w.folkOff && Math.hypot(e.x - cam.pos[0], e.z - cam.pos[2]) < cam.fogFar) folkMesh(out, e); }
    else if (e.k === 'lift') for (const [x, z] of e.cells) { const T = tAt(x + 0.5, e.y, z + 0.5, 0); T.sky = Math.max(T.sky, 0.3); part(out, T, [-0.5, 0, -0.5, 0.5, 3 / 16, 0.5], { a: 'iron', t: 'lift_top' }); }
  }
  life7(out, cam, opt);
  if (!eco()) smallLife(out, opt.time);
  gl.disable(gl.CULL_FACE);
  if (out.n) { gl.uniform1f(R.pb.u.uSnow, 0); upload(LIFE.buf, out.a.subarray(0, out.n)); bindBlockAttribs(LIFE.buf); gl.drawArrays(gl.TRIANGLES, 0, out.n / VSTRIDE); }
  signsDraw(cam);
  gl.enable(gl.CULL_FACE);
}

// ---------- тексты табличек: каждый — своя картинка 256 × 128 ----------
function signTexture(text) {
  let r = LIFE.signTex.get(text);
  if (r) return r;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#d9b67c'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#b98f55'; for (const y of [0, 42, 84, 124]) g.fillRect(0, y, 256, 4); g.fillRect(0, 0, 5, 128); g.fillRect(251, 0, 5, 128);
  g.fillStyle = '#3a2412'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = text.split(/\s+/).filter(Boolean);
  let lines = [], fs = 58;
  for (; fs >= 17; fs -= 3) {
    g.font = '700 ' + fs + 'px -apple-system, "Helvetica Neue", Arial, sans-serif';
    lines = ['']; let fit = true;
    for (const wd of words) { const cur = lines[lines.length - 1], nx = cur ? cur + ' ' + wd : wd; if (g.measureText(nx).width <= 232) lines[lines.length - 1] = nx; else { if (cur) lines.push(wd); else lines[lines.length - 1] = wd; if (g.measureText(wd).width > 232) fit = false; } }
    if (fit && lines.length * fs * 1.08 <= 116) break;
  }
  lines.forEach((l, i) => g.fillText(l, 128, 66 + (i - (lines.length - 1) / 2) * fs * 1.08, 236));
  const gl = R.gl, tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (LIFE.signTex.size > 80) { const [k, v] = LIFE.signTex.entries().next().value; gl.deleteTexture(v); LIFE.signTex.delete(k); }
  LIFE.signTex.set(text, tex);
  return tex;
}
function signsDraw(cam) {
  const w = G.w, gl = R.gl, list = [];
  const add = (i, text) => { const [x, y, z] = cellXYZ(i), d = Math.hypot(x - cam.pos[0], y - cam.pos[1], z - cam.pos[2]); if (d < 90) list.push([d, i, x, y, z, text]); };
  for (const [i, text] of w.signs) if (text && (w.id[i] === BID.sign || w.id[i] === BID.photoframe)) add(i, text);
  for (const i of w.mech) if (w.id[i] === BID.clockboard) add(i, w.signs.get(i) || '');
  if (!list.length) return;
  list.sort((a, b) => a[0] - b[0]);
  const out = new MeshBuf(), runs = [];
  for (const [, i, x, y, z, text] of list.slice(0, 80)) {
    if (w.id[i] === BID.photoframe) { photoQuad(out, runs, w, i, x, y, z, text); continue; }
    const led = w.id[i] === BID.clockboard;
    const m = w.meta[i], f = m & FMASK, l = w.light[i], sky = (l >> 4) / 15, blk = led ? 1 : (l & 15) / 15, from = out.n / VSTRIDE;
    // грань, на которой текст: вправо по тексту — вдоль r, ширина и высота — в шестнадцатых
    const face = (g, cx, cy, cz, hw, hh) => {
      const rx = g === 4 ? 1 : g === 5 ? -1 : 0, rz = g === 0 ? -1 : g === 1 ? 1 : 0;
      const p = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + (cx + rx * a * hw) / 16, y + (cy + b * hh) / 16, z + (cz + rz * a * hw) / 16]);
      for (const k of QI) out.v(p[k][0], p[k][1], p[k][2], QUV[k][0], QUV[k][1], sky, blk, 0.98);
    };
    const e = 0.12;
    if (led) { const n = DIRS[f], q = 2.2 + e; face(f, 8 + n[0] * (q - 8), 8, 8 + n[2] * (q - 8), 7.2, 4); }
    else if (f === 2) { const g = signDir(m), n = DIRS[g]; face(g, 8 + n[0] * (1 + e), 10.5, 8 + n[2] * (1 + e), 7.4, 4.4); face(g ^ 1, 8 - n[0] * (1 + e), 10.5, 8 - n[2] * (1 + e), 7.4, 4.4); }
    else { const n = DIRS[f], q = 1.5 + e; face(f, 8 + n[0] * (q - 8), 8, 8 + n[2] * (q - 8), 6.9, 3.9); }
    runs.push([led ? boardTexture(text) : signTexture(text), from, out.n / VSTRIDE - from]);
  }
  upload(LIFE.signBuf, out.done()); bindBlockAttribs(LIFE.signBuf);
  for (const [tex, from, n] of runs) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.drawArrays(gl.TRIANGLES, from, n); }
  gl.bindTexture(gl.TEXTURE_2D, R.tex);
}

// ---------- точки на экране ----------
function quadDot(x, y, z, rx, ry, rz, ux, uy, uz, c, a) {
  if (LIFE.n + 42 > LIFE.arr.length) { const b = new Float32Array(LIFE.arr.length * 2); b.set(LIFE.arr); LIFE.arr = b; }
  const o = LIFE.arr; let n = LIFE.n;
  for (const k of QI) { const p = k === 0 || k === 3 ? -1 : 1, q = k < 2 ? 1 : -1; o[n++] = x + rx * p + ux * q; o[n++] = y + ry * p + uy * q; o[n++] = z + rz * p + uz * q; o[n++] = c[0]; o[n++] = c[1]; o[n++] = c[2]; o[n++] = a; }
  LIFE.n = n;
}
const PHS = Array.from({ length: 1500 }, (_, i) => [hash3(i, 1, 5, 9), hash3(i, 2, 5, 9), hash3(i, 3, 5, 9)]);
// Дождь и снег вокруг. Капель много, поэтому пишем их сразу в буфер, без промежуточных списков, а те, что за спиной и сбоку
// от экрана, пропускаем. В прогулке капли — рядом с вами.
function precip(cam, opt, b) {
  const w = G.w, orbit = CAM.mode === 'orbit', c = focusPt(), k = orbit ? clamp(CAM.dist / 34, 1, 4.5) : 1, kq = Math.sqrt(k), t = opt.time, L = opt.sky.light;
  for (let snow = 0; snow < 2; snow++) {
    const amt = snow ? opt.snowf : opt.rain; if (amt < 0.02) continue;
    const Rb = orbit ? clamp(CAM.dist * 0.6, 16, 90) : snow ? 13 : 8.5, Hs = orbit ? Math.max(26, Rb * 0.9) : snow ? 17 : 12, y1 = c[1] + (orbit ? Hs * 0.72 : snow ? 10 : 9), X0 = c[0] - Rb, Z0 = c[2] - Rb, S = 2 * Rb;
    const N = Math.round(amt * (eco() ? 260 : snow ? 760 : orbit ? 950 : 1500)), sp = (snow ? 2.1 : 19) * kq;
    const cr = snow ? 0.95 * Math.max(0.5, L[0]) : 0.84 * Math.max(0.5, L[0]), cg = snow ? 0.97 * Math.max(0.52, L[1]) : 0.92 * Math.max(0.5, L[1]), cb = snow ? Math.max(0.6, L[2]) : 1.08 * Math.max(0.55, L[2]);
    while (LIFE.n + N * 42 > LIFE.arr.length) { const q = new Float32Array(LIFE.arr.length * 2); q.set(LIFE.arr); LIFE.arr = q; }
    const o = LIFE.arr; let n = LIFE.n;
    for (let i = 0; i < N; i++) {
      const h = PHS[i], tt = t * sp * (0.85 + h[0] * 0.3) + h[1] * Hs, cyc = Math.floor(tt / Hs), y = y1 - (tt - cyc * Hs);
      let x = (h[0] + cyc * 0.381) * S - X0, z = (h[2] + cyc * 0.618) * S - Z0;
      x = X0 + x - Math.floor(x / S) * S; z = Z0 + z - Math.floor(z / S) * S;
      const ex = x - cam.pos[0], ey = y - cam.pos[1], ez = z - cam.pos[2], fw = ex * b.f[0] + ey * b.f[1] + ez * b.f[2];
      if (fw < 0 || fw * fw < 0.16 * (ex * ex + ey * ey + ez * ez)) continue;
      const top = topOf(w, Math.floor(x), Math.floor(z));
      let rx, ry = 0, rz, ux, uy, uz, a, Y = y; // половина ширины и половина высоты капли
      if (y < top) {
        if (snow || y <= top - 0.9 * kq) continue;
        rx = 0.05 * k; rz = ux = uy = 0; uz = 0.05 * k; a = 0.45; Y = top + 0.03; // брызги на земле
      } else if (snow) {
        x += Math.sin(t * 1.3 + i) * 0.35; z += Math.cos(t * 1.1 + i * 2) * 0.35; const s = (0.035 + 0.03 * h[1]) * k;
        rx = b.r[0] * s; ry = b.r[1] * s; rz = b.r[2] * s; ux = b.u[0] * s; uy = b.u[1] * s; uz = b.u[2] * s; a = 0.92;
      } else { const s = (orbit ? 0.011 : 0.009) * k; rx = b.r[0] * s; ry = b.r[1] * s; rz = b.r[2] * s; ux = 0.02 * k; uy = (orbit ? 0.34 : 0.42) * kq; uz = 0; a = 0.55; }
      for (let v = 0; v < 6; v++) {
        const p = v === 0 || v === 3 || v === 5 ? -1 : 1, q = v < 2 || v === 3 ? 1 : -1;
        o[n] = x + rx * p + ux * q; o[n + 1] = Y + ry * p + uy * q; o[n + 2] = z + rz * p + uz * q; o[n + 3] = cr; o[n + 4] = cg; o[n + 5] = cb; o[n + 6] = a; n += 7;
      }
    }
    LIFE.n = n;
  }
}
// мягкое сияние: веер из восьми треугольников, к краю прозрачный
function glowDot(x, y, z, b, r, c, a) {
  const A = LIFE.arr; if (LIFE.n + 24 * 7 > A.length) return;
  const put = (k, al) => { const X = k < 0 ? 0 : Math.cos(k * Math.PI / 4) * r, Y = k < 0 ? 0 : Math.sin(k * Math.PI / 4) * r, i = LIFE.n; A[i] = x + b.r[0] * X + b.u[0] * Y; A[i + 1] = y + b.r[1] * X + b.u[1] * Y; A[i + 2] = z + b.r[2] * X + b.u[2] * Y; A[i + 3] = c[0]; A[i + 4] = c[1]; A[i + 5] = c[2]; A[i + 6] = al; LIFE.n += 7; };
  for (let k = 0; k < 8; k++) { put(-1, a); put(k, 0); put(k + 1, 0); }
}
function lifeDots(cam, opt, MVP, b) {
  LIFE.n = 0; shadesPut(cam);
  const t = opt.time, L = opt.sky.light, lo = [Math.max(0.35, L[0]), Math.max(0.38, L[1]), Math.max(0.46, L[2])];
  for (const p of LIFE.dots) {
    const k = p.life / p.max, s = lerp(p.s0, p.s1, k);
    let a = p.a * (p.glow ? (k > 0.65 ? (1 - k) / 0.35 : 1) : k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88);
    if (p.floor !== undefined) a = p.a;
    if (p.tw && k > 0.4 && Math.sin(t * 34 + p.tw) < -0.2) a *= 0.25;
    const c = p.glow ? p.c : [p.c[0] * lo[0], p.c[1] * lo[1], p.c[2] * lo[2]];
    if (p.glyph) {
      const G0 = p.glyph, hh = G0.length, ww = G0[0].length;
      for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) if (G0[j][i] === 'X') { const q = (i - (ww - 1) / 2) * 2 * s, v = ((hh - 1) / 2 - j) * 2 * s; quadDot(p.x + b.r[0] * q + b.u[0] * v, p.y + b.r[1] * q + b.u[1] * v, p.z + b.r[2] * q + b.u[2] * v, b.r[0] * s, b.r[1] * s, b.r[2] * s, b.u[0] * s, b.u[1] * s, b.u[2] * s, c, a); }
      continue;
    }
    quadDot(p.x, p.y, p.z, b.r[0] * s, b.r[1] * s, b.r[2] * s, b.u[0] * s, b.u[1] * s, b.u[2] * s, c, a);
  }
  if (!eco()) for (const o of LIFE.flies) {
    const a = t * 0.6 + o.p, x = o.x + Math.sin(a) * 1.1, y = o.y + Math.sin(a * 1.9) * 0.35, z = o.z + Math.cos(a * 0.8) * 1.1, g = Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + o.p * 5), 2);
    if (g < 0.05) continue;
    const s = 0.035; glowDot(x, y, z, b, 0.24, [0.85, 1, 0.45], g * 0.45); quadDot(x, y, z, b.r[0] * s, b.r[1] * s, b.r[2] * s, b.u[0] * s, b.u[1] * s, b.u[2] * s, [0.9, 1, 0.55], g);
  }
  if (opt.rain > 0.02 || opt.snowf > 0.02) precip(cam, opt, b);
  if (!LIFE.n) return;
  const gl = R.gl, p = R.pd;
  gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.uMVP, false, MVP);
  gl.bindBuffer(gl.ARRAY_BUFFER, LIFE.dotBuf); gl.bufferData(gl.ARRAY_BUFFER, LIFE.arr.subarray(0, LIFE.n), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(p.a.aPos); gl.vertexAttribPointer(p.a.aPos, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(p.a.aCol); gl.vertexAttribPointer(p.a.aCol, 4, gl.FLOAT, false, 28, 12);
  gl.drawArrays(gl.TRIANGLES, 0, LIFE.n / 7);
  gl.disableVertexAttribArray(p.a.aPos); gl.disableVertexAttribArray(p.a.aCol);
}
// ---------- события механизмов: ноты, салют, лифт ----------
G.onFx = (k, x, y, z, m) => {
  const c = camNow().pos, d = Math.hypot(x - c[0], y - c[1], z - c[2]);
  if (k === 'note') { playNote(noteOf(m), noteVoice(getId(G.w, x, y - 1, z)), CAM.mode === 'orbit' ? 0 : d); glyphDot('note', x + 0.5, y + 1.25, z + 0.5, [0.35, 0.75, 1], CAM.mode === 'orbit' ? 0.08 : 0.05); }
  else if (k === 'firework') { sfx('launch', null, d); fireworkAt(x, y, z); }
  else if (k === 'lift') sfx('lift', null, d);
  else if (k === 'door') { if (d < 26) sfx(m ? 'door_open' : 'door_close', null, d + 6); }
  else if (k === 'music') musicStart(x, y, z, true);
  else if (k === 'piston' || k === 'bridge') sfx(k, null, d);
  else if (k === 'bell') sfx('doorbell', null, d * 0.6);
  need();
};
