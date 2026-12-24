// ===================== Экраны: список миров, игра, окна =====================
let SCREEN = 'home';
const UI = { sheet: null, kind: '', newType: 'island', imp: null };
const ICO = {
  place: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 20 8v8l-8 4.5L4 16V8z"/><path d="M4 8l8 4.5L20 8M12 12.5V20.5"/></svg>',
  brk: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4.5 19.5 9.5M17 7l-9.5 9.5M6 15l3 3M4 20l3.5-1.5L5.5 16.5z"/><path d="M13 3.5c2.5-.6 5 .2 7.5 2.5-1.6-.6-3.4-.6-5 .5"/></svg>',
  dots: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/></svg>',
  x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  rot: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg>',
  prev: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>',
  next: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  glow: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.5 16 9.8v4.4L12 16.5 8 14.2V9.8z"/><path d="M12 2.5v2.5M12 19v2.5M3.8 7.2 6 8.4M18 15.6l2.2 1.2M3.8 16.8 6 15.6M18 8.4l2.2-1.2"/></svg>',
  layers: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 21 8.5 12 13 3 8.5z"/><path d="M3 12.5 12 17l9-4.5M3 16.5 12 21l9-4.5"/></svg>',
  moon: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  sound: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  joy: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="14" r="4.5"/><circle cx="17" cy="14" r="4.5"/><circle cx="7" cy="14" r="1.6"/><circle cx="17" cy="14" r="1.6"/><path d="M7 6v3.5M17 6v3.5"/></svg>',
  jump: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 17h4l3-7 3 7h4"/><path d="M12 3v4"/></svg>',
  file: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg>',
  pen: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z"/></svg>',
  trash: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M10 4h4M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>',
  help: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8M12 17.2v.1"/></svg>',
  open: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  mats: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" fill="#3D8BFF" stroke="none"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" fill="#FFC21A" stroke="none"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" fill="#36C46A" stroke="none"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" fill="#E85BD8" stroke="none"/></svg>',
  ar: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  move: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>',
  more: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.6"/></svg>',
  ctl: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>',
  hand: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12.5V5.2a1.6 1.6 0 0 1 3.2 0V11m0-1.6a1.6 1.6 0 0 1 3.2 0V11m0-.6a1.6 1.6 0 0 1 3.2 0v4.4c0 3.6-2.3 6-5.6 6-2.7 0-4.1-1.2-5.3-3.2L4.4 14a1.6 1.6 0 0 1 2.6-1.8l1 1.2"/></svg>',
  pick: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 6.8l4 4M14.6 5.4l1.5-1.5a2.3 2.3 0 0 1 3.3 0l.7.7a2.3 2.3 0 0 1 0 3.3l-1.5 1.5zM13.4 8.4L5.6 16.2 4 20l3.8-1.6 7.8-7.8"/></svg>',
  pin: '<svg class="pn" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 5V3.8a3 3 0 0 1 6 0V5h.6v5.4H2.4V5zm1.4 0h3.2V3.8a1.6 1.6 0 0 0-3.2 0z" fill="currentColor"/></svg>',
  hi: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14M12 20V8M7 13l5-5 5 5"/></svg>',
  theme: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
};
const coarse = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);

// ---------- окна ----------
function sheetOpen() { return !!UI.sheet; }
function openSheet(kind, html, wide) {
  const sh = $('#sheet');
  sh.className = 'sheet' + (wide ? ' wide' : '');
  sh.innerHTML = '<div class="grab"></div>' + html; sh.style.minHeight = '';
  sh.hidden = false; $('#veil').hidden = false;
  sh.scrollTop = 0;
  UI.sheet = kind; UI.kind = kind; UI.openAt = now();
  ST.keys.clear(); padReset();
  if (document.pointerLockElement) { ST.relock = true; document.exitPointerLock(); }
  const inp = sh.querySelector('input[autofocus]');
  if (inp && !coarse()) setTimeout(() => inp.focus(), 50);
  lazyIcons();
}
// раздел или поиск укоротил список — окно не прыгает, кнопки остаются под пальцем
function keepHeight() { const sh = $('#sheet'); if (!sh.style.minHeight) sh.style.minHeight = 'min(' + sh.offsetHeight + 'px, 84vh)'; }
function closeSheet() {
  if (!UI.sheet) return;
  $('#sheet').hidden = true; $('#veil').hidden = true; $('#sheet').innerHTML = '';
  UI.sheet = null;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  // окно закрыли — мышь снова у взгляда (если следом не появилась панель, в которой надо нажимать)
  if (ST.relock) { ST.relock = false; setTimeout(() => { if (!UI.sheet && SCREEN === 'game' && !panelKind() && canLock()) requestLock(); }, 30); }
  need();
}
const head = (title) => '<div class="sh-h"><h2>' + esc(title) + '</h2><button type="button" class="ib" data-act="close" aria-label="Закрыть">' + ICO.x + '</button></div>';
let toastT = 0;
function toast(msg, ms) {
  const el = $('#toast');
  el.textContent = msg; el.hidden = false;
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(toastT);
  toastT = setTimeout(() => { el.hidden = true; }, ms || 2200);
}

// ---------- список миров ----------
function fmtDate(t) {
  const d = new Date(t), n = new Date();
  const hm = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === n.toDateString()) return 'сегодня, ' + hm;
  const y = new Date(n); y.setDate(n.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'вчера, ' + hm;
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' });
}
function renderHome() {
  const l = worlds(), el = $('#worlds');
  if (!l.length) {
    el.innerHTML = '<div class="empty"><b>Здесь будут ваши миры</b>Нажмите «Новый мир» — остров, горы, пустыня, архипелаг, пещеры или ровный участок для стройки.</div>';
    return;
  }
  el.innerHTML = l.map((w) => '<div class="wcard">'
    + '<div class="th">' + (w.thumb ? '<img src="' + w.thumb + '" alt="">' : '<img class="ph" src="' + blockIcon(BID[wType(w).icon]) + '" alt="">') + '</div>'
    + '<div class="wi"><div class="wn">' + esc(w.name) + '</div><div class="wm">' + wType(w).name + (w.dim === 160 ? ', большой' : '') + ' · ' + fmtDate(w.updated || w.created) + '</div></div>'
    + '<button type="button" class="open" data-act="open" data-id="' + esc(w.id) + '" aria-label="Открыть мир ' + esc(w.name) + '"></button>'
    + '<button type="button" class="more" data-act="wmenu" data-id="' + esc(w.id) + '" aria-label="Действия с миром ' + esc(w.name) + '">' + ICO.dots + '</button>'
    + '</div>').join('');
}
function showHome() {
  SCREEN = 'home';
  stopLoop(); ambStop();
  closeSheet();
  if (document.pointerLockElement) document.exitPointerLock();
  $('#game').hidden = true; $('#home').hidden = false;
  document.documentElement.classList.remove('in-game');
  renderHome();
}

// ---------- открыть мир ----------
// Пока открывается — загрузочный экран (72-load.js) с шагами. cont — продолжаем экран создания мира (шаги уже идут).
let glTried = false;
const OPEN_STEPS = ['Достаю блоки', 'Включаю свет', 'Собираю мир'];
// quiet — возврат после обновления в фоне: экран загрузки не держим ни секунды лишней.
async function openWorld(id, cont, quiet) {
  const info = worldInfo(id);
  if (!info) return;
  if (SV.id && SV.id !== id) await saveNow();
  const base = cont ? cont.base : 0;
  if (!cont) loadShow(info.name, OPEN_STEPS);
  if (quiet) LOAD.quiet = true;
  SCREEN = 'game'; bpWarm();
  closeSheet();
  $('#home').hidden = true; $('#game').hidden = false;
  document.documentElement.classList.add('in-game');
  if (!glTried) {
    glTried = true;
    let ok = false;
    try { ok = glInit($('#cv')); } catch (e) { ok = false; }
    if (!ok) { R.ok = false; }
  }
  if (!R.ok) { loadAbort(); showHome(); toast('Это устройство не показывает 3D (WebGL) — игра здесь не откроется', 6000); return; }
  await loadStep(base);
  let w;
  try { w = await loadWorld(id); } catch (e) { loadAbort(); showHome(); toast('Не получилось открыть мир: ' + e.message, 6000); return; }
  await loadStep(base + 1);
  updatePower(w);
  relightAll(w);
  G.w = w; G.undo.length = 0; G.redo.length = 0; G.timers.clear(); G.bp = null; G.ghost.clear(); G.ev = []; UI.ctx = null; setAreaBox(null); $('#game').classList.remove('photo'); $('#phbar').hidden = true;
  G.dirty.clear();
  glWorldSize();
  for (let k = 0; k < NCX * NCY * NCZ; k++) G.dirty.add(k);
  R.ghostDirty = true;
  SV.id = id;
  applyView(info.view);
  glResize();
  // куски мира — порциями, чтобы полоса загрузки двигалась
  const all = G.dirty.size;
  await loadStep(base + 2);
  while (G.dirty.size) {
    glRemesh(camNow().pos, 45);
    if (G.dirty.size) await loadStep(base + 2, 1 - G.dirty.size / all);
  }
  uiHotbar(); uiMode();
  need();
  startLoop();
  store.set('last', id); store.set('inGame', true);
  await loadHide();
  if (!info.view) camArrive(); // новый мир: показали целиком — и подъехали ближе
  setTimeout(() => tip('start'), 600);
}
// создать мир и сразу открыть — один загрузочный экран на всё
async function createAndOpen(name, type, dim) {
  const cs = [...WORLD_TYPES[type].cs, 'Сохраняю мир'];
  loadShow(name, [...cs, ...OPEN_STEPS]);
  let r;
  try { r = await createWorld(name, type, dim, loadStep); } catch (e) { loadAbort(); throw e; }
  closeSheet();
  await openWorld(r.id, { base: cs.length });
}
async function leaveWorld() {
  standUp(true); ctxHide(); G.area = null; setAreaBox(null);
  if (SV.id) await saveNow(true);
  SV.id = null; store.set('inGame', false);
  G.w = null; G.bp = null; G.ghost.clear();
  showHome();
}

// ---------- нижняя панель ----------
function uiHotbar() {
  if (SCREEN !== 'game') return;
  const vw = window.innerWidth - 20;
  // размер ячейки; на узком экране видно часть, остальное — листать вбок (край следующей ячейки выглядывает)
  const side = vw <= 430 ? 50 : 56, slot = vw <= 430 ? 44 : vw < 700 ? 50 : 54, gap = vw <= 430 ? 3 : 5, step = slot + gap;
  const room = vw - 2 * side - 2 * 8, all = 9 * step + 10 - gap, hb = $('#hotbar'), sl = hb.scrollLeft;
  hb.classList.toggle('scr', all > room);
  hb.style.setProperty('--slot', slot + 'px'); hb.style.gap = gap + 'px';
  hb.style.maxWidth = all > room ? Math.floor(room) + 'px' : '';
  let h = '';
  for (let k = 0; k < 9; k++) {
    const id = ST.hotbar[k];
    h += '<button type="button" class="slot' + (k === ST.slot && ST.tool === 'place' ? ' on' : '') + (ST.pins.has(id) ? ' pin' : '') + '" role="option" aria-selected="' + (k === ST.slot) + '" data-slot="' + k + '" aria-label="' + esc(BL[id].name) + (ST.pins.has(id) ? ', закреплён' : '') + '" title="' + esc(BL[id].name) + (coarse() ? '' : ST.pins.has(id) ? ' — правый клик: открепить' : ' — правый клик: закрепить') + '"><img src="' + blockIcon(id) + '" alt="">' + (ST.pins.has(id) ? ICO.pin : '') + (coarse() ? '' : '<span class="k">' + (k + 1) + '</span>') + '</button>';
  }
  hb.innerHTML = h;
  hb.scrollLeft = sl;
  // выбранный блок всегда на виду
  if (all > room && (ST.slot !== UI.slotSeen || UI.slotId !== ST.hotbar[ST.slot])) {
    const x = ST.slot * step, w = hb.clientWidth;
    if (x < hb.scrollLeft + 5 || x + step > hb.scrollLeft + w) hb.scrollTo({ left: clamp(x - (w - step) / 2, 0, all), behavior: 'auto' });
  }
  UI.slotSeen = ST.slot; UI.slotId = ST.hotbar[ST.slot];
  const bt = $('#bTool');
  bt.innerHTML = ST.tool === 'place' ? ICO.place : ICO.brk;
  bt.classList.toggle('brk', ST.tool === 'break');
  bt.setAttribute('aria-label', ST.tool === 'place' ? 'Сейчас: ставить. Нажмите, чтобы ломать' : 'Сейчас: ломать. Нажмите, чтобы ставить');
  bt.title = ST.tool === 'place' ? 'Ставить (B — ломать)' : 'Ломать (B — ставить)';
  uiRot(); uiPick(); uiActs();
}
function uiPick() { const b = $('#bPick'); if (b) { b.classList.toggle('on', !!ST.pick); b.setAttribute('aria-pressed', !!ST.pick); } }
// кнопки прогулки: под прицелом дверь или рычаг — вместо кубика рука
function uiActs() {
  const p = $('#bPut'); if (!p) return;
  const hand = ST.crossHand && !ST.pick, k = ST.pick ? 'pick' : hand ? 'hand' : 'place';
  if (p.dataset.k !== k) { p.dataset.k = k; p.innerHTML = ICO[k]; p.setAttribute('aria-label', k === 'place' ? 'Поставить' : k === 'hand' ? 'Нажать' : 'Взять такой же'); }
  if (!$('#bBrk').firstChild) $('#bBrk').innerHTML = ICO.brk;
}
// ↻ — только у блоков, которые «смотрят» на игрока; цифра — сколько раз повернули
function uiRot() {
  const b = $('#bRot'); if (!b) return;
  const show = SCREEN === 'game' && ST.tool === 'place' && faced(ST.hotbar[ST.slot]) && !(G.bp && !G.bp.placed);
  b.hidden = !show;
  $('#rotV').textContent = !ST.rot ? '' : ST.hotbar[ST.slot] === BID.piston ? ST.rot : ST.rot * 90 + '°';
  b.classList.toggle('on', !!ST.rot);
}
function uiTop() { const b = $('#bTop'); if (b) { b.hidden = CAM.mode !== 'orbit'; b.classList.toggle('on', CAM.mode === 'orbit' && isTop()); } }
// кнопки полёта не должны прятаться под панелью заготовки (на телефоне стоя панель во всю ширину)
function fixWalkpad() {
  const bp = $('#bppanel');
  for (const wp of [$('#walkpad'), $('#acts')]) {
    wp.style.bottom = ''; wp.classList.remove('wrow');
    if (wp.hidden || bp.hidden) continue;
    const a = wp.getBoundingClientRect(), b = bp.getBoundingClientRect();
    if (a.left < b.right && a.right > b.left && a.bottom > b.top && a.top < b.bottom) wp.style.bottom = Math.ceil(window.innerHeight - b.top + 10) + 'px';
    // на маленьком телефоне над высокой панелью тесно — кнопки в один ряд
    if (wp.getBoundingClientRect().top < $('.g-side').getBoundingClientRect().bottom + 8) wp.classList.add('wrow');
  }
}
function uiMode() {
  if (SCREEN !== 'game') return;
  for (const b of document.querySelectorAll('.seg button')) b.classList.toggle('on', b.dataset.v === CAM.mode);
  const walk = CAM.mode === 'walk';
  const touch = coarse() || ST.touched;
  const pads = touch && (walk || ST.joyOrbit !== false);
  // в прогулке — прыжок и полёт, в макете — поднять и опустить камеру
  const wp = $('#walkpad'), cross = crossOn();
  wp.hidden = !pads || !!ST.ride; wp.classList.toggle('orb', !walk);
  $('#acts').hidden = !cross;
  $('#bBrk').hidden = !!G.area || !!(G.bp && !G.bp.placed);
  $('#joyL').hidden = !pads || !!(ST.ride && ST.ride.kind !== 'boat'); $('#joyR').hidden = !pads; // сидя и в вагонетке идти некуда
  $('#game').classList.toggle('pads', pads);
  if (!pads && (ST.pad.L || ST.pad.R)) padReset();
  $('#cross').hidden = !(walk && (ST.locked || cross));
  const fly = walk && CAM.p.fly;
  $('#bDown').hidden = walk && !fly;
  const fb = document.querySelector('[data-act="fly"]');
  fb.classList.toggle('on', fly); fb.hidden = !walk;
  $('#bUp').classList.toggle('big', walk);
  $('#bUp').setAttribute('aria-label', walk ? (fly ? 'Вверх' : 'Прыжок') : 'Камеру выше'); $('#bDown').setAttribute('aria-label', walk ? 'Вниз' : 'Камеру ниже');
  document.querySelector('[data-act="undo"]').disabled = !G.undo.length;
  document.querySelector('[data-act="redo"]').disabled = !G.redo.length;
  uiBp();
  uiTop(); uiRot();
}
// панель внизу: область, «сижу / еду», таймер и нота, вагонетка — или заготовка
function uiBp() {
  uiBp0();
  fixPads();
  fixWalkpad();
}
// панель заготовки не должна закрывать джойстики (на телефоне стоя она во всю ширину) — тогда она встаёт над ними
function fixPads() {
  const bp = $('#bppanel');
  bp.style.bottom = '';
  if (bp.hidden) return;
  const b = bp.getBoundingClientRect();
  let top = Infinity;
  for (const k of ['#joyL', '#joyR']) { const el = $(k); if (el.hidden) continue; const a = el.getBoundingClientRect(); if (a.left < b.right && a.right > b.left && a.bottom > b.top && a.top < b.bottom) top = Math.min(top, a.top); }
  if (top < Infinity) bp.style.bottom = Math.ceil(window.innerHeight - top + 10) + 'px';
}
function uiBp0() {
  const el = $('#bppanel'), b = G.bp;
  el.className = 'bppanel'; panelMouse();
  if (SCREEN === 'game' && G.w && !ST.photo) {
    if (G.area) { el.hidden = false; el.classList.add('areap'); areaPanel(el); return; }
    if ((ST.ride || UI.ctx) && ctxPanel(el)) { el.hidden = false; el.classList.add('ctxp'); return; }
  }
  if (!b || SCREEN !== 'game') { el.hidden = true; return; }
  const def = bpGet(b.id);
  el.hidden = false;
  const slim = window.innerWidth <= 520 || window.innerHeight <= 500; // телефон: всё в одну строку, остальное — под «Точно» и «⋯»
  el.classList.toggle('slim', slim); el.classList.toggle('wide', !slim);
  const B = (act, ico, name, o) => '<button type="button" class="gb' + (o && o.on ? ' on' : '') + (o && o.cls ? ' ' + o.cls : '') + '" data-act="' + act + '"' + (o && o.off ? ' disabled' : '') + (o && o.exp !== undefined ? ' aria-expanded="' + !!o.exp + '"' : '') + ' aria-label="' + name + '" title="' + (o && o.t || name) + '">' + ico + '</button>';
  const matBtn = '<button type="button" class="gb mt" data-act="bpmat" aria-label="Материалы" title="Материалы: какие блоки нужны, свои блоки">' + ICO.mats + '<span>Материалы</span></button>';
  const x = B('bpx', ICO.x, 'Убрать заготовку', { cls: 'px' });
  // «Точно»: стрелки — сдвинуть на клетку, пока не поставлен ни один блок по подсказке. «Вперёд» — от вас
  const can = !!b.o && bpMovable(), fine = can ? B('bpfine', ICO.move, 'Точно: сдвинуть стрелками', { on: UI.fine, exp: UI.fine }) : '';
  const mv = !can || !UI.fine ? '' : '<div class="bpmv"><span>Сдвинуть на клетку</span>'
    + [['l', 'Влево', 270], ['f', 'Дальше от вас', 0], ['b', 'Ближе к вам', 180], ['r', 'Вправо', 90]].map(([d, n, a]) => '<button type="button" class="gb" data-act="bpmv" data-d="' + d + '" aria-label="' + n + '" title="' + n + ' (стрелки)" style="--a:' + a + 'deg">' + ICO.ar + '</button>').join('')
    + '<button type="button" class="gb" data-act="bpmv" data-d="u" aria-label="Выше" title="Выше (PgUp)">' + ICO.hi + '</button>'
    + '<button type="button" class="gb dn" data-act="bpmv" data-d="d" aria-label="Ниже" title="Ниже (PgDn)">' + ICO.hi + '</button></div>';
  if (!b.placed) {
    el.innerHTML = (slim ? '' : '<div class="bt"><b>' + esc(def.name) + '</b><small>' + (b.o ? (coarse() ? 'Тащите пальцем на место' : 'Тащите мышью на место') : 'Коснитесь места') + '</small></div>')
      + B('bprot', ICO.rot, 'Повернуть', { t: 'Повернуть (R)' })
      + B('bpmir', ICO.mir, 'Отразить', { on: b.mir, t: 'Отразить слева направо' })
      + matBtn + fine
      + '<button type="button" class="go" data-act="' + (def.clip ? 'clipput' : 'bpgo') + '"' + (b.o ? '' : ' disabled style="opacity:.45"') + '>' + (def.clip ? 'Поставить' : slim ? 'Строить' : 'Строить здесь') + '</button>'
      + x + mv;
    return;
  }
  const total = b.cells.length, left = bpLeft(), L = bpLayers();
  if (!left) {
    el.innerHTML = '<div class="bt fin"><b>' + esc(def.name) + (slim ? '' : ': построено!') + '</b><small>' + (slim ? 'Построено · ' + total + ' ' + plural(total, 'блок', 'блока', 'блоков') : 'Все ' + total + ' блоков на месте') + '</small><div class="bar"><i style="width:100%"></i></div></div>'
      + '<button type="button" class="go" data-act="bpx">Готово</button>';
    return;
  }
  const ll = bpLeft(b.layer), tools = B('bpdown', ICO.next, 'Слой ниже', { off: !b.layer })
    + B('bpup', ICO.prev, 'Слой выше', { off: b.layer >= L - 1 })
    + B('bpall', ICO.layers, 'Показать все слои', { on: b.all, t: 'Все слои' })
    + B('bphl', ICO.glow, 'Подсветка: ' + GHOST_STYLE[R.ghostStyle].name, { cls: 'hl hl-' + R.ghostStyle, t: 'Подсветка' })
    + matBtn.replace('gb mt', 'gb mt ic') + fine;
  const wand = B('bpfl', ICO.wand, 'Достроить сразу', { on: UI.fill, exp: UI.fill, t: 'Достроить сразу: слой или всё' });
  const fill = UI.fill ? '<div class="bpfl"><span>Достроить сразу</span>' + pGo('bpfill', 'Этот слой', 'layer', 'sec') + pGo('bpfill', 'Всё', 'all', 'sec') + (bpWild().length ? pGo('bpfill', 'Расчистить место', 'wild', 'sec') : '') + '</div>' : '';
  const bar = '<div class="bar"><i style="width:' + Math.round((1 - left / total) * 100) + '%"></i></div></div>';
  el.innerHTML = slim
    ? '<div class="bt"><b>' + esc(def.name) + '</b><small>слой ' + (b.layer + 1) + ' из ' + L + ' · осталось ' + ll + '</small>' + bar + wand + B('bpmore', ICO.more, 'Ещё: слои, подсветка, материалы', { on: UI.more, exp: UI.more }) + x + fill + (!UI.more ? '' : mv || '<div class="bpmo">' + tools + '</div>')
    : '<div class="bt"><b>' + esc(def.name) + '</b><small>слой ' + (b.layer + 1) + ' из ' + L + ' · осталось ' + ll + '</small>' + bar + tools + wand + x + (fill || mv);
}
// повернуть на месте: середина заготовки остаётся там же
function bpTurn() {
  const b = G.bp; if (!b) return;
  const c = b.o && [b.o[0] + b.size[0] / 2, b.o[2] + b.size[2] / 2];
  bpSetRot(b.rot + 1);
  if (c) { b.o[0] = clamp(Math.round(c[0] - b.size[0] / 2), 0, Math.max(0, W - b.size[0])); b.o[2] = clamp(Math.round(c[1] - b.size[2] / 2), 0, Math.max(0, D - b.size[2])); bpRefresh(); }
}
// сдвинуть заготовку на клетку: стрелки — относительно экрана (↑ — дальше от вас), u/d — выше и ниже
function bpNudge(d) {
  if (!bpMovable()) return;
  let v = [0, 0, 0];
  if (d === 'u') v = [0, 1, 0];
  else if (d === 'd') v = [0, -1, 0];
  else {
    const yaw = camNow().yaw, f = [-Math.sin(yaw), -Math.cos(yaw)], r = [Math.cos(yaw), -Math.sin(yaw)];
    const a = d === 'f' ? f : d === 'b' ? [-f[0], -f[1]] : d === 'r' ? r : [-r[0], -r[1]];
    v = Math.abs(a[0]) >= Math.abs(a[1]) ? [Math.sign(a[0]), 0, 0] : [0, 0, Math.sign(a[1])];
  }
  if (bpMove(v[0], v[1], v[2])) { G.bp.up = (G.bp.up || 0) + v[1]; sfx('tick'); saveSoon(true); } else { sfx('deny'); toast(v[1] ? (v[1] > 0 ? 'Выше нельзя — край мира' : 'Ниже нельзя') : 'Дальше край мира', 1200); }
}
// окно «Материалы»: какие блоки нужны заготовке, сколько осталось; касание — поставить вместо свой блок
function showMats() {
  const b = G.bp; if (!b) return;
  const list = bpMats(true);
  let h = head('Материалы · ' + bpGet(b.id).name);
  h += '<p>' + (b.o ? 'Сколько блоков нужно и сколько осталось поставить. ' : '') + 'Коснитесь материала, чтобы строить своим блоком: подсказка перекрасится, уже построенное останется как есть.</p>';
  h += swRow('matcol', ICO.mats, 'Подсветка по материалам', R.ghostStyle === 'mat', 'Каждый материал в подсказке — своим цветом, как кружки ниже');
  h += '<div class="mats">';
  for (const r of list) {
    const now = BL[r.now], orig = BL[r.key];
    const n = (b.o ? 'осталось ' + r.left + ' из ' + r.all : r.all + ' шт.');
    const forms = r.ids.filter((id) => id !== r.key).map((id) => BL[id].shape === 'stairs' ? 'ступеньки' : 'полублоки');
    const sub = r.now !== r.key ? '<small class="was">вместо: ' + esc(orig.name) + '</small>' : '';
    const fm = forms.length ? '<small>' + (r.ids.includes(r.key) ? 'вместе со ' : 'только ') + [...new Set(forms)].join(' и ') + '</small>' : '';
    h += '<button type="button" class="mrow" ' + (r.can ? 'data-act="matpick" data-id="' + r.key + '"' : 'disabled') + '><i class="mdot" style="background:' + MAT_COLS[r.col] + '"></i><img src="' + blockIcon(r.now) + '" alt=""><span class="tx"><b>' + esc(now.name) + '</b>' + sub + fm + '</span><span class="mn">' + n + (r.can ? '' : '<small>не меняется</small>') + '</span></button>';
  }
  h += '</div>';
  openSheet('mats', h);
}
// выбор своего блока вместо материала key
function showMatPick(key) {
  const b = G.bp; if (!b) return;
  const r = bpMats(true).find((x) => x.key === key); if (!r) return;
  const cands = bpCands(key, r.ids);
  let h = head('Вместо: ' + BL[key].name);
  if (r.ids.some((id) => id !== key)) h += '<p>Ступеньки и полублоки станут того же материала, если у него такие есть.</p>';
  h += '<label class="fld srch"><input id="mpQ" type="search" placeholder="Найти блок…" autocomplete="off" enterkeyhint="search"></label>';
  h += '<div class="pal mpal">' + cands.map((x) => '<button type="button" class="pb' + (x.id === r.now ? ' on' : '') + '" data-act="matset" data-k="' + key + '" data-id="' + x.id + '" data-n="' + esc(norm(x.name)) + '"><img data-ic="' + x.id + '" alt=""><span>' + esc(x.id === key ? x.name + ' (как в заготовке)' : x.name) + '</span></button>').join('') + '</div>';
  h += '<p class="pnone" hidden>Ничего не нашлось.</p>';
  openSheet('matpick', h, true);
  const q = $('#mpQ');
  q.addEventListener('input', () => {
    const t = norm(q.value.trim());
    let any = false;
    for (const btn of document.querySelectorAll('#sheet .mpal .pb')) { const ok = !t || qHit(btn.dataset.n, t); btn.hidden = !ok; if (ok) any = true; }
    document.querySelector('#sheet .pnone').hidden = any;
  });
}
function setGhostStyle(k) {
  if (!GHOST_STYLE[k]) return;
  R.ghostStyle = k; store.set('ghost', k); R.ghostDirty = true; need();
}
// выбор подсветки (в справочнике): по материалам или контур
function ghostPicker() {
  return '<div class="cat">Подсветка заготовки</div><div class="opts ghsel">' + Object.entries(GHOST_STYLE).map(([k, v]) => '<button type="button" data-act="ghost" data-v="' + k + '" class="' + (R.ghostStyle === k ? 'on' : '') + '"><i class="gsw gsw-' + k + '"></i>' + v.name + '</button>').join('') + '</div>';
}
G.onBp = () => { R.ghostDirty = true; need(); uiBp(); };
let lastLeft = -1, lastLayer = -1;
G.onEdit = () => {
  saveSoon();
  uiMode();
  // заготовка: слой готов — звук, всё готово — праздник
  const b = G.bp;
  if (b && b.placed) {
    const left = bpLeft();
    if (left === 0 && lastLeft !== 0) { sfx('done'); setTimeout(bpHome, 60); }
    else if (b.layer !== lastLayer && lastLayer >= 0 && b.layer > lastLayer) sfx('layer');
    lastLeft = left; lastLayer = b.layer;
  }
};

// ---------- окна игры ----------
const norm = (t) => t.toLowerCase().replace(/ё/g, 'е');
// подходит ли название: есть все слова запроса, в любом порядке («красный ковёр» — «Ковёр: красный»)
const qHit = (n, t) => t.split(/\s+/).every((w) => n.includes(w));
const SET_NAME = Object.fromEntries(SETS7), FUN7 = new Set(['carousel', 'ferris', 'swingboat', 'cable']);
// группы палитры: разделы CATS, потом наборы по темам (кафе, школа…) и парк развлечений
const PAL_GROUPS = [...CATS.map((c) => ({ s: c.id, name: c.name, has: (b) => b.cat === c.id && !b.set && !FUN7.has(b.key), fams: FAMS.filter((f) => f.cat === c.id) })),
  ...SETS7.map(([k, n]) => ({ s: 'sets', name: n, has: (b) => b.set === k, fams: [] })), { s: 'fun', name: 'Парк развлечений', has: (b) => FUN7.has(b.key), fams: [] }];
const PAL_CHIPS = [...CATS.map((c) => [c.id, c.chip || c.name]), ['sets', 'Наборы по темам'], ['fun', 'Парк развлечений']];
function palBtn(b) {
  return '<button type="button" class="pb' + (b.id === ST.hotbar[ST.slot] ? ' on' : '') + '" data-act="pick" data-id="' + b.id + '" data-n="' + esc(norm(b.name + (b.set ? ' ' + SET_NAME[b.set] : FUN7.has(b.key) ? ' аттракцион парк' : ''))) + '"><img data-ic="' + b.id + '" alt=""><span>' + esc(b.name) + '</span></button>';
}
function showPalette() {
  const n = BL.filter((b) => b.cat && !b.hidden).length;
  let h = head('Все блоки · ' + n);
  h += '<div class="srch srow"><label class="fld"><input id="palQ" type="search" placeholder="Найти: ковёр, фонарь…" autocomplete="off" enterkeyhint="search"' + (coarse() ? '' : ' autofocus') + '></label>'
    + '<button type="button" class="ib favb" data-act="favedit" aria-pressed="false" aria-label="Собрать «Избранное»" title="Собрать «Избранное»">' + ICO.star + '</button></div>'
    + '<p class="note" id="favNote" hidden>Касайтесь блоков — они попадут в «Избранное» вверху палитры; ещё касание — уберёт. Готово — снова нажмите звёздочку.</p>';
  const ps = UI.palSec = PAL_CHIPS.some((c) => c[0] === UI.palSec) ? UI.palSec : 'all', chip = (id, name) => '<button type="button" data-act="psec" data-s="' + id + '" class="' + (id === ps ? 'on' : '') + '">' + esc(name) + '</button>';
  h += '<div class="opts bsec psec">' + chip('all', 'Все') + PAL_CHIPS.map((c) => chip(c[0], c[1])).join('') + '</div>';
  const fv = favs();
  if (fv.length) h += '<div class="pgrp" data-rec="1" id="favG"><div class="cat">Избранное</div><div class="pal">' + fv.map((id) => palBtn(BL[id])).join('') + '</div></div>';
  const rec = store.get('recent', []).filter((id) => BL[id] && !BL[id].hidden && BL[id].cat);
  if (rec.length) h += '<div class="pgrp" data-rec="1"><div class="cat">Недавние</div><div class="pal">' + rec.map((id) => palBtn(BL[id])).join('') + '</div></div>';
  for (const c of PAL_GROUPS) {
    const list = BL.filter((b) => b.cat && !b.hidden && c.has(b)), fams = c.fams;
    // 48 цветов — тремя плитками; по одному они видны только в поиске
    h += '<div class="pgrp" data-s="' + c.s + '"><div class="cat">' + esc(c.name) + '</div><div class="pal">' + fams.map(famTile).join('') + list.map((b) => (b.fam ? palBtn(b).replace('class="pb', 'hidden data-solo="1" class="pb') : palBtn(b))).join('') + '</div></div>';
  }
  h += '<p class="pnone" hidden>Ничего не нашлось — попробуйте другое слово.</p>';
  h += '<p style="margin-top:16px">Выбранный блок встаёт в нижнюю панель. Взять такой же, как в мире, — пипетка ' + sides('слева') + ' на экране.</p>';
  openSheet('palette', h, true);
  $('#palQ').addEventListener('input', palFilter); if (ps !== 'all') palFilter();
}
// поиск идёт по всем разделам сразу; без слова — только выбранный раздел («Избранное» и «Недавние» — в «Все»)
function palFilter() {
    keepHeight();
    const t = norm($('#palQ').value.trim()), sec = UI.palSec || 'all';
    let any = false;
    for (const g of document.querySelectorAll('#sheet .pgrp')) {
      let vis = 0;
      for (const btn of g.querySelectorAll('.pb')) { const ok = btn.dataset.solo ? !!t && qHit(btn.dataset.n, t) : btn.dataset.f ? !t : !t || qHit(btn.dataset.n, t); btn.hidden = !ok; if (ok) vis++; }
      g.hidden = !vis || (t && g.dataset.rec) || (!t && sec !== 'all' && g.dataset.s !== sec);
      if (!g.hidden) any = true;
    }
    document.querySelector('#sheet .pnone').hidden = any;
}
// значки блоков рисуются, когда плитка показалась на экране: их больше четырёхсот
function lazyIcons() {
  const imgs = [...document.querySelectorAll('#sheet img[data-ic]:not([src])')], draw = (im) => { if (!im.getAttribute('src')) im.src = blockIcon(+im.dataset.ic); };
  if (!window.IntersectionObserver) { imgs.forEach(draw); return; }
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); draw(e.target); } }, { root: $('#sheet'), rootMargin: '500px 0px' });
  imgs.forEach((im) => io.observe(im));
}
// картинки заготовок рисуются, когда карточка показалась на экране (все сразу — заметная пауза на телефоне)
// Картинки рисуются после того, как окно показалось, — по очереди, не дольше 10 мс подряд: окно не ждёт их и листается без заминок.
let bookQ = [], bookQT = 0;
function bookIcons() {
  const imgs = [...document.querySelectorAll('#sheet img[data-bp]:not([src]):not([data-q])')];
  for (const im of imgs) im.dataset.q = '1';
  const run = () => {
    bookQT = 0; const t = now();
    while (bookQ.length && now() - t < 10) { const im = bookQ.shift(); if (im.isConnected && !im.getAttribute('src')) im.src = bpIcon(im.dataset.bp); }
    if (bookQ.length) bookQT = setTimeout(run, 8);
  };
  const add = (im) => { bookQ.push(im); if (!bookQT) bookQT = setTimeout(run, 60); };
  if (!window.IntersectionObserver) { imgs.forEach(add); return; }
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); add(e.target); } }, { root: $('#sheet'), rootMargin: '400px 0px' });
  imgs.forEach((im) => io.observe(im));
}
function swRow(act, ico, label, on, note) {
  return '<button type="button" class="row" data-act="' + act + '" role="switch" aria-checked="' + !!on + '">' + ico + '<span>' + label + (note ? '<br><small>' + note + '</small>' : '') + '</span><i class="sw' + (on ? ' on' : '') + '"></i></button>';
}
function showMenu() {
  const info = worldInfo(SV.id) || {};
  let h = head(info.name || 'Меню');
  h += '<button type="button" class="row" data-act="around">' + ICO.world + '<span>Мир вокруг<br><small>Время, погода, животные, звуки, батарея</small></span></button>';
  h += swRow('night', ICO.moon, 'Ночь', ST.night, 'Ночью светятся лампы, факелы и окна');
  h += '<button type="button" class="row" data-act="photo">' + ICO.cam + '<span>Фоторежим<br><small>Без кнопок, со своим временем суток</small></span></button>';
  h += swRow('sound', ICO.sound, 'Звук', AU.on);
  h += '<button type="button" class="row" data-act="controls">' + ICO.ctl + '<span>Управление<br><small>' + (isTouch() ? 'Скорость взгляда, джойстики, для левши' : 'Скорость взгляда, трекпад, автопрыжок') + '</small></span></button>';
  h += '<button type="button" class="row" data-act="export">' + ICO.file + '<span>Сохранить мир в файл</span></button>';
  h += '<button type="button" class="row" data-act="rename" data-id="' + esc(SV.id || '') + '">' + ICO.pen + '<span>Переименовать мир</span></button>';
  h += '<button type="button" class="row" data-act="help">' + ICO.help + '<span>Как играть</span></button>';
  h += '<p style="margin-top:12px">Мир сохраняется сам — после каждой правки.</p>';
  openSheet('menu', h);
}
function showHelp() {
  const t = coarse();
  const jo = CTL.lefty ? ['правый', 'левый'] : ['левый', 'правый'];
  let h = head('Как играть');
  h += '<div class="help">';
  h += '<h3>Ставить и ломать</h3><ul>'
    + '<li>Касание — поставить блок на грань, которой коснулись.</li>'
    + (t ? '<li>Нужно точно в клетку — подержите палец: над ним появится лупа. Ведите палец и отпустите. Передумали — отпустите внизу, на «Отмена», или коснитесь вторым пальцем.</li>' : '')
    + '<li>Красным — сюда нельзя (на экране появится, почему).</li>'
    + '<li>Кнопка слева от блоков — «ставить» или «ломать».</li>'
    + '<li>Касание рычага, кнопки, двери, люка, калитки — нажать или открыть.</li>'
    + '<li>Пипетка слева — взять такой же блок: нажмите её и коснитесь блока в мире.</li>'
    + '<li>Стрелки справа — отменить и вернуть.</li></ul>';
  h += '<h3>Блоки</h3><ul>'
    + '<li>Квадратики справа внизу — все блоки, с поиском по названию. Вверху палитры — недавние; звёздочка рядом с поиском собирает «Избранное». Шерсть, бетон и ковры — одной плиткой, внутри 16 цветов.</li>'
    + '<li>Внизу девять блоков' + (t ? '; на телефоне панель листается вбок' : '') + '. Новый встаёт первым, самый давний уходит.</li>'
    + '<li>Любимый блок можно закрепить: ' + (t ? 'подержите его внизу' : 'правый клик по нему внизу') + ' — появится замочек, и он останется на своём месте. Ещё раз — открепить.</li>'
    + '<li>Ступеньки, стулья, сундуки, кровати и тыквы ставятся лицом к вам. Кнопка ↻ слева поворачивает их на 90°.</li>'
    + '<li>Полублок и ступеньки: коснитесь верхней половины стены или низа блока — встанут наверх (перевёрнутыми). Два одинаковых полублока складываются в целый блок.</li>'
    + '<li>Свечи, горшки и фонари ставятся на стол, забор, ограду и колонну; фонарь и люстру можно повесить к потолку.</li></ul>';
  h += '<h3>Область</h3><ul>'
    + '<li>Кнопка с пунктирным квадратом слева: «Залить» — пол или куб, «Стены», «Коробка». Коснитесь двух углов — встанет выбранный внизу блок, высоту задают − и +.</li>'
    + '<li>«Выделить» — два угла постройки, потом: «Копия», «Вырезать», «Заменить» материал, «Стереть» или «В справочник» — она появится в разделе «Мои» и встанет в любом вашем мире.</li>'
    + '<li>Копию можно повернуть, отразить, сдвинуть и поставить сколько угодно раз.</li></ul>';
  h += '<h3>Что можно трогать</h3><ul>'
    + '<li>Камин, плита, торшер, телевизор, фонари — касание спереди включает и выключает. Шкаф, сундук и холодильник открываются.</li>'
    + '<li>В прогулке: коснитесь стула — сесть, кровати — поспать до утра. Пианино — сыграть. Табличка — написать свой текст.</li>'
    + '<li>Животных можно погладить и позвать с собой.</li></ul>';
  h += '<h3>Жители</h3><ul>'
    + '<li>Житель, жительница и ребёнок — в палитре, раздел «Жители и животные». Они гуляют по дорожкам, сидят на скамейках и стульях, болтают друг с другом.</li>'
    + '<li>Ночью каждый идёт спать: поставьте в доме кровать. Двери и калитки они открывают и закрывают сами. Подъём на этаж — ступеньками: по приставной лестнице жители не лазают.</li>'
    + '<li>Коснитесь жителя — поздоровается. Его можно позвать с собой и переодеть.</li></ul>';
  h += '<h3>Поезд и лодка</h3><ul>'
    + '<li>Паровозик и вагонетка ставятся на рельсы. Поставьте рядом — сцепятся в поезд (до 12 вагонов); ножницы на панели отцепляют.</li>'
    + '<li>«Рельсы: стрелка» — развилка: касание, рычаг или кнопка рядом переводят путь. Фонарик: зелёный — прямо, рыжий — вбок.</li>'
    + '<li>Лодка ставится на воду. «Сесть» — и плывите, куда смотрите.</li></ul>';
  h += '<h3>Музыка</h3><ul>'
    + '<li>Пианино: «Записать мелодию», сыграйте, «Сохранить». Мелодия останется на этом устройстве.</li>'
    + '<li>Музыкальная шкатулка играет вашу мелодию или одну из готовых — от касания, кнопки, рычага или нажимной плиты.</li></ul>';
  h += '<h3>Механизмы</h3><ul>'
    + '<li>Ток идёт по проводу от рычага, кнопки, плиты, таймера или датчика ночи к лампам, дверям, воротам, фонтану, фейерверку, нотам и мебели, которая включается.</li>'
    + '<li>Таймер мигает сам — коснитесь его, чтобы выбрать, как часто. Логика «И», «ИЛИ», «НЕ»: входы сзади и с боков, выход — куда смотрит стрелка.</li>'
    + '<li>Лифт — площадка в шахте: касание или ток везёт её на следующий этаж, кнопка у шахты — вызывает.</li>'
    + '<li>Датчик движения даёт ток, когда рядом вы (в прогулке) или житель. Радио передаёт ток без провода: передатчик и приёмник одного цвета. Кодовый замок — придумайте четыре цифры.</li>'
    + '<li>Подъёмный мост — от касания или тока; ставьте ячейки рядом, поднимутся вместе. Поршень толкает до 8 блоков.</li>'
    + '<li>Эскалатор везёт сам. Канатная дорога — две станции в 4–90 клетках друг от друга, кабинки появятся сами.</li></ul>';
  h += '<h3>Парк развлечений</h3><ul>'
    + '<li>Карусель, колесо обозрения, качели-лодка — в палитре, раздел «Парк развлечений». Коснитесь — поедет; «Кататься» — сесть самому. Жители приходят сами, или позовите их кнопкой.</li></ul>';
  h += '<h3>Мебель, которая соединяется</h3><ul>'
    + '<li>Диваны, кухонные шкафы, длинные столы, стойки, большие ковры и картины рядом с такими же становятся одним целым.</li>'
    + '<li>Рамка для фото: коснитесь её и сделайте снимок — он повиснет на стене. Рамки рядом сливаются в одну большую.</li></ul>';
  h += '<h3>Мир вокруг и фото</h3><ul>'
    + '<li>Меню → «Мир вокруг»: час, идёт ли время само, погода, животные, жители, звуки природы и экономия батареи.</li>'
    + '<li>Меню → «Фоторежим»: кнопки исчезают, можно выбрать час, включить облёт и сделать снимок.</li></ul>';
  h += '<h3>Макет</h3><ul>'
    + '<li>Один палец — вращать мир. Два — приближать и сдвигать: место под пальцами остаётся под пальцами.</li>'
    + (t ? '<li>Джойстики внизу: ' + jo[0] + ' — сдвигать мир, ' + jo[1] + ' — вращать и наклонять, ▲ ▼ — камеру выше и ниже (к верхним этажам). Выключаются в «Меню → Управление».</li>' : '')
    + '<li>Двойное касание — камера плавно подъедет к этому месту.</li>'
    + '<li>Кнопка с клетками слева — вид сверху (ещё раз — обратно).</li></ul>';
  h += '<h3>Прогулка</h3><ul>'
    + '<li>Из макета вы встаёте туда, куда смотрела камера: смотрели в комнату — окажетесь в комнате.</li>'
    + (t ? '<li>Джойстики: ' + jo[0] + ' — идти, ' + jo[1] + ' — смотреть по сторонам (или ведите пальцем по экрану). Увели ' + jo[0] + ' за край круга — бег, в полёте тоже быстрее.</li>'
    + '<li>Точка в середине экрана — прицел. Зелёная кнопка ставит туда блок, красная ломает. На двери или рычаге зелёная превращается в руку — нажать. Касаться экрана пальцем тоже можно.</li>' : '<li>Первый клик захватывает мышь: взгляд идёт за ней, клик ставит, правый клик ломает, колёсико меняет блок. <kbd>Esc</kbd> — отпустить мышь.</li><li>Дважды <kbd>W</kbd> и держать — бег.</li>')
    + '<li>Кнопка ▲ — прыжок, крылья — полёт (в полёте ▲ и ▼ — вверх и вниз).</li>'
    + '<li>На ступеньки и полублоки заходите шагом, по лестнице на стене — вверх, если идти к ней.</li></ul>';
  h += '<h3>Справочник</h3><ul>'
    + '<li>Коснитесь постройки — её можно покрутить, приблизить и сменить стиль: кирпич, дерево, зима, восток, модерн. Сверху — разделы, размер и подборки.</li>'
    + '<li>«Конструктор» собирает дом по вашим размерам, стилю и крыше, «Случайный дом» — сам. Понравился — сохраните в «Мои».</li>'
    + '<li>Когда постройка готова целиком, в неё заселяются жители и животные.</li></ul>';
  h += '<h3>Заготовки</h3><ul><li>В справочнике (книга вверху) выберите постройку и «Построить». Тащите её ' + (t ? 'пальцем' : 'мышью') + ' на место (или коснитесь земли), поверните — и «Строить здесь».' + ' Касайтесь подсказки — блоки встанут сами, слой за слоем. Не хочется по одному — волшебная палочка на панели: этот слой или всё сразу.</li>'
    + '<li>«Точно» (крестик из стрелок на панели) — сдвинуть на одну клетку: ↑ — дальше от вас, ↓ — ближе, ещё выше и ниже. Сдвигать можно, пока по подсказке не поставлен ни один блок.</li>'
    + (t ? '<li>На телефоне слои, подсветка и материалы — под кнопкой «⋯».</li>' : '')
    + '<li>«Материалы» (цветные квадратики) — какие блоки нужны и сколько осталось. Коснитесь материала и выберите свой блок — подсказка перекрасится. Ступеньки и полублоки станут того же материала, если такие есть; уже построенное останется.</li>'
    + '<li>Подсветка «По материалам» — каждый материал в подсказке своим цветом, как кружки в окне «Материалы».</li></ul>';
  if (!t) h += '<h3>Клавиатура и мышь</h3><ul>'
    + '<li>Макет: тянуть — вращать, правой кнопкой или с <kbd>Shift</kbd> — сдвигать, колёсико — приблизить место под мышью. Трекпад: два пальца — двигать, щипок — приблизить (меняется в «Меню → Управление»). Клик — действие, правый клик — наоборот, двойной клик — подъехать.</li>'
    + '<li><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> — ходить (в макете — сдвигать), <kbd>Q</kbd> и <kbd>E</kbd> (держать) — поворот. <kbd>Пробел</kbd> — прыжок, дважды — полёт; <kbd>Shift</kbd> или <kbd>C</kbd> — вниз. В макете <kbd>Пробел</kbd> и <kbd>C</kbd> — камеру выше и ниже.</li>'
    + '<li><kbd>R</kbd> — повернуть блок, <kbd>T</kbd> — вид сверху, <kbd>E</kbd> — все блоки, <kbd>I</kbd> или средняя кнопка мыши — взять такой же блок, <kbd>G</kbd> — справочник.</li>'
    + '<li>Заготовка до первого блока: стрелки — сдвинуть, <kbd>PgUp</kbd> <kbd>PgDn</kbd> — выше и ниже.</li>'
    + '<li><kbd>V</kbd> — макет или прогулка, <kbd>1</kbd>–<kbd>9</kbd> — блоки, <kbd>B</kbd> — ставить / ломать, <kbd>N</kbd> — ночь, <kbd>O</kbd> — область, <kbd>P</kbd> — фоторежим, <kbd>⌘Z</kbd> — отменить.</li></ul>';
  h += '</div><div class="btns"><button type="button" class="btn primary" data-act="close">Понятно</button></div>';
  openSheet('help', sides(h));
}

// ---------- подсказки: один раз, при первом знакомстве ----------
function tipText(k) {
  const t = coarse();
  switch (k) {
    case 'start': return t ? 'Коснитесь мира — встанет блок' : 'Клик — поставить блок, правый клик — убрать';
    case 'spin': return CAM.mode !== 'orbit' ? '' : t ? 'Палец вращает мир, два — приближают' : 'Тяните мышью — вращать мир, колесо — приблизить';
    case 'dbl': return CAM.mode !== 'orbit' ? '' : (t ? 'Двойное касание — камера подъедет к этому месту. Кнопка с клетками слева — вид сверху.' : 'Двойной клик — камера подъедет к этому месту. T или кнопка с клетками слева — вид сверху.');
    case 'aim': return t ? 'Чтобы попасть точно, подержите палец: появится лупа, ведите и отпустите. Взять такой же блок — пипетка слева.' : '';
    case 'acts': return 'Зелёная кнопка ставит блок туда, куда смотрит точка в середине, красная — ломает. Джойстик за край круга — бег.';
    case 'lock': return 'Мышь — взгляд, клик ставит, правый клик ломает, колёсико меняет блок. Esc — отпустить мышь. Дважды W — бег.';
    case 'rot': return 'Этот блок встаёт лицом к вам. Кнопка ↻ слева' + (t ? '' : ' (или R)') + ' поворачивает его на 90°.';
    case 'slab': return 'Коснитесь верхней половины стены — встанет наверх. Два одинаковых полублока складываются в целый блок.';
    case 'brk': return 'Режим «ломать»: ' + (t ? 'касание' : 'клик') + ' убирает блок. Ошиблись — стрелка «отменить» справа.';
    case 'walk': return t ? 'Джойстики: ' + (CTL.lefty ? 'правый — идти, левый — смотреть' : 'левый — идти, правый — смотреть') + '. Точка в середине — прицел: зелёная кнопка ставит, красная ломает. ▲ — прыжок, крылья — полёт.' : 'Щёлкните мир — мышь станет взглядом (Esc — отпустить). W A S D — ходить, дважды W — бег, пробел дважды — полёт.';
    case 'pads': return CAM.mode === 'walk' ? '' : (CTL.lefty ? 'Правый джойстик сдвигает мир, левый вращает и наклоняет' : 'Левый джойстик сдвигает мир, правый вращает и наклоняет') + ', ▲ ▼ — выше и ниже. Настроить — «Меню → Управление».';
    case 'bp': return 'Тащите постройку ' + (t ? 'пальцем' : 'мышью') + ' на место. На одну клетку — «Точно»' + (t ? '' : ' (или стрелки и PgUp / PgDn на клавиатуре)') + '. Потом «Строить».';
    case 'bpmat': return '«Материалы» (цветные квадратики' + (t ? ', под «⋯»' : '') + ') — какие блоки нужны и сколько осталось. Там же можно строить своими блоками.';
    case 'bpgo': return 'Касайтесь подсказки — блоки встанут сами. Готов слой — откроется следующий.';
    case 'area': return 'Коснитесь двух углов: «Залить» — пол или куб, «Стены», «Коробка» — из блока, выбранного внизу. «Выделить» — чтобы копировать, заменить или сохранить постройку.';
    case 'clip': return 'Копия в руке: коснитесь места, поверните, отразите, сдвиньте — и «Поставить». Можно ставить много раз.';
    case 'cart': return 'Коснитесь вагонетки: «Поехали» — она поедет сама, «Сесть» — прокатитесь. Поставите рядом ещё одну — сцепятся в поезд.';
    case 'train': return 'Вагонетки рядом сцепляются в поезд. Коснитесь его: «Поехали», «Развернуть», ножницы — отцепить.';
    case 'boat': return 'Коснитесь лодки и нажмите «Сесть»: ' + (t ? 'левый джойстик — плыть туда, куда смотрите. ▲ — выйти на берег.' : 'W A S D — плыть, пробел — выйти на берег.');
    case 'folk': return 'Жители гуляют по дорожкам и сидят на скамейках. Поставьте кровати в домах — ночью они пойдут спать.';
    case 'music': return 'Свою мелодию можно записать на пианино — она появится в списке. Включить шкатулку может и кнопка, рычаг или плита.';
    case 'ride': return t ? 'Смотрите по сторонам правым джойстиком или пальцем. ▲ — выйти.' : 'Смотрите по сторонам мышью. Пробел или Esc — выйти.';
    case 'pet': return 'Животные гуляют сами. Коснитесь — погладить или позвать с собой.';
    case 'logic': return 'Коснитесь блока ещё раз — настроить. У логики входы сзади и с боков, выход — по стрелке.';
    default: return T7[k] || '';
  }
}
// подсказки первых шагов — только тем, кто играет впервые
const firstSteps = () => { const s = store.get('tips', []); return s.includes('start') && !s.includes('dbl') && !s.includes('aim'); };
let tipT = 0;
function tip(k) {
  if (SCREEN !== 'game' || window.__noTips) return;
  const seen = store.get('tips', []);
  if (seen.includes(k)) return;
  const text = sides(tipText(k));
  if (!text) return;
  const el = $('#tipb');
  if (!el.hidden) return; // одна подсказка за раз — следующая покажется в следующий раз
  seen.push(k); store.set('tips', seen);
  $('#tipt').textContent = text;
  el.hidden = false; el.dataset.k = k;
  clearTimeout(tipT);
  tipT = setTimeout(tipHide, 9000);
}
function tipHide() { clearTimeout(tipT); const el = $('#tipb'); if (el) { el.hidden = true; el.dataset.k = ''; } }

// ---------- окна списка миров ----------
function showNew() {
  const n = worlds().length + 1;
  UI.newType = 'island'; UI.newSize = 96;
  let h = head('Новый мир');
  h += '<label class="fld"><span>Название</span><input id="nwName" maxlength="40" value="Мир ' + n + '" autocomplete="off" autofocus></label>';
  h += '<div class="choice wt">'
    + Object.entries(WORLD_TYPES).map(([k, t]) => '<button type="button" class="ch' + (k === 'island' ? ' on' : '') + '" data-act="ntype" data-t="' + k + '"><img src="' + blockIcon(BID[t.icon]) + '" alt=""><b>' + t.name + '</b><small>' + t.note + '</small></button>').join('')
    + '</div>';
  h += '<div class="cat">Размер</div><div class="opts sz">'
    + '<button type="button" class="on" data-act="nsize" data-n="96">Обычный · 96 × 96</button>'
    + '<button type="button" data-act="nsize" data-n="160">Большой · 160 × 160</button></div>';
  h += '<p class="note">Большой мир почти втрое больше: места хватит на целый город, но он дольше открывается и тяжелее для старых телефонов.</p>';
  h += '<div class="btns stick"><button type="button" class="btn primary big" data-act="create">Создать</button></div>';
  openSheet('new', h);
}
function showWorldMenu(id) {
  const w = worldInfo(id); if (!w) return;
  let h = head(w.name);
  h += '<button type="button" class="row" data-act="open" data-id="' + esc(id) + '">' + ICO.open + '<span>Открыть</span></button>';
  h += '<button type="button" class="row" data-act="rename" data-id="' + esc(id) + '">' + ICO.pen + '<span>Переименовать</span></button>';
  h += '<button type="button" class="row" data-act="export" data-id="' + esc(id) + '">' + ICO.file + '<span>Сохранить в файл</span></button>';
  h += '<button type="button" class="row red" data-act="del" data-id="' + esc(id) + '">' + ICO.trash + '<span>Удалить</span></button>';
  openSheet('wmenu', h);
}
function showRename(id) {
  const w = worldInfo(id); if (!w) return;
  let h = head('Название мира');
  h += '<label class="fld"><span>Название</span><input id="rnName" maxlength="40" value="' + esc(w.name) + '" autocomplete="off" autofocus></label>';
  h += '<div class="btns"><button type="button" class="btn" data-act="close">Отмена</button><button type="button" class="btn primary" data-act="rnok" data-id="' + esc(id) + '">Сохранить</button></div>';
  openSheet('rename', h);
}
function showDel(id) {
  const w = worldInfo(id); if (!w) return;
  let h = head('Удалить мир?');
  h += '<p>Мир <b>«' + esc(w.name) + '»</b> исчезнет с этого устройства насовсем. Если он может понадобиться — сначала сохраните его в файл.</p>';
  h += '<div class="btns"><button type="button" class="btn" data-act="export" data-id="' + esc(id) + '">Сохранить в файл</button><button type="button" class="btn danger" data-act="delok" data-id="' + esc(id) + '">Удалить</button></div>';
  openSheet('del', h);
}
function showSettings() {
  const t = store.get('theme', 'auto');
  let h = head('Настройки');
  h += '<div class="cat">Оформление меню</div><div class="opts">'
    + [['auto', 'Как в системе'], ['light', 'Светлое'], ['dark', 'Тёмное']].map(([k, n]) => '<button type="button" data-act="theme" data-t="' + k + '" class="' + (t === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
  h += '<div style="margin-top:14px"></div>' + swRow('sound', ICO.sound, 'Звук', AU.on);
  h += shadeRow();
  h += '<button type="button" class="row" data-act="controls">' + ICO.ctl + '<span>Управление<br><small>Скорость взгляда, ' + (isTouch() ? 'джойстики, для левши' : 'трекпад, автопрыжок') + '</small></span></button>';
  h += '<p style="margin-top:14px">Миры хранятся только на этом устройстве. Чтобы перенести мир на другое устройство или сохранить копию — «Сохранить в файл».</p>';
  h += '<p>Версия ' + esc(VERSION || '—') + '</p>';
  openSheet('settings', h);
}
function showImport(r) {
  UI.imp = r;
  let h = head('Открыть мир из файла');
  h += '<p>В файле — мир <b>«' + esc(r.name) + '»</b>: ' + TYPE_NAME[r.type].toLowerCase() + (r.dim === 160 ? ' (большой, 160 × 160)' : '') + ', ' + r.blocks.toLocaleString('ru-RU') + ' блоков' + (r.saved ? ', сохранён ' + fmtDate(Date.parse(r.saved)) : '') + '.</p>';
  h += '<p>Он добавится в список отдельным миром — ваши миры не изменятся.</p>';
  h += '<div class="btns"><button type="button" class="btn" data-act="close">Отмена</button><button type="button" class="btn primary" data-act="impok">Добавить</button></div>';
  openSheet('import', h);
}

// ---------- нажатия ----------
async function onAct(act, el) {
  if (onAct8(act, el)) return; // управление (56-ctl.js)
  const id = el.dataset.id;
  switch (act) {
    case 'close': closeSheet(); break;
    case 'settings': showSettings(); break;
    case 'new': showNew(); break;
    case 'ntype': UI.newType = el.dataset.t; for (const b of document.querySelectorAll('.ch')) b.classList.toggle('on', b === el); break;
    case 'nsize': UI.newSize = +el.dataset.n; for (const b of document.querySelectorAll('.sz button')) b.classList.toggle('on', b === el); break;
    case 'create': {
      const name = ($('#nwName').value || '').trim() || 'Мой мир';
      el.disabled = true;
      try { await createAndOpen(name.slice(0, 40), UI.newType, UI.newSize); } catch (e) { el.disabled = false; toast('Не получилось создать мир: ' + e.message, 5000); }
      break;
    }
    case 'open': closeSheet(); openWorld(id); break;
    case 'wmenu': showWorldMenu(id); break;
    case 'rename': showRename(id); break;
    case 'rnok': {
      const name = ($('#rnName').value || '').trim();
      if (!name) { toast('Название не может быть пустым'); return; }
      updWorld(id, { name: name.slice(0, 40) }); closeSheet();
      if (SCREEN === 'home') renderHome(); else toast('Мир переименован');
      break;
    }
    case 'del': showDel(id); break;
    case 'delok': await deleteWorld(id); closeSheet(); renderHome(); toast('Мир удалён'); break;
    case 'export': {
      const wid = id || SV.id;
      try { const r = await exportWorld(wid); if (r === 'download') toast('Файл мира сохранён в «Загрузки»', 3000); else if (r === 'shared') toast('Готово'); } catch (e) { toast('Не получилось сохранить файл: ' + e.message, 5000); }
      break;
    }
    case 'import': $('#fileIn').value = ''; $('#fileIn').click(); break;
    case 'impok': {
      const r = UI.imp; if (!r) return;
      el.disabled = true;
      try { const nid = await importWorld(r); UI.imp = null; closeSheet(); renderHome(); toast('Мир «' + worldInfo(nid).name + '» добавлен'); } catch (e) { el.disabled = false; toast('Не получилось добавить мир: ' + e.message, 5000); }
      break;
    }
    case 'theme': store.set('theme', el.dataset.t); applyTheme(el.dataset.t); for (const b of document.querySelectorAll('[data-act="theme"]')) b.classList.toggle('on', b === el); break;
    case 'sound': setSound(!AU.on); store.set('sound', AU.on); flip(el, AU.on); if (AU.on) sfx('tick'); break;
    case 'night': setNight(!ST.night); flip(el, ST.night); break;
    case 'joyorb': ST.joyOrbit = ST.joyOrbit === false; store.set('joyorb', ST.joyOrbit); flip(el, ST.joyOrbit); uiMode(); break;
    case 'autojump': ST.autoJump = ST.autoJump === false; store.set('autojump', ST.autoJump); flip(el, ST.autoJump); break;
    case 'help': showHelp(); break;
    // игра
    case 'home': photoOff(); leaveWorld(); break;
    case 'view': setMode(el.dataset.v); if (CAM.mode === 'walk') tip('walk'); break;
    case 'top': topView(); break;
    case 'rot': rotateNext(); uiRot(); break;
    case 'tipx': tipHide(); break;
    case 'menu': showMenu(); break;
    case 'book': showBook(); break;
    case 'psec': UI.palSec = el.dataset.s; for (const x of document.querySelectorAll('.psec button')) x.classList.toggle('on', x === el); $('#palQ').value = ''; palFilter(); break;
    case 'palette': showPalette(); palFav(false); break;
    case 'pick':
      if (UI.favEdit) { const on = favFlip(+id); for (const x of document.querySelectorAll('#sheet .pb[data-id="' + id + '"]')) x.classList.toggle('fv', on); sfx('tick'); break; }
      pickBlock(+id); closeSheet(); uiArea(); break;
    case 'tool': setTool(ST.tool === 'place' ? 'break' : 'place'); sfx('tick'); break;
    case 'undo': doUndo(); break;
    case 'redo': doRedo(); break;
    case 'fly': toggleFly(); break;
    case 'bp': {
      closeSheet(); if (G.area) areaMode(null); ctxHide(); UI.gen = null;
      bpStart(id); lastLeft = -1; lastLayer = -1; UI.fine = UI.more = UI.fill = false;
      // сразу поставить там, куда смотрит камера (середина экрана), — дальше можно коснуться другого места
      const cv = R.cv, at = (y) => { const h = hitAt(cv.clientWidth / 2, y, true).hit; if (h) bpOn(h); };
      if (CAM.mode === 'orbit') at(cv.clientHeight / 2);
      if (!G.bp.o) bpAhead(); // в прогулке, у горизонта и в небе — на земле перед вами
      setTool('place');
      // в макете — в середине свободного места над панелью, чтобы она не закрывала подсказку
      if (CAM.mode === 'orbit' && G.bp.o) { const top = $('#bppanel').getBoundingClientRect().top; if (top < cv.clientHeight * 0.72) at((60 + top) / 2 + 20); }
      // большую постройку видно целиком: камера отъезжает
      if (CAM.mode === 'orbit') { const s = G.bp.size, far = Math.min(ORBIT.dmax, Math.hypot(s[0], s[1], s[2]) * 1.35); if (CAM.dist < far && far > 26) camTo({ dist: far, t: G.bp.o ? [G.bp.o[0] + s[0] / 2, G.bp.o[1] + s[1] / 3, G.bp.o[2] + s[2] / 2] : CAM.t.slice() }, 600); }
      tip('bp'); tip('bpmat');
      uiRot();
      break;
    }
    case 'bprot': bpTurn(); sfx('tick'); break;
    case 'bpgo': if (G.bp && G.bp.o) { G.bp.placed = true; G.bp.layer = 0; UI.fine = UI.more = UI.fill = false; bpRefresh(); lastLeft = bpLeft(); lastLayer = G.bp.layer; saveSoon(true); sfx('tick'); tipHide(); tip('bpgo'); tip('bpmat'); uiRot(); } break;
    case 'bpx': G.bp = null; R.ghostOff = null; clearTimeout(bpSlide.t); G.ghost.clear(); R.ghostDirty = true; uiBp(); uiRot(); need(); saveSoon(true); break;
    case 'bpup': if (G.bp.layer < bpLayers() - 1) { G.bp.layer++; bpRefreshKeep(); } break;
    case 'bpdown': if (G.bp.layer > 0) { G.bp.layer--; bpRefreshKeep(); } break;
    case 'bpall': G.bp.all = !G.bp.all; bpRefreshKeep(); break;
    case 'bpmv': bpNudge(el.dataset.d); break;
    case 'bpmat': showMats(); tipHide(); break;
    case 'matpick': showMatPick(+id); break;
    case 'matset': {
      const k = +el.dataset.k, was = bpEff(k);
      bpSub(k, +id); saveSoon(true);
      if (was !== +id) { sfx('tick'); toast(BL[was].name + ' → ' + BL[+id].name, 1600); }
      if (R.ghostStyle !== 'mat' && !store.get('ghost')) setGhostStyle('mat');
      showMats();
      break;
    }
    case 'matcol': { const on = R.ghostStyle !== 'mat'; setGhostStyle(on ? 'mat' : 'outline'); flip(el, on); uiBp(); break; }
    case 'bphl': { const k = Object.keys(GHOST_STYLE); setGhostStyle(k[(k.indexOf(R.ghostStyle) + 1) % k.length]); toast('Подсветка: ' + GHOST_STYLE[R.ghostStyle].name.toLowerCase()); uiBp(); break; }
    case 'ghost': setGhostStyle(el.dataset.v); for (const x of document.querySelectorAll('.ghsel button')) x.classList.toggle('on', x === el); break;
    default: onAct5(act, el); break;
  }
}
// перейти на слой вручную (без автоперехода на следующий)
function bpRefreshKeep() { bpRefresh(true); saveSoon(true); }
function flip(el, on) { const s = el.querySelector('.sw'); if (s) s.classList.toggle('on', !!on); el.setAttribute('aria-checked', !!on); }

function uiInit() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) { e.preventDefault(); onAct(b.dataset.act, b); return; }
    const s = e.target.closest('[data-slot]');
    if (s && now() - (UI.pinAt || 0) < 600) return; // это было удержание — закрепили
    if (s) {
      const k = +s.dataset.slot;
      if (k === ST.slot && ST.tool === 'place') showPalette();
      else { ST.slot = k; ST.rot = 0; setTool('place'); sfx('tick'); blockTips(ST.hotbar[k]); if (G.area) uiArea(); }
    }
  });
  // удержание блока внизу (или правый клик) — закрепить на месте
  const hb = $('#hotbar'); let pinT = 0, px = 0, py = 0;
  let pinned = false;
  const pin = (k) => { if (pinned && now() - UI.pinAt < 700) return; pinned = true; UI.pinAt = now(); pinFlip(k); };
  hb.addEventListener('pointerdown', (e) => { const q = e.target.closest('[data-slot]'); clearTimeout(pinT); pinned = false; if (!q || e.button) return; px = e.clientX; py = e.clientY; const k = +q.dataset.slot; pinT = setTimeout(() => pin(k), 480); });
  hb.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - px, e.clientY - py) > 8) clearTimeout(pinT); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'scroll']) hb.addEventListener(ev, () => { clearTimeout(pinT); if (pinned) UI.pinAt = now(); });
  hb.addEventListener('contextmenu', (e) => { e.preventDefault(); const q = e.target.closest('[data-slot]'); clearTimeout(pinT); if (q) pin(+q.dataset.slot); });
  hb.addEventListener('wheel', (e) => { if (hb.scrollWidth > hb.clientWidth) hb.scrollLeft += e.deltaY + e.deltaX; }, { passive: true });
  actBind('bPut', 'put'); actBind('bBrk', 'brk');
  $('#veil').addEventListener('click', () => { if (now() - (UI.openAt || 0) > 350) closeSheet(); });
  document.addEventListener('keydown', (e) => {
    if (!UI.sheet) {
      if (SCREEN === 'game' && !e.metaKey && !e.ctrlKey && !(e.target && e.target.matches && e.target.matches('input'))) {
        // E: в прогулке — все блоки сразу, в макете коротко — все блоки, держать — вращать (onKeyUp)
        if (e.code === 'KeyE') { if (CAM.mode === 'orbit') { if (!e.repeat) ST.eAt = now(); } else showPalette(); e.preventDefault(); }
        else if (e.code === 'KeyG') { showBook(); e.preventDefault(); }
        else if (e.code === 'KeyR' && G.bp && !G.bp.placed) bpTurn();
        else if (e.code === 'Escape' && G.bp && !G.bp.placed && !ST.locked) onAct('bpx', document.body);
      }
      return;
    }
    if (e.key === 'Escape') { closeSheet(); return; }
    if (UI.sheet === 'piano') { pianoKey(e); return; }
    if (e.key === 'Enter' && e.target && e.target.matches('input')) {
      e.preventDefault();
      const ok = document.querySelector('#sheet [data-act="create"], #sheet [data-act="rnok"], #sheet [data-act="signok"], #sheet [data-act="asaveok"], #sheet [data-act="minename"]');
      if (ok) ok.click();
    }
  });
  $('#fileIn').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try { showImport(await readWorldFile(f)); } catch (er) { toast('Не получилось открыть файл: ' + er.message, 5000); }
  });
  // кнопки, которые держат: прыжок / вверх и вниз
  for (const b of document.querySelectorAll('[data-hold]')) {
    const k = b.dataset.hold;
    const on = (e) => { e.preventDefault(); ST[k] = true; if (k === 'up') ST.jump = true; b.classList.add('held'); try { b.setPointerCapture(e.pointerId); } catch (er) { /* нет */ } };
    const off = () => { ST[k] = false; b.classList.remove('held'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  }
  window.addEventListener('pointerdown', (e) => { audioUnlock(); if (e.pointerType === 'touch' && !ST.touched) { ST.touched = true; uiMode(); } }, { capture: true, passive: true });
  window.addEventListener('resize', () => { uiHotbar(); uiBp(); need(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && SV.id) saveNow(); if (AU.ctx) { if (document.visibilityState === 'hidden') AU.ctx.suspend().catch(() => {}); else AU.ctx.resume().catch(() => {}); } });
  $('#phR').addEventListener('input', (e) => { setTod(+e.target.value % 24); $('#phT').textContent = fmtHour(+e.target.value); });
  window.addEventListener('pagehide', () => { if (SV.id) saveNow(); });
}
