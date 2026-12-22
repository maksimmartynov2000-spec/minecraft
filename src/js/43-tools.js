// ===================== Инструменты стройки: область (залить, стены, коробка, выделить), копия, «Мои» заготовки =====================
// Область — два угла: G.area = {mode: 'fill' | 'walls' | 'box' | 'sel', a: [x, y, z] | null, b: [x, y, z] | null, h — высота для первых трёх}.
// Первые три режима заливают вторым касанием; «Выделить» открывает действия: копировать, вырезать, заменить, стереть, в справочник.
// Всё — через editCells одним шагом: отменяется одной кнопкой.
const AREA_MAX = 50000, MINE_MAX = 8000, MINE_N = 60;
const AREA_MODES = [['fill', 'Залить'], ['walls', 'Стены'], ['box', 'Коробка'], ['sel', 'Выделить']];
const AREA_H = { fill: 1, walls: 4, box: 5 };
// коробка области: [x0, y0, z0, x1, y1, z1] (включительно). b — второй угол или то, что под пальцем
function areaBox(ar, b) {
  const a = ar.a, c = b || ar.b || a;
  if (!a) return null;
  const y0 = Math.min(a[1], c[1]);
  let y1 = Math.max(a[1], c[1]);
  if (ar.mode !== 'sel') y1 = Math.max(y1, y0 + (ar.h || 1) - 1);
  return [Math.min(a[0], c[0]), y0, Math.min(a[2], c[2]), Math.max(a[0], c[0]), Math.min(H - 1, y1), Math.max(a[2], c[2])];
}
const areaSize = (q) => [q[3] - q[0] + 1, q[4] - q[1] + 1, q[5] - q[2] + 1];
const areaVol = (q) => { const s = areaSize(q); return s[0] * s[1] * s[2]; };
// ячейки: сплошная заливка, стены (без пола и потолка), пустая коробка (стены, пол и потолок)
function areaCells(q, mode) {
  const out = [];
  for (let y = q[1]; y <= q[4]; y++) for (let z = q[2]; z <= q[5]; z++) for (let x = q[0]; x <= q[3]; x++) {
    const side = x === q[0] || x === q[3] || z === q[2] || z === q[5], cap = y === q[1] || y === q[4];
    if (mode === 'walls' ? side : mode === 'box' ? side || cap : true) out.push([x, y, z]);
  }
  return out;
}
// чем можно заливать: всё, кроме дверей, кроватей, животных и вагонетки
function areaFillOK(id) { const b = BL[id]; return !!b && !b.item && b.attach !== 'door' && b.attach !== 'bed' && b.attach !== 'side' && b.attach !== 'any' && b.attach !== 'wall'; }
// залить область блоком id. cam, rot — куда «смотрят» ступеньки и мебель; player — игрок в прогулке
function areaFill(q, mode, id, cam, rot, player) {
  const w = G.w, b = BL[id];
  if (!areaFillOK(id)) return { why: b.name + ': этим область не залить — нужен обычный блок' };
  if (areaVol(q) > AREA_MAX) return { why: 'Слишком большая область: больше ' + AREA_MAX.toLocaleString('ru') + ' ячеек' };
  let meta = 0;
  if (b.orient) meta = rotFace(faceToward((q[0] + q[3]) >> 1, (q[2] + q[5]) >> 1, cam), rot || 0);
  if (b.shape === 'pane') meta = 5;
  const ch = [];
  for (const [x, y, z] of areaCells(q, mode)) {
    const cur = getId(w, x, y, z);
    if (BL[cur].unbreak) continue;
    let m = meta;
    if (b.shape === 'pane') m = z === q[2] ? 5 : z === q[5] ? 4 : x === q[0] ? 1 : 0;
    if (b.attach) { // цветы, ковры, провода: только туда, где им есть опора
      const r = replaceable(cur) ? planPlace({ ghost: true, x, y, z, meta: b.attach === 'hang' ? 2 : meta }, id, cam, null, 0) : {};
      if (r.changes) ch.push(r.changes[0]);
    } else ch.push([x, y, z, id, m]);
  }
  if (!ch.length) return { why: b.name + ': здесь некуда поставить' };
  if (player && blocksPlayer(player, ch)) return { why: 'Мешаете вы сами — отойдите' };
  return { changes: ch };
}
function areaErase(q) {
  const ch = [];
  for (const [x, y, z] of areaCells(q, 'fill')) { const id = getId(G.w, x, y, z); if (id && !BL[id].unbreak) ch.push([x, y, z, 0, 0]); }
  return ch;
}
// из чего состоит область: [{key, ids, n}] — сначала самые частые (ступеньки и полублоки — вместе со своим материалом)
function areaMats(q) {
  const m = new Map();
  for (const [x, y, z] of areaCells(q, 'fill')) {
    const id = getId(G.w, x, y, z); if (!id || BL[id].unbreak) continue;
    const key = bpMatKey(id); let r = m.get(key);
    if (!r) m.set(key, (r = { key, ids: [], n: 0 }));
    if (!r.ids.includes(id)) r.ids.push(id);
    r.n++;
  }
  return [...m.values()].sort((p, r) => r.n - p.n || p.key - r.key);
}
// заменить материал key (со ступеньками и полублоками) на to
function areaReplace(q, key, to) {
  const ch = [];
  for (const [x, y, z] of areaCells(q, 'fill')) {
    const id = getId(G.w, x, y, z); if (!id || bpMatKey(id) !== key) continue;
    const nt = id === key ? to : bpForm(to, BL[id].shape);
    if (nt !== null && nt !== undefined && nt !== id) ch.push([x, y, z, nt, getMeta(G.w, x, y, z)]);
  }
  return ch;
}
// состояние, которое не нужно в копии: горит, под током, нажато
function restMeta(id, m) {
  const b = BL[id];
  if (id === BID.door || id === BID.trapdoor || id === BID.sgate) return m & ~(ON | PW);
  if (id === BID.wire || id === BID.lamp || id === BID.button || id === BID.plate || id === BID.rail_station || id === BID.nightsensor || id === BID.timer || id === BID.logic) return m & ~ON;
  if (id === BID.motion || id === BID.doorbell || id === BID.codelock || id === BID.radio_tx || id === BID.radio_rx) return m & ~ON;
  if (id === BID.piston) return m & FMASK;
  if (id === BID.bridge) return m & ~PW;
  if (b.sw || id === BID.firework || id === BID.lift) return m & ~PW;
  return m;
}
// область → ячейки заготовки (вместе с текстами табличек)
function areaCopy(q) {
  const w = G.w, out = [];
  for (const [x, y, z] of areaCells(q, 'fill')) {
    const id = getId(w, x, y, z); if (!id || BL[id].unbreak || id === BID.piston_head) continue;
    const text = BL[id].text ? w.signs.get(idx(x, y, z)) : '';
    out.push([x, y, z, id, restMeta(id, getMeta(w, x, y, z)), text]);
  }
  // половинки дверей и кроватей без пары не берём
  const has = new Map(out.map((c) => [idx(c[0], c[1], c[2]), c]));
  const whole = out.filter((c) => {
    const [x, y, z, id, m] = c;
    if (id === BID.door) { const p = has.get(idx(x, y + (m & UP ? -1 : 1), z)); return !!p && p[3] === id; }
    if (BL[id].attach === 'bed') { const d = bedHead(m), s = m & UP ? -1 : 1, p = has.get(idx(x + d[0] * s, y, z + d[2] * s)); return !!p && p[3] === id; }
    return true;
  });
  return whole.length ? normBp(whole) : [];
}
// копия в руке — это заготовка _clip: двигается, поворачивается и отражается, как любая другая
function clipSet(cells, name) { BP._clip = { id: '_clip', name: name || 'Копия', note: '', clip: true, cells, size: bpSize(cells) }; return BP._clip; }

// ---------- «Мои» заготовки ----------
// Живут на устройстве (sht:mybp): [{id, name, v: 2, c, t}], c — ячейки по 6 байт (x, y, z, блок — два байта, meta) в base64,
// t — тексты табличек и мелодии {номер ячейки: текст}. До версии 6 — по 5 байт (блок — один байт), без v.
function minePack(cells) {
  const u = new Uint8Array(cells.length * 6), t = {};
  cells.forEach((c, i) => { u.set([c[0], c[1], c[2], c[3] & 255, c[3] >> 8, c[4]], i * 6); if (c[5]) t[i] = c[5]; });
  return { v: 2, c: b64enc(u), t };
}
function mineUnpack(r) {
  try {
    const u = b64dec(r.c), out = [], two = r.v === 2, n = two ? 6 : 5;
    if (!u.length || u.length % n) return null;
    for (let i = 0; i < u.length; i += n) {
      const id = two ? u[i + 3] | u[i + 4] << 8 : u[i + 3], k = i / n;
      if (!id || !T_GRID[id] || u[i + 1] >= H) continue;
      const c = [u[i], u[i + 1], u[i + 2], id, u[i + n - 1]];
      if (r.t && typeof r.t[k] === 'string' && BL[id].text) c.push(r.t[k].slice(0, BL[id].text));
      out.push(c);
    }
    return out.length ? normBp(out) : null;
  } catch (e) { return null; }
}
let MINE = [];
function mineLoad() {
  const list = store.get('mybp', []);
  MINE = Array.isArray(list) ? list.filter((r) => r && typeof r.id === 'string' && /^my_/.test(r.id)) : [];
  for (const k of Object.keys(BP)) if (/^my_/.test(k)) delete BP[k];
  for (const r of MINE) { const cells = mineUnpack(r); if (cells) BP[r.id] = { id: r.id, sec: 'mine', name: String(r.name || 'Моя постройка'), note: 'Ваша постройка', mine: true, sink: r.s ? 1 : 0, cells, size: bpSize(cells) }; }
  MINE = MINE.filter((r) => BP[r.id]);
}
function mineAdd(name, cells, sink) {
  if (cells.length > MINE_MAX) return { why: 'Слишком большая постройка для справочника: больше ' + MINE_MAX.toLocaleString('ru') + ' блоков' };
  if (MINE.length >= MINE_N) return { why: 'В «Моих» уже ' + MINE_N + ' построек — удалите лишнюю' };
  const id = 'my_' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const list = MINE.concat([{ id, name, ...minePack(cells), ...(sink ? { s: 1 } : {}) }]);
  if (!store.set('mybp', list)) return { why: 'На устройстве не хватило места — удалите лишнюю постройку из «Моих»' };
  mineLoad();
  return { id };
}
function mineRename(id, name) { store.set('mybp', MINE.map((r) => (r.id === id ? { ...r, name } : r))); mineLoad(); }
function mineDel(id) { store.set('mybp', MINE.filter((r) => r.id !== id)); mineLoad(); }
const mineList = () => MINE.map((r) => BP[r.id]);
