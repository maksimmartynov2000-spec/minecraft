// ===================== Заготовки (справочник) =====================
// Заготовка — список ячеек [x, y, z, блок, meta] от угла (0, 0, 0); y = 0 — первый слой над землёй.
// Строятся кодом (bpMake): так легче держать симметрию и править размеры. Строят их по слоям снизу вверх:
// «призрак» текущего слоя виден полупрозрачным, готовые ячейки исчезают.
function bpMake(fn) {
  const m = new Map();
  const S = {
    set(x, y, z, key, meta) { m.set(x + ',' + y + ',' + z, [x, y, z, BID[key], meta || 0]); },
    del(x, y, z) { m.delete(x + ',' + y + ',' + z); },
    box(x0, y0, z0, x1, y1, z1, key, meta) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) S.set(x, y, z, key, meta); },
    ring(x0, z0, x1, z1, y, key) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || z === z0 || z === z1) S.set(x, y, z, key); },
    disk(cx, cz, r, y, key, inner) { for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) { const d = Math.hypot(x - cx, z - cz); if (d <= r && (inner === undefined || d > inner)) S.set(x, y, z, key); } },
    door(x, y, z, f) { S.set(x, y, z, 'door', f); S.set(x, y + 1, z, 'door', f | UP); },
    get: (x, y, z) => m.get(x + ',' + y + ',' + z),
  };
  fn(S);
  return normBp([...m.values()]);
}
// сдвинуть в (0, 0, 0) и упорядочить по слоям
function normBp(cells) {
  let mx = 1e9, my = 1e9, mz = 1e9;
  for (const c of cells) { mx = Math.min(mx, c[0]); my = Math.min(my, c[1]); mz = Math.min(mz, c[2]); }
  const out = cells.map((c) => [c[0] - mx, c[1] - my, c[2] - mz, c[3], c[4]]);
  out.sort((a, b) => a[1] - b[1] || a[2] - b[2] || a[0] - b[0]);
  return out;
}
function bpSize(cells) {
  let sx = 0, sy = 0, sz = 0;
  for (const c of cells) { sx = Math.max(sx, c[0] + 1); sy = Math.max(sy, c[1] + 1); sz = Math.max(sz, c[2] + 1); }
  return [sx, sy, sz];
}
// поворот на 90° × n вокруг вертикали (вместе с направлением дверей, рычагов, факелов)
function bpRotate(cells, n) {
  n = ((n % 4) + 4) % 4;
  if (!n) return cells.slice();
  return normBp(cells.map(([x, y, z, id, meta]) => {
    for (let k = 0; k < n; k++) { const t = x; x = -z; z = t; }
    const f = meta & FMASK, keep = meta & ~FMASK;
    const hasFace = BL[id].attach === 'any' || BL[id].attach === 'wall' || id === BID.door || id === BID.trapdoor;
    return [x, y, z, id, hasFace ? keep | rotFace(f, n) : meta];
  }));
}

const BLUEPRINTS = [
  { id: 'house', name: 'Домик', note: 'Дом из досок с окнами, дверью и черепичной крышей', make: (S) => {
    S.box(0, 0, 0, 8, 0, 8, 'cobble');
    for (let y = 1; y <= 4; y++) {
      S.ring(0, 0, 8, 8, y, 'planks_oak');
      for (const [x, z] of [[0, 0], [8, 0], [0, 8], [8, 8]]) S.set(x, y, z, 'log_oak');
    }
    for (const y of [2, 3]) { S.set(2, y, 0, 'glass'); S.set(6, y, 0, 'glass'); for (let x = 3; x <= 5; x++) S.set(x, y, 8, 'glass'); for (const z of [3, 5]) { S.set(0, y, z, 'glass'); S.set(8, y, z, 'glass'); } }
    S.door(4, 1, 0, 5);
    for (let k = 0; k <= 5; k++) {
      const y = 5 + k, xl = -1 + k, xr = 9 - k;
      for (let z = -1; z <= 9; z++) { S.set(xl, y, z, 'roof'); S.set(xr, y, z, 'roof'); }
      for (let x = xl + 1; x < xr; x++) { S.set(x, y, 0, 'planks_oak'); S.set(x, y, 8, 'planks_oak'); }
    }
    for (let z = 1; z <= 7; z++) { S.set(0, 5, z, 'planks_oak'); S.set(8, 5, z, 'planks_oak'); }
    S.set(4, 7, 0, 'glass');
    S.set(3, 3, -1, 'torch', 5); S.set(5, 3, -1, 'torch', 5);
    S.set(1, 1, 7, 'bookshelf'); S.set(2, 1, 7, 'bookshelf'); S.set(7, 1, 7, 'hay');
  } },
  { id: 'tower', name: 'Башня', note: 'Круглая каменная башня с зубцами и окнами', make: (S) => {
    const c = 3;
    S.disk(c, c, 3.3, 0, 'smoothstone');
    for (let y = 1; y <= 13; y++) S.disk(c, c, 3.3, y, 'stonebricks', 2.2);
    for (const y of [4, 5, 9, 10]) { S.set(c, y, 0, 'glass'); S.set(c, y, 6, 'glass'); S.set(0, y, c, 'glass'); S.set(6, y, c, 'glass'); }
    S.del(c, 1, 0); S.del(c, 2, 0); S.door(c, 1, 0, 5);
    S.disk(c, c, 4.3, 14, 'stonebricks');
    for (let z = -1; z <= 7; z++) for (let x = -1; x <= 7; x++) { const d = Math.hypot(x - c, z - c); if (d <= 4.3 && d > 3.3 && (x + z) % 2 === 0) S.set(x, 15, z, 'stonebricks'); }
    S.set(c, 15, c, 'glow');
    S.set(c - 1, 3, -1, 'torch', 5); S.set(c + 1, 3, -1, 'torch', 5);
  } },
  { id: 'bridge', name: 'Мост', note: 'Каменный мост с арками и фонарями', make: (S) => {
    for (const x of [0, 1, 7, 8, 9, 15, 16]) S.box(x, 0, 0, x, 3, 4, 'stonebricks');
    for (let x = 2; x <= 14; x++) if (x < 7 || x > 9) S.box(x, 3, 0, x, 3, 4, 'stonebricks');
    for (const x of [2, 6, 10, 14]) S.box(x, 2, 0, x, 2, 4, 'stonebricks');
    S.box(0, 4, 1, 16, 4, 3, 'planks_dark');
    for (let x = 0; x <= 16; x++) { S.set(x, 4, 0, 'stonebricks'); S.set(x, 4, 4, 'stonebricks'); }
    for (const x of [0, 4, 8, 12, 16]) for (const z of [0, 4]) { S.set(x, 5, z, 'stonebricks'); S.set(x, 6, z, 'glow'); }
  } },
  { id: 'lighthouse', name: 'Маяк', note: 'Полосатый маяк со светом наверху', make: (S) => {
    const c = 3;
    S.disk(c, c, 3.4, 0, 'stonebricks'); S.disk(c, c, 3.4, 1, 'stonebricks', 2.3);
    for (let y = 2; y <= 14; y++) S.disk(c, c, 2.6, y, Math.floor((y - 2) / 3) % 2 ? 'wool_white' : 'wool_red', 1.5);
    S.del(c, 1, 0); S.door(c, 1, 0, 5); S.del(c, 2, 1);
    S.disk(c, c, 3.4, 15, 'smoothstone');
    for (let y = 16; y <= 18; y++) S.disk(c, c, 2.3, y, 'glass', 1.5);
    S.set(c, 16, c, 'glow'); S.set(c, 17, c, 'glow');
    S.disk(c, c, 2.3, 19, 'wool_red'); S.disk(c, c, 1.2, 20, 'wool_red'); S.set(c, 21, c, 'gold');
  } },
  { id: 'windmill', name: 'Мельница', note: 'Деревянная ветряная мельница с крыльями', make: (S) => {
    S.box(0, 0, 0, 6, 1, 6, 'cobble');
    for (let y = 2; y <= 9; y++) { S.ring(1, 1, 5, 5, y, 'planks_dark'); for (const [x, z] of [[1, 1], [5, 1], [1, 5], [5, 5]]) S.set(x, y, z, 'log_oak'); }
    S.set(3, 5, 1, 'glass'); S.set(3, 6, 5, 'glass'); S.set(1, 5, 3, 'glass'); S.set(5, 5, 3, 'glass');
    S.del(3, 2, 1); S.del(3, 3, 1); S.door(3, 2, 1, 5);
    for (let k = 0; k < 3; k++) S.box(1 + k, 10 + k, 1 + k, 5 - k, 10 + k, 5 - k, 'roof');
    const z = -1, hx = 3, hy = 7;
    S.set(hx, hy, 0, 'log_oak'); S.set(hx, hy, z, 'log_oak');
    for (let i = 1; i <= 5; i++) { S.set(hx, hy + i, z, 'log_oak'); S.set(hx, hy - i, z, 'log_oak'); S.set(hx + i, hy, z, 'log_oak'); S.set(hx - i, hy, z, 'log_oak'); }
    for (let i = 2; i <= 5; i++) { S.set(hx + 1, hy + i, z, 'wool_white'); S.set(hx - 1, hy - i, z, 'wool_white'); S.set(hx + i, hy - 1, z, 'wool_white'); S.set(hx - i, hy + 1, z, 'wool_white'); }
  } },
  { id: 'fountain', name: 'Фонтан', note: 'Круглый фонтан с водой и светильниками', make: (S) => {
    const c = 4;
    S.disk(c, c, 4.4, 0, 'smoothstone');
    S.disk(c, c, 4.4, 1, 'stonebricks', 3.4);
    S.disk(c, c, 3.4, 1, 'water');
    for (let y = 1; y <= 3; y++) S.set(c, y, c, 'quartz');
    S.set(c, 4, c, 'water');
    S.set(c, 2, 0, 'glow'); S.set(c, 2, 8, 'glow'); S.set(0, 2, c, 'glow'); S.set(8, 2, c, 'glow');
  } },
  { id: 'pyramid', name: 'Пирамида', note: 'Ступенчатая пирамида из песчаника с тайником', make: (S) => {
    for (let k = 0; k <= 5; k++) S.ring(k, k, 12 - k, 12 - k, k, 'sandstone');
    S.set(6, 5, 6, 'sandstone'); S.set(6, 6, 6, 'gold');
    S.del(6, 0, 0); S.del(6, 1, 1);
    S.set(6, 0, 6, 'gold'); S.set(5, 0, 6, 'glow'); S.set(7, 0, 6, 'glow');
  } },
  { id: 'ship', name: 'Корабль', note: 'Парусник с мачтой и каютой на корме', make: (S) => {
    S.box(3, 0, 2, 11, 0, 2, 'planks_dark');
    S.box(2, 1, 1, 12, 1, 3, 'planks_dark');
    S.ring(1, 0, 13, 4, 2, 'planks_dark'); S.box(2, 2, 1, 12, 2, 3, 'planks_birch');
    S.ring(1, 0, 13, 4, 3, 'planks_dark');
    S.set(14, 2, 2, 'planks_dark'); S.set(14, 3, 2, 'planks_dark'); S.set(15, 3, 2, 'log_oak');
    S.box(2, 3, 1, 4, 5, 3, 'planks_dark'); S.set(4, 4, 2, 'glass'); S.set(2, 6, 2, 'torch', 2);
    for (let y = 3; y <= 12; y++) S.set(8, y, 2, 'log_oak');
    S.box(9, 5, 0, 9, 10, 4, 'wool_white'); S.box(9, 7, 0, 9, 7, 4, 'wool_red');
    S.set(8, 13, 2, 'wool_red'); S.set(8, 13, 3, 'wool_red');
  } },
  { id: 'castle', name: 'Замок', note: 'Крепость с башнями; ворота открывает рычаг', make: (S) => {
    for (let y = 0; y <= 4; y++) S.ring(0, 0, 14, 14, y, 'cobble');
    for (let x = 0; x <= 14; x += 2) { S.set(x, 5, 0, 'stonebricks'); S.set(x, 5, 14, 'stonebricks'); }
    for (let z = 0; z <= 14; z += 2) { S.set(0, 5, z, 'stonebricks'); S.set(14, 5, z, 'stonebricks'); }
    for (const [x0, z0] of [[-1, -1], [12, -1], [-1, 12], [12, 12]]) {
      for (let y = 0; y <= 7; y++) S.box(x0, y, z0, x0 + 3, y, z0 + 3, 'stonebricks');
      for (let z = z0; z <= z0 + 3; z++) for (let x = x0; x <= x0 + 3; x++) if ((x === x0 || x === x0 + 3 || z === z0 || z === z0 + 3) && (x + z) % 2 === 0) S.set(x, 8, z, 'stonebricks');
      S.set(x0 + 1, 8, z0 + 1, 'log_oak'); S.set(x0 + 1, 9, z0 + 1, 'log_oak'); S.set(x0 + 2, 9, z0 + 1, 'wool_red');
    }
    for (const x of [7, 8]) { S.del(x, 0, 0); S.del(x, 1, 0); S.door(x, 0, 0, 5); }
    S.set(6, 0, -1, 'lever', 2); S.set(7, 0, -1, 'wire'); S.set(8, 0, -1, 'wire');
    S.set(5, 2, -1, 'torch', 5); S.set(10, 2, -1, 'torch', 5);
  } },
  { id: 'bigtree', name: 'Дерево-великан', note: 'Огромный дуб с толстым стволом и ветвями', make: (S) => {
    const c = 6;
    for (let y = 0; y <= 11; y++) S.box(c, y, c, c + 1, y, c + 1, 'log_oak');
    for (const [x, z] of [[c - 1, c], [c + 2, c + 1], [c, c + 2], [c + 1, c - 1]]) S.set(x, 0, z, 'log_oak');
    const br = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    br.forEach(([dx, dz], k) => { for (let i = 1; i <= 3; i++) S.set(c + (dx > 0 ? 1 : 0) + dx * i, 8 + (k % 2) + (i > 2 ? 1 : 0), c + (dz > 0 ? 1 : 0) + dz * i, 'log_oak'); });
    for (let y = 9; y <= 15; y++) for (let z = c - 6; z <= c + 7; z++) for (let x = c - 6; x <= c + 7; x++) {
      const dx = (x - c - 0.5) / 5.6, dy = (y - 12) / 3.6, dz = (z - c - 0.5) / 5.6;
      const d = dx * dx + dy * dy + dz * dz;
      if (d <= 1 && !(d > 0.8 && hash3(x, y, z, 77) < 0.45) && !S.get(x, y, z)) S.set(x, y, z, 'leaves_oak');
    }
  } },
  { id: 'autodoor', name: 'Дверь с кнопкой', note: 'Механизм: кнопки и нажимные плиты открывают дверь', mech: true, make: (S) => {
    for (let y = 0; y <= 3; y++) S.box(0, y, 1, 6, y, 1, 'stonebricks');
    S.box(0, 4, 0, 6, 4, 2, 'smoothstone');
    S.del(3, 0, 1); S.del(3, 1, 1); S.door(3, 0, 1, 5);
    S.set(2, 1, 0, 'button', 5); S.set(4, 1, 2, 'button', 4);
    S.set(3, 0, 0, 'plate'); S.set(3, 0, 2, 'plate');
    S.set(1, 2, 0, 'torch', 5); S.set(5, 2, 0, 'torch', 5);
  } },
  { id: 'lamps', name: 'Фонари по рычагу', note: 'Механизм: рычаг, провод и лампы вдоль дорожки', mech: true, make: (S) => {
    S.set(0, 0, 2, 'lever', 2);
    for (let x = 1; x <= 11; x++) S.set(x, 0, 2, 'wire');
    for (const x of [2, 5, 8, 11]) { S.set(x, 0, 1, 'lamp'); S.set(x, 0, 3, 'lamp'); }
    S.set(12, 0, 2, 'lamp');
  } },
];
const BP = {};
for (const b of BLUEPRINTS) { b.cells = bpMake(b.make); b.size = bpSize(b.cells); BP[b.id] = b; }
