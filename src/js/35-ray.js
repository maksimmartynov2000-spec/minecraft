// ===================== Луч (на что нажали) и движение игрока =====================
const CROSS_SEL = [3, 0, 3, 13, 13, 13];
// коробки выделения ячейки в долях блока ([x0,y0,z0,x1,y1,z1]) или null — целый куб
function selBoxes(w, x, y, z, id, meta) {
  const b = BL[id];
  if (b.shape === 'cube' || b.shape === 'liquid') return null;
  if (b.shape === 'cross') return [CROSS_SEL.map((v) => v / 16)];
  const bx = shapeBoxes(w, x, y, z, id, meta).map((s) => (s.b || s.cross).map((v) => v / 16));
  if (b.shape === 'lever') return [bx[0], [Math.min(bx[0][0], bx[1][0]), Math.min(bx[0][1], bx[1][1]), Math.min(bx[0][2], bx[1][2]), Math.max(bx[0][3], bx[2][3]), Math.max(bx[0][4], bx[2][4]), Math.max(bx[0][5], bx[2][5])]];
  if (b.shape === 'wire') return [[2 / 16, 0, 2 / 16, 14 / 16, 2 / 16, 14 / 16]];
  if (b.shape === 'torch') return [[bx[0][0] - 1 / 16, bx[0][1], bx[0][2] - 1 / 16, bx[0][3] + 1 / 16, bx[0][4], bx[0][5] + 1 / 16]];
  return bx;
}
// пересечение луча с коробкой: [t, грань] или null
function rayBox(o, d, b) {
  let t0 = -Infinity, t1 = Infinity, ax = -1, neg = false;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-12) { if (o[a] < b[a] || o[a] > b[a + 3]) return null; continue; }
    let ta = (b[a] - o[a]) / d[a], tb = (b[a + 3] - o[a]) / d[a];
    let n = true; // вход через меньшую сторону → нормаль −
    if (ta > tb) { const s = ta; ta = tb; tb = s; n = false; }
    if (ta > t0) { t0 = ta; ax = a; neg = n; }
    if (tb < t1) t1 = tb;
    if (t0 > t1) return null;
  }
  if (t1 < 0) return null;
  return [Math.max(t0, 0), ax < 0 ? 2 : ax * 2 + (neg ? 1 : 0)];
}
// Луч из точки o по направлению d (единичный). Возвращает первую ячейку, в которую он упёрся:
// {x, y, z, id, meta, face, t}. water — останавливаться на воде.
function raycast(w, o, d, maxT, water) {
  const box = rayBox(o, d, [0, 0, 0, W, H, D]);
  if (!box) return null;
  let t = box[0];
  const p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
  let cx = clamp(Math.floor(p[0]), 0, W - 1), cy = clamp(Math.floor(p[1]), 0, H - 1), cz = clamp(Math.floor(p[2]), 0, D - 1);
  const st = [d[0] > 0 ? 1 : -1, d[1] > 0 ? 1 : -1, d[2] > 0 ? 1 : -1];
  const td = [Math.abs(1 / d[0]), Math.abs(1 / d[1]), Math.abs(1 / d[2])];
  const nb = (c, a) => (st[a] > 0 ? c + 1 : c);
  const tm = [
    d[0] ? (nb(cx, 0) - o[0]) / d[0] : Infinity,
    d[1] ? (nb(cy, 1) - o[1]) / d[1] : Infinity,
    d[2] ? (nb(cz, 2) - o[2]) / d[2] : Infinity,
  ];
  let face = box[1];
  const lim = maxT || 200;
  for (let k = 0; k < 600; k++) {
    if (t > lim) return null;
    const i = idx(cx, cy, cz), id = w.id[i];
    if (id && (id !== BID.water || water)) {
      const sb = selBoxes(w, cx, cy, cz, id, w.meta[i]);
      if (!sb) return { x: cx, y: cy, z: cz, id, meta: w.meta[i], face, t, fy: o[1] + d[1] * t - cy };
      let best = null;
      for (const b of sb) {
        const h = rayBox(o, d, [cx + b[0], cy + b[1], cz + b[2], cx + b[3], cy + b[4], cz + b[5]]);
        if (h && (!best || h[0] < best[0])) best = h;
      }
      if (best) return { x: cx, y: cy, z: cz, id, meta: w.meta[i], face: best[1], t: best[0], fy: o[1] + d[1] * best[0] - cy };
    }
    // следующая ячейка
    let a = 0;
    if (tm[1] < tm[a]) a = 1;
    if (tm[2] < tm[a]) a = 2;
    t = tm[a]; tm[a] += td[a];
    if (a === 0) cx += st[0]; else if (a === 1) cy += st[1]; else cz += st[2];
    face = a * 2 + (st[a] > 0 ? 1 : 0);
    if (cx < 0 || cy < 0 || cz < 0 || cx >= W || cy >= H || cz >= D) return null;
  }
  return null;
}

// ---------- столкновения ----------
// твёрдые коробки ячейки (в блоках, мировые координаты)
function collBoxes(w, x, y, z, out) {
  if (!inb(x, y, z)) { if (y < 0) out.push([x, y, z, x + 1, y + 1, z + 1]); return; }
  const i = idx(x, y, z), id = w.id[i];
  if (!id) return;
  if (T_SOLID[id]) { out.push([x, y, z, x + 1, y + 1, z + 1]); return; }
  const sh = BL[id].shape;
  if (sh === 'door' || sh === 'trapdoor') for (const s of shapeBoxes(w, x, y, z, id, w.meta[i])) out.push([x + s.b[0] / 16, y + s.b[1] / 16, z + s.b[2] / 16, x + s.b[3] / 16, y + s.b[4] / 16, z + s.b[5] / 16]);
  else if (BL[id].coll) for (const b of collShape(w, x, y, z, id, w.meta[i])) out.push([x + b[0] / 16, y + b[1] / 16, z + b[2] / 16, x + b[3] / 16, y + b[4] / 16, z + b[5] / 16]);
}
const STEP_UP = 0.55; // ступенька и плита — шагом, без прыжка
const onLadder = (w, p) => BL[getId(w, Math.floor(p.x), Math.floor(p.y + 0.2), Math.floor(p.z))].shape === 'ladder' || BL[getId(w, Math.floor(p.x), Math.floor(p.y + 1), Math.floor(p.z))].shape === 'ladder';
const PW_ = 0.3, PH = 1.8, EYE = 1.62;
function playerAABB(p) { return [p.x - PW_, p.y, p.z - PW_, p.x + PW_, p.y + PH, p.z + PW_]; }
function boxesNear(w, a) {
  const out = [];
  for (let y = Math.floor(a[1]) - 1; y <= Math.floor(a[4]); y++)
    for (let z = Math.floor(a[2]); z <= Math.floor(a[5]); z++)
      for (let x = Math.floor(a[0]); x <= Math.floor(a[3]); x++) collBoxes(w, x, y, z, out);
  if (w.dyn) for (const b of w.dyn) out.push(b);
  return out;
}
const overlap = (a, b) => a[0] < b[3] && a[3] > b[0] && a[1] < b[4] && a[4] > b[1] && a[2] < b[5] && a[5] > b[2];
// сдвиг по одной оси с упором в стены; возвращает true, если упёрлись
function moveAxis(w, p, ax, dv) {
  if (!dv) return false;
  const key = ax === 0 ? 'x' : ax === 1 ? 'y' : 'z';
  const a = playerAABB(p);
  a[ax] += Math.min(dv, 0); a[ax + 3] += Math.max(dv, 0);
  const boxes = boxesNear(w, a);
  let v = dv;
  const cur = playerAABB(p);
  for (const b of boxes) {
    if (overlap(cur, b)) continue; // уже внутри (например, дверь закрылась на игроке) — не держит
    const m = [...cur]; m[ax] += Math.min(v, 0); m[ax + 3] += Math.max(v, 0);
    if (!overlap(m, b)) continue;
    if (v > 0) v = Math.min(v, b[ax] - cur[ax + 3] - 1e-4);
    else v = Math.max(v, b[ax + 3] - cur[ax] + 1e-4);
  }
  p[key] += v;
  return Math.abs(v - dv) > 1e-6;
}
const cellIs = (w, x, y, z, id) => getId(w, Math.floor(x), Math.floor(y), Math.floor(z)) === id;
// Шаг игрока. inp: mx, mz — куда идти (мир, длина 0…1), up, down, jump (одно нажатие)
function stepPlayer(w, p, inp, dt) {
  const inWater = cellIs(w, p.x, p.y + 0.4, p.z, BID.water) || cellIs(w, p.x, p.y + 1.2, p.z, BID.water);
  p.inWater = inWater;
  const run = inp.run && !inWater, sp = p.fly ? (run ? 17 : 9) : inWater ? 2.6 : run ? 7.2 : 4.4;
  const k = Math.min(1, dt * (p.fly ? 8 : 14));
  p.vx += (inp.mx * sp - p.vx) * k;
  p.vz += (inp.mz * sp - p.vz) * k;
  if (p.fly) {
    p.vy += (((inp.up ? 1 : 0) - (inp.down ? 1 : 0)) * (run ? 11 : 7) - p.vy) * Math.min(1, dt * 10);
  } else if (inWater) {
    p.vy = Math.max(p.vy - 10 * dt, -2.5);
    if (inp.up || inp.jump) p.vy = Math.min(p.vy + 22 * dt, 3.2);
  } else {
    p.vy = Math.max(p.vy - 28 * dt, -40);
    if ((inp.up || inp.jump) && p.onGround) p.vy = 8.6;
  }
  const ladder = !p.fly && !inWater && onLadder(w, p);
  if (ladder) {
    p.vy = Math.max(p.vy, -2.4);
    if (inp.up || inp.jump || (Math.abs(inp.mx) + Math.abs(inp.mz) > 0.2 && p.hitWall)) p.vy = 3.2;
    else if (inp.down) p.vy = -2.4;
  }
  const x0 = p.x, y0 = p.y, z0 = p.z, dx = p.vx * dt, dz = p.vz * dt;
  let hx = moveAxis(w, p, 0, dx);
  let hz = moveAxis(w, p, 2, dz);
  const wasGround = p.onGround;
  // шагнуть на ступеньку или плиту: попробовать то же движение на полблока выше и опуститься
  if ((hx || hz) && wasGround && !p.fly) {
    const q = { x: x0, y: y0, z: z0 };
    moveAxis(w, q, 1, STEP_UP);
    const qx = moveAxis(w, q, 0, dx), qz = moveAxis(w, q, 2, dz);
    moveAxis(w, q, 1, -STEP_UP - 0.05);
    if (Math.hypot(q.x - x0, q.z - z0) > Math.hypot(p.x - x0, p.z - z0) + 1e-3 && q.y - y0 > 1e-3) { p.x = q.x; p.y = q.y; p.z = q.z; hx = qx; hz = qz; }
  }
  p.hitWall = hx || hz;
  const hy = moveAxis(w, p, 1, p.vy * dt);
  p.onGround = hy && p.vy < 0;
  if (hy) p.vy = 0;
  // автопрыжок: упёрлись в ступеньку высотой в блок, а над ней свободно
  if (p.autoJump && !p.fly && wasGround && (hx || hz) && (Math.abs(inp.mx) + Math.abs(inp.mz) > 0.2)) {
    const fx = p.x + Math.sign(inp.mx) * 0.6, fz = p.z + Math.sign(inp.mz) * 0.6;
    const yb = Math.floor(p.y + 0.01);
    const free = !T_SOLID[getId(w, Math.floor(fx), yb + 1, Math.floor(fz))] && !T_SOLID[getId(w, Math.floor(fx), yb + 2, Math.floor(fz))];
    if (free) p.vy = 8.6;
  }
  if (p.onGround && p.fly) p.fly = false;
  p.x = clamp(p.x, PW_, W - PW_); p.z = clamp(p.z, PW_, D - PW_);
  if (p.y < 0) { p.y = 0; p.vy = 0; p.onGround = true; }
  if (p.y > H + 20) { p.y = H + 20; p.vy = 0; }
}
// плиты под ногами игрока
function platesUnder(w, p) {
  const out = [], y = Math.floor(p.y + 0.02);
  for (const x of [Math.floor(p.x - PW_ + 0.05), Math.floor(p.x + PW_ - 0.05)])
    for (const z of [Math.floor(p.z - PW_ + 0.05), Math.floor(p.z + PW_ - 0.05)])
      if (getId(w, x, y, z) === BID.plate) { const i = idx(x, y, z); if (!out.includes(i)) out.push(i); }
  return out;
}
