// ===================== Заготовки версии 5: всё, что ездит, мигает, звучит и бьёт фонтаном =====================
BLUEPRINTS.push(
  { id: 'railway', sec: 'mech', name: 'Железная дорога', note: 'Кольцо рельсов с остановкой. Вагонетка — в палитре, раздел «Механизмы»', make: (S) => {
    S.box(0, 0, 0, 12, 0, 8, 'grass');
    S.ring(1, 1, 11, 7, 0, 'gravel');
    S.ring(1, 1, 11, 7, 1, 'rail');
    S.set(6, 1, 1, 'rail_station', 0);
    for (let x = 4; x <= 8; x++) S.sl(x, 1, 0, 'smoothstone');
    S.sign(3, 1, 0, 2, 'Станция', 5);
    S.set(9, 1, 0, 'streetlamp');
    S.tree(6, 1, 4, 'oak', 4, 2);
    S.set(3, 1, 3, 'tulip'); S.set(9, 1, 5, 'daisy'); S.set(3, 1, 5, 'cornflower'); S.set(9, 1, 3, 'peony');
  } },
  { id: 'coaster', sec: 'mech', name: 'Горка для вагонетки', note: 'Подъём, вершина и спуск: вагонетка катается туда и обратно', make: (S) => {
    const h = (x) => (x < 4 ? 0 : x < 8 ? x - 3 : x === 8 ? 4 : x < 13 ? 12 - x : 0);
    for (let x = 0; x <= 16; x++) {
      const y = h(x > 8 ? 16 - x : x);
      for (let k = 0; k <= y; k++) S.set(x, k, 1, k === y || x % 4 === 0 ? 'planks_spruce' : 'fence_spruce');
      S.set(x, y + 1, 1, 'rail', 0);
    }
    for (const x of [0, 16]) { S.set(x, 0, 0, 'planks_spruce'); S.set(x, 1, 0, 'lantern', 2); }
  } },
  { id: 'liftshaft', sec: 'mech', name: 'Башня с лифтом', note: 'Кнопка вызывает лифт на свой этаж, касание площадки — едем дальше', make: (S) => {
    S.box(0, 0, 0, 3, 0, 5, 'smoothstone');
    for (let y = 1; y <= 13; y++) {
      S.ring(0, 2, 3, 5, y, y % 5 === 0 ? 'stonebricks' : 'glass');
      for (const [x, z] of [[0, 2], [3, 2], [0, 5], [3, 5]]) S.set(x, y, z, 'stonebricks');
    }
    for (const f of [0, 5, 10]) {
      for (const x of [1, 2]) { S.del(x, f + 1, 2); S.del(x, f + 2, 2); S.set(x, f + 3, 2, 'stonebricks'); }
      if (f) {
        S.box(0, f, 0, 3, f, 1, 'smoothstone');
        for (let x = 0; x <= 3; x++) S.set(x, f + 1, 0, 'fence_oak');
      }
      S.set(0, f + 2, 1, 'button', 5);
    }
    S.box(0, 14, 2, 3, 14, 5, 'planks_dark');
    for (const x of [1, 2]) for (const z of [3, 4]) S.set(x, 1, z, 'lift');
    S.set(3, 2, 1, 'torch', 5); S.set(3, 7, 1, 'torch', 5); S.set(3, 12, 1, 'torch', 5);
  } },
  { id: 'slidegate', sec: 'mech', name: 'Раздвижные ворота', note: 'Рычаг у стены сдвигает створки в стороны, можно и рукой', make: (S) => {
    S.box(0, 0, 0, 8, 0, 0, 'stonebricks');
    for (let x = 0; x <= 8; x++) for (let y = 1; y <= 4; y++) if (x < 3 || x > 5 || y > 3) S.set(x, y, 0, 'stonebricks');
    for (let x = 3; x <= 5; x++) for (let y = 1; y <= 3; y++) S.set(x, y, 0, 'sgate', 5);
    for (const x of [0, 2, 4, 6, 8]) S.set(x, 5, 0, 'stonebricks');
    S.set(2, 2, -1, 'lever', 5);
    S.set(1, 3, -1, 'torch', 5); S.set(7, 3, -1, 'torch', 5);
  } },
  { id: 'fountains', sec: 'town', name: 'Танцующие фонтаны', note: 'Рычаг посередине включает все четыре фонтана', make: (S) => {
    S.disk(4, 4, 4.4, 0, 'paving');
    S.set(4, 1, 4, 'lever', 2);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { S.set(4 + dx, 1, 4 + dz, 'wire'); S.set(4 + dx * 2, 1, 4 + dz * 2, 'fountain'); }
    for (const [x, z] of [[2, 2], [6, 2], [2, 6], [6, 6]]) S.set(x, 1, z, 'planter_mix');
    S.set(4, 1, 0, 'bench', 4); S.set(4, 1, 8, 'bench', 5);
  } },
  { id: 'nightlamps', sec: 'sets', name: 'Умные фонари', note: 'Датчик наверху сам зажигает лампу, когда темнеет', make: (S) => {
    for (const x of [0, 3, 6]) {
      S.set(x, 0, 0, 'stonebricks'); S.set(x, 1, 0, 'wall_cobble'); S.set(x, 2, 0, 'wall_cobble');
      S.set(x, 3, 0, 'lamp'); S.set(x, 4, 0, 'nightsensor');
    }
    for (const x of [1, 2, 4, 5]) S.set(x, 0, 0, 'paving');
  } },
  { id: 'salute', sec: 'sets', name: 'Салют по кнопке', note: 'Одна кнопка запускает пять фейерверков', make: (S) => {
    S.box(0, 0, 0, 7, 0, 2, 'smoothstone');
    S.set(0, 1, 1, 'button', 2);
    for (let x = 1; x <= 7; x++) S.set(x, 1, 1, 'wire');
    for (const x of [2, 4, 6]) S.set(x, 1, 0, 'firework');
    for (const x of [3, 5]) S.set(x, 1, 2, 'firework');
  } },
  { id: 'blinkpath', sec: 'sets', name: 'Мигающая дорожка', note: 'Таймер и «НЕ»: лампы загораются то слева, то справа', make: (S) => {
    S.box(0, 0, 0, 6, 0, 2, 'planks_dark');
    S.set(3, 1, 1, 'timer');
    for (let x = 0; x <= 2; x++) S.set(x, 1, 1, 'wire');
    S.set(4, 1, 1, 'logic', setBits2(1, 2)); // вход — от таймера, выход — направо
    for (let x = 5; x <= 6; x++) S.set(x, 1, 1, 'wire');
    for (const z of [0, 2]) { S.set(0, 1, z, 'lamp'); S.set(2, 1, z, 'lamp'); S.set(5, 1, z, 'lamp'); S.set(6, 1, z, 'lamp'); }
  } },
  { id: 'musicpath', sec: 'mech', name: 'Музыкальная дорожка', note: 'Идите по плитам — сыграет песенка про звёздочку', make: (S) => {
    [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0].forEach((n, i) => {
      S.set(i * 2, 0, 1, 'note', n); S.set(i * 2, 1, 1, 'plate');
      S.set(i * 2 + 1, 0, 1, 'planks_birch');
      for (const z of [0, 2]) { S.set(i * 2, 0, z, 'grass'); S.set(i * 2 + 1, 0, z, 'grass'); if (i % 2 === (z ? 1 : 0)) S.set(i * 2, 1, z, FLW[(i + z) % FLW.length]); }
    });
  } },
);
bpIndex();
