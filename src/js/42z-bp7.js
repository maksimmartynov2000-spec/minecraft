// ===================== Справочник версии 7: стили, конструктор домов, земля, жители построек =====================
// Номер заготовки бывает составным: «cottage@brick» — стиль, «gen:11.9.2.brick.0.37.5» — дом из конструктора.
// bpGet собирает такую заготовку по требованию (и при открытии мира, где она начата).
function bpGet(id) {
  if (BP[id]) return BP[id];
  if (typeof id !== 'string') return null;
  if (id.startsWith('gen:')) { const o = genRead(id); return o ? (BP[id] = genDef(o)) : null; }
  const k = id.lastIndexOf('@');
  if (k > 0) { const d = bpGet(id.slice(0, k)), s = BP_STYLES.find((q) => q.id === id.slice(k + 1)); if (d && s && bpStylable(d)) return (BP[id] = bpStyled(d, s)); }
  return null;
}

// ---------- земля под постройкой ----------
// sink: 1 — нижний слой заготовки (газон, дорога) встаёт вровень с землёй, вместо верхнего слоя грунта.
const T_SOIL = new Uint8Array(NBLOCKS), T_WILD = new Uint8Array(NBLOCKS);
for (const k of ['grass', 'dirt', 'sand', 'gravel', 'clay', 'snow', 'stone', 'grass_snow', 'sand_red', 'moss', 'snow_layer', 'sandstone', 'sandstone_red']) T_SOIL[BID[k]] = 1;
BL.forEach((b) => { if (T_SOIL[b.id] || (b.cat === 'nat' && b.id !== BID.water && b.id !== BID.ice && b.id !== BID.ice_packed)) T_WILD[b.id] = 1; });
function bpSoilAt(x, y, z) {
  const b = G.bp;
  return !!(b && b.o && y === b.o[1] && T_SOIL[getId(G.w, x, y, z)] && (bpGet(b.id) || {}).sink);
}
// Что мешает: грунт, деревья и трава внутри постройки — над её нижними блоками и до самого верха. Чужих построек не касаемся.
function bpWild() {
  const b = G.bp; if (!b || !b.o) return [];
  const w = G.w, low = new Map(), own = new Set(), out = [];
  for (const c of b.cells) { const k = c[0] + c[2] * 256; if (!low.has(k) || low.get(k) > c[1]) low.set(k, c[1]); own.add(k + c[1] * 65536); }
  for (const [k, y0] of low) {
    const x = k & 255, z = k >> 8;
    for (let y = y0; y < b.size[1]; y++) {
      const X = b.o[0] + x, Y = b.o[1] + y, Z = b.o[2] + z;
      if (inb(X, Y, Z) && T_WILD[getId(w, X, Y, Z)] && !own.has(k + y * 65536)) out.push([X, Y, Z, 0, 0]);
    }
  }
  return out;
}

// ---------- жители и животные готовой постройки ----------
// Постройка готова — заселяются те, кто в ней записан (items). Возвращает [сколько, слово] или null.
function bpPeople() {
  const b = G.bp, w = G.w; if (!b || !b.o || b.lived || !b.items || !b.items.length) return null;
  b.lived = true;
  const add = []; let folk = 0, pets = 0;
  for (const [x, y, z, id, meta] of b.items) {
    const X = b.o[0] + x, Y = b.o[1] + y, Z = b.o[2] + z, k = BL[id].key;
    const hit = k === 'boat' ? { x: X, y: Y - 1, z: Z, face: 2, id: getId(w, X, Y - 1, Z), meta: 0 } : { x: X, y: Y, z: Z, face: 2, id: getId(w, X, Y, Z), meta: getMeta(w, X, Y, Z) };
    if (!inb(X, Y, Z)) continue;
    const r = planItem(w, hit, k, ITEM_YAW[meta & FMASK]);
    if (!r.ent) continue;
    entPut(w, r.ent, true); add.push(r.ent);
    if (FOLK[k]) folk++; else pets++;
  }
  if (!add.length) return null;
  G.undo.push({ ents: add, add: true }); if (G.undo.length > UNDO_MAX) G.undo.shift(); G.redo.length = 0;
  return { folk, pets, n: add.length };
}
const ITEM_YAW = { 0: -Math.PI / 2, 1: Math.PI / 2, 4: Math.PI, 5: 0 };

// ---------- стили в одно касание ----------
// wall — главный материал стен, wall2 — второй, log — балки и углы, roof — крыша (куб, ступеньки и полублоки), base — низ, fence, floor
const BP_STYLES = [
  { id: 'brick', name: 'Кирпич', adj: 'из кирпича', wall: 'bricks', wall2: 'yellowbricks', log: 'stonebricks', roof: 'roof_dark', base: 'stonebricks', fence: 'fence_dark', gate: 'gate_oak', col: ['#9c5b45', '#3d4249'] },
  { id: 'wood', name: 'Дерево', adj: 'из дерева', wall: 'logwall', wall2: 'planks_oak', log: 'log_spruce', roof: 'shingle', base: 'cobble', fence: 'fence_spruce', gate: 'gate_spruce', col: ['#a87b48', '#6b4a2c'] },
  { id: 'winter', name: 'Зима', adj: 'зимой', wall: 'planks_spruce', wall2: 'boards_white', log: 'log_spruce', roof: 'snowbricks', base: 'cobble', fence: 'fence_spruce', gate: 'gate_spruce', col: ['#6e4e30', '#f2f7fb'] },
  { id: 'east', name: 'Восток', adj: 'по-восточному', wall: 'plaster_white', wall2: 'planks_sakura', log: 'planks_dark', roof: 'roof_green', base: 'stonebricks', fence: 'fence_dark', gate: 'gate_spruce', col: ['#f1ede2', '#2f7d68'] },
  { id: 'modern', name: 'Модерн', adj: 'в стиле модерн', wall: 'concrete_white', wall2: 'concrete_gray', log: 'smoothstone', roof: 'slate', base: 'smoothstone', fence: 'fence_white', gate: 'gate_white', col: ['#eef0f1', '#4c5661'] },
];
const T_STRUCT = new Uint8Array(NBLOCKS), T_ROOFM = new Uint8Array(NBLOCKS), T_LOGS = new Uint8Array(NBLOCKS), T_LEAF = new Uint8Array(NBLOCKS), T_GLASSY = new Uint8Array(NBLOCKS);
{
  const no = new Set(['glass', 'bookshelf', 'gold', 'iron', 'hay', 'truss', 'truss_red', 'glass_blue', 'glass_dark', 'windows', 'stained_1', 'stained_2', 'ore_coal', 'ore_gold', 'carved', 'parquet', 'checker', 'tile_white', 'tile_blue', 'tile_clay', 'marble_tiles']);
  for (const b of BL) {
    if (!b.id || b.hidden) continue;
    if (/^log_/.test(b.key)) T_LOGS[b.id] = 1; if (/^leaves_/.test(b.key)) T_LEAF[b.id] = 1;
    if (b.shape === 'cube' && ((b.cat === 'build' && !no.has(b.key)) || /^concrete_/.test(b.key) || T_LOGS[b.id])) T_STRUCT[b.id] = 1;
    if (/^(roof|thatch|shingle|metalroof|snowbricks)/.test(b.key)) T_ROOFM[b.id] = 1;
    if (/^(glass|windows|stained)/.test(b.key) || b.shape === 'pane') T_GLASSY[b.id] = 1;
  }
}
const isForm = (b) => b.shape === 'stairs' || b.shape === 'slab';
// Роль каждой ячейки: 'roof', 'log', 'base', 'floor', 'wall', 'tree' (ствол дерева) или '' — не трогать
function bpRoles(cells) {
  const K = (x, y, z) => x + 256 * z + 65536 * y, at = new Map(), top = new Map(), role = new Map();
  for (const c of cells) {
    at.set(K(c[0], c[1], c[2]), c);
    const b = BL[c[3]], k = c[0] + 256 * c[2]; if ((b.shape === 'cube' || isForm(b)) && (top.get(k) ?? -1) < c[1]) top.set(k, c[1]);
  }
  const id = (x, y, z) => { const c = at.get(K(x, y, z)); return c ? c[3] : 0; }, cube = (n) => n && BL[n].shape === 'cube';
  // стволы: брёвна рядом с листьями и всё под ними до земли
  for (const c of cells) if (T_LOGS[c[3]]) {
    let leaf = false;
    for (let a = -1; a <= 1 && !leaf; a++) for (let b = 0; b <= 1 && !leaf; b++) for (let e = -1; e <= 1 && !leaf; e++) leaf = !!T_LEAF[id(c[0] + a, c[1] + b, c[2] + e)];
    if (leaf) for (let y = c[1]; y >= 0 && T_LOGS[id(c[0], y, c[2])]; y--) role.set(K(c[0], y, c[2]), 'tree');
  }
  for (const c of cells) {
    const [x, y, z, n] = c, b = BL[n], k = K(x, y, z);
    if (role.has(k)) continue;
    const mat = isForm(b) ? b.baseId : n;
    if (!T_STRUCT[mat]) continue;
    const open = top.get(x + 256 * z) === y;
    let r = '';
    if (T_ROOFM[mat] || (isForm(b) && open && y >= 4)) r = 'roof';
    else if (isForm(b)) r = y >= 4 ? 'log' : ''; // карнизы — под балки, крыльцо — как было
    else if (T_LOGS[n]) r = 'log';
    else {
      const up = cube(id(x, y + 1, z)), dn = cube(id(x, y - 1, z)), sx = cube(id(x - 1, y, z)) || cube(id(x + 1, y, z)), sz = cube(id(x, y, z - 1)) || cube(id(x, y, z + 1));
      if (y === 0) r = up || T_GLASSY[id(x, 1, z)] ? 'base' : open ? '' : 'floor';
      else if (!up && !dn && sx && sz) r = open ? '' : 'floor';
      else r = 'wall';
    }
    if (r) role.set(k, r);
  }
  return { at, role, K };
}
const STY_KEEP = 24; // меньше стен — стиль не предлагаем
function bpStylable(d) {
  if (d.sty !== undefined) return d.sty;
  if (d.mine || d.clip || d.gen || d.sec === 'sets' || d.sec === 'mech' || d.sec === 'nature' || d.nosty) return (d.sty = false);
  let wall = 0, roof = 0; for (const r of bpRoles(d.cells).role.values()) if (r === 'wall') wall++; else if (r === 'roof') roof++;
  return (d.sty = wall >= STY_KEEP && roof >= 12);
}
function bpStyled(d, s) {
  const def = { id: d.id + '@' + s.id, base: d.id, style: s.id, sec: d.sec, name: d.name + ' ' + s.adj, note: d.note, sink: d.sink, mech: d.mech, sty: false };
  bpPut(def, normBp(bpRestyle(d.cells, s).concat(d.items)));
  return def;
}
function bpRestyle(cells, s) {
  const { at, role, K } = bpRoles(cells), cnt = new Map(), form = (mat, shape) => { const b = BL.find((q) => q.shape === shape && q.baseId === mat && !q.hidden); return b ? b.id : 0; };
  for (const c of cells) if (role.get(K(c[0], c[1], c[2])) === 'wall') cnt.set(c[3], (cnt.get(c[3]) || 0) + 1);
  const order = [...cnt].sort((a, b) => b[1] - a[1]).map((q) => q[0]), B = (k) => BID[k], out = [], tree = s.id === 'east' ? 'sakura' : s.id === 'winter' ? 'spruce' : '';
  const flowers = s.id === 'winter';
  for (const c of cells) {
    const [x, y, z, n, meta] = c, b = BL[n], r = role.get(K(x, y, z)); let id = n;
    const put = (mat) => { if (!isForm(b)) return B(mat); return form(B(mat), b.shape) || n; };
    if (r === 'roof') id = put(s.roof);
    else if (r === 'log') id = isForm(b) ? form(B(s.log), b.shape) || n : B(s.log);
    else if (r === 'base') id = B(s.base);
    else if (r === 'wall') id = B(order.indexOf(n) === 0 ? s.wall : order.indexOf(n) === 1 ? s.wall2 : s.wall);
    else if (r === 'tree' && tree) id = B('log_' + tree);
    else if (T_LEAF[n] && tree) id = B(tree === 'sakura' ? 'leaves_sakura' : 'leaves_snow');
    else if (b.shape === 'fence') id = B(s.fence);
    else if (b.shape === 'gate') id = B(s.gate);
    else if (n === B('grass') && flowers) id = B('grass_snow');
    else if (flowers && (b.shape === 'cross' || b.key === 'bush' || b.key === 'bush_flower')) {
      const dn = at.get(K(x, y - 1, z)); if (dn && dn[3] === B('grass')) id = b.shape === 'cross' ? (n === B('tallgrass') || (x * 7 + z * 3) % 3 ? 0 : B('snowdrop')) : 0;
    } else if (n === B('lantern') && s.id === 'east') id = B('paper_lantern');
    else if (n === B('hedge') && flowers) id = B('leaves_snow');
    if (!id) continue;
    const q = [x, y, z, id, meta]; if (c[5]) q.push(c[5]); out.push(q);
  }
  // снег на плоских крышах
  if (flowers) for (const c of cells) if (c[1] >= 3 && !at.has(K(c[0], c[1] + 1, c[2])) && BL[c[3]].shape === 'cube' && T_STRUCT[c[3]] && role.get(K(c[0], c[1], c[2])) !== 'floor') {
    let open = true; for (let y = c[1] + 1; y < 64 && open; y++) if (at.has(K(c[0], y, c[2]))) open = false;
    if (open) out.push([c[0], c[1] + 1, c[2], B('snow_layer'), 0]);
  }
  return out;
}

// ---------- подборки ----------
const BP_COLL = [
  { id: 'easy', name: 'Построить за 5 минут', fn: (d) => d.sec !== 'sets' && d.cells.length <= 160 },
  { id: 'eve', name: 'Уютный вечер вдвоём', ids: ['set_living', 'set_fireplace', 'set_camp', 'gazebo', 'cabin', 'teahouse', 'balloon', 'swallow', 'japangarden', 'tinyhouse', 'chalet', 'camping', 'beachhouse', 'q_funfair'] },
  { id: 'folk', name: 'С жителями', fn: (d) => (d.items || []).some((c) => FOLK[BL[c[3]].key]) },
  { id: 'giant', name: 'Гиганты', fn: (d) => d.cells.length > 2000 },
  { id: 'trip', name: 'Вокруг света', fn: (d) => d.sec === 'marks' || ['pagoda', 'torii', 'riad', 'santorini', 'izba', 'japangarden', 'onsen', 'chinagate', 'sandpalace', 'monastery'].includes(d.id) },
  { id: 'sea', name: 'Море и берег', ids: ['ship', 'pier', 'lighthouse', 'beachhouse', 'beach', 'boathouse', 'sailboat', 'boatdock', 'set_beachday', 'palmhut', 'aquapark', 'opera', 'swallow', 'venice', 'yacht', 'submarine', 'whale', 'mermaid', 'treasure', 'santorini', 'galleon', 'q_port'] },
  { id: 'winter', name: 'Зима', ids: ['igloo', 'newyear', 'winterhouse', 'icerink', 'gingerbread', 'sleigh', 'icepalace', 'chalet', 'cableway', 'set_fireplace', 'q_winter'] },
  { id: 'kids', name: 'Для детской', ids: ['playground', 'set_nursery', 'toyshop', 'kindergarten', 'circus', 'icekiosk', 'dragon', 'unicorn', 'bigcat', 'robot', 'whale', 'dino', 'pumpkinhouse', 'teapothouse', 'gingerbread', 'princess', 'beanstalk', 'treehouse', 'mushroom', 'rocket', 'ufo', 'q_funfair'] },
  { id: 'live', name: 'Работает и движется', fn: (d) => !!d.mech },
];
