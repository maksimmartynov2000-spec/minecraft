// ===================== Запуск, тема, самообновление, офлайн =====================
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}

// ---------- обновление в фоне (общее для всех приложений, образец — pages-template) ----------
// Новую версию скачивает sw.js, пока играют: на экране ничего не меняется и не перезагружается.
// Скачалась — включается, когда приложение свернули; не успела — при возврате в список миров, пока его не тронули,
// или сама, при следующем запуске. Человек возвращается туда же: в тот же мир или на то же место списка, без заставки.
const BUILD = (document.querySelector('meta[name="app-build"]') || {}).content || '';
// Номер версии для людей — целое число, сразу за меткой сборки; метку BUILD людям не показываем.
const VERSION = (document.querySelector('meta[name="app-version"]') || {}).content || '';
const UPD_ON = !!BUILD && BUILD !== 'dev' && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
const UPD_BASE = 'app:' + new URL('./', location.href).pathname + ':'; // адрес github.io общий — ключи по адресу приложения
const updSess = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(UPD_BASE + k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(UPD_BASE + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { sessionStorage.removeItem(UPD_BASE + k); } catch (e) { /* нет хранилища */ } },
};
let updNew = '';    // метка скачанной версии, которая ждёт включения
let updReg = null, updGoing = false;

// обновляться нельзя: заставка, загрузка мира, открытое окно и то, что не лежит в сохранении мира
window.appBusy = () => {
  if (!splashGone || LOAD.on || UI.sheet) return true;
  if (SCREEN !== 'game') return false;
  return !SV.id || !!ST.ride || !!ST.photo || !!ST.press || !!G.area || !!(G.bp && bpGet(G.bp.id).clip) || MUS.play.size > 0 || !$('#sleep').hidden;
};
// свой экран: открытый мир (камера, заготовка, блоки в руке — в сохранении мира) или место в списке миров
window.appScreen = {
  save: () => ({ world: SCREEN === 'game' ? SV.id : null }),
  restore: (s) => { if (s && typeof s.world === 'string' && worldInfo(s.world)) return openWorld(s.world, null, true); },
};
function isBusy() {
  const a = document.activeElement;
  if (a && (a.matches('input, textarea, select') || a.isContentEditable)) return true;
  try { return !!window.appBusy(); } catch (e) { return true; } // не поняли, занято ли, — не мешаем
}
// какая версия лежит на устройстве — отвечает sw.js
function updAsk() {
  const c = navigator.serviceWorker.controller;
  if (!c) return;
  const ch = new MessageChannel();
  ch.port1.onmessage = (e) => {
    updNew = typeof e.data === 'string' && e.data !== BUILD ? e.data : '';
    if (document.visibilityState !== 'visible') updGo();
  };
  c.postMessage('build', [ch.port2]);
}
// Есть ли на сайте версия новее: браузер сверяет короткий sw.js, остальное скачивается, только если она есть.
async function updCheck() {
  if (!UPD_ON || navigator.onLine === false) return null;
  try {
    if (updReg) await updReg.update();
    else { updReg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); updAsk(); }
    return !!(updNew || (updReg.active && (updReg.installing || updReg.waiting)));
  } catch (e) { return null; }
}
// адрес без служебной метки; остальные параметры остаются (?v=2026-… ставили версии до 10-й)
const updQuery = () => location.search.slice(1).split('&').filter((q) => q && !/^(app-v=|v=\d{4}-\d\d-\d\d(·|%C2%B7))/i.test(q));
// включить скачанную версию; true — включаем
function updGo() {
  if (updGoing) return true;
  // пока играют, обновление ждёт: из мира — только когда приложение свёрнуто
  const can = () => !!updNew && !isBusy() && (SCREEN !== 'game' || document.visibilityState !== 'visible');
  if (!can()) return false;
  const was = updSess.get('upd');
  if (was && was.to === updNew && Date.now() - was.at < 600000) return false; // только что пробовали, а версия прежняя: по кругу не ходим
  const go = () => {
    let screen;
    try { screen = window.appScreen.save(); } catch (e) { return false; } // экран не запомнить — включится при следующем запуске
    if (!updSess.set('back', { screen, y: Math.round(window.scrollY), at: Date.now() }) || !updSess.set('upd', { to: updNew, at: Date.now() })) return false;
    location.replace(location.pathname + '?' + updQuery().concat('app-v=' + encodeURIComponent(updNew)).join('&') + location.hash);
    return true;
  };
  if (!SV.id) return go();
  // мир сначала записать до конца; пока писали, вернулись в игру или запись не удалась — ждём следующего раза
  updGoing = true;
  const end = () => { updGoing = false; };
  saveNow().then(() => { if (!SV.err && can()) go(); }).then(end, end);
  return true;
}
// открылись после обновления — вернуть экран и прокрутку
async function updBack() {
  const back = updSess.get('back'), old = /[?&]v=\d{4}-/.test(location.search), q = updQuery().join('&');
  updSess.del('back');
  try { sessionStorage.removeItem(APP.key + 'upd'); } catch (e) { /* осталось от версий до 10-й */ }
  if (location.search.slice(1) !== q) { try { history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); } catch (e) { /* не страшно */ } }
  if (!window.appUpdated) return;
  try {
    // обновились с версии до 10-й: она запоминала открытый мир в хранилище
    if (old && !back) { if (store.get('inGame', false)) await window.appScreen.restore({ world: store.get('last', null) }); return; }
    if (!back || Date.now() - back.at > 86400000) return;
    await window.appScreen.restore(back.screen);
  } catch (e) { /* не вышло — откроется список миров */ }
  if (SCREEN === 'home') window.scrollTo({ top: back.y || 0, behavior: 'instant' });
}

// ---------- запуск ----------
function boot() {
  if (!window.__noSplash && !window.appUpdated && !/[?&]splash=0/.test(location.search)) splashStart();
  splashHide();
  applyTheme(store.get('theme', 'auto'));
  setSound(store.get('sound', true));
  ST.autoJump = store.get('autojump', true);
  ST.joyOrbit = store.get('joyorb', true);
  ST.eco = store.get('eco', false) === true; ST.nature = store.get('nature', true) !== false;
  mineLoad(); ctlLoad();
  padBind('L'); padBind('R');
  try { $('#hLogo').src = blockIcon(BID.grass); } catch (e) { /* без значка */ }
  inputInit($('#cv'));
  uiInit();
  showHome();
  askPersist();
  updBack();
  if (UPD_ON) {
    navigator.serviceWorker.addEventListener('controllerchange', updAsk);
    if (document.readyState === 'complete') updCheck(); else window.addEventListener('load', () => updCheck());
    // со значка приложение часто не открывается заново, а продолжается с прошлого раза — само за новой версией не сходит
    document.addEventListener('visibilitychange', () => { if (!updGo() && document.visibilityState === 'visible') updCheck(); });
    window.addEventListener('pageshow', (e) => { if (e.persisted && !updGo()) updCheck(); });
    window.addEventListener('online', () => updCheck());
    setInterval(() => { if (document.visibilityState === 'visible') updCheck(); }, 600000);
  }
}
// для проверок (tools/check.js)
window.__app = {
  blockIcon,
  get build() { return BUILD; }, get version() { return VERSION; }, get on() { return UPD_ON; }, get found() { return updNew; }, check: updCheck, busy: isBusy,
  splashGone: () => splashGone, G, ST, CAM, CTL, R, SV, UI, BID, BL, worlds, openWorld, saveNow, setMode, actAt, camNow, hitAt, need, bpLeft,
  get screen() { return SCREEN; },
  loaded: () => !LOAD.on, leaveWorld, WX, LIFE, BP, setTod, photoOn, photoOff, areaMode, idx, getId, getMeta, editCells, bpStart, bpAt, bpBuild, standAt, groundY, screenRay, planAt, topOf, camArrive, pinFlip, pickBlock, petNew, cartNew, cartPos, entEdit, trainOf, trainCars, trainJoin, trainCut, boatNew, folkNew, folkSays, MUS, TUNES, boxText, boxSong, songs, setSign, planItem, AU, redraw: () => { glResize(); glFrame(camNow(), { ...skyOpt(), sel: null, under: false }); },
};
window.__upd = window.__app;
boot();
