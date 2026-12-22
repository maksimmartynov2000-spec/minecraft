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
    // табличка с текстом: f = 2 — стоит на полу лицом к dir, иначе — висит на стене
    sign(x, y, z, f, text, dir) { m.set(x + ',' + y + ',' + z, [x, y, z, BID.sign, f === 2 ? 2 | signBits(dir === undefined ? 5 : dir) : f, text]); },
    // ступеньки лицом (низкой стороной) к f; up — перевёрнутые
    st(x, y, z, mat, f, up) { S.set(x, y, z, 'stairs_' + mat, f | (up ? UP : 0)); },
    sl(x, y, z, mat, up) { S.set(x, y, z, 'slab_' + mat, up ? UP : 0); },
    // кровать: изножье в (x, y, z), лицом к f; изголовье — с обратной стороны
    bed(x, y, z, key, f) { const d = DIRS[f ^ 1]; S.set(x, y, z, key, f); S.set(x + d[0], y, z + d[2], key, f | UP); },
    // двускатная крыша из ступенек, конёк вдоль z: стены x0…x1 × z0…z1, низ крыши на высоте y, свес over; wall — чем заложить щипцы
    gable(x0, x1, z0, z1, y, mat, wall, over) {
      const o = over === undefined ? 1 : over;
      for (let k = 0; k < 40; k++) {
        const xl = x0 - o + k, xr = x1 + o - k, yy = y + k;
        if (xl > xr) break;
        for (let z = z0 - o; z <= z1 + o; z++) {
          if (xl === xr) S.sl(xl, yy, z, mat);
          else { S.st(xl, yy, z, mat, 1); S.st(xr, yy, z, mat, 0); }
        }
        if (wall) for (let x = Math.max(xl + 1, x0); x <= Math.min(xr - 1, x1); x++) { S.set(x, yy, z0, wall); S.set(x, yy, z1, wall); }
      }
    },
    // четырёхскатная крыша: кольца ступенек к центру, наверху полублоки
    hip(x0, z0, x1, z1, y, mat) {
      for (let k = 0; k < 40; k++) {
        const a0 = x0 + k, a1 = x1 - k, b0 = z0 + k, b1 = z1 - k, yy = y + k;
        if (a0 > a1 || b0 > b1) break;
        if (a0 === a1 || b0 === b1) { for (let z = b0; z <= b1; z++) for (let x = a0; x <= a1; x++) S.sl(x, yy, z, mat); break; }
        for (let z = b0; z <= b1; z++) for (let x = a0; x <= a1; x++) {
          if (x !== a0 && x !== a1 && z !== b0 && z !== b1) continue;
          S.st(x, yy, z, mat, x === a0 ? 1 : x === a1 ? 0 : z === b0 ? 5 : 4);
        }
      }
    },
    // стены коробкой: кольцо x0…x1 × z0…z1 на высотах y0…y1, углы — corner (если задан)
    walls(x0, z0, x1, z1, y0, y1, key, corner) {
      for (let y = y0; y <= y1; y++) { S.ring(x0, z0, x1, z1, y, key); if (corner) for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) S.set(x, y, z, corner); }
    },
    // деревце: ствол высотой h от (x, y, z), крона — шар радиуса r (oak, birch, spruce — конусом, sakura — шире)
    tree(x, y, z, kind, h, r) {
      const log = 'log_' + kind, lv = 'leaves_' + kind;
      for (let k = 0; k < h; k++) S.set(x, y + k, z, log);
      const top = y + h, R = r || 2, Q = Math.ceil(R) + 1;
      for (let yy = top - 2; yy <= top + (kind === 'spruce' ? 3 : 1); yy++) for (let dz = -Q; dz <= Q; dz++) for (let dx = -Q; dx <= Q; dx++) {
        const rr = kind === 'spruce' ? Math.max(0.6, R - (yy - top + 2) * 0.6) : R + 0.4 - Math.abs(yy - top + 0.5) * (kind === 'sakura' ? 0.7 : 0.55);
        if (Math.hypot(dx, dz) <= rr && !S.get(x + dx, yy, z + dz)) S.set(x + dx, yy, z + dz, lv);
      }
    },
    // забор по кольцу (с калиткой: [x, z, ключ, грань])
    fence(x0, z0, x1, z1, y, key, gate) {
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || z === z0 || z === z1) S.set(x, y, z, key);
      if (gate) S.set(gate[0], y, gate[1], gate[2], gate[3]);
    },
  };
  // ---------- помощники версии 7 ----------
  // поставить другую заготовку углом в (x, y, z), повернув rot раз (и отразив mir); skip — какие ячейки пропустить
  S.put = (id, x, y, z, rot, mir, skip) => {
    const d = bpGet(id), a = d.cells.concat(d.items);
    for (const c of bpRotate(mir ? bpMirror(a) : a, rot || 0)) { if (skip && skip(c)) continue; const q = [x + c[0], y + c[1], z + c[2], c[3], c[4]]; if (c[5]) q.push(c[5]); m.set(q[0] + ',' + q[1] + ',' + q[2], q); }
  };
  S.clear = (x0, y0, z0, x1, y1, z1) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) S.del(x, y, z); };
  S.cyl = (cx, cz, r, y0, y1, key, inner) => { for (let y = y0; y <= y1; y++) S.disk(cx, cz, r, y, key, inner); };
  // шар (или купол, если y0 ограничен): inner — пустота внутри
  S.ball = (cx, cy, cz, r, key, inner, y0, ky) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r * (ky || 1)); y++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const d = Math.hypot(x - cx, (y - cy) / (ky || 1), z - cz); if (d <= r && (!inner || d > inner) && (y0 === undefined || y >= y0)) S.set(x, y, z, key);
    }
  };
  // отрезок кубиками
  S.line = (a, b, key, meta) => { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2])) || 1; for (let k = 0; k <= n; k++) S.set(Math.round(a[0] + (b[0] - a[0]) * k / n), Math.round(a[1] + (b[1] - a[1]) * k / n), Math.round(a[2] + (b[2] - a[2]) * k / n), key, meta); };
  // двускатная крыша с коньком вдоль x (S.gable — вдоль z)
  S.gablex = (x0, x1, z0, z1, y, mat, wall, over) => {
    const o = over === undefined ? 1 : over;
    for (let k = 0; k < 40; k++) {
      const a = z0 - o + k, b = z1 + o - k, yy = y + k;
      if (a > b) break;
      for (let x = x0 - o; x <= x1 + o; x++) { if (a === b) S.sl(x, yy, a, mat); else { S.st(x, yy, a, mat, 5); S.st(x, yy, b, mat, 4); } }
      if (wall) for (let z = Math.max(a + 1, z0); z <= Math.min(b - 1, z1); z++) { S.set(x0, yy, z, wall); S.set(x1, yy, z, wall); }
    }
  };
  // зеркально слева направо вокруг столбца cx: f(x, side) — side −1 и 1
  S.pair = (cx, dx, f) => { f(cx - dx, -1); f(cx + dx, 1); };
  fn(S);
  return normBp([...m.values()]);
}
// сдвинуть в (0, 0, 0) и упорядочить по слоям
function normBp(cells) {
  let mx = 1e9, my = 1e9, mz = 1e9;
  for (const c of cells) { mx = Math.min(mx, c[0]); my = Math.min(my, c[1]); mz = Math.min(mz, c[2]); }
  const out = cells.map((c) => (c[5] ? [c[0] - mx, c[1] - my, c[2] - mz, c[3], c[4], c[5]] : [c[0] - mx, c[1] - my, c[2] - mz, c[3], c[4]])); // c[5] — текст таблички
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
  return normBp(cells.map(([x, y, z, id, meta, text]) => {
    for (let k = 0; k < n; k++) { const t = x; x = -z; z = t; }
    return [x, y, z, id, rotMeta(id, meta, n), text];
  }));
}
// отразить слева направо (вместе с направлением дверей, ступенек, табличек)
const bpMirror = (cells) => normBp(cells.map(([x, y, z, id, meta, text]) => [-x, y, z, id, mirMeta(id, meta), text]));

// Грани: 0 +x, 1 −x, 4 +z, 5 −z. Перёд построек — сторона −z (z = 0), дверь смотрит наружу (5).
// Растения стоят на своей траве или земле внутри заготовки, кувшинки — на своей воде: так заготовку можно достроить где угодно.
const BLUEPRINTS = [
  { id: 'house', name: 'Домик', note: 'Дом с крышей из ступенек, кроватью, столом и садиком', make: (S) => {
    S.box(0, 0, 0, 8, 0, 8, 'cobble');
    for (let y = 1; y <= 4; y++) {
      S.ring(0, 0, 8, 8, y, 'planks_oak');
      for (const [x, z] of [[0, 0], [8, 0], [0, 8], [8, 8]]) S.set(x, y, z, 'log_oak');
    }
    for (const y of [2, 3]) {
      S.set(2, y, 0, 'pane', 5); S.set(6, y, 0, 'pane', 5);
      for (let x = 3; x <= 5; x++) S.set(x, y, 8, 'pane', 4);
      for (const z of [3, 5]) { S.set(0, y, z, 'pane', 1); S.set(8, y, z, 'pane', 0); }
    }
    S.door(4, 1, 0, 5);
    S.gable(0, 8, 0, 8, 5, 'roof', 'planks_oak');
    for (let z = 1; z <= 7; z++) { S.set(0, 5, z, 'planks_oak'); S.set(8, 5, z, 'planks_oak'); }
    S.set(4, 7, 0, 'pane', 5);
    S.set(3, 3, -1, 'torch', 5); S.set(5, 3, -1, 'torch', 5);
    // внутри
    S.bed(2, 1, 7, 'bed_red', 0);
    S.set(1, 1, 5, 'chest', 0);
    S.set(7, 1, 7, 'bookshelf'); S.set(7, 2, 7, 'bookshelf'); S.set(7, 1, 6, 'barrel');
    S.set(6, 1, 3, 'table'); S.set(6, 2, 3, 'candles');
    S.set(6, 1, 2, 'chair', 4); S.set(5, 1, 3, 'chair', 0);
    for (let z = 3; z <= 5; z++) for (let x = 2; x <= 4; x++) S.set(x, 1, z, 'carpet_red');
    S.set(1, 3, 1, 'painting_1', 4);
    // садик перед домом
    for (const x of [1, 2, 6, 7]) S.set(x, 0, -2, 'grass');
    S.set(1, 1, -2, 'tulip'); S.set(2, 1, -2, 'daisy'); S.set(6, 1, -2, 'cornflower'); S.set(7, 1, -2, 'peony');
    for (const z of [-1, -2]) S.sl(4, 0, z, 'smoothstone');
  } },
  { id: 'tower', name: 'Башня', note: 'Круглая каменная башня: лестница внутри, площадка с фонарями', make: (S) => {
    const c = 3;
    S.disk(c, c, 3.3, 0, 'smoothstone');
    for (let y = 1; y <= 13; y++) S.disk(c, c, 3.3, y, 'stonebricks', 2.2);
    for (const y of [4, 5, 9, 10]) { S.set(c, y, 0, 'pane', 5); S.set(0, y, c, 'pane', 1); S.set(6, y, c, 'pane', 0); }
    S.del(c, 1, 0); S.del(c, 2, 0); S.door(c, 1, 0, 5);
    S.disk(c, c, 4.3, 14, 'stonebricks');
    for (let y = 1; y <= 14; y++) { S.del(c, y, 5); S.set(c, y, 5, 'ladder', 5); }
    for (let z = -1; z <= 7; z++) for (let x = -1; x <= 7; x++) { const d = Math.hypot(x - c, z - c); if (d <= 4.3 && d > 3.3 && (x + z) % 2 === 0) S.set(x, 15, z, 'stonebricks'); }
    for (const [x, z] of [[c - 2, c - 1], [c + 2, c - 1], [c - 2, c + 2], [c + 2, c + 2]]) S.set(x, 15, z, 'lantern', 2);
    S.set(1, 1, 3, 'chest', 0);
    S.set(c - 1, 3, -1, 'torch', 5); S.set(c + 1, 3, -1, 'torch', 5);
  } },
  { id: 'bridge', name: 'Мост', note: 'Каменный мост с арками, оградой, фонарями и спусками', make: (S) => {
    for (const x of [0, 1, 7, 8, 9, 15, 16]) S.box(x, 0, 0, x, 3, 4, 'stonebricks');
    for (let x = 2; x <= 14; x++) if (x < 7 || x > 9) S.box(x, 3, 0, x, 3, 4, 'stonebricks');
    for (const x of [2, 6, 10, 14]) for (let z = 0; z <= 4; z++) S.st(x, 2, z, 'stonebricks', x === 2 || x === 10 ? 0 : 1, true);
    S.box(0, 4, 1, 16, 4, 3, 'planks_dark');
    for (let x = 0; x <= 16; x++) { S.set(x, 4, 0, 'stonebricks'); S.set(x, 4, 4, 'stonebricks'); S.set(x, 5, 0, 'wall_stonebricks'); S.set(x, 5, 4, 'wall_stonebricks'); }
    for (const x of [0, 4, 8, 12, 16]) for (const z of [0, 4]) S.set(x, 6, z, 'lantern', 2);
    // спуски по ступенькам с обеих сторон
    for (let k = 0; k < 5; k++) for (let z = 1; z <= 3; z++) {
      const h = 4 - k;
      for (let y = 0; y < h; y++) { S.set(-1 - k, y, z, 'stonebricks'); S.set(17 + k, y, z, 'stonebricks'); }
      S.st(-1 - k, h, z, 'stonebricks', 1); S.st(17 + k, h, z, 'stonebricks', 0);
    }
  } },
  { id: 'lighthouse', name: 'Маяк', note: 'Полосатый маяк с балконом и светом наверху', make: (S) => {
    const c = 3;
    S.disk(c, c, 3.4, 0, 'stonebricks'); S.disk(c, c, 3.4, 1, 'stonebricks', 2.3);
    for (let y = 2; y <= 14; y++) S.disk(c, c, 2.6, y, Math.floor((y - 2) / 3) % 2 ? 'wool_white' : 'wool_red', 1.5);
    S.del(c, 1, 0); S.door(c, 1, 0, 5); S.del(c, 2, 1);
    S.disk(c, c, 3.4, 15, 'smoothstone');
    for (let z = -1; z <= 7; z++) for (let x = -1; x <= 7; x++) { const d = Math.hypot(x - c, z - c); if (d <= 3.4 && d > 2.4) S.set(x, 16, z, 'fence_dark'); }
    for (let y = 16; y <= 18; y++) S.disk(c, c, 2.3, y, 'glass', 1.5);
    S.set(c, 16, c, 'glow'); S.set(c, 17, c, 'glow');
    S.disk(c, c, 2.3, 19, 'wool_red'); S.disk(c, c, 1.2, 20, 'wool_red'); S.set(c, 21, c, 'gold');
    S.set(c - 1, 1, -1, 'lantern', 2); S.set(c + 1, 1, -1, 'lantern', 2);
    S.set(c - 1, 0, -1, 'wall_cobble'); S.set(c + 1, 0, -1, 'wall_cobble');
  } },
  { id: 'windmill', name: 'Мельница', note: 'Ветряная мельница с крыльями, крыльцом и бочками', make: (S) => {
    S.box(0, 0, 0, 6, 1, 6, 'cobble');
    for (let y = 2; y <= 9; y++) { S.ring(1, 1, 5, 5, y, 'planks_dark'); for (const [x, z] of [[1, 1], [5, 1], [1, 5], [5, 5]]) S.set(x, y, z, 'log_oak'); }
    S.set(3, 5, 1, 'pane', 5); S.set(3, 6, 5, 'pane', 4); S.set(1, 5, 3, 'pane', 1); S.set(5, 5, 3, 'pane', 0);
    S.del(3, 2, 5); S.del(3, 3, 5); S.door(3, 2, 5, 4);
    S.hip(0, 0, 6, 6, 10, 'roof');
    // крылья спереди
    const z = -1, hx = 3, hy = 7;
    S.set(hx, hy, 0, 'log_oak'); S.set(hx, hy, z, 'log_oak');
    for (let i = 1; i <= 5; i++) { S.set(hx, hy + i, z, 'log_oak'); S.set(hx, hy - i, z, 'log_oak'); S.set(hx + i, hy, z, 'log_oak'); S.set(hx - i, hy, z, 'log_oak'); }
    for (let i = 2; i <= 5; i++) { S.set(hx + 1, hy + i, z, 'wool_white'); S.set(hx - 1, hy - i, z, 'wool_white'); S.set(hx + i, hy - 1, z, 'wool_white'); S.set(hx - i, hy + 1, z, 'wool_white'); }
    // крыльцо сзади
    S.set(3, 0, 7, 'cobble'); S.st(3, 1, 7, 'cobble', 4); S.st(3, 0, 8, 'cobble', 4);
    S.set(1, 2, 6, 'barrel'); S.set(5, 2, 6, 'hay'); S.set(5, 3, 6, 'hay');
    S.set(0, 2, 6, 'fence_oak'); S.set(0, 3, 6, 'lantern', 2); S.set(6, 2, 0, 'barrel'); S.set(0, 2, 0, 'pumpkin');
  } },
  { id: 'fountain', name: 'Фонтан', note: 'Площадка с фонтаном, скамейками и фонарями', make: (S) => {
    const c = 4;
    S.box(-1, 0, -1, 9, 0, 9, 'smoothstone');
    S.disk(c, c, 4.4, 1, 'stonebricks', 3.4);
    S.disk(c, c, 3.4, 1, 'water');
    for (let z = 0; z <= 8; z++) for (let x = 0; x <= 8; x++) { const d = Math.hypot(x - c, z - c); if (d <= 4.4 && d > 3.4) S.sl(x, 2, z, 'quartz'); }
    for (let y = 1; y <= 3; y++) S.set(c, y, c, 'quartz');
    S.set(c, 4, c, 'water');
    for (const [x, z] of [[-1, -1], [9, -1], [-1, 9], [9, 9]]) S.set(x, 1, z, 'streetlamp');
    for (let k = 3; k <= 5; k++) { S.st(k, 1, -1, 'planks_oak', 4); S.st(k, 1, 9, 'planks_oak', 5); S.st(-1, 1, k, 'planks_oak', 0); S.st(9, 1, k, 'planks_oak', 1); }
    for (const [x, z] of [[1, 0], [7, 0], [0, 7], [8, 7]]) S.set(x, 1, z, 'pot_flower');
  } },
  { id: 'pyramid', name: 'Пирамида', note: 'Ступенчатая пирамида с лестницей наверх и тайником', make: (S) => {
    for (let k = 0; k <= 5; k++) S.ring(k, k, 12 - k, 12 - k, k, 'sandstone');
    S.set(6, 5, 6, 'sandstone'); S.set(6, 6, 6, 'gold');
    S.del(6, 0, 0); S.del(6, 1, 1);
    S.set(6, 0, 6, 'gold'); S.set(5, 0, 6, 'candles'); S.set(7, 0, 6, 'candles');
    for (let k = 0; k <= 5; k++) S.st(6, k, 13 - k, 'sandstone', 4);
    for (const [x, z] of [[5, 5], [7, 5], [5, 7], [7, 7]]) S.set(x, 6, z, 'lantern', 2);
  } },
  { id: 'ship', name: 'Корабль', note: 'Парусник с мачтой, каютой, бочками и фонарём', make: (S) => {
    S.box(3, 0, 2, 11, 0, 2, 'planks_dark');
    S.box(2, 1, 1, 12, 1, 3, 'planks_dark');
    S.ring(1, 0, 13, 4, 2, 'planks_dark'); S.box(2, 2, 1, 12, 2, 3, 'planks_birch');
    S.fence(1, 0, 13, 4, 3, 'fence_dark');
    S.set(14, 2, 2, 'planks_dark'); S.st(14, 3, 2, 'planks_dark', 0); S.set(15, 3, 2, 'log_oak');
    S.box(2, 3, 1, 4, 5, 3, 'planks_dark'); S.set(4, 4, 2, 'pane', 0);
    S.sl(2, 6, 1, 'planks_dark'); S.sl(3, 6, 1, 'planks_dark'); S.sl(2, 6, 3, 'planks_dark'); S.sl(3, 6, 3, 'planks_dark'); S.sl(4, 6, 1, 'planks_dark'); S.sl(4, 6, 3, 'planks_dark');
    S.set(3, 6, 2, 'lantern', 2);
    for (let y = 3; y <= 12; y++) S.set(8, y, 2, 'log_oak');
    S.box(9, 5, 0, 9, 10, 4, 'wool_white'); S.box(9, 7, 0, 9, 7, 4, 'wool_red');
    S.set(8, 13, 2, 'wool_red'); S.set(8, 13, 3, 'wool_red');
    S.set(11, 3, 1, 'barrel'); S.set(11, 3, 3, 'barrel'); S.set(12, 3, 1, 'barrel'); S.set(6, 3, 1, 'chest', 4);
  } },
  { id: 'castle', name: 'Замок', note: 'Крепость с башнями и лестницей на стену; ворота открывает рычаг', make: (S) => {
    for (let y = 0; y <= 4; y++) S.ring(0, 0, 14, 14, y, 'cobble');
    for (let x = 0; x <= 14; x += 2) { S.set(x, 5, 0, 'stonebricks'); S.set(x, 5, 14, 'stonebricks'); }
    for (let z = 0; z <= 14; z += 2) { S.set(0, 5, z, 'stonebricks'); S.set(14, 5, z, 'stonebricks'); }
    for (const [x0, z0] of [[-1, -1], [12, -1], [-1, 12], [12, 12]]) {
      for (let y = 0; y <= 7; y++) S.box(x0, y, z0, x0 + 3, y, z0 + 3, 'stonebricks');
      for (let z = z0; z <= z0 + 3; z++) for (let x = x0; x <= x0 + 3; x++) if ((x === x0 || x === x0 + 3 || z === z0 || z === z0 + 3) && (x + z) % 2 === 0) S.set(x, 8, z, 'stonebricks');
      S.set(x0 + 1, 8, z0 + 1, 'log_oak'); S.set(x0 + 1, 9, z0 + 1, 'log_oak'); S.set(x0 + 2, 9, z0 + 1, 'wool_red');
      S.set(x0 + 2, 8, z0 + 2, 'lantern', 2);
    }
    for (const x of [7, 8]) { S.del(x, 0, 0); S.del(x, 1, 0); S.door(x, 0, 0, 5); }
    S.set(6, 0, -1, 'lever', 2); S.set(7, 0, -1, 'wire'); S.set(8, 0, -1, 'wire');
    S.set(5, 2, -1, 'torch', 5); S.set(10, 2, -1, 'torch', 5);
    for (let y = 0; y <= 4; y++) S.set(1, y, 7, 'ladder', 0);
    for (const x of [5, 9]) S.set(x, 2, 1, 'torch', 4);
    S.set(13, 0, 7, 'barrel'); S.set(13, 0, 8, 'barrel'); S.set(13, 0, 6, 'chest', 1);
  } },
  { id: 'bigtree', name: 'Дерево-великан', note: 'Огромный дуб с фонарями на ветвях и поляной цветов', make: (S) => {
    const c = 6;
    S.disk(c + 0.5, c + 0.5, 5, 0, 'grass');
    for (let y = 0; y <= 11; y++) S.box(c, y, c, c + 1, y, c + 1, 'log_oak');
    for (const [x, z] of [[c - 1, c], [c + 2, c + 1], [c, c + 2], [c + 1, c - 1]]) S.set(x, 1, z, 'log_oak');
    const br = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    br.forEach(([dx, dz], k) => {
      for (let i = 1; i <= 3; i++) S.set(c + (dx > 0 ? 1 : 0) + dx * i, 8 + (k % 2) + (i > 2 ? 1 : 0), c + (dz > 0 ? 1 : 0) + dz * i, 'log_oak');
      if (k % 2 === 0) S.set(c + (dx > 0 ? 1 : 0) + dx * 3, 8, c + (dz > 0 ? 1 : 0) + dz * 3, 'lantern', 3);
    });
    for (let y = 9; y <= 15; y++) for (let z = c - 6; z <= c + 7; z++) for (let x = c - 6; x <= c + 7; x++) {
      const dx = (x - c - 0.5) / 5.6, dy = (y - 12) / 3.6, dz = (z - c - 0.5) / 5.6;
      const d = dx * dx + dy * dy + dz * dz;
      if (d <= 1 && !(d > 0.8 && hash3(x, y, z, 77) < 0.45) && !S.get(x, y, z)) S.set(x, y, z, 'leaves_oak');
    }
    const fl = ['tulip', 'daisy', 'cornflower', 'peony', 'flower_red', 'flower_yellow'];
    let n = 0;
    for (let z = 0; z <= 13; z++) for (let x = 0; x <= 13; x++) {
      const q = S.get(x, 0, z);
      if (!q || q[3] !== BID.grass || S.get(x, 1, z)) continue;
      const h = hash3(x, 0, z, 91);
      if (h < 0.16) S.set(x, 1, z, fl[n++ % fl.length]); else if (h < 0.22) S.set(x, 1, z, 'mushroom_red');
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
  // ---------- с версии 2 ----------
  { id: 'gazebo', name: 'Беседка', note: 'Деревянная беседка с колоннами, люстрой и скамейками', make: (S) => {
    S.box(0, 0, 0, 6, 0, 6, 'planks_spruce');
    for (const [x, z] of [[0, 0], [6, 0], [0, 6], [6, 6]]) for (let y = 1; y <= 3; y++) S.set(x, y, z, 'column_marble');
    S.fence(0, 0, 6, 6, 1, 'fence_spruce');
    for (const [x, z] of [[0, 0], [6, 0], [0, 6], [6, 6]]) S.set(x, 1, z, 'column_marble');
    S.del(3, 1, 0); S.st(3, 0, -1, 'planks_spruce', 5);
    S.box(0, 4, 0, 6, 4, 6, 'planks_spruce');
    S.hip(-1, -1, 7, 7, 5, 'planks_dark');
    for (let k = 1; k <= 5; k += 4) for (let z = 2; z <= 4; z++) S.st(k, 1, z, 'planks_oak', k === 1 ? 0 : 1);
    S.set(3, 1, 3, 'table'); S.set(3, 2, 3, 'candles');
    S.set(3, 3, 3, 'chandelier');
    S.set(0, 4, -1, 'lantern', 3); S.set(6, 4, -1, 'lantern', 3);
  } },
  { id: 'well', name: 'Колодец', note: 'Каменный колодец под крышей с фонарём', make: (S) => {
    S.box(-1, 0, -1, 5, 0, 5, 'gravel');
    S.ring(0, 0, 4, 4, 1, 'mossy_cobble'); S.ring(0, 0, 4, 4, 2, 'cobble');
    S.box(1, 1, 1, 3, 2, 3, 'water');
    for (const x of [0, 4]) for (let y = 3; y <= 4; y++) S.set(x, y, 2, 'fence_oak');
    for (let x = -1; x <= 5; x++) { S.set(x, 5, 2, 'planks_oak'); S.st(x, 5, 1, 'planks_spruce', 5); S.st(x, 5, 3, 'planks_spruce', 4); S.st(x, 4, 0, 'planks_spruce', 5); S.st(x, 4, 4, 'planks_spruce', 4); S.sl(x, 6, 2, 'planks_spruce'); }
    S.set(2, 4, 2, 'lantern', 3);
    S.set(5, 1, -1, 'barrel');
  } },
  { id: 'market', name: 'Рынок', note: 'Три лавки с полосатыми навесами, товаром и фонарями', make: (S) => {
    S.box(-1, 0, 0, 13, 0, 5, 'smoothstone');
    const awn = [['wool_red', 'wool_white'], ['wool_blue', 'wool_white'], ['wool_yellow', 'wool_white']];
    const goods = [['pumpkin', 'pumpkin'], ['barrel', 'hay'], ['candles', 'pot_flower']];
    for (let k = 0; k < 3; k++) {
      const x0 = k * 5;
      for (const [x, z] of [[x0, 2], [x0 + 2, 2], [x0, 4], [x0 + 2, 4]]) for (let y = 1; y <= 2; y++) S.set(x, y, z, 'fence_oak');
      for (let z = 1; z <= 4; z++) for (let x = x0; x <= x0 + 2; x++) S.set(x, 3, z, awn[k][x % 2]);
      S.set(x0 + 1, 1, 2, 'table'); S.set(x0 + 1, 1, 4, 'chest', 5); S.set(x0 + 1, 2, 2, k === 2 ? 'candles' : 'lantern', 2);
      const [g1, g2] = goods[k];
      S.set(x0, 1, 3, g1 === 'candles' || g1 === 'pot_flower' ? 'barrel' : g1);
      S.set(x0 + 2, 1, 3, g2 === 'candles' || g2 === 'pot_flower' ? 'barrel' : g2);
      if (g2 === 'pot_flower') S.set(x0 + 2, 2, 3, 'pot_flower');
    }
    S.set(3, 1, 0, 'streetlamp'); S.set(9, 1, 0, 'streetlamp');
  } },
  { id: 'temple', name: 'Храм', note: 'Мраморный храм с колоннадой, ступенями и алтарём', make: (S) => {
    S.box(-1, 0, -1, 9, 0, 13, 'marble');
    for (let x = -1; x <= 9; x++) S.st(x, 0, -2, 'marble', 5);
    S.box(0, 1, 0, 8, 1, 12, 'marble_tiles');
    for (let x = 0; x <= 8; x++) S.st(x, 1, -1, 'marble', 5);
    for (let y = 2; y <= 6; y++) {
      for (const x of [0, 2, 4, 6, 8]) { S.set(x, y, 0, 'column_marble'); S.set(x, y, 12, 'column_marble'); }
      for (const z of [3, 6, 9]) { S.set(0, y, z, 'column_marble'); S.set(8, y, z, 'column_marble'); }
    }
    S.box(0, 7, 0, 8, 7, 12, 'quartz');
    S.gable(0, 8, 0, 12, 8, 'quartz', 'marble', 0);
    S.set(4, 2, 8, 'gold'); S.set(4, 3, 8, 'candles');
    S.set(3, 2, 8, 'pot_fern'); S.set(5, 2, 8, 'pot_fern');
    S.set(4, 6, 6, 'chandelier');
    for (const x of [1, 7]) S.set(x, 2, 1, 'lantern', 2);
  } },
  { id: 'garden', name: 'Сад с прудом', note: 'Пруд с кувшинками и камышом, сакура, цветы и скамейка', make: (S) => {
    S.box(0, 0, 0, 10, 0, 10, 'grass');
    S.disk(4.5, 5.5, 2.6, 0, 'water');
    S.fence(0, 0, 10, 10, 1, 'fence_oak', [5, 0, 'gate_oak', 5]);
    for (const [x, z] of [[3, 4], [5, 6], [4, 7]]) S.set(x, 1, z, 'lily');
    for (const [x, z] of [[2, 3], [7, 4], [7, 6], [2, 7], [3, 8]]) if (S.get(x, 0, z) && S.get(x, 0, z)[3] === BID.grass) S.set(x, 1, z, 'reeds');
    for (let z = 1; z <= 3; z++) S.set(5, 0, z, 'gravel');
    // сакура
    for (let y = 1; y <= 4; y++) S.set(8, y, 8, 'log_sakura');
    for (let y = 4; y <= 6; y++) for (let z = 6; z <= 10; z++) for (let x = 6; x <= 10; x++) {
      const d = Math.hypot(x - 8, (y - 5) * 1.4, z - 8);
      if (d <= 2.4 && !S.get(x, y, z) && !(y === 4 && d < 1.1)) S.set(x, y, z, 'leaves_sakura');
    }
    S.set(9, 1, 1, 'bush_flower'); S.set(1, 1, 9, 'bush'); S.set(1, 1, 1, 'bush');
    const fl = ['tulip', 'daisy', 'peony', 'cornflower'];
    [[2, 1], [3, 1], [7, 1], [8, 1], [1, 3], [1, 5], [9, 3], [9, 5]].forEach(([x, z], k) => S.set(x, 1, z, fl[k % 4]));
    for (let x = 6; x <= 8; x++) S.st(x, 1, 2, 'planks_oak', 4);
    S.set(9, 2, 9, 'lantern', 2); S.set(9, 1, 9, 'fence_oak');
  } },
  { id: 'cabin', name: 'Лесная хижина', note: 'Еловая хижина: печка, кровать, бочки и грибы у крыльца', make: (S) => {
    S.box(0, 0, 0, 6, 0, 5, 'planks_spruce');
    for (let y = 1; y <= 3; y++) {
      S.ring(0, 0, 6, 5, y, 'planks_spruce');
      for (const [x, z] of [[0, 0], [6, 0], [0, 5], [6, 5]]) S.set(x, y, z, 'log_spruce');
    }
    S.set(1, 2, 0, 'pane', 5); S.set(5, 2, 0, 'pane', 5); S.set(0, 2, 2, 'pane', 1); S.set(6, 2, 3, 'pane', 0);
    S.door(3, 1, 0, 5);
    S.gable(0, 6, 0, 5, 4, 'planks_spruce', 'planks_spruce');
    // печь с трубой
    S.set(5, 1, 4, 'cobble'); S.set(5, 2, 4, 'cobble'); for (let y = 3; y <= 7; y++) S.set(5, y, 5, 'cobble');
    for (let z = 1; z <= 4; z++) { S.set(0, 4, z, 'planks_spruce'); S.set(6, 4, z, 'planks_spruce'); }
    S.bed(2, 1, 4, 'bed_blue', 0);
    S.set(1, 1, 1, 'barrel'); S.set(3, 1, 4, 'chest', 5);
    S.set(4, 1, 2, 'table'); S.set(4, 2, 2, 'lantern', 2); S.set(3, 1, 2, 'chair', 0);
    S.set(2, 1, 2, 'carpet_brown'); S.set(2, 1, 3, 'carpet_brown');
    S.set(3, 3, 4, 'painting_2', 5);
    // крыльцо и полянка
    for (let x = 1; x <= 5; x++) S.sl(x, 0, -1, 'planks_spruce');
    S.box(-2, 0, -3, 8, 0, -2, 'grass');
    S.set(-1, 1, -2, 'mushroom_red'); S.set(0, 1, -3, 'mushroom_brown'); S.set(7, 1, -3, 'mushroom_brown'); S.set(8, 1, -2, 'pumpkin');
    for (let y = 1; y <= 4; y++) S.set(-2, y, -3, 'log_spruce');
    for (let y = 3; y <= 6; y++) for (let z = -5; z <= -1; z++) for (let x = -4; x <= 0; x++) {
      const r = 2.6 - (y - 3) * 0.6, d = Math.hypot(x + 2, z + 3);
      if (d <= r && !S.get(x, y, z)) S.set(x, y, z, 'leaves_spruce');
    }
  } },
  { id: 'twostory', name: 'Двухэтажный дом', note: 'Кирпичный дом: кухня внизу, спальня наверху, лестница', make: (S) => {
    S.box(0, 0, 0, 8, 0, 6, 'planks_dark');
    for (let y = 1; y <= 8; y++) {
      S.ring(0, 0, 8, 6, y, 'bricks');
      for (const [x, z] of [[0, 0], [8, 0], [0, 6], [8, 6]]) S.set(x, y, z, 'stonebricks');
    }
    S.box(1, 4, 1, 7, 4, 5, 'planks_oak');
    for (const y of [2, 6, 7]) for (const x of [2, 6]) { S.set(x, y, 0, 'pane', 5); S.set(x, y, 6, 'pane', 4); }
    S.set(0, 2, 3, 'pane', 1); S.set(8, 2, 3, 'pane', 0); S.set(0, 6, 3, 'pane', 1); S.set(8, 6, 3, 'pane', 0);
    S.door(4, 1, 0, 5); S.st(4, 0, -1, 'cobble', 5);
    S.set(4, 3, -1, 'torch', 5);
    S.box(1, 9, 1, 7, 9, 5, 'planks_oak'); for (let z = 1; z <= 5; z++) { S.set(0, 9, z, 'bricks'); S.set(8, 9, z, 'bricks'); }
    S.gable(0, 8, 0, 6, 9, 'roof', 'bricks');
    // лестница на второй этаж
    for (let y = 1; y <= 4; y++) { S.del(7, y, 5); S.set(7, y, 5, 'ladder', 5); }
    // кухня и гостиная
    S.set(2, 1, 3, 'table'); S.set(2, 2, 3, 'candles'); S.set(3, 1, 3, 'chair', 1); S.set(1, 1, 3, 'chair', 0);
    S.set(1, 1, 5, 'barrel'); S.set(2, 1, 5, 'barrel'); S.set(1, 1, 1, 'bookshelf'); S.set(1, 2, 1, 'bookshelf');
    S.set(6, 1, 1, 'chest', 4); S.set(5, 3, 5, 'painting_3', 5);
    // спальня
    S.bed(2, 5, 4, 'bed_red', 5); S.bed(4, 5, 4, 'bed_blue', 5);
    S.set(6, 5, 1, 'wardrobe', 4); S.set(1, 5, 1, 'pot_flower');
    for (let z = 2; z <= 3; z++) for (let x = 2; x <= 5; x++) S.set(x, 5, z, 'carpet_lightblue');
    S.set(4, 8, 3, 'chandelier');
  } },
  { id: 'fortwall', name: 'Крепостная стена', note: 'Стена с зубцами, воротами-калитками, лестницей и фонарями', make: (S) => {
    for (let y = 0; y <= 4; y++) S.box(0, y, 0, 16, y, 2, 'stonebricks');
    for (let y = 0; y <= 2; y++) for (let z = 0; z <= 2; z++) for (let x = 7; x <= 9; x++) S.del(x, y, z);
    for (let x = 7; x <= 9; x++) S.set(x, 0, 1, 'gate_spruce', 5);
    for (let z = 0; z <= 2; z++) { S.st(7, 2, z, 'stonebricks', 0, true); S.st(9, 2, z, 'stonebricks', 1, true); }
    for (let x = 0; x <= 16; x++) { if (x % 2 === 0) S.set(x, 5, 0, 'stonebricks'); if (x < 14) S.set(x, 5, 2, 'wall_stonebricks'); }
    for (const x of [0, 4, 8, 12]) S.set(x, 6, 2, 'lantern', 2);
    // лестница на стену изнутри
    for (let k = 0; k <= 4; k++) { for (let y = 0; y < k; y++) S.set(11 + k, y, 3, 'stonebricks'); S.st(11 + k, k, 3, 'stonebricks', 1); }
    for (const x of [3, 13]) { S.set(x, 3, -1, 'wool_red'); S.set(x, 2, -1, 'wool_red'); S.set(x, 1, -1, 'wool_yellow'); }
    S.set(5, 2, -1, 'torch', 5); S.set(11, 2, -1, 'torch', 5);
  } },
  { id: 'plaza', name: 'Площадь с фонарями', note: 'Мощёная площадь: колонна, скамейки, клумбы и фонари', make: (S) => {
    for (let z = 0; z <= 12; z++) for (let x = 0; x <= 12; x++) {
      const d = Math.max(Math.abs(x - 6), Math.abs(z - 6));
      S.set(x, 0, z, d % 3 === 0 ? 'marble_tiles' : (x + z) % 2 ? 'smoothstone' : 'stone');
    }
    S.set(6, 1, 6, 'column_marble'); S.set(6, 2, 6, 'column_marble'); S.set(6, 3, 6, 'column_marble'); S.set(6, 4, 6, 'gold');
    for (const [x, z] of [[5, 5], [7, 5], [5, 7], [7, 7]]) S.set(x, 1, z, 'candles');
    for (const [x, z] of [[0, 0], [12, 0], [0, 12], [12, 12], [6, 0], [0, 6], [12, 6], [6, 12]]) S.set(x, 1, z, 'streetlamp');
    for (const k of [4, 8]) { S.st(k, 1, 2, 'planks_dark', 4); S.st(k, 1, 10, 'planks_dark', 5); S.st(2, 1, k, 'planks_dark', 0); S.st(10, 1, k, 'planks_dark', 1); }
    for (const [x, z] of [[2, 2], [10, 2], [2, 10], [10, 10]]) {
      S.set(x, 0, z, 'grass'); S.set(x, 1, z, 'bush_flower');
      for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { S.set(x + dx, 0, z + dz, 'grass'); S.set(x + dx, 1, z + dz, ['tulip', 'daisy', 'peony', 'cornflower'][(dx + 2 * dz + 3) % 4]); }
    }
  } },
  { id: 'teahouse', name: 'Чайный домик', note: 'Домик у сакуры: бумажные стены, циновки, каменные фонари', make: (S) => {
    S.box(0, 0, 0, 8, 0, 6, 'cobble');
    S.box(1, 1, 1, 7, 1, 5, 'planks_birch');
    for (let y = 2; y <= 4; y++) {
      for (let x = 1; x <= 7; x++) { S.set(x, y, 1, x % 3 === 1 ? 'log_spruce' : 'wool_white'); S.set(x, y, 5, x % 3 === 1 ? 'log_spruce' : 'wool_white'); }
      for (let z = 2; z <= 4; z++) { S.set(1, y, z, 'wool_white'); S.set(7, y, z, 'wool_white'); }
    }
    S.del(4, 2, 1); S.del(4, 3, 1); S.door(4, 2, 1, 5); S.st(4, 1, 0, 'planks_birch', 5);
    S.box(1, 5, 1, 7, 5, 5, 'planks_spruce');
    S.hip(0, 0, 8, 6, 6, 'roof');
    for (let x = 3; x <= 5; x++) S.st(x, 0, -1, 'cobble', 5);
    for (let z = 2; z <= 4; z++) for (let x = 2; x <= 6; x++) S.set(x, 2, z, (x + z) % 2 ? 'carpet_lime' : 'carpet_green');
    S.sl(4, 2, 3, 'planks_dark', true); S.set(4, 3, 3, 'candles');
    S.set(2, 2, 2, 'pot_fern'); S.set(6, 2, 2, 'pot_fern');
    // каменные фонари и сакура
    for (const x of [-1, 9]) { S.set(x, 1, -2, 'wall_stonebricks'); S.set(x, 2, -2, 'lantern', 2); S.set(x, 0, -2, 'cobble'); }
    S.box(10, 0, 2, 14, 0, 6, 'grass');
    for (let y = 1; y <= 4; y++) S.set(12, y, 4, 'log_sakura');
    for (let y = 4; y <= 6; y++) for (let z = 1; z <= 7; z++) for (let x = 9; x <= 15; x++) {
      const d = Math.hypot(x - 12, (y - 5) * 1.5, z - 4);
      if (d <= 2.6 && !S.get(x, y, z) && !(y === 4 && d < 1.1)) S.set(x, y, z, 'leaves_sakura');
    }
    S.set(10, 1, 6, 'peony'); S.set(14, 1, 2, 'tulip'); S.set(13, 1, 6, 'bush_flower');
  } },
  { id: 'veggies', name: 'Огород', note: 'Грядки с тыквами и цветами, канавка с водой, пугало', make: (S) => {
    S.box(0, 0, 0, 10, 0, 8, 'grass');
    for (let x = 1; x <= 9; x++) S.set(x, 0, 4, 'water');
    for (const z of [2, 3, 5, 6]) for (let x = 1; x <= 9; x++) S.set(x, 0, z, 'dirt');
    for (let x = 1; x <= 9; x += 2) { S.set(x, 1, 2, 'pumpkin'); S.set(x, 1, 6, 'pumpkin'); }
    for (let x = 2; x <= 8; x += 2) { S.set(x, 1, 3, 'daisy'); S.set(x, 1, 5, 'tulip'); }
    for (let x = 1; x <= 9; x += 4) S.set(x, 1, 4, 'lily');
    S.fence(0, 0, 10, 8, 1, 'fence_oak', [5, 0, 'gate_oak', 5]);
    S.set(0, 2, 0, 'lantern', 2); S.set(10, 2, 0, 'lantern', 2);
    // пугало
    S.set(9, 1, 7, 'fence_oak'); S.set(9, 2, 7, 'hay'); S.set(9, 3, 7, 'jack', 5);
    S.set(1, 1, 7, 'barrel'); S.set(2, 1, 7, 'chest', 5); S.set(3, 1, 7, 'hay');
  } },
  { id: 'pier', name: 'Пристань', note: 'Причал на сваях: перила, фонари, бочки и лестница к воде', make: (S) => {
    for (const x of [0, 4, 8, 12]) for (const z of [0, 3]) for (let y = 0; y <= 2; y++) S.set(x, y, z, 'log_spruce');
    for (const z of [1, 2]) for (let y = 0; y <= 2; y++) S.set(12, y, z, 'log_spruce');
    S.box(0, 3, 0, 12, 3, 3, 'planks_spruce');
    for (let x = 1; x <= 12; x++) { S.set(x, 4, 0, 'fence_spruce'); S.set(x, 4, 3, 'fence_spruce'); }
    for (const x of [4, 8, 12]) for (const z of [0, 3]) S.set(x, 5, z, 'lantern', 2);
    for (let y = 0; y <= 3; y++) S.set(13, y, 1, 'ladder', 0);
    S.set(10, 4, 1, 'barrel'); S.set(10, 4, 2, 'barrel'); S.set(11, 4, 2, 'chest', 1); S.set(9, 4, 2, 'hay');
    for (let k = 0; k < 4; k++) for (const z of [1, 2]) { for (let y = 0; y < 3 - k; y++) S.set(-1 - k, y, z, 'planks_spruce'); S.st(-1 - k, 3 - k, z, 'planks_spruce', 1); }
  } },
];
// разделы справочника
const BP_SECS = [
  { id: 'home', name: 'Дома' }, { id: 'town', name: 'Город' }, { id: 'nature', name: 'Природа и море' }, { id: 'castle', name: 'Замки' },
  { id: 'marks', name: 'Чудеса света' }, { id: 'fairy', name: 'Сказка и Восток' }, { id: 'trans', name: 'Транспорт' }, { id: 'big', name: 'Кварталы' }, { id: 'mech', name: 'Механизмы' }, { id: 'sets', name: 'Наборы' },
];
// «Мои» — заготовки, сохранённые самим игроком (43-tools.js); раздел виден, когда в нём что-то есть
const BP_MINE = { id: 'mine', name: 'Мои' };
const BP_SEC_V2 = { house: 'home', cabin: 'home', twostory: 'home', bridge: 'town', fountain: 'town', market: 'town', plaza: 'town', well: 'town',
  lighthouse: 'nature', windmill: 'nature', ship: 'nature', gazebo: 'nature', garden: 'nature', veggies: 'nature', pier: 'nature',
  tower: 'castle', pyramid: 'castle', castle: 'castle', temple: 'castle', fortwall: 'castle', bigtree: 'fairy', teahouse: 'fairy', autodoor: 'mech', lamps: 'mech' };
for (const b of BLUEPRINTS) b.sec = BP_SEC_V2[b.id];
const BP = {};
// Ячейки считаются при первом обращении (d.cells, d.size, d.items): построек много, а на экране — десяток.
// items — жители, животные, паровозики: в заготовке они записаны как блоки-предметы, а встают, когда постройка готова.
function bpLazy(b) {
  const calc = () => { bpPut(b, bpMake(b.make)); return b; };
  for (const k of ['cells', 'size', 'items']) Object.defineProperty(b, k, { configurable: true, enumerable: true, get: () => calc()[k] });
  return b;
}
function bpPut(b, all) {
  const s = bpSplit(all);
  for (const [k, v] of [['cells', s[0]], ['items', s[1]], ['size', bpSize(s[0])]]) Object.defineProperty(b, k, { value: v, writable: true, configurable: true, enumerable: true });
}
// ячейки сетки и предметы — отдельно
function bpSplit(all) {
  const it = all.filter((c) => BL[c[3]].item);
  return it.length ? [all.filter((c) => !BL[c[3]].item), it] : [all, it];
}
function bpIndex() { for (const b of BLUEPRINTS) if (!BP[b.id]) BP[b.id] = bpLazy(b); }
bpIndex();
