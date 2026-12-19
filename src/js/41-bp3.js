// ===================== Заготовки версии 3 =====================
// Те же правила, что в 40-bp.js: перёд — сторона −z (z = 0), дверь смотрит наружу (5); растения — на своей траве;
// мелочь «на пол» (ваза, телевизор, торт) — на столе, тумбе или целом блоке заготовки; висящий свет — под своим потолком.
// sec — раздел справочника (BP_SECS), set: true — маленький набор.
const FLW = ['tulip', 'daisy', 'cornflower', 'peony', 'flower_red', 'flower_yellow'];
BLUEPRINTS.push(
  // ---------- Наборы ----------
  { id: 'set_bench', sec: 'sets', name: 'Скамейка с фонарём', note: 'Скамейка, фонарь, урна и клумбы на брусчатке', make: (S) => {
    S.box(0, 0, 0, 6, 0, 2, 'paving');
    S.set(2, 1, 1, 'bench', 5); S.set(3, 1, 1, 'bench', 5); S.set(4, 1, 1, 'bench', 5);
    S.set(1, 1, 1, 'streetlamp'); S.set(5, 1, 1, 'bin');
    S.set(0, 1, 1, 'planter_red'); S.set(6, 1, 1, 'planter_mix');
  } },
  { id: 'set_kitchen', sec: 'sets', name: 'Кухонный уголок', note: 'Плита, мойка, тумбы, холодильник, стол на двоих', make: (S) => {
    S.box(0, 0, 0, 5, 0, 4, 'marble_tiles');
    for (let y = 1; y <= 3; y++) for (let x = 0; x <= 5; x++) S.set(x, y, 4, 'planks_birch');
    S.set(0, 1, 3, 'fridge', 5); S.set(0, 2, 3, 'fridge', 5);
    S.set(1, 1, 3, 'counter', 5); S.set(2, 1, 3, 'sink', 5); S.set(3, 1, 3, 'stove', 5); S.set(4, 1, 3, 'counter', 5); S.set(5, 1, 3, 'counter', 5);
    S.set(5, 2, 3, 'vase_white'); S.set(1, 2, 3, 'cake');
    S.set(2, 3, 3, 'clock', 5); S.set(4, 3, 3, 'shelf_books', 5);
    S.set(3, 1, 1, 'table'); S.set(3, 2, 1, 'candles'); S.set(2, 1, 1, 'chair', 0); S.set(4, 1, 1, 'chair', 1);
  } },
  { id: 'set_living', sec: 'sets', name: 'Гостиная', note: 'Диваны, кресло, телевизор, торшер и ковёр', make: (S) => {
    S.box(0, 0, 0, 6, 0, 5, 'planks_oak');
    for (let y = 1; y <= 3; y++) for (let x = 0; x <= 6; x++) S.set(x, y, 5, 'planks_oak');
    for (let z = 1; z <= 3; z++) for (let x = 2; x <= 4; x++) S.set(x, 1, z, 'rug');
    S.set(2, 1, 4, 'sofa_blue', 5); S.set(3, 1, 4, 'sofa_blue', 5); S.set(4, 1, 4, 'sofa_blue', 5);
    S.set(6, 1, 2, 'armchair', 1); S.set(6, 1, 4, 'floorlamp');
    S.set(3, 1, 0, 'table'); S.set(3, 2, 0, 'tv', 4);
    S.set(0, 1, 4, 'bookshelf'); S.set(0, 2, 4, 'bookshelf'); S.set(0, 1, 3, 'pot_fern');
    S.set(3, 3, 4, 'painting_4', 5); S.set(5, 3, 4, 'clock', 5);
  } },
  { id: 'set_bath', sec: 'sets', name: 'Ванная', note: 'Ванна, умывальник с зеркалом, плитка и коврик', make: (S) => {
    S.box(0, 0, 0, 4, 0, 3, 'marble_tiles');
    for (let y = 1; y <= 3; y++) { for (let x = 0; x <= 4; x++) S.set(x, y, 3, 'quartz'); for (let z = 0; z <= 2; z++) S.set(0, y, z, 'quartz'); }
    S.set(1, 1, 1, 'bathtub'); S.set(1, 1, 2, 'bathtub');
    S.set(3, 1, 2, 'basin', 5); S.set(3, 2, 2, 'mirror', 5);
    S.set(2, 1, 1, 'carpet_lightblue'); S.set(4, 1, 0, 'barrel'); S.set(4, 2, 0, 'candles'); S.set(4, 1, 2, 'pot_fern');
  } },
  { id: 'set_bedroom', sec: 'sets', name: 'Спальня', note: 'Кровать, шкаф, тумбочка со свечами, полка и картина', make: (S) => {
    S.box(0, 0, 0, 5, 0, 4, 'planks_dark');
    for (let y = 1; y <= 3; y++) for (let x = 0; x <= 5; x++) S.set(x, y, 4, 'planks_spruce');
    S.bed(2, 1, 2, 'bed_blue', 5); S.bed(3, 1, 2, 'bed_blue', 5);
    S.set(1, 1, 3, 'table'); S.set(1, 2, 3, 'candles'); S.set(4, 1, 3, 'table'); S.set(4, 2, 3, 'vase_blue');
    S.set(5, 1, 3, 'wardrobe', 5); S.set(5, 2, 3, 'wardrobe', 5);
    S.set(2, 3, 3, 'painting_1', 5); S.set(3, 3, 3, 'shelf_books', 5);
    for (let x = 1; x <= 4; x++) S.set(x, 1, 0, 'carpet_lightblue');
  } },
  { id: 'set_flowerbed', sec: 'sets', name: 'Клумба', note: 'Круглая клумба: цветы кольцами и куст в середине', make: (S) => {
    S.disk(3, 3, 3.3, 0, 'grass');
    S.ring(1, 1, 5, 5, 0, 'grass');
    S.set(3, 1, 3, 'bush_flower');
    let n = 0;
    for (let z = 0; z <= 6; z++) for (let x = 0; x <= 6; x++) {
      const q = S.get(x, 0, z); if (!q || (x === 3 && z === 3)) continue;
      const d = Math.hypot(x - 3, z - 3);
      S.set(x, 1, z, d < 1.6 ? 'peony' : d < 2.6 ? FLW[n++ % 2 ? 0 : 4] : FLW[1 + (n++ % 2) * 4 % 6]);
    }
    for (const [x, z] of [[-1, 3], [7, 3]]) S.set(x, 0, z, 'planter_mix');
  } },
  { id: 'set_bbq', sec: 'sets', name: 'Мангал во дворе', note: 'Мангал, стол под зонтом, скамейки и фонарь', make: (S) => {
    S.box(0, 0, 0, 6, 0, 4, 'paving');
    S.set(1, 1, 3, 'grill');
    S.set(4, 1, 2, 'table'); S.set(4, 2, 2, 'umbrella_red');
    S.set(4, 1, 1, 'bench', 4); S.set(4, 1, 3, 'bench', 5); S.set(5, 1, 1, 'bench', 4); S.set(5, 1, 3, 'bench', 5);
    S.set(0, 1, 0, 'fence_oak'); S.set(0, 2, 0, 'lantern', 2);
    S.set(6, 1, 4, 'barrel'); S.set(0, 1, 4, 'crate');
  } },
  { id: 'set_cafetable', sec: 'sets', name: 'Столик кафе', note: 'Два столика с зонтами и стульями, клумба', make: (S) => {
    S.box(0, 0, 0, 6, 0, 2, 'paving');
    for (const [x, u] of [[1, 'umbrella_blue'], [5, 'umbrella_red']]) {
      S.set(x, 1, 1, 'table'); S.set(x, 2, 1, u); S.set(x - 1, 1, 1, 'chair', 0); S.set(x + 1, 1, 1, 'chair', 1);
    }
    S.set(3, 1, 2, 'planter_red'); S.set(3, 1, 0, 'streetlamp');
  } },
  { id: 'set_swing', sec: 'sets', name: 'Качели', note: 'Две качели на бревенчатой раме над песком', make: (S) => {
    S.box(0, 0, 0, 4, 0, 2, 'sand');
    for (const x of [0, 4]) for (let y = 1; y <= 4; y++) S.set(x, y, 1, 'log_oak');
    for (let x = 0; x <= 4; x++) S.set(x, 5, 1, 'log_oak');
    S.set(1, 4, 1, 'swing'); S.set(3, 4, 1, 'swing');
  } },
  { id: 'set_mailbox', sec: 'sets', name: 'Калитка с почтовым ящиком', note: 'Забор, калитка, почтовый ящик и цветы', make: (S) => {
    S.box(0, 0, 0, 8, 0, 1, 'grass');
    for (let x = 0; x <= 8; x++) if (x !== 4) S.set(x, 1, 1, 'fence_oak');
    S.set(4, 1, 1, 'gate_oak', 5);
    S.set(3, 2, 1, 'lantern', 2); S.set(5, 2, 1, 'lantern', 2);
    S.set(6, 1, 0, 'mailbox', 5);
    S.set(1, 1, 0, 'tulip'); S.set(2, 1, 0, 'daisy'); S.set(7, 1, 0, 'peony'); S.set(8, 1, 0, 'cornflower');
    S.set(4, 0, 0, 'gravel'); S.set(4, 0, 1, 'gravel');
  } },
  { id: 'set_woodpile', sec: 'sets', name: 'Поленница', note: 'Дрова под навесом, ящики, бочки и сено', make: (S) => {
    S.box(0, 0, 0, 5, 0, 2, 'gravel');
    for (let x = 0; x <= 5; x++) for (let y = 1; y <= 2; y++) S.set(x, y, 2, 'log_oak');
    for (const x of [0, 5]) S.set(x, 3, 2, 'log_oak');
    for (let x = 0; x <= 5; x++) { S.sl(x, 4, 2, 'planks_spruce'); S.sl(x, 4, 1, 'planks_spruce'); }
    for (const x of [0, 5]) { S.set(x, 1, 1, 'fence_spruce'); S.set(x, 2, 1, 'fence_spruce'); S.set(x, 3, 1, 'fence_spruce'); }
    S.set(1, 1, 0, 'crate'); S.set(1, 2, 0, 'crate'); S.set(2, 1, 0, 'barrel'); S.set(4, 1, 0, 'hay');
  } },
  { id: 'set_road', sec: 'sets', name: 'Кусок улицы', note: 'Асфальт, тротуары, фонари, скамейка и урны', make: (S) => {
    for (let x = 0; x <= 10; x++) { for (let z = 2; z <= 4; z++) S.set(x, 0, z, 'road'); S.set(x, 0, 0, 'paving'); S.set(x, 0, 1, 'paving'); S.set(x, 0, 5, 'paving'); S.set(x, 0, 6, 'paving'); }
    for (let x = 0; x <= 10; x += 2) S.set(x, 0, 3, 'concrete_white');
    for (const x of [0, 5, 10]) { S.set(x, 1, 1, 'streetlamp'); S.set(x, 1, 5, 'streetlamp'); }
    S.set(2, 1, 0, 'bench', 4); S.set(3, 1, 0, 'bench', 4); S.set(7, 1, 6, 'bench', 5); S.set(8, 1, 6, 'bench', 5);
    S.set(4, 1, 0, 'bin'); S.set(6, 1, 6, 'bin');
  } },
  { id: 'set_fireplace', sec: 'sets', name: 'Камин с креслами', note: 'Камин с трубой, два кресла, ковёр и часы', make: (S) => {
    S.box(0, 0, 0, 4, 0, 4, 'planks_dark');
    for (let y = 1; y <= 4; y++) for (let x = 0; x <= 4; x++) S.set(x, y, 4, 'bricks');
    S.set(2, 1, 3, 'fireplace', 5); S.set(1, 1, 3, 'bricks'); S.set(3, 1, 3, 'bricks');
    S.sl(1, 2, 3, 'bricks', true); S.sl(2, 2, 3, 'bricks', true); S.sl(3, 2, 3, 'bricks', true);
    S.set(1, 3, 3, 'candles'); S.set(3, 3, 3, 'vase_blue'); S.set(2, 3, 3, 'clock', 5);
    for (let y = 5; y <= 6; y++) S.set(2, y, 4, 'bricks');
    S.set(1, 1, 1, 'armchair', 4); S.set(3, 1, 1, 'armchair', 4);
    S.set(2, 1, 1, 'rug'); S.set(2, 1, 2, 'rug');
  } },
  { id: 'set_music', sec: 'sets', name: 'Музыкальный уголок', note: 'Пианино, стул, торшер, ваза и картина', make: (S) => {
    S.box(0, 0, 0, 4, 0, 3, 'planks_birch');
    for (let y = 1; y <= 3; y++) for (let x = 0; x <= 4; x++) S.set(x, y, 3, 'planks_birch');
    S.set(1, 1, 2, 'piano', 5); S.set(2, 1, 2, 'piano', 5); S.set(1, 1, 0, 'chair', 4);
    S.set(4, 1, 2, 'floorlamp'); S.set(0, 1, 2, 'table'); S.set(0, 2, 2, 'vase_blue');
    S.set(2, 3, 2, 'painting_3', 5); S.set(3, 1, 1, 'rug'); S.set(3, 1, 0, 'rug');
  } },
  { id: 'set_camp', sec: 'sets', name: 'Привал', note: 'Палатка, котелок на огне, брёвна-сиденья и фонарь', make: (S) => {
    S.box(0, 0, 0, 7, 0, 5, 'grass');
    for (let z = 2; z <= 5; z++) { S.set(1, 1, z, 'wool_green'); S.set(4, 1, z, 'wool_green'); S.set(2, 2, z, 'wool_green'); S.set(3, 2, z, 'wool_green'); }
    for (let z = 3; z <= 5; z++) { S.set(2, 1, z, 'carpet_brown'); S.set(3, 1, z, 'carpet_brown'); }
    S.set(6, 0, 1, 'cobble'); S.set(6, 1, 1, 'cauldron');
    S.set(5, 1, 0, 'log_spruce'); S.set(7, 1, 2, 'log_spruce');
    S.set(0, 1, 0, 'fence_spruce'); S.set(0, 2, 0, 'lantern', 2);
    S.set(7, 1, 5, 'mushroom_red'); S.set(6, 1, 5, 'tallgrass'); S.set(0, 1, 5, 'bush');
  } },
  { id: 'set_stall', sec: 'sets', name: 'Лоток с фруктами', note: 'Прилавок под полосатой крышей, ящики и тыквы', make: (S) => {
    S.box(0, 0, 0, 4, 0, 2, 'paving');
    for (const [x, z] of [[0, 0], [4, 0], [0, 2], [4, 2]]) for (let y = 1; y <= 3; y++) S.set(x, y, z, 'fence_dark');
    for (let z = 0; z <= 2; z++) for (let x = 0; x <= 4; x++) S.set(x, 4, z, x % 2 ? 'wool_white' : 'wool_red');
    S.set(1, 1, 0, 'counter', 5); S.set(2, 1, 0, 'counter', 5); S.set(3, 1, 0, 'counter', 5);
    S.set(1, 2, 0, 'pumpkin'); S.set(3, 2, 0, 'vase_white'); S.set(2, 2, 0, 'cake');
    S.set(1, 1, 2, 'crate'); S.set(3, 1, 2, 'crate'); S.set(2, 1, 2, 'barrel');
    S.set(2, 3, 1, 'lantern', 3);
  } },
  { id: 'set_flags', sec: 'sets', name: 'Флаги у входа', note: 'Три флага на высоких флагштоках и клумбы', make: (S) => {
    S.box(0, 0, 0, 6, 0, 1, 'marble_tiles');
    for (const x of [1, 3, 5]) { for (let y = 1; y <= 3; y++) S.set(x, y, 1, 'fence_dark'); S.set(x, 4, 1, 'flag', 0); }
    S.set(0, 1, 1, 'planter_mix'); S.set(2, 1, 1, 'planter_red'); S.set(4, 1, 1, 'planter_red'); S.set(6, 1, 1, 'planter_mix');
  } },
  { id: 'set_signpost', sec: 'sets', name: 'Столб с вывесками', note: 'Столб с тремя вывесками и фонарём', make: (S) => {
    S.set(1, 0, 1, 'cobble');
    for (let y = 1; y <= 4; y++) S.set(1, y, 1, 'log_spruce');
    S.set(1, 2, 0, 'sign_cafe', 5); S.set(0, 3, 1, 'sign_bread', 1); S.set(2, 3, 1, 'sign_flowers', 0);
    S.set(1, 5, 1, 'lantern', 2);
    S.set(0, 0, 0, 'grass'); S.set(0, 1, 0, 'daisy'); S.set(2, 0, 2, 'grass'); S.set(2, 1, 2, 'tulip');
  } },
  { id: 'set_zen', sec: 'sets', name: 'Восточная дорожка', note: 'Гравий, каменные фонари, бонсай и сакура', make: (S) => {
    S.box(0, 0, 0, 8, 0, 4, 'grass');
    for (let x = 0; x <= 8; x++) S.set(x, 0, 2, 'gravel');
    for (const x of [1, 4, 7]) S.sl(x, 1, 2, 'smoothstone');
    for (const x of [0, 4, 8]) { S.set(x, 0, 0, 'cobble'); S.set(x, 1, 0, 'toro'); }
    S.set(2, 0, 4, 'cobble'); S.set(2, 1, 4, 'bonsai'); S.set(6, 0, 4, 'cobble'); S.set(6, 1, 4, 'bonsai');
    S.tree(8, 1, 4, 'sakura', 3, 2);
    S.set(1, 1, 4, 'reeds'); S.set(3, 1, 0, 'peony');
  } },
  { id: 'set_cart', sec: 'sets', name: 'Вагонетка', note: 'Рельсы на шпалах и тележка с колёсами', make: (S) => {
    S.box(0, 0, 0, 10, 0, 2, 'gravel');
    for (let x = 0; x <= 10; x++) S.set(x, 1, 1, 'rail');
    S.del(4, 1, 1); S.del(5, 1, 1);
    S.box(4, 1, 1, 5, 1, 1, 'planks_dark'); S.box(4, 2, 1, 5, 2, 1, 'crate');
    for (const x of [4, 5]) { S.set(x, 1, 0, 'wheel', 5); S.set(x, 1, 2, 'wheel', 4); }
    S.set(10, 1, 0, 'fence_oak'); S.set(10, 2, 0, 'lantern', 2);
  } },

  // ---------- Дома ----------
  { id: 'cottage', sec: 'home', name: 'Коттедж с верандой', note: 'Дом с верандой, камином, кухней и спальней', make: (S) => {
    S.box(0, 0, 0, 10, 0, 8, 'cobble');
    S.walls(0, 3, 10, 8, 1, 4, 'planks_birch', 'log_oak');
    for (const y of [2, 3]) { for (const x of [2, 8]) { S.set(x, y, 3, 'pane', 5); S.set(x, y, 8, 'pane', 4); } S.set(0, y, 5, 'pane', 1); S.set(10, y, 6, 'pane', 0); }
    S.door(5, 1, 3, 5);
    // веранда
    for (let x = 0; x <= 10; x++) for (let z = 0; z <= 2; z++) S.set(x, 0, z, 'planks_oak');
    for (const x of [0, 4, 6, 10]) for (let y = 1; y <= 4; y++) S.set(x, y, 0, 'fence_oak');
    for (let x = 1; x <= 9; x++) if (x !== 5) S.set(x, 1, 0, x === 4 || x === 6 ? 'fence_oak' : 'fence_oak');
    S.del(5, 1, 0);
    for (let x = -1; x <= 11; x++) for (let z = 0; z <= 2; z++) S.sl(x, 5, z, 'roof', true);
    S.gable(0, 10, 3, 8, 5, 'roof', 'planks_birch', 0);
    S.set(1, 1, 1, 'armchair', 4); S.set(2, 1, 1, 'table'); S.set(2, 2, 1, 'vase_white'); S.set(9, 1, 1, 'swing');
    S.del(9, 1, 1); S.set(8, 1, 1, 'pot_flower', 0); S.set(3, 4, 1, 'lantern', 3); S.set(7, 4, 1, 'lantern', 3);
    // внутри: кухня слева, гостиная справа
    S.set(1, 1, 7, 'counter', 5); S.set(2, 1, 7, 'stove', 5); S.set(3, 1, 7, 'sink', 5); S.set(1, 1, 6, 'fridge', 0); S.set(1, 2, 6, 'fridge', 0);
    S.set(3, 1, 5, 'table'); S.set(3, 2, 5, 'candles'); S.set(4, 1, 5, 'chair', 1);
    S.set(8, 1, 7, 'fireplace', 5); for (let y = 2; y <= 7; y++) S.set(8, y, 8, 'bricks'); S.set(8, 2, 7, 'bricks');
    S.set(7, 1, 5, 'sofa_gray', 4); S.set(8, 1, 5, 'sofa_gray', 4); S.set(9, 1, 5, 'armchair', 4);
    S.set(8, 1, 6, 'rug'); S.set(7, 1, 6, 'rug');
    S.bed(9, 1, 7, 'bed_red', 1); S.del(9, 1, 7); S.del(8, 1, 7); S.set(8, 1, 7, 'fireplace', 5);
    S.set(9, 1, 4, 'bookshelf'); S.set(9, 2, 4, 'bookshelf'); S.set(5, 3, 7, 'painting_2', 5);
    S.set(5, 4, 6, 'chandelier');
    S.box(1, 5, 4, 9, 5, 7, 'planks_birch');
  } },
  { id: 'modern', sec: 'home', name: 'Современный дом', note: 'Бетон и стекло, плоская крыша с террасой, гостиная с телевизором', make: (S) => {
    S.box(0, 0, 0, 10, 0, 7, 'smoothstone');
    S.walls(0, 0, 10, 7, 1, 3, 'concrete_white');
    for (let y = 1; y <= 3; y++) { for (let x = 2; x <= 8; x++) S.set(x, y, 0, 'glass'); for (let z = 2; z <= 5; z++) S.set(10, y, z, 'glass'); }
    S.del(2, 1, 0); S.del(2, 2, 0); S.door(2, 1, 0, 5);
    S.box(0, 4, 0, 10, 4, 7, 'concrete_gray');
    S.walls(0, 0, 5, 7, 5, 7, 'concrete_white');
    for (let y = 5; y <= 6; y++) for (let x = 1; x <= 4; x++) S.set(x, y, 0, 'glass');
    S.box(0, 8, 0, 5, 8, 7, 'concrete_gray');
    for (let x = 6; x <= 10; x++) { S.set(x, 5, 0, 'pane', 5); S.set(x, 5, 7, 'pane', 4); }
    for (let z = 1; z <= 6; z++) S.set(10, 5, z, 'pane', 0);
    S.set(8, 5, 3, 'table'); S.set(8, 6, 3, 'umbrella_blue'); S.set(7, 5, 3, 'chair', 0); S.set(9, 5, 3, 'chair', 1);
    S.set(6, 5, 6, 'planter_mix'); S.set(9, 5, 6, 'planter_red');
    // внутри первого этажа
    S.set(4, 1, 6, 'sofa_gray', 5); S.set(5, 1, 6, 'sofa_gray', 5); S.set(6, 1, 6, 'sofa_gray', 5);
    S.set(5, 1, 2, 'table'); S.set(5, 2, 2, 'tv', 4);
    for (let z = 3; z <= 5; z++) for (let x = 4; x <= 6; x++) S.set(x, 1, z, 'carpet_gray');
    S.set(8, 1, 6, 'floorlamp'); S.set(1, 1, 6, 'fridge', 4); S.set(1, 1, 5, 'counter', 0); S.set(1, 1, 4, 'stove', 0); S.set(1, 1, 3, 'sink', 0);
    S.set(1, 3, 2, 'clock', 0); S.set(9, 1, 1, 'pot_cactus');
    S.set(3, 3, 6, 'chandelier'); S.del(3, 3, 6); S.set(7, 3, 4, 'glow'); S.del(7, 3, 4);
    // лестница на крышу снаружи
    for (let y = 1; y <= 4; y++) S.set(0, y, 3, 'concrete_white');
    for (let y = 1; y <= 4; y++) S.set(-1, y, 3, 'ladder', 1);
    S.set(-1, 0, 3, 'smoothstone');
  } },
  { id: 'barn', sec: 'home', name: 'Амбар', note: 'Красный амбар: сеновал, ворота, бочки и загон', make: (S) => {
    S.box(0, 0, 0, 8, 0, 10, 'planks_dark');
    S.walls(0, 0, 8, 10, 1, 5, 'terra_red', 'planks_birch');
    for (let y = 1; y <= 5; y++) S.set(4, y, 0, 'planks_birch');
    for (const x of [3, 5]) { S.del(x, 1, 0); S.del(x, 2, 0); S.door(x, 1, 0, 5); }
    S.del(4, 1, 0); S.del(4, 2, 0); S.set(4, 1, 0, 'air'); S.del(4, 1, 0);
    S.gable(0, 8, 0, 10, 6, 'planks_dark', 'terra_red');
    S.set(4, 9, 0, 'pane', 5);
    S.box(1, 4, 6, 7, 4, 9, 'planks_oak');
    for (let x = 1; x <= 7; x++) for (const z of [8, 9]) S.set(x, 5, z, 'hay');
    S.del(7, 5, 9); for (let y = 1; y <= 4; y++) S.set(7, y, 9, 'ladder', 5);
    S.set(1, 1, 9, 'hay'); S.set(2, 1, 9, 'hay'); S.set(1, 2, 9, 'hay'); S.set(1, 3, 9, 'hay'); S.set(7, 1, 1, 'barrel'); S.set(7, 1, 2, 'barrel'); S.set(1, 1, 1, 'crate');
    S.set(2, 3, 1, 'lantern', 2); S.del(2, 3, 1); S.set(4, 3, 5, 'chandelier'); S.del(4, 3, 5);
    S.set(2, 4, -1, 'torch', 5); S.set(6, 4, -1, 'torch', 5);
    // загон
    S.box(9, 0, 2, 14, 0, 8, 'grass');
    S.fence(9, 2, 14, 8, 1, 'fence_oak', [14, 5, 'gate_oak', 0]);
    S.set(12, 1, 4, 'hay'); S.set(12, 1, 6, 'tallgrass'); S.set(11, 1, 3, 'pumpkin');
  } },
  { id: 'izba', sec: 'home', name: 'Изба', note: 'Бревенчатая изба с резным крыльцом, печью и лавками', make: (S) => {
    S.box(0, 0, 0, 7, 0, 6, 'cobble');
    for (let y = 1; y <= 4; y++) { S.ring(0, 0, 7, 6, y, 'log_spruce'); }
    for (const y of [2, 3]) { S.set(2, y, 0, 'pane', 5); S.set(5, y, 0, 'pane', 5); S.set(0, y, 3, 'pane', 1); S.set(7, y, 3, 'pane', 0); }
    S.del(3, 1, 6); S.del(3, 2, 6); S.door(3, 1, 6, 4);
    S.gable(0, 7, 0, 6, 5, 'planks_dark', 'planks_spruce');
    for (let z = 1; z <= 5; z++) { S.set(0, 5, z, 'log_spruce'); S.set(7, 5, z, 'log_spruce'); }
    S.set(3, 8, 0, 'pane', 5); S.set(4, 8, 0, 'pane', 5);
    // наличники
    for (const x of [2, 5]) { S.st(x, 4, -1, 'planks_dark', 5, true); S.sl(x, 1, -1, 'planks_dark', true); }
    // крыльцо сзади
    S.box(2, 0, 7, 4, 0, 8, 'planks_spruce'); for (const x of [2, 4]) for (let y = 1; y <= 3; y++) S.set(x, y, 8, 'fence_spruce');
    for (let x = 2; x <= 4; x++) S.sl(x, 4, 8, 'planks_dark'); for (let x = 2; x <= 4; x++) S.sl(x, 4, 7, 'planks_dark');
    S.st(3, 0, 9, 'planks_spruce', 4);
    // печь
    S.set(5, 1, 5, 'fireplace', 5); S.set(6, 1, 5, 'cobble'); S.set(5, 2, 5, 'cobble'); S.set(6, 2, 5, 'cobble'); for (let y = 3; y <= 9; y++) S.set(5, y, 6, 'bricks');
    S.set(1, 1, 1, 'bench', 0); S.set(1, 1, 2, 'bench', 0); S.set(2, 1, 2, 'table'); S.set(2, 2, 2, 'cake');
    S.set(6, 1, 1, 'chest', 1); S.bed(5, 1, 3, 'bed_red', 1); S.del(5, 1, 3); S.del(6, 1, 3); S.bed(6, 1, 2, 'bed_red', 1);
    S.del(6, 1, 1); S.set(6, 1, 1, 'barrel');
    S.set(1, 3, 5, 'painting_1', 5); S.set(3, 4, 3, 'lantern', 3);
    S.box(1, 5, 1, 6, 5, 5, 'planks_spruce');
  } },
  { id: 'villa', sec: 'home', name: 'Вилла у моря', note: 'Белая вилла с бассейном, зонтами и террасой', make: (S) => {
    S.box(0, 0, 0, 14, 0, 12, 'sandstone');
    // бассейн
    S.box(1, 0, 1, 6, 0, 4, 'water'); S.set(1, 1, 0, 'lifebuoy', 5); S.del(1, 1, 0);
    S.set(8, 1, 2, 'umbrella_blue'); S.set(8, 0, 2, 'sandstone'); S.set(10, 1, 2, 'umbrella_red');
    S.set(8, 1, 1, 'chair', 5); S.set(10, 1, 1, 'chair', 5);
    // дом
    S.walls(2, 6, 12, 12, 1, 4, 'quartz', 'column_marble');
    for (let y = 1; y <= 3; y++) for (let x = 4; x <= 10; x++) if (x % 2 === 0) S.set(x, y, 6, 'glass');
    S.del(7, 1, 6); S.del(7, 2, 6); S.door(7, 1, 6, 5);
    S.box(2, 5, 6, 12, 5, 12, 'quartz');
    S.hip(1, 5, 13, 13, 6, 'roof');
    S.set(4, 1, 11, 'sofa_blue', 5); S.set(5, 1, 11, 'sofa_blue', 5); S.set(3, 1, 9, 'armchair', 0);
    S.set(5, 1, 9, 'table'); S.set(5, 2, 9, 'vase_blue');
    S.set(10, 1, 11, 'counter', 5); S.set(11, 1, 11, 'stove', 5); S.set(11, 1, 10, 'fridge', 1); S.set(11, 2, 10, 'fridge', 1);
    S.bed(9, 1, 8, 'bed_blue', 4); S.set(7, 4, 9, 'chandelier');
    S.set(3, 3, 11, 'painting_2', 5); S.set(7, 1, 11, 'pot_fern');
    for (const x of [2, 12]) { S.set(x, 1, 5, 'pot_flower'); }
  } },
  { id: 'townhouse', sec: 'home', name: 'Городской дом', note: 'Узкий кирпичный дом в три этажа с балконом', make: (S) => {
    S.box(0, 0, 0, 5, 0, 6, 'stonebricks');
    for (let y = 1; y <= 12; y++) S.ring(0, 0, 5, 6, y, 'darkbricks');
    for (const y of [4, 8]) S.box(1, y, 1, 4, y, 5, 'planks_oak');
    S.door(2, 1, 0, 5); S.st(2, 0, -1, 'stonebricks', 5);
    for (const y of [2, 3, 6, 7, 10, 11]) { S.set(4, y, 0, 'pane', 5); S.set(1, y, 6, 'pane', 4); S.set(2, y, 6, 'pane', 4); }
    S.set(1, 2, 0, 'pane', 5); S.set(1, 3, 0, 'pane', 5);
    S.box(0, 13, 0, 5, 13, 6, 'stonebricks');
    for (let x = 0; x <= 5; x++) { S.set(x, 14, 0, 'wall_bricks'); S.set(x, 14, 6, 'wall_bricks'); }
    // балкон
    S.del(2, 9, 0); S.del(2, 10, 0); S.door(2, 9, 0, 5);
    for (let x = 1; x <= 4; x++) { S.sl(x, 8, -1, 'stonebricks', true); S.set(x, 9, -1, 'bars'); }
    S.set(1, 10, -1, 'air'); S.del(1, 10, -1);
    S.set(2, 3, -1, 'awning_blue', 5); S.set(3, 3, -1, 'awning_blue', 5);
    // лестницы
    for (let y = 1; y <= 12; y++) { S.del(4, y, 5); S.set(4, y, 5, 'ladder', 5); }
    for (const y of [4, 8]) S.del(4, y, 5);
    S.set(4, 4, 5, 'ladder', 5); S.set(4, 8, 5, 'ladder', 5);
    // этажи
    S.set(1, 1, 5, 'counter', 5); S.set(2, 1, 5, 'stove', 5); S.set(1, 1, 3, 'table'); S.set(2, 1, 3, 'chair', 1);
    S.set(1, 5, 5, 'sofa_blue', 5); S.set(2, 5, 5, 'sofa_blue', 5); S.set(1, 5, 1, 'table'); S.set(1, 6, 1, 'tv', 4);
    S.bed(2, 9, 4, 'bed_red', 5); S.set(1, 9, 5, 'wardrobe', 5);
    S.set(2, 3, 3, 'chandelier'); S.set(2, 7, 3, 'chandelier'); S.set(2, 12, 3, 'chandelier');
    S.set(4, 0, -1, 'stonebricks'); S.set(4, 1, -1, 'mailbox', 5);
  } },
  { id: 'beachhouse', sec: 'home', name: 'Домик на сваях', note: 'Бунгало над водой: сваи, мостки, гамак-качели', make: (S) => {
    for (const x of [0, 3, 6]) for (const z of [0, 3, 6]) for (let y = 0; y <= 2; y++) S.set(x, y, z, 'log_spruce');
    S.box(0, 3, 0, 6, 3, 6, 'planks_spruce');
    S.walls(1, 1, 5, 5, 4, 6, 'planks_birch', 'log_spruce');
    S.set(1, 5, 3, 'pane', 1); S.set(5, 5, 3, 'pane', 0); S.set(3, 5, 5, 'pane', 4);
    S.door(3, 4, 1, 5);
    S.box(1, 7, 1, 5, 7, 5, 'planks_spruce');
    for (let k = 0; k <= 3; k++) S.ring(k, k, 6 - k, 6 - k, 7 + k, 'hay');
    for (let x = 0; x <= 6; x++) { if (x !== 3) S.set(x, 4, 0, 'fence_spruce'); }
    S.set(0, 5, 0, 'lantern', 2); S.set(6, 5, 0, 'lantern', 2);
    S.bed(2, 4, 3, 'bed_blue', 4); S.set(4, 4, 4, 'table'); S.set(4, 5, 4, 'candles'); S.set(4, 6, 2, 'lifebuoy', 4);
    // мостки к берегу
    for (let z = -1; z >= -5; z--) { S.set(3, 3, z, 'planks_spruce'); if (z % 2) S.set(2, 0, z, 'log_spruce'), S.set(2, 1, z, 'log_spruce'), S.set(2, 2, z, 'log_spruce'); }
    S.set(4, 4, -3, 'fence_spruce'); S.set(4, 5, -3, 'lantern', 2);
  } },

  // ---------- Город ----------
  { id: 'bakery', sec: 'town', name: 'Пекарня', note: 'Пекарня с вывеской, маркизой, прилавком и тортами', make: (S) => {
    S.box(0, 0, 0, 8, 0, 6, 'paving');
    S.walls(0, 0, 8, 6, 1, 4, 'terra_yellow', 'stonebricks');
    for (let y = 1; y <= 2; y++) for (const x of [1, 2, 6, 7]) S.set(x, y, 0, 'glass');
    S.door(4, 1, 0, 5);
    for (let x = 1; x <= 7; x++) S.set(x, 3, -1, 'awning_red', 5);
    S.set(4, 4, -1, 'sign_bread', 5);
    S.box(0, 5, 0, 8, 5, 6, 'planks_dark'); S.gable(0, 8, 0, 6, 6, 'roof', 'terra_yellow');
    for (let x = 1; x <= 7; x++) if (x !== 4) S.set(x, 1, 3, 'counter', 5);
    S.set(1, 2, 3, 'cake'); S.set(3, 2, 3, 'cake'); S.set(5, 2, 3, 'cake'); S.set(7, 2, 3, 'vase_white');
    S.set(1, 1, 5, 'fireplace', 5); S.set(2, 1, 5, 'crate'); S.set(7, 1, 5, 'barrel'); S.set(6, 1, 5, 'hay');
    S.set(4, 4, 3, 'chandelier'); S.set(2, 1, 1, 'chair', 4);
    S.set(0, 1, -1, 'bench', 5); S.set(8, 1, -1, 'planter_red');
  } },
  { id: 'cafe', sec: 'town', name: 'Кафе с террасой', note: 'Кафе: стойка, столики внутри и под зонтами на улице', make: (S) => {
    S.box(0, 0, 0, 10, 0, 10, 'paving');
    S.walls(0, 4, 10, 10, 1, 4, 'bricks');
    for (let y = 1; y <= 3; y++) for (const x of [1, 2, 3, 7, 8, 9]) S.set(x, y, 4, 'glass');
    S.door(5, 1, 4, 5);
    for (let x = 1; x <= 9; x++) S.set(x, 4, 3, 'awning_blue', 5);
    S.set(5, 3, 3, 'sign_cafe', 5); S.del(5, 3, 3); S.set(4, 4, 3, 'sign_cafe', 5); S.del(4, 4, 3); S.set(5, 4, 3, 'awning_blue', 5);
    S.box(0, 5, 4, 10, 5, 10, 'smoothstone'); for (let x = 0; x <= 10; x++) { S.set(x, 6, 4, 'wall_bricks'); S.set(x, 6, 10, 'wall_bricks'); }
    for (const x of [2, 8]) { S.set(x, 1, 1, 'table'); S.set(x, 2, 1, x === 2 ? 'umbrella_red' : 'umbrella_blue'); S.set(x - 1, 1, 1, 'chair', 0); S.set(x + 1, 1, 1, 'chair', 1); }
    S.set(5, 1, 0, 'planter_mix'); S.set(0, 1, 0, 'streetlamp'); S.set(10, 1, 0, 'streetlamp');
    for (let x = 1; x <= 5; x++) S.set(x, 1, 9, 'counter', 5);
    S.set(1, 2, 9, 'cake'); S.set(4, 2, 9, 'vase_blue'); S.set(6, 1, 9, 'fridge', 5); S.set(7, 1, 9, 'stove', 5); S.set(8, 1, 9, 'sink', 5);
    for (const x of [2, 7]) { S.set(x, 1, 6, 'table'); S.set(x, 2, 6, 'candles'); S.set(x - 1, 1, 6, 'chair', 0); S.set(x + 1, 1, 6, 'chair', 1); }
    S.set(5, 4, 7, 'chandelier'); S.set(9, 3, 9, 'clock', 5); S.set(1, 3, 9, 'painting_4', 5);
  } },
  { id: 'flowershop', sec: 'town', name: 'Цветочная лавка', note: 'Лавка с витриной, вёдрами цветов и клумбами у входа', make: (S) => {
    S.box(0, 0, 0, 6, 0, 5, 'marble_tiles');
    S.walls(0, 0, 6, 5, 1, 4, 'concrete_white', 'concrete_green');
    for (let y = 1; y <= 2; y++) for (const x of [1, 2, 4, 5]) S.set(x, y, 0, 'glass');
    S.door(3, 1, 0, 5);
    for (let x = 0; x <= 6; x++) S.set(x, 3, -1, 'awning_red', 5); S.set(3, 4, -1, 'sign_flowers', 5);
    S.box(0, 5, 0, 6, 5, 5, 'concrete_green');
    for (let x = 1; x <= 5; x++) { S.set(x, 1, 4, 'planter_mix'); }
    S.set(1, 1, 1, 'vase_blue'); S.set(5, 1, 1, 'vase_white'); S.del(1, 1, 1); S.del(5, 1, 1); S.set(1, 1, 1, 'crate'); S.set(1, 2, 1, 'vase_blue');
    S.set(5, 1, 1, 'crate'); S.set(5, 2, 1, 'vase_white'); S.set(5, 1, 2, 'pot_flower'); S.set(1, 1, 2, 'pot_fern');
    S.set(3, 2, 4, 'bonsai'); S.del(3, 2, 4); S.set(3, 4, 2, 'chandelier');
    S.set(0, 1, -1, 'planter_red'); S.set(6, 1, -1, 'planter_red'); S.set(1, 1, -1, 'bush_flower'); S.del(1, 1, -1);
  } },
  { id: 'townhall', sec: 'town', name: 'Ратуша с часами', note: 'Ратуша с башней, часами, колоннами и флагом', make: (S) => {
    S.box(0, 0, 0, 12, 0, 8, 'marble_tiles');
    S.walls(0, 2, 12, 8, 1, 5, 'stonebricks', 'quartz');
    for (const x of [1, 3, 9, 11]) for (let y = 1; y <= 4; y++) S.set(x, y, 0, 'column_marble');
    for (let x = 0; x <= 12; x++) for (let z = 0; z <= 1; z++) S.set(x, 5, z, 'quartz');
    for (const y of [2, 3]) for (const x of [2, 4, 8, 10]) S.set(x, y, 2, 'pane', 5);
    S.door(6, 1, 2, 5); S.door(5, 1, 2, 5); S.del(5, 1, 2); S.del(5, 2, 2); S.door(5, 1, 2, 5);
    S.door(7, 1, 2, 5);
    S.box(0, 6, 2, 12, 6, 8, 'stonebricks'); S.gable(0, 12, 2, 8, 7, 'roof', 'stonebricks', 0);
    // башня с часами
    for (let y = 6; y <= 14; y++) S.ring(5, 3, 7, 5, y, 'stonebricks');
    S.set(6, 12, 2, 'clock', 5); S.set(8, 12, 4, 'clock', 0); S.set(4, 12, 4, 'clock', 1); S.set(6, 12, 6, 'clock', 4);
    S.hip(5, 3, 7, 5, 15, 'darkbricks'); S.set(6, 17, 4, 'fence_dark'); S.set(6, 18, 4, 'flag', 0);
    for (const x of [2, 10]) S.set(x, 4, 1, 'banner_red', 5);
    S.del(2, 4, 1); S.del(10, 4, 1); S.set(2, 4, 1, 'lantern', 3); S.set(10, 4, 1, 'lantern', 3);
    for (const x of [0, 12]) S.set(x, 1, 0, 'streetlamp');
    S.set(6, 5, 5, 'chandelier'); S.set(6, 1, 7, 'table'); S.set(6, 2, 7, 'candles'); S.set(6, 1, 6, 'chair', 5);
    S.set(2, 1, 7, 'bookshelf'); S.set(10, 1, 7, 'bookshelf'); S.set(2, 2, 7, 'bookshelf'); S.set(10, 2, 7, 'bookshelf');
    S.set(3, 3, 7, 'banner_blue', 5); S.set(9, 3, 7, 'banner_blue', 5);
  } },
  { id: 'library', sec: 'town', name: 'Библиотека', note: 'Зал с книжными шкафами в два этажа, галереей и читальными столами', make: (S) => {
    S.box(0, 0, 0, 10, 0, 8, 'planks_dark');
    S.walls(0, 0, 10, 8, 1, 7, 'stonebricks');
    for (const y of [2, 3, 5, 6]) for (const x of [2, 5, 8]) S.set(x, y, 0, 'pane', 5);
    S.del(5, 2, 0); S.set(5, 3, 0, 'stonebricks'); S.door(5, 1, 0, 5); S.st(5, 0, -1, 'stonebricks', 5);
    S.box(0, 8, 0, 10, 8, 8, 'stonebricks'); S.gable(0, 10, 0, 8, 9, 'darkbricks', 'stonebricks', 0);
    for (let y = 1; y <= 3; y++) for (let x = 1; x <= 9; x++) S.set(x, y, 7, 'bookshelf');
    for (let y = 1; y <= 3; y++) for (let z = 2; z <= 6; z++) { S.set(1, y, z, 'bookshelf'); S.set(9, y, z, 'bookshelf'); }
    // галерея
    for (let x = 1; x <= 9; x++) for (const z of [5, 6]) S.set(x, 4, z, 'planks_dark');
    for (let x = 2; x <= 9; x++) S.set(x, 5, 4, 'fence_dark');
    for (let y = 5; y <= 7; y++) for (let x = 2; x <= 8; x++) S.set(x, y, 7, 'bookshelf');
    for (let y = 1; y <= 4; y++) { S.del(2, y, 4); S.set(2, y, 4, 'ladder', 0); S.set(1, y, 4, 'stonebricks'); }
    S.del(2, 4, 4); S.set(2, 4, 4, 'ladder', 0);
    for (const x of [4, 7]) { S.set(x, 1, 2, 'table'); S.set(x, 2, 2, 'candles'); S.set(x, 1, 1, 'chair', 4); S.set(x, 1, 3, 'chair', 5); }
    S.set(5, 7, 3, 'chandelier'); S.set(5, 3, 1, 'clock', 4); S.set(3, 1, 5, 'rug'); S.set(4, 1, 5, 'rug'); S.set(5, 1, 5, 'rug');
    S.set(5, 6, 6, 'floorlamp'); S.del(5, 6, 6); S.set(6, 5, 5, 'floorlamp');
  } },
  { id: 'station', sec: 'town', name: 'Вокзал', note: 'Платформа под навесом, рельсы, часы, скамейки и вагон', make: (S) => {
    S.box(0, 0, 0, 14, 0, 8, 'gravel');
    S.box(0, 1, 4, 14, 1, 8, 'paving');
    for (let x = 0; x <= 14; x++) S.set(x, 1, 1, 'rail');
    for (const x of [1, 7, 13]) for (let y = 2; y <= 5; y++) S.set(x, y, 5, 'column_stone');
    for (let x = 0; x <= 14; x++) for (let z = 3; z <= 6; z++) S.sl(x, 6, z, 'roof', true);
    S.set(7, 5, 4, 'clock', 5); S.del(7, 5, 4); S.set(7, 5, 4, 'lantern', 3); S.set(4, 5, 4, 'lantern', 3); S.set(10, 5, 4, 'lantern', 3);
    for (const x of [3, 4, 10, 11]) S.set(x, 2, 7, 'bench', 5);
    S.set(2, 2, 4, 'bin'); S.set(12, 2, 4, 'bin');
    // здание вокзала
    S.walls(4, 7, 10, 10, 2, 5, 'bricks', 'stonebricks'); S.del(7, 2, 7); S.del(7, 3, 7); S.door(7, 2, 7, 5);
    S.set(5, 4, 7, 'pane', 5); S.set(9, 4, 7, 'pane', 5); S.box(4, 6, 7, 10, 6, 10, 'stonebricks');
    S.set(7, 7, 7, 'clock', 5); S.set(7, 7, 8, 'stonebricks');
    // вагон
    S.box(2, 2, 0, 8, 4, 2, 'concrete_red'); S.box(2, 5, 0, 8, 5, 2, 'concrete_gray');
    for (const x of [3, 5, 7]) { S.set(x, 3, 0, 'glass'); S.set(x, 3, 2, 'glass'); }
    for (const x of [3, 7]) { S.set(x, 2, -1, 'wheel', 5); S.set(x, 2, 3, 'wheel', 4); }
    for (let x = 2; x <= 8; x++) S.del(x, 1, 1);
  } },
  { id: 'busstop', sec: 'town', name: 'Остановка', note: 'Стеклянный павильон со скамейкой и фонарём у дороги', make: (S) => {
    S.box(0, 0, 0, 6, 0, 1, 'road'); S.box(0, 0, 2, 6, 0, 4, 'paving');
    for (let x = 1; x <= 5; x++) for (let y = 1; y <= 3; y++) S.set(x, y, 4, 'pane', 4);
    for (const x of [1, 5]) for (let y = 1; y <= 3; y++) S.set(x, y, 3, 'pane', 1);
    for (let x = 1; x <= 5; x++) for (const z of [3, 4]) S.sl(x, 4, z, 'smoothstone', true);
    for (const x of [2, 3, 4]) S.set(x, 1, 3, 'bench', 5);
    S.set(0, 1, 2, 'streetlamp'); S.set(6, 1, 2, 'bin'); S.set(6, 1, 4, 'flag', 5);
    S.set(3, 3, 3, 'lantern', 3);
  } },
  { id: 'playground', sec: 'town', name: 'Детская площадка', note: 'Качели, горка, песочница и скамейки за забором', make: (S) => {
    S.box(0, 0, 0, 12, 0, 10, 'grass');
    S.box(1, 0, 1, 11, 0, 9, 'sand');
    S.fence(0, 0, 12, 10, 1, 'fence_oak', [6, 0, 'gate_oak', 5]);
    // качели
    for (const x of [2, 6]) for (let y = 1; y <= 4; y++) S.set(x, y, 7, 'log_oak');
    for (let x = 2; x <= 6; x++) S.set(x, 5, 7, 'log_oak');
    S.set(3, 4, 7, 'swing'); S.set(5, 4, 7, 'swing');
    // горка
    S.box(9, 1, 7, 10, 3, 7, 'concrete_yellow');
    for (let y = 1; y <= 3; y++) S.set(10, y, 8, 'ladder', 4);
    for (let k = 0; k < 3; k++) { S.st(9, 3 - k, 6 - k, 'quartz', 5); for (let y = 1; y < 3 - k; y++) S.set(9, y, 6 - k, 'concrete_yellow'); }
    // песочница
    S.ring(2, 2, 5, 4, 1, 'slab_planks_oak');
    for (const [x, z] of [[2, 2], [5, 2], [2, 4], [5, 4]]) S.sl(x, 1, z, 'planks_oak');
    S.set(3, 1, 3, 'pumpkin');
    for (const z of [2, 3]) S.set(11, 1, z, 'bench', 1);
    S.set(1, 1, 1, 'streetlamp'); S.set(11, 1, 9, 'bush_flower'); S.del(11, 1, 9); S.set(11, 1, 1, 'bin');
  } },
  { id: 'garage', sec: 'town', name: 'Гараж с машинкой', note: 'Гараж, машинка с колёсами, верстак и бочки', make: (S) => {
    S.box(0, 0, 0, 7, 0, 8, 'smoothstone');
    S.walls(0, 0, 7, 8, 1, 4, 'concrete_lightgray');
    for (let x = 1; x <= 6; x++) for (let y = 1; y <= 3; y++) S.del(x, y, 0);
    S.box(0, 5, 0, 7, 5, 8, 'concrete_gray');
    // машинка
    S.box(2, 1, 2, 5, 1, 6, 'concrete_blue'); S.box(2, 2, 3, 5, 2, 5, 'glass');
    S.set(2, 2, 3, 'concrete_blue'); S.set(5, 2, 3, 'concrete_blue'); S.set(2, 2, 5, 'concrete_blue'); S.set(5, 2, 5, 'concrete_blue');
    S.box(3, 3, 3, 4, 3, 5, 'concrete_blue');
    for (const z of [3, 5]) { S.set(1, 1, z, 'wheel', 1); S.set(6, 1, z, 'wheel', 0); }
    for (const x of [3, 4]) S.set(x, 1, 1, 'lamp');
    S.set(1, 1, 7, 'anvil', 5); S.set(2, 1, 7, 'crate'); S.set(6, 1, 7, 'barrel'); S.set(6, 2, 7, 'barrel');
    S.set(4, 4, 7, 'lantern', 3); S.set(3, 4, 4, 'chandelier'); S.del(3, 4, 4);
  } },

  // ---------- Природа и море ----------
  { id: 'greenhouse', sec: 'nature', name: 'Теплица', note: 'Стеклянная теплица с грядками, бочками и фонарём', make: (S) => {
    S.box(0, 0, 0, 8, 0, 6, 'cobble');
    S.walls(0, 0, 8, 6, 1, 3, 'glass', 'planks_birch');
    S.del(4, 1, 0); S.del(4, 2, 0); S.door(4, 1, 0, 5);
    S.gable(0, 8, 0, 6, 4, 'planks_birch', 'glass', 0);
    for (let z = 1; z <= 5; z++) for (let x = 1; x <= 7; x++) { if (x === 4) S.set(x, 0, z, 'gravel'); else S.set(x, 0, z, 'dirt'); }
    for (let z = 2; z <= 5; z++) for (const x of [1, 2, 6, 7]) S.set(x, 1, z, z % 2 ? FLW[(x + z) % 6] : 'pumpkin');
    S.set(1, 1, 1, 'barrel'); S.set(7, 1, 1, 'pot_cactus'); S.del(7, 1, 1); S.set(7, 1, 1, 'crate'); S.set(7, 2, 1, 'pot_cactus');
    S.set(4, 3, 3, 'lantern', 3); S.del(4, 3, 3);
  } },
  { id: 'pondpark', sec: 'nature', name: 'Парк с мостиком', note: 'Пруд с горбатым мостиком, ивами, скамейками и фонарями', make: (S) => {
    S.box(0, 0, 0, 14, 0, 12, 'grass');
    for (let z = 2; z <= 10; z++) for (let x = 2; x <= 12; x++) { const d = Math.hypot((x - 7) / 5.3, (z - 6) / 4.2); if (d <= 1) S.set(x, 0, z, 'water'); }
    // мостик
    for (let x = 1; x <= 13; x++) { const h = x < 4 || x > 10 ? 0 : x < 6 || x > 8 ? 1 : 2; S.set(x, 1 + h - 1, 6, x < 4 || x > 10 ? 'planks_oak' : 'planks_oak'); }
    for (let x = 4; x <= 10; x++) { const h = x < 6 || x > 8 ? 1 : 2; for (let y = 1; y < h + 1; y++) if (!S.get(x, y, 6)) S.set(x, y, 6, 'planks_oak'); }
    for (const z of [5, 7]) for (let x = 3; x <= 11; x++) { const h = x < 4 || x > 10 ? 1 : x < 6 || x > 8 ? 2 : 3; S.set(x, h, z, 'fence_oak'); for (let y = 1; y < h; y++) S.set(x, y, z, 'planks_oak'); }
    for (const [x, z] of [[5, 3], [9, 9], [4, 8]]) S.set(x, 1, z, 'lily');
    for (const [x, z] of [[2, 4], [12, 8], [3, 9]]) S.set(x, 1, z, 'reeds');
    S.tree(1, 1, 1, 'oak', 3, 2); S.tree(13, 1, 11, 'birch', 4, 2); S.tree(13, 1, 1, 'sakura', 3, 2);
    S.set(6, 1, 0, 'bench', 4); S.set(7, 1, 0, 'bench', 4); S.set(7, 1, 12, 'bench', 5); S.set(8, 1, 12, 'bench', 5);
    S.set(5, 1, 0, 'streetlamp'); S.set(9, 1, 12, 'streetlamp'); S.set(0, 1, 11, 'streetlamp');
    S.set(10, 1, 0, 'tulip'); S.set(11, 1, 0, 'daisy'); S.set(1, 1, 12, 'peony'); S.set(4, 1, 12, 'bush_flower');
  } },
  { id: 'beach', sec: 'nature', name: 'Пляж', note: 'Песок, зонтики, шезлонги, спасательная вышка и мостки', make: (S) => {
    S.box(0, 0, 0, 14, 0, 6, 'sand'); S.box(0, 0, 7, 14, 0, 9, 'water');
    for (const x of [2, 7, 12]) { S.set(x, 1, 3, 'umbrella_red'); S.set(x - 1, 1, 3, 'chair', 4); S.set(x + 1, 1, 3, 'chair', 4); }
    S.set(7, 1, 3, 'umbrella_blue');
    // вышка
    for (const [x, z] of [[4, 5], [5, 5], [4, 6], [5, 6]]) for (let y = 1; y <= 3; y++) S.set(x, y, z, 'log_spruce');
    S.box(4, 4, 5, 5, 4, 6, 'planks_spruce'); S.set(4, 5, 5, 'chair', 4); S.set(5, 5, 6, 'flag', 0);
    for (let y = 1; y <= 3; y++) S.set(4, y, 4, 'ladder', 5);
    S.set(6, 1, 5, 'crate'); S.set(6, 1, 4, 'lifebuoy', 5);
    // мостки в воду
    for (let z = 7; z <= 9; z++) S.sl(10, 1, z, 'planks_spruce', false), S.set(10, 0, z, 'log_spruce');
    S.set(1, 1, 0, 'bush'); S.set(13, 1, 0, 'reeds'); S.set(0, 1, 5, 'reeds');
    S.set(9, 1, 1, 'bin');
  } },
  { id: 'boathouse', sec: 'nature', name: 'Лодочный сарай', note: 'Сарай над водой с лодкой, якорем и спасательным кругом', make: (S) => {
    S.box(0, 0, 0, 8, 0, 8, 'water');
    for (const x of [0, 8]) for (let z = 0; z <= 8; z++) S.set(x, 0, z, 'planks_spruce');
    for (let x = 0; x <= 8; x++) S.set(x, 0, 8, 'planks_spruce');
    for (const x of [0, 8]) for (let y = 1; y <= 4; y++) for (let z = 1; z <= 8; z++) S.set(x, y, z, 'planks_spruce');
    for (let x = 1; x <= 7; x++) for (let y = 1; y <= 4; y++) S.set(x, y, 8, 'planks_spruce');
    for (const x of [0, 8]) for (let y = 1; y <= 4; y++) S.set(x, y, 0, 'log_spruce');
    S.gable(0, 8, 0, 8, 5, 'planks_dark', 'planks_spruce');
    S.set(2, 2, 7, 'anchor', 5); S.set(6, 2, 7, 'lifebuoy', 5);
    // лодка на воде
    S.box(3, 0, 2, 5, 0, 6, 'planks_oak'); S.set(4, 1, 2, 'planks_oak'); S.set(3, 1, 4, 'planks_oak'); S.set(5, 1, 4, 'planks_oak'); S.sl(4, 1, 4, 'planks_oak');
    S.set(3, 1, 3, 'fence_oak'); S.set(5, 1, 3, 'fence_oak'); S.set(3, 1, 5, 'fence_oak'); S.set(5, 1, 5, 'fence_oak'); S.set(4, 1, 6, 'planks_oak');
  } },
  { id: 'sailboat', sec: 'nature', name: 'Лодка под парусом', note: 'Небольшая лодка: мачта, парус, флаг и фонарь', make: (S) => {
    S.box(2, 0, 1, 6, 0, 2, 'planks_dark');
    S.ring(1, 0, 7, 3, 1, 'planks_dark'); S.box(2, 1, 1, 6, 1, 2, 'planks_birch');
    S.set(8, 1, 1, 'planks_dark'); S.set(8, 1, 2, 'planks_dark'); S.st(9, 2, 1, 'planks_dark', 0); S.st(9, 2, 2, 'planks_dark', 0);
    S.set(8, 2, 1, 'planks_dark'); S.set(8, 2, 2, 'planks_dark');
    S.set(0, 1, 1, 'planks_dark'); S.set(0, 1, 2, 'planks_dark');
    for (let y = 2; y <= 9; y++) S.set(4, y, 2, 'log_oak');
    for (let y = 3; y <= 8; y++) for (let x = 5; x <= 4 + Math.min(4, 9 - y); x++) S.set(x, y, 2, 'wool_white');
    S.set(4, 10, 2, 'flag', 0); S.set(2, 2, 1, 'lantern', 2); S.set(6, 2, 1, 'crate');
    S.set(2, 2, 0, 'lifebuoy', 5); S.del(2, 2, 0); S.set(1, 2, 0, 'lifebuoy', 5); S.del(1, 2, 0);
  } },
  { id: 'orchard', sec: 'nature', name: 'Фруктовый сад', note: 'Ряды деревьев, ульи-ящики, тропинка и скамейка', make: (S) => {
    S.box(0, 0, 0, 14, 0, 12, 'grass');
    for (let z = 0; z <= 12; z++) S.set(7, 0, z, 'gravel');
    for (const x of [2, 12]) for (const z of [2, 6, 10]) S.tree(x, 1, z, (x + z) % 4 ? 'oak' : 'sakura', 3, 2);
    for (const z of [4, 8]) { S.set(9, 1, z, 'crate'); S.set(5, 1, z, 'crate'); }
    S.set(8, 1, 6, 'bench', 1); S.set(6, 1, 6, 'bench', 0);
    S.set(7, 1, 0, 'lantern', 2); S.set(7, 0, 0, 'cobble');
    for (const [x, z, f] of [[0, 0, 'tulip'], [14, 0, 'daisy'], [0, 12, 'peony'], [14, 12, 'cornflower'], [5, 1, 'pumpkin'], [9, 11, 'pumpkin']]) S.set(x, 1, z, f);
    S.set(6, 1, 11, 'wicker'); S.set(8, 1, 1, 'wicker');
  } },
  { id: 'fishhut', sec: 'nature', name: 'Рыбацкий домик', note: 'Домик на берегу, мостки, лодка и бочки с рыбой', make: (S) => {
    S.box(0, 0, 0, 6, 0, 5, 'sand'); S.box(0, 0, 6, 8, 0, 9, 'water');
    S.walls(1, 0, 5, 4, 1, 3, 'planks_spruce', 'log_spruce');
    S.door(3, 1, 0, 5); S.set(1, 2, 2, 'pane', 1); S.set(5, 2, 2, 'pane', 0);
    S.gable(1, 5, 0, 4, 4, 'planks_dark', 'planks_spruce');
    S.set(2, 1, 3, 'barrel'); S.set(4, 1, 3, 'crate'); S.set(4, 2, 3, 'lantern', 2); S.set(2, 1, 1, 'chest', 0);
    S.set(3, 3, 4, 'anchor', 5); S.del(3, 3, 4);
    S.set(3, 3, -1, 'lifebuoy', 5); S.del(3, 3, -1); S.set(2, 3, -1, 'lifebuoy', 5);
    for (let z = 6; z <= 9; z++) { S.set(7, 0, z, 'log_spruce'); S.set(7, 1, z, 'planks_spruce'); }
    S.set(7, 0, 5, 'sand'); S.set(7, 1, 5, 'planks_spruce'); S.set(8, 2, 9, 'fence_spruce'); S.del(8, 2, 9); S.set(7, 2, 9, 'fence_spruce'); S.set(7, 3, 9, 'lantern', 2);
    S.box(3, 0, 7, 4, 0, 8, 'planks_oak'); S.set(3, 1, 7, 'planks_oak'); S.set(4, 1, 8, 'planks_oak');
    S.set(0, 1, 5, 'reeds'); S.set(6, 1, 5, 'reeds'); S.set(0, 1, 0, 'barrel');
  } },

  // ---------- Замки ----------
  { id: 'keep', sec: 'castle', name: 'Донжон', note: 'Квадратная башня со знамёнами, залом и зубцами', make: (S) => {
    S.box(0, 0, 0, 8, 0, 8, 'cobble');
    for (let y = 1; y <= 14; y++) S.walls(0, 0, 8, 8, y, y, 'stonebricks', 'cobble');
    for (const y of [5, 10]) S.box(1, y, 1, 7, y, 7, 'planks_dark');
    S.door(4, 1, 0, 5); S.st(4, 0, -1, 'cobble', 5);
    for (const y of [3, 7, 8, 12]) { S.set(4, y, 8, 'bars'); S.set(0, y, 4, 'bars'); S.set(8, y, 4, 'bars'); }
    S.set(2, 7, 0, 'bars'); S.set(6, 7, 0, 'bars');
    for (const x of [2, 6]) { S.set(x, 3, -1, 'banner_red', 5); S.set(x, 4, -1, 'banner_red', 5); }
    S.box(-1, 15, -1, 9, 15, 9, 'stonebricks');
    for (let x = -1; x <= 9; x++) for (let z = -1; z <= 9; z++) if ((x === -1 || x === 9 || z === -1 || z === 9) && (x + z) % 2 === 0) S.set(x, 16, z, 'stonebricks');
    S.set(4, 16, 4, 'fence_dark'); S.set(4, 17, 4, 'fence_dark'); S.set(4, 18, 4, 'flag', 0);
    for (let y = 1; y <= 14; y++) { S.del(7, y, 7); S.set(7, y, 7, 'ladder', 5); }
    for (const y of [5, 10]) { S.del(7, y, 7); S.set(7, y, 7, 'ladder', 5); }
    S.del(7, 15, 7); S.set(7, 15, 7, 'trapdoor', 0);
    S.set(4, 4, 4, 'chandelier'); S.set(4, 9, 4, 'chandelier'); S.set(4, 14, 4, 'chandelier');
    S.set(2, 1, 6, 'table'); S.set(2, 2, 6, 'candles'); S.set(1, 1, 6, 'chair', 0); S.set(3, 1, 6, 'chair', 1); S.set(6, 1, 1, 'chest', 4); S.set(1, 1, 1, 'barrel');
    S.set(2, 3, 7, 'banner_blue', 5); S.set(6, 3, 7, 'banner_blue', 5); S.bed(2, 6, 6, 'bed_red', 4); S.set(6, 6, 2, 'anvil', 1); S.set(4, 11, 6, 'cauldron');
  } },
  { id: 'gatehouse', sec: 'castle', name: 'Надвратная башня', note: 'Две башни, арка с воротами по рычагу, решётки и факелы', mech: true, make: (S) => {
    for (const x0 of [0, 8]) { for (let y = 0; y <= 9; y++) S.box(x0, y, 0, x0 + 4, y, 4, 'stonebricks'); for (let x = x0; x <= x0 + 4; x++) for (let z = 0; z <= 4; z++) if ((x === x0 || x === x0 + 4 || z === 0 || z === 4) && (x + z) % 2 === 0) S.set(x, 10, z, 'stonebricks'); }
    for (let y = 5; y <= 8; y++) S.box(5, y, 0, 7, y, 4, 'stonebricks');
    for (let z = 0; z <= 4; z++) { S.st(5, 4, z, 'stonebricks', 0, true); S.st(7, 4, z, 'stonebricks', 1, true); }
    for (let x = 5; x <= 7; x++) if (x % 2 === 1) S.set(x, 9, 0, 'stonebricks');
    for (const x of [5, 6, 7]) { S.door(x, 0, 2, 5); }
    S.del(6, 0, 2); S.del(6, 1, 2); S.door(6, 0, 2, 5);
    for (const x of [5, 6, 7]) S.set(x, 2, 2, 'stonebricks'), S.set(x, 3, 2, 'stonebricks');
    S.set(4, 0, -1, 'cobble'); S.set(4, 1, -1, 'lever', 2);
    for (const [x, z] of [[5, -1], [5, 0], [5, 1], [6, 1], [7, 1]]) S.set(x, 0, z, 'wire');
    for (const x of [2, 10]) { S.set(x, 5, -1, 'banner_red', 5); S.set(x, 6, -1, 'banner_red', 5); S.set(x, 7, 0, 'bars'); }
    for (const x of [4, 8]) S.set(x, 3, -1, 'torch', 5);
    for (const x0 of [0, 8]) S.set(x0 + 2, 10, 2, 'lantern', 2);
  } },
  { id: 'chapel', sec: 'castle', name: 'Часовня', note: 'Каменная часовня с колокольней, витражом и скамьями', make: (S) => {
    S.box(0, 0, 0, 6, 0, 12, 'stonebricks');
    S.walls(0, 0, 6, 12, 1, 5, 'stonebricks', 'mossy_stonebricks');
    for (const z of [3, 6, 9]) for (const y of [2, 3, 4]) { S.set(0, y, z, 'pane', 1); S.set(6, y, z, 'pane', 0); }
    for (let y = 2; y <= 4; y++) S.set(3, y, 12, 'glass');
    S.door(3, 1, 0, 5); S.st(3, 0, -1, 'stonebricks', 5);
    S.gable(0, 6, 0, 12, 6, 'darkbricks', 'stonebricks');
    // колокольня над входом
    for (let y = 6; y <= 11; y++) S.ring(2, 0, 4, 2, y, 'stonebricks');
    for (const y of [9, 10]) { S.del(3, y, 0); S.del(3, y, 2); S.del(2, y, 1); S.del(4, y, 1); }
    S.set(3, 10, 1, 'lantern', 3); S.del(3, 10, 1); S.set(3, 11, 1, 'gold'); S.set(3, 10, 1, 'lantern', 3);
    S.hip(2, 0, 4, 2, 12, 'darkbricks'); S.set(3, 13, 1, 'gold');
    for (let z = 3; z <= 8; z++) if (z % 2) { S.set(2, 1, z, 'bench', 4); S.set(4, 1, z, 'bench', 4); }
    S.set(3, 1, 11, 'table'); S.set(3, 2, 11, 'candles'); S.set(2, 1, 11, 'candles'); S.set(4, 1, 11, 'candles');
    S.set(1, 3, 11, 'banner_blue', 5); S.set(5, 3, 11, 'banner_blue', 5);
    S.box(1, 6, 3, 5, 6, 11, 'planks_dark'); S.set(3, 5, 6, 'chandelier');
  } },
  { id: 'smithy', sec: 'castle', name: 'Кузница', note: 'Мастерская под навесом: горн, наковальня, котёл и бочки', make: (S) => {
    S.box(0, 0, 0, 8, 0, 6, 'cobble');
    S.walls(0, 3, 8, 6, 1, 3, 'cobble');
    for (let x = 1; x <= 7; x++) for (let y = 1; y <= 3; y++) S.del(x, y, 3);
    for (const [x, z] of [[0, 0], [8, 0]]) for (let y = 1; y <= 3; y++) S.set(x, y, z, 'log_oak');
    S.box(0, 4, 0, 8, 4, 6, 'planks_dark');
    S.gable(0, 8, 0, 6, 5, 'darkbricks', 'cobble');
    S.set(6, 1, 5, 'fireplace', 5); S.set(7, 1, 5, 'cobble'); S.set(5, 1, 5, 'cobble'); for (let y = 2; y <= 8; y++) S.set(6, y, 6, 'bricks'); S.set(6, 2, 5, 'cobble');
    S.set(4, 1, 2, 'anvil', 5); S.set(2, 1, 2, 'cauldron'); S.set(1, 1, 5, 'barrel'); S.set(2, 1, 5, 'crate'); S.set(1, 1, 4, 'chest', 0);
    S.set(3, 3, 5, 'shelf_books', 5); S.del(3, 3, 5); S.set(4, 3, 2, 'lantern', 3); S.del(4, 3, 2); S.set(4, 3, 1, 'lantern', 3);
    S.set(7, 1, 1, 'hay'); S.set(8, 1, -1, 'wheel', 5); S.del(8, 1, -1);
  } },
  { id: 'tavern', sec: 'castle', name: 'Таверна', note: 'Двухэтажная таверна: стойка, столы, камин, комнаты наверху', make: (S) => {
    S.box(0, 0, 0, 10, 0, 8, 'cobble');
    S.walls(0, 0, 10, 8, 1, 4, 'cobble', 'log_oak');
    S.walls(0, 0, 10, 8, 5, 8, 'planks_birch', 'log_oak');
    S.box(1, 5, 1, 9, 5, 7, 'planks_oak');
    for (const y of [2, 3, 6, 7]) for (const x of [2, 8]) { S.set(x, y, 0, 'pane', 5); S.set(x, y, 8, 'pane', 4); }
    S.door(5, 1, 0, 5); S.set(5, 3, -1, 'sign_bread', 5); S.del(5, 3, -1); S.set(4, 4, -1, 'banner_red', 5); S.set(6, 4, -1, 'banner_red', 5);
    S.box(0, 9, 0, 10, 9, 8, 'planks_dark'); S.gable(0, 10, 0, 8, 10, 'roof', 'planks_birch');
    for (let x = 1; x <= 4; x++) S.set(x, 1, 6, 'counter', 5); S.set(1, 2, 6, 'barrel'); S.set(2, 1, 7, 'barrel'); S.set(3, 1, 7, 'barrel');
    S.set(9, 1, 7, 'fireplace', 1); S.del(9, 1, 7); S.set(5, 1, 7, 'fireplace', 5); for (let y = 2; y <= 12; y++) S.set(5, y, 8, 'bricks'); S.set(5, 2, 7, 'bricks');
    for (const [x, z] of [[3, 3], [7, 3], [8, 6]]) { S.set(x, 1, z, 'table'); S.set(x, 2, z, 'candles'); S.set(x - 1, 1, z, 'chair', 0); S.set(x + 1, 1, z, 'chair', 1); }
    for (let y = 1; y <= 5; y++) S.set(9, y, 1, 'ladder', 1);
    S.bed(2, 6, 7, 'bed_red', 5); S.bed(4, 6, 7, 'bed_blue', 5); S.set(7, 6, 7, 'wardrobe', 5); S.set(7, 6, 3, 'chest', 4);
    S.set(5, 4, 4, 'chandelier'); S.set(5, 8, 4, 'chandelier'); S.set(1, 3, 3, 'painting_4', 0);
  } },
  { id: 'cornertower', sec: 'castle', name: 'Угловая башня', note: 'Круглая башня с конической крышей, бойницами и знаменем', make: (S) => {
    const c = 4;
    S.disk(c, c, 4.3, 0, 'cobble');
    for (let y = 1; y <= 12; y++) S.disk(c, c, 4.3, y, y % 4 === 0 ? 'mossy_stonebricks' : 'stonebricks', 3.2);
    for (const y of [3, 7, 10]) { S.set(c, y, 0, 'bars'); S.set(0, y, c, 'bars'); S.set(8, y, c, 'bars'); S.set(c, y, 8, 'bars'); }
    S.del(c, 1, 0); S.del(c, 2, 0); S.door(c, 1, 0, 5);
    S.disk(c, c, 4.3, 6, 'planks_dark'); S.del(c + 2, 6, c + 2);
    for (let k = 0; k <= 4; k++) S.disk(c, c, 5.3 - k * 1.1, 13 + k, k % 2 ? 'roof' : 'roof', Math.max(-1, 4.2 - k * 1.1));
    S.set(c, 18, c, 'gold');
    for (let y = 1; y <= 6; y++) { S.del(c + 2, y, c + 2); S.set(c + 2, y, c + 2, 'ladder', 5); S.set(c + 2, y, c + 3, 'stonebricks'); }
    S.set(c - 1, 5, c, 'chandelier'); S.del(c - 1, 5, c); S.set(c, 5, c, 'chandelier');
    S.set(c - 2, 1, c, 'barrel'); S.set(c, 1, c + 2, 'chest', 5); S.set(c - 2, 7, c - 1, 'anvil', 0); S.set(c, 9, 7, 'banner_red', 5); S.del(c, 9, 7);
    S.set(c, 4, -1, 'banner_blue', 5);
  } },

  // ---------- Сказка и Восток ----------
  { id: 'treehouse', sec: 'fairy', name: 'Домик на дереве', note: 'Домик в кроне большого дуба, лестница и качели', make: (S) => {
    const c = 5;
    S.disk(c + 0.5, c + 0.5, 4, 0, 'grass');
    for (let y = 1; y <= 13; y++) S.box(c, y, c, c + 1, y, c + 1, 'log_oak');
    S.box(c - 3, 7, c - 3, c + 4, 7, c + 4, 'planks_oak');
    S.walls(c - 2, c - 2, c + 3, c + 3, 8, 10, 'planks_birch', 'log_oak');
    for (let y = 8; y <= 10; y++) S.box(c, y, c, c + 1, y, c + 1, 'log_oak');
    S.set(c - 2, 9, c, 'pane', 1); S.set(c + 3, 9, c + 1, 'pane', 0); S.set(c + 1, 9, c + 3, 'pane', 4);
    S.door(c - 1, 8, c - 2, 5);
    for (let x = c - 3; x <= c + 4; x++) for (const z of [c - 3, c + 4]) S.set(x, 8, z, 'fence_oak');
    for (let z = c - 2; z <= c + 3; z++) for (const x of [c - 3, c + 4]) S.set(x, 8, z, 'fence_oak');
    S.del(c - 1, 8, c - 3); S.del(c + 2, 8, c - 3);
    S.gable(c - 2, c + 3, c - 2, c + 3, 11, 'planks_dark', 'planks_birch');
    for (let y = 1; y <= 7; y++) S.set(c + 2, y, c, 'ladder', 0);
    S.box(c - 1, 11, c - 1, c + 2, 11, c + 2, 'planks_birch'); S.box(c, 11, c, c + 1, 11, c + 1, 'log_oak');
    for (let y = 12; y <= 17; y++) for (let z = c - 5; z <= c + 6; z++) for (let x = c - 5; x <= c + 6; x++) {
      const d = Math.hypot((x - c - 0.5) / 5, (y - 14) / 3.2, (z - c - 0.5) / 5);
      if (d <= 1 && !S.get(x, y, z) && !(d > 0.85 && hash3(x, y, z, 31) < 0.4)) S.set(x, y, z, 'leaves_oak');
    }
    // ветка с качелями
    for (let x = c + 2; x <= c + 6; x++) S.set(x, 6, c, 'log_oak');
    S.set(c + 5, 5, c, 'swing');
    S.set(c - 1, 8, c + 1, 'table'); S.set(c - 1, 9, c + 1, 'candles'); S.set(c + 2, 8, c + 2, 'chest', 1); S.set(c - 1, 8, c + 2, 'carpet_yellow');
    S.set(c + 2, 10, c - 1, 'lantern', 3);
    S.set(c - 3, 1, c, 'mushroom_red'); S.set(c + 3, 1, c + 3, 'daisy'); S.set(c - 2, 1, c + 3, 'tulip');
  } },
  { id: 'mushroom', sec: 'fairy', name: 'Грибной домик', note: 'Домик-гриб: красная шляпка в крапинку, круглое окно и дверка', make: (S) => {
    const c = 4;
    S.disk(c, c, 5.4, 0, 'grass');
    for (let y = 1; y <= 5; y++) S.disk(c, c, 2.6, y, 'mushroom_stem', 1.5);
    S.del(c, 1, c - 2); S.del(c, 2, c - 2); S.door(c, 1, c - 2, 5);
    S.set(c - 2, 3, c, 'pane', 1); S.set(c + 2, 3, c, 'pane', 0); S.set(c, 3, c + 2, 'pane', 4);
    for (let k = 0; k <= 3; k++) S.disk(c, c, 4.6 - k * 1.2, 6 + k, 'mushroom_cap', k ? -1 : 2.6);
    S.disk(c, c, 2.6, 6, 'mushroom_stem');
    S.set(c, 1, c + 1, 'carpet_red'); S.set(c - 1, 1, c, 'barrel'); S.set(c + 1, 1, c + 1, 'cake'); S.del(c + 1, 1, c + 1);
    S.set(c, 5, c, 'lantern', 3);
    S.set(c - 1, 1, c - 3, 'lantern', 2); S.set(c - 1, 0, c - 3, 'cobble');
    for (const [x, z] of [[1, 2], [7, 3], [2, 7], [6, 7], [0, 4]]) S.set(x, 1, z, z % 2 ? 'mushroom_red' : 'mushroom_brown');
    S.set(8, 1, 5, 'peony'); S.set(1, 1, 6, 'daisy');
  } },
  { id: 'witchhut', sec: 'fairy', name: 'Избушка на сваях', note: 'Избушка на высоких сваях в болоте: котёл, свечи, тыквы', make: (S) => {
    S.box(0, 0, 0, 8, 0, 7, 'water');
    for (const [x, z] of [[1, 1], [7, 1], [1, 6], [7, 6]]) for (let y = 0; y <= 3; y++) S.set(x, y, z, 'log_spruce');
    S.box(1, 4, 1, 7, 4, 6, 'planks_dark');
    S.walls(2, 2, 6, 6, 5, 7, 'planks_spruce', 'log_spruce');
    S.door(4, 5, 2, 5); S.set(2, 6, 4, 'pane', 1); S.set(6, 6, 4, 'pane', 0);
    S.gable(2, 6, 2, 6, 8, 'planks_dark', 'planks_spruce');
    for (let x = 1; x <= 7; x++) S.set(x, 5, 1, 'fence_spruce'); S.del(4, 5, 1);
    for (let y = 0; y <= 3; y++) S.set(4, y, 1, 'log_spruce');
    S.set(4, 0, 0, 'mossy_cobble'); for (let y = 1; y <= 4; y++) S.set(4, y, 0, 'ladder', 5);
    S.set(4, 5, 4, 'cauldron'); S.set(3, 5, 5, 'table'); S.set(3, 6, 5, 'candles'); S.set(5, 5, 5, 'shelf_books', 5); S.del(5, 5, 5); S.set(5, 6, 5, 'shelf_books', 5);
    S.set(2, 5, 1, 'jack', 5); S.set(6, 5, 1, 'pumpkin'); S.set(5, 5, 3, 'table'); S.set(5, 6, 3, 'lantern', 2);
    for (const [x, z] of [[0, 3], [8, 4], [3, 7]]) S.set(x, 1, z, 'lily');
    S.set(0, 0, 0, 'mossy_cobble'); S.set(0, 1, 0, 'mushroom_brown'); S.set(8, 0, 7, 'mossy_cobble'); S.set(8, 1, 7, 'mushroom_red');
  } },
  { id: 'pagoda', sec: 'fairy', name: 'Пагода', note: 'Трёхъярусная пагода с загнутыми крышами и бумажными фонариками', make: (S) => {
    S.box(0, 0, 0, 8, 0, 8, 'stonebricks');
    for (let t = 0; t < 3; t++) {
      const a = 1 + t, b = 7 - t, y0 = 1 + t * 4;
      for (let y = y0; y <= y0 + 2; y++) { S.ring(a, a, b, b, y, 'planks_sakura'); for (const [x, z] of [[a, a], [b, a], [a, b], [b, b]]) S.set(x, y, z, 'log_sakura'); }
      for (let x = a + 1; x < b; x++) { S.set(x, y0 + 1, a, 'shoji', 5); S.set(x, y0 + 1, b, 'shoji', 4); }
      for (let z = a + 1; z < b; z++) { S.set(a, y0 + 1, z, 'shoji', 1); S.set(b, y0 + 1, z, 'shoji', 0); }
      S.box(a, y0 + 3, a, b, y0 + 3, b, 'planks_dark');
      for (let x = a; x <= b; x++) { S.st(x, y0 + 3, a - 1, 'roof', 5); S.st(x, y0 + 3, b + 1, 'roof', 4); }
      for (let z = a; z <= b; z++) { S.st(a - 1, y0 + 3, z, 'roof', 1); S.st(b + 1, y0 + 3, z, 'roof', 0); }
      for (const [x, z] of [[a - 1, a - 1], [b + 1, a - 1], [a - 1, b + 1], [b + 1, b + 1]]) S.sl(x, y0 + 3, z, 'roof', true);
      for (const [x, z] of [[a, a - 1], [b, b + 1]]) S.set(x, y0 + 2, z, 'paper_lantern', 3);
    }
    S.set(4, 13, 4, 'planks_dark'); S.set(4, 14, 4, 'gold'); S.set(4, 15, 4, 'fence_dark');
    S.del(4, 2, 1); S.del(4, 1, 1); S.door(4, 1, 1, 5);
    S.set(4, 1, 6, 'tatami'); S.set(3, 1, 5, 'tatami'); S.set(5, 1, 5, 'tatami'); S.set(4, 1, 5, 'bonsai'); S.del(4, 1, 5); S.set(4, 1, 5, 'tatami');
    for (const x of [0, 8]) S.set(x, 1, 0, 'toro');
  } },
  { id: 'moonbridge', sec: 'fairy', name: 'Горбатый мостик', note: 'Красный мостик-полумесяц над ручьём, фонари и сакуры', make: (S) => {
    S.box(0, 0, 0, 12, 0, 6, 'grass'); for (let x = 0; x <= 12; x++) for (const z of [2, 3, 4]) S.set(x, 0, z, 'water');
    const H = [0, 1, 2, 3, 3, 3, 2, 1, 0];
    for (let i = 0; i < 9; i++) for (const x of [2 + i]) {
      for (let z = 1; z <= 5; z++) {
        if (H[i] === 0) S.set(x, 1, z, 'planks_sakura');
        else { S.sl(x, H[i] + 1, z, 'planks_sakura', i > 2 && i < 6); if (i < 3) S.st(x, H[i] + 1, z, 'planks_sakura', 1); else if (i > 5) S.st(x, H[i] + 1, z, 'planks_sakura', 0); }
      }
    }
    for (let i = 0; i < 9; i++) { const x = 2 + i; for (let y = 1; y <= H[i]; y++) for (const z of [1, 5]) S.set(x, y, z, 'concrete_red'); }
    for (let i = 0; i < 9; i++) for (const z of [1, 5]) S.set(2 + i, H[i] + 2, z, 'fence_dark');
    for (let i = 1; i < 8; i++) for (let y = 1; y <= H[i]; y++) for (let z = 2; z <= 4; z++) if (y < H[i]) S.set(2 + i, y, z, 'concrete_red');
    for (const z of [2, 3, 4]) for (let i = 1; i < 8; i++) if (H[i] > 0) S.set(2 + i, 1, z, 'water'), S.del(2 + i, 1, z);
    S.set(0, 1, 1, 'toro'); S.set(12, 1, 5, 'toro');
    S.tree(0, 1, 5, 'sakura', 3, 2); S.tree(12, 1, 1, 'sakura', 3, 2);
    S.set(1, 1, 3, 'reeds'); S.del(1, 1, 3); S.set(1, 0, 3, 'grass'); S.set(1, 1, 3, 'reeds'); S.set(11, 0, 3, 'grass'); S.set(11, 1, 3, 'reeds');
    S.set(6, 1, 3, 'lily');
  } },
  { id: 'torii', sec: 'fairy', name: 'Ворота-тории', note: 'Красные ворота, каменные фонари и дорожка из гравия', make: (S) => {
    S.box(0, 0, 0, 8, 0, 6, 'grass'); for (let z = 0; z <= 6; z++) for (let x = 3; x <= 5; x++) S.set(x, 0, z, 'gravel');
    for (const x of [1, 7]) { for (let y = 1; y <= 5; y++) S.set(x, y, 3, 'concrete_red'); S.set(x, 0, 3, 'cobble'); }
    for (let x = 0; x <= 8; x++) S.set(x, 5, 3, 'concrete_red');
    for (let x = -1; x <= 9; x++) S.set(x, 6, 3, 'concrete_black');
    S.st(-1, 6, 3, 'darkbricks', 1, true); S.st(9, 6, 3, 'darkbricks', 0, true); S.del(-1, 6, 3); S.del(9, 6, 3);
    S.set(4, 4, 3, 'concrete_red'); S.set(2, 4, 3, 'paper_lantern', 3); S.set(6, 4, 3, 'paper_lantern', 3);
    for (const z of [0, 6]) { S.set(2, 1, z, 'toro'); S.set(6, 1, z, 'toro'); }
    S.set(0, 1, 0, 'peony'); S.set(8, 1, 6, 'bush_flower'); S.set(0, 1, 6, 'bonsai'); S.del(0, 1, 6); S.set(8, 1, 0, 'reeds'); S.del(8, 1, 0); S.set(8, 1, 0, 'peony');
  } },
  { id: 'balloon', sec: 'fairy', name: 'Воздушный шар', note: 'Полосатый шар над плетёной корзиной на причальной площадке', make: (S) => {
    const c = 4;
    S.box(0, 0, 0, 8, 0, 8, 'planks_spruce');
    S.box(c - 1, 1, c - 1, c + 1, 1, c + 1, 'wicker'); S.set(c, 1, c, 'carpet_brown'); S.del(c, 1, c);
    for (const [x, z] of [[c - 1, c - 1], [c + 1, c - 1], [c - 1, c + 1], [c + 1, c + 1]]) for (let y = 2; y <= 4; y++) S.set(x, y, z, 'fence_dark');
    S.set(c, 2, c, 'grill');
    for (let y = 5; y <= 13; y++) {
      const r = y < 7 ? 1.6 + (y - 5) * 0.9 : 3.6 - Math.max(0, y - 10) * 0.8;
      S.disk(c, c, Math.max(1, r), y, ['wool_red', 'wool_yellow', 'wool_blue', 'wool_yellow'][Math.floor((y - 5) / 2) % 4], r > 2 ? r - 1 : -1);
    }
    S.disk(c, c, 2.4, 14, 'wool_red');
    for (const [x, z] of [[0, 0], [8, 8]]) { S.set(x, 1, z, 'fence_dark'); S.set(x, 2, z, 'lantern', 2); }
    S.set(8, 1, 0, 'crate'); S.set(0, 1, 8, 'flag', 0);
  } },
  { id: 'wagon', sec: 'fairy', name: 'Фургон', note: 'Деревянный фургон с тентом, колёсами, бочками и фонарём', make: (S) => {
    S.box(0, 1, 0, 6, 1, 2, 'planks_dark');
    for (const x of [1, 5]) { S.set(x, 1, -1, 'wheel', 5); S.set(x, 1, 3, 'wheel', 4); }
    for (const x of [0, 6]) for (const z of [0, 2]) S.set(x, 0, z, 'fence_dark');
    for (let x = 0; x <= 6; x++) { S.set(x, 2, 0, 'planks_oak'); S.set(x, 2, 2, 'planks_oak'); }
    for (let x = 0; x <= 6; x++) { S.set(x, 3, 0, 'wool_white'); S.set(x, 3, 2, 'wool_white'); S.set(x, 4, 1, 'wool_white'); S.set(x, 4, 0, 'wool_white'); S.set(x, 4, 2, 'wool_white'); }
    S.set(1, 2, 1, 'barrel'); S.set(2, 2, 1, 'crate'); S.set(3, 2, 1, 'hay');
    for (let k = 1; k <= 3; k++) S.set(-k, 1, 1, 'fence_dark');
    S.set(-3, 0, 1, 'fence_dark');
    S.set(7, 2, 1, 'lantern', 3); S.set(7, 3, 1, 'planks_dark'); S.set(6, 3, 1, 'planks_dark');
  } },

  // ---------- Механизмы ----------
  { id: 'lightroom', sec: 'mech', name: 'Свет по кнопке', note: 'Комната: кнопка у двери зажигает лампы вдоль стен', mech: true, make: (S) => {
    S.box(0, 0, 0, 6, 0, 6, 'planks_oak');
    S.walls(0, 0, 6, 6, 1, 3, 'concrete_white');
    S.door(3, 1, 0, 5); S.set(1, 2, 1, 'button', 4);
    S.box(0, 4, 0, 6, 4, 6, 'concrete_white');
    for (let x = 1; x <= 5; x++) S.set(x, 1, 5, 'wire'); for (let z = 1; z <= 5; z++) S.set(1, 1, z, 'wire');
    for (const [x, z] of [[1, 6], [3, 6], [5, 6], [0, 3]]) S.set(x, 1, z, 'lamp');
    S.set(4, 1, 3, 'sofa_gray', 4); S.set(5, 1, 3, 'sofa_gray', 4); S.set(4, 1, 2, 'rug');
  } },
  { id: 'plategate', sec: 'mech', name: 'Ворота с плитами', note: 'Двойная дверь открывается сама, когда на плите стоят', mech: true, make: (S) => {
    for (let y = 0; y <= 3; y++) S.box(0, y, 2, 8, y, 2, 'stonebricks');
    for (let x = 3; x <= 5; x++) S.set(x, 4, 2, 'stonebricks');
    for (const x of [3, 5]) { S.del(x, 0, 2); S.del(x, 1, 2); S.door(x, 0, 2, 5); }
    S.del(4, 0, 2); S.del(4, 1, 2); S.set(4, 1, 2, 'stonebricks'); S.set(4, 0, 2, 'stonebricks');
    for (const x of [3, 5]) { S.set(x, 0, 1, 'plate'); S.set(x, 0, 3, 'plate'); }
    for (const x of [1, 7]) { S.set(x, 2, 1, 'torch', 5); S.set(x, 2, 3, 'torch', 4); }
    S.box(0, 4, 2, 2, 4, 2, 'wall_stonebricks'); S.box(6, 4, 2, 8, 4, 2, 'wall_stonebricks');
  } },
  { id: 'garland', sec: 'mech', name: 'Гирлянда по рычагу', note: 'Забор с лампами вдоль сада: рычаг зажигает все сразу', mech: true, make: (S) => {
    S.box(0, 0, 0, 12, 0, 3, 'grass');
    for (let x = 0; x <= 12; x++) S.set(x, 0, 1, 'smoothstone');
    S.set(0, 1, 1, 'lever', 2);
    for (let x = 1; x <= 12; x++) S.set(x, 1, 1, 'wire');
    for (let x = 1; x <= 12; x++) S.set(x, 1, 0, x % 3 === 0 ? 'lamp' : 'fence_oak');
    for (let x = 1; x <= 12; x++) if (x % 3 === 0) S.set(x, 2, 0, 'fence_oak');
    for (let x = 1; x <= 12; x++) S.set(x, 1, 2, x % 2 ? FLW[x % 6] : 'tallgrass');
    S.set(12, 1, 3, 'bench', 4); S.del(12, 1, 3); S.set(0, 1, 3, 'bush_flower');
  } },
  { id: 'cellar', sec: 'mech', name: 'Погреб по рычагу', note: 'Рычаг открывает люк и зажигает лампу в погребе с бочками', mech: true, make: (S) => {
    S.box(0, 0, 0, 6, 0, 6, 'cobble');
    S.box(1, 0, 1, 5, 0, 5, 'planks_spruce');
    S.walls(0, 0, 6, 6, 1, 2, 'stonebricks');
    S.box(1, 1, 1, 5, 2, 5, 'barrel'); S.box(2, 1, 2, 4, 2, 4, 'air');
    for (let x = 2; x <= 4; x++) for (let z = 2; z <= 4; z++) { S.del(x, 1, z); S.del(x, 2, z); }
    S.set(2, 2, 3, 'lamp');
    S.box(0, 3, 0, 6, 3, 6, 'planks_dark');
    S.set(3, 3, 3, 'trapdoor', 5);
    S.set(2, 4, 3, 'lever', 2);
    S.set(5, 4, 5, 'barrel'); S.set(1, 4, 5, 'crate'); S.set(1, 4, 1, 'lantern', 2);
  } },
);
bpIndex();
