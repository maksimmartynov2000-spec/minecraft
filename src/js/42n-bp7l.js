// ===================== Заготовки версии 7: кварталы =====================
// Квартал собран из готовых построек (S.put) на общей земле, вместе с жителями.
// ряд построек вдоль x от x0: фасады на линии z; back — ряд напротив (фасадами к +z). Возвращает, где ряд кончился.
function bpAlong(S, ids, x0, z, back, gap) {
  let x = x0;
  for (const q of ids) { const mir = q[0] === '~', id = mir ? q.slice(1) : q, d = bpGet(id); S.put(id, x, 0, back ? z - d.size[2] + 1 : z, back ? 2 : 0, mir); x += d.size[0] + (gap || 0); }
  return x;
}
// земля прямоугольником, поверх — дороги
const bpLand = (S, x0, z0, x1, z1, key) => S.box(x0, 0, z0, x1, 0, z1, key);
// поменять землю нижнего слоя (зимой трава белая)
function bpReland(S, x0, z0, x1, z1, from, to) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const c = S.get(x, 0, z); if (c && BL[c[3]].key === from) S.set(x, 0, z, to); } }
const bpLamps = (S, list, y) => { for (const [x, z] of list) S.set(x, y || 1, z, 'streetlamp'); };

BLUEPRINTS.push(
  { id: 'q_street', sec: 'big', sink: 1, sty: false, name: 'Городская улица', note: 'Двенадцать домов и магазинов по обе стороны дороги: кафе, книжный, игрушки, пиццерия, пекарня, почта, библиотека', make: (S) => {
    bpLand(S, 0, 0, 65, 41, 'paving'); S.box(0, 0, 17, 65, 0, 23, 'road'); for (let x = 1; x < 65; x += 4) S.box(x, 0, 20, x + 1, 0, 20, 'concrete_white'); for (const x of [30, 32, 34]) S.box(x, 0, 17, x, 0, 23, 'concrete_white'); for (const x of [31, 33]) S.set(x, 0, 20, 'road');
    bpAlong(S, ['cafe', 'bookshop', 'townhouse', 'toyshop', 'pizzeria', '~townhouse'], 0, 27, false, 1); bpAlong(S, ['bakery', 'townhouse', 'flowershop', 'post', '~townhouse', 'library'], 1, 13, true, 1);
    for (const x of [3, 14, 25, 40, 51, 62]) for (const z of [16, 24]) S.set(x, 1, z, 'streetlamp'); for (const x of [8, 20, 45, 57]) for (const z of [15, 25]) { S.set(x, 0, z, 'grass'); S.tree(x, 1, z, 'oak', 3, 1.6); } for (const x of [11, 48]) { S.set(x, 1, 24, 'bench', 5); S.set(x, 1, 16, 'bench', 4); S.set(x + 2, 1, 24, 'bin'); }
    bpCar(S, 6, 1, 18, 'concrete_red', 1); bpCar(S, 42, 1, 18, 'concrete_blue', 1); bpCar(S, 20, 1, 21, 'concrete_yellow', -1, 'glow'); bpCar(S, 54, 1, 21, 'concrete_white', -1);
    for (const [x, z, k, f] of [[32, 25, 'woman', 5], [33, 25, 'kid', 5], [12, 25, 'man', 0], [27, 15, 'man', 4], [47, 15, 'woman', 4], [60, 25, 'kid', 1], [5, 15, 'cat', 4]]) S.set(x, 1, z, k, f);
  } },
  { id: 'q_port', sec: 'big', sink: 1, sty: false, name: 'Порт', note: 'Набережная с рынком и таверной, у причала — большой парусник, подъёмный кран, контейнеры и маяк', make: (S) => {
    bpLand(S, 0, 0, 71, 25, 'water'); bpLand(S, 0, 26, 71, 50, 'paving'); S.box(0, 0, 25, 71, 0, 26, 'stonebricks'); S.put('galleon', 2, 0, 3); for (let z = 0; z <= 25; z++) for (let x = 0; x <= 71; x++) if (!S.get(x, 0, z)) S.set(x, 0, z, 'water');
    for (let x = 4; x <= 46; x += 6) { S.set(x, 1, 25, 'mooring'); } S.box(24, 1, 20, 25, 1, 25, 'planks_oak'); for (let z = 20; z <= 25; z++) for (const x of [24, 25]) S.set(x, 1, z, 'planks_oak'); for (const x of [24, 25]) S.st(x, 1, 26, 'planks_oak', 4);
    // мол с маяком
    for (let z = 4; z <= 25; z++) for (let x = 59; x <= 71; x++) { const d = Math.hypot(x - 65.5, z - 9); if (d < 6.4 || (z > 9 && Math.abs(x - 65.5) < 2)) { S.set(x, 0, z, (x * 3 + z * 5) % 4 ? 'cobble' : 'stone'); if (d > 5.4 && d < 6.4 && z < 14) S.set(x, 1, z, 'slab_cobble'); } } S.put('lighthouse', 62, 0, 5); for (let z = 15; z <= 24; z += 3) S.set(64, 1, z, 'streetlamp');
    // лодки у набережной
    S.put('sailboat', 48, 0, 20); for (let z = 19; z <= 24; z++) for (let x = 48; x <= 58; x++) if (!S.get(x, 0, z)) S.set(x, 0, z, 'water'); S.set(54, 1, 16, 'boat', 5); S.set(57, 1, 14, 'boat', 5);
    // дома: рынок, таверна, кузница, склад
    bpAlong(S, ['tavern', 'market7', 'townhouse', 'smithy'], 1, 33, false, 1);
    S.box(55, 0, 34, 70, 0, 46, 'concrete_gray'); [['red', 0, 0], ['blue', 0, 1], ['orange', 1, 0], ['green', 2, 0], ['cyan', 2, 1], ['yellow', 2, 2]].forEach(([c, k, l]) => { const z = 35 + k * 4, y = 1 + l * 3; S.box(56, y, z, 62, y + 2, z + 2, 'concrete_' + c); for (const x of [57, 59, 61]) S.box(x, y, z, x, y + 1, z, 'wool_' + c); });
    // кран
    for (const [x, z] of [[65, 36], [69, 36], [65, 40], [69, 40]]) S.box(x, 1, z, x, 12, z, 'concrete_yellow'); S.box(65, 13, 36, 69, 13, 40, 'concrete_yellow'); S.box(66, 14, 37, 68, 16, 39, 'concrete_yellow'); S.box(66, 15, 37, 68, 15, 37, 'glass'); S.box(67, 17, 20, 67, 17, 44, 'concrete_yellow'); S.box(66, 14, 42, 68, 17, 44, 'concrete_gray'); for (let y = 9; y <= 16; y++) S.set(67, y, 24, 'fence_dark'); S.box(65, 6, 23, 69, 8, 25, 'concrete_red'); S.set(67, 9, 24, 'steel'); for (const y of [4, 8]) { S.ring(65, 36, 69, 40, y, 'concrete_yellow'); }
    for (const [x, z] of [[2, 29], [15, 29], [30, 29], [44, 29]]) { S.set(x, 1, z, 'streetlamp'); S.set(x + 3, 1, z, 'bench', 5); } for (const [x, y, z, k] of [[20, 1, 28, 'barrel'], [21, 1, 28, 'barrel'], [20, 2, 28, 'crate'], [35, 1, 28, 'crate'], [36, 1, 28, 'crate'], [36, 1, 29, 'fruitbox'], [38, 1, 28, 'barrel'], [50, 1, 28, 'crate'], [51, 1, 28, 'crate'], [50, 2, 28, 'crate']]) S.set(x, y, z, k);
    for (const [x, z, k, f] of [[27, 28, 'man', 5], [23, 30, 'woman', 5], [40, 30, 'man', 5], [53, 31, 'man', 0], [10, 30, 'woman', 5], [8, 29, 'kid', 5], [37, 30, 'cat', 5]]) S.set(x, 1, z, k, f);
  } },
  { id: 'q_village', sec: 'big', sink: 1, sty: false, name: 'Деревня', note: 'Избы, церковь, мельница, амбар, кузница, колодец, сад, огород и пруд — и жители, у каждого свой дом', make: (S) => {
    bpLand(S, 0, 0, 71, 52, 'grass'); S.box(0, 0, 30, 71, 0, 32, 'gravel'); S.box(35, 0, 0, 37, 0, 30, 'gravel'); S.box(31, 0, 18, 42, 0, 32, 'gravel');
    bpAlong(S, ['izba', 'folkhouse', 'chapel', 'cottage'], 2, 35, false, 4); S.put('windmill', 59, 0, 37); bpAlong(S, ['barn', 'smithy'], 1, 27, true, 2); S.put('well', 33, 0, 21); S.put('folkhouse', 44, 0, 16, 2, true); S.put('izba', 59, 0, 17, 2, true); S.put('veggies', 2, 0, 1); S.put('scarefield', 16, 0, 1); S.put('orchard', 39, 0, 0); S.put('pondpark', 55, 0, 0);
    for (let z = 0; z <= 52; z++) for (let x = 0; x <= 71; x++) if (!S.get(x, 0, z)) S.set(x, 0, z, 'grass'); // где у домов не было пола
    for (const x of [6, 18, 33, 46, 63]) for (const z of [33, 34]) if (!S.get(x, 1, z)) S.set(x, 0, z, 'gravel'); bpLamps(S, [[4, 33], [28, 33], [43, 33], [57, 33], [20, 29], [43, 29]]);
    for (const [x, z, k] of [[13, 48, 'spruce'], [28, 50, 'oak'], [42, 48, 'birch'], [56, 50, 'oak'], [2, 49, 'oak'], [70, 34, 'birch'], [30, 14, 'oak'], [32, 3, 'birch']]) S.tree(x, 1, z, k, 4, 2.2); for (let k = 0; k < 60; k++) { const x = (k * 29) % 71, z = (k * 17) % 52; if (!S.get(x, 1, z) && BL[S.get(x, 0, z)[3]].key === 'grass') bpFlower(S, x, 1, z, k); }
    for (const [x, z] of [[1, 12], [2, 12], [3, 13], [19, 28]]) S.set(x, 1, z, 'hay'); S.set(2, 2, 12, 'hay'); S.set(39, 1, 28, 'bench', 5); S.set(33, 1, 29, 'bench', 0);
    for (const [x, z, k, f] of [[36, 30, 'woman', 5], [34, 31, 'man', 5], [25, 31, 'kid', 0], [50, 31, 'man', 1], [10, 31, 'woman', 0], [62, 31, 'kid', 1], [38, 27, 'cat', 5], [15, 11, 'hen', 5], [17, 12, 'hen', 5], [20, 12, 'sheep', 5], [23, 13, 'sheep', 5], [13, 30, 'sheep', 0]]) if (!S.get(x, 1, z)) S.set(x, 1, z, k, f);
  } },
  { id: 'q_winter', sec: 'big', sink: 1, sty: false, name: 'Зимняя ярмарка', note: 'Каток, большая ёлка, пряничный домик, сани, ряды с горячим какао и гирлянды', make: (S) => {
    bpLand(S, 0, 0, 51, 50, 'snow'); S.put('gingerbread', 1, 0, 26); S.put('winterhouse', 37, 0, 28); S.put('newyear', 1, 0, 6); S.put('icerink', 28, 0, 2); S.put('sleigh', 24, 0, 26, 3); bpReland(S, 0, 0, 51, 50, 'grass', 'snow'); for (let z = 0; z <= 50; z++) for (let x = 0; x <= 51; x++) if (!S.get(x, 0, z)) S.set(x, 0, z, 'snow');
    S.box(19, 0, 0, 24, 0, 24, 'paving'); S.box(4, 0, 22, 48, 0, 25, 'paving');
    // два ряда прилавков лицом к аллее
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const x = s < 0 ? 18 : 25, z = 2 + k * 5, c = ['red', 'green', 'blue', 'orange'][(k + (s > 0 ? 2 : 0)) % 4]; for (const q of [0, 3]) for (let y = 1; y <= 2; y++) S.set(x, y, z + q, 'fence_spruce'); for (const q of [1, 2]) S.set(x, 1, z + q, 'planks_spruce'); S.set(x, 2, z + 1, ['cups', 'candles', 'fruits', 'cake'][k]); S.set(x, 2, z + 2, ['fruits', 'cake', 'cups', 'candles'][k]); for (let q = 0; q <= 3; q++) for (const p of [-1, 0, 1]) S.set(x + p * 1, 3, z + q, 'wool_' + (q % 2 ? 'white' : c)); S.set(x, 4, z + 1, 'snow_layer'); }
    for (const z of [1, 11, 21]) { for (const x of [19, 24]) { S.box(x, 1, z, x, 5, z, 'log_spruce'); } for (let x = 19; x <= 24; x++) { S.set(x, 6, z, 'log_spruce'); if (x > 19 && x < 24) S.set(x, 5, z, x % 2 ? 'lantern' : 'paper_lantern', 3); } } S.sign(21, 7, 1, 2, 'С праздником!', 5);
    for (const [x, z] of [[8, 23], [16, 23], [30, 23], [40, 23]]) S.set(x, 1, z, 'streetlamp'); for (const [x, z] of [[21, 28], [45, 21], [22, 47], [2, 23], [50, 25]]) S.tree(x, 1, z, 'spruce', 3, 1.6); S.set(18, 1, 25, 'snowman', 5); S.set(33, 1, 25, 'snowman', 5); S.set(12, 1, 24, 'bench', 5); S.set(36, 1, 24, 'bench', 5);
    for (const [x, z, k, f] of [[21, 6, 'woman', 1], [22, 9, 'man', 0], [20, 14, 'kid', 1], [23, 17, 'woman', 0], [27, 24, 'man', 5], [10, 24, 'kid', 4], [21, 23, 'cat', 5]]) S.set(x, 1, z, k, f);
  } },
  { id: 'q_funfair', sec: 'big', sink: 1, sty: false, mech: true, name: 'Луна-парк', note: 'Колесо обозрения, карусель, качели-лодка, горка, цирк и мороженое. Коснитесь аттракциона — он поедет, и можно прокатиться самому', make: (S) => {
    bpLand(S, 0, 0, 57, 47, 'grass'); S.box(26, 0, 0, 31, 0, 40, 'paving'); S.box(3, 0, 14, 54, 0, 18, 'paving'); S.put('circus', 2, 0, 20); S.put('icekiosk', 34, 0, 21); for (let z = 0; z <= 47; z++) for (let x = 0; x <= 57; x++) if (!S.get(x, 0, z)) S.set(x, 0, z, 'grass');
    // площадки: клетки аттракционов свободны
    S.disk(12, 7, 5.5, 0, 'checker'); S.set(12, 1, 7, 'carousel', 5); S.box(38, 0, 5, 54, 0, 9, 'checker'); S.set(46, 1, 7, 'swingboat', 5); S.box(35, 0, 32, 55, 0, 38, 'checker'); S.set(45, 1, 35, 'ferris', 5);
    for (const [x0, z0, x1, z1, gx] of [[6, 1, 18, 13, 12], [38, 4, 54, 10, 46], [35, 31, 55, 39, 45]]) S.fence(x0, z0, x1, z1, 1, 'fence_white', [gx, z1 === 39 ? z0 : z1, 'gate_oak', z1 === 39 ? 5 : 4]); for (const [x, z] of [[14, 14], [48, 11], [47, 30]]) { S.set(x, 1, z, 'cashdesk', z === 30 ? 5 : 4); }
    // ворота
    for (const x of [24, 33]) { S.box(x, 1, 1, x, 6, 1, 'concrete_red'); S.set(x, 3, 1, 'concrete_white'); S.set(x, 5, 1, 'concrete_white'); S.set(x, 7, 1, 'glow'); } S.box(24, 7, 1, 33, 8, 1, 'concrete_red'); for (let x = 24; x <= 33; x += 3) S.set(x, 9, 1, 'glow'); S.sign(28, 7, 0, 5, 'Луна-парк'); S.sign(29, 8, 0, 5, 'Добро пожаловать'); for (const x of [26, 31]) S.set(x, 6, 1, 'lantern', 3);
    // гирлянды над аллеей, лавки, шары
    for (const z of [8, 24, 36]) { for (const x of [25, 32]) S.box(x, 1, z, x, 5, z, 'fence_white'); for (let x = 25; x <= 32; x++) { S.set(x, 6, z, 'planks_birch'); if (x > 25 && x < 32) S.set(x, 5, z, 'paper_lantern', 3); } } for (const z of [4, 12, 20, 29]) { S.set(26, 1, z, 'bench', 0); S.set(31, 1, z, 'bench', 1); } for (const [x, z] of [[24, 14], [33, 14], [24, 18], [33, 18], [27, 40], [30, 40]]) S.set(x, 1, z, 'streetlamp'); for (const [x, z] of [[21, 14], [36, 14], [43, 24]]) S.set(x, 1, z, 'balloons');
    // шатры со сладостями
    for (const [x, z, c] of [[36, 16, 'pink'], [47, 16, 'lightblue']]) { for (const a of [0, 4]) for (const b of [0, 2]) for (let y = 1; y <= 2; y++) S.set(x + a, y, z + b + 1, 'fence_white'); for (const a of [1, 2, 3]) S.set(x + a, 1, z + 1, 'counter', 5); for (let a = 0; a <= 4; a++) for (let b = 0; b <= 2; b++) S.set(x + a, 3, z + b + 1, 'wool_' + (a % 2 ? 'white' : c)); S.set(x + 1, 2, z + 1, 'cake'); S.set(x + 2, 1, z + 2, 'woman', 5); }
    for (const [x, z] of [[3, 3], [21, 3], [35, 2], [55, 12], [2, 17], [55, 28], [34, 42], [50, 43], [22, 44]]) S.get(x, 1, z) || S.tree(x, 1, z, 'oak', 3, 1.9); for (let k = 0; k < 40; k++) { const x = (k * 23) % 57, z = (k * 13) % 47; if (!S.get(x, 1, z) && BL[S.get(x, 0, z)[3]].key === 'grass' && !(x > 5 && x < 19 && z < 14)) bpFlower(S, x, 1, z, k); }
    for (const [x, z, k, f] of [[28, 3, 'woman', 5], [29, 4, 'kid', 5], [28, 11, 'man', 5], [15, 15, 'kid', 5], [44, 15, 'man', 5], [30, 22, 'woman', 5], [27, 33, 'kid', 0], [40, 29, 'man', 4]]) S.set(x, 1, z, k, f);
  } },
  { id: 'q_airport', sec: 'big', sink: 1, sty: false, name: 'Аэропорт', note: 'Стеклянный терминал с табло и стойками, башня диспетчера, самолёт у трапа, вертолёт и взлётная полоса', make: (S) => {
    bpLand(S, 0, 0, 73, 58, 'grass'); S.box(0, 0, 0, 73, 0, 3, 'road'); S.box(0, 0, 4, 73, 0, 7, 'paving'); S.box(3, 0, 19, 73, 0, 47, 'concrete_gray'); S.box(0, 0, 49, 73, 0, 57, 'road'); for (let x = 2; x < 72; x += 6) S.box(x, 0, 53, x + 2, 0, 53, 'concrete_white'); for (const z of [50, 56]) S.box(0, 0, z, 73, 0, z, 'concrete_white'); for (let k = 0; k < 3; k++) S.box(2, 0, 51 + k * 2, 5, 0, 51 + k * 2, 'concrete_white'); for (let x = 3; x < 73; x += 7) for (const z of [48, 58]) S.set(x, 1, z, 'streetlamp'); for (let x = 1; x < 73; x += 5) S.set(x, 0, 2, 'concrete_white');
    // терминал: волна крыши
    S.box(6, 0, 8, 46, 0, 18, 'marble_tiles'); for (let x = 6; x <= 46; x++) { const h = 7 + Math.round(1.6 * Math.sin((x - 6) / 40 * Math.PI * 3)); for (const z of [8, 18]) for (let y = 1; y < h; y++) S.set(x, y, z, x % 5 === 1 ? 'concrete_white' : 'glass'); for (let z = 6; z <= 19; z++) { S.set(x, h, z, 'concrete_white'); } if (x === 6 || x === 46) for (let z = 8; z <= 18; z++) for (let y = 1; y < h; y++) S.set(x, y, z, z % 5 === 3 ? 'concrete_white' : 'glass'); }
    for (const x of [15, 17, 35, 37]) { S.door(x, 1, 8, 5); S.door(x, 1, 18, 4); } S.box(16, 1, 8, 16, 2, 8, 'concrete_white'); S.box(36, 1, 8, 36, 2, 8, 'concrete_white'); S.box(9, 8, 6, 43, 14, 6, 'concrete_blue'); bpText(S, 'АЭРОПОРТ', 41, 9, 5, 'concrete_white');
    for (const x of [10, 13, 20, 23]) { S.set(x, 1, 14, 'cashdesk', 5); S.set(x, 1, 15, 'chair', 5); } for (const x of [27, 28, 29, 31, 32, 33]) { S.set(x, 1, 12, 'bench', 5); S.set(x, 1, 13, 'bench', 4); } for (let x = 24; x <= 28; x++) S.box(x, 1, 16, x, 4, 16, 'concrete_blue'); for (let x = 24; x <= 28; x++) S.set(x, 3, 15, 'clockboard', 5); S.set(41, 1, 12, 'cafe_table'); S.set(42, 1, 12, 'cafe_chair', 1); S.set(40, 1, 12, 'cafe_chair', 0); S.box(43, 1, 15, 45, 1, 15, 'bar', 5); S.set(44, 2, 15, 'coffee_machine', 5); for (const x of [31, 33]) S.set(x, 1, 11, 'backpack', 5); S.set(8, 1, 10, 'pot_fern'); S.set(44, 1, 10, 'pot_fern');
    // башня диспетчера
    S.walls(53, 8, 57, 12, 1, 17, 'concrete_white', 'concrete_lightgray'); S.box(53, 0, 8, 57, 0, 12, 'smoothstone'); S.box(51, 18, 6, 59, 18, 14, 'concrete_white'); S.walls(51, 6, 59, 14, 19, 21, 'glass_blue', 'steel'); S.box(51, 22, 6, 59, 22, 14, 'concrete_red'); S.box(54, 23, 9, 56, 23, 11, 'steel'); S.box(55, 24, 10, 55, 27, 10, 'steel'); S.set(55, 28, 10, 'glow'); S.door(55, 1, 8, 5); for (let y = 1; y <= 18; y++) S.set(55, y, 11, 'ladder', 5); S.box(55, 1, 12, 55, 18, 12, 'concrete_white'); for (const [x, z, f] of [[53, 7, 4], [55, 7, 4], [57, 7, 4]]) { S.set(x, 19, z, 'desk', f); S.set(x, 20, z, 'laptop', f); S.set(x, 19, z + 1, 'chair', 5); } for (const y of [5, 9, 13]) S.set(55, y, 8, 'glass');
    // самолёт, вертолёт, трап, машина
    S.put('plane', 8, 0, 21); S.put('helicopter', 50, 0, 23); for (let z = 21; z <= 47; z++) for (let x = 3; x <= 73; x++) { const c = S.get(x, 0, z); if (!c || BL[c[3]].key === 'grass') S.set(x, 0, z, 'concrete_gray'); }
    bpCar(S, 30, 1, 1, 'concrete_yellow', 1, 'glow'); bpCar(S, 60, 1, 1, 'concrete_red', 1); for (const x of [12, 24, 40, 62, 70]) S.set(x, 1, 5, 'streetlamp'); for (const x of [21, 31]) S.set(x, 1, 6, 'bench', 5); for (const [x, z] of [[63, 10], [68, 13], [2, 12], [66, 17]]) S.tree(x, 1, z, 'birch', 4, 2);
    for (const [x, z, k, f] of [[17, 6, 'woman', 4], [18, 6, 'kid', 4], [36, 6, 'man', 4], [10, 15, 'woman', 5], [20, 15, 'man', 5], [30, 14, 'woman', 5], [40, 21, 'man', 5], [47, 35, 'man', 1]]) if (!S.get(x, 1, z)) S.set(x, 1, z, k, f); S.set(56, 19, 10, 'man', 5);
  } },
);
bpIndex();
