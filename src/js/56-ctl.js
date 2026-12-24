// ===================== Управление (версия 8) =====================
// Камера «Макета» держит под пальцами то место, за которое взялись; прицел с лупой при удержании; заготовку тащат пальцем;
// прицел и кнопки «Поставить» / «Сломать» в «Прогулке»; закреплённые блоки; настройки управления (sht:ctl).
const CTL = { look: 1, pad: 1, lefty: false, scroll: 'auto' }; // скорость взгляда; джойстики 0–2; для левши; прокрутка: auto | zoom | pan
const LOOKS = [[0.6, 'Медленно'], [1, 'Обычно'], [1.5, 'Быстро'], [2.1, 'Быстрее']];
function ctlLoad() {
  const c = store.get('ctl', null) || {};
  if (LOOKS.some((l) => l[0] === c.look)) CTL.look = c.look;
  if ([0, 1, 2].includes(c.pad)) CTL.pad = c.pad;
  CTL.lefty = c.lefty === true;
  if (['auto', 'zoom', 'pan'].includes(c.scroll)) CTL.scroll = c.scroll;
  ST.calmMo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); // без расширения обзора на бегу
  ctlApply();
}
function ctlSave() { store.set('ctl', { ...CTL }); ctlApply(); if (typeof uiMode === 'function') uiMode(); }
function ctlApply() {
  const g = document.getElementById('game'); if (!g) return;
  g.classList.toggle('lefty', CTL.lefty); g.dataset.pad = CTL.pad;
}
// для левши экран зеркальный — и подсказки тоже
const sides = (s) => CTL.lefty && s ? s.replace(/слева|справа/g, (m) => m === 'слева' ? 'справа' : 'слева') : s;
const isTouch = () => (typeof coarse === 'function' && coarse()) || !!ST.touched;

// ---------- камера макета: место под пальцами остаётся под пальцами ----------
// Приближение — подобие с центром в точке A: точка A на экране не сдвигается.
function rayAt(sx, sy) { const cam = camNow(); return { pos: cam.pos, d: screenRay(cam, sx, sy) }; }
// луч из точки экрана до горизонтальной плоскости y; null — почти вдоль земли или в небо
function onPlane(sx, sy, y) {
  const { pos, d } = rayAt(sx, sy);
  if (Math.abs(d[1]) < 0.07) return null;
  const t = (y - pos[1]) / d[1];
  return t > 0 && t < 420 ? [pos[0] + d[0] * t, y, pos[2] + d[2] * t] : null;
}
// за что взялись: блок под точкой экрана, а мимо мира — земля на высоте взгляда
function grabAt(sx, sy) {
  const { cam, d, hit } = hitAt(sx, sy, true);
  if (hit) return [cam.pos[0] + d[0] * hit.t, cam.pos[1] + d[1] * hit.t, cam.pos[2] + d[2] * hit.t];
  return onPlane(sx, sy, CAM.t[1]);
}
function camClamp() {
  CAM.t[0] = clamp(CAM.t[0], -10, W + 10); CAM.t[1] = clamp(CAM.t[1], 0, H + 4); CAM.t[2] = clamp(CAM.t[2], -10, D + 10);
}
// Камера стоит, меняется только точка, вокруг которой она вращается: на той же высоте, что A (или на её глубине).
function retarget(A) {
  if (!A || CAM.mode !== 'orbit') return;
  const c = camNow(), f = camBasis(c.yaw, c.pitch).f;
  const lo = Math.max(ORBIT.dmin, CAM.dist * 0.3), hi = Math.min(ORBIT.dmax, CAM.dist * 2.6), fit = (d) => d >= lo && d <= hi;
  let d = f[1] < -0.18 ? (A[1] - c.pos[1]) / f[1] : 0;
  if (!fit(d)) d = (A[0] - c.pos[0]) * f[0] + (A[1] - c.pos[1]) * f[1] + (A[2] - c.pos[2]) * f[2];
  if (!fit(d)) return;
  const t = [c.pos[0] + f[0] * d, c.pos[1] + f[1] * d, c.pos[2] + f[2] * d];
  if (t[0] < -10 || t[0] > W + 10 || t[1] < 0 || t[1] > H + 4 || t[2] < -10 || t[2] > D + 10) return;
  CAM.t = t; CAM.dist = d;
}
// перед вращением: крутиться вокруг того, что в середине экрана
function retargetMid() { if (CAM.mode === 'orbit' && !CAM.anim) { const { cam, d, hit } = hitAt(R.cv.clientWidth / 2, R.cv.clientHeight / 2, true); if (hit) retarget([cam.pos[0] + d[0] * hit.t, cam.pos[1] + d[1] * hit.t, cam.pos[2] + d[2] * hit.t]); } }
function zoomAt(A, k) {
  const n = clamp(CAM.dist * k, ORBIT.dmin, ORBIT.dmax); k = n / CAM.dist;
  if (A) for (let i = 0; i < 3; i++) CAM.t[i] = A[i] + (CAM.t[i] - A[i]) * k;
  CAM.dist = n; camClamp();
}
// сдвинуть мир так, чтобы точка A снова оказалась под точкой экрана; у самого горизонта — обычный сдвиг
function dragTo(A, sx, sy, dx, dy) {
  const q = A && onPlane(sx, sy, A[1]);
  if (q && Math.hypot(A[0] - q[0], A[2] - q[2]) < CAM.dist * 0.6) { CAM.t[0] += A[0] - q[0]; CAM.t[2] += A[2] - q[2]; camClamp(); } else pan(dx, dy);
}
// кнопки ▲ ▼ (и пробел / C) в макете — поднять и опустить камеру
function camLift(dt) {
  const k = ST.keys, v = (ST.up || k.has('Space') ? 1 : 0) - (ST.down || k.has('KeyC') ? 1 : 0);
  if (!v) return false;
  const y = CAM.t[1]; CAM.anim = null;
  CAM.t[1] = clamp(y + v * dt * clamp(CAM.dist * 0.55, 8, 40), 0, H + 4);
  return CAM.t[1] !== y;
}
// первый раз в новом мире: увидели остров целиком — и подъехали, чтобы блок был крупнее пальца
function nearDist() { return clamp(window.innerHeight / 15.5, 26, 60); }
function camArrive() {
  const d = Math.min(CAM.dist, nearDist()), x = CAM.t[0], z = CAM.t[2];
  if (CAM.mode !== 'orbit') return;
  const t = [x, clamp(groundY(x, z) + 1, 1, H), z];
  if (window.__calm || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { CAM.t = t; CAM.dist = d; need(); } else camTo({ t, dist: d }, 1500);
}
// верх земли или постройки в столбце: листва, стволы и цветы не считаются
function groundY(x, z) {
  const w = G.w; x = clamp(Math.floor(x), 0, W - 1); z = clamp(Math.floor(z), 0, D - 1);
  for (let y = H - 1; y > 0; y--) { const id = w.id[idx(x, y, z)]; if (id === BID.water || (T_SOLID[id] && !isTree(id))) return y; }
  return 0;
}
const isTree = (id) => /^(leaves|log)_/.test(BL[id].key) || BL[id].key === 'cactus';

// ---------- где встать в «Прогулке» ----------
// Туда, куда смотрит макет: с высоты взгляда вниз до пола — внутри дома окажетесь в доме, а не на крыше.
function standAt(x, y, z) {
  const w = G.w, X = Math.floor(x), Z = Math.floor(z);
  if (X < 1 || Z < 1 || X > W - 2 || Z > D - 2) return null;
  const free = (q) => q >= H || (!T_SOLID[getId(w, X, q, Z)] && getId(w, X, q, Z) !== BID.water);
  let q = clamp(Math.floor(y + 0.01), 1, H);
  while (q < H && !(free(q) && free(q + 1))) q++;          // взгляд упёрся в землю — выше, до свободного места
  while (q > 1 && free(q - 1)) q--;                        // висим в воздухе — вниз, до пола
  const id = q > 0 ? getId(w, X, q - 1, Z) : 0;
  return id && id !== BID.water && !isTree(id) ? [X + 0.5, q, Z + 0.5] : null;
}
function standNear(t) {
  t = [clamp(t[0], 1.5, W - 1.5), t[1], clamp(t[2], 1.5, D - 1.5)]; // смотрели мимо мира — с его края
  for (let r = 0; r < 40; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const s = standAt(t[0] + dx, t[1], t[2] + dz);
    if (s) return s;
  }
  const s = spawnNear(t[0], t[2]);
  return [s[0], freeY(s[0], s[1], surfaceY(G.w, s[0], s[1]) + 1), s[1]];
}

// Смотреть — туда, где просторно. Сколько блоков свободно впереди на уровне глаз (листва и вода — тоже стена), не больше 24.
function freeAhead(x, y, z, yaw) {
  const dx = -Math.sin(yaw), dz = -Math.cos(yaw), Y = Math.floor(y + EYE);
  for (let d = 0.25; d < 24; d += 0.25) { const X = Math.floor(x + dx * d), Z = Math.floor(z + dz * d); if (!inb(X, Y, Z)) return 24; const id = getId(G.w, X, Y, Z); if (id === BID.water || T_SOLID[id] || BL[id].solid) return d; }
  return 24;
}
const openAt = (s, yaw) => Math.min(freeAhead(s[0], s[1], s[2], yaw), 1.7 * freeAhead(s[0], s[1], s[2], yaw - 0.3), 1.7 * freeAhead(s[0], s[1], s[2], yaw + 0.3));
// ближайший к yaw поворот, где впереди не меньше OPEN блоков; нет такого — самый просторный: [поворот, сколько свободно]
const OPEN = 8;
function openYaw(s, yaw) {
  let best = [yaw, -1];
  for (let k = 0; k < 16; k++) { const a = yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, d = openAt(s, a); if (d >= OPEN) return [a, d]; if (d > best[1] + 0.5) best = [a, d]; }
  return best;
}
// под открытым небом (кроны не считаются)
function underSky(s) { const x = Math.floor(s[0]), z = Math.floor(s[2]); for (let y = Math.floor(s[1]) + 1; y < H; y++) { const id = getId(G.w, x, y, z); if (id && (id === BID.water || (BL[id].solid && !isTree(id)))) return false; } return true; }
// тесно со всех сторон (яма, чаща) — на улице встать в нескольких шагах, на той же высоте; в доме — остаёмся в комнате
function openSpot(s, yaw) {
  let [a, d] = openYaw(s, yaw), at = s;
  if (d < 6 && underSky(s)) for (let r = 1; r <= 7 && d < OPEN; r++) for (let dz = -r; dz <= r && d < OPEN; dz++) for (let dx = -r; dx <= r && d < OPEN; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const q = standAt(s[0] + dx, s[1], s[2] + dz); if (!q || Math.abs(q[1] - s[1]) > 1 || !underSky(q)) continue;
    const [b, e] = openYaw(q, yaw); if (e > d) { a = b; d = e; at = q; }
  }
  return { at, yaw: a, free: d };
}

// ---------- прицел: удержание пальца ----------
// Подержали палец — над ним лупа; ведёте — цель идёт за пальцем, отпустили — сделано. Второй палец или «Отмена» внизу — передумали.
const AIM_MS = 340, LOUPE = 132;
function aimOn(p) {
  p.aim = true; p.hist = [[now(), p.sx, p.sy]];
  ST.press = { sx: p.sx, sy: p.sy, sec: false, aim: true };
  document.getElementById('game').classList.add('aiming');
  if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) { /* нет вибрации */ }
  updatePreview(); need();
}
function aimMove(p, x, y) {
  const top = document.getElementById('aimx').getBoundingClientRect().top;
  p.off = y > top;
  document.getElementById('game').classList.toggle('aimoff', p.off);
  p.hist.push([now(), x, y]); if (p.hist.length > 40) p.hist.shift();
  ST.press = { sx: x, sy: y, sec: false, aim: true, off: p.off };
  updatePreview(); need();
}
// палец, отрываясь, чуть съезжает: берём место, где он стоял за мгновение до этого
function aimPoint(p) {
  const L = p.hist[p.hist.length - 1], t = now() - 70;
  for (let i = p.hist.length - 1; i >= 0; i--) if (p.hist[i][0] <= t || i === 0) return Math.hypot(p.hist[i][1] - L[1], p.hist[i][2] - L[2]) < 12 ? [p.hist[i][1], p.hist[i][2]] : [L[1], L[2]];
}
function aimOff() { document.getElementById('game').classList.remove('aiming', 'aimoff'); need(); }
// лупа: тот же мир, нарисованный крупнее вокруг пальца
function loupeDraw(cam, opt) {
  const P = ST.press; if (!P || !P.aim || P.off) return;
  const el = document.getElementById('loupe'), n = Math.round(LOUPE * R.dpr), cw = R.cv.clientWidth, ch = R.cv.clientHeight;
  if (el.width !== n) { el.width = n; el.height = n; }
  const d = screenRay(cam, P.sx, P.sy), h = raycast(G.w, cam.pos, d, 300, true), depth = Math.max(1, h ? h.t : CAM.dist);
  const z = clamp(34 / (ch / (2 * Math.tan(cam.fov / 2) * depth)), 1.6, 5.5);
  glFrame(cam, { ...opt, lens: { nx: (P.sx / cw) * 2 - 1, ny: 1 - (P.sy / ch) * 2, zx: z * cw / LOUPE, zy: z * ch / LOUPE, n: Math.min(n, R.cv.width, R.cv.height) } });
  const c = el.getContext('2d'), m = Math.min(n, R.cv.width, R.cv.height);
  c.drawImage(R.cv, 0, R.cv.height - m, m, m, 0, 0, n, n);
  // над пальцем; у верхнего края — сбоку
  const r = LOUPE / 2, safe = 58;
  let x = clamp(P.sx, r + 8, cw - r - 8), y = P.sy - r - 46;
  if (y - r < safe) { y = clamp(P.sy, r + safe, ch - r - 8); x = P.sx > cw / 2 ? P.sx - r - 54 : P.sx + r + 54; x = clamp(x, r + 8, cw - r - 8); }
  el.style.transform = `translate(${Math.round(x - r)}px, ${Math.round(y - r)}px)`;
}
// ---------- пипетка: следующее касание берёт блок ----------
function pickMode(on) {
  ST.pick = !!on; ST.press = null; updatePreview();
  if (on) { sfx('tick'); toast(isTouch() ? 'Коснитесь блока — возьму такой же' : 'Щёлкните блок — возьму такой же', 1800); }
  if (typeof uiPick === 'function') uiPick();
}

// ---------- заготовку тащат пальцем ----------
function bpGrab(sx, sy) {
  const b = G.bp; if (!b || !b.o || b.placed || ST.photo) return null;
  const { cam, d, hit } = hitAt(sx, sy, false), o = b.o, s = b.size;
  // маленькую заготовку легче взять: запас вокруг неё — около 14 px на экране
  const mid = Math.hypot(o[0] + s[0] / 2 - cam.pos[0], o[1] + s[1] / 2 - cam.pos[1], o[2] + s[2] / 2 - cam.pos[2]);
  const e = clamp(14 * 2 * Math.tan(cam.fov / 2) * mid / R.cv.clientHeight, 0.05, 1.5), q = cam.pos;
  if (q[0] > o[0] && q[0] < o[0] + s[0] && q[1] > o[1] && q[1] < o[1] + s[1] && q[2] > o[2] && q[2] < o[2] + s[2]) return null; // стоим внутри — просто смотрим
  const h = rayBox(q, d, [o[0] - e, o[1] - e, o[2] - e, o[0] + s[0] + e, o[1] + s[1] + e, o[2] + s[2] + e]);
  if (!h || (hit && hit.t < h[0] - 1.5) || (CAM.mode === 'walk' && h[0] > 60)) return null;
  const y = q[1] + d[1] * h[0], P = onPlane(sx, sy, d[1] < -0.12 ? y : o[1]);
  return { o0: o.slice(), y: P ? P[1] : 0, P, depth: h[0], ax: 0, az: 0, lx: sx, ly: sy };
}
function bpDrag(g, sx, sy) {
  const b = G.bp; if (!b || !b.o) return;
  const P = g.P && onPlane(sx, sy, g.y);
  let dx, dz;
  if (P && Math.hypot(P[0] - g.P[0], P[2] - g.P[2]) < 200) { dx = P[0] - g.P[0]; dz = P[2] - g.P[2]; } else {
    const c = camNow(), k = 2 * Math.tan(c.fov / 2) * g.depth / R.cv.clientHeight, u = (sx - g.lx) * k, v = (g.ly - sy) * k * 1.6, s = Math.sin(c.yaw), q = Math.cos(c.yaw);
    dx = q * u - s * v; dz = -s * u - q * v;
  }
  bpSlide(Math.round(g.o0[0] + dx), Math.round(g.o0[2] + dz));
}
// коснулись места: на дереве заготовка не повиснет — встанет на землю под ним, на цветке — на землю под цветком
function bpOn(h) {
  const w = G.w; let y = h.y, id = getId(w, h.x, y, h.z);
  while (y > 1 && id !== BID.water && (!T_SOLID[id] || isTree(id))) id = getId(w, h.x, --y, h.z);
  bpAt(h.x, y, h.z);
}
// заготовка на земле впереди: в прогулке — в нескольких шагах, чтобы была видна целиком; в макете — там, куда смотрит камера
function bpAhead() {
  const b = G.bp, s = b.size, p = CAM.p, walk = CAM.mode === 'walk', r = walk ? Math.max(s[0], s[2]) / 2 + 3 + s[1] * 0.5 : 0;
  const x = clamp((walk ? p.x - Math.sin(CAM.wyaw) * r : CAM.t[0]) | 0, 0, W - 1), z = clamp((walk ? p.z - Math.cos(CAM.wyaw) * r : CAM.t[2]) | 0, 0, D - 1);
  bpAt(x, groundY(x, z), z);
}
// поставить угол в столбец (x, z): по высоте — на землю под серединой, плюс то, что подняли стрелками
function bpSlide(x, z) {
  const b = G.bp, s = b.size;
  x = clamp(x, 0, Math.max(0, W - s[0])); z = clamp(z, 0, Math.max(0, D - s[2]));
  if (x === b.o[0] && z === b.o[2]) return;
  const y = clamp(groundY(x + s[0] / 2, z + s[2] / 2) + 1 - (bpGet(b.id).sink || 0) + (b.up || 0), 1, Math.max(1, H - s[1]));
  const from = b.o; b.o = [x, y, z];
  if (b.cells.length <= 900) { bpQuiet(); return; }
  // большую постройку пока только сдвигаем на экране; пересчитаем, когда палец остановится
  const g = R.ghostOff || [0, 0, 0]; R.ghostOff = [g[0] + x - from[0], g[1] + y - from[1], g[2] + z - from[2]];
  clearTimeout(bpSlide.t); bpSlide.t = setTimeout(bpQuiet, 140); need();
}
// пересобрать подсказку, не перерисовывая панель
function bpQuiet() { clearTimeout(bpSlide.t); const f = G.onBp; G.onBp = null; try { bpRefresh(); } finally { G.onBp = f; } R.ghostOff = null; R.ghostDirty = true; need(); }
function bpDrop() { if (!G.bp) return; if (R.ghostOff) bpQuiet(); saveSoon(true); if (typeof uiBp === 'function') uiBp(); }

// ---------- «Поставить» и «Сломать» в прогулке ----------
const scrMid = () => [R.cv.clientWidth / 2, R.cv.clientHeight / 2];
const crossOn = () => CAM.mode === 'walk' && !ST.photo && !ST.ride && !ST.locked && isTouch();
function actBind(id, sec) {
  const el = document.getElementById(id); let pid = null;
  const inside = (e) => { const r = el.getBoundingClientRect(); return e.clientX > r.left - 16 && e.clientX < r.right + 16 && e.clientY > r.top - 16 && e.clientY < r.bottom + 16; };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); pid = e.pointerId; ST.act = sec; el.classList.add('held'); try { el.setPointerCapture(pid); } catch (er) { /* не страшно */ } updatePreview(); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; const s = inside(e) ? sec : null; if (s !== ST.act) { ST.act = s; el.classList.toggle('held', !!s); updatePreview(); } });
  const up = (e) => {
    if (e.pointerId !== pid) return;
    pid = null; const go = ST.act === sec && e.type === 'pointerup'; ST.act = null; el.classList.remove('held');
    if (go && crossOn()) { const m = scrMid(); if (ST.pick) { pickAt(m[0], m[1]); pickMode(false); } else actAt(m[0], m[1], sec); if (typeof tip === 'function') tip('acts'); }
    updatePreview();
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
// что под прицелом: рамка и значок кнопки (дверь, рычаг, житель — рука вместо кубика)
function crossLook(t) {
  const m = scrMid(), { cam, d, hit } = hitAt(m[0], m[1], ST.act === 'brk');
  const gh = G.bp && G.bp.placed ? raycastGhost(cam.pos, d, 9, hit ? hit.t : undefined) : null;
  if (t - (ST.crossT || 0) > 110) {
    ST.crossT = t; const a = planAt(m[0], m[1], 'put'), hand = !!a && (a.kind === 'use' || a.kind === 'ent');
    if (hand !== ST.crossHand) { ST.crossHand = hand; if (typeof uiActs === 'function') uiActs(); }
  }
  return gh ? selBoxOf(gh) : selBoxOf(hit);
}

// ---------- нижняя панель: закрепить блок ----------
const PINS_MAX = 8;
function pinFlip(k) {
  const id = ST.hotbar[k]; if (!id) return;
  if (ST.pins.has(id)) { ST.pins.delete(id); toast(BL[id].name + ': откреплён', 1300); } else {
    const n = ST.hotbar.filter((x) => ST.pins.has(x)).length;
    if (n >= PINS_MAX) { toast('Закрепить можно до ' + PINS_MAX + ' блоков — одно место остаётся для новых', 2400); sfx('deny'); return; }
    ST.pins.add(id); toast(BL[id].name + ': закреплён, останется на месте', 1600);
  }
  sfx('tick'); uiHotbar(); saveSoon(true);
}
// новый блок — на первое незакреплённое место; остальные незакреплённые сдвигаются, самый давний уходит
function slotPut(id) {
  const free = []; for (let k = 0; k < 9; k++) if (!ST.pins.has(ST.hotbar[k])) free.push(k);
  if (!free.length) free.push(8);
  for (let j = free.length - 1; j > 0; j--) ST.hotbar[free[j]] = ST.hotbar[free[j - 1]];
  ST.hotbar[free[0]] = id;
  return free[0];
}
function slotStep(d) { ST.slot = (ST.slot + d + 9) % 9; ST.rot = 0; if (ST.tool !== 'place') ST.tool = 'place'; uiHotbar(); updatePreview(); toast(BL[ST.hotbar[ST.slot]].name, 700); }

// ---------- мышь и трекпад ----------
// Колёсико — приблизить к месту под мышью. Два пальца на трекпаде — двигать мир, щипок — приблизить.
// Что это было, решаем по первому событию жеста и до конца жеста не меняем.
const WH = { t: 0, kind: '', acc: 0 };
function wheelKind(e) {
  if (e.ctrlKey) return 'zoom';
  if (CTL.scroll !== 'auto') return CTL.scroll;
  if (e.deltaMode) return 'zoom';
  return Math.abs(e.deltaX) > 0 || (Number.isInteger(e.deltaY) && Math.abs(e.deltaY) < 40) ? 'pan' : 'zoom';
}
function onWheel(e) {
  e.preventDefault();
  if (!G.w || ST.photo && CAM.mode === 'walk') return;
  const t = now(), dy = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
  if (CAM.mode === 'walk') { // прокрутка в прогулке — следующий или прошлый блок
    if (t - WH.t > 260) WH.acc = 0;
    WH.t = t; WH.acc += Math.abs(dy) >= 90 ? Math.sign(dy) * 60 : dy;
    if (Math.abs(WH.acc) >= 50 && !ST.ride) { const s = Math.sign(WH.acc); WH.acc = 0; slotStep(s); }
    return;
  }
  if (t - WH.t > 220 || e.ctrlKey !== WH.pinch) { WH.kind = wheelKind(e); WH.pinch = e.ctrlKey; WH.A = null; }
  WH.t = t; CAM.anim = null;
  if (WH.kind === 'pan') pan(-e.deltaX, -dy);
  else { if (!WH.A) { WH.A = grabAt(e.clientX, e.clientY); retarget(WH.A); } zoomAt(WH.A, Math.exp(clamp(dy, -240, 240) * (e.ctrlKey ? 0.01 : 0.0015))); }
  need(); saveSoon();
}
// Mac в прогулке: первый клик захватывает мышь, Esc отпускает. Браузер не умеет (iPad с мышью) — клик действует как обычно.
const canLock = () => CAM.mode === 'walk' && !ST.photo && !ST.lockBad && !!R.cv.requestPointerLock && !G.area && !(G.bp && !G.bp.placed);
// панель внизу, в которой надо нажимать мышью: область, таймер или вагонетка, заготовка до «Строить» — тогда мышь отпускаем
const panelKind = () => G.area ? 'a' : ST.ride || UI.ctx ? 'c' : G.bp && !G.bp.placed ? 'b' : '';
function panelMouse() { const k = panelKind(); if (k && k !== UI.pkind && document.pointerLockElement) document.exitPointerLock(); UI.pkind = k; }
function requestLock() {
  const cv = R.cv; if (!cv || !cv.requestPointerLock) { ST.lockBad = true; return; }
  const no = () => { if (!ST.lockEver) ST.lockBad = true; };
  try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(no); } catch (er) { no(); }
}
function onLock() {
  ST.locked = document.pointerLockElement === R.cv;
  if (ST.locked && !canLock()) { document.exitPointerLock(); return; }
  if (ST.locked) { ST.lockEver = true; ST.hover = null; if (typeof tip === 'function') tip('lock'); }
  document.documentElement.classList.toggle('locked', ST.locked);
  if (typeof uiMode === 'function') uiMode();
  updatePreview(); need();
}

// ---------- «Меню → Управление» ----------
function showControls() {
  const t = isTouch(), opts = (act, list, on) => '<div class="opts o' + list.length + '">' + list.map(([v, n]) => '<button type="button" data-act="' + act + '" data-v="' + v + '" class="' + (v === on ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
  let h = head('Управление');
  h += '<div class="cat">Скорость взгляда</div>' + opts('cLook', LOOKS, CTL.look);
  if (t) h += '<div class="cat">Джойстики</div>' + opts('cPad', [[0, 'Меньше'], [1, 'Обычные'], [2, 'Больше']], CTL.pad);
  if (!t || matchMedia('(any-pointer: fine)').matches) h += '<div class="cat">Два пальца на трекпаде и колёсико</div>' + opts('cScroll', [['auto', 'Сама'], ['pan', 'Двигать'], ['zoom', 'Приблизить']], CTL.scroll) + '<p class="note">«Сама»: колёсико мыши приближает, два пальца на трекпаде двигают мир. Щипок приближает всегда.</p>';
  h += '<div style="margin-top:14px"></div>';
  if (t) h += swRow('cLefty', ICO.hand, 'Для левши', CTL.lefty, 'Ходить — правой рукой, смотреть и ставить — левой')
    + swRow('joyorb', ICO.joy, 'Джойстики в макете', ST.joyOrbit !== false, 'Один сдвигает мир, другой вращает и наклоняет');
  h += swRow('autojump', ICO.jump, 'Автопрыжок', ST.autoJump !== false, 'В прогулке сам запрыгивает на ступеньку');
  openSheet('controls', h);
}
function onAct8(act, el) {
  const pick = () => { for (const b of el.parentElement.children) b.classList.toggle('on', b === el); sfx('tick'); ctlSave(); };
  switch (act) {
    case 'controls': showControls(); return true;
    case 'cLook': CTL.look = +el.dataset.v; pick(); return true;
    case 'cPad': CTL.pad = +el.dataset.v; pick(); return true;
    case 'cScroll': CTL.scroll = el.dataset.v; pick(); return true;
    case 'cLefty': CTL.lefty = !CTL.lefty; flip(el, CTL.lefty); ctlSave(); return true;
    case 'pickm': pickMode(!ST.pick); return true;
    case 'bpfine': UI.fine = !UI.fine; UI.fill = false; uiBp(); return true;
    case 'bpmore': if (UI.more && UI.fine) UI.fine = false; else { UI.more = !UI.more; UI.fine = false; } UI.fill = false; uiBp(); return true; // из «Точно» — назад к кнопкам
  }
  return false;
}
