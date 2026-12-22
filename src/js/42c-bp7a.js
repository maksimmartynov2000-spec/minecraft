// ===================== Заготовки версии 7: помощники и город =====================
// Дом-коробка в несколько этажей: o = {x0, z0, x1, z1, y — пол первого этажа, n — этажей, h — высота этажа вместе с перекрытием,
// wall, corner, band — пояс у перекрытий, floor, roof, edge — бортик крыши, win — чем стеклить, w(i, len, side) — где окна, lo/hi — высота окон}
function bpShell(S, o) {
  const { x0, z0, x1, z1 } = o, y = o.y || 0, n = o.n || 1, h = o.h || 4, W1 = o.w || ((i, len) => i > 0 && i < len && i % 3 !== 0);
  for (let k = 0; k < n; k++) {
    const f = y + k * h, wall = Array.isArray(o.wall) ? o.wall[Math.min(k, o.wall.length - 1)] : o.wall;
    S.box(x0, f, z0, x1, f, z1, o.floor || 'planks_oak'); if (o.band && (k || o.base !== false)) S.ring(x0, z0, x1, z1, f, k ? o.band : o.base || o.band);
    S.walls(x0, z0, x1, z1, f + 1, f + h - 1, wall, o.corner);
    if (o.win !== false) for (let q = f + (o.lo || 2); q <= f + (o.hi || h - 2 || 2); q++) {
      for (let x = x0; x <= x1; x++) if (W1(x - x0, x1 - x0, 5)) { S.set(x, q, z0, o.win || 'pane', 5); S.set(x, q, z1, o.win || 'pane', 4); }
      for (let z = z0; z <= z1; z++) if (W1(z - z0, z1 - z0, 0)) { S.set(x0, q, z, o.win || 'pane', 1); S.set(x1, q, z, o.win || 'pane', 0); }
    }
  }
  if (o.roof !== false) { const t = y + n * h; S.box(x0, t, z0, x1, t, z1, o.roof || o.band || o.wall); if (o.edge) S.ring(x0, z0, x1, z1, t + 1, o.edge); }
}
// лестница вверх вдоль x (dx = ±1) или z (dz): первая ступенька в (x, y, z), h ступенек; дыра в перекрытии над ней
function bpStairs(S, x, y, z, dx, dz, h, mat, wide) {
  const f = dx > 0 ? 1 : dx < 0 ? 0 : dz > 0 ? 5 : 4;
  for (let q = 0; q < (wide || 1); q++) for (let k = 0; k < h; k++) {
    const X = x + dx * k + (dz ? q : 0), Z = z + dz * k + (dx ? q : 0);
    if (k < h - 1) S.del(X, y + h - 1, Z);
    S.st(X, y + k, Z, mat, f);
  }
}
// крупные буквы из блоков на стене, которая смотрит на −z: xl — левый (для зрителя) край, y — низ букв
const BP_ABC = { К: 'x.x x.x xx. x.x x.x', И: 'x..x x..x x.xx xx.x x..x', Н: 'x.x x.x xxx x.x x.x', О: 'xxx x.x x.x x.x xxx', Ц: 'x.x. x.x. x.x. xxxx ...x', Р: 'xxx x.x xxx x.. x..', Т: 'xxx .x. .x. .x. .x.', А: 'xxx x.x xxx x.x x.x', С: 'xxx x.. x.. x.. xxx', Е: 'xxx x.. xx. x.. xxx', Л: '.xx x.x x.x x.x x.x', Ь: 'x.. x.. xxx x.x xxx', Э: 'xx. ..x .xx ..x xx.', П: 'xxx x.x x.x x.x x.x' };
function bpText(S, t, xl, y, z, key) { let x = xl; for (const ch of t) { const r = BP_ABC[ch].split(' '); r.forEach((s, j) => { for (let i = 0; i < s.length; i++) if (s[i] === 'x') S.set(x - i, y + 4 - j, z, key); }); x -= r[0].length + 1; } }
const bpRow = (S, list, y, z, key, meta) => { for (const x of list) S.set(x, y, z, key, meta); };
// трава с дорожкой ко входу; цветы по обе стороны — разные, но всегда одни и те же
const BP_FL = ['tulip', 'daisy', 'rose', 'lavender', 'cornflower', 'peony', 'sunflower'];
const bpFlower = (S, x, y, z, k) => S.set(x, y, z, BP_FL[(x * 3 + z * 5 + (k || 0) + 700) % BP_FL.length]);
// машина: кузов цвета c, лицом (капотом) к +x или к −x; занимает 4×2×2 от (x, y, z)
function bpCar(S, x, y, z, c, dir, taxi) {
  const X = (k) => (dir < 0 ? x + 4 - k : x + k), f = dir < 0 ? 1 : 0;
  for (const q of [0, 1]) {
    for (let k = 0; k <= 4; k++) S.set(X(k), y, z + q, k === 1 || k === 4 ? 'tires' : 'concrete_black');
    for (let k = 0; k <= 4; k++) S.set(X(k), y + 1, z + q, c);
    S.st(X(3), y + 2, z + q, 'steel', f); S.set(X(2), y + 2, z + q, 'glass_dark'); S.set(X(1), y + 2, z + q, 'glass_dark'); S.st(X(0), y + 2, z + q, 'steel', f ^ 1);
  }
  if (taxi) S.set(X(2), y + 3, z, taxi);
}
BLUEPRINTS.push(
  { id: 'school', sec: 'town', sink: 1, name: 'Школа', note: 'Два класса с партами и досками, коридор со шкафчиками, спортивный зал и флаг во дворе. Внутри учитель и ученики', make: (S) => {
    S.box(-2, 0, -7, 26, 0, 12, 'grass'); S.box(10, 0, -7, 14, 0, -1, 'paving'); S.box(-2, 0, -7, 26, 0, -7, 'paving');
    bpShell(S, { x0: 0, z0: 0, x1: 24, z1: 10, n: 2, h: 5, wall: 'yellowbricks', corner: 'whitebricks', band: 'whitebricks', floor: 'planks_birch', roof: 'smoothstone', edge: 'whitebricks', hi: 3, w: (i, L, s) => s === 5 && i > 1 && i < L - 1 && i % 4 !== 0 });
    for (const x of [18, 20]) for (const y of [1, 2, 3]) S.set(x, y, 10, 'yellowbricks');
    // вход: колонны, козырёк, часы и вывеска
    for (let y = 1; y <= 4; y++) for (const x of [10, 14]) S.set(x, y, -2, 'column_marble');
    S.box(9, 5, -3, 15, 5, -1, 'whitebricks'); S.box(10, 6, 0, 14, 11, 0, 'whitebricks'); S.gable(10, 14, 0, 0, 11, 'roof', 'whitebricks', 0);
    S.set(12, 10, -1, 'clock', 5); S.sign(12, 6, -1, 5, 'ШКОЛА'); S.set(11, 8, 0, 'pane', 5); S.set(13, 8, 0, 'pane', 5);
    for (let y = 1; y <= 3; y++) for (let x = 11; x <= 13; x++) S.del(x, y, 0); S.door(11, 1, 0, 5); S.door(13, 1, 0, 5); S.box(12, 1, 0, 12, 2, 0, 'glass'); S.box(11, 3, 0, 13, 3, 0, 'glass');
    // первый этаж: коридор, класс слева, спортзал справа
    S.box(9, 1, 1, 9, 4, 9, 'plaster_cream'); S.box(15, 1, 1, 15, 4, 9, 'plaster_cream'); S.door(9, 1, 3, 1); S.door(15, 1, 3, 0);
    for (const z of [5, 6, 7]) S.set(10, 1, z, 'locker', 0); S.set(14, 1, 5, 'lbench', 1); S.set(14, 1, 6, 'lbench', 1); S.set(10, 3, 5, 'schoolbell'); S.del(10, 3, 5);
    S.set(14, 1, 1, 'pot_fern'); S.set(10, 1, 1, 'pot_fern');
    bpStairs(S, 11, 1, 9, 0, 0, 0, 'planks_oak'); bpStairs(S, 13, 1, 5, 0, 1, 5, 'planks_oak'); bpStairs(S, 12, 1, 5, 0, 1, 5, 'planks_oak');
    const cls = (x0, y, f) => { // класс 8 × 9 с доской на стене x0
      for (const z of [4, 5]) S.set(x0, y + 1, z, 'blackboard', f); const d = f ? -1 : 1;
      S.set(x0 + d, y, 7, 'desk', f); S.set(x0 + d, y + 1, 7, 'globe'); S.set(x0, y, 7, 'chair', f); S.set(x0, y + 1, 7, 'wallmap', f); S.set(x0, y, 1, 'bookshelf'); S.set(x0, y, 2, 'bookshelf'); S.set(x0, y + 1, 2, 'globe');
      for (const x of [3, 5, 7]) for (const z of [2, 5, 8]) { if (x === 7 && z === 5) continue; S.set(x0 + d * (x - 1), y, z, 'schooldesk', f ^ 1); S.set(x0 + d * x, y, z, 'chair', f ^ 1); }
    };
    cls(1, 1, 0);
    // спортзал
    S.box(16, 0, 1, 23, 0, 9, 'parquet'); S.set(23, 3, 5, 'hoop', 1); S.set(16, 3, 5, 'hoop', 0); S.set(20, 1, 5, 'basketball'); for (const z of [1, 2]) S.set(16, 1, z, 'gymmat'); for (const y of [1, 2, 3]) for (const x of [18, 20]) S.set(x, y, 9, 'wallbars', 5); S.set(22, 1, 1, 'dumbbells', 4);
    // второй этаж: два класса и холл
    S.box(9, 6, 1, 9, 9, 9, 'plaster_cream'); S.box(15, 6, 1, 15, 9, 9, 'plaster_cream'); S.door(9, 6, 2, 1); S.door(15, 6, 2, 0); cls(1, 6, 0); cls(23, 6, 1);
    for (let z = 4; z <= 8; z++) S.set(11, 6, z, 'railing', 1); S.set(10, 6, 9, 'aquarium'); S.set(14, 6, 1, 'pot_flower');
    for (const [x, z] of [[4, 3], [4, 7], [20, 3], [20, 7], [12, 2]]) { S.set(x, 4, z, 'lantern', 3); S.set(x, 9, z, 'lantern', 3); }
    // двор
    S.set(7, 0, -4, 'smoothstone'); for (let y = 1; y <= 6; y++) S.set(7, y, -4, 'fence_white'); S.set(7, 7, -4, 'flag', 5);
    for (const x of [3, 21]) S.tree(x, 1, -4, 'birch', 4, 2); for (const x of [16, 18, 24]) bpFlower(S, x, 1, -2); for (const x of [1, 5, 8]) bpFlower(S, x, 1, -2, 2);
    S.set(17, 1, -5, 'bench', 5); S.set(18, 1, -5, 'bench', 5); S.set(9, 1, -5, 'bicycle', 0); S.set(15, 1, -6, 'streetlamp'); S.set(9, 1, -6, 'streetlamp');
    S.set(3, 1, 7, 'woman', 0); S.set(12, 1, 3, 'kid', 5); S.set(19, 1, 3, 'kid', 5); S.set(20, 1, 7, 'kid', 1);
  } },
  { id: 'hospital', sec: 'town', sink: 1, name: 'Больница', note: 'Приёмный покой, палаты с кроватями, кабинет врача и скорая помощь у входа', make: (S) => {
    S.box(-2, 0, -8, 24, 0, 11, 'grass'); S.box(-2, 0, -8, 24, 0, -5, 'road'); S.box(8, 0, -4, 14, 0, -1, 'paving');
    bpShell(S, { x0: 0, z0: 0, x1: 22, z1: 9, n: 3, h: 4, wall: 'concrete_white', corner: 'concrete_white', band: 'concrete_lightblue', floor: 'tile_white', roof: 'smoothstone', edge: 'concrete_white', w: (i, L) => i > 0 && i < L && i % 4 !== 0 });
    // красный крест на башенке
    S.box(8, 1, -1, 14, 3, -1, 'glass'); S.box(8, 4, -2, 14, 4, -1, 'concrete_white'); S.box(9, 5, 0, 13, 15, 0, 'concrete_white'); S.box(11, 9, 0, 11, 13, 0, 'concrete_red'); S.box(10, 10, 0, 12, 12, 0, 'concrete_white'); S.box(9, 11, 0, 13, 11, 0, 'concrete_red'); S.box(11, 9, 0, 11, 13, 0, 'concrete_red');
    for (let x = 9; x <= 13; x++) for (let y = 13; y <= 15; y++) S.set(x, y, 1, 'concrete_white');
    for (let x = 9; x <= 13; x++) for (let y = 1; y <= 3; y++) S.del(x, y, 0); S.door(11, 1, -1, 5); S.sign(9, 4, -3, 5, 'Больница'); S.sign(13, 4, -3, 5, 'Скорая помощь');
    // первый этаж: регистратура и кабинет
    S.box(7, 1, 1, 7, 3, 8, 'plaster_white'); S.box(15, 1, 1, 15, 3, 8, 'plaster_white'); S.door(7, 1, 3, 1); S.door(15, 1, 3, 0);
    for (const x of [9, 10]) S.set(x, 1, 5, 'counter', 5); S.set(9, 2, 5, 'laptop', 4); S.set(10, 1, 6, 'chair', 5); S.set(12, 1, 1, 'lbench', 4); S.set(13, 1, 1, 'lbench', 4); S.set(14, 1, 1, 'pot_fern'); S.set(8, 1, 1, 'pot_fern');
    S.set(1, 1, 5, 'desk', 0); S.set(1, 2, 5, 'microscope', 0); S.set(2, 1, 5, 'chair', 1); S.bed(4, 1, 7, 'bed_white', 5); S.set(1, 1, 8, 'sink', 5); S.set(2, 1, 8, 'wardrobe', 5); S.set(1, 1, 1, 'shelf_books' , 0); S.del(1, 1, 1);
    S.set(17, 1, 2, 'treadmill', 5); S.set(19, 1, 2, 'gymbike', 5); S.set(21, 1, 2, 'gymmat'); S.set(20, 1, 7, 'whiteboard', 5);
    for (const y of [1, 5]) bpStairs(S, 13, y, 5, 0, 0, 0, 'smoothstone');
    bpStairs(S, 14, 1, 5, 0, 1, 4, 'smoothstone'); bpStairs(S, 13, 5, 8, 0, -1, 4, 'smoothstone');
    // палаты
    for (const y of [5, 9]) {
      S.box(7, y, 1, 7, y + 2, 8, 'plaster_white'); S.box(15, y, 1, 15, y + 2, 8, 'plaster_white'); S.door(7, y, 3, 1); S.door(15, y, 3, 0);
      for (const x of [2, 4]) { S.bed(x, y, 7, 'bed_white', 5); S.set(x + 1, y, 8, 'nightstand', 5); S.set(x + 1, y + 1, 8, y === 5 ? 'pot_flower' : 'tablelamp'); }
      for (const x of [17, 19]) { S.bed(x, y, 7, 'bed_blue', 5); S.set(x + 1, y, 8, 'nightstand', 5); S.set(x + 1, y + 1, 8, 'vase_white'); }
      S.set(1, y, 1, 'armchair', 4); S.set(21, y, 1, 'armchair', 4); S.set(9, y, 1, 'csofa_blue', 4); S.set(10, y, 1, 'csofa_blue', 4); S.set(12, y, 1, 'pot_fern'); S.set(3, y + 2, 4, 'lantern', 3); S.set(18, y + 2, 4, 'lantern', 3); S.set(11, y + 2, 3, 'lantern', 3);
    }
    for (const x of [3, 11, 18]) S.set(x, 3, 4, 'lantern', 3);
    // вертолётная площадка на крыше, скорая у входа
    S.box(16, 13, 3, 20, 13, 7, 'concrete_gray'); S.disk(18, 5, 2, 13, 'concrete_yellow', 1.2); S.set(18, 13, 5, 'concrete_white');
    for (let k = 0; k <= 5; k++) for (const z of [-7, -6]) { S.set(1 + k, 1, z, k === 1 || k === 4 ? 'tires' : 'concrete_black'); if (k < 5) S.box(1 + k, 2, z, 1 + k, 3, z, 'concrete_white'); else S.set(6, 2, z, 'concrete_white'); }
    for (const z of [-7, -6]) { S.st(6, 3, z, 'steel', 0); S.set(5, 3, z, 'glass_dark'); S.set(3, 3, z, 'concrete_red'); S.set(2, 2, z, 'concrete_red'); S.set(3, 2, z, 'concrete_red'); S.set(4, 2, z, 'concrete_red'); } S.set(5, 4, -7, 'concrete_blue');
    for (const x of [2, 20]) S.tree(x, 1, -3, 'oak', 4, 2); for (const x of [5, 6, 16, 17]) bpFlower(S, x, 1, -1); S.set(16, 1, -3, 'bench', 5); S.set(7, 1, -3, 'streetlamp'); S.set(15, 1, -3, 'streetlamp');
    S.set(10, 1, 7, 'woman', 5); S.set(4, 1, 4, 'man', 5); S.set(12, 1, 3, 'man', 4);
  } },
  { id: 'firestation', sec: 'town', sink: 1, name: 'Пожарная часть', note: 'Красная машина в гараже с воротами, вышка с колоколом, спальня дежурных и столб, по которому спускаются', mech: true, make: (S) => {
    S.box(-1, 0, -5, 17, 0, 9, 'paving'); S.box(1, 0, -5, 9, 0, -1, 'road');
    bpShell(S, { x0: 0, z0: 0, x1: 16, z1: 8, n: 2, h: 5, wall: 'bricks', corner: 'whitebricks', band: 'whitebricks', floor: 'smoothstone', roof: 'slate', edge: 'whitebricks', w: (i, L) => i > 0 && i < L && i % 4 !== 0, hi: 3 });
    // ворота: раздвижные, по рычагу внутри
    for (let x = 2; x <= 8; x++) for (let y = 1; y <= 4; y++) S.set(x, y, 0, y === 4 ? 'whitebricks' : 'sgate', 5); S.box(1, 1, 0, 1, 4, 0, 'whitebricks'); S.box(9, 1, 0, 9, 4, 0, 'whitebricks'); S.set(10, 2, 0, 'bricks'); S.set(10, 2, -1, 'lever', 5); S.set(10, 1, 0, 'bricks'); S.set(10, 3, 0, 'bricks');
    for (let x = 0; x <= 8; x++) S.del(x, 5, -1); S.sign(5, 5, -1, 5, 'Пожарная часть'); S.set(3, 5, -1, 'sconce', 5); S.set(7, 5, -1, 'sconce', 5);
    // машина
    for (const z of [2, 3]) for (let k = 0; k <= 6; k++) { S.set(2 + k, 1, z + 1, k === 1 || k === 5 ? 'tires' : 'concrete_black'); S.set(2 + k, 2, z + 1, 'concrete_red'); if (k < 6) S.set(2 + k, 3, z + 1, k === 5 ? 'glass_dark' : 'concrete_red'); }
    for (let k = 0; k <= 4; k++) S.set(2 + k, 4, 3, 'ladder', 5) ; for (let k = 0; k <= 4; k++) S.del(2 + k, 4, 3); S.set(7, 4, 3, 'concrete_blue'); S.sl(3, 4, 3, 'steel'); S.sl(4, 4, 3, 'steel'); S.sl(5, 4, 3, 'steel'); S.sl(6, 4, 3, 'steel');
    // стена с шлангами, диспетчерская, дверь
    S.box(10, 1, 1, 10, 4, 7, 'whitebricks'); S.door(10, 1, 5, 1); S.door(13, 1, 0, 5); S.set(15, 1, 1, 'desk', 1); S.set(15, 2, 1, 'laptop', 1); S.set(14, 1, 1, 'chair', 0); S.set(11, 2, 3, 'toolboard', 0); S.set(11, 1, 7, 'locker', 5); S.set(12, 1, 7, 'locker', 5); S.set(13, 1, 7, 'locker', 5); S.set(12, 4, 3, 'lantern', 3); S.set(5, 4, 6, 'lantern', 3); S.set(1, 1, 7, 'barrel'); S.set(3, 1, 7, 'workbench', 5); S.set(5, 1, 7, 'tires');
    bpStairs(S, 15, 1, 3, 0, 1, 5, 'planks_oak');
    // наверху: столб, спальня, кухня
    S.del(12, 5, 2); for (let y = 1; y <= 8; y++) S.set(12, y, 2, 'bars'); for (const x of [2, 4, 6]) { S.bed(x, 6, 6, 'bed_red', 5); } S.set(8, 6, 7, 'wardrobe', 5); S.set(10, 6, 7, 'stove', 5); S.set(11, 6, 7, 'counter', 5); S.set(12, 6, 7, 'fridge', 5); S.set(4, 6, 2, 'table'); S.set(3, 6, 2, 'chair', 0); S.set(5, 6, 2, 'chair', 1); S.set(8, 6, 1, 'csofa_red', 4); S.set(9, 6, 1, 'csofa_red', 4); S.set(5, 9, 4, 'lantern', 3); S.set(11, 9, 4, 'lantern', 3);
    // вышка
    S.walls(13, 5, 16, 8, 11, 18, 'bricks', 'whitebricks'); S.box(13, 10, 5, 16, 10, 8, 'whitebricks'); for (const y of [16, 17]) for (const q of [6, 7]) { S.del(13, y, q); S.del(16, y, q); S.del(q + 8, y, 5); S.del(q + 8, y, 8); } S.box(13, 15, 5, 16, 15, 8, 'whitebricks'); S.box(13, 18, 5, 16, 18, 8, 'whitebricks'); S.hip(12, 4, 17, 9, 19, 'roof_dark'); S.set(14, 17, 6, 'lantern', 3); S.set(14, 16, 7, 'schoolbell');
    S.set(0, 1, -3, 'hydrant'); S.set(16, 1, -3, 'bench', 5); S.set(15, 1, -3, 'bench', 5); S.set(11, 1, -2, 'streetlamp'); S.set(12, 1, -3, 'man', 5); S.set(6, 6, 2, 'man', 1);
  } },
  { id: 'police', sec: 'town', sink: 1, name: 'Полицейский участок', note: 'Дежурная часть, камера с кодовым замком на двери и патрульная машина с мигалкой', mech: true, make: (S) => {
    S.box(-1, 0, -6, 15, 0, 8, 'grass'); S.box(-1, 0, -6, 15, 0, -4, 'road'); S.box(6, 0, -3, 8, 0, -1, 'paving');
    bpShell(S, { x0: 0, z0: 0, x1: 14, z1: 7, n: 2, h: 4, wall: 'whitebricks', corner: 'concrete_blue', band: 'concrete_blue', floor: 'tile_white', roof: 'smoothstone', edge: 'concrete_blue', w: (i, L) => i > 1 && i < L - 1 && i % 3 !== 1 });
    S.box(5, 1, 0, 9, 3, 0, 'whitebricks'); S.set(7, 3, 0, 'glass'); S.door(7, 1, 0, 5); S.set(6, 2, 0, 'pane', 5); S.set(8, 2, 0, 'pane', 5); for (const x of [6, 8]) S.set(x, 3, -1, 'sconce', 5); S.set(7, 4, 0, 'glow'); S.sign(7, 4, -1, 5, 'ПОЛИЦИЯ');
    // камера за решёткой, дверь открывается кодом
    S.box(10, 1, 1, 10, 3, 6, 'stonebricks'); for (const z of [1, 2, 4, 5, 6]) for (const y of [1, 2, 3]) S.set(10, y, z, z === 4 ? 'stonebricks' : 'bars'); S.set(10, 3, 3, 'stonebricks'); S.door(10, 1, 3, 1); S.set(9, 2, 4, 'codelock', 1); S.bed(13, 1, 5, 'bed_white', 5); S.set(11, 1, 6, 'toilet', 5); S.set(12, 1, 1, 'stool');
    S.set(3, 1, 4, 'desk', 5); S.set(3, 2, 4, 'laptop', 4); S.set(3, 1, 5, 'chair', 5); S.set(4, 1, 4, 'desk', 5); S.set(4, 2, 4, 'coffee_machine', 4); S.set(1, 1, 1, 'lbench', 0); S.set(1, 1, 2, 'lbench', 0); S.set(7, 2, 6, 'pricetag', 5); S.set(8, 1, 6, 'locker', 5); S.set(6, 3, 3, 'lantern', 3); S.set(12, 3, 3, 'lantern', 3);
    bpStairs(S, 3, 1, 6, 1, 0, 4, 'smoothstone');
    S.set(11, 5, 2, 'desk', 1); S.set(11, 6, 2, 'globe'); S.set(10, 5, 2, 'chair', 0); S.set(13, 5, 1, 'bookshelf'); S.set(13, 5, 2, 'bookshelf'); S.set(2, 5, 1, 'sofa_blue', 4); S.set(3, 5, 1, 'sofa_blue', 4); S.set(7, 7, 3, 'lantern', 3); S.set(13, 5, 6, 'pot_fern');
    bpCar(S, 1, 1, -6, 'concrete_white', 1, 'concrete_blue'); for (const z of [-6, -5]) S.set(3, 2, z, 'concrete_blue'); S.set(4, 4, -6, 'air') ; S.del(4, 4, -6); S.set(3, 4, -5, 'concrete_red');
    for (const x of [2, 12]) S.tree(x, 1, -2, 'birch', 4, 1.5); S.set(5, 1, -2, 'flag', 5); S.set(9, 1, -2, 'flag', 5); S.set(3, 1, 3, 'man', 4) ; S.set(5, 1, 2, 'man', 5);
  } },
  { id: 'cinema', sec: 'town', sink: 1, name: 'Кинотеатр', note: 'Афиши и касса, внутри зал: экран, ряды кресел ступенями и попкорн', make: (S) => {
    S.box(-1, 0, -4, 17, 0, 15, 'paving');
    S.box(0, 0, 0, 16, 0, 14, 'planks_dark'); S.walls(0, 0, 16, 14, 1, 9, 'terra_red', 'darkbricks'); S.box(0, 10, 0, 16, 10, 14, 'slate'); S.ring(0, 0, 16, 14, 11, 'darkbricks');
    // фасад: светлая вывеска с лампочками
    S.box(2, 1, 0, 14, 4, 0, 'glass'); for (const x of [2, 5, 11, 14]) S.box(x, 1, 0, x, 4, 0, 'quartz'); S.door(7, 1, 0, 5); S.door(9, 1, 0, 5); S.set(8, 1, 0, 'quartz'); S.set(8, 2, 0, 'quartz');
    S.box(1, 5, -2, 15, 5, 0, 'concrete_red'); S.box(1, 6, -1, 15, 9, 0, 'concrete_black'); for (let x = 1; x <= 15; x++) { S.set(x, 5, -2, x % 2 ? 'glow' : 'concrete_red'); S.set(x, 10, -1, x % 2 ? 'glow' : 'concrete_red'); } for (const y of [6, 7, 8, 9]) for (const x of [1, 15]) S.set(x, y, -1, y % 2 ? 'glow' : 'concrete_red');
    S.box(0, 11, -1, 16, 15, -1, 'concrete_black'); S.box(0, 10, -1, 16, 10, -1, 'concrete_black'); S.box(0, 16, -1, 16, 16, -1, 'concrete_red'); bpText(S, 'КИНО', 15, 11, -1, 'glow');
    for (const x of [3, 4, 5]) S.set(x, 7, -2, 'art_city', 5); for (const x of [11, 12, 13]) S.set(x, 7, -2, 'art_sea', 5); S.sign(8, 7, -2, 5, 'Сегодня: «Облака»');
    // фойе
    S.box(1, 1, 4, 15, 9, 4, 'terra_red'); S.box(1, 5, 1, 15, 5, 3, 'planks_dark'); S.door(8, 1, 4, 5); for (const x of [2, 3]) S.set(x, 1, 2, 'counter', 0); S.set(2, 2, 2, 'cups'); S.set(3, 2, 2, 'cookies'); S.set(1, 1, 2, 'counter', 0); S.set(1, 2, 2, 'coffee_machine', 0); S.set(14, 1, 2, 'cashdesk', 1); S.set(12, 1, 3, 'csofa_red', 5); S.set(11, 1, 3, 'csofa_red', 5); S.set(5, 4, 2, 'lantern', 3); S.set(11, 4, 2, 'lantern', 3); S.set(8, 4, 2, 'chandelier');
    // зал: экран на дальней стене, ряды опускаются к нему
    S.box(2, 3, 14, 14, 8, 14, 'quartz'); for (const x of [1, 15]) S.box(x, 2, 13, x, 8, 13, 'wool_red'); S.box(1, 1, 13, 15, 1, 13, 'planks_dark');
    for (let r = 0; r < 4; r++) { const z = 5 + r * 2 - (r ? 0 : 0), t = 3 - r; if (t > 0) S.box(1, 1, z, 15, t, z + 1, 'wool_red'); for (let x = 2; x <= 14; x++) if (x !== 8) S.set(x, t + 1, z, 'chair', 4); }
    S.del(8, 1, 5); S.del(8, 2, 5); S.del(8, 3, 5); S.st(8, 1, 5, 'planks_dark', 5); S.st(8, 2, 6, 'planks_dark', 5); S.del(8, 3, 6); for (let k = 0; k < 2; k++) S.st(8, 2 - k, 8 + k * 2, 'planks_dark', 4); S.del(8, 3, 7); S.del(8, 3, 8); S.st(8, 2, 7, 'planks_dark', 4) ;
    S.box(8, 1, 6, 8, 1, 8, 'wool_red'); for (const z of [7, 11]) for (const x of [1, 15]) S.set(x, 6, z, 'sconce', x === 1 ? 0 : 1);
    for (const x of [1, 15]) S.set(x, 1, -3, 'streetlamp'); S.set(3, 1, -2, 'bin'); S.set(12, 1, -3, 'woman', 5); S.set(4, 1, -3, 'kid', 5); S.set(5, 1, -3, 'man', 5);
  } },
  { id: 'market7', sec: 'town', sink: 1, name: 'Супермаркет', note: 'Полки с продуктами и игрушками, холодильники, кассы и тележки у входа', make: (S) => {
    S.box(-1, 0, -5, 19, 0, 11, 'paving'); S.box(0, 0, 0, 18, 0, 10, 'tile_white');
    S.walls(0, 0, 18, 10, 1, 5, 'concrete_white', 'concrete_green'); S.box(1, 1, 0, 17, 4, 0, 'glass'); for (const x of [4, 14]) S.box(x, 1, 0, x, 4, 0, 'concrete_green'); S.box(0, 6, 0, 18, 6, 10, 'smoothstone'); S.ring(0, 0, 18, 10, 7, 'concrete_green');
    S.box(-1, 5, -2, 19, 5, -1, 'concrete_green'); S.box(5, 6, -1, 13, 8, 0, 'concrete_green'); S.box(6, 7, -1, 12, 7, -1, 'concrete_white'); S.sign(9, 7, -2, 5, 'ПРОДУКТЫ'); S.sign(7, 7, -2, 5, 'открыто'); S.sign(11, 7, -2, 5, '24 часа'); for (const x of [-1, 19]) for (let y = 1; y <= 4; y++) S.set(x, y, -2, 'column_stone');
    S.door(8, 1, 0, 5); S.door(10, 1, 0, 5);
    for (const x of [3, 5]) { S.set(x, 1, 2, 'cashdesk', 4); S.set(x + 1, 1, 2, 'counter', 4); } S.set(1, 1, 2, 'atm', 0); for (const x of [13, 14, 15, 16]) S.set(x, 1, 1, 'shopcart', 1);
    for (const x of [3, 6, 9, 12]) for (let z = 5; z <= 8; z++) { S.set(x, 1, z, x === 12 ? 'shelf_toys' : 'shelf_food', 1); S.set(x + 1, 1, z, x === 12 ? 'shelf_toys' : 'shelf_food', 0); S.set(x, 2, z, x === 12 ? 'shelf_toys' : 'shelf_food', 1); S.set(x + 1, 2, z, x === 12 ? 'shelf_toys' : 'shelf_food', 0); }
    for (let x = 1; x <= 17; x++) if (x < 15) S.set(x, 1, 9, 'freezer', 5); else S.set(x, 1, 9, 'fridge', 5);
    for (let z = 4; z <= 8; z += 1) S.set(17, 1, z, z % 2 ? 'pastry' : 'fruitbox', 1); S.set(16, 1, 5, 'pumpkin'); S.set(16, 1, 7, 'melon');
    for (const x of [4, 9, 14]) for (const z of [3, 7]) { S.set(x, 5, z, 'glow'); }
    for (const x of [1, 2, 16, 17]) S.set(x, 1, -1, 'planter_mix'); S.set(3, 1, -3, 'bicycle', 0); S.set(15, 1, -3, 'streetlamp'); S.set(6, 1, 3, 'woman', 4); S.set(8, 1, 6, 'man', 5); S.set(11, 1, -3, 'woman', 5); S.set(12, 1, -3, 'kid', 5);
  } },
  { id: 'toyshop', sec: 'town', sink: 1, name: 'Магазин игрушек', note: 'Витрина с мишками, полки до потолка, конфеты и огромный подарок над входом', make: (S) => {
    S.box(-1, 0, -3, 11, 0, 9, 'paving'); S.box(0, 0, 0, 10, 0, 8, 'checker');
    S.walls(0, 0, 10, 8, 1, 4, 'boards_blue', 'boards_white'); S.box(1, 1, 0, 3, 3, 0, 'glass'); S.box(7, 1, 0, 9, 3, 0, 'glass'); S.door(5, 1, 0, 5); S.set(5, 3, 0, 'stained_1'); S.set(4, 3, 0, 'boards_white'); S.set(6, 3, 0, 'boards_white'); for (const x of [1, 2, 3, 7, 8, 9]) S.set(x, 4, -1, x % 2 ? 'awning_red' : 'awning_blue', 5);
    S.box(0, 5, 0, 10, 5, 8, 'planks_birch'); S.ring(0, 0, 10, 8, 5, 'boards_white'); S.gable(0, 10, 0, 8, 6, 'roof', 'boards_blue'); S.set(5, 8, 0, 'windows'); S.set(4, 8, 0, 'boards_white'); S.set(6, 8, 0, 'boards_white'); S.sign(5, 5, -1, 5, 'ИГРУШКИ');
    // подарок над входом
    S.box(4, 6, -2, 6, 8, -1, 'wool_red'); S.box(5, 6, -2, 5, 8, -1, 'wool_yellow'); S.set(5, 9, -2, 'wool_yellow'); S.set(4, 9, -1, 'wool_yellow'); S.set(6, 9, -1, 'wool_yellow'); S.box(4, 5, -1, 4, 5, -1, 'boards_white'); S.box(6, 5, -1, 6, 5, -1, 'boards_white');
    for (const x of [1, 2, 3]) S.set(x, 1, 1, x === 2 ? 'giftpile' : 'bear', 5); S.set(7, 1, 1, 'rocking', 5); S.set(8, 1, 1, 'bear', 5); S.set(9, 1, 1, 'balloons');
    for (let z = 3; z <= 7; z++) for (const y of [1, 2]) { S.set(1, y, z, 'shelf_toys', 0); S.set(9, y, z, z === 5 ? 'bookshelf' : 'shelf_toys', 1); } for (let x = 3; x <= 7; x++) for (const y of [1, 2]) S.set(x, y, 7, 'shelf_toys', 5);
    S.set(4, 1, 4, 'table'); S.set(4, 2, 4, 'candybowl'); S.set(6, 1, 4, 'cashdesk', 5); S.set(7, 1, 4, 'counter', 5); S.set(7, 2, 4, 'gift_red'); S.set(3, 4, 3, 'lantern', 3); S.set(7, 4, 5, 'paper_lantern', 3);
    S.set(0, 1, -2, 'streetlamp'); S.set(10, 1, -2, 'bench', 5); S.set(6, 1, 5, 'woman', 5); S.set(3, 1, -2, 'kid', 4); S.set(8, 1, -2, 'kid', 4);
  } },
  { id: 'bookshop', sec: 'town', sink: 1, name: 'Книжный магазин', note: 'Стены из книг, кресло у камина, лесенка на второй этаж и кот в витрине', make: (S) => {
    S.box(-1, 0, -3, 9, 0, 9, 'paving');
    bpShell(S, { x0: 0, z0: 0, x1: 8, z1: 8, n: 2, h: 5, wall: ['boards_green', 'bricks'], corner: 'planks_dark', band: 'planks_dark', floor: 'parquet', roof: false, w: (i, L) => i === 2 || i === L - 2, hi: 3 });
    S.box(1, 1, 0, 3, 3, 0, 'glass'); S.box(5, 1, 0, 7, 3, 0, 'boards_green'); S.set(6, 2, 0, 'pane', 5); S.door(5, 1, 0, 5); S.sign(2, 4, -1, 5, 'КНИГИ'); S.set(6, 3, -1, 'awning_red', 5); S.set(5, 3, -1, 'awning_red', 5); S.set(4, 3, -1, 'sconce', 5);
    S.box(0, 10, 0, 8, 10, 8, 'planks_dark'); S.gablex(0, 8, 0, 8, 10, 'slate', 'bricks'); S.set(0, 12, 4, 'pane', 1); S.set(8, 12, 4, 'pane', 0);
    for (let z = 1; z <= 7; z++) for (const y of [1, 2, 3]) { if (z !== 4) S.set(1, y, z, 'bookshelf'); if (z > 2) S.set(7, y, z, 'bookshelf'); } S.set(1, 1, 4, 'fireplace', 0); S.set(1, 2, 4, 'bookshelf'); S.set(1, 3, 4, 'bookshelf'); for (const z of [2, 6]) S.set(0, 3, z, 'boards_green'), S.set(0, 2, z, 'boards_green'), S.set(8, 2, z, 'boards_green'), S.set(8, 3, z, 'boards_green'); for (let y = 1; y <= 3; y++) S.set(1, y, 1, 'air'); for (let y = 1; y <= 3; y++) S.del(1, y, 1);
    S.set(2, 1, 1, 'table'); S.set(2, 2, 1, 'bookstack'); S.set(3, 1, 1, 'catbed'); S.set(3, 1, 5, 'armchair', 1); S.set(2, 1, 3, 'rug'); S.set(5, 1, 3, 'cashdesk', 5); S.set(4, 4, 3, 'chandelier');
    for (let y = 1; y <= 4; y++) S.set(4, y, 7, 'ladder', 5); S.set(4, 5, 7, 'trapdoor', 3); S.box(3, 1, 7, 5, 3, 7, 'bookshelf'); for (let y = 1; y <= 3; y++) S.set(4, y, 7, 'ladder', 5); S.set(4, 4, 7, 'ladder', 5);
    for (const y of [6, 7, 8]) for (let z = 1; z <= 7; z++) if (z !== 2 && z !== 6) S.set(1, y, z, 'bookshelf'); S.set(6, 6, 2, 'desk', 1); S.set(6, 7, 2, 'tablelamp'); S.set(5, 6, 2, 'chair', 0); S.set(7, 6, 6, 'clock_tall', 1); S.set(3, 6, 1, 'csofa_green', 4); S.set(4, 6, 1, 'csofa_green', 4); S.set(4, 9, 4, 'chandelier'); S.set(6, 6, 6, 'globe');
    S.set(0, 1, -1, 'crate'); S.set(0, 2, -1, 'bookstack'); S.set(8, 1, -2, 'streetlamp'); S.set(7, 1, -1, 'pot_flower'); S.set(3, 1, 2, 'cat', 5); S.set(5, 1, 4, 'man', 5);
  } },
);
bpIndex();
