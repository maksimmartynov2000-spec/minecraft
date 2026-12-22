// ===================== Заготовки версии 7: город, часть вторая =====================
BLUEPRINTS.push(
  { id: 'skyscraper', sec: 'town', sink: 1, name: 'Небоскрёб', note: 'Девять этажей стекла и стали уступами, лифт до крыши, офисы, холл с водой и шпиль с огоньком', mech: true, make: (S) => {
    S.box(-2, 0, -4, 14, 0, 14, 'paving'); S.box(0, 0, 0, 12, 0, 12, 'marble_tiles');
    const lvl = [[0, 12, 0, 4], [1, 11, 4, 8], [2, 10, 8, 9]]; // край, край, с какого этажа, по какой
    for (const [a, b, k0, k1] of lvl) for (let k = k0; k < k1; k++) {
      const f = k * 4; S.box(a, f, a, b, f, b, k ? 'planks_birch' : 'marble_tiles'); S.ring(a, a, b, b, f, 'steel');
      S.walls(a, a, b, b, f + 1, f + 3, 'glass_blue', 'steel'); for (let y = f + 1; y <= f + 3; y++) for (const q of [a + 3, 6, b - 3]) { S.set(q, y, a, 'steel'); S.set(q, y, b, 'steel'); S.set(a, y, q, 'steel'); S.set(b, y, q, 'steel'); }
    }
    for (const [a, b, , k1] of lvl) { S.box(a, k1 * 4, a, b, k1 * 4, b, 'smoothstone'); S.ring(a, a, b, b, k1 * 4, 'steel'); }
    for (const [a, b, y] of [[0, 12, 17], [1, 11, 33]]) S.ring(a, a, b, b, y, 'railing'); for (const q of [1, 11]) { S.box(1, 16, 0, 11, 16, 0, 'steel'); }
    // уступы: на террасах кусты
    for (const q of [2, 10]) { S.set(q, 16, 0, 'planter_mix'); S.set(0, 16, q, 'planter_mix'); S.set(12, 16, q, 'planter_mix'); }
    for (const [a, b, k0] of lvl.slice(1)) { S.box(a + 1, k0 * 4, a + 1, b - 1, k0 * 4, b - 1, 'planks_birch'); S.walls(a, a, b, b, k0 * 4 + 1, k0 * 4 + 3, 'glass_blue', 'steel'); for (let y = k0 * 4 + 1; y <= k0 * 4 + 3; y++) for (const q of [a + 3, 6, b - 3]) { S.set(q, y, a, 'steel'); S.set(q, y, b, 'steel'); S.set(a, y, q, 'steel'); S.set(b, y, q, 'steel'); } }
    // вход
    for (let x = 5; x <= 7; x++) for (let y = 1; y <= 3; y++) S.set(x, y, 0, 'glass'); S.door(6, 1, 0, 5); S.box(4, 4, -2, 8, 4, -1, 'steel'); for (const x of [4, 8]) for (let y = 1; y <= 3; y++) S.set(x, y, -2, 'column_marble');
    S.set(2, 1, 4, 'counter', 0); S.set(2, 1, 5, 'counter', 0); S.set(2, 2, 4, 'laptop', 1); S.set(9, 1, 2, 'csofa_gray', 4); S.set(10, 1, 2, 'csofa_gray', 4); S.set(9, 1, 4, 'cafe_table'); S.box(8, 0, 7, 10, 0, 9, 'water'); S.set(9, 0, 8, 'fountain'); S.set(3, 1, 9, 'pot_fern'); S.set(4, 1, 1, 'pot_fern'); S.set(8, 1, 1, 'pot_fern');
    // лифт в середине: шахта с дверями на каждом этаже
    for (let k = 0; k < 9; k++) { const f = k * 4; S.del(6, f, 8); for (let y = f + 1; y <= f + 3; y++) { S.set(5, y, 8, 'smoothstone'); S.set(7, y, 8, 'smoothstone'); S.set(6, y, 9, 'smoothstone'); } S.set(6, f + 3, 7, 'smoothstone'); S.set(5, f + 2, 7, 'button', 5); }
    S.set(6, 0, 8, 'lift'); for (let k = 0; k < 9; k++) for (let y = 1; y <= 2; y++) S.del(6, k * 4 + y, 7);
    // этажи: столы, переговорные, кухня
    for (let k = 1; k < 9; k++) {
      const f = k * 4 + 1, a = k < 4 ? 0 : k < 8 ? 1 : 2, b = 12 - a;
      if (k === 8) { S.set(4, f, 3, 'csofa_gray', 4); S.set(5, f, 3, 'csofa_gray', 4); S.set(8, f, 3, 'telescope', 5); S.set(3, f, 8, 'pot_fern'); S.set(9, f, 8, 'bar'); S.set(9, f, 7, 'bar'); S.set(9, f + 1, 7, 'cups'); S.set(8, f, 7, 'stool'); continue; }
      for (const x of [a + 2, b - 2]) { S.set(x, f, a + 2, 'desk', 4); S.set(x, f + 1, a + 2, 'laptop', 5); S.set(x, f, a + 3, 'chair', 5); }
      if (k % 2) { S.set(a + 2, f, b - 3, 'desk', 5); S.set(a + 2, f + 1, b - 3, 'laptop', 4); S.set(a + 2, f, b - 2, 'chair', 5); S.set(b - 2, f, b - 3, 'desk', 5); S.set(b - 2, f + 1, b - 3, 'bookstack'); S.set(b - 2, f, b - 2, 'chair', 5); }
      else { S.set(b - 2, f, 8, 'table'); S.set(b - 2, f, 9, 'table'); S.set(b - 3, f, 9, 'chair', 0); S.set(b - 1, f, 8, 'chair', 1); S.set(a + 1, f, 9, 'counter', 0); S.set(a + 1, f + 1, 9, 'coffee_machine', 0); S.set(a + 1, f, 8, 'fridge', 0); }
      S.set(b - 1, f, a + 1, 'pot_fern'); S.set(4, f + 2, 4, 'lantern', 3); S.set(8, f + 2, 4, 'lantern', 3);
    }
    // крыша: выход лифта и шпиль
    S.box(4, 37, 7, 8, 39, 10, 'steel'); S.ring(2, 2, 10, 10, 37, 'railing'); S.box(5, 40, 8, 7, 40, 10, 'steel'); S.set(6, 41, 9, 'steel'); S.set(6, 42, 9, 'glow');
    for (const x of [-1, 13]) { S.set(x, 0, -2, 'grass'); S.tree(x, 1, -2, 'birch', 3, 1); S.set(x, 1, 4, 'streetlamp'); } S.set(2, 1, -2, 'bench', 5); S.set(10, 1, -2, 'bench', 5);
    S.set(5, 1, -3, 'man', 5); S.set(3, 1, 5, 'woman', 0); S.set(9, 5, 5, 'man', 5); S.set(3, 21, 5, 'woman', 5);
  } },
  { id: 'apartments', sec: 'town', sink: 1, name: 'Многоэтажка', note: 'Пять этажей с балконами и подъездом, на каждом — квартира с кухней, кроватью и диваном. Во дворе качели и лавочки', make: (S) => {
    S.box(-2, 0, -7, 18, 0, 9, 'grass'); S.box(7, 0, -7, 9, 0, -1, 'paving'); S.box(-2, 0, -7, 18, 0, -7, 'paving');
    bpShell(S, { x0: 0, z0: 0, x1: 16, z1: 7, n: 5, h: 4, wall: 'concrete_white', corner: 'concrete_lightgray', band: 'concrete_orange', base: 'stonebricks', floor: 'parquet', roof: 'smoothstone', edge: 'concrete_lightgray', w: (i, L, s) => s === 5 && [2, 3, 5, 11, 13, 14].includes(i) });
    for (let k = 0; k < 5; k++) {
      const f = k * 4;
      // лестничная клетка посередине
      S.box(6, f + 1, 1, 6, f + 3, 6, 'plaster_cream'); S.box(10, f + 1, 1, 10, f + 3, 6, 'plaster_cream'); S.door(6, f + 1, 2, 1); S.door(10, f + 1, 2, 0); S.set(8, f + 3, 1, 'lantern', 3); if (k) { S.set(8, f + 2, 0, 'stained_2'); S.set(8, f + 1, 0, 'stained_2'); }
      if (k < 4) { for (let q = 0; q < 4; q++) S.del(k % 2 ? 9 : 7, f + 4, 3 + q); bpStairs(S, k % 2 ? 9 : 7, f + 1, k % 2 ? 6 : 3, 0, k % 2 ? -1 : 1, 4, 'smoothstone'); }
      // балконы
      if (k) for (const [a, b] of [[2, 4], [12, 14]]) { S.box(a, f, -1, b, f, -1, 'smoothstone'); S.box(a, f + 1, -1, b, f + 1, -1, k % 2 ? 'railing' : 'fence_white'); S.door(a + 1, f + 1, 0, 5); if (k % 2) S.set(a, f + 1, -1, 'planter_red'); }
      // квартиры: слева и справа зеркально
      for (const [q, s] of [[0, 1], [16, -1]]) {
        const X = (v) => q + s * v, F = (v) => (v === 0 || v === 1 ? (s > 0 ? v : v ^ 1) : v);
        S.bed(X(1), f + 1, 5, ['bed_red', 'bed_blue', 'bed_green', 'bed_white', 'bed_pink'][(k + (q ? 2 : 0)) % 5], 5); S.set(X(2), f + 1, 6, 'nightstand', 5); S.set(X(2), f + 2, 6, 'tablelamp'); S.set(X(1), f + 1, 2, 'wardrobe', F(0));
        S.set(X(4), f + 1, 6, 'stove', 5); S.set(X(5), f + 1, 6, 'sink', 5); S.set(X(3), f + 1, 6, 'fridge', 5); S.set(X(5), f + 1, 4, 'table'); S.set(X(4), f + 1, 4, 'chair', F(0)); S.set(X(3), f + 3, 3, 'lantern', 3); if (k % 2) S.set(X(1), f + 1, 1, 'pot_fern');
      }
    }
    S.door(8, 1, 0, 5); S.set(8, 3, 0, 'glass'); S.box(6, 4, -2, 10, 4, -1, 'concrete_orange'); for (const x of [6, 10]) for (let y = 1; y <= 3; y++) S.set(x, y, -2, 'column_stone'); S.sign(9, 2, -1, 5, 'Подъезд 1');
    S.set(3, 21, 3, 'solar', 5); S.set(5, 21, 3, 'solar', 5); S.box(7, 21, 3, 9, 23, 5, 'concrete_lightgray'); S.set(13, 21, 4, 'chimney');
    // двор
    for (const x of [0, 16]) S.tree(x, 1, -4, 'oak', 4, 2); S.set(5, 1, -3, 'bench', 5); S.set(4, 1, -3, 'bench', 5); S.set(11, 1, -3, 'bush_flower'); S.set(6, 1, -5, 'streetlamp'); S.set(10, 1, -5, 'streetlamp'); S.set(12, 1, -5, 'bicycle', 0); S.set(5, 1, -1, 'bush'); S.set(11, 1, -1, 'bush'); for (const x of [0, 1, 15, 16]) bpFlower(S, x, 1, -1);
    for (const x of [2, 4]) for (let y = 1; y <= 3; y++) S.set(x, y, -5, 'fence_oak'); for (let x = 2; x <= 4; x++) S.set(x, 4, -5, 'planks_oak'); S.set(3, 3, -5, 'swing', 3) ;
    S.set(4, 1, -4, 'kid', 5); S.set(8, 1, -4, 'woman', 5); S.set(4, 1, 2, 'man', 0); S.set(13, 5, 3, 'woman', 5);
  } },
  { id: 'hotel', sec: 'town', sink: 1, name: 'Гостиница', note: 'Холл с пианино и стойкой, номера с балконами, красная дорожка у входа и терраса на крыше', make: (S) => {
    S.box(-2, 0, -6, 18, 0, 10, 'paving'); for (let z = -6; z <= 2; z++) S.set(8, 0, z, 'wool_red');
    bpShell(S, { x0: 0, z0: 0, x1: 16, z1: 9, n: 4, h: 5, wall: 'plaster_peach', corner: 'quartz', band: 'quartz', floor: 'parquet', roof: 'planks_birch', edge: 'balustrade', hi: 3, w: (i, L, s) => (s === 5 ? i % 4 === 2 && i !== 8 && i !== 8 : i === 3 || i === 6) });
    for (let z = -6; z <= 6; z++) S.set(8, 0, z, 'wool_red');
    // портик
    for (const x of [5, 11]) for (let y = 1; y <= 4; y++) S.set(x, y, -3, 'column_marble'); S.box(4, 5, -4, 12, 5, -1, 'quartz'); S.ring(4, -4, 12, -1, 6, 'balustrade'); S.door(8, 1, 0, 5); S.box(7, 1, 0, 7, 3, 0, 'glass'); S.box(9, 1, 0, 9, 3, 0, 'glass'); S.set(8, 3, 0, 'glass'); S.sign(8, 5, -5, 5, 'ГРАНД-ОТЕЛЬ'); for (const x of [6, 10]) S.set(x, 5, -5, 'sconce', 5); S.set(8, 4, -2, 'chandelier');
    for (const x of [6, 10]) S.set(x, 1, -1, 'planter_red');
    // холл
    for (const x of [6, 7, 9, 10]) S.set(x, 1, 7, 'counter', 5); S.set(7, 2, 7, 'laptop', 4); S.set(9, 2, 7, 'schoolbell'); S.set(3, 1, 3, 'piano', 4); S.set(3, 1, 4, 'stool'); S.set(13, 1, 2, 'csofa_red', 4); S.set(14, 1, 2, 'csofa_red', 4); S.set(13, 1, 4, 'cafe_table'); S.set(13, 2, 4, 'vase_blue'); S.set(1, 1, 1, 'pot_fern'); S.set(15, 1, 1, 'pot_fern'); S.set(5, 4, 4, 'chandelier'); S.set(11, 4, 4, 'chandelier'); S.set(15, 1, 6, 'clock_tall', 1); S.set(1, 1, 6, 'aquarium');
    for (let k = 0; k < 3; k++) { const f = k * 5; if (k % 2) bpStairs(S, 5, f + 1, 8, -1, 0, 5, 'planks_dark'); else bpStairs(S, 1, f + 1, 8, 1, 0, 5, 'planks_dark'); }
    // номера: по два на этаж спереди, коридор сзади
    for (let k = 1; k < 4; k++) {
      const f = k * 5; S.box(1, f + 1, 6, 15, f + 4, 6, 'plaster_cream'); S.box(8, f + 1, 1, 8, f + 4, 5, 'plaster_cream'); S.door(6, f + 1, 6, 4); S.door(10, f + 1, 6, 4);
      S.bed(3, f + 1, 4, k % 2 ? 'bed_blue' : 'bed_red', 5); S.bed(13, f + 1, 4, k % 2 ? 'bed_green' : 'bed_white', 5); for (const x of [2, 14]) { S.set(x, f + 1, 5, 'nightstand', 5); S.set(x, f + 2, 5, 'tablelamp'); } S.set(6, f + 1, 1, 'desk', 4); S.set(10, f + 1, 1, 'desk', 4); S.set(6, f + 2, 1, 'tv', 4) ; S.set(10, f + 2, 1, 'tv', 4); S.set(1, f + 1, 1, 'armchair', 0); S.set(15, f + 1, 1, 'armchair', 1); S.set(4, f + 4, 3, 'lantern', 3); S.set(12, f + 4, 3, 'lantern', 3); for (const x of [8, 13]) S.set(x, f + 3, 7, 'sconce', 4); S.set(15, f + 1, 8, 'pot_flower');
      for (const c of [2, 6, 10, 14]) { S.box(c - 1, f, -1, c + 1, f, -1, 'quartz'); S.box(c - 1, f + 1, -1, c + 1, f + 1, -1, 'balustrade'); S.door(c, f + 1, 0, 5); S.set(c, f + 3, 0, 'glass'); }
    }
    S.box(4, 5, -4, 12, 5, -1, 'quartz'); S.set(8, 5, -5, 'sign', 5); S.sign(8, 5, -5, 5, 'ГРАНД-ОТЕЛЬ');
    // терраса на крыше
    for (let y = 21; y <= 23; y++) for (const [x, z] of [[2, 2], [2, 6], [6, 2], [6, 6]]) S.set(x, y, z, 'fence_white'); S.box(1, 24, 1, 7, 24, 7, 'planks_birch'); S.set(4, 23, 4, 'paper_lantern', 3); S.set(4, 21, 4, 'cafe_table'); S.set(3, 21, 4, 'cafe_chair', 0); S.set(5, 21, 4, 'cafe_chair', 1); for (const x of [10, 12, 14]) { S.set(x, 21, 4, 'sunbed', 5); } S.set(11, 21, 5, 'umbrella_red'); S.set(13, 21, 5, 'umbrella_blue'); for (const x of [2, 14]) S.set(x, 21, 1, 'planter_mix');
    for (const x of [-1, 17]) { S.set(x, 1, -5, 'streetlamp'); S.set(x, 0, -2, 'grass'); bpPalm(S, x, 1, -2, 5); }
    S.set(7, 1, -5, 'man', 5); S.set(8, 1, 8, 'woman', 5); S.set(12, 1, 3, 'man', 1); S.set(4, 21, 6, 'woman', 5);
  } },
  { id: 'stadium', sec: 'town', sink: 1, name: 'Стадион', note: 'Зелёное поле с разметкой и воротами, трибуны с креслами вокруг, прожекторы и табло', make: (S) => {
    const X = 34, Z = 24; S.box(0, 0, 0, X, 0, Z, 'concrete_lightgray');
    S.box(6, 0, 6, X - 6, 0, Z - 6, 'grass'); for (let x = 6; x <= X - 6; x++) if ((x >> 1) % 2) for (let z = 6; z <= Z - 6; z++) S.set(x, 0, z, 'wool_green');
    S.ring(7, 7, X - 7, Z - 7, 0, 'concrete_white'); for (let z = 7; z <= Z - 7; z++) S.set(17, 0, z, 'concrete_white'); S.disk(17, 12, 3, 0, 'concrete_white', 2); for (const x of [7, X - 7]) { const d = x < 17 ? 1 : -1; for (let k = 0; k <= 4; k++) { S.set(x + d * k, 0, 9, 'concrete_white'); S.set(x + d * k, 0, 15, 'concrete_white'); } for (let z = 9; z <= 15; z++) S.set(x + d * 4, 0, z, 'concrete_white'); }
    for (const x of [6, X - 6]) { for (const z of [10, 14]) for (let y = 1; y <= 2; y++) S.set(x, y, z, 'fence_white'); for (let z = 10; z <= 14; z++) S.set(x, 3, z, 'concrete_white'); }
    // трибуны ступенями по четырём сторонам
    const col = ['blue', 'white', 'red', 'white'];
    for (let r = 0; r < 4; r++) { const a = 3 - r, y = r + 1; for (let q = 1; q <= y - 1; q++) { S.ring(a, a, X - a, Z - a, q, 'smoothstone'); } S.ring(a, a, X - a, Z - a, y, 'smoothstone');
      for (let x = a; x <= X - a; x++) { if (x === 16 || x === 18 || x === 17) continue; S.set(x, y, a, 'smoothstone'); if (x > a && x < X - a) { S.set(x, y + 1, a, 'chair', 4); S.set(x, y + 1, Z - a, 'chair', 5); } }
      for (let z = a + 1; z <= Z - a - 1; z++) { S.set(a, y + 1, z, 'chair', 0); S.set(X - a, y + 1, z, 'chair', 1); } }
    S.walls(-1, -1, X + 1, Z + 1, 0, 7, 'concrete_white', 'concrete_blue'); for (let x = -1; x <= X + 1; x++) for (const z of [-1, Z + 1]) if (x % 4 === 1) for (let y = 1; y <= 6; y++) S.set(x, y, z, 'concrete_blue'); for (let z = -1; z <= Z + 1; z++) for (const x of [-1, X + 1]) if (z % 4 === 1) for (let y = 1; y <= 6; y++) S.set(x, y, z, 'concrete_blue');
    // проход
    S.clear(16, 1, -1, 18, 6, 5); for (let y = 1; y <= 5; y++) for (let z = 0; z <= 3; z++) for (const x of [15, 19]) if (y <= 5 - z) S.set(x, y, z, 'concrete_blue'); S.box(15, 7, -1, 19, 8, -1, 'concrete_blue'); S.box(16, 6, -1, 18, 6, -1, 'concrete_white'); S.box(15, 1, -1, 15, 6, -1, 'concrete_blue'); S.box(19, 1, -1, 19, 6, -1, 'concrete_blue'); S.sign(17, 7, -2, 5, 'СТАДИОН'); S.set(16, 9, -1, 'flag', 5); S.set(18, 9, -1, 'flag', 5); S.box(16, 0, -2, 18, 0, 5, 'paving');
    // прожекторы и табло
    for (const x of [-1, X + 1]) for (const z of [-1, Z + 1]) { for (let y = 8; y <= 15; y++) S.set(x, y, z, 'truss'); const d = x < 0 ? 1 : -1; S.set(x, 16, z, 'steel'); S.set(x + d, 16, z, 'lamp'); S.set(x, 16, z + (z < 0 ? 1 : -1), 'lamp'); S.set(x + d, 15, z, 'glow'); }
    S.box(12, 8, Z + 1, 22, 13, Z + 1, 'concrete_black'); S.set(17, 11, Z, 'clockboard', 5); S.sign(15, 10, Z, 5, 'Наши'); S.sign(19, 10, Z, 5, 'Гости'); S.sign(16, 9, Z, 5, '2'); S.sign(18, 9, Z, 5, '2');
    S.set(17, 1, 12, 'beachball'); S.set(14, 1, 11, 'man', 0); S.set(20, 1, 13, 'man', 1); S.set(8, 1, 12, 'man', 0); S.set(12, 1, 14, 'kid', 0); S.set(22, 1, 10, 'kid', 1); S.set(17, 1, 1, 'woman', 5);
  } },
  { id: 'aquapark', sec: 'town', sink: 1, name: 'Бассейн с горками', note: 'Две горки с водой, бассейн с дорожками, лежаки, душ и кафе под зонтиками', make: (S) => {
    S.box(0, 0, 0, 22, 0, 15, 'tile_white'); S.fence(0, 0, 22, 15, 1, 'fence_white', [11, 0, 'gate_white', 5]);
    S.box(3, 0, 5, 14, 0, 12, 'water'); S.ring(2, 4, 15, 13, 0, 'tile_blue'); for (let x = 4; x <= 13; x += 1) if (x % 2) S.set(x, 0, 11, 'water');
    // башня с горками
    for (const [x, z] of [[18, 7], [20, 7], [18, 10], [20, 10]]) for (let y = 1; y <= 7; y++) S.set(x, y, z, 'concrete_white'); S.box(18, 6, 7, 20, 6, 10, 'planks_birch'); S.box(18, 10, 7, 20, 10, 10, 'concrete_red'); for (const [x, z] of [[18, 7], [20, 7], [18, 10], [20, 10]]) for (let y = 7; y <= 9; y++) S.set(x, y, z, 'fence_white'); for (let z = 8; z <= 9; z++) S.set(20, 7, z, 'railing', 0); S.set(19, 7, 7, 'railing', 5);
    for (let k = 0; k < 6; k++) S.st(19, 1 + k, 14 - k + (k ? 0 : 0), 'planks_birch', 4); S.del(19, 6, 10); S.st(19, 6, 9, 'planks_birch', 4) ; for (let k = 0; k < 5; k++) S.set(19, 1 + k, 13 - k, 'planks_birch'); for (let k = 0; k < 6; k++) S.st(19, 1 + k, 14 - k, 'planks_birch', 4);
    for (const [z, c] of [[8, 'yellow'], [9, 'blue']]) { for (let k = 0; k < 6; k++) { const x = 17 - k, y = 6 - k; if (y > 0) { S.set(x, y, z, 'concrete_' + c); S.del(x, y + 1, z); } } }
    for (let k = 0; k < 6; k++) { for (const [z, c] of [[7, 'yellow'], [10, 'blue']]) { const x = 17 - k, y = 7 - k; S.set(x, y, z, 'concrete_' + c); if (y > 1) S.set(x, y - 1, z, 'concrete_' + c); } }
    for (const x of [12, 13]) for (let z = 7; z <= 10; z++) S.del(x, 1, z); S.del(11, 1, 8);
    // вышка спасателя, лежаки, кафе
    for (const x of [4, 6, 8, 10]) S.set(x, 1, 2, 'sunbed', 4); S.set(5, 1, 2, 'umbrella_blue'); S.set(9, 1, 2, 'umbrella_red');
    for (let y = 1; y <= 2; y++) for (const z of [9, 11]) S.set(1, y, z, 'fence_white'); S.box(1, 3, 9, 1, 3, 11, 'planks_oak'); S.set(1, 4, 10, 'cafe_chair', 0);
    S.box(17, 1, 1, 21, 1, 1, 'counter', 4); for (const x of [17, 21]) for (let y = 1; y <= 3; y++) { S.set(x, y, 1, 'column_wood'); S.set(x, y, 3, 'column_wood'); } S.box(16, 4, 0, 22, 4, 4, 'thatch'); S.box(17, 5, 1, 21, 5, 3, 'thatch'); S.set(18, 2, 1, 'icecream'); S.set(19, 2, 1, 'cups'); S.set(20, 2, 1, 'fruitbox'); S.set(18, 1, 3, 'stool'); S.set(20, 1, 3, 'stool'); S.set(19, 3, 2, 'paper_lantern', 3);
    S.set(8, 1, 8, 'beachball'); S.del(8, 1, 8); S.set(16, 1, 14, 'locker', 5); S.set(15, 1, 14, 'locker', 5); S.set(3, 1, 14, 'bush_flower'); S.set(3, 0, 14, 'grass'); S.set(3, 1, 14, 'bush_flower'); S.set(6, 0, 14, 'grass'); bpPalm(S, 6, 1, 14, 4); S.set(21, 1, 6, 'streetlamp'); S.set(1, 1, 1, 'streetlamp');
    S.set(11, 1, 3, 'woman', 4); S.set(12, 1, 2, 'kid', 4); S.set(19, 1, 2, 'man', 4) ; S.set(16, 1, 5, 'kid', 1);
  } },
  { id: 'pizzeria', sec: 'town', sink: 1, name: 'Пиццерия', note: 'Печь на дровах, столики внутри и на террасе, на крыше — огромный кусок пиццы', make: (S) => {
    S.box(-1, 0, -5, 12, 0, 8, 'paving'); S.box(0, 0, 0, 11, 0, 7, 'tile_clay');
    S.walls(0, 0, 11, 7, 1, 4, 'plaster_cream', 'terra_red'); S.box(1, 1, 0, 4, 3, 0, 'glass'); S.door(6, 1, 0, 5); S.set(6, 3, 0, 'glass'); S.set(8, 2, 0, 'pane', 5); S.set(9, 2, 0, 'pane', 5); S.set(8, 3, 0, 'pane', 5); S.set(9, 3, 0, 'pane', 5); for (const z of [2, 3, 5]) S.set(11, 2, z, 'pane', 0);
    S.box(0, 5, 0, 11, 5, 7, 'planks_oak'); S.ring(0, 0, 11, 7, 5, 'terra_red'); S.ring(0, 0, 11, 7, 6, 'plaster_cream'); for (let x = 1; x <= 10; x++) S.set(x, 4, -1, ['awning_red', 'awning_red'][x % 2], 5); S.sign(6, 5, -1, 5, 'ПИЦЦЕРИЯ');
    // кусок пиццы на крыше: треугольник с корочкой
    for (let r = 0; r < 7; r++) { const h = Math.floor((r + 1) / 2); for (let x = -h; x <= h; x++) S.set(5 + x, 6 + r, 3, (x * 5 + r * 3 + 70) % 7 === 1 ? 'concrete_red' : (x * 3 + r * 5 + 70) % 11 === 2 ? 'concrete_green' : 'wool_yellow'); }
    for (let x = -4; x <= 4; x++) S.set(5 + x, 13, 3, 'terra'); for (const x of [4, 6]) S.set(x, 6, 3, 'steel');
    // печь и кухня
    S.box(8, 1, 5, 10, 3, 6, 'bricks'); S.set(9, 1, 5, 'fireplace', 5); S.set(9, 4, 6, 'bricks'); S.set(9, 5, 6, 'bricks'); S.set(9, 6, 6, 'bricks'); S.set(9, 7, 6, 'chimney'); for (const x of [7, 8]) S.set(x, 1, 3, 'counter', 5); S.set(7, 2, 3, 'pizza'); S.set(8, 2, 3, 'cups'); S.set(10, 1, 3, 'cashdesk', 5); S.set(9, 1, 3, 'counter', 5); S.set(6, 1, 6, 'fridge', 5); S.set(5, 1, 6, 'counter', 5); S.set(5, 2, 6, 'fruitbox'); S.set(5, 3, 6, 'shelf_pots', 5);
    for (const z of [2, 5]) { S.set(2, 1, z, 'table'); S.set(2, 2, z, z === 2 ? 'pizza' : 'candles', 2); S.set(1, 1, z, 'chair', 0); S.set(3, 1, z, 'chair', 1); } S.set(3, 4, 4, 'lantern', 3); S.set(8, 4, 4, 'lantern', 3); S.set(1, 1, 6, 'pot_fern');
    for (const x of [1, 9]) { S.set(x, 1, -3, 'cafe_table'); S.set(x - 1, 1, -3, 'cafe_chair', 0); S.set(x + 1, 1, -3, 'cafe_chair', 1); S.set(x, 1, -4, 'umbrella_red'); S.set(x, 2, -3, 'pizza'); } S.set(4, 1, -2, 'menuboard', 5); S.set(12, 1, -1, 'planter_red'); S.set(-1, 1, -1, 'planter_red'); S.set(5, 1, -5, 'streetlamp');
    S.set(8, 1, 4, 'man', 5); S.set(6, 1, -3, 'woman', 5); S.set(4, 1, 3, 'kid', 1);
  } },
  { id: 'icekiosk', sec: 'town', sink: 1, name: 'Киоск мороженого', note: 'Домик-рожок: вафельный низ, розовый шарик с вишенкой, прилавок и лавочка', make: (S) => {
    S.box(0, 0, 0, 8, 0, 7, 'paving'); S.cyl(4, 4, 2.6, 1, 4, 'boards_white', 1.6); S.cyl(4, 4, 2.6, 0, 0, 'checker'); for (let x = 3; x <= 5; x++) { S.del(x, 2, 2); S.del(x, 3, 2); S.set(x, 1, 2, 'counter', 5); } S.del(4, 1, 6); S.del(4, 2, 6); S.door(4, 1, 6, 4); for (const z of [3, 5]) { S.set(2, 3, z, 'boards_blue'); S.set(6, 3, z, 'boards_blue'); }
    for (let x = 3; x <= 5; x++) S.set(x, 4, 1, 'awning_red', 5); S.set(3, 2, 2, 'icecream'); S.set(5, 2, 2, 'cups');
    S.disk(4, 4, 3.2, 5, 'terra'); S.ball(4, 8, 4, 3.4, 'wool_pink', 2.2, 6); for (const [x, y, z, c] of [[2, 9, 2, 'yellow'], [5, 10, 2, 'lightblue'], [6, 8, 1, 'lime'], [3, 7, 1, 'purple'], [1, 8, 5, 'yellow'], [6, 10, 5, 'orange'], [7, 8, 4, 'lightblue'], [2, 10, 5, 'red']]) if (S.get(x, y, z)) S.set(x, y, z, 'wool_' + c);
    S.disk(4, 4, 1.5, 11, 'wool_white'); S.set(4, 12, 4, 'concrete_red'); S.set(4, 4, 4, 'glow'); S.set(3, 1, 5, 'freezer', 5); S.set(5, 1, 5, 'freezer', 5) ;
    S.set(0, 1, 1, 'bench', 0); S.set(8, 1, 1, 'menuboard', 5); S.set(0, 1, 6, 'bin'); S.set(8, 1, 6, 'streetlamp'); S.set(4, 1, 4, 'woman', 5); S.set(4, 1, 0, 'kid', 4); S.set(6, 1, 0, 'kid', 1);
  } },
  { id: 'gasstation', sec: 'town', sink: 1, name: 'Заправка', note: 'Навес с подсветкой, колонки, машина и магазинчик с кофе', make: (S) => {
    S.box(0, 0, 0, 18, 0, 13, 'road'); S.box(4, 0, 3, 5, 0, 6, 'smoothstone'); S.box(11, 0, 3, 12, 0, 6, 'smoothstone');
    for (const x of [4, 11]) { for (const z of [3, 6]) for (let y = 1; y <= 5; y++) S.set(x, y, z, 'steel'); for (const z of [4, 5]) { S.set(x, 1, z, 'concrete_red'); S.set(x, 2, z, z === 4 ? 'glass_dark' : 'concrete_white'); S.set(x + 1, 1, z, 'concrete_red'); S.set(x + 1, 2, z, z === 4 ? 'glass_dark' : 'concrete_white'); } }
    S.box(1, 6, 1, 15, 6, 8, 'concrete_white'); S.ring(1, 1, 15, 8, 6, 'concrete_red'); S.ring(1, 1, 15, 8, 7, 'concrete_red'); S.box(2, 7, 2, 14, 7, 7, 'concrete_white'); for (const x of [3, 8, 13]) for (const z of [3, 6]) S.set(x, 6, z, 'glow'); S.sign(8, 7, 0, 5, 'ТОПЛИВО');
    S.box(2, 0, 10, 14, 0, 13, 'tile_white'); S.walls(2, 10, 14, 14, 1, 3, 'concrete_white', 'concrete_red'); S.box(3, 0, 11, 13, 0, 14, 'tile_white'); S.ring(2, 10, 14, 14, 0, 'concrete_red'); S.box(3, 1, 10, 13, 2, 10, 'glass'); S.door(8, 1, 10, 5); S.box(2, 4, 10, 14, 4, 14, 'concrete_red'); S.set(4, 1, 13, 'shelf_food', 5); S.set(5, 1, 13, 'shelf_food', 5); S.set(6, 1, 13, 'fridge', 5); S.set(11, 1, 12, 'cashdesk', 1); S.set(12, 1, 13, 'counter', 5); S.set(12, 2, 13, 'coffee_machine', 5); S.set(3, 1, 12, 'freezer', 0); S.set(8, 3, 12, 'lantern', 3); S.sign(6, 3, 9, 5, 'Кафе · 24 часа');
    for (let y = 1; y <= 7; y++) S.set(17, y, 1, 'steel'); S.box(16, 5, 1, 18, 7, 1, 'concrete_red'); S.sign(17, 6, 0, 5, 'АИ-95'); S.sign(16, 6, 0, 5, 'АИ-92'); S.sign(18, 6, 0, 5, 'Дизель');
    bpCar(S, 6, 1, 4, 'concrete_yellow', 1); S.set(17, 1, 12, 'tires'); S.set(16, 1, 12, 'bin'); S.set(15, 1, 12, 'toolbox', 5); S.set(12, 1, 12, 'woman', 1); S.set(8, 1, 7, 'man', 5);
  } },
);
bpIndex();
