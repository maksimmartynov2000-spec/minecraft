// Проверка ядра без браузера: текстуры, упаковка мира, свет (по кусочку = как целиком), ток, крепления,
// отмена, заготовки (каждую можно построить по слоям), луч, движение игрока.
// Запуск: node tests/engine.js
const { load } = require('./load.js');
const K = load();
let fails = 0, n = 0;
const ok = (c, what) => { n++; if (!c) { fails++; console.log('  ✗ ' + what); } };
const sec = (s) => console.log(s);

sec('Текстуры и блоки');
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

sec('Упаковка мира');
{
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

sec('Свет: пересчёт кусочком совпадает с пересчётом всего мира');
{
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

sec('Ток: рычаг, провод, лампы, кнопка, плита, дверь');
{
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

sec('Правила установки');
{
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

sec('Заготовки: строятся по слоям нажатиями на призрак');
for (const def of K.BLUEPRINTS) {
  for (const rot of [0, 1]) {
    const w = K.genWorld('flat', 1); K.relightAll(w); K.G.w = w; K.G.undo.length = 0;
    K.bpStart(def.id); K.bpSetRot(rot); K.bpAt(48, K.FLAT_TOP, 48); K.G.bp.placed = true; K.bpRefresh();
    const b = K.G.bp;
    ok(b.cells.length === def.cells.length, `${def.name}: поворот не теряет ячеек`);
    let stuck = '';
    for (let layer = 0; layer < b.size[1]; layer++) {
      if (b.layer !== layer) continue;
      for (let pass = 0; pass < 8 && K.bpLeft(layer) > 0; pass++) {
        for (const [i, g] of [...K.G.ghost]) {
          if (!g[2]) continue;
          const [x, y, z] = K.cellXYZ(i);
          const r = K.planPlace({ ghost: true, x, y, z, id: g[0], meta: g[1] }, g[0], [x + 0.5, y + 10, z - 10], null);
          if (r.why && !stuck) stuck = `активная подсказка ${K.BL[g[0]].key}@${[x, y, z]} не ставится: ${r.why}`;
          if (r.changes) K.editCells(r.changes);
        }
      }
      if (K.bpLeft(layer) > 0 && !stuck) {
        const left = b.cells.filter((c) => c[1] === layer && !K.bpCellDone(c)).map((c) => K.BL[c[3]].key + '@' + c.slice(0, 3));
        stuck = `слой ${layer}: ${left.slice(0, 4).join(', ')}`;
      }
    }
    ok(!stuck, `${def.name} (поворот ${rot}): построена целиком ${stuck}`);
    ok(K.bpLeft() === 0, `${def.name}: ничего не упало`);
  }
}
{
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
  K.G.bp = null; K.bpRefresh();
}

sec('Луч и движение');
{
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

console.log(fails ? `\nНе прошли: ${fails} из ${n}` : `\nВсё прошло (${n} проверок)`);
process.exit(fails ? 1 : 0);
