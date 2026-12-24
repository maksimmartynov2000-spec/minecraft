// Старые сохранения в новой сборке: мир, файл мира, «Мои», избранное и недавние блоки, сделанные в прежней версии игры,
// должны открыться в текущем index.html один в один.
// Для каждой прежней версии: её настоящая сборка (index.html из истории git) создаёт мир, ставит по одному блоку каждого вида
// во всех поворотах, табличку, кошку, свою заготовку и избранное, сохраняет мир и файл; потом страница обновляется до текущей
// сборки — и всё сверяется: мир из списка на том же устройстве и мир из файла на «чистом» устройстве.
// Запуск:  node tests/old-saves.js        все версии сразу, около минуты (нужен Playwright)
//          node tests/old-saves.js 6      только версия 6
// Код выхода 0 — «Всё прошло», 1 — есть расхождения. Снимки и файлы миров — в .work/old-saves/.
// Проверяется собранный index.html: после правок в src/ сначала python3 tools/build.py.
// Новая версия в список — номер и коммит, в котором лежит её index.html.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path');

const OLD = [
  { v: 5, commit: '12ea2f0a5ad5fe8ae18ae5f774f4a839de9702ff' },
  { v: 6, commit: '3f57db4ff492e089cb781b3d38109625e7f64b70' },
  { v: 7, commit: '3c23669e08263b6d96c989a1ee8df4c11673e283' },
  { v: 8, commit: '8e70ed06aeb2e2df327af0d243ca4a802cfc32ac' },
  { v: 9, commit: '7d5a4c0dac0afe453a2ac51d50e83f155d12da4e' },
  { v: 10, commit: 'd0fc756b8d1a2012c0b2ab1dff9f3909b51af2bd' },
  { v: 11, commit: 'c4faf02bfa6ee045277fd9ae4469bd4c5e06f3f5' },
];
const ROOT = path.resolve(__dirname, '..'), WORK = path.join(ROOT, '.work', 'old-saves');
const LOADED = () => __app.screen === 'game' && __app.G.w && __app.loaded();

const oldPage = (o) => {
  try { return execFileSync('git', ['show', o.commit + ':index.html'], { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) {
    throw new Error(`нет сборки версии ${o.v} в истории git (коммит ${o.commit.slice(0, 7)}): если копия неполная — git fetch --unshallow origin`);
  }
};

// что сделать в прежней версии (выполняется в её странице)
const fill = () => {
  const ch = []; let k = 0;
  for (let id = 1; id < BL.length; id++) {
    const b = BL[id];
    // b.item — вагонетка, животные, жители: у них есть номера, но в сетке мира они не бывают (живут в w.ents)
    if (b.item || b.attach || b.hidden || b.shape === 'liquid') continue;
    for (const m of b.orient ? [0, 1, 4, 5] : [0]) { ch.push([2 + (k % 45) * 2, 50 + 3 * Math.floor(k / 2025), 2 + (Math.floor(k / 45) % 45) * 2, id, m]); k++; }
  }
  editCells(ch);
  editCells([[60, 40, 60, BID.stone, 0], [60, 41, 60, BID.sign, 2, 'Привет']]);
  const pet = petNew(G.w, 'cat', 40, topOf(G.w, 40, 40), 40, 1) || petNew(G.w, 'cat', 48, topOf(G.w, 48, 48), 48, 1);
  if (pet) entEdit(pet, true);
  mineAdd('Мой сарай', [[0, 0, 0, BID.stone, 0], [1, 0, 0, BID.stairs_planks_oak, 1], [0, 1, 0, BID.lamp, 0]]);
  favFlip(BID.piano); pickBlock(BID.stairs_marble);
  // поставилось ли всё, что просили: иначе сверка «один в один» ничего не значит
  const lost = ch.filter((c) => getId(G.w, c[0], c[1], c[2]) !== c[3]).map((c) => BL[c[3]].key);
  return { asked: ch.length, kinds: new Set(ch.map((c) => c[3])).size, lost };
};
// снимок состояния (выполняется и в прежней, и в текущей версии)
const snap = () => ({
  id: Array.from(G.w.id), meta: Array.from(G.w.meta), ents: G.w.ents.map((e) => e.k).sort().join(), sign: String(G.w.signs.get(idx(60, 41, 60))), tod: ST.tod,
  mine: mineList().map((m) => m.name + ': ' + m.cells.map((q) => [q[0], q[1], q[2], BL[q[3]].key, q[4]].join(' ')).join(', ')).join('; '),
  fav: favs().map((i) => BL[i].key).join(), rec: store.get('recent', []).map((i) => BL[i] && BL[i].key).join(),
});
const where = (list) => list.map(([i, a, b]) => `${(BL[a] || {}).key || a} → ${(BL[b] || {}).key || b} в ${cellXYZ(i).join(',')}`).join('; ');

async function run(browser, o) {
  const out = [], bad = [], errs = [], ok = (c, t) => { out.push(`  ${c ? '✓' : '✗'} ${t}`); if (!c) bad.push(`версия ${o.v}: ${t}`); };
  let old = oldPage(o);
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u), html = f === path.join(ROOT, 'index.html');
    if (!html && (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile())) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': html ? 'text/html; charset=utf-8' : 'application/octet-stream', 'cache-control': 'no-store' });
    r.end(html && old ? old : fs.readFileSync(f));
  });
  await new Promise((res) => srv.listen(0, '127.0.0.1', res));
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const device = async () => {
    // serviceWorkers: block — иначе прежняя сборка ответила бы из своей офлайн-копии
    const c = await browser.newContext({ viewport: { width: 834, height: 1194 }, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage();
    p.setDefaultTimeout(40000); p.on('pageerror', (e) => errs.push(String(e)));
    await p.addInitScript(() => { window.__noSplash = window.__noTips = window.__fastLoad = true; });
    await p.goto(url); await p.waitForFunction(() => window.__app && __app.screen === 'home');
    return { c, p };
  };
  const ver = (p) => p.evaluate(() => +document.querySelector('meta[name="app-version"]').content);
  const same = async (p, a, what, device0) => {
    const b = await p.evaluate(snap), d = [], m = [];
    for (let i = 0; i < Math.max(a.id.length, b.id.length); i++) { if (a.id[i] !== b.id[i]) d.push([i, a.id[i], b.id[i]]); else if (a.meta[i] !== b.meta[i]) m.push([i, a.id[i], b.id[i]]); }
    ok(!d.length, `${what}: блоки один в один` + (d.length ? ` — отличий ${d.length}: ${await p.evaluate(where, d.slice(0, 12))}` : ` (клеток: ${a.id.length})`));
    ok(!m.length, `${what}: повороты один в один` + (m.length ? ` — отличий ${m.length}: ${await p.evaluate(where, m.slice(0, 12))}` : ''));
    ok(a.ents.includes('cat') && a.ents === b.ents, `${what}: животные и жители на месте (${b.ents}${a.ents === b.ents ? '' : ' вместо ' + a.ents})`);
    ok(a.sign === 'Привет' && b.sign === a.sign, `${what}: текст таблички («${b.sign}»)`);
    ok(Math.abs(a.tod - b.tod) < 0.5, `${what}: час суток (${b.tod.toFixed(2)}, был ${a.tod.toFixed(2)})`);
    if (!device0) return;
    ok(a.mine.startsWith('Мой сарай') && b.mine === a.mine, `«Мои»: ${b.mine || 'пусто'}`);
    ok(a.fav === 'piano' && b.fav === a.fav, `избранное: ${b.fav || 'пусто'}`);
    ok(a.rec.includes('stairs_marble') && b.rec === a.rec, `недавние блоки: ${b.rec || 'пусто'}`);
  };
  try {
    const { c, p } = await device();
    ok(await ver(p) === o.v, `старая сборка — версия ${await ver(p)}`);
    await p.click('[data-act="new"]'); await p.fill('#nwName', 'Старый'); await p.click('[data-act="create"]'); await p.waitForFunction(LOADED);
    const f = await p.evaluate(fill);
    ok(f.asked > 200 && !f.lost.length, `поставлено блоков: ${f.asked}, видов: ${f.kinds}` + (f.lost.length ? ` — не встали: ${f.lost.join(', ')}` : ''));
    await p.waitForTimeout(1900); // автосохранение — через 1,5 с после правки
    const a = await p.evaluate(snap);
    await p.click('[data-act="home"]'); await p.waitForFunction(() => __app.screen === 'home'); await p.waitForTimeout(400);
    await p.click('[data-act="wmenu"]');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#sheet [data-act="export"]')]), file = path.join(WORK, `v${o.v}.json`);
    await dl.saveAs(file);

    old = null; // «вышло обновление»: дальше сервер отдаёт текущую сборку
    await p.reload(); await p.waitForFunction(() => window.__app && __app.screen === 'home');
    const now = await ver(p); ok(now > o.v, `после обновления — версия ${now}`);
    await p.click('[data-act="open"]'); await p.waitForFunction(LOADED); await p.waitForTimeout(500);
    await same(p, a, 'мир из списка', true); await p.screenshot({ path: path.join(WORK, `v${o.v}-list.png`) }); await c.close();

    const q = await device();
    await q.p.setInputFiles('#fileIn', file); await q.p.click('#sheet [data-act="impok"]');
    await q.p.waitForFunction(() => __app.worlds().length === 1); await q.p.waitForTimeout(400);
    if (await q.p.evaluate(() => __app.screen) === 'home') await q.p.click('[data-act="open"]');
    await q.p.waitForFunction(LOADED); await q.p.waitForTimeout(500);
    await same(q.p, a, 'мир из файла', false); await q.p.screenshot({ path: path.join(WORK, `v${o.v}-file.png`) }); await q.c.close();
    ok(!errs.length, 'ошибок на странице нет' + (errs.length ? ': ' + errs.join(' | ') : ''));
  } catch (e) { ok(false, 'проверка оборвалась: ' + String(e.message || e).split('\n')[0] + (errs.length ? ' | ' + errs.join(' | ') : '')); } finally { srv.close(); }
  console.log(`Версия ${o.v} → текущая:\n${out.join('\n')}`);
  return { n: out.length, bad };
}

(async () => {
  const want = process.argv.slice(2).map(Number), list = want.length ? OLD.filter((o) => want.includes(o.v)) : OLD;
  if (!list.length || list.length < want.length) { console.log('Есть версии: ' + OLD.map((o) => o.v).join(', ')); process.exit(1); }
  fs.mkdirSync(WORK, { recursive: true });
  const browser = await chromium.launch(), r = await Promise.all(list.map((o) => run(browser, o)));
  await browser.close();
  const bad = r.flatMap((q) => q.bad), n = r.reduce((s, q) => s + q.n, 0);
  console.log(bad.length ? `Не прошло: ${bad.length} из ${n}\n${bad.map((t) => '  ✗ ' + t).join('\n')}` : `Всё прошло (проверок: ${n})`);
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log(String(e.message || e)); process.exit(1); });
