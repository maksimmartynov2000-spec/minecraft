// ===================== Версия 11: живая стройка, тени под жителями, чёткость под силу устройства, обложка мира =====================
// Эффекты живут только на экране, в мир не сохраняются. При «Уменьшении движения» и в экономии батареи блок не прыгает и крошек нет.
const FX = { pops: [], crumbT: 0 };
const fxOff = () => eco() || reduced();
const POP_MS = 190;
// поставили блок: поверх него та же форма, чуть крупнее, садится на место
function popCells(changes) {
  if (fxOff() || !R.ok || changes.length > 8) return;
  const out = new MeshBuf(), b = [1e9, 1e9, 1e9, -1e9, -1e9];
  for (const [x, y, z, id, meta] of changes) {
    if (!id || BL[id].shape === 'liquid' || getId(G.w, x, y, z) !== id) continue;
    let sky = 0, blk = 0; // свет — самый яркий вокруг: внутри целого блока света нет
    for (const d of [[0, 0, 0], ...DIRS]) { const X = x + d[0], Y = y + d[1], Z = z + d[2]; if (!inb(X, Y, Z)) { sky = 15; continue; } const l = G.w.light[idx(X, Y, Z)]; sky = Math.max(sky, l >> 4); blk = Math.max(blk, l & 15); }
    ghostCell(out, x, y, z, id, getMeta(G.w, x, y, z), (sky << 4) | blk, 0);
    b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], x + 1); b[4] = Math.max(b[4], z + 1);
  }
  if (!out.n) return;
  const buf = R.gl.createBuffer(); upload(buf, out.done());
  FX.pops.push({ buf, n: out.n / VSTRIDE, c: [(b[0] + b[3]) / 2, b[1], (b[2] + b[4]) / 2], t0: now(), gl: R.gl });
  if (FX.pops.length > 6) R.gl.deleteBuffer(FX.pops.shift().buf);
  need();
}
// из glFrame: программа блоков включена
function popsDraw(MVP) {
  const gl = R.gl, t = now(); let k = 0;
  for (const p of FX.pops) {
    const a = (t - p.t0) / POP_MS;
    if (a >= 1) { gl.deleteBuffer(p.buf); continue; }
    FX.pops[k++] = p;
    const s = 1.003 + 0.2 * (1 - a) * (1 - a), [x, y, z] = p.c, o = 1 - s;
    gl.uniformMatrix4fv(R.pb.u.uMVP, false, M4.mul(MVP, new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, x * o, y * o, z * o, 1])));
    bindBlockAttribs(p.buf); gl.drawArrays(gl.TRIANGLES, 0, p.n);
  }
  if (FX.pops.length) gl.uniformMatrix4fv(R.pb.u.uMVP, false, MVP);
  FX.pops.length = k;
}
// сломали: крошки цвета блока летят с его граней. rec — запись editCells: [ячейка, что было, …, что стало]
function crumbs(rec) {
  if (!rec || fxOff()) return;
  const A = getAtlas().data, L = skyAt(ST.tod, WX.cover).light; let cells = 0;
  for (const [i, id, meta, to] of rec) {
    if (!id || to === id || BL[id].shape === 'liquid' || ++cells > 4) continue;
    const [x, y, z] = cellXYZ(i), m = new MeshBuf(); ghostCell(m, x, y, z, id, meta, 0xF0, 0);
    const tri = m.n / VSTRIDE / 3; if (!tri) continue;
    const l = G.w.light[i], sky = (l >> 4) / 15, blk = (l & 15) / 15;
    let fl = y; while (fl > y - 4 && fl > 0 && !T_SOLID[getId(G.w, x, fl - 1, z)]) fl--;
    for (let k = 0; k < 14; k++) {
      const a = Math.floor(Math.random() * tri) * 3 * VSTRIDE; let r = Math.random(), s = Math.random(); if (r + s > 1) { r = 1 - r; s = 1 - s; }
      const q = (c) => m.a[a + c] * (1 - r - s) + m.a[a + VSTRIDE + c] * r + m.a[a + 2 * VSTRIDE + c] * s;
      const px = (Math.floor(q(4) * ATLAS_H) * ATLAS_W + Math.floor(q(3) * ATLAS_W)) * 4; if (A[px + 3] < 60) continue;
      const X = q(0), Y = q(1), Z = q(2), c = [0, 1, 2].map((n) => A[px + n] / 255 * Math.max(0.07, L[n] * sky, [1, 0.84, 0.62][n] * blk));
      dot({ x: X, y: Y, z: Z, vx: (X - x - 0.5) * rnd(1.2, 3.2), vy: rnd(0.8, 3), vz: (Z - z - 0.5) * rnd(1.2, 3.2), g: 12, life: 0, max: rnd(0.45, 0.8), s0: rnd(0.045, 0.08), s1: 0.03, c, a: 1, glow: true, floor: fl + 0.03 });
    }
    FX.crumbT = now() + 800;
  }
}
const fxBusy = () => FX.pops.length > 0 || now() < FX.crumbT; // пока летит — рисуем каждый кадр

// ---------- мягкие тени под жителями, животными и вагонетками ----------
const SHADE_R = { cat: [0.26, 0.5], hen: [0.3, 0.36], sheep: [0.52, 0.72], man: [0.46, 0.4], woman: [0.46, 0.4], kid: [0.36, 0.32], cart: [0.66, 0.74] };
const OCT = Array.from({ length: 9 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
function shadesPut(cam) {
  if (eco()) return;
  const w = G.w;
  for (const e of w.ents) {
    const r = SHADE_R[e.k === 'cart' ? 'cart' : e.k]; if (!r) continue;
    let x = e.x, y = e.y, z = e.z, yaw = e.yaw;
    if (e.k === 'cart') { const p = cartPos(w, e); if (p.slope) continue; x = p.x; y = p.y; z = p.z; yaw = p.yaw; } else if (isFolk(e) ? w.folkOff || e.st === 'sleep' || e.st === 'sit' || e.st === 'ride' : w.petsOff) continue;
    const d = Math.hypot(x - cam.pos[0], y - cam.pos[1], z - cam.pos[2]); if (d > 120) continue;
    const X = Math.floor(x), Y = Math.floor(y + 0.3), Z = Math.floor(z), l = inb(X, Y, Z) ? w.light[idx(X, Y, Z)] : 0xF0, a = 0.3 + 0.35 * Math.max(l >> 4, l & 15) / 15;
    const c = Math.cos(yaw), s = Math.sin(yaw), h = y + 0.02 + d * 0.0006;
    while (LIFE.n + 168 > LIFE.arr.length) { const b = new Float32Array(LIFE.arr.length * 2); b.set(LIFE.arr); LIFE.arr = b; }
    const A = LIFE.arr; let n = LIFE.n;
    for (let k = 0; k < 8; k++) for (let j = 0; j < 3; j++) {
      const o = j ? OCT[k + j - 1] : null, u = o ? o[0] * r[0] : 0, v = o ? o[1] * r[1] : 0;
      A[n] = x + u * c + v * s; A[n + 1] = h; A[n + 2] = z - u * s + v * c; A[n + 3] = A[n + 4] = 0; A[n + 5] = 0.02; A[n + 6] = o ? 0 : a; n += 7;
    }
    LIFE.n = n;
  }
}

// ---------- чёткость под силу устройства ----------
// Видеокарта долго не успевает — картинка чуть мягче (на ступень), снова успевает — ступень назад. Не помогло — вернуть и не трогать.
const Q_STEPS = [1, 0.85, 0.72, 0.6];
const qualNew = () => ({ i: 0, a: [], js: 0, t: 0, T: 0, slow: 0, good: 0, wait: 15000, upAt: -1e9, base: 0, off: 0 });
// gap — сколько прошло между кадрами, js — сколько из них считала сама игра (мс); true — ступень сменилась
function qualStep(q, gap, js) {
  if (!(gap > 0) || gap > 400) { q.a.length = 0; q.t = q.js = 0; return false; } // приложение сворачивали или открывали окно
  q.T += gap; q.t += gap; q.js += js; q.a.push(gap);
  if (q.t < 1500 || q.a.length < 6) return false;
  const l = q.a.sort((x, y) => x - y), n = Math.max(1, Math.floor(l.length * 0.85)); let m = 0; for (let k = 0; k < n; k++) m += l[k] / n; // без редких заминок
  const own = q.js / l.length, t = q.t; q.a = []; q.t = q.js = 0;
  if (q.T < q.off) return false;
  const bad = m > 38 && own < m * 0.6; // реже 26 кадров в секунду, и дело не в расчётах (энергосбережение iPhone — ровно 30 кадров, это не «плохо»)
  q.slow = bad ? q.slow + 1 : 0;
  if (bad) q.good = 0; else if (m <= 35.5) q.good += t;
  if (q.slow >= 2) {
    q.slow = 0;
    if (q.i === 0) q.base = m;
    if (q.i === Q_STEPS.length - 1) { if (m > q.base * 0.9) { q.i = 0; q.off = q.T + 300000; return true; } return false; }
    if (q.T - q.upAt < 20000) q.wait = Math.min(q.wait * 4, 600000); // только что вернули чёткость, и снова не успевает — следующий раз нескоро
    q.i++; return true;
  }
  if (q.i && q.good >= q.wait) { q.i--; q.good = 0; q.upAt = q.T; return true; }
  return false;
}
const QUAL = { q: qualNew(), last: 0, js: 0 };
function qualFrame(t) {
  const gap = t - QUAL.last; QUAL.last = t;
  if (window.__calm && !window.__qual) return;
  if (document.visibilityState !== 'visible' || UI.sheet || LOAD.on || ST.photo) { qualStep(QUAL.q, 0, 0); return; }
  if (qualTick(QUAL.q, gap, QUAL.js, shadeDrop)) need();
}
// понадобилась ступень вниз, а тени включены на «Авто» — убираем их, чёткость остаётся
function qualTick(q, gap, js, drop) {
  const i = q.i; if (!qualStep(q, gap, js)) return false;
  if (q.i > i && drop()) { q.i = i; q.slow = 0; q.good = 0; }
  return true;
}
// снимок в фоторежиме — всегда в полную чёткость
const qualK = () => (ST.photo ? 1 : Q_STEPS[QUAL.q.i]);

// ---------- обложка мира в списке: постройка целиком, а пока её нет — весь мир ----------
const WILD = new Set(['bedrock', 'stone', 'sandstone', 'sandstone_red', 'granite', 'mossy_cobble', 'carpet_pink']);
const isBuilt = (id) => id > 0 && BL[id].cat !== 'nat' && !WILD.has(BL[id].key);
// главная постройка: клетки 8 × 8, где больше всего поставлено, и соседние с ними; [x0, y0, z0, x1, y1, z1] или null
function builtBox(w) {
  const n = Math.ceil(W / 8), m = Math.ceil(D / 8), c = new Int32Array(n * m), T = BL.map((b) => (isBuilt(b.id) ? 1 : 0));
  for (let i = 0; i < w.id.length; i++) if (T[w.id[i]]) { const x = i % W, z = Math.floor(i / W) % D; c[(x >> 3) + n * (z >> 3)]++; }
  let best = 0; for (let k = 1; k < c.length; k++) if (c[k] > c[best]) best = k;
  if (c[best] < 12) return null;
  const got = new Set([best]), q = [best], min = Math.max(3, c[best] * 0.04);
  while (q.length) { const k = q.pop(), X = k % n, Z = Math.floor(k / n); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const x = X + dx, z = Z + dz, j = x + n * z; if (x >= 0 && z >= 0 && x < n && z < m && !got.has(j) && c[j] >= min) { got.add(j); q.push(j); } } }
  const b = [1e9, 1e9, 1e9, -1, -1, -1];
  for (let i = 0; i < w.id.length; i++) if (T[w.id[i]]) { const x = i % W, z = Math.floor(i / W) % D; if (!got.has((x >> 3) + n * (z >> 3))) continue; const y = Math.floor(i / (W * D)); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], x + 1); b[4] = Math.max(b[4], y + 1); b[5] = Math.max(b[5], z + 1); }
  return b;
}
// камера обложки (отношение сторон — 8 : 5); null — снять то, что на экране (пещеры: сверху их не видно)
function coverCam(w, asp) {
  const b = builtBox(w), fov = 50 * DEG;
  if (!b && wType(w).hall) return null;
  const c = b ? [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2] : [W / 2, w.type === 'flat' ? FLAT_TOP : SEA + 5, D / 2];
  const h = b ? b.map((v, i) => Math.max(i % 3 === 1 ? 1 : 2.5, Math.abs(v - c[i % 3]))).slice(3) : [W * 0.4, 5, D * 0.4], pitch = b ? 0.45 : 0.62;
  const ty = Math.min(Math.tan(fov / 2), Math.tan(fov / 2) * asp / 1.6), tx = ty * 1.6;
  let best = null;
  for (const yaw of [0.75, 0.75 + Math.PI, 0.75 + Math.PI / 2, 0.75 - Math.PI / 2]) {
    const bas = camBasis(yaw, -pitch), dot = (q, v) => q[0] * v[0] + q[1] * v[1] + q[2] * v[2]; let dist = 6;
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) { const v = [i * h[0], j * h[1], k * h[2]], f = dot(bas.f, v); dist = Math.max(dist, Math.abs(dot(bas.u, v)) / ty - f, Math.abs(dot(bas.r, v)) / tx - f); }
    dist *= b ? 1.12 : 0.92;
    const pos = c.map((v, i) => v - bas.f[i] * dist), cam = { pos, yaw, pitch: -pitch, fov, fogNear: dist + 40, fogFar: dist + 260 };
    if (!b) return cam;
    // чтобы постройку не закрыла гора или дерево: лучи к её середине и верху
    let see = 0; for (const p of [c, [c[0], b[4] - 0.5, c[2]], [b[0] + 0.5, c[1], b[2] + 0.5], [b[3] - 0.5, c[1], b[5] - 0.5]]) { const v = p.map((q, i) => q - pos[i]), L = Math.hypot(...v), r = raycast(w, pos, v.map((q) => q / L), L, false); if (!r || (r.x >= b[0] && r.x < b[3] && r.y >= b[1] && r.z >= b[2] && r.z < b[5])) see++; }
    if (!best || see > best[0]) best = [see, cam];
    if (see === 4) break;
  }
  return best[0] || !wType(w).hall ? best[1] : null;
}
