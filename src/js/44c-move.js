// ===================== Механизмы версии 7, которые двигаются: мост, поршень, эскалатор, канатная дорога =====================
// Как лифт: пока едет, самих блоков в мире нет — они в w.ents и рисуются 52b-life7.js; доехали — снова блоки.
// {k: 'bridge', f — сторона петли, up — куда, t — 0…1, cells: [[x, y, z, meta]] — где встанут, pv: [x, y, z] — ось петли, lanes: [[сдвиг вдоль оси, k]]}
// {k: 'push', i — поршень, d, cells: [[x, y, z, id, meta]] — где встанут, t, back — втягивается}

// ---------- подъёмный мост ----------
// Опущен: доски — вровень с верхом своей ячейки (как соседний целый блок). Поднят: стоит стеной у петли, на клетку выше.
// Поднимаются и опускаются все связные ячейки, которые смотрят в одну сторону. Ток есть — поднят, пропал — опустился.
const BRIDGE_T = 1.7, BRIDGE_MAX = 220, BRIDGE_LEN = 16;
function bridgeGroup(w, x, y, z) {
  if (getId(w, x, y, z) !== BID.bridge) return null;
  const m0 = getMeta(w, x, y, z), f = hface(m0), up = !!(m0 & UP), ax = f < 2 ? 0 : 2, la = 2 - ax, o = DIRS[f ^ 1][ax];
  const seen = new Set([idx(x, y, z)]), q = [[x, y, z]], cells = [];
  while (q.length && cells.length < BRIDGE_MAX) {
    const c = q.pop(); cells.push([...c, getMeta(w, c[0], c[1], c[2])]);
    for (const [a, s] of [[la, 1], [la, -1], [up ? 1 : ax, 1], [up ? 1 : ax, -1]]) {
      const n = c.slice(); n[a] += s;
      if (!inb(n[0], n[1], n[2])) continue;
      const i = idx(n[0], n[1], n[2]);
      if (seen.has(i) || w.id[i] !== BID.bridge || hface(w.meta[i]) !== f || !!(w.meta[i] & UP) !== up) continue;
      seen.add(i); q.push(n);
    }
  }
  const a0 = Math.min(...cells.map((c) => c[ax] * o)), y0 = up ? Math.min(...cells.map((c) => c[1])) - 1 : y;
  const list = cells.map((c) => {
    const k = up ? c[1] - y0 - 1 : c[ax] * o - a0, t = c.slice(0, 3);
    if (up) { t[ax] = (a0 + k) * o; t[1] = y0; } else { t[ax] = a0 * o; t[1] = y0 + 1 + k; }
    return { c, k, t };
  });
  return { f, up, ax, la, o, a0, y0, list };
}
// ячейка, где мост лежит, когда опущен (туда и подводят ток)
function bridgeHome(w, i) {
  const m = w.meta[i]; if (!(m & UP)) return i;
  const f = hface(m); let k = 0, j = i;
  while (j - W * D >= 0 && w.id[j - W * D] === BID.bridge && w.meta[j - W * D] & UP && hface(w.meta[j - W * D]) === f && k < BRIDGE_LEN) { j -= W * D; k++; }
  const [x, y, z] = cellXYZ(j), d = DIRS[f ^ 1], X = x + d[0] * k, Z = z + d[2] * k;
  return inb(X, y - 1, Z) ? idx(X, y - 1, Z) : i;
}
let bridgeWhy = '';
function bridgeGo(w, x, y, z, up) {
  bridgeWhy = '';
  const g = bridgeGroup(w, x, y, z); if (!g || g.up === up) return null;
  if (Math.max(...g.list.map((q) => q.k)) >= BRIDGE_LEN) { bridgeWhy = 'Слишком длинный мост: не больше ' + BRIDGE_LEN + ' клеток'; return null; }
  const own = new Set(g.list.map((q) => idx(q.c[0], q.c[1], q.c[2])));
  for (const { t } of g.list) {
    if (!inb(t[0], t[1], t[2])) { bridgeWhy = 'Мост упрётся в край мира'; return null; }
    const id = getId(w, t[0], t[1], t[2]);
    if (!own.has(idx(t[0], t[1], t[2])) && (!replaceable(id) || (up && id === BID.water))) { bridgeWhy = (up ? 'Поднять мешает: ' : 'Опустить мешает: ') + BL[id].name.toLowerCase(); return null; }
  }
  const p = G.walker && G.walker();
  if (p && up && g.list.some(({ c }) => Math.abs(p.x - c[0] - 0.5) < 0.8 && Math.abs(p.z - c[2] - 0.5) < 0.8 && p.y > c[1] && p.y < c[1] + 2.2)) { bridgeWhy = 'Сойдите с моста — и он поднимется'; return null; }
  const touched = [];
  for (const { c } of g.list) {
    // мост поднялся из воды — под ним снова вода
    const wet = up && HF.some((h) => { const X = c[0] + DIRS[h][0], Z = c[2] + DIRS[h][2]; return getId(w, X, c[1], Z) === BID.water; });
    rawSet(w, c[0], c[1], c[2], wet ? BID.water : 0, 0); touched.push(idx(c[0], c[1], c[2]));
  }
  if (up) { // вода дотекает до середины моста
    for (let pass = 0; pass < BRIDGE_LEN; pass++) { let ch = false; for (const { c } of g.list) if (!getId(w, c[0], c[1], c[2]) && HF.some((h) => getId(w, c[0] + DIRS[h][0], c[1], c[2] + DIRS[h][2]) === BID.water)) { rawSet(w, c[0], c[1], c[2], BID.water, 0); ch = true; } if (!ch) break; }
  }
  const pv = [0, g.y0 + 1, 0]; pv[g.ax] = g.a0 * g.o + (g.o > 0 ? 0 : 1);
  const e = { k: 'bridge', f: g.f, up, t: 0, pv, la: g.la, cells: g.list.map(({ c, t }) => [t[0], t[1], t[2], (c[3] & ~UP) | (up ? UP : 0)]), lanes: g.list.map(({ c, k }) => [c[g.la], k]) };
  w.ents.push(e);
  settle(touched);
  return e;
}
function bridgeLand(w, e) {
  const ch = [];
  for (const [x, y, z, m] of e.cells) if (replaceable(getId(w, x, y, z))) { rawSet(w, x, y, z, BID.bridge, m); ch.push(idx(x, y, z)); }
  w.ents.splice(w.ents.indexOf(e), 1);
  settle(powerAndSettle(ch)); flushEv();
}
// ток на мосту поменялся: поднять, если под током хоть одна ячейка
function bridgePower(w, x, y, z) {
  const g = bridgeGroup(w, x, y, z); if (!g) return null;
  return bridgeGo(w, x, y, z, g.list.some((q) => q.c[3] & PW));
}

// ---------- поршень ----------
const PUSH_MAX = 8, PUSH_T = 0.2;
// куда толкает новый поршень: ↻ переключает — от стены, вверх, от вас, вправо, к вам, влево
const PIS_NAME = ['от опоры', 'вверх', 'от вас', 'вправо', 'к вам', 'влево'];
function pistonFace(x, z, cam, rot, face) {
  const t = faceToward(x, z, cam);
  return rot === 0 ? (face === undefined ? 2 : face) : rot === 1 ? 2 : rotFace(t, [2, 1, 0, 3][rot - 2]);
}
const canPush = (id) => { const b = BL[id]; return !b.unbreak && !b.attach && !b.text && !b.ride && !b.hidden && b.shape !== 'bridge' && b.shape !== 'cable' && id !== BID.lift && id !== BID.piston && id !== BID.sgate; };
// держится ли что-нибудь на этой ячейке
function holdsAny(w, x, y, z) {
  for (let f = 0; f < 6; f++) { const d = DIRS[f], n = getId(w, x + d[0], y + d[1], z + d[2]); if (n && !BL[n].replace && supportFace(n, getMeta(w, x + d[0], y + d[1], z + d[2])) === f) return true; }
  return false;
}
function pistonGo(w, x, y, z, ext) {
  const i = idx(x, y, z); if (w.id[i] !== BID.piston) return false;
  for (const e of w.ents.slice()) if (e.k === 'push' && e.i === i) pushLand(w, e);
  const m = w.meta[i], f = PIS_F(m), d = DIRS[f], at = (k) => [x + d[0] * k, y + d[1] * k, z + d[2] * k], cells = [], old = [];
  if (!!(m & ON) === ext) return false;
  if (ext) {
    for (let k = 1; ; k++) {
      const c = at(k); if (!inb(c[0], c[1], c[2])) return false;
      const id = getId(w, c[0], c[1], c[2]); if (replaceable(id)) break;
      if (k > PUSH_MAX || !canPush(id) || holdsAny(w, c[0], c[1], c[2])) return false;
      old.push(c); cells.push([...at(k + 1), id, getMeta(w, c[0], c[1], c[2])]);
    }
    cells.push([...at(1), BID.piston_head, f]);
    w.meta[i] = m | ON;
  } else {
    const h = at(1), n = at(2);
    if (getId(w, h[0], h[1], h[2]) === BID.piston_head) { old.push(h); cells.push([x, y, z, BID.piston_head, f]); }
    else { w.meta[i] = m & ~ON; settle([i]); return true; }
    const id = inb(n[0], n[1], n[2]) ? getId(w, n[0], n[1], n[2]) : 0;
    if (id && !replaceable(id) && canPush(id) && !holdsAny(w, n[0], n[1], n[2])) { old.push(n); cells.push([...h, id, getMeta(w, n[0], n[1], n[2])]); }
  }
  for (const c of old) rawSet(w, c[0], c[1], c[2], 0, 0);
  w.ents.push({ k: 'push', i, d: ext ? d : d.map((v) => -v), cells, t: 0, back: !ext });
  settle(powerAndSettle([i, ...old.map((c) => idx(c[0], c[1], c[2]))]));
  return true;
}
function pushLand(w, e) {
  const ch = [e.i], j = w.ents.indexOf(e); if (j < 0) return;
  w.ents.splice(j, 1);
  if (e.back && w.id[e.i] === BID.piston) w.meta[e.i] &= ~ON;
  for (const [x, y, z, id, m] of e.cells) {
    if (e.back && id === BID.piston_head) continue; // втянулся в корпус
    if (id === BID.piston_head && w.id[e.i] !== BID.piston) continue;
    if (replaceable(getId(w, x, y, z))) { rawSet(w, x, y, z, id, m); ch.push(idx(x, y, z)); }
  }
  settle(powerAndSettle(ch)); flushEv();
}
// игрок на пути: сдвинуть вместе с блоком; вверх — подбросить
function pushStep(w, e, dt, who) {
  const t0 = e.t; e.t = Math.min(1, e.t + dt / PUSH_T);
  if (who && !(e.back)) {
    const a = playerAABB(who), k = 1 - e.t;
    for (const [x, y, z] of e.cells) {
      const b = [x - e.d[0] * k, y - e.d[1] * k, z - e.d[2] * k];
      if (!overlap(a, [b[0], b[1], b[2], b[0] + 1, b[1] + 1, b[2] + 1])) continue;
      if (e.d[1] > 0) { who.y = b[1] + 1 + 1e-3; who.vy = 9.5; who.onGround = false; } else { const v = (e.t - t0) * 1.02; moveAxis({ ...w, dyn: null }, who, 0, e.d[0] * v); moveAxis({ ...w, dyn: null }, who, 2, e.d[2] * v); }
      break;
    }
  }
  if (e.t >= 1) pushLand(w, e);
}
// шток без поршня или поршень без штока (отменили, стёрли, залили): привести в порядок. true — ячейку поправить
function pistonOrphan(w, x, y, z) {
  const id = getId(w, x, y, z), m = getMeta(w, x, y, z), d = DIRS[PIS_F(m)];
  if (id === BID.piston_head) return !(getId(w, x - d[0], y - d[1], z - d[2]) === BID.piston && getMeta(w, x - d[0], y - d[1], z - d[2]) & ON && PIS_F(getMeta(w, x - d[0], y - d[1], z - d[2])) === PIS_F(m));
  if (id === BID.piston && m & ON) return !(getId(w, x + d[0], y + d[1], z + d[2]) === BID.piston_head) && !w.ents.some((e) => e.k === 'push' && e.i === idx(x, y, z));
  return false;
}

// ---------- эскалатор ----------
// Ход — var2: 0 — вверх, 1 — вниз, 2 — стоит. Низ — к грани FMASK, как у ступенек.
const ESC_V = 1.45, ESC_NAME = ['едет вверх', 'едет вниз', 'стоит'];
function escFlight(w, x, y, z) {
  const f = hface(getMeta(w, x, y, z)), u = DIRS[f ^ 1], l = DIRS[rotFace(f, 1)], seen = new Set([idx(x, y, z)]), q = [[x, y, z]];
  while (q.length && seen.size < 200) {
    const [a, b, c] = q.pop();
    for (const [p, s, t] of [[a + u[0], b + 1, c + u[2]], [a - u[0], b - 1, c - u[2]], [a + l[0], b, c + l[2]], [a - l[0], b, c - l[2]]]) {
      if (!inb(p, s, t)) continue; const i = idx(p, s, t);
      if (seen.has(i) || w.id[i] !== BID.escalator || hface(w.meta[i]) !== f) continue;
      seen.add(i); q.push([p, s, t]);
    }
  }
  return [...seen];
}
// высота «ленты» в точке (x, z) у эскалатора рядом с высотой y; null — эскалатора нет
function escAt(w, x, y, z) {
  const X = Math.floor(x), Z = Math.floor(z);
  for (const Y of [Math.floor(y + 0.05), Math.floor(y + 0.05) - 1]) {
    if (getId(w, X, Y, Z) !== BID.escalator) continue;
    const m = getMeta(w, X, Y, Z), f = hface(m), d = DIRS[f ^ 1], u = d[0] ? (d[0] > 0 ? x - X : 1 - x + X) : d[2] > 0 ? z - Z : 1 - z + Z;
    const top = getId(w, X + d[0], Y + 1, Z + d[2]) === BID.escalator ? u + 0.5 : Math.min(1, u + 0.5);
    return { X, Y, Z, d, k: var2(m), h: Y + top };
  }
  return null;
}
// везёт того, кто стоит на ступенях; true — везёт
function escCarry(w, p, dt) {
  if (p.fly || p.vy > 1) return false;
  const e = escAt(w, p.x, p.y, p.z);
  if (!e || p.y > e.h + 0.3 || p.y < e.h - 0.75) return false;
  if (e.k === 2) { // стоит — обычная лестница: не провалиться между ступенями
    const a = playerAABB(p); let t = p.y;
    for (const b of boxesNear(w, a)) if (overlap(a, b) && b[4] - p.y < 0.75) t = Math.max(t, b[4]);
    if (t > p.y) { p.y = t; p.vy = 0; p.onGround = true; }
    return false;
  }
  const v = ESC_V * dt * (e.k === 0 ? 1 : -1), x = p.x + e.d[0] * v, z = p.z + e.d[2] * v, n = escAt(w, x, p.y, z), y = n ? n.h : e.k === 0 ? Math.max(p.y, e.h) : p.y;
  const a = playerAABB({ x, y: y + 0.01, z });
  for (let Y = Math.floor(a[1]); Y <= Math.floor(a[4]); Y++) for (let Z = Math.floor(a[2]); Z <= Math.floor(a[5]); Z++) for (let X = Math.floor(a[0]); X <= Math.floor(a[3]); X++) {
    if (getId(w, X, Y, Z) === BID.escalator) continue;
    const bx = []; collBoxes(w, X, Y, Z, bx);
    if (bx.some((b) => overlap(a, b) && b[4] - y > 0.2)) { p.y = Math.max(p.y, e.h); p.vy = 0; p.onGround = true; return true; }
  }
  p.x = x; p.z = z; p.y = Math.max(y, p.y > y + 0.05 && !n ? p.y : y); p.vy = 0; p.onGround = true;
  return true;
}

// ---------- канатная дорога ----------
// Станции сами находят пару: ближайшую свободную в 4–90 клетках. Две кабинки ходят по кругу по часам (ничего не хранится).
const CABLE = { v: 3.4, stop: 6, rope: 3.75, side: 1.15, min: 4, max: 90 };
let cableMemo = { key: '', w: null, pairs: [] };
function cablePairs(w) {
  const st = []; for (const i of w.mech) if (w.id[i] === BID.cable) st.push(i);
  st.sort((a, b) => a - b);
  const key = st.join();
  if (cableMemo.key === key && cableMemo.w === w) return cableMemo.pairs;
  const P = st.map(cellXYZ), all = [], used = new Set(), pairs = [];
  for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
    const h = Math.hypot(P[a][0] - P[b][0], P[a][2] - P[b][2]);
    if (h >= CABLE.min && h <= CABLE.max && Math.abs(P[a][1] - P[b][1]) < h * 1.4) all.push([Math.hypot(h, P[a][1] - P[b][1]), a, b]);
  }
  all.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
  for (const [L, a, b] of all) if (!used.has(a) && !used.has(b)) { used.add(a); used.add(b); pairs.push({ a: P[a], b: P[b], L, off: 0 }); }
  cableMemo = { key, w, pairs };
  return pairs;
}
const cablePair = (w, x, y, z) => cablePairs(w).find((p) => sameCell(p.a, [x, y, z]) || sameCell(p.b, [x, y, z])) || null;
const cablePeriod = (p) => 2 * (p.L / CABLE.v + CABLE.stop);
// точка каната: l — доля пути 0…1, q — вбок
function ropeAt(p, l, q) {
  const dx = p.b[0] - p.a[0], dz = p.b[2] - p.a[2], h = Math.hypot(dx, dz), sag = Math.min(1.4, p.L * 0.028);
  return [p.a[0] + 0.5 + dx * l - dz / h * q, lerp(p.a[1], p.b[1], l) + CABLE.rope - sag * 4 * l * (1 - l), p.a[2] + 0.5 + dz * l + dx / h * q];
}
// кабинка k (0, 1) в момент t: {x, y, z — точка на канате, yaw, at — на какой станции стоит (0 — a, 1 — b) или −1}
function cabinAt(p, k, t) {
  const P = cablePeriod(p), go = p.L / CABLE.v; let s = ((t + p.off + k * P / 2) % P + P) % P, back = false;
  if (s >= P / 2) { s -= P / 2; back = true; }
  let l = 0, q = CABLE.side, at = -1, turn = 0;
  if (s < CABLE.stop) { at = back ? 1 : 0; turn = smooth(clamp((s - 0.4) / 1.6, 0, 1)); q = -CABLE.side + 2 * CABLE.side * turn; } // объезжает мачту и ждёт
  else { const u = (s - CABLE.stop) / go; l = clamp(u - Math.sin(u * 2 * Math.PI) * 0.03, 0, 1); }
  if (back) { l = 1 - l; q = -q; }
  const out = at >= 0 ? Math.cos((q / CABLE.side) * Math.PI / 2) * 0.55 / p.L : 0, r = ropeAt(p, back ? l + out : l - out, q);
  const yaw = Math.atan2(-(p.b[0] - p.a[0]), -(p.b[2] - p.a[2]));
  return { x: r[0], y: r[1], z: r[2], yaw, at, s, wait: at >= 0 && s > 2 };
}
// к этой станции: сдвинуть часы пары так, чтобы кабинка стояла здесь и ждала
function cableCall(p, end, t) {
  for (const k of [0, 1]) { const c = cabinAt(p, k, t); if (c.at === end && c.wait && c.s < CABLE.stop - 1.2) return k; }
  const P = cablePeriod(p), want = end === 0 ? 2.05 : P / 2 + 2.05; // место кабинки 0 в круге
  p.off += want - (((t + p.off) % P + P) % P);
  return 0;
}
// луч попал в мачту станции или в кабинку → {t, i — станция, box}
function rayCable(w, pos, d, tMax, t) {
  let best = null;
  const hit = (b, i) => { const h = rayBox(pos, d, b); if (h && h[0] < tMax && (!best || h[0] < best.t)) best = { t: h[0], i, box: b }; };
  for (const i of w.mech) if (w.id[i] === BID.cable) { const [x, y, z] = cellXYZ(i); hit([x + 0.1, y, z + 0.1, x + 0.9, y + 4.2, z + 0.9], i); }
  if (best || w.mech.size) for (const p of cablePairs(w)) for (const k of [0, 1]) { const c = cabinAt(p, k, t), n = c.at === 1 || (c.at < 0 && Math.hypot(c.x - p.b[0], c.z - p.b[2]) < p.L / 2) ? p.b : p.a; hit([c.x - 0.8, c.y - 3, c.z - 0.9, c.x + 0.8, c.y - 0.9, c.z + 0.9], idx(n[0], n[1], n[2])); }
  return best;
}
