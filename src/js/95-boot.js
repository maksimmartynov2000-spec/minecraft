// ===================== Запуск, тема, самообновление, офлайн =====================
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}

// ---------- самообновление ----------
// В начале index.html лежит метка сборки <meta name="app-build">, её ставит tools/stamp.py.
// При открытии, при возврате в приложение и раз в 10 минут скачиваем начало свежего index.html и сравниваем метки.
// Новая сборка: в списке миров — перезагрузка сразу; в мире или в открытом окне — плашка «Обновить» (мир перед этим сохраняется).
const BUILD = (document.querySelector('meta[name="app-build"]') || {}).content || '';
// Номер версии для людей — целое число, сразу за меткой сборки; каждый PR поднимает его на 1.
const VERSION = (document.querySelector('meta[name="app-version"]') || {}).content || '';
let updVer = '';
const UPD_ON = !!BUILD && BUILD !== 'dev' && /^https?:$/.test(location.protocol);
const UPD_KEY = APP.key + 'upd';
let updNew = null, updAt = 0, updBusy = false, updGoing = false;

window.appBusy = () => SCREEN === 'game' || !!UI.sheet;
function isBusy() {
  const a = document.activeElement;
  if (a && (a.matches('input, textarea, select') || a.isContentEditable)) return true;
  try { return !!window.appBusy(); } catch (e) { return false; }
}
const updGet = () => { try { return JSON.parse(sessionStorage.getItem(UPD_KEY) || 'null'); } catch (e) { return null; } };
const updPut = (v) => { try { if (v) sessionStorage.setItem(UPD_KEY, JSON.stringify(v)); else sessionStorage.removeItem(UPD_KEY); } catch (e) { /* нет хранилища */ } };

async function updCheck(force) {
  if (!UPD_ON || updBusy || updGoing || (!force && Date.now() - updAt < 60000) || navigator.onLine === false) return null;
  updBusy = true; updAt = Date.now();
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const tm = setTimeout(() => ctl && ctl.abort(), 9000);
  let found = null;
  try {
    const r = await fetch(location.pathname + '?upd=' + Date.now(), { cache: 'no-store', headers: { Range: 'bytes=0-4095' }, signal: ctl ? ctl.signal : undefined });
    let txt = '';
    if (r.body && r.body.getReader && typeof TextDecoder === 'function') {
      const rd = r.body.getReader(), dec = new TextDecoder();
      while (txt.length < 16384) {
        const x = await rd.read();
        if (x.done) break;
        txt += dec.decode(x.value, { stream: true });
        if (/name="app-version" content="[^"]*"/.test(txt)) break;
      }
      try { rd.cancel(); } catch (e) { /* уже закрыт */ }
    } else txt = (await r.text()).slice(0, 16384);
    const m = (r.ok || r.status === 206) && txt.match(/name="app-build" content="([^"]+)"/);
    const mv = txt.match(/name="app-version" content="(\d+)"/);
    if (m && m[1] !== BUILD && m[1] !== 'dev') { found = updNew = m[1]; updVer = mv ? mv[1] : ''; updTick(); }
  } catch (e) { /* нет связи — проверим в следующий раз */ }
  clearTimeout(tm); updBusy = false;
  return found;
}
function updTick() {
  if (!updNew || updGoing) return;
  const tried = updGet();
  const looping = tried && tried.to === updNew && tried.n >= 2 && Date.now() - tried.at < 600000;
  if (isBusy() || looping) updBar(true); else updGo();
}
async function updGo() {
  if (!updNew || updGoing) return;
  updGoing = true;
  const tried = updGet();
  updPut({ to: updNew, at: Date.now(), n: tried && tried.to === updNew ? (tried.n || 0) + 1 : 1 });
  toast('Обновляю приложение…', 2000);
  try { if (SV.id) await saveNow(true); } catch (e) { /* мир сохранён раньше */ }
  setTimeout(() => location.replace(location.pathname + '?v=' + encodeURIComponent(updNew) + location.hash), 500);
}
function updBar(on) {
  let el = document.getElementById('updbar');
  if (!on) { if (el) el.remove(); return; }
  if (el) return;
  el = document.createElement('div');
  el.id = 'updbar';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span><b>' + (updVer ? 'Вышла версия ' + esc(updVer) : 'Вышла новая версия') + '</b><small>Мир сохранится</small></span>'
    + '<button type="button" class="btn primary" data-upd="go">Обновить</button>'
    + '<button type="button" class="x" data-upd="x" aria-label="Позже">✕</button>';
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-upd]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.upd === 'go') updGo(); else { el.remove(); updNew = null; }
  });
  document.body.appendChild(el);
}

// ---------- запуск ----------
function boot() {
  const noSplash = window.__noSplash || /[?&]splash=0/.test(location.search) || /[?&]v=/.test(location.search);
  if (!noSplash) splashStart();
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
  // вернуться в мир, где были перед обновлением приложения
  const back = /[?&]v=/.test(location.search) && store.get('last', null);
  if (back && worldInfo(back) && store.get('inGame', false)) openWorld(back);
  if (UPD_ON) {
    const was = updGet();
    if (was && was.to === BUILD) { updPut(null); afterSplash(() => setTimeout(() => toast(VERSION ? 'Обновлено до версии ' + VERSION : 'Приложение обновлено'), 300)); }
    if (/[?&]v=/.test(location.search) && history.replaceState) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* не страшно */ } }
    setTimeout(() => updCheck(true), 1500);
    setInterval(() => { if (document.visibilityState === 'visible') updCheck(); }, 600000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') updCheck(true); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) updCheck(true); });
    window.addEventListener('online', () => updCheck(true));
  }
  if ('serviceWorker' in navigator && /^https:$/.test(location.protocol)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* без офлайна */ }); });
  }
}
// для проверок (tools/check.js)
window.__app = {
  blockIcon,
  get build() { return BUILD; }, get version() { return VERSION; }, get on() { return UPD_ON; }, get found() { return updNew; }, check: () => updCheck(true), busy: isBusy,
  splashGone: () => splashGone, G, ST, CAM, CTL, R, SV, UI, BID, BL, worlds, openWorld, saveNow, setMode, actAt, camNow, hitAt, need, bpLeft,
  get screen() { return SCREEN; },
  loaded: () => !LOAD.on, leaveWorld, WX, LIFE, BP, setTod, photoOn, photoOff, areaMode, idx, getId, getMeta, editCells, bpStart, bpAt, bpBuild, standAt, groundY, screenRay, planAt, topOf, camArrive, pinFlip, pickBlock, petNew, cartNew, cartPos, entEdit, trainOf, trainCars, trainJoin, trainCut, boatNew, folkNew, folkSays, MUS, TUNES, boxText, boxSong, songs, setSign, planItem, AU, redraw: () => { glResize(); glFrame(camNow(), { ...skyOpt(), sel: null, under: false }); },
};
window.__upd = window.__app;
boot();
