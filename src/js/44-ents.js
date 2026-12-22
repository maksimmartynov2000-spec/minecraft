// ===================== Живое и подвижное: вагонетка, лифт, животные =====================
// Это не блоки: они живут в w.ents и двигаются плавно. Сохраняются вместе с видом мира (65-save.js, entsSave / entsLoad).
// {k: 'cart', x, y, z — ячейка рельсов, a, b — грани входа и выхода, t — путь по ячейке 0…1, on — едет, wait — стоит на остановке,
//  loco — паровозик, flip — кузов стоит задом к ходу}. Поезд: у переднего cars — вагоны по порядку и path — пройденные ячейки
//  [x, y, z, a, b] от его собственной назад; у вагона lead — передний. on, wait и go живут у переднего (trainOf)
// {k: 'boat', x, y, z, yaw, vx, vz} — лодка на поверхности воды; ею правит игрок (boatStep)
// {k: 'lift', cells: [[x, z, meta]], y — высота, to — куда} — пока едет, самих блоков лифта в мире нет; приехал — снова блоки
// {k: 'cat' | 'hen' | 'sheep', x, y, z — где стоит, yaw, c — ячейка, n — следующая, home — откуда далеко не уходит, tame — ходит за вами}
const PETS = { cat: { name: 'Кошка', sp: 1.7, r: 0.3, h: 0.7, eye: 0.45 }, hen: { name: 'Курица', sp: 1.1, r: 0.26, h: 0.75, eye: 0.6 }, sheep: { name: 'Овца', sp: 0.9, r: 0.45, h: 1.1, eye: 0.85 } };
const isPet = (e) => !!PETS[e.k];
const entRnd = rng(20261220);

// ---------- вагонетка ----------
const CART = { v: 3.8, vUp: 2.7, vDown: 5.4, wait: 3 };
// путь по ячейке: точка при t (0…1) от грани a к грани b; высота — по подъёму рельсов
function railPoint(w, x, y, z, a, b, t) {
  const pa = [0.5 + DIRS[a][0] * 0.5, 0.5 + DIRS[a][2] * 0.5], pb = [0.5 + DIRS[b][0] * 0.5, 0.5 + DIRS[b][2] * 0.5];
  let px, pz, dx, dz;
  if ((a ^ 1) === b) { px = lerp(pa[0], pb[0], t); pz = lerp(pa[1], pb[1], t); dx = pb[0] - pa[0]; dz = pb[1] - pa[1]; }
  else { // поворот — дуга через середину ячейки
    const u = 1 - t;
    px = u * u * pa[0] + 2 * u * t * 0.5 + t * t * pb[0]; pz = u * u * pa[1] + 2 * u * t * 0.5 + t * t * pb[1];
    dx = 2 * u * (0.5 - pa[0]) + 2 * t * (pb[0] - 0.5); dz = 2 * u * (0.5 - pa[1]) + 2 * t * (pb[1] - 0.5);
  }
  const r = railOf(w, x, y, z), h = r.up < 0 ? 0 : clamp(0.5 + (px - 0.5) * DIRS[r.up][0] + (pz - 0.5) * DIRS[r.up][2], 0, 1);
  const slope = r.up < 0 ? 0 : (dx * DIRS[r.up][0] + dz * DIRS[r.up][2] > 0 ? 1 : -1);
  return { x: x + px, y: y + h + 0.0625, z: z + pz, yaw: Math.atan2(-dx, -dz), slope };
}
// куда вагонетка поедет из ячейки через грань b: [x, y, z, грань входа, грань выхода] или null — дальше рельсов нет
function railNext(w, x, y, z, b) {
  const X = x + DIRS[b][0], Z = z + DIRS[b][2], r0 = railOf(w, x, y, z), from = b ^ 1;
  const ys = r0.up === b ? [y + 1] : [y, y - 1];
  for (const Y of ys) {
    if (!inb(X, Y, Z) || !isRail(getId(w, X, Y, Z))) continue;
    const r = railOf(w, X, Y, Z);
    if (Y === y - 1 && r.up !== from) continue; // вниз — только на подъём, который ведёт к нам
    if (Y === y && r.up === from) continue;
    if (r.a === from) return [X, Y, Z, from, r.b];
    if (r.b === from || r.stem !== undefined) return [X, Y, Z, from, r.a]; // и со стрелки, даже если она смотрит в другую сторону, — на общий путь
    // съезд сбоку: свернуть на прямой путь
    return [X, Y, Z, from, r.up < 0 ? r.b : r.up ^ 1];
  }
  return null;
}
function cartNew(w, x, y, z, yaw) {
  const r = railOf(w, x, y, z);
  // «вперёд» — туда, куда смотрит игрок
  const fx = -Math.sin(yaw || 0), fz = -Math.cos(yaw || 0), d = (f) => DIRS[f][0] * fx + DIRS[f][2] * fz;
  const [a, b] = d(r.b) >= d(r.a) ? [r.a, r.b] : [r.b, r.a];
  return { k: 'cart', x, y, z, a, b, t: 0.5, on: false, wait: 0 };
}
function cartTurn(e) { const a = e.a; e.a = e.b; e.b = a; e.t = 1 - e.t; }

// ---------- поезд ----------
const CAR_GAP = 1.08, TRAIN_MAX = 12;
const trainOf = (e) => e.lead || e;
const trainCars = (e) => { const f = trainOf(e); return f.cars ? [f, ...f.cars] : [f]; };
const isCart = (e) => e.k === 'cart';
// расставить вагоны по пройденному пути: каждый — на CAR_GAP ячейки позади. Пути не хватает — продлеваем назад по рельсам
function trainPlace(w, f) {
  if (!f.cars) return;
  const P = f.path = f.path && f.path.length ? f.path : [[f.x, f.y, f.z, f.a, f.b]];
  let k = 0, s = f.t;
  for (const c of f.cars) {
    s -= CAR_GAP;
    while (s < 0) {
      if (!P[k + 1]) {
        const q = P[k], n = railNext(w, q[0], q[1], q[2], q[3]);
        if (!n) { s = 0; break; }
        P.push([n[0], n[1], n[2], n[4], n[3]]);
      }
      k++; s += 1;
    }
    const q = P[k]; c.x = q[0]; c.y = q[1]; c.z = q[2]; c.a = q[3]; c.b = q[4]; c.t = clamp(s, 0, 1); c.pk = k; c.off = false;
  }
  P.length = Math.min(P.length, k + 3);
}
// весь поезд — в обратную сторону: последний вагон становится первым. Кузова не разворачиваются (flip)
function trainTurn(w, e) {
  const f = trainOf(e);
  if (!f.cars) { cartTurn(f); return f; }
  trainPlace(w, f);
  const list = [f, ...f.cars].reverse(), h = list[0], last = h.pk;
  const path = f.path.slice(0, last + 1).reverse().map(([x, y, z, a, b]) => [x, y, z, b, a]);
  for (const c of list) { cartTurn(c); c.flip = !c.flip; }
  trainSet(h, list.slice(1), path, { on: f.on, wait: f.wait, go: false });
  return h;
}
function trainSet(h, cars, path, st) {
  for (const c of cars) { c.lead = h; c.cars = c.path = null; c.on = false; c.wait = 0; c.go = false; }
  h.lead = null; h.cars = cars.length ? cars : null; h.path = cars.length ? path : null;
  if (st) { h.on = st.on; h.wait = st.wait || 0; h.go = !!st.go; }
}
// отцепить: поезд делится перед вагоном e (от первого — отцепляются все остальные). Отцепленные стоят
function trainCut(w, e) {
  const f = trainOf(e); if (!f.cars) return null;
  const all = [f, ...f.cars], k = Math.max(1, all.indexOf(e)), h = all[k], path = f.path || [];
  trainSet(f, all.slice(1, k), path.slice());
  trainSet(h, all.slice(k + 1), path.slice(h.pk || 0).length ? path.slice(h.pk || 0) : null, { on: false });
  return h;
}
// вагон убрали из мира или с рельсов: передняя и задняя части — сами по себе
function trainDrop(w, e) {
  const f = trainOf(e); if (!f.cars) return;
  const all = [f, ...f.cars], k = all.indexOf(e), st = { on: f.on, wait: f.wait, go: f.go };
  if (k + 1 < all.length) trainCut(w, all[k + 1]);
  if (k > 0) trainCut(w, e);
  else if (k + 1 < all.length) { const h = all[k + 1]; h.on = st.on; h.wait = st.wait; }
  e.lead = e.cars = e.path = null;
}
// новая вагонетка рядом с другой — прицепить. Паровозик, если он один, — впереди
function trainJoin(w, e) {
  e.lead = e.cars = e.path = null;
  for (const face of [e.a, e.b]) {
    const n = railNext(w, e.x, e.y, e.z, face); if (!n) continue;
    const o = w.ents.find((q) => q !== e && isCart(q) && !q.off && q.x === n[0] && q.y === n[1] && q.z === n[2]);
    if (!o) continue;
    let f = trainOf(o); const cars = trainCars(f);
    if (cars.length >= TRAIN_MAX) continue;
    // o — последний и смотрит на нас хвостом; если первый — развернуть его поезд
    if (o.b === n[3] && o === f) f = trainTurn(w, f);
    const tail = trainCars(f)[cars.length - 1];
    if (tail !== o || o.a !== n[3]) continue;
    if (e.a === face) cartTurn(e);
    e.flip = false;
    trainSet(f, [...(f.cars || []), e], f.path || [[f.x, f.y, f.z, f.a, f.b]]);
    trainPlace(w, f);
    if (e.loco && !trainCars(f).some((c) => c !== e && c.loco)) { const on = f.on; f = trainTurn(w, f); e.flip = false; f.on = on; }
    return f;
  }
  return null;
}
function cartPos(w, e) {
  if (e.off || !isRail(getId(w, e.x, e.y, e.z))) return { x: e.x + 0.5, y: e.y + 0.02, z: e.z + 0.5, yaw: e.yaw || 0, slope: 0 };
  return railPoint(w, e.x, e.y, e.z, e.a, e.b, e.t);
}
function cartStep(w, e, dt, others) {
  if (e.lead) return false; // вагон ведёт передний
  if (e.cars) for (const c of [e, ...e.cars]) if (!isRail(getId(w, c.x, c.y, c.z))) { trainDrop(w, c); return true; }
  const r = cartGo(w, e, dt, others);
  const f = trainOf(e);
  if (r && f.cars) trainPlace(w, f);
  return r;
}
function cartGo(w, e, dt, others) {
  if (!isRail(getId(w, e.x, e.y, e.z))) {
    // рельсы убрали: вагонетка стоит (или падает на землю)
    e.on = false; e.off = true;
    if (e.y > 1 && !topOK(getId(w, e.x, e.y - 1, e.z), getMeta(w, e.x, e.y - 1, e.z))) e.y -= 1;
    return false;
  }
  if (e.off) { e.off = false; const r = railOf(w, e.x, e.y, e.z); e.a = r.a; e.b = r.b; e.t = 0.5; }
  if (!e.on) return false;
  if (e.wait > 0) { // остановка: 3 секунды; под током — пока ток не пропадёт
    if (!(getMeta(w, e.x, e.y, e.z) & ON) || getId(w, e.x, e.y, e.z) !== BID.rail_station) e.wait -= dt;
    return false;
  }
  const p = railPoint(w, e.x, e.y, e.z, e.a, e.b, e.t);
  let left = (p.slope > 0 ? CART.vUp : p.slope < 0 ? CART.vDown : CART.v) * dt / ((e.a ^ 1) === e.b ? 1 : 0.8);
  for (let guard = 0; left > 0 && guard < 8; guard++) {
    const st = getId(w, e.x, e.y, e.z) === BID.rail_station;
    if (st && e.t < 0.5 && e.t + left >= 0.5 && !e.go) { e.t = 0.5; e.wait = CART.wait; e.go = true; return true; }
    if (e.t + left < 1) { e.t += left; break; }
    left -= 1 - e.t;
    const n = railNext(w, e.x, e.y, e.z, e.b);
    const busy = n && (others || []).some((o) => o !== e && o.lead !== e && o.k === 'cart' && o.x === n[0] && o.y === n[1] && o.z === n[2]);
    if (!n || busy) { // конец пути — едет обратно
      e.t = 1;
      if (e.cars) { trainTurn(w, e); return true; }
      cartTurn(e); e.flip = !e.flip; e.go = false;
    } else { e.x = n[0]; e.y = n[1]; e.z = n[2]; e.a = n[3]; e.b = n[4]; e.t = 0; e.go = false; if (e.cars) e.path.unshift(n.slice(0, 5)); }
  }
  return true;
}

// ---------- лифт ----------
const LIFT_V = 2.6, LIFT_MAX = 49;
// площадка: соседние блоки лифта на том же уровне едут вместе
function liftGroup(w, x, y, z) {
  const seen = new Set([x + ',' + z]), q = [[x, z]], out = [];
  while (q.length && out.length < LIFT_MAX) {
    const [a, b] = q.pop();
    out.push([a, b, getMeta(w, a, y, b)]);
    for (const f of HF) { const X = a + DIRS[f][0], Z = b + DIRS[f][2], k = X + ',' + Z; if (!seen.has(k) && getId(w, X, y, Z) === BID.lift) { seen.add(k); q.push([X, Z]); } }
  }
  return out;
}
// этажи, до которых доедет площадка: рядом с шахтой есть куда шагнуть (пол на уровне площадки и проход над ним).
// Самый низ пути — тоже остановка; этажей нет совсем — остановка и на самом верху.
function liftStops(w, cells, y) {
  const own = new Set(cells.map((c) => c[0] + ',' + c[1]));
  const free = (Y) => Y > 0 && Y < H && cells.every(([x, z]) => { const id = getId(w, x, Y, z); return id === 0 || id === BID.lift && Y === y || !!BL[id].replace; });
  let lo = y, hi = y;
  while (lo > 1 && free(lo - 1)) lo--;
  while (hi < H - 2 && free(hi + 1)) hi++;
  const open = (x, Y, z) => { const id = getId(w, x, Y, z); return !T_SOLID[id] && (!BL[id].coll || isGate(id) || id === BID.sgate); };
  const exit = (Y) => cells.some(([x, z]) => HF.some((f) => {
    const X = x + DIRS[f][0], Z = z + DIRS[f][2];
    return inb(X, Y, Z) && !own.has(X + ',' + Z) && topOK(getId(w, X, Y - 1, Z), getMeta(w, X, Y - 1, Z)) && open(X, Y, Z) && open(X, Y + 1, Z);
  }));
  const st = [];
  for (let Y = lo; Y <= hi; Y++) if (Y === lo || exit(Y)) st.push(Y);
  if (st.length === 1 && hi > lo) st.push(hi);
  return st;
}
// отправить лифт из ячейки (x, y, z): to — нужная высота или undefined — следующий этаж вверх (с верхнего — на первый)
function liftGo(w, x, y, z, to) {
  if (getId(w, x, y, z) !== BID.lift) return null;
  const cells = liftGroup(w, x, y, z), stops = liftStops(w, cells, y);
  let t = to;
  if (t === undefined) t = stops.find((s) => s > y) ?? stops[0];
  else t = stops.reduce((b, s) => (Math.abs(s - t) < Math.abs(b - t) ? s : b), stops[0]);
  if (t === y) return null;
  for (const [a, b] of cells) rawSet(w, a, y, b, 0, 0);
  const e = { k: 'lift', cells, y, from: y, to: t };
  w.ents.push(e);
  dynSync(w);
  settle(cells.map(([a, b]) => idx(a, y, b)));
  return e;
}
// вызвать лифт кнопкой: лифт, чья шахта — в двух клетках от (x, z), едет на этаж кнопки
function liftCall(w, x, y, z) {
  let best = null;
  for (const i of w.mech) {
    if (w.id[i] !== BID.lift) continue;
    const [X, Y, Z] = cellXYZ(i), d = Math.max(Math.abs(X - x), Math.abs(Z - z));
    if (d <= 2 && (!best || d < best[3] || (d === best[3] && Math.abs(Y - y) < Math.abs(best[1] - y)))) best = [X, Y, Z, d];
  }
  if (!best) return false;
  const cells = liftGroup(w, best[0], best[1], best[2]), stops = liftStops(w, cells, best[1]);
  // этаж кнопки — ближайшая остановка не выше самой кнопки
  const fl = stops.filter((s) => s <= y);
  const t = fl.length ? fl[fl.length - 1] : stops[0];
  return t !== best[1] && !!liftGo(w, best[0], best[1], best[2], t);
}
function liftLand(w, e, y) {
  const ch = [];
  for (const [x, z, m] of e.cells) if (replaceable(getId(w, x, y, z))) { rawSet(w, x, y, z, BID.lift, m); ch.push(idx(x, y, z)); }
  w.ents.splice(w.ents.indexOf(e), 1);
  settle(powerAndSettle(ch));
}
function liftStep(w, e, dt) {
  const d = Math.sign(e.to - e.y), was = e.y;
  e.y += d * LIFT_V * dt;
  if ((d > 0 && e.y >= e.to) || (d < 0 && e.y <= e.to) || !d) { e.y = e.to; liftLand(w, e, e.to); e.done = true; }
  return e.y - was;
}

// ---------- лодка ----------
const BOAT = { v: 5.2, r: 0.46, top: 0.8 };
const waterAt = (w, x, y, z) => getId(w, Math.floor(x), y, Math.floor(z)) === BID.water;
// можно ли лодке стоять здесь: под ней вода, над водой ничего твёрдого
function boatFree(w, x, y, z) {
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]]) {
    const X = Math.floor(x + dx * BOAT.r), Z = Math.floor(z + dz * BOAT.r);
    if (!inb(X, y, Z) || getId(w, X, y, Z) !== BID.water) return false;
    const up = getId(w, X, y + 1, Z); if (up === BID.water || T_SOLID[up] || BL[up].coll) return false;
  }
  return true;
}
const boatNew = (x, y, z, yaw, v) => ({ k: 'boat', x, y, z, yaw, v: v || 0, vx: 0, vz: 0, anim: 0 });
function planBoat(w, hit, yaw) {
  let { x, y, z } = hit;
  if (getId(w, x, y, z) !== BID.water) { if (hit.face !== undefined) { x += DIRS[hit.face][0]; y += DIRS[hit.face][1]; z += DIRS[hit.face][2]; } if (!inb(x, y, z) || getId(w, x, y, z) !== BID.water) return { why: 'Лодка ставится на воду' }; }
  while (getId(w, x, y + 1, z) === BID.water) y++;
  if (w.ents.filter((e) => e.k === 'boat').length >= 20) return { why: 'Лодок уже 20 — больше не поместится' };
  if (w.ents.some((e) => e.k === 'boat' && Math.hypot(e.x - x - 0.5, e.z - z - 0.5) < 1.2)) return { why: 'Здесь уже есть лодка' };
  for (const [dx, dz] of [[0.5, 0.5], [0.1, 0.5], [0.9, 0.5], [0.5, 0.1], [0.5, 0.9], [0.1, 0.1], [0.9, 0.9], [0.1, 0.9], [0.9, 0.1]]) if (boatFree(w, x + dx, y + 0, z + dz)) return { ent: boatNew(x + dx, y, z + dz, yaw || 0, w.ents.filter((e) => e.k === 'boat').length % 4), cell: [x, y, z] };
  return { why: 'Лодке здесь тесно — нужна вода пошире' };
}
// inp — куда правит игрок {mx, mz} (длина 0…1) или нет. true — лодка плывёт
function boatStep(w, e, dt) {
  const i = e.inp; e.inp = null; e.anim += dt;
  if (!waterAt(w, e.x, e.y, e.z)) { e.vx = e.vz = 0; if (e.y > 1 && !T_SOLID[getId(w, Math.floor(e.x), e.y - 1, Math.floor(e.z))] && !T_SOLID[getId(w, Math.floor(e.x), e.y, Math.floor(e.z))]) { e.y--; return true; } return false; }
  const l = i ? Math.hypot(i.mx, i.mz) : 0, k = Math.min(1, dt * (l > 0.05 ? 1.5 : 0.9));
  e.vx += ((l > 0.05 ? i.mx * BOAT.v : 0) - e.vx) * k; e.vz += ((l > 0.05 ? i.mz * BOAT.v : 0) - e.vz) * k;
  const v = Math.hypot(e.vx, e.vz); e.sp = v;
  if (v < 0.03) { e.vx = e.vz = 0; return false; }
  if (v > 0.25) { let d = Math.atan2(-e.vx, -e.vz) - e.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; e.yaw += d * Math.min(1, dt * 2.6); }
  const stuck = !boatFree(w, e.x, e.y, e.z), go = (x, z) => stuck || boatFree(w, x, e.y, z);
  if (go(e.x + e.vx * dt, e.z)) e.x = clamp(e.x + e.vx * dt, 0.5, W - 0.5); else e.vx *= -0.2;
  if (go(e.x, e.z + e.vz * dt)) e.z = clamp(e.z + e.vz * dt, 0.5, D - 0.5); else e.vz *= -0.2;
  return true;
}
// берег рядом с лодкой: куда выйти, или null
function boatShore(w, e) {
  let best = null;
  for (let r = 1; r <= 3; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) for (const dy of [1, 0, 2]) {
    const x = Math.floor(e.x) + dx, y = e.y + dy, z = Math.floor(e.z) + dz, h = folkY(w, x, y, z);
    if (h === null) continue;
    const d = Math.hypot(x + 0.5 - e.x, z + 0.5 - e.z) + Math.abs(dy - 1) * 0.3;
    if (d < 3.4 && (!best || d < best[3])) best = [x + 0.5, h, z + 0.5, d];
  }
  return best;
}

// ---------- животные ----------
// высота, на которой животное стоит в ячейке, или null — сюда нельзя (стена, вода, пустота под ногами, забор)
function standY(w, x, y, z) {
  if (x < 0 || z < 0 || x >= W || z >= D || y < 1 || y >= H - 1) return null;
  if (getId(w, x, y, z) === BID.water || getId(w, x, y - 1, z) === BID.water) return null;
  if (w.rideNo.size && w.rideNo.has(idx(x, y, z))) return null; // здесь крутится карусель
  let bx = []; collBoxes(w, x, y, z, bx);
  let top = y;
  for (const b of bx) { if (b[4] - y > 0.6) return null; top = Math.max(top, b[4]); }
  if (top === y) {
    bx = []; collBoxes(w, x, y - 1, z, bx);
    let t = -1; for (const b of bx) t = Math.max(t, b[4]);
    if (t < y - 0.01 || t > y + 0.01) return null;
  }
  bx = []; collBoxes(w, x, y + 1, z, bx);
  for (const b of bx) if (b[1] < top + 0.9) return null;
  return top;
}
// соседняя ячейка в сторону f, куда можно шагнуть (вверх или вниз — не больше блока)
function petStepTo(w, c, f) {
  const X = c[0] + DIRS[f][0], Z = c[2] + DIRS[f][2];
  for (const dy of [0, 1, -1]) {
    const Y = c[1] + dy, h = standY(w, X, Y, Z);
    if (h === null) continue;
    if (dy === 1) { const b = []; collBoxes(w, c[0], c[1] + 1, c[2], b); if (b.length) continue; }
    if (dy === -1) { const b = []; collBoxes(w, X, c[1], Z, b); if (b.length) continue; }
    return [X, Y, Z, h];
  }
  return null;
}
function petNew(w, k, x, y, z, v) {
  const h = standY(w, x, y, z);
  if (h === null) return null;
  return { k, x: x + 0.5, y: h, z: z + 0.5, yaw: entRnd() * 6.28, c: [x, y, z], n: null, wait: entRnd() * 3, home: [x, z], v: v || 0, walk: 0, anim: 0, tame: false };
}
// ближайшая ячейка, где животное может стоять (на него поставили блок, убрали землю)
function petRescue(w, e) {
  const [x, y, z] = e.c;
  for (let r = 0; r <= 4; r++) for (let dy = 3; dy >= -12; dy--) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const h = standY(w, x + dx, y + dy, z + dz);
    if (h !== null) { e.c = [x + dx, y + dy, z + dz]; e.x = x + dx + 0.5; e.z = z + dz + 0.5; e.y = h; e.n = null; return true; }
  }
  return false;
}
// один шаг жизни. who — игрок в прогулке {x, y, z} или null (кошка, которую погладили, идёт за ним)
function petStep(w, e, dt, who) {
  const P = PETS[e.k];
  e.anim += dt;
  if (e.pet > 0) { e.pet -= dt; e.walk = 0; return; }
  if (!e.n) {
    if (standY(w, e.c[0], e.c[1], e.c[2]) === null && !petRescue(w, e)) { e.gone = true; return; }
    e.y = standY(w, e.c[0], e.c[1], e.c[2]);
    e.walk = 0;
    e.wait -= dt;
    const far = e.tame && who ? Math.hypot(who.x - e.x, who.z - e.z) : 0;
    if (e.tame && who && far > 22) { // отстала — догоняет «за кадром»
      const s = petNear(w, who); if (s) { e.c = s; e.x = s[0] + 0.5; e.z = s[2] + 0.5; e.y = standY(w, s[0], s[1], s[2]); }
      return;
    }
    const follow = far > 2.6;
    if (e.wait > 0 && !follow) return;
    const opts = [];
    for (const f of HF) { const s = petStepTo(w, e.c, f); if (s && (f ^ 1) !== e.back) opts.push([f, s]); }
    if (!opts.length) { const f = e.back === undefined ? -1 : e.back ^ 1, s = f >= 0 ? petStepTo(w, e.c, f ^ 1) : null; if (s) opts.push([f ^ 1, s]); }
    e.back = undefined;
    if (!opts.length) { e.wait = 1 + entRnd() * 2; return; }
    let pick;
    if (follow) pick = opts.reduce((b, o) => (petDist(o[1], who) < petDist(b[1], who) ? o : b), opts[0]);
    else {
      const ok = opts.filter(([, s]) => Math.hypot(s[0] - e.home[0], s[2] - e.home[1]) < 11);
      const list = ok.length ? ok : opts.sort((p, q) => Math.hypot(p[1][0] - e.home[0], p[1][2] - e.home[1]) - Math.hypot(q[1][0] - e.home[0], q[1][2] - e.home[1])).slice(0, 1);
      const straight = list.find(([f]) => f === e.dir);
      pick = straight && entRnd() < 0.65 ? straight : list[Math.floor(entRnd() * list.length)];
      // пройти несколько клеток и постоять
      e.left = e.left > 0 ? e.left - 1 : 1 + Math.floor(entRnd() * 5);
      if (e.left === 0) { e.wait = 1.5 + entRnd() * 5; }
    }
    e.dir = pick[0]; e.back = pick[0]; e.n = pick[1]; e.t = 0; e.y0 = e.y; e.x0 = e.x; e.z0 = e.z;
  }
  petGo(w, e, dt, P.sp * (e.tame && who ? 1.9 : 1), standY, petRescue);
}
// плавно идти к следующей ячейке e.n (от x0, y0, z0); дошли — e.c = e.n
function petGo(w, e, dt, sp, stand, rescue) {
  const want = Math.atan2(-(e.n[0] + 0.5 - e.x0), -(e.n[2] + 0.5 - e.z0));
  let da = want - e.yaw; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  e.yaw += da * Math.min(1, dt * 9);
  e.t += dt * sp; e.walk = sp;
  const t = Math.min(1, e.t), up = e.n[3] - e.y0;
  e.x = lerp(e.x0, e.n[0] + 0.5, t); e.z = lerp(e.z0, e.n[2] + 0.5, t);
  e.y = e.y0 + up * smooth(clamp(up > 0.3 ? t * 1.7 : t * 1.4 - 0.4, 0, 1)) + (Math.abs(up) > 0.6 ? Math.sin(t * Math.PI) * 0.25 : 0);
  if (t >= 1) {
    if (stand(w, e.n[0], e.n[1], e.n[2]) === null) { e.c = e.n.slice(0, 3); rescue(w, e); } else e.c = e.n.slice(0, 3);
    e.n = null;
  }
}
const petDist = (s, who) => Math.hypot(s[0] + 0.5 - who.x, s[2] + 0.5 - who.z) + Math.abs(s[1] - who.y) * 0.3;
// свободное место рядом с точкой
function petNear(w, p, r0) {
  for (let r = r0 || 1; r < 8; r++) for (let k = 0; k < 12; k++) {
    const a = entRnd() * 6.28, x = Math.floor(p.x + Math.cos(a) * r), z = Math.floor(p.z + Math.sin(a) * r);
    for (const dy of [0, 1, -1, 2, -2]) if (standY(w, x, Math.floor(p.y) + dy, z) !== null) return [x, Math.floor(p.y) + dy, z];
  }
  return null;
}
// расселить животных по новому (или старому, где их ещё не было) миру: кошка, куры, овцы — на траве
function petsPopulate(w, cx, cz) {
  const r = rng((w.seed ^ 0x5a17) >>> 0), k = w.size === 160 ? 2 : 1, out = [];
  const spot = (x0, z0, rad) => {
    for (let n = 0; n < 200; n++) {
      const x = Math.floor(x0 + (r() * 2 - 1) * rad), z = Math.floor(z0 + (r() * 2 - 1) * rad);
      if (x < 2 || z < 2 || x > W - 3 || z > D - 3) continue;
      const y = surfaceY(w, x, z);
      if ([BID.grass, BID.grass_snow, BID.sand].includes(getId(w, x, y, z)) && standY(w, x, y + 1, z) !== null) return [x, y + 1, z];
    }
    return null;
  };
  const add = (kind, s, v) => { if (!s) return; const e = petNew(w, kind, s[0], s[1], s[2], v); if (e) out.push(e); };
  add('cat', spot(cx, cz, 9), 0);
  for (let g = 0; g < k; g++) {
    const a = spot(cx, cz, 22 * k), b = spot(cx, cz, 26 * k);
    if (a) for (let n = 0; n < 4; n++) add('hen', spot(a[0], a[2], 4), n % 2);
    if (b) for (let n = 0; n < 4; n++) add('sheep', spot(b[0], b[2], 5), n % 3);
  }
  // двое первых жителей — рядом с тем местом, откуда начинаете
  if (!(w.type === 'caves')) for (const [k, v] of [['man', 0], ['woman', 1]]) { const s = spot(cx, cz, 7), e = s && folkNew(w, k, s[0], s[1], s[2], v, Math.floor(r() * 12)); if (e) out.push(e); }
  return out;
}

// ---------- всё вместе ----------
// что из этого тронул луч: {e, t} — ближе maxT
function rayEnts(w, o, d, maxT) {
  let best = null;
  for (const e of w.ents) {
    const b = entBox(w, e);
    if (!b) continue;
    const h = rayBox(o, d, b);
    if (h && h[0] < maxT && (!best || h[0] < best.t)) best = { e, t: h[0], box: b };
  }
  return best;
}
function entBox(w, e) {
  if (e.k === 'cart') { const p = cartPos(w, e); return [p.x - 0.45, p.y, p.z - 0.45, p.x + 0.45, p.y + 0.75, p.z + 0.45]; }
  if (e.k === 'boat') { const c = Math.abs(Math.cos(e.yaw)), s = Math.abs(Math.sin(e.yaw)), hx = 0.5 * c + 0.85 * s, hz = 0.5 * s + 0.85 * c; return [e.x - hx, e.y + 0.7, e.z - hz, e.x + hx, e.y + 1.3, e.z + hz]; } // борта — над водой, как нарисовано
  if (isFolk(e)) return w.folkOff ? null : folkBox(e);
  if (isPet(e)) { if (w.petsOff) return null; const P = PETS[e.k]; return [e.x - P.r, e.y, e.z - P.r, e.x + P.r, e.y + P.h, e.z + P.r]; }
  return null;
}
// предмет из палитры на рельсы или на землю: {ent, cell} или {why}
function planItem(w, hit, it, yaw) {
  if (it === 'cart' || it === 'loco') {
    let { x, y, z } = hit;
    if (!isRail(getId(w, x, y, z)) && isRail(getId(w, x, y + 1, z))) y++;
    else if (!isRail(getId(w, x, y, z)) && isRail(getId(w, x, y - 1, z))) y--; // в готовой постройке вагон записан клеткой выше рельсов
    if (!isRail(getId(w, x, y, z))) return { why: (it === 'loco' ? 'Паровозик' : 'Вагонетка') + ' ставится на рельсы' };
    if (w.ents.some((e) => e.k === 'cart' && e.x === x && e.y === y && e.z === z)) return { why: 'Здесь уже стоит ' + (it === 'loco' ? 'вагон' : 'вагонетка') };
    if (w.ents.filter((e) => e.k === 'cart').length >= 30) return { why: 'Больше 30 вагонеток — уже пробка' };
    const ent = cartNew(w, x, y, z, yaw); if (it === 'loco') ent.loco = true;
    return { ent, cell: [x, y, z] };
  }
  if (it === 'boat') return planBoat(w, hit, yaw);
  const d = DIRS[hit.face], c = hit.face === 2 || BL[hit.id].replace || !T_SOLID[hit.id] ? [hit.x, hit.y, hit.z] : [hit.x + d[0], hit.y, hit.z + d[2]];
  if (FOLK[it]) return planFolk(w, it, c);
  if (w.petsOff) return { why: 'Животные выключены: меню → «Мир вокруг»' };
  if (w.ents.filter(isPet).length >= 60) return { why: 'Животных уже 60 — больше не поместится' };
  for (const dy of [0, 1, -1]) if (standY(w, c[0], c[1] + dy, c[2]) !== null) { const e = petNew(w, it, c[0], c[1] + dy, c[2], Math.floor(entRnd() * 3)); return { ent: e, cell: e.c }; }
  return { why: 'Здесь животному не встать' };
}
// Подвинуть всё на dt. who — игрок в прогулке; opt.pets — двигать ли животных. Возвращает, было ли движение.
function entsStep(w, dt, who, opt) {
  let moved = false;
  for (const e of w.ents.slice()) {
    if (e.k === 'cart') { if (cartStep(w, e, dt, w.ents)) moved = true; }
    else if (e.k === 'lift') { e.dy = liftStep(w, e, dt); moved = true; }
    else if (e.k === 'boat') { if (boatStep(w, e, dt)) moved = true; }
    else if (e.k === 'bridge') { e.t = Math.min(1, e.t + dt / BRIDGE_T); moved = true; if (e.t >= 1) bridgeLand(w, e); }
    else if (e.k === 'push') { pushStep(w, e, dt, who); moved = true; }
    else if (isFolk(e)) { if (opt && opt.folk) folkStep(w, e, dt, who, opt); }
    else if (isPet(e) && opt && opt.pets) petStep(w, e, dt, who);
  }
  if (opt && opt.folk) folkThink(w);
  if (ridesTick(w, dt)) moved = true;
  if (w.ents.some((e) => e.gone)) w.ents = w.ents.filter((e) => !e.gone);
  dynSync(w);
  return moved;
}
// твёрдые коробки едущих лифтов: на них можно стоять
function dynSync(w) {
  w.dyn = [];
  for (const e of w.ents) if (e.k === 'lift') for (const [x, z] of e.cells) w.dyn.push([x, e.y, z, x + 1, e.y + 3 / 16, z + 1]);
  if (w.rides.size) { ridesSync(w); w.dyn.push(...w.rideDyn); }
}
// едущий лифт везёт того, кто на нём стоит: вернуть лифт под ногами (y — где были ноги до шага)
function liftUnder(w, p) {
  return w.ents.find((e) => e.k === 'lift' && Math.abs(p.y - (e.y + 3 / 16)) < 0.45 && e.cells.some(([x, z]) => p.x > x - 0.2 && p.x < x + 1.2 && p.z > z - 0.2 && p.z < z + 1.2)) || null;
}

// ---------- сохранение ----------
const r2 = (v) => Math.round(v * 100) / 100;
function entsSave(w) {
  const out = [], trains = [];
  for (const e of w.ents) {
    if (e.k === 'cart') {
      const c = { k: 'cart', x: e.x, y: e.y, z: e.z, a: e.a, b: e.b, t: r2(e.t), on: e.on ? 1 : 0, off: e.off ? 1 : 0 };
      if (e.loco) c.lo = 1; if (e.flip) c.fl = 1;
      if (e.lead || e.cars) { const f = trainOf(e); let n = trains.indexOf(f); if (n < 0) n = trains.push(f) - 1; c.tr = [n, trainCars(e).indexOf(e)]; if (e.cars) c.p = e.path; }
      out.push(c);
    } else if (e.k === 'boat') out.push({ k: 'boat', x: r2(e.x), y: e.y, z: r2(e.z), yaw: r2(e.yaw), v: e.v });
    else if (isFolk(e)) out.push(folkSave(e));
    else if (isPet(e)) out.push({ k: e.k, c: e.c, h: e.home, v: e.v, tm: e.tame ? 1 : 0 });
  }
  return out;
}
function entsLoad(w, list) {
  w.ents = [];
  if (!Array.isArray(list)) return false;
  const I = Number.isInteger, trains = new Map();
  for (const s of list.slice(0, 300)) {
    if (!s || typeof s !== 'object') continue;
    if (s.k === 'cart' && I(s.x) && I(s.y) && I(s.z) && inb(s.x, s.y, s.z)) {
      const e = cartNew(w, s.x, s.y, s.z, 0);
      if (HF.includes(s.a) && HF.includes(s.b) && s.a !== s.b) { e.a = s.a; e.b = s.b; e.t = clamp(+s.t || 0, 0, 1); }
      e.on = !!s.on; e.off = !!s.off; if (s.lo) e.loco = true; if (s.fl) e.flip = true;
      w.ents.push(e);
      if (Array.isArray(s.tr) && I(s.tr[0]) && I(s.tr[1])) { if (!trains.has(s.tr[0])) trains.set(s.tr[0], []); trains.get(s.tr[0]).push([s.tr[1], e, s.p]); }
    } else if (s.k === 'boat' && [s.x, s.y, s.z].every(Number.isFinite) && inb(Math.floor(s.x), Math.floor(s.y), Math.floor(s.z))) {
      const e = boatNew(s.x, s.y, s.z, +s.yaw || 0, s.v | 0); w.ents.push(e);
    } else if (FOLK[s.k] && Array.isArray(s.c) && s.c.length >= 3 && s.c.every(I)) {
      w.ents.push(folkLoad(w, s));
    } else if (PETS[s.k] && Array.isArray(s.c) && s.c.length >= 3 && s.c.every(I)) {
      const e = petNew(w, s.k, s.c[0], s.c[1], s.c[2], s.v | 0) || { k: s.k, x: s.c[0] + 0.5, y: s.c[1], z: s.c[2] + 0.5, yaw: 0, c: s.c.slice(0, 3), n: null, wait: 0, home: [s.c[0], s.c[2]], v: s.v | 0, walk: 0, anim: 0, tame: false };
      if (Array.isArray(s.h) && s.h.every(I)) e.home = s.h.slice(0, 2);
      e.tame = !!s.tm;
      w.ents.push(e);
    }
  }
  for (const l of trains.values()) {
    l.sort((p, q) => p[0] - q[0]);
    const [f, ...cars] = l.map((q) => q[1]), p = l[0][2];
    if (!cars.length || cars.length >= TRAIN_MAX) continue;
    const ok = Array.isArray(p) && p.length && p.every((q) => Array.isArray(q) && q.length === 5 && q.every(I) && inb(q[0], q[1], q[2]) && HF.includes(q[3]) && HF.includes(q[4]));
    trainSet(f, cars, ok ? p.map((q) => q.slice()) : [[f.x, f.y, f.z, f.a, f.b]]);
    if (!f.off) trainPlace(w, f);
  }
  return true;
}
// блоки едущих лифтов — на время упаковки мира вернуть на место (ближайшая высота)
function withLifts(w, fn) {
  const put = [];
  for (const e of w.ents) if (e.k === 'lift') for (const [x, z, m] of e.cells) { const i = idx(x, Math.round(e.y), z); if (w.id[i] === 0) { w.id[i] = BID.lift; w.meta[i] = m; put.push([i, 0]); } }
  // мост и поршень в пути — уже там, куда доедут
  for (const e of w.ents) {
    if (e.k === 'bridge') for (const [x, y, z, m] of e.cells) { const i = idx(x, y, z); if (replaceable(w.id[i])) { put.push([i, w.id[i], w.meta[i]]); w.id[i] = BID.bridge; w.meta[i] = m; } }
    if (e.k === 'push') {
      if (e.back && w.id[e.i] === BID.piston) { put.push([e.i, w.id[e.i], w.meta[e.i]]); w.meta[e.i] &= ~ON; }
      for (const [x, y, z, id, m] of e.cells) { const i = idx(x, y, z); if (!(e.back && id === BID.piston_head) && replaceable(w.id[i])) { put.push([i, w.id[i], w.meta[i]]); w.id[i] = id; w.meta[i] = m; } }
    }
  }
  try { return fn(); } finally { for (const [i, id, m] of put.reverse()) { w.id[i] = id; w.meta[i] = m || 0; } }
}
