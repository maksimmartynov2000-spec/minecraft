// ===================== Игра: камера, касания, мышь, клавиатура, кадр =====================
// Два вида: «Макет» — мир целиком перед вами (вращать, приближать, сдвигать), «Прогулка» — от первого лица.
// Касание (клик) — действие в этой точке: «Ставить» — поставить блок (или нажать рычаг, кнопку, дверь), «Ломать» — убрать.
// Область, фоторежим, «сесть», вагонетка — ниже; окна к ним — в 71-tools-ui.js.
// Удержание пальца — прицел с лупой (56-ctl.js), кнопка-пипетка — взять блок, на который нажали. Правая кнопка мыши — наоборот.
const DEG = Math.PI / 180;
const CAM = {
  mode: 'orbit',
  t: [48, 24, 48], yaw: 0.7, pitch: 0.72, dist: 62,
  p: { x: 48, y: 30, z: 48, vx: 0, vy: 0, vz: 0, fly: false, onGround: false, autoJump: true },
  wyaw: 0.7, wpitch: -0.2,
};
const DEFAULT_HOTBAR = ['planks_oak', 'cobble', 'bricks', 'glass', 'log_oak', 'roof', 'torch', 'lamp', 'lever'];
const ST = {
  tool: 'place', slot: 0, hotbar: DEFAULT_HOTBAR.map((k) => BID[k]),
  tod: 10, timeGo: true, todAnim: null, wx: 'auto', // час, идёт ли время само, погода (21-sky.js, 52-life.js)
  pets: true, folk: true, nature: true, eco: false, sound: true,
  ride: null,      // {kind: 'sit' | 'cart' | 'boat', …} — сидим на стуле, едем в вагонетке, плывём в лодке
  photo: null,     // фоторежим: {back: вид до него, spin: идёт облёт}
  need: true, sel: null, selUntil: 0, time: 0, last: 0,
  keys: new Set(), pad: { L: null, R: null }, jump: false, up: false, down: false,
  pointers: new Map(), multi: false, locked: false, running: false,
  hover: null, spaceAt: 0,
  rot: 0,          // поворот ↻ для блоков, которые «смотрят» на игрока
  lastTap: null,   // прошлое касание (для двойного)
  prevTop: 0.72,   // наклон камеры до «вида сверху»
  pins: new Set(), // закреплённые блоки нижней панели
  pick: false,     // пипетка: следующее касание берёт блок
  act: null,       // держат кнопку прогулки: 'put' — «Поставить», 'brk' — «Сломать»
  walkBack: null,  // где стояли в «Прогулке», когда ушли в «Макет»
  run: false, wAt: 0, eAt: 0, runK: 0, // бег; когда нажали W и E; расширение обзора на бегу 0…1
};
// ночь — теперь просто час; переключатель и клавиша N переводят время (солнце пробегает по небу)
Object.defineProperty(ST, 'night', { get: () => isDark(ST.todAnim ? ST.todAnim.to : ST.tod), set: (v) => { if (!!v !== ST.night) setTod(v ? 22.5 : 11, 1300); } });
const ORBIT = { pmin: 0.1, pmax: 1.5, dmin: 6, dmax: 230 };

function camNow() {
  if (CAM.mode === 'orbit') {
    const b = camBasis(CAM.yaw, -CAM.pitch);
    const pos = [CAM.t[0] - b.f[0] * CAM.dist, CAM.t[1] - b.f[1] * CAM.dist, CAM.t[2] - b.f[2] * CAM.dist], fd = CAM.fd || CAM.dist;
    return { pos, yaw: CAM.yaw, pitch: -CAM.pitch, fov: 50 * DEG, fogNear: fd + 40, fogFar: fd + 260 };
  }
  const p = CAM.p, k = 1 - 0.35 * WX.cover;
  return { pos: [p.x, p.y + (ST.ride ? ST.ride.eye : EYE), p.z], yaw: CAM.wyaw, pitch: CAM.wpitch, fov: (72 + 6 * ST.runK) * DEG, fogNear: 45 * k, fogFar: 160 * k };
}
const need = () => { ST.need = true; };

// ---------- переключение вида ----------
function freeY(x, z, from) {
  const w = G.w;
  let y = Math.max(1, Math.floor(from));
  for (let k = 0; k < H + 4; k++, y++) {
    const a = getId(w, Math.floor(x), y, Math.floor(z)), b = getId(w, Math.floor(x), y + 1, Math.floor(z));
    if (!T_SOLID[a] && !T_SOLID[b]) return y;
  }
  return H;
}
// где встать в прогулке: ближайший столбец, где сверху земля или постройка, а не листва и не вода
function spawnNear(tx, tz) {
  const w = G.w, x0 = clamp(Math.floor(tx), 0, W - 1), z0 = clamp(Math.floor(tz), 0, D - 1);
  for (let r = 0; r < 40; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const x = x0 + dx, z = z0 + dz;
    if (x < 1 || z < 1 || x > W - 2 || z > D - 2) continue;
    const y = surfaceY(w, x, z), id = getId(w, x, y, z);
    if (id === BID.water || /^(leaves|log)_/.test(BL[id].key) || BL[id].key === 'cactus') continue;
    return [x + 0.5, z + 0.5];
  }
  return [x0 + 0.5, z0 + 0.5];
}
function setMode(m) {
  if (m === CAM.mode) return;
  standUp(true);
  const p = CAM.p, B = ST.walkBack;
  CAM.anim = null; ST.jump = false; ST.run = false; ST.act = null;
  if (m === 'walk') {
    // камеру в макете почти не двигали — вернуться туда, откуда ушли; иначе — встать там, куда смотрим
    if (B && B.w === G.w && Math.hypot(CAM.t[0] - B.t[0], CAM.t[1] - B.t[1], CAM.t[2] - B.t[2]) < 4) {
      p.x = B.p[0]; p.y = freeY(B.p[0], B.p[2], B.p[1]); p.z = B.p[2]; p.fly = B.fly; CAM.wyaw = B.yaw; CAM.wpitch = B.pitch;
      if (p.y < B.p[1]) p.y = B.p[1];
    } else {
      const s = openSpot(standNear(CAM.t), CAM.yaw); [p.x, p.y, p.z] = s.at; p.fly = false;
      CAM.wyaw = s.yaw; CAM.wpitch = -0.18;
    }
    p.vx = p.vy = p.vz = 0;
  } else {
    CAM.t = [p.x, p.y + 1, p.z]; CAM.yaw = CAM.wyaw;
    ST.walkBack = { w: G.w, t: CAM.t.slice(), p: [p.x, p.y, p.z], fly: p.fly, yaw: CAM.wyaw, pitch: CAM.wpitch };
    if (document.pointerLockElement) document.exitPointerLock();
  }
  CAM.mode = m;
  padReset();
  need();
  if (typeof uiMode === 'function') uiMode();
  if (typeof saveSoon === 'function') saveSoon(true);
}

// ---------- действие в точке экрана ----------
function hitAt(sx, sy, water) {
  const cam = camNow(), d = screenRay(cam, sx, sy);
  const reach = CAM.mode === 'walk' ? (G.bp && !G.bp.placed ? 60 : 9) : 500; // заготовку в прогулке можно поставить и подальше
  const hit = raycast(G.w, cam.pos, d, reach, water);
  return { cam, d, hit, reach };
}
function selBoxOf(h) {
  if (!h) return null;
  if (h.ghost) return [h.x, h.y, h.z, h.x + 1, h.y + 1, h.z + 1];
  if (h.box) return h.box;
  const sb = selBoxes(G.w, h.x, h.y, h.z, h.id, h.meta);
  if (!sb) return [h.x, h.y, h.z, h.x + 1, h.y + 1, h.z + 1];
  let b = [1, 1, 1, 0, 0, 0];
  for (const s of sb) b = [Math.min(b[0], s[0]), Math.min(b[1], s[1]), Math.min(b[2], s[2]), Math.max(b[3], s[3]), Math.max(b[4], s[4]), Math.max(b[5], s[5])];
  return [h.x + b[0], h.y + b[1], h.z + b[2], h.x + b[3], h.y + b[4], h.z + b[5]];
}
function flashSel(box) { ST.sel = box; ST.selUntil = now() + 900; need(); }

// луч попал в карусель, колесо или качели (они нарисованы, в сетке — одно основание)
function rideHit(pos, d, tMax) {
  const a = ST.ride && ST.ride.kind === 'cable' ? null : rayCable(G.w, pos, d, tMax, ST.time), r = G.w.rides.size ? rayRides(G.w, pos, d, a ? a.t : tMax) || a : a;
  if (!r || (ST.ride && ST.ride.kind === 'ride' && ST.ride.i === r.i)) return null;
  const [x, y, z] = cellXYZ(r.i);
  return { x, y, z, id: G.w.id[r.i], meta: G.w.meta[r.i], face: 2, t: r.t, fy: 0.5, box: r.box };
}
// что случится от касания в точке экрана (не меняя мир): {kind, hit, r, id}
function planAt(sx, sy, secondary) {
  if (!G.w) return null;
  const bp = G.bp;
  if (ST.photo) return null;
  if (G.area) {
    const { hit } = hitAt(sx, sy, false);
    return hit ? { kind: 'area', hit, cell: areaCorner(hit) } : null;
  }
  if (bp && !bp.placed) {
    const { hit } = hitAt(sx, sy, true);
    return hit ? { kind: 'bpat', hit } : null;
  }
  // secondary: true — «наоборот» (правая кнопка мыши), 'put' и 'brk' — кнопки прогулки
  const tool = secondary === 'put' ? 'place' : secondary === 'brk' ? 'break' : secondary ? (ST.tool === 'place' ? 'break' : 'place') : ST.tool;
  const player = CAM.mode === 'walk' ? CAM.p : null;
  if (tool === 'break') {
    const { cam, d, hit, reach } = hitAt(sx, sy, true);
    const en = rayEnts(G.w, cam.pos, d, hit ? hit.t : reach), rd = rideHit(cam.pos, d, en ? en.t : hit ? hit.t : reach);
    if (rd) return { kind: 'break', hit: rd, r: planBreak(rd) };
    if (en) return { kind: 'entdel', e: en.e, box: en.box };
    if (!hit) return null;
    return { kind: 'break', hit, r: planBreak(hit) };
  }
  const { cam, d, hit, reach } = hitAt(sx, sy, false);
  const gh = raycastGhost(cam.pos, d, reach, hit ? hit.t : undefined);
  if (gh) {
    const r = planPlace(gh, gh.id, cam.pos, player, 0);
    if (r.changes) r.changes = bpWithHanging(r.changes);
    return { kind: 'place', hit: gh, id: gh.id, r };
  }
  const shift = ST.keys.has('ShiftLeft') || ST.keys.has('ShiftRight');
  const en = shift ? null : rayEnts(G.w, cam.pos, d, hit ? hit.t : reach);
  const rd = shift ? null : rideHit(cam.pos, d, en ? en.t : hit ? hit.t : reach);
  if (rd) return { kind: 'use', hit: rd };
  if (en) return { kind: 'ent', e: en.e, box: en.box };
  if (!hit) return null;
  if (usable(hit.id, hit, CAM.mode === 'walk') && !shift) return { kind: 'use', hit };
  const id = ST.hotbar[ST.slot];
  if (!id) return { kind: 'none' };
  if (BL[id].item === 'boat') { const hw = hitAt(sx, sy, true).hit; return { kind: 'item', hit: hw, id, r: planItem(G.w, hw, 'boat', CAM.mode === 'walk' ? CAM.wyaw : CAM.yaw) }; }
  if (BL[id].item) return { kind: 'item', hit, id, r: planItem(G.w, hit, BL[id].item, CAM.mode === 'walk' ? CAM.wyaw : CAM.yaw) };
  return { kind: 'place', hit, id, r: planPlace(hit, id, cam.pos, player, ST.rot) };
}
// предпросмотр плана: что встанет (синевато), куда нельзя (красным), что сломается (красным)
function previewOf(a) {
  if (!a || !a.r) return null;
  if (a.kind === 'break') {
    if (a.r.why) return null;
    return { kind: 'break', cells: a.r.changes.map(([x, y, z]) => [x, y, z, getId(G.w, x, y, z), getMeta(G.w, x, y, z)]) };
  }
  if (a.kind !== 'place') return null;
  if (!a.r.why) return { kind: 'ok', cells: a.r.changes };
  // нельзя: показать красным там, куда метили
  const h = a.hit;
  if (h.ghost) return { kind: 'bad', cells: [[h.x, h.y, h.z, a.id, h.meta]] };
  const d = DIRS[h.face], x = h.x + d[0], y = h.y + d[1], z = h.z + d[2];
  if (!inb(x, y, z) || !replaceable(getId(G.w, x, y, z))) return null;
  return { kind: 'bad', cells: [[x, y, z, a.id, BL[a.id].orient ? rotFace(faceToward(x, z, camNow().pos), ST.rot) : 2]] };
}
// выполнить план; возвращает, что сделали: 'edit' (можно отменить), 'use', или ''
function doPlan(a) {
  ctxHide();
  if (!a) return '';
  if (a.kind === 'area') return areaTap(a.cell);
  if (a.kind === 'ent') { useEnt(a.e); return 'ent'; }
  if (a.kind === 'entdel') { entEdit(a.e, false); if (ST.ride && ST.ride.e === a.e) standUp(); sfx('break', 'wool'); toast(a.e.k === 'cart' ? (a.e.loco ? 'Паровозик убран' : 'Вагонетка убрана') : a.e.k === 'boat' ? 'Лодка убрана' : (isFolk(a.e) ? folkName(a.e) : PETS[a.e.k].name) + ': пока-пока', 1200); need(); return 'ent'; }
  if (a.kind === 'item') {
    if (a.r.why) { toast(a.r.why); sfx('deny'); return ''; }
    entEdit(a.r.ent, true); rememberBlock(a.id);
    const it = BL[a.id].item;
    if (it === 'cart' || it === 'loco') { sfx('place', 'metal'); if (trainCars(a.r.ent).length > 1) { sfx('couple'); tip('train'); } else tip('cart'); }
    else if (it === 'boat') { sfx('splash'); tip('boat'); }
    else if (FOLK[it]) { sfx('hello', it); toast(folkName(a.r.ent) + ' теперь живёт здесь', 1600); tip('folk'); } else { sfx(it); tip('pet'); }
    need();
    return 'ent';
  }
  if (a.kind === 'bpat') { bpOn(a.hit); R.ghostDirty = true; sfx('tick'); need(); return ''; }
  if (a.kind === 'none') { toast('Выберите блок внизу'); return ''; }
  if (a.kind === 'use') {
    const s = useBlock(a.hit);
    if (s) { sfx(s); flashSel(selBoxOf(a.hit)); need(); return 'use'; }
    return '';
  }
  if (a.r.why) { toast(a.r.why); sfx('deny'); return ''; }
  if (a.kind === 'place' && a.hit.ghost && G.bp) G.bp.built = true; // первый блок по подсказке — дальше заготовку не двигаем
  const rec = editCells(a.r.changes);
  if (a.kind === 'break') { crumbs(rec); sfx('break', BL[a.hit.id].mat); flashSel(selBoxOf(a.hit)); if (typeof tip === 'function') tip('dbl'); return 'edit'; }
  sfx('place', BL[a.id].mat); popCells(a.r.changes);
  const c = a.r.cell;
  flashSel(selBoxOf({ ghost: true, x: c[0], y: c[1], z: c[2] }));
  if (!a.hit.ghost) rememberBlock(a.id);
  if (a.id === BID.sign && !a.hit.ghost && !(a.hit.text)) setTimeout(() => showSign(c[0], c[1], c[2]), 60); // новая табличка — сразу написать
  if (typeof tip === 'function') { if ($('#tipb').dataset.k === 'start') tipHide(); if (firstSteps()) tip('spin'); if (BL[a.id].vert) tip('slab'); else if (BL[a.id].mech === 'logic' || a.id === BID.timer) tip('logic'); else if (isTouch() && G.undo.length > 2) { tip('aim'); tip('dbl'); } else if (!isTouch()) tip('dbl'); }
  return 'edit';
}
// ---------- область (43-tools.js) ----------
// угол области: «Выделить» — сам блок; заливка, стены, коробка — ячейка, куда встал бы блок
function areaCorner(h) {
  if (G.area.mode === 'sel' || BL[h.id].replace) return [h.x, h.y, h.z];
  const d = DIRS[h.face], c = [h.x + d[0], h.y + d[1], h.z + d[2]];
  return inb(c[0], c[1], c[2]) ? c : [h.x, h.y, h.z];
}
function areaMode(mode) {
  const o = G.area;
  if (G.bp && mode) { G.bp = null; bpRefresh(); }
  G.area = mode ? { mode, a: o && mode !== 'sel' && o.mode !== 'sel' ? o.a : null, b: null, h: AREA_H[mode] ? (o && o.hs && o.hs[mode]) || AREA_H[mode] : 1, hs: (o && o.hs) || {} } : null;
  setAreaBox(null); uiArea(); updatePreview();
}
function areaTap(c) {
  const A = G.area;
  if (!A.a || A.b) { A.a = c; A.b = null; sfx('tick'); setAreaBox({ box: areaBox(A), kind: 'ok' }); uiArea(); return ''; }
  if (A.mode === 'sel') { A.b = c; sfx('layer'); setAreaBox({ box: areaBox(A), kind: 'sel' }); uiArea(); return ''; }
  const id = ST.hotbar[ST.slot], cam = camNow();
  const r = areaFill(areaBox(A, c), A.mode, id, cam.pos, ST.rot, CAM.mode === 'walk' ? CAM.p : null);
  if (r.why) { toast(r.why); sfx('deny'); return ''; }
  const rec = editCells(r.changes);
  A.a = null; setAreaBox(null); rememberBlock(id);
  if (rec) { sfx('place', BL[id].mat); toast(BL[id].name + ': ' + rec.length + ' ' + plural(rec.length, 'блок', 'блока', 'блоков') + '. Не то — «Отменить»', 1800); } else toast('Здесь уже всё так и стоит', 1400);
  uiArea();
  return 'area';
}

// ---------- сесть, поехать, поспать, погладить ----------
function sitAt(x, y, z) {
  const id = getId(G.w, x, y, z), f = getMeta(G.w, x, y, z) & FMASK, h = SEAT[BL[id].key] / 16, d = DIRS[f] || DIRS[4];
  Object.assign(CAM.p, { x: x + 0.5 + d[0] * 0.05, y: y + h - 0.45, z: z + 0.5 + d[2] * 0.05, vx: 0, vy: 0, vz: 0, fly: false });
  CAM.wyaw = yawOf(f); CAM.wpitch = -0.05;
  ST.ride = { kind: 'sit', x, y, z, id, eye: 1.2 };
  sfx('sit'); uiMode(); need();
}
function rideCart(e) {
  if (CAM.mode !== 'walk') setMode('walk');
  const q = cartPos(G.w, e);
  ST.ride = { kind: 'cart', e, yaw: q.yaw, eye: 1.28 };
  CAM.wyaw = q.yaw; CAM.wpitch = -0.12; CAM.p.fly = false;
  trainOf(e).on = true; if (trainCars(e).some((c) => c.loco)) setTimeout(() => sfx('whistle'), 250);
  sfx('sit'); uiMode(); need();
}
function rideBoat(e) {
  if (CAM.mode !== 'walk') setMode('walk');
  ST.ride = { kind: 'boat', e, eye: 1.02 };
  CAM.wyaw = e.yaw; CAM.wpitch = -0.1; CAM.p.fly = false;
  sfx('sit'); uiMode(); need();
}
// аттракцион: сесть на свободное место поближе
function rideGo(x, y, z) {
  const w = G.w, i = idx(x, y, z); if (!T_RIDE[w.id[i]]) return;
  const free = rideFree(w, i); if (!free.length) { toast('Все места заняты — подождите круг'); return; }
  if (CAM.mode !== 'walk') { CAM.t = [x + 0.5, y, z + 0.5]; setMode('walk'); }
  const p = CAM.p, ferris = w.id[i] === BID.ferris;
  let best = free[0], bd = 1e9;
  for (const k of free) { const s = rideSeat(w, i, k), q = ferris ? s.y : Math.hypot(s.x - p.x, s.z - p.z); if (q < bd) { bd = q; best = k; } }
  const s = rideSeat(w, i, best);
  ST.ride = { kind: 'ride', i, id: w.id[i], k: best, yaw: s.yaw, eye: 1.24 }; G.mySeat = [i, best];
  CAM.wyaw = s.yaw; CAM.wpitch = -0.06; p.fly = false;
  if (!(w.meta[i] & ON)) { setMeta([[i, w.meta[i] | ON]]); sfx('ride'); }
  sfx('sit'); uiMode(); need();
}
// канатка: вызвать кабинку к этой станции и сесть
function cableGo(x, y, z) {
  const w = G.w, p = cablePair(w, x, y, z); if (!p) return;
  if (CAM.mode !== 'walk') { CAM.t = [x + 0.5, y, z + 0.5]; setMode('walk'); }
  const end = sameCell(p.a, [x, y, z]) ? 0 : 1, k = cableCall(p, end, ST.time), c = cabinAt(p, k, ST.time);
  ST.ride = { kind: 'cable', p, k, end, eye: 1.24, out: false };
  CAM.wyaw = c.yaw + (end ? Math.PI : 0); CAM.wpitch = -0.12; CAM.p.fly = false;
  sfx('sit'); setTimeout(() => sfx('bell2'), 200); uiMode(); need();
}
// выйти на землю рядом: ближайшая свободная клетка с опорой вокруг (x, y, z)
function landNear(x, y, z, r0) {
  const w = G.w, no = w.rides.size ? ridesSync(w) : null, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  for (let r = r0 || 1; r < 12; r++) for (const dy of [0, -1, 1, -2, 2, -3]) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const q = [X + dx, Y + dy, Z + dz]; if (!inb(q[0], q[1], q[2]) || (no && no.has(idx(q[0], q[1], q[2])))) continue;
    if (!T_SOLID[getId(w, q[0], q[1] - 1, q[2])]) continue;
    const a = playerAABB({ x: q[0] + 0.5, y: q[1] + 0.02, z: q[2] + 0.5 });
    if (!boxesNear(w, a).some((b) => overlap(a, b)) && getId(w, q[0], q[1], q[2]) !== BID.water) return [q[0] + 0.5, q[1] + 0.02, q[2] + 0.5];
  }
  return [X + 0.5, freeY(X + 0.5, Z + 0.5, Y), Z + 0.5];
}
function standUp(quiet) {
  const r = ST.ride; if (!r) return;
  if (r.kind === 'cable' && !quiet) { const c = cabinAt(r.p, r.k, ST.time); if (c.at < 0) { if (!r.out) toast('Выйдем на станции', 1600); r.out = true; uiCtx(); return; } }
  ST.ride = null; G.mySeat = null;
  if (r.kind === 'ride' || r.kind === 'cable') {
    let c;
    if (r.kind === 'ride') { c = cellXYZ(r.i); const f = DIRS[hface(G.w.meta[r.i])], d = BL[r.id].ride ? (BL[r.id].ride.d === undefined ? BL[r.id].ride.r : BL[r.id].ride.d) + 1 : 1; c = [c[0] + f[0] * d, c[1], c[2] + f[2] * d]; }
    else { const s = cabinAt(r.p, r.k, ST.time), a = s.at >= 0 ? (s.at ? r.p.b : r.p.a) : null; c = a || [Math.floor(s.x), Math.floor(s.y - 2.9), Math.floor(s.z)]; }
    const q = landNear(c[0], c[1], c[2], r.kind === 'ride' ? 0 : 1);
    Object.assign(CAM.p, { x: q[0], y: q[1], z: q[2], vx: 0, vy: 0, vz: 0 });
    if (!quiet) { sfx('tick'); uiMode(); } need(); return;
  }
  if (r.kind === 'boat') { // на берег, если он рядом, иначе — в воду у борта
    const s = boatShore(G.w, r.e), p = CAM.p;
    if (s) Object.assign(p, { x: s[0], y: s[1] + 0.02, z: s[2] }); else Object.assign(p, { x: r.e.x + Math.cos(r.e.yaw) * 0.9, y: r.e.y + 0.2, z: r.e.z - Math.sin(r.e.yaw) * 0.9 });
    p.x = clamp(p.x, 0.4, W - 0.4); p.z = clamp(p.z, 0.4, D - 0.4); p.vx = p.vy = p.vz = 0;
    if (!quiet) { sfx(s ? 'tick' : 'splash'); uiMode(); } need(); return;
  }
  const p = CAM.p, x = r.kind === 'sit' ? r.x + 0.5 : p.x, z = r.kind === 'sit' ? r.z + 0.5 : p.z, y0 = r.kind === 'sit' ? r.y : Math.floor(p.y + 0.3);
  // встать рядом, где свободно
  const f = [-Math.sin(CAM.wyaw), -Math.cos(CAM.wyaw)];
  const free = (X, Y, Z) => { const q = { x: X, y: Y, z: Z }, a = playerAABB(q); return !boxesNear(G.w, a).some((b) => overlap(a, b)); };
  let done = false;
  for (const [dx, dz] of [[f[0], f[1]], [f[1], -f[0]], [-f[1], f[0]], [-f[0], -f[1]], [0, 0]]) {
    for (const dy of [0.02, 0.6, 1.02]) if (!done && free(x + dx * 0.95, y0 + dy, z + dz * 0.95)) { p.x = x + dx * 0.95; p.y = y0 + dy; p.z = z + dz * 0.95; done = true; }
  }
  if (!done) p.y = freeY(p.x, p.z, p.y);
  p.vx = p.vy = p.vz = 0;
  if (!quiet) { sfx('tick'); uiMode(); }
  need();
}
// лечь в кровать: темнеет, и наступает утро
let sleeping = false;
async function sleepNow() {
  if (sleeping) return; sleeping = true;
  const v = $('#sleep'); v.hidden = false; void v.offsetWidth; v.classList.add('on');
  sfx('sleep');
  await new Promise((r) => setTimeout(r, reduced() ? 300 : 1100));
  setTod(7); if (WX.now !== 'clear' && ST.wx === 'auto') { WX.t = 0; wxJump(); }
  need(); saveSoon(true);
  await new Promise((r) => setTimeout(r, reduced() ? 200 : 900));
  v.classList.remove('on');
  setTimeout(() => { v.hidden = true; sleeping = false; }, 900);
  sfx('morning'); toast('Доброе утро!', 1800);
}
// поезд тронулся: свисток, если есть паровозик
function trainGo(e) { sfx(trainCars(e).some((c) => c.loco) ? 'whistle' : 'cart'); }
function useEnt(e) {
  if (e.k === 'cart') { const f = trainOf(e); ctxShow('cart', { e }); if (!f.on && CAM.mode === 'orbit') { f.on = true; trainGo(e); } uiCtx(); return; }
  if (e.k === 'boat') { ctxShow('boat', { e }); return; }
  if (isFolk(e)) {
    const c = camNow().pos;
    e.hi = e.st === 'sleep' ? 0 : 2.4; e.face = Math.atan2(-(c[0] - e.x), -(c[2] - e.z));
    if (e.st !== 'sleep') sfx('hello', e.k);
    ctxShow('folk', { e, say: folkSays(e, { night: ST.tod >= 20.8 || ST.tod < 6.3, rain: WX.rain > 0.5, snow: WX.snow > 0.5, tod: ST.tod }) });
    need(); return;
  }
  e.pet = 1.3;
  sfx(e.k);
  for (let k = 0; k < 3; k++) setTimeout(() => glyphDot('heart', e.x + rnd(-0.2, 0.2), e.y + PETS[e.k].h + 0.15, e.z + rnd(-0.2, 0.2), [1, 0.32, 0.42], CAM.mode === 'orbit' ? 0.055 : 0.03), k * 160);
  ctxShow('pet', { e });
  need();
}
// у чего есть окно или своя панель (45-edit.js, useBlock)
G.onUse = (k, x, y, z) => {
  if (k === 'sit') sitAt(x, y, z);
  else if (k === 'sleep') sleepNow();
  else if (k === 'sign') showSign(x, y, z);
  else if (k === 'piano') showPiano();
  else if (k === 'musicbox') musicTap(x, y, z);
  else if (k === 'nolift') toast('Лифту некуда ехать: нужна шахта и второй этаж', 2600);
  else if (!onUse7(k, x, y, z)) return;
  else ctxShow(k, { x, y, z });
};

function actAt(sx, sy, secondary) { const r = doPlan(planAt(sx, sy, secondary)); updatePreview(); return r; }
function pickAt(sx, sy) {
  const { hit } = hitAt(sx, sy, true);
  if (!hit || BL[hit.id].hidden) return;
  pickBlock(hit.id);
  flashSel(selBoxOf(hit));
  if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* нет вибрации */ }
}
// выбрать блок: если он уже есть внизу — переключиться на него, иначе он встаёт первым (после закреплённых), а самый давний уходит
function pickBlock(id) {
  const k = ST.hotbar.indexOf(id);
  ST.slot = k >= 0 ? k : slotPut(id);
  ST.tool = 'place';
  ST.rot = 0;
  rememberBlock(id);
  toast(BL[id].name, 1200);
  if (typeof uiHotbar === 'function') uiHotbar();
  if (typeof saveSoon === 'function') saveSoon(true);
  blockTips(id);
}
// подсказки при первом выборе особых блоков
function blockTips(id) {
  if (typeof tip !== 'function') return;
  const b = BL[id];
  if (b.vert) tip('slab');
  else if (b.orient) tip('rot');
}
// «Недавние» в палитре: последние 18 блоков, которые выбирали или ставили
const RECENT_N = 18;
function rememberBlock(id) {
  if (!BL[id] || !BL[id].cat) return;
  const l = store.get('recent', []).filter((x) => x !== id && BL[x] && !BL[x].hidden);
  l.unshift(id);
  store.set('recent', l.slice(0, RECENT_N));
}
// повернуть блок кнопкой ↻ (или R): следующий раз встанет повернутым на 90°
function rotateNext() {
  if (G.area && G.area.b) return;
  const id = ST.hotbar[ST.slot];
  ST.rot = (ST.rot + 1) % (id === BID.piston ? 6 : 4);
  sfx('tick');
  if (id === BID.piston) toast('Поршень: ' + PIS_NAME[ST.rot], 1300);
  else toast((BL[id] ? BL[id].name + ': ' : '') + 'поворот ' + ST.rot * 90 + '°', 1100);
  updatePreview();
  need();
}
const faced = (id) => !!id && !!BL[id] && !!(BL[id].orient || BL[id].shape === 'sign' || BL[id].attach === 'bed' || BL[id].shape === 'door' || BL[id].shape === 'trapdoor');

// ---------- плавная камера: вид сверху и «приблизить сюда» ----------
function camTo(to, ms) {
  CAM.anim = { from: { t: CAM.t.slice(), dist: CAM.dist, pitch: CAM.pitch }, to: Object.assign({ t: CAM.t.slice(), dist: CAM.dist, pitch: CAM.pitch }, to), t0: now(), ms: ms || 420 };
  need();
}
function camStep() {
  const a = CAM.anim; if (!a) return false;
  let k = clamp((now() - a.t0) / a.ms, 0, 1);
  const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  for (let i = 0; i < 3; i++) CAM.t[i] = lerp(a.from.t[i], a.to.t[i], e);
  CAM.dist = lerp(a.from.dist, a.to.dist, e);
  CAM.pitch = lerp(a.from.pitch, a.to.pitch, e);
  if (k >= 1) { CAM.anim = null; if (typeof saveSoon === 'function') saveSoon(); }
  return true;
}
const isTop = () => CAM.pitch > 1.38;
function topView() {
  if (CAM.mode !== 'orbit') setMode('orbit');
  if (isTop()) camTo({ pitch: clamp(ST.prevTop || 0.72, ORBIT.pmin, 1.2) });
  else { ST.prevTop = CAM.pitch; camTo({ pitch: ORBIT.pmax }); }
  sfx('tick');
  if (typeof uiTop === 'function') setTimeout(uiTop, 450);
}
// двойное касание в макете: камера плавно подъезжает к этой точке
function focusAt(sx, sy) {
  const { cam, d, hit } = hitAt(sx, sy, true);
  if (!hit) return;
  const p = [cam.pos[0] + d[0] * hit.t, cam.pos[1] + d[1] * hit.t, cam.pos[2] + d[2] * hit.t];
  camTo({ t: p, dist: clamp(Math.min(CAM.dist, Math.max(14, CAM.dist * 0.72)), ORBIT.dmin, ORBIT.dmax) }, 480);
}
// предпросмотр под пальцем (или под мышью)
function updatePreview() {
  if (!G.w || !R.cv) return;
  const P = ST.press && !ST.press.off ? ST.press : null, M = [R.cv.clientWidth / 2, R.cv.clientHeight / 2];
  // куда целимся: палец, кнопка прогулки или захваченная мышь — середина экрана, мышь
  const at = P ? [P.sx, P.sy] : ST.act ? M : ST.locked ? M : hoverOn() ? ST.hover : null;
  if (ST.pick) { // пипетка: показать, какой блок возьмём
    setPreview(null);
    const h = at ? hitAt(at[0], at[1], true).hit : null;
    if (h && P) { ST.sel = selBoxOf(h); ST.selUntil = now() + 400; }
    need(); return;
  }
  if (G.area) {
    const A = G.area;
    setPreview(null);
    if (A.b) setAreaBox({ box: areaBox(A), kind: 'sel' });
    else {
      const a = at ? planAt(at[0], at[1], false) : null, q = a ? (A.a ? areaBox(A, a.cell) : areaBox({ ...A, a: a.cell }, a.cell)) : A.a ? areaBox(A) : null;
      setAreaBox(q ? { box: q, kind: areaVol(q) > AREA_MAX ? 'bad' : A.mode === 'sel' ? 'sel' : 'ok' } : null);
      uiAreaSize(q);
    }
    return;
  }
  setPreview(at ? previewOf(planAt(at[0], at[1], ST.act || (P ? P.sec : false))) : null);
  need();
}
// мышь показывает, что встанет, — кроме прогулки на Mac: там клик сначала захватывает мышь
const hoverOn = () => !!ST.hover && !ST.locked && !(canLock() && !isTouch());

// ---------- касания и мышь ----------
const TAP_MOVE = 10, TAP_MS = 450, LONG_MS = 480;
function inputInit(cv) {
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  // после касания браузер шлёт ещё и click: он попал бы в окно или панель, которые это касание только что открыло
  cv.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp);
  cv.addEventListener('pointercancel', onUp);
  cv.addEventListener('lostpointercapture', (e) => { if (ST.pointers.has(e.pointerId)) onUp(e); });
  cv.addEventListener('wheel', onWheel, { passive: false });
  cv.addEventListener('mousemove', onHover);
  cv.addEventListener('mouseleave', () => { ST.hover = null; updatePreview(); });
  document.addEventListener('pointerlockchange', onLock);
  document.addEventListener('pointerlockerror', () => { if (!ST.lockEver) ST.lockBad = true; });
  document.addEventListener('mousemove', (e) => {
    if (!ST.locked || CAM.mode !== 'walk' || Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350) return; // скачок браузера, а не рука
    const k = 0.0028 * CTL.look;
    CAM.wyaw -= e.movementX * k; CAM.wpitch = clamp(CAM.wpitch - e.movementY * k, -1.55, 1.55); need();
  });
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => { ST.keys.clear(); ST.run = false; ST.eAt = 0; padReset(); });
  // iOS: не приближать страницу жестами
  document.addEventListener('gesturestart', (e) => e.preventDefault());
}
function onDown(e) {
  const cv = e.currentTarget;
  if (ST.locked) {
    const x = cv.clientWidth / 2, y = cv.clientHeight / 2;
    if (e.button === 1 || (ST.pick && e.button === 0)) { pickAt(x, y); if (ST.pick) pickMode(false); }
    else if (e.button === 0 || e.button === 2) actAt(x, y, e.button === 2);
    return;
  }
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* не страшно */ }
  const x = e.clientX, y = e.clientY, touch = e.pointerType !== 'mouse';
  const p = { x, y, sx: x, sy: y, t0: now(), moved: false, button: e.button, type: e.pointerType, used: false };
  ST.pointers.set(e.pointerId, p);
  if (ST.pointers.size > 1) {
    // второй палец: прицел и касание отменяются, дальше — щипок вокруг места между пальцами
    ST.multi = true;
    for (const q of ST.pointers.values()) { clearTimeout(q.long); if (q.aim) { q.aim = false; q.used = true; aimOff(); } if (q.drag) bpDrop(); q.drag = q.grab = null; }
    ST.press = null; updatePreview();
    const [a, b] = [...ST.pointers.values()], A = CAM.mode === 'orbit' ? grabAt((a.x + b.x) / 2, (a.y + b.y) / 2) : null;
    if (CAM.mode === 'orbit') { CAM.anim = null; retarget(A); }
    ST.pinch = A;
    return;
  }
  ST.multi = false;
  if (e.button === 0) p.grab = bpGrab(x, y);
  if (e.button === 0 && !(G.bp && !G.bp.placed) && !ST.photo) {
    p.long = setTimeout(() => {
      if (p.moved || ST.multi || ST.pointers.get(e.pointerId) !== p) return;
      if (touch) { aimOn(p); return; }
      p.used = true; ST.press = null; updatePreview(); pickAt(p.sx, p.sy);
    }, touch ? AIM_MS : LONG_MS);
  }
  if (e.button === 1) { p.used = true; pickAt(x, y); }
  // палец на экране — показать, что встанет; отпустить — поставить, увести палец — передумать
  if (touch) { ST.press = { sx: x, sy: y, sec: false }; updatePreview(); }
}
function onMove(e) {
  const p = ST.pointers.get(e.pointerId);
  if (!p) return;
  if (p.aim) { p.x = e.clientX; p.y = e.clientY; aimMove(p, p.x, p.y); return; }
  const two = ST.pointers.size >= 2;
  if (!p.moved) {
    if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) <= (two ? 2 : p.type === 'mouse' ? 4 : TAP_MOVE)) return;
    // с этого места и начинаем: без рывка на первые пиксели
    p.moved = true; clearTimeout(p.long); p.x = e.clientX; p.y = e.clientY;
    if (ST.press || ST.hover) { ST.press = null; ST.hover = null; updatePreview(); }
    if (!two) {
      CAM.anim = null;
      if (p.grab) { p.drag = p.grab; sfx('tick'); }
      else if (CAM.mode === 'orbit' && !ST.photo) { if (p.button === 2 || e.shiftKey) { p.A = grabAt(p.sx, p.sy); retarget(p.A); } else retargetMid(); }
    }
  }
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (two) {
    // два пальца: щипок — приблизить место между пальцами, сдвиг — нести мир за собой (в прогулке — ничего)
    const [a, b] = [...ST.pointers.values()];
    const before = Math.hypot(a.x - b.x, a.y - b.y), midB = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    p.x = e.clientX; p.y = e.clientY;
    const after = Math.hypot(a.x - b.x, a.y - b.y), midA = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    if (CAM.mode === 'orbit') {
      if (before > 10 && after > 10) zoomAt(ST.pinch, before / after);
      dragTo(ST.pinch, midA[0], midA[1], midA[0] - midB[0], midA[1] - midB[1]);
    }
    need();
    return;
  }
  p.x = e.clientX; p.y = e.clientY;
  if (p.drag) { bpDrag(p.drag, p.x, p.y); need(); return; }
  if (CAM.mode === 'orbit') {
    if (p.button === 2 || (p.button === 0 && e.shiftKey)) dragTo(p.A, p.x, p.y, dx, dy);
    else { CAM.yaw -= dx * 0.0065 * CTL.look; CAM.pitch = clamp(CAM.pitch + dy * 0.0055 * CTL.look, ORBIT.pmin, ORBIT.pmax); }
  } else {
    const k = (p.type === 'mouse' ? 0.004 : 0.0058) * CTL.look;
    CAM.wyaw -= dx * k; CAM.wpitch = clamp(CAM.wpitch - dy * k, -1.55, 1.55);
  }
  need();
}
function onUp(e) {
  const p = ST.pointers.get(e.pointerId);
  if (!p) return;
  clearTimeout(p.long);
  ST.pointers.delete(e.pointerId);
  // щипок закончен, а один палец ещё на экране: мир не дёргается, пока палец не поведут заметно
  if (ST.multi && ST.pointers.size === 1) for (const q of ST.pointers.values()) { q.moved = false; q.used = true; q.sx = q.x; q.sy = q.y; }
  if (p.aim) {
    const go = e.type === 'pointerup' && !p.off, a = go ? aimPoint(p) : null;
    p.aim = false; ST.press = null; aimOff(); ST.lastTap = null;
    if (go && ST.pick) { pickAt(a[0], a[1]); pickMode(false); } else if (go) actAt(a[0], a[1], false); else updatePreview();
    uiMode();
    return;
  }
  if (p.drag) { bpDrop(); return; }
  const tap = e.type === 'pointerup' && !p.moved && !p.used && !ST.multi && (p.type !== 'mouse' || now() - p.t0 < TAP_MS);
  if (!ST.pointers.size) ST.multi = false;
  if (ST.press) { ST.press = null; setPreview(null); need(); }
  if (!tap) { if (CAM.mode === 'orbit' || CAM.mode === 'walk') saveSoon(); return; }
  if (p.type === 'mouse' && !ST.pick && p.button === 0 && !isTouch() && canLock()) { ctxHide(); requestLock(); return; } // Mac в прогулке: первый клик захватывает мышь
  if (ST.pick) { pickAt(p.sx, p.sy); pickMode(false); return; }
  if (p.grab) return; // коснулись самой заготовки — она остаётся на месте
  // двойное касание в макете: отменить то, что сделало первое касание, и подъехать камерой
  const t = now(), L = ST.lastTap;
  if (CAM.mode === 'orbit' && L && t - L.t < DBL_MS && Math.hypot(p.sx - L.x, p.sy - L.y) < DBL_PX && p.button === 0 && sameTarget(L, p.sx, p.sy)) {
    ST.lastTap = null;
    if (L.did === 'ent' || L.did === 'area') { /* уже сделано — второе касание не отменяет */ }
    else if (L.did === 'edit' && G.undo.length === L.undoN && G.undo[G.undo.length - 1] === L.rec) { undo(); G.redo.pop(); }
    else if (L.did === 'use' && L.hit && L.hit.id !== BID.button && L.hit.id !== BID.plate) useBlock(L.hit); // рычаг, дверь, свет — вернуть как было
    focusAt(p.sx, p.sy);
    uiMode();
    return;
  }
  const h0 = hitAt(p.sx, p.sy, false).hit;
  const did = actAt(p.sx, p.sy, p.button === 2);
  const rec = G.undo[G.undo.length - 1];
  const cells = new Set(did === 'edit' && rec ? rec.map((c) => c[0]) : []);
  if (h0) cells.add(idx(h0.x, h0.y, h0.z));
  ST.lastTap = { t, x: p.sx, y: p.sy, did, undoN: G.undo.length, rec, cells, hit: did === 'use' ? h0 : null };
}
// двойное касание — только по тому же месту: второе касание попало в блок, который задело или поставило первое.
// Быстрые касания соседних блоков (и следующей клетки подсказки) — обычная стройка.
function sameTarget(L, sx, sy) {
  if (G.area || ST.photo || L.did === 'ent') return false;
  const { cam, d, hit, reach } = hitAt(sx, sy, false);
  if (hit && L.did === 'use' && ONCE.has(hit.id)) return false; // ноту, кнопку лифта и салют нажимают сколько угодно раз
  if (raycastGhost(cam.pos, d, reach, hit ? hit.t : undefined)) return false;
  return !!hit && L.cells.has(idx(hit.x, hit.y, hit.z));
}
const ONCE = new Set(['note', 'firework', 'lift', 'timer', 'logic', 'sign', 'piano', 'musicbox', 'rail_switch', 'motion', 'doorbell', 'piston', 'bridge', 'escalator', 'radio_tx', 'radio_rx', 'codelock', 'colorlamp', 'clockboard', 'cable', 'photoframe', 'carousel', 'ferris', 'swingboat'].map((k) => BID[k]));
const DBL_MS = 320, DBL_PX = 28;
function pan(dx, dy) {
  const k = CAM.dist * 0.0016 * (R.cv ? 900 / Math.max(500, R.cv.clientHeight) : 1);
  const s = Math.sin(CAM.yaw), c = Math.cos(CAM.yaw);
  // вправо по экрану — вдоль r, вверх по экрану — от нас по земле
  CAM.t[0] = clamp(CAM.t[0] - (c * dx + s * dy) * k, -10, W + 10);
  CAM.t[2] = clamp(CAM.t[2] - (-s * dx + c * dy) * k, -10, D + 10);
}
function onHover(e) {
  if (e.pointerType === 'touch' || ST.pointers.size || ST.locked) return;
  ST.hover = [e.clientX, e.clientY];
  R.cv.style.cursor = G.bp && !G.bp.placed && bpGrab(e.clientX, e.clientY) ? 'grab' : ST.pick ? 'crosshair' : '';
  updatePreview();
}
function onKey(e) {
  if (e.target && (e.target.matches('input, textarea') || e.target.isContentEditable)) return;
  if (!G.w || typeof SCREEN === 'undefined' || SCREEN !== 'game') return;
  if (typeof sheetOpen === 'function' && sheetOpen()) { if (e.code === 'Escape') closeSheet(); return; }
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) doRedo(); else doUndo(); return; }
  if (mod) return;
  // стрелки и PgUp / PgDn двигают заготовку, пока по ней ничего не построено
  const BPK = { ArrowUp: 'f', ArrowDown: 'b', ArrowLeft: 'l', ArrowRight: 'r', PageUp: 'u', PageDown: 'd' };
  if (e.code === 'Escape') { if (ST.photo) photoOff(); else if (ST.pick) pickMode(false); else if (G.area) areaMode(null); else if (ST.ride) standUp(); else ctxHide(); return; }
  if (ST.photo) return;
  if (BPK[e.code] && typeof bpMovable === 'function' && bpMovable() && !ST.locked) { e.preventDefault(); bpNudge(BPK[e.code]); return; }
  ST.keys.add(e.code);
  // дважды W (или ↑) — бег, пока держите
  if ((e.code === 'KeyW' || e.code === 'ArrowUp') && !e.repeat) { const t = now(); if (t - ST.wAt < 300 && CAM.mode === 'walk') ST.run = true; ST.wAt = t; }
  if (/^Digit[1-9]$/.test(e.code)) { const k = +e.code.slice(5) - 1; ST.slot = k; ST.rot = 0; uiHotbar(); updatePreview(); blockTips(ST.hotbar[k]); }
  else if (e.code === 'KeyV') setMode(CAM.mode === 'orbit' ? 'walk' : 'orbit');
  else if (e.code === 'KeyN') setNight(!ST.night);
  else if (e.code === 'KeyB' || e.code === 'KeyX') setTool(ST.tool === 'place' ? 'break' : 'place');
  else if (e.code === 'KeyF' && CAM.mode === 'walk') toggleFly();
  else if (e.code === 'KeyR' && !(G.bp && !G.bp.placed)) rotateNext();
  else if (e.code === 'KeyT') topView();
  else if (e.code === 'KeyO') areaMode(G.area ? null : 'fill');
  else if (e.code === 'KeyP') photoOn();
  else if (e.code === 'KeyL' && CAM.mode === 'walk') requestLock();
  else if (e.code === 'KeyI') pickMode(!ST.pick);
  else if (e.code === 'Space') {
    e.preventDefault();
    if (CAM.mode === 'walk') { const t = now(); if (t - ST.spaceAt < 300) toggleFly(); ST.spaceAt = t; ST.jump = true; }
  }
  need();
}
function onKeyUp(e) {
  ST.keys.delete(e.code);
  if (e.key === 'Meta') { ST.keys.clear(); ST.run = false; } // пока держат ⌘, Mac не сообщает, что другие клавиши отпустили
  if (e.code === 'KeyW' || e.code === 'ArrowUp') ST.run = false;
  // E в макете: коротко — все блоки, держать — вращать вправо
  if (e.code === 'KeyE') { const t = ST.eAt; ST.eAt = 0; if (t && now() - t < E_HOLD && SCREEN === 'game' && !sheetOpen()) showPalette(); }
}
const E_HOLD = 220;
function toggleFly() { CAM.p.fly = !CAM.p.fly; if (CAM.p.fly) CAM.p.vy = 2; toast(CAM.p.fly ? 'Полёт' : 'Ходьба', 900); if (typeof uiMode === 'function') uiMode(); }
function setTool(t) { ST.tool = t; if (typeof uiHotbar === 'function') uiHotbar(); updatePreview(); if (t === 'break' && typeof tip === 'function') tip('brk'); }
function setNight(n) { ST.night = n; need(); sfx('tick'); if (typeof uiMode === 'function') uiMode(); if (typeof saveSoon === 'function') saveSoon(true); }
function doUndo() { if (undo()) { sfx('tick'); need(); } else toast('Отменять нечего', 1000); if (typeof uiMode === 'function') uiMode(); }
function doRedo() { if (redo()) { sfx('tick'); need(); } else toast('Повторять нечего', 1000); if (typeof uiMode === 'function') uiMode(); }

// ---------- два джойстика (сенсорный экран) ----------
// Левый: в прогулке — идти, в макете — сдвигать мир. Правый: в прогулке — смотреть, в макете — вращать и наклонять.
// Основание стоит на месте (над нижней панелью), ручка ходит в круге радиуса PAD_R; отпустили — ручка в центре.
const PAD_K = 0.304; // радиус хода ручки — доля ширины основания
const RUN_K = 1.32;  // палец ушёл дальше края хода — бег
function padReset() { ST.pad.L = null; ST.pad.R = null; padShow('L'); padShow('R'); }
function padShow(k) {
  const el = document.getElementById('joy' + k);
  if (!el) return;
  const p = ST.pad[k];
  el.classList.toggle('on', !!p); el.classList.toggle('run', !!(p && p.run));
  el.firstElementChild.style.transform = p ? `translate(${p.jx * p.R}px, ${p.jy * p.R}px)` : '';
}
function padSet(k, e) {
  const p = ST.pad[k], r = p.el.getBoundingClientRect();
  p.R = r.width * PAD_K;
  let dx = (e.clientX - (r.left + r.width / 2)) / p.R, dy = (e.clientY - (r.top + r.height / 2)) / p.R;
  const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  p.run = k === 'L' && CAM.mode === 'walk' && l > (p.run ? RUN_K - 0.17 : RUN_K);
  p.jx = dx; p.jy = dy;
  padShow(k); need();
}
function padBind(k) {
  const el = document.getElementById('joy' + k);
  if (!el) return;
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* не страшно */ }
    ST.pad[k] = { id: e.pointerId, el, jx: 0, jy: 0, R: 34 };
    if (CAM.mode === 'orbit') { CAM.anim = null; if (k === 'R') retargetMid(); }
    padSet(k, e);
    if (typeof tip === 'function') tip('pads');
  });
  el.addEventListener('pointermove', (e) => { if (ST.pad[k] && ST.pad[k].id === e.pointerId) padSet(k, e); });
  const up = (e) => { if (ST.pad[k] && ST.pad[k].id === e.pointerId) { ST.pad[k] = null; padShow(k); if (typeof saveSoon === 'function') saveSoon(); } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
// сила отклонения с «мёртвой зоной» в середине и мягким началом
function padAxis(v) { const a = Math.abs(v); return a < 0.12 ? 0 : Math.sign(v) * Math.pow((a - 0.12) / 0.88, 1.4); }
// правый джойстик и левый в макете: применить за кадр dt; true — камера сдвинулась
function padStep(dt) {
  const L = ST.pad.L, Rp = ST.pad.R;
  let moved = false;
  if (Rp) {
    const x = padAxis(Rp.jx), y = padAxis(Rp.jy);
    if (x || y) {
      if (CAM.mode === 'walk') { CAM.wyaw -= x * dt * 2.4 * CTL.look; CAM.wpitch = clamp(CAM.wpitch - y * dt * 1.7 * CTL.look, -1.55, 1.55); }
      else { CAM.yaw -= x * dt * 2.0 * CTL.look; CAM.pitch = clamp(CAM.pitch + y * dt * 1.2 * CTL.look, ORBIT.pmin, ORBIT.pmax); }
      moved = true;
    }
  }
  if (L && CAM.mode === 'orbit') {
    const x = padAxis(L.jx), y = padAxis(L.jy);
    if (x || y) { pan(-x * dt * 620, -y * dt * 620); moved = true; }
  }
  return moved;
}
function walkInput() {
  let jx = 0, jy = 0;
  if (ST.pad.L) {
    jx = ST.pad.L.jx; jy = ST.pad.L.jy;
    const l = Math.hypot(jx, jy);
    if (l < 0.12) { jx = 0; jy = 0; }
  }
  const k = ST.keys;
  if (k.has('KeyW') || k.has('ArrowUp')) jy -= 1;
  if (k.has('KeyS') || k.has('ArrowDown')) jy += 1;
  if (k.has('KeyA') || k.has('ArrowLeft')) jx -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) jx += 1;
  const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; }
  const s = Math.sin(CAM.wyaw), c = Math.cos(CAM.wyaw);
  // вперёд: (−sin, −cos), вправо: (cos, −sin)
  const mx = -s * -jy + c * jx, mz = -c * -jy - s * jx;
  const up = ST.up || k.has('Space'), down = ST.down || k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyC');
  const jump = ST.jump; ST.jump = false;
  return { mx, mz, up, down, jump, moving: l > 0, run: l > 0 && (ST.run || !!(ST.pad.L && ST.pad.L.run)) };
}
function orbitKeys(dt) {
  const k = ST.keys, lift = camLift(dt);
  let dx = 0, dy = 0, rot = 0;
  if (k.has('KeyW') || k.has('ArrowUp')) dy += 1;
  if (k.has('KeyS') || k.has('ArrowDown')) dy -= 1;
  if (k.has('KeyA') || k.has('ArrowLeft')) dx += 1;
  if (k.has('KeyD') || k.has('ArrowRight')) dx -= 1;
  if (k.has('KeyQ')) rot += 1;
  if (k.has('KeyE') && ST.eAt && now() - ST.eAt >= E_HOLD) rot -= 1;
  if (!dx && !dy && !rot) return lift;
  CAM.anim = null;
  pan(dx * dt * 500, dy * dt * 500);
  CAM.yaw += rot * dt * 1.6;
  return true;
}

// ---------- кадр ----------
// кого видят датчики движения: вас в «Прогулке» и жителей
const whoNear = () => { const l = []; if (CAM.mode === 'walk') l.push([CAM.p.x, CAM.p.y, CAM.p.z]); if (!G.w.folkOff) for (const e of G.w.ents) if (isFolk(e)) l.push([e.x, e.y, e.z]); return l; };
G.walker = () => (CAM.mode === 'walk' && !ST.ride ? CAM.p : null);
let walkInputRun = false;
function frame(t) {
  if (!ST.running) return;
  requestAnimationFrame(frame);
  qualFrame(t);
  const t0 = now(); frameRun(t); QUAL.js = now() - t0;
}
function frameRun(t) {
  const dt = Math.min(0.05, ST.last ? (t - ST.last) / 1000 : 0.016);
  ST.last = t; ST.time = t / 1000;
  if (!G.w || !R.ok) return;
  let draw = ST.need;
  const walk = CAM.mode === 'walk', P0 = CAM.p; walkInputRun = false;
  // лифт под ногами везёт нас; вагонетки, животные, погода — на шаг вперёд
  const lift = walk && !P0.fly && !ST.ride ? liftUnder(G.w, P0) : null;
  const life = lifeTick(dt, t);
  if (lift) { P0.y = (lift.done ? lift.to : lift.y) + 3 / 16 + 1e-3; P0.vy = 0; P0.onGround = true; draw = true; ST.walkSave = true; }
  if (ST.ride) {
    const r = ST.ride, inp = walkInput();
    if (r.kind === 'cart') {
      const q = cartPos(G.w, r.e);
      let d = q.yaw - r.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      if (Math.abs(d) > Math.PI / 2) d -= Math.sign(d) * Math.PI; // вагонетка пошла назад — смотрим, куда смотрели
      CAM.wyaw += d; r.yaw = q.yaw;
      P0.x = q.x; P0.y = q.y; P0.z = q.z;
      const F = trainOf(r.e);
      if (F.on) { draw = true; r.snd = (r.snd || 0) + dt; if (r.snd > 0.34 && !(F.wait > 0)) { r.snd = 0; sfx('rail'); } }
      if (inp.jump || inp.up || !G.w.ents.includes(r.e)) standUp();
    } else if (r.kind === 'boat') {
      const e = r.e; e.inp = { mx: inp.mx, mz: inp.mz }; P0.x = e.x; P0.z = e.z; P0.y = e.y + 0.78 + Math.sin(ST.time * 1.5 + e.x) * 0.02; draw = true;
      if (e.sp > 0.8) { r.snd = (r.snd || 0) + dt; if (r.snd > 1.45) { r.snd = 0; sfx('paddle'); } }
      if (inp.jump || inp.up || !G.w.ents.includes(e)) standUp();
    } else if (r.kind === 'ride') {
      if (G.w.id[r.i] !== r.id) standUp();
      else {
        const s = rideSeat(G.w, r.i, r.k); let d = s.yaw - r.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        CAM.wyaw += d; r.yaw = s.yaw; P0.x = s.x; P0.y = s.y - 0.45; P0.z = s.z; draw = true;
        if (inp.jump || inp.up) standUp();
      }
    } else if (r.kind === 'cable') {
      if (!cablePairs(G.w).includes(r.p)) standUp(true);
      else {
        const s = cabinAt(r.p, r.k, ST.time); P0.x = s.x; P0.y = s.y - 2.94; P0.z = s.z; draw = true;
        if (r.at !== s.at) { if (r.at !== undefined) { if (s.at >= 0) { sfx('bell2'); toast('Станция — можно выйти', 1800); } uiCtx(); } r.at = s.at; }
        if (s.wait && r.out) standUp(); else if (inp.jump || inp.up) standUp();
      }
    } else if (inp.jump || inp.up || Math.hypot(inp.mx, inp.mz) > 0.5 || getId(G.w, r.x, r.y, r.z) !== r.id) standUp();
  } else if (walk) {
    const inp = walkInput();
    const p = CAM.p, before = p.x + p.y * 7 + p.z * 13;
    p.autoJump = ST.autoJump !== false; walkInputRun = inp.run && !p.inWater;
    stepPlayer(G.w, p, inp, dt);
    if (escCarry(G.w, p, dt)) { draw = true; ST.walkSave = true; ST.escT = (ST.escT || 0) + dt; if (ST.escT > 0.5) { ST.escT = 0; sfx('esc'); } }
    if (p.fly !== ST.wasFly) { ST.wasFly = p.fly; uiMode(); }
    if (Math.abs(p.x + p.y * 7 + p.z * 13 - before) > 1e-5 || inp.moving) { draw = true; ST.walkSave = true; }
    for (const i of platesUnder(G.w, p)) pressFor(i, 350);
    if (p.onGround && inp.moving && !p.fly) { ST.stepT = (ST.stepT || 0) + dt; if (ST.stepT > (inp.run ? 0.27 : 0.42)) { ST.stepT = 0; const under = getId(G.w, Math.floor(p.x), Math.floor(p.y - 0.1), Math.floor(p.z)); if (under) sfx('step', WX.snow > 0.5 && topOf(G.w, Math.floor(p.x), Math.floor(p.z)) === Math.floor(p.y) ? 'snow' : BL[under].mat); } }
  } else if (!ST.photo && orbitKeys(dt)) draw = true;
  if (ST.photo && ST.photo.spin) { CAM.yaw += dt * 0.24; ST.photo.k = (ST.photo.k || 0) + dt; CAM.pitch = clamp(ST.photo.p0 + Math.sin(ST.photo.k * 0.35) * 0.12, ORBIT.pmin, ORBIT.pmax); draw = true; }
  if (padStep(dt)) draw = true;
  // на бегу обзор чуть шире; туман макета догоняет камеру плавно
  const rk = walk && !ST.ride && !ST.calmMo && walkInputRun ? 1 : 0;
  if (Math.abs(rk - ST.runK) > 0.004) { ST.runK += (rk - ST.runK) * Math.min(1, dt * 7); draw = true; } else ST.runK = rk;
  if (!walk) { CAM.fd = CAM.fd ? CAM.fd + (CAM.dist - CAM.fd) * Math.min(1, dt * 4) : CAM.dist; if (Math.abs(CAM.fd - CAM.dist) > 0.5) draw = true; else CAM.fd = CAM.dist; }
  if (camStep()) draw = true;
  if (tickTimers(now())) draw = true;
  if (skyTick(dt)) draw = true;
  if (tickAuto(now(), whoNear())) draw = true;
  if (musicTick()) draw = true;
  if (typeof ambTick === 'function') ambTick(t);
  const cam = camNow();
  if (glRemesh(cam.pos, 7)) draw = true;
  if (G.ghost.size || fxBusy()) draw = true;
  if (G.dirty.size) draw = true;
  // рамка: наведение мышью, центр экрана в прогулке с мышью, после касания — ненадолго
  let sel = null;
  if (G.area || ST.photo) sel = null;
  else if (ST.locked) { const h = hitAt(R.cv.clientWidth / 2, R.cv.clientHeight / 2, ST.tool === 'break').hit; sel = selBoxOf(h); draw = true; if (CAM.mode === 'walk') updatePreview(); }
  else if (crossOn() && !ST.press) { sel = crossLook(t); if (ST.act) updatePreview(); }
  else if (hoverOn() && (!G.bp || G.bp.placed)) { const h = hitAt(ST.hover[0], ST.hover[1], ST.tool === 'break').hit; sel = selBoxOf(h); }
  if (!sel && ST.sel && now() < ST.selUntil) { sel = ST.sel; draw = true; } else if (ST.sel && now() >= ST.selUntil) { ST.sel = null; draw = true; }
  // живой мир без ваших касаний — 30 кадров в секунду: глазу хватает, батарея цела
  if (!draw && !(life && t - (ST.drawnAt || 0) > (eco() ? 14 : 31))) return;
  ST.need = false; ST.drawnAt = t; ST.todDrawn = ST.tod;
  glResize();
  const under = CAM.mode === 'walk' && getId(G.w, Math.floor(cam.pos[0]), Math.floor(cam.pos[1]), Math.floor(cam.pos[2])) === BID.water;
  const opt = { ...skyOpt(), sel: ST.photo || ST.ride ? null : sel, under };
  if (ST.press && ST.press.aim) loupeDraw(cam, opt);
  glFrame(cam, opt);
  if (ST.walkSave && typeof saveSoon === 'function') { ST.walkSave = false; saveSoon(); }
}
function startLoop() { if (ST.running) return; ST.running = true; ST.last = 0; requestAnimationFrame(frame); }
function stopLoop() { ST.running = false; }
