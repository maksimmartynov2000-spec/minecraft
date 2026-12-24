// ===================== Заставка =====================
// При каждом запуске (кроме возврата после обновления в фоне — appUpdated): маленький остров из блоков, на него сверху падают блоки и складываются в постройку.
// Держится 10 секунд и до конца загрузки; после загрузки и не раньше 5-й секунды — «Коснитесь, чтобы начать».
// Три постройки по очереди, случайно, но не та же, что в прошлый раз (sht:splash). ?scene=1…3 — нужная (для проверок).
// При «уменьшении движения» — сразу готовая сцена.
const SPLASH_MS = 10000, SPLASH_TAP_MS = 5000;
let splashGone = false;
function splashCells(n) {
  const out = [], put = (x, y, z, k, m) => out.push([x, y, z, BID[k], m || 0]);
  // остров: трава 7×7 со срезанными углами, под ней земля и камень сужаются
  const base = [];
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.abs(x) + Math.abs(z) < 6) base.push([x, 0, z, BID.grass, 0]);
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) + Math.abs(z) < 4) base.push([x, -1, z, BID.dirt, 0]);
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) base.push([x, -2, z, Math.abs(x) + Math.abs(z) < 2 ? BID.stone : BID.dirt, 0]);
  base.push([0, -3, 0, BID.stone, 0]);
  if (n === 0) { // домик с крышей и факелом
    for (let y = 1; y <= 3; y++) for (let x = -2; x <= 1; x++) for (let z = -2; z <= 1; z++) {
      if (x > -2 && x < 1 && z > -2 && z < 1) continue;
      const corner = (x === -2 || x === 1) && (z === -2 || z === 1);
      if (y === 2 && !corner && (x === 1 || z === 1)) { put(x, y, z, 'glass'); continue; }
      put(x, y, z, corner ? 'log_oak' : 'planks_oak');
    }
    for (let x = -2; x <= 1; x++) for (let z = -2; z <= 1; z++) put(x, 4, z, 'roof');
    for (let x = -1; x <= 0; x++) for (let z = -1; z <= 0; z++) put(x, 5, z, 'roof');
    put(2, 1, 2, 'flower_red'); put(-3, 1, 1, 'flower_yellow'); put(2, 1, -2, 'tallgrass');
  } else if (n === 1) { // дерево и фонарь
    for (let y = 1; y <= 4; y++) put(-1, y, -1, 'log_oak');
    for (let x = -3; x <= 1; x++) for (let z = -3; z <= 1; z++) for (let y = 3; y <= 5; y++) {
      const d = Math.abs(x + 1) + Math.abs(z + 1) + Math.abs(y - 4) * 1.3;
      if (d < 3.2 && !(x === -1 && z === -1 && y < 5)) put(x, y, z, 'leaves_oak');
    }
    put(2, 1, 1, 'cobble'); put(2, 2, 1, 'cobble'); put(2, 3, 1, 'glow');
    put(1, 1, 2, 'flower_red'); put(-2, 1, 2, 'tallgrass'); put(0, 1, 2, 'flower_yellow');
  } else { // башенка
    for (let y = 1; y <= 5; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
      if (x === 0 && z === 0) continue;
      if (y === 3 && (x === 0 || z === 0) && (x === 1 || z === 1)) { put(x, y, z, 'glass'); continue; }
      put(x, y, z, 'stonebricks');
    }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(x, 6, z, 'stonebricks');
    put(0, 6, 0, 'gold');
    put(2, 1, 2, 'hay'); put(-2, 1, 2, 'flower_red'); put(2, 1, -1, 'tallgrass');
  }
  // порядок падения: снизу вверх, внутри слоя — от дальних к ближним
  out.sort((a, b) => a[1] - b[1] || (a[0] + a[2]) - (b[0] + b[2]));
  return { base, top: out };
}
// границы сцены на экране, если блок — 1 px: [левый, верхний, правый, нижний]
function splashBox(cells) {
  const b = [1e9, 1e9, -1e9, -1e9];
  for (const [x, y, z] of cells) for (const q of [[0, 1, 0], [1, 1, 0], [0, 1, 1], [1, 0, 1]]) { const [X, Y] = isoP(x + q[0], y + q[1], z + q[2], 1, 0, 0); b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); }
  return b;
}
// размер блока и высота середины, чтобы сцена поместилась над названием (title — его верх): [k, oy]
function splashFit(b, w, h, title) {
  const top = Math.min(24, h * 0.03) + 4, low = Math.max(top + 60, (title || h * 0.7) - 8);
  const k = Math.min(w / 13, h / 15, 64, (low - top) / (b[3] - b[1]), (w - 16) / 2 / Math.max(-b[0], b[2]));
  return [k, clamp(h * (h > w ? 0.42 : 0.38), top - b[1] * k, low - b[3] * k)];
}
function splashStart() {
  const el = document.getElementById('splash'), cv = document.getElementById('spCv');
  if (!el || !cv) return;
  const q = location.search.match(/[?&]scene=(\d)/);
  let n;
  if (q) n = clamp(+q[1] - 1, 0, 2);
  else { const last = store.get('splash', -1); n = Math.floor(Math.random() * 2); if (n >= last && last >= 0) n++; n %= 3; store.set('splash', n); }
  el.dataset.scene = n + 1;
  const { base, top } = splashCells(n), box = splashBox(base.concat(top));
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const T0 = performance.now();
  // остров «вырастает» 0,2–1,2 с, блоки постройки падают 1,4–7,2 с
  const t1 = 1.4, t2 = 7.2, step = (t2 - t1) / Math.max(1, top.length);
  const g = cv.getContext('2d');
  const draw = () => {
    if (splashGone && el.classList.contains('done')) return;
    const t = reduce ? 99 : (performance.now() - T0) / 1000;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.imageSmoothingEnabled = false;
    // размер блока — по экрану: вся сцена — между верхним краем и названием; центр острова чуть выше середины
    const [k0, cy] = splashFit(box, w, h, (el.querySelector('.sp-in') || el).getBoundingClientRect().top);
    const k = k0 * dpr, ox = (w / 2) * dpr, oy = cy * dpr + Math.sin(t * 1.3) * 3 * dpr;
    const cells = [];
    base.forEach((c, i) => {
      const d = 0.2 + (i / base.length) * 1.0, a = clamp((t - d) / 0.45, 0, 1);
      if (a > 0) cells.push([c, (1 - smooth(a)) * -2.5, a]);
    });
    top.forEach((c, i) => {
      const d = t1 + i * step, a = clamp((t - d) / 0.42, 0, 1);
      if (a > 0) { const e = 1 - (1 - a) * (1 - a); cells.push([c, (1 - e) * 5, Math.min(1, a * 2.5)]); }
    });
    cells.sort((p, r) => (p[0][0] + p[0][2]) - (r[0][0] + r[0][2]) || p[0][1] - r[0][1]);
    for (const [[x, y, z, id, meta], dy, a] of cells) {
      const b = BL[id];
      g.globalAlpha = a;
      if (b.shape === 'cross') isoBox(g, x, y + dy, z, [5, 0, 5, 11, 12, 11], () => TILE[b.tex.side], k, ox, oy);
      else isoBox(g, x, y + dy, z, [0, 0, 0, 16, 16, 16], (f) => cubeTile(b, meta, f), k, ox, oy);
    }
    g.globalAlpha = 1;
    if (!reduce) requestAnimationFrame(draw);
  };
  try { iconAtlas(); draw(); } catch (e) { /* без картинки — только название */ }
  if (!reduce) window.addEventListener('resize', () => {}, { passive: true });
  else window.addEventListener('resize', () => requestAnimationFrame(draw));
}
function splashHide() {
  const el = document.getElementById('splash');
  const loaded = new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })));
  const icon = new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = 'icon-192.png'; });
  const minTime = new Promise((r) => setTimeout(r, Math.max(0, SPLASH_MS - performance.now())));
  const finish = () => {
    if (splashGone) return;
    splashGone = true;
    if (el) {
      el.classList.add('loaded');
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => { el.classList.add('done'); setTimeout(() => el.remove(), reduce ? 0 : 500); }, reduce ? 0 : 200);
    }
  };
  if (window.__noSplash || window.appUpdated || /[?&]splash=0/.test(location.search)) { if (el) el.remove(); splashGone = true; return; }
  Promise.all([loaded, icon, minTime]).then(finish, finish);
  const tapTime = new Promise((r) => setTimeout(r, Math.max(0, SPLASH_TAP_MS - performance.now())));
  Promise.all([loaded, icon, tapTime]).then(() => {
    if (splashGone || !el) return;
    el.classList.add('tap');
    el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); finish(); });
  }, () => {});
  setTimeout(finish, 15000);
}
