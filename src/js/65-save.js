// ===================== Сохранение: миры на устройстве и в файле =====================
// Список миров — localStorage «sht:worlds» (имя, вид мира, камера, нижняя панель, снимок для списка).
// Блоки мира — IndexedDB «sht», хранилище «w», ключ — id мира (сжатые packWorld). Нет IndexedDB — в localStorage.
// Сохранение само: через 1,5 с после правки, при уходе из приложения и при выходе из мира.
const DB = { db: null, failed: false };
function idb() {
  if (DB.db) return Promise.resolve(DB.db);
  if (DB.failed || !window.indexedDB) return Promise.resolve(null);
  return new Promise((res) => {
    let r;
    try { r = indexedDB.open('sht', 1); } catch (e) { DB.failed = true; res(null); return; }
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('w')) r.result.createObjectStore('w'); };
    r.onsuccess = () => { DB.db = r.result; DB.db.onversionchange = () => { DB.db.close(); DB.db = null; }; res(DB.db); };
    r.onerror = () => { DB.failed = true; res(null); };
    r.onblocked = () => res(null);
  });
}
async function dbPut(id, bytes) {
  const db = await idb();
  if (!db) { if (!store.set('wd:' + id, b64enc(bytes))) throw new Error('нет места'); return; }
  await new Promise((res, rej) => {
    const tx = db.transaction('w', 'readwrite');
    tx.objectStore('w').put(bytes, id);
    tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('запись прервана'));
  });
}
async function dbGet(id) {
  const db = await idb();
  if (!db) { const s = store.get('wd:' + id, null); return s ? b64dec(s) : null; }
  return new Promise((res, rej) => {
    const tx = db.transaction('w', 'readonly'), q = tx.objectStore('w').get(id);
    q.onsuccess = () => res(q.result ? new Uint8Array(q.result) : null); q.onerror = () => rej(q.error);
  });
}
async function dbDel(id) {
  store.del('wd:' + id);
  const db = await idb(); if (!db) return;
  await new Promise((res) => { const tx = db.transaction('w', 'readwrite'); tx.objectStore('w').delete(id); tx.oncomplete = res; tx.onerror = res; });
}

// ---------- список миров ----------
const worlds = () => store.get('worlds', []);
const setWorlds = (l) => store.set('worlds', l);
const worldInfo = (id) => worlds().find((x) => x.id === id) || null;
function updWorld(id, patch) {
  const l = worlds(), k = l.findIndex((x) => x.id === id);
  if (k < 0) return null;
  l[k] = Object.assign({}, l[k], patch);
  setWorlds(l);
  return l[k];
}
const newId = () => 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

// ---------- состояние открытого мира ----------
const SV = { id: null, timer: 0, busy: null, again: false, lastOk: 0, err: false };
function viewState() {
  return {
    mode: CAM.mode, t: CAM.t.slice(), yaw: CAM.yaw, pitch: CAM.pitch, dist: CAM.dist,
    p: { x: CAM.p.x, y: CAM.p.y, z: CAM.p.z, fly: CAM.p.fly }, wyaw: CAM.wyaw, wpitch: CAM.wpitch,
    hotbar: ST.hotbar.map((id) => BL[id].key), slot: ST.slot, tool: ST.tool, pins: ST.hotbar.filter((id) => ST.pins.has(id)).map((id) => BL[id].key),
    tod: Math.round(hourNorm(ST.photo ? ST.photo.tod : ST.todAnim ? ST.todAnim.to : ST.tod) * 100) / 100, go: ST.timeGo ? 1 : 0, wx: ST.wx, pets: ST.pets === false ? 0 : 1, folk: ST.folk === false ? 0 : 1,
    ents: entsSave(G.w), signs: [...G.w.signs].filter(([i, t]) => t && BL[G.w.id[i]].text),
    bp: G.bp && !bpGet(G.bp.id).clip ? { mir: G.bp.mir ? 1 : 0, id: G.bp.id, rot: G.bp.rot, o: G.bp.o, layer: G.bp.layer, all: G.bp.all, placed: G.bp.placed, built: G.bp.built, up: G.bp.up || 0, lived: G.bp.lived ? 1 : 0, sub: G.bp.sub, alt: G.bp.alt } : null,
  };
}
function applyView(v) {
  const w = G.w;
  ST.ride = null; ST.photo = null; ST.todAnim = null; G.area = null; ST.pick = false; ST.act = null; ST.walkBack = null; ST.pins.clear(); CAM.fd = 0; CAM.anim = null; R.ghostOff = null;
  // время и погода: в мирах до версии 5 была только «ночь»
  ST.tod = v && Number.isFinite(v.tod) ? hourNorm(v.tod) : v && v.night ? 22.5 : 10;
  ST.timeGo = v && v.go !== undefined ? !!v.go : !window.__calm; ST.wx = v && WX_NAMES[v.wx] ? v.wx : window.__calm ? 'clear' : 'auto'; ST.pets = !(v && v.pets === 0); ST.folk = !(v && v.folk === 0); musicStopAll();
  w.signs.clear();
  if (v && Array.isArray(v.signs)) for (const s of v.signs) if (Array.isArray(s) && w.id[s[0]] && BL[w.id[s[0]]].text && typeof s[1] === 'string') w.signs.set(s[0], s[1].slice(0, BL[w.id[s[0]]].text));
  wxJump(); lifeReset();
  if (!v) {
    CAM.mode = 'orbit'; CAM.t = [W / 2, w.type === 'flat' ? FLAT_TOP + 1 : 24, D / 2]; CAM.yaw = 0.75; CAM.pitch = 0.68; CAM.dist = fitDist(wType(w).dist * W / 96);
    ST.hotbar = DEFAULT_HOTBAR.map((k) => BID[k]); ST.slot = 0; ST.tool = 'place';
    G.bp = null; G.ghost.clear();
    w.ents = window.__calm ? [] : petsPopulate(w, W / 2, D / 2);
    if (wType(w).hall) { // пещеры: начинаем внизу, в зале, — сверху их почти не видно
      const s = hallSpot(w); CAM.t = [s[0], s[1], s[2]];
      CAM.mode = 'walk'; Object.assign(CAM.p, { x: s[0], y: s[1], z: s[2], vx: 0, vy: 0, vz: 0, fly: false }); CAM.wyaw = 0.8; CAM.wpitch = 0.12;
    }
    return;
  }
  CAM.mode = v.mode === 'walk' ? 'walk' : 'orbit';
  CAM.t = v.t || CAM.t; CAM.yaw = +v.yaw || 0; CAM.pitch = clamp(+v.pitch || 0.6, ORBIT.pmin, ORBIT.pmax); CAM.dist = clamp(+v.dist || 60, ORBIT.dmin, ORBIT.dmax);
  if (v.p) Object.assign(CAM.p, { x: +v.p.x || 48, y: +v.p.y || 30, z: +v.p.z || 48, fly: !!v.p.fly, vx: 0, vy: 0, vz: 0 });
  CAM.wyaw = +v.wyaw || 0; CAM.wpitch = +v.wpitch || 0;
  ST.hotbar = (v.hotbar || DEFAULT_HOTBAR).map((k) => BID[k] || BID.planks_oak);
  while (ST.hotbar.length < 9) ST.hotbar.push(BID[DEFAULT_HOTBAR[ST.hotbar.length]]);
  if (Array.isArray(v.pins)) for (const k of v.pins.slice(0, PINS_MAX)) if (ST.hotbar.includes(BID[k])) ST.pins.add(BID[k]);
  ST.slot = clamp(v.slot | 0, 0, 8); ST.tool = v.tool === 'break' ? 'break' : 'place';
  if (!entsLoad(w, v.ents)) w.ents = window.__calm ? [] : petsPopulate(w, W / 2, D / 2);
  G.bp = null; G.ghost.clear();
  if (v.bp && bpGet(v.bp.id)) {
    bpStart(v.bp.id); bpSetRot(v.bp.rot | 0, !!v.bp.mir);
    Object.assign(G.bp, { o: v.bp.o, layer: v.bp.layer | 0, all: !!v.bp.all, placed: !!v.bp.placed, built: v.bp.built !== undefined ? !!v.bp.built : !!v.bp.placed, lived: !!v.bp.lived, up: v.bp.up | 0 });
    // своя замена материалов: только на существующие блоки
    const okId = (n) => Number.isInteger(n) && BL[n] && BL[n].id > 0;
    if (v.bp.sub && typeof v.bp.sub === 'object') for (const [k, t] of Object.entries(v.bp.sub)) if (okId(+k) && okId(t)) G.bp.sub[+k] = t;
    if (v.bp.alt && typeof v.bp.alt === 'object') for (const [k, a] of Object.entries(v.bp.alt)) if (okId(+k) && Array.isArray(a)) G.bp.alt[+k] = a.filter(okId);
    bpRefresh();
  }
  if (CAM.mode === 'walk') {
    // не застрять в блоке, если мир поменялся
    const p = CAM.p; p.y = freeY(p.x, p.z, p.y);
  }
}
// расстояние камеры, чтобы мир целиком помещался и стоя, и боком
function fitDist(d) {
  const asp = window.innerWidth / Math.max(1, window.innerHeight);
  return clamp(d / Math.min(1, asp * 1.15), ORBIT.dmin, 130 * W / 96);
}
// сохранить сейчас (блоки и вид). Повторный вызов во время записи — ещё одна запись после неё.
function saveNow(thumb) {
  if (!G.w || !SV.id) return Promise.resolve();
  clearTimeout(SV.timer); SV.timer = 0;
  if (SV.busy) { SV.again = thumb || SV.again === 'thumb' ? 'thumb' : true; return SV.busy; }
  const id = SV.id, bytes = packWorld(G.w), view = viewState();
  const patch = { updated: Date.now(), view, size: bytes.length };
  if (thumb) { const t = makeThumb(); if (t) patch.thumb = t; }
  SV.busy = dbPut(id, bytes).then(() => {
    updWorld(id, patch);
    SV.lastOk = Date.now();
    if (SV.err) { SV.err = false; toast('Мир снова сохраняется'); }
  }).catch((e) => {
    if (!SV.err) { SV.err = true; toast('Не получилось сохранить мир: ' + (e && e.message ? e.message : 'ошибка') + '. Сохраните его в файл (меню)', 6000); }
  }).then(() => {
    SV.busy = null;
    if (SV.again) { const th = SV.again === 'thumb'; SV.again = false; return saveNow(th); } // вышли из мира во время записи — обложка тоже нужна
  });
  return SV.busy;
}
// сохранить скоро: после правки — через 1,5 с тишины; только вид (камера) — через 4 с
function saveSoon(viewOnly) {
  if (!SV.id) return;
  if (SV.timer && viewOnly) return;
  clearTimeout(SV.timer);
  SV.timer = setTimeout(() => saveNow(), viewOnly ? 4000 : 1500);
}
// снимок для списка миров: маленькая картинка из последнего кадра
function makeThumb() {
  try {
    if (!R.ok) return null;
    glResize();
    // обложка — днём и в ясную погоду, постройка или мир целиком; на экране при этом ничего не мелькает: следом рисуем прежний кадр
    const cam = coverCam(G.w, R.cv.width / R.cv.height), area = R.area, was = { t: LIFE.dots, p: R.prev, s: FX.pops }; R.area = null; R.prev = null; LIFE.dots = []; FX.pops = [];
    if (cam) { glRemesh(cam.pos, 80); glFrame(cam, { ...skyOpt(), sky: skyAt(10.5, 0), cov: 0.2, rain: 0, snowf: 0, wet: 0, plain: true, sel: null, under: false }); } else glFrame(camNow(), { ...skyOpt(), sel: null, under: false });
    const cv = R.cv, c = document.createElement('canvas'), tw = 240, th = 150;
    c.width = tw; c.height = th;
    const k = Math.max(tw / cv.width, th / cv.height), sw = tw / k, sh = th / k;
    c.getContext('2d').drawImage(cv, (cv.width - sw) / 2, (cv.height - sh) / 2, sw, sh, 0, 0, tw, th);
    R.area = area; R.prev = was.p; LIFE.dots = was.t; FX.pops = was.s; if (cam) glFrame(camNow(), { ...skyOpt(), sel: null, under: false });
    ST.need = true;
    return c.toDataURL('image/jpeg', 0.72);
  } catch (e) { return null; }
}

// ---------- создать, открыть, закрыть ----------
// step(i) — шаги для загрузочного экрана (0 — рельеф, 1 — деревья, 2 — сохранение)
async function createWorld(name, type, dim, step) {
  const seed = (Math.random() * 4294967295) >>> 0;
  const id = newId();
  const w = step ? await genWorldSteps(type, seed, dim, step) : genWorld(type, seed, dim);
  if (step) await step(2);
  await dbPut(id, packWorld(w));
  const l = worlds();
  l.unshift({ id, name, type, seed, dim: w.size, created: Date.now(), updated: Date.now(), view: null });
  setWorlds(l);
  return { id, w };
}
async function loadWorld(id) {
  const info = worldInfo(id);
  if (!info) throw new Error('мир не найден');
  const bytes = await dbGet(id);
  if (!bytes) throw new Error('блоки мира не найдены на устройстве');
  return unpackWorld(bytes, info.type, info.seed, info.dim || 96);
}
async function deleteWorld(id) {
  setWorlds(worlds().filter((x) => x.id !== id));
  await dbDel(id);
}

// ---------- файл мира ----------
// {format: 'shahta-world', v: 2 (до версии 6 — 1), name, type, seed, size: [W, H, D] (96 или 160 по x и z), saved, data: base64(packWorld)}
function worldFile(info, bytes, photos) {
  return JSON.stringify({ format: 'shahta-world', v: 2, name: info.name, type: info.type, seed: info.seed, size: [info.dim || 96, H, info.dim || 96], saved: new Date().toISOString(), view: info.view || null, photos: photos && Object.keys(photos).length ? photos : undefined, data: b64enc(bytes) });
}
// имя файла — латиницей: кириллицу в имени скачиваемого файла понимают не все браузеры
const TRANSLIT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
function fileName(name) {
  const t = [...String(name).toLowerCase()].map((c) => (TRANSLIT[c] !== undefined ? TRANSLIT[c] : c)).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  const d = new Date(), p2 = (n) => String(n).padStart(2, '0');
  return 'shahta-' + (t || 'mir') + '-' + d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + '.json';
}
async function exportWorld(id) {
  if (id === SV.id) await saveNow();
  const info = worldInfo(id), bytes = id === SV.id ? packWorld(G.w) : await dbGet(id);
  if (!info || !bytes) throw new Error('мир не найден');
  const text = worldFile(info, bytes, await photosOf(info.view)), name = fileName(info.name);
  const file = new File([text], name, { type: 'application/json' });
  // на iPhone и iPad — меню «Поделиться» (сохранить в «Файлы», отправить); на компьютере — обычная загрузка
  if (navigator.canShare && navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: info.name }); return 'shared'; } } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name;
  a.style.display = 'none';
  document.body.appendChild(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(a.href); }, 10000);
  return 'download';
}
// прочитать файл: вернуть {name, type, seed, bytes, w, blocks} или бросить понятную ошибку
async function readWorldFile(file) {
  if (file.size > 20 * 1024 * 1024) throw new Error('файл слишком большой для мира «Шахты»');
  let j;
  try { j = JSON.parse(await file.text()); } catch (e) { throw new Error('это не файл мира «Шахты»'); }
  if (!j || j.format !== 'shahta-world') throw new Error('это не файл мира «Шахты»');
  if (j.v > 2) throw new Error('файл из более новой версии — обновите приложение');
  if (!Array.isArray(j.size) || !WORLD_SIZES.includes(j.size[0]) || j.size[1] !== H || j.size[2] !== j.size[0]) throw new Error('мир другого размера — обновите приложение');
  let bytes;
  try { bytes = b64dec(j.data); } catch (e) { throw new Error('файл повреждён'); }
  const type = WORLD_TYPES[j.type] ? j.type : 'island';
  let w;
  try { w = unpackWorld(bytes, type, j.seed >>> 0, j.size[0]); } finally { if (G.w) setWorldSize(G.w.size); } // открытый мир не трогаем
  let blocks = 0;
  for (let i = 0; i < w.id.length; i++) if (w.id[i] > 1) blocks++;
  return { name: String(j.name || 'Мир из файла').slice(0, 40), type, seed: j.seed >>> 0, dim: w.size, bytes: packWorld(w), w, blocks, view: j.view || null, photos: j.photos, saved: j.saved };
}
async function importWorld(r) {
  const id = newId();
  await dbPut(id, r.bytes);
  await photosPut(r.photos).catch(() => {}); // снимки в рамках
  const names = new Set(worlds().map((x) => x.name));
  let name = r.name, k = 2;
  while (names.has(name)) name = r.name + ' (' + k++ + ')';
  const l = worlds();
  l.unshift({ id, name, type: r.type, seed: r.seed, dim: r.dim || 96, created: Date.now(), updated: Date.now(), view: r.view });
  setWorlds(l);
  return id;
}
// попросить браузер не стирать данные при нехватке места
function askPersist() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* нет */ } }
