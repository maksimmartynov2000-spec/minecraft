// ===================== Окна и панели версии 7 =====================
// Радио, цветная лампа, эскалатор, канатка, аттракционы — панелью внизу (ctxPanel7); замок, табло, рамка — окном.
Object.assign(ICO, {
  up: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  lock: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
});
const T7 = {
  art: 'Ставьте картины рядом — они сольются в одну большую: 2 × 2, 3 × 2 и больше.', photo: 'Рамки рядом сливаются в одну. Коснитесь рамки — повесить свой снимок.',
  csofa: 'Диваны рядом соединяются, на повороте получится угол.', kit: 'Шкафы, мойка и плита встают вплотную: столешница будет общей.',
};
// true — у этого есть панель внизу (её покажет ctxShow); false — уже всё сделано
function onUse7(k, x, y, z) {
  switch (k) {
    case 'tip7': tip(x); return false;
    case 'pwheld': toast('Поршень держит ток — уберите ток', 2200); return false;
    case 'pistonno': toast('Поршню тесно: он сдвигает до ' + PUSH_MAX + ' блоков, но не мебель, камин и сундуки', 3000); return false;
    case 'bridgeno': toast(bridgeWhy, 2600); return false;
    case 'codelock': showCode(x, y, z); return false;
    case 'clockboard': showBoard(x, y, z); return false;
    case 'photoframe': showFrame(x, y, z); return false;
    case 'ride': {
      const i = idx(x, y, z);
      if (CAM.mode === 'orbit') { setMeta([[i, G.w.meta[i] ^ ON]]); sfx(G.w.meta[i] & ON ? 'ride' : 'switch'); }
      return true;
    }
    default: return true;
  }
}
const RADIO_NAME = ['красный', 'жёлтый', 'зелёный', 'синий'];
const dots = (act, cols, names, cur) => '<div class="swz" role="group">' + cols.map((c, k) => '<button type="button" data-act="' + act + '" data-d="' + k + '" class="' + (k === cur ? 'on' : '') + '" style="--c:' + c + '" aria-label="' + names[k] + '" title="' + names[k] + '"></button>').join('') + '</div>';
// сижу на аттракционе или еду в кабинке
function ridePanel7(el, r, t) {
  if (r.kind === 'ride') { el.innerHTML = t(BL[r.id].name, 'Смотрите по сторонам') + pGo('ridego', G.w.meta[r.i] & ON ? 'Стоп' : 'Пустить', undefined, 'sec') + pGo('stand', 'Выйти'); return true; }
  if (r.kind === 'cable') { const c = cabinAt(r.p, r.k, ST.time); el.innerHTML = t('Канатная дорога', c.at >= 0 ? 'Станция — можно выйти' : r.out ? 'Выйдем на станции' : 'Едем') + pGo('stand', 'Выйти'); return true; }
  return false;
}
function ctxPanel7(el, c, t, seg, X) {
  const w = G.w, i = c.x !== undefined ? idx(c.x, c.y, c.z) : -1, b = i >= 0 ? BL[w.id[i]] : null, m = i >= 0 ? w.meta[i] : 0;
  if (c.kind === 'ride') {
    if (!b || !b.ride) { UI.ctx = null; return true; }
    const n = w.ents.filter((e) => e.st === 'ride' && idx(e.goal.at[0], e.goal.at[1], e.goal.at[2]) === i).length, on = m & ON;
    el.innerHTML = t(b.name, n ? 'Катаются: ' + n : on ? 'Крутится. Жители придут сами' : 'Стоит') + pGo('rideme', 'Кататься') + pGo('ridego', on ? 'Стоп' : 'Пустить', undefined, 'sec') + pBtn('ridefolk', ICO.folk, 'Позвать жителей') + X;
    return true;
  }
  if (!b || b.key !== c.kind) return false;
  if (c.kind === 'radio_tx' || c.kind === 'radio_rx') el.innerHTML = t(b.name, c.kind === 'radio_tx' ? 'Ток уходит на все приёмники этого цвета' : 'Даёт ток, когда включён передатчик этого цвета') + X + dots('setradio', RADIO_COL, RADIO_NAME.map((n) => 'Канал: ' + n), var2(m));
  else if (c.kind === 'colorlamp') el.innerHTML = t('Лампа: ' + CL_NAME[m & 7], m & ON ? 'Горит' : 'Выключена') + X + dots('setlamp', CL_COL, CL_NAME, m & 7);
  else if (c.kind === 'escalator') el.innerHTML = t('Эскалатор', ESC_NAME[var2(m)].replace(/^./, (s) => s.toUpperCase())) + X + seg('setesc', [[0, 'Вверх'], [1, 'Вниз'], [2, 'Стоит']], var2(m));
  else if (c.kind === 'cable') {
    const p = cablePair(w, c.x, c.y, c.z);
    el.innerHTML = p ? t('Канатная дорога', 'До второй станции ' + Math.round(p.L) + ' ' + plural(Math.round(p.L), 'клетка', 'клетки', 'клеток')) + pGo('cablego', 'Сесть') + X : t('Канатная дорога', 'Поставьте вторую станцию: 4–90 клеток отсюда') + X;
  } else return false;
  return true;
}
// ---------- кодовый замок ----------
function showCode(x, y, z) {
  const i = idx(x, y, z), code = G.w.signs.get(i) || '';
  UI.code = { at: [x, y, z], s: '', step: code ? 'open' : 'set' };
  let h = head('Кодовый замок') + '<p class="note" id="cdN"></p><div class="cdd" id="cdD" aria-live="polite"></div><div class="keys">';
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9']) h += '<button type="button" data-act="cdk" data-d="' + k + '">' + k + '</button>';
  h += '<button type="button" class="sm" data-act="cdnew">' + (code ? 'Сменить' : '') + '</button><button type="button" data-act="cdk" data-d="0">0</button><button type="button" class="sm" data-act="cdk" data-d="x" aria-label="Стереть">Стереть</button></div>';
  openSheet('code', h); codeShow();
}
function codeShow() {
  const C = UI.code; $('#cdN').textContent = { set: 'Придумайте код — 4 цифры. Замок даст ток двери, воротам или лампе.', open: 'Наберите код — замок откроется на 4 секунды.', old: 'Сначала наберите прежний код.', new: 'Новый код — 4 цифры.' }[C.step];
  $('#cdD').innerHTML = [0, 1, 2, 3].map((k) => '<i class="' + (k < C.s.length ? 'on' : '') + '">' + (k < C.s.length ? (C.step === 'set' || C.step === 'new' ? C.s[k] : '•') : '') + '</i>').join('');
  const b = document.querySelector('[data-act="cdnew"]'); if (b) b.style.visibility = C.step === 'open' ? '' : 'hidden';
}
function codeKey(d) {
  const C = UI.code, [x, y, z] = C.at, i = idx(x, y, z); if (G.w.id[i] !== BID.codelock) { closeSheet(); return; }
  if (d === 'x') { C.s = C.s.slice(0, -1); sfx('tick'); codeShow(); return; }
  if (C.s.length >= 4) return;
  C.s += d; sfx('key', d); codeShow(); if (C.s.length < 4) return;
  const code = G.w.signs.get(i) || '', s = C.s;
  setTimeout(() => {
    if (UI.code !== C || UI.sheet !== 'code') return;
    if (C.step === 'set' || C.step === 'new') { setSign(x, y, z, s); sfx('code_ok'); toast('Код сохранён: ' + s, 2200); closeSheet(); return; }
    if (s !== code) { sfx('code_no'); const el = $('#cdD'); el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); C.s = ''; setTimeout(() => UI.sheet === 'code' && codeShow(), 260); return; }
    if (C.step === 'old') { C.step = 'new'; C.s = ''; codeShow(); return; }
    sfx('code_ok'); closeSheet(); pressFor(i, 4000);
  }, 160);
}
// ---------- табло ----------
function showBoard(x, y, z) {
  UI.signAt = [x, y, z];
  const text = G.w.signs.get(idx(x, y, z)) || '';
  let h = head('Табло') + '<label class="fld"><span>Текст — до 24 знаков. Пусто — показывает часы</span><input id="sgT" maxlength="24" value="' + esc(text) + '" placeholder="Например: Касса" autocomplete="off" enterkeyhint="done" autofocus></label>';
  h += '<div class="btns"><button type="button" class="btn" data-act="boardclk">Показывать часы</button><button type="button" class="btn primary" data-act="signok">Готово</button></div>';
  openSheet('sign', h);
}
// ---------- нажатия ----------
function onAct7(act, el) {
  const d = el.dataset.d, c = UI.ctx, w = G.w, i = c && c.x !== undefined ? idx(c.x, c.y, c.z) : -1;
  switch (act) {
    case 'setradio': setMeta([[i, setVar2(w.meta[i], +d)]]); KEEP7.radio_tx = KEEP7.radio_rx = +d << 6; sfx('switch'); saveSoon(); uiCtx(); break;
    case 'setlamp': setMeta([[i, (w.meta[i] & ~FMASK) | +d | (w.meta[i] & PW ? 0 : ON)]]); KEEP7.colorlamp = +d; sfx('switch'); saveSoon(); uiCtx(); break;
    case 'setesc': setMeta(escFlight(w, c.x, c.y, c.z).map((j) => [j, setVar2(w.meta[j], +d)])); KEEP7.escalator = +d << 6; sfx('switch'); saveSoon(); uiCtx(); break;
    case 'cablego': ctxHide(); cableGo(c.x, c.y, c.z); break;
    case 'rideme': ctxHide(); rideGo(c.x, c.y, c.z); tip('ride'); break;
    case 'ridego': { const j = ST.ride && ST.ride.kind === 'ride' ? ST.ride.i : i; setMeta([[j, w.meta[j] ^ ON]]); sfx(w.meta[j] & ON ? 'ride' : 'switch'); need(); saveSoon(); uiCtx(); break; }
    case 'ridefolk': {
      if (w.folkOff) { toast('Жители спрятаны — включите их в «Мир вокруг»'); break; }
      if (!(w.meta[i] & ON)) setMeta([[i, w.meta[i] | ON]]);
      let n = 0; for (const e of w.ents) if (isFolk(e) && !e.tame && e.st !== 'sleep' && e.st !== 'ride' && n < 8 && folkToRide(w, e, i)) n++;
      toast(n ? 'Идут кататься: ' + n : 'Рядом нет свободных жителей — поставьте их из палитры', 2200); sfx(n ? 'ride' : 'deny'); uiCtx(); break;
    }
    case 'cdk': codeKey(d); break;
    case 'cdnew': UI.code.step = 'old'; UI.code.s = ''; sfx('tick'); codeShow(); break;
    case 'boardclk': $('#sgT').value = ''; { const s = UI.signAt; setSign(s[0], s[1], s[2], ''); } closeSheet(); sfx('tick'); break;
    // рамка и альбом
    case 'frset': if (UI.frameAt && frameSet(UI.frameAt, el.dataset.id)) { closeSheet(); sfx('place', 'wood'); } break;
    case 'frshot': UI.frameNext = UI.frameAt; closeSheet(); photoOn(); toast('Выберите вид и нажмите на затвор', 2200); break;
    case 'phdel': if (el.dataset.sure) { photoDel(el.dataset.id).then(() => { if (UI.sheet === 'frame') showFrame(...UI.frameAt); }); } else { el.dataset.sure = 1; el.classList.add('sure'); toast('Коснитесь ещё раз — снимок удалится из альбома и рамок', 2400); } break;
    case 'shotframe': {
      el.disabled = true;
      photoAdd(UI.shot.cv).then((id) => {
        const at = UI.frameNext; UI.frameNext = null;
        if (at && frameSet(at, id)) { closeSheet(); photoOff(); sfx('done'); toast('Снимок в рамке', 1600); } else { toast('Снимок в альбоме. Поставьте «Рамку для фото» и коснитесь её', 3200); closeSheet(); }
      }).catch((e) => { el.disabled = false; toast(e.message || 'Не получилось сохранить снимок', 3200); });
      break;
    }
    default: return false;
  }
  return true;
}
