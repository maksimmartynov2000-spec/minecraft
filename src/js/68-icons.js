// ===================== Значки: блоки и заготовки в изометрии (рисуются из тех же текстур) =====================
// blockIcon(id) — data:-картинка блока для нижней панели и палитры; bpIcon(id) — заготовка для справочника.
const ICON = { atlas: null, cache: new Map() };
// три копии атласа: светлая (верх), средняя и тёмная (бока)
function iconAtlas() {
  if (ICON.atlas) return ICON.atlas;
  const a = getAtlas(), out = [];
  for (const k of [1, 0.8, 0.62]) {
    const c = document.createElement('canvas'); c.width = ATLAS_W; c.height = ATLAS_H;
    const x = c.getContext('2d'), im = x.createImageData(ATLAS_W, ATLAS_H);
    for (let i = 0; i < a.data.length; i += 4) { im.data[i] = a.data[i] * k; im.data[i + 1] = a.data[i + 1] * k; im.data[i + 2] = a.data[i + 2] * k; im.data[i + 3] = a.data[i + 3]; }
    x.putImageData(im, 0, 0);
    out.push(c);
  }
  return (ICON.atlas = out);
}
const ISO_C = Math.cos(Math.PI / 6), ISO_S = 0.5;
// точка мира → экран (y вниз): видны грани +x, +z и верх
const isoP = (x, y, z, k, ox, oy) => [ox + (x - z) * ISO_C * k, oy + (x + z) * ISO_S * k - y * k];
// нарисовать часть плитки (u0..u1, v0..v1 в пикселях плитки) в параллелограмм p0 (u0,v0), p1 (u1,v0), p2 (u0,v1)
function isoQuad(g, sheet, tile, u0, v0, u1, v1, p0, p1, p2) {
  if (tile < 0 || u1 <= u0 || v1 <= v0) return;
  u0 = clamp(u0, 0, 16); u1 = clamp(u1, 0, 16); v0 = clamp(v0, 0, 16); v1 = clamp(v1, 0, 16);
  if (u1 - u0 < 0.5) u1 = Math.min(16, u0 + 1), u0 = u1 - 1;
  if (v1 - v0 < 0.5) v1 = Math.min(16, v0 + 1), v0 = v1 - 1;
  const tx = (tile % ATLAS_COLS) * TS, ty = Math.floor(tile / ATLAS_COLS) * TS;
  const w = u1 - u0, h = v1 - v0;
  g.setTransform((p1[0] - p0[0]) / w, (p1[1] - p0[1]) / w, (p2[0] - p0[0]) / h, (p2[1] - p0[1]) / h, p0[0], p0[1]);
  g.drawImage(sheet, tx + u0, ty + v0, w, h, 0, 0, w, h);
}
// коробка b16 = [x0,y0,z0,x1,y1,z1] в 1/16 ячейки, в точке (x,y,z); tile(f) — плитка грани; hide(f) — грань не нужна
function isoBox(g, x, y, z, b16, tile, k, ox, oy, hide) {
  const S = iconAtlas();
  const [x0, y0, z0, x1, y1, z1] = b16.map((v) => v / 16);
  const P = (a, b, c) => isoP(x + a, y + b, z + c, k, ox, oy);
  const px = (v) => v * 16;
  // верх
  if (!hide || !hide(2)) isoQuad(g, S[0], tile(2), px(x0), px(z0), px(x1), px(z1), P(x0, y1, z0), P(x1, y1, z0), P(x0, y1, z1));
  // грань +z (слева)
  if (!hide || !hide(4)) isoQuad(g, S[1], tile(4), px(x0), 16 - px(y1), px(x1), 16 - px(y0), P(x0, y1, z1), P(x1, y1, z1), P(x0, y0, z1));
  // грань +x (справа)
  if (!hide || !hide(0)) isoQuad(g, S[2], tile(0), 16 - px(z1), 16 - px(y1), 16 - px(z0), 16 - px(y0), P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z1));
}
// «крест» (цветок в горшке, цепь) — плоскостью лицом к зрителю
function isoCross(g, x, y, z, b16, tile, k, ox, oy) {
  const [x0, y0, z0, x1, y1, z1] = b16.map((v) => v / 16);
  const P = (a, b, c) => isoP(x + a, y + b, z + c, k, ox, oy);
  isoQuad(g, iconAtlas()[0], tile, 0, 0, 16, 16, P(x0, y1, z1), P(x1, y1, z0), P(x0, y0, z1));
}
// предмет из коробочек: дальние коробки — сначала
function isoShape(g, x, y, z, list, k, ox, oy) {
  const key = (s) => { const b = s.b || s.cross; return b[0] + b[2] + b[1] * 0.5 + (b[3] + b[5]) * 0.5; };
  for (const s of list.slice().sort((p, q) => key(p) - key(q))) {
    if (s.cross) isoCross(g, x, y, z, s.cross, s.tile(0), k, ox, oy);
    else isoBox(g, x, y, z, s.b, s.tile, k, ox, oy);
  }
}
// направление предмета на значке: видны грани +x и +z
function iconMeta(b) {
  if (b.shape === 'lever') return 2 | ON;
  if (b.shape === 'trapdoor') return 0;
  if (b.attach === 'side') return 4;
  if (b.shape === 'stairs') return 0;
  if (b.orient) return 4;
  return 2;
}
// вписать коробочки [[x, y, z, b16], …] в квадрат n × n с полями: масштаб k (не больше kmax) и начало ox, oy
function isoFit(boxes, n, kmax) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y, z, b] of boxes) for (const X of [b[0], b[3]]) for (const Y of [b[1], b[4]]) for (const Z of [b[2], b[5]]) {
    const [px, py] = isoP(x + X / 16, y + Y / 16, z + Z / 16, 1, 0, 0);
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  const k = Math.min(kmax, (n - 8) / Math.max(0.01, x1 - x0), (n - 8) / Math.max(0.01, y1 - y0));
  return [k, n / 2 - (x0 + x1) / 2 * k, n / 2 - (y0 + y1) / 2 * k];
}
function iconCanvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
// животные и вагонетка: коробочки в шестнадцатых [коробка, плитка | {f: перёд, a: остальное}], мордой к зрителю (к грани +z)
const ITEM_ICON = {
  cat: [[[6, 0, 3, 7.4, 4, 4.4], 'cat_fur'], [[9, 0, 3, 10.4, 4, 4.4], 'cat_fur'], [[7.4, 6, 0, 8.8, 12, 1.4], 'cat_fur'], [[6, 3.4, 2, 10.4, 7.4, 11], 'cat_fur'], [[6, 0, 9.4, 7.4, 4, 10.8], 'cat_fur'], [[9, 0, 9.4, 10.4, 4, 10.8], 'cat_fur'], [[5.4, 6, 10, 11, 11, 15], { f: 'cat_face', a: 'cat_fur' }], [[5.6, 11, 12.6, 7.2, 12.8, 13.6], 'cat_fur'], [[9.2, 11, 12.6, 10.8, 12.8, 13.6], 'cat_fur']],
  hen: [[[6.4, 0, 7, 7.2, 3, 7.8], 'hen_yellow'], [[9, 0, 7, 9.8, 3, 7.8], 'hen_yellow'], [[6.4, 6, 2.6, 9.8, 10, 4.4], 'hen_body'], [[5.4, 2.8, 4, 10.6, 7.6, 11], 'hen_body'], [[10.6, 3.6, 5, 11.3, 6.8, 10], 'hen_body'], [[6.6, 6.4, 10, 9.6, 11.6, 13], { f: 'hen_face', a: 'hen_body' }], [[7.7, 11.6, 10.6, 8.5, 13, 12.6], 'comb_red'], [[7.4, 8.4, 13, 8.8, 9.6, 14.6], 'hen_yellow']],
  sheep: [[[5, 0, 3, 7, 5, 5], 'sheep_skin'], [[9.4, 0, 3, 11.4, 5, 5], 'sheep_skin'], [[3.4, 4.6, 1, 12.6, 13, 12], 'sheep_wool'], [[5, 0, 9.6, 7, 5, 11.6], 'sheep_skin'], [[9.4, 0, 9.6, 11.4, 5, 11.6], 'sheep_skin'], [[5.6, 8, 12, 10.6, 13.4, 16.4], { f: 'sheep_face', a: 'sheep_skin' }], [[5.4, 12.6, 11.6, 10.8, 14.8, 15], 'sheep_wool']],
  man: [[[5, 0, 6.4, 7.8, 6, 9.6], 'jeans'], [[8.2, 0, 6.4, 11, 6, 9.6], 'jeans'], [[4.6, 6, 6, 11.4, 13, 10], 'wool_green'], [[2.4, 6.4, 6.6, 4.6, 12.8, 9.4], 'wool_green'], [[11.4, 6.4, 6.6, 13.6, 12.8, 9.4], 'wool_green'], [[5, 13, 5, 11, 19, 11], { f: 'face_a', a: 'skin_a' }], [[4.6, 18, 4.6, 11.4, 20, 11.4], 'wool_brown']],
  woman: [[[5.6, 0, 6.8, 7.6, 3, 9.2], 'skin_b'], [[8.4, 0, 6.8, 10.4, 3, 9.2], 'skin_b'], [[4, 3, 5.4, 12, 7.4, 10.6], 'wool_magenta'], [[4.8, 7.4, 6, 11.2, 13, 10], 'wool_magenta'], [[2.8, 6.8, 6.6, 4.8, 12.8, 9.4], 'skin_b'], [[11.2, 6.8, 6.6, 13.2, 12.8, 9.4], 'skin_b'], [[4.6, 9, 4, 11.4, 19, 6], 'wool_black'], [[5, 13, 5, 11, 19, 11], { f: 'face_b', a: 'skin_b' }], [[4.6, 18, 4.6, 11.4, 20, 11.4], 'wool_black']],
  kid: [[[5.8, 0, 6.8, 7.8, 4, 9.2], 'wool_blue'], [[8.2, 0, 6.8, 10.2, 4, 9.2], 'wool_blue'], [[5.2, 4, 6.2, 10.8, 9, 9.8], 'wool_yellow'], [[3.6, 4.2, 6.8, 5.2, 8.8, 9.2], 'wool_yellow'], [[10.8, 4.2, 6.8, 12.4, 8.8, 9.2], 'wool_yellow'], [[5, 9, 5, 11, 15, 11], { f: 'face_a', a: 'skin_a' }], [[4.6, 14, 4.6, 11.4, 16, 11.4], 'wool_orange']],
  boat: [[[4, 0, -2, 12, 2, 18], 'planks_spruce'], [[2, 2, -2, 4, 6, 18], 'planks_oak'], [[4, 2, -4, 12, 6, -2], 'planks_oak'], [[4, 3.6, 3, 12, 4.8, 6], 'planks_birch'], [[4, 3.6, 11, 12, 4.8, 14], 'planks_birch'], [[12, 2, -2, 14, 6, 18], 'planks_oak'], [[4, 2, 18, 12, 6, 20], 'planks_oak']],
  loco: [[[2, 0, 2, 3, 4, 6], 'darkiron'], [[2, 0, 10, 3, 4, 14], 'darkiron'], [[2, 3, 0, 14, 5, 17], 'darkiron'], [[2, 5, 0, 14, 14, 6], 'boards_red'], [[1.4, 14, -0.6, 14.6, 15.4, 7], 'darkiron'], [[4, 5, 6, 12, 12, 16], { f: 'loco_front', a: 'wool_green' }], [[6.6, 12, 12, 9.4, 17, 14.8], 'darkiron'], [[6, 17, 11.4, 10, 18.4, 15.4], 'gold'], [[7, 12, 8, 9, 14, 10], 'gold'], [[14, 0, 2, 15, 4, 6], 'darkiron'], [[14, 0, 10, 15, 4, 14], 'darkiron']],
  cart: [[[2, 0, 3, 3, 3, 6], 'darkiron'], [[2, 0, 10, 3, 3, 13], 'darkiron'], [[1.4, 2, 0.6, 14.6, 3.4, 15.4], { a: 'cart_side', t: 'cart_in' }], [[1.4, 3.4, 0.6, 2.6, 11, 15.4], 'cart_side'], [[2.6, 3.4, 0.6, 13.4, 11, 1.8], 'cart_side'], [[2.6, 3.4, 14.2, 13.4, 11, 15.4], 'cart_side'], [[13.4, 3.4, 0.6, 14.6, 11, 15.4], 'cart_side'], [[14.6, 0, 3, 15.2, 3, 6], 'darkiron'], [[14.6, 0, 10, 15.2, 3, 13], 'darkiron']],
};
function itemIcon(g, key, N) {
  const list = ITEM_ICON[key], [k, ox, oy] = isoFit(list.map(([b]) => [0, 0, 0, b]), N, 70), S = iconAtlas();
  for (const [b, tl] of list) {
    const [x0, y0, z0, x1, y1, z1] = b.map((v) => v / 16), P = (x, y, z) => isoP(x, y, z, k, ox, oy), T = (f) => TILE[typeof tl === 'string' ? tl : (f && tl[f]) || tl.a];
    isoQuad(g, S[0], T('t'), 0, 0, 16, 16, P(x0, y1, z0), P(x1, y1, z0), P(x0, y1, z1));
    isoQuad(g, S[1], T('f'), 0, 0, 16, 16, P(x0, y1, z1), P(x1, y1, z1), P(x0, y0, z1));
    isoQuad(g, S[2], T(), 0, 0, 16, 16, P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z1));
  }
}
const frame7 = (g, x, y, w, h, c) => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = c; for (const q of [[x - 3, y - 3, w + 6, 4], [x - 3, y + h - 1, w + 6, 4], [x - 3, y - 3, 4, h + 6], [x + w - 1, y - 3, 4, h + 6]]) g.fillRect(...q); };
// аттракционы — плоским рисунком
function rideIcon(g, key) {
  g.setTransform(1, 0, 0, 1, 0, 0); const R0 = (c, ...r) => { g.fillStyle = c; g.fillRect(...r); }, L = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); };
  if (key === 'carousel') {
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f4efe4' : '#d8352c'; g.beginPath(); g.moveTo(48, 6); g.lineTo(8 + k * 10, 32); g.lineTo(18 + k * 10, 32); g.fill(); }
    R0('#e8b23a', 6, 32, 84, 6); R0('#2f6fb3', 40, 38, 16, 40); R0('#f4efe4', 45, 38, 6, 40); R0('#d8352c', 10, 78, 76, 8); R0('#e8b23a', 10, 78, 76, 2);
    for (const [x, y, c] of [[22, 54, '#d8352c'], [74, 60, '#2f6fb3']]) { R0('#e8b23a', x - 1, 38, 2, 40); R0('#fbfaf5', x - 9, y, 18, 7); R0('#fbfaf5', x + 6, y - 8, 5, 9); R0('#fbfaf5', x + 8, y - 8, 7, 4); R0(c, x - 4, y - 2, 7, 4); R0('#fbfaf5', x - 8, y + 7, 3, 9); R0('#fbfaf5', x + 5, y + 7, 3, 9); }
  } else if (key === 'ferris') {
    L('#8b949c', 4, 26, 88, 48, 44, 70, 88); g.strokeStyle = '#d8352c'; g.lineWidth = 4; g.beginPath(); g.arc(48, 44, 33, 0, 7); g.stroke();
    ['#e8b23a', '#3aafd9', '#70b919', '#bd44b3', '#f07613', '#35399d', '#d8352c', '#f4efe4'].forEach((c, k) => { const a = k * Math.PI / 4 + 0.39, x = 48 + Math.cos(a) * 33, y = 44 + Math.sin(a) * 33; L('#c3c9ce', 2, 48, 44, x, y); R0(c, x - 6, y - 2, 12, 9); R0('#4a4f55', x - 7, y - 5, 14, 3); });
    R0('#4a4f55', 43, 39, 10, 10);
  } else if (key === 'cable') {
    R0('#8b949c', 18, 14, 7, 74); R0('#3a3f45', 12, 84, 19, 6); R0('#c23b2e', 6, 10, 31, 6); L('#3a3f45', 3, 36, 14, 92, 4); L('#3a3f45', 3, 64, 9, 64, 34);
    R0('#c23b2e', 42, 34, 44, 7); R0('#c23b2e', 44, 62, 40, 20); R0('#9c2f24', 44, 78, 40, 4); R0('#bfe3f5', 48, 41, 32, 21); for (const x of [44, 62, 80]) R0('#8b949c', x, 41, 4, 21);
  } else {
    L('#5b3a1e', 5, 14, 86, 48, 12, 82, 86); L('#3a3f45', 2, 48, 12, 26, 54); L('#3a3f45', 2, 48, 12, 70, 66); g.save(); g.translate(48, 62); g.rotate(0.27); R0('#9c2f24', -30, -4, 60, 14); R0('#c23b2e', -30, -4, 60, 4); R0('#e8b23a', -38, -14, 9, 22); R0('#e8b23a', 29, -14, 9, 22); R0('#c79a5b', -20, -8, 8, 5); R0('#c79a5b', -4, -8, 8, 5); R0('#c79a5b', 12, -8, 8, 5); g.restore();
    R0('#e8b23a', 42, 8, 12, 8);
  }
}
function blockIcon(id) {
  if (ICON.cache.has(id)) return ICON.cache.get(id);
  const N = 96, [c, g] = iconCanvas(N), b = BL[id], S = iconAtlas();
  const flat = (tile, x, y, w, h) => { g.setTransform(1, 0, 0, 1, 0, 0); const tx = (tile % ATLAS_COLS) * TS, ty = Math.floor(tile / ATLAS_COLS) * TS; g.drawImage(S[0], tx, ty, TS, TS, x, y, w, h); };
  if (ITEM_ICON[b.key]) itemIcon(g, b.key, N);
  else if (b.shape === 'cube' || b.shape === 'liquid') {
    const [k, ox, oy] = isoFit([[0, 0, 0, [0, 0, 0, 16, 16, 16]]], N, 46);
    if (b.shape === 'liquid') g.globalAlpha = 0.85;
    isoBox(g, 0, 0, 0, [0, 0, 0, 16, 16, 16], (f) => (b.shape === 'liquid' ? TILE.water : cubeTile(b, b.key === 'colorlamp' ? ON | 5 : b.orient ? 4 : 0, f)), k, ox, oy);
  } else if (b.shape === 'cross' || b.shape === 'torch') flat(TILE[b.tex.side], 12, 10, 72, 72);
  else if (b.art) { for (let k = 0; k < 6; k++) flat(TILE[b.art + k], 6 + (k % 3) * 28, 20 + (k > 2 ? 28 : 0), 28, 28); frame7(g, 6, 20, 84, 56, b.frame === 'gold' ? '#c9962e' : '#4a3019'); }
  else if (b.shape === 'photo') { flat(TILE.photo_empty, 14, 14, 68, 68); frame7(g, 14, 14, 68, 68, '#4a3019'); }
  else if (b.shape === 'decal') flat(TILE[b.tex.side], 14, 14, 68, 68);
  else if (b.shape === 'board') { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(boardCanvas('12:30'), 6, 26, 84, 42); frame7(g, 4, 24, 88, 46, '#3a4048'); }
  else if (b.ride || b.shape === 'cable') rideIcon(g, b.key);
  else if (b.shape === 'painting' || b.shape === 'ladder' || b.shape === 'lily') flat(TILE[b.tex.side], 14, 14, 68, 68);
  else if (b.shape === 'bed') {
    const a = shapeBoxes(null, 0, 0, -1, id, 4 | UP), c2 = shapeBoxes(null, 0, 0, 0, id, 4);
    const [k, ox, oy] = isoFit([...a.map((q) => [0, 0, -1, q.b || q.cross]), ...c2.map((q) => [0, 0, 0, q.b || q.cross])], N, 40);
    isoShape(g, 0, 0, -1, a, k, ox, oy);
    isoShape(g, 0, 0, 0, c2, k, ox, oy);
  }
  else if (b.shape === 'door') { flat(TILE.door_top, 27, 4, 42, 44); flat(TILE.door_bottom, 27, 48, 42, 44); }
  else if (b.shape === 'wire') { flat(TILE.wire_on, 10, 10, 76, 76); }
  else {
    const list = shapeBoxes(null, 0, 0, 0, id, iconMeta(b));
    const [k, ox, oy] = isoFit(list.map((q) => [0, 0, 0, q.b || q.cross]), N, 80);
    isoShape(g, 0, 0, 0, list, k, ox, oy);
  }
  const url = c.toDataURL();
  ICON.cache.set(id, url);
  return url;
}
// блок в своей клетке (для сцен загрузки): все блоки в одном масштабе, точка (0, 0, 0) клетки — в середине картинки 96 × 96
const CELL_K = 44;
function cellIcon(id, meta) {
  meta = meta || 0;
  const key = 'c:' + id + ':' + meta;
  if (ICON.cache.has(key)) return ICON.cache.get(key);
  const N = 96, [c, g] = iconCanvas(N), b = BL[id], k = CELL_K, o = N / 2;
  if (b.shape === 'cube' || b.shape === 'liquid') {
    if (b.shape === 'liquid') g.globalAlpha = 0.8;
    isoBox(g, 0, 0, 0, [0, 0, 0, 16, b.shape === 'liquid' ? 14 : 16, 16], (f) => (b.shape === 'liquid' ? TILE.water : cubeTile(b, meta, f)), k, o, o);
  } else if (b.shape === 'cross') isoCross(g, 0, 0, 0, [0, 0, 0, 16, 16, 16], TILE[b.tex.side], k, o, o);
  else isoShape(g, 0, 0, 0, shapeBoxes(null, 0, 0, 0, id, meta), k, o, o);
  const url = c.toDataURL();
  ICON.cache.set(key, url);
  return url;
}
// заготовка целиком: кубы с невидимыми гранями отброшенными, дальние — сначала.
// Формы (заборы, панели, ограды) соединяются с соседями — поэтому заготовка ставится в маленький мир-черновик.
let ICON_W = null;
function bpIcon(bid) {
  const key = 'bp:' + bid;
  if (ICON.cache.has(key)) return ICON.cache.get(key);
  const pic = pvIcon(bid, 300); if (pic) { ICON.cache.set(key, pic); return pic; }
  const def = bpGet(bid), cells = def.cells, size = def.size;
  const N = 220, [c, g] = iconCanvas(N);
  const map = new Map();
  for (const q of cells) map.set(q[0] + ',' + q[1] + ',' + q[2], q);
  const cubeAt = (x, y, z) => { const q = map.get(x + ',' + y + ',' + z); return q && T_OPAQUE[q[3]]; };
  // масштаб: вписать ромб размера size
  const wpx = (size[0] + size[2]) * ISO_C, hpx = (size[0] + size[2]) * ISO_S + size[1];
  const k = Math.min((N - 16) / wpx, (N - 16) / hpx);
  const ox = N / 2 + (size[2] - size[0]) * ISO_C * k / 2, oy = (N - hpx * k) / 2 + size[1] * k;
  const list = cells.slice().sort((a, b) => (a[0] + a[2] + a[1] * 0.001) - (b[0] + b[2] + b[1] * 0.001) || a[1] - b[1]);
  if (!ICON_W || ICON_W.id.length !== W * H * D) ICON_W = { id: new Uint16Array(W * H * D), meta: new Uint8Array(W * H * D) };
  const sw = ICON_W, O = 2;
  for (const [x, y, z, id, meta] of cells) if (inb(x + O, y + O, z + O)) { const i = idx(x + O, y + O, z + O); sw.id[i] = id; sw.meta[i] = meta; }
  for (const [x, y, z, id, meta] of list) {
    const b = BL[id];
    if (b.shape === 'cube' || b.shape === 'liquid') {
      const hide = (f) => { const d = DIRS[f]; return cubeAt(x + d[0], y + d[1], z + d[2]); };
      g.globalAlpha = b.shape === 'liquid' ? 0.75 : 1;
      isoBox(g, x, y, z, [0, 0, 0, 16, 16, 16], (f) => (b.shape === 'liquid' ? TILE.water : cubeTile(b, meta, f)), k, ox, oy, hide);
      g.globalAlpha = 1;
    } else if (b.shape === 'cross') isoBox(g, x, y, z, [6, 0, 6, 10, 10, 10], () => TILE[b.tex.side], k, ox, oy);
    else isoShape(g, x, y, z, shapeBoxes(sw, x + O, y + O, z + O, id, meta), k, ox, oy);
  }
  for (const [x, y, z] of cells) if (inb(x + O, y + O, z + O)) { const i = idx(x + O, y + O, z + O); sw.id[i] = 0; sw.meta[i] = 0; }
  const url = c.toDataURL();
  ICON.cache.set(key, url);
  return url;
}
