// ===================== Музыка: запись с пианино, музыкальная шкатулка =====================
// Мелодия — [[время в мс, полутон 0…24], …]. В шкатулке она хранится текстом (w.signs): «название|голос|по кругу|ноты»,
// нота — полутон одной буквой и пауза после прошлой в сотых долях секунды (основание 36), ноты через точку.
// Свои мелодии — в `sht:songs`: [{n: название, d: ноты}]. Готовые — старинные и классика, записаны здесь нотами.
const SONG_NOTES = 320, SONG_MS = 90000, SONG_NAME = 30;
const VOICES = [['bell', 'Шкатулка'], ['piano', 'Пианино'], ['harp', 'Арфа'], ['flute', 'Флейта'], ['marimba', 'Маримба']];
function songPack(notes) { let p = 0; return notes.slice(0, SONG_NOTES).map(([t, s]) => { const d = Math.max(0, Math.round((t - p) / 10)); p += d * 10; return s.toString(36) + d.toString(36); }).join('.'); }
function songRead(d) {
  const out = []; let t = 0;
  for (const q of String(d || '').split('.')) {
    if (!/^[0-9a-o][0-9a-z]{1,3}$/.test(q)) continue;
    t += parseInt(q.slice(1), 36) * 10; out.push([t, parseInt(q[0], 36)]);
    if (out.length >= SONG_NOTES) break;
  }
  return out;
}
const songLen = (notes) => (notes.length ? notes[notes.length - 1][0] + 900 : 0);
// ноты буквами: c d e f g a b — первая октава, C D E… — вторая, # и - — диез и бемоль, цифра — длительность в восьмых (2 — четверть)
function tune(bpm, text) {
  const S = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, out = []; let t = 0;
  for (const q of text.split(/[\s|]+/).filter(Boolean)) {
    const m = /^([a-gA-G])([#-]?)(\d*)$/.exec(q); if (!m) throw new Error('нота ' + q);
    const lo = m[1].toLowerCase();
    out.push([Math.round(t), S[lo] + (m[1] === lo ? 0 : 12) + (m[2] === '#' ? 1 : m[2] === '-' ? -1 : 0)]);
    t += (+m[3] || 2) * 30000 / bpm;
  }
  return out;
}
const TUNES = [
  { n: 'Звёздочка', by: 'старинная французская', notes: tune(112, 'c c g g | a a g4 | f f e e | d d c4 | g g f f | e e d4 | g g f f | e e d4 | c c g g | a a g4 | f f e e | d d c4') },
  { n: 'Ода к радости', by: 'Бетховен', notes: tune(116, 'e e f g | g f e d | c c d e | e3 d1 d4 | e e f g | g f e d | c c d e | d3 c1 c4') },
  { n: 'Менуэт', by: 'Петцольд, из тетради Баха', notes: tune(126, 'D g1 a1 b1 C1 | D g g | E C1 D1 E1 F#1 | G g g | C D1 C1 b1 a1 | b C1 b1 a1 g1 | f# g1 a1 b1 g1 | a6 | D g1 a1 b1 C1 | D g g | E C1 D1 E1 F#1 | G g g | C D1 C1 b1 a1 | b C1 b1 a1 g1 | a b1 a1 g1 f#1 | g6') },
  { n: 'Ёлочка', by: 'Бекман, 1905', notes: tune(120, 'c | a a g a | f c c c | a a b- g | C6 c | d d b- b- | a g f c | a a g a | f6') },
  { n: 'Бубенчики', by: 'Пирпонт, 1857', notes: tune(168, 'e e e4 | e e e4 | e g c3 d1 | e8 | f f f3 f1 | f e e e1 e1 | e d d e | d4 g4 | e e e4 | e e e4 | e g c3 d1 | e8 | f f f3 f1 | f e e e1 e1 | g g f d | c8') },
  { n: 'Во поле берёза', by: 'русская народная', notes: tune(92, 'a1 a1 a1 a1 | g2 f1 f1 | e2 d2 | a1 a1 C1 a1 | g1 g1 f1 f1 | e2 d2 | e2 f2 | g2 f1 f1 | e2 d2 | e2 f2 | g2 f1 f1 | e2 d2') },
  { n: 'Братец Яков', by: 'старинная французская', notes: tune(120, 'f g a f | f g a f | a b- C4 | a b- C4 | C1 D1 C1 b-1 a f | C1 D1 C1 b-1 a f | f c f4 | f c f4') },
];
const songs = () => store.get('songs', []).filter((s) => s && typeof s.n === 'string' && typeof s.d === 'string');
const boxText = (name, voice, rep, notes) => [String(name).replace(/\|/g, ' ').slice(0, SONG_NAME), voice, rep ? 1 : 0, songPack(notes)].join('|');
function boxParse(text) {
  const [n, v, r, d] = String(text || '').split('|'), notes = songRead(d);
  if (!notes.length) return { name: TUNES[0].n, voice: 'bell', rep: false, notes: TUNES[0].notes };
  return { name: n || 'Мелодия', voice: VOICES.some((q) => q[0] === v) ? v : 'bell', rep: r === '1', notes };
}
const boxSong = (i) => boxParse(G.w.signs.get(i));

// ---------- шкатулки играют ----------
const MUS = { play: new Map(), pre: null, rec: null, take: null }; // pre — послушать в окне; rec — идёт запись; take — записали, ещё не сохранили
function musicStart(x, y, z, byPower) {
  const i = idx(x, y, z); if (MUS.play.has(i) || G.w.id[i] !== BID.musicbox) return;
  MUS.play.set(i, { s: boxSong(i), t0: now() + 60, k: 0, pw: !!byPower }); need();
}
function musicStop(i) { if (MUS.play.delete(i)) musicPanel(); }
function musicStopAll() { MUS.play.clear(); MUS.pre = null; }
const musicPanel = () => { if (UI.ctx && UI.ctx.kind === 'musicbox') uiBp(); };
function musicTap(x, y, z) { const i = idx(x, y, z); if (MUS.play.has(i)) musicStop(i); else musicStart(x, y, z); ctxShow('musicbox', { x, y, z }); tip('music'); }
// раз в кадр; true — что-то играет
function musicTick() {
  const t = now();
  if (MUS.pre) {
    const p = MUS.pre;
    if (!UI.sheet) MUS.pre = null;
    else { while (p.k < p.s.notes.length && t >= p.t0 + p.s.notes[p.k][0]) { playSemi(p.s.notes[p.k][1], p.s.voice); p.k++; } if (t > p.t0 + songLen(p.s.notes)) { MUS.pre = null; preMark(); } }
  }
  if (MUS.rec) recTick(t);
  if (!MUS.play.size || !G.w) return false;
  const c = camNow().pos;
  for (const [i, p] of [...MUS.play]) {
    if (G.w.id[i] !== BID.musicbox) { MUS.play.delete(i); continue; }
    const [x, y, z] = cellXYZ(i), d = Math.hypot(x - c[0], y - c[1], z - c[2]), N = p.s.notes;
    while (p.k < N.length && t >= p.t0 + N[p.k][0]) {
      if (t - p.t0 - N[p.k][0] < 400) { playSemi(N[p.k][1], p.s.voice, d); if (!eco() && p.k % 2 === 0) glyphDot('note', x + 0.5 + rnd(-0.25, 0.25), y + 0.75, z + 0.5, [[0.35, 0.75, 1], [1, 0.7, 0.35], [0.6, 0.95, 0.5]][p.k % 3], CAM.mode === 'orbit' ? 0.07 : 0.035); }
      p.k++;
    }
    if (t > p.t0 + songLen(N)) {
      // включили током и ток пропал — доиграла и замолчала
      if (p.s.rep && !(p.pw && !(G.w.meta[i] & PW))) { p.t0 = t; p.k = 0; } else { MUS.play.delete(i); musicPanel(); }
    }
  }
  return true;
}

// ---------- пианино: сыграть и записать ----------
function pianoHit(s) {
  playSemi(s, 'piano');
  const r = MUS.rec; if (!r) return;
  const t = now(); if (r.t0 === null) r.t0 = t;
  r.notes.push([t - r.t0, clamp(s, 0, 24)]);
  if (r.notes.length >= SONG_NOTES) recStop(); else pianoBar();
}
function recTick(t) { const r = MUS.rec; if (UI.sheet !== 'piano') { MUS.rec = null; return; } if (r.t0 !== null && t - r.t0 > SONG_MS) recStop(); }
function recStart() { MUS.rec = { t0: null, notes: [] }; MUS.take = null; MUS.pre = null; pianoBar(); }
function recStop() { const r = MUS.rec; MUS.rec = null; MUS.take = r && r.notes.length ? r.notes : null; if (!MUS.take) toast('Ни одной ноты — нечего сохранять'); pianoBar(); }
function pianoBar() {
  const el = $('#pbar'); if (!el) return;
  const b = (act, text, cls) => '<button type="button" class="btn ' + (cls || '') + '" data-act="' + act + '">' + text + '</button>', r = MUS.rec;
  if (r) { const n = r.notes.length; el.innerHTML = '<p class="recn"><i></i>' + (n ? 'Запись: ' + n + ' ' + plural(n, 'нота', 'ноты', 'нот') : 'Играйте — запись начнётся с первой ноты') + '</p>' + b('recstop', 'Закончить', 'primary'); return; }
  if (MUS.take) { el.innerHTML = '<input id="sgName" maxlength="' + SONG_NAME + '" value="Моя мелодия ' + (songs().length + 1) + '" aria-label="Название мелодии" autocomplete="off">' + b('takeplay', 'Послушать') + b('recgo', 'Заново') + b('takesave', 'Сохранить', 'primary'); return; }
  const n = songs().length;
  el.innerHTML = b('recgo', '<i class="rdot"></i>Записать мелодию') + (n ? b('mysongs', 'Мои мелодии: ' + n) : '');
}
// ---------- окно мелодий: at — ячейка шкатулки или null (просто список своих) ----------
function showTunes(at) {
  UI.boxAt = at || null;
  const cur = at ? boxSong(idx(...at)) : null;
  const row = (k, name, sub, own) => '<div class="trow' + (cur && cur.name === name ? ' on' : '') + '"><button type="button" class="gb pv" data-act="tplay" data-k="' + k + '" aria-label="Послушать: ' + esc(name) + '">' + ICO.play + '</button>'
    + '<button type="button" class="tn" data-act="' + (at ? 'tpick' : 'tplay') + '" data-k="' + k + '"><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></button>'
    + (own ? '<button type="button" class="gb pv" data-act="tdel" data-k="' + k + '" aria-label="Удалить: ' + esc(name) + '">' + ICO.trash + '</button>' : '') + '</div>';
  const my = songs();
  let h = head(at ? 'Мелодия шкатулки' : 'Мои мелодии');
  if (at) h += '<div class="cat">Голос</div>' + opts('tvoice', VOICES, cur.voice) + '<div style="height:8px"></div>' + swRow('trep', ICO.rot, 'По кругу', cur.rep, 'Начинать сначала, пока не остановите');
  if (my.length || !at) h += '<div class="cat">Свои</div>' + my.map((s, k) => row('m' + k, s.n, noteCount(songRead(s.d)), true)).join('');
  if (at) { h += '<div class="cat">Готовые</div>' + TUNES.map((s, k) => row('t' + k, s.n, s.by)).join(''); if (!my.length) h += '<p class="note">Свою мелодию можно записать на пианино: поставьте его и коснитесь.</p>'; }
  openSheet('tunes', h);
}
const noteCount = (l) => l.length + ' ' + plural(l.length, 'нота', 'ноты', 'нот') + ', ' + Math.max(1, Math.round(songLen(l) / 1000)) + ' с';
const tuneBy = (k) => { if (k[0] === 't') { const s = TUNES[+k.slice(1)]; return { name: s.n, notes: s.notes }; } const s = songs()[+k.slice(1)]; return s && { name: s.n, notes: songRead(s.d) }; };
function preMark() { for (const b of document.querySelectorAll('#sheet [data-act="tplay"].pv')) { const on = !!MUS.pre && MUS.pre.key === b.dataset.k; b.classList.toggle('on', on); b.innerHTML = on ? ICO.stop : ICO.play; } }
function preStart(key, s, voice) { if (MUS.pre && MUS.pre.key === key) MUS.pre = null; else MUS.pre = { key, s: { notes: s.notes, voice }, t0: now() + 60, k: 0 }; preMark(); }
function boxSet(ch) {
  const at = UI.boxAt; if (!at) return;
  const i = idx(...at), s = Object.assign(boxSong(i), ch); setSign(at[0], at[1], at[2], boxText(s.name, s.voice, s.rep, s.notes));
  if (MUS.play.has(i)) { MUS.play.delete(i); }
}
function onMusic(act, el) {
  const d = el.dataset.d, k = el.dataset.k, c = UI.ctx;
  switch (act) {
    case 'mbplay': { const i = idx(c.x, c.y, c.z); if (MUS.play.has(i)) musicStop(i); else musicStart(c.x, c.y, c.z); uiCtx(); break; }
    case 'mbpick': showTunes([c.x, c.y, c.z]); break;
    case 'recgo': recStart(); break;
    case 'recstop': recStop(); break;
    case 'takeplay': preStart('take', { notes: MUS.take }, 'piano'); break;
    case 'takesave': {
      const n = ($('#sgName').value || '').trim() || 'Моя мелодия', l = songs();
      if (l.length >= 40) { toast('Мелодий уже 40 — удалите лишнюю'); break; }
      l.unshift({ n: n.replace(/\|/g, ' ').slice(0, SONG_NAME), d: songPack(MUS.take) }); store.set('songs', l);
      MUS.take = null; MUS.pre = null; sfx('done'); toast('Сохранено. Теперь её может играть музыкальная шкатулка', 2800); pianoBar(); break;
    }
    case 'mysongs': showTunes(null); break;
    case 'tplay': { const s = tuneBy(k); if (s) preStart(k, s, UI.boxAt ? boxSong(idx(...UI.boxAt)).voice : 'piano'); break; }
    case 'tpick': { const s = tuneBy(k), at = UI.boxAt; if (!s) break; MUS.pre = null; boxSet({ name: s.name, notes: s.notes }); closeSheet(); musicStart(...at); ctxShow('musicbox', { x: at[0], y: at[1], z: at[2] }); break; }
    case 'tvoice': boxSet({ voice: d }); for (const b of el.parentNode.children) b.classList.toggle('on', b === el); { const s = boxSong(idx(...UI.boxAt)); MUS.pre = null; preStart('v', { notes: s.notes.slice(0, 7) }, d); } break;
    case 'trep': { const s = boxSong(idx(...UI.boxAt)); boxSet({ rep: !s.rep }); flip(el, !s.rep); break; }
    case 'tdel': if (el.dataset.sure) { const l = songs(); l.splice(+k.slice(1), 1); store.set('songs', l); MUS.pre = null; showTunes(UI.boxAt); } else { el.dataset.sure = 1; el.classList.add('sure'); toast('Коснитесь ещё раз — мелодия удалится'); } break;
    default: return false;
  }
  return true;
}
