// ===================== Окна и панели версии 5 =====================
// Внизу над блоками — одна панель (#bppanel), в ней что-то одно: область → «сижу / еду» → то, чего коснулись (таймер, логика, нота,
// вагонетка, животное) → заготовка. Здесь же: таблички, пианино, «Мир вокруг», фоторежим, «Мои» заготовки, цвета и «Избранное».
Object.assign(ICO, {
  area: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><rect x="8.5" y="8.5" width="7" height="7" rx="1" fill="currentColor" stroke="none"/></svg>',
  copy: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V6A2 2 0 0 0 13.5 4H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/></svg>',
  cut: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.5" cy="17.5" r="2.8"/><circle cx="17.5" cy="17.5" r="2.8"/><path d="M8.2 15.3 17 4M15.8 15.3 7 4"/></svg>',
  swap: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h14M14.5 5 18 8.5 14.5 12M20 15.5H6M9.5 12 6 15.5 9.5 19"/></svg>',
  book: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.2 9.3 4.2 12 6c2.7-1.8 5.5-1.8 8-.5v13c-2.5-1.3-5.3-1.3-8 .5-2.7-1.8-5.5-1.8-8-.5z"/><path d="M12 6v13"/></svg>',
  mir: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5v17" stroke-dasharray="2.5 3"/><path d="M8.5 7v10L3.5 17zM15.5 7v10l5 0z"/></svg>',
  world: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 2.5V3M8 13v.5M2.5 8H3M4.1 4.1l.3.3M11.9 4.1l-.3.3M4.1 11.9l.3-.3"/><path d="M10 20a3.5 3.5 0 0 1 .4-7 4.5 4.5 0 0 1 8.5 1.2A3 3 0 0 1 18.5 20z"/></svg>',
  cam: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  spin: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="13" rx="9" ry="4"/><path d="M12 9.5v-5M9 17l-3 .2.9 2.8"/></svg>',
  star: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.8 2.5 5.3 5.8.7-4.3 4 1.2 5.7L12 16.6l-5.2 2.9L8 13.8l-4.3-4 5.8-.7z"/></svg>',
  paw: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c-2.8 0-5 2.5-5 4.8 0 1.5 1.1 2.4 2.5 2.4 1 0 1.6-.5 2.5-.5s1.5.5 2.5.5c1.4 0 2.5-.9 2.5-2.4C17 14.5 14.8 12 12 12z"/><circle cx="5.8" cy="11" r="1.4"/><circle cx="9.5" cy="6.8" r="1.5"/><circle cx="14.5" cy="6.8" r="1.5"/><circle cx="18.2" cy="11" r="1.4"/></svg>',
  wand: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 14.5 9.5M16.5 3v4M14.5 5h4M20 10v3M18.5 11.5h3M9 4v3M7.5 5.5h3"/></svg>',
  folk: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8.5" cy="7" r="3"/><path d="M3 20v-3.5A4.5 4.5 0 0 1 7.5 12h2a4.5 4.5 0 0 1 4.5 4.5V20"/><circle cx="17" cy="9.5" r="2.3"/><path d="M17 14.5a4 4 0 0 1 4 4V20"/></svg>',
  shirt: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 4 3 7l2 4.5 2.5-1V20h9v-9.5l2.5 1L21 7l-5.5-3a3.5 3.5 0 0 1-7 0z"/></svg>',
  play: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
  stop: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/></svg>',
  note: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v11.5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/></svg>',
  leaf: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="15" height="9" rx="2"/><path d="M20.5 11v3M9.5 10.5 7.5 13H11l-1.5 2.5"/></svg>',
  bird: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11c2.5-3.5 6-3.5 9 1 3-4.5 6.5-4.5 9-1"/><path d="M4 17.5c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0"/></svg>',
  share: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-3.5L16 7M6.5 11H5.5A1.5 1.5 0 0 0 4 12.5v6A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-6a1.5 1.5 0 0 0-1.5-1.5h-1"/></svg>',
});
const pBtn = (act, ico, name, extra) => '<button type="button" class="gb' + (extra && extra.on ? ' on' : '') + '" data-act="' + act + '"' + (extra && extra.d ? ' data-d="' + extra.d + '"' : '') + ' aria-label="' + name + '" title="' + name + '">' + ico + '</button>';
const pGo = (act, name, d, cls) => '<button type="button" class="go' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (d !== undefined ? ' data-d="' + d + '"' : '') + '>' + name + '</button>';

// ---------- область ----------
function uiArea() {
  const b = $('#bArea'); if (b) b.classList.toggle('on', !!G.area);
  uiBp();
}
const areaText = () => {
  const A = G.area;
  if (A.b) { const q = areaBox(A), s = areaSize(q); let n = 0; for (const [x, y, z] of areaCells(q, 'fill')) { const id = getId(G.w, x, y, z); if (id && !BL[id].unbreak) n++; } A.n = n; return s[0] + ' × ' + s[2] + ', высота ' + s[1] + ' · ' + n.toLocaleString('ru') + ' ' + plural(n, 'блок', 'блока', 'блоков'); }
  if (A.a) return 'Теперь — противоположный угол';
  return A.mode === 'sel' ? 'Коснитесь первого угла постройки' : 'Коснитесь первого угла. Блок: ' + BL[ST.hotbar[ST.slot]].name;
};
function areaPanel(el) {
  const A = G.area, act = (a, ico, n) => '<button type="button" class="gb act" data-act="' + a + '" aria-label="' + n + '">' + ico + '<span>' + n + '</span></button>';
  let h = '<div class="aseg" role="group" aria-label="Что сделать с областью">' + AREA_MODES.map(([k, n]) => '<button type="button" data-act="amode" data-d="' + k + '" class="' + (A.mode === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div>'
    + pBtn('areax', ICO.x, 'Закрыть «Область»').replace('class="gb', 'class="gb pax');
  h += '<div class="arow"><small id="aText">' + esc(areaText()) + '</small>';
  if (A.mode !== 'sel') h += '<div class="ah"><span>Высота</span>' + pBtn('ah', '−', 'Ниже', { d: '-1' }) + '<b>' + A.h + '</b>' + pBtn('ah', '+', 'Выше', { d: '1' }) + '</div>';
  else if (A.a) h += '<div class="ah">' + pGo('aclear', 'Заново', undefined, 'sec') + '</div>';
  h += '</div>';
  if (A.b) h += '<div class="acts">' + act('acopy', ICO.copy, 'Копия') + act('acut', ICO.cut, 'Вырезать') + act('aswap', ICO.swap, 'Заменить') + act('adel', ICO.trash, 'Стереть') + act('asave', ICO.book, 'В справочник') + '</div>';
  el.innerHTML = h;
}
// размеры того, что под пальцем, — на ходу
function uiAreaSize(q) {
  const el = document.getElementById('aText'); if (!el || !G.area) return;
  if (!q || !G.area.a) { el.textContent = areaText(); return; }
  const s = areaSize(q), v = areaVol(q);
  el.textContent = s[0] + ' × ' + s[2] + ', высота ' + s[1] + (v > AREA_MAX ? ' — слишком большая' : '');
}
function areaCopyGo(cut) {
  const A = G.area, q = areaBox(A), cells = areaCopy(q);
  if (!cells.length) { toast('В этой области пусто'); sfx('deny'); return; }
  const s = bpSize(cells), m = [W, H, D]; // m — нижний угол самой постройки (внутри области он может быть выше и правее)
  for (const [x, y, z] of areaCells(q, 'fill')) { const i = getId(G.w, x, y, z); if (i && !BL[i].unbreak) { m[0] = Math.min(m[0], x); m[1] = Math.min(m[1], y); m[2] = Math.min(m[2], z); } }
  if (cut) editCells(areaErase(q));
  clipSet(cells, cut ? 'Вырезано' : 'Копия');
  areaMode(null);
  bpStart('_clip'); lastLeft = -1; lastLayer = -1;
  // копия появляется рядом с оригиналом; вырезанное — на том же месте
  G.bp.o = [clamp(cut ? m[0] : q[3] + 2 + s[0] <= W ? q[3] + 2 : Math.max(0, q[0] - s[0] - 1), 0, Math.max(0, W - s[0])), clamp(m[1], 1, Math.max(1, H - s[1])), clamp(m[2], 0, Math.max(0, D - s[2]))];
  bpRefresh(); setTool('place'); sfx('layer'); tip('clip');
}
function showSwap() {
  const q = areaBox(G.area), list = areaMats(q);
  if (!list.length) { toast('В этой области пусто'); return; }
  let h = head('Заменить материал');
  h += '<p>Коснитесь материала, который хотите поменять в выделенной области.</p><div class="mats">';
  for (const r of list.slice(0, 60)) { const can = bpCands(r.key, r.ids).length > 1; h += '<button type="button" class="mrow" ' + (can ? 'data-act="aswappick" data-id="' + r.key + '"' : 'disabled') + '><img src="' + blockIcon(r.key) + '" alt=""><span class="tx"><b>' + esc(BL[r.key].name) + '</b>' + (r.ids.some((id) => id !== r.key) ? '<small>вместе со ступеньками и полублоками</small>' : '') + '</span><span class="mn">' + r.n + ' шт.' + (can ? '' : '<small>не меняется</small>') + '</span></button>'; }
  openSheet('swap', h + '</div>');
}
function showSwapPick(key) {
  const r = areaMats(areaBox(G.area)).find((x) => x.key === key); if (!r) return;
  let h = head('Вместо: ' + BL[key].name);
  h += '<label class="fld srch"><input id="mpQ" type="search" placeholder="Найти блок…" autocomplete="off" enterkeyhint="search"></label>';
  h += '<div class="pal mpal">' + bpCands(key, r.ids).filter((x) => x.id !== key).map((x) => '<button type="button" class="pb" data-act="aswapset" data-k="' + key + '" data-id="' + x.id + '" data-n="' + esc(norm(x.name)) + '"><img data-ic="' + x.id + '" alt=""><span>' + esc(x.name) + '</span></button>').join('') + '</div><p class="pnone" hidden>Ничего не нашлось.</p>';
  openSheet('swappick', h, true);
  pickFilter($('#mpQ'));
}
// поиск внутри окна с плитками
function pickFilter(q) {
  q.addEventListener('input', () => {
    const t = norm(q.value.trim()); let any = false;
    for (const b of document.querySelectorAll('#sheet .mpal .pb')) { const ok = !t || qHit(b.dataset.n, t); b.hidden = !ok; if (ok) any = true; }
    document.querySelector('#sheet .pnone').hidden = any;
  });
}
function showSaveMine() {
  const n = MINE.length + 1;
  let h = head('В справочник');
  h += '<p>Постройка появится в справочнике, в разделе «Мои», — её можно поставить в любом вашем мире.</p>';
  h += '<label class="fld"><span>Название</span><input id="myName" maxlength="30" value="Моя постройка ' + n + '" autocomplete="off" autofocus></label>';
  h += '<div class="btns"><button type="button" class="btn" data-act="close">Отмена</button><button type="button" class="btn primary" data-act="asaveok">Сохранить</button></div>';
  openSheet('savemine', h);
}
function showMineMenu(id) {
  const d = BP[id]; if (!d) return;
  let h = head(d.name);
  h += '<label class="fld"><span>Название</span><input id="myName" maxlength="30" value="' + esc(d.name) + '" autocomplete="off"></label>';
  h += '<div class="btns"><button type="button" class="btn danger" data-act="minedel" data-id="' + esc(id) + '">Удалить</button><button type="button" class="btn primary" data-act="minename" data-id="' + esc(id) + '">Сохранить</button></div>';
  openSheet('minemenu', h);
}

// ---------- панель того, чего коснулись ----------
let ctxT = 0;
function ctxShow(kind, o) {
  UI.ctx = Object.assign({ kind }, o);
  clearTimeout(ctxT); ctxT = setTimeout(ctxHide, 12000);
  uiBp();
}
function ctxHide() { if (!UI.ctx) return; clearTimeout(ctxT); UI.ctx = null; uiBp(); }
const uiCtx = () => { if (UI.ctx) ctxShow(UI.ctx.kind, UI.ctx); else uiBp(); };
const cartName = (e0) => { const e = trainOf(e0), n = trainCars(e0).length; return (n > 1 ? n + ' ' + plural(n, 'вагон', 'вагона', 'вагонов') + '. ' : '') + cartSay(e); };
const cartTitle = (e) => (trainCars(e).length > 1 ? 'Поезд' : e.loco ? 'Паровозик' : 'Вагонетка');
const cartSay = (e) => (e.on ? (e.wait > 0 ? 'Стоит на остановке' : 'Едет') : 'Стоит');
function ctxPanel(el) {
  const c = UI.ctx, r = ST.ride;
  const t = (b, s) => '<div class="bt"><b>' + esc(b) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</div>';
  const seg = (act, list, cur) => '<div class="aseg">' + list.map(([v, n]) => '<button type="button" data-act="' + act + '" data-d="' + v + '" class="' + (v === cur ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
  if (r && ridePanel7(el, r, t)) return true;
  if (r) {
    el.innerHTML = r.kind === 'sit' ? t('Вы сидите', 'Можно смотреть по сторонам') + pGo('stand', 'Встать')
      : r.kind === 'boat' ? t('Лодка', coarse() ? 'Плыть — левым джойстиком' : 'W A S D — плыть, мышь — смотреть') + pGo('stand', 'Выйти')
      : t(cartTitle(r.e), cartName(r.e)) + pGo('cartgo', trainOf(r.e).on ? 'Стоп' : 'Поехали') + pBtn('cartturn', ICO.swap, 'Развернуть') + pGo('stand', 'Выйти', undefined, 'sec');
    return true;
  }
  if (!c) return false;
  const X = pBtn('ctxx', ICO.x, 'Закрыть').replace('class="gb', 'class="gb px');
  if (c.kind === 'cart') {
    if (!G.w.ents.includes(c.e)) { UI.ctx = null; return false; }
    el.innerHTML = t(cartTitle(c.e), cartName(c.e)) + pGo('cartride', 'Сесть') + pGo('cartgo', trainOf(c.e).on ? 'Стоп' : 'Поехали', undefined, 'sec') + pBtn('cartturn', ICO.swap, 'Развернуть') + (trainCars(c.e).length > 1 ? pBtn('cartcut', ICO.cut, 'Отцепить') : '') + X;
  } else if (c.kind === 'boat') {
    if (!G.w.ents.includes(c.e)) { UI.ctx = null; return false; }
    el.innerHTML = t('Лодка', 'Можно поплавать') + pGo('boatride', 'Сесть') + pBtn('boatpaint', ICO.swap, 'Другой цвет') + X;
  } else if (c.kind === 'folk') {
    if (!G.w.ents.includes(c.e)) { UI.ctx = null; return false; }
    el.innerHTML = t(folkName(c.e), c.say) + pGo('folktame', c.e.tame ? 'Гуляйте' : 'Пойдём со мной', undefined, c.e.tame ? 'sec' : '') + pBtn('folkwear', ICO.shirt, 'Другой наряд') + X;
  } else if (c.kind === 'musicbox') {
    const i = idx(c.x, c.y, c.z); if (G.w.id[i] !== BID.musicbox) { UI.ctx = null; return false; }
    const s = boxSong(i);
    el.innerHTML = t('Шкатулка: ' + s.name, MUS.play.has(i) ? 'Играет' + (s.rep ? ', по кругу' : '') : s.rep ? 'Играет по кругу' : 'Играет один раз') + pGo('mbplay', MUS.play.has(i) ? 'Стоп' : 'Играть') + pGo('mbpick', 'Мелодия', undefined, 'sec') + X;
  } else if (c.kind === 'pet') {
    const P = PETS[c.e.k];
    el.innerHTML = t(P.name, c.e.tame ? 'Ходит за вами в «Прогулке»' : 'Довольна') + pGo('pettame', c.e.tame ? 'Гуляй сама' : 'Пойдём со мной', undefined, c.e.tame ? 'sec' : '') + X;
  } else if (ctxPanel7(el, c, t, seg, X)) { if (!UI.ctx) return false; } else {
    const i = idx(c.x, c.y, c.z), id = G.w.id[i], m = G.w.meta[i];
    if (BL[id].key !== c.kind) { UI.ctx = null; return false; }
    if (c.kind === 'timer') el.innerHTML = t('Таймер', 'Как часто мигает') + X + seg('settimer', [[3, '0,5 с'], [0, '1 с'], [1, '2 с'], [2, '4 с']], bits2(m));
    else if (c.kind === 'logic') el.innerHTML = t('Логика: ' + LOGIC_NAME[Math.min(2, bits2(m))], ['Ток выходит, когда есть на всех входах', 'Ток выходит, когда есть хоть на одном входе', 'Ток выходит, когда на входе его нет'][Math.min(2, bits2(m))]) + X + seg('setlogic', LOGIC_NAME.map((n, k) => [k, n]), Math.min(2, bits2(m)));
    else { const n = noteOf(m); el.innerHTML = t('Нота: ' + noteName(n), 'Звук — от блока под ним') + pBtn('noted', ICO.next, 'Ниже', { d: '-1' }) + pBtn('noted', ICO.prev, 'Выше', { d: '1' }) + X; }
  }
  return true;
}

// ---------- табличка и пианино ----------
function showSign(x, y, z) {
  UI.signAt = [x, y, z];
  const text = G.w.signs.get(idx(x, y, z)) || '';
  let h = head('Табличка');
  h += '<label class="fld"><span>Текст — до 60 знаков</span><input id="sgT" maxlength="60" value="' + esc(text) + '" placeholder="Например: Добро пожаловать!" autocomplete="off" enterkeyhint="done" autofocus></label>';
  h += '<div class="btns"><button type="button" class="btn" data-act="close">Отмена</button><button type="button" class="btn primary" data-act="signok">Готово</button></div>';
  openSheet('sign', h);
}
const PIANO_KEYS = 'KeyA KeyW KeyS KeyE KeyD KeyF KeyT KeyG KeyY KeyH KeyU KeyJ KeyK KeyO KeyL KeyP Semicolon'.split(' ');
function showPiano() {
  const oct = window.innerWidth >= 700 ? 2 : 1, white = oct * 7 + 1;
  let h = head('Пианино') + '<div class="piano" id="piano" style="--n:' + white + '">', b = '';
  for (let k = 0; k < white; k++) {
    h += '<i class="pk" data-s="' + noteSemi(k) + '"><span>' + NOTE_NAMES[k % 7] + '</span></i>';
    if (k < white - 1 && k % 7 !== 2 && k % 7 !== 6) b += '<i class="pk bk" data-s="' + (noteSemi(k) + 1) + '" style="--k:' + (k + 1) + '"></i>';
  }
  h += b + '</div>' + (coarse() ? '' : '<p class="note">На клавиатуре: A S D F… — белые клавиши, W E T Y U — чёрные.</p>');
  h += '<div class="pbar" id="pbar"></div>';
  MUS.rec = MUS.take = null;
  openSheet('piano', h, true); pianoBar();
  const el = $('#piano'), at = new Map();
  const hit = (e) => { const k = document.elementFromPoint(e.clientX, e.clientY); return k && k.closest ? k.closest('.pk') : null; };
  const go = (e) => { const k = hit(e), was = at.get(e.pointerId); if (k === was) return; if (was) was.classList.remove('on'); at.set(e.pointerId, k); if (k) { k.classList.add('on'); pianoHit(+k.dataset.s); } };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.target.releasePointerCapture) try { e.target.releasePointerCapture(e.pointerId); } catch (er) { /* нет захвата */ } go(e); });
  el.addEventListener('pointermove', (e) => { if (at.has(e.pointerId)) go(e); });
  const up = (e) => { const k = at.get(e.pointerId); if (k) k.classList.remove('on'); at.delete(e.pointerId); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
}
function pianoKey(e) {
  const s = PIANO_KEYS.indexOf(e.code); if (s < 0 || e.repeat) return;
  pianoHit(s);
  const k = document.querySelector('.pk[data-s="' + s + '"]'); if (k) { k.classList.add('on'); setTimeout(() => k.classList.remove('on'), 160); }
}

// ---------- «Мир вокруг»: время, погода, животные, звуки, батарея ----------
const TOD_QUICK = [[7, 'Утро'], [12, 'День'], [17.7, 'Закат'], [22.5, 'Ночь']];
const opts = (act, list, cur) => '<div class="opts">' + list.map(([v, n]) => '<button type="button" data-act="' + act + '" data-d="' + v + '" class="' + (String(v) === String(cur) ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
function showAround() {
  const tod = ST.todAnim ? ST.todAnim.to : ST.tod;
  let h = head('Мир вокруг');
  h += '<div class="cat">Время суток</div>' + '<label class="todr"><b id="todT">' + fmtHour(tod) + '</b><input type="range" id="todR" min="0" max="24" step="0.1" value="' + tod.toFixed(1) + '" aria-label="Время суток"></label>';
  h += opts('tod', TOD_QUICK, -1);
  h += swRow('timego', ICO.moon, 'Время идёт само', ST.timeGo, 'Сутки — примерно ' + DAY_MIN + ' минуты. Выключите, чтобы час не менялся');
  h += '<div class="cat">Погода</div>' + opts('wx', Object.entries(WX_NAMES), ST.wx);
  h += shadeRow();
  h += '<div style="height:8px"></div>' + swRow('pets', ICO.paw, 'Животные', ST.pets !== false, 'Гуляют сами; коснитесь — погладить. Новых — из палитры, раздел «Жители и животные»');
  h += swRow('folk', ICO.folk, 'Жители', ST.folk !== false, 'Гуляют по дорожкам, сидят на скамейках, ночью спят. Чтобы спали дома — поставьте там кровати');
  h += swRow('nature', ICO.bird, 'Звуки природы', ST.nature !== false, 'Море, птицы, сверчки, дождь');
  h += swRow('eco', ICO.leaf, 'Экономия батареи', eco(), 'Животные, вода и дым замирают, экран обновляется только когда что-то меняется');
  openSheet('around', h);
  const r = $('#todR');
  r.addEventListener('input', () => { setTod(+r.value % 24); $('#todT').textContent = fmtHour(+r.value); });
  r.addEventListener('change', () => saveSoon(true));
}

// ---------- фоторежим ----------
function photoOn() {
  if (ST.photo || !G.w) return;
  if (G.area) areaMode(null);
  ctxHide(); closeSheet(); tipHide(); padReset(); ST.keys.clear(); ST.hover = null; setPreview(null);
  if (document.pointerLockElement) document.exitPointerLock();
  ST.photo = { tod: ST.todAnim ? ST.todAnim.to : ST.tod, spin: false, p0: CAM.pitch, bp: G.bp };
  // подсказку заготовки на снимке не показываем
  if (G.bp) { G.bp = null; bpRefresh(); }
  $('#game').classList.add('photo'); $('#phbar').hidden = false;
  $('#phR').value = ST.tod.toFixed(1); $('#phT').textContent = fmtHour(ST.tod);
  document.querySelector('[data-act="phspin"]').hidden = CAM.mode !== 'orbit';
  phSpin(false); need();
}
function photoOff() {
  const p = ST.photo; if (!p) return;
  ST.photo = null; UI.frameNext = null;
  if (p.bp) { G.bp = p.bp; bpRefresh(true); }
  setTod(p.tod); if (p.spin) CAM.pitch = clamp(CAM.pitch, ORBIT.pmin, ORBIT.pmax);
  $('#game').classList.remove('photo'); $('#phbar').hidden = true;
  uiHotbar(); uiMode(); need(); saveSoon(true);
}
function phSpin(on) { ST.photo.spin = on; ST.photo.p0 = CAM.pitch; ST.photo.k = 0; const b = document.querySelector('[data-act="phspin"]'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); need(); }
// снимок: кадр рисуется заново и сразу копируется — в полном размере экрана
async function photoShot() {
  const cam = camNow(); glResize(); glFrame(cam, { ...skyOpt(), sel: null, under: false });
  const c = document.createElement('canvas'); c.width = R.cv.width; c.height = R.cv.height;
  c.getContext('2d').drawImage(R.cv, 0, 0); need(); sfx('shutter');
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.93));
  if (!blob) { toast('Не получилось сделать снимок'); return; }
  const info = worldInfo(SV.id) || { name: 'мир' };
  if (UI.shot) URL.revokeObjectURL(UI.shot.url);
  UI.shot = { file: new File([blob], fileName(info.name).replace(/\.json$/, '-' + String(Date.now()).slice(-5) + '.jpg'), { type: 'image/jpeg' }), url: URL.createObjectURL(blob), name: info.name, cv: c };
  let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [UI.shot.file] })); } catch (e) { /* нельзя */ }
  let h = head('Снимок') + '<img class="shot" src="' + UI.shot.url + '" alt="Снимок мира">';
  h += '<div class="btns">' + (can ? '<button type="button" class="btn" data-act="shotsave">Скачать</button><button type="button" class="btn primary" data-act="shotshare">' + ICO.share + 'Поделиться</button>' : '<button type="button" class="btn primary" data-act="shotsave">Скачать</button>') + '</div>';
  h += '<div class="btns"><button type="button" class="btn' + (UI.frameNext ? ' primary' : '') + '" data-act="shotframe">' + ICO.cam + (UI.frameNext ? 'Повесить в рамку' : 'В альбом для рамок') + '</button></div>';
  if (can && coarse()) h += '<p class="note">«Поделиться» → «Сохранить изображение» — снимок попадёт в «Фото».</p>';
  openSheet('shot', h, true);
}
function shotSave() { const a = document.createElement('a'); a.href = UI.shot.url; a.download = UI.shot.file.name; a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove(); toast('Снимок сохранён в «Загрузки»', 2600); }

// ---------- палитра: цвета одной плиткой и «Избранное» ----------
const favs = () => store.get('fav', []).filter((id) => BL[id] && BL[id].cat && !BL[id].hidden);
function favFlip(id) { const l = favs(), k = l.indexOf(id); if (k >= 0) l.splice(k, 1); else l.unshift(id); store.set('fav', l.slice(0, 40)); return k < 0; }
// значок семейства цветов: четыре цвета сразу
function famIcon(f) {
  const key = 'fam:' + f.id; if (ICON.cache.has(key)) return ICON.cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const S = iconAtlas()[0];
  ['red', 'yellow', 'lightblue', 'lime'].forEach((k, i) => { const t = TILE[BL[BID[f.pre + k]].tex.side]; g.drawImage(S, (t % ATLAS_COLS) * TS, Math.floor(t / ATLAS_COLS) * TS, TS, TS, 12 + (i % 2) * 37, 12 + (i >> 1) * 37, 35, 35); });
  const u = c.toDataURL(); ICON.cache.set(key, u); return u;
}
const famTile = (f) => '<button type="button" class="pb fam" data-act="fam" data-f="' + f.id + '" data-n="' + esc(norm(f.name)) + '"><img src="' + famIcon(f) + '" alt=""><span>' + esc(f.name) + '</span></button>';
function showFam(id) {
  const f = FAMS.find((q) => q.id === id); if (!f) return;
  const list = BL.filter((b) => b.fam === id);
  let h = head(f.name) + '<div class="pal famp">' + list.map(palBtn).join('') + '</div>';
  h += '<div class="btns"><button type="button" class="btn" data-act="palette">Назад, ко всем блокам</button></div>';
  openSheet('fam', h, true); palFav(UI.favEdit);
}
// режим «звёздочки»: касание плитки добавляет её в «Избранное» или убирает
function palFav(on) {
  UI.favEdit = !!on;
  const sh = $('#sheet'); sh.classList.toggle('favs', !!on);
  const b = sh.querySelector('[data-act="favedit"]'); if (b) { b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', !!on); }
  const l = favs(); for (const p of sh.querySelectorAll('.pb[data-id]')) p.classList.toggle('fv', l.includes(+p.dataset.id));
  const n = sh.querySelector('#favNote'); if (n) n.hidden = !on;
}

// ---------- нажатия ----------
async function onAct5(act, el) {
  const d = el.dataset.d, c = UI.ctx, id = el.dataset.id, cart = ST.ride && ST.ride.kind === 'cart' ? ST.ride.e : c && c.kind === 'cart' ? c.e : null;
  if (onMusic(act, el) || onAct7(act, el) || onBook7(act, el)) return;
  switch (act) {
    // область
    case 'area': areaMode(G.area ? null : 'fill'); sfx('tick'); if (G.area) { ctxHide(); tip('area'); } break;
    case 'areax': areaMode(null); break;
    case 'amode': areaMode(d); sfx('tick'); break;
    case 'aclear': G.area.a = G.area.b = null; setAreaBox(null); uiArea(); break;
    case 'ah': { const A = G.area; A.h = clamp(A.h + +d, 1, 40); A.hs[A.mode] = A.h; uiArea(); updatePreview(); break; }
    case 'acopy': areaCopyGo(false); break;
    case 'acut': areaCopyGo(true); break;
    case 'adel': { const ch = areaErase(areaBox(G.area)); if (!ch.length) { toast('В этой области пусто'); break; } editCells(ch); sfx('break', 'stone'); toast('Стёрто: ' + ch.length.toLocaleString('ru') + '. Не то — «Отменить»', 2000); G.area.a = G.area.b = null; setAreaBox(null); uiArea(); break; }
    case 'aswap': showSwap(); break;
    case 'aswappick': showSwapPick(+id); break;
    case 'aswapset': { const ch = areaReplace(areaBox(G.area), +el.dataset.k, +id); closeSheet(); if (ch.length) { editCells(ch); sfx('place', BL[+id].mat); toast(BL[+el.dataset.k].name + ' → ' + BL[+id].name + ': ' + ch.length, 1800); } uiArea(); break; }
    case 'asave': if (!areaCopy(areaBox(G.area)).length) { toast('В этой области пусто'); break; } showSaveMine(); break;
    case 'asaveok': {
      const name = ($('#myName').value || '').trim() || 'Моя постройка', r = mineAdd(name.slice(0, 30), areaCopy(areaBox(G.area)));
      if (r.why) { toast(r.why, 4000); break; }
      closeSheet(); areaMode(null); sfx('done'); toast('«' + name + '» — в справочнике, раздел «Мои»', 3000); break;
    }
    case 'minemenu': showMineMenu(id); break;
    case 'minename': { const n = ($('#myName').value || '').trim(); if (!n) { toast('Название не может быть пустым'); break; } mineRename(id, n.slice(0, 30)); UI.bookSec = 'mine'; showBook(); break; }
    case 'minedel': if (el.dataset.sure) { if (G.bp && G.bp.id === id) onAct('bpx', el); mineDel(id); ICON.cache.delete('bp:' + id); UI.bookSec = MINE.length ? 'mine' : 'all'; showBook(); toast('Удалено из справочника'); } else { el.dataset.sure = 1; el.textContent = 'Точно удалить?'; } break;
    // заготовка
    case 'bpmir': bpSetRot(G.bp.rot, !G.bp.mir); sfx('tick'); break;
    case 'bpfl': UI.fill = !UI.fill; UI.more = UI.fine = false; uiBp(); sfx('tick'); break;
    case 'bpfill': {
      UI.fill = false;
      if (d === 'wild') { const l = bpWild(); editCells(l); sfx('break', 'wool'); toast('Убрано: ' + cnt5(l.length, 'блок', 'блока', 'блоков') + ' земли, деревьев и травы', 2000); break; }
      const b = G.bp, one = d === 'layer', r = bpBuild(one ? b.layer : undefined);
      if (r.n) sfx('place', 'wood');
      toast(r.n ? 'Поставлено: ' + r.n + '. Не то — «Отменить»' : 'Здесь пока нечего ставить', 1800);
      break;
    }
    case 'clipput': {
      const b = G.bp; b.placed = true; const r = bpBuild();
      b.placed = false; b.built = false; b.layer = 0; b.o = null; G.ghost.clear(); bpRefresh();
      sfx('done'); toast(r.n ? 'Поставлено: ' + r.n + '. Можно поставить ещё раз' : 'Здесь уже всё так и стоит', 2200); break;
    }
    // что под рукой
    case 'ctxx': ctxHide(); break;
    case 'stand': standUp(); break;
    case 'cartride': ctxHide(); rideCart(cart); tip('ride'); break;
    case 'cartgo': { const f = trainOf(cart); f.on = !f.on; f.wait = 0; if (f.on) trainGo(f); else sfx('cart'); uiCtx(); saveSoon(true); break; }
    case 'cartturn': trainTurn(G.w, cart); sfx('cart'); uiCtx(); saveSoon(true); break;
    case 'cartcut': trainCut(G.w, cart); sfx('couple'); uiCtx(); saveSoon(true); break;
    case 'boatride': ctxHide(); rideBoat(c.e); tip('boat'); break;
    case 'boatpaint': c.e.v = ((c.e.v | 0) + 1) % 4; sfx('tick'); need(); saveSoon(true); uiCtx(); break;
    case 'folktame': c.e.tame = !c.e.tame; if (c.e.tame) { folkUp(G.w, c.e); c.e.goal = c.e.path = c.e.ask = null; if (!c.e.n) c.e.st = ''; c.e.wait = 0; c.say = CAM.mode === 'walk' ? 'Иду за вами!' : 'Пойду за вами — в «Прогулке»'; } else { c.e.home = c.e.c.slice(); c.say = 'Тогда я здесь погуляю'; } sfx('hello', c.e.k); uiCtx(); saveNow(); break; // сразу: закроют игру через секунду — не забудет
    case 'folkwear': c.e.v = ((c.e.v | 0) + 1) % FOLK_LOOKS; sfx('place', 'wool'); need(); saveSoon(true); uiCtx(); break;
    case 'folk': ST.folk = ST.folk === false; flip(el, ST.folk); need(); saveSoon(true); break;
    case 'pettame': c.e.tame = !c.e.tame; if (!c.e.tame) c.e.home = [c.e.c[0], c.e.c[2]]; sfx(c.e.k); uiCtx(); saveNow(); break; // сразу: закроют игру через секунду — не забудет
    case 'settimer': case 'setlogic': setKind(c.x, c.y, c.z, +d); sfx('switch'); uiCtx(); break;
    case 'noted': setNote(c.x, c.y, c.z, noteOf(getMeta(G.w, c.x, c.y, c.z)) + +d); G.onFx('note', c.x, c.y, c.z, getMeta(G.w, c.x, c.y, c.z)); uiCtx(); break;
    case 'signok': { const s = UI.signAt; setSign(s[0], s[1], s[2], $('#sgT').value.replace(/\s+/g, ' ').trim()); closeSheet(); sfx('tick'); break; }
    // мир вокруг
    case 'around': showAround(); break;
    case 'tod': setTod(+d, 1300); $('#todR').value = d; $('#todT').textContent = fmtHour(+d); saveSoon(true); break;
    case 'timego': ST.timeGo = !ST.timeGo; flip(el, ST.timeGo); saveSoon(true); break;
    case 'shade': shadeSet(d); for (const b of el.parentNode.children) b.classList.toggle('on', b === el); el.parentNode.nextElementSibling.textContent = shadeNote(); break;
    case 'wx': ST.wx = d; if (d === 'auto') WX.t = 0; for (const b of el.parentNode.children) b.classList.toggle('on', b === el); need(); saveSoon(true); break;
    case 'pets': ST.pets = ST.pets === false; flip(el, ST.pets); need(); saveSoon(true); break;
    case 'nature': ST.nature = ST.nature === false; store.set('nature', ST.nature); flip(el, ST.nature); break;
    case 'eco': ST.eco = !ST.eco; store.set('eco', ST.eco); flip(el, ST.eco); if (ST.eco) lifeReset(); need(); break;
    // фото
    case 'photo': photoOn(); break;
    case 'phx': photoOff(); break;
    case 'phspin': phSpin(!ST.photo.spin); break;
    case 'phshot': photoShot(); break;
    case 'shotsave': shotSave(); break;
    case 'shotshare': try { await navigator.share({ files: [UI.shot.file], title: UI.shot.name }); } catch (e) { if (!e || e.name !== 'AbortError') shotSave(); } break;
    // палитра
    case 'fam': showFam(el.dataset.f); break;
    case 'favedit': palFav(!UI.favEdit); break;
    default: break;
  }
}
