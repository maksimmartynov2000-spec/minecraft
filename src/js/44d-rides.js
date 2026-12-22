// ===================== Парк развлечений: карусель, колесо обозрения, качели-лодка =====================
// Аттракцион — один блок-основание; всё остальное рисуется (52b-life7.js). Место вокруг занято: BL[id].ride = {r — вбок, d — вглубь, h — вверх}.
// Включён — крутится (касание, рычаг, ток). Кататься могут вы (ST.ride = {kind: 'ride', i, k}) и жители (st 'ride', goal {k: 'ride', at, seat}).
const RIDE = {
  carousel: { seats: 8, R: 2.45, w: 0.8, place: '7 × 7 клеток и 6 в высоту' },
  ferris: { seats: 8, R: 5.2, cy: 7.9, hang: 1.45, w: 0.21, place: '13 клеток в ширину, 3 в глубину и 14 в высоту' },
  swingboat: { seats: 6, L: 4.7, py: 5.7, w: 1.55, amp: 0.95, place: '9 клеток в ширину, 3 в глубину и 7 в высоту' },
};
const T_RIDE = new Uint8Array(NBLOCKS);
BL.forEach((b) => { if (b.ride) T_RIDE[b.id] = 1; });
// занятые ячейки вокруг основания при повороте f: [[dx, dy, dz], …] без самого основания
const rideMemo = {};
function rideCells(id, f) {
  const k = id + ':' + f; if (rideMemo[k]) return rideMemo[k];
  const { r, d, h } = BL[id].ride, key = BL[id].key, a = DIRS[f], l = DIRS[rotFace(f, 1)], dd = d === undefined ? r : d, out = [];
  for (let y = 0; y < h; y++) for (let q = -dd; q <= dd; q++) for (let s = -r; s <= r; s++) {
    if (!y && !q && !s) continue;
    if (key === 'carousel' && Math.hypot(s, q) > 3.45) continue;
    if (key === 'ferris' && Math.hypot(s, y + 0.5 - RIDE.ferris.cy) > 6.7 && Math.abs(s) > 3.6 - y * 0.4) continue;
    if (key === 'swingboat' && y > 5 && Math.abs(s) > 2) continue;
    out.push([l[0] * s + a[0] * q, y, l[2] * s + a[2] * q]);
  }
  return (rideMemo[k] = out);
}
// мир помнит, где аттракционы: w.rides — основания, w.rideNo — занятые ими ячейки → основание
function ridesSync(w) {
  const key = [...w.rides].map((i) => i + ':' + w.id[i] + ':' + (w.meta[i] & FMASK)).join();
  if (w.rideKey === key) return w.rideNo;
  w.rideKey = key; w.rideNo = new Map(); w.rideDyn = [];
  if (!w.rs) w.rs = new Map();
  for (const i of [...w.rs.keys()]) if (!w.rides.has(i)) w.rs.delete(i);
  for (const i of w.rides) {
    const [x, y, z] = cellXYZ(i), id = w.id[i];
    for (const [dx, dy, dz] of rideCells(id, hface(w.meta[i]))) if (inb(x + dx, y + dy, z + dz)) w.rideNo.set(idx(x + dx, y + dy, z + dz), i);
    const c = [x + 0.5, y, z + 0.5], box = (a, h0, h1, b) => w.rideDyn.push([c[0] - a, y + h0, c[2] - b, c[0] + a, y + h1, c[2] + b]);
    if (BL[id].key === 'carousel') { box(3.1, 0, 0.3, 1.3); box(1.3, 0, 0.3, 3.1); box(2.3, 0, 0.3, 2.3); box(0.7, 0.3, 4.6, 0.7); }
  }
  return w.rideNo;
}
// поместится ли аттракцион: пусто — null, иначе почему нельзя
function rideFits(w, x, y, z, id, f) {
  const no = ridesSync(w), P = RIDE[BL[id].key];
  for (const [dx, dy, dz] of rideCells(id, f)) {
    const X = x + dx, Y = y + dy, Z = z + dz, n = inb(X, Y, Z) ? getId(w, X, Y, Z) : -1;
    if (n < 0 || n === BID.water || !replaceable(n) || no.has(idx(X, Y, Z))) return BL[id].name + ': нужно ровное свободное место — ' + P.place;
  }
  return null;
}
// чей аттракцион занимает эту ячейку: номер блока или 0
function rideNear(w, x, y, z) {
  if (!w.rides.size) return 0;
  const i = ridesSync(w).get(idx(x, y, z));
  return i === undefined ? 0 : w.id[i];
}
const rideState = (w, i) => { if (!w.rs) w.rs = new Map(); let s = w.rs.get(i); if (!s) w.rs.set(i, s = { a: 0, v: 0 }); return s; };
// раз в кадр: разгон и вращение; true — что-то движется
function ridesTick(w, dt) {
  if (!w.rides.size) return false;
  ridesSync(w);
  let mv = false;
  for (const i of w.rides) {
    const s = rideState(w, i), on = w.meta[i] & ON ? 1 : 0, K = RIDE[BL[w.id[i]].key];
    s.v += (on - s.v) * Math.min(1, dt * (on ? 0.8 : 1.3)); if (!on && s.v < 0.01) s.v = 0;
    if (s.v > 0) { s.a += K.w * dt * (BL[w.id[i]].key === 'swingboat' ? 1 : s.v); mv = true; }
  }
  return mv;
}
// место k на аттракционе: {x, y — высота сиденья, z, yaw}
function rideSeat(w, i, k) {
  const [x, y, z] = cellXYZ(i), key = BL[w.id[i]].key, K = RIDE[key], s = rideState(w, i), f = hface(w.meta[i]), l = DIRS[rotFace(f, 1)], a = DIRS[f];
  const at = (u, v, q) => ({ x: x + 0.5 + l[0] * u + a[0] * q, y: y + v, z: z + 0.5 + l[2] * u + a[2] * q });
  if (key === 'carousel') {
    const t = s.a + k * Math.PI / 4, r = k % 2 ? K.R - 0.62 : K.R, p = { x: x + 0.5 + Math.cos(t) * r, y: y + 1.12 + Math.sin(s.a * 2.6 + k * 1.7) * 0.2, z: z + 0.5 + Math.sin(t) * r };
    p.yaw = Math.atan2(Math.sin(t), -Math.cos(t)); // едут вперёд по кругу
    return p;
  }
  if (key === 'ferris') { const t = s.a + k * Math.PI / 4, p = at(Math.sin(t) * K.R, K.cy - Math.cos(t) * K.R - K.hang, 0); p.yaw = yawOf(f); return p; }
  const t = Math.sin(s.a) * K.amp * s.v, u = (k >> 1) - 1, side = k % 2 ? 0.36 : -0.36, yy = -K.L + 0.62, c = Math.cos(t), S = Math.sin(t), p = at(u * 1.05 * c - yy * S, K.py + u * 1.05 * S + yy * c, side);
  p.yaw = yawOf(u < 0 || (u === 0 && side < 0) ? rotFace(f, 1) : rotFace(f, 3)); p.tilt = t;
  return p;
}
const rideFree = (w, i, no) => { const K = RIDE[BL[w.id[i]].key], out = []; for (let k = 0; k < K.seats; k++) if (k !== no && !w.ents.some((e) => e.goal && e.goal.k === 'ride' && idx(e.goal.at[0], e.goal.at[1], e.goal.at[2]) === i && e.goal.seat === k)) out.push(k); return out; };
// луч попал в аттракцион? → {t, i}
function rayRides(w, pos, d, tMax) {
  let best = null;
  for (const i of w.rides) {
    const [x, y, z] = cellXYZ(i), key = BL[w.id[i]].key, f = hface(w.meta[i]), ax = f < 2 ? 0 : 2, la = 2 - ax, c = [x + 0.5, y, z + 0.5];
    const r = key === 'carousel' ? [2.9, 2.9] : key === 'ferris' ? [6, 0.7] : [3, 0.8], h = key === 'carousel' ? 5.4 : key === 'ferris' ? 13.2 : 6.2, b = [0, y, 0, 0, y + h, 0];
    b[la] = c[la] - r[0]; b[la + 3] = c[la] + r[0]; b[ax] = c[ax] - r[1]; b[ax + 3] = c[ax] + r[1];
    const hb = rayBox(pos, d, b), t = hb ? hb[0] : 1e9; if (t > tMax || (best && t > best.t)) continue;
    if (key === 'ferris') { const p = [0, 1, 2].map((q) => pos[q] + d[q] * t), q = Math.hypot(p[la] - c[la], p[1] - y - RIDE.ferris.cy); if (q > 6.1 && !(Math.abs(p[la] - c[la]) < 2.6 && p[1] < y + 6)) continue; }
    best = { t, i, box: b };
  }
  return best;
}
// житель сел: едет со своим местом. true — ещё катается
function folkRide(w, e, dt, opt) {
  const g = e.goal, i = idx(g.at[0], g.at[1], g.at[2]);
  if (!T_RIDE[w.id[i]] || opt.night || e.tame) return false;
  if (!(w.meta[i] & ON)) e.wait = Math.min(e.wait, 5);
  e.wait -= dt; if (e.wait <= 0 && !(BL[w.id[i]].key === 'ferris' && rideSeat(w, i, g.seat).y > g.at[1] + 2.5)) return false; // с колеса — только внизу
  const p = rideSeat(w, i, g.seat); e.x = p.x; e.y = p.y; e.z = p.z; e.yaw = p.yaw; e.walk = 0;
  return true;
}
// пойти кататься: ближайший включённый аттракцион со свободным местом
function folkToRide(w, e, only) {
  let best = null;
  for (const i of w.rides) {
    if (!(w.meta[i] & ON) || (only !== undefined && only !== i)) continue;
    const at = cellXYZ(i), d = Math.hypot(at[0] - e.c[0], at[2] - e.c[2]); if (d > 30 || Math.abs(at[1] - e.c[1]) > 6 || (best && d > best.d)) continue;
    const free = rideFree(w, i, G.mySeat && G.mySeat[0] === i ? G.mySeat[1] : -1); if (free.length) best = { d, i, at, seat: free[Math.floor(entRnd() * free.length)] };
  }
  if (!best) return false;
  const no = ridesSync(w), i = best.i;
  folkAsk(e, { k: 'ride', at: best.at, seat: best.seat }, (x, y, z) => HF.some((f) => no.get(idx(clamp(x + DIRS[f][0], 0, W - 1), y, clamp(z + DIRS[f][2], 0, D - 1))) === i), 3200);
  return true;
}
