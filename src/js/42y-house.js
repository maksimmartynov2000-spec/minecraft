// ===================== Конструктор домов: размер, этажи, стиль, крыша, что пристроить — и дом готов =====================
// Номер дома: gen:ширина.глубина.этажи.стиль.крыша.дополнения.вариант — по нему дом собирается заново один в один.
// base — низ, wall — стены, corner — углы, up — стены верхних этажей (если другие), band — пояс между этажами, deck — терраса.
const GEN_STY = {
  oak: { name: 'Дерево', adj: 'Деревянный', wall: 'planks_oak', corner: 'log_oak', base: 'cobble', band: 'planks_dark', floor: 'planks_spruce', roof: 'roof', post: 'column_wood', fence: 'fence_oak', gate: 'gate_oak', tree: 'oak', path: 'paving', col: ['#b58f5a', '#a4482f'] },
  brick: { name: 'Кирпич', adj: 'Кирпичный', wall: 'bricks', corner: 'whitebricks', base: 'stonebricks', band: 'whitebricks', floor: 'parquet', roof: 'roof_dark', post: 'column_stone', fence: 'fence_dark', gate: 'gate_oak', tree: 'birch', path: 'paving', col: ['#9c5b45', '#3d4249'] },
  cream: { name: 'Европейский', adj: 'Европейский', wall: 'plaster_cream', corner: 'whitebricks', base: 'smoothstone', band: 'whitebricks', floor: 'parquet', roof: 'roof', post: 'column_marble', fence: 'fence_white', gate: 'gate_white', tree: 'oak', path: 'paving', col: ['#ecdcb4', '#a4482f'] },
  timber: { name: 'Фахверк', adj: 'Фахверковый', wall: 'plaster_white', up: 'timber', corner: 'log_spruce', base: 'cobble', band: 'planks_dark', floor: 'planks_dark', roof: 'roof_blue', post: 'column_wood', fence: 'fence_dark', gate: 'gate_spruce', tree: 'birch', path: 'cobble', col: ['#efe8d8', '#5b4028'] },
  log: { name: 'Сруб', adj: 'Бревенчатый', wall: 'logwall', corner: 'log_spruce', base: 'cobble', band: 'log_spruce', floor: 'planks_spruce', roof: 'shingle', post: 'column_wood', fence: 'fence_spruce', gate: 'gate_spruce', tree: 'spruce', path: 'gravel', col: ['#a87b48', '#6b4a2c'] },
  winter: { name: 'Зима', adj: 'Зимний', wall: 'planks_spruce', corner: 'log_spruce', base: 'cobble', band: 'boards_white', floor: 'planks_oak', roof: 'snowbricks', post: 'column_wood', fence: 'fence_spruce', gate: 'gate_spruce', tree: 'snow', path: 'cobble', ground: 'grass_snow', col: ['#6e4e30', '#f2f7fb'] },
  east: { name: 'Восток', adj: 'Восточный', wall: 'plaster_white', corner: 'planks_dark', base: 'stonebricks', band: 'planks_dark', floor: 'planks_birch', roof: 'roof_green', post: 'column_wood', fence: 'fence_dark', gate: 'gate_spruce', tree: 'sakura', path: 'gravel', win: 'shoji', col: ['#f1ede2', '#2f7d68'] },
  modern: { name: 'Модерн', adj: 'Современный', wall: 'concrete_white', corner: 'concrete_white', base: 'smoothstone', band: 'concrete_gray', floor: 'planks_birch', roof: 'slate', post: 'smoothstone', fence: 'fence_white', gate: 'gate_white', tree: 'birch', path: 'smoothstone', tall: true, col: ['#eef0f1', '#4c5661'] },
};
const GEN_ROOF = ['Двускатная', 'Шатровая', 'Плоская', 'Терраса'];
const GX = { porch: 1, balcony: 2, chimney: 4, garage: 8, yard: 16, rooms: 32 };
const GX_NAME = [['yard', 'Сад с забором'], ['porch', 'Крыльцо с навесом'], ['balcony', 'Балкон'], ['chimney', 'Камин с трубой'], ['garage', 'Гараж'], ['rooms', 'Мебель']];
const GEN_LIM = { w: [9, 17], d: [7, 13], f: [1, 4] };
const genId = (o) => 'gen:' + [o.w, o.d, o.f, o.s, o.r, o.x, o.n].join('.');
function genRead(id) {
  const q = String(id).slice(4).split('.'); if (q.length !== 7 || !GEN_STY[q[3]]) return null;
  const odd = (v, [a, b]) => { v = clamp(v | 0, a, b); return v % 2 ? v : v - 1; };
  return { w: odd(q[0], GEN_LIM.w), d: odd(q[1], GEN_LIM.d), f: clamp(q[2] | 0, 1, 4), s: q[3], r: clamp(q[4] | 0, 0, 3), x: (q[5] | 0) & 63, n: Math.abs(q[6] | 0) % 1000 };
}
function genRandom(rnd) {
  const r = rnd || Math.random, k = (a) => a[Math.floor(r() * a.length)], sty = k(Object.keys(GEN_STY));
  let x = GX.rooms; for (const [b, p] of [[GX.porch, 0.6], [GX.balcony, 0.5], [GX.chimney, 0.6], [GX.garage, 0.35], [GX.yard, 0.75]]) if (r() < p) x |= b;
  return { w: k([9, 9, 11, 11, 13, 15, 17]), d: k([7, 9, 9, 11, 13]), f: k([1, 2, 2, 2, 3, 3, 4]), s: sty, r: sty === 'modern' ? k([2, 3]) : k([0, 0, 0, 1, 1, 3]), x, n: Math.floor(r() * 1000) };
}
function genDef(o) {
  const id = genId(o), T = GEN_STY[o.s], fl = o.f + ' ' + plural(o.f, 'этаж', 'этажа', 'этажей');
  return bpLazy({ id, gen: true, sec: 'home', sink: 1, sty: false, name: T.adj + ' дом', note: o.w + ' × ' + o.d + ', ' + fl + ', крыша: ' + GEN_ROOF[o.r].toLowerCase(), make: genMake(o) });
}
// комнаты: P(i, j) — от боковой стены к середине и от переднего окна вглубь; to — к середине, bk — вглубь, fr — к окну, ni × nj — размер
const GEN_ROOMS = {
  kitchen(q) {
    const g = q.pick(['w', 'g']);
    q.set(0, 0, 'fridge', q.bk); q.set(1, 0, 'kit_' + g + '_sink', q.bk); q.set(2, 0, 'kit_' + g + '_stove', q.bk); if (q.ni > 4) q.set(3, 0, 'kit_' + g + '_drawers', q.bk);
    q.set(1, 2, 'table'); q.top(1, 2, q.pick(['fruits', 'teapot', 'vase_white', 'cookies'])); q.set(2, 2, 'chair', q.out); if (q.nj > 4) q.set(1, 3, 'chair', q.fr);
  },
  living(q) {
    const c = q.pick(['gray', 'blue', 'green', 'red', 'cream']);
    q.set(1, 0, 'tv', q.bk); q.set(0, 0, 'pot_fern'); for (const i of [0, 1, 2]) q.set(i, 2, 'csofa_' + c, q.fr); q.set(1, 1, 'rug');
    if (q.nj > 4) { q.set(0, 4, 'bookshelf'); q.top(0, 4, 'globe'); q.set(1, 4, 'piano', q.fr); }
  },
  bedroom(q) {
    q.bed(0, 1, q.pick(['bed_white', 'bed_blue', 'bed_red', 'bed_green'])); q.set(1, 0, 'nightstand', q.bk); q.top(1, 0, 'tablelamp'); q.set(2, 0, 'wardrobe', q.bk);
    q.set(1, 1, 'rug'); if (q.ni > 3) q.set(3, 0, 'pot_flower'); if (q.nj > 3) { q.set(0, 3, 'desk', q.to); q.top(0, 3, 'laptop', q.to); q.set(1, 3, 'chair', q.out); }
  },
  kids(q) {
    q.bed(0, 1, q.pick(['bed_pink', 'bed_green', 'bed_blue'])); q.set(1, 0, 'chest', q.bk); q.set(3, 0, 'bear', q.bk); q.set(2, 0, 'shelf_low', q.bk); q.set(1, 1, 'carpet_yellow'); q.set(2, 1, 'carpet_yellow');
    q.set(0, 2, 'easel', q.to); if (q.nj > 3) { q.set(0, 3, 'schooldesk', q.to); q.set(1, 3, 'beachball'); }
  },
  study(q) {
    q.set(0, 0, 'desk', q.bk); q.set(1, 0, 'desk', q.bk); q.top(0, 0, 'laptop', q.bk); q.top(1, 0, 'tablelamp'); q.set(0, 1, 'chair', q.fr); q.set(2, 0, 'bookshelf'); q.top(2, 0, 'globe');
    q.set(0, 2, 'armchair', q.to); q.set(1, 2, 'rug'); if (q.nj > 3) { q.set(0, 3, 'bookshelf'); q.top(0, 3, 'bookshelf'); q.set(0, 4, 'telescope', q.fr); }
  },
  bath(q) {
    q.set(0, 0, 'bathtub'); q.set(1, 0, 'basin', q.bk); q.set(2, 0, 'toilet', q.bk); q.set(1, 1, 'rug'); q.set(0, 2, 'washer', q.to); q.set(0, 1, 'pot_fern'); if (q.nj > 3) { q.set(0, 3, 'wardrobe', q.to); }
  },
  hobby(q) {
    q.set(0, 0, 'easel', q.bk); q.set(1, 0, 'paintcans'); q.set(2, 0, 'pot_flower'); q.set(0, 2, 'piano', q.to); q.set(1, 2, 'stool'); q.set(1, 1, 'carpet_red'); if (q.nj > 3) { q.set(0, 3, 'aquarium'); q.set(0, 4, 'chess'); }
  },
};
function genMake(o) {
  return (S) => {
    const T = GEN_STY[o.s], R = rng(o.n * 7919 + 17), pick = (a) => a[Math.floor(R() * a.length)], has = (b) => !!(o.x & b);
    const X = o.w - 1, Z = o.d - 1, mx = X >> 1, F = o.f, top = 4 * F, balc = has(GX.balcony) && F > 1, porch = has(GX.porch) || balc, terr = o.r === 3, flat = o.r > 1;
    const zc = Z >> 1, chim = has(GX.chimney), gar = has(GX.garage), GZ = Math.min(Z, 6), gx1 = X + 5, win = T.win || 'pane', ground = T.ground || 'grass', pat = Math.floor(R() * 2), tall = T.tall || R() < 0.45;
    // участок
    const yx0 = -3, yx1 = (gar ? gx1 : X) + 3, yz0 = -6, yz1 = Z + 3;
    if (has(GX.yard)) S.box(yx0, 0, yz0, yx1, 0, yz1, ground); else S.box(mx - 1, 0, -3, mx + 1, 0, -1, ground);
    for (let z = has(GX.yard) ? yz0 : -3; z < 0; z++) S.set(mx, 0, z, T.path);
    // коробка: низ, стены, пояса, перекрытия
    S.box(0, 0, 0, X, 0, Z, T.floor); S.ring(0, 0, X, Z, 0, T.base);
    for (let k = 0; k < F; k++) {
      const y = 4 * k, w = k && T.up ? T.up : T.wall, last = k === F - 1;
      S.walls(0, 0, X, Z, y + 1, y + 3, w, T.corner);
      S.box(1, y + 4, 1, X - 1, y + 4, Z - 1, last && flat ? (terr ? 'planks_spruce' : 'smoothstone') : T.floor); S.ring(0, 0, X, Z, y + 4, T.band);
      // окна: по обе стороны от середины одинаково
      const isWin = (i, L) => { const c = Math.min(i, L - i); return c >= 1 && (T.tall ? c % 4 !== 0 : pat ? c % 3 !== 0 : c % 2 === 0 && c > 1); };
      const put = (x, z, f) => { S.set(x, y + 2, z, win, f); if (tall) S.set(x, y + 3, z, win, f); if (T.tall) S.set(x, y + 1, z, win, f); };
      for (let x = 1; x < X; x++) if (isWin(x, X)) { if (Math.abs(x - mx) > 1) put(x, 0, 5); if (!(k < F - 1 + (terr ? 1 : 0) && x > 5)) put(x, Z, 4); }
      for (let z = 1; z < Z - 1; z++) if (isWin(z, Z)) { if (!chim || Math.abs(z - zc) > 1) put(0, z, 1); if (!(gar && !k && z <= GZ)) put(X, z, 0); }
      if (k && !balc) put(mx, 0, 5);
    }
    // вход
    S.door(mx, 1, 0, 5); for (const x of [mx - 1, mx + 1]) S.set(x, 3, -1, 'sconce', 5);
    if (balc) {
      S.door(mx, 5, 0, 5); S.box(mx - 2, 4, -2, mx + 2, 4, -1, T.band);
      for (let x = mx - 2; x <= mx + 2; x++) S.set(x, 5, -2, T.fence); for (const x of [mx - 2, mx + 2]) S.set(x, 5, -1, T.fence);
    } else if (porch) for (let x = mx - 2; x <= mx + 2; x++) for (const z of [-1, -2]) S.sl(x, 4, z, T.roof);
    if (porch) for (const x of [mx - 2, mx + 2]) { for (let y = 1; y <= 3; y++) S.set(x, y, -2, T.post); S.set(x, 0, -2, T.base); }
    if (porch && !has(GX.yard)) for (const x of [mx - 2, mx + 2]) S.set(x, 0, -1, T.base);
    // лестницы внутри, у задней стены
    const inner = [];
    for (let k = 0; k < F - 1 + (terr ? 1 : 0); k++) {
      const y = 4 * k, z = Z - 1;
      for (let i = 0; i < 4; i++) S.st(2 + i, y + 1 + i, z, 'planks_oak', 1);
      S.del(3, y + 4, z); S.del(4, y + 4, z);
      for (let x = 3; x <= 5; x++) inner.push([x, y + 5, z - 1]);
      S.set(5, y + 1, z, pick(['barrel', 'crate'])); S.set(4, y + 1, z, 'crate');
    }
    for (const [x, y, z] of inner) S.set(x, y, z, T.fence);
    // крыша
    const g = T.up || T.wall;
    if (o.r === 0) {
      if (o.w <= o.d + 2) { S.gable(0, X, 0, Z, top, T.roof, g); S.set(mx, top + 2, 0, win, 5); S.set(mx, top + 2, Z, win, 4); }
      else { S.gablex(0, X, 0, Z, top, T.roof, g); S.set(0, top + 2, zc, win, 1); S.set(X, top + 2, zc, win, 0); }
      for (let x = 0; x <= X; x++) for (let z = 0; z <= Z; z++) if ((x === 0 || x === X || z === 0 || z === Z) && !S.get(x, top, z)) S.set(x, top, z, T.band);
    } else if (o.r === 1) { S.hip(-1, -1, X + 1, Z + 1, top, T.roof); S.ring(0, 0, X, Z, top, T.band); }
    else if (o.r === 2) {
      for (let z = 0; z <= Z; z++) for (let x = 0; x <= X; x++) if (x === 0 || x === X || z === 0 || z === Z) S.sl(x, top + 1, z, T.roof);
      if (o.s === 'modern' || R() < 0.5) for (let x = 2; x <= X - 2; x += 2) S.set(x, top + 1, zc, 'solar', 5);
    } else {
      S.ring(0, 0, X, Z, top + 1, T.fence);
      S.set(X - 2, top + 1, 2, 'sunbed', 5); S.set(X - 1, top + 1, 2, 'umbrella_red'); S.set(X - 3, top + 1, 2, 'sunbed', 5); S.set(1, top + 1, 1, 'planter_mix'); S.set(2, top + 1, 1, 'planter_red'); S.set(X - 1, top + 1, 1, 'planter_mix');
      S.set(2, top + 1, 3, 'table'); S.set(1, top + 1, 3, 'chair', 0); S.set(3, top + 1, 3, 'chair', 1); for (const [x, z] of [[0, 0], [X, 0], [0, Z], [X, Z]]) S.set(x, top + 2, z, 'lantern', 2);
    }
    // труба снаружи слева, камин внутри
    if (chim) { const h = top + (flat ? 2 : o.r === 0 && o.w <= o.d + 2 ? 3 : 3 + Math.min(zc, mx)); for (let y = 0; y <= h; y++) S.set(-1, y, zc, 'bricks'); for (let y = 0; y <= 2; y++) for (const z of [zc - 1, zc + 1]) S.set(-1, y, z, 'bricks'); S.set(-1, h + 1, zc, 'chimney'); }
    // гараж справа
    if (gar) {
      S.box(X + 1, 0, 0, gx1, 0, GZ, 'smoothstone');
      for (let y = 1; y <= 3; y++) { for (let z = 0; z <= GZ; z++) S.set(gx1, y, z, z === 0 || z === GZ ? T.corner : T.wall); for (let x = X + 1; x < gx1; x++) { S.set(x, y, GZ, T.wall); S.set(x, y, 0, 'sgate', 5); } }
      S.box(X + 1, 4, 0, gx1, 4, GZ, T.band); for (let z = 2; z < GZ - 1; z += 2) S.set(gx1, 2, z, 'pane', 0);
      S.set(X + 3, 3, 3, 'lantern', 3); S.set(X + 1, 1, GZ - 1, 'workbench', 5); S.set(X + 2, 1, GZ - 1, 'toolbox', 5); S.set(X + 4, 1, GZ - 1, 'tires'); S.set(X + 4, 1, 2, 'bicycle', 1); S.set(X + 3, 1, GZ - 1, 'barrel');
      if (has(GX.yard)) for (let z = yz0; z < 0; z++) for (let x = X + 1; x < gx1; x++) S.set(x, 0, z, 'smoothstone');
    }
    // комнаты
    const sh = Math.floor(R() * 4), mirror = !chim && R() < 0.5;
    const plan = [['kitchen', 'living'], [['bedroom', 'kids'], ['bedroom', 'bath'], ['kids', 'study'], ['bedroom', 'study']][sh], [['study', 'bath'], ['kids', 'hobby'], ['bedroom', 'bath'], ['kids', 'hobby']][sh], [['hobby', 'bedroom'], ['study', 'bedroom'], ['hobby', 'study'], ['bath', 'bedroom']][sh]];
    for (let k = 0; k < F; k++) {
      const y = 4 * k + 1, pl = mirror ? plan[k].slice().reverse() : plan[k];
      const lampAt = [1 + ((mx - 1) >> 1), X - 1 - ((mx - 1) >> 1)];
      for (const x of lampAt) S.set(x, y + 2, Math.max(2, zc - 1), 'lantern', 3);
      if (!has(GX.rooms)) continue;
      pl.forEach((room, right) => {
        const ni = mx - 1, nj = Z - 3, P = (i, j) => [right ? X - 1 - i : 1 + i, 1 + j], free = (i, j) => i < ni && j < nj && !S.get(P(i, j)[0], y, P(i, j)[1]);
        const q = { ni, nj, to: right ? 1 : 0, out: right ? 0 : 1, bk: 4, fr: 5, pick,
          set(i, j, key, m) { if (key === 'shelf_low') key = 'bookshelf'; if (free(i, j)) { const [x, z] = P(i, j); S.set(x, y, z, key, m); } },
          top(i, j, key, m) { const [x, z] = P(i, j); if (S.get(x, y, z) && !S.get(x, y + 1, z)) S.set(x, y + 1, z, key, m); },
          bed(i, j, key) { if (free(i, j) && free(i, j - 1)) { const [x, z] = P(i, j); S.bed(x, y, z, key, 4); } } };
        GEN_ROOMS[room](q);
      });
    }
    if (chim) { S.del(1, 2, zc); S.del(2, 1, zc); S.del(2, 2, zc); S.set(1, 1, zc, 'fireplace', 0); if (has(GX.rooms) && !S.get(3, 1, zc)) S.set(3, 1, zc, 'armchair', 1); }
    // сад
    if (has(GX.yard)) {
      const snow = o.s === 'winter', fl = snow ? ['snowdrop'] : o.s === 'east' ? ['peony', 'fern_plant'] : [['tulip', 'daisy'], ['rose', 'lavender'], ['peony', 'cornflower'], ['sunflower', 'dandelion']][Math.floor(R() * 4)];
      const soil = (x, z) => { const c = S.get(x, 0, z); return c && c[3] === BID[ground] && !S.get(x, 1, z); };
      S.fence(yx0, yz0, yx1, yz1, 1, T.fence, [mx, yz0, T.gate, 5]);
      if (gar) for (let x = X + 1; x < gx1; x++) S.set(x, 1, yz0, x === X + 1 || x === gx1 - 1 ? T.gate : T.gate, 5);
      for (let x = 0; x <= X; x++) if (soil(x, -1) && Math.abs(x - mx) > 1 && x % 2 === 0) S.set(x, 1, -1, fl[(x >> 1) % fl.length]);
      if (!snow) for (const x of [1, X - 1]) if (soil(x, -1)) S.set(x, 1, -1, 'bush_flower');
      S.pair(mx, 1, (x) => { if (soil(x, yz0 + 1)) S.set(x, 1, yz0 + 1, o.s === 'east' ? 'toro' : 'streetlamp'); });
      if (soil(mx + 2, yz0 + 1)) S.set(mx + 2, 1, yz0 + 1, 'mailbox', 5);
      const tree = (x, z) => { if (T.tree === 'snow') bpSnowTree(S, x, 1, z, 5); else S.tree(x, 1, z, T.tree, 4, 2); };
      tree(yx0 + 2, -4); if (!gar) tree(yx1 - 2, -4);
      if (soil(yx0 + 1, 1)) S.set(yx0 + 1, 1, 1, 'bench', 1);
      const more = snow ? [['snowman', 4], ['crate']] : [['swingset'], ['birdhouse'], ['grill', 5], ['wheelbarrow', 5], ['gnome', 5], ['firepit']];
      const bz = Z + 1; let k = 0; for (let x = 1; x < X; x += 3) { const [key, m] = more[(k++ + Math.floor(o.n / 7)) % more.length]; if (BID[key] && soil(x, bz) && BL[BID[key]].attach !== 'side') S.set(x, 1, bz, key, m); else if (soil(x, bz) && !snow) S.set(x, 1, bz, 'bush'); }
    }
  };
}
