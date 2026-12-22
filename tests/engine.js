// Проверка ядра без браузера: текстуры, упаковка мира, свет (по кусочку = как целиком), ток, крепления,
// отмена, заготовки (каждую можно построить по слоям), луч, движение игрока.
// Запуск: node tests/engine.js            — всё, четырьмя частями сразу (около 2–3 минут)
//         node tests/engine.js --part=1/4 — одна часть;  node tests/engine.js v5 — только разделы, где в названии есть «v5»
const ARG = process.argv.slice(2), PART = (ARG.find((a) => a.startsWith('--part=')) || '').slice(7).split('/').map(Number), ONLY = ARG.find((a) => !a.startsWith('--'));
if (PART.length < 2 && !ONLY) {
  const N = Math.min(4, Math.max(1, require('os').cpus().length)), { spawn } = require('child_process');
  Promise.all(Array.from({ length: N }, (_, i) => new Promise((res) => {
    const c = spawn(process.execPath, [__filename, `--part=${i + 1}/${N}`]); let out = '';
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
    c.on('close', (code) => { console.log(`— часть ${i + 1} из ${N} —\n${out.trim()}`); const m = out.match(/ИТОГ (\d+) (\d+)/); res([code, m ? +m[1] : 1, m ? +m[2] : 0]); });
  }))).then((r) => {
    const f = r.reduce((a, q) => a + (q[0] ? Math.max(1, q[1]) : 0), 0), all = r.reduce((a, q) => a + q[2], 0);
    console.log(f ? `\nНе прошли: ${f} из ${all}` : `\nВсё прошло (${all} проверок)`);
    process.exit(f ? 1 : 0);
  });
  return;
}
const { load } = require('./load.js');
const K = load();
let fails = 0, n = 0, secN = 0;
const ok = (c, what) => { n++; if (!c) { fails++; console.log('  ✗ ' + what); } };
const [PK, PN] = PART.length === 2 ? PART : [1, 1];
// раздел проверок: all — делится между частями сам (внутри, по mine(i)), остальные достаются частям по очереди
const mine = (i) => i % PN === PK - 1;
const sec = (s, all) => { const go = ONLY ? s.includes(ONLY) : all || mine(secN++); if (go) console.log(s); return go; };

if (sec('Текстуры и блоки')) {
const atlas = K.buildAtlas();
for (const b of K.BL) {
  if (!b.tex) continue;
  for (const k of ['top', 'side', 'bottom']) ok(K.TILE[b.tex[k]] !== undefined, `плитка ${b.tex[k]} для ${b.key}`);
  if (b.texOn) ok(K.TILE[b.texOn.side] !== undefined, `плитка ${b.texOn.side}`);
}
for (const t of ['torch_top', 'stick', 'tip_on', 'tip_off', 'door_top', 'cobble', 'smoothstone']) ok(K.TILE[t] !== undefined, 'плитка ' + t);
ok(new Set(K.BL.map((b) => b.name)).size === K.BL.length, 'имена блоков не повторяются');
ok(K.BL.filter((b) => !b.hidden).length >= 40, 'блоков в палитре не меньше 40 (' + K.BL.filter((b) => !b.hidden).length + ')');
ok(atlas.tile(0, 0, 'glass')[3] === 255 && atlas.tile(8, 8, 'glass')[3] < 64, 'стекло: рамка непрозрачная, середина прозрачная');
}

if (sec('Упаковка мира')) {
  const r = K.rng(5);
  for (let k = 0; k < 20; k++) {
    const a = new Uint8Array(1000 + Math.floor(r() * 5000));
    for (let i = 0; i < a.length; i++) a[i] = r() < 0.7 ? 0 : Math.floor(r() * 4) * (r() < 0.5 ? 1 : 60);
    const b = K.rleDecode(K.rleEncode(a), a.length);
    ok(Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0, 'серии туда-обратно ' + k);
  }
  const w = K.genWorld('island', 777);
  const w2 = K.unpackWorld(K.packWorld(w), 'island', 777);
  ok(Buffer.compare(Buffer.from(w.id), Buffer.from(w2.id)) === 0 && Buffer.compare(Buffer.from(w.meta), Buffer.from(w2.meta)) === 0, 'мир туда-обратно');
  const w3 = K.genWorld('island', 777);
  ok(Buffer.compare(Buffer.from(w.id), Buffer.from(w3.id)) === 0, 'мир по одному зерну одинаковый');
  let bad = false; try { K.unpackWorld(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]), 'flat', 1); } catch (e) { bad = true; }
  ok(bad, 'чужие байты не читаются');
  let cut = false; const p = K.packWorld(w); try { K.unpackWorld(p.subarray(0, p.length - 3), 'island', 1); } catch (e) { cut = true; }
  ok(cut, 'обрезанный файл не читается');
  const f = K.genWorld('flat', 1);
  ok(K.getId(f, 10, K.FLAT_TOP, 10) === K.BID.grass && K.getId(f, 10, K.FLAT_TOP + 1, 10) === 0 && K.getId(f, 10, 0, 10) === K.BID.bedrock, 'плоский участок');
  let water = 0, grass = 0, trees = 0;
  for (let i = 0; i < w.id.length; i++) { if (w.id[i] === K.BID.water) water++; if (w.id[i] === K.BID.grass) grass++; if (w.id[i] === K.BID.log_oak || w.id[i] === K.BID.log_birch) trees++; }
  ok(water > 1000 && grass > 2000 && trees > 30, `остров: вода ${water}, трава ${grass}, брёвна ${trees}`);
}

if (sec('Свет: пересчёт кусочком совпадает с пересчётом всего мира')) {
  const r = K.rng(42);
  for (const type of ['island', 'flat']) {
    const w = K.genWorld(type, 99);
    K.relightAll(w);
    K.G.w = w; K.G.undo.length = 0;
    const ids = ['stone', 'glass', 'leaves_oak', 'water', 'glow', 'torch', 'lamp', 'planks_oak', 0];
    for (let k = 0; k < 160; k++) {
      const x = 20 + Math.floor(r() * 56), z = 20 + Math.floor(r() * 56), y = K.surfaceY(w, x, z) + Math.floor(r() * 6) - 2;
      const pick = ids[Math.floor(r() * ids.length)];
      const id = pick ? K.BID[pick] : 0;
      K.editCells([[x, y, z, id, pick === 'torch' ? 2 : 0]], { undo: false });
    }
    const inc = w.light.slice();
    K.relightAll(w);
    let diff = 0;
    for (let i = 0; i < inc.length; i++) if (inc[i] !== w.light[i]) diff++;
    ok(diff === 0, `${type}: свет совпадает (расхождений ${diff})`);
  }
  // крыша над головой: под ней темнее; факел светит
  const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w;
  const T = K.FLAT_TOP;
  ok((w.light[K.idx(10, T + 1, 10)] >> 4) === 15, 'на открытом месте небо 15');
  K.editCells([[10, T + 3, 10, K.BID.stone, 0]], { undo: false });
  ok((w.light[K.idx(10, T + 1, 10)] >> 4) === 14, 'под одним блоком небо 14');
  K.editCells([[30, T + 1, 30, K.BID.torch, 2]], { undo: false });
  ok((w.light[K.idx(30, T + 1, 30)] & 15) === 14 && (w.light[K.idx(33, T + 1, 30)] & 15) === 11, 'факел: 14 рядом, 11 через три клетки');
}

if (sec('Ток: рычаг, провод, лампы, кнопка, плита, дверь')) {
  const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w;
  const T = K.FLAT_TOP + 1;
  const place = (cells) => K.editCells(cells.map(([x, y, z, k, m]) => [x, y, z, K.BID[k], m || 0]));
  place([[10, T, 10, 'lever', 2]]);
  for (let x = 11; x <= 20; x++) place([[x, T, 10, 'wire']]);
  place([[15, T, 11, 'lamp'], [20, T, 9, 'lamp'], [21, T, 10, 'lamp'], [25, T, 10, 'lamp']]);
  const on = (x, y, z) => !!(w.meta[K.idx(x, y, z)] & K.ON);
  ok(!on(15, T, 11), 'рычаг выключен — лампа не горит');
  const lever = K.raycast(w, [10.5, T + 5, 10.5], [0, -1, 0], 20);
  ok(lever && lever.id === K.BID.lever, 'луч сверху попадает в рычаг');
  K.useBlock(lever);
  ok(on(10, T, 10) && on(15, T, 11) && on(20, T, 9) && on(21, T, 10), 'рычаг включён — лампы горят');
  ok(!on(25, T, 10), 'лампа без провода не горит');
  ok(on(13, T, 10), 'провод под током');
  ok((w.light[K.idx(15, T + 1, 11)] & 15) === 14, 'горящая лампа светит');
  K.useBlock(lever);
  ok(!on(15, T, 11) && (w.light[K.idx(15, T + 1, 11)] & 15) === 0, 'выключили — лампа погасла и не светит');
  // ступенька провода
  place([[12, T, 10, 'stone']]); // провод (12) заменён камнем — цепь порвана
  K.useBlock(lever);
  ok(!on(15, T, 11), 'цепь порвана — лампа не горит');
  place([[12, T + 1, 10, 'wire']]);
  ok(on(15, T, 11), 'провод через ступеньку (вверх и вниз) — лампа снова горит');
  // дверь с кнопкой на стене
  for (let y = T; y <= T + 2; y++) place([[40, y, 20, 'stonebricks'], [42, y, 20, 'stonebricks']]);
  let r = K.planPlace({ ghost: true, x: 41, y: T, z: 20, meta: 5 }, K.BID.door, [41, T, 10], null);
  ok(r.changes, 'дверь ставится');
  K.editCells(r.changes);
  ok(K.getId(w, 41, T + 1, 20) === K.BID.door && (K.getMeta(w, 41, T + 1, 20) & K.UP), 'у двери две половины');
  r = K.planPlace({ x: 40, y: T + 1, z: 20, id: K.BID.stonebricks, face: 5 }, K.BID.button, [40, T, 10], null);
  ok(r.changes && r.changes[0][4] === 5, 'кнопка на стене смотрит наружу');
  K.editCells(r.changes);
  const btn = { x: 40, y: T + 1, z: 19 };
  K.useBlock(btn);
  ok(on(41, T, 20) && on(41, T + 1, 20), 'кнопка рядом с дверью (через стену-опору) открывает дверь');
  K.tickTimers(K.now() + 5000);
  ok(!on(40, T + 1, 19) && !on(41, T, 20), 'кнопку отпустило — дверь закрылась');
  K.useBlock({ x: 41, y: T + 1, z: 20 });
  ok(on(41, T, 20) && on(41, T + 1, 20), 'дверь открывается рукой (обе половины)');
  K.useBlock({ x: 41, y: T, z: 20 });
  ok(!on(41, T, 20), 'и закрывается рукой');
  r = K.planPlace({ ghost: true, x: 41, y: T, z: 19, meta: 0 }, K.BID.plate, [41, T, 10], null);
  K.editCells(r.changes);
  K.pressFor(K.idx(41, T, 19), 500, 0);
  ok(on(41, T, 20), 'нажимная плита открывает дверь');
  K.tickTimers(1e12);
  ok(!on(41, T, 20), 'сошли с плиты — дверь закрылась');
  // сломать опору — кнопка падает; сломать нижнюю половину — дверь исчезает целиком
  K.editCells([[40, T + 1, 20, 0, 0]]);
  ok(K.getId(w, 40, T + 1, 19) === 0, 'нет опоры — кнопка упала');
  const pb = K.planBreak({ x: 41, y: T + 1, z: 20, id: K.BID.door, meta: K.getMeta(w, 41, T + 1, 20) });
  K.editCells(pb.changes);
  ok(K.getId(w, 41, T, 20) === 0 && K.getId(w, 41, T + 1, 20) === 0, 'дверь ломается целиком');
  ok(K.getId(w, 41, T, 19) === K.BID.plate, 'плита на полу осталась');
  // отмена возвращает мир точь-в-точь
  const before = w.id.slice(), beforeM = w.meta.slice();
  K.editCells([[50, T, 50, K.BID.stone, 0]]);
  K.editCells([[50, T + 1, 50, K.BID.lever, 2]]);
  K.editCells([[50, T, 50, 0, 0]]); // упадёт и рычаг
  ok(K.getId(w, 50, T + 1, 50) === 0, 'рычаг упал вместе с опорой');
  K.undo(); ok(K.getId(w, 50, T + 1, 50) === K.BID.lever && K.getId(w, 50, T, 50) === K.BID.stone, 'отмена вернула и опору, и рычаг');
  K.undo(); K.undo();
  ok(Buffer.compare(Buffer.from(before), Buffer.from(w.id)) === 0 && Buffer.compare(Buffer.from(beforeM), Buffer.from(w.meta)) === 0, 'три отмены — мир как был');
  K.redo(); ok(K.getId(w, 50, T, 50) === K.BID.stone, 'повтор');
  const lc = w.light.slice(); K.relightAll(w); ok(Buffer.compare(Buffer.from(lc), Buffer.from(w.light)) === 0, 'после всех правок свет верный');
}

if (sec('Правила установки')) {
  const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w;
  const T = K.FLAT_TOP;
  const floor = { x: 10, y: T, z: 10, id: K.BID.grass, face: 2 };
  ok(K.planPlace(floor, K.BID.stone, [0, 30, 0], null).changes, 'камень на траву');
  ok(K.planPlace({ x: 10, y: T, z: 10, id: K.BID.grass, face: 3 }, K.BID.torch, [0, 0, 0], null).why, 'факел на потолок нельзя');
  K.editCells([[20, T + 1, 20, K.BID.glass, 0]]);
  ok(K.planPlace({ x: 20, y: T + 1, z: 20, id: K.BID.glass, face: 0 }, K.BID.lever, [0, 0, 0], null).changes, 'рычаг на стекло можно (целый блок)');
  ok(K.planPlace({ ghost: true, x: 30, y: T + 3, z: 30, meta: 0 }, K.BID.wire, [0, 0, 0], null).why, 'провод в воздух нельзя');
  const pl = { x: 10.5, y: T + 1, z: 10.9, vx: 0, vy: 0, vz: 0 };
  ok(K.planPlace(floor, K.BID.stone, [0, 30, 0], pl).why, 'блок в игрока нельзя');
  ok(K.planPlace(floor, K.BID.torch, [0, 30, 0], pl).changes, 'факел под ноги можно');
  ok(K.planBreak({ x: 1, y: 0, z: 1, id: K.BID.bedrock }).why, 'основание не ломается');
  K.editCells([[40, T + 1, 40, K.BID.tallgrass, 0]]);
  const g = K.planPlace({ x: 40, y: T + 1, z: 40, id: K.BID.tallgrass, face: 4 }, K.BID.stone, [0, 0, 0], null);
  ok(g.changes && g.changes[0][1] === T + 1 && g.changes[0][2] === 40, 'высокая трава заменяется блоком');
}

if (sec('Заготовки: строятся по слоям нажатиями на призрак', true)) for (const [di, def] of K.BLUEPRINTS.entries()) {
  if (!mine(di)) continue;
  for (const rot of [0, 1]) {
    const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w; K.G.undo.length = 0;
    K.bpStart(def.id); K.bpSetRot(rot); K.bpAt(48, K.FLAT_TOP, 48); K.G.bp.placed = true; K.bpRefresh();
    const b = K.G.bp;
    ok(b.cells.length === def.cells.length, `${def.name}: поворот не теряет ячеек`);
    // касаемся всех активных подсказок, пока есть что ставить; слой за слоем снизу вверх
    // (подвесной фонарь и люстра становятся активными, когда готов потолок над ними)
    let stuck = '';
    for (let pass = 0; pass < 400 && K.bpLeft() > 0 && !stuck; pass++) {
      const act = [...K.G.ghost].filter(([, g]) => g[2]);
      if (!act.length) {
        const left = b.cells.filter((c) => !K.bpCellDone(c)).map((c) => K.BL[c[3]].key + '@' + c.slice(0, 3));
        stuck = `нечего ставить, осталось: ${left.slice(0, 4).join(', ')}`;
        break;
      }
      const minY = Math.min(...act.map(([i]) => K.cellXYZ(i)[1]));
      for (const [i, g] of act) {
        const [x, y, z] = K.cellXYZ(i);
        if (y !== minY || !K.replaceable(K.G.w.id[i])) continue; // вторую половину кровати уже поставила первая
        const r = K.planPlace({ ghost: true, x, y, z, id: g[0], meta: g[1] }, g[0], [x + 0.5, y + 10, z - 10], null, 0);
        if (r.why && !stuck) stuck = `активная подсказка ${K.BL[g[0]].key}@${[x, y, z]} не ставится: ${r.why}`;
        if (r.changes) K.editCells(r.changes);
      }
    }
    ok(!stuck, `${def.name} (поворот ${rot}): построена целиком ${stuck}`);
    ok(K.bpLeft() === 0, `${def.name}: ничего не упало`);
  }
}
if (sec('Заготовки: повороты, замена, отмена')) {
  const c = K.BP.castle.cells;
  ok(JSON.stringify(K.bpRotate(c, 4)) === JSON.stringify(c), 'четыре поворота — как было');
  const r1 = K.bpRotate(c, 1);
  const door0 = c.find((x) => x[3] === K.BID.door), door1 = r1.find((x) => x[3] === K.BID.door);
  ok((door0[4] & 7) === 5 && (door1[4] & 7) === 0, 'поворот поворачивает и дверь (−z → +x)');
  const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w;
  K.bpStart('lamps'); K.bpAt(30, K.FLAT_TOP, 30); K.G.bp.placed = true; K.bpRefresh();
  K.editCells(K.G.bp.cells.map((q) => [K.G.bp.o[0] + q[0], K.G.bp.o[1] + q[1], K.G.bp.o[2] + q[2], q[3], q[4]]));
  const lv = K.G.bp.cells.find((q) => q[3] === K.BID.lever);
  K.useBlock({ x: K.G.bp.o[0] + lv[0], y: K.G.bp.o[1] + lv[1], z: K.G.bp.o[2] + lv[2] });
  const lamps = K.G.bp.cells.filter((q) => q[3] === K.BID.lamp);
  ok(lamps.every((q) => w.meta[K.idx(K.G.bp.o[0] + q[0], K.G.bp.o[1] + q[1], K.G.bp.o[2] + q[2])] & K.ON), '«Фонари по рычагу»: рычаг зажигает все лампы');
  K.bpStart('castle'); K.bpAt(60, K.FLAT_TOP, 30); K.G.bp.placed = true; K.bpRefresh();
  K.editCells(K.G.bp.cells.map((q) => [K.G.bp.o[0] + q[0], K.G.bp.o[1] + q[1], K.G.bp.o[2] + q[2], q[3], q[4]]));
  const cl = K.G.bp.cells.find((q) => q[3] === K.BID.lever);
  K.useBlock({ x: K.G.bp.o[0] + cl[0], y: K.G.bp.o[1] + cl[1], z: K.G.bp.o[2] + cl[2] });
  const doors = K.G.bp.cells.filter((q) => q[3] === K.BID.door);
  ok(doors.length === 4 && doors.every((q) => w.meta[K.idx(K.G.bp.o[0] + q[0], K.G.bp.o[1] + q[1], K.G.bp.o[2] + q[2])] & K.ON), '«Замок»: рычаг открывает обе створки ворот');
  // в заготовках нет кусков, висящих в воздухе (связь по граням и рёбрам с тем, что стоит на земле)
  {
    const N = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) { const m = Math.abs(a) + Math.abs(b) + Math.abs(e); if (m > 0 && m <= 2) N.push([a, b, e]); }
    const bad = [];
    for (const d of K.BLUEPRINTS) {
      const S = new Set(d.cells.map((c) => c[0] + ',' + c[1] + ',' + c[2])), seen = new Set();
      const q = d.cells.filter((c) => c[1] === 0).map((c) => c[0] + ',' + c[1] + ',' + c[2]);
      q.forEach((k) => seen.add(k));
      while (q.length) { const [x, y, z] = q.pop().split(',').map(Number); for (const [a, b, e] of N) { const k = (x + a) + ',' + (y + b) + ',' + (z + e); if (S.has(k) && !seen.has(k)) { seen.add(k); q.push(k); } } }
      if (seen.size !== S.size) bad.push(d.name + ' (' + (S.size - seen.size) + ')');
    }
    ok(!bad.length, 'в заготовках нет висящих в воздухе кусков ' + bad.join(', '));
  }
  // висящие люстры и фонари: вешаются вместе с блоком потолка над ними (иначе до них потом не дотянуться)
  let hangs = 0, hangOk = 0;
  for (const def of K.BLUEPRINTS) {
    const hs = def.cells.filter((q) => K.BL[q[3]].attach === 'ceil' || (K.BL[q[3]].attach === 'hang' && (q[4] & 7) === 3));
    if (!hs.length) continue;
    const w2 = K.genWorld('flat', 1); K.relightAll(w2); K.G.w = w2; K.G.undo.length = 0;
    K.bpStart(def.id); K.bpAt(48, K.FLAT_TOP, 48); K.G.bp.placed = true; K.bpRefresh();
    const o = K.G.bp.o, h = hs[0];
    const above = K.G.bp.cells.find((q) => q[0] === h[0] && q[1] === h[1] + 1 && q[2] === h[2]);
    if (!above) { ok(false, def.name + ': над висящим светом нет потолка'); continue; }
    hangs++;
    K.editCells(K.G.bp.cells.filter((q) => q !== h && q !== above && q[1] <= above[1]).map((q) => [o[0] + q[0], o[1] + q[1], o[2] + q[2], q[3], q[4]]).sort((a, b) => a[1] - b[1]));
    K.bpRefresh();
    const X = o[0] + above[0], Y = o[1] + above[1], Z = o[2] + above[2];
    const r = K.planPlace({ ghost: true, x: X, y: Y, z: Z, meta: above[4] }, above[3], [X + 0.5, Y + 6, Z + 0.5], null, 0);
    if (r.changes) K.editCells(K.bpWithHanging(r.changes));
    if (K.getId(w2, X, Y - 1, Z) === h[3] && K.getId(w2, X, Y, Z) === above[3]) hangOk++;
    else ok(false, def.name + ': ' + K.BL[h[3]].name + ' не повесился вместе с потолком');
  }
  ok(hangs > 0 && hangOk === hangs, 'висящий свет вешается вместе с потолком над ним (' + hangOk + ' из ' + hangs + ' заготовок)');
  K.G.w = w; K.G.bp = null; K.bpRefresh();
}

if (sec('Формы версии 2: ступеньки, полублоки, забор, кровать, лестница, калитка, мебель')) {
  const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w; K.G.undo.length = 0;
  const T = K.FLAT_TOP, B = K.BID;
  // каждый блок палитры рисуется без ошибок и даёт треугольники (в мире и отдельно)
  let x = 2, bad = '';
  for (const b of K.BL) {
    if (b.hidden || b.item || b.shape === 'liquid') continue;
    const out = new K.MeshBuf(), outB = new K.MeshBuf();
    try {
      const m = b.attach === 'side' ? 4 : b.attach === 'ceil' ? 3 : b.orient ? 4 : 2;
      K.blockMesh(out, outB, w, x, T + 5, 5, b.id, m);
      if (!out.n && !bad) bad = b.key;
      for (const s of K.shapeBoxes(null, 0, 0, 0, b.id, m)) if (!s.b && !s.cross) bad = b.key + ' (пустая коробка)';
    } catch (e) { bad = b.key + ': ' + e.message; }
  }
  ok(!bad, 'каждый блок рисуется ' + bad);
  ok(K.BL.filter((b) => !b.hidden).length >= 150, 'блоков в палитре не меньше 150 (' + K.BL.filter((b) => !b.hidden).length + ')');
  ok(K.NBLOCKS <= 255, 'номера блоков помещаются в байт (' + K.NBLOCKS + ')');
  // ступеньки смотрят на игрока, ↻ поворачивает
  const hit = (x, y, z, face, fy) => ({ x, y, z, id: K.getId(w, x, y, z), meta: K.getMeta(w, x, y, z), face, fy: fy === undefined ? 0.3 : fy });
  const st = B.stairs_planks_oak;
  let r = K.planPlace(hit(30, T, 30, 2), st, [30.5, T + 3, 20], null, 0);
  ok(r.changes && (r.changes[0][4] & 7) === 5, 'ступеньки лицом к игроку (камера с −z → грань 5)');
  r = K.planPlace(hit(30, T, 30, 2), st, [30.5, T + 3, 20], null, 1);
  ok((r.changes[0][4] & 7) === K.rotFace(5, 1), '↻ поворачивает на 90°');
  K.editCells([[30, T + 1, 31, B.stone, 0], [30, T + 2, 31, B.stone, 0]]);
  r = K.planPlace(hit(30, T + 2, 31, 5, 0.8), st, [30.5, T + 3, 20], null, 0);
  ok(r.changes && r.changes[0][4] & K.UP, 'касание верхней половины стены — перевёрнутые ступеньки');
  r = K.planPlace(hit(30, T + 2, 31, 5, 0.2), st, [30.5, T + 3, 20], null, 0);
  ok(r.changes && !(r.changes[0][4] & K.UP), 'нижней половины — обычные');
  // полублок на полублок — целый блок
  const sl = B.slab_cobble;
  K.editCells([[34, T + 1, 30, sl, 0]]);
  r = K.planPlace(hit(34, T + 1, 30, 2), sl, [34.5, T + 5, 25], null, 0);
  ok(r.changes && r.changes[0][3] === B.cobble && r.changes[0][1] === T + 1, 'полублок на полублок — целый булыжник');
  K.editCells([[35, T + 1, 30, sl, K.UP]]);
  r = K.planPlace(hit(35, T + 1, 30, 3), sl, [35.5, T - 5, 25], null, 0);
  ok(r.changes && r.changes[0][3] === B.cobble, 'снизу к верхнему полублоку — тоже целый');
  // забор соединяется с соседями
  K.editCells([[40, T + 1, 30, B.fence_oak, 0], [41, T + 1, 30, B.fence_oak, 0], [42, T + 1, 30, B.stone, 0]]);
  ok(K.links(w, 41, T + 1, 30, 'fence').sort().join() === '0,1', 'забор: соседи — забор и камень');
  ok(K.collShape(w, 41, T + 1, 30, B.fence_oak, 0).every((b) => b[4] === 24), 'через забор не перепрыгнуть (полтора блока)');
  // калитка открывается касанием и пропускает
  K.editCells([[44, T + 1, 30, B.gate_oak, 5]]);
  ok(K.collShape(w, 44, T + 1, 30, B.gate_oak, 5).length === 1, 'закрытая калитка держит');
  ok(K.usable(B.gate_oak) && K.useBlock(hit(44, T + 1, 30, 5)), 'калитка открывается касанием');
  ok(K.getMeta(w, 44, T + 1, 30) & K.ON && K.collShape(w, 44, T + 1, 30, B.gate_oak, K.getMeta(w, 44, T + 1, 30)).length === 0, 'открытая — проходима');
  // кровать: две ячейки, ломается целиком
  r = K.planPlace(hit(50, T, 30, 2), B.bed_red, [50.5, T + 3, 20], null, 0);
  ok(r.changes && r.changes.length === 2 && r.changes[1][2] === 31 && r.changes[1][4] & K.UP, 'кровать — изножье к игроку, изголовье дальше');
  K.editCells(r.changes);
  ok(K.canStay(w, 50, T + 1, 30) && K.canStay(w, 50, T + 1, 31), 'кровать стоит');
  K.editCells(K.planBreak(hit(50, T + 1, 31, 2)).changes);
  ok(!K.getId(w, 50, T + 1, 30) && !K.getId(w, 50, T + 1, 31), 'сломали изголовье — убралась вся кровать');
  K.editCells([[52, T + 1, 30, B.stone, 0]]);
  r = K.planPlace(hit(52, T + 1, 30, 4), B.bed_red, [52.5, T + 3, 40], null, 0);
  ok(r.why, 'кровать без пола под второй половиной не ставится');
  // ковёр, свечи, фонарь — на опоре; без неё падают
  K.editCells([[56, T + 1, 30, B.table, 0]]);
  r = K.planPlace(hit(56, T + 1, 30, 2), B.candles, [56.5, T + 4, 25], null, 0);
  ok(r.changes, 'свечи ставятся на стол');
  K.editCells(r.changes);
  K.editCells([[56, T + 1, 30, 0, 0]]);
  ok(!K.getId(w, 56, T + 2, 30), 'убрали стол — свечи упали');
  K.editCells([[58, T + 4, 30, B.planks_oak, 0]]);
  r = K.planPlace(hit(58, T + 4, 30, 3), B.lantern, [58.5, T + 2, 25], null, 0);
  ok(r.changes && (r.changes[0][4] & 7) === 3, 'фонарь под потолком — висит');
  r = K.planPlace(hit(58, T, 30, 2), B.chandelier, [58.5, T + 4, 25], null, 0);
  ok(r.why, 'люстра без потолка не ставится');
  r = K.planPlace(hit(60, T, 30, 2), B.carpet_red, [60.5, T + 4, 25], null, 0);
  ok(r.changes, 'ковёр на траву');
  r = K.planPlace(hit(60, T, 30, 2), B.painting_1, [60.5, T + 4, 25], null, 0);
  ok(r.why, 'картина на пол не вешается');
  // кувшинка: касание дна пруда — на поверхность
  K.editCells([[62, T, 30, B.water, 0], [62, T - 1, 30, B.water, 0], [62, T - 2, 30, B.sand, 0]]);
  r = K.planPlace(hit(62, T - 2, 30, 2), B.lily, [62.5, T + 4, 25], null, 0);
  ok(r.changes && r.changes[0][1] === T + 1, 'кувшинка всплывает на воду');
  r = K.planPlace(hit(60, T, 30, 2), B.lily, [60.5, T + 4, 25], null, 0);
  ok(r.why, 'кувшинка на траву не ставится');
  // поворот заготовки поворачивает и ступеньки, и кровати
  const cells = [[0, 0, 0, st, 5], [2, 0, 0, B.bed_red, 4], [2, 0, -1, B.bed_red, 4 | K.UP]];
  const rc = K.bpRotate(cells, 1);
  ok((rc.find((c) => c[3] === st)[4] & 7) === K.rotFace(5, 1) && rc.filter((c) => c[3] === B.bed_red).every((c) => (c[4] & 7) === K.rotFace(4, 1)), 'поворот заготовки поворачивает ступеньки и кровать');
  // ходьба: на ступеньки и полублок — шагом, по лестнице — вверх
  const p = { x: 70.5, y: T + 1, z: 30.5, vx: 0, vy: 0, vz: 0, onGround: true, autoJump: false };
  K.editCells([[72, T + 1, 30, B.slab_cobble, 0]]);
  let topY = 0, onSlab = false;
  for (let k = 0; k < 60; k++) { K.stepPlayer(w, p, { mx: 1, mz: 0 }, 1 / 60); topY = Math.max(topY, p.y); if (p.x > 72.3 && p.x < 72.7 && Math.abs(p.y - (T + 1.5)) < 0.02) onSlab = true; }
  ok(onSlab && topY < T + 1.6 && p.x > 73, 'на полублок — шагом, без прыжка, и дальше (' + p.x.toFixed(2) + ', верх ' + (topY - T).toFixed(2) + ')');
  const q = { x: 80.5, y: T + 1, z: 30.5, vx: 0, vy: 0, vz: 0, onGround: true, autoJump: false };
  K.editCells([[81, T + 1, 30, B.stone, 0], [81, T + 2, 30, B.stone, 0], [81, T + 3, 30, B.stone, 0], [81, T + 4, 30, B.stone, 0]]);
  K.editCells([[80, T + 1, 30, B.ladder, 1], [80, T + 2, 30, B.ladder, 1], [80, T + 3, 30, B.ladder, 1], [80, T + 4, 30, B.ladder, 1]]);
  ok(K.getId(w, 80, T + 3, 30) === B.ladder, 'лестница вешается на стену');
  for (let k = 0; k < 90; k++) K.stepPlayer(w, q, { mx: 0, mz: 0, up: true }, 1 / 60);
  ok(q.y > T + 3, 'по лестнице — вверх (' + (q.y - T).toFixed(2) + ')');
  K.editCells([[81, T + 3, 30, 0, 0]]);
  ok(!K.getId(w, 80, T + 3, 30), 'убрали стену — ступень лестницы упала');
  K.G.undo.length = 0;
}

if (sec('Луч и движение')) {
  const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w;
  const T = K.FLAT_TOP;
  const h = K.raycast(w, [40.5, 80, 40.5], [0, -1, 0], 200);
  ok(h && h.x === 40 && h.y === T && h.z === 40 && h.face === 2, 'луч сверху (камера над миром) — верхняя грань травы');
  const s = Math.SQRT1_2;
  const h2 = K.raycast(w, [-20, T + 1.5, 30.5], [1, 0, 0], 200);
  ok(h2 === null, 'луч вдоль пустого слоя никуда не попадает');
  K.editCells([[10, T + 1, 30, K.BID.glass, 0]]);
  const h3 = K.raycast(w, [-20, T + 1.5, 30.5], [1, 0, 0], 200);
  ok(h3 && h3.x === 10 && h3.face === 1, 'луч сбоку — стекло, грань −x');
  const h4 = K.raycast(w, [5.5, T + 6, 30.5], [s, -s, 0], 200);
  ok(h4 && h4.id === K.BID.glass || h4.id === K.BID.grass, 'луч наискосок');
  const p = { x: 20.5, y: T + 5, z: 20.5, vx: 0, vy: 0, vz: 0, autoJump: true };
  for (let k = 0; k < 120; k++) K.stepPlayer(w, p, { mx: 0, mz: 0 }, 1 / 60);
  ok(Math.abs(p.y - (T + 1)) < 0.01 && p.onGround, 'игрок упал и стоит на земле');
  K.editCells([[22, T + 1, 20, K.BID.stone, 0], [22, T + 2, 20, K.BID.stone, 0], [22, T + 3, 20, K.BID.stone, 0]]);
  for (let k = 0; k < 120; k++) K.stepPlayer(w, p, { mx: 1, mz: 0 }, 1 / 60);
  ok(p.x < 21.71 && p.x > 21.6, 'стена держит (' + p.x.toFixed(3) + ')');
  K.editCells([[22, T + 2, 20, 0, 0], [22, T + 3, 20, 0, 0]]);
  let top = 0;
  for (let k = 0; k < 40; k++) { K.stepPlayer(w, p, { mx: 1, mz: 0 }, 1 / 60); if (p.onGround) top = Math.max(top, p.y); }
  ok(p.x > 22.3 && Math.abs(top - (T + 2)) < 0.01, 'на ступеньку — сам запрыгивает (' + p.x.toFixed(2) + ', ' + top + ')');
  p.fly = true;
  for (let k = 0; k < 60; k++) K.stepPlayer(w, p, { mx: 0, mz: 0, up: true }, 1 / 60);
  ok(p.y > T + 5, 'полёт вверх');
  for (let k = 0; k < 300; k++) K.stepPlayer(w, p, { mx: 1, mz: 0 }, 1 / 60);
  ok(p.x <= K.W - 0.3 + 1e-9, 'край мира держит');
}

if (sec('Версия 3: справочник, механизмы заготовок, растительность, большой мир')) {
  ok(K.BLUEPRINTS.length >= 80, 'заготовок не меньше 80 (' + K.BLUEPRINTS.length + ')');
  ok(new Set(K.BLUEPRINTS.map((d) => d.id)).size === K.BLUEPRINTS.length, 'у заготовок разные id');
  ok(new Set(K.BLUEPRINTS.map((d) => d.name)).size === K.BLUEPRINTS.length, 'у заготовок разные названия');
  for (const c of K.BP_SECS) ok(K.BLUEPRINTS.filter((d) => d.sec === c.id).length >= 4, 'в разделе «' + c.name + '» не меньше 4 заготовок');
  ok(K.BLUEPRINTS.every((d) => K.BP_SECS.some((c) => c.id === d.sec)), 'у каждой заготовки есть раздел');
  ok(K.BLUEPRINTS.filter((d) => d.sec === 'sets').every((d) => d.cells.length <= 100), 'наборы маленькие (до 100 блоков)');
  ok(K.BL.filter((b) => !b.hidden && b.cat).length >= 230, 'блоков в палитре не меньше 230 (' + K.BL.filter((b) => !b.hidden && b.cat).length + ')');
  ok(K.BL.filter((b) => b && b.id < 256).every((b) => b.id <= 255) && K.BL.filter((b) => b.item).every((b) => b.id >= K.ITEM0), 'номера блоков помещаются в байт, предметы — отдельно');
  ok(K.BL.filter((b) => b.cat === 'yard').length >= 10, 'раздел «Улица, сад и праздник» в палитре');
  // механизмы новых заготовок: поставить целиком и включить источник
  for (const [id, want] of [['gatehouse', 6], ['plategate', 4], ['garland', 4], ['cellar', 2], ['lightroom', 4]]) {
    const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w; K.G.undo.length = 0;
    K.bpStart(id); K.bpAt(40, K.FLAT_TOP, 40); K.G.bp.placed = true; K.bpRefresh();
    const o = K.G.bp.o, cells = K.G.bp.cells;
    K.editCells(cells.map((q) => [o[0] + q[0], o[1] + q[1], o[2] + q[2], q[3], q[4]]).sort((a, b) => a[1] - b[1]));
    for (const q of cells.filter((q) => [K.BID.lever, K.BID.button, K.BID.plate].includes(q[3]))) {
      if (q[3] === K.BID.plate) K.pressFor(K.idx(o[0] + q[0], o[1] + q[1], o[2] + q[2]), 5000);
      else K.useBlock({ x: o[0] + q[0], y: o[1] + q[1], z: o[2] + q[2] });
    }
    const on = cells.filter((q) => [K.BID.lamp, K.BID.door, K.BID.trapdoor].includes(q[3]) && w.meta[K.idx(o[0] + q[0], o[1] + q[1], o[2] + q[2])] & K.ON).length;
    ok(on === want, `«${K.BP[id].name}»: источник включает ${want} (включилось ${on})`);
    K.G.bp = null; K.G.timers.clear();
  }
  // растительность острова: ели, сакуры, камыш, цветы, кувшинки (на нескольких зёрнах)
  const cnt = {};
  for (const seed of [777, 4242]) { const w = K.genWorld('island', seed); for (let i = 0; i < w.id.length; i++) { const k = K.BL[w.id[i]].key; cnt[k] = (cnt[k] || 0) + 1; } }
  for (const k of ['log_spruce', 'leaves_sakura', 'reeds', 'lily', 'tulip', 'tallgrass']) ok(cnt[k] > 0, 'на острове есть ' + k + ' (' + (cnt[k] || 0) + ')');
  // большой мир 160 × 160: создаётся, освещается, упаковывается, распаковывается, на нём строится заготовка у дальнего края
  const t0 = Date.now();
  const w = K.genWorld('island', 9, 160);
  K.relightAll(w);
  ok(w.size === 160 && w.id.length === 160 * 64 * 160, 'большой мир 160 × 160 × 64');
  const bytes = K.packWorld(w);
  const w2 = K.unpackWorld(bytes, 'island', 9, 160);
  ok(Buffer.compare(Buffer.from(w.id), Buffer.from(w2.id)) === 0 && Buffer.compare(Buffer.from(w.meta), Buffer.from(w2.meta)) === 0, 'большой мир: упаковка туда-обратно (' + Math.round(bytes.length / 1024) + ' КБ, ' + (Date.now() - t0) + ' мс)');
  const wf = K.genWorld('flat', 3, 160); K.relightAll(wf); K.G.w = wf; K.G.undo.length = 0;
  K.bpStart('castle'); K.bpAt(140, K.FLAT_TOP, 140); K.G.bp.placed = true; K.bpRefresh();
  const o = K.G.bp.o;
  ok(o[0] + K.G.bp.size[0] <= 160 && o[2] + K.G.bp.size[2] <= 160, 'заготовка у дальнего края помещается в мир');
  K.editCells(K.G.bp.cells.map((q) => [o[0] + q[0], o[1] + q[1], o[2] + q[2], q[3], q[4]]).sort((a, b) => a[1] - b[1]));
  K.bpRefresh();
  ok(K.bpLeft() === 0 && o[0] > 96, 'большой мир: заготовка за пределами прежних 96 клеток строится');
  K.G.bp = null;
  // обычный мир после большого — снова 96
  const ws = K.genWorld('flat', 1);
  ok(ws.size === 96 && ws.id.length === 96 * 64 * 96, 'после большого обычный мир — 96 × 96');
  K.relightAll(ws); K.G.w = ws;
}

if (sec('Версия 4: свои материалы, сдвиг стрелками, мир по шагам')) {
  // строит подсказку касаниями до конца; вернуть текст ошибки или ''
  const buildAll = () => {
    const b = K.G.bp;
    for (let pass = 0; pass < 400 && K.bpLeft() > 0; pass++) {
      const act = [...K.G.ghost].filter(([, g]) => g[2]);
      if (!act.length) return 'нечего ставить';
      const minY = Math.min(...act.map(([i]) => K.cellXYZ(i)[1]));
      for (const [i, g] of act) {
        const [x, y, z] = K.cellXYZ(i);
        if (y !== minY || !K.replaceable(K.G.w.id[i])) continue;
        const r = K.planPlace({ ghost: true, x, y, z, id: g[0], meta: g[1] }, g[0], [x + 0.5, y + 10, z - 10], null, 0);
        if (r.why) return K.BL[g[0]].key + ': ' + r.why;
        K.editCells(r.changes);
      }
    }
    return b.cells.every((c) => K.bpCellDone(c)) ? '' : 'остались ячейки';
  };
  const B = K.BID;
  const w = K.genWorld('flat', 5); K.relightAll(w); K.G.w = w; K.G.undo.length = 0;
  K.bpStart('cottage'); K.bpAt(40, K.FLAT_TOP, 40);
  const b = K.G.bp;
  const mats = K.bpMats(true);
  ok(mats.length > 2 && mats.reduce((a, r) => a + r.all, 0) === b.cells.length, 'материалы: все ячейки по строкам (' + mats.length + ' строк)');
  ok(new Set(mats.map((r) => r.col)).size === Math.min(mats.length, K.MAT_COLS.length), 'материалы: у строк разные цвета');
  { const colOf = K.bpColOf(); ok([...K.G.ghost.values()].every((g) => g[3] === colOf.get(g[0])), 'подсказка окрашена цветом своего материала'); }
  // механизмы не меняются, ступеньки — вместе со своим материалом
  const door = mats.find((r) => r.key === B.door);
  ok(!door || !door.can, 'дверь не меняется');
  const roofRow = mats.find((r) => r.ids.some((id) => K.BL[id].shape === 'stairs'));
  ok(roofRow && K.BL[roofRow.key].shape === 'cube', 'ступеньки — в строке своего материала');
  // поставить заготовку и построить часть первого слоя
  const o0 = b.o.slice();
  ok(K.bpMovable(), 'до первого блока заготовку можно двигать');
  ok(K.bpMove(1, 0, 0) && b.o[0] === o0[0] + 1, 'сдвиг стрелкой на клетку');
  ok(K.bpMove(0, 1, 0) && b.o[1] === o0[1] + 1 && K.bpMove(0, -1, 0) && b.o[1] === o0[1], 'выше и ниже');
  K.bpMove(-1, 0, 0);
  for (let i = 0; i < 200; i++) K.bpMove(-1, 0, 0);
  ok(b.o[0] === 0, 'сдвиг не выходит за край мира');
  ok(!K.bpMove(-1, 0, 0), 'у края сдвиг ничего не делает');
  K.bpAt(40, K.FLAT_TOP, 40);
  b.placed = true; K.bpRefresh();
  // заменить самый частый материал (куб) на кирпич, его ступеньки — на кирпичные
  const main = K.bpMats(true).find((r) => K.BL[r.key].shape === 'cube' && r.can);
  const first = [...K.G.ghost].filter(([, g]) => g[2]).slice(0, 3);
  for (const [i, g] of first) { const [x, y, z] = K.cellXYZ(i); const r = K.planPlace({ ghost: true, x, y, z, id: g[0], meta: g[1] }, g[0], [x + 0.5, y + 10, z - 10], null, 0); if (r.changes) K.editCells(r.changes); }
  const left0 = K.bpLeft();
  const pick = main.key === B.bricks ? B.stonebricks : B.bricks;
  K.bpSub(main.key, pick);
  ok(K.bpLeft() === left0, 'замена не меняет, сколько осталось (построенное засчитано)');
  b.all = true; K.bpRefresh(true);
  const gid = [...K.G.ghost.values()].map((g) => g[0]);
  b.all = false; K.bpRefresh();
  ok(!gid.includes(main.key) && gid.includes(pick), 'подсказка: вместо ' + K.BL[main.key].key + ' — ' + K.BL[pick].key);
  for (const id of main.ids) if (K.BL[id].shape === 'stairs' || K.BL[id].shape === 'slab') {
    const nf = K.bpForm(pick, K.BL[id].shape);
    ok(K.bpEff(id) === (nf === null ? id : nf), K.BL[id].key + ' → ' + K.BL[K.bpEff(id)].key);
  }
  // ещё раз на другой — построенное кирпичом остаётся готовым
  const err1 = buildAll();
  ok(!err1, 'дом своими блоками строится до конца ' + err1);
  let have = 0;
  for (const c of b.cells) if (K.bpMatKey(c[3]) === main.key && c[3] === main.key && K.G.w.id[K.idx(b.o[0] + c[0], b.o[1] + c[1], b.o[2] + c[2])] === pick) have++;
  ok(have > 0, 'в мире стоят свои блоки (' + have + ')');
  K.bpSub(main.key, B.sandstone);
  ok(K.bpLeft() === 0, 'смена материала после стройки: построенное прежним — готово');
  K.bpSub(main.key, main.key);
  ok(K.bpEff(main.key) === main.key && K.bpLeft() === 0, 'вернуть как в заготовке');
  // ступеньки и полублоки — того же материала, если у него такие есть; нет — остаются как были
  {
    const st = roofRow.ids.find((id) => K.BL[id].shape === 'stairs');
    K.bpSub(roofRow.key, B.stonebricks);
    ok(K.bpEff(st) === K.bpForm(B.stonebricks, 'stairs') && K.BL[K.bpEff(st)].key === 'stairs_stonebricks', 'ступеньки ' + K.BL[st].key + ' → stairs_stonebricks');
    K.bpSub(roofRow.key, B.glass);
    ok(K.bpEff(st) === st, 'у стекла ступенек нет — ступеньки остаются как были');
    const onlyForms = !roofRow.ids.includes(roofRow.key);
    ok(!onlyForms || K.bpCands(roofRow.key, roofRow.ids).every((c) => K.bpForm(c.id, 'stairs') !== null), 'если в заготовке только ступеньки — в выборе только материалы со ступеньками');
    K.bpSub(roofRow.key, roofRow.key);
  }
  // кандидаты — той же формы, без механизмов
  for (const r of K.bpMats(true)) for (const c of K.bpCands(r.key, r.ids)) {
    if (K.BL[c.id].mech || K.BL[c.id].shape !== K.BL[r.key].shape) { ok(false, 'кандидат ' + c.key + ' для ' + K.BL[r.key].key); break; }
  }
  // новая заготовка — без прежней замены
  K.bpStart('cottage');
  ok(Object.keys(K.G.bp.sub).length === 0 && !K.G.bp.built, 'замена не запоминается: новая заготовка — как в справочнике');
  K.G.bp = null;
}

// ---------- версия 5 ----------
// поставить заготовку сразу целиком на плоском участке: [мир, угол, итог]
const put5 = (id, x = 40, z = 40, rot = 0, mir = false) => {
  const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w; K.G.undo.length = 0; K.G.redo.length = 0; K.G.timers.clear();
  K.bpStart(id); K.bpSetRot(rot, mir); K.bpAt(x, K.FLAT_TOP, z); K.G.bp.placed = true; K.bpRefresh();
  const r = K.bpBuild(), o = K.G.bp.o; K.G.bp = null; K.bpRefresh(); return [w, o, r];
};
const onCount = (w, id) => { let c = 0; for (let i = 0; i < w.id.length; i++) if (w.id[i] === id && w.meta[i] & K.ON) c++; return c; };
const same = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;
const flat5 = () => { const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w; K.G.undo.length = 0; K.G.redo.length = 0; K.G.timers.clear(); K.G.bp = null; return w; };

if (sec('Версия 5 (v5): достроить сразу — каждая заготовка, прямо и в зеркале; отмена возвращает мир', true)) for (const [di, def] of K.BLUEPRINTS.entries()) {
  if (!mine(di)) continue;
  for (const [rot, mir] of [[0, false], [1, true]]) {
    const w = flat5(), id0 = w.id.slice(), m0 = w.meta.slice(), l0 = w.light.slice();
    K.bpStart(def.id); K.bpSetRot(rot, mir); K.bpAt(48, K.FLAT_TOP, 48); K.G.bp.placed = true; K.bpRefresh();
    const r = K.bpBuild();
    ok(r.rest === 0 && K.bpLeft() === 0, `${def.name}${mir ? ' (зеркало)' : ''}: «Достроить всё» ставит всё (осталось ${r.rest})`);
    K.undo(); ok(same(w.id, id0) && same(w.meta, m0) && same(w.light, l0), `${def.name}${mir ? ' (зеркало)' : ''}: отмена возвращает мир`);
    K.G.bp = null;
  }
}

if (sec('Версия 5 (v5): небо и погода')) {
  ok(K.dayOf(12) === 1 && K.dayOf(0) === 0 && K.isDark(23) && !K.isDark(9), 'полдень светлый, полночь тёмная');
  let jump = 0; for (let h = 0; h < 24; h += 0.05) { const a = K.skyAt(h, 0.3), b = K.skyAt(h + 0.05, 0.3); for (const k of ['top', 'hor', 'light', 'cloud']) for (let i = 0; i < 3; i++) jump = Math.max(jump, Math.abs(a[k][i] - b[k][i])); }
  ok(jump < 0.06, 'небо меняется плавно (' + jump.toFixed(3) + ')');
  ok(K.skyAt(6, 0).dusk > 0.5 && K.skyAt(18, 0).dusk > 0.5 && K.skyAt(12, 0).dusk < 0.05, 'зори — в 6 и в 18');
  for (const h of [0, 6, 12, 18]) { const s = K.skyAt(h, 1); ok([...s.top, ...s.hor, ...s.light].every((v) => v >= 0 && v <= 1.1), 'цвета в пределах: ' + h); }
  ok(K.fmtHour(7.5) === '07:30' && K.fmtHour(24) === '00:00', 'часы словами');
  const cnt = { clear: 0, rain: 0, snow: 0 }; for (let t = 0; t < 420 * 400; t += 60) cnt[K.autoWeather(t, 5)]++;
  ok(cnt.clear > cnt.rain && cnt.rain > cnt.snow && cnt.snow > 0, 'погода сама: чаще ясно, бывает дождь и снег ' + JSON.stringify(cnt));
  let sec1 = 0, h = 0; for (; h < 24; sec1++) h += K.todRate(h); ok(Math.abs(sec1 / 60 - K.DAY_MIN) < 2.5, 'сутки идут около ' + K.DAY_MIN + ' минут (' + (sec1 / 60).toFixed(1) + ')');
}

if (sec('Версия 5 (v5): механизмы — лифт, ворота, фонтаны, датчик, таймер, логика, ноты, салют')) {
  const B = K.BID, fx = []; K.G.onFx = (...a) => fx.push(a);
  {
    const [w, o] = put5('liftshaft'), x = o[0] + 1, z = o[2] + 3, run = () => { let k = 0; while (w.ents.length && k++ < 2000) K.entsStep(w, 1 / 60, null, { pets: true }); return k; };
    const cells = K.liftGroup(w, x, o[1] + 1, z); ok(cells.length > 0 && K.liftStops(w, cells, o[1] + 1).length === 3, 'лифт: три этажа');
    K.useBlock({ x, y: o[1] + 1, z }); ok(w.ents.length > 0 && K.getId(w, x, o[1] + 1, z) !== B.lift, 'лифт поехал');
    run(); ok(K.getId(w, x, o[1] + 6, z) === B.lift, 'лифт приехал на второй этаж');
    K.useBlock({ x: o[0], y: o[1] + 12, z: o[2] + 1 }); ok(w.ents.length > 0 && w.ents[0].to === o[1] + 11, 'кнопка наверху вызывает лифт'); run();
    ok(K.getId(w, x, o[1] + 11, z) === B.lift, 'лифт приехал наверх');
    const l = w.light.slice(); K.relightAll(w); ok(same(l, w.light), 'после поездок лифта свет верный');
  }
  {
    const [w, o] = put5('slidegate'), g = () => !!(K.getMeta(w, o[0] + 4, o[1] + 2, o[2] + 1) & K.ON), lever = { x: o[0] + 2, y: o[1] + 2, z: o[2] };
    K.useBlock(lever); const a = g(); K.useBlock(lever); const b = g(); K.useBlock({ x: o[0] + 4, y: o[1] + 2, z: o[2] + 1 });
    ok(a && !b && g(), 'раздвижные ворота: рычагом и рукой');
  }
  { const [w, o] = put5('fountains'); K.useBlock({ x: o[0] + 4, y: o[1] + 1, z: o[2] + 4 }); ok(onCount(w, B.fountain) === 4, 'фонтаны включаются кнопкой'); }
  { const [w] = put5('nightlamps'); K.G.dark = true; K.tickAuto(0); const a = onCount(w, B.lamp); K.G.dark = false; K.tickAuto(0); ok(a > 0 && onCount(w, B.lamp) === 0, 'датчик ночи: ночью горит, днём нет'); }
  { const [w, o] = put5('blinkpath'); const seen = new Set(); for (let t = 0; t < 5000; t += 250) { K.tickAuto(t); let k = ''; for (let i = 0; i < w.id.length; i++) if (w.id[i] === B.lamp) k += w.meta[i] & K.ON ? 1 : 0; seen.add(k); } ok(seen.size >= 2 && ![...seen].some((k) => /^1+$/.test(k)), 'мигающая дорожка: таймер и «не» мигают по очереди'); }
  { fx.length = 0; const [, o] = put5('salute'); K.useBlock({ x: o[0], y: o[1] + 1, z: o[2] + 1 }); ok(fx.filter((f) => f[0] === 'firework').length === 5, 'салют: пять ракет по кнопке'); }
  { fx.length = 0; const [w, o] = put5('musicpath'); for (const i of K.platesUnder(w, { x: o[0] + 2.5, y: o[1] + 1, z: o[2] + 1.5 })) K.pressFor(i, 100, 0); ok(fx.length === 1 && fx[0][0] === 'note', 'музыкальная дорожка: наступили — нота'); }
  {
    // логика: И, ИЛИ, НЕ — выход с лампой, входы — рычаги по бокам
    const T = K.FLAT_TOP + 1, dirs = [0, 1, 4, 5];
    for (const f of dirs) for (const kind of [0, 1, 2]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const w = flat5(), d = K.DIRS[f ^ 1], c = [40, T, 40], side = f < 2 ? K.DIRS[4] : K.DIRS[0], at = (v, k) => [c[0] + v[0] * k, T, c[2] + v[2] * k];
      const L = [at(side, 1), at(side, -1)], back = at(d, -1), out = at(d, 1);
      K.editCells([[...c, B.logic, f], [...out, B.lamp, 0], [...(kind === 2 ? back : L[0]), B.lever, 2 | (a ? K.ON : 0)], ...(kind === 2 ? [] : [[...L[1], B.lever, 2 | (b ? K.ON : 0)]])]);
      K.setKind(c[0], c[1], c[2], kind);
      const on = !!(K.getMeta(w, ...out) & K.ON), want = kind === 0 ? a && b : kind === 1 ? a || b : !a;
      if (kind === 2 && b) continue;
      ok(on === !!want, `логика ${K.LOGIC_NAME[kind]} (грань ${f}): входы ${a}${b} → ${on ? 1 : 0}`);
    }
  }
  {
    // мебель включается касанием; ток её тоже включает, отмена не трогает механизмы
    const w = flat5(), T = K.FLAT_TOP + 1;
    for (const k of ['tv', 'fireplace', 'stove', 'floorlamp', 'wardrobe']) { K.editCells([[40, T, 40, B[k], 4]]); const m0 = K.getMeta(w, 40, T, 40); K.useBlock({ x: 40, y: T, z: 40, id: B[k], face: 4 }); ok(K.getMeta(w, 40, T, 40) !== m0, K.BL[B[k]].name + ': включается касанием'); }
    K.editCells([[42, T, 40, B.note, 0]]); K.setNote(42, T, 40, 5); ok(K.noteOf(K.getMeta(w, 42, T, 40)) === 5, 'нота запоминается');
    K.setNote(42, T, 40, 99); ok(K.noteOf(K.getMeta(w, 42, T, 40)) >= 0 && K.getId(w, 42, T, 40) === B.note, 'нота не выходит за пределы');
  }
  K.G.onFx = null;
}

if (sec('Версия 5 (v5): вагонетка и животные')) {
  const B = K.BID;
  {
    const [w, o] = put5('railway'), r = K.planItem(w, { x: o[0] + 1, y: o[1] + 1, z: o[2] + 4, face: 2, id: B.rail }, 'cart', 0); ok(!r.why, 'вагонетка ставится на рельсы');
    ok(!!K.planItem(w, { x: 5, y: K.FLAT_TOP, z: 5, face: 2, id: B.grass }, 'cart', 0).why, 'на траву — не ставится');
    const e = r.ent; w.ents.push(e); e.on = true; const seen = new Set(); let stop = 0, off = 0, p0 = K.cartPos(w, e), jump = 0;
    for (let i = 0; i < 60 * 24; i++) { K.entsStep(w, 1 / 60, null, {}); seen.add(e.x + ',' + e.z); if (e.wait > 0) stop++; if (!K.isRail(K.getId(w, e.x, e.y, e.z))) off++; const p = K.cartPos(w, e); jump = Math.max(jump, Math.hypot(p.x - p0.x, p.y - p0.y, p.z - p0.z)); p0 = p; }
    ok(seen.size === 32 && !off && stop > 60, `вагонетка едет по кругу (${seen.size} рельсов) и стоит на станции`); ok(jump < 0.2, 'едет без рывков (' + jump.toFixed(2) + ')');
    const a = e.a, b = e.b; K.cartTurn(e); ok(e.a === b && e.b === a, 'вагонетку можно развернуть');
  }
  { const [w, o] = put5('coaster'), e = K.planItem(w, { x: o[0] + 1, y: o[1] + 1, z: o[2] + 1, face: 2, id: B.rail }, 'cart', 0).ent; w.ents.push(e); e.on = true; let my = 0; const xs = new Set(); for (let i = 0; i < 60 * 20; i++) { K.entsStep(w, 1 / 60, null, {}); my = Math.max(my, K.cartPos(w, e).y - o[1]); xs.add(e.x); } ok(my > 3.5 && xs.size > 14, 'горка: вагонетка поднимается и съезжает'); }
  {
    const w = K.genWorld('island', 7); K.relightAll(w); K.G.w = w; w.ents = K.petsPopulate(w, 48, 48);
    ok(w.ents.length >= 6 && new Set(w.ents.map((e) => e.k)).size === 3, 'на острове живут кошка, куры и овцы (' + w.ents.length + ')');
    const st = w.ents.map((e) => [e.x, e.z]); let bad = 0; for (let i = 0; i < 60 * 90; i++) { K.entsStep(w, 1 / 60, null, { pets: true }); if (i % 200 === 0) for (const e of w.ents) if (!e.n && K.standY(w, Math.floor(e.x), e.c[1], Math.floor(e.z)) === null) bad++; }
    ok(!bad, 'животные не проваливаются и не стоят в стенах'); ok(w.ents.filter((e, i) => Math.hypot(e.x - st[i][0], e.z - st[i][1]) > 0.5).length >= w.ents.length / 2, 'животные гуляют');
    const cat = w.ents.find((e) => e.k === 'cat'), k = w.ents.length; K.entsLoad(w, JSON.parse(JSON.stringify(K.entsSave(w)))); ok(w.ents.length === k, 'животные сохраняются с миром');
    const c2 = w.ents.find((e) => e.k === 'cat'); ok(!!c2 && Math.hypot(c2.x - cat.x, c2.z - cat.z) < 1.5, 'и на своих местах'); c2.tame = true;
    const who = { x: c2.x + 6, y: c2.y, z: c2.z }; const d0 = 6; for (let i = 0; i < 60 * 20; i++) K.entsStep(w, 1 / 60, who, { pets: true }); ok(Math.hypot(c2.x - who.x, c2.z - who.z) < d0, 'позванная кошка идёт следом');
    ok(!K.entsLoad(w, null) || Array.isArray(w.ents), 'старый мир без животных открывается');
  }
}

if (sec('Версия 5 (v5): область, копия, замена, свои заготовки, таблички')) {
  const B = K.BID, T = K.FLAT_TOP + 1, w = flat5(), id0 = w.id.slice();
  const q = K.areaBox({ mode: 'walls', a: [20, T, 20], b: [26, T, 25], h: 4 }), cam = [0, 40, 0];
  const r = K.areaFill(q, 'walls', B.stonebricks, cam, 0, null); ok(r.changes.length === (7 * 6 - 5 * 4) * 4, 'стены: только по краю'); K.editCells(r.changes);
  const bx = K.areaFill(K.areaBox({ mode: 'box', a: [30, T, 30], b: [34, T, 34], h: 5 }), 'box', B.planks_oak, cam, 0, null); ok(bx.changes.length === 5 * 5 * 5 - 27, 'коробка пустая внутри (' + bx.changes.length + ')');
  const fl = K.areaFill(K.areaBox({ mode: 'fill', a: [25, T, 24], b: [21, T, 21], h: 1 }), 'fill', B.carpet_red, cam, 0, null); ok(fl.changes.length === 20, 'пол: углы можно ставить в любом порядке'); K.editCells(fl.changes);
  ok(!!K.areaFill([0, 0, 0, 95, 63, 95], 'fill', B.stone, cam, 0, null).why, 'слишком большая область не заливается');
  K.editCells([[23, T, 20, B.door, 5], [23, T + 1, 20, B.door, 5 | K.UP]]); K.editCells([[24, T + 1, 19, B.sign, 5, 'Дом']]);
  ok([...w.signs.values()].join() === 'Дом', 'табличка хранит текст'); K.undo(); ok(!w.signs.size, 'отмена убирает и текст'); K.redo(); ok([...w.signs.values()].join() === 'Дом', 'повтор возвращает текст');
  K.setSign(24, T + 1, 19, 'Кафе'); ok([...w.signs.values()].join() === 'Кафе', 'текст меняется'); K.undo(); ok([...w.signs.values()].join() === 'Дом', 'и отменяется');
  const all = [19, T, 19, 27, T + 4, 26], cells = K.areaCopy(all), mats = K.areaMats(all);
  ok(cells.some((c) => c[5] === 'Дом') && Math.min(...cells.map((c) => c[1])) === 0, 'копия — с текстом таблички, от нижнего угла');
  ok(mats.reduce((a, m) => a + m.n, 0) === cells.length, 'материалы области: всё посчитано');
  K.clipSet(cells); K.bpStart('_clip'); K.bpSetRot(1, true); K.bpAt(60, K.FLAT_TOP, 60); K.G.bp.placed = true; K.bpRefresh(); const pr = K.bpBuild();
  ok(pr.rest === 0 && pr.n === cells.length && w.signs.size === 2, 'копия встаёт повёрнутой и отражённой, с табличкой'); K.undo(); ok(w.signs.size === 1, 'и отменяется целиком'); K.G.bp = null; K.bpRefresh();
  const rp = K.areaReplace(all, B.stonebricks, B.bricks); K.editCells(rp); ok(K.areaMats(all).some((m) => m.key === B.bricks) && !K.areaMats(all).some((m) => m.key === B.stonebricks), 'замена материала во всей области');
  const l = w.light.slice(); K.relightAll(w); ok(same(l, w.light), 'свет после работы с областью верный');
  const u = K.mineUnpack(K.minePack(cells)); ok(JSON.stringify(u) === JSON.stringify(cells), 'своя заготовка: упаковка туда-обратно');
  const m = K.mineAdd('Мой дом', cells); ok(!m.why && K.BP[m.id] && K.mineList().length === 1, 'своя заготовка — в справочнике'); K.mineRename(m.id, 'Кафе'); ok(K.BP[m.id].name === 'Кафе', 'переименовать'); K.mineLoad(); ok(K.mineList().length === 1, 'переживает перезапуск');
  K.mineDel(m.id); ok(!K.BP[m.id] && !K.mineList().length, 'удалить'); ok(K.mineUnpack({ c: 'мусор' }) === null, 'испорченная запись не ломает справочник');
  K.editCells(K.areaErase(all)); ok(!K.areaCopy(all).length, 'область стирается'); let g = 0; while (K.G.undo.length && g++ < 50) K.undo(); ok(same(w.id, id0), 'всё отменяется до начала');
}

if (sec('Версия 5 (v5): повороты и зеркало блоков')) {
  for (const b of K.BL) { if (!b || !b.cat || b.item) continue; for (let m = 0; m < 32; m++) { if (m % 8 > 5 || (b.shape === 'sign' && m & K.ON)) continue; let r = m; for (let k = 0; k < 4; k++) r = K.rotMeta(b.id, r, 1); if (r !== m) { ok(false, b.key + ': четыре поворота — как было (' + m + ')'); break; } if (K.mirMeta(b.id, K.mirMeta(b.id, m)) !== m) { ok(false, b.key + ': два отражения — как было (' + m + ')'); break; } } n++; }
  ok(K.BL.filter((b) => b && b.fam).length === 48 && K.FAMS.every((f) => K.BL.filter((b) => b.fam === f.id).length === 16), 'цвета: три семейства по 16');
}

(async () => {
  if (sec('Мир по шагам — тот же, что сразу')) {
    for (const [type, seed, size] of [['island', 31, 96], ['flat', 4, 96], ['island', 8, 160]]) {
      const a = K.genWorld(type, seed, size);
      const steps = [];
      const bb = await K.genWorldSteps(type, seed, size, async (i) => { steps.push(i); });
      ok(Buffer.compare(Buffer.from(a.id), Buffer.from(bb.id)) === 0 && Buffer.compare(Buffer.from(a.meta), Buffer.from(bb.meta)) === 0, 'мир по шагам совпадает: ' + type + ' ' + size + ' (шаги ' + steps.join(',') + ')');
    }
    K.genWorld('flat', 1);
  }
  console.log(`ИТОГ ${fails} ${n}`);
  process.exit(fails ? 1 : 0);
})();
