// ===================== Крепления и ток =====================
// Крепление: рычаг и кнопка — к любой грани целого блока; факел — на пол и на стены; провод, плита, цветы — на пол;
// дверь — на пол, две ячейки. Убрали опору — прикреплённое падает (cascade в 45-edit.js).
// Ток («энергия», без затухания):
//   источник включён (рычаг вкл., кнопка нажата, на плите стоят) → под током соседи источника и соседи его опоры;
//   провод под током передаёт ток по всей связной цепочке проводов (в том числе на ступеньку вверх и вниз)
//   и всем своим соседям; под током лампа горит, дверь и люк открываются (когда ток пропал — закрываются).
function supportFace(id, meta) {
  // грань опоры: куда «смотрит» крепление от опоры (FACE). Для пола — +y (2), для потолка — −y (3).
  const a = BL[id].attach;
  if (a === 'floor' || a === 'door' || a === 'bed') return 2;
  if (a === 'ceil') return 3;
  if (a === 'any' || a === 'wall' || a === 'side' || a === 'hang') return meta & FMASK;
  return -1;
}
// растение: на чём растёт (по умолчанию — трава и земля)
function plantOK(b, below, belowMeta) {
  const on = b.on || ['grass', 'dirt'];
  if (on === 'any') return topOK(below, belowMeta);
  return on.some((k) => BID[k] === below);
}
// держится ли крепление с гранью f на соседе (опора: пол — topOK, потолок — ceilOK, стена — целый блок)
function heldBy(f, nid, nmeta) {
  if (f === 2) return topOK(nid, nmeta);
  if (f === 3) return ceilOK(nid, nmeta);
  return isSupport(nid);
}
// вторая половина кровати: изголовье — дальше от игрока (против направления лица)
const bedHead = (meta) => DIRS[(meta & FMASK) ^ 1];
function canStay(w, x, y, z) {
  const id = getId(w, x, y, z);
  if (!id) return true;
  const b = BL[id], meta = getMeta(w, x, y, z);
  if (b.attach === 'door') {
    if (meta & UP) return getId(w, x, y - 1, z) === id && !(getMeta(w, x, y - 1, z) & UP);
    return isSupport(getId(w, x, y - 1, z)) && getId(w, x, y + 1, z) === id && !!(getMeta(w, x, y + 1, z) & UP);
  }
  if (b.attach === 'bed') {
    const d = bedHead(meta), s = meta & UP ? -1 : 1;
    const X = x + d[0] * s, Z = z + d[2] * s;
    const other = getId(w, X, y, Z) === id && ((getMeta(w, X, y, Z) & UP) !== (meta & UP)) && ((getMeta(w, X, y, Z) & FMASK) === (meta & FMASK));
    return other && topOK(getId(w, x, y - 1, z), getMeta(w, x, y - 1, z));
  }
  if (b.attach === 'floor' && (b.shape === 'cross' || b.on)) return plantOK(b, getId(w, x, y - 1, z), getMeta(w, x, y - 1, z));
  const f = supportFace(id, meta);
  if (f < 0) return true;
  const d = DIRS[f];
  return heldBy(f, getId(w, x - d[0], y - d[1], z - d[2]), getMeta(w, x - d[0], y - d[1], z - d[2]));
}

const isConsumer = (id) => id === BID.lamp || id === BID.door || id === BID.trapdoor;
const isGate = (id) => !!id && BL[id].shape === 'gate';
// Пересчёт тока во всём мире. Возвращает ячейки, у которых поменялось meta (для перерисовки и света).
function updatePower(w) {
  const id = w.id, meta = w.meta;
  const powered = new Set();
  const wires = new Set();
  const visit = [];
  const touch = (x, y, z) => {
    if (!inb(x, y, z)) return;
    const i = idx(x, y, z), b = id[i];
    if (b === BID.wire) { if (!wires.has(i)) { wires.add(i); visit.push(i); } }
    else if (isConsumer(b)) powered.add(i);
  };
  const around = (x, y, z) => { for (const d of DIRS) touch(x + d[0], y + d[1], z + d[2]); };
  for (const i of w.mech) {
    const b = id[i];
    if (!(BL[b].mech === 'src' && (meta[i] & ON))) continue;
    const x = i % W, z = Math.floor(i / W) % D, y = Math.floor(i / (W * D));
    around(x, y, z);
    const f = supportFace(b, meta[i]), d = DIRS[f];
    around(x - d[0], y - d[1], z - d[2]);
  }
  while (visit.length) {
    const i = visit.pop();
    const x = i % W, z = Math.floor(i / W) % D, y = Math.floor(i / (W * D));
    around(x, y, z);
    // ступенька: провод рядом на клетку выше или ниже
    for (const f of [0, 1, 4, 5]) for (const dy of [1, -1]) {
      const X = x + DIRS[f][0], Y = y + dy, Z = z + DIRS[f][2];
      if (inb(X, Y, Z) && id[idx(X, Y, Z)] === BID.wire) touch(X, Y, Z);
    }
  }
  // дверь: ток в любой половине — ток всей двери
  for (const i of [...powered]) {
    if (id[i] !== BID.door) continue;
    const j = meta[i] & UP ? i - W * D : i + W * D;
    if (j >= 0 && j < id.length && id[j] === BID.door) powered.add(j);
  }
  const changed = [];
  for (const i of w.mech) {
    const b = id[i], m = meta[i];
    let nm = m;
    if (b === BID.wire) nm = wires.has(i) ? m | ON : m & ~ON;
    else if (b === BID.lamp) nm = powered.has(i) ? m | ON : m & ~ON;
    else if (b === BID.door || b === BID.trapdoor) {
      const p = powered.has(i), was = !!(m & PW);
      if (p !== was) nm = p ? m | PW | ON : (m & ~PW) & ~ON;
    }
    if (nm !== m) { meta[i] = nm; changed.push(i); }
  }
  return changed;
}
