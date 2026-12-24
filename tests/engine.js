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
// массивы совпадают (номера блоков — по два байта)
const same = (a, b) => a.length === b.length && Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0;
const ok = (c, what) => { n++; if (!c) { fails++; console.log('  ✗ ' + what); } };
const [PK, PN] = PART.length === 2 ? PART : [1, 1];
// раздел проверок: all — делится между частями сам (внутри, по mine(i)), остальные достаются частям по очереди
const mine = (i) => i % PN === PK - 1;
const sec = (s, all) => { const go = (!ONLY || s.includes(ONLY)) && (all || mine(secN++)); if (go) console.log(s); return go; };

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
  ok(same(w.id, w2.id) && same(w.meta, w2.meta), 'мир туда-обратно');
  const w3 = K.genWorld('island', 777);
  ok(same(w.id, w3.id), 'мир по одному зерну одинаковый');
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
  ok(same(before, w.id) && same(beforeM, w.meta), 'три отмены — мир как был');
  K.redo(); ok(K.getId(w, 50, T, 50) === K.BID.stone, 'повтор');
  const lc = w.light.slice(); K.relightAll(w); ok(same(lc, w.light), 'после всех правок свет верный');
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
  const big = def.cells.length > 400; // большие постройки — в одном повороте и по слою за раз: иначе полчаса
  for (const rot of big ? [di % 4] : [0, 1]) {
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
      const batch = [], taken = new Set();
      for (const [i, g] of act) {
        const [x, y, z] = K.cellXYZ(i);
        if (y !== minY || taken.has(i) || (!K.replaceable(K.G.w.id[i]) && !K.bpSoilAt(x, y, z))) continue; // вторую половину кровати уже поставила первая
        const r = K.planPlace({ ghost: true, x, y, z, id: g[0], meta: g[1] }, g[0], [x + 0.5, y + 10, z - 10], null, 0);
        if (r.why && !stuck) stuck = `активная подсказка ${K.BL[g[0]].key}@${[x, y, z]} не ставится: ${r.why}`;
        if (r.changes && big) for (const c of r.changes) { batch.push(c); taken.add(K.idx(c[0], c[1], c[2])); }
        else if (r.changes) K.editCells(r.changes);
      }
      if (batch.length) K.editCells(batch);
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
  ok(K.NBLOCKS <= 4096 && K.BID.stairs_planks_oak < 250, 'номеров хватает, старые — на своих местах (' + K.NBLOCKS + ')');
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
  ok(same(w.id, w2.id) && same(w.meta, w2.meta), 'большой мир: упаковка туда-обратно (' + Math.round(bytes.length / 1024) + ' КБ, ' + (Date.now() - t0) + ' мс)');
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
    ok(w.ents.length >= 6 && new Set(w.ents.map((e) => e.k)).size === 5 && w.ents.filter(K.isFolk).length === 2, 'на острове живут кошка, куры, овцы и двое жителей (' + w.ents.length + ')');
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

// ---------- версия 6 ----------
const on6 = (w, x, y, z, id) => ({ x, y, z, face: 2, id });
const put6 = (w, x, y, z, it, yaw = Math.PI / 2) => { const r = K.planItem(w, on6(w, x, y, z, K.getId(w, x, y, z)), it, yaw); if (r.why) { ok(false, it + ': ' + r.why); return null; } K.entEdit(r.ent, true); return r.ent; };
const run6 = (w, sec6, opt = {}, who = null, fn = null) => { for (let i = 0; i < 60 * sec6; i++) { K.entsStep(w, 1 / 60, who, opt); if (fn) fn(i / 60); } };

if (sec('Версия 6 (v6): хранение — старые миры, большие номера, неизвестные блоки')) {
  const w = K.genWorld('island', 777), n = w.id.length;
  // «SHT1»: номер блока — один байт (так хранили версии 1–5)
  const a = K.rleEncode(Uint8Array.from(w.id)), b = K.rleEncode(w.meta), old = new Uint8Array(8 + a.length + b.length);
  ok(w.id.every((v) => v < 256), 'на острове — только прежние номера'); old.set([83, 72, 84, 49]); new DataView(old.buffer).setUint32(4, a.length, true); old.set(a, 8); old.set(b, 8 + a.length);
  const o = K.unpackWorld(old, 'island', 777); ok(same(o.id, w.id) && same(o.meta, w.meta), 'мир прежнего формата читается один в один');
  const big = K.BL.filter((q) => q && K.T_GRID[q.id] && q.id > 255); ok(big.length > 150, 'новых блоков — ' + big.length);
  big.forEach((q, k) => { w.id[k * 3 + 60 * 96 * 96] = q.id; }); const p = K.packWorld(w), r = K.unpackWorld(p, 'island', 777); ok(same(r.id, w.id), 'номера больше 255 — туда и обратно');
  w.id[5] = K.NBLOCKS + 7; w.id[6] = 256; ok(((q) => !q.id[5] && !q.id[6])(K.unpackWorld(K.packWorld(w), 'island', 777)), 'неизвестный блок и предмет — воздух, мир открывается');
  let why = ''; const fut = p.slice(); fut[3] = 51; try { K.unpackWorld(fut, 'island', 1); } catch (e) { why = e.message; } ok(/обновите/.test(why), 'мир из будущей версии: ' + why);
  let bad = 0; for (const k of [12, 40, p.length >> 1, p.length - 2]) { try { K.unpackWorld(p.subarray(0, k), 'island', 1); } catch (e) { bad++; } } ok(bad === 4, 'обрезанный мир не читается');
  // свои заготовки: записи версии 5 (5 байт на ячейку) и новые
  const cells = [[0, 0, 0, K.BID.stone, 0], [1, 0, 0, K.BID.stairs_planks_oak, 1], [0, 1, 0, K.BID.sign, 2, 'Привет']], u = new Uint8Array(15); cells.forEach((c, i) => u.set(c.slice(0, 5), i * 5));
  ok(JSON.stringify(K.mineUnpack({ c: K.b64enc(u), t: { 2: 'Привет' } })) === JSON.stringify(cells), 'своя заготовка из версии 5 читается');
  const nc = [[0, 0, 0, K.BID.timber, 0], [0, 1, 0, K.BID.musicbox, 4]]; ok(JSON.stringify(K.mineUnpack(K.minePack(nc))) === JSON.stringify(nc), 'и с новыми блоками тоже');
}

if (sec('Версия 6 (v6): новые миры', true)) {
  const types = Object.keys(K.WORLD_TYPES).filter((t) => t !== 'flat'); let k = 0;
  ok(Object.keys(K.WORLD_TYPES).length === 7, 'семь видов мира');
  for (const type of types) for (const [seed, size] of [[11, 96], [2024, 96], [5, 160]]) {
    if (!mine(k++)) continue;
    const w = K.genWorld(type, seed, size), name = `${type} ${seed} (${size})`; ok(same(K.genWorld(type, seed, size).id, w.id), name + ': по одному зерну — один мир');
    let loose = 0, first = '', solid = 0; const W = size;
    for (let i = 0; i < w.id.length; i++) if (w.id[i]) { solid++; const x = i % W, z = Math.floor(i / W) % W, y = Math.floor(i / W / W); if (!K.canStay(w, x, y, z)) { loose++; first = first || K.BL[w.id[i]].key + ' ' + [x, y, z]; } }
    ok(!loose, `${name}: ничего не висит без опоры (${loose} ${first})`); ok(solid > size * size * 8, name + ': земля есть');
    const s = K.WORLD_TYPES[type].spawn ? K.WORLD_TYPES[type].spawn(w) : [size / 2 + 0.5, K.surfaceY(w, size / 2, size / 2) + 1, size / 2 + 0.5]; ok(s.every(Number.isFinite) && !K.T_SOLID[K.getId(w, Math.floor(s[0]), Math.floor(s[1]), Math.floor(s[2]))], name + ': на старте не в стене (' + s + ')');
    const r = K.unpackWorld(K.packWorld(w), type, seed, size); ok(same(r.id, w.id) && r.type === type, name + ': упаковка туда-обратно');
    const has = (...ks) => ks.every((q) => w.id.includes(K.BID[q]));
    ok({ winter: () => has('grass_snow', 'ice', 'leaves_snow'), desert: () => has('sand', 'cactus', 'log_palm', 'water'), mount: () => has('stone', 'snow', 'water', 'leaves_spruce'), isles: () => has('sand', 'log_palm', 'water', 'coral_red'), caves: () => has('crystal_violet', 'crystal_blue', 'water'), island: () => has('grass', 'water', 'log_oak') }[type](), name + ': в мире есть то, что обещано');
  }
}

if (sec('Версия 6 (v6): поезд, стрелка, лодка')) {
  const B = K.BID, T = K.FLAT_TOP + 1, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  { const w = flat5(), ring = []; for (let x = 20; x <= 30; x++) ring.push([x, T, 20, B.rail, 0], [x, T, 28, B.rail, 0]); for (let z = 21; z < 28; z++) ring.push([20, T, z, B.rail, 0], [30, T, z, B.rail, 0]); K.editCells(ring);
    const a = put6(w, 24, T, 20, 'cart'); put6(w, 25, T, 20, 'cart'); put6(w, 26, T, 20, 'cart'); const l = put6(w, 23, T, 20, 'loco');
    ok(K.trainCars(a).length === 4 && K.trainOf(a) === l, 'четыре вагона сцепились, впереди паровозик'); K.undo(); ok(w.ents.length === 3, 'вагон отменяется'); K.redo(); ok(w.ents.length === 4 && K.trainCars(w.ents[0]).length === 4, 'и возвращается в поезд');
    const f = K.trainOf(w.ents[0]); f.on = true; let lo = 9, hi = 0, jump = 0, last = null; const seen = new Set();
    run6(w, 40, {}, null, () => { const P = K.trainCars(f).map((e) => K.cartPos(w, e)); for (let k = 1; k < P.length; k++) { const d = dist(P[k], P[k - 1]); lo = Math.min(lo, d); hi = Math.max(hi, d); } if (last) P.forEach((p, k) => { jump = Math.max(jump, dist(p, last[k])); }); last = P; seen.add(f.x + ',' + f.z); });
    ok(seen.size === ring.length, `поезд проехал всё кольцо (${seen.size} из ${ring.length})`); ok(lo > 0.65 && hi < 1.2, `вагоны не слипаются и не отстают (${lo.toFixed(2)}–${hi.toFixed(2)})`); ok(jump < 0.2, 'без рывков (' + jump.toFixed(2) + ')');
    const was = K.trainCars(f).map((e) => K.cartPos(w, e)); K.entsLoad(w, JSON.parse(JSON.stringify(K.entsSave(w)))); const g = w.ents.find((e) => e.cars && e.cars.length), P2 = K.trainCars(g).map((e) => K.cartPos(w, e)); ok(P2.length === 4 && P2.every((p, i) => dist(p, was[i]) < 0.15), 'поезд сохраняется с миром');
    const c = K.trainCut(w, K.trainCars(g)[2]); ok(K.trainCars(g).length === 2 && K.trainCars(c).length === 2, 'расцепить пополам');
    const e = K.trainCars(c)[1]; K.editCells([[e.x, e.y, e.z, 0, 0]]); run6(w, 0.2); ok(w.ents.length >= 3 && w.ents.every((q) => K.trainCars(q).length <= 2), 'убрали рельс под вагоном — остальные целы');
  }
  { const w = flat5(), L = []; for (let x = 20; x <= 40; x++) L.push([x, T, 20, B.rail, 0]); K.editCells(L); for (const x of [24, 25, 26]) put6(w, x, T, 20, 'cart'); K.trainOf(w.ents[0]).on = true; let jump = 0, last = null, mn = 99, mx = 0;
    run6(w, 30, {}, null, () => { const P = w.ents.map((e) => K.cartPos(w, e)); if (last) P.forEach((p, k) => { jump = Math.max(jump, dist(p, last[k])); }); last = P; for (const p of P) { mn = Math.min(mn, p.x); mx = Math.max(mx, p.x); } });
    ok(mn < 21.5 && mx > 39.5 && mn >= 20 && mx <= 41 && jump < 0.2 && K.trainCars(w.ents[0]).length === 3, `тупик: поезд едет туда и обратно (${mn.toFixed(1)}–${mx.toFixed(1)}, рывок ${jump.toFixed(2)})`); }
  { const w = flat5(), L = []; for (let x = 20; x <= 40; x++) if (x !== 30) L.push([x, T, 20, B.rail, 0]); for (let z = 21; z < 30; z++) L.push([30, T, z, B.rail, 0]); L.push([30, T, 20, B.rail_switch, 0]); K.editCells(L);
    const flip = () => K.useBlock({ x: 30, y: T, z: 20, id: B.rail_switch, face: 2 });
    // куда уезжает вагонетка, если пустить её к стрелке по пути side: 'x-', 'x+' или 'z+'
    const go = (side) => { w.ents = []; const [x, z, to] = { 'x-': [25, 20, 0], 'x+': [35, 20, 1], 'z+': [30, 25, 5] }[side], e = K.planItem(w, on6(w, x, T, z, B.rail), 'cart', 0).ent; if (e.b !== to) K.cartTurn(e); w.ents.push(e); e.on = true; let out = '', was = false; run6(w, 3, {}, null, () => { if (e.x === 30 && e.z === 20) was = true; else if (was && !out) out = e.z > 20 ? 'z+' : e.x < 30 ? 'x-' : 'x+'; }); return out; };
    const all = () => ['x-', 'x+', 'z+'].map(go), p0 = all(); flip(); const p1 = all(); flip(); const p2 = all();
    const stem = p0.findIndex((q, i) => q !== p1[i]); ok(p0.join() === p2.join() && stem >= 0 && stem < 2 && [p0[stem], p1[stem]].sort().join() === (stem ? 'x-,z+' : 'x+,z+'), `стрелка переводит путь: ${p0} → ${p1}`);
    ok(p0.every((q) => q) && p1.every((q) => q), 'с любой стороны поезд проезжает стрелку, а не застревает');
    w.ents = []; const path = () => JSON.stringify(K.railOf(w, 30, T, 20)), a0 = path(); K.editCells([[30, T, 19, B.lever, 2]]); K.useBlock({ x: 30, y: T, z: 19, id: B.lever, face: 2 }); ok(path() !== a0, 'рычаг рядом тоже переводит стрелку'); K.useBlock({ x: 30, y: T, z: 19, id: B.lever, face: 2 }); ok(path() === a0, 'и возвращает'); }
  { const w = flat5(), L = []; for (let x = 20; x <= 40; x++) for (let z = 20; z <= 30; z++) L.push([x, T - 1, z, B.water, 0]); K.editCells(L); const e = put6(w, 24, T - 1, 25, 'boat', 0);
    ok(!!K.planItem(w, on6(w, 50, T - 1, 50, B.grass), 'boat', 0).why, 'на траву лодка не ставится'); let out = 0; run6(w, 12, {}, null, () => { e.inp = { mx: 1, mz: 0 }; if (K.getId(w, Math.floor(e.x), T - 1, Math.floor(e.z)) !== B.water) out++; });
    ok(e.x > 38 && !out, `лодка плывёт и не вылезает на берег (x = ${e.x.toFixed(1)})`); const s = K.boatShore(w, e); ok(!!s && K.getId(w, Math.floor(s[0]), T - 1, Math.floor(s[2])) !== B.water, 'с лодки сходят на берег');
    K.entsLoad(w, JSON.parse(JSON.stringify(K.entsSave(w)))); ok(w.ents.length === 1 && w.ents[0].k === 'boat' && Math.abs(w.ents[0].x - e.x) < 0.1, 'лодка сохраняется'); }
}

if (sec('Версия 6 (v6): жители')) {
  const B = K.BID, T = K.FLAT_TOP + 1, w = flat5(), C = [];
  for (let x = 30; x <= 36; x++) for (let z = 30; z <= 36; z++) for (let y = 0; y < 4; y++) if (y === 3 || x === 30 || x === 36 || z === 30 || z === 36) C.push([x, T + y, z, B.planks_oak, 0]);
  K.editCells(C); K.editCells([[33, T, 30, 0, 0], [33, T + 1, 30, 0, 0]]); K.editCells([[33, T, 30, B.door, 5], [33, T + 1, 30, B.door, 5 | K.UP]]);
  for (const x of [34, 32]) K.editCells(K.planPlace({ x, y: T - 1, z: 34, id: B.grass, meta: 0, face: 2, fy: 1 }, B.bed_red, [x + 0.5, T + 1, 31], null, 0).changes);
  for (let z = 20; z < 30; z++) K.editCells([[33, T - 1, z, B.paving, 0]]); K.editCells([[35, T, 24, B.chair, 1], [35, T, 26, B.chair, 1]]);
  const m = K.folkNew(w, 'man', 33, T, 22, 0, 0), g = K.folkNew(w, 'woman', 33, T, 25, 1, 1); w.ents.push(m, g); const day = { folk: true, night: false }, night = { folk: true, night: true };
  const st = {}; let sank = 0; const keep = K.G.onFx; let doors = 0; K.G.onFx = (k) => { if (k === 'door') doors++; };
  run6(w, 200, day, null, () => { st[m.st] = 1; st[g.st] = 1; for (const e of [m, g]) if (e.st !== 'sit' && K.T_SOLID[K.getId(w, Math.floor(e.x), Math.floor(e.y + 0.6), Math.floor(e.z))] && K.BL[K.getId(w, Math.floor(e.x), Math.floor(e.y + 0.6), Math.floor(e.z))].shape === undefined) sank++; });
  ok(st.go && st.sit, 'днём гуляют и садятся на стулья (' + Object.keys(st).join() + ')'); ok(!sank, 'сквозь стены не ходят (' + sank + ')');
  let both = -1; run6(w, 120, night, null, (t) => { if (both < 0 && m.st === 'sleep' && g.st === 'sleep') both = t; });
  ok(both >= 0, `ночью оба спят в доме (через ${both.toFixed(0)} с)`); ok(doors > 1 && !(K.getMeta(w, 33, T, 30) & K.ON), 'дверь открыли и закрыли за собой'); ok(m.bed && g.bed && m.bed.join() !== g.bed.join(), 'у каждого своя кровать');
  K.entsLoad(w, JSON.parse(JSON.stringify(K.entsSave(w)))); const [a, b] = w.ents; ok(w.ents.length === 2 && a.bed && a.bed.join() === m.bed.join() && a.nm === m.nm && a.v === m.v, 'имя, наряд и кровать запоминаются');
  run6(w, 40, day); ok(a.st !== 'sleep' && b.st !== 'sleep', 'утром встают');
  a.tame = true; const who = { x: 50.5, y: T, z: 25.5 }; run6(w, 40, day, who); ok(Math.hypot(a.x - who.x, a.z - who.z) < 5, 'позванный житель идёт следом');
  K.editCells([[...b.c, B.stone, 0]]); run6(w, 5, day); ok(w.ents.length === 2 && !K.T_SOLID[K.getId(w, Math.floor(b.x), Math.floor(b.y + 0.5), Math.floor(b.z))], 'житель не остаётся в поставленном блоке');
  for (let k = 0; k < 60; k++) { const r = K.planItem(w, on6(w, 60 + (k % 10), T - 1, 60 + Math.floor(k / 10), B.grass), 'kid', 0); if (!r.why) w.ents.push(r.ent); } ok(w.ents.length === K.FOLK_MAX, 'жителей не больше ' + K.FOLK_MAX);
  const p = performance.now(); run6(w, 20, night); const ms = (performance.now() - p) / 1200; ok(ms < 4, `сорок жителей — ${ms.toFixed(2)} мс на кадр`); K.G.onFx = keep;
}

if (sec('Версия 6 (v6): музыка и новые заготовки')) {
  const M = load(47);
  for (const s of M.TUNES) ok(s.notes.length > 12 && s.notes.every(([t, n], i) => n >= 0 && n <= 24 && (!i || t >= s.notes[i - 1][0])), 'мелодия «' + s.n + '»: ноты по порядку и в двух октавах');
  for (const s of M.TUNES) { const r = M.songRead(M.songPack(s.notes)); ok(r.length === s.notes.length && r.every(([t, n], i) => n === s.notes[i][1] && Math.abs(t - s.notes[i][0]) <= 10), '«' + s.n + '»: запись текстом туда-обратно'); }
  const q = M.boxParse(M.boxText('Моя | песня', 'harp', true, [[0, 0], [250, 24], [900, 12]])); ok(q.name === 'Моя   песня' && q.voice === 'harp' && q.rep && q.notes.length === 3 && q.notes[2][0] === 900, 'шкатулка хранит название, голос, повтор и ноты');
  ok(M.boxParse('').notes.length > 12 && M.boxParse('x|нет|1|мусор..!!').notes.length > 12, 'пустая и испорченная шкатулка играют «Звёздочку»');
  const long = Array.from({ length: 900 }, (_, i) => [i * 300, i % 25]); ok(M.songRead(M.songPack(long)).length === M.SONG_NOTES && M.boxText('д', 'bell', 0, long).length <= M.BL[M.BID.musicbox].text, 'длинная запись помещается целиком');
  // плита в «Музыкальной беседке» включает шкатулку
  { const [w] = put5('musicbower'); let n = 0; const keep = K.G.onFx; K.G.onFx = (k) => { if (k === 'music') n++; }; for (let i = 0; i < w.id.length; i++) if (w.id[i] === K.BID.plate) { const x = i % 96, z = Math.floor(i / 96) % 96, y = Math.floor(i / 9216); K.useBlock({ x, y, z, id: K.BID.plate, meta: 0, face: 2 }); break; } K.G.onFx = keep; ok(n > 0, 'музыкальная беседка: плита включает шкатулку'); }
  // железные дороги новых заготовок: поезд проходит без схода с рельсов
  for (const id of ['platform', 'railfork', 'mineshaft']) { const [w] = put5(id); const i = w.id.indexOf(K.BID.rail), x = i % 96, z = Math.floor(i / 96) % 96, y = Math.floor(i / 9216), e = put6(w, x, y, z, 'cart'); e.on = true; const s = new Set(); let off = 0; run6(w, 30, {}, null, () => { s.add(e.x + ',' + e.z); if (!K.isRail(K.getId(w, e.x, e.y, e.z))) off++; }); ok(s.size > 5 && !off, `${id}: вагонетка едет (${s.size} рельсов)`); }
}

// ===================== Версия 7 =====================
const on7 = (w, x, y, z) => !!(K.getMeta(w, x, y, z) & K.ON), key7 = (w, x, y, z) => K.BL[K.getId(w, x, y, z)].key;
// поставить заготовку на ровное место целиком; at(ключ) — её ячейки с таким блоком уже в координатах мира
const place7 = (id, rot, mir) => { const w = flat5(); K.bpStart(id); K.bpSetRot(rot || 0, !!mir); K.bpAt(48, K.FLAT_TOP, 48); K.G.bp.placed = true; K.bpRefresh(); const r = K.bpBuild(), b = K.G.bp; return { w, b, rest: r.rest, at: (k) => b.cells.filter((c) => c[3] === K.BID[k]).map((c) => [b.o[0] + c[0], b.o[1] + c[1], b.o[2] + c[2]]) }; };
const use7 = (c) => K.useBlock({ x: c[0], y: c[1], z: c[2], id: K.getId(K.G.w, ...c), face: 2 });

if (sec('Версия 7 (v7): радио, датчик движения, звонок, цветная лампа')) {
  const B = K.BID, T = K.FLAT_TOP + 1;
  { const w = flat5(); K.editCells([[20, T, 20, B.lever, 2], [21, T, 20, B.radio_tx, 2], [60, T, 60, B.radio_rx, 2], [61, T, 60, B.lamp, 0], [60, T, 70, B.radio_rx, 2 | 64], [61, T, 70, B.lamp, 0]]);
    use7([20, T, 20]); ok(on7(w, 61, T, 60), 'радио: лампа на другом конце мира зажглась'); ok(!on7(w, 61, T, 70), 'приёмник другого цвета молчит'); use7([20, T, 20]); ok(!on7(w, 61, T, 60) && !on7(w, 60, T, 60), 'рычаг выключили — приёмник замолчал (сам себя не держит)');
    K.editCells([[62, T, 60, B.wire, 0], [63, T, 60, B.radio_tx, 2]]); use7([20, T, 20]); use7([20, T, 20]); ok(!on7(w, 60, T, 60), 'передатчик рядом с приёмником не замыкает радио навсегда'); }
  { const w = flat5(); K.editCells([[30, T, 30, B.motion, 2], [31, T, 30, B.lamp, 0]]); const step = (t, who) => K.setMeta(K.autoSources(w, t, false, who));
    step(1000, [[33, T, 30]]); ok(on7(w, 31, T, 30), 'датчик движения: подошли — лампа горит'); step(2000, [[50, T, 30]]); ok(on7(w, 31, T, 30), 'отошли — ещё горит'); step(2000 + K.MOTION_HOLD, [[50, T, 30]]); ok(!on7(w, 31, T, 30), 'потом гаснет'); }
  { const w = flat5(); K.editCells([[40, T, 40, B.stone, 0], [40, T + 1, 40, B.stone, 0], [41, T, 40, B.door, 5], [41, T + 1, 40, B.door, 5 | K.UP], [40, T + 1, 39, B.doorbell, 5]]); use7([40, T + 1, 39]); ok(on7(w, 41, T, 40), 'звонок открывает дверь рядом'); K.tickTimers(Date.now() + 5000); ok(!on7(w, 41, T, 40), 'и она закрывается'); }
  { const w = flat5(); K.editCells([[40, T, 40, B.colorlamp, 5]]); use7([40, T, 40]); ok(on7(w, 40, T, 40) && (K.getMeta(w, 40, T, 40) & K.FMASK) === 5, 'цветная лампа включается касанием и помнит цвет'); const w2 = K.unpackWorld(K.packWorld(w), 'flat', 1); ok(K.getMeta(w2, 40, T, 40) === K.getMeta(w, 40, T, 40), 'и сохраняется'); }
}

if (sec('Версия 7 (v7): подъёмный мост и поршень')) {
  const B = K.BID, T = K.FLAT_TOP + 1, cnt = (w, id) => { let c = 0; for (let i = 0; i < w.id.length; i++) if (w.id[i] === id) c++; return c; };
  { const w = flat5(), C = []; for (let x = 20; x < 25; x++) for (let z = 20; z < 26; z++) C.push([x, T - 1, z, B.water, 0]); K.editCells(C); K.editCells(C.filter((c) => c[0] > 20 && c[0] < 24).map((c) => [c[0], c[1], c[2], B.bridge, 4])); const n0 = cnt(w, B.bridge);
    const e = K.bridgeGo(w, 22, T - 1, 22, true); ok(!!e && cnt(w, B.bridge) === 0 && n0 === 18, 'мост поднимается, пока едет — его в мире нет'); run6(w, 0.6); { const q = K.unpackWorld(K.packWorld(w), 'flat', 1); ok(cnt(q, B.bridge) === n0 && w.ents.length === 1, 'сохранили посреди подъёма — в файле мост цел: ' + cnt(q, B.bridge)); } run6(w, 3); ok(cnt(w, B.bridge) === n0 && !w.ents.length, 'мост поднялся целиком'); ok(key7(w, 22, T - 1, 22) === 'water', 'под поднятым мостом вода');
    const up = []; for (let i = 0; i < w.id.length; i++) if (w.id[i] === B.bridge) up.push(K.cellXYZ(i)); K.bridgeGo(w, ...up[0], false); run6(w, 3); ok(cnt(w, B.bridge) === n0 && key7(w, 22, T - 1, 22) === 'bridge' && !w.ents.length, 'опускается на прежнее место'); }
  { const w = flat5(); K.editCells([[30, T, 30, B.bridge, 5], [30, T, 31, B.bridge, 5], [30, T, 32, B.bridge, 5], [31, T, 31, B.lever, 2]]); use7([31, T, 31]); run6(w, 3); ok(cnt(w, B.bridge) === 3 && [...w.mech].filter((i) => w.id[i] === B.bridge).every((i) => w.meta[i] & K.UP), 'рычаг рядом поднимает мост'); use7([31, T, 31]); run6(w, 3); ok([0, 1, 2].every((k) => key7(w, 30, T, 30 + k) === 'bridge'), 'и опускает'); }
  { const w = flat5(); K.editCells([[40, T, 40, B.piston, 0], [41, T, 40, B.gold, 0], [42, T, 40, B.bricks, 0], [40, T, 41, B.lever, 2]]); const id0 = w.id.slice(); use7([40, T, 41]); run6(w, 1); ok(key7(w, 41, T, 40) === 'piston_head' && key7(w, 42, T, 40) === 'gold' && key7(w, 43, T, 40) === 'bricks', 'поршень толкает два блока'); use7([40, T, 41]); run6(w, 1); ok(key7(w, 41, T, 40) === 'gold' && key7(w, 42, T, 40) === 'air' && key7(w, 43, T, 40) === 'bricks', 'назад тянет один'); use7([40, T, 41]); run6(w, 1); ok(key7(w, 42, T, 40) === 'gold', 'и снова толкает'); ok(id0.length === w.id.length && cnt(w, B.gold) === 1 && cnt(w, B.bricks) === 1, 'блоки не теряются и не множатся'); }
  { const w = flat5(), C = [[40, T, 40, B.piston, 0], [40, T, 41, B.lever, 2]]; for (let k = 1; k <= 9; k++) C.push([40 + k, T, 40, B.stone, 0]); K.editCells(C); use7([40, T, 41]); run6(w, 1); ok(key7(w, 41, T, 40) === 'stone' && !on7(w, 40, T, 40), 'девять блоков поршню не сдвинуть'); K.editCells([[49, T, 40, 0, 0]]); use7([40, T, 41]); use7([40, T, 41]); run6(w, 1); ok(key7(w, 49, T, 40) === 'stone', 'восемь — сдвигает'); }
  { const w = flat5(); K.editCells([[40, T, 40, B.piston, 2], [41, T, 40, B.lever, 2]]); use7([41, T, 40]); const who = { x: 40.5, y: T + 1, z: 40.5, vy: 0 }; K.editCells([[40, T, 40, 0, 0]]); run6(w, 1, {}, who); ok(cnt(w, B.piston_head) === 0 && !w.ents.length, 'поршень убрали на ходу — шток не остаётся'); }
  { const w = flat5(); K.editCells([[40, T, 40, B.piston, 0], [41, T, 40, B.gold, 0], [40, T, 41, B.lever, 2]]); use7([40, T, 41]); const w2 = K.unpackWorld(K.packWorld(w), 'flat', 1); ok(key7(w2, 42, T, 40) === 'gold' && key7(w2, 41, T, 40) === 'piston_head', 'мир сохранили в момент толчка — всё на месте'); }
}

if (sec('Версия 7 (v7): эскалатор и канатная дорога')) {
  const B = K.BID, T = K.FLAT_TOP + 1;
  { const w = flat5(), C = []; for (let k = 0; k < 6; k++) { C.push([30, T + k, 30 + k, B.escalator, 5]); for (let y = 0; y < k; y++) C.push([30, T + y, 30 + k, B.stone, 0]); } for (let z = 36; z < 40; z++) for (let y = 0; y < 6; y++) C.push([30, T + y, z, B.stone, 0]); K.editCells(C);
    ok(K.escFlight(w, 30, T + 2, 32).length === 6, 'весь пролёт — один эскалатор'); const p = { x: 30.5, y: T + 0.6, z: 30.3, vx: 0, vy: 0, vz: 0, onGround: true }; let fell = 0; for (let i = 0; i < 60 * 9; i++) { const y = p.y; if (!K.escCarry(w, p, 1 / 60)) break; if (p.y < y - 0.3) fell++; } ok(p.z > 35.9 && Math.abs(p.y - T - 6) < 0.3 && !fell, `довозит до верха (z ${p.z.toFixed(1)}, y +${(p.y - T).toFixed(2)})`);
    for (let k = 0; k < 6; k++) w.meta[K.idx(30, T + k, 30 + k)] = 5 | 64; p.z = 35.6; p.y = T + 5.9; for (let i = 0; i < 60 * 9; i++) if (!K.escCarry(w, p, 1 / 60)) break; ok(p.z < 30.4 && p.y < T + 1.2, `и спускает (z ${p.z.toFixed(1)}, y +${(p.y - T).toFixed(2)})`); }
  { const w = flat5(), C = [[20, T, 20, B.cable, 4], [60, T + 9, 40, B.cable, 4], [22, T, 60, B.cable, 4]]; for (let y = 0; y < 9; y++) C.push([60, T + y, 40, B.stone, 0]); K.editCells(C); const P = K.cablePairs(w); ok(P.length === 1, 'станций три — пара одна'); const q = P[0]; let jump = 0, seen = [0, 0], last = null; for (let t = 0; t < K.cablePeriod(q) * 1.1; t += 0.05) { const c = K.cabinAt(q, 0, t); if (c.at >= 0) seen[c.at]++; if (last) jump = Math.max(jump, Math.hypot(c.x - last.x, c.y - last.y, c.z - last.z)); last = c; } ok(seen[0] > 20 && seen[1] > 20 && jump < 0.6, `кабинка бывает на обеих станциях и едет без рывков (${jump.toFixed(2)})`); const k = K.cableCall(q, 1, 100); ok(K.cabinAt(q, k, 100).at === 1, 'вызвали — кабинка у станции'); K.editCells([[20, T, 20, 0, 0]]); ok(K.cablePairs(w).every((r) => r.a[0] !== 20 && r.b[0] !== 20), 'станцию убрали — пара другая'); }
}

if (sec('Версия 7 (v7): карусель, колесо обозрения, качели-лодка; жители катаются')) {
  const B = K.BID, T = K.FLAT_TOP + 1, w = flat5(), put = (x, z, k) => { const r = K.planPlace({ x, y: T - 1, z, id: K.getId(w, x, T - 1, z), meta: 0, face: 2, fy: 1 }, B[k], [x + 0.5, T + 3, z - 9], null, 0); if (r.changes) K.editCells(r.changes); return r.why || ''; };
  ok(!put(30, 30, 'carousel') && !put(50, 30, 'ferris') && !put(70, 30, 'swingboat'), 'три аттракциона встают на ровное место'); ok(/свободное место/.test(put(33, 30, 'carousel')), 'вплотную второй не встаёт');
  ok(!!K.planPlace({ x: 32, y: T - 1, z: 30, id: B.grass, meta: 0, face: 2, fy: 1 }, B.stone, [32, T + 3, 20], null, 0).why, 'в карусель блок не поставить');
  for (const x of [30, 50, 70]) K.setMeta([[K.idx(x, T, 30), K.getMeta(w, x, T, 30) | K.ON]]); for (let i = 0; i < 60 * 6; i++) K.ridesTick(w, 1 / 60); for (const [x, k] of [[30, 'carousel'], [50, 'ferris'], [70, 'swingboat']]) { const i = K.idx(x, T, 30), a = K.rideSeat(w, i, 1); let mv = 0; for (let q = 0; q < 300; q++) { K.ridesTick(w, 1 / 60); const b = K.rideSeat(w, i, 1); mv = Math.max(mv, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); if (!Number.isFinite(b.x + b.y + b.z + b.yaw) || b.y < T) mv = -99; } ok(mv > 1, k + ': сиденье едет и не уходит под землю (' + mv.toFixed(1) + ')'); }
  const e = K.folkNew(w, 'man', 30, T, 24, 0, 0); w.ents.push(e); K.folkToRide(w, e, K.idx(30, T, 30)); let rode = 0, off = 0; run6(w, 90, { folk: true, night: false }, null, () => { if (e.st === 'ride') rode++; else if (rode) off = 1; }); ok(rode > 60, 'житель катается на карусели (' + Math.round(rode / 60) + ' с)'); run6(w, 60, { folk: true, night: true }); ok(e.st !== 'ride', 'ночью слезает'); K.editCells([[30, T, 30, 0, 0]]); run6(w, 5, { folk: true, night: false }); ok(w.ents.length === 1 && e.y >= T - 0.1 && e.y < T + 1.2, 'карусель убрали — житель на земле'); }

if (sec('Версия 7 (v7): соединяющиеся диваны и кухни, картины из кусочков')) {
  const B = K.BID, T = K.FLAT_TOP + 1, w = flat5();
  const nt = (cells) => { K.editCells(cells); const out = new K.MeshBuf(), o2 = new K.MeshBuf(), [x, y, z] = cells[0]; K.blockMesh(out, o2, w, x, y, z, K.getId(w, x, y, z), K.getMeta(w, x, y, z)); return out.n + ':' + K.shapeBoxes(w, x, y, z, K.getId(w, x, y, z), K.getMeta(w, x, y, z)).length; };
  const one = nt([[30, T, 30, B.csofa_red, 5]]), two = nt([[30, T, 30, B.csofa_red, 5], [31, T, 30, B.csofa_red, 5]]), three = nt([[30, T, 30, B.csofa_red, 5], [31, T, 30, B.csofa_red, 5], [29, T, 30, B.csofa_red, 5]]); ok(one !== two && two !== three, `диван меняется рядом с соседом (${one}, ${two}, ${three})`);
  const W0 = []; for (let x = 40; x < 46; x++) for (let y = 0; y < 4; y++) W0.push([x, T + y, 40, B.stone, 0]); K.editCells(W0); const fr = K.BL.find((b) => b.key === 'photoframe'); const F0 = []; for (let x = 41; x < 44; x++) for (let y = 1; y < 3; y++) F0.push([x, T + y, 39, fr.id, 5]); K.editCells(F0); const g = K.artGroup(w, 42, T + 1, 39); ok(g.n === 3 && g.m === 2 && g.cells.length === 6, 'шесть рамок рядом — одна картина 3 × 2'); const ij = new Set(F0.map((c) => K.artIJ(g, c[0], c[1], c[2]).join())); ok(ij.size === 6, 'у каждой рамки свой кусочек');
}

if (sec('Версия 7 (v7): построенные механизмы работают')) {
  { const { w, at } = place7('radiogate'), G0 = at('sgate'); ok(G0.length === 15 && G0.every((c) => !on7(w, ...c)), 'ворота по радио закрыты'); use7(at('lever')[0]); ok(G0.every((c) => on7(w, ...c)), 'рычаг в будке открывает ворота'); K.setMeta(K.autoSources(w, 1, true, [])); ok(at('lamp').some((c) => on7(w, ...c)), 'ночью горят фонари у ворот'); }
  { const { w, at } = place7('secretstairs'), out0 = at('piston').length; use7(at('lever')[0]); run6(w, 2); const st = at('piston').filter((c) => K.BL[K.getId(w, c[0], c[1], c[2] - 1)].key === 'piston_head' && K.BL[K.getId(w, c[0], c[1], c[2] - 2)].key === 'smoothstone'); ok(out0 === 6 && st.length === 6, `тайная лестница: выехали ступеньки (${st.length} из ${out0})`); use7(at('lever')[0]); run6(w, 2); ok(at('piston').every((c) => K.BL[K.getId(w, c[0], c[1], c[2] - 1)].key === 'smoothstone'), 'и спрятались'); }
  { const { w, at } = place7('vaultroom'), c = at('codelock')[0], G0 = at('sgate'); K.pressFor(K.idx(...c), 4000); ok(G0.length === 9 && G0.every((q) => on7(w, ...q)), 'хранилище: верный код открывает дверь'); const m = at('motion')[0]; K.setMeta(K.autoSources(w, 5000, false, [[m[0], m[1] - 4, m[2]]])); ok(at('lamp').every((q) => on7(w, ...q)), 'внутри от шагов загорается свет'); }
  { const { w, at } = place7('smarthouse'), m = at('motion')[0]; K.setMeta(K.autoSources(w, 5000, false, [[m[0], m[1] - 3, m[2]]])); ok(at('lamp').filter((q) => q[1] === m[1] + 1).length >= 3 && at('lamp').filter((q) => q[1] === m[1] + 1).every((q) => on7(w, ...q)), 'умный дом: крыльцо светится, когда подходят'); K.pressFor(K.idx(...at('codelock')[0]), 4000); const d = at('door').find((q) => q[2] === at('codelock')[0][2] + 1); ok(d && on7(w, ...d), 'код открывает дверь'); K.setMeta(K.autoSources(w, 1, true, [])); ok(at('lamp').filter((q) => q[1] < m[1]).length === 4 && at('lamp').filter((q) => q[1] < m[1]).every((q) => on7(w, ...q)), 'ночью горит сад'); }
  { const { w, at } = place7('disco'), L = at('colorlamp'), seen = new Set(); for (let t = 0; t < 8000; t += 250) { K.setMeta(K.autoSources(w, t, false, [])); seen.add(L.filter((q) => on7(w, ...q)).length); } ok(L.length === 24 && seen.size > 2 && Math.max(...seen) >= 12, 'танцпол мигает дорожками: ' + [...seen].join()); }
  { const { w, at } = place7('citadel'), G0 = at('sgate').filter((c) => c[2] === Math.min(...at('sgate').map((q) => q[2]))); use7(at('lever').sort((a, b) => a[2] - b[2])[0]); ok(G0.length === 12 && G0.every((c) => on7(w, ...c)), 'большой замок: рычаг поднимает решётку (' + G0.length + ')'); }
  { const { w, at } = place7('drawcastle'), n = at('bridge').length; const lv = at('lever'); for (const l of lv) use7(l); run6(w, 3); const B1 = [...w.mech].filter((i) => w.id[i] === K.BID.bridge); ok(n > 5 && lv.length > 0 && B1.length === n, `замок с подъёмным мостом: мост цел после подъёма (${B1.length} из ${n})`); }
  { const { w } = place7('cableway'); const P = K.cablePairs(w); ok(P.length === 1 && Math.abs(P[0].a[1] - P[0].b[1]) > 8, 'канатная дорога: станции нашли друг друга'); let hit = 0; for (let l = 0.06; l < 0.95; l += 0.01) for (const q of [-1, 1]) { const r = K.ropeAt(P[0], l, q * K.CABLE.side); for (const dy of [-3, -2, -1]) if (K.T_SOLID[K.getId(w, Math.floor(r[0]), Math.floor(r[1] + dy), Math.floor(r[2]))]) hit++; } ok(!hit, 'кабинка по дороге ни во что не врезается (' + hit + ')'); }
}

if (sec('Версия 7 (v7): стили и конструктор домов', true)) {
  const N = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) { const m = Math.abs(a) + Math.abs(b) + Math.abs(e); if (m > 0 && m <= 2) N.push([a, b, e]); }
  const floats = (d) => { const S = new Set(d.cells.map((c) => c[0] + ',' + c[1] + ',' + c[2])), seen = new Set(d.cells.filter((c) => !c[1]).map((c) => c.slice(0, 3).join())), q = [...seen]; while (q.length) { const [x, y, z] = q.pop().split(',').map(Number); for (const [a, b, e] of N) { const k = (x + a) + ',' + (y + b) + ',' + (z + e); if (S.has(k) && !seen.has(k)) { seen.add(k); q.push(k); } } } return S.size - seen.size; };
  const whole = (id, rot, mir) => { const { b, rest } = place7(id, rot, mir), d = K.bpGet(id); const who = K.bpPeople(), want = (b.items || []).length; return (rest ? 'не встало ' + rest + ' ' : '') + (floats(d) ? 'висит ' + floats(d) + ' ' : '') + (want && (!who || who.n !== want) ? 'жителей ' + (who ? who.n : 0) + ' из ' + want : ''); };
  // дома конструктора: все стили и крыши, случайные дополнения; один номер — всегда один и тот же дом
  const r = K.rng(20 + PK); for (let k = 0; k < Math.ceil(64 / PN); k++) { const o = K.genRandom(r); o.s = Object.keys(K.GEN_STY)[k % 8]; if (k % 3 === 0) o.r = (k / 3) % 4; const id = K.genId(o), why = whole(id, k % 4, k % 2 > 0); ok(!why, 'дом ' + id + ': ' + why); }
  if (mine(0)) { const id = 'gen:11.9.2.brick.0.37.5', a = K.bpGet(id); ok(K.load === undefined && JSON.stringify(a.cells) === JSON.stringify(K.bpMake(K.genMake(K.genRead(id))).filter((c) => !K.BL[c[3]].item)), 'дом по номеру собирается один в один'); ok(!K.bpGet('gen:чушь') && !K.bpGet('gen:1.2.3') && !K.bpGet('нет@brick') && !K.bpGet('eiffel@brick'), 'чужие номера не ломают справочник'); const o = K.genRead('gen:99.1.9.brick.9.999.-7'); ok(o.w === 17 && o.d === 7 && o.f === 4 && o.r === 3, 'размеры — в пределах'); }
  // стили: у каждой подходящей постройки — случайные два, размер прежний, ничего не падает
  const L = K.BLUEPRINTS.filter((d) => K.bpStylable(d)); if (mine(1)) ok(L.length >= 50 && K.BP_STYLES.length >= 5, `стилей ${K.BP_STYLES.length}, построек ${L.length}`);
  L.forEach((d, i) => { if (!mine(i)) return; for (const s of [K.BP_STYLES[i % K.BP_STYLES.length], K.BP_STYLES[(i * 3 + 2) % K.BP_STYLES.length]]) { const id = d.id + '@' + s.id, q = K.bpGet(id), why = whole(id, i % 4, i % 2 > 0); ok(!why && (q.cells.length === K.bpGet(d.id).cells.length || (s.id === 'winter' && q.cells.length > K.bpGet(d.id).cells.length * 0.97)) && JSON.stringify(q.cells) !== JSON.stringify(K.bpGet(d.id).cells), id + ': ' + (why || 'стиль ничего не поменял или потерял блоки')); } });
}

if (sec('Версия 7 (v7): жители построек, земля вровень, деревья на месте стройки, свои заготовки')) {
  const B = K.BID, F0 = K.FLAT_TOP;
  let folk = 0; for (const d of K.BLUEPRINTS) { const it = d.items || []; if (it.some((c) => K.FOLK[K.BL[c[3]].key])) folk++; } ok(folk >= 100, 'построек с жителями: ' + folk);
  { const { w, b } = place7('school'); ok(b.o[1] === F0 && K.getId(w, b.o[0], F0, b.o[2]) !== undefined, 'низ постройки — вровень с землёй'); const n = w.ents.length, r = K.bpPeople(); ok(r && r.n === b.items.length && w.ents.length === n + r.n, 'жители заселились: ' + (r ? r.n : 0)); ok(K.bpPeople() === null, 'второй раз не заселяются'); K.undo(); ok(w.ents.length === n, 'заселение отменяется'); }
  { const w = flat5(), T = F0 + 1; K.editCells([[48, T, 48, B.log_oak, 0], [48, T + 1, 48, B.log_oak, 0], [48, T + 2, 48, B.leaves_oak, 0], [47, T, 47, B.tulip, 0]]); K.bpStart('cottage'); K.bpAt(48, F0, 48); K.G.bp.placed = true; K.bpRefresh(); const m = K.bpWild(); ok(m.length > 0, 'дерево внутри будущего дома замечено'); K.editCells(m); const r = K.bpBuild(); ok(r.rest === 0 && ![48].some((x) => key7(w, x, T, 48) === 'log_oak' && !K.G.bp.cells.some((c) => c[3] === B.log_oak)), 'убрали — дом построен'); }
  { const cells = K.bpGet('school').cells.slice(0, 300), r = K.mineAdd('Проверка', cells, 1); ok(!r.why && K.mineList().some((d) => d.name === 'Проверка' && d.sink), '«Мои» помнят, что низ вровень с землёй'); }
  for (const c of K.BP_COLL) { const has = c.ids ? c.ids.filter((id) => K.BP[id]) : K.BLUEPRINTS.filter(c.fn); ok(has.length >= 5 && (!c.ids || has.length === c.ids.length && new Set(c.ids).size === c.ids.length), 'подборка «' + c.name + '»: ' + has.length); }
  ok(K.BLUEPRINTS.length >= 240, 'построек в справочнике: ' + K.BLUEPRINTS.length); ok(K.BLUEPRINTS.filter((d) => d.cells.length > 2000).length >= 20, 'гигантов не меньше двадцати'); ok(K.BLUEPRINTS.every((d) => d.size[1] <= 43 && d.size[0] <= 90 && d.size[2] <= 90), 'каждая помещается в обычный мир');
  const t = performance.now(); place7('citadel'); const ms = performance.now() - t; ok(ms < 3000, 'десять тысяч блоков — за ' + Math.round(ms) + ' мс');
}

if (sec('Версия 8 (v8): бег, где встать в прогулке, закреплённые блоки')) {
  const Q = load(45, ['56-ctl.js'], 'const ST = { hotbar: [], pins: new Set(), slot: 0 }, CAM = { mode: "orbit" };'), B = Q.BID;
  const w = Q.genWorld('flat', 1); Q.G.w = w; const T = Q.FLAT_TOP + 1, put = (x, y, z, k) => { w.id[Q.idx(x, y, z)] = B[k]; };
  // бег: пешком и в полёте; в воде не бегают
  const go = (fly, run, water) => { const p = { x: 48.5, y: T, z: 80.5, vx: 0, vy: 0, vz: 0, fly, onGround: !fly }; for (let i = 0; i < 120; i++) { if (water) p.y = T; Q.stepPlayer(w, p, { mx: 0, mz: -1, up: false, down: false, jump: false, moving: true, run }, 1 / 60); } return 80.5 - p.z; };
  const a = go(false, false), b = go(false, true), c = go(true, false), d = go(true, true);
  ok(a > 7 && b > a * 1.4 && b < a * 2, `пешком ${a.toFixed(1)}, бегом ${b.toFixed(1)} блока за 2 с`); ok(d > c * 1.6, `в полёте ${c.toFixed(1)} и ${d.toFixed(1)}`);
  // дом 7 × 7 в два этажа с крышей: куда смотрели — на том этаже и стоим
  for (let x = 40; x < 47; x++) for (let z = 40; z < 47; z++) { put(x, T + 4, z, 'planks_oak'); put(x, T + 9, z, 'planks_oak'); if (x === 40 || x === 46 || z === 40 || z === 46) for (let y = T; y < T + 9; y++) if (y !== T + 4) put(x, y, z, 'bricks'); }
  const at = (y) => Q.standNear([43.5, y, 43.5]);
  ok(at(T + 1)[1] === T && at(T + 2.5)[1] === T, 'смотрели на первый этаж — стоим на первом'); ok(at(T + 6)[1] === T + 5, 'на второй — на втором'); ok(at(T + 12)[1] === T + 10, 'на крышу — на крыше');
  const s = Q.standNear([40.5, T + 1, 43.5]); ok(Q.getId(w, Math.floor(s[0]), s[1], Math.floor(s[2])) === 0 && Q.getId(w, Math.floor(s[0]), s[1] + 1, Math.floor(s[2])) === 0, 'смотрели в стену — стоим рядом, не в ней (' + s + ')');
  // дерево: не на кроне; вода: не в воде
  for (let y = 0; y < 5; y++) put(60, T + y, 60, 'log_oak'); for (let x = 58; x < 63; x++) for (let z = 58; z < 63; z++) put(x, T + 5, z, 'leaves_oak');
  ok(Q.groundY(60, 60) === T - 1 && Q.groundY(43, 43) === T + 9, 'земля под деревом — земля, крыша дома — крыша');
  ok(Q.standNear([60.5, T + 8, 60.5])[1] === T, 'смотрели на дерево — стоим на земле рядом');
  for (let x = 20; x < 26; x++) for (let z = 20; z < 26; z++) put(x, T - 1, z, 'water'); { const q = Q.standNear([22.5, T, 22.5]); ok(Q.getId(w, Math.floor(q[0]), q[1] - 1, Math.floor(q[2])) !== B.water, 'смотрели на пруд — стоим на берегу'); }
  { const q = Q.standNear([-8, T, 300]); ok(q[0] > 0 && q[2] < 96, 'смотрели мимо мира — стоим в мире'); }
  // нижняя панель: закреплённые стоят на месте, новый блок — на первом свободном, повторов нет
  const K9 = ['planks_oak', 'cobble', 'bricks', 'glass', 'log_oak', 'dirt', 'grass', 'stone', 'sand'].map((k) => B[k]); Q.ST.hotbar.push(...K9); Q.ST.pins.add(K9[0]); Q.ST.pins.add(K9[4]);
  const k1 = Q.slotPut(B.gold); ok(k1 === 1 && Q.ST.hotbar[0] === K9[0] && Q.ST.hotbar[4] === K9[4] && Q.ST.hotbar[1] === B.gold && Q.ST.hotbar[2] === K9[1], 'новый блок — первым после закреплённых, остальные сдвинулись');
  for (let i = 0; i < 20; i++) Q.slotPut(Q.BLOCKS.length - 40 + i); ok(Q.ST.hotbar.length === 9 && Q.ST.hotbar[0] === K9[0] && Q.ST.hotbar[4] === K9[4] && new Set(Q.ST.hotbar).size === 9, 'двадцать новых — закреплённые на месте');
}

if (sec('Версия 11 (v11): куда смотреть в прогулке, чёткость, обложка, луна')) {
  const basis = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'js', '50-gl.js'), 'utf8').match(/^function camBasis[\s\S]*?^}/m)[0];
  const Q = load(45, ['53-fx11.js', '56-ctl.js'], 'const DEG = Math.PI / 180, ST = { hotbar: [], pins: new Set(), slot: 0 }, CAM = { mode: "orbit" };\n' + basis), B = Q.BID;
  // во всех видах мира: в прогулке впереди не меньше шести блоков, стоим не в стене и не в воде
  const low = [];
  for (const t of Object.keys(Q.WORLD_TYPES)) for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const w = Q.genWorld(t, seed); Q.G.w = w;
    for (const [x, z] of [[48, 48], [30, 60]]) {
      const s = Q.standNear([x + 0.5, Q.groundY(x, z) + 1, z + 0.5]), r = Q.openSpot(s, 0.6), [X, Y, Z] = r.at.map(Math.floor);
      if (r.free < 6) low.push(t + seed + ':' + r.free);
      if (Q.T_SOLID[Q.getId(w, X, Y, Z)] || Q.T_SOLID[Q.getId(w, X, Y + 1, Z)] || Q.getId(w, X, Y + 1, Z) === B.water) low.push(t + seed + ': в блоке');
    }
  }
  ok(low.length === 0, 'виды мира × 8 × 2 места: впереди просторно ' + low.join(' '));
  // дом: посреди комнаты не выходим на улицу; у стены — отворачиваемся; и так просторно — взгляд прежний
  const w = Q.genWorld('flat', 1); Q.G.w = w; const T = Q.FLAT_TOP + 1, put = (x, y, z, k) => { w.id[Q.idx(x, y, z)] = B[k]; };
  for (let x = 40; x < 47; x++) for (let z = 40; z < 47; z++) { put(x, T + 4, z, 'planks_oak'); if (x === 40 || x === 46 || z === 40 || z === 46) for (let y = T; y < T + 4; y++) put(x, y, z, 'bricks'); }
  const r = Q.openSpot([43.5, T, 43.5], 0); ok(r.at.join() === [43.5, T, 43.5].join(), 'в комнате остаёмся в комнате');
  const e = Q.openSpot([43.5, T, 47.5], 0); ok(e.at[2] === 47.5 && e.free >= 8, 'лицом к стене дома — повернулись (' + e.free + ')');
  ok(Q.openSpot([20.5, T, 20.5], 0.3).yaw === 0.3, 'впереди просторно — взгляд не меняется');
  // обложка: постройка целиком — внутри рамки
  const b = Q.builtBox(w); ok(b.join() === [40, T, 40, 47, T + 5, 47].join(), 'главная постройка найдена: ' + b);
  for (const asp of [0.46, 1.43, 2.2]) {
    const c = Q.coverCam(w, asp), m = Q.camBasis(c.yaw, c.pitch), ty = Math.min(Math.tan(c.fov / 2), Math.tan(c.fov / 2) * asp / 1.6), dot = (a, v) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]; let most = 0;
    for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) { const v = [x - c.pos[0], y - c.pos[1], z - c.pos[2]], f = dot(m.f, v); most = Math.max(most, Math.abs(dot(m.u, v)) / f / ty, Math.abs(dot(m.r, v)) / f / ty / 1.6); }
    ok(most < 1 && most > 0.55, `обложка, экран ${asp}: дом целиком и крупно (${most.toFixed(2)})`);
  }
  for (const t of Object.keys(Q.WORLD_TYPES)) { const g = Q.genWorld(t, 3); Q.G.w = g; ok(Q.builtBox(g) === null, 'новый мир «' + t + '» — не постройка'); }
  // чёткость: plays(q, сколько мс, как долго между кадрами при этой ступени)
  const play = (q, ms, gap, js) => { const ch = []; let t = 0; while (t < ms) { const g = gap(q.i); if (Q.qualStep(q, g, js || 5)) ch.push([Math.round(t / 1000), q.i]); t += g; } return ch; };
  { const q = Q.qualNew(); ok(play(q, 60000, () => 16.7).length === 0 && play(q, 60000, () => 33.4).length === 0, '60 и ровные 30 кадров в секунду — чёткость полная'); }
  { const q = Q.qualNew(); ok(play(q, 60000, () => 50, 45).length === 0, 'не успевают расчёты, а не видеокарта — чёткость не трогаем'); }
  { const q = Q.qualNew(), c = play(q, 60000, (i) => [50, 42, 30, 24][i]); ok(c.length >= 2 && c.length <= 5 && c[0][0] >= 2 && c[0][1] === 1 && c[1][1] === 2, 'видеокарта не успевает — на ступень вниз и ещё: ' + c.join(' · ')); }
  { const q = Q.qualNew(); const c = play(q, 600000, (i) => (i ? 25 : 50)); ok(c.length <= 8, 'на границе не мигает: за 10 минут смен — ' + c.length); }
  { const q = Q.qualNew(); play(q, 9000, () => 45); const low1 = q.i; const c = play(q, 90000, () => 17); ok(low1 > 0 && q.i === 0 && c.every((x, k) => x[1] === low1 - 1 - k), 'скорость вернулась — чёткость вернулась по ступеням'); }
  { const q = Q.qualNew(); const c = play(q, 60000, () => 60); ok(q.i === 0 && c.length === 4, 'чёткость ни при чём (не помогло) — вернули полную и не трогаем'); }
  { const q = Q.qualNew(); play(q, 20000, () => 16.7); Q.qualStep(q, 5000, 5); for (let i = 0; i < 40; i++) Q.qualStep(q, i % 20 ? 16.7 : 200, 5); ok(q.i === 0, 'приложение сворачивали, редкие заминки — чёткость прежняя'); }
  // луна: ночь светлее прежнего, но темнее дня вдвое; день и пещеры не меняются
  const day = Q.skyAt(12, 0).light, night = Q.skyAt(0, 0).light, sum = (l) => l[0] + l[1] + l[2];
  ok(sum(night) > 1.4 && sum(night) < sum(day) * 0.62 && night[2] > night[0] * 1.4, 'ночь: ' + night.map((v) => v.toFixed(2)) + ', день: ' + day.map((v) => v.toFixed(2)));
}

(async () => {
  if (sec('Мир по шагам — тот же, что сразу')) {
    for (const [type, seed, size] of [['island', 31, 96], ['flat', 4, 96], ['island', 8, 160]]) {
      const a = K.genWorld(type, seed, size);
      const steps = [];
      const bb = await K.genWorldSteps(type, seed, size, async (i) => { steps.push(i); });
      ok(same(a.id, bb.id) && same(a.meta, bb.meta), 'мир по шагам совпадает: ' + type + ' ' + size + ' (шаги ' + steps.join(',') + ')');
    }
    K.genWorld('flat', 1);
  }
  console.log(`ИТОГ ${fails} ${n}`);
  process.exit(fails ? 1 : 0);
})();
