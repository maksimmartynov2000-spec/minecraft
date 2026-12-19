// ===================== Правка мира: поставить, сломать, нажать, отменить =====================
// Все изменения идут через editCells: он ставит блоки, роняет то, что потеряло опору, пересчитывает ток и свет,
// помечает куски для перерисовки (G.dirty) и пишет шаг в историю для «Отменить».
const G = {
  w: null,
  dirty: new Set(),       // номера кусков, которые надо перерисовать
  undo: [], redo: [],
  timers: new Map(),      // кнопки и плиты: ячейка → время, когда отпустить
  bp: null,               // активная заготовка
  ghost: new Map(),       // ячейки «призрака» текущего слоя: ячейка → [id, meta]
  onEdit: null,           // после любой правки (сохранение, звук)
  onBp: null,             // изменилась заготовка (панель, призрак)
};
const UNDO_MAX = 300;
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
    markBox(x, y, z, x, y, z);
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
  const ch = updatePower(G.w);
  return cells.concat(ch);
}

// changes: [[x, y, z, id, meta]]. Возвращает запись истории (или null, если ничего не поменялось).
function editCells(changes, opt) {
  const w = G.w, rec = [];
  const touched = [];
  const setRec = (x, y, z, id, meta) => {
    const i = idx(x, y, z);
    if (w.id[i] === id && w.meta[i] === meta) return;
    rec.push([i, w.id[i], w.meta[i], id, meta]);
    rawSet(w, x, y, z, id, meta);
    touched.push(i);
  };
  for (const [x, y, z, id, meta] of changes) if (inb(x, y, z)) setRec(x, y, z, id, meta || 0);
  // всё, что потеряло опору, падает (по цепочке)
  const q = touched.slice();
  while (q.length) {
    const [x, y, z] = cellXYZ(q.pop());
    for (const d of DIRS) {
      const X = x + d[0], Y = y + d[1], Z = z + d[2];
      if (!inb(X, Y, Z) || !getId(w, X, Y, Z)) continue;
      if (!canStay(w, X, Y, Z)) { setRec(X, Y, Z, 0, 0); q.push(idx(X, Y, Z)); }
    }
  }
  if (!rec.length) return null;
  const mech = rec.some((r) => IS_MECH[r[1]] || IS_MECH[r[3]]);
  settle(mech ? powerAndSettle(touched) : touched);
  if (!opt || opt.undo !== false) { G.undo.push(rec); if (G.undo.length > UNDO_MAX) G.undo.shift(); G.redo.length = 0; }
  bpRefresh();
  if (G.onEdit) G.onEdit(rec);
  return rec;
}
function applyRec(rec, back) {
  const w = G.w, cells = [];
  const list = back ? rec.slice().reverse() : rec;
  for (const [i, oid, om, nid, nm] of list) {
    const [x, y, z] = cellXYZ(i);
    if (back) rawSet(w, x, y, z, oid, om); else rawSet(w, x, y, z, nid, nm);
    cells.push(i);
  }
  settle(powerAndSettle(cells));
  bpRefresh();
  if (G.onEdit) G.onEdit(rec);
}
function undo() { const r = G.undo.pop(); if (!r) return false; applyRec(r, true); G.redo.push(r); return true; }
function redo() { const r = G.redo.pop(); if (!r) return false; applyRec(r, false); G.undo.push(r); return true; }

// изменение состояния механизма без истории (рычаг, кнопка, дверь)
function setMeta(cells) {
  const w = G.w, touched = [];
  for (const [i, m] of cells) if (w.meta[i] !== m) { w.meta[i] = m; touched.push(i); }
  if (!touched.length) return;
  settle(powerAndSettle(touched));
  if (G.onEdit) G.onEdit(null);
}

// ---------- что можно поставить и куда ----------
const replaceable = (id) => id === 0 || id === BID.water || (id && BL[id].replace);
// направление «к игроку» по горизонтали: грань 0, 1, 4 или 5
function faceToward(x, z, cam) {
  const dx = cam[0] - (x + 0.5), dz = cam[2] - (z + 0.5);
  return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 0 : 1) : (dz > 0 ? 4 : 5);
}
// hit — от raycast (или «призрак»: {ghost, x, y, z, meta}); cam — где камера; player — игрок (в прогулке) или null.
// Возвращает {changes} или {why}.
function planPlace(hit, id, cam, player) {
  const w = G.w, b = BL[id];
  let x, y, z;
  if (hit.ghost) { x = hit.x; y = hit.y; z = hit.z; }
  else if (BL[hit.id].replace && !hit.below) { x = hit.x; y = hit.y; z = hit.z; }
  else { const d = DIRS[hit.face]; x = hit.x + d[0]; y = hit.y + d[1]; z = hit.z + d[2]; }
  if (!inb(x, y, z)) return { why: 'Здесь край мира' };
  if (!replaceable(getId(w, x, y, z))) return { why: 'Здесь уже стоит блок' };
  let meta = 0;
  const below = getId(w, x, y - 1, z);
  if (b.attach === 'any' || b.attach === 'wall') {
    let f = hit.ghost ? hit.meta & FMASK : hit.face;
    if (b.attach === 'wall' && f === 3) return { why: 'Факел не вешается на потолок' };
    const d = DIRS[f];
    if (!isSupport(getId(w, x - d[0], y - d[1], z - d[2]))) return { why: b.name + ' крепится к целому блоку' };
    meta = f;
  } else if (b.attach === 'floor') {
    if (b.shape === 'cross') { if (below !== BID.grass && below !== BID.dirt) return { why: 'Растения сажают на траву или землю' }; }
    else if (!isSupport(below)) return { why: b.name + ' кладётся на пол' };
  } else if (b.attach === 'door') {
    if (hit.ghost && hit.meta & UP) { y -= 1; if (!inb(x, y, z) || !replaceable(getId(w, x, y, z))) return { why: 'Сначала нижняя половина двери' }; }
    if (!isSupport(getId(w, x, y - 1, z))) return { why: 'Двери нужен пол' };
    if (!inb(x, y + 1, z) || !replaceable(getId(w, x, y + 1, z))) return { why: 'Двери нужно две свободные ячейки в высоту' };
    const f = hit.ghost ? hit.meta & FMASK : faceToward(x, z, cam);
    const ch = [[x, y, z, id, f], [x, y + 1, z, id, f | UP]];
    if (player && blocksPlayer(player, ch)) return { why: 'Мешаете вы сами — отойдите' };
    return { changes: ch, cell: [x, y, z] };
  } else if (id === BID.trapdoor) {
    meta = hit.ghost ? hit.meta & FMASK : faceToward(x, z, cam);
  }
  const ch = [[x, y, z, id, meta]];
  if (player && blocksPlayer(player, ch)) return { why: 'Мешаете вы сами — отойдите' };
  return { changes: ch, cell: [x, y, z] };
}
function blocksPlayer(p, ch) {
  const a = playerAABB(p);
  for (const [x, y, z, id] of ch) {
    if (!T_SOLID[id]) continue;
    if (overlap(a, [x, y, z, x + 1, y + 1, z + 1])) return true;
  }
  return false;
}
function planBreak(hit) {
  if (BL[hit.id].unbreak) return { why: 'Это основание мира — его не сломать' };
  const ch = [[hit.x, hit.y, hit.z, 0, 0]];
  if (hit.id === BID.door) { const dy = hit.meta & UP ? -1 : 1; ch.push([hit.x, hit.y + dy, hit.z, 0, 0]); }
  return { changes: ch };
}
// нажать на механизм: рычаг, кнопку, плиту, дверь, люк. Возвращает имя звука или null
function useBlock(hit) {
  const w = G.w, i = idx(hit.x, hit.y, hit.z), id = w.id[i], m = w.meta[i];
  if (id === BID.lever) { setMeta([[i, m ^ ON]]); return 'lever'; }
  if (id === BID.button || id === BID.plate) { pressFor(i, 1200); return 'button'; }
  if (id === BID.door) {
    const j = m & UP ? i - W * D : i + W * D;
    const nm = m ^ ON;
    setMeta([[i, nm], [j, (w.meta[j] & ~ON) | (nm & ON)]]);
    return nm & ON ? 'door_open' : 'door_close';
  }
  if (id === BID.trapdoor) { setMeta([[i, m ^ ON]]); return m & ON ? 'door_close' : 'door_open'; }
  return null;
}
const usable = (id) => id === BID.lever || id === BID.button || id === BID.plate || id === BID.door || id === BID.trapdoor;
// кнопка и плита: нажать и отпустить через ms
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
    if ((w.id[i] === BID.button || w.id[i] === BID.plate) && w.meta[i] & ON) rel.push([i, w.meta[i] & ~ON]);
  }
  if (rel.length) { setMeta(rel); return true; }
  return false;
}

// ---------- заготовка ----------
// G.bp = {id, rot, o: [x, y, z] — угол, cells — повернутые ячейки, layer, all — показывать все слои, placed — поставлена}
function bpStart(id) {
  const def = BP[id];
  G.bp = { id, rot: 0, o: null, cells: def.cells, size: def.size, layer: 0, all: false, placed: false };
  bpRefresh();
}
function bpSetRot(n) {
  const b = G.bp; if (!b) return;
  b.rot = ((n % 4) + 4) % 4;
  b.cells = bpRotate(BP[b.id].cells, b.rot);
  b.size = bpSize(b.cells);
  bpRefresh();
}
// поставить угол так, чтобы заготовка стояла серединой на ячейке над (x, y, z)
function bpAt(x, y, z) {
  const b = G.bp; if (!b) return;
  b.o = [clamp(x - Math.floor(b.size[0] / 2), 0, Math.max(0, W - b.size[0])), clamp(y + 1, 1, Math.max(1, H - b.size[1])), clamp(z - Math.floor(b.size[2] / 2), 0, Math.max(0, D - b.size[2]))];
  bpRefresh();
}
function bpMove(dx, dy, dz) {
  const b = G.bp; if (!b || !b.o) return;
  b.o = [clamp(b.o[0] + dx, 0, Math.max(0, W - b.size[0])), clamp(b.o[1] + dy, 1, Math.max(1, H - b.size[1])), clamp(b.o[2] + dz, 0, Math.max(0, D - b.size[2]))];
  bpRefresh();
}
function bpCellDone(c) {
  const b = G.bp, x = b.o[0] + c[0], y = b.o[1] + c[1], z = b.o[2] + c[2];
  if (!inb(x, y, z)) return true; // за краем мира — не требуется
  return G.w.id[idx(x, y, z)] === c[3];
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
  if (!replaceable(G.w.id[idx(x, y, z)])) return true; // занято чужим блоком — покажем красным
  return !planPlace({ ghost: true, x, y, z, meta }, id, [x + 0.5, y + 0.5, z + 0.5], null).why;
}
// пересобрать призрак. Видно: текущий слой и недоделанное ниже (all — ещё и всё выше).
// Активны (их можно коснуться) только блоки, которые уже можно поставить: факел — когда готова стена, к которой он крепится.
// Если в текущем слое и ниже не осталось ни одного активного — переход на следующий слой (если только stay не просит остаться).
function bpRefresh(stay) {
  G.ghost.clear();
  const b = G.bp;
  if (b && b.o && b.placed) {
    const readyBelow = (L) => b.cells.some((c) => c[1] <= L && !bpCellDone(c) && inb(b.o[0] + c[0], b.o[1] + c[1], b.o[2] + c[2]) && bpReady(b.o[0] + c[0], b.o[1] + c[1], b.o[2] + c[2], c[3], c[4]));
    let guard = 0;
    if (!stay) while (b.layer < b.size[1] - 1 && !readyBelow(b.layer) && guard++ < 100) b.layer++;
    for (const c of b.cells) {
      if (!b.all && c[1] > b.layer) continue;
      if (bpCellDone(c)) continue;
      const x = b.o[0] + c[0], y = b.o[1] + c[1], z = b.o[2] + c[2];
      if (!inb(x, y, z)) continue;
      const cur = c[1] <= b.layer && bpReady(x, y, z, c[3], c[4]) ? 1 : 0;
      G.ghost.set(idx(x, y, z), [c[3], c[4], cur]);
    }
  } else if (b && b.o) {
    for (const c of b.cells) {
      const x = b.o[0] + c[0], y = b.o[1] + c[1], z = b.o[2] + c[2];
      if (inb(x, y, z)) G.ghost.set(idx(x, y, z), [c[3], c[4], 1]);
    }
  }
  if (G.onBp) G.onBp();
}
// луч по «призраку» текущего слоя: первая призрачная ячейка ближе настоящего блока
function raycastGhost(o, d, maxT, hitT) {
  if (!G.ghost.size || !G.bp || !G.bp.placed) return null;
  let best = null;
  for (const [i, g] of G.ghost) {
    if (!g[2]) continue;
    const [x, y, z] = cellXYZ(i);
    if (!replaceable(G.w.id[i])) continue;
    const h = rayBox(o, d, [x, y, z, x + 1, y + 1, z + 1]);
    if (h && h[0] <= maxT && (hitT === undefined || h[0] < hitT) && (!best || h[0] < best.t)) best = { ghost: true, x, y, z, id: g[0], meta: g[1], t: h[0], face: h[1] };
  }
  return best;
}
