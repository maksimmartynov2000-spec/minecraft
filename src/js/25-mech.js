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

// кому нужен ток: лампа, двери, ворота, лифт, ноты, фейерверк, остановка, всё с выключателем (кроме шкафа и сундука)
const T_CONS = new Uint8Array(NBLOCKS);
for (const k of ['lamp', 'door', 'trapdoor', 'note', 'lift', 'sgate', 'firework', 'rail_station', 'musicbox']) T_CONS[BID[k]] = 1;
BL.forEach((b) => { if (b.sw && b.sw !== 'open') T_CONS[b.id] = 1; });
const isConsumer = (id) => T_CONS[id] === 1;
const isGate = (id) => !!id && BL[id].shape === 'gate';
const HF = [0, 1, 4, 5]; // горизонтальные грани
// Ворота открываются все разом: связные ячейки, которые смотрят в одну сторону.
function sgateGroup(w, i) {
  const ax = (m) => ((m & FMASK) < 2 ? 0 : 1), a = ax(w.meta[i]), out = new Set([i]), q = [i];
  while (q.length && out.size < 400) {
    const k = q.pop(), x = k % W, z = Math.floor(k / W) % D, y = Math.floor(k / (W * D));
    for (const d of DIRS) {
      const X = x + d[0], Y = y + d[1], Z = z + d[2];
      if (!inb(X, Y, Z)) continue;
      const j = idx(X, Y, Z);
      if (w.id[j] === BID.sgate && ax(w.meta[j]) === a && !out.has(j)) { out.add(j); q.push(j); }
    }
  }
  return [...out];
}
// Логический блок: грань f (к игроку) — вход, f ^ 1 (по стрелке) — выход, бока — тоже входы.
// inp — с каких сторон пришёл ток. И — ток со всех подведённых сторон (и их не меньше двух), ИЛИ — хоть с одной, НЕ — ни с одной.
function logicOut(w, i, inp) {
  const m = w.meta[i], out = (m & FMASK) ^ 1, kind = bits2(m);
  inp &= ~(1 << out);
  if (kind === 2) return !inp;
  if (kind !== 0) return !!inp;
  const x = i % W, z = Math.floor(i / W) % D, y = Math.floor(i / (W * D));
  let conn = inp;
  for (const f of HF) {
    if (f === out) continue;
    const X = x + DIRS[f][0], Z = z + DIRS[f][2], b = getId(w, X, y, Z);
    if (b === BID.wire || BL[b].mech === 'src' || (b === BID.logic && (getMeta(w, X, y, Z) & FMASK) === f)) conn |= 1 << f;
  }
  let nc = 0; for (const f of HF) if (conn >> f & 1) nc++;
  return nc >= 2 && (inp & conn) === conn;
}
// Пересчёт тока во всём мире. Возвращает ячейки, у которых поменялось meta (для перерисовки и света).
// ev — сюда складываются события «ток пришёл»: [ячейка, блок] — нота, фейерверк, лифт (45-edit.js, onPulse).
function updatePower(w, ev) {
  const id = w.id, meta = w.meta;
  const logic = new Map(); // логический блок → включён ли его выход
  for (const i of w.mech) if (id[i] === BID.logic) logic.set(i, !!(meta[i] & ON));
  let powered, wires, inp;
  const spreadPower = () => {
    powered = new Set(); wires = new Set(); inp = new Map();
    const visit = [];
    const touch = (x, y, z, f) => {
      if (!inb(x, y, z)) return;
      const i = idx(x, y, z), b = id[i];
      if (b === BID.wire) { if (!wires.has(i)) { wires.add(i); visit.push(i); } }
      else if (b === BID.logic) { if (f >= 0) inp.set(i, (inp.get(i) || 0) | 1 << (f ^ 1)); }
      else if (T_CONS[b]) powered.add(i);
    };
    const around = (x, y, z) => { for (let f = 0; f < 6; f++) { const d = DIRS[f]; touch(x + d[0], y + d[1], z + d[2], f); } };
    for (const i of w.mech) {
      const b = id[i];
      if (!(meta[i] & ON) && !logic.get(i)) continue;
      const x = i % W, z = Math.floor(i / W) % D, y = Math.floor(i / (W * D));
      if (b === BID.logic) { if (logic.get(i)) { const f = (meta[i] & FMASK) ^ 1, d = DIRS[f]; touch(x + d[0], y + d[1], z + d[2], f); } continue; }
      if (BL[b].mech !== 'src') continue;
      around(x, y, z);
      if (b === BID.timer || b === BID.nightsensor) continue; // стоят на полу сами по себе: сквозь пол ток не идёт
      const f = supportFace(b, meta[i]), d = DIRS[f];
      around(x - d[0], y - d[1], z - d[2]);
    }
    while (visit.length) {
      const i = visit.pop();
      const x = i % W, z = Math.floor(i / W) % D, y = Math.floor(i / (W * D));
      around(x, y, z);
      // ступенька: провод рядом на клетку выше или ниже
      for (const f of HF) for (const dy of [1, -1]) {
        const X = x + DIRS[f][0], Y = y + dy, Z = z + DIRS[f][2];
        if (inb(X, Y, Z) && id[idx(X, Y, Z)] === BID.wire) touch(X, Y, Z, -1);
      }
    }
  };
  // логика влияет на ток, а ток — на логику: повторяем, пока не устоится (замкнутое «НЕ» остановится само)
  for (let pass = 0; pass < 24; pass++) {
    spreadPower();
    let ch = false;
    for (const [i, was] of logic) { const v = logicOut(w, i, inp.get(i) || 0); if (v !== was) { logic.set(i, v); ch = true; } }
    if (!ch) break;
  }
  // дверь: ток в любой половине — ток всей двери; ворота — всем связным сразу
  for (const i of [...powered]) {
    if (id[i] === BID.door) {
      const j = meta[i] & UP ? i - W * D : i + W * D;
      if (j >= 0 && j < id.length && id[j] === BID.door) powered.add(j);
    } else if (id[i] === BID.sgate) for (const j of sgateGroup(w, i)) powered.add(j);
  }
  const changed = [];
  for (const i of w.mech) {
    const b = id[i], m = meta[i];
    let nm = m;
    if (b === BID.wire) nm = wires.has(i) ? m | ON : m & ~ON;
    else if (b === BID.logic) nm = logic.get(i) ? m | ON : m & ~ON;
    else if (T_CONS[b]) {
      const p = powered.has(i), was = !!(m & PW), sw = BL[b].sw;
      if (b === BID.lamp || b === BID.rail_station) nm = p ? m | ON : m & ~ON;
      else if (p === was) continue;
      else if (b === BID.door || b === BID.trapdoor || b === BID.sgate) nm = p ? m | PW | ON : (m & ~PW) & ~ON;
      else if (sw) { nm = p ? m | PW : m & ~PW; nm = p === (sw !== 'off') ? nm | ON : nm & ~ON; }
      else { nm = p ? m | PW : m & ~PW; if (p && ev) ev.push([i, b]); }
    }
    if (nm !== m) { meta[i] = nm; changed.push(i); }
  }
  return changed;
}
// Таймеры и датчики ночи: что переключить сейчас. t — время в мс, dark — темно ли на улице. Возвращает [[ячейка, meta]]
function autoSources(w, t, dark) {
  const out = [];
  for (const i of w.mech) {
    const b = w.id[i];
    if (b !== BID.timer && b !== BID.nightsensor) continue;
    const m = w.meta[i], half = TIMER_SEC[bits2(m)] * 500;
    const on = b === BID.timer ? Math.floor(t / half) % 2 === 1 : !!dark;
    if (on !== !!(m & ON)) out.push([i, on ? m | ON : m & ~ON]);
  }
  return out;
}
