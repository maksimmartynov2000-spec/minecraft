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
  { id: 'nat', name: 'Природа' },
  { id: 'build', name: 'Стройка' },
  { id: 'color', name: 'Цветные' },
  { id: 'mech', name: 'Свет и механизмы' },
];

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

// значения по умолчанию
const BL = BLOCKS.map((b, i) => {
  const d = Object.assign({ id: i, shape: 'cube', rm: 'solid', opaque: true, solid: true, filter: 0, light: 0, mat: 'stone' }, b);
  if (i === 0) { d.opaque = false; d.solid = false; }
  if (d.tex && typeof d.tex === 'string') d.tex = { top: d.tex, side: d.tex, bottom: d.tex };
  if (d.texOn && typeof d.texOn === 'string') d.texOn = { top: d.texOn, side: d.texOn, bottom: d.texOn };
  return d;
});
const BID = {};
BL.forEach((b) => { BID[b.key] = b.id; });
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

// поворот грани вокруг вертикали на 90° по часовой (вид сверху): +x → +z → −x → −z → +x
const ROT_F = [4, 5, 2, 3, 1, 0];
const rotFace = (f, n) => { for (let i = 0; i < ((n % 4) + 4) % 4; i++) f = ROT_F[f]; return f; };
