// ===================== Свет =====================
// Два света в каждой ячейке, 0…15: небо (днём — солнце, ночью почти ничего) и лампы/факелы (горят всегда).
// Небо: столб сверху вниз через прозрачные ячейки — 15; дальше расходится во все стороны, теряя 1 за шаг
// (листва и вода гасят ещё сильнее — T_FILTER). Непрозрачные блоки света не хранят.
// relight(w, x0, x1, z0, z1) пересчитывает прямоугольник по x, z на всю высоту: снаружи свет берётся как есть.
// После правки блока достаточно прямоугольника ±15 вокруг: дальше 15 шагов свет не доходит.
// Возвращает рамку ячеек, где свет изменился (для перерисовки), или null.
const LQ = new Int32Array(1 << 22); // очередь (по кругу)
const LQM = LQ.length - 1;

function relight(w, x0, x1, z0, z1) {
  x0 = Math.max(0, x0); z0 = Math.max(0, z0); x1 = Math.min(W - 1, x1); z1 = Math.min(D - 1, z1);
  const id = w.id, L = w.light, meta = w.meta;
  const bw = x1 - x0 + 1, bd = z1 - z0 + 1;
  const old = new Uint8Array(bw * bd * H);
  const bi = (x, y, z) => (x - x0) + bw * ((z - z0) + bd * y);
  // запомнить и обнулить
  for (let y = 0; y < H; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const i = idx(x, y, z); old[bi(x, y, z)] = L[i]; L[i] = 0;
  }
  // ---- небо ----
  let h = 0, t = 0;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    for (let y = H - 1; y >= 0; y--) {
      const i = idx(x, y, z), b = id[i];
      if (T_OPAQUE[b] || T_FILTER[b]) break;
      L[i] = 0xF0; LQ[t++ & LQM] = i;
    }
  }
  // свет снаружи прямоугольника заходит через его края
  const edge = (x, z) => {
    for (let y = 0; y < H; y++) { const i = idx(x, y, z); if ((L[i] >> 4) > 1) LQ[t++ & LQM] = i; }
  };
  for (let z = z0; z <= z1; z++) { if (x0 > 0) edge(x0 - 1, z); if (x1 < W - 1) edge(x1 + 1, z); }
  for (let x = x0; x <= x1; x++) { if (z0 > 0) edge(x, z0 - 1); if (z1 < D - 1) edge(x, z1 + 1); }
  spread(w, x0, x1, z0, z1, h, t, 4);
  // ---- лампы и факелы ----
  h = 0; t = 0;
  for (const i of w.mech) pushSrc(i);
  function pushSrc(i) {
    const x = i % W, z = Math.floor(i / W) % D;
    if (x < x0 || x > x1 || z < z0 || z > z1) return;
    const e = lightOf(id[i], meta[i]);
    if (e > (L[i] & 15)) { L[i] = (L[i] & 0xF0) | e; LQ[t++ & LQM] = i; }
  }
  const edgeB = (x, z) => {
    for (let y = 0; y < H; y++) { const i = idx(x, y, z); if ((L[i] & 15) > 1) LQ[t++ & LQM] = i; }
  };
  for (let z = z0; z <= z1; z++) { if (x0 > 0) edgeB(x0 - 1, z); if (x1 < W - 1) edgeB(x1 + 1, z); }
  for (let x = x0; x <= x1; x++) { if (z0 > 0) edgeB(x, z0 - 1); if (z1 < D - 1) edgeB(x, z1 + 1); }
  spread(w, x0, x1, z0, z1, h, t, 0);
  // где изменилось
  let mx0 = 1e9, mx1 = -1, my0 = 1e9, my1 = -1, mz0 = 1e9, mz1 = -1;
  for (let y = 0; y < H; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    if (L[idx(x, y, z)] !== old[bi(x, y, z)]) {
      if (x < mx0) mx0 = x; if (x > mx1) mx1 = x; if (y < my0) my0 = y; if (y > my1) my1 = y; if (z < mz0) mz0 = z; if (z > mz1) mz1 = z;
    }
  }
  return mx1 < 0 ? null : { x0: mx0, x1: mx1, y0: my0, y1: my1, z0: mz0, z1: mz1 };
}
// распространение по очереди: sh = 4 — небо (старшие биты), 0 — лампы. Меняются только ячейки внутри прямоугольника.
function spread(w, x0, x1, z0, z1, h, t, sh) {
  const id = w.id, L = w.light, WD = W * D;
  const lowMask = sh ? 0x0F : 0xF0;
  while (h < t) {
    const i = LQ[h++ & LQM];
    const v = (L[i] >> sh) & 15;
    if (v <= 1) continue;
    const x = i % W, z = Math.floor(i / W) % D, y = Math.floor(i / WD);
    for (let f = 0; f < 6; f++) {
      const nx = x + DIRS[f][0], ny = y + DIRS[f][1], nz = z + DIRS[f][2];
      if (nx < x0 || nx > x1 || nz < z0 || nz > z1 || ny < 0 || ny >= H) continue;
      const j = nx + W * (nz + D * ny), b = id[j];
      if (T_OPAQUE[b]) continue;
      const nv = v - 1 - T_FILTER[b];
      if (nv > ((L[j] >> sh) & 15)) { L[j] = (L[j] & lowMask) | (nv << sh); LQ[t++ & LQM] = j; }
    }
  }
}
const relightAll = (w) => relight(w, 0, W - 1, 0, D - 1);
