// ===================== Виды миров: остров, участок, зима, пустыня, горы, острова в лагуне, пещеры =====================
// Каждый мир строится в два шага: land(w) — рельеф (возвращает карту высот), life(w, карта) — растения и всё живое.
// Всё — по зерну мира: одно зерно — один и тот же мир. edge — что за краем мира: 'sea' — океан, 'sand' — пески.
const HF4 = [0, 1, 4, 5];
const edgeK = (x, z, r) => clamp(Math.min(x, z, W - 1 - x, D - 1 - z) / r, 0, 1); // 0 у края мира, 1 — дальше r клеток от него
const hAt = (hm, x, z) => hm[clamp(x, 0, W - 1) + W * clamp(z, 0, D - 1)];
// столбец: основание, камень, 3 слоя «под», верх, вода до уровня моря
function colFill(w, x, z, h, top, under, deep) {
  rawSet(w, x, 0, z, BID.bedrock);
  for (let y = 1; y <= h; y++) rawSet(w, x, y, z, y === h ? top : y > h - 4 ? under : deep || BID.stone);
  for (let y = h + 1; y <= SEA; y++) rawSet(w, x, y, z, BID.water);
}
// самое ровное место для озера радиуса r: [x, z]
function flatSpot(hm, r, rad, seed, ok) {
  let best = null;
  for (let n = 0; n < 140; n++) {
    const x = Math.floor(rad + 3 + r() * (W - 2 * rad - 6)), z = Math.floor(rad + 3 + r() * (D - 2 * rad - 6));
    if (ok && !ok(x, z)) continue;
    let lo = 99, hi = 0;
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, h = hAt(hm, Math.round(x + Math.cos(a) * rad), Math.round(z + Math.sin(a) * rad)); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (lo < SEA + 2) continue;
    if (!best || hi - lo < best[2]) best = [x, z, hi - lo];
  }
  return best;
}
// озеро: вода на уровне самого низкого берега — не выльется. ice — подо льдом
function dig(w, hm, cx, cz, rad, bed, ice) {
  const wob = noise2(w.seed + cx * 7 + cz, 6), R0 = rad + 2;
  let lv = 99;
  const inside = (x, z) => Math.hypot(x - cx, z - cz) < rad * (0.8 + wob(x, z) * 0.4);
  const cells = [];
  for (let z = cz - R0; z <= cz + R0; z++) for (let x = cx - R0; x <= cx + R0; x++) {
    if (x < 1 || z < 1 || x > W - 2 || z > D - 2) continue;
    if (inside(x, z)) cells.push([x, z]);
    if (inside(x, z) || HF4.some((f) => inside(x + DIRS[f][0], z + DIRS[f][2]))) lv = Math.min(lv, hAt(hm, x, z));
  }
  for (const [x, z] of cells) {
    const h = hAt(hm, x, z), deep = 1 + Math.round(clamp((rad - Math.hypot(x - cx, z - cz)) / 2, 0, 2.4));
    for (let y = lv + 1; y <= h; y++) rawSet(w, x, y, z, 0);
    for (let y = lv - deep + 1; y <= lv; y++) rawSet(w, x, y, z, y === lv && ice ? BID.ice : BID.water);
    rawSet(w, x, lv - deep, z, bed); hm[x + W * z] = lv - deep;
  }
  return lv;
}
const plantAt = (w, x, y, z, id) => { if (y < H - 1 && getId(w, x, y, z) === 0) rawSet(w, x, y, z, id); };

// ---------- зимний остров ----------
function genWinterLand(w) {
  const hm = genIslandLand(w), B = BID, s = w.seed, n = noise2(s + 71, 9), r = rng(s ^ 0x77aa);
  const spot = flatSpot(hm, r, 7, s, (x, z) => Math.hypot(x - W / 2, z - D / 2) < W * 0.32);
  if (spot) w.lake = [spot[0], spot[1], dig(w, hm, spot[0], spot[1], 7, B.gravel, true)];
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const h = hm[x + W * z], id = getId(w, x, h, z);
    if (id === B.grass) rawSet(w, x, h, z, B.grass_snow);
    else if (id === B.sand && h > SEA && n(x, z) > 0.4) rawSet(w, x, h, z, B.snow);
    // у берега море замёрзло
    if (h < SEA && getId(w, x, SEA, z) === B.water) {
      let near = 9; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; for (const q of [1, 2, 3, 4]) if (hAt(hm, Math.round(x + Math.cos(a) * q), Math.round(z + Math.sin(a) * q)) >= SEA) near = Math.min(near, q); }
      if (near + (n(x, z) - 0.5) * 5 < 3.1 || (n(x, z) > 0.8 && near < 9)) rawSet(w, x, SEA, z, B.ice);
    }
  }
  return hm;
}
function genWinterLife(w, hm) {
  const B = BID, s = w.seed, r = rng(s ^ 0x9e3779b9), forest = noise2(s + 13, 18), trees = [];
  const free = (x, z, d) => trees.every((t) => Math.abs(t[0] - x) + Math.abs(t[1] - z) > d);
  for (let z = 3; z < D - 3; z++) for (let x = 3; x < W - 3; x++) {
    const h = hm[x + W * z], top = getId(w, x, h, z), q = r();
    if (top !== B.grass_snow || getId(w, x, h + 1, z)) { if (top === B.snow && h > SEA && h < 36 && q < 0.05) plantAt(w, x, h + 1, z, B.snow_layer); continue; }
    const fo = forest(x, z);
    if (q < (fo > 0.5 ? 0.045 : 0.007) && h < 37 && free(x, z, 4)) { trees.push([x, z]); growTree(w, x, h + 1, z, r() < 0.8 ? 'spruce_snow' : 'spruce', r); continue; }
    if (q < 0.05) plantAt(w, x, h + 1, z, B.snow_layer);
    else if (q < 0.056) plantAt(w, x, h + 1, z, B.snowdrop);
    else if (q < 0.06 && fo > 0.5) plantAt(w, x, h + 1, z, B.pebbles);
  }
}

// ---------- пустыня с оазисом ----------
function genDesertLand(w) {
  const B = BID, s = w.seed, hm = new Int16Array(W * D), n = noise2(s, 26), n2 = noise2(s + 3, 9), rock = noise2(s + 17, 18), r = rng(s ^ 0x51);
  const ox = Math.round(W * (0.42 + r() * 0.16)), oz = Math.round(D * (0.42 + r() * 0.16)), OR = W > 100 ? 13 : 10;
  w.oasis = [ox, oz, OR];
  const wob = noise2(s + 5, 7);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const e = smooth(edgeK(x, z, 14)), d = Math.hypot(x - ox, z - oz) + (wob(x, z) - 0.5) * 5;
    const ridge = 1 - Math.abs(2 * n(x + n2(x, z) * 6, z * 0.72) - 1); // дюны — гребнями
    let h = SEA + e * (Math.pow(ridge, 2.2) * 9 + n2(x, z) * 1.6);
    const rk = rock(x, z), mesa = rk > 0.74 && d > OR + 12 ? Math.min(9, Math.floor((rk - 0.74) * 90)) : 0;
    if (mesa) h = Math.max(h, SEA + 2 + e * mesa * 1.4);
    h = lerp(SEA, h, smooth(clamp((d - OR - 4) / 9, 0, 1)));
    h = Math.round(h); hm[x + W * z] = h;
    const redd = mesa > 1 && e > 0.6;
    colFill(w, x, z, h, redd ? (h & 1 ? B.sandstone_red : B.sand_red) : B.sand, redd ? B.sandstone_red : h - 1 > SEA + 4 ? B.sand : B.sandstone, B.sandstone);
    if (d < OR + 2.5) rawSet(w, x, h, z, B.grass);
    // вода оазиса — вровень с берегом
    if (d < OR * 0.55) { const deep = d < OR * 0.3 ? 3 : d < OR * 0.45 ? 2 : 1; for (let y = h - deep + 1; y <= h; y++) rawSet(w, x, y, z, B.water); rawSet(w, x, h - deep, z, B.sand); hm[x + W * z] = h - deep; }
  }
  return hm;
}
function genDesertLife(w, hm) {
  const B = BID, r = rng(w.seed ^ 0x9e3779b9), [ox, oz, OR] = w.oasis, trees = [];
  const free = (x, z, d) => trees.every((t) => Math.abs(t[0] - x) + Math.abs(t[1] - z) > d);
  for (let z = 2; z < D - 2; z++) for (let x = 2; x < W - 2; x++) {
    const h = hm[x + W * z], top = getId(w, x, h, z), q = r(), d = Math.hypot(x - ox, z - oz);
    if (top === B.grass) {
      const shore = HF4.some((f) => getId(w, x + DIRS[f][0], h, z + DIRS[f][2]) === B.water);
      if (shore && q < 0.35) { plantAt(w, x, h + 1, z, B.reeds); continue; }
      if (q < 0.14 && free(x, z, 4) && !shore) { trees.push([x, z]); growTree(w, x, h + 1, z, 'palm', r); continue; }
      if (q < 0.4) plantAt(w, x, h + 1, z, [B.tallgrass, B.fern_plant, B.flower_yellow, B.bush][Math.floor(r() * 4)]);
    } else if (top === B.sand || top === B.sand_red) {
      if (d < OR + 8) { if (q < 0.02 && free(x, z, 5)) { trees.push([x, z]); growTree(w, x, h + 1, z, 'palm', r); } continue; }
      if (q < 0.004) { const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) plantAt(w, x, h + 1 + k, z, B.cactus); if (n < 3 && r() < 0.6) plantAt(w, x, h + 1 + n, z, B.cactus_flower); } else if (q < 0.0055) plantAt(w, x, h + 1, z, B.cactus_flower);
      else if (q < 0.013) plantAt(w, x, h + 1, z, B.deadbush);
      else if (q < 0.0145) plantAt(w, x, h + 1, z, B.pebbles);
    }
  }
}

// ---------- горы с водопадом ----------
function genMountLand(w) {
  const B = BID, s = w.seed, f = fbm(s), warp = noise2(s + 7, 24), r = rng(s ^ 0x33c1), hm = new Int16Array(W * D), k0 = W / 96;
  const dir = r() * 6.283, C = Math.cos(dir), S = Math.sin(dir), cx = W / 2, cz = D / 2;
  // главная вершина — в стороне от середины, водопад смотрит в середину долины
  const P0 = [cx - C * W * 0.2, cz - S * D * 0.2], LP = [cx - C * W * 0.07, cz - S * D * 0.07], LV = [LP[0] + C * 14, LP[1] + S * 14];
  const P1 = [P0[0] + S * W * 0.2, P0[1] - C * D * 0.2], P2 = [P0[0] - S * W * 0.19, P0[1] + C * D * 0.19];
  const Lh = 37, Lv = SEA + 3, RU = 5.4, RD = 8;
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const dx = (x - cx + 0.5) / cx, dz = (z - cz + 0.5) / cz, dd = Math.sqrt(dx * dx + dz * dz) + (warp(x, z) - 0.5) * 0.3, isl = 1 - smooth(clamp((dd - 0.68) / 0.3, 0, 1));
    const e = f(x, z), pk = (p, hh, rad) => { const d = Math.hypot(x - p[0], z - p[1]) / (rad * k0); return hh * Math.pow(clamp(1 - d, 0, 1), 1.15) * (0.72 + e * 0.56); };
    let h = 9 + isl * (12 + e * 7 + Math.max(pk(P0, 33, 34), pk(P1, 25, 25), pk(P2, 24, 26)));
    const u = Math.hypot(x - LP[0], z - LP[1]), v = Math.hypot(x - LV[0], z - LV[1]);
    h = lerp(Lh + 0.4, h, smooth(clamp((u - RU - 1) / 5, 0, 1))); // уступ с озером
    if (u > RU + 1.4 || v < RD) h = lerp(Lv, h, smooth(clamp((v - RD - 1.5) / 7, 0, 1)));   // чаша под обрывом
    h = clamp(Math.round(h), 3, H - 10); hm[x + W * z] = h;
    const cl = HF4.length && h > 33, beach = h <= SEA + 1;
    colFill(w, x, z, h, h < SEA ? (hash3(x, 1, z, s) < 0.3 ? B.gravel : B.sand) : beach ? B.sand : h >= 42 ? B.snow : cl ? (hash3(x, 2, z, s) < 0.25 ? B.gravel : B.stone) : B.grass, beach ? B.sand : cl ? B.stone : B.dirt, hash3(x >> 2, 5, z >> 2, s) < 0.16 ? B.granite : B.stone);
  }
  // голые скалы на обрывах
  for (let z = 1; z < D - 1; z++) for (let x = 1; x < W - 1; x++) { const h = hm[x + W * z]; if (h > SEA + 2 && HF4.some((g) => h - hAt(hm, x + DIRS[g][0], z + DIRS[g][2]) > 2)) for (let y = h; y > h - 4; y--) rawSet(w, x, y, z, h >= 42 && y === h ? B.snow : y & 1 ? B.stone : B.mossy_cobble); }
  const RX = (p) => [Math.round(p[0]), Math.round(p[1])];
  const [ux, uz] = RX(LP), [vx, vz] = RX(LV);
  // верхнее озеро: чаша из камня, вода на уровне Lh
  for (let z = uz - 8; z <= uz + 8; z++) for (let x = ux - 8; x <= ux + 8; x++) {
    const d = Math.hypot(x - LP[0], z - LP[1]); if (d > RU + 1.2 || !inb(x, 1, z)) continue;
    const h = hm[x + W * z]; if (Math.hypot(x - LV[0], z - LV[1]) < RD) continue;
    for (let y = Lh + 1; y <= h; y++) rawSet(w, x, y, z, 0);
    for (let y = Math.min(h, Lh); y <= Lh; y++) rawSet(w, x, y, z, B.stone);
    if (d < RU) { const deep = d < 3 ? 3 : 2; for (let y = Lh - deep + 1; y <= Lh; y++) rawSet(w, x, y, z, B.water); rawSet(w, x, Lh - deep, z, B.gravel); hm[x + W * z] = Lh - deep; } else { rawSet(w, x, Lh, z, B.stone); hm[x + W * z] = Lh; }
  }
  dig(w, hm, vx, vz, 6, B.sand, false);
  // водопад: полоса в три клетки от озера до нижней чаши — вода столбами
  const fall = [];
  for (let t = RU - 1; t < 16; t += 0.35) for (const q of [-1.2, -0.4, 0.4, 1.2]) {
    const x = Math.round(LP[0] + C * t - S * q), z = Math.round(LP[1] + S * t + C * q), k = x + W * z;
    if (fall.includes(k)) continue;
    fall.push(k);
    const h = hm[k], wat = getId(w, x, h + 1, z) === B.water; if (wat && h < Lv + 1) continue; // уже нижнее озеро
    if (h >= Lh - 3) { for (let y = Lh + 1; y < H - 1; y++) if (getId(w, x, y, z)) rawSet(w, x, y, z, 0); rawSet(w, x, Lh, z, B.water); rawSet(w, x, Lh - 1, z, B.stone); hm[k] = Lh - 1; continue; }
  }
  // где уступ обрывается — столб воды до самого низа
  let e1 = null;
  for (let t = RU - 1; t < 18 && !e1; t += 0.5) { const x = Math.round(LP[0] + C * t), z = Math.round(LP[1] + S * t); if (hm[x + W * z] < Lh - 3 && getId(w, x, Lh, z) !== B.water) e1 = [x, z, t]; }
  if (e1) for (let q = -2; q <= 2; q++) for (const t of [e1[2] - 0.7, e1[2], e1[2] + 0.5]) {
    const x = Math.round(LP[0] + C * t - S * q * 0.7), z = Math.round(LP[1] + S * t + C * q * 0.7), h = hm[x + W * z];
    if (h >= Lh - 3 || getId(w, x, Lh, z) === B.water) continue;
    for (let y = h + 1; y <= Lh; y++) rawSet(w, x, y, z, B.water);
  }
  // ручей из нижней чаши до моря
  let lv = 0; for (let y = 1; y < H; y++) if (getId(w, vx, y, vz) === B.water) lv = y;
  const bend = noise2(s + 91, 10); let ang = dir;
  for (let x = LV[0] + C * 4, z = LV[1] + S * 4, n = 0; n < W && x > 2 && z > 2 && x < W - 3 && z < D - 3; n++) {
    ang = dir + (bend(n * 0.6, 3) - 0.5) * 2.2; x += Math.cos(ang) * 0.8; z += Math.sin(ang) * 0.8;
    const X = Math.round(x), Z = Math.round(z), hh = hm[X + W * Z];
    if (hh < SEA) break;
    let lo = 99; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) lo = Math.min(lo, getId(w, X + a, hAt(hm, X + a, Z + b) + 1, Z + b) === B.water ? 99 : hAt(hm, X + a, Z + b));
    if (lo < 99) lv = Math.max(SEA, Math.min(lv, lo));
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (a && b) continue; const cx1 = X + a, cz1 = Z + b, k = cx1 + W * cz1, h = hm[k];
      if (getId(w, cx1, lv, cz1) === B.water && h < lv) continue;
      for (let y = lv + 1; y <= h; y++) rawSet(w, cx1, y, cz1, 0);
      for (let y = Math.max(1, Math.min(h, lv - 1)); y < lv; y++) rawSet(w, cx1, y, cz1, B.gravel);
      rawSet(w, cx1, lv, cz1, B.water); hm[k] = lv - 1;
    }
  }
  w.fall = e1 ? [e1[0], e1[1]] : [ux, uz];
  return hm;
}
function genMountLife(w, hm) {
  const B = BID, s = w.seed, r = rng(s ^ 0x9e3779b9), forest = noise2(s + 13, 16), meadow = noise2(s + 41, 9), trees = [];
  const free = (x, z, d) => trees.every((t) => Math.abs(t[0] - x) + Math.abs(t[1] - z) > d);
  const FL = [B.flower_red, B.dandelion, B.cornflower, B.daisy, B.lavender];
  for (let z = 3; z < D - 3; z++) for (let x = 3; x < W - 3; x++) {
    const h = hm[x + W * z], top = getId(w, x, h, z), q = r(); if (getId(w, x, h + 1, z)) continue;
    if (top === B.stone && h > SEA + 3 && q < 0.012) { plantAt(w, x, h + 1, z, B.pebbles); continue; }
    if (top !== B.grass) continue;
    if (q < (forest(x, z) > 0.52 ? 0.04 : 0.003) && free(x, z, 4)) { trees.push([x, z]); growTree(w, x, h + 1, z, h > 26 || r() < 0.6 ? 'spruce' : r() < 0.5 ? 'birch' : 'gold', r); continue; }
    if (meadow(x, z) > 0.62 && q < 0.35) plantAt(w, x, h + 1, z, FL[Math.floor(r() * FL.length)]);
    else if (q < 0.13) plantAt(w, x, h + 1, z, B.tallgrass); else if (q < 0.15) plantAt(w, x, h + 1, z, B.fern_plant);
  }
}

// ---------- архипелаг ----------
function genIslesLand(w) {
  const B = BID, s = w.seed, r = rng(s ^ 0x7e57), hm = new Int16Array(W * D), n = noise2(s, 12), n2 = noise2(s + 4, 5), k0 = W / 96, isl = [[W / 2 + (r() - 0.5) * 8, D / 2 + (r() - 0.5) * 8, 15 * k0, 8]];
  for (let t = 0; t < 900 && isl.length < (W > 100 ? 16 : 10); t++) {
    const rad = 5 + r() * 6, x = rad + 5 + r() * (W - 2 * rad - 10), z = rad + 5 + r() * (D - 2 * rad - 10);
    if (isl.every((q) => Math.hypot(q[0] - x, q[1] - z) > (q[2] + rad) * 0.92 + 5)) isl.push([x, z, rad, 2 + r() * 5]);
  }
  w.isles = isl;
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    let k = -9, near = 99;
    for (const [ix, iz, rad, up] of isl) { const d = Math.hypot(x - ix, z - iz) + (n(x, z) - 0.5) * rad * 0.8; near = Math.min(near, d - rad); if (d < rad) k = Math.max(k, SEA + 0.6 + up * Math.pow(1 - d / rad, 0.9)); }
    const lag = SEA - 1 - clamp(near * 0.55, 0, 7) - n2(x, z) * 1.6 - (1 - edgeK(x, z, 9)) * 5;
    const h = Math.round(k > 0 ? k : clamp(lag, 5, SEA - 1)); hm[x + W * z] = h;
    colFill(w, x, z, h, h < SEA + 2 ? B.sand : B.grass, h < SEA + 2 ? B.sand : B.dirt, B.stone);
  }
  return hm;
}
function genIslesLife(w, hm) {
  const B = BID, s = w.seed, r = rng(s ^ 0x9e3779b9), reef = noise2(s + 31, 8), trees = [], CORAL = [B.coral_red, B.coral_yellow, B.coral_blue];
  const free = (x, z, d) => trees.every((t) => Math.abs(t[0] - x) + Math.abs(t[1] - z) > d);
  for (let z = 3; z < D - 3; z++) for (let x = 3; x < W - 3; x++) {
    const h = hm[x + W * z], top = getId(w, x, h, z), q = r();
    if (h < SEA) { // риф: кораллы на мелководье, верх — под водой
      if (h >= SEA - 6 && h <= SEA - 2 && reef(x, z) > 0.6 && q < 0.3) { const c = CORAL[Math.floor(reef(x + 40, z) * 2.99)], n = Math.min(SEA - 1 - h, 1 + Math.floor(r() * 2)); for (let k = 1; k <= n; k++) rawSet(w, x, h + k, z, c); }
      continue;
    }
    if (top === B.sand) {
      if (q < 0.03 && h > SEA && free(x, z, 5)) { trees.push([x, z]); growTree(w, x, h + 1, z, 'palm', r); }
      else if (q < 0.045 && h > SEA) plantAt(w, x, h + 1, z, B.shells); else if (q < 0.052 && h > SEA) plantAt(w, x, h + 1, z, B.seastar); else if (q < 0.058 && h > SEA) plantAt(w, x, h + 1, z, B.pebbles);
      continue;
    }
    if (top !== B.grass) continue;
    if (q < 0.024 && free(x, z, 5)) { trees.push([x, z]); growTree(w, x, h + 1, z, 'palm', r); }
    else if (q < 0.06 && free(x, z, 2)) for (let k = 0, n = 2 + Math.floor(r() * 4); k < n && !getId(w, x, h + 1 + k, z); k++) rawSet(w, x, h + 1 + k, z, B.bamboo);
    else if (q < 0.16) plantAt(w, x, h + 1, z, B.fern_plant); else if (q < 0.26) plantAt(w, x, h + 1, z, B.tallgrass); else if (q < 0.3) plantAt(w, x, h + 1, z, [B.bush_flower, B.peony, B.flower_red, B.tulip][Math.floor(r() * 4)]);
  }
}

// ---------- пещеры с кристаллами ----------
function genCavesLand(w) {
  const B = BID, s = w.seed, f = fbm(s), warp = noise2(s + 7, 22), n = noise2(s + 61, 7), r = rng(s ^ 0xca5e), hm = new Int16Array(W * D), cx = W / 2, cz = D / 2, k0 = W > 100 ? 1.45 : 1;
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const dx = (x - cx + 0.5) / cx, dz = (z - cz + 0.5) / cz, dd = Math.sqrt(dx * dx + dz * dz) + (warp(x, z) - 0.5) * 0.24, a = 1 - smooth(clamp((dd - 0.82) / 0.16, 0, 1)), b = 1 - smooth(clamp((dd - 0.66) / 0.1, 0, 1));
    const h = Math.round(8 + a * 13 + b * (17 + f(x, z) * 9)); hm[x + W * z] = h;
    colFill(w, x, z, h, h < SEA ? B.sand : h <= SEA + 1 ? B.sand : B.grass, h <= SEA + 1 ? B.sand : B.dirt, B.stone);
    if (b > 0.02 && b < 0.98) for (let y = h; y > SEA; y--) if (hash3(x, y, z, s) < 0.9) rawSet(w, x, y, z, y === h ? B.grass : hash3(x, y >> 1, z, s) < 0.2 ? B.mossy_cobble : B.stone);
  }
  const fl = SEA + 1, carve = (x, y, z) => { if (x > 1 && z > 1 && x < W - 2 && z < D - 2 && y > 6 && y < H) { const id = getId(w, x, y, z); if (id && id !== B.water && id !== B.bedrock) rawSet(w, x, y, z, 0); } };
  // большой зал: ровный пол, свод куполом, сверху — провал, через который светит солнце
  const hr = 25 * k0, hh = 15;
  for (let z = Math.floor(cz - hr); z <= cz + hr; z++) for (let x = Math.floor(cx - hr); x <= cx + hr; x++) {
    const d = Math.hypot(x - cx, z - cz) / hr + (n(x, z) - 0.5) * 0.3; if (d >= 1) continue;
    const roof = fl + Math.max(3, Math.round(hh * Math.sqrt(1 - d * d)));
    for (let y = fl; y <= roof; y++) carve(x, y, z);
    if (Math.hypot(x - cx, z - cz) + (n(x + 30, z) - 0.5) * 4 < 9 * k0) for (let y = roof; y < H; y++) carve(x, y, z);
    rawSet(w, x, fl - 1, z, n(x + 9, z + 4) > 0.55 ? B.moss : n(x, z + 50) > 0.6 ? B.gravel : B.stone); hm[x + W * z] = fl - 1;
  }
  // тоннели из зала наружу и боковые гроты
  const a0 = r() * 6.283; w.tun = [];
  for (let t = 0; t < 4; t++) {
    let a = a0 + t * 1.571 + (r() - 0.5) * 0.5, x = cx + Math.cos(a) * hr * 0.8, z = cz + Math.sin(a) * hr * 0.8; const base = a, bd = noise2(s + 200 + t, 9);
    for (let k = 0; k < W; k++) {
      a = base + (bd(k * 0.5, 0) - 0.5) * 1.5; x += Math.cos(a) * 0.8; z += Math.sin(a) * 0.8;
      if (x < 5 || z < 5 || x > W - 6 || z > D - 6) break;
      const big = k > 9 && k % 26 === 14 ? 6 : 2.6;
      for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const d = Math.hypot(i, j); if (d > big) continue; const X = Math.round(x + i), Z = Math.round(z + j), top = fl + Math.round(Math.sqrt(Math.max(0, 1 - d * d / (big * big))) * (big > 3 ? 5 : 2.4)) + 1; if (hAt(hm, X, Z) >= fl) { for (let y = fl; y <= top; y++) carve(X, y, Z); rawSet(w, X, fl - 1, Z, n(X, Z) > 0.6 ? B.gravel : B.stone); } }
      if (hAt(hm, Math.round(x), Math.round(z)) <= SEA + 1) { w.tun.push([Math.round(x), Math.round(z)]); break; }
    }
  }
  // подземное озеро под провалом сбоку
  const la = a0 + 0.78, lx = cx + Math.cos(la) * hr * 0.42, lz = cz + Math.sin(la) * hr * 0.42, lr = 7.5 * k0;
  for (let z = Math.floor(lz - lr - 2); z <= lz + lr + 2; z++) for (let x = Math.floor(lx - lr - 2); x <= lx + lr + 2; x++) { const d = Math.hypot(x - lx, z - lz) + (n(x, z) - 0.5) * 4; if (d > lr || getId(w, x, fl, z)) continue; const deep = d < lr * 0.5 ? 3 : d < lr * 0.8 ? 2 : 1; for (let k = 1; k <= deep; k++) rawSet(w, x, fl - k, z, B.water); rawSet(w, x, fl - deep - 1, z, B.gravel); }
  w.hall = [Math.round(cx), Math.round(cz), fl];
  return hm;
}
function genCavesLife(w, hm) {
  const B = BID, s = w.seed, r = rng(s ^ 0x9e3779b9), v = noise2(s + 77, 14), forest = noise2(s + 13, 16), trees = [];
  const CUBE = [B.crystal_violet, B.crystal_blue, B.crystal_green], CL = [B.crystals_violet, B.crystals_blue, B.crystals_green];
  const free = (x, z, d) => trees.every((t) => Math.abs(t[0] - x) + Math.abs(t[1] - z) > d), fl = w.hall[2];
  for (let z = 3; z < D - 3; z++) for (let x = 3; x < W - 3; x++) {
    // внутри: пол пещеры — на высоте fl, над головой — камень
    let roof = 0; if (!getId(w, x, fl, z)) for (let y = fl; y < H; y++) if (getId(w, x, y, z)) { roof = y; break; }
    const q = r(), c = Math.floor(v(x, z) * 2.99), under = getId(w, x, fl - 1, z);
    if (roof && T_SOLID[under]) {
      const wall = HF4.some((g) => T_SOLID[getId(w, x + DIRS[g][0], fl, z + DIRS[g][2])]);
      if (wall && q < 0.05) { const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n && fl + k < roof; k++) rawSet(w, x, fl + k, z, CUBE[c]); if (fl + n < roof) plantAt(w, x, fl + n, z, CL[c]); } else if (q < 0.075) plantAt(w, x, fl, z, CL[c]);
      else if (q < 0.095) plantAt(w, x, fl, z, B.glowshroom); else if (q < 0.115) plantAt(w, x, fl, z, B.stalagmite); else if (q < 0.13) plantAt(w, x, fl, z, B.pebbles); else if (under === B.moss && q < 0.22) plantAt(w, x, fl, z, B.fern_plant);
      if (r() < 0.05 && roof - fl > 3 && T_SOLID[getId(w, x, roof, z)]) { if (r() < 0.6) rawSet(w, x, roof - 1, z, B.stalactite); else { rawSet(w, x, roof - 1, z, CUBE[c]); if (roof - fl > 6 && r() < 0.5) rawSet(w, x, roof - 2, z, CUBE[c]); } }
    } else if (!getId(w, x, fl, z) && under === B.moss && q < 0.3) plantAt(w, x, fl, z, q < 0.24 ? B.fern_plant : B.glowshroom);
    // снаружи, наверху — лес
    const h = hm[x + W * z]; if (h <= fl || getId(w, x, h, z) !== B.grass || getId(w, x, h + 1, z)) continue;
    const p = r();
    if (p < (forest(x, z) > 0.5 ? 0.03 : 0.004) && free(x, z, 5)) { trees.push([x, z]); growTree(w, x, h + 1, z, r() < 0.5 ? 'spruce' : 'oak', r); } else if (p < 0.13) plantAt(w, x, h + 1, z, B.tallgrass); else if (p < 0.15) plantAt(w, x, h + 1, z, B.fern_plant); else if (p < 0.16) plantAt(w, x, h + 1, z, B.bush);
  }
  // кристаллы на стенах зала
  const [cx, cz] = w.hall;
  for (let k = 0; k < 900; k++) { const a = r() * 6.283, y = fl + 2 + Math.floor(r() * 9); for (let d = 4; d < W * 0.4; d++) { const x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d); if (!inb(x, y, z)) break; const id = getId(w, x, y, z); if (id) { if (id === B.stone && r() < 0.16) rawSet(w, x, y, z, CUBE[Math.floor(v(x, z) * 2.99)]); break; } } }
}

// ---------- новые деревья ----------
// пальма: гнутый ствол, листья — лучами вниз, под ними кокосы
function growPalm(w, x, y, z, r) {
  const B = BID, h = 5 + Math.floor(r() * 4), a = Math.floor(r() * 4), d = DIRS[HF4[a]], bend = r() < 0.65 ? 2 + Math.floor(r() * 2) : 99;
  let X = x, Z = z;
  const set = (p, q, s, id) => { if (inb(p, q, s) && getId(w, p, q, s) === 0) rawSet(w, p, q, s, id); };
  for (let k = 0; k < h; k++) { if (k === bend) { set(X, y + k - 1 + 0, Z, B.log_palm); X += d[0]; Z += d[2]; if (inb(X, y + k - 1, Z) && getId(w, X, y + k - 1, Z) === 0) rawSet(w, X, y + k - 1, Z, B.log_palm); } set(X, y + k, Z, B.log_palm); }
  const t = y + h;
  set(X, t, Z, B.leaves_palm);
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { set(X + i, t, Z + j, B.leaves_palm); set(X + i * 2, t, Z + j * 2, B.leaves_palm); set(X + i * 3, t - 1, Z + j * 3, B.leaves_palm); if (r() < 0.6) set(X + i, t - 1, Z + j, B.coconuts); }
  for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { set(X + i, t, Z + j, B.leaves_palm); set(X + i * 2, t - 1, Z + j * 2, B.leaves_palm); }
}

// где стоять в зале пещер: середина мира, на полу
function hallSpot(w) {
  for (let r = 0; r < 14; r++) for (let k = 0; k < 16; k++) { const x = Math.round(W / 2 + Math.cos(k / 8 * 3.1416) * r), z = Math.round(D / 2 + Math.sin(k / 8 * 3.1416) * r), y = SEA + 1; if (T_SOLID[getId(w, x, y - 1, z)] && !getId(w, x, y, z) && !getId(w, x, y + 1, z)) return [x + 0.5, y, z + 0.5]; }
  return [W / 2 + 0.5, surfaceY(w, W / 2, D / 2) + 1, D / 2 + 0.5];
}

// name — в списке миров; icon — блок для значка; cs — подписи на загрузочном экране; view — как открыть новый мир
const WORLD_TYPES = {
  island: { name: 'Остров', note: 'Холмы, деревья, озёра и море вокруг', icon: 'sand', cs: ['Поднимаю остров', 'Сажаю деревья и цветы'], land: genIslandLand, life: genIslandLife, dist: 80 },
  flat: { name: 'Плоский участок', note: 'Ровная трава — удобно строить', icon: 'grass', cs: ['Выравниваю участок', 'Сею траву'], land: genFlat, life: null, dist: 56 },
  winter: { name: 'Зимний остров', note: 'Снег, ели и замёрзшее озеро', icon: 'grass_snow', cs: ['Засыпаю остров снегом', 'Сажаю ели'], land: genWinterLand, life: genWinterLife, dist: 80 },
  desert: { name: 'Пустыня с оазисом', note: 'Дюны, кактусы, пальмы у воды', icon: 'cactus', cs: ['Насыпаю дюны', 'Наполняю оазис'], land: genDesertLand, life: genDesertLife, edge: 'sand', dist: 72 },
  mount: { name: 'Горы с водопадом', note: 'Снежные вершины, озеро и ручей', icon: 'stone', cs: ['Поднимаю горы', 'Пускаю водопад'], land: genMountLand, life: genMountLife, dist: 84 },
  isles: { name: 'Архипелаг', note: 'Острова, пальмы и кораллы в лагуне', icon: 'coral_red', cs: ['Рассыпаю острова', 'Сажаю пальмы и кораллы'], land: genIslesLand, life: genIslesLife, dist: 84 },
  caves: { name: 'Пещеры с кристаллами', note: 'Зал под землёй, озеро и тоннели', icon: 'crystal_violet', cs: ['Вырубаю пещеры', 'Выращиваю кристаллы'], land: genCavesLand, life: genCavesLife, dist: 80, hall: true },
};
const TYPE_NAME = Object.fromEntries(Object.entries(WORLD_TYPES).map(([k, t]) => [k, t.name]));
const wType = (w) => WORLD_TYPES[w.type] || WORLD_TYPES.island;

function genWorld(type, seed, size) {
  const w = makeWorld(type, seed, size), t = wType(w), hm = t.land(w);
  if (t.life) t.life(w, hm);
  return w;
}
// то же по шагам (для загрузочного экрана): step(i) — перед шагом, ждём, пока страница нарисует подпись. Мир тот же, что у genWorld.
async function genWorldSteps(type, seed, size, step) {
  const w = makeWorld(type, seed, size), t = wType(w);
  await step(0);
  const hm = t.land(w);
  await step(1);
  if (t.life) t.life(w, hm);
  return w;
}
