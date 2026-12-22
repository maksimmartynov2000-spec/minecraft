// ===================== Заготовки версии 6: зима, пустыня, поезд и лодки, дома для жителей, новые комнаты =====================
// пальма: ствол и лапы, под ними кокосы; ёлка в снегу
function bpPalm(S, x, y, z, h, nuts) {
  for (let k = 0; k < h; k++) S.set(x, y + k, z, 'log_palm');
  const t = y + h; S.set(x, t, z, 'leaves_palm');
  for (const f of HF) { const [dx, , dz] = DIRS[f]; S.set(x + dx, t, z + dz, 'leaves_palm'); S.set(x + dx * 2, t, z + dz * 2, 'leaves_palm'); S.set(x + dx * 3, t - 1, z + dz * 3, 'leaves_palm'); }
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) S.set(x + a, t, z + b, 'leaves_palm');
  if (nuts !== 0) { S.set(x + 1, t - 1, z, 'coconuts'); S.set(x, t - 1, z - 1, 'coconuts'); }
}
function bpSnowTree(S, x, y, z, h) {
  for (let k = h; k >= 1; k--) S.disk(x, z, k === h ? 0.5 : (h - k) % 2 ? 1.1 : 1.6 + (h - k) * 0.1, y + k, 'leaves_snow');
  for (let k = 0; k < h; k++) S.set(x, y + k, z, 'log_spruce');
}
BLUEPRINTS.push(
  { id: 'platform', sec: 'town', name: 'Станция с перроном', note: 'Круг рельсов, перрон под навесом и остановка. Паровозик и вагонетки — в палитре: поставьте рядом, они сцепятся', make: (S) => {
    S.box(0, 0, 0, 16, 0, 9, 'grass');
    S.ring(0, 0, 16, 6, 0, 'gravel'); S.ring(0, 0, 16, 6, 1, 'rail'); S.set(8, 1, 6, 'rail_station', 0);
    S.box(3, 1, 7, 13, 1, 9, 'smoothstone');
    for (let z = 7; z <= 9; z++) { S.st(2, 1, z, 'smoothstone', 1); S.st(14, 1, z, 'smoothstone', 0); }
    for (const x of [3, 8, 13]) for (let y = 2; y <= 4; y++) S.set(x, y, 9, 'column_wood');
    for (let x = 2; x <= 14; x++) { S.st(x, 5, 8, 'roof_dark', 5); S.set(x, 5, 9, 'planks_dark'); S.sl(x, 6, 9, 'roof_dark'); }
    for (const x of [5, 11]) { S.set(x, 2, 9, 'bench', 5); S.set(x, 4, 8, 'lantern', 3); }
    S.sign(10, 2, 9, 2, 'Перрон', 5);
    S.set(7, 2, 9, 'clock_tall', 5); S.set(9, 2, 9, 'crate'); S.set(6, 2, 9, 'barrel'); S.set(3, 2, 8, 'bin');
    S.tree(12, 1, 3, 'birch', 4, 2); S.set(8, 1, 3, 'bush_flower'); S.set(5, 1, 4, 'rose'); S.set(4, 1, 2, 'lavender'); S.set(9, 1, 2, 'daisy'); S.set(6, 1, 2, 'sunflower');
  } },
  { id: 'railfork', sec: 'mech', name: 'Рельсы со стрелками', note: 'Большой круг и короткий путь. Касание стрелки или рычаг рядом — и поезд поедет другой дорогой', make: (S) => {
    S.box(0, 0, 0, 12, 0, 8, 'grass');
    S.ring(0, 0, 12, 8, 0, 'gravel'); S.ring(0, 0, 12, 8, 1, 'rail');
    for (let z = 1; z <= 7; z++) { S.set(5, 0, z, 'gravel'); S.set(5, 1, z, 'rail'); }
    for (const z of [0, 8]) S.set(5, 1, z, 'rail_switch', 0);
    S.set(5, 0, -1, 'smoothstone'); S.set(5, 1, -1, 'lever', 2); S.set(5, 0, 9, 'smoothstone'); S.set(5, 1, 9, 'lever', 2);
    S.tree(9, 1, 4, 'oak', 4, 2); S.set(2, 1, 4, 'bush'); S.set(2, 1, 2, 'tulip'); S.set(3, 1, 6, 'daisy'); S.set(7, 1, 2, 'cornflower');
  } },
  { id: 'mineshaft', sec: 'mech', name: 'Вход в шахту', note: 'Крепь из брёвен, руда в стенах и рельсы внутрь. Вагонетку поставьте на рельсы', make: (S) => {
    S.box(0, 0, 0, 8, 0, 8, 'stone'); S.box(0, 0, -3, 8, 0, -1, 'gravel');
    const h = [3, 5, 6, 6, 7, 6, 6, 5, 3];
    for (let z = 0; z <= 8; z++) for (let x = 0; x <= 8; x++) { const t = h[x] - (z === 0 ? 1 : 0) - (z > 6 ? z - 6 : 0); for (let y = 1; y <= t; y++) S.set(x, y, z, y === t ? 'grass' : (x * 7 + y * 5 + z * 3) % 13 === 0 ? 'ore_coal' : (x * 5 + y * 3 + z * 11) % 23 === 0 ? 'ore_gold' : 'stone'); }
    for (let z = 0; z <= 6; z++) for (let x = 3; x <= 5; x++) for (let y = 1; y <= 3; y++) S.del(x, y, z);
    for (const z of [0, 3, 6]) { for (const x of [3, 5]) for (let y = 1; y <= 2; y++) S.set(x, y, z, 'column_wood'); for (let x = 3; x <= 5; x++) S.set(x, 3, z, 'planks_spruce'); }
    for (let z = -3; z <= 6; z++) S.set(4, 1, z, 'rail');
    S.set(3, 3, 2, 'lantern', 3); S.set(5, 3, 5, 'lantern', 3); S.set(5, 1, 1, 'crystals_violet'); S.set(3, 1, 4, 'crystals_blue');
    S.sign(3, 3, -1, 5, 'Шахта');
    S.set(1, 1, -1, 'barrel'); S.set(1, 1, -2, 'crate'); S.set(7, 1, -1, 'wheelbarrow', 5); S.set(5, 3, -1, 'torch', 5);
  } },
  { id: 'folkhouse', sec: 'home', name: 'Дом для жителей', note: 'Четыре кровати, стол и скамейки у входа: поселите жителей рядом — ночью они придут сюда спать', make: (S) => {
    S.box(-1, 0, -4, 9, 0, 7, 'grass'); for (let z = -4; z <= -1; z++) S.set(4, 0, z, 'paving');
    S.box(0, 0, 0, 8, 0, 6, 'planks_oak');
    S.walls(0, 0, 8, 6, 1, 3, 'plaster_cream', 'timber');
    S.box(1, 4, 1, 7, 4, 5, 'planks_birch'); for (let z = 1; z <= 5; z++) { S.set(0, 4, z, 'plaster_cream'); S.set(8, 4, z, 'plaster_cream'); }
    S.gable(0, 8, 0, 6, 4, 'roof', 'timber_x');
    S.door(4, 1, 0, 5);
    for (const x of [2, 6]) { S.set(x, 2, 0, 'pane', 5); S.set(x, 2, 6, 'pane', 4); } S.set(0, 2, 3, 'pane', 1); S.set(8, 2, 3, 'pane', 0);
    S.bed(1, 1, 4, 'bed_green', 5); S.bed(3, 1, 4, 'bed_pink', 5); S.bed(5, 1, 4, 'bed_white', 5); S.bed(7, 1, 4, 'bed_blue', 5);
    S.set(1, 1, 1, 'table'); S.set(2, 1, 1, 'stool'); S.set(1, 2, 1, 'teapot'); S.set(7, 1, 1, 'wardrobe', 4); S.set(6, 1, 1, 'chest', 4); S.set(4, 1, 2, 'rug'); S.set(4, 3, 3, 'chandelier');
    for (const x of [2, 6]) S.set(x, 1, -1, 'bench', 5);
    for (const x of [0, 1, 7, 8]) S.set(x, 1, -1, x % 2 ? 'lavender' : 'rose');
    S.set(3, 1, -4, 'streetlamp'); S.set(5, 1, -4, 'mailbox', 5);
  } },
  { id: 'timberhouse', sec: 'home', name: 'Фахверковый дом', note: 'Каменный низ, балки крест-накрест, синяя черепица. Внизу гостиная, наверху спальня', make: (S) => {
    S.box(0, 0, 0, 8, 0, 6, 'planks_dark');
    S.walls(0, 0, 8, 6, 1, 3, 'cobble', 'stonebricks');
    S.box(-1, 4, -1, 9, 4, 7, 'planks_spruce');
    for (let y = 5; y <= 7; y++) for (const [x, z] of ringCells(0, 0, 8, 6)) S.set(x, y, z, (x === 0 || x === 8) && (z === 0 || z === 6) ? 'timber' : y === 5 ? 'timber_x' : 'plaster_white');
    S.box(1, 8, 1, 7, 8, 5, 'planks_birch'); for (let z = 1; z <= 5; z++) { S.set(0, 8, z, 'plaster_white'); S.set(8, 8, z, 'plaster_white'); }
    S.gable(0, 8, 0, 6, 8, 'roof_blue', 'plaster_white');
    S.door(4, 1, 0, 5); S.st(4, 0, -1, 'cobble', 5);
    for (const x of [2, 6]) { S.set(x, 2, 0, 'pane', 5); S.set(x, 6, 0, 'pane', 5); S.set(x, 2, 6, 'pane', 4); S.set(x, 6, 6, 'pane', 4); } S.set(4, 6, 0, 'pane_stained', 5); S.set(4, 10, 0, 'stained_1');
    S.set(0, 2, 3, 'pane', 1); S.set(8, 2, 3, 'pane', 0); S.set(0, 6, 3, 'pane', 1); S.set(8, 6, 3, 'pane', 0);
    for (let y = 1; y <= 4; y++) { S.del(7, y, 5); S.set(7, y, 5, 'ladder', 5); }
    S.set(1, 1, 3, 'fireplace', 0); S.set(3, 1, 3, 'armchair', 1); S.set(3, 1, 5, 'armchair', 1); S.set(1, 1, 1, 'shelf_books', 4); S.set(2, 1, 1, 'globe'); S.set(6, 1, 2, 'table'); S.set(6, 2, 2, 'cookies'); S.set(7, 1, 2, 'chair', 1); S.set(5, 1, 2, 'chair', 0);
    S.set(1, 3, 5, 'sconce', 5); S.set(7, 3, 1, 'sconce', 4);
    S.bed(2, 5, 4, 'bed_blue', 5); S.set(1, 5, 5, 'nightstand', 5); S.set(1, 6, 5, 'tablelamp'); S.set(4, 5, 5, 'wardrobe', 5); S.set(6, 5, 1, 'desk', 4); S.set(6, 5, 2, 'stool'); S.set(3, 5, 2, 'rug');
    S.set(2, 1, -1, 'planter_red'); S.set(6, 1, -1, 'planter_mix'); S.set(3, 3, -1, 'torch', 5); S.set(5, 3, -1, 'torch', 5);
    for (const x of [2, 6]) S.set(x, 0, -1, 'cobble');
  } },
  { id: 'winterhouse', sec: 'home', name: 'Зимний домик', note: 'Сруб под снежной крышей: ёлка с подарками, камин и гирлянда над дверью', make: (S) => {
    S.box(-2, 0, -4, 10, 0, 7, 'grass_snow'); S.box(0, 0, 0, 6, 0, 6, 'planks_spruce');
    S.walls(0, 0, 6, 6, 1, 3, 'logwall', 'log_spruce');
    S.gable(0, 6, 0, 6, 4, 'snowbricks', 'logwall');
    S.door(3, 1, 0, 5); S.set(3, 0, -1, 'smoothstone');
    for (const x of [1, 5]) { S.set(x, 2, 0, 'pane', 5); S.set(x, 2, 6, 'pane', 4); } S.set(0, 2, 3, 'pane', 1); S.set(6, 2, 3, 'pane', 0);
    S.set(5, 1, 5, 'fireplace', 5); for (let y = 2; y <= 7; y++) S.set(5, y, 5, 'bricks'); S.set(5, 8, 5, 'chimney');
    S.set(1, 1, 5, 'xmastree'); S.set(2, 1, 5, 'gift_red'); S.set(1, 1, 4, 'gift_blue');
    S.bed(1, 1, 2, 'bed_green', 4); S.set(3, 1, 4, 'rocking', 0); S.set(5, 1, 1, 'table'); S.set(5, 2, 1, 'teapot'); S.set(4, 1, 1, 'stool'); S.set(3, 1, 3, 'rug');
    for (let x = 1; x <= 5; x++) S.set(x, 3, -1, 'garland', 5);
    for (const [x, y] of [[0, 4], [6, 4], [1, 5], [5, 5]]) S.set(x, y, -1, 'icicles');
    S.set(1, 1, -2, 'snowman', 5); bpSnowTree(S, 8, 1, -2, 5); S.set(-1, 1, -1, 'lantern', 2); S.set(-1, 1, 6, 'bush');
  } },
  { id: 'palmhut', sec: 'nature', name: 'Хижина под пальмами', note: 'Соломенная крыша, стены из пальмы, шезлонги под зонтом', make: (S) => {
    S.box(0, 0, 0, 12, 0, 9, 'sand');
    S.box(1, 0, 3, 7, 0, 8, 'planks_palm'); S.walls(1, 3, 7, 8, 1, 3, 'planks_palm', 'log_palm');
    S.gable(1, 7, 3, 8, 4, 'thatch', 'fence_bamboo');
    S.door(4, 1, 3, 5);
    for (const x of [2, 6]) S.set(x, 2, 3, 'pane', 5); S.set(1, 2, 5, 'pane', 1); S.set(1, 2, 6, 'pane', 1); S.set(7, 2, 5, 'pane', 0); S.set(7, 2, 6, 'pane', 0);
    S.bed(2, 1, 6, 'bed_white', 5); S.set(6, 1, 7, 'chest', 5); S.set(5, 1, 7, 'fruits'); S.set(6, 1, 4, 'table'); S.set(5, 1, 4, 'stool'); S.set(2, 1, 4, 'guitar', 0); S.set(4, 1, 6, 'rug');
    S.set(3, 3, 2, 'torch', 5); S.set(5, 3, 2, 'torch', 5);
    bpPalm(S, 10, 1, 6, 6); bpPalm(S, 9, 1, 1, 5, 0);
    S.set(1, 1, 1, 'sunbed', 5); S.set(3, 1, 1, 'sunbed', 5); S.set(2, 1, 1, 'umbrella_blue'); S.set(6, 1, 0, 'shells'); S.set(11, 1, 2, 'seastar'); S.set(5, 1, 1, 'beachball'); S.set(11, 1, 8, 'bamboo'); S.set(8, 1, 8, 'crate');
  } },
  { id: 'boatdock', sec: 'nature', name: 'Лодочный причал', note: 'Мостки, причальные столбы и буи. Лодки — в палитре: поставьте на воду, коснитесь и плывите', make: (S) => {
    S.box(0, 0, 0, 14, 0, 11, 'water'); S.box(0, 0, 0, 14, 0, 1, 'grass'); S.box(0, 0, 2, 14, 0, 2, 'sand');
    S.box(6, 0, 1, 8, 0, 8, 'planks_spruce'); S.box(3, 0, 7, 11, 0, 8, 'planks_spruce');
    for (const [x, z] of [[6, 4], [8, 4], [3, 7], [11, 7], [3, 8], [11, 8]]) S.set(x, 1, z, 'mooring');
    for (const x of [5, 9]) { S.set(x, 1, 8, 'fence_spruce'); S.set(x, 2, 8, 'fence_spruce'); S.set(x, 3, 8, 'lantern', 2); }
    S.set(7, 1, 8, 'bench', 4); S.set(2, 1, 10, 'buoy'); S.set(12, 1, 10, 'buoy');
    S.sign(5, 1, 1, 2, 'Лодки', 5); S.set(9, 1, 1, 'barrel'); S.set(10, 1, 1, 'crate'); S.set(1, 1, 1, 'reeds'); S.set(13, 1, 1, 'reeds'); S.set(2, 1, 4, 'lily'); S.set(12, 1, 5, 'lily'); S.set(3, 1, 0, 'bush'); S.set(12, 1, 0, 'daisy');
  } },
  { id: 'scarefield', sec: 'nature', name: 'Поле с пугалом', note: 'Пшеница, морковь, капуста, клубника и арбузы; вода посередине', make: (S) => {
    S.box(0, 0, 0, 12, 0, 8, 'dirt'); S.fence(0, 0, 12, 8, 1, 'fence_birch', [6, 0, 'gate_white', 5]);
    S.box(1, 0, 1, 11, 0, 7, 'farmland'); S.box(1, 0, 4, 11, 0, 4, 'water'); S.set(6, 0, 4, 'dirt'); for (let z = 1; z <= 7; z++) if (z !== 4) S.set(6, 0, z, 'dirt');
    for (let x = 1; x <= 11; x++) for (const z of [1, 2, 3, 5, 6, 7]) if (x !== 6) S.set(x, 1, z, x < 6 ? (z < 4 ? 'wheat' : z === 6 ? 'cabbage' : 'carrots') : z < 4 ? (z === 2 ? 'melon' : 'strawberry') : 'wheat');
    S.set(6, 1, 4, 'scarecrow', 5); S.set(6, 1, 7, 'watering'); S.set(6, 1, 2, 'wheelbarrow', 5);
  } },
  { id: 'grotto', sec: 'fairy', name: 'Кристальный грот', note: 'Каменная чаша с кристаллами и светящимися грибами — красивее всего ночью', make: (S) => {
    S.disk(5, 5, 5.2, 0, 'moss');
    for (let z = 0; z <= 10; z++) for (let x = 0; x <= 10; x++) {
      const d = Math.hypot(x - 5, z - 5); if (d > 5.2 || d < 3.7 || (z < 3 && Math.abs(x - 5) < 2)) continue;
      const h = 2 + Math.round(z * 0.32 + ((x * 7 + z * 3) % 5) * 0.4); for (let y = 1; y <= h; y++) S.set(x, y, z, (x * 3 + y * 7 + z * 5) % 11 === 0 ? 'crystal_violet' : (x + y * 3 + z * 2) % 13 === 0 ? 'crystal_blue' : (x + y + z) % 3 ? 'slate' : 'basalt');
    }
    for (const [x, z, k] of [[2, 5, 'crystals_violet'], [8, 5, 'crystals_blue'], [5, 8, 'crystals_green'], [3, 7, 'glowshroom'], [7, 7, 'glowshroom'], [4, 3, 'glowshroom'], [7, 3, 'fern_plant'], [3, 3, 'fern_plant'], [6, 8, 'stalagmite'], [4, 8, 'stalagmite']]) S.set(x, 1, z, k);
    S.set(5, 0, 5, 'water'); S.set(4, 0, 5, 'water'); S.set(6, 0, 5, 'water'); S.set(5, 0, 6, 'water'); S.set(5, 0, 4, 'crystal_blue');
  } },
  { id: 'oasis', sec: 'fairy', name: 'Шатёр в оазисе', note: 'Полосатый шатёр с коврами, пруд, пальмы и костёр', make: (S) => {
    S.box(0, 0, 0, 14, 0, 10, 'sand');
    for (const x of [1, 7]) for (const z of [3, 8]) for (let y = 1; y <= 3; y++) S.set(x, y, z, 'fence_dark');
    for (let x = 2; x <= 6; x++) for (let y = 1; y <= 3; y++) S.set(x, y, 8, x % 2 ? 'wool_white' : 'wool_orange');
    for (let k = 0; k < 4; k++) for (const [x, z] of ringCells(k, 2 + k, 8 - k, 9 - k)) S.set(x, 4 + k, z, x % 2 ? 'wool_white' : 'wool_orange');
    S.set(4, 6, 5, 'paper_lantern', 3); S.box(2, 1, 5, 6, 1, 6, 'carpet_red'); S.set(4, 1, 5, 'teapot'); S.set(3, 1, 7, 'sofa_blue', 5); S.set(5, 1, 7, 'sofa_blue', 5); S.set(2, 1, 4, 'vase_blue'); S.set(6, 1, 4, 'chest', 5);
    S.disk(11, 6, 2.4, 0, 'water'); for (const [x, z] of [[9, 3], [13, 3], [13, 9], [9, 9]]) S.set(x, 0, z, 'grass');
    bpPalm(S, 13, 1, 9, 5); bpPalm(S, 10, 1, 1, 6, 0);
    S.set(9, 1, 3, 'fern_plant'); S.set(9, 1, 9, 'bush_flower'); S.set(13, 1, 3, 'reeds'); S.set(11, 1, 6, 'lily');
    S.set(4, 1, 0, 'firepit'); S.set(2, 1, 0, 'stool'); S.set(6, 1, 0, 'stool'); S.set(0, 1, 0, 'cactus_flower'); S.set(12, 1, 0, 'pebbles');
  } },
  { id: 'igloo', sec: 'fairy', name: 'Иглу', note: 'Купол из снежного кирпича, ледяные окошки, внутри тепло и две лежанки', make: (S) => {
    S.disk(5, 6, 5.4, 0, 'snow'); S.box(3, 0, 0, 7, 0, 2, 'snow');
    for (let y = 1; y <= 5; y++) for (let z = 1; z <= 11; z++) for (let x = 0; x <= 10; x++) { const d = Math.hypot(x - 5, (y - 0.6) * 1.0, z - 6); if (d <= 4.7 && d > 3.55) S.set(x, y, z, y === 2 && (x === 1 || x === 9) && z === 6 ? 'ice_packed' : 'snowbricks'); }
    for (let z = 0; z <= 2; z++) { for (let y = 1; y <= 3; y++) for (let x = 4; x <= 6; x++) if (y === 3 || x !== 5) S.set(x, y, z, 'snowbricks'); for (let y = 1; y <= 2; y++) S.del(5, y, z); }
    S.del(5, 1, 3); S.del(5, 2, 3);
    S.bed(3, 1, 6, 'bed_white', 5); S.bed(7, 1, 6, 'bed_blue', 5); S.set(5, 1, 6, 'rug'); S.set(5, 1, 8, 'chest', 5); S.set(4, 1, 8, 'candles');
    S.set(3, 1, 1, 'lantern', 2); S.set(7, 1, 1, 'lantern', 2);
  } },
  { id: 'newyear', sec: 'town', name: 'Новогодняя площадь', note: 'Большая ёлка в огоньках, подарки, снеговик и скамейки', make: (S) => {
    S.disk(7, 7, 7.3, 0, 'grass_snow'); S.disk(7, 7, 5.3, 0, 'paving', 3.6);
    // ёлка из хвои, на ветках — огоньки и шары
    [2.7, 2.7, 2, 2.4, 1.6, 2, 1.2, 1.5, 1.1, 0.5].forEach((r, k) => S.disk(7, 7, r, 3 + k, 'leaves_spruce'));
    for (let y = 1; y <= 10; y++) S.set(7, y, 7, 'log_spruce');
    for (let y = 3; y <= 11; y++) for (let z = 4; z <= 10; z++) for (let x = 4; x <= 10; x++) {
      const c = S.get(x, y, z); if (!c || c[3] !== BID.leaves_spruce || [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => S.get(x + a, y, z + b))) continue;
      const q = (x * 5 + y * 7 + z * 3) % 13; if (q === 0) S.set(x, y, z, 'glow'); else if (q === 4) S.set(x, y, z, 'wool_red'); else if (q === 9) S.set(x, y, z, 'gold');
    }
    S.set(7, 13, 7, 'glow');
    for (const [x, z, k] of [[6, 5, 'gift_red'], [8, 5, 'gift_blue'], [5, 8, 'gift_blue'], [9, 8, 'gift_red'], [7, 9, 'gift_red']]) S.set(x, 1, z, k);
    S.set(3, 1, 3, 'snowman', 5); S.set(11, 1, 3, 'snowman', 5); S.set(2, 1, 7, 'bench', 0); S.set(12, 1, 7, 'bench', 1); S.set(7, 1, 13, 'bench', 5);
    for (const [x, z] of [[3, 11], [11, 11]]) S.set(x, 1, z, 'streetlamp');
  } },
  { id: 'musicbower', sec: 'town', name: 'Беседка с музыкой', note: 'Наступите на плиту у входа — заиграет шкатулка. Мелодию можно выбрать или записать свою', make: (S) => {
    S.disk(4, 4, 4.6, 0, 'marble_tiles');
    for (const [x, z] of [[1, 1], [7, 1], [1, 7], [7, 7]]) for (let y = 1; y <= 3; y++) S.set(x, y, z, 'column_marble');
    for (const [x, z] of [[1, 3], [1, 4], [1, 5], [7, 3], [7, 4], [7, 5], [3, 7], [4, 7], [5, 7]]) S.set(x, 1, z, 'balustrade');
    S.box(0, 4, 0, 8, 4, 8, 'planks_birch'); S.hip(0, 0, 8, 8, 5, 'roof_green'); for (let y = 7; y <= 10; y++) for (let z = 0; z <= 8; z++) for (let x = 0; x <= 8; x++) S.del(x, y, z); for (let z = 2; z <= 6; z++) for (let x = 2; x <= 6; x++) S.set(x, 6, z, 'roof_green'); for (let z = 3; z <= 5; z++) for (let x = 3; x <= 5; x++) S.sl(x, 7, z, 'roof_green');
    S.set(4, 1, 1, 'plate'); S.set(4, 1, 2, 'wire'); S.set(4, 1, 3, 'wire'); S.set(4, 1, 4, 'musicbox', 5);
    S.set(2, 1, 6, 'bench', 5); S.set(6, 1, 6, 'bench', 5); S.set(2, 1, 2, 'planter_red'); S.set(6, 1, 2, 'planter_mix'); S.set(4, 3, 6, 'lantern', 3); S.set(2, 3, 3, 'lantern', 3); S.set(6, 3, 3, 'lantern', 3);
  } },
  { id: 'set_nursery', sec: 'sets', name: 'Детская', note: 'Кроватка, мишка, гитара и глобус', make: (S) => {
    S.box(0, 0, 0, 5, 0, 4, 'parquet'); for (let y = 1; y <= 3; y++) S.box(0, y, 4, 5, y, 4, 'plaster_blue');
    S.set(2, 2, 4, 'pane', 4); S.set(3, 2, 4, 'pane', 4);
    S.set(0, 1, 3, 'crib', 5); S.set(1, 1, 3, 'bear', 5); S.set(2, 1, 3, 'chest', 5); S.set(3, 1, 3, 'nightstand', 5); S.set(3, 2, 3, 'tablelamp'); S.bed(5, 1, 2, 'bed_pink', 5);
    S.set(0, 3, 3, 'garland', 5); S.set(1, 3, 3, 'garland', 5); S.set(4, 3, 3, 'garland', 5); S.set(5, 3, 3, 'garland', 5);
    S.box(1, 1, 1, 3, 1, 2, 'carpet_yellow'); S.set(0, 1, 1, 'globe'); S.set(4, 1, 0, 'easel', 5); S.set(2, 1, 0, 'beachball');
  } },
  { id: 'set_study', sec: 'sets', name: 'Кабинет', note: 'Стол с ноутбуком, книги, глобус и кресло', make: (S) => {
    S.box(0, 0, 0, 5, 0, 4, 'checker'); for (let y = 1; y <= 3; y++) S.box(0, y, 4, 5, y, 4, 'plaster_green');
    S.set(1, 1, 3, 'desk', 5); S.set(2, 1, 3, 'desk', 5); S.set(1, 2, 3, 'laptop', 5); S.set(2, 2, 3, 'tablelamp'); S.set(1, 1, 2, 'chair', 4);
    S.set(4, 1, 3, 'bookshelf'); S.set(5, 1, 3, 'bookshelf'); S.set(4, 2, 3, 'bookshelf'); S.set(5, 2, 3, 'globe'); S.set(1, 3, 3, 'painting_1', 5); S.set(3, 2, 3, 'clock', 5); S.set(0, 1, 3, 'pot_fern');
    S.set(4, 1, 1, 'armchair', 1); S.set(3, 1, 1, 'bookstack'); S.set(0, 1, 0, 'telescope', 5);
  } },
  { id: 'set_beachday', sec: 'sets', name: 'День на пляже', note: 'Шезлонги под зонтом, мяч и замок из песка', make: (S) => {
    S.box(0, 0, 0, 7, 0, 5, 'sand'); bpPalm(S, 6, 1, 4, 5);
    S.set(1, 1, 3, 'sunbed', 5); S.set(3, 1, 3, 'sunbed', 5); S.set(2, 1, 3, 'umbrella_red'); S.set(4, 1, 1, 'sandcastle'); S.set(1, 1, 1, 'beachball'); S.set(6, 1, 1, 'seastar'); S.set(0, 1, 0, 'shells'); S.set(5, 1, 0, 'pebbles');
  } },
);
function ringCells(x0, z0, x1, z1) { const out = []; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || z === z0 || z === z1) out.push([x, z]); return out; }
bpIndex();
