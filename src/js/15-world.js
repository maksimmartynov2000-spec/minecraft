// ===================== Мир: блоки, генерация, упаковка =====================
// Мир W × 64 × D (x, y — высота, z): обычный 96 × 96 или большой 160 × 160 (выбирается при создании).
// Ячейка i = x + W·(z + D·y). Размер открытого мира — общий для всего кода (setWorldSize).
// В каждой ячейке: id — блок, meta — состояние (05-blocks.js), light — свет: небо (старшие 4 бита) и лампы (младшие 4).
const H = 64, CS = 16, NCY = H / CS;
const WORLD_SIZES = [96, 160];
let W = 96, D = 96, NCX = W / CS, NCZ = D / CS;
function setWorldSize(n) {
  n = WORLD_SIZES.includes(n) ? n : 96;
  W = D = n; NCX = W / CS; NCZ = D / CS;
  return n;
}
const SEA = 19;          // вода острова — до y = 19 включительно
const FLAT_TOP = 19;     // трава плоского участка — y = 19
const idx = (x, y, z) => x + W * (z + D * y);
const inb = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D;

function makeWorld(type, seed, size) {
  const n = setWorldSize(size || 96);
  return {
    type, seed: seed >>> 0, size: n,
    id: new Uint16Array(W * H * D), // номера блоков бывают больше 255
    meta: new Uint8Array(W * H * D),
    light: new Uint8Array(W * H * D),
    mech: new Set(), // ячейки-механизмы (лампы, рычаги, провода, двери…)
    rides: new Set(), rideNo: new Map(), rideKey: '', rs: new Map(), // аттракционы: основания, занятые ячейки, ход (44d-rides.js)
    top: new Uint8Array(W * D).fill(255), // верх столбцов (topOf, 21-sky.js); 255 — ещё не считали
    ents: [],         // вагонетки, животные, едущие лифты (44-ents.js)
    signs: new Map(), // тексты табличек: ячейка → строка
    dyn: [],          // подвижные твёрдые коробки (вагонетка, лифт) — для ходьбы
  };
}
const getId = (w, x, y, z) => (inb(x, y, z) ? w.id[idx(x, y, z)] : 0);
const getMeta = (w, x, y, z) => (inb(x, y, z) ? w.meta[idx(x, y, z)] : 0);
// поставить блок без побочных действий (свет, механизмы — в 45-edit.js)
function rawSet(w, x, y, z, id, meta) {
  const i = idx(x, y, z);
  w.id[i] = id; w.meta[i] = meta || 0;
  if (IS_MECH[id]) w.mech.add(i); else w.mech.delete(i);
  if (BL[id].ride) w.rides.add(i); else if (w.rides.size) w.rides.delete(i);
  w.top[x + W * z] = 255; // верх столбца пересчитать (topOf)
}
function rebuildMech(w) {
  w.mech.clear(); w.rides.clear();
  for (let i = 0; i < w.id.length; i++) if (IS_MECH[w.id[i]]) { w.mech.add(i); if (BL[w.id[i]].ride) w.rides.add(i); }
}

// ---------- генерация ----------
function noise2(seed, period) {
  // гладкий шум на решётке с шагом period
  return (x, z) => {
    const fx = x / period, fz = z / period, i = Math.floor(fx), j = Math.floor(fz), u = smooth(fx - i), v = smooth(fz - j);
    const h = (a, b) => hash3(a, b, 0, seed);
    return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v);
  };
}
function fbm(seed) {
  const a = noise2(seed, 32), b = noise2(seed + 1, 16), c = noise2(seed + 2, 8), d = noise2(seed + 3, 4);
  return (x, z) => (a(x, z) * 0.5 + b(x, z) * 0.28 + c(x, z) * 0.15 + d(x, z) * 0.07);
}

function genFlat(w) {
  const B = BID;
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    rawSet(w, x, 0, z, B.bedrock);
    for (let y = 1; y < FLAT_TOP - 3; y++) rawSet(w, x, y, z, B.stone);
    for (let y = FLAT_TOP - 3; y < FLAT_TOP; y++) rawSet(w, x, y, z, B.dirt);
    rawSet(w, x, FLAT_TOP, z, B.grass);
  }
}

// Виды миров и genWorld — в 16-worlds.js
// рельеф: холмы, пляжи, вода
function genIslandLand(w) {
  const B = BID, s = w.seed, f = fbm(s), warp = noise2(s + 7, 24);
  const hmap = new Int16Array(W * D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const dx = (x - W / 2 + 0.5) / (W / 2), dz = (z - D / 2 + 0.5) / (D / 2);
    const d = Math.sqrt(dx * dx + dz * dz) + (warp(x, z) - 0.5) * 0.35;
    const isl = 1 - smooth(clamp((d - 0.6) / 0.36, 0, 1));
    const e = f(x, z);
    const hgt = Math.round(9 + isl * (12 + Math.pow(e, 1.8) * 28));
    hmap[x + z * W] = clamp(hgt, 3, H - 12);
  }
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const h = hmap[x + z * W];
    rawSet(w, x, 0, z, B.bedrock);
    const beach = h <= SEA + 1, under = h < SEA, rock = h >= 35, snowy = h >= 38;
    for (let y = 1; y <= h; y++) {
      let id = B.stone;
      if (y > h - 4 && !rock) id = beach ? B.sand : B.dirt;
      if (y === h) {
        if (under) { const q = hash3(x, 1, z, s); id = q < 0.12 ? B.clay : q < 0.3 ? B.gravel : B.sand; }
        else if (beach) id = B.sand;
        else if (snowy) id = B.snow;
        else if (rock) id = B.stone;
        else id = B.grass;
      }
      rawSet(w, x, y, z, id);
    }
    for (let y = h + 1; y <= SEA; y++) rawSet(w, x, y, z, B.water);
  }
  return hmap;
}
// жизнь: деревья, цветы, камыш, кувшинки
function genIslandLife(w, hmap) {
  const B = BID, s = w.seed, r = rng(s ^ 0x9e3779b9);
  // деревья — рощами (шум «лес»), между ними открытые поляны: там удобно строить.
  // На склонах повыше — ели, в низинах — дубы и берёзы, кое-где — рощица сакур. Цветы — пятнами (шум «луг»).
  const trees = [], forest = noise2(s + 13, 20), sak = noise2(s + 29, 26), meadow = noise2(s + 41, 9), kind = noise2(s + 53, 12);
  const free = (x, z, d) => trees.every((t) => Math.abs(t[0] - x) + Math.abs(t[1] - z) > d);
  const FLOWERS = [B.flower_red, B.flower_yellow, B.tulip, B.cornflower, B.daisy, B.peony];
  const nearWater = (x, y, z) => [0, 1, 4, 5].some((f) => getId(w, x + DIRS[f][0], y, z + DIRS[f][2]) === B.water);
  for (let z = 3; z < D - 3; z++) for (let x = 3; x < W - 3; x++) {
    const h = hmap[x + z * W], top = getId(w, x, h, z);
    const q = r();
    const shore = h >= SEA + 1 && h <= SEA + 2 && nearWater(x, SEA, z);
    if (shore && (top === B.sand || top === B.grass) && q < 0.2) { rawSet(w, x, h + 1, z, B.reeds); continue; }
    if (top !== B.grass) continue;
    const fo = forest(x, z), sk = sak(x, z) > 0.64 && h < 28;
    const fq = sk ? 0.02 : fo > 0.58 ? 0.03 : 0.0015;
    if (q < fq && h < 36 && free(x, z, sk ? 6 : 5)) {
      trees.push([x, z]);
      const t = sk ? 'sakura' : h >= 27 ? (r() < 0.8 ? 'spruce' : 'oak') : (r() < 0.35 ? 'birch' : h >= 23 && r() < 0.3 ? 'spruce' : 'oak');
      growTree(w, x, h + 1, z, t, r);
      continue;
    }
    const m = meadow(x, z);
    if (m > 0.7 && q < 0.3) { rawSet(w, x, h + 1, z, FLOWERS[Math.floor(kind(x, z) * 5.99)]); continue; }
    if (q < 0.14) rawSet(w, x, h + 1, z, B.tallgrass);
    else if (q < 0.155) rawSet(w, x, h + 1, z, FLOWERS[Math.floor(r() * FLOWERS.length)]);
    else if (q < 0.163) rawSet(w, x, h + 1, z, fo > 0.5 ? B.bush : B.bush_flower);
    else if (q < 0.166 && fo > 0.55) rawSet(w, x, h + 1, z, r() < 0.5 ? B.mushroom_red : B.mushroom_brown);
    else if (q < 0.1675 && fo < 0.4) rawSet(w, x, h + 1, z, B.pumpkin);
  }
  // кувшинки — на мелкой воде у берега
  for (let z = 2; z < D - 2; z++) for (let x = 2; x < W - 2; x++) {
    const h = hmap[x + z * W];
    if (h >= SEA - 2 && h < SEA && getId(w, x, SEA + 1, z) === 0 && r() < 0.06) rawSet(w, x, SEA + 1, z, B.lily);
  }
}
function growTree(w, x, y, z, kind, r) {
  const B = BID;
  if (kind === 'palm') { growPalm(w, x, y, z, r); return; }
  const set = (X, Y, Z, id) => { if (inb(X, Y, Z) && getId(w, X, Y, Z) === 0) rawSet(w, X, Y, Z, id); };
  if (kind === 'spruce' || kind === 'spruce_snow') {
    const LS = kind === 'spruce' ? B.leaves_spruce : B.leaves_snow;
    // ель — конусом: широкие ярусы снизу, острая макушка
    const hgt = 7 + Math.floor(r() * 4), top = y + hgt;
    for (let yy = y + 2; yy <= top; yy++) {
      const k = top - yy, rad = k === 0 ? 0 : k < 2 ? 1 : (k % 2 ? 2 : 1) + (k > 5 ? 1 : 0);
      for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
        if (Math.abs(dx) + Math.abs(dz) > rad + (rad > 1 ? 1 : 0)) continue;
        set(x + dx, yy, z + dz, LS);
      }
    }
    set(x, top + 1, z, LS);
    for (let yy = y; yy < top; yy++) if (inb(x, yy, z)) rawSet(w, x, yy, z, B.log_spruce);
    rawSet(w, x, y - 1, z, B.dirt);
    return;
  }
  if (kind === 'sakura') {
    // сакура — невысокий ствол и широкая плоская крона
    const hgt = 4 + Math.floor(r() * 2), top = y + hgt;
    for (let yy = top - 1; yy <= top + 1; yy++) {
      const rad = yy === top + 1 ? 2 : 3;
      for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
        const d = Math.hypot(dx, dz);
        if (d > rad + 0.3 || (d > rad - 0.7 && r() < 0.4)) continue;
        set(x + dx, yy, z + dz, B.leaves_sakura);
      }
    }
    for (let yy = y; yy < top; yy++) if (inb(x, yy, z)) rawSet(w, x, yy, z, B.log_sakura);
    rawSet(w, x, y - 1, z, B.dirt);
    // опавшие лепестки — розовые ковры под кроной
    for (let k = 0; k < 4; k++) {
      const X = x + Math.floor(r() * 5) - 2, Z = z + Math.floor(r() * 5) - 2;
      if (getId(w, X, y - 1, Z) === B.grass && getId(w, X, y, Z) === 0) rawSet(w, X, y, Z, B.carpet_pink);
    }
    return;
  }
  const log = kind === 'birch' ? B.log_birch : B.log_oak, lv = kind === 'birch' ? B.leaves_birch : kind === 'gold' ? B.leaves_gold : kind === 'maple' ? B.leaves_maple : kind === 'apple' ? B.leaves_apple : B.leaves_oak;
  const hgt = (kind === 'birch' ? 5 : 4) + Math.floor(r() * 3);
  const top = y + hgt;
  for (let yy = top - 3; yy <= top; yy++) {
    const rad = yy >= top - 1 ? 1 : 2;
    for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.abs(dx) === rad && Math.abs(dz) === rad && (yy === top || r() < 0.5)) continue;
      if (yy === top && rad === 1 && dx !== 0 && dz !== 0) continue;
      set(x + dx, yy, z + dz, lv);
    }
  }
  for (let yy = y; yy < top; yy++) if (inb(x, yy, z)) rawSet(w, x, yy, z, log);
  rawSet(w, x, y - 1, z, B.dirt);
}

// высота поверхности: верхний твёрдый блок в столбце (для камеры и появления игрока)
function surfaceY(w, x, z) {
  x = clamp(Math.floor(x), 0, W - 1); z = clamp(Math.floor(z), 0, D - 1);
  for (let y = H - 1; y >= 0; y--) { const id = w.id[idx(x, y, z)]; if (T_SOLID[id] || id === BID.water) return y; }
  return 0;
}

// ---------- упаковка: id и meta сериями (значение, длина серии переменной длины) ----------
function rleEncode(arr) {
  const out = [];
  let i = 0;
  while (i < arr.length) {
    const v = arr[i];
    let n = 1;
    while (i + n < arr.length && arr[i + n] === v) n++;
    out.push(v);
    let m = n;
    while (m >= 128) { out.push((m & 127) | 128); m >>>= 7; }
    out.push(m);
    i += n;
  }
  return Uint8Array.from(out);
}
function rleDecode(bytes, len) {
  const out = new Uint8Array(len);
  let p = 0, o = 0;
  while (p < bytes.length) {
    const v = bytes[p++];
    let n = 0, sh = 0, b;
    do { if (p >= bytes.length) throw new Error('обрыв данных'); b = bytes[p++]; n |= (b & 127) << sh; sh += 7; } while (b & 128 && sh < 35);
    if (o + n > len) throw new Error('лишние данные');
    out.fill(v, o, o + n); o += n;
  }
  if (o !== len) throw new Error('не хватает данных');
  return out;
}
// мир → байты: «SHT2», длины серий id (младший байт) и id (старший байт), сами серии, meta (кнопки и плиты — отпущенными).
// До версии 6 — «SHT1»: номер блока — один байт; такие миры и файлы читаются по-прежнему.
function packWorld(w) {
  const moving = (e) => e.k === 'lift' || e.k === 'bridge' || e.k === 'push';
  if (w.ents.some((e) => moving(e) && !e.packing)) { // лифт, мост, поршень в пути — на время упаковки снова блоки
    const l = w.ents.filter(moving);
    l.forEach((e) => { e.packing = true; });
    try { return withLifts(w, () => packWorld(w)); } finally { l.forEach((e) => { e.packing = false; }); }
  }
  const meta = w.meta.slice(), n = w.id.length, lo = new Uint8Array(n), hi = new Uint8Array(n);
  for (const i of w.mech) { const id = w.id[i]; if (id === BID.button || id === BID.plate || id === BID.doorbell || id === BID.codelock || id === BID.motion) meta[i] &= ~ON; }
  for (let i = 0; i < n; i++) { lo[i] = w.id[i] & 255; hi[i] = w.id[i] >> 8; }
  const a = rleEncode(lo), h = rleEncode(hi), b = rleEncode(meta);
  const out = new Uint8Array(12 + a.length + h.length + b.length), dv = new DataView(out.buffer);
  out.set([83, 72, 84, 50]);
  dv.setUint32(4, a.length, true); dv.setUint32(8, h.length, true);
  out.set(a, 12); out.set(h, 12 + a.length); out.set(b, 12 + a.length + h.length);
  return out;
}
function unpackWorld(bytes, type, seed, size) {
  if (!(bytes instanceof Uint8Array)) bytes = new Uint8Array(bytes);
  const v = bytes[3] - 48;
  if (bytes.length < 12 || bytes[0] !== 83 || bytes[1] !== 72 || bytes[2] !== 84 || !(v >= 1 && v <= 9)) throw new Error('это не мир «Шахты»');
  if (v > 2) throw new Error('мир из более новой версии — обновите приложение');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), p = v === 1 ? 8 : 12;
  const la = dv.getUint32(4, true), lh = v === 1 ? 0 : dv.getUint32(8, true);
  if (p + la + lh > bytes.length) throw new Error('обрыв данных');
  const w = makeWorld(type, seed, size), n = W * H * D;
  w.id.set(rleDecode(bytes.subarray(p, p + la), n));
  if (v > 1) { const hi = rleDecode(bytes.subarray(p + la, p + la + lh), n); for (let i = 0; i < n; i++) if (hi[i]) w.id[i] |= hi[i] << 8; }
  w.meta = rleDecode(bytes.subarray(p + la + lh), n);
  for (let i = 0; i < n; i++) if (!T_GRID[w.id[i]]) { w.id[i] = 0; w.meta[i] = 0; } // неизвестный блок (из будущей версии) — воздух
  rebuildMech(w);
  return w;
}
