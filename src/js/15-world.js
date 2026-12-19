// ===================== Мир: блоки, генерация, упаковка =====================
// Мир 96 × 64 × 96 (x, y — высота, z). Ячейка i = x + W·(z + D·y).
// В каждой ячейке: id — блок, meta — состояние (05-blocks.js), light — свет: небо (старшие 4 бита) и лампы (младшие 4).
const W = 96, H = 64, D = 96, CS = 16;
const NCX = W / CS, NCY = H / CS, NCZ = D / CS;
const SEA = 19;          // вода острова — до y = 19 включительно
const FLAT_TOP = 19;     // трава плоского участка — y = 19
const idx = (x, y, z) => x + W * (z + D * y);
const inb = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D;

function makeWorld(type, seed) {
  return {
    type, seed: seed >>> 0,
    id: new Uint8Array(W * H * D),
    meta: new Uint8Array(W * H * D),
    light: new Uint8Array(W * H * D),
    mech: new Set(), // ячейки-механизмы (лампы, рычаги, провода, двери…)
  };
}
const getId = (w, x, y, z) => (inb(x, y, z) ? w.id[idx(x, y, z)] : 0);
const getMeta = (w, x, y, z) => (inb(x, y, z) ? w.meta[idx(x, y, z)] : 0);
// поставить блок без побочных действий (свет, механизмы — в 45-edit.js)
function rawSet(w, x, y, z, id, meta) {
  const i = idx(x, y, z);
  w.id[i] = id; w.meta[i] = meta || 0;
  if (IS_MECH[id]) w.mech.add(i); else w.mech.delete(i);
}
function rebuildMech(w) {
  w.mech.clear();
  for (let i = 0; i < w.id.length; i++) if (IS_MECH[w.id[i]]) w.mech.add(i);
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

function genIsland(w) {
  const B = BID, s = w.seed, f = fbm(s), warp = noise2(s + 7, 24), r = rng(s ^ 0x9e3779b9);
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
  // деревья, трава и цветы
  // деревья — рощами (шум «лес»), между ними открытые поляны: там удобно строить
  const trees = [], forest = noise2(s + 13, 20);
  const free = (x, z) => trees.every((t) => Math.abs(t[0] - x) + Math.abs(t[1] - z) > 5);
  for (let z = 3; z < D - 3; z++) for (let x = 3; x < W - 3; x++) {
    const h = hmap[x + z * W];
    if (getId(w, x, h, z) !== B.grass) continue;
    const q = r();
    const fq = forest(x, z) > 0.58 ? 0.03 : 0.0015;
    if (q < fq && h < 33 && free(x, z)) { trees.push([x, z]); growTree(w, x, h + 1, z, r() < 0.35 ? 'birch' : 'oak', r); }
    else if (q < 0.15) rawSet(w, x, h + 1, z, B.tallgrass);
    else if (q < 0.165) rawSet(w, x, h + 1, z, r() < 0.5 ? B.flower_red : B.flower_yellow);
  }
}
function growTree(w, x, y, z, kind, r) {
  const B = BID, log = kind === 'birch' ? B.log_birch : B.log_oak, lv = kind === 'birch' ? B.leaves_birch : B.leaves_oak;
  const hgt = (kind === 'birch' ? 5 : 4) + Math.floor(r() * 3);
  const top = y + hgt;
  for (let yy = top - 3; yy <= top; yy++) {
    const rad = yy >= top - 1 ? 1 : 2;
    for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.abs(dx) === rad && Math.abs(dz) === rad && (yy === top || r() < 0.5)) continue;
      if (yy === top && rad === 1 && dx !== 0 && dz !== 0) continue;
      const X = x + dx, Z = z + dz;
      if (inb(X, yy, Z) && getId(w, X, yy, Z) === 0) rawSet(w, X, yy, Z, lv);
    }
  }
  for (let yy = y; yy < top; yy++) if (inb(x, yy, z)) rawSet(w, x, yy, z, log);
  rawSet(w, x, y - 1, z, B.dirt);
}

function genWorld(type, seed) {
  const w = makeWorld(type, seed);
  if (type === 'flat') genFlat(w); else genIsland(w);
  return w;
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
// мир → байты: «SHT1», длина id, id, meta (кнопки и плиты сохраняются отпущенными)
function packWorld(w) {
  const meta = w.meta.slice();
  for (const i of w.mech) { const id = w.id[i]; if (id === BID.button || id === BID.plate) meta[i] &= ~ON; }
  const a = rleEncode(w.id), b = rleEncode(meta);
  const out = new Uint8Array(8 + a.length + b.length);
  out.set([83, 72, 84, 49]);
  new DataView(out.buffer).setUint32(4, a.length, true);
  out.set(a, 8); out.set(b, 8 + a.length);
  return out;
}
function unpackWorld(bytes, type, seed) {
  if (!(bytes instanceof Uint8Array)) bytes = new Uint8Array(bytes);
  if (bytes.length < 8 || bytes[0] !== 83 || bytes[1] !== 72 || bytes[2] !== 84 || bytes[3] !== 49) throw new Error('это не мир «Шахты»');
  const la = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true);
  if (8 + la > bytes.length) throw new Error('обрыв данных');
  const w = makeWorld(type, seed);
  w.id = rleDecode(bytes.subarray(8, 8 + la), W * H * D);
  w.meta = rleDecode(bytes.subarray(8 + la), W * H * D);
  for (let i = 0; i < w.id.length; i++) if (w.id[i] >= NBLOCKS) { w.id[i] = 0; w.meta[i] = 0; } // неизвестный блок (из будущей версии) — воздух
  rebuildMech(w);
  return w;
}
