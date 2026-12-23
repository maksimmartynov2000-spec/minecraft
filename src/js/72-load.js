// ===================== Загрузочные экраны =====================
// Пока мир открывается или создаётся — маленькая сцена из блоков игры, которая строится сама, и шаги загрузки с полосой.
// Восемь сцен (LOAD_SCENES), случайная, но не та же, что в прошлый раз (sht:loadscene). Держится не меньше LOAD_MIN мс.
// Сцена — картинки блоков (cellIcon) на своих местах; анимации только transform и opacity, поэтому идут и пока
// главный поток занят подъёмом острова или светом. ?load=1…8 — нужная сцена (для проверок).
const LOAD_MIN = 1500;
const LOAD = { el: null, t0: 0, steps: [], i: 0, scene: -1, on: false };

// помощники сцен: список ячеек {x, y, z, k (ключ блока), m (meta), t (когда появиться, с), a (как: drop, grow, pop, on)}
function ldScene() {
  const out = [];
  const add = (x, y, z, k, t, a, m) => { out.push({ x, y, z, k, t, a: a || 'drop', m: m || 0 }); };
  // плита: по диагонали от дальнего угла
  const floor = (x0, z0, x1, z1, y, k, t0, dt) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) add(x, y, z, typeof k === 'function' ? k(x, z) : k, t0 + (x - x0 + z - z0) * dt); };
  return { out, add, floor };
}
const LOAD_SCENES = [
  {
    name: 'Домик', sky: 'day', title: 'Строю домик',
    make() {
      const { out, add, floor } = ldScene();
      floor(0, 0, 5, 5, 0, 'grass', 0, 0.025);
      let t = 0.3;
      for (let y = 1; y <= 2; y++) {
        for (const [x, z] of [[1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [1, 3], [1, 4], [4, 2], [4, 3], [2, 4], [3, 4], [4, 4]]) {
          if (x === 3 && z === 4) continue; // дверь
          const corner = (x === 1 || x === 4) && (z === 1 || z === 4);
          const win = y === 2 && ((x === 4 && z === 2) || (x === 2 && z === 4));
          add(x, y, z, corner ? 'log_oak' : win ? 'glass' : 'planks_oak', t); t += 0.022;
        }
      }
      add(3, 1, 4, 'door', 0.62, 'pop', 4); add(3, 2, 4, 'door', 0.64, 'pop', 4 | UP);
      t = 0.82;
      for (let x = 0; x <= 5; x++) { add(x, 3, 0, 'stairs_roof', t, 'drop', 5); add(x, 3, 5, 'stairs_roof', t + 0.01, 'drop', 4); t += 0.03; }
      for (const x of [1, 4]) for (const z of [1, 2, 3, 4]) add(x, 3, z, 'planks_dark', t);
      t += 0.08;
      for (let x = 0; x <= 5; x++) { add(x, 4, 1, 'stairs_roof', t, 'drop', 5); add(x, 4, 4, 'stairs_roof', t + 0.01, 'drop', 4); t += 0.03; }
      for (const x of [1, 4]) for (const z of [2, 3]) add(x, 4, z, 'planks_dark', t);
      t += 0.08;
      for (let x = 0; x <= 5; x++) { add(x, 5, 2, 'slab_roof', t); add(x, 5, 3, 'slab_roof', t + 0.01); t += 0.03; }
      add(5, 1, 3, 'flower_red', 1.45, 'grow'); add(0, 1, 5, 'tulip', 1.5, 'grow'); add(5, 1, 0, 'bush', 1.42, 'grow'); add(2, 1, 5, 'daisy', 1.55, 'grow');
      return out;
    },
  },
  {
    name: 'Дерево', sky: 'day', title: 'Сажаю дерево',
    make() {
      const { out, add, floor } = ldScene();
      floor(0, 0, 4, 4, 0, (x, z) => ((x === 0 || x === 4) && (z === 0 || z === 4) ? 'sand' : 'grass'), 0, 0.03);
      for (let y = 1; y <= 4; y++) add(2, y, 2, 'log_oak', 0.3 + y * 0.09, 'grow');
      const lv = [];
      for (let y = 3; y <= 6; y++) {
        const r = y <= 4 ? 2 : 1;
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && (y === 4 || r === 1 || (dx + dz + y) % 2)) continue;
          if (y === 6 && dx && dz) continue;
          if (dx === 0 && dz === 0 && y <= 4) continue;
          lv.push([2 + dx, y, 2 + dz, Math.hypot(dx, dz, (y - 4) * 0.8)]);
        }
      }
      lv.sort((a, b) => a[3] - b[3]).forEach(([x, y, z], i) => add(x, y, z, 'leaves_oak', 0.75 + i * 0.012, 'pop'));
      add(4, 1, 2, 'flower_red', 1.3, 'grow'); add(0, 1, 3, 'flower_yellow', 1.36, 'grow'); add(3, 1, 4, 'cornflower', 1.42, 'grow'); add(1, 1, 1, 'tallgrass', 1.25, 'grow'); add(4, 1, 0, 'pumpkin', 1.5, 'drop', 4);
      return out;
    },
  },
  {
    name: 'Фонари', sky: 'night', title: 'Зажигаю фонари',
    make() {
      const { out, add, floor } = ldScene();
      floor(0, 0, 6, 3, 0, (x, z) => (z === 2 ? 'cobble' : 'grass'), 0, 0.02);
      let t = 0.3;
      for (const x of [0, 3, 6]) { add(x, 1, 1, 'fence_oak', t); add(x, 2, 1, 'fence_oak', t + 0.06); add(x, 3, 1, 'lamp', t + 0.12); t += 0.18; }
      add(1, 1, 3, 'flower_yellow', 0.85, 'grow'); add(4, 1, 0, 'bush', 0.9, 'grow'); add(5, 1, 3, 'daisy', 0.95, 'grow'); add(2, 1, 0, 'tallgrass', 0.88, 'grow');
      [0, 3, 6].forEach((x, i) => add(x, 3, 1, 'lamp', 1.0 + i * 0.22, 'on', ON));
      return out;
    },
  },
  {
    name: 'Башня', sky: 'morning', title: 'Поднимаю башню',
    make() {
      const { out, add, floor } = ldScene();
      floor(0, 0, 4, 4, 0, 'grass', 0, 0.025);
      let t = 0.25;
      const ring = [[1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [1, 2]];
      for (let y = 1; y <= 5; y++) {
        for (const [x, z] of ring) { const win = y === 3 && x === 3 && z === 2; add(x, y, z, win ? 'glass' : y === 1 ? 'mossy_cobble' : 'stonebricks', t); t += 0.012; }
        t += 0.05;
      }
      for (const [x, z] of [[1, 1], [3, 1], [1, 3], [3, 3]]) add(x, 6, z, 'stonebricks', t), t += 0.04;
      add(2, 6, 2, 'fence_oak', 1.22); add(2, 7, 2, 'fence_oak', 1.28); add(2, 8, 2, 'fence_oak', 1.34);
      add(3, 8, 2, 'wool_red', 1.45, 'flag');
      add(0, 1, 4, 'torch', 1.4, 'pop'); add(4, 1, 0, 'bush', 1.3, 'grow');
      return out;
    },
  },
  {
    name: 'Сад', sky: 'day', title: 'Разбиваю сад',
    make() {
      const { out, add, floor } = ldScene();
      const pond = (x, z) => x >= 3 && x <= 4 && z >= 1 && z <= 3;
      floor(0, 0, 5, 4, 0, (x, z) => (pond(x, z) ? 'water' : 'grass'), 0, 0.03);
      add(3, 1, 2, 'lily', 0.6, 'pop'); add(4, 1, 1, 'lily', 0.7, 'pop');
      const fl = [['flower_red', 0, 0], ['tulip', 1, 0], ['peony', 2, 0], ['flower_yellow', 0, 1], ['cornflower', 1, 1], ['daisy', 2, 1], ['tulip', 0, 2], ['flower_red', 1, 3], ['daisy', 0, 4], ['cornflower', 2, 4], ['peony', 5, 4], ['flower_yellow', 5, 0]];
      fl.forEach(([k, x, z], i) => add(x, 1, z, k, 0.55 + i * 0.07, 'grow'));
      add(2, 1, 2, 'bush_flower', 1.25, 'grow'); add(5, 1, 2, 'reeds', 1.3, 'grow'); add(4, 1, 4, 'pumpkin', 1.38, 'drop', 4); add(1, 1, 2, 'tallgrass', 1.45, 'grow');
      return out;
    },
  },
  {
    name: 'Сакура', sky: 'sunset', title: 'Сакура зацветает',
    make() {
      const { out, add, floor } = ldScene();
      floor(0, 0, 4, 4, 0, 'grass', 0, 0.025);
      floor(1, 1, 3, 3, 1, 'grass', 0.2, 0.03);
      for (let y = 2; y <= 4; y++) add(2, y, 2, 'log_sakura', 0.35 + y * 0.08, 'grow');
      const lv = [];
      for (let y = 4; y <= 5; y++) {
        const r = y === 4 ? 2 : 1.6;
        for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
          const d = Math.hypot(dx, dz);
          if (d > r + 0.3 || (y === 4 && dx === 0 && dz === 0)) continue;
          lv.push([2 + dx, y, 2 + dz, d + (y - 4)]);
        }
      }
      lv.sort((a, b) => a[3] - b[3]).forEach(([x, y, z], i) => add(x, y, z, 'leaves_sakura', 0.8 + i * 0.014, 'pop'));
      for (const [x, z] of [[0, 3], [4, 1], [1, 4]]) add(x, 1, z, 'carpet_pink', 1.35, 'pop');
      add(4, 1, 4, 'flower_red', 1.42, 'grow');
      return out;
    },
  },  {
    name: 'Зима', sky: 'morning', title: 'Наряжаю ёлку',
    make() {
      const { out, add, floor } = ldScene();
      floor(0, 0, 4, 4, 0, 'grass_snow', 0, 0.028);
      add(2, 1, 2, 'log_spruce', 0.34, 'grow');
      let t = 0.45;
      for (let y = 2; y <= 6; y++) {
        const r = [1.5, 2.3, 1.5, 1.1, 0.5][y - 2];
        for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const d = Math.hypot(dx, dz); if (d > r || (y < 4 && d < 0.5)) continue; add(2 + dx, y, 2 + dz, 'leaves_snow', t, 'pop'); t += 0.012; }
      }
      add(2, 7, 2, 'glow', t + 0.08, 'drop');
      add(4, 1, 3, 'gift_red', 1.28, 'drop'); add(3, 1, 4, 'gift_blue', 1.36, 'drop'); add(0, 1, 4, 'snowman', 1.44, 'drop', 4);
      return out;
    },
  },
  {
    name: 'Пальма', sky: 'day', title: 'Плыву к пальмам',
    make() {
      const { out, add, floor } = ldScene();
      floor(0, 0, 5, 5, 0, (x, z) => (Math.hypot(x - 2, z - 2) < 2.4 ? 'sand' : 'water'), 0, 0.025);
      for (let y = 1; y <= 4; y++) add(2, y, 2, 'log_palm', 0.36 + y * 0.09, 'grow');
      add(2, 5, 2, 'leaves_palm', 0.82, 'pop');
      let t = 0.86;
      for (const r of [1, 2, 3]) for (const [dx, dz] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { add(2 + dx * r, r === 3 ? 4 : 5, 2 + dz * r, 'leaves_palm', t, 'pop'); t += 0.03; }
      add(3, 4, 2, 'coconuts', 1.26, 'pop'); add(3, 1, 3, 'sunbed', 1.32, 'drop', 4); add(1, 1, 3, 'beachball', 1.4, 'drop'); add(0, 1, 2, 'seastar', 1.44, 'pop'); add(5, 1, 5, 'buoy', 1.48, 'pop');
      return out;
    },
  },
];
const LOAD_SKY = {
  day: 'linear-gradient(#5F98DF 0%,#A7CBF2 62%,#D9E9F8 100%)',
  morning: 'linear-gradient(#7FA9E4 0%,#C9DDF3 55%,#F7E3C4 100%)',
  sunset: 'linear-gradient(#4E5FA8 0%,#B27BB2 45%,#F4A36B 82%,#F8C98A 100%)',
  night: 'linear-gradient(#070D22 0%,#15224A 60%,#2A3C6E 100%)',
};

function loadEl() {
  if (LOAD.el) return LOAD.el;
  const el = document.createElement('div');
  el.id = 'load'; el.className = 'load'; el.hidden = true;
  el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div class="ld-sky"></div><div class="ld-scene" aria-hidden="true"></div>'
    + '<div class="ld-foot"><b class="ld-t"></b><div class="ld-bar"><i></i></div><small class="ld-s"></small></div>';
  document.body.appendChild(el);
  return (LOAD.el = el);
}
function loadPickScene() {
  const q = +(new URLSearchParams(location.search).get('load') || 0);
  if (q >= 1 && q <= LOAD_SCENES.length) return q - 1;
  const last = store.get('loadscene', -1);
  let n = Math.floor(Math.random() * LOAD_SCENES.length);
  if (n === last) n = (n + 1 + Math.floor(Math.random() * (LOAD_SCENES.length - 1))) % LOAD_SCENES.length;
  store.set('loadscene', n);
  return n;
}
// нарисовать сцену n в рамке box (w × h пикселей)
function loadDraw(n) {
  const el = loadEl(), S = LOAD_SCENES[n], host = el.querySelector('.ld-scene');
  el.querySelector('.ld-sky').style.background = LOAD_SKY[S.sky];
  el.classList.toggle('night', S.sky === 'night');
  const list = S.make().map((c) => Object.assign(c, { id: BID[c.k] })).filter((c) => c.id);
  const low = window.innerHeight < 500, bw = Math.min(window.innerWidth * (low ? 0.5 : 0.86), 440), bh = Math.min(window.innerHeight * (low ? 0.72 : 0.5), 360);
  // рамка сцены при k = 1
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const c of list) for (const [a, b, d] of [[0, 1, 0], [1, 0, 1], [0, 0, 1], [1, 0, 0]]) {
    const [px, py] = isoP(c.x + a, c.y + b, c.z + d, 1, 0, 0);
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  const k = Math.min(bw / (x1 - x0), bh / (y1 - y0), 58);
  const W0 = (x1 - x0) * k, H0 = (y1 - y0) * k, sz = 96 * k / CELL_K;
  host.style.width = Math.ceil(W0) + 'px'; host.style.height = Math.ceil(H0) + 'px';
  let h = '';
  for (const c of list) {
    const [px, py] = isoP(c.x, c.y, c.z, k, -x0 * k, -y0 * k);
    const z = (c.x + c.y + c.z) * 10 + (c.a === 'on' ? 5 : 0);
    const st = 'left:' + (px - sz / 2).toFixed(1) + 'px;top:' + (py - sz / 2).toFixed(1) + 'px;width:' + sz.toFixed(1) + 'px;z-index:' + z + ';--d:' + c.t.toFixed(2) + 's';
    h += '<img class="ld-b ld-' + c.a + '" alt="" src="' + cellIcon(c.id, c.m) + '" style="' + st + '">';
    if (c.a === 'on') {
      const [gx, gy] = isoP(c.x + 0.5, c.y + 0.5, c.z + 0.5, k, -x0 * k, -y0 * k), r = sz * 1.4;
      h += '<i class="ld-glow" style="left:' + (gx - r / 2).toFixed(1) + 'px;top:' + (gy - r / 2).toFixed(1) + 'px;width:' + r.toFixed(1) + 'px;height:' + r.toFixed(1) + 'px;z-index:' + (z + 1) + ';--d:' + c.t.toFixed(2) + 's"></i>';
    }
  }
  // облака днём, звёзды ночью, лепестки у сакуры
  let sky = '';
  if (S.sky === 'night') for (let i = 0; i < 22; i++) sky += '<i class="ld-star" style="left:' + ((i * 37 + 5) % 100) + '%;top:' + (3 + ((i * 53) % 42)) + '%;--d:' + ((i % 5) * 0.4).toFixed(1) + 's"></i>';
  else for (let i = 0; i < 3; i++) sky += '<i class="ld-cloud" style="top:' + (8 + i * 9) + '%;--d:' + (-i * 5.5) + 's"></i>';
  el.querySelector('.ld-sky').innerHTML = sky;
  if (S.name === 'Сакура') for (let i = 0; i < 9; i++) h += '<i class="ld-petal" style="left:' + (8 + ((i * 29) % 84)) + '%;--d:' + (1.2 + i * 0.37).toFixed(2) + 's"></i>';
  host.innerHTML = h;
  return S;
}
// показать: title — что делаем («Открываю мир»), steps — названия шагов по порядку
function loadShow(title, steps) {
  const el = loadEl();
  LOAD.scene = loadPickScene();
  const S = loadDraw(LOAD.scene);
  el.querySelector('.ld-t').textContent = title || S.title;
  LOAD.steps = steps || []; LOAD.i = 0; LOAD.t0 = now(); LOAD.on = true; LOAD.quiet = false;
  el.classList.remove('out');
  el.hidden = false;
  loadBar(0);
  el.querySelector('.ld-s').textContent = (LOAD.steps[0] || '') + '…';
}
function loadBar(f) { const el = loadEl(); el.querySelector('.ld-bar i').style.transform = 'scaleX(' + clamp(f, 0, 1).toFixed(3) + ')'; }
// следующий шаг: подпись, полоса — и дать странице нарисоваться
async function loadStep(i, part) {
  if (!LOAD.on) return;
  const n = Math.max(1, LOAD.steps.length);
  LOAD.i = i;
  loadBar((i + (part || 0)) / n);
  const s = LOAD.steps[i];
  if (s) loadEl().querySelector('.ld-s').textContent = s + '…';
  // в свёрнутом приложении кадров нет — не ждём их (мир открывается после обновления в фоне)
  await new Promise((r) => { if (document.visibilityState === 'hidden') setTimeout(r, 0); else requestAnimationFrame(() => setTimeout(r, 0)); });
}
// убрать: не раньше LOAD_MIN после показа, плавно
async function loadHide() {
  if (!LOAD.on) return;
  loadBar(1);
  const el = loadEl();
  el.querySelector('.ld-s').textContent = 'Готово';
  const wait = (window.__fastLoad || LOAD.quiet ? 0 : LOAD_MIN) - (now() - LOAD.t0);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  LOAD.on = false;
  el.classList.add('out');
  setTimeout(() => { if (!LOAD.on) { el.hidden = true; el.querySelector('.ld-scene').innerHTML = ''; } }, 360);
}
// сразу убрать (ошибка)
function loadAbort() { LOAD.on = false; const el = loadEl(); el.hidden = true; el.classList.remove('out'); }
