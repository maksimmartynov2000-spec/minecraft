// ===================== Блоки: номера, предметы, таблицы =====================
// Номера: 0–249 — блоки версий 1–5, 250–255 — пустые, 256–271 — предметы палитры (в блоки мира не попадают),
// с 272 — блоки версии 6 и новее (06-blocks6.js). В мире номер — 16 бит (упаковка SHT2 в 15-world.js).
// Предметы палитры, которые в мире живут не блоками, а сами по себе (44-ents.js): номера 256–271, только дописывать.
const OLD_N = 250, ITEM0 = 256, BLOCK6 = 272;
const ITEMS = [
  { key: 'cart', name: 'Вагонетка', cat: 'mech', item: 'cart', mat: 'metal' },
  { key: 'cat', name: 'Кошка', cat: 'pets', item: 'cat', mat: 'wool' },
  { key: 'hen', name: 'Курица', cat: 'pets', item: 'hen', mat: 'wool' },
  { key: 'sheep', name: 'Овца', cat: 'pets', item: 'sheep', mat: 'wool' },
  { key: 'man', name: 'Житель', cat: 'pets', item: 'man', mat: 'wool' },
  { key: 'woman', name: 'Жительница', cat: 'pets', item: 'woman', mat: 'wool' },
  { key: 'kid', name: 'Ребёнок', cat: 'pets', item: 'kid', mat: 'wool' },
  { key: 'boat', name: 'Лодка', cat: 'yard', item: 'boat', mat: 'wood' },
  { key: 'loco', name: 'Паровозик', cat: 'mech', item: 'loco', mat: 'metal' },
];
// цвета, свёрнутые в палитре в одну плитку: семейство → блоки по порядку WOOL
const FAMS = [
  { id: 'wool', name: 'Шерсть: 16 цветов', pre: 'wool_', cat: 'color' },
  { id: 'concrete', name: 'Бетон: 16 цветов', pre: 'concrete_', cat: 'color' },
  { id: 'carpet', name: 'Ковёр: 16 цветов', pre: 'carpet_', cat: 'color' },
];
for (const b of BLOCKS) { const f = FAMS.find((q) => b.key.startsWith(q.pre) && WOOL.some(([k]) => q.pre + k === b.key)); if (f) b.fam = f.id; }
if (BLOCKS.length < OLD_N || BLOCKS[OLD_N - 1].key !== 'rail_station') throw new Error('порядок блоков изменился');
if (ITEMS.length > BLOCK6 - ITEM0) throw new Error('предметам не хватает номеров');

// значения по умолчанию
const blockDef = (b, i) => {
  const d = Object.assign({ id: i, shape: 'cube', rm: 'solid', opaque: true, solid: true, filter: 0, light: 0, mat: 'stone' }, b);
  if (d.sw && d.sw !== 'both' && d.light) { const l = d.light, off = d.sw === 'off' ? ON : 0; d.light = (m) => ((m & ON) === off ? 0 : l); }
  if (i === 0) { d.opaque = false; d.solid = false; }
  if (d.model && !b.shape) d.shape = 'model'; // мебель и декор из коробочек (30-mesh.js, modelBoxes)
  if (d.base && !d.tex) d.tex = b.base; // формы берут текстуру своего материала (ниже заменится на объект)
  if (d.tex && typeof d.tex === 'string') d.tex = { top: d.tex, side: d.tex, bottom: d.tex };
  if (d.texOn && typeof d.texOn === 'string') d.texOn = { top: d.texOn, side: d.texOn, bottom: d.texOn };
  return d;
};
// пустые места — чтобы список был без дыр
const spareTo = (list, n) => { while (list.length < n) list.push({ id: list.length, key: '_' + list.length, name: 'Запас ' + list.length, spare: true, shape: 'none', hidden: true, opaque: false, solid: false, filter: 0, light: 0, mat: 'stone' }); };
const BL = BLOCKS.slice(0, OLD_N).map(blockDef);
spareTo(BL, ITEM0);
ITEMS.forEach((it, i) => BL.push({ id: ITEM0 + i, shape: 'none', opaque: false, solid: false, filter: 0, light: 0, ...it }));
spareTo(BL, BLOCK6);
BLOCKS.slice(OLD_N).forEach((b, i) => BL.push(blockDef(b, BLOCK6 + i)));
const NBLOCKS = BL.length;
const BID = {};
BL.forEach((b) => { BID[b.key] = b.id; });
// бывает ли такой номер в сетке мира (не предмет и не пустое место)
const T_GRID = new Uint8Array(NBLOCKS);
BL.forEach((b) => { T_GRID[b.id] = b.item || b.spare ? 0 : 1; });
// текстура формы — как у материала (с верхом и низом), id материала
BL.forEach((b) => {
  if (b.base) { b.baseId = BID[b.base]; if (b.tex.top === b.base) b.tex = BL[b.baseId].tex; }
  // поворачивается ли блок (направление в meta): для поворота заготовок и кнопки ↻
  b.faced = !!(b.orient || ['any', 'wall', 'side', 'hang', 'ceil', 'bed'].includes(b.attach) || b.shape === 'door' || b.shape === 'trapdoor' || b.shape === 'pane' || b.shape === 'rail');
});

// «особые» блоки — механизмы и всё, что светится: их список ведёт мир (w.mech), по нему считаются ток и свет
const IS_MECH = new Uint8Array(NBLOCKS);
BL.forEach((b) => { if (b.mech || b.light || b.sw || b.fx) IS_MECH[b.id] = 1; });
// таблицы для быстрых проверок в циклах
const T_OPAQUE = new Uint8Array(NBLOCKS), T_FILTER = new Uint8Array(NBLOCKS), T_SOLID = new Uint8Array(NBLOCKS), T_CUBE = new Uint8Array(NBLOCKS);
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
  return BL[id].faced || BL[id].item ? (meta & ~FMASK) | rotFace(f, n) : meta;
}
function mirMeta(id, meta) {
  const f = meta & FMASK, m = (g) => (g === 0 ? 1 : g === 1 ? 0 : g);
  if (BL[id].shape === 'sign' && f === 2) return 2 | signBits(m(signDir(meta)));
  return BL[id].faced || BL[id].item ? (meta & ~FMASK) | m(f) : meta;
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
