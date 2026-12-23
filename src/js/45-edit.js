// ===================== Правка мира: поставить, сломать, нажать, отменить =====================
// Все изменения идут через editCells: он ставит блоки, роняет то, что потеряло опору, пересчитывает ток и свет,
// помечает куски для перерисовки (G.dirty) и пишет шаг в историю для «Отменить».
const G = {
  w: null,
  dirty: new Set(),       // номера кусков, которые надо перерисовать
  undo: [], redo: [],
  timers: new Map(),      // кнопки и плиты: ячейка → время, когда отпустить
  bp: null,               // активная заготовка
  area: null,             // инструмент «Область» (43-tools.js)
  ghost: new Map(),       // ячейки «призрака» текущего слоя: ячейка → [id, meta]
  onEdit: null,           // после любой правки (сохранение, звук)
  onBp: null,             // изменилась заготовка (панель, призрак)
  onFx: null,             // событие для глаз и ушей: ('note' | 'firework' | 'lift' | 'music' | 'door', x, y, z, данные)
  onUse: null,            // коснулись того, у чего есть окно: ('sign' | 'timer' | 'logic' | 'note' | 'piano' | 'sit' | 'sleep' | 'nolift', x, y, z)
  ev: [],                 // куда только что пришёл ток: [ячейка, блок]
  dark: false,            // на улице темно (для датчика ночи) — ставит 52-life.js
  kind: { timer: 0, logic: 0 }, // какой таймер и какую логику ставить (последние выбранные)
};
const UNDO_MAX = 300;
const ART_ANY = BL.some((b) => b.group === 'art');
// последние выбранные вид и цвет: канал радио, цвет лампы, ход эскалатора
const KEEP7 = {};
const keepOf = (b) => KEEP7[b.key] || 0;
const tipOnce = (k) => { if (G.onUse) G.onUse('tip7', k); };
const chunkOf = (x, y, z) => Math.floor(x / CS) + NCX * (Math.floor(z / CS) + NCZ * Math.floor(y / CS));
function markBox(x0, y0, z0, x1, y1, z1) {
  const cx0 = Math.max(0, Math.floor((x0 - 1) / CS)), cx1 = Math.min(NCX - 1, Math.floor((x1 + 1) / CS));
  const cy0 = Math.max(0, Math.floor((y0 - 1) / CS)), cy1 = Math.min(NCY - 1, Math.floor((y1 + 1) / CS));
  const cz0 = Math.max(0, Math.floor((z0 - 1) / CS)), cz1 = Math.min(NCZ - 1, Math.floor((z1 + 1) / CS));
  for (let cy = cy0; cy <= cy1; cy++) for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) G.dirty.add(cx + NCX * (cz + NCZ * cy));
}
const cellXYZ = (i) => [i % W, Math.floor(i / (W * D)), Math.floor(i / W) % D];

// пересчёт света и перерисовки вокруг изменённых ячеек (группами, чтобы далёкие лампы не гоняли весь мир)
function settle(cells) {
  const groups = [];
  for (const i of cells) {
    const [x, y, z] = cellXYZ(i);
    markBox(x, y, z, x, y, z); if (ART_ANY) groupDirty(G.w, x, y, z);
    const b = { x0: x - 15, x1: x + 15, z0: z - 15, z1: z + 15 };
    let g = groups.find((q) => !(b.x1 < q.x0 || b.x0 > q.x1 || b.z1 < q.z0 || b.z0 > q.z1));
    if (g) { g.x0 = Math.min(g.x0, b.x0); g.x1 = Math.max(g.x1, b.x1); g.z0 = Math.min(g.z0, b.z0); g.z1 = Math.max(g.z1, b.z1); } else groups.push(b);
  }
  // слить пересёкшиеся после роста
  for (let k = 0; k < groups.length; k++) for (let j = k + 1; j < groups.length; j++) {
    const a = groups[k], b = groups[j];
    if (!(b.x1 < a.x0 || b.x0 > a.x1 || b.z1 < a.z0 || b.z0 > a.z1)) { a.x0 = Math.min(a.x0, b.x0); a.x1 = Math.max(a.x1, b.x1); a.z0 = Math.min(a.z0, b.z0); a.z1 = Math.max(a.z1, b.z1); groups.splice(j, 1); j = k; }
  }
  for (const g of groups) {
    const ch = relight(G.w, g.x0, g.x1, g.z0, g.z1);
    if (ch) markBox(ch.x0, ch.y0, ch.z0, ch.x1, ch.y1, ch.z1);
  }
}
// ток → изменённые ячейки, плюс соседи проводов (у провода меняются «рукава»)
function powerAndSettle(cells) {
  const ch = updatePower(G.w, G.ev);
  return cells.concat(ch);
}
// ток пришёл: нота звучит, фейерверк взлетает, лифт едет
function flushEv() {
  const list = G.ev; G.ev = [];
  for (const [i, id, p] of list) {
    if (G.w.id[i] !== id) continue;
    const [x, y, z] = cellXYZ(i);
    if (id === BID.piston) { if (pistonGo(G.w, x, y, z, p) && G.onFx) G.onFx('piston', x, y, z, p); continue; }
    if (id === BID.bridge) { if (bridgePower(G.w, x, y, z) && G.onFx) G.onFx('bridge', x, y, z); continue; }
    if (id === BID.lift) { if (liftGo(G.w, x, y, z) && G.onFx) G.onFx('lift', x, y, z); } else if (G.onFx) G.onFx(id === BID.note ? 'note' : id === BID.musicbox ? 'music' : 'firework', x, y, z, G.w.meta[i]);
  }
}

// changes: [[x, y, z, id, meta, текст таблички]]. Возвращает запись истории (или null, если ничего не поменялось).
function editCells(changes, opt) {
  const w = G.w, rec = [];
  const touched = [];
  const setRec = (x, y, z, id, meta, text) => {
    const i = idx(x, y, z), was = w.signs.get(i) || '';
    const nt = BL[id].text ? text || '' : '';
    if (w.id[i] === id && w.meta[i] === meta && was === nt) return;
    rec.push([i, w.id[i], w.meta[i], id, meta, was, nt]);
    rawSet(w, x, y, z, id, meta);
    if (nt) w.signs.set(i, nt); else if (was) w.signs.delete(i);
    touched.push(i);
  };
  for (const [x, y, z, id, meta, text] of changes) if (inb(x, y, z)) setRec(x, y, z, id, meta || 0, text);
  // всё, что потеряло опору, падает (по цепочке)
  const q = touched.slice();
  while (q.length) {
    const [x, y, z] = cellXYZ(q.pop());
    for (const d of DIRS) {
      const X = x + d[0], Y = y + d[1], Z = z + d[2];
      if (!inb(X, Y, Z) || !getId(w, X, Y, Z)) continue;
      if (!canStay(w, X, Y, Z)) { setRec(X, Y, Z, 0, 0); q.push(idx(X, Y, Z)); }
      else if (getId(w, X, Y, Z) === BID.piston && pistonOrphan(w, X, Y, Z)) setRec(X, Y, Z, BID.piston, getMeta(w, X, Y, Z) & ~ON);
    }
  }
  if (!rec.length) return null;
  const mech = rec.some((r) => IS_MECH[r[1]] || IS_MECH[r[3]]);
  settle(mech ? powerAndSettle(touched) : touched);
  if (!opt || opt.undo !== false) { G.undo.push(rec); if (G.undo.length > UNDO_MAX) G.undo.shift(); G.redo.length = 0; }
  flushEv();
  bpRefresh();
  if (G.onEdit) G.onEdit(rec);
  return rec;
}
function applyRec(rec, back) {
  const w = G.w, cells = [];
  if (rec.ents) { for (const e of rec.ents) entPut(w, e, back !== rec.add); if (G.onEdit) G.onEdit(null); return; } // жители новой постройки
  if (rec.ent) { // вагонетка или животное: появилось или убрали
    entPut(w, rec.ent, back !== rec.add);
    if (G.onEdit) G.onEdit(null);
    return;
  }
  const list = back ? rec.slice().reverse() : rec;
  for (const [i, oid, om, nid, nm, ot, nt] of list) {
    const [x, y, z] = cellXYZ(i), text = back ? ot : nt;
    if (back) rawSet(w, x, y, z, oid, om); else rawSet(w, x, y, z, nid, nm);
    if (text) w.signs.set(i, text); else w.signs.delete(i);
    cells.push(i);
    for (const d of [[0, 0, 0], ...DIRS]) { const X = x + d[0], Y = y + d[1], Z = z + d[2]; if (inb(X, Y, Z) && pistonOrphan(w, X, Y, Z)) { const h = getId(w, X, Y, Z) === BID.piston_head; rawSet(w, X, Y, Z, h ? 0 : BID.piston, h ? 0 : getMeta(w, X, Y, Z) & ~ON); cells.push(idx(X, Y, Z)); } }
  }
  settle(powerAndSettle(cells));
  G.ev.length = 0; // отмена — без салютов и нот
  bpRefresh();
  if (G.onEdit) G.onEdit(rec);
}
function undo() { const r = G.undo.pop(); if (!r) return false; applyRec(r, true); G.redo.push(r); return true; }
function redo() { const r = G.redo.pop(); if (!r) return false; applyRec(r, false); G.undo.push(r); return true; }

// вагонетка или животное: добавить или убрать (с шагом в истории)
function entPut(w, e, add) {
  if (!add) { if (isCart(e)) trainDrop(w, e); if (isFolk(e)) folkFree(w, e); w.ents = w.ents.filter((q) => q !== e); return; }
  w.ents.push(e); if (isCart(e)) trainJoin(w, e);
}
function entEdit(e, add) {
  entPut(G.w, e, add);
  G.undo.push({ ent: e, add }); if (G.undo.length > UNDO_MAX) G.undo.shift(); G.redo.length = 0;
  if (G.onEdit) G.onEdit(null);
}

// изменение состояния механизма без истории (рычаг, кнопка, дверь). quiet — само переключилось (таймер): мир не сохраняем
function setMeta(cells, quiet) {
  const w = G.w, touched = [];
  for (const [i, m] of cells) if (w.meta[i] !== m) { w.meta[i] = m; touched.push(i); }
  if (!touched.length) return;
  settle(powerAndSettle(touched));
  flushEv();
  if (G.onEdit && !quiet) G.onEdit(null);
}
// таймеры и датчики — раз в кадр
function tickAuto(t, who) {
  const ch = G.w ? autoSources(G.w, t, G.dark, who) : [];
  if (ch.length) setMeta(ch, true);
  return ch.length > 0;
}

// ---------- что можно поставить и куда ----------
const replaceable = (id) => id === 0 || id === BID.water || (id && BL[id].replace);
// направление «к игроку» по горизонтали: грань 0, 1, 4 или 5
function faceToward(x, z, cam) {
  const dx = cam[0] - (x + 0.5), dz = cam[2] - (z + 0.5);
  return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 1) : (dz > 0 ? 4 : 5);
}
// hit — от raycast (или «призрак»: {ghost, x, y, z, meta}); cam — где камера; player — игрок (в прогулке) или null.
// rot — поворот кнопкой ↻ (0…3) для блоков, которые «смотрят» на игрока. Возвращает {changes, cell} или {why}.
// на чём растёт: «трава, земля, песок…» — три первых названия
const onNames = (b) => b.on.slice(0, 3).map((k) => BL[BID[k]].name.toLowerCase()).join(', ') + (b.on.length > 3 ? '…' : '');
function planPlace(hit, id, cam, player, rot) {
  const w = G.w, b = BL[id];
  if (b.item) return { why: b.name + ' — не блок' };
  let x, y, z;
  const toward = (X, Z) => rotFace(faceToward(X, Z, cam), rot || 0);
  // полублок на полублок того же материала — целый блок
  if (!hit.ghost && b.shape === 'slab' && hit.id === id) {
    const top = !!(hit.meta & UP);
    if ((hit.face === 2 && !top) || (hit.face === 3 && top)) return finish([[hit.x, hit.y, hit.z, b.baseId, 0]], [hit.x, hit.y, hit.z]);
  }
  if (hit.ghost) { x = hit.x; y = hit.y; z = hit.z; }
  else if (BL[hit.id].replace && !hit.below) { x = hit.x; y = hit.y; z = hit.z; }
  else { const d = DIRS[hit.face]; x = hit.x + d[0]; y = hit.y + d[1]; z = hit.z + d[2]; }
  // кувшинка и буй — на поверхность воды (касание дна пруда тоже годится)
  if (b.on && b.on[0] === 'water' && !hit.ghost) { let k = 0; while (getId(w, x, y, z) === BID.water && k++ < H) y++; }
  if (!inb(x, y, z)) return { why: 'Здесь край мира' };
  const cur = getId(w, x, y, z);
  if (!hit.ghost && b.shape === 'slab' && cur === id) {
    // в ячейке уже есть такой полублок — достроить вторую половину
    return finish([[x, y, z, b.baseId, 0]], [x, y, z]);
  }
  if (!replaceable(cur) && !(hit.ghost && bpSoilAt(x, y, z))) return { why: 'Здесь уже стоит блок' };
  let meta = 0;
  const below = getId(w, x, y - 1, z), belowM = getMeta(w, x, y - 1, z);
  if (b.vert) {
    if (hit.ghost) meta = hit.meta & UP;
    else if (hit.face === 3 || (hit.face !== 2 && hit.fy > 0.5)) meta = UP;
  }
  if (b.orient) meta |= hit.ghost ? hit.meta & FMASK : toward(x, z);
  if (b.shape === 'pane') meta = hit.ghost ? hit.meta & FMASK : faceToward(x, z, cam);
  if (hit.ghost && (b.sw || id === BID.lever)) meta |= hit.meta & ON;
  if (id === BID.timer || id === BID.logic) meta = setBits2(meta, hit.ghost ? bits2(hit.meta) : G.kind[b.key]);
  if (id === BID.note && hit.ghost) meta = hit.meta & (FMASK | UP);
  const kp = b.keep ? (hit.ghost ? hit.meta & b.keep : keepOf(b) & b.keep) : 0; // канал, цвет, ход — как в заготовке или как в прошлый раз
  if (b.keep) meta |= kp;
  if (id === BID.piston) meta = hit.ghost ? hit.meta & FMASK : pistonFace(x, z, cam, rot || 0, hit.face);
  if (id === BID.bridge && !hit.ghost) { // продолжаем уже начатый мост
    for (const g of HF) { const X = x + DIRS[g][0], Z = z + DIRS[g][2]; if (getId(w, X, y, Z) === id && !(getMeta(w, X, y, Z) & UP)) { meta = getMeta(w, X, y, Z) & FMASK; break; } }
  }
  if (!hit.ghost && (b.shape === 'art' || b.shape === 'photo' || b.shape === 'csofa' || b.shape === 'kit')) tipOnce(b.shape);
  if (b.ride) { const why = rideFits(w, x, y, z, id, meta & FMASK); if (why) return { why }; }
  else { const r = rideNear(w, x, y, z); if (r) return { why: 'Здесь ' + (r === BID.swingboat ? 'качаются' : 'крутится') + ' ' + BL[r].name.toLowerCase() }; }
  if (id === BID.cable) for (let k = 1; k <= 4; k++) if (!replaceable(getId(w, x, y + k, z)) || !inb(x, y + k, z)) return { why: 'Станции нужно пять свободных клеток в высоту' };
  if (b.attach === 'any' || b.attach === 'wall' || b.attach === 'side') {
    const f = hit.ghost ? hit.meta & FMASK : hit.face;
    if (b.attach === 'wall' && f === 3) return { why: b.name + ': на потолок не вешается' };
    if (b.attach === 'side' && (f === 2 || f === 3)) return { why: b.name + ' вешается на стену' };
    const d = DIRS[f], X = x - d[0], Y = y - d[1], Z = z - d[2];
    if (!heldBy(f, getId(w, X, Y, Z), getMeta(w, X, Y, Z))) return { why: f === 2 ? b.name + ' ставится на ровную опору' : b.name + ' крепится к целому блоку' };
    meta = f | (id === BID.lever ? meta & ON : 0) | kp;
    if (b.shape === 'sign' && f === 2) meta = 2 | (hit.ghost ? hit.meta & (UP | PW) : signBits(toward(x, z)));
  } else if (b.attach === 'hang' || b.attach === 'ceil') {
    const above = getId(w, x, y + 1, z), aboveM = getMeta(w, x, y + 1, z);
    let f = hit.ghost ? hit.meta & FMASK : hit.face;
    if (b.attach === 'ceil') f = 3;
    else if (f !== 2 && f !== 3) f = ceilOK(above, aboveM) ? 3 : 2;
    if (f === 3 && !ceilOK(above, aboveM)) return { why: b.name + (b.attach === 'ceil' ? ' вешается к потолку' : ' вешается к потолку или ставится на пол') };
    if (f === 2 && !topOK(below, belowM)) return { why: b.name + ' ставится на пол или вешается к потолку' };
    meta = b.orient ? toward(x, z) : f | (meta & ON);
    if (b.orient && hit.ghost) meta = hit.meta & FMASK;
  } else if (b.attach === 'floor') {
    if (b.shape === 'cross' || b.on) {
      if (!plantOK(b, below, belowM)) return { why: b.on && b.on[0] === 'water' ? b.name + ' плавает на воде' : b.on === 'any' ? b.name + ' ставится на ровную опору' : b.on ? b.name + ': нужна опора — ' + onNames(b) : 'Растения сажают на траву или землю' };
    } else if (!topOK(below, belowM)) return { why: b.name + ' ставится на пол' };
  } else if (b.attach === 'door') {
    if (hit.ghost && hit.meta & UP) { y -= 1; if (!inb(x, y, z) || !replaceable(getId(w, x, y, z))) return { why: 'Сначала нижняя половина двери' }; }
    if (!isSupport(getId(w, x, y - 1, z))) return { why: 'Двери нужен пол' };
    if (!inb(x, y + 1, z) || !replaceable(getId(w, x, y + 1, z))) return { why: 'Двери нужно две свободные ячейки в высоту' };
    const f = hit.ghost ? hit.meta & FMASK : toward(x, z);
    return finish([[x, y, z, id, f], [x, y + 1, z, id, f | UP]], [x, y, z], player);
  } else if (b.attach === 'bed') {
    const f = hit.ghost ? hit.meta & FMASK : toward(x, z), d = DIRS[f ^ 1];
    // призрак изголовья — ставим всю кровать от изножья
    if (hit.ghost && hit.meta & UP) { x -= d[0]; z -= d[2]; if (!inb(x, y, z) || !replaceable(getId(w, x, y, z))) return { why: 'Здесь уже стоит блок' }; }
    const hx = x + d[0], hz = z + d[2];
    if (!inb(hx, y, hz) || !replaceable(getId(w, hx, y, hz))) return { why: 'Кровати нужно две свободные ячейки в длину' };
    if (!topOK(getId(w, x, y - 1, z), getMeta(w, x, y - 1, z)) || !topOK(getId(w, hx, y - 1, hz), getMeta(w, hx, y - 1, hz))) return { why: 'Кровати нужен пол под обеими половинами' };
    return finish([[x, y, z, id, f], [hx, y, hz, id, f | UP]], [x, y, z], player);
  } else if (id === BID.trapdoor) {
    meta = hit.ghost ? hit.meta & FMASK : toward(x, z);
  }
  return finish([hit.text ? [x, y, z, id, meta, hit.text] : [x, y, z, id, meta]], [x, y, z], player);
}
function finish(ch, cell, player) {
  if (player && blocksPlayer(player, ch)) return { why: 'Мешаете вы сами — отойдите' };
  return { changes: ch, cell };
}
function blocksPlayer(p, ch) {
  const a = playerAABB(p);
  for (const [x, y, z, id, meta] of ch) {
    if (T_SOLID[id]) { if (overlap(a, [x, y, z, x + 1, y + 1, z + 1])) return true; continue; }
    if (!BL[id].coll) continue;
    for (const c of collShape(G.w, x, y, z, id, meta)) if (overlap(a, [x + c[0] / 16, y + c[1] / 16, z + c[2] / 16, x + c[3] / 16, y + c[4] / 16, z + c[5] / 16])) return true;
  }
  return false;
}
function planBreak(hit) {
  if (BL[hit.id].unbreak) return { why: 'Это основание мира — его не сломать' };
  const ch = [[hit.x, hit.y, hit.z, 0, 0]];
  if (hit.id === BID.piston && hit.meta & ON) { const d = DIRS[PIS_F(hit.meta)]; if (getId(G.w, hit.x + d[0], hit.y + d[1], hit.z + d[2]) === BID.piston_head) ch.push([hit.x + d[0], hit.y + d[1], hit.z + d[2], 0, 0]); }
  if (hit.id === BID.piston_head) { const d = DIRS[PIS_F(hit.meta)]; if (getId(G.w, hit.x - d[0], hit.y - d[1], hit.z - d[2]) === BID.piston) ch.push([hit.x - d[0], hit.y - d[1], hit.z - d[2], 0, 0]); }
  if (hit.id === BID.door) { const dy = hit.meta & UP ? -1 : 1; ch.push([hit.x, hit.y + dy, hit.z, 0, 0]); }
  if (BL[hit.id].attach === 'bed') { const d = bedHead(hit.meta), s = hit.meta & UP ? -1 : 1; ch.push([hit.x + d[0] * s, hit.y, hit.z + d[2] * s, 0, 0]); }
  return { changes: ch };
}
// нажать на механизм или мебель. Возвращает имя звука или null
function useBlock(hit) {
  const w = G.w, i = idx(hit.x, hit.y, hit.z), id = w.id[i], m = w.meta[i], b = BL[id];
  const open = (k) => { if (G.onUse) G.onUse(k, hit.x, hit.y, hit.z); };
  if (id === BID.lever) { setMeta([[i, m ^ ON]]); return 'lever'; }
  if (id === BID.button || id === BID.plate) {
    if (id === BID.button && liftCall(w, hit.x, hit.y, hit.z) && G.onFx) G.onFx('lift', hit.x, hit.y, hit.z); // кнопка у шахты вызывает лифт
    pressFor(i, 1200);
    return 'button';
  }
  if (id === BID.door) {
    const j = m & UP ? i - W * D : i + W * D;
    const nm = m ^ ON;
    setMeta([[i, nm], [j, (w.meta[j] & ~ON) | (nm & ON)]]);
    return nm & ON ? 'door_open' : 'door_close';
  }
  if (id === BID.motion) { (w.seen || (w.seen = new Map())).set(i, now() + 3000); return 'button'; }
  if (id === BID.doorbell) { pressFor(i, 1200); if (G.onFx) G.onFx('bell', hit.x, hit.y, hit.z); return 'none'; }
  if (id === BID.piston) { if (m & PW) { open('pwheld'); return 'button'; } const r = pistonGo(w, hit.x, hit.y, hit.z, !(m & ON)); if (r) return 'piston'; open('pistonno'); return 'button'; }
  if (id === BID.bridge) { const r = bridgeGo(w, hit.x, hit.y, hit.z, !(m & UP)); if (r) return 'bridge'; if (bridgeWhy) open('bridgeno'); return 'button'; }
  if (id === BID.escalator) { const k = (var2(m) + 1) % 3; setMeta(escFlight(w, hit.x, hit.y, hit.z).map((j) => [j, setVar2(w.meta[j], k)])); open('escalator'); return 'switch'; }
  if (USE7.has(id)) { open(b.key); return 'none'; }
  if (b.ride) { open('ride'); return 'none'; }
  if (id === BID.colorlamp) { setMeta([[i, m ^ ON]]); open('colorlamp'); return 'switch'; }
  if (id === BID.trapdoor) { setMeta([[i, m ^ ON]]); return m & ON ? 'door_close' : 'door_open'; }
  if (id === BID.sgate) { setMeta(sgateGroup(w, i).map((j) => [j, m & ON ? w.meta[j] & ~ON : w.meta[j] | ON])); return 'gate'; }
  if (isGate(id)) { setMetaPlain(i, m ^ ON); return m & ON ? 'door_close' : 'door_open'; }
  if (id === BID.lift) { if (liftGo(w, hit.x, hit.y, hit.z)) { if (G.onEdit) G.onEdit(null); return 'lift'; } open('nolift'); return 'button'; }
  if (id === BID.note) { if (G.onFx) G.onFx('note', hit.x, hit.y, hit.z, m); open('note'); return 'none'; }
  if (id === BID.firework) { if (G.onFx) G.onFx('firework', hit.x, hit.y, hit.z, m); return 'button'; }
  if (id === BID.timer || id === BID.logic) { open(b.key); return 'button'; }
  if (id === BID.sign || id === BID.piano || id === BID.musicbox) { open(b.key); return 'none'; }
  if (b.sw === 'open') { setMetaPlain(i, m ^ ON); return m & ON ? 'door_close' : 'door_open'; }
  if (b.sw) { setMeta([[i, m ^ ON]]); return 'switch'; }
  if (SEAT[b.key]) { open('sit'); return 'none'; }
  if (b.attach === 'bed') { open('sleep'); return 'none'; }
  return null;
}
// калитка — не механизм: свет и ток не меняются, только перерисовать
function setMetaPlain(i, m) {
  G.w.meta[i] = m;
  const [x, y, z] = cellXYZ(i);
  markBox(x, y, z, x, y, z);
  if (G.onEdit) G.onEdit(null);
}
// Что срабатывает от касания. У плиты, шкафа, камина — только передняя грань (на остальные можно ставить блоки),
// у нотного блока — верх. Стул и кровать — только в прогулке (walk): в макете они не мешают строить.
const USABLE = new Set(['lever', 'button', 'plate', 'door', 'trapdoor', 'sgate', 'lift', 'firework', 'timer', 'logic', 'sign', 'piano', 'musicbox',
  'motion', 'doorbell', 'piston', 'bridge', 'escalator', 'radio_tx', 'radio_rx', 'codelock', 'colorlamp', 'clockboard', 'cable', 'photoframe'].map((k) => BID[k]));
const USE7 = new Set(['radio_tx', 'radio_rx', 'codelock', 'clockboard', 'cable', 'photoframe'].map((k) => BID[k])); // открывают своё окно или панель
function usable(id, hit, walk) {
  const b = BL[id];
  if (USABLE.has(id) || isGate(id)) return true;
  if (id === BID.note) return !hit || hit.face === 2;
  if (b.sw) return !hit || b.shape !== 'cube' || hit.face === (hit.meta & FMASK);
  return !!walk && (!!SEAT[b.key] || b.attach === 'bed');
}
// вид таймера или логики, нота нотного блока — без шага в истории
function setKind(x, y, z, k) {
  const i = idx(x, y, z), id = G.w.id[i];
  if (id !== BID.timer && id !== BID.logic) return;
  G.kind[BL[id].key] = k;
  setMeta([[i, setBits2(G.w.meta[i], k)]]);
}
const noteOf = (m) => Math.min(14, (m & FMASK) + (m & UP ? 8 : 0));
function setNote(x, y, z, n) {
  const i = idx(x, y, z); if (G.w.id[i] !== BID.note) return;
  n = clamp(n, 0, 14);
  setMetaPlain(i, (G.w.meta[i] & ~(FMASK | UP)) | (n & 7) | (n > 7 ? UP : 0));
}
// текст таблички (до 60 знаков)
function setSign(x, y, z, text) {
  const i = idx(x, y, z), id = G.w.id[i], n = BL[id].text; if (!n) return null;
  return editCells([[x, y, z, id, G.w.meta[i], String(text || '').slice(0, n)]]);
}
const T_PRESS = new Uint8Array(NBLOCKS); // нажимаются и сами отпускаются
for (const k of ['button', 'plate', 'doorbell', 'codelock']) T_PRESS[BID[k]] = 1;
// кнопка, плита, звонок, замок: нажать и отпустить через ms
function pressFor(i, ms, t) {
  const w = G.w;
  G.timers.set(i, (t === undefined ? now() : t) + ms);
  if (!(w.meta[i] & ON)) setMeta([[i, w.meta[i] | ON]]);
}
// раз в кадр: отпустить кнопки и плиты, у которых вышло время
function tickTimers(t) {
  const w = G.w, rel = [];
  for (const [i, until] of G.timers) {
    if (t < until) continue;
    G.timers.delete(i);
    if (T_PRESS[w.id[i]] && w.meta[i] & ON) rel.push([i, w.meta[i] & ~ON]);
  }
  if (rel.length) { setMeta(rel); return true; }
  return false;
}

// ---------- заготовка ----------
// G.bp = {id, rot, o: [x, y, z] — угол, cells — повернутые ячейки, layer, all — показывать все слои, placed — поставлена,
//         built — по подсказке уже поставлен хоть один блок (после этого заготовку не двигают),
//         mir — отражена слева направо,
//         sub — замена материалов {номер в заготовке: свой блок}, alt — чем эта ячейка уже бывала (построенное прежним материалом — готово)}
function bpStart(id) {
  const def = bpGet(id);
  G.bp = { id, items: def.items, rot: 0, mir: false, o: null, cells: def.cells, size: def.size, layer: 0, all: false, placed: false, built: false, sub: {}, alt: {} };
  bpRefresh();
}
// ---------- свои материалы ----------
// блок ячейки с учётом замены
function bpEff(id) { const b = G.bp; return b && b.sub[id] !== undefined ? b.sub[id] : id; }
// строка списка «Материалы»: ступеньки и полублоки — вместе со своим материалом
function bpMatKey(id) { const b = BL[id]; return (b.shape === 'stairs' || b.shape === 'slab') && b.baseId ? b.baseId : id; }
// что можно поставить вместо: та же форма и то же крепление; механизмы (ток, двери, лампы) не меняются
function bpSubOK(b) { return b && b.id > 0 && !b.hidden && b.cat && !b.mech; }
function bpCands(key, ids) {
  const k = BL[key];
  if (!bpSubOK(k)) return [];
  const forms = ids.filter((id) => id !== key).map((id) => BL[id].shape);
  if (k.shape === 'cube') {
    // куб: любой куб; если в заготовке из материала только ступеньки или полублоки — только те, у кого они есть
    const onlyForms = !ids.includes(key);
    return BL.filter((b) => bpSubOK(b) && b.shape === 'cube' && (!onlyForms || forms.every((f) => bpForm(b.id, f) !== null)));
  }
  return BL.filter((b) => bpSubOK(b) && b.shape === k.shape && (b.attach || '') === (k.attach || '') && !!b.faced === !!k.faced && (b.on || '') === (k.on || ''));
}
// ступенька или полублок из материала id (null — такой нет)
function bpForm(id, shape) {
  const b = BL.find((x) => x.shape === shape && x.baseId === id && !x.hidden);
  return b ? b.id : null;
}
// материалы заготовки: [{key, ids, all, left, col}] — сначала самые частые
function bpMats(full) {
  const b = G.bp; if (!b) return [];
  const m = new Map();
  for (const c of b.cells) {
    const key = bpMatKey(c[3]);
    let r = m.get(key);
    if (!r) m.set(key, (r = { key, ids: [], all: 0, left: 0 }));
    if (!r.ids.includes(c[3])) r.ids.push(c[3]);
    r.all++;
    if (b.o && !bpCellDone(c)) r.left++;
  }
  const list = [...m.values()].sort((p, q) => q.all - p.all || p.key - q.key);
  list.forEach((r, i) => { r.col = i % MAT_COLS.length; r.now = bpEff(r.key); if (full) r.can = bpCands(r.key, r.ids).length > 1; });
  return list;
}
// цвета подсветки «по материалам» (без красного — им показано «нельзя»)
const MAT_COLS = ['#3D8BFF', '#FFC21A', '#36C46A', '#E85BD8', '#22D3E6', '#FF8A1F', '#8E6CFF', '#B6E61E', '#FF6FA3', '#14A894', '#F2F2F2', '#A0703C'];
function bpColOf() {
  const out = new Map();
  for (const r of bpMats()) for (const id of r.ids) out.set(id, r.col);
  return out;
}
// заменить материал key на свой блок to (to === key — вернуть как было). Уже построенное остаётся.
function bpSub(key, to) {
  const b = G.bp; if (!b) return;
  const ids = [...new Set(b.cells.map((c) => c[3]).filter((id) => bpMatKey(id) === key))];
  for (const id of ids) {
    let nt = to;
    if (id !== key) nt = to === key ? id : (bpForm(to, BL[id].shape) ?? id); // ступеньки и полублоки — того же материала, если есть
    const was = bpEff(id);
    if (was !== id) { (b.alt[id] = b.alt[id] || []); if (!b.alt[id].includes(was)) b.alt[id].push(was); }
    if (nt === id) delete b.sub[id]; else b.sub[id] = nt;
  }
  bpRefresh();
}
function bpSetRot(n, mir) {
  const b = G.bp; if (!b) return;
  b.rot = ((n % 4) + 4) % 4;
  if (mir !== undefined) b.mir = !!mir;
  const def = bpGet(b.id), all = def.items && def.items.length ? def.cells.concat(def.items) : def.cells;
  [b.cells, b.items] = bpSplit(bpRotate(b.mir ? bpMirror(all) : all, b.rot));
  b.size = bpSize(b.cells);
  if (b.o) b.o = [clamp(b.o[0], 0, Math.max(0, W - b.size[0])), b.o[1], clamp(b.o[2], 0, Math.max(0, D - b.size[2]))];
  bpRefresh();
}
// поставить угол так, чтобы заготовка стояла серединой на ячейке над (x, y, z)
function bpAt(x, y, z) {
  const b = G.bp; if (!b) return;
  b.up = 0;
  b.o = [clamp(x - Math.floor(b.size[0] / 2), 0, Math.max(0, W - b.size[0])), clamp(y + 1 - (bpGet(b.id).sink || 0), 1, Math.max(1, H - b.size[1])), clamp(z - Math.floor(b.size[2] / 2), 0, Math.max(0, D - b.size[2]))];
  bpRefresh();
}
// сдвинуть на клетку (стрелки): пока не построен ни один блок по подсказке
function bpMovable() { const b = G.bp; return !!(b && b.o && !b.built); }
function bpMove(dx, dy, dz) {
  const b = G.bp; if (!b || !b.o) return false;
  const o = [clamp(b.o[0] + dx, 0, Math.max(0, W - b.size[0])), clamp(b.o[1] + dy, 1, Math.max(1, H - b.size[1])), clamp(b.o[2] + dz, 0, Math.max(0, D - b.size[2]))];
  if (o[0] === b.o[0] && o[1] === b.o[1] && o[2] === b.o[2]) return false;
  b.o = o;
  if (b.placed) b.layer = 0;
  bpRefresh();
  return true;
}
function bpCellDone(c) {
  const b = G.bp, x = b.o[0] + c[0], y = b.o[1] + c[1], z = b.o[2] + c[2];
  if (!inb(x, y, z)) return true; // за краем мира — не требуется
  const have = G.w.id[idx(x, y, z)];
  if (have === c[3] || have === bpEff(c[3])) return true;
  const a = b.alt[c[3]];
  return !!(a && a.includes(have));
}
function bpLayers() { return G.bp ? G.bp.size[1] : 0; }
function bpLeft(layer) {
  const b = G.bp; if (!b || !b.o) return 0;
  let n = 0;
  for (const c of b.cells) if ((layer === undefined || c[1] === layer) && !bpCellDone(c)) n++;
  return n;
}
// можно ли поставить блок заготовки прямо сейчас (есть ли опора у факела, рычага, двери…)
function bpReady(x, y, z, id, meta) {
  if (BL[id].attach === undefined && !BL[id].on) return true; // обычному блоку опора не нужна
  if (!replaceable(G.w.id[idx(x, y, z)])) return true; // занято чужим блоком — покажем красным
  return !planPlace({ ghost: true, x, y, z, meta }, id, [x + 0.5, y + 0.5, z + 0.5], null, 0).why;
}
// пересобрать призрак. Видно: текущий слой и недоделанное ниже (all — ещё и всё выше).
// Активны (их можно коснуться) только блоки, которые уже можно поставить: факел — когда готова стена, к которой он крепится.
// Если в текущем слое и ниже не осталось ни одного активного — переход на следующий слой (если только stay не просит остаться).
function bpRefresh(stay) {
  G.ghost.clear();
  const b = G.bp;
  const col = b ? bpColOf() : null;
  if (b && b.o && b.placed) {
    const readyBelow = (L) => b.cells.some((c) => c[1] <= L && !bpCellDone(c) && inb(b.o[0] + c[0], b.o[1] + c[1], b.o[2] + c[2]) && bpReady(b.o[0] + c[0], b.o[1] + c[1], b.o[2] + c[2], bpEff(c[3]), c[4]));
    let guard = 0;
    if (!stay) while (b.layer < b.size[1] - 1 && !readyBelow(b.layer) && guard++ < 100) b.layer++;
    for (const c of b.cells) {
      if (!b.all && c[1] > b.layer) continue;
      if (bpCellDone(c)) continue;
      const x = b.o[0] + c[0], y = b.o[1] + c[1], z = b.o[2] + c[2];
      if (!inb(x, y, z)) continue;
      const id = bpEff(c[3]);
      const cur = c[1] <= b.layer && bpReady(x, y, z, id, c[4]) ? 1 : 0;
      G.ghost.set(idx(x, y, z), [id, c[4], cur, col.get(c[3]) || 0, c[5]]);
    }
  } else if (b && b.o) {
    for (const c of b.cells) {
      const x = b.o[0] + c[0], y = b.o[1] + c[1], z = b.o[2] + c[2];
      if (inb(x, y, z)) G.ghost.set(idx(x, y, z), [bpEff(c[3]), c[4], 1, col.get(c[3]) || 0, c[5]]);
    }
  }
  if (G.onBp) G.onBp();
}
// Ставим по подсказке блок потолка — висящие под ним фонарь или люстра из заготовки вешаются сразу же:
// потом до них не дотянуться (комната уже закрыта со всех сторон).
function bpWithHanging(changes) {
  const b = G.bp; if (!b || !b.placed) return changes;
  const out = changes.slice();
  for (const [x, y, z, id] of changes) {
    if (!id || y < 1) continue;
    const g = G.ghost.get(idx(x, y - 1, z)) || bpGhostAt(x, y - 1, z);
    if (!g) continue;
    const a = BL[g[0]].attach;
    if ((a === 'ceil' || (a === 'hang' && (g[1] & FMASK) === 3)) && replaceable(G.w.id[idx(x, y - 1, z)])) out.push([x, y - 1, z, g[0], g[1], g[4]]);
  }
  return out;
}
// ячейка заготовки в мировых координатах (даже если её слой ещё не показан)
function bpGhostAt(x, y, z) {
  const b = G.bp; if (!b || !b.o) return null;
  for (const c of b.cells) if (b.o[0] + c[0] === x && b.o[1] + c[1] === y && b.o[2] + c[2] === z) return bpCellDone(c) ? null : [bpEff(c[3]), c[4], 0, 0, c[5]];
  return null;
}
// луч по «призраку» текущего слоя: первая призрачная ячейка ближе настоящего блока
function raycastGhost(o, d, maxT, hitT) {
  if (!G.ghost.size || !G.bp || !G.bp.placed) return null;
  let best = null;
  for (const [i, g] of G.ghost) {
    if (!g[2]) continue;
    const [x, y, z] = cellXYZ(i);
    const soil = !replaceable(G.w.id[i]);
    if (soil && !bpSoilAt(x, y, z)) continue;
    const h = rayBox(o, d, [x, y, z, x + 1, y + 1, z + 1]);
    if (h && h[0] <= maxT && (hitT === undefined || h[0] < hitT + (soil ? 0.01 : 0)) && (!best || h[0] < best.t)) best = { ghost: true, x, y, z, id: g[0], meta: g[1], text: g[4], t: h[0], face: h[1] };
  }
  return best;
}
// Достроить сразу: слой заготовки (и всё недоделанное ниже) или всю. Один шаг в истории.
// Чужие блоки на этих местах заменяются. Сначала — то, что держится само, потом — то, чему нужна опора (в несколько заходов).
// Возвращает, сколько ячеек поставлено (0 — нечего), и rest — сколько осталось без опоры.
function bpBuild(layer) {
  const b = G.bp; if (!b || !b.o || !b.placed) return { n: 0, rest: 0 };
  const w = G.w, L = layer === undefined ? b.size[1] : layer;
  const todo = () => b.cells.filter((c) => c[1] <= L && !bpCellDone(c) && !BL[w.id[idx(b.o[0] + c[0], b.o[1] + c[1], b.o[2] + c[2])]].unbreak);
  const at = (c) => [b.o[0] + c[0], b.o[1] + c[1], b.o[2] + c[2]];
  const all = [], step = (ch) => { const r = ch.length ? editCells(ch, { undo: false }) : null; if (r) for (const q of r) all.push(q); return !!r; };
  const onBp = G.onBp, onEdit = G.onEdit; G.onBp = G.onEdit = null;
  const before = todo().length;
  try {
    const first = [];
    for (const c of todo()) {
      const [x, y, z] = at(c), id = bpEff(c[3]), q = BL[id];
      if (q.attach === undefined && !q.on) first.push([x, y, z, id, c[4]]);
      else if (!replaceable(getId(w, x, y, z))) first.push([x, y, z, 0, 0]);
    }
    if (!bpGet(b.id).clip) for (const q of bpWild()) if (q[1] <= b.o[1] + L) first.push(q); // земля и деревья внутри постройки
    step(first);
    for (let pass = 0; pass < 12; pass++) {
      const ch = [], taken = new Set();
      for (const c of todo()) {
        const [x, y, z] = at(c), r = planPlace({ ghost: true, x, y, z, meta: c[4], text: c[5] }, bpEff(c[3]), [x + 0.5, y + 0.5, z + 0.5], null, 0);
        if (!r.changes || r.changes.some((q) => taken.has(idx(q[0], q[1], q[2])))) continue;
        for (const q of r.changes) { taken.add(idx(q[0], q[1], q[2])); ch.push(q); }
      }
      if (!step(ch)) break;
    }
  } finally { G.onBp = onBp; G.onEdit = onEdit; }
  const rest = todo().length;
  if (all.length) {
    G.undo.push(all); if (G.undo.length > UNDO_MAX) G.undo.shift(); G.redo.length = 0;
    b.built = true;
  }
  bpRefresh();
  if (all.length && G.onEdit) G.onEdit(all);
  return { n: before - rest, rest };
}
