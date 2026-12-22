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

// ---------- с версии 3: кухня, гостиная, ванная, улица и сад, замок, восток, сказка, море, транспорт (только дописывать!) ----------
// model — предмет из коробочек «лицом к +z» (поворачивается к meta & FMASK): [x0, y0, z0, x1, y1, z1, плитки] в шестнадцатых;
// плитки: 'имя' — все грани, { s: бока, f: лицо, t: верх, b: низ } (null — грани нет), { x: 'имя' } — растение крестом.
// painting: full — во всю ячейку (знамя, штора), bare — без рамки по краю (круглые вещи с прозрачным фоном).
const YARD = { cat: 'yard', rm: 'cutout', opaque: false, solid: false };
const PIC = { shape: 'painting', attach: 'side', mat: 'wood', ...DECOR };
BLOCKS.push(
  // кухня и дом — кубы с лицевой стороной
  { key: 'stove', name: 'Плита', cat: 'decor', tex: { top: 'stove_top', side: 'enamel', bottom: 'enamel', front: 'stove_front' }, orient: 'h', mat: 'metal' },
  { key: 'counter', name: 'Кухонная тумба', cat: 'decor', tex: { top: 'counter_top', side: 'planks_birch', bottom: 'planks_birch', front: 'cabinet_front' }, orient: 'h', mat: 'wood' },
  { key: 'sink', name: 'Мойка', cat: 'decor', tex: { top: 'sink_top', side: 'planks_birch', bottom: 'planks_birch', front: 'cabinet_front' }, orient: 'h', mat: 'wood' },
  { key: 'fridge', name: 'Холодильник', cat: 'decor', tex: { top: 'enamel', side: 'enamel', bottom: 'enamel', front: 'fridge_front' }, orient: 'h', mat: 'metal' },
  { key: 'fireplace', name: 'Камин', cat: 'decor', tex: { top: 'bricks', side: 'bricks', bottom: 'bricks', front: 'fireplace' }, orient: 'h', light: 13, mat: 'stone' },
  { key: 'crate', name: 'Ящик', cat: 'decor', tex: 'crate', mat: 'wood' },
  { key: 'wicker', name: 'Плетёная корзина', cat: 'yard', tex: 'wicker', mat: 'wood' },
  { key: 'mushroom_cap', name: 'Шляпка гриба', cat: 'nat', tex: 'mushroom_cap', mat: 'wool' },
  { key: 'mushroom_stem', name: 'Ножка гриба', cat: 'nat', tex: 'mushroom_stem', mat: 'wool' },
  { key: 'hedge', name: 'Живая изгородь', cat: 'yard', tex: 'hedge', mat: 'grass' },
  { key: 'paving', name: 'Брусчатка', cat: 'yard', tex: 'paving', mat: 'stone' },
  { key: 'road', name: 'Асфальт', cat: 'yard', tex: 'road', mat: 'stone' },
  // на стену
  { key: 'clock', name: 'Часы', tex: 'clock', bare: true, ...PIC },
  { key: 'mirror', name: 'Зеркало', tex: 'mirror', ...PIC, mat: 'glass' },
  { key: 'painting_4', name: 'Картина: кот', tex: 'painting_4', ...PIC },
  { key: 'curtain_red', name: 'Штора', tex: 'curtain_red', full: true, ...PIC, mat: 'wool' },
  { key: 'banner_red', name: 'Знамя: красное', tex: 'banner_red', full: true, ...PIC, mat: 'wool' },
  { key: 'banner_blue', name: 'Знамя: синее', tex: 'banner_blue', full: true, ...PIC, mat: 'wool' },
  { key: 'sign_cafe', name: 'Вывеска: кафе', tex: 'sign_cafe', ...PIC, cat: 'yard' },
  { key: 'sign_bread', name: 'Вывеска: пекарня', tex: 'sign_bread', ...PIC, cat: 'yard' },
  { key: 'sign_flowers', name: 'Вывеска: цветы', tex: 'sign_flowers', ...PIC, cat: 'yard' },
  { key: 'lifebuoy', name: 'Спасательный круг', tex: 'lifebuoy', bare: true, ...PIC, cat: 'yard' },
  { key: 'anchor', name: 'Якорь', tex: 'anchor', bare: true, ...PIC, cat: 'yard', mat: 'metal' },
  { key: 'wheel', name: 'Колесо', tex: 'wheel', bare: true, ...PIC, cat: 'yard' },
  // на пол — плоские
  { key: 'tatami', name: 'Татами', shape: 'carpet', tex: 'tatami', attach: 'floor', mat: 'wool', ...DECOR },
  { key: 'rug', name: 'Ковёр с узором', shape: 'carpet', tex: 'rug', attach: 'floor', mat: 'wool', ...DECOR },
  { key: 'rail', name: 'Рельсы', shape: 'carpet', tex: 'rail', attach: 'floor', mat: 'metal', ...YARD },
  { key: 'shoji', name: 'Сёдзи', shape: 'pane', tex: 'shoji', mat: 'wood', ...DECOR, coll: true },
  // мебель
  { key: 'sofa_blue', name: 'Диван: синий', orient: 'h', coll: true, mat: 'wool', ...DECOR, model: [[0, 0, 0, 16, 4, 16, 'planks_dark'], [0, 4, 0, 16, 8, 16, 'wool_blue'], [0, 8, 0, 16, 16, 4, 'wool_blue']] },
  { key: 'sofa_gray', name: 'Диван: серый', orient: 'h', coll: true, mat: 'wool', ...DECOR, model: [[0, 0, 0, 16, 4, 16, 'planks_dark'], [0, 4, 0, 16, 8, 16, 'wool_lightgray'], [0, 8, 0, 16, 16, 4, 'wool_lightgray']] },
  { key: 'armchair', name: 'Кресло', orient: 'h', coll: true, mat: 'wool', ...DECOR, model: [[1, 0, 1, 15, 4, 15, 'planks_dark'], [1, 4, 1, 15, 8, 15, 'wool_red'], [1, 8, 1, 15, 16, 5, 'wool_red'], [1, 8, 5, 4, 12, 15, 'wool_red'], [12, 8, 5, 15, 12, 15, 'wool_red']] },
  { key: 'tv', name: 'Телевизор', orient: 'h', attach: 'floor', mat: 'metal', ...DECOR, model: [[5, 0, 5, 11, 1, 11, 'tv_frame'], [7, 1, 7, 9, 3, 9, 'tv_frame'], [0, 3, 7, 16, 13, 9, { s: 'tv_frame', f: 'tv_screen' }]] },
  { key: 'piano', name: 'Пианино', orient: 'h', coll: true, mat: 'wood', ...DECOR, model: [[0, 0, 1, 16, 16, 8, 'lacquer'], [0, 7, 8, 16, 9, 13, { s: 'lacquer', t: 'piano_keys' }], [1, 0, 10, 3, 7, 12, 'lacquer'], [13, 0, 10, 15, 7, 12, 'lacquer']] },
  { key: 'clock_tall', name: 'Напольные часы', orient: 'h', coll: true, mat: 'wood', ...DECOR, model: [[3, 0, 4, 13, 16, 12, { s: 'planks_dark', f: 'clock_tall' }]] },
  { key: 'shelf_books', name: 'Полка с книгами', attach: 'side', mat: 'wood', ...DECOR, model: [[0, 5, 0, 16, 6, 8, 'planks_dark'], [1, 6, 0, 15, 14, 6, { s: 'books', t: 'planks_oak' }]] },
  { key: 'floorlamp', name: 'Торшер', cat: 'mech', attach: 'floor', light: 14, mat: 'metal', rm: 'cutout', opaque: false, solid: false, model: [[5, 0, 5, 11, 1, 11, 'darkiron'], [7.5, 1, 7.5, 8.5, 10, 8.5, 'darkiron'], [4, 10, 4, 12, 16, 12, 'lampshade']] },
  { key: 'vase_blue', name: 'Ваза с букетом', attach: 'floor', mat: 'glass', ...DECOR, model: [[5, 0, 5, 11, 8, 11, { s: 'vase_blue', t: 'dirt' }], [{ x: 'bouquet' }, 3, 6, 3, 13, 16, 13]] },
  { key: 'vase_white', name: 'Ваза с тюльпанами', attach: 'floor', mat: 'glass', ...DECOR, model: [[5, 0, 5, 11, 10, 11, { s: 'vase_white', t: 'dirt' }], [{ x: 'tulip' }, 4, 8, 4, 12, 16, 12]] },
  { key: 'cake', name: 'Торт', attach: 'floor', mat: 'wool', ...DECOR, model: [[3, 0, 3, 13, 6, 13, { s: 'cake_side', t: 'cake_top', b: 'cake_side' }]] },
  // ванная
  { key: 'bathtub', name: 'Ванна', coll: true, mat: 'stone', ...DECOR, model: [[0, 0, 0, 16, 2, 16, 'porcelain'], [0, 2, 0, 16, 10, 2, 'porcelain'], [0, 2, 14, 16, 10, 16, 'porcelain'], [0, 2, 2, 2, 10, 14, 'porcelain'], [14, 2, 2, 16, 10, 14, 'porcelain'], [2, 2, 2, 14, 8, 14, { s: null, t: 'water', b: null }]] },
  { key: 'basin', name: 'Умывальник', orient: 'h', coll: true, mat: 'stone', ...DECOR, model: [[6, 0, 6, 10, 9, 10, 'porcelain'], [2, 9, 3, 14, 13, 15, { s: 'porcelain', t: 'sink_top' }], [7, 13, 3, 9, 16, 6, 'iron']] },
  // улица и сад
  { key: 'bench', name: 'Скамейка', orient: 'h', coll: true, mat: 'wood', ...YARD, model: [[1, 0, 4, 3, 6, 12, 'darkiron'], [13, 0, 4, 15, 6, 12, 'darkiron'], [0, 6, 4, 16, 8, 13, 'planks_oak'], [0, 8, 3, 16, 15, 5, 'planks_oak']] },
  { key: 'planter_red', name: 'Клумба: тюльпаны', coll: true, mat: 'wood', ...YARD, model: [[0, 0, 0, 16, 8, 16, { s: 'planks_spruce', t: 'dirt' }], [{ x: 'tulip' }, 1, 8, 1, 8, 15, 8], [{ x: 'tulip' }, 8, 8, 8, 15, 15, 15], [{ x: 'tulip' }, 8, 8, 1, 15, 14, 8], [{ x: 'tulip' }, 1, 8, 8, 8, 14, 15]] },
  { key: 'planter_mix', name: 'Клумба: цветы', coll: true, mat: 'stone', ...YARD, model: [[0, 0, 0, 16, 8, 16, { s: 'bricks', t: 'dirt' }], [{ x: 'daisy' }, 1, 8, 1, 8, 15, 8], [{ x: 'cornflower' }, 8, 8, 8, 15, 15, 15], [{ x: 'peony' }, 8, 8, 1, 15, 14, 8], [{ x: 'flower_yellow' }, 1, 8, 8, 8, 14, 15]] },
  { key: 'swing', name: 'Качели', attach: 'ceil', mat: 'wood', ...YARD, model: [[{ x: 'chain' }, 1, 6, 6, 3, 16, 10], [{ x: 'chain' }, 13, 6, 6, 15, 16, 10], [1, 5, 4, 15, 6.5, 12, 'planks_oak']] },
  { key: 'grill', name: 'Мангал', light: 9, coll: true, mat: 'metal', ...YARD, model: [[2, 0, 2, 4, 8, 4, 'darkiron'], [12, 0, 2, 14, 8, 4, 'darkiron'], [2, 0, 12, 4, 8, 14, 'darkiron'], [12, 0, 12, 14, 8, 14, 'darkiron'], [1, 8, 1, 15, 13, 15, { s: 'darkiron', t: 'coals' }]] },
  { key: 'umbrella_red', name: 'Зонт: красный', attach: 'floor', mat: 'wool', ...YARD, model: [[7.5, 0, 7.5, 8.5, 14, 8.5, 'iron'], [0, 14, 0, 16, 15, 16, 'awning_red'], [5, 15, 5, 11, 16, 11, 'awning_red']] },
  { key: 'umbrella_blue', name: 'Зонт: синий', attach: 'floor', mat: 'wool', ...YARD, model: [[7.5, 0, 7.5, 8.5, 14, 8.5, 'iron'], [0, 14, 0, 16, 15, 16, 'awning_blue'], [5, 15, 5, 11, 16, 11, 'awning_blue']] },
  { key: 'awning_red', name: 'Маркиза: красная', attach: 'side', mat: 'wool', ...YARD, model: [[0, 13, 0, 16, 15, 16, 'awning_red'], [0, 9, 14, 16, 13, 16, 'awning_red']] },
  { key: 'awning_blue', name: 'Маркиза: синяя', attach: 'side', mat: 'wool', ...YARD, model: [[0, 13, 0, 16, 15, 16, 'awning_blue'], [0, 9, 14, 16, 13, 16, 'awning_blue']] },
  { key: 'mailbox', name: 'Почтовый ящик', orient: 'h', attach: 'floor', mat: 'metal', ...YARD, model: [[7, 0, 7, 9, 8, 9, 'planks_dark'], [4, 8, 3, 12, 14, 13, 'mailbox']] },
  { key: 'bin', name: 'Урна', attach: 'floor', coll: true, mat: 'metal', ...YARD, model: [[4, 0, 4, 12, 12, 12, { s: 'bin', t: 'darkiron' }]] },
  { key: 'flag', name: 'Флаг', orient: 'h', attach: 'floor', mat: 'wool', ...YARD, model: [[7, 0, 7, 9, 16, 9, 'iron'], [9, 8, 7.5, 16, 15, 8.5, 'flag_cloth']] },
  // замок и сказка
  { key: 'anvil', name: 'Наковальня', orient: 'h', coll: true, mat: 'metal', ...DECOR, model: [[3, 0, 4, 13, 3, 12, 'darkiron'], [5, 3, 6, 11, 7, 10, 'darkiron'], [1, 7, 4, 15, 11, 12, 'darkiron']] },
  { key: 'cauldron', name: 'Котёл', light: 7, coll: true, mat: 'metal', ...DECOR, model: [[2, 0, 2, 4, 2, 4, 'darkiron'], [12, 0, 2, 14, 2, 4, 'darkiron'], [2, 0, 12, 4, 2, 14, 'darkiron'], [12, 0, 12, 14, 2, 14, 'darkiron'], [1, 2, 1, 15, 12, 15, { s: 'darkiron', t: 'brew' }]] },
  // восток
  { key: 'paper_lantern', name: 'Бумажный фонарик', shape: 'lantern', lt: 'paper_lantern', attach: 'hang', light: 13, mat: 'wool', ...LAMP },
  { key: 'bonsai', name: 'Бонсай', shape: 'pot', plant: 'bonsai', attach: 'floor', mat: 'stone', ...DECOR },
  { key: 'toro', name: 'Каменный фонарь', attach: 'floor', light: 12, coll: true, mat: 'stone', ...LAMP, model: [[3, 0, 3, 13, 2, 13, 'toro'], [6, 2, 6, 10, 8, 10, 'toro'], [4, 8, 4, 12, 12, 12, { s: 'toro_light', t: 'toro' }], [2, 12, 2, 14, 14, 14, 'toro'], [6, 14, 6, 10, 16, 10, 'toro']] },
);
CATS.splice(5, 0, { id: 'yard', name: 'Улица, сад и праздник' });

// ---------- с версии 5: табличка, таймер, логика, датчик ночи, лифт, ворота, фонтан… (только дописывать!) ----------
// Место в байте кончается: свободны номера 250–254. Новое состояние — через meta (есть ещё биты 64 и 128), а не новым номером.
const TECH = { cat: 'mech', rm: 'cutout', opaque: false, solid: false };
BLOCKS.push(
  // табличка: на стену или на пол (на полу сторону помнят биты UP и PW — signDir); текст хранит мир (w.signs)
  { key: 'sign', name: 'Табличка с текстом', shape: 'sign', attach: 'wall', mat: 'wood', cat: 'yard', rm: 'cutout', opaque: false, solid: false },
  // таймер: включается и выключается сам; период — биты UP и PW (TIMER_SEC)
  { key: 'timer', name: 'Таймер (мигалка)', shape: 'timer', attach: 'floor', mech: 'src', mat: 'click', ...TECH },
  // логика: вид — биты UP и PW (LOGIC_NAME); входы — сзади и с боков, выход — стрелка (сторона f ^ 1)
  { key: 'logic', name: 'Логика: и, или, не', shape: 'logic', orient: 'h', attach: 'floor', mech: 'logic', mat: 'click', ...TECH },
  { key: 'nightsensor', name: 'Датчик ночи', shape: 'sensor', attach: 'floor', mech: 'src', mat: 'click', ...TECH },
  // нота — биты 0–2 и UP (0…14: две октавы без чёрных клавиш); инструмент — от блока под ним
  { key: 'note', name: 'Нотный блок', cat: 'mech', tex: { top: 'note_top', side: 'note_side', bottom: 'note_side' }, mech: 'use', mat: 'wood' },
  { key: 'lift', name: 'Лифт', shape: 'lift', coll: true, mech: 'use', mat: 'metal', ...TECH },
  { key: 'sgate', name: 'Раздвижные ворота', shape: 'sgate', orient: 'h', coll: true, mech: 'use', mat: 'metal', ...TECH },
  { key: 'fountain', name: 'Фонтан', coll: true, sw: 'on', mat: 'stone', ...YARD, model: [[0, 0, 0, 16, 3, 16, 'marble'], [0, 3, 0, 16, 8, 2, 'marble'], [0, 3, 14, 16, 8, 16, 'marble'], [0, 3, 2, 2, 8, 14, 'marble'], [14, 3, 2, 16, 8, 14, 'marble'], [2, 3, 2, 14, 6.5, 14, { s: null, t: 'water', b: null }], [6, 3, 6, 10, 12, 10, 'marble'], [4, 12, 4, 12, 13.5, 12, { s: 'marble', t: 'water', b: 'marble' }]] },
  { key: 'firework', name: 'Фейерверк', attach: 'floor', mech: 'use', mat: 'wood', ...TECH, model: [[4, 0, 4, 12, 2, 12, 'planks_dark'], [6, 2, 6, 10, 12, 10, 'firework'], [7, 12, 7, 9, 14, 9, 'tip_on']] },
  { key: 'rail_station', name: 'Рельсы: остановка', shape: 'rail', tex: 'rail_station', orient: 'h', attach: 'floor', mech: 'use', mat: 'metal', ...YARD },
);
CATS.push({ id: 'pets', name: 'Животные' });
// рельсы сами поворачивают и поднимаются к соседям (railOf в 30-mesh.js)
Object.assign(BLOCKS.find((b) => b.key === 'rail'), { shape: 'rail', orient: 'h' });
// Мебель и свет, которые можно включать и выключать (касанием или током). sw: 'off' — обычно работает, бит ON — выключено
// (так старые миры выглядят по-прежнему); 'on' — обычно выключено; 'open' — открывается только рукой, ток не нужен.
// texOn / modelOn — вид с битом ON.
const SWITCHABLE = {
  fireplace: { sw: 'off', texOn: { top: 'bricks', side: 'bricks', bottom: 'bricks', front: 'fireplace_off' } },
  jack: { sw: 'off', texOn: { top: 'pumpkin_top', side: 'pumpkin_side', bottom: 'pumpkin_top', front: 'jack_off' } },
  stove: { sw: 'on', light: 6, texOn: { top: 'stove_top_on', side: 'enamel', bottom: 'enamel', front: 'stove_front' } },
  floorlamp: { sw: 'off', modelOn: { lampshade: 'lampshade_off' } }, toro: { sw: 'off', modelOn: { toro_light: 'toro' } },
  tv: { sw: 'off', light: 7, modelOn: { tv_screen: 'tv_off' } }, grill: { sw: 'off', modelOn: { coals: 'coals_off' } },
  chandelier: { sw: 'off' }, candles: { sw: 'off' }, streetlamp: { sw: 'off' }, lantern: { sw: 'off' }, paper_lantern: { sw: 'off' },
  wardrobe: { sw: 'open', texOn: { top: 'planks_dark', side: 'planks_dark', bottom: 'planks_dark', front: 'wardrobe_open' } },
  fridge: { sw: 'open', texOn: { top: 'enamel', side: 'enamel', bottom: 'enamel', front: 'fridge_open' } },
  chest: { sw: 'open' },
};
for (const b of BLOCKS) if (SWITCHABLE[b.key]) Object.assign(b, SWITCHABLE[b.key]);
// на что можно сесть в прогулке: высота сиденья в шестнадцатых
const SEAT = { chair: 9, armchair: 8, sofa_blue: 8, sofa_gray: 8, bench: 8, swing: 6.5 };

// Предметы палитры, которые в мире живут не блоками, а сами по себе (44-ents.js): номера с 256 — в блоки мира не попадают.
const ITEM0 = 256;
const ITEMS = [
  { key: 'cart', name: 'Вагонетка', cat: 'mech', item: 'cart', mat: 'metal' },
  { key: 'cat', name: 'Кошка', cat: 'pets', item: 'cat', mat: 'wool' },
  { key: 'hen', name: 'Курица', cat: 'pets', item: 'hen', mat: 'wool' },
  { key: 'sheep', name: 'Овца', cat: 'pets', item: 'sheep', mat: 'wool' },
];
// цвета, свёрнутые в палитре в одну плитку: семейство → блоки по порядку WOOL
const FAMS = [
  { id: 'wool', name: 'Шерсть: 16 цветов', pre: 'wool_', cat: 'color' },
  { id: 'concrete', name: 'Бетон: 16 цветов', pre: 'concrete_', cat: 'color' },
  { id: 'carpet', name: 'Ковёр: 16 цветов', pre: 'carpet_', cat: 'color' },
];
for (const b of BLOCKS) { const f = FAMS.find((q) => b.key.startsWith(q.pre) && WOOL.some(([k]) => q.pre + k === b.key)); if (f) b.fam = f.id; }
const NBLOCKS = BLOCKS.length;
if (NBLOCKS > 255) throw new Error('номера блоков не помещаются в байт');

// значения по умолчанию
const BL = BLOCKS.map((b, i) => {
  const d = Object.assign({ id: i, shape: 'cube', rm: 'solid', opaque: true, solid: true, filter: 0, light: 0, mat: 'stone' }, b);
  if (d.sw && d.light) { const l = d.light, off = d.sw === 'off' ? ON : 0; d.light = (m) => ((m & ON) === off ? 0 : l); }
  if (i === 0) { d.opaque = false; d.solid = false; }
  if (d.model && !b.shape) d.shape = 'model'; // мебель и декор из коробочек (30-mesh.js, modelBoxes)
  if (d.base && !d.tex) d.tex = b.base; // формы берут текстуру своего материала (ниже заменится на объект)
  if (d.tex && typeof d.tex === 'string') d.tex = { top: d.tex, side: d.tex, bottom: d.tex };
  if (d.texOn && typeof d.texOn === 'string') d.texOn = { top: d.texOn, side: d.texOn, bottom: d.texOn };
  return d;
});
const BID = {};
BL.forEach((b) => { BID[b.key] = b.id; });
// предметы (не блоки) — с номера 256; между ними и блоками — пустые места, чтобы список был без дыр
while (BL.length < ITEM0) BL.push({ id: BL.length, key: '_' + BL.length, name: 'Запас ' + BL.length, shape: 'none', hidden: true, opaque: false, solid: false, filter: 0, light: 0, mat: 'stone' });
ITEMS.forEach((it, i) => { const id = ITEM0 + i; BL.push({ id, shape: 'none', opaque: false, solid: false, filter: 0, light: 0, ...it }); BID[it.key] = id; });
// текстура формы — как у материала (с верхом и низом), id материала
BL.forEach((b) => {
  if (b.base) { b.baseId = BID[b.base]; if (b.tex.top === b.base) b.tex = BL[b.baseId].tex; }
  // поворачивается ли блок (направление в meta): для поворота заготовок и кнопки ↻
  b.faced = !!(b.orient || ['any', 'wall', 'side', 'hang', 'ceil', 'bed'].includes(b.attach) || b.shape === 'door' || b.shape === 'trapdoor' || b.shape === 'pane' || b.shape === 'rail');
});

// «особые» блоки — механизмы и всё, что светится: их список ведёт мир (w.mech), по нему считаются ток и свет
const IS_MECH = new Uint8Array(256);
BL.forEach((b) => { if (b.mech || b.light || b.sw) IS_MECH[b.id] = 1; });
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
// повернуть состояние блока на n четвертей (вместе с заготовкой) и отразить слева направо (0 ↔ 1)
const signDir = (meta) => [4, 1, 5, 0][(meta & UP ? 1 : 0) + (meta & PW ? 2 : 0)];
const signBits = (f) => { const k = [4, 1, 5, 0].indexOf(f); return (k & 1 ? UP : 0) | (k & 2 ? PW : 0); };
function rotMeta(id, meta, n) {
  const f = meta & FMASK;
  if (BL[id].shape === 'sign' && f === 2) return 2 | signBits(rotFace(signDir(meta), n));
  return BL[id].faced ? (meta & ~FMASK) | rotFace(f, n) : meta;
}
function mirMeta(id, meta) {
  const f = meta & FMASK, m = (g) => (g === 0 ? 1 : g === 1 ? 0 : g);
  if (BL[id].shape === 'sign' && f === 2) return 2 | signBits(m(signDir(meta)));
  return BL[id].faced ? (meta & ~FMASK) | m(f) : meta;
}
// виды логического блока и таймера: два бита meta — UP и PW
const bits2 = (meta) => (meta & UP ? 1 : 0) + (meta & PW ? 2 : 0);
const setBits2 = (meta, k) => (meta & ~(UP | PW)) | (k & 1 ? UP : 0) | (k & 2 ? PW : 0);
const TIMER_SEC = [1, 2, 4, 0.5];
const LOGIC_NAME = ['И', 'ИЛИ', 'НЕ'];
const topOK = (id, meta) => isSupport(id) || !!(id && (BL[id].top || (BL[id].vert && meta & UP)));
// снизу можно подвесить фонарь или люстру
const ceilOK = (id, meta) => isSupport(id) || !!(id && (BL[id].top || (BL[id].shape === 'slab' && meta & UP) || (BL[id].shape === 'stairs' && !(meta & UP))));

// поворот грани вокруг вертикали на 90° по часовой (вид сверху): +x → +z → −x → −z → +x
const ROT_F = [4, 5, 2, 3, 1, 0];
const rotFace = (f, n) => { for (let i = 0; i < ((n % 4) + 4) % 4; i++) f = ROT_F[f]; return f; };
