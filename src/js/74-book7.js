// ===================== Справочник: список с фильтрами, постройка со всех сторон, стили, конструктор домов =====================
const BOOK_SIZES = [['', 'Любой размер'], ['s', 'до 100', 0, 100], ['m', '100–500', 100, 500], ['l', '500–2000', 500, 2000], ['xl', 'больше 2000', 2000, 1e9]];
const bookSize = (n) => (n <= 100 ? 's' : n <= 500 ? 'm' : n <= 2000 ? 'l' : 'xl');
const ICO_DICE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="8.6" cy="8.6" r="1.3" fill="currentColor"/><circle cx="15.4" cy="8.6" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="8.6" cy="15.4" r="1.3" fill="currentColor"/><circle cx="15.4" cy="15.4" r="1.3" fill="currentColor"/></svg>';
const ICO_HOUSE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 5l8 6.5M6 10v9h12v-9M10 19v-5h4v5"/></svg>';
// считать постройки понемногу заранее, чтобы справочник открывался сразу
let bookWarm = 0;
function bpWarm() {
  clearTimeout(bookWarm);
  const step = () => { const t = now(); while (now() - t < 6) { const d = BLUEPRINTS.find((q) => !q.warm); if (!d) return; d.warm = true; void d.cells.length; } bookWarm = setTimeout(step, 40); };
  bookWarm = setTimeout(step, 1500);
}
function showBook(back) {
  const mine = mineList(), all = mine.concat(BLUEPRINTS), F = UI.bookF || (UI.bookF = { size: '', coll: '', q: '' });
  if (UI.bookSec === 'mine' && !mine.length) UI.bookSec = 'all';
  const sec = UI.bookSec || 'all', y = UI.bookY || 0;
  let h = head('Справочник · ' + BLUEPRINTS.length);
  h += '<div class="bktop"><div class="bk2"><button type="button" class="btn" data-act="gen">' + ICO_HOUSE + '<span>Конструктор<i class="lg"> домов</i></span></button><button type="button" class="btn" data-act="genrnd">' + ICO_DICE + 'Случайный дом</button></div>';
  h += '<label class="fld srch"><input id="bpQ" type="search" placeholder="Найти: дом, мост, кухня…" autocomplete="off" enterkeyhint="search" value="' + esc(back ? F.q : '') + '"></label></div>';
  if (!back) F.q = '';
  h += '<div class="opts bsec">' + [{ id: 'all', name: 'Все' }].concat(mine.length ? [BP_MINE] : [], BP_SECS).map((c) => '<button type="button" data-act="bsec" data-s="' + c.id + '" class="' + (c.id === sec ? 'on' : '') + '">' + esc(c.name) + '</button>').join('') + '</div>';
  h += '<div class="bkf"><div class="opts bsec bsz">' + BOOK_SIZES.map(([k, n]) => '<button type="button" data-act="bsize" data-s="' + k + '" class="' + (k === F.size ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
  h += '<div class="cat">Подборки</div><div class="opts bsec bcl">' + BP_COLL.map((c) => '<button type="button" data-act="bcoll" data-s="' + c.id + '" class="' + (c.id === F.coll ? 'on' : '') + '">' + esc(c.name) + '</button>').join('') + '</div></div>';
  const card = (d) => {
    const sn = d.mine ? 'мои' : (BP_SECS.find((c) => c.id === d.sec) || {}).name || '', n = d.cells.length;
    return (d.mine ? '<div class="bpw">' : '') + '<button type="button" class="bpc" data-act="bpv" data-id="' + d.id + '" data-sec="' + d.sec + '" data-z="' + bookSize(n) + '" data-n="' + esc(norm(d.name + ' ' + d.note + ' ' + sn)) + '"><div class="bi"><img alt="" data-bp="' + d.id + '"' + (ICON.cache.has('bp:' + d.id) ? ' src="' + bpIcon(d.id) + '"' : '') + '></div><div class="bx"><b>' + esc(d.name) + '</b><small>' + esc(d.note) + '</small><small>' + bpFacts(d) + '</small>' + bpTags(d) + '</div></button>' + (d.mine ? '<button type="button" class="ib more" data-act="minemenu" data-id="' + d.id + '" aria-label="Переименовать или удалить «' + esc(d.name) + '»">' + ICO.dots + '</button></div>' : '');
  };
  // сразу — карточки двух-трёх экранов, остальные добавляются следом, пока их не видно: окно открывается без паузы
  const first = !back && sec === 'all' && !F.size && !F.coll ? 18 : all.length; bookRest = all.slice(first); bookCard = card;
  h += '<div class="bps">' + all.slice(0, first).map(card).join('') + '</div>';
  h += '<p class="pnone" hidden>Ничего не нашлось — попробуйте другое слово, размер или раздел «Все».</p>';
  h += '<div style="margin-top:18px">' + ghostPicker() + '</div>';
  openSheet('book', h, true);
  $('#bpQ').addEventListener('input', bookFilter);
  bookShow(); $('#sheet').style.minHeight = '';
  if (back) $('#sheet').scrollTop = y;
  bookIcons();
  if (bookRest.length) setTimeout(bookMore, 80);
}
let bookRest = [], bookCard = null;
// n карточек; ms — сколько можно считать подряд
function bookAdd(n, ms) { const g = document.querySelector('#sheet .bps'); if (g && bookRest.length) { const t = now(); let h = ''; while (n-- > 0 && bookRest.length && !(ms && now() - t > ms)) h += bookCard(bookRest.shift()); g.insertAdjacentHTML('beforeend', h); bookIcons(); } }
function bookMore() { if (UI.sheet !== 'book' || !bookRest.length) return; bookAdd(28, 20); if (bookRest.length) setTimeout(bookMore, 10); }
const nfRu = new Intl.NumberFormat('ru'), nf = (n) => nfRu.format(n);
const bpFacts = (d) => nf(d.cells.length) + ' ' + plural(d.cells.length, 'блок', 'блока', 'блоков') + ' · ' + cnt5(d.size[1], 'слой', 'слоя', 'слоёв');
const bpFolk = (d) => (d.items || []).filter((c) => FOLK[BL[c[3]].key]).length;
const bpTags = (d) => (d.mech || bpFolk(d) ? '<span class="tag">' + [d.mech ? 'Механизм' : '', bpFolk(d) ? cnt5(bpFolk(d), 'житель', 'жителя', 'жителей') : ''].filter(Boolean).join(' · ') + '</span>' : '');
// раздел, размер, подборка и слово — вместе
// поиск, раздел, размер — по всем карточкам
function bookFilter() { bookAdd(1e9); bookShow(); }
function bookShow() {
  const q = $('#bpQ'); if (!q) return;
  keepHeight();
  const F = UI.bookF, t = norm(q.value.trim()), sec = UI.bookSec || 'all', coll = F.coll && BP_COLL.find((c) => c.id === F.coll); F.q = q.value;
  const has = coll ? new Set(coll.ids || BLUEPRINTS.filter(coll.fn).map((d) => d.id)) : null;
  let any = false;
  for (const b of document.querySelectorAll('#sheet .bpc')) {
    const ok = (sec === 'all' || b.dataset.sec === sec) && (!F.size || b.dataset.z === F.size) && (!has || has.has(b.dataset.id)) && (!t || qHit(b.dataset.n, t));
    const el = b.parentNode.classList.contains('bpw') ? b.parentNode : b; b.hidden = el.hidden = !ok; if (ok) any = true;
    el.style.order = t && ok && !qHit(norm(BP[b.dataset.id].name), t) ? 1 : ''; // нашлось в названии — выше, чем в описании
  }
  document.querySelector('#sheet .pnone').hidden = any;
}

// ---------- постройка со всех сторон ----------
function showBp(id, keep) {
  const d = bpGet(id); if (!d) return;
  const base = d.base ? bpGet(d.base) : d, sty = bpStylable(base);
  if (UI.sheet === 'book') UI.bookY = $('#sheet').scrollTop;
  const info = () => '<p class="v3i"><b>' + bpFacts(d) + '</b> · ' + d.size[0] + ' × ' + d.size[2] + (bpFolk(d) ? ' · заселятся: ' + cnt5(bpFolk(d), 'житель', 'жителя', 'жителей') : '') + (d.mech ? ' · механизм' : '') + (d.sink ? '<br>Низ встаёт вровень с землёй' : '') + '</p>';
  const btns = '<div class="btns"><button type="button" class="btn" data-act="book7">' + ICO.back7 + 'К списку</button><button type="button" class="btn primary" data-act="bp" data-id="' + esc(id) + '">Построить</button></div>';
  if (keep && UI.sheet === 'bpv') { $('#v3t').textContent = d.name; $('#v3i').innerHTML = info(); $('#v3b').innerHTML = btns; for (const x of document.querySelectorAll('#sheet [data-act="bpsty"]')) x.classList.toggle('on', x.dataset.s === (d.style || '')); }
  else {
    let h = '<div class="sh-h"><h2 id="v3t">' + esc(d.name) + '</h2><button type="button" class="ib" data-act="close" aria-label="Закрыть">' + ICO.x + '</button></div>';
    h += '<div class="v3w"><div class="v3d" id="v3d"></div><div class="v3c"><p>' + esc(d.note) + '</p><div id="v3i">' + info() + '</div>';
    if (sty) h += '<div class="cat">Стиль</div><div class="opts sty"><button type="button" data-act="bpsty" data-s="" data-id="' + esc(base.id) + '" class="' + (d.style ? '' : 'on') + '">Как есть</button>' + BP_STYLES.map((s) => '<button type="button" data-act="bpsty" data-s="' + s.id + '" data-id="' + esc(base.id) + '" class="' + (d.style === s.id ? 'on' : '') + '"><i style="background:linear-gradient(135deg,' + s.col[0] + ' 50%,' + s.col[1] + ' 50%)"></i>' + s.name + '</button>').join('') + '</div>';
    h += '<div id="v3b">' + btns + '</div></div></div>';
    openSheet('bpv', h, true);
  }
  pvShow($('#v3d'), id, keep);
}
ICO.back7 = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
// постройка готова — заселить тех, кто в ней записан
function bpHome() {
  const r = G.bp && !bpLeft() ? bpPeople() : null; if (!r) return;
  saveSoon(true); need(); uiMode();
  toast(r.folk ? 'Заселились: ' + cnt5(r.folk, 'житель', 'жителя', 'жителей') + (ST.folk === false ? '. Жители выключены — меню, «Мир вокруг»' : '') : 'Всё готово — кое-кто уже здесь', 2600);
}

// ---------- конструктор домов ----------
function showGen(o) {
  UI.gen = o || genRead('gen:' + (store.get('gen', '') || '')) || { w: 11, d: 9, f: 2, s: 'cream', r: 0, x: 63 & ~GX.garage, n: 5 };
  if (UI.sheet === 'book') UI.bookY = $('#sheet').scrollTop;
  let h = head('Конструктор домов');
  h += '<div class="v3w"><div class="v3d" id="v3d"></div><div class="v3c" id="genC"></div></div>';
  openSheet('gen', h, true); genUi();
}
function genUi(keep) {
  const o = UI.gen, el = $('#genC'); if (!el) return;
  store.set('gen', genId(o).slice(4));
  const step = (k, name, by) => '<div class="stp"><span>' + name + '</span><button type="button" class="ib" data-act="genstep" data-k="' + k + '" data-d="-' + by + '" aria-label="' + name + ': меньше"' + (o[k] <= GEN_LIM[k][0] ? ' disabled' : '') + '>−</button><b>' + o[k] + '</b><button type="button" class="ib" data-act="genstep" data-k="' + k + '" data-d="' + by + '" aria-label="' + name + ': больше"' + (o[k] >= GEN_LIM[k][1] ? ' disabled' : '') + '>+</button></div>';
  const d = bpGet(genId(o));
  let h = '<p class="v3i"><b>' + esc(d.name) + '</b> · ' + bpFacts(d) + '</p>';
  h += '<div class="stps">' + step('f', 'Этажи', 1) + step('w', 'Ширина', 2) + step('d', 'Глубина', 2) + '</div>';
  h += '<div class="cat">Стиль</div><div class="opts sty">' + Object.entries(GEN_STY).map(([k, s]) => '<button type="button" data-act="gensty" data-s="' + k + '" class="' + (k === o.s ? 'on' : '') + '"><i style="background:linear-gradient(135deg,' + s.col[0] + ' 50%,' + s.col[1] + ' 50%)"></i>' + s.name + '</button>').join('') + '</div>';
  h += '<div class="cat">Крыша</div><div class="opts">' + GEN_ROOF.map((n, k) => '<button type="button" data-act="genroof" data-s="' + k + '" class="' + (k === o.r ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
  h += '<div class="cat">Дополнения</div><div class="opts">' + GX_NAME.map(([k, n]) => { const off = k === 'balcony' && o.f < 2; return '<button type="button" data-act="genx" data-s="' + k + '" aria-pressed="' + !!(o.x & GX[k] && !off) + '" class="' + (o.x & GX[k] && !off ? 'on' : '') + '"' + (off ? ' disabled style="opacity:.45"' : '') + '>' + n + '</button>'; }).join('') + '</div>';
  h += '<div class="btns gn"><button type="button" class="btn" data-act="genrnd">' + ICO_DICE + 'Случайный</button><button type="button" class="btn" data-act="genvar">' + ICO.rot + 'Другой вариант</button></div>';
  h += '<div class="btns gn"><button type="button" class="btn" data-act="gensave">' + ICO.star + 'В «Мои»</button><button type="button" class="btn primary" data-act="bp" data-id="' + genId(o) + '">Построить</button></div>';
  el.innerHTML = h;
  pvShow($('#v3d'), genId(o), keep);
}
function onBook7(act, el) {
  const d = el.dataset, F = UI.bookF, o = UI.gen;
  const one = (sel) => { for (const x of document.querySelectorAll(sel)) x.classList.toggle('on', x === el); };
  switch (act) {
    case 'bsec': UI.bookSec = d.s; one('.bsec [data-act="bsec"]'); bookFilter(); return true;
    case 'bsize': F.size = d.s; one('.bsz button'); bookFilter(); return true;
    case 'bcoll': F.coll = F.coll === d.s ? '' : d.s; one('.bcl button'); el.classList.toggle('on', F.coll === d.s); if (F.coll) { UI.bookSec = 'all'; for (const x of document.querySelectorAll('.bsec [data-act="bsec"]')) x.classList.toggle('on', x.dataset.s === 'all'); } bookFilter(); return true;
    case 'bpv': showBp(d.id); return true;
    case 'book7': showBook(true); return true;
    case 'bpsty': showBp(d.s ? d.id + '@' + d.s : d.id, true); sfx('tick'); return true;
    case 'gen': showGen(); return true;
    case 'genrnd': if (UI.sheet === 'gen') { UI.gen = genRandom(); genUi(true); } else showGen(genRandom()); sfx('tick'); return true;
    case 'genvar': o.n = (o.n + 1 + Math.floor(Math.random() * 97)) % 1000; genUi(true); sfx('tick'); return true;
    case 'genstep': o[d.k] = clamp(o[d.k] + +d.d, GEN_LIM[d.k][0], GEN_LIM[d.k][1]); genUi(true); sfx('tick'); return true;
    case 'gensty': o.s = d.s; genUi(true); sfx('tick'); return true;
    case 'genroof': o.r = +d.s; genUi(true); sfx('tick'); return true;
    case 'genx': o.x ^= GX[d.s]; genUi(true); sfx('tick'); return true;
    case 'gensave': { const g = bpGet(genId(o)); let k = 1; const used = new Set(mineList().map((q) => q.name)); while (used.has(g.name + ' ' + k)) k++; const r = mineAdd(g.name + ' ' + k, g.cells, g.sink); if (r.why) toast(r.why, 4000); else { sfx('done'); toast('В справочнике, раздел «Мои»: ' + g.name + ' ' + k, 2400); } return true; }
  }
  return false;
}
