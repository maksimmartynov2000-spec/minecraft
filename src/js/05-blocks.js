// ===================== Блоки =====================
// Номер блока — его место в BLOCKS (0 — воздух). Номера только дописываются: по ним хранятся миры и файлы миров.
// shape: cube — обычный куб; cross — растение крестом; liquid — вода; остальные (torch, lever, button, plate, wire, door, trapdoor)
//        рисуются коробочками (30-mesh.js, BOX_SHAPES).
// opaque — непрозрачный куб: закрывает соседние грани и не пропускает свет. solid — твёрдый для ходьбы (целый куб).
// rm — как рисовать: solid, cutout (с дырами: листва, стекло), blend (полупрозрачная вода).
// filter — насколько гасит свет (листва, вода). light — свечение 0…15 (число или функция от meta).
// mat — звук. attach — к чему крепится: floor (только на пол), wall (пол и стены — факел), any (любая грань), door.
// Состояние в meta: биты 0–2 — грань (FACE), ON — включено / открыто / нажато / под током, UP — верхняя половина двери,
//                   PW — дверь / люк были под током (чтобы рука могла открыть дверь, а ток — закрыть, когда пропал).
const ON = 8, UP = 16, PW = 32, FMASK = 7;
// грани: 0 +x, 1 −x, 2 +y (вверх), 3 −y, 4 +z, 5 −z; противоположная — f ^ 1
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

const WOOL = [
  ['white', 'белая', '#E9ECEC'], ['lightgray', 'светло-серая', '#9D9D97'], ['gray', 'серая', '#4E5559'], ['black', 'чёрная', '#1F1F24'],
  ['brown', 'коричневая', '#7A4E2C'], ['red', 'красная', '#B02E26'], ['orange', 'оранжевая', '#F07613'], ['yellow', 'жёлтая', '#F8C527'],
  ['lime', 'лаймовая', '#70B919'], ['green', 'зелёная', '#546D1B'], ['cyan', 'бирюзовая', '#158991'], ['lightblue', 'голубая', '#3AAFD9'],
  ['blue', 'синяя', '#35399D'], ['purple', 'фиолетовая', '#7B2FBE'], ['magenta', 'пурпурная', '#BD44B3'], ['pink', 'розовая', '#ED8DAC'],
];

const CATS = [
  { id: 'nat', name: 'Природа и сад' },
  { id: 'build', name: 'Материалы' },
  { id: 'form', name: 'Ступеньки, заборы, колонны' },
  { id: 'color', name: 'Цветные' },
  { id: 'decor', name: 'Мебель и декор' },
  { id: 'mech', name: 'Свет и механизмы' },
];
// бетон и ковры — те же 16 цветов, что шерсть (названия в мужском роде)
const COLOR_M = ['белый', 'светло-серый', 'серый', 'чёрный', 'коричневый', 'красный', 'оранжевый', 'жёлтый', 'лаймовый', 'зелёный', 'бирюзовый', 'голубой', 'синий', 'фиолетовый', 'пурпурный', 'розовый'];
const CONCRETE = ['#CFD5D6', '#7D7D73', '#37393E', '#080A0F', '#60391F', '#8E2121', '#E06101', '#F1AF15', '#5EA918', '#495B24', '#157788', '#2489C7', '#2D2F8F', '#64209C', '#A9309F', '#D5658F'];

const BLOCKS = [
  { key: 'air', name: 'Воздух', shape: 'none', hidden: true },
  { key: 'bedrock', name: 'Основание', tex: 'bedrock', mat: 'stone', hidden: true, unbreak: true },
  { key: 'grass', name: 'Трава', cat: 'nat', tex: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' }, mat: 'grass' },
  { key: 'dirt', name: 'Земля', cat: 'nat', tex: 'dirt', mat: 'grass' },
  { key: 'stone', name: 'Камень', cat: 'build', tex: 'stone', mat: 'stone' },
  { key: 'cobble', name: 'Булыжник', cat: 'build', tex: 'cobble', mat: 'stone' },
  { key: 'sand', name: 'Песок', cat: 'nat', tex: 'sand', mat: 'sand' },
  { key: 'gravel', name: 'Гравий', cat: 'nat', tex: 'gravel', mat: 'sand' },
  { key: 'clay', name: 'Глина', cat: 'nat', tex: 'clay', mat: 'grass' },
  { key: 'snow', name: 'Снег', cat: 'nat', tex: 'snow', mat: 'wool' },
  { key: 'ice', name: 'Лёд', cat: 'nat', tex: 'ice', mat: 'glass' },
  { key: 'log_oak', name: 'Дуб: бревно', cat: 'nat', tex: { top: 'log_oak_top', side: 'log_oak', bottom: 'log_oak_top' }, mat: 'wood' },
  { key: 'log_birch', name: 'Берёза: бревно', cat: 'nat', tex: { top: 'log_birch_top', side: 'log_birch', bottom: 'log_birch_top' }, mat: 'wood' },
  { key: 'leaves_oak', name: 'Дуб: листва', cat: 'nat', tex: 'leaves_oak', rm: 'cutout', opaque: false, solid: true, filter: 1, mat: 'grass' },
  { key: 'leaves_birch', name: 'Берёза: листва', cat: 'nat', tex: 'leaves_birch', rm: 'cutout', opaque: false, solid: true, filter: 1, mat: 'grass' },
  { key: 'water', name: 'Вода', cat: 'nat', tex: 'water', shape: 'liquid', rm: 'blend', opaque: false, solid: false, filter: 2, mat: 'water' },
  { key: 'tallgrass', name: 'Высокая трава', cat: 'nat', tex: 'tallgrass', shape: 'cross', rm: 'cutout', opaque: false, solid: false, mat: 'grass', replace: true, attach: 'floor' },
  { key: 'flower_red', name: 'Красный цветок', cat: 'nat', tex: 'flower_red', shape: 'cross', rm: 'cutout', opaque: false, solid: false, mat: 'grass', attach: 'floor' },
  { key: 'flower_yellow', name: 'Жёлтый цветок', cat: 'nat', tex: 'flower_yellow', shape: 'cross', rm: 'cutout', opaque: false, solid: false, mat: 'grass', attach: 'floor' },
  { key: 'planks_oak', name: 'Дуб: доски', cat: 'build', tex: 'planks_oak', mat: 'wood' },
  { key: 'planks_birch', name: 'Берёза: доски', cat: 'build', tex: 'planks_birch', mat: 'wood' },
  { key: 'planks_dark', name: 'Тёмные доски', cat: 'build', tex: 'planks_dark', mat: 'wood' },
  { key: 'bricks', name: 'Кирпич', cat: 'build', tex: 'bricks', mat: 'stone' },
  { key: 'stonebricks', name: 'Каменный кирпич', cat: 'build', tex: 'stonebricks', mat: 'stone' },
  { key: 'smoothstone', name: 'Гладкий камень', cat: 'build', tex: 'smoothstone', mat: 'stone' },
  { key: 'sandstone', name: 'Песчаник', cat: 'build', tex: { top: 'sandstone_top', side: 'sandstone', bottom: 'sandstone_top' }, mat: 'stone' },
  { key: 'glass', name: 'Стекло', cat: 'build', tex: 'glass', rm: 'cutout', opaque: false, solid: true, mat: 'glass', cullSame: true },
  { key: 'bookshelf', name: 'Книжная полка', cat: 'build', tex: { top: 'planks_oak', side: 'bookshelf', bottom: 'planks_oak' }, mat: 'wood' },
  { key: 'gold', name: 'Золотой блок', cat: 'build', tex: 'gold', mat: 'metal' },
  { key: 'iron', name: 'Железный блок', cat: 'build', tex: 'iron', mat: 'metal' },
  { key: 'quartz', name: 'Кварц', cat: 'build', tex: 'quartz', mat: 'stone' },
  { key: 'obsidian', name: 'Обсидиан', cat: 'build', tex: 'obsidian', mat: 'stone' },
  { key: 'roof', name: 'Черепица', cat: 'build', tex: 'roof', mat: 'stone' },
  { key: 'hay', name: 'Сено', cat: 'build', tex: { top: 'hay_top', side: 'hay_side', bottom: 'hay_top' }, mat: 'grass' },
  { key: 'glow', name: 'Светильник', cat: 'mech', tex: 'glow', light: 15, mat: 'glass' },
  { key: 'torch', name: 'Факел', cat: 'mech', tex: 'torch', shape: 'torch', rm: 'cutout', opaque: false, solid: false, light: 14, mat: 'wood', attach: 'wall' },
  { key: 'lamp', name: 'Лампа', cat: 'mech', tex: 'lamp_off', texOn: 'lamp_on', light: (m) => (m & ON ? 15 : 0), mat: 'glass', mech: 'use' },
  { key: 'lever', name: 'Рычаг', cat: 'mech', tex: 'cobble', shape: 'lever', rm: 'cutout', opaque: false, solid: false, mat: 'click', attach: 'any', mech: 'src' },
  { key: 'button', name: 'Кнопка', cat: 'mech', tex: 'smoothstone', shape: 'button', rm: 'cutout', opaque: false, solid: false, mat: 'click', attach: 'any', mech: 'src' },
  { key: 'plate', name: 'Нажимная плита', cat: 'mech', tex: 'smoothstone', shape: 'plate', rm: 'cutout', opaque: false, solid: false, mat: 'click', attach: 'floor', mech: 'src' },
  { key: 'wire', name: 'Провод', cat: 'mech', tex: 'wire_off', texOn: 'wire_on', shape: 'wire', rm: 'cutout', opaque: false, solid: false, mat: 'click', attach: 'floor', mech: 'wire' },
  { key: 'door', name: 'Дверь', cat: 'mech', tex: 'door_bottom', shape: 'door', rm: 'cutout', opaque: false, solid: false, mat: 'wood', attach: 'door', mech: 'use' },
  { key: 'trapdoor', name: 'Люк', cat: 'mech', tex: 'trapdoor', shape: 'trapdoor', rm: 'cutout', opaque: false, solid: false, mat: 'wood', attach: 'free', mech: 'use' },
];
for (const [k, n] of WOOL) BLOCKS.push({ key: 'wool_' + k, name: 'Шерсть: ' + n, cat: 'color', tex: 'wool_' + k, mat: 'wool' });

// ---------- с версии 2: новые материалы, формы, мебель, декор, сад и свет (только дописывать!) ----------
// shape — форма из коробочек (30-mesh.js, shapeBoxes). orient: 'h' — блок «смотрит» на игрока, его можно повернуть (↻);
// meta & FMASK — куда смотрит лицевая сторона. vert — ступеньки и полублоки: UP — верхняя половина / перевёрнутые.
// base — из какого целого блока (текстура; два полублока = целый блок). coll — твёрдые коробочки для ходьбы.
// top — сверху можно поставить мелочь (свечу, горшок, фонарь). on — на чём растёт растение.
// attach: side — на стену (лестница, картина), hang — на пол или к потолку (фонарь), ceil — только к потолку (люстра), bed — кровать (две ячейки).
const LEAF = { rm: 'cutout', opaque: false, solid: true, filter: 1, mat: 'grass' };
BLOCKS.push(
  { key: 'log_spruce', name: 'Ель: бревно', cat: 'nat', tex: { top: 'log_spruce_top', side: 'log_spruce', bottom: 'log_spruce_top' }, mat: 'wood' },
  { key: 'leaves_spruce', name: 'Ель: хвоя', cat: 'nat', tex: 'leaves_spruce', ...LEAF },
  { key: 'log_sakura', name: 'Сакура: бревно', cat: 'nat', tex: { top: 'log_sakura_top', side: 'log_sakura', bottom: 'log_sakura_top' }, mat: 'wood' },
  { key: 'leaves_sakura', name: 'Сакура: цветы', cat: 'nat', tex: 'leaves_sakura', ...LEAF },
  { key: 'planks_spruce', name: 'Ель: доски', cat: 'build', tex: 'planks_spruce', mat: 'wood' },
  { key: 'planks_sakura', name: 'Сакура: доски', cat: 'build', tex: 'planks_sakura', mat: 'wood' },
  { key: 'marble', name: 'Мрамор', cat: 'build', tex: 'marble', mat: 'stone' },
  { key: 'marble_tiles', name: 'Мраморная плитка', cat: 'build', tex: 'marble_tiles', mat: 'stone' },
  { key: 'darkbricks', name: 'Тёмный кирпич', cat: 'build', tex: 'darkbricks', mat: 'stone' },
  { key: 'mossy_cobble', name: 'Мшистый булыжник', cat: 'build', tex: 'mossy_cobble', mat: 'stone' },
  { key: 'mossy_stonebricks', name: 'Мшистый каменный кирпич', cat: 'build', tex: 'mossy_stonebricks', mat: 'stone' },
  { key: 'terra', name: 'Терракота', cat: 'build', tex: 'terra', mat: 'stone' },
  { key: 'terra_white', name: 'Терракота: белая', cat: 'build', tex: 'terra_white', mat: 'stone' },
  { key: 'terra_red', name: 'Терракота: красная', cat: 'build', tex: 'terra_red', mat: 'stone' },
  { key: 'terra_yellow', name: 'Терракота: жёлтая', cat: 'build', tex: 'terra_yellow', mat: 'stone' },
  { key: 'copper', name: 'Медь', cat: 'build', tex: 'copper', mat: 'metal' },
  { key: 'copper_old', name: 'Медь с патиной', cat: 'build', tex: 'copper_old', mat: 'metal' },
);
WOOL.forEach(([k], i) => BLOCKS.push({ key: 'concrete_' + k, name: 'Бетон: ' + COLOR_M[i], cat: 'color', tex: 'concrete_' + k, mat: 'stone' }));
// ступеньки и полублоки из 15 материалов
const SHAPE_MATS = [
  ['planks_oak', 'дуб', 'wood'], ['planks_birch', 'берёза', 'wood'], ['planks_dark', 'тёмное дерево', 'wood'], ['planks_spruce', 'ель', 'wood'], ['planks_sakura', 'сакура', 'wood'],
  ['cobble', 'булыжник', 'stone'], ['stonebricks', 'каменный кирпич', 'stone'], ['bricks', 'кирпич', 'stone'], ['sandstone', 'песчаник', 'stone'], ['smoothstone', 'гладкий камень', 'stone'],
  ['quartz', 'кварц', 'stone'], ['roof', 'черепица', 'stone'], ['marble', 'мрамор', 'stone'], ['darkbricks', 'тёмный кирпич', 'stone'], ['mossy_cobble', 'мшистый булыжник', 'stone'],
];
const FORM = { cat: 'form', rm: 'cutout', opaque: false, solid: false, coll: true };
for (const [k, n, m] of SHAPE_MATS) {
  BLOCKS.push({ key: 'stairs_' + k, name: 'Ступеньки: ' + n, shape: 'stairs', base: k, orient: 'h', vert: true, mat: m, ...FORM });
  BLOCKS.push({ key: 'slab_' + k, name: 'Полублок: ' + n, shape: 'slab', base: k, vert: true, mat: m, ...FORM });
}
BLOCKS.push(
  { key: 'fence_oak', name: 'Забор: дуб', shape: 'fence', base: 'planks_oak', mat: 'wood', top: true, ...FORM },
  { key: 'fence_spruce', name: 'Забор: ель', shape: 'fence', base: 'planks_spruce', mat: 'wood', top: true, ...FORM },
  { key: 'fence_dark', name: 'Забор: тёмное дерево', shape: 'fence', base: 'planks_dark', mat: 'wood', top: true, ...FORM },
  { key: 'gate_oak', name: 'Калитка: дуб', shape: 'gate', base: 'planks_oak', orient: 'h', mat: 'wood', ...FORM },
  { key: 'gate_spruce', name: 'Калитка: ель', shape: 'gate', base: 'planks_spruce', orient: 'h', mat: 'wood', ...FORM },
  { key: 'pane', name: 'Стеклянная панель', shape: 'pane', tex: 'glass', mat: 'glass', ...FORM },
  { key: 'bars', name: 'Решётка', shape: 'pane', tex: 'bars', mat: 'metal', ...FORM },
  { key: 'wall_cobble', name: 'Ограда: булыжник', shape: 'wall', base: 'cobble', mat: 'stone', top: true, ...FORM },
  { key: 'wall_stonebricks', name: 'Ограда: каменный кирпич', shape: 'wall', base: 'stonebricks', mat: 'stone', top: true, ...FORM },
  { key: 'wall_mossy', name: 'Ограда: мшистый булыжник', shape: 'wall', base: 'mossy_cobble', mat: 'stone', top: true, ...FORM },
  { key: 'wall_bricks', name: 'Ограда: кирпич', shape: 'wall', base: 'bricks', mat: 'stone', top: true, ...FORM },
  { key: 'column_stone', name: 'Колонна: камень', shape: 'column', base: 'smoothstone', mat: 'stone', top: true, ...FORM },
  { key: 'column_marble', name: 'Колонна: мрамор', shape: 'column', base: 'marble', mat: 'stone', top: true, ...FORM },
  { key: 'column_sandstone', name: 'Колонна: песчаник', shape: 'column', base: 'sandstone', mat: 'stone', top: true, ...FORM },
  { key: 'ladder', name: 'Лестница', shape: 'ladder', tex: 'ladder', attach: 'side', mat: 'wood', ...FORM, coll: false },
);
// мебель и декор
const DECOR = { cat: 'decor', rm: 'cutout', opaque: false, solid: false };
BLOCKS.push(
  { key: 'table', name: 'Стол', shape: 'table', base: 'planks_oak', mat: 'wood', coll: true, top: true, ...DECOR },
  { key: 'chair', name: 'Стул', shape: 'chair', base: 'planks_oak', orient: 'h', mat: 'wood', coll: true, ...DECOR },
  { key: 'bed_red', name: 'Кровать: красная', shape: 'bed', wool: 'wool_red', attach: 'bed', mat: 'wool', coll: true, ...DECOR },
  { key: 'bed_blue', name: 'Кровать: синяя', shape: 'bed', wool: 'wool_blue', attach: 'bed', mat: 'wool', coll: true, ...DECOR },
  { key: 'wardrobe', name: 'Шкаф', cat: 'decor', tex: { top: 'planks_dark', side: 'planks_dark', bottom: 'planks_dark', front: 'wardrobe' }, orient: 'h', mat: 'wood' },
  { key: 'chest', name: 'Сундук', shape: 'chest', orient: 'h', mat: 'wood', coll: true, ...DECOR },
  { key: 'barrel', name: 'Бочка', cat: 'decor', tex: { top: 'barrel_top', side: 'barrel_side', bottom: 'barrel_top' }, mat: 'wood' },
  { key: 'pot_flower', name: 'Горшок с цветком', shape: 'pot', plant: 'flower_red', attach: 'floor', mat: 'stone', ...DECOR },
  { key: 'pot_cactus', name: 'Горшок с кактусом', shape: 'pot', plant: 'cactus', attach: 'floor', mat: 'stone', ...DECOR },
  { key: 'pot_fern', name: 'Горшок с папоротником', shape: 'pot', plant: 'fern', attach: 'floor', mat: 'stone', ...DECOR },
  { key: 'painting_1', name: 'Картина: горы', shape: 'painting', tex: 'painting_1', attach: 'side', mat: 'wood', ...DECOR },
  { key: 'painting_2', name: 'Картина: море', shape: 'painting', tex: 'painting_2', attach: 'side', mat: 'wood', ...DECOR },
  { key: 'painting_3', name: 'Картина: цветы', shape: 'painting', tex: 'painting_3', attach: 'side', mat: 'wood', ...DECOR },
);
WOOL.forEach(([k], i) => BLOCKS.push({ key: 'carpet_' + k, name: 'Ковёр: ' + COLOR_M[i], shape: 'carpet', base: 'wool_' + k, attach: 'floor', mat: 'wool', ...DECOR }));
// свет
const LAMP = { cat: 'mech', rm: 'cutout', opaque: false, solid: false };
BLOCKS.push(
  { key: 'lantern', name: 'Фонарь', shape: 'lantern', attach: 'hang', light: 14, mat: 'metal', ...LAMP },
  { key: 'candles', name: 'Свечи', shape: 'candles', attach: 'floor', light: 11, mat: 'wool', ...LAMP },
  { key: 'chandelier', name: 'Люстра', shape: 'chandelier', attach: 'ceil', light: 15, mat: 'metal', ...LAMP },
  { key: 'streetlamp', name: 'Уличный фонарь', shape: 'streetlamp', attach: 'floor', light: 15, mat: 'metal', ...LAMP },
  { key: 'jack', name: 'Тыква-фонарь', cat: 'mech', tex: { top: 'pumpkin_top', side: 'pumpkin_side', bottom: 'pumpkin_top', front: 'jack_face' }, orient: 'h', light: 14, mat: 'wood' },
);
// сад
const PLANT = { cat: 'nat', shape: 'cross', rm: 'cutout', opaque: false, solid: false, mat: 'grass', attach: 'floor' };
BLOCKS.push(
  { key: 'bush', name: 'Куст', cat: 'nat', shape: 'bush', tex: 'bush', rm: 'cutout', opaque: false, solid: false, coll: true, filter: 1, mat: 'grass' },
  { key: 'bush_flower', name: 'Цветущий куст', cat: 'nat', shape: 'bush', tex: 'bush_flower', rm: 'cutout', opaque: false, solid: false, coll: true, filter: 1, mat: 'grass' },
  { key: 'tulip', name: 'Тюльпан', tex: 'tulip', ...PLANT },
  { key: 'cornflower', name: 'Василёк', tex: 'cornflower', ...PLANT },
  { key: 'daisy', name: 'Ромашка', tex: 'daisy', ...PLANT },
  { key: 'peony', name: 'Пион', tex: 'peony', ...PLANT },
  { key: 'pumpkin', name: 'Тыква', cat: 'nat', tex: { top: 'pumpkin_top', side: 'pumpkin_side', bottom: 'pumpkin_top', front: 'pumpkin_side' }, mat: 'wood' },
  { key: 'mushroom_red', name: 'Мухомор', tex: 'mushroom_red', ...PLANT, on: 'any' },
  { key: 'mushroom_brown', name: 'Боровик', tex: 'mushroom_brown', ...PLANT, on: 'any' },
  { key: 'reeds', name: 'Камыш', tex: 'reeds', ...PLANT, on: ['grass', 'dirt', 'sand', 'clay'] },
  { key: 'lily', name: 'Кувшинка', shape: 'lily', tex: 'lily', cat: 'nat', rm: 'cutout', opaque: false, solid: false, mat: 'grass', attach: 'floor', on: ['water'] },
);

// значения по умолчанию
const BL = BLOCKS.map((b, i) => {
  const d = Object.assign({ id: i, shape: 'cube', rm: 'solid', opaque: true, solid: true, filter: 0, light: 0, mat: 'stone' }, b);
  if (i === 0) { d.opaque = false; d.solid = false; }
  if (d.base && !d.tex) d.tex = b.base; // формы берут текстуру своего материала (ниже заменится на объект)
  if (d.tex && typeof d.tex === 'string') d.tex = { top: d.tex, side: d.tex, bottom: d.tex };
  if (d.texOn && typeof d.texOn === 'string') d.texOn = { top: d.texOn, side: d.texOn, bottom: d.texOn };
  return d;
});
const BID = {};
BL.forEach((b) => { BID[b.key] = b.id; });
// текстура формы — как у материала (с верхом и низом), id материала
BL.forEach((b) => {
  if (b.base) { b.baseId = BID[b.base]; if (b.tex.top === b.base) b.tex = BL[b.baseId].tex; }
  // поворачивается ли блок (направление в meta): для поворота заготовок и кнопки ↻
  b.faced = !!(b.orient || ['any', 'wall', 'side', 'hang', 'ceil', 'bed'].includes(b.attach) || b.shape === 'door' || b.shape === 'trapdoor' || b.shape === 'pane');
});
const NBLOCKS = BL.length;

// «особые» блоки — механизмы и всё, что светится: их список ведёт мир (w.mech), по нему считаются ток и свет
const IS_MECH = new Uint8Array(256);
BL.forEach((b) => { if (b.mech || b.light) IS_MECH[b.id] = 1; });
// таблицы для быстрых проверок в циклах
const T_OPAQUE = new Uint8Array(256), T_FILTER = new Uint8Array(256), T_SOLID = new Uint8Array(256), T_CUBE = new Uint8Array(256);
BL.forEach((b) => {
  T_OPAQUE[b.id] = b.opaque ? 1 : 0;
  T_FILTER[b.id] = b.filter;
  T_SOLID[b.id] = b.solid && (b.shape === 'cube') ? 1 : 0;
  T_CUBE[b.id] = b.shape === 'cube' ? 1 : 0;
});
const lightOf = (id, meta) => { const l = BL[id].light; return typeof l === 'function' ? l(meta) : l; };
// «опора»: к нему можно прикрепить рычаг, факел, провод, дверь — целый непрозрачный куб или стекло / листва
const isSupport = (id) => T_CUBE[id] === 1 && id !== 0;
// сверху ровно и твёрдо: можно поставить свечу, горшок, фонарь, ковёр (куб, стол, забор, колонна, верхний полублок…)
const topOK = (id, meta) => isSupport(id) || !!(id && (BL[id].top || (BL[id].vert && meta & UP)));
// снизу можно подвесить фонарь или люстру
const ceilOK = (id, meta) => isSupport(id) || !!(id && (BL[id].top || (BL[id].shape === 'slab' && meta & UP) || (BL[id].shape === 'stairs' && !(meta & UP))));

// поворот грани вокруг вертикали на 90° по часовой (вид сверху): +x → +z → −x → −z → +x
const ROT_F = [4, 5, 2, 3, 1, 0];
const rotFace = (f, n) => { for (let i = 0; i < ((n % 4) + 4) % 4; i++) f = ROT_F[f]; return f; };
