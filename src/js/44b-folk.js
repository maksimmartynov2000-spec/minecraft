// ===================== Жители: ходят по дорожкам, сидят на лавках, ночью спят в домах с кроватями =====================
// {k: 'man' | 'woman' | 'kid', x, y, z, yaw, c — ячейка, n — следующая, home — где поселили, v — наряд, nm — имя, tame — идёт за вами,
//  st — чем занят: 'go' идёт по пути path, 'sit', 'sleep', '' — стоит; goal — куда идёт: {k: 'seat' | 'bed' | 'spot' | 'who', at: [x, y, z]}}
// Путь ищется понемногу (FQ.job): за кадр — несколько сотен ячеек, один житель за раз, поэтому кадр не тормозит.
const FOLK = {
  man: { name: 'Житель', sp: 1.5, r: 0.28, h: 1.8, k: 1, names: ['Фома', 'Тихон', 'Савва', 'Лукьян', 'Макар', 'Гордей', 'Елисей', 'Потап', 'Игнат', 'Захар', 'Прохор', 'Архип'] },
  woman: { name: 'Жительница', sp: 1.45, r: 0.28, h: 1.78, k: 0.97, names: ['Аглая', 'Марфа', 'Стеша', 'Прасковья', 'Фрося', 'Ульяна', 'Устинья', 'Глаша', 'Лукерья', 'Агафья', 'Пелагея', 'Феня'] },
  kid: { name: 'Ребёнок', sp: 1.8, r: 0.24, h: 1.25, k: 0.68, names: ['Тишка', 'Кузя', 'Нюша', 'Дуняша', 'Прошка', 'Маруся', 'Гришка', 'Лушка', 'Яшка', 'Груня'] },
};
const FOLK_MAX = 40, FOLK_LOOKS = 6;
const isFolk = (e) => !!FOLK[e.k];
const folkName = (e) => { const l = FOLK[e.k].names; return l[(e.nm | 0) % l.length]; };
const FQ = { job: null, wait: [] };
const T_SPOT = new Uint8Array(NBLOCKS); // 1 — сесть, 2 — кровать
BL.forEach((b) => { if (SEAT[b.key]) T_SPOT[b.id] = 1; else if (b.attach === 'bed' && b.key !== 'crib') T_SPOT[b.id] = 2; });
const T_DOOR = new Uint8Array(NBLOCKS);
BL.forEach((b) => { if (b.shape === 'door' || b.shape === 'gate') T_DOOR[b.id] = 1; });
// дорожка: всё ровное, что не трава, земля, песок и снег
const T_ROAD = new Uint8Array(NBLOCKS);
BL.forEach((b) => { if ((b.shape === 'cube' || b.shape === 'slab' || b.shape === 'stairs') && !/^(grass|grass_snow|dirt|sand|sand_red|snow|ice|leaves|farmland|moss|clay|stone$|log|bedrock)/.test(b.key)) T_ROAD[b.id] = 1; });
for (const k of ['paving', 'gravel', 'road']) T_ROAD[BID[k]] = 2; // мощёные и насыпные — самые удобные

// высота, на которой житель стоит в ячейке, или null. Двери и калитки не мешают: он их откроет
function folkY(w, x, y, z) {
  if (x < 0 || z < 0 || x >= W || z >= D || y < 1 || y >= H - 2) return null;
  const i = idx(x, y, z), id = w.id[i], up = w.id[i + W * D], dn = w.id[i - W * D];
  if (w.rideNo.size && w.rideNo.has(i)) return null; // здесь крутится карусель
  if (id === 0 && up === 0 && T_SOLID[dn]) return y; // чаще всего
  if (id === BID.water || dn === BID.water || T_SOLID[id] || T_SOLID[up]) return null;
  let top = y;
  if (!T_DOOR[id]) {
    const bx = []; collBoxes(w, x, y, z, bx);
    for (const b of bx) { if (b[4] - y > 0.6) return null; top = Math.max(top, b[4]); }
  }
  if (top === y) {
    const bx = []; collBoxes(w, x, y - 1, z, bx);
    let t = -1; for (const b of bx) t = Math.max(t, b[4]);
    if (t < y - 0.01 || t > y + 0.01) return null;
  }
  for (const k of [1, 2]) {
    if (k === 2 && top - y < 0.25) break;
    const q = getId(w, x, y + k, z); if (!q || T_DOOR[q]) continue;
    const bx = []; collBoxes(w, x, y + k, z, bx);
    for (const b of bx) if (b[1] < top + 1.65) return null;
  }
  return top;
}
function folkStepTo(w, x0, y0, z0, f) {
  const X = x0 + DIRS[f][0], Z = z0 + DIRS[f][2];
  for (const dy of [0, 1, -1]) {
    const Y = y0 + dy, h = folkY(w, X, Y, Z);
    if (h === null) continue;
    if (dy === 1 && T_SOLID[getId(w, x0, y0 + 2, z0)]) continue; // не стукнуться головой о потолок
    if (dy === -1 && T_SOLID[getId(w, X, Y + 2, Z)]) continue;
    return [X, Y, Z, h];
  }
  return null;
}
// ---------- поиск пути понемногу ----------
// job: {e, goal(x, y, z), B — корзины по цене, cost, from, d, n}; находит самый удобный путь: по дорожке дешевле, чем по траве
function pathStart(e, start, goal, max) {
  const s = idx(start[0], start[1], start[2]);
  return { e, goal, B: [[s]], cost: new Map([[s, 0]]), from: new Map(), d: 0, n: 0, max: max || 2600, out: undefined };
}
function pathRun(w, j, steps) {
  for (let k = 0; k < steps; k++) {
    while (j.d < j.B.length && !(j.B[j.d] && j.B[j.d].length)) j.d++;
    if (j.d >= j.B.length || j.n >= j.max) { j.out = null; return true; }
    const i = j.B[j.d].pop();
    if (j.cost.get(i) !== j.d) continue;
    const [x, y, z] = cellXYZ(i);
    if (j.goal(x, y, z)) {
      const p = []; let q = i;
      while (q !== undefined) { p.push(cellXYZ(q)); q = j.from.get(q); }
      j.out = p.reverse(); return true;
    }
    j.n++;
    for (const f of HF) {
      const s = folkStepTo(w, x, y, z, f); if (!s) continue;
      const n = idx(s[0], s[1], s[2]), here = w.id[n], u = w.id[n - W * D];
      const c = j.d + (T_ROAD[u] === 2 ? 2 : T_ROAD[u] ? 3 : 4) + (s[1] !== y ? 1 : 0) + (here && !T_DOOR[here] && BL[here].shape === 'cross' ? 3 : 0);
      if (j.cost.has(n) && j.cost.get(n) <= c) continue;
      j.cost.set(n, c); j.from.set(n, i); (j.B[c] = j.B[c] || []).push(n);
    }
  }
  return false;
}
// один раз за кадр: продвинуть поиск пути для того, кто ждёт первым
function folkThink(w) {
  if (!FQ.job) {
    const e = FQ.wait.shift(); if (!e || !w.ents.includes(e) || !e.ask) return;
    FQ.job = pathStart(e, e.c, e.ask, e.askMax); FQ.job.w = w;
  }
  const j = FQ.job;
  if (j.w !== w || !w.ents.includes(j.e)) { FQ.job = null; return; }
  if (!pathRun(w, j, 260)) return;
  FQ.job = null; const e = j.e;
  if (e.ask !== j.goal) return; // передумал, пока искали
  e.ask = null;
  if (!j.out || j.out[0].join() !== e.c.join()) { e.goal = null; e.wait = 2 + entRnd() * 4; e.fail = (e.fail || 0) + 1; return; }
  e.fail = 0; e.path = j.out.slice(1); e.st = 'go';
}
function folkAsk(e, goal, fn, max) { e.goal = goal; e.ask = fn; e.askMax = max; e.st = 'wait'; if (!FQ.wait.includes(e)) FQ.wait.push(e); }

// ---------- кто где ----------
function folkNew(w, k, x, y, z, v, nm) {
  const h = folkY(w, x, y, z); if (h === null) return null;
  return { k, x: x + 0.5, y: h, z: z + 0.5, yaw: entRnd() * 6.28, c: [x, y, z], n: null, wait: 1 + entRnd() * 2, home: [x, y, z], v: v || 0, nm: nm || 0, walk: 0, anim: entRnd() * 9, tame: false, st: '', path: null, goal: null };
}
function planFolk(w, k, c) {
  if (w.folkOff) return { why: 'Жители выключены: меню → «Мир вокруг»' };
  const all = w.ents.filter(isFolk);
  if (all.length >= FOLK_MAX) return { why: 'Жителей уже ' + FOLK_MAX + ' — целый город' };
  const used = new Set(all.filter((e) => e.k === k).map((e) => e.nm)), free = FOLK[k].names.map((_, i) => i).filter((i) => !used.has(i));
  const nm = free.length ? free[Math.floor(entRnd() * free.length)] : Math.floor(entRnd() * FOLK[k].names.length);
  for (const dy of [0, 1, -1]) { const e = folkNew(w, k, c[0], c[1] + dy, c[2], Math.floor(entRnd() * FOLK_LOOKS), nm); if (e) return { ent: e, cell: e.c }; }
  return { why: 'Здесь не встать: нужно место в два блока высотой' };
}
function folkBox(e) {
  const P = FOLK[e.k];
  if (e.st === 'sleep') { const d = DIRS[e.bf ^ 1], x1 = e.x + d[0] * P.h, z1 = e.z + d[2] * P.h; return [Math.min(e.x, x1) - 0.3, e.y - 0.1, Math.min(e.z, z1) - 0.3, Math.max(e.x, x1) + 0.3, e.y + 0.5, Math.max(e.z, z1) + 0.3]; }
  return [e.x - P.r, e.y, e.z - P.r, e.x + P.r, e.y + (e.st === 'sit' || e.st === 'ride' ? P.h * 0.75 : P.h), e.z + P.r];
}
const cellKey = (c) => idx(c[0], c[1], c[2]);
const sameCell = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
// занято ли место (лавка, кровать) другим жителем
const spotTaken = (w, e, at) => w.ents.some((o) => o !== e && isFolk(o) && ((o.goal && o.goal.at && o.goal.k !== 'spot' && sameCell(o.goal.at, at)) || (o.bed && sameCell(o.bed, at))));
// лавки (kind 1) или кровати (kind 2) вокруг: [[x, y, z], …], ближние — первыми
function spotsNear(w, c, r, kind) {
  const out = [];
  for (let y = Math.max(1, c[1] - 8); y <= Math.min(H - 2, c[1] + 10); y++) for (let z = Math.max(0, c[2] - r); z <= Math.min(D - 1, c[2] + r); z++) {
    let i = idx(Math.max(0, c[0] - r), y, z);
    for (let x = Math.max(0, c[0] - r); x <= Math.min(W - 1, c[0] + r); x++, i++) if (T_SPOT[w.id[i]] === kind && !(kind === 2 && w.meta[i] & UP)) out.push([x, y, z]);
  }
  return out.sort((p, q) => petDist(p, { x: c[0], y: c[1], z: c[2] }) - petDist(q, { x: c[0], y: c[1], z: c[2] }));
}
// встать рядом с лавкой или кроватью: сбоку, спереди, у любой половины кровати
function nextTo(w, at) {
  const cells = [at], id = getId(w, at[0], at[1], at[2]);
  if (BL[id].attach === 'bed') { const d = bedHead(getMeta(w, at[0], at[1], at[2])); cells.push([at[0] + d[0], at[1], at[2] + d[2]]); }
  return (x, y, z) => cells.some((c) => y === c[1] && Math.abs(x - c[0]) + Math.abs(z - c[2]) === 1);
}
// житель занят делом — встать с лавки или кровати на ту ячейку, откуда пришёл
function folkUp(w, e) {
  if (e.st !== 'sit' && e.st !== 'sleep' && e.st !== 'ride') return;
  e.st = ''; e.goal = null; e.path = null; e.n = null; e.wait = 0.6 + entRnd();
  const h = folkY(w, e.c[0], e.c[1], e.c[2]);
  if (h === null) folkRescue(w, e); else { e.x = e.c[0] + 0.5; e.z = e.c[2] + 0.5; e.y = h; }
}
function folkRescue(w, e) {
  const [x, y, z] = e.c;
  for (let r = 0; r <= 5; r++) for (let dy = 3; dy >= -12; dy--) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
    const h = folkY(w, x + dx, y + dy, z + dz);
    if (h !== null) { e.c = [x + dx, y + dy, z + dz]; e.x = x + dx + 0.5; e.z = z + dz + 0.5; e.y = h; e.n = null; e.path = null; return true; }
  }
  return false;
}
function folkFree(w, e) { e.goal = null; e.ask = null; e.path = null; e.n = null; e.st = ''; folkDoorShut(w, e); }

// ---------- двери ----------
// нижняя ячейка двери (или калитка) в этой ячейке — открыть, а пройдя, закрыть за собой
function folkDoor(w, c, open) {
  const i = idx(c[0], c[1], c[2]), id = w.id[i];
  if (!T_DOOR[id] || !!(w.meta[i] & ON) === open) return false;
  if (BL[id].shape === 'gate') setMetaPlain(i, w.meta[i] ^ ON);
  else { const j = w.meta[i] & UP ? i - W * D : i + W * D; const nm = open ? w.meta[i] | ON : w.meta[i] & ~ON; setMeta([[i, nm], [j, (w.meta[j] & ~ON) | (nm & ON)]], true); }
  if (G.onFx) G.onFx('door', c[0], c[1], c[2], open);
  return true;
}
function folkDoorShut(w, e) {
  const c = e.door; if (!c) return;
  if (w.ents.some((o) => isFolk(o) && (sameCell(o.c, c) || (o.n && o.n[0] === c[0] && o.n[1] === c[1] && o.n[2] === c[2])) && (o !== e || o.n || sameCell(o.c, c)))) return; // в дверях кто-то есть
  e.door = null; if (!(getMeta(w, c[0], c[1], c[2]) & PW)) folkDoor(w, c, false);
}

// ---------- один шаг жизни ----------
// opt.night — пора спать, opt.rain — дождь, who — игрок в прогулке
function folkStep(w, e, dt, who, opt) {
  const P = FOLK[e.k];
  e.anim += dt;
  if (e.hi > 0) { // поздоровался: стоит, повернулся к вам и машет
    e.hi -= dt; e.walk = 0;
    if (e.st === 'ride') { if (!e.goal || !folkRide(w, e, dt, opt)) folkUp(w, e); return; }
    if (e.face !== undefined && e.st !== 'sit' && e.st !== 'sleep') { let d = e.face - e.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; e.yaw += d * Math.min(1, dt * 8); }
    return;
  }
  if (e.st === 'ride') { if (!e.goal || !folkRide(w, e, dt, opt)) folkUp(w, e); return; }
  // сидит или спит
  if (e.st === 'sit' || e.st === 'sleep') {
    e.walk = 0; e.wait -= dt;
    const at = e.goal && e.goal.at, id = at ? getId(w, at[0], at[1], at[2]) : 0, night = opt.night;
    if (!at || T_SPOT[id] !== (e.st === 'sit' ? 1 : 2) || e.tame || (e.st === 'sit' ? e.wait <= 0 || (night && !e.nobed) : !night)) folkUp(w, e);
    return;
  }
  if (e.n) { petGo(w, e, dt, P.sp * (e.tame && who ? 1.9 : opt.rain ? 1.35 : 1), folkY, folkRescue); if (!e.n) folkDoorShut(w, e); return; }
  // стоит в ячейке
  let h = folkY(w, e.c[0], e.c[1], e.c[2]);
  if (h === null) { if (!folkRescue(w, e)) { e.gone = true; return; } h = folkY(w, e.c[0], e.c[1], e.c[2]); }
  e.y = h; e.walk = 0; e.wait -= dt;
  if (e.door && !e.path) folkDoorShut(w, e);
  if (e.st === 'wait') { if (e.ask) return; if (!e.path) e.st = ''; }
  if (e.st === 'go' && e.path) {
    if (e.path.length) {
      const n = e.path[0], f = HF.find((q) => e.c[0] + DIRS[q][0] === n[0] && e.c[2] + DIRS[q][2] === n[2]), s = f === undefined ? null : folkStepTo(w, e.c[0], e.c[1], e.c[2], f);
      if (!s || s[1] !== n[1]) { e.path = null; e.goal = null; e.st = ''; e.wait = 0.5; return; }
      if (T_DOOR[getId(w, s[0], s[1], s[2])] && folkDoor(w, s, true)) e.door = [s[0], s[1], s[2]];
      e.path.shift();
      e.n = s; e.t = 0; e.x0 = e.x; e.y0 = e.y; e.z0 = e.z; e.walk = P.sp;
      return;
    }
    folkArrive(w, e, opt); return;
  }
  if (e.tame && who) {
    const far = Math.hypot(who.x - e.x, who.z - e.z);
    if (far > 24) { const s = petNear(w, who), q = s && folkY(w, s[0], s[1], s[2]); if (q !== null && s) { e.c = s; e.x = s[0] + 0.5; e.z = s[2] + 0.5; e.y = q; } return; }
    if (far > 2.8 && e.wait < 0.5) { const t = [who.x, who.y, who.z]; folkAsk(e, { k: 'who' }, (x, y, z) => Math.hypot(x + 0.5 - t[0], z + 0.5 - t[2]) < 2.1 && Math.abs(y - t[1]) < 2.2, 1400); return; }
    return;
  }
  if (e.wait > 0) return;
  folkChoose(w, e, opt);
}
function folkArrive(w, e, opt) {
  const g = e.goal; e.path = null; e.st = ''; e.wait = 1.5 + entRnd() * 4;
  if (!g) return;
  if (g.k === 'who') { e.goal = null; e.wait = 0.3; return; }
  if (g.k === 'spot') { e.goal = null; if (g.yaw !== undefined) e.yaw = g.yaw; if (g.talk && w.ents.includes(g.talk)) { e.wait = 4 + entRnd() * 5; e.talk = e.wait; e.yaw = Math.atan2(-(g.talk.x - e.x), -(g.talk.z - e.z)); if (g.talk.st === '' && !g.talk.n) { g.talk.wait = e.wait; g.talk.talk = e.wait; g.talk.yaw = e.yaw + Math.PI; } } return; }
  if (g.k === 'ride') { if (!T_RIDE[getId(w, g.at[0], g.at[1], g.at[2])]) { e.goal = null; return; } e.st = 'ride'; e.wait = 22 + entRnd() * 26; return; }
  const id = getId(w, g.at[0], g.at[1], g.at[2]);
  if (!T_SPOT[id] || w.ents.some((o) => o !== e && isFolk(o) && (o.st === 'sit' || o.st === 'sleep') && o.goal && sameCell(o.goal.at, g.at))) { e.goal = null; return; }
  const f = getMeta(w, g.at[0], g.at[1], g.at[2]) & FMASK, d = DIRS[f] || DIRS[4];
  if (g.k === 'seat') {
    e.st = 'sit'; e.wait = opt.night ? 30 : 14 + entRnd() * 26; e.yaw = yawOf(f);
    e.x = g.at[0] + 0.5 + d[0] * 0.08; e.z = g.at[2] + 0.5 + d[2] * 0.08; e.y = g.at[1] + SEAT[BL[id].key] / 16;
  } else { // лечь: ногами к изножью, головой на подушку
    e.st = 'sleep'; e.bed = g.at.slice(); e.bf = f; e.yaw = yawOf(f);
    e.x = g.at[0] + 0.5 + d[0] * 0.28; e.z = g.at[2] + 0.5 + d[2] * 0.28; e.y = g.at[1] + 9 / 16;
  }
}
const yawOf = (f) => [-Math.PI / 2, Math.PI / 2, 0, 0, Math.PI, 0][f];
// чем заняться
function folkChoose(w, e, opt) {
  e.talk = 0;
  if (opt.night) {
    // своя кровать, а если её нет — свободная рядом
    if (e.bed && T_SPOT[getId(w, e.bed[0], e.bed[1], e.bed[2])] !== 2) e.bed = null;
    if (!e.bed && !(e.bedAt > 0)) { const b = spotsNear(w, e.c, 44, 2).find((s) => !spotTaken(w, e, s)); if (b) e.bed = b; else e.bedAt = 5; }
    if (e.bed && (e.fail || 0) < 3) { e.nobed = false; folkAsk(e, { k: 'bed', at: e.bed }, nextTo(w, e.bed), 5200); return; }
    if (e.bed) { e.bed = null; e.fail = 0; e.bedAt = 5; }
    e.bedAt--; e.nobed = true;
  } else { e.bedAt = 0; e.nobed = false; }
  if (!opt.night && w.rides.size && entRnd() < (e.k === 'kid' ? 0.6 : 0.35) && folkToRide(w, e)) return;
  const r = entRnd(), H0 = e.bed || e.home;
  if (r < (opt.night ? 0.8 : 0.42)) {
    const s = spotsNear(w, e.c, 20, 1).filter((q) => !spotTaken(w, e, q) && !(e.last && sameCell(e.last, q)));
    if (s.length) { const at = s[Math.floor(entRnd() * Math.min(s.length, 6))]; e.last = at; folkAsk(e, { k: 'seat', at }, nextTo(w, at)); return; }
  }
  if (r > 0.82 && !opt.night) { // подойти поболтать
    const o = w.ents.find((q) => q !== e && isFolk(q) && q.st === '' && !q.n && !q.tame && Math.hypot(q.x - e.x, q.z - e.z) < 16 && entRnd() < 0.7);
    if (o) { const c = o.c.slice(); folkAsk(e, { k: 'spot', talk: o }, (x, y, z) => Math.abs(x - c[0]) + Math.abs(z - c[2]) === 1 && Math.abs(y - c[1]) < 2); return; }
  }
  if (opt.night && r > 0.5) { e.wait = 4 + entRnd() * 8; return; }
  // погулять: из нескольких мест вокруг выбрать то, что на дорожке и не очень далеко от дома
  let best = null;
  for (let n = 0; n < 26; n++) {
    const a = entRnd() * 6.28, q = 3 + entRnd() * 13, x = Math.floor(e.c[0] + Math.cos(a) * q), z = Math.floor(e.c[2] + Math.sin(a) * q);
    for (const dy of [0, 1, -1, 2, -2, 3, -3]) {
      const y = e.c[1] + dy; if (folkY(w, x, y, z) === null) continue;
      const v = T_ROAD[getId(w, x, y - 1, z)] * 3 + entRnd() * 3 - Math.max(0, Math.hypot(x - H0[0], z - H0[2]) - 18) * 0.5 - (w.ents.some((o) => o !== e && isFolk(o) && sameCell(o.c, [x, y, z])) ? 9 : 0);
      if (!best || v > best[0]) best = [v, x, y, z];
      break;
    }
  }
  if (!best) { e.wait = 2 + entRnd() * 3; return; }
  const [, X, Y, Z] = best; folkAsk(e, { k: 'spot' }, (x, y, z) => x === X && y === Y && z === Z);
}

// ---------- сохранение ----------
function folkSave(e) { const o = { k: e.k, c: e.c, h: e.home, v: e.v, nm: e.nm, tm: e.tame ? 1 : 0 }; if (e.bed) o.b = e.bed; return o; }
function folkLoad(w, s) {
  const I = Number.isInteger, c = s.c.slice(0, 3), ok3 = (a) => Array.isArray(a) && a.length === 3 && a.every(I) && inb(a[0], a[1], a[2]);
  const e = folkNew(w, s.k, c[0], c[1], c[2], s.v | 0, s.nm | 0) || { k: s.k, x: c[0] + 0.5, y: c[1], z: c[2] + 0.5, yaw: 0, c, n: null, wait: 0, home: c.slice(), v: s.v | 0, nm: s.nm | 0, walk: 0, anim: 0, tame: false, st: '', path: null, goal: null };
  if (ok3(s.h)) e.home = s.h.slice(); if (ok3(s.b)) e.bed = s.b.slice();
  e.v = Math.abs(e.v) % FOLK_LOOKS; e.nm = Math.abs(e.nm); e.tame = !!s.tm;
  return e;
}
// что скажет житель, если его коснуться
function folkSays(e, o) {
  const L = [];
  if (e.st === 'ride') return ['Э-ге-гей!', 'Ух, как высоко!', 'Ещё кружочек!', 'Присоединяйтесь!', 'Голова кругом, а весело!'][Math.floor(entRnd() * 5)];
  if (e.st === 'sleep') return ['Хр-р-р… ещё пять минуточек', 'Тс-с, спит'][e.nm % 2];
  if (o.night) L.push('Пора бы и спать…', e.bed ? 'Иду домой, поздно уже' : 'Мне бы кровать — и крышу над ней', 'Какие звёзды сегодня!');
  else {
    if (o.rain) L.push('Ну и ливень!', 'Хорошая погода для чая', 'Цветам дождик на пользу');
    if (o.snow) L.push('Снег! Пойдёмте лепить снеговика', 'Щёки мёрзнут, а красиво');
    if (e.st === 'sit') L.push('Сижу, любуюсь видом', 'Хорошая скамейка, удобная', 'Присаживайтесь рядом!');
    if (o.tod < 11) L.push('Доброе утро!', 'С утра пораньше — и уже за дело'); else if (o.tod > 17) L.push('Добрый вечер!', 'Какой закат сегодня'); else L.push('Добрый день!', 'Гуляю вот. Красиво тут у вас');
    L.push('Построите ещё один домик?', 'А дорожки бы замостить…', 'Здравствуйте, здравствуйте!', 'Мне тут нравится');
    if (e.k === 'kid') L.push('А давайте построим крепость!', 'Я уже умею считать до ста!', 'Догоняйте!', 'А где кошка?');
  }
  e.say = ((e.say === undefined ? Math.floor(entRnd() * 99) : e.say) + 1) % 9973;
  return L[e.say % L.length];
}
