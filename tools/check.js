// Проверка «Шахты» в настоящем браузере (Chromium, WebGL): заставка; вид на телефонах, iPad и компьютере, светлая и тёмная тема;
// стройка касаниями (поставить, сломать, отменить, взять блок), заготовка по слоям до конца, механизм (рычаг → лампы),
// прогулка (клавиши и джойстик), ночь, сохранение после перезагрузки, файл мира (сохранить и открыть), переименовать и удалить,
// обновление в фоне (скачивается незаметно, включается, когда свернули или открыли заново, на том же экране), работа без интернета;
// версия 4: загрузочные экраны (восемь сцен, не меньше 1,5 с, шаги), окно «Материалы» и свои блоки, стрелки заготовки.
// версия 5: живой мир (сутки, погода, животные, сохранение), область и свои заготовки, мебель, вагонетка, фоторежим, цвета и «Избранное».
// версия 6: семь видов мира, поезд, лодка, жители (день, ночь, наряд, прогулка вместе), запись на пианино и шкатулка, разделы палитры, мир версии 5.
// Запуск: node tools/check.js   (нужен Playwright)      node tools/check.js quick — меньше экранов
//         идёт тремя частями сразу; --part=2/3 — одна часть; --only=Область — только разделы с этим словом (вместе с --part=1/4 — часть экранов)
//         --site=папка — проверить другую сборку (например, прежнюю: новые проверки на ней должны падать)
// Скриншоты — в .work/check/ (посмотреть глазами).
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WORK = path.join(ROOT, '.work', 'check');
const QUICK = process.argv.includes('quick');
const opt1 = (k) => (process.argv.find((a) => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const FROM = opt1('site') ? path.resolve(opt1('site')) : ROOT; // откуда брать страницу и sw.js
const PART = opt1('part').split('/').map(Number), ONLY = opt1('only');
if (PART.length < 2 && !ONLY) {
  fs.rmSync(WORK, { recursive: true, force: true }); fs.mkdirSync(WORK, { recursive: true });
  const N = 3, { spawn } = require('child_process');
  Promise.all(Array.from({ length: N }, (_, i) => new Promise((res) => {
    const c = spawn(process.execPath, [__filename, ...process.argv.slice(2), `--part=${i + 1}/${N}`]); let out = '';
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
    c.on('close', (code) => { console.log(`— часть ${i + 1} из ${N} —\n${out.trim()}\n`); res([code, (out.match(/^  ✗ .*$/gm) || []), (out.match(/^  ✓ /gm) || []).length]); });
  }))).then((r) => {
    const bad = r.flatMap((q) => q[1]), crash = r.some((q) => q[0] && !q[1].length), n = r.reduce((a, q) => a + q[2], 0) + bad.length;
    console.log(bad.length || crash ? `Не прошло: ${bad.length} из ${n}${crash ? ' (и одна часть оборвалась)' : ''}\n${bad.join('\n')}` : `Всё прошло (${n} проверок). Скриншоты — в .work/check/`);
    process.exit(bad.length || crash ? 1 : 0);
  });
  return;
}
fs.mkdirSync(WORK, { recursive: true });
const [PK, PN] = PART.length === 2 ? PART : [1, 1];
// разделы достаются частям по очереди; у «длинных» разделов (all) между частями делятся экраны и заготовки — each(список)
let secN = 0, eachN = 0;
const mine = (i) => i % PN === PK - 1;
const part = (name, all) => { const go = ONLY ? name.toLowerCase().includes(ONLY.toLowerCase()) : all || mine(secN++); if (go) console.log(name + ':'); return go; };
const each = (list) => list.filter(() => (ONLY && PART.length < 2) || mine(eachN++));

const SITE = path.join(ROOT, '.work', 'site-' + PK);
fs.mkdirSync(SITE, { recursive: true });
const SRC = fs.readFileSync(path.join(FROM, 'index.html'), 'utf8');
const SW = fs.readFileSync(path.join(FROM, 'sw.js'), 'utf8');
const SW_FILES = [...((SW.match(/^const FILES = \[([\s\S]*?)\];$/m) || [])[1] || '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
const SITE_FILES = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const SRC_VER = (SRC.match(/name="app-version" content="(\d+)"/) || [])[1];
// выложить на «сайт» сборку с этой меткой: сначала страницу, потом sw.js с той же меткой
const putSw = (build) => fs.writeFileSync(path.join(SITE, 'sw.js'), SW.replace(/^(const BUILD = ')[^']*/m, '$1' + build));
const put = (build, ver) => {
  fs.writeFileSync(path.join(SITE, 'index.html'), SRC.replace(/(name="app-build" content=")[^"]*/, '$1' + build).replace(/(name="app-version" content=")[^"]*/, '$1' + (ver || SRC_VER)));
  putSw(build);
};
for (const f of SITE_FILES) fs.copyFileSync(path.join(ROOT, f), path.join(SITE, f));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(SITE, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(SITE) || !fs.existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(fs.readFileSync(p));
});

let fails = 0;
const ok = (cond, what) => { console.log((cond ? '  ✓ ' : '  ✗ ') + what); if (!cond) fails++; };
const shot = (page, name) => page.screenshot({ path: path.join(WORK, name + '.png') });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = [
  ['iphone15', 393, 852], ['iphone15-land', 852, 393], ['ipadpro11', 834, 1194], ['ipadpro11-land', 1194, 834],
  ['ipadmini', 744, 1133], ['small', 360, 640], ['mac', 1512, 900],
];

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  put('2026-01-01·aaaaaaaa');
  // новая страница: без заставки (кроме раздела о ней), без окна «Управление» при первом входе
  const open = async (w, h, opt = {}) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 1300, colorScheme: 'light', serviceWorkers: 'block' }, opt));
    const page = await ctx.newPage();
    page.errs = []; page.setDefaultTimeout(9000);
    page.on('pageerror', (e) => page.errs.push(String(e)));
    if (!opt.splash) await page.addInitScript(() => { window.__noSplash = true; localStorage.setItem('sht:helped', 'true'); });
    if (!opt.slowLoad) await page.addInitScript(() => { window.__fastLoad = true; });
    if (!opt.live) await page.addInitScript(() => { window.__calm = true; }); // без животных, погоды и хода времени
    if (!opt.tips) await page.addInitScript(() => { window.__noTips = true; });
    await page.goto(url + (opt.q || ''));
    await page.waitForTimeout(250);
    return { ctx, page };
  };
  // джойстик пальцем: касание середины основания, сдвиг на (dx, dy), держать ms
  const padDrag = (page, k, dx, dy, ms) => page.evaluate(async ([k, dx, dy, ms]) => {
    const el = document.getElementById('joy' + k), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const ev = (t, X, Y) => el.dispatchEvent(new PointerEvent(t, { pointerId: 9, pointerType: 'touch', clientX: X, clientY: Y, bubbles: true, isPrimary: true }));
    ev('pointerdown', x, y); await new Promise((r) => setTimeout(r, 40));
    ev('pointermove', x + dx, y + dy);
    await new Promise((r) => setTimeout(r, ms));
    ev('pointerup', x + dx, y + dy);
  }, [k, dx, dy, ms]);
  const newWorld = async (page, type, name) => {
    await page.click('[data-act="new"]');
    if (name) await page.fill('#nwName', name);
    if (type && type !== 'island') await page.click(`[data-act="ntype"][data-t="${type}"]`);
    await page.click('[data-act="create"]');
    await page.waitForFunction(() => __app.screen === 'game' && __app.G.w && __app.loaded(), null, { timeout: 20000 });
    await page.waitForTimeout(300);
  };
  // справочник: карточка → окно постройки → «Построить»
  // карточки добавляются понемногу, картинки рисуются следом
  const bookFull = (page) => page.waitForFunction(() => typeof bookRest === 'undefined' || (!bookRest.length && !bookQ.length), null, { timeout: 9000, polling: 100 });
  const pickBp = async (page, id) => { await page.waitForSelector(`#sheet .bpc[data-id="${id}"]`, { state: 'attached' }); await page.click(`#sheet .bpc[data-id="${id}"]`); await page.waitForTimeout(250); await page.click('#sheet [data-act="bp"]'); };
  // экранная точка середины верхней грани ячейки (по последнему кадру)
  const proj = (page, x, y, z) => page.evaluate(([x, y, z]) => {
    const m = __app.R.mvp, cv = __app.R.cv;
    const v = [x, y, z, 1], o = [0, 0, 0, 0];
    for (let r = 0; r < 4; r++) o[r] = m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3];
    return [(o[0] / o[3] * 0.5 + 0.5) * cv.clientWidth, (1 - (o[1] / o[3] * 0.5 + 0.5)) * cv.clientHeight];
  }, [x, y, z]);
  const count = (page, key) => page.evaluate((k) => { const w = __app.G.w, id = __app.BID[k]; let n = 0; for (let i = 0; i < w.id.length; i++) if (w.id[i] === id) n++; return n; }, key);

  // ---------- заставка ----------
  if (part('Заставка', true)) {
  for (const sc of each([1, 2, 3])) {
    for (const [name, w, h] of (QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[3]])) {
      const { ctx, page } = await open(w, h, { splash: true, q: '?scene=' + sc, reducedMotion: 'reduce' });
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const cv = document.getElementById('spCv'), g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data;
        let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 0) n++;
        const t = document.querySelector('.sp-title').getBoundingClientRect();
        return { drawn: n, scene: document.getElementById('splash').dataset.scene, tw: t.width, tr: t.right, vw: innerWidth, tb: t.bottom, vh: innerHeight };
      });
      ok(r.drawn > 500 && r.scene === String(sc), `сцена ${sc}, ${name}: остров нарисован`);
      ok(r.tr <= r.vw && r.tb <= r.vh, `сцена ${sc}, ${name}: название целиком на экране`);
      await shot(page, `splash-${sc}-${name}`);
      await ctx.close();
    }
  }
  if (each([1]).length) {
    const { ctx, page } = await open(393, 852, { splash: true });
    await page.waitForFunction(() => document.querySelector('#splash.tap'), null, { timeout: 3000 }).catch(() => {});
    ok(await page.evaluate(() => !!document.querySelector('#splash.tap') && performance.now() < 4000), 'всё загружено — сразу «Коснитесь, чтобы начать»');
    await page.waitForTimeout(1200);
    await shot(page, 'splash-tap');
    await page.mouse.click(200, 400);
    await page.waitForTimeout(900);
    ok(!(await page.isVisible('#splash')) && await page.evaluate(() => performance.now() < 8000 && __app.screen === 'home' && !UI.sheet), 'касание пропускает заставку и ничего под ней не нажимает');
    await ctx.close();
    // значок ещё не скачался — касание ничего не делает
    const c2 = await browser.newContext({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' }), p2 = await c2.newPage(); let go; const held = new Promise((r) => { go = r; });
    await p2.route('**/icon-192.png', async (r) => { await held; await r.continue().catch(() => {}); }); await p2.goto(url, { waitUntil: 'commit' }); await p2.waitForSelector('#splash'); await p2.waitForTimeout(1500);
    await p2.mouse.click(200, 400); await p2.waitForTimeout(900); ok(await p2.isVisible('#splash') && !(await p2.evaluate(() => !!document.querySelector('#splash.tap'))), 'загрузка не закончена — заставку касанием не пропустить');
    go(); await p2.waitForSelector('#splash.tap', { timeout: 4000 }).catch(() => {}); await p2.mouse.click(200, 400); await p2.waitForTimeout(900); ok(!(await p2.isVisible('#splash')), 'догрузилось — касание пропускает'); await c2.close();
  }
  if (each([1]).length) {
    const { ctx, page } = await open(393, 852, { splash: true });
    const t0 = Date.now();
    await page.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 16000 }).catch(() => {});
    const dt = (Date.now() - t0) / 1000;
    ok(dt > 8.5 && dt < 12.5, `без касания уходит сама примерно через 10 с (${dt.toFixed(1)} с)`);
    ok(page.errs.length === 0, 'заставка без ошибок ' + page.errs.join('; '));
    await ctx.close();
  }

  // ---------- вид ----------
  }
  if (part('Вид', true)) {
  for (const [name, w, h] of each(QUICK ? [SIZES[0], SIZES[3]] : SIZES)) {
    for (const scheme of (QUICK || !['iphone15', 'ipadpro11-land'].includes(name) ? ['light'] : ['light', 'dark'])) {
      const { ctx, page } = await open(w, h, { colorScheme: scheme });
      const tag = name + (scheme === 'dark' ? '-dark' : '');
      await newWorld(page, name === 'mac' ? 'flat' : 'island');
      await page.click('[data-act="home"]');
      await page.waitForTimeout(400);
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag}: список миров без прокрутки вбок`);
      await shot(page, 'home-' + tag);
      await page.click('[data-act="open"]');
      await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 });
      await page.waitForTimeout(400);
      await shot(page, 'game-' + tag);
      const hud = await page.evaluate(() => {
        const hb = document.getElementById('hotbar').getBoundingClientRect(), cut = (b) => { if (!b.closest('#hotbar')) return false; const r = b.getBoundingClientRect(); return r.right > hb.right || r.left < hb.left; }; // ячейки, до которых листать
        const vis = [...document.querySelectorAll('#game button')].filter((b) => b.offsetParent && getComputedStyle(b).visibility !== 'hidden' && !cut(b));
        const out = [], small = [];
        const rs = vis.map((b) => [b, b.getBoundingClientRect()]);
        for (const [b, r] of rs) {
          if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) out.push(b.getAttribute('aria-label') || b.dataset.act || b.textContent);
          if (Math.min(r.width, r.height) < 40) small.push(b.getAttribute('aria-label') || b.dataset.act);
        }
        let over = 0;
        for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
          const a = rs[i][1], b = rs[j][1];
          if (rs[i][0].contains(rs[j][0]) || rs[j][0].contains(rs[i][0])) continue;
          if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) over++;
        }
        return { out, small, over, slots: document.querySelectorAll('.slot').length };
      });
      ok(!hud.out.length, `${tag}: все кнопки на экране ${hud.out.join(', ')}`);
      ok(!hud.small.length, `${tag}: кнопки не меньше 40 px ${hud.small.join(', ')}`);
      ok(hud.over === 0, `${tag}: кнопки не наезжают друг на друга (${hud.over})`);
      ok(hud.slots === 9, `${tag}: внизу ${hud.slots} ячеек с блоками`);
      if (!QUICK || name === 'iphone15') {
        await page.click('[data-act="palette"]');
        await page.waitForTimeout(250);
        await shot(page, 'palette-' + tag);
        ok(await page.evaluate(() => { const s = document.getElementById('sheet').getBoundingClientRect(); return s.top >= 0 && s.bottom <= innerHeight + 1 && s.right <= innerWidth + 1; }), `${tag}: палитра помещается`);
        await page.click('#sheet [data-act="close"]');
        await page.click('[data-act="book"]');
        await page.waitForTimeout(400);
        await shot(page, 'book-' + tag);
        await page.click('#sheet [data-act="close"]');
        await page.click('[data-act="menu"]');
        await page.waitForTimeout(250);
        await shot(page, 'menu-' + tag);
        await page.click('#sheet [data-act="close"]');
        await page.click('[data-act="view"][data-v="walk"]');
        await page.waitForTimeout(600);
        await shot(page, 'walk-' + tag);
      }
      ok(page.errs.length === 0, `${tag}: без ошибок JS ${page.errs.join('; ')}`);
      await ctx.close();
    }
  }

  // ---------- стройка касаниями ----------
  }
  if (part('Стройка')) {
  {
    const { ctx, page } = await open(393, 852);
    await newWorld(page, 'flat', 'Проверка');
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 24; C.pitch = 0.75; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(300);
    const n0 = await count(page, 'planks_oak');
    let [sx, sy] = await proj(page, 48.5, 20, 48.5);
    await page.touchscreen.tap(sx, sy);
    await page.waitForTimeout(450);
    ok(await count(page, 'planks_oak') === n0 + 1, 'касание ставит блок');
    [sx, sy] = await proj(page, 48.5, 21, 48.5);
    await page.touchscreen.tap(sx, sy);
    await page.waitForTimeout(450);
    ok(await count(page, 'planks_oak') === n0 + 2, 'касание верха блока ставит следующий сверху');
    await page.click('#bTool');
    [sx, sy] = await proj(page, 48.5, 22, 48.5);
    await page.touchscreen.tap(sx, sy);
    await page.waitForTimeout(200);
    ok(await count(page, 'planks_oak') === n0 + 1, '«Ломать»: касание убирает блок');
    await page.click('[data-act="undo"]');
    await page.waitForTimeout(200);
    ok(await count(page, 'planks_oak') === n0 + 2, '«Отменить» возвращает блок');
    await page.click('[data-act="redo"]');
    ok(await count(page, 'planks_oak') === n0 + 1, '«Повторить» снова убирает');
    await page.click('#bTool');
    // выбрать блок в палитре: второе касание ячейки открывает палитру
    await page.click('.slot.on');
    await page.waitForTimeout(200);
    ok(await page.isVisible('#sheet .pal'), 'второе касание ячейки открывает все блоки');
    await page.click('#sheet [data-act="fam"][data-f="wool"]');
    await page.waitForTimeout(200);
    ok(await page.evaluate(() => document.querySelectorAll('#sheet .famp .pb').length) === 16, 'шерсть — одной плиткой, внутри 16 цветов');
    await page.click(`#sheet [data-act="pick"][data-id="${await page.evaluate(() => __app.BID.wool_red)}"]`);
    ok(await page.evaluate(() => __app.ST.hotbar[__app.ST.slot] === __app.BID.wool_red), 'выбранный блок встал в ячейку');
    [sx, sy] = await proj(page, 50.5, 20, 48.5);
    await page.touchscreen.tap(sx, sy);
    await page.waitForTimeout(200);
    ok(await count(page, 'wool_red') === 1, 'поставлена красная шерсть');
    await shot(page, 'build-tap');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }
  {
    // мышь: правая кнопка — наоборот, долгое нажатие — взять блок
    const { ctx, page } = await open(1512, 900, { hasTouch: false });
    await newWorld(page, 'flat');
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 24; C.pitch = 0.75; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(300);
    let [sx, sy] = await proj(page, 48.5, 20, 48.5);
    await page.mouse.click(sx, sy);
    await page.waitForTimeout(400);
    ok(await count(page, 'planks_oak') === 1, 'клик ставит блок');
    [sx, sy] = await proj(page, 48.5, 21, 48.5);
    await page.mouse.click(sx, sy, { button: 'right' });
    await page.waitForTimeout(150);
    ok(await count(page, 'planks_oak') === 0, 'правый клик ломает');
    await page.keyboard.press('Digit3');
    ok(await page.evaluate(() => __app.ST.slot === 2), 'клавиша 3 выбирает третью ячейку');
    [sx, sy] = await proj(page, 46.5, 20, 46.5);
    await page.mouse.move(sx, sy); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
    await page.waitForTimeout(150);
    ok(await page.evaluate(() => __app.ST.hotbar[__app.ST.slot] === __app.BID.grass), 'долгое нажатие на траву — трава в руке');
    // вращение мышью
    const y0 = await page.evaluate(() => __app.CAM.yaw);
    await page.mouse.move(700, 450); await page.mouse.down(); await page.mouse.move(800, 460, { steps: 5 }); await page.mouse.up();
    ok(await page.evaluate((y) => Math.abs(__app.CAM.yaw - y) > 0.3, y0), 'перетаскивание вращает макет');
    ok(await count(page, 'grass') > 0 && page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }


  // ---------- удобство: превью под пальцем, двойное касание, вид сверху, ↻, поиск, подсказки ----------
  }
  if (part('Управление')) {
  {
    const { ctx, page } = await open(393, 852);
    await newWorld(page, 'flat');
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 24; C.pitch = 0.75; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(300);
    const touch = (t, x, y) => page.evaluate(([t, x, y]) => document.getElementById('cv').dispatchEvent(new PointerEvent(t, { pointerId: 3, pointerType: 'touch', clientX: x, clientY: y, button: 0, bubbles: true, isPrimary: true })), [t, x, y]);
    let [sx, sy] = await proj(page, 48.5, 20, 48.5);
    const n0 = await count(page, 'planks_oak');
    await touch('pointerdown', sx, sy);
    await page.waitForTimeout(150);
    const pv = await page.evaluate(() => ({ n: __app.R.prevN, kind: __app.R.prev && __app.R.prev.kind }));
    ok(pv.n > 0 && pv.kind === 'ok', 'палец на экране — видно, что встанет (' + pv.kind + ')');
    ok(await count(page, 'planks_oak') === n0, 'пока палец на экране — ничего не поставлено');
    await touch('pointermove', sx + 40, sy);
    await page.waitForTimeout(80);
    ok(await page.evaluate(() => !__app.R.prev), 'увели палец — превью пропало'); // снимка экрана до этого места нет: он дольше 0,34 с, и касание стало бы прицелом
    await touch('pointerup', sx + 40, sy);
    await page.waitForTimeout(400);
    ok(await count(page, 'planks_oak') === n0, 'увели палец — ничего не поставлено');
    await touch('pointerdown', sx, sy); await page.waitForTimeout(100); await touch('pointerup', sx, sy);
    await page.waitForTimeout(450);
    ok(await count(page, 'planks_oak') === n0 + 1, 'отпустили на месте — поставлено');
    // быстрые касания соседних мест — две постройки, а не двойное касание
    {
      await page.evaluate(() => { __app.CAM.dist = 40; __app.need(); });
      await page.waitForTimeout(200);
      const a = await proj(page, 40.5, 20, 52.5), b = await proj(page, 41.5, 20, 52.5);
      const k0 = await count(page, 'planks_oak');
      await touch('pointerdown', a[0], a[1]); await touch('pointerup', a[0], a[1]);
      await page.waitForTimeout(100);
      await touch('pointerdown', b[0], b[1]); await touch('pointerup', b[0], b[1]);
      await page.waitForTimeout(450);
      ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 28 && await count(page, 'planks_oak') === k0 + 2, 'быстро по соседним клеткам — два блока (' + Math.round(Math.hypot(a[0] - b[0], a[1] - b[1])) + ' px)');
      await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 24; __app.need(); });
      await page.waitForTimeout(200);
    }
    const n1 = await count(page, 'planks_oak');
    // двойное касание: блок не ставится, камера едет к месту
    [sx, sy] = await proj(page, 44.5, 20, 44.5);
    const t0 = await page.evaluate(() => __app.CAM.t.slice());
    await touch('pointerdown', sx, sy); await touch('pointerup', sx, sy);
    await page.waitForTimeout(120);
    await touch('pointerdown', sx, sy); await touch('pointerup', sx, sy);
    await page.waitForTimeout(800);
    ok(await count(page, 'planks_oak') === n1, 'двойное касание не ставит блок');
    const t1 = await page.evaluate(() => __app.CAM.t.slice());
    ok(Math.hypot(t1[0] - 44.5, t1[2] - 44.5) < Math.hypot(t0[0] - 44.5, t0[2] - 44.5) - 2, 'двойное касание — камера подъехала к месту');
        // вид сверху
    await page.click('#bTop');
    await page.waitForTimeout(900);
    ok(await page.evaluate(() => __app.CAM.pitch > 1.38), 'кнопка «вид сверху»');
    await shot(page, 'top-view');
    await page.click('#bTop');
    await page.waitForTimeout(900);
    ok(await page.evaluate(() => __app.CAM.pitch < 1.3), 'второе нажатие — обратно');
    // поиск в палитре, ступеньки и ↻
    ok(!(await page.isVisible('#bRot')), 'у доски кнопки ↻ нет');
    await page.click('[data-act="palette"]');
    await page.waitForTimeout(200);
    await page.fill('#palQ', 'ступ');
    await page.waitForTimeout(150);
    const found = await page.evaluate(() => [...document.querySelectorAll('#sheet [data-act="pick"]')].filter((b) => b.offsetParent).map((b) => +b.dataset.id));
    const fnames = await page.evaluate((ids) => ids.map((id) => __app.BL[id].name), found);
    ok(found.length >= 10 && fnames.every((n) => /ступ/i.test(n)), 'поиск «ступ» — только ступеньки (' + found.length + ')');
    await shot(page, 'palette-search');
    await page.fill('#palQ', 'береза');
    await page.waitForTimeout(150);
    const found2 = await page.evaluate(() => [...document.querySelectorAll('#sheet [data-act="pick"]')].filter((b) => b.offsetParent).map((b) => __app.BL[+b.dataset.id].name));
    ok(found2.length >= 3 && found2.every((n) => /берёз/i.test(n)), '«береза» без ё находит «Берёзу» (' + found2.length + ')');
    await page.fill('#palQ', 'zzzz');
    await page.waitForTimeout(150);
    ok(await page.evaluate(() => { const n = document.querySelector('#sheet .pnone'); return n && n.offsetParent !== null; }), 'ничего не нашлось — так и написано');
    await page.fill('#palQ', 'ступ');
    await page.waitForTimeout(150);
    await page.click(`#sheet [data-act="pick"][data-id="${found[0]}"]`);
    await page.waitForTimeout(200);
    ok(await page.isVisible('#bRot'), 'у ступенек есть кнопка ↻');
    await page.click('#bRot');
    ok(await page.evaluate(() => __app.ST.rot === 1), '↻ поворачивает на 90°');
    await page.evaluate(() => { const C = __app.CAM; C.t = [50, 20, 48]; C.dist = 16; C.pitch = 0.75; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(200);
    [sx, sy] = await proj(page, 52.5, 20, 48.5);
    await page.touchscreen.tap(sx, sy);
    await page.waitForTimeout(450);
    await shot(page, 'stairs-placed');
    ok(await page.evaluate((id) => { const w = __app.G.w; let n = 0; for (let i = 0; i < w.id.length; i++) if (w.id[i] === id) n++; return n; }, found[0]) === 1, 'ступеньки поставлены');
    await page.click('[data-act="palette"]');
    await page.waitForTimeout(200);
    ok(await page.evaluate((id) => { const g = document.querySelector('#sheet .pgrp'); return g && /Недавние/.test(g.textContent) && !!g.querySelector('[data-id="' + id + '"]'); }, found[0]), 'в палитре — «Недавние»');
    await page.click('#sheet [data-act="close"]');
    ok(await page.evaluate((id) => __app.ST.hotbar.includes(id) && __app.ST.hotbar.length <= 9, found[0]), 'выбранный блок — в нижней панели');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }
  {
    // подсказки при первом входе: по одной, крестик закрывает, второй раз та же не показывается
    const { ctx, page } = await open(393, 852, { tips: true });
    await newWorld(page, 'flat');
    await page.waitForTimeout(300);
    await page.waitForTimeout(500);
    ok(await page.isVisible('#tipb') && (await page.innerText('#tipt')).length > 20, 'первый вход — подсказка');
    ok(await page.evaluate(() => { const e = document.getElementById('tipt'), r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size; }) <= 2, 'первая подсказка — не больше двух строк');
    await shot(page, 'tip-start');
    const tb = await page.evaluate(() => { const a = document.getElementById('tipb').getBoundingClientRect(); const bs = [...document.querySelectorAll('#game button')].filter((b) => b.offsetParent && !document.getElementById('tipb').contains(b)).map((b) => b.getBoundingClientRect()); return bs.filter((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1).length; });
    ok(tb === 0, 'подсказка не закрывает кнопки (' + tb + ')');
    await page.click('#tipb [data-act="tipx"]');
    ok(!(await page.isVisible('#tipb')), 'крестик закрывает подсказку');
    await page.click('[data-act="home"]');
    await page.waitForTimeout(300);
    await page.click('[data-act="open"]');
    await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 });
    await page.waitForTimeout(300);
    ok(!(await page.isVisible('#tipb')), 'та же подсказка второй раз не показывается');
    await page.click('[data-act="menu"]');
    await page.waitForTimeout(200);
    ok(await page.evaluate(() => /Как играть/.test(document.getElementById('sheet').innerText)), 'в меню — «Как играть»');
    await page.click('#sheet [data-act="help"]').catch(() => {});
    await page.waitForTimeout(250);
    await shot(page, 'help');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }
  for (const [name, w, h] of (QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[5]])) {
    // стройка заготовки в прогулке: кнопки полёта и прыжка видны и не под панелью
    const { ctx, page } = await open(w, h);
    await newWorld(page, 'flat');
    await page.click('[data-act="book"]');
    await page.waitForTimeout(300);
    await pickBp(page, 'house');
    await page.waitForTimeout(200);
    await page.click('[data-act="view"][data-v="walk"]');
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const pad = [...document.querySelectorAll('#walkpad button')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect());
      const bp = document.getElementById('bppanel').getBoundingClientRect();
      return { n: pad.length, over: pad.filter((a) => a.left < bp.right - 1 && bp.left < a.right - 1 && a.top < bp.bottom - 1 && bp.top < a.bottom - 1).length, out: pad.filter((a) => a.top < 0 || a.bottom > innerHeight + 0.5).length };
    });
    ok(r.n >= 2 && r.over === 0 && r.out === 0, `${name}: при стройке заготовки в прогулке кнопки полёта и прыжка видны (${r.n}, под панелью ${r.over})`);
    await shot(page, 'walk-bp-' + name);
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  // ---------- заготовка и механизм ----------
  }
  if (part('Заготовки', true)) {
  for (const [bp, W0, H0] of each(QUICK ? [['lamps', 393, 852], ['house', 1194, 834], ['set_bench', 834, 1194]] : [['lamps', 393, 852], ['house', 1194, 834], ['twostory', 1512, 900], ['garden', 1194, 834], ['teahouse', 834, 1194], ['set_bench', 834, 1194], ['set_kitchen', 393, 852], ['mushroom', 1194, 834]])) {
    const { ctx, page } = await open(W0, H0, { hasTouch: false });
    await newWorld(page, 'flat');
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 34; C.pitch = 0.9; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(300);
    await page.click('[data-act="book"]');
    await page.waitForTimeout(300);
    await pickBp(page, bp);
    await page.waitForTimeout(300);
    ok(await page.isVisible('#bppanel'), `${bp}: появилась подсказка-призрак и панель`);
    const [gx, gy] = await proj(page, 47.5, 20, 47.5);
    await page.mouse.click(gx, gy);
    await page.waitForTimeout(200);
    await shot(page, 'bp-' + bp + '-place');
    await page.click('[data-act="bpgo"]');
    await page.waitForTimeout(200);
    const total = await page.evaluate(() => __app.bpLeft());
    // касаемся призрачных ячеек текущего слоя, пока не построим всё
    let guard = 0;
    while (guard++ < 3000) {
      const t = await page.evaluate(() => {
        const G = __app.G; if (!G.bp || !G.ghost.size) return null;
        const m = __app.R.mvp, cv = __app.R.cv, cam = __app.camNow();
        for (const [i, g] of G.ghost) {
          if (!g[2]) continue;
          const x = i % 96, y = Math.floor(i / (96 * 96)), z = Math.floor(i / 96) % 96;
          for (const [px, py, pz] of [[x + 0.5, y + 0.95, z + 0.5], [x + 0.95, y + 0.5, z + 0.5], [x + 0.5, y + 0.5, z + 0.95], [x + 0.05, y + 0.5, z + 0.5], [x + 0.5, y + 0.5, z + 0.05]]) {
            const o = [0, 1, 2, 3].map((r) => m[r] * px + m[4 + r] * py + m[8 + r] * pz + m[12 + r]);
            const sx = (o[0] / o[3] * 0.5 + 0.5) * cv.clientWidth, sy = (1 - (o[1] / o[3] * 0.5 + 0.5)) * cv.clientHeight;
            if (sx < 5 || sy < 70 || sx > cv.clientWidth - 5 || sy > cv.clientHeight - 170) continue;
            const h = __app.hitAt(sx, sy, false);
            const gh = raycastGhost(cam.pos, h.d, h.reach, h.hit ? h.hit.t : undefined);
            if (gh && gh.x === x && gh.y === y && gh.z === z) return [sx, sy];
          }
        }
        return 'none';
      });
      if (!t) break;
      if (t === 'none') { // не видно ни одной — повернуть камеру
        await page.evaluate(() => { __app.CAM.yaw += 0.7; __app.CAM.pitch = Math.min(1.3, __app.CAM.pitch + 0.1); __app.need(); });
        await page.waitForTimeout(120);
        continue;
      }
      await page.mouse.click(t[0], t[1]);
      await page.waitForTimeout(30);
      if (guard === 40) await shot(page, 'bp-' + bp + '-building');
    }
    const left = await page.evaluate(() => __app.bpLeft());
    ok(left === 0, `${bp}: построено касаниями по подсказке (${total} блоков, осталось ${left})`);
    ok(await page.evaluate(() => /построено/i.test(document.getElementById('bppanel').textContent)), `${bp}: панель пишет «построено»`);
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 22, 48]; C.dist = 30; C.pitch = 0.6; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(300);
    await shot(page, 'bp-' + bp + '-done');
    if (bp === 'lamps') {
      // рычаг включает лампы
      const lv = await page.evaluate(() => { const w = __app.G.w; for (const i of w.mech) if (w.id[i] === __app.BID.lever) return [i % 96, Math.floor(i / (96 * 96)), Math.floor(i / 96) % 96]; return null; });
      const on0 = await page.evaluate(() => { const w = __app.G.w; let n = 0; for (const i of w.mech) if (w.id[i] === __app.BID.lamp && w.meta[i] & 8) n++; return n; });
      await page.evaluate(() => { __app.CAM.dist = 14; __app.need(); });
      await page.evaluate(([x, y, z]) => { __app.CAM.t = [x + 0.5, y + 0.5, z + 0.5]; __app.need(); }, lv);
      await page.waitForTimeout(200);
      const [lx, ly] = await proj(page, lv[0] + 0.5, lv[1] + 0.3, lv[2] + 0.5);
      await page.mouse.click(lx, ly);
      await page.waitForTimeout(200);
      const on1 = await page.evaluate(() => { const w = __app.G.w; let n = 0; for (const i of w.mech) if (w.id[i] === __app.BID.lamp && w.meta[i] & 8) n++; return n; });
      ok(on0 === 0 && on1 >= 2, `рычаг включил лампы (${on0} → ${on1})`);
      await page.evaluate(() => { __app.ST.night = true; __app.CAM.dist = 26; __app.need(); });
      await page.waitForTimeout(1500);
      await shot(page, 'night-lamps');
    }
    ok(page.errs.length === 0, `${bp}: без ошибок JS ${page.errs.join('; ')}`);
    await ctx.close();
  }

  // ---------- прогулка ----------
  }
  if (part('Прогулка')) {
  {
    const { ctx, page } = await open(1512, 900, { hasTouch: false });
    await newWorld(page, 'island');
    await page.click('[data-act="view"][data-v="walk"]');
    await page.waitForTimeout(800);
    const p0 = await page.evaluate(() => ({ x: __app.CAM.p.x, z: __app.CAM.p.z, g: __app.CAM.p.onGround }));
    ok(p0.g, 'в прогулке стоим на земле');
    // остров случайный: повернуться туда, где перед нами четыре свободные клетки, а не ствол дерева
    await page.evaluate(() => { const p = CAM.p; for (let k = 0; k < 16; k++) { const y = CAM.wyaw + k * Math.PI / 8, d = [-Math.sin(y), 0, -Math.cos(y)]; if ([0.5, 1.5].every((h) => !raycast(G.w, [p.x, p.y + h, p.z], d, 4, true))) { CAM.wyaw = y; break; } } });
    await page.keyboard.down('KeyW'); await page.waitForTimeout(900); await page.keyboard.up('KeyW');
    const p1 = await page.evaluate(() => ({ x: __app.CAM.p.x, z: __app.CAM.p.z }));
    ok(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 1.2, 'W — идём вперёд');
    await page.keyboard.press('KeyF');
    await page.keyboard.down('Space'); await page.waitForTimeout(600); await page.keyboard.up('Space');
    ok(await page.evaluate(() => __app.CAM.p.fly && __app.CAM.p.vy >= 0), 'F — полёт, пробел — вверх');
    await shot(page, 'walk-fly-mac');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }
  {
    const { ctx, page } = await open(852, 393);
    await newWorld(page, 'flat');
    await page.click('[data-act="view"][data-v="walk"]');
    await page.waitForTimeout(500);
    ok(await page.isVisible('#walkpad'), 'на сенсорном экране есть кнопки прыжка и полёта');
    const p0 = await page.evaluate(() => [__app.CAM.p.x, __app.CAM.p.z]);
    // левый джойстик: палец на ручку и вверх — идём вперёд
    await padDrag(page, 'L', 0, -30, 900);
    const p1 = await page.evaluate(() => [__app.CAM.p.x, __app.CAM.p.z]);
    ok(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 1.2, 'джойстик двигает');
    const y0 = await page.evaluate(() => __app.CAM.wyaw);
    await padDrag(page, 'R', 30, 0, 500);
    ok(await page.evaluate((y0) => __app.CAM.wyaw < y0 - 0.3, y0), 'правый джойстик в прогулке поворачивает взгляд');
    await shot(page, 'walk-touch-iphone-land');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  // ---------- версия 3: джойстики, справочник, подсветка, большой мир ----------
  }
  if (part('Джойстики и справочник')) {
  {
    const { ctx, page } = await open(393, 852);
    await newWorld(page, 'flat');
    ok(await page.isVisible('#joyL') && await page.isVisible('#joyR'), 'в макете на телефоне видны два джойстика');
    const t0 = await page.evaluate(() => __app.CAM.t.slice());
    await padDrag(page, 'L', 30, 0, 600);
    const t1 = await page.evaluate(() => __app.CAM.t.slice());
    ok(Math.hypot(t1[0] - t0[0], t1[2] - t0[2]) > 2, 'левый джойстик в макете сдвигает мир');
    const y0 = await page.evaluate(() => [__app.CAM.yaw, __app.CAM.pitch]);
    await padDrag(page, 'R', 30, 25, 600);
    const y1 = await page.evaluate(() => [__app.CAM.yaw, __app.CAM.pitch]);
    ok(y1[0] < y0[0] - 0.3 && y1[1] > y0[1] + 0.05, 'правый джойстик в макете вращает и наклоняет');
    // джойстики не наезжают на нижнюю панель и кнопки
    const lay = await page.evaluate(() => {
      const r = (q) => document.querySelector(q).getBoundingClientRect();
      const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const L = r('#joyL'), R = r('#joyR'), hot = r('.g-bot .hotbar'), tool = r('#bTool');
      return { ok: !over(L, hot) && !over(R, hot) && !over(L, tool) && !over(L, R) && L.left >= 0 && R.right <= innerWidth };
    });
    ok(lay.ok, 'джойстики не наезжают на нижнюю панель');
    await shot(page, 'pads-orbit-iphone');
    // заготовка на телефоне стоя: панель над джойстиками; в прогулке и кнопки прыжка не под панелью
    await page.click('[data-act="book"]');
    await page.waitForTimeout(300);
    await bookFull(page); const nAll = await page.evaluate(() => [...document.querySelectorAll('#sheet .bpc')].filter((b) => !b.hidden).length);
    ok(nAll >= 80, 'в справочнике больше 80 заготовок (' + nAll + ')');
    await page.click('#sheet [data-act="bsec"][data-s="sets"]');
    const nSets = await page.evaluate(() => { const v = [...document.querySelectorAll('#sheet .bpc')].filter((b) => !b.hidden); return [v.length, v.every((b) => b.dataset.sec === 'sets')]; });
    ok(nSets[0] >= 15 && nSets[1], 'раздел «Наборы» показывает только наборы (' + nSets[0] + ')');
    await shot(page, 'book-sets-iphone');
    await page.click('#sheet [data-act="bsec"][data-s="all"]');
    await page.fill('#bpQ', 'мост');
    await page.waitForTimeout(100);
    const found = await page.evaluate(() => [...document.querySelectorAll('#sheet .bpc')].filter((b) => !b.hidden).map((b) => b.dataset.id));
    ok(found.includes('bridge') && found.includes('moonbridge') && found.length < 25, 'поиск «мост» находит мосты (' + found.length + ')');
    const top = await page.evaluate(() => [...document.querySelectorAll('#sheet .bpc')].filter((b) => !b.hidden).sort((a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.top - q.top || p.left - q.left; }).map((b) => /мост/i.test(BP[b.dataset.id].name)));
    ok(top[0] && top.lastIndexOf(true) < top.indexOf(false), 'мосты по названию — первыми (' + top.map((x) => +x).join('') + ')');
    await page.fill('#bpQ', 'ёлка-нет-такого');
    ok(await page.isVisible('#sheet .pnone'), 'ничего не нашлось — так и пишет');
    await page.fill('#bpQ', '');
    await page.click('#sheet [data-act="ghost"][data-v="outline"]');
    ok(await page.evaluate(() => __app.R.ghostStyle === 'outline' && localStorage.getItem('sht:ghost') === '"outline"' && document.querySelectorAll('#sheet [data-act="ghost"]').length === 2), 'подсветка (по материалам или контур) выбирается в справочнике и запоминается');
    await pickBp(page, 'cottage');
    await page.waitForTimeout(300);
    const [gx, gy] = await proj(page, 47.5, 20, 47.5);
    await page.touchscreen.tap(gx, gy);
    await page.waitForTimeout(250);
    await page.click('[data-act="bpgo"]');
    await page.waitForTimeout(300);
    const pl = await page.evaluate(() => {
      const r = (q) => document.querySelector(q).getBoundingClientRect();
      const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const bp = r('#bppanel');
      return !over(bp, r('#joyL')) && !over(bp, r('#joyR')) && bp.top > 60;
    });
    ok(pl, 'панель заготовки не закрывает джойстики');
    await shot(page, 'bp-ghost-iphone');
    for (const k of ['mat', 'outline']) {
      if (!(await page.isVisible('[data-act="bphl"]'))) await page.click('[data-act="bpmore"]'); // на телефоне — под «⋯»
      await page.click('[data-act="bphl"]');
      await page.waitForTimeout(250);
      ok(await page.evaluate((k) => __app.R.ghostStyle === k, k), 'кнопка подсветки на панели переключает: ' + k);
      await shot(page, 'bp-' + k + '-iphone');
    }
    await page.click('[data-act="view"][data-v="walk"]');
    await page.waitForTimeout(500);
    const wl = await page.evaluate(() => {
      const r = (q) => document.querySelector(q).getBoundingClientRect();
      const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const bs = [...document.querySelectorAll('#walkpad button')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect());
      const blk = [r('#bppanel'), r('#joyL'), r('#joyR'), r('.g-bot .hotbar')];
      return bs.length >= 2 && bs.every((b) => blk.every((x) => !over(b, x)) && b.top > 0);
    });
    ok(wl, 'в прогулке при заготовке кнопки прыжка не под панелью и не на джойстиках');
    await shot(page, 'bp-walk-pads-iphone');
    await page.click('[data-act="view"][data-v="orbit"]');
    await page.click('[data-act="menu"]');
    await page.click('#sheet [data-act="controls"]');
    await page.click('#sheet [data-act="joyorb"]');
    await page.click('#sheet [data-act="close"]').catch(() => page.click('#veil'));
    await page.waitForTimeout(300);
    ok(!(await page.isVisible('#joyL')), 'в меню можно выключить джойстики в макете');
    await page.click('[data-act="view"][data-v="walk"]');
    await page.waitForTimeout(300);
    ok(await page.isVisible('#joyL'), 'в прогулке джойстики остаются');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }
  for (const [name, w, h] of (QUICK ? [] : [['iPhone боком', 852, 393], ['iPad Pro 11', 834, 1194]])) {
    const { ctx, page } = await open(w, h);
    await newWorld(page, 'flat');
    await page.click('[data-act="book"]');
    await page.waitForTimeout(300);
    await pickBp(page, 'pagoda');
    await page.waitForTimeout(300);
    const [gx, gy] = await proj(page, 47.5, 20, 47.5);
    await page.touchscreen.tap(gx, gy);
    await page.waitForTimeout(250);
    await page.click('[data-act="bpgo"]');
    await page.click('[data-act="view"][data-v="walk"]');
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const r = (q) => document.querySelector(q).getBoundingClientRect();
      const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const all = [...document.querySelectorAll('#walkpad button, .g-left button, .g-side button')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect());
      const blk = [r('#bppanel'), r('#joyL'), r('#joyR')];
      return all.every((b) => blk.every((x) => !over(b, x))) && !over(blk[0], blk[1]) && !over(blk[0], blk[2]);
    });
    ok(r, name + ': джойстики, панель заготовки и кнопки не наезжают друг на друга');
    await shot(page, 'pads-walk-' + name.replace(/\s+/g, '-'));
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }
  }
  if (part('Большой мир')) {
  {
    const { ctx, page } = await open(1194, 834, { hasTouch: false });
    await page.click('[data-act="new"]');
    await page.click('[data-act="nsize"][data-n="160"]');
    await page.click('[data-act="create"]');
    await page.waitForFunction(() => __app.screen === 'game' && __app.G.w && __app.loaded(), null, { timeout: 30000 });
    await page.waitForTimeout(800);
    ok(await page.evaluate(() => __app.G.w.size === 160 && __app.G.w.id.length === 160 * 64 * 160), 'остров 160 × 160 создаётся');
    await shot(page, 'world-160');
    await page.click('[data-act="home"]');
    await page.waitForTimeout(600);
    ok(await page.evaluate(() => /большой/.test(document.getElementById('worlds').textContent)), 'в списке миров видно, что мир большой');
    await page.click('[data-act="new"]');
    await page.click('[data-act="ntype"][data-t="flat"]');
    await page.click('[data-act="create"]');
    await page.waitForFunction(() => __app.screen === 'game' && __app.G.w && __app.loaded(), null, { timeout: 20000 });
    ok(await page.evaluate(() => __app.G.w.size === 96 && __app.G.w.id.length === 96 * 64 * 96), 'после большого мира обычный создаётся 96 × 96');
    await page.click('[data-act="home"]');
    await page.waitForTimeout(600);
    await page.click('.wcard:has-text("большой") [data-act="open"]').catch(async () => { await page.locator('[data-act="open"]').nth(1).click(); });
    await page.waitForFunction(() => __app.screen === 'game' && __app.G.w && __app.loaded(), null, { timeout: 30000 });
    await page.waitForTimeout(800);
    ok(await page.evaluate(() => __app.G.w.size === 160), 'большой мир открывается снова большим');
    await shot(page, 'world-160-reopen');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  // ---------- сохранение, файл, переименовать, удалить ----------
  }
  if (part('Сохранение')) {
  {
    const { ctx, page } = await open(1194, 834, { hasTouch: false, acceptDownloads: true });
    await newWorld(page, 'flat', 'Мой город');
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 24; C.pitch = 0.75; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(300);
    for (let k = 0; k < 3; k++) { const [sx, sy] = await proj(page, 48.5, 20 + k, 48.5); await page.mouse.click(sx, sy); await page.waitForTimeout(400); }
    ok(await count(page, 'planks_oak') === 3, 'поставлено 3 блока');
    await page.waitForTimeout(2000); // сохранение через 1,5 с после правки
    await page.reload();
    await page.waitForTimeout(500);
    ok(await page.evaluate(() => __app.screen === 'home' && __app.worlds().length === 1), 'после перезагрузки мир в списке');
    await page.click('[data-act="open"]');
    await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 });
    ok(await count(page, 'planks_oak') === 3, 'блоки на месте после перезагрузки');
    ok(await page.evaluate(() => Math.abs(__app.CAM.dist - 24) < 0.01), 'камера там же, где была');
    await page.click('[data-act="home"]');
    await page.waitForTimeout(600);
    ok(await page.evaluate(() => !!__app.worlds()[0].thumb), 'у мира в списке есть картинка');
    await shot(page, 'home-with-world');
    // файл
    await page.click('[data-act="wmenu"]');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#sheet [data-act="export"]')]);
    const file = path.join(WORK, 'world.json');
    await dl.saveAs(file);
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    ok(j.format === 'shahta-world' && j.name === 'Мой город' && /^shahta-moy-gorod-.*\.json$/.test(dl.suggestedFilename()), `файл мира сохранён (${dl.suggestedFilename()}, ${(fs.statSync(file).size / 1024).toFixed(0)} КБ)`);
    await page.keyboard.press('Escape');
    await page.setInputFiles('#fileIn', file);
    await page.waitForTimeout(400);
    ok(/Мой город/.test(await page.textContent('#sheet')), 'открыть из файла: показано, что в файле');
    await shot(page, 'import-confirm');
    await page.click('#sheet [data-act="impok"]');
    await page.waitForTimeout(400);
    const names = await page.evaluate(() => __app.worlds().map((w) => w.name));
    ok(names.length === 2 && names.includes('Мой город (2)'), 'мир из файла добавлен отдельным: ' + names.join(', '));
    await page.click('[data-act="open"]');
    await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 });
    ok(await count(page, 'planks_oak') === 3, 'в мире из файла те же блоки');
    await page.click('[data-act="home"]');
    await page.waitForTimeout(500);
    // не тот файл
    fs.writeFileSync(path.join(WORK, 'bad.json'), '{"hello":1}');
    await page.setInputFiles('#fileIn', path.join(WORK, 'bad.json'));
    await page.waitForTimeout(300);
    ok(/не файл мира/.test(await page.textContent('#toast')), 'чужой файл: понятное сообщение');
    // переименовать и удалить
    await page.click('[data-act="wmenu"]');
    await page.click('#sheet [data-act="rename"]');
    await page.fill('#rnName', 'Новое имя');
    await page.click('#sheet [data-act="rnok"]');
    await page.waitForTimeout(200);
    ok(await page.evaluate(() => __app.worlds()[0].name === 'Новое имя'), 'переименовано');
    await page.click('[data-act="wmenu"]');
    await page.click('#sheet [data-act="del"]');
    await shot(page, 'delete-confirm');
    await page.click('#sheet [data-act="delok"]');
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => __app.worlds().length === 1), 'удалено после подтверждения');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  // ---------- обновление в фоне ----------
  }
  if (part('Обновление в фоне', true)) {
  // своя страница: служебный sw.js включён; «свёрнуто» — подменяем видимость, и кадров в свёрнутом приложении нет, как на устройстве
  const phone = async (opt = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, hasTouch: true, reducedMotion: 'reduce' });
    await ctx.addInitScript((opt) => {
      window.__calm = window.__noTips = true; if (!opt.splash) window.__noSplash = true;
      let st = sessionStorage.getItem('__hid') ? 'hidden' : 'visible'; const q = [], raf = window.requestAnimationFrame.bind(window);
      Object.defineProperty(document, 'visibilityState', { get: () => st, configurable: true });
      window.requestAnimationFrame = (f) => { if (st === 'hidden') { q.push(f); return 0; } return raf(f); };
      window.__vis = (s) => { st = s; if (s === 'hidden') sessionStorage.setItem('__hid', '1'); else { sessionStorage.removeItem('__hid'); q.splice(0).forEach((f) => raf(f)); } document.dispatchEvent(new Event('visibilitychange')); };
      document.addEventListener('DOMContentLoaded', () => { const s = document.getElementById('splash'); window.__splashSeen = !!s && getComputedStyle(s).display !== 'none'; });
      new MutationObserver((_, o) => { const s = document.getElementById('splash'); if (s) { window.__early = getComputedStyle(s).display !== 'none'; o.disconnect(); } }).observe(document, { childList: true, subtree: true });
    }, opt);
    return ctx;
  };
  const start = async (ctx, addr) => {
    const page = await ctx.newPage(); page.errs = []; page.setDefaultTimeout(9000); page.on('pageerror', (e) => page.errs.push(String(e)));
    await page.goto(url + (addr || '')); await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 9000 }).catch(() => {});
    await page.waitForTimeout(200); await page.evaluate(() => { window.__same = true; }); return page;
  };
  const till = (page, k, v) => page.waitForFunction(([k, v]) => window.__app && __app[k] === v, [k, v], { timeout: 9000, polling: 100 }).then(() => true, () => false);
  const vis = async (page, s) => { await page.evaluate((s) => window.__vis(s), s).catch(() => {}); await page.waitForTimeout(900); };
  const same = (page) => page.evaluate(() => window.__same === true);
  const mark = (page) => page.evaluate(() => { window.__same = true; });
  const names = (page) => page.evaluate(async () => (await caches.keys()).sort().join());
  const fresh = async (page, n, ver) => { put(V(n), ver); await page.evaluate(() => __app.check()); return till(page, 'found', V(n)); };
  const V = (n) => `2026-01-0${n}·${String(n).repeat(8)}`;
  const inWorld = (page) => page.waitForFunction(() => window.__app && __app.screen === 'game' && __app.G.w && __app.loaded(), null, { timeout: 15000, polling: 100 }).then(() => true, () => false); // polling: кадров в свёрнутом нет

  if (each([1]).length) {
    ok(SW_FILES.join() === ['./', ...SITE_FILES].join(), 'sw.js: в списке FILES — все файлы сайта');
    ok((SRC.match(/name="app-build" content="([^"]*)/) || [])[1] === (SW.match(/^const BUILD = '([^']*)/m) || [])[1], 'метка в index.html и sw.js одна и та же');
    ok(/^[1-9]\d*$/.test(SRC_VER || ''), `номер версии — целое число (${SRC_VER})`);
    put(V(1));
    const ctx = await phone({ splash: true }); let page = await start(ctx);
    const first = [await names(page), ...await page.evaluate(() => [__app.on, __app.found, window.appUpdated])];
    ok(first.join() === ['app:/:' + V(1), true, '', false].join(), `первый запуск — копия на устройстве, обычный запуск (${first.join(' · ')})`);
    // заставка
    ok(await page.evaluate(() => window.__early === true && !__app.splashGone()), 'обычный запуск — с заставкой');
    ok(await fresh(page, 2), 'новая версия скачалась во время заставки');
    await vis(page, 'hidden'); ok(await same(page), 'свернули на заставке — обновление ждёт'); await vis(page, 'visible');
    await page.waitForSelector('#splash.tap', { timeout: 9000 }); await page.click('#splash'); await page.waitForTimeout(600);
    ok(await same(page), 'заставка ушла, приложение на экране — не перезагружается');
    await page.click('[data-act="settings"]'); await page.waitForTimeout(300);
    ok((await page.innerText('.sheet')).includes('Версия ' + SRC_VER), 'в настройках — «Версия ' + SRC_VER + '»');
    await vis(page, 'hidden'); ok(await same(page), 'открыто окно — обновление ждёт'); await vis(page, 'visible');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    // список миров: место в списке остаётся
    await page.evaluate(() => { localStorage.setItem('sht:worlds', JSON.stringify(Array.from({ length: 14 }, (_, i) => ({ id: 'wx' + i, name: 'Мир ' + i, type: 'flat', seed: i, dim: 96, created: 1, updated: 1, view: null })))); });
    await page.reload(); await page.waitForSelector('#splash.tap', { timeout: 9000 }); await page.click('#splash'); await page.waitForTimeout(600);
    ok(await page.evaluate(() => __app.build) === V(2) && await page.evaluate(() => !window.appUpdated), 'открыли заново — сразу новая версия, и это обычный запуск');
    await mark(page); await page.evaluate(() => window.scrollTo(0, 432)); await page.waitForTimeout(200);
    const y0 = await page.evaluate(() => Math.round(scrollY)), before = await page.screenshot();
    ok(await fresh(page, 3, '999'), 'следующая версия скачалась'); await page.waitForTimeout(700);
    ok(await same(page) && before.equals(await page.screenshot()), 'на экране ничего не изменилось: ни плашки, ни перезагрузки');
    await page.evaluate(() => { window.__vis('hidden'); }).catch(() => {});
    ok(await till(page, 'build', V(3)), 'свернули в списке миров — включилась новая версия');
    await page.waitForTimeout(400); await vis(page, 'visible');
    ok(y0 > 300 && await page.evaluate(() => Math.round(scrollY)) === y0, `место в списке прежнее (${y0})`);
    ok(await page.evaluate(() => window.appUpdated && window.__early === false && __app.splashGone() && !document.getElementById('splash')), 'заставки после обновления нет — с первого кадра');
    ok(!/Обновл|Вышла версия/.test(await page.evaluate(() => document.body.innerText)), 'сообщений об обновлении нет');
    ok(page.url() === url, 'адрес чистый'); ok(await names(page) === 'app:/:' + V(3), 'прежняя копия удалена');
    // только целиком: sw.js новый, а страницу сервер отдаёт прежнюю
    await page.evaluate(() => caches.open('чужая копия')); putSw(V(4)); await page.evaluate(() => __app.check()); await page.waitForTimeout(1500);
    ok(await page.evaluate(() => __app.found) === '' && await names(page) === 'app:/:' + V(3) + ',чужая копия', 'метки не совпали — работает прежняя версия, чужая копия цела');
    put(V(4)); await page.evaluate(() => __app.check()); await till(page, 'found', V(4)); await page.close();
    page = await start(ctx); ok(await page.evaluate(() => __app.build) === V(4) && await page.evaluate(() => window.__early === true), 'закрыли и открыли — новая версия, с заставкой');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
  }
  for (const mode of each(['orbit', 'walk'])) {
    const T = mode === 'walk' ? 'прогулка' : 'макет';
    put(V(1));
    const ctx = await phone(), page = await start(ctx);
    await newWorld(page, 'flat', 'Мой'); await mark(page);
    await page.evaluate((m) => { const A = __app; A.setMode(m); }, mode); await page.waitForTimeout(1200);
    await page.evaluate((m) => { const A = __app, C = A.CAM; if (m === 'walk') { Object.assign(C.p, { x: 40.5, y: 20, z: 44.5, vx: 0, vy: 0, vz: 0, fly: false }); C.wyaw = 0.7; C.wpitch = -0.3; } else { C.t = [48, 20, 48]; C.dist = 24; C.pitch = 0.75; C.yaw = 0.6; } A.pickBlock(A.BID.stairs_marble); A.bpStart('well'); A.need(); }, mode);
    await page.waitForTimeout(2300);
    ok(await fresh(page, 2), `${T}: новая версия скачалась во время игры`); await page.waitForTimeout(800);
    ok(await same(page) && !/Вышла версия|Обновить/.test(await page.evaluate(() => document.body.innerText)), `${T}: играем дальше — ни плашки, ни перезагрузки`);
    // свернули и сразу вернулись: мир ещё пишется — под пальцами не перезагружаем
    await page.evaluate(() => { window.__vis('hidden'); window.__vis('visible'); }); await page.waitForTimeout(900);
    ok(await same(page), `${T}: свернули и сразу вернулись — игра идёт дальше`);
    if (mode === 'orbit') {
      await page.evaluate(() => { __app.areaMode(true); }); const area = await page.evaluate(() => !!__app.G.area);
      await vis(page, 'hidden'); ok(area && await same(page), `${T}: выделена область — обновление ждёт`); await vis(page, 'visible');
      await page.evaluate(() => { __app.areaMode(false); if (!__app.G.bp) __app.bpStart('well'); });
      ok(await page.evaluate(() => !__app.G.area), `${T}: область закрыта`);
    }
    const look = () => page.evaluate(() => { const A = __app, C = A.CAM, r = (n) => Math.round(n * 100) / 100; return JSON.stringify({ id: A.SV.id, mode: C.mode, cam: C.mode === 'walk' ? [C.p.x, C.p.y, C.p.z, C.wyaw, C.wpitch].map(r) : [...C.t, C.dist, C.yaw, C.pitch].map(r), hot: A.ST.hotbar, slot: A.ST.slot, bp: A.G.bp && [A.G.bp.id, A.G.bp.o, A.G.bp.rot] }); });
    // блок поставлен только что, автосохранения (1,5 с) ещё не было
    await page.evaluate(() => { __app.editCells([[30, 20, 30, __app.BID.gold, 0]]); }); const a = await look();
    await page.evaluate(() => { window.__vis('hidden'); }).catch(() => {});
    ok(await till(page, 'build', V(2)), `${T}: свернули — включилась новая версия`);
    ok(await inWorld(page), `${T}: мир открылся, пока приложение свёрнуто` + (await page.evaluate(() => document.visibilityState) === 'hidden' ? '' : ' — а оно уже на экране'));
    await vis(page, 'visible'); const b = await look();
    ok(a === b, `${T}: тот же мир, камера, блоки в руке и заготовка` + (a === b ? '' : ` — было ${a}, стало ${b}`));
    ok(await page.evaluate(() => __app.getId(__app.G.w, 30, 20, 30) === __app.BID.gold), `${T}: только что поставленный блок на месте`);
    ok(await page.evaluate(() => window.appUpdated && window.__early === false && document.getElementById('load').hidden), `${T}: ни заставки, ни загрузочного экрана`);
    await shot(page, 'upd-' + mode); ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
  }
  if (each([1]).length) {
    // с настоящей версии 9: у неё последний раз была плашка и другая копия на устройстве
    const V9 = '0b3c06377a284832d9610ed2185d489e9b707fe6', old = (f) => require('child_process').execFileSync('git', ['show', V9 + ':' + f], { cwd: ROOT, maxBuffer: 1 << 26 });
    fs.writeFileSync(path.join(SITE, 'index.html'), old('index.html')); fs.writeFileSync(path.join(SITE, 'sw.js'), old('sw.js'));
    const ctx = await phone(), page = await ctx.newPage(); page.errs = []; page.setDefaultTimeout(9000); page.on('pageerror', (e) => page.errs.push(String(e)));
    await page.goto(url); await page.evaluate(() => navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready)); await page.reload(); await page.waitForTimeout(400);
    await newWorld(page, 'flat', 'Из девятой'); await page.evaluate(() => { __app.editCells([[30, 20, 30, __app.BID.gold, 0]]); });
    ok(await page.evaluate(() => __app.version) === '9' && await names(page) === 'sht-v1', 'открыта версия 9 со своей копией');
    put(V(5)); await page.evaluate(() => __app.check()); await page.click('#updbar [data-upd="go"]');
    ok(await till(page, 'build', V(5)) && await inWorld(page), 'с версии 9 — обновилось и вернулось в мир');
    ok(await page.evaluate(() => __app.getId(__app.G.w, 30, 20, 30) === __app.BID.gold && window.__early === false), 'блок на месте, заставки нет');
    await page.waitForFunction(async () => (await caches.keys()).some((k) => k.startsWith('app:')), null, { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(500);
    // sw.js версии 9 дописывает свою копию в фоне и может создать её заново уже после уборки: игре она не мешает, уберёт следующее обновление
    { const n = await page.evaluate(async () => { const k = await caches.keys(), own = k.filter((x) => x.startsWith('app:')); return { k, own, files: own.length ? (await (await caches.open(own[0])).keys()).length : 0 }; });
      ok(n.own.join() === 'app:/:' + V(5) && n.files === 6 && n.k.every((x) => x === n.own[0] || x === 'sht-v1') && page.url() === url, `своя новая копия на месте целиком, адрес чистый (${n.k}, файлов ${n.files}, ${page.url()})`); }
    await page.evaluate(async () => { await (await caches.open('sht-v1')).put('./', new Response('остаток версии 9')); }); // остаток есть всегда — чтобы проверка не зависела от случая
    await mark(page); ok(await fresh(page, 6), 'дальше — уже в фоне: скачалась'); await page.evaluate(() => { window.__vis('hidden'); }).catch(() => {});
    ok(await till(page, 'build', V(6)) && await inWorld(page), 'и включилась, когда свернули, в том же мире');
    await page.waitForFunction(async () => (await caches.keys()).length === 1, null, { timeout: 9000 }).catch(() => {}); { const n = await names(page); ok(n === 'app:/:' + V(6), `после следующего обновления копии версии 9 нет (${n})`); }
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
  }
  put('2026-01-01·aaaaaaaa');

  // ---------- версия 4: загрузочные экраны ----------
  }
  if (part('Загрузочные экраны', true)) {
  for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[3]])) {
    const { ctx, page } = await open(w, h, { slowLoad: true });
    await page.click('[data-act="new"]');
    await page.fill('#nwName', 'Остров для проверки');
    const t0 = Date.now();
    await page.click('[data-act="create"]');
    await page.waitForSelector('#load:not([hidden])', { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(700);
    const st = await page.evaluate(() => {
      const el = document.getElementById('load'), sc = el.querySelector('.ld-scene').getBoundingClientRect(), f = el.querySelector('.ld-foot').getBoundingClientRect();
      const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      return { on: !el.hidden, imgs: el.querySelectorAll('.ld-b').length, t: el.querySelector('.ld-t').textContent, s: el.querySelector('.ld-s').textContent,
        inside: sc.left >= 0 && sc.top >= 0 && sc.right <= innerWidth + 0.5 && sc.bottom <= innerHeight + 0.5 && f.bottom <= innerHeight && f.right <= innerWidth, over: over(sc, f) };
    });
    ok(st.on && st.imgs > 20, `${name}: при создании мира — загрузочный экран со сценой (${st.imgs} блоков)`);
    ok(st.t === 'Остров для проверки' && /…|Готово/.test(st.s), `${name}: название мира и шаг загрузки («${st.s}»)`);
    ok(st.inside && !st.over, `${name}: сцена и подписи на экране и не наезжают друг на друга`);
    await shot(page, 'load-' + name);
    await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 30000 });
    ok(Date.now() - t0 >= 1500, `${name}: экран держится не меньше 1,5 с (${Date.now() - t0} мс)`);
    const s1 = await page.evaluate(() => JSON.parse(localStorage.getItem('sht:loadscene')));
    // выйти и открыть снова — другая сцена
    await page.click('[data-act="home"]').catch(() => page.evaluate(() => __app.leaveWorld && __app.leaveWorld()));
    await page.waitForFunction(() => __app.screen === 'home', null, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);
    await page.click('.wcard [data-act="open"], [data-act="open"]');
    await page.waitForSelector('#load:not([hidden])', { timeout: 3000 }).catch(() => {});
    const s2 = await page.evaluate(() => JSON.parse(localStorage.getItem('sht:loadscene')));
    ok(s2 !== s1 && await page.isVisible('#load'), `${name}: при открытии мира — тоже экран, и сцена другая (${s1 + 1} → ${s2 + 1})`);
    await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 30000 });
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }
  if (!QUICK && each([1]).length) {
    // все восемь сцен — посмотреть глазами
    const { ctx, page } = await open(393, 852);
    for (let n = 1; n <= 8; n++) {
      await page.evaluate((n) => { history.replaceState(null, '', '?load=' + n); loadShow('Мой мир', ['Поднимаю остров', 'Сажаю деревья и цветы', 'Включаю свет']); loadStep(1, 0.5); }, n);
      await page.waitForTimeout(2300);
      const k = await page.evaluate(() => document.querySelectorAll('#load .ld-b').length);
      ok(k > 20, `сцена ${n}: ${k} блоков`);
      await shot(page, 'load-scene-' + n);
      await page.evaluate(() => loadAbort());
    }
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  // ---------- версия 4: свои материалы и стрелки ----------
  }
  if (part('Материалы и стрелки', true)) {
  for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[5], SIZES[3], SIZES[6]])) {
    const touch = w < 1300;
    const { ctx, page } = await open(w, h, { hasTouch: touch });
    await newWorld(page, 'flat');
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 34; C.pitch = 0.9; C.yaw = 0; __app.need(); });
    await page.waitForTimeout(300);
    await page.click('[data-act="book"]');
    await page.waitForTimeout(300);
    await pickBp(page, 'cottage');
    await page.waitForTimeout(300);
    const o0 = await page.evaluate(() => __app.G.bp.o.slice());
    ok(!(await page.isVisible('[data-act="bpmv"]')), `${name}: стрелки спрятаны под «Точно»`);
    await page.click('[data-act="bpfine"]');
    const mv = await page.evaluate(() => {
      const bs = [...document.querySelectorAll('#bppanel [data-act="bpmv"]')].map((b) => b.getBoundingClientRect()), p = document.getElementById('bppanel').getBoundingClientRect();
      return { n: bs.length, big: bs.every((b) => b.width >= 40 && b.height >= 40), inside: bs.every((b) => b.left >= p.left && b.right <= p.right + 0.5 && b.bottom <= p.bottom + 0.5) };
    });
    ok(mv.n === 6 && mv.big && mv.inside, `${name}: шесть стрелок на панели заготовки (не меньше 40 px, внутри панели)`);
    // камера смотрит вдоль −z (yaw 0): «дальше» — z − 1, «вправо» — x + 1
    await page.click('[data-act="bpmv"][data-d="f"]'); await page.click('[data-act="bpmv"][data-d="r"]'); await page.click('[data-act="bpmv"][data-d="u"]');
    const o1 = await page.evaluate(() => __app.G.bp.o.slice());
    ok(o1[2] === o0[2] - 1 && o1[0] === o0[0] + 1 && o1[1] === o0[1] + 1, `${name}: стрелки двигают от экрана (${o0} → ${o1})`);
    await page.click('[data-act="bpmv"][data-d="d"]');
    if (!touch) {
      await page.keyboard.press('ArrowLeft'); await page.keyboard.press('PageUp');
      const o2 = await page.evaluate(() => __app.G.bp.o.slice());
      ok(o2[0] === o1[0] - 1 && o2[1] === o1[1], `${name}: клавиши-стрелки и PgUp двигают заготовку (${o2})`);
      await page.keyboard.press('PageDown');
    }
    await shot(page, 'bp-arrows-' + name);
    await page.click('[data-act="bpgo"]');
    await page.waitForTimeout(250);
    if (w <= 520) await page.click('[data-act="bpmore"]'); // на телефоне слои, материалы и «Точно» — под «⋯»
    await page.click('[data-act="bpfine"]');
    ok(await page.isVisible('[data-act="bpmv"]'), `${name}: после «Строить здесь» стрелки ещё есть (ничего не поставлено)`);
    if (w <= 520) await page.click('[data-act="bpmore"]'); // из «Точно» — назад к кнопкам
    // окно «Материалы»
    await page.click('[data-act="bpmat"]');
    await page.waitForTimeout(300);
    const rows = await page.evaluate(() => [...document.querySelectorAll('#sheet .mrow')].map((r) => ({ can: r.dataset.act === 'matpick', id: +r.dataset.id || 0, col: getComputedStyle(r.querySelector('.mdot')).backgroundColor, t: r.innerText })));
    ok(rows.length >= 4 && new Set(rows.map((r) => r.col)).size >= Math.min(rows.length, 4), `${name}: «Материалы» — ${rows.length} строк, у каждой свой цвет`);
    ok(rows.some((r) => !r.can && /не меняется/.test(r.t)), `${name}: дверь и механизмы — «не меняется»`);
    ok(rows.every((r) => /осталось \d+ из \d+/.test(r.t)), `${name}: у строк «осталось N из M»`);
    await shot(page, 'mats-' + name);
    const first = rows.find((r) => r.can);
    await page.click('#sheet .mrow[data-act="matpick"]');
    await page.waitForTimeout(250);
    await page.fill('#mpQ', 'кирпич');
    await page.waitForTimeout(100);
    const vis = await page.evaluate(() => [...document.querySelectorAll('#sheet .mpal .pb')].filter((b) => !b.hidden).length);
    ok(vis >= 1, `${name}: поиск в выборе блока (${vis})`);
    await shot(page, 'matpick-' + name);
    await page.click(`#sheet .mpal .pb[data-id="${await page.evaluate(() => __app.BID.bricks)}"]`);
    await page.waitForTimeout(300);
    const sub = await page.evaluate((k) => ({ eff: __app.G.bp.sub[k], open: __app.UI.sheet, ghost: [...__app.G.ghost.values()].some((g) => g[0] === __app.BID.bricks) || __app.G.bp.cells.some((c) => c[3] === k) }), first.id);
    ok(sub.eff === (await page.evaluate(() => __app.BID.bricks)) && sub.open === 'mats', `${name}: материал заменён на кирпич, окно «Материалы» снова открыто`);
    ok(await page.evaluate(() => [...document.querySelectorAll('#sheet .mrow small.was')].length >= 1), `${name}: в строке видно «вместо: …»`);
    await page.click('#sheet [data-act="close"]');
    await page.waitForTimeout(250);
    ok(await page.evaluate(() => __app.R.ghostStyle === 'mat'), `${name}: подсветка по материалам`);
    await shot(page, 'bp-mat-colors-' + name);
    // первый блок по подсказке — стрелки пропадают
    const t = await page.evaluate(() => {
      const G = __app.G, m = __app.R.mvp, cv = __app.R.cv, cam = __app.camNow();
      for (const [i, g] of G.ghost) {
        if (!g[2]) continue;
        const x = i % 96, y = Math.floor(i / (96 * 96)), z = Math.floor(i / 96) % 96, px = x + 0.5, py = y + 0.95, pz = z + 0.5;
        const o = [0, 1, 2, 3].map((r) => m[r] * px + m[4 + r] * py + m[8 + r] * pz + m[12 + r]);
        const sx = (o[0] / o[3] * 0.5 + 0.5) * cv.clientWidth, sy = (1 - (o[1] / o[3] * 0.5 + 0.5)) * cv.clientHeight;
        if (sx < 5 || sy < 70 || sx > cv.clientWidth - 5 || sy > cv.clientHeight - 260) continue;
        const h = __app.hitAt(sx, sy, false), gh = raycastGhost(cam.pos, h.d, h.reach, h.hit ? h.hit.t : undefined);
        if (gh && gh.x === x && gh.y === y && gh.z === z) return [sx, sy];
      }
      return null;
    });
    if (t) { if (touch) await page.touchscreen.tap(t[0], t[1]); else await page.mouse.click(t[0], t[1]); }
    await page.waitForTimeout(250);
    ok(t && await page.evaluate(() => __app.G.bp.built) && !(await page.isVisible('[data-act="bpmv"]')), `${name}: после первого блока по подсказке стрелок нет`);
    const lay = await page.evaluate(() => {
      const r = (q) => document.querySelector(q).getBoundingClientRect();
      const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      const p = r('#bppanel'), bs = [...document.querySelectorAll('#bppanel button')].map((b) => b.getBoundingClientRect());
      const pads = ['#joyL', '#joyR'].filter((q) => !document.querySelector(q).hidden).map(r);
      return p.top > 50 && p.right <= innerWidth && pads.every((x) => !over(p, x)) && bs.every((b) => b.right <= p.right + 0.5 && b.bottom <= p.bottom + 0.5);
    });
    ok(lay, `${name}: панель заготовки с «Материалами» помещается и не закрывает джойстики`);
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  // ---------- без интернета ----------
  }
  if (part('Без интернета')) {
  {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { window.__noSplash = true; });
    const lurl = url.replace('127.0.0.1', 'localhost');
    await page.goto(lurl);
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 9000 }); // копию приложение скачивает само
    await page.reload();
    await page.waitForTimeout(500);
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForTimeout(300);
    ok(await page.isVisible('[data-act="new"]'), 'без интернета приложение открывается');
    await page.click('[data-act="new"]'); await page.click('[data-act="create"]');
    await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 }).catch(() => {});
    ok(await page.evaluate(() => __app.screen === 'game' && !!__app.G.w), 'без интернета создаётся и открывается мир');
    await ctx.close();
  }
  }

  // ---------- версия 5 ----------
  // что с чем наезжает и что вылезло за экран или за панель
  const clash = (page) => page.evaluate(() => {
    const vis = (e) => e && !e.hidden && e.getClientRects().length > 0, bad = [];
    const els = [...document.querySelectorAll('.g-top button, .g-side .gb, .g-left .gb, .pad, .walkpad .gb, .wacts .gb, .bppanel, .hotbar, #bTool, .phbar > *')].filter(vis).map((e) => [e.dataset.act || e.id || e.className, e, e.getBoundingClientRect()]);
    for (let i = 0; i < els.length; i++) {
      const [n, e, a] = els[i];
      if (a.left < -1 || a.right > innerWidth + 1 || a.top < -1 || a.bottom > innerHeight + 1) bad.push(n + ' за экраном');
      for (let j = i + 1; j < els.length; j++) { const [m, q, b] = els[j]; if (!e.contains(q) && !q.contains(e) && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push(n + ' × ' + m); }
    }
    const pn = document.getElementById('bppanel');
    if (vis(pn)) { const q = pn.getBoundingClientRect(); for (const e of pn.querySelectorAll('button')) { const r = e.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1 || r.bottom > q.bottom + 1) bad.push('вылезла из панели: ' + (e.textContent || e.dataset.act)); if (r.height < 40) bad.push('низкая: ' + (e.textContent || e.dataset.act)); if (e.scrollWidth > e.clientWidth + 2) bad.push('обрезана: ' + e.textContent); } }
    return bad.join('; ');
  });
  // «Пойдём со мной» — в сохранении почти сразу, не дожидаясь обычного автосохранения (1,5–4 с)
  const saved = (page, k) => page.waitForFunction((k) => (((__app.worlds()[0] || {}).view || {}).ents || []).some((e) => e.k === k && e.tm), k, { timeout: 700 }).then(() => true, () => false);
  const cam5 = (page, t, dist, pitch, yaw) => page.evaluate(([t, dist, pitch, yaw]) => { const C = __app.CAM; C.t = t; C.dist = dist; C.pitch = pitch; C.yaw = yaw; __app.need(); }, [t, dist, pitch, yaw]);
  const tap5 = async (page, x, y, z) => { const q = await proj(page, x, y, z); if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(q[0], q[1]); else await page.mouse.click(q[0], q[1]); await page.waitForTimeout(420); };
  const bright = (page) => page.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; const g = c.getContext('2d'); __app.redraw(); g.drawImage(__app.R.cv, 0, 0, 60, 40); const d = g.getImageData(0, 0, 60, 40).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / d.length / 0.75 / 255 * 1; });

  if (part('Живой мир')) {
    const { ctx, page } = await open(1194, 834, { live: true });
    await newWorld(page, 'island', 'Живой');
    const s0 = await page.evaluate(() => ({ kinds: [...new Set(__app.G.w.ents.map((e) => e.k))].length, n: __app.G.w.ents.length, tod: __app.ST.tod, go: __app.ST.timeGo }));
    ok(s0.kinds === 5 && s0.n >= 8, `на острове живут кошка, куры, овцы и двое жителей (${s0.n})`);
    const p0 = await page.evaluate(() => __app.G.w.ents.map((e) => [e.x, e.z]));
    await page.waitForTimeout(6000);
    const s1 = await page.evaluate((p0) => ({ tod: __app.ST.tod, moved: __app.G.w.ents.filter((e, i) => Math.hypot(e.x - p0[i][0], e.z - p0[i][1]) > 0.2).length }), p0);
    ok(s0.go && s1.tod > s0.tod, `время идёт само (${s0.tod.toFixed(2)} → ${s1.tod.toFixed(2)})`);
    ok(s1.moved >= 2, 'животные гуляют (' + s1.moved + ')');
    const br = {};
    for (const [n, h] of [['день', 12], ['закат', 17.7], ['ночь', 23]]) { await page.evaluate((h) => __app.setTod(h), h); await page.waitForTimeout(500); br[n] = await bright(page); await shot(page, 'v5-sky-' + h); }
    ok(br['день'] > br['закат'] && br['закат'] > br['ночь'] * 1.15 && br['ночь'] > 0.03, 'день светлее заката, закат светлее ночи: ' + JSON.stringify(br, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
    await page.evaluate(() => __app.setTod(12));
    for (const wx of ['rain', 'snow']) {
      await page.click('[data-act="menu"]'); await page.click('#sheet [data-act="around"]'); await page.waitForTimeout(250);
      if (wx === 'rain') await shot(page, 'v5-around');
      await page.click(`#sheet [data-act="wx"][data-d="${wx}"]`); await page.click('#sheet [data-act="close"]');
      await page.waitForTimeout(6000);
      const r = await page.evaluate(() => ({ rain: __app.WX.rain, snow: __app.WX.snow, dots: __app.LIFE.n }));
      ok((wx === 'rain' ? r.rain : r.snow) > 0.25 && r.dots > 500, `погода «${wx}» идёт (${JSON.stringify(r)})`);
      await shot(page, 'v5-' + wx);
    }
    // время стоит, животные выключены, экономия — всё это помнится
    await page.click('[data-act="menu"]'); await page.click('#sheet [data-act="around"]'); await page.waitForTimeout(200);
    await page.click('#sheet [data-act="timego"]'); await page.click('#sheet [data-act="tod"][data-d="22.5"]'); await page.waitForTimeout(1600);
    await page.click('#sheet [data-act="eco"]'); await page.click('#sheet [data-act="close"]');
    await page.waitForFunction(() => __app.WX.snow === 1 && !__app.WX.rain, null, { timeout: 25000 }).catch(() => {}); await page.waitForTimeout(300); // снег лёг
    const f = await page.evaluate(async () => { const t0 = __app.ST.tod, d0 = __app.ST.drawnAt; let k = 0, last = d0; const end = performance.now() + 1500; while (performance.now() < end) { await new Promise((r) => requestAnimationFrame(r)); if (__app.ST.drawnAt !== last) { last = __app.ST.drawnAt; k++; } } return { k, same: __app.ST.tod === t0 }; });
    ok(f.same, 'время выключено — час не меняется'); ok(f.k <= 4, 'экономия батареи: без касаний экран почти не перерисовывается (' + f.k + ' кадров за 1,5 с)');
    const pets = await page.evaluate(() => __app.G.w.ents.length);
    await page.click('[data-act="home"]'); await page.waitForTimeout(500); await page.reload(); await page.waitForTimeout(400);
    await page.click('[data-act="open"]'); await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 }); await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({ tod: __app.ST.tod, go: __app.ST.timeGo, wx: __app.ST.wx, eco: __app.ST.eco, n: __app.G.w.ents.length }));
    ok(Math.abs(r.tod - 22.5) < 0.05 && r.go === false && r.wx === 'snow' && r.eco === true && r.n === pets, 'час, погода, животные и экономия помнятся: ' + JSON.stringify(r));
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  if (part('Область', true)) for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[2], SIZES[5], SIZES[6]])) {
    const { ctx, page } = await open(w, h);
    await newWorld(page, 'flat');
    const Y = 20, low = h < 500;
    await cam5(page, [48, Y, low ? 56 : h > w ? 53 : 51], low ? 30 : 34, 0.9, 0);
    await page.waitForTimeout(250);
    const n0 = await count(page, 'planks_oak');
    await page.click('[data-act="area"]'); await page.waitForTimeout(150);
    ok(!(await clash(page)), `${name}: панель «Область» ни на что не наезжает ${await clash(page)}`);
    await tap5(page, 46.5, Y, 46.5); await shot(page, 'v5-area1-' + name); await tap5(page, 49.5, Y, 48.5);
    ok(await count(page, 'planks_oak') === n0 + 12, `${name}: «Залить» — пол 4 × 3 за два касания (${await count(page, 'planks_oak') - n0})`);
    await page.click('[data-act="undo"]'); await page.waitForTimeout(150); ok(await count(page, 'planks_oak') === n0, `${name}: отменяется одним нажатием`); await page.click('[data-act="redo"]');
    await page.click('[data-act="amode"][data-d="sel"]'); await tap5(page, 46.5, Y + 1, 46.5); await tap5(page, 49.5, Y + 1, 48.5);
    ok(/4 × 3/.test(await page.innerText('#aText')) && /12 блоков/.test(await page.innerText('#aText')), `${name}: «Выделить» считает: ${await page.innerText('#aText')}`);
    ok(!(await clash(page)), `${name}: кнопки области помещаются ${await clash(page)}`); await shot(page, 'v5-area-' + name);
    await page.click('[data-act="acopy"]'); await page.waitForTimeout(300); await page.click('[data-act="bprot"]'); await page.click('[data-act="bpmir"]');
    ok(!(await clash(page)), `${name}: панель копии ${await clash(page)}`); await shot(page, 'v5-clip-' + name);
    await page.click('[data-act="clipput"]'); await page.waitForTimeout(200);
    ok(await count(page, 'planks_oak') === n0 + 24, `${name}: копия поставлена (${await count(page, 'planks_oak') - n0})`); ok(await page.isVisible('[data-act="clipput"]'), `${name}: и осталась в руке`); await page.click('[data-act="bpx"]');
    // заменить материал и сохранить в справочник
    await page.click('[data-act="area"]'); await page.click('[data-act="amode"][data-d="sel"]'); await tap5(page, 46.5, Y + 1, 46.5); await tap5(page, 49.5, Y + 1, 48.5);
    await page.click('[data-act="aswap"]'); await page.waitForTimeout(200); await page.click('#sheet [data-act="aswappick"]'); await page.waitForTimeout(200); await page.fill('#mpQ', 'кирпич'); await page.waitForTimeout(100);
    await page.click(`#sheet .mpal .pb[data-id="${await page.evaluate(() => __app.BID.bricks)}"]`); await page.waitForTimeout(200); ok(await count(page, 'bricks') === 12, `${name}: материал заменён (${await count(page, 'bricks')})`);
    await page.click('[data-act="asave"]'); await page.fill('#myName', 'Мой пол'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    ok(await page.evaluate(() => Object.values(__app.BP).some((d) => d.mine && d.name === 'Мой пол' && d.cells.length === 12)), `${name}: постройка — в справочнике`);
    // в другом мире, после перезапуска
    await page.click('[data-act="home"]'); await page.waitForTimeout(400); await page.reload(); await page.waitForTimeout(300); await newWorld(page, 'flat'); await cam5(page, [48, Y, 52], 34, 0.9, 0);
    await page.click('[data-act="book"]'); await page.waitForTimeout(250); await page.click('#sheet [data-act="bsec"][data-s="mine"]'); await page.waitForTimeout(100); await shot(page, 'v5-mine-' + name);
    await page.click('#sheet .bpc:has-text("Мой пол")'); await page.waitForTimeout(250); await page.click('#sheet [data-act="bp"]'); await page.waitForTimeout(250); await page.click('[data-act="bpgo"]'); await page.waitForTimeout(150); await page.click('[data-act="bpfl"]'); await page.waitForTimeout(100);
    ok(!(await clash(page)), `${name}: «Достроить сразу» помещается ${await clash(page)}`); await page.click('[data-act="bpfill"][data-d="all"]'); await page.waitForTimeout(200);
    ok(await count(page, 'bricks') === 12, `${name}: своя заготовка построена в другом мире одной кнопкой`);
    await page.click('[data-act="book"]'); await page.waitForTimeout(200); await page.click('#sheet [data-act="minemenu"]'); await page.waitForTimeout(150); await page.click('#sheet [data-act="minedel"]'); await page.click('#sheet [data-act="minedel"]'); await page.waitForTimeout(200);
    ok(await page.evaluate(() => !Object.values(__app.BP).some((d) => d.mine)), `${name}: из справочника можно удалить`);
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  if (part('Дом и механизмы', true)) for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[3]])) {
    const { ctx, page } = await open(w, h);
    await newWorld(page, 'flat', 'Дом');
    const Y = 20, at = { sign: 44, piano: 46, tv: 48, timer: 50, logic: 52 };
    await page.evaluate(([Y, at]) => { const A = __app, ch = []; for (const k in at) ch.push([at[k], Y, 48, A.BID[k], k === 'sign' ? 2 : 4]); ch.push([40, Y, 40, A.BID.chair, 4], [42, Y, 40, A.BID.bed_red, 4], [42, Y, 39, A.BID.bed_red, 4 | 16]); for (let x = 44; x < 54; x++) ch.push([x, Y, 52, A.BID.rail, 0]); A.editCells(ch); }, [Y, at]);
    const see = (x) => cam5(page, [x + 0.5, Y, h < 500 ? 50.5 : 50], h < 500 ? 11 : 12, 0.7, 0);
    await see(at.sign); await page.waitForTimeout(200); await tap5(page, at.sign + 0.5, Y + 0.72, 48.5);
    ok(await page.isVisible('#sgT'), `${name}: касание таблички — окно с текстом`); await page.fill('#sgT', 'Наш дом'); await shot(page, 'v5-sign-' + name); await page.click('#sheet [data-act="signok"]'); await page.waitForTimeout(200);
    ok(await page.evaluate(() => [...__app.G.w.signs.values()].join()) === 'Наш дом', `${name}: текст на табличке`);
    await see(at.piano); await page.waitForTimeout(200); await tap5(page, at.piano + 0.5, Y + 0.6, 48.5);
    const pk = await page.evaluate(() => { const p = document.getElementById('piano'); if (!p) return null; const r = p.getBoundingClientRect(), ks = [...p.querySelectorAll('.pk:not(.bk)')].map((k) => k.getBoundingClientRect().width); return { n: ks.length, min: Math.min(...ks), ok: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
    ok(pk && pk.n >= 8 && pk.min >= 38 && pk.ok, `${name}: пианино — ${pk && pk.n} белых клавиш по ${pk && Math.round(pk.min)} px`); await shot(page, 'v5-piano-' + name); await page.click('#sheet [data-act="close"]');
    await see(at.tv); await page.waitForTimeout(200); const tv0 = await page.evaluate((a) => __app.getMeta(__app.G.w, ...a), [at.tv, Y, 48]); await tap5(page, at.tv + 0.5, Y + 0.5, 48.6); ok(await page.evaluate((a) => __app.getMeta(__app.G.w, ...a), [at.tv, Y, 48]) !== tv0, `${name}: телевизор включается касанием`);
    await see(at.timer); await page.waitForTimeout(200); await tap5(page, at.timer + 0.5, Y + 0.2, 48.5); ok(/Таймер/.test(await page.innerText('#bppanel')) && !(await clash(page)), `${name}: у таймера — выбор, как часто мигает ${await clash(page)}`); await page.click('[data-act="settimer"][data-d="3"]'); await shot(page, 'v5-timer-' + name);
    await see(at.logic); await page.waitForTimeout(200); await tap5(page, at.logic + 0.5, Y + 0.2, 48.5); await page.click('[data-act="setlogic"][data-d="2"]'); ok(/Логика: НЕ/.test(await page.innerText('#bppanel')), `${name}: логика переключается`); await page.click('[data-act="ctxx"]');
    // вагонетка: поставить из палитры, сесть, проехать, выйти
    await page.click('[data-act="palette"]'); await page.waitForTimeout(200); await page.fill('#palQ', 'вагонетка'); await page.waitForTimeout(100); await page.click('#sheet .pb[data-id="256"] >> visible=true'); await page.waitForTimeout(200);
    await cam5(page, [47, Y, 53], h < 500 ? 11 : 12, 0.7, 0); await page.waitForTimeout(200); await tap5(page, 47.5, Y + 0.06, 52.5);
    ok(await page.evaluate(() => __app.G.w.ents.filter((e) => e.k === 'cart').length) === 1, `${name}: вагонетка стоит на рельсах`); await page.waitForTimeout(400); await tap5(page, 47.5, Y + 0.4, 52.5);
    ok(await page.isVisible('[data-act="cartride"]') && !(await clash(page)), `${name}: у вагонетки — «Сесть», «Стоп», «Развернуть» ${await clash(page)}`); await shot(page, 'v5-cart-' + name);
    await page.click('[data-act="cartride"]'); await page.waitForTimeout(200); const c0 = await page.evaluate(() => [__app.CAM.p.x, __app.CAM.p.z]); await page.waitForTimeout(900); const c1 = await page.evaluate(() => [__app.CAM.p.x, __app.CAM.p.z]);
    ok(Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) > 0.8, `${name}: едем (${Math.hypot(c1[0] - c0[0], c1[1] - c0[1]).toFixed(1)} клетки)`); ok(!(await clash(page)), `${name}: в вагонетке кнопки не наезжают ${await clash(page)}`); await shot(page, 'v5-ride-' + name);
    await page.click('[data-act="stand"]'); await page.waitForTimeout(200); ok(await page.evaluate(() => !__app.ST.ride), `${name}: вышли из вагонетки`);
    // стул и кровать
    await page.evaluate((Y) => { const P = __app.CAM.p; Object.assign(P, { x: 41.4, y: Y, z: 42.6, fly: false }); __app.CAM.wyaw = 0.45; __app.CAM.wpitch = -0.5; __app.setTod(22); __app.need(); }, Y); await page.waitForTimeout(300); await tap5(page, 40.5, Y + 0.45, 40.5);
    ok(await page.evaluate(() => __app.ST.ride && __app.ST.ride.kind === 'sit'), `${name}: касание стула — сели`); await shot(page, 'v5-sit-' + name); await page.click('[data-act="stand"]'); await page.waitForTimeout(200);
    await page.evaluate((Y) => { const P = __app.CAM.p; Object.assign(P, { x: 42.5, y: Y, z: 42.8, fly: false }); __app.CAM.wyaw = 0; __app.CAM.wpitch = -0.5; __app.need(); }, Y); await page.waitForTimeout(300); await tap5(page, 42.5, Y + 0.5, 40.5); await page.waitForTimeout(3600);
    ok(await page.evaluate(() => Math.abs(__app.ST.tod - 7) < 0.3 && document.getElementById('sleep').hidden), `${name}: поспали в кровати — утро (${await page.evaluate(() => __app.ST.tod.toFixed(1))})`);
    // кошка
    await page.evaluate((Y) => { __app.entEdit(__app.petNew(__app.G.w, 'cat', 30, Y, 30), true); const P = __app.CAM.p; Object.assign(P, { x: 30.5, y: Y, z: 33.5 }); __app.ST.pets = false; __app.need(); }, Y); await page.waitForTimeout(300);
    const cp = await page.evaluate(() => { const e = __app.G.w.ents.find((q) => q.k === 'cat'); __app.ST.pets = true; e.wait = 30; return [e.x, e.y, e.z]; }); await page.waitForTimeout(150); await tap5(page, cp[0], cp[1] + 0.3, cp[2]);
    ok(await page.isVisible('[data-act="pettame"]'), `${name}: кошку можно погладить и позвать с собой`); await shot(page, 'v5-cat-' + name); await page.click('[data-act="pettame"]');
    ok(await saved(page, 'cat'), `${name}: «Пойдём со мной» у кошки сохраняется сразу`);
    await page.waitForTimeout(1900); await page.reload(); await page.waitForTimeout(400); if (await page.evaluate(() => __app.screen === 'home')) await page.click('[data-act="open"]'); await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 });
    ok(await page.evaluate(() => [...__app.G.w.signs.values()].join() === 'Наш дом' && __app.G.w.ents.some((e) => e.k === 'cart') && __app.G.w.ents.some((e) => e.k === 'cat' && e.tame)), `${name}: табличка, вагонетка и кошка на месте после перезагрузки`);
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  if (part('Фоторежим', true)) for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[6]])) {
    const { ctx, page } = await open(w, h, { acceptDownloads: true, hasTouch: w < 1300, deviceScaleFactor: 2 });
    await newWorld(page, 'island');
    await page.click('[data-act="menu"]'); await page.click('#sheet [data-act="photo"]'); await page.waitForTimeout(250);
    ok(await page.evaluate(() => ![...document.querySelectorAll('.g-top, .g-side, .g-left, .g-bot, .pad, #bppanel')].some((e) => e.getClientRects().length && getComputedStyle(e).display !== 'none' && !e.hidden)) && await page.isVisible('#phbar'), `${name}: кнопки спрятаны, видна только панель снимка`);
    ok(!(await clash(page)), `${name}: панель снимка на экране ${await clash(page)}`);
    await page.evaluate(() => { const r = document.getElementById('phR'); r.value = 17.8; r.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(300); ok(await page.innerText('#phT') === '17:45', `${name}: час на снимке свой (${await page.innerText('#phT')})`);
    const y0 = await page.evaluate(() => __app.CAM.yaw); await page.click('[data-act="phspin"]'); await page.waitForTimeout(1200); const y1 = await page.evaluate(() => __app.CAM.yaw); ok(Math.abs(y1 - y0) > 0.05, `${name}: облёт — камера идёт по кругу`); await page.click('[data-act="phspin"]'); await shot(page, 'v5-photo-' + name);
    await page.click('[data-act="phshot"]'); await page.waitForSelector('#sheet .shot'); await page.waitForTimeout(300);
    const im = await page.evaluate(async () => { const i = document.querySelector('#sheet .shot'); await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; const s = new Set(); for (let k = 0; k < d.length; k += 4) s.add(d[k] >> 4 << 8 | d[k + 1] >> 4 << 4 | d[k + 2] >> 4); return { w: i.naturalWidth, h: i.naturalHeight, colors: s.size }; });
    ok(im.w >= w && im.h >= h && im.colors > 8, `${name}: снимок ${im.w} × ${im.h}, не пустой (${im.colors} цветов)`); await shot(page, 'v5-shot-' + name);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#sheet [data-act="shotsave"]')]); ok(/\.jpg$/.test(dl.suggestedFilename()), `${name}: снимок скачивается (${dl.suggestedFilename()})`);
    await page.click('#sheet [data-act="close"]'); await page.click('[data-act="phx"]'); await page.waitForTimeout(250); ok(await page.isVisible('.g-top') && await page.evaluate(() => Math.abs(__app.ST.tod - 10) < 0.1), `${name}: после снимка всё как было`);
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  if (part('Палитра версии 5')) {
    const { ctx, page } = await open(393, 852, { colorScheme: 'dark' });
    await newWorld(page, 'flat');
    await page.click('[data-act="palette"]'); await page.waitForTimeout(300);
    const seen = () => page.evaluate(() => [...document.querySelectorAll('#sheet .pb')].filter((b) => b.offsetParent).map((b) => b.dataset.f || +b.dataset.id));
    let v = await seen(); ok(v.filter((x) => typeof x === 'string').join() === 'wool,concrete,carpet' && !v.includes(await page.evaluate(() => __app.BID.wool_red)), '48 цветов свёрнуты в три плитки');
    await page.fill('#palQ', 'красный ковёр'); await page.waitForTimeout(120); v = await seen(); ok(v.length === 2 && v.join() === await page.evaluate(() => [__app.BID.carpet_red, __app.BID.rug_red].join()), 'поиск находит отдельный цвет (' + v.join() + ')'); await page.fill('#palQ', '');
    await page.waitForTimeout(300); ok(await page.evaluate(() => { const b = document.getElementById('sheet').getBoundingClientRect(); const l = [...document.querySelectorAll('#sheet .pb img')].filter((i) => { const r = i.getBoundingClientRect(); return r.height && r.top < b.bottom && r.bottom > b.top; }); return l.length > 15 && l.every((i) => i.src.length > 200 && i.naturalWidth); }), 'у каждой плитки на экране есть картинка');
    await page.click('#sheet [data-act="favedit"]'); const id = await page.evaluate(() => __app.BID.bricks); await page.click(`#sheet .pb[data-id="${id}"] >> visible=true`); await shot(page, 'v5-fav'); await page.click('#sheet [data-act="close"]');
    await page.reload(); await page.waitForTimeout(300); if (await page.evaluate(() => __app.screen === 'home')) await page.click('[data-act="open"]'); await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 });
    await page.click('[data-act="palette"]'); await page.waitForTimeout(250); ok(await page.evaluate((id) => { const g = document.getElementById('favG'); return !!g && !!g.querySelector('[data-id="' + id + '"]'); }, id), '«Избранное» — вверху палитры и помнится'); await shot(page, 'v5-palette-dark');
    await page.click(`#favG .pb[data-id="${id}"]`); ok(await page.evaluate((id) => __app.ST.hotbar[__app.ST.slot] === id, id), 'касание в «Избранном» берёт блок');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  // ---------- версия 6 ----------
  if (part('Новые миры', true)) for (const [k, type] of each(QUICK ? ['winter'] : ['winter', 'desert', 'mount', 'isles', 'caves']).map((t, i) => [i, t])) {
    const { ctx, page } = await open(...(k % 2 ? [834, 1194] : [393, 852]), { live: true });
    await page.click('[data-act="new"]'); await page.waitForTimeout(250);
    const f = await page.evaluate(() => { const l = [...document.querySelectorAll('#sheet [data-act="ntype"]')], s = document.getElementById('sheet').getBoundingClientRect(); return { n: l.length, in: l.every((b) => { const r = b.getBoundingClientRect(); return r.left >= s.left && r.right <= s.right + 0.5 && r.height >= 44 && b.scrollWidth <= b.clientWidth + 1; }), wide: document.documentElement.scrollWidth <= innerWidth }; });
    ok(f.n === 7 && f.in && f.wide, `${type}: на выбор семь видов мира, всё помещается`); await shot(page, 'v6-new-' + type); await page.click('#sheet [data-act="close"]').catch(() => {}); await page.waitForTimeout(200);
    await newWorld(page, type, 'Мир ' + type); await page.waitForTimeout(600);
    ok(await page.evaluate((t) => __app.G.w.type === t, type), `${type}: мир создан`); await shot(page, 'v6-world-' + type);
    await page.click('[data-act="view"][data-v="walk"]'); await page.waitForTimeout(900);
    const p = await page.evaluate(() => { const c = __app.CAM.p, w = __app.G.w, B = __app.BL, at = (y) => B[__app.getId(w, Math.floor(c.x), Math.floor(c.y + y), Math.floor(c.z))]; return { y: c.y, free: [0.3, 1.3].every((y) => { const b = at(y); return !b || !b.id || b.shape || b.key === 'water'; }) }; });
    ok(p.free && p.y > 2, `${type}: в «Прогулке» стоим на земле, а не в стене (${p.y.toFixed(1)})`); await shot(page, 'v6-walk-' + type);
    const id = await page.evaluate(() => Array.from(__app.G.w.id).reduce((a, v, i) => (a * 31 + v * (i % 97)) % 1000003, 7)), n = await page.evaluate(() => __app.G.w.ents.length);
    await page.click('[data-act="home"]'); await page.waitForTimeout(500); await page.reload(); await page.waitForTimeout(400); await page.click('[data-act="open"]'); await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 30000 });
    ok(await page.evaluate(() => Array.from(__app.G.w.id).reduce((a, v, i) => (a * 31 + v * (i % 97)) % 1000003, 7)) === id && await page.evaluate(() => __app.G.w.ents.length) === n, `${type}: после перезапуска — тот же мир`);
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
  }

  if (part('Поезд, лодка, жители, музыка', true)) for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[3], SIZES[5]])) {
    const { ctx, page } = await open(w, h); await newWorld(page, 'flat', 'Город'); const Y = 20, low = h < 500;
    await page.evaluate((Y) => { const A = __app, B = A.BID, C = [], P = (x, y, z, k, m) => C.push([x, y, z, B[k], m || 0]);
      for (let x = 40; x <= 54; x++) { P(x, Y, 38, 'rail'); P(x, Y, 50, 'rail'); } for (let z = 39; z < 50; z++) { P(40, Y, z, 'rail'); P(54, Y, z, 'rail'); }
      for (let x = 42; x <= 52; x++) for (let z = 40; z <= 43; z++) P(x, Y - 1, z, 'water');
      P(44, Y, 47, 'piano', 4); P(47, Y, 47, 'musicbox', 4); P(50, Y, 46, 'bed_red', 4); P(50, Y, 45, 'bed_red', 4 | 16); A.editCells(C); }, Y);
    const at = async (x, y, z, d) => { await cam5(page, [x, y, z + (low ? 0.6 : 1)], d || (low ? 10 : 12), 0.75, 0); await page.waitForTimeout(250); await tap5(page, x, y, z); };
    const take = async (q, id) => { await page.click('[data-act="palette"]'); await page.waitForTimeout(250); await page.fill('#palQ', q); await page.waitForTimeout(120); await page.click(`#sheet .pb[data-id="${await page.evaluate((k) => __app.BID[k], id)}"] >> visible=true`); await page.waitForTimeout(250); };
    // разделы палитры
    await page.click('[data-act="palette"]'); await page.waitForTimeout(300); await page.click('#sheet [data-act="psec"][data-s="pets"]'); await page.waitForTimeout(250);
    const sec = await page.evaluate(() => ({ on: [...document.querySelectorAll('#sheet .pb')].filter((b) => b.offsetParent).map((b) => __app.BL[+b.dataset.id] && __app.BL[+b.dataset.id].key), pics: [...document.querySelectorAll('#sheet .pb img')].filter((i) => i.offsetParent).every((i) => i.naturalWidth > 0) }));
    ok(['man', 'woman', 'kid', 'cat'].every((k) => sec.on.includes(k)) && !sec.on.includes('stone') && sec.pics, `${name}: раздел палитры показывает только своё, с картинками (${sec.on.length})`); await shot(page, 'v6-psec-' + name); await page.click('#sheet [data-act="close"]'); await page.waitForTimeout(200);
    // поезд: паровозик и два вагона из палитры
    await take('паровозик', 'loco'); await at(44.5, Y + 0.06, 50.5); await take('вагонетка', 'cart'); await at(45.5, Y + 0.06, 50.5); await at(46.5, Y + 0.06, 50.5);
    ok(await page.evaluate(() => __app.G.w.ents.length === 3 && __app.trainCars(__app.G.w.ents[0]).length === 3), `${name}: паровозик и две вагонетки сцепились в поезд`);
    await at(45.5, Y + 0.45, 50.5); ok(await page.isVisible('[data-act="cartride"]') && !(await clash(page)), `${name}: панель поезда помещается ${await clash(page)}`); await shot(page, 'v6-train-' + name);
    await page.click('[data-act="cartride"]'); await page.waitForTimeout(1200); const t0 = await page.evaluate(() => [__app.CAM.p.x, __app.CAM.p.z]); await page.waitForTimeout(900); const t1 = await page.evaluate(() => [__app.CAM.p.x, __app.CAM.p.z]);
    ok(Math.hypot(t1[0] - t0[0], t1[1] - t0[1]) > 0.8 && !(await clash(page)), `${name}: едем в поезде (${Math.hypot(t1[0] - t0[0], t1[1] - t0[1]).toFixed(1)} клетки) ${await clash(page)}`); await shot(page, 'v6-trainride-' + name); await page.click('[data-act="stand"]'); await page.waitForTimeout(300);
    await page.evaluate(() => { __app.trainOf(__app.G.w.ents[0]).on = false; __app.setMode('orbit'); }); await page.waitForTimeout(700);
    // лодка
    await take('лодка', 'boat'); await at(47.5, Y - 0.1, 41.5); ok(await page.evaluate(() => __app.G.w.ents.some((e) => e.k === 'boat')), `${name}: лодка на воде`); await at(47.5, Y + 0.1, 41.5);
    ok(await page.isVisible('[data-act="boatride"]') && !(await clash(page)), `${name}: у лодки — «Сесть» ${await clash(page)}`); await page.click('[data-act="boatride"]'); await page.waitForTimeout(400); const b0 = await page.evaluate(() => { const e = __app.G.w.ents.find((q) => q.k === 'boat'); return [e.x, e.z]; });
    ok(await page.isVisible('#joyL') && !(await clash(page)), `${name}: в лодке — левый джойстик, ничего не наезжает ${await clash(page)}`); await padDrag(page, 'L', 30, 0, 1500); const b1 = await page.evaluate(() => { const e = __app.G.w.ents.find((q) => q.k === 'boat'); return [e.x, e.z]; });
    ok(Math.hypot(b1[0] - b0[0], b1[1] - b0[1]) > 0.7, `${name}: лодка плывёт джойстиком (${Math.hypot(b1[0] - b0[0], b1[1] - b0[1]).toFixed(1)})`); await shot(page, 'v6-boat-' + name); await page.click('[data-act="stand"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => { const c = __app.CAM.p, b = __app.BL[__app.getId(__app.G.w, Math.floor(c.x), Math.floor(c.y - 0.5), Math.floor(c.z))]; return !__app.ST.ride && !!b && b.key !== 'water'; }), `${name}: вышли на берег`); await page.evaluate(() => __app.setMode('orbit')); await page.waitForTimeout(700);
    // житель: поставить, поздороваться, наряд, ночью — спать
    await take('жительница', 'woman'); await at(46.5, Y, 45.5); ok(await page.evaluate(() => __app.G.w.ents.some((e) => e.k === 'woman')), `${name}: жительница поставлена`);
    const fp = await page.evaluate(() => { const e = __app.G.w.ents.find((q) => q.k === 'woman'); e.wait = 60; return [e.x, e.y, e.z]; }); await at(fp[0], fp[1] + 0.9, fp[2]); ok(await page.isVisible('[data-act="folktame"]') && !(await clash(page)), `${name}: жительница здоровается (${await page.innerText('#bppanel').then((t) => t.split('\n').slice(0, 2).join(': '))}) ${await clash(page)}`);
    await page.click('[data-act="folktame"]'); ok(await saved(page, 'woman'), `${name}: «Пойдём со мной» у жительницы сохраняется сразу`); await page.click('[data-act="folktame"]');
    const v0 = await page.evaluate(() => __app.G.w.ents.find((q) => q.k === 'woman').v); await page.click('[data-act="folkwear"]'); ok(await page.evaluate(() => __app.G.w.ents.find((q) => q.k === 'woman').v) !== v0, `${name}: наряд меняется`); await shot(page, 'v6-folk-' + name); await page.click('[data-act="ctxx"]').catch(() => {});
    const slept = await page.evaluate(() => { const e = __app.G.w.ents.find((q) => q.k === 'woman'); e.wait = 0; __app.setTod(23); for (let i = 0; i < 60 * 60 && e.st !== 'sleep'; i++) entsStep(__app.G.w, 1 / 60, null, { folk: true, night: true }); return e.st; }); ok(slept === 'sleep', `${name}: ночью ложится в кровать`); await cam5(page, [50.5, Y, 46.5], low ? 9 : 10, 0.8, 0); await page.waitForTimeout(400); await shot(page, 'v6-sleep-' + name); await page.evaluate(() => __app.setTod(12));
    // пианино: записать мелодию; шкатулка играет её
    await at(44.5, Y + 0.6, 47.5); await page.click('#sheet [data-act="recgo"]'); const keys = await page.$$('#piano .pk:not(.bk)'); for (const k of [0, 2, 4, 2, 0]) { const b = await keys[k].boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height * 0.85); await page.waitForTimeout(110); }
    ok(/5 нот/.test(await page.innerText('#pbar')), `${name}: пианино записывает (${(await page.innerText('#pbar')).split('\n')[0]})`); await page.click('#sheet [data-act="recstop"]'); await page.fill('#sgName', 'Наша песня'); await shot(page, 'v6-rec-' + name); await page.click('#sheet [data-act="takesave"]'); await page.waitForTimeout(150); ok(await page.evaluate(() => __app.songs().length === 1 && __app.songs()[0].n === 'Наша песня'), `${name}: мелодия сохранена`); await page.click('#sheet [data-act="close"]'); await page.waitForTimeout(250);
    await at(47.5, Y + 0.4, 47.5); ok(await page.isVisible('[data-act="mbpick"]') && !(await clash(page)), `${name}: панель шкатулки ${await clash(page)}`); await page.click('[data-act="mbpick"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => { const s = document.getElementById('sheet').getBoundingClientRect(); return [...document.querySelectorAll('#sheet .trow')].length === 8 && [...document.querySelectorAll('#sheet .trow button')].every((b) => { const r = b.getBoundingClientRect(); return r.height >= 44 && r.right <= s.right + 0.5; }); }), `${name}: в списке — своя и семь готовых мелодий`); await shot(page, 'v6-tunes-' + name);
    await page.click('#sheet [data-act="tpick"][data-k="m0"]'); await page.waitForTimeout(300); if (await page.isVisible('#sheet [data-act="close"]').catch(() => false)) await page.click('#sheet [data-act="close"]'); await page.waitForTimeout(200);
    if (!(await page.evaluate(() => __app.MUS.play.size))) await page.click('[data-act="mbplay"]'); await page.waitForTimeout(250); ok(await page.evaluate(() => __app.MUS.play.size === 1 && /Наша песня/.test(document.getElementById('bppanel').innerText)), `${name}: шкатулка играет свою мелодию`); await shot(page, 'v6-box-' + name);
    // всё на месте после перезагрузки
    await page.waitForTimeout(1900); await page.reload(); await page.waitForTimeout(400); if (await page.evaluate(() => __app.screen === 'home')) await page.click('[data-act="open"]'); await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 });
    ok(await page.evaluate(() => { const l = __app.G.w.ents, c = l.find((e) => e.k === 'cart'); return l.length === 5 && __app.trainCars(c).length === 3 && [...__app.G.w.signs.values()].some((t) => t.startsWith('Наша песня|')) && l.some((e) => e.k === 'woman' && e.bed); }), `${name}: поезд, лодка, жительница и мелодия на месте после перезагрузки`);
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
  }

  // ---------- версия 7 ----------
  const fits = (page) => page.evaluate(() => { // всё в окне помещается по ширине, кнопки не мельче 44 px
    const s = document.getElementById('sheet').getBoundingClientRect(), bad = [];
    for (const b of document.querySelectorAll('#sheet button, #sheet input')) { const r = b.getBoundingClientRect(); if (!r.width || b.closest('.opts.bsec, .bkf, .v3d')) continue; if (r.left < s.left - 0.5 || r.right > s.right + 0.5) bad.push((b.dataset.act || b.id) + ' сбоку'); if (r.height < 40) bad.push((b.dataset.act || b.id) + ' ' + Math.round(r.height) + 'px'); }
    if (document.documentElement.scrollWidth > innerWidth) bad.push('прокрутка вбок'); return [...new Set(bad)].slice(0, 5).join(', ');
  });
  const setup7 = (page, list) => page.evaluate(([list, Y]) => { __app.editCells(list.map(([x, y, z, k, m, t]) => { const c = [x, Y + y, z, __app.BID[k], m || 0]; if (t) c.push(t); return c; })); }, [list, 20]);

  if (part('Справочник версии 7', true)) for (const [name, w, h] of each(QUICK ? [SIZES[0], SIZES[3]] : [SIZES[0], SIZES[1], SIZES[2], SIZES[3], SIZES[5]])) {
    const { ctx, page } = await open(w, h, name === 'ipadpro11' ? { colorScheme: 'dark' } : {}); await newWorld(page, 'flat', 'Стройка');
    const vis = () => page.evaluate(() => [...document.querySelectorAll('#sheet .bpc')].filter((b) => !b.hidden).map((b) => b.dataset.id));
    const t0 = Date.now(); await page.click('[data-act="book"]'); await page.waitForSelector('#sheet .bpc'); const ms = Date.now() - t0; ok(ms < 2500, `${name}: справочник открылся за ${ms} мс`); await bookFull(page); await page.waitForTimeout(300);
    const all = await vis(); ok(all.length >= 240, `${name}: в справочнике ${all.length} построек`); ok(!(await fits(page)), `${name}: справочник помещается ${await fits(page)}`); await shot(page, 'v7-book-' + name);
    await page.click('#sheet [data-act="bsize"][data-s="s"]'); const small = await vis(); await page.click('#sheet [data-act="bsize"][data-s="xl"]'); const xl = await vis(); ok(small.length > 10 && xl.length > 20 && small.every((q) => !xl.includes(q)), `${name}: фильтр размера (${small.length} маленьких, ${xl.length} гигантов)`); await page.click('#sheet [data-act="bsize"][data-s=""]');
    await page.click('#sheet [data-act="bcoll"][data-s="winter"]'); const win = await vis(), low = await page.evaluate(() => { const s = document.getElementById('sheet'), y = s.scrollTop, r = [...document.querySelectorAll('#sheet .bpc')].find((b) => !b.hidden).getBoundingClientRect(); return [y, Math.round(s.getBoundingClientRect().bottom - r.top)]; }); ok(low[0] === 0 && low[1] > 90, `${name}: постройки видны сразу, без прокрутки (${low[1]} px)`); await page.evaluate(() => { document.getElementById('sheet').scrollTop = 220; });  ok(win.length === 11 && win.includes('q_winter'), `${name}: подборка «Зима» (${win.length})`); await page.waitForTimeout(700); await bookFull(page);
    ok(await page.evaluate(() => { const s = document.getElementById('sheet').getBoundingClientRect(), l = [...document.querySelectorAll('#sheet .bpc img')].filter((i) => { const r = i.getBoundingClientRect(); return r.height && r.top < s.bottom && r.bottom > s.top; }); return l.length > 0 && l.every((i) => i.naturalWidth > 0); }), `${name}: у построек на экране есть картинки`); await page.click('#sheet [data-act="bcoll"][data-s="winter"]'); ok((await vis()).length === all.length, `${name}: второе касание снимает подборку`);
    // постройка со всех сторон
    await page.fill('#bpQ', 'коттедж'); await page.waitForTimeout(150); await page.click('#sheet .bpc[data-id="cottage"]'); await page.waitForTimeout(500); ok(!(await fits(page)), `${name}: окно постройки помещается ${await fits(page)}`);
    const pic = async () => { await page.evaluate(() => { PV.spin = false; }); await page.waitForTimeout(150); return (await page.locator('#v3d').screenshot()).toString('base64'); }; // холст WebGL читаем снимком экрана
    const a0 = await pic(), bx = await page.locator('#v3d').boundingBox(); await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.mouse.down(); await page.mouse.move(bx.x + bx.width / 2 + 70, bx.y + bx.height / 2 + 6, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(250); const a1 = await pic(); ok(a0.length > 9000 && a0 !== a1, `${name}: постройка нарисована и крутится`);
    await page.click('#sheet [data-act="bpsty"][data-s="winter"]'); await page.waitForTimeout(250); const a2 = await pic(); ok(a2 !== a1 && await page.innerText('#v3t') !== 'Коттедж', `${name}: стиль меняет дом: «${await page.innerText('#v3t')}»`); await shot(page, 'v7-bp-' + name);
    await page.click('#sheet [data-act="book7"]'); await page.waitForTimeout(250); ok(await page.inputValue('#bpQ') === 'коттедж', `${name}: «К списку» помнит, что искали`);
    // конструктор: поменять всё по разу, случайный, в «Мои», построить целиком
    await page.click('#sheet [data-act="gen"]'); await page.waitForTimeout(350); ok(!(await fits(page)), `${name}: конструктор помещается ${await fits(page)}`); const g0 = await pic();
    await page.click('#sheet [data-act="gensty"][data-s="brick"]'); await page.click('#sheet [data-act="genroof"][data-s="1"]'); await page.click('#sheet [data-act="genstep"][data-k="f"][data-d="1"]'); await page.click('#sheet [data-act="genx"][data-s="garage"]'); await page.waitForTimeout(250); ok(await pic() !== g0 && await page.evaluate(() => UI.gen.f === 3 && UI.gen.r === 1 && UI.gen.s === 'brick' && !!(UI.gen.x & GX.garage)), `${name}: стиль, крыша, этаж и гараж меняются`); await shot(page, 'v7-gen-' + name);
    await page.click('#sheet [data-act="genrnd"]'); await page.click('#sheet [data-act="genvar"]'); await page.click('#sheet [data-act="gensave"]'); ok(await page.evaluate(() => mineList().length === 1), `${name}: дом — в «Мои»`);
    const gid = await page.evaluate(() => genId(UI.gen)); await page.click('#sheet .gn [data-act="bp"]'); await page.waitForTimeout(400); await page.click('[data-act="bpgo"]'); await page.waitForTimeout(150); await page.click('[data-act="bpfl"]'); await page.waitForTimeout(100); await page.click('[data-act="bpfill"][data-d="all"]'); await page.waitForTimeout(500); ok(await page.evaluate((g) => bpGet(g).cells.length > 150 && __app.bpLeft() === 0, gid), `${name}: случайный дом построен целиком`); await shot(page, 'v7-genbuilt-' + name);
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
  }

  if (part('Гигант и квартал с жителями', true)) for (const [id, name, w, h] of each(QUICK ? [['q_street', ...SIZES[0]]] : [['citadel', ...SIZES[2]], ['q_street', ...SIZES[0]], ['q_port', ...SIZES[6]], ['q_funfair', ...SIZES[1]]])) {
    const { ctx, page } = await open(w, h); await newWorld(page, 'flat', 'Большое'); await page.click('[data-act="book"]'); await page.waitForTimeout(250); await pickBp(page, id); await page.waitForTimeout(400); await page.click('[data-act="bpgo"]'); await page.waitForTimeout(200); ok(!(await clash(page)), `${name}: ${id} — панель стройки ${await clash(page)}`); await page.click('[data-act="bpfl"]'); await page.waitForTimeout(100);
    const t = Date.now(); await page.click('[data-act="bpfill"][data-d="all"]'); await page.waitForFunction(() => __app.bpLeft() === 0 || !G.bp, null, { timeout: 9000 }); const ms = Date.now() - t; ok(ms < 6000, `${id}: достроено за ${ms} мс`); await page.waitForTimeout(700);
    const st = await page.evaluate((id) => { const d = bpGet(id); return { n: __app.G.w.ents.length, want: d.items.length, folk: d.items.filter((c) => FOLK[BL[c[3]].key]).length }; }, id); ok(st.n >= st.want * 0.95 && st.folk > 3, `${id}: заселились ${st.n} из ${st.want}`); await shot(page, 'v7-big-' + id);
    const h0 = await page.evaluate(() => Array.from(__app.G.w.id).reduce((a, v, i) => (a * 31 + v * (i % 97)) % 1000003, 7)); await page.waitForTimeout(1900); await page.reload(); await page.waitForTimeout(400); if (await page.evaluate(() => __app.screen === 'home')) await page.click('[data-act="open"]'); await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 30000 });
    ok(await page.evaluate(() => Array.from(__app.G.w.id).reduce((a, v, i) => (a * 31 + v * (i % 97)) % 1000003, 7)) === h0 && await page.evaluate(() => __app.G.w.ents.length) === st.n, `${id}: после перезагрузки всё на месте`); ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
  }

  if (part('Механизмы версии 7', true)) for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[3], SIZES[5]])) {
    const { ctx, page } = await open(w, h); await newWorld(page, 'flat', 'Механизмы'); const Y = 20, low = h < 500, L = [];
    for (let x = 40; x < 47; x++) for (let y = 0; y < 3; y++) L.push([x, y, 30, 'whitebricks']); L.push([41, 1, 31, 'codelock', 4], [41, 0, 31, 'lamp'], [43, 1, 31, 'clockboard', 4], [40, 0, 40, 'radio_tx', 2], [43, 0, 40, 'radio_rx', 2 | 64], [46, 0, 40, 'colorlamp', 0], [48, 0, 74, 'carousel', 4], [20, 0, 60, 'cable', 4], [50, 0, 62, 'cable', 4], [44, 0, 34, 'lamp'], [44, 1, 34, 'motion', 2]);
    for (let k = 0; k < 5; k++) { L.push([60, k, 45 - k, 'escalator', 4]); for (let y = 0; y < k; y++) L.push([60, y, 45 - k, 'stone']); } for (let y = 0; y < 5; y++) L.push([60, y, 40, 'stone'], [60, y, 39, 'stone']); await setup7(page, L);
    const at = async (x, y, z, d) => { await cam5(page, [x, y, z + (low ? 0.6 : 1)], d || (low ? 9 : 11), 0.55, 0); await page.waitForTimeout(250); await tap5(page, x, y, z); };
    const lit = (x, y, z) => page.evaluate(([x, y, z]) => !!(getMeta(G.w, x, y, z) & ON), [x, y, z]);
    // замок: придумать код, неверный, верный
    await at(41.5, Y + 1.5, 31.2); ok(await page.isVisible('#sheet .keys') && !(await fits(page)), `${name}: кодовый замок — цифры на экране ${await fits(page)}`); await shot(page, 'v7-code-' + name); const code = async (s) => { for (const k of s) { await page.click('#sheet [data-act="cdk"][data-d="' + k + '"]'); await page.waitForTimeout(40); } await page.waitForTimeout(500); };
    await code('2580'); await at(41.5, Y + 1.5, 31.2); await code('1111'); ok(!(await lit(41, Y, 31)) && await page.isVisible('#sheet .keys'), `${name}: неверный код не открывает`); await code('2580'); ok(await lit(41, Y, 31), `${name}: верный — даёт ток`);
    // табло: свой текст
    await at(43.5, Y + 1.5, 31.2); await page.fill('#sgT', 'Привет'); await page.click('#sheet [data-act="signok"]'); ok(await page.evaluate((Y) => G.w.signs.get(idx(43, Y + 1, 31)) === 'Привет', Y), `${name}: на табло — свой текст`);
    // радио: канал приёмника и передатчика
    await at(43.5, Y + 0.3, 40.5); ok(await page.isVisible('[data-act="setradio"]') && !(await clash(page)), `${name}: панель радио ${await clash(page)}`); await page.click('[data-act="setradio"][data-d="0"]'); ok(await page.evaluate((Y) => var2(getMeta(G.w, 43, Y, 40)) === 0, Y), `${name}: канал меняется`); await shot(page, 'v7-radio-' + name); await page.click('[data-act="ctxx"]').catch(() => {});
    await at(46.5, Y + 0.7, 40.5); ok(await page.isVisible('[data-act="setlamp"]') && !(await clash(page)), `${name}: панель цветной лампы ${await clash(page)}`); await page.click('[data-act="setlamp"][data-d="5"]'); ok(await page.evaluate((Y) => (getMeta(G.w, 46, Y, 40) & FMASK) === 5 && !!(getMeta(G.w, 46, Y, 40) & ON), Y), `${name}: лампа горит выбранным цветом`); await page.click('[data-act="ctxx"]').catch(() => {});
    await at(60.5, Y + 2.6, 43.5); ok(await page.isVisible('[data-act="setesc"]') && !(await clash(page)), `${name}: панель эскалатора ${await clash(page)}`); await page.click('[data-act="setesc"][data-d="1"]'); ok(await page.evaluate((Y) => [0, 1, 2, 3, 4].every((k) => var2(getMeta(G.w, 60, Y + k, 45 - k)) === 1), Y), `${name}: весь эскалатор едет вниз`); await page.click('[data-act="ctxx"]').catch(() => {});
    // карусель: пустить, прокатиться, сойти
    await cam5(page, [48.5, Y + 2, 74.5], low ? 13 : 17, 0.45, 0.3); await page.waitForTimeout(250); await tap5(page, 48.5, Y + 5.1, 74.5); ok(await lit(48, Y, 74) && await page.isVisible('[data-act="rideme"]') && !(await clash(page)), `${name}: карусель поехала, панель на экране ${await clash(page)}`); await page.click('[data-act="rideme"]'); await page.waitForTimeout(1500);
    const p0 = await page.evaluate(() => [CAM.p.x, CAM.p.z]); await page.waitForTimeout(900); const p1 = await page.evaluate(() => [CAM.p.x, CAM.p.z]); ok(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 0.25 && !(await clash(page)), `${name}: катаемся (${Math.hypot(p1[0] - p0[0], p1[1] - p0[1]).toFixed(1)}) ${await clash(page)}`); await shot(page, 'v7-ride-' + name); await page.click('[data-act="stand"]'); await page.waitForTimeout(400); ok(await page.evaluate((Y) => !ST.ride && Math.abs(CAM.p.y - Y) < 0.6, Y), `${name}: сошли на землю`);
    // датчик движения видит вас в прогулке
    await page.evaluate((Y) => Object.assign(CAM.p, { x: 46.5, y: Y + 0.01, z: 34.5, vx: 0, vy: 0, vz: 0 }), Y); await page.waitForTimeout(700); ok(await lit(44, Y, 34), `${name}: датчик движения зажёг лампу, когда подошли`); await page.evaluate(() => __app.setMode('orbit')); await page.waitForTimeout(700);
    // канатка: сесть и ехать
    await at(20.5, Y + 1.5, 60.5); ok(await page.isVisible('[data-act="cablego"]') && !(await clash(page)), `${name}: станция канатки ${await clash(page)}`); await page.click('[data-act="cablego"]'); await page.waitForTimeout(6500); ok(await page.evaluate((Y) => ST.ride && ST.ride.kind === 'cable' && CAM.p.x > 20.8, Y), `${name}: едем в кабинке`); await shot(page, 'v7-cable-' + name);
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
  }

  // ---------- версия 8: управление ----------
  // настоящие касания (через протокол браузера): pts — [[x, y], …]
  const fingers = async (page) => { const c = await page.context().newCDPSession(page); return (type, pts) => c.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: (pts || []).map((q, i) => ({ x: q[0], y: q[1], id: i })) }); };
  const V = (page) => page.evaluate(() => ({ yaw: CAM.yaw, pitch: CAM.pitch, dist: CAM.dist, t: CAM.t.slice(), o: G.bp && G.bp.o && G.bp.o.slice(), n: G.undo.length, slot: ST.slot, hb: ST.hotbar.slice(), mode: CAM.mode, p: [CAM.p.x, CAM.p.y, CAM.p.z] }));
  const near = (a, b, e) => a.every((v, i) => Math.abs(v - b[i]) < e);
  if (part('Прицел с лупой, пипетка, щипок', true)) for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[3], SIZES[5]])) {
    const { ctx, page } = await open(w, h);
    await newWorld(page, 'flat');
    ok(await page.evaluate(() => CAM.dist <= 61), `${name}: новый мир открывается близко (${Math.round((await V(page)).dist)})`);
    await cam5(page, [48, 20, 48], 40, 0.9, 0.5); await page.waitForTimeout(250);
    const F = await fingers(page), hm = Math.round(h * 0.45), xm = Math.round(w * 0.5);
    // удержание: лупа; ведём палец; отпустили — блок там, где показывала лупа, а не там, где начали
    await F('Start', [[xm, hm]]); await page.waitForTimeout(480);
    const l1 = await page.evaluate(() => { const c = document.getElementById('loupe'), r = c.getBoundingClientRect(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < d.length; i += 404) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return { on: document.getElementById('game').classList.contains('aiming'), vis: getComputedStyle(c).visibility, n: s.size, r: [r.left, r.top, r.right, r.bottom], nb: ST.hotbar[0] }; });
    ok(l1.on && l1.vis === 'visible' && l1.n > 8, `${name}: подержали палец — лупа с миром внутри (${l1.n} цветов)`);
    ok(l1.r[0] >= 0 && l1.r[1] >= 0 && l1.r[2] <= w && l1.r[3] <= h && !(xm > l1.r[0] && xm < l1.r[2] && hm > l1.r[1] && hm < l1.r[3]), `${name}: лупа на экране и не под пальцем`);
    const q1 = [xm + 46, hm + 22];
    await F('Move', [[xm + 20, hm + 10]]); await F('Move', [q1]); await page.waitForTimeout(200);
    const c1 = await page.evaluate((q) => { const a = planAt(q[0], q[1], false); return a.r.changes[0].slice(0, 3); }, q1);
    await shot(page, 'v8-loupe-' + name);
    const n0 = (await V(page)).n;
    ok(await page.evaluate(() => G.undo.length === 0 && !ST.pointers.size === false), `${name}: пока палец на экране — ничего не поставлено`);
    await F('End'); await page.waitForTimeout(200);
    ok((await V(page)).n === n0 + 1 && await page.evaluate((c) => getId(G.w, c[0], c[1], c[2]) === BID.planks_oak, c1), `${name}: отпустили — блок в той клетке, что была под лупой (${c1})`);
    ok(await page.evaluate(() => !document.getElementById('game').classList.contains('aiming') && ST.hotbar[ST.slot] === BID.planks_oak), `${name}: лупа ушла, блок в руке прежний`);
    // «Отмена» внизу и второй палец — передумали
    await F('Start', [[xm, hm]]); await page.waitForTimeout(450);
    const ax = await page.evaluate(() => { const r = document.getElementById('aimx').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await F('Move', [[xm, hm + 60]]); await F('Move', [ax]); await page.waitForTimeout(120); await shot(page, 'v8-aim-cancel-' + name);
    await F('End'); await page.waitForTimeout(120);
    ok((await V(page)).n === n0 + 1, `${name}: отпустили на «Отмена» — ничего не поставлено`);
    await F('Start', [[xm, hm]]); await page.waitForTimeout(450); await F('Start', [[xm, hm], [xm + 80, hm]]); await page.waitForTimeout(60); await F('End'); await page.waitForTimeout(450);
    ok((await V(page)).n === n0 + 1 && await page.evaluate(() => !document.getElementById('game').classList.contains('aiming')), `${name}: второй палец отменяет прицел`);
    // пипетка
    await page.click('#bPick'); ok(await page.evaluate(() => ST.pick), `${name}: пипетка включена`);
    const g = await proj(page, 44.5, 20, 45.5); await page.touchscreen.tap(g[0], g[1]); await page.waitForTimeout(450);
    ok(await page.evaluate(() => !ST.pick && ST.hotbar[ST.slot] === BID.grass) && (await V(page)).n === n0 + 1, `${name}: пипетка взяла траву, мир не изменился`);
    // щипок и сдвиг: место под пальцами остаётся под пальцами
    const P = [Math.round(w * 0.3), Math.round(h * 0.4)], at = (q) => page.evaluate((q) => grabAt(q[0], q[1]), q);
    const A = await at(P), d0 = (await V(page)).dist;
    await F('Start', [[P[0] - 20, P[1]], [P[0] + 20, P[1]]]); for (let k = 1; k <= 8; k++) await F('Move', [[P[0] - 20 - k * 4, P[1]], [P[0] + 20 + k * 4, P[1]]]); await page.waitForTimeout(80);
    const B = await at(P), d1 = (await V(page)).dist;
    ok(d1 < d0 * 0.6 && near(A, B, 0.5), `${name}: щипок приближает туда, где пальцы (${d0.toFixed(0)} → ${d1.toFixed(0)}, сдвиг ${Math.hypot(A[0] - B[0], A[2] - B[2]).toFixed(2)})`);
    const P2 = [P[0] + 60, P[1] + 40]; for (let k = 1; k <= 6; k++) await F('Move', [[P[0] - 52 + k * 10, P[1] + k * 40 / 6], [P[0] + 52 + k * 10, P[1] + k * 40 / 6]]); await page.waitForTimeout(80);
    const Cc = await at(P2); ok(near(A, Cc, 0.6), `${name}: два пальца несут мир точно за собой (${Math.hypot(A[0] - Cc[0], A[2] - Cc[2]).toFixed(2)})`);
    await F('End'); await page.waitForTimeout(200);
    // камеру выше и ниже
    const y0 = (await V(page)).t[1]; const up = await page.evaluate(() => { const r = document.getElementById('bUp').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await F('Start', [up]); await page.waitForTimeout(500); await F('End');
    const y1 = (await V(page)).t[1]; ok(y1 > y0 + 1.5, `${name}: ▲ поднимает камеру (${y0.toFixed(1)} → ${y1.toFixed(1)})`);
    ok(page.errs.length === 0, `${name}: без ошибок JS ${page.errs.join('; ')}`);
    await ctx.close();
  }
  if (part('Кнопки на экране (v8)', true)) for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[2], SIZES[3], SIZES[4], SIZES[5], ['smallland', 640, 360]])) {
    const { ctx, page } = await open(w, h);
    await newWorld(page, 'flat'); await cam5(page, [48, 20, 48], 40, 0.9, 0.5);
    for (const [tag, pad, lefty] of [['', 1, false], ['больше, левша', 2, true], ['меньше', 0, false], ['больше', 2, false]]) {
      await page.evaluate(([p, l]) => { CTL.pad = p; CTL.lefty = l; ctlSave(); }, [pad, lefty]);
      const bad = [];
      const see = async (k) => { await page.waitForTimeout(120); const c = await clash(page), cut = await page.evaluate(() => { const e = document.querySelector('#bppanel .bt small'); return e && e.getClientRects().length && e.scrollWidth > e.clientWidth + 1 ? e.textContent : ''; }); if (c) bad.push(k + ': ' + c); if (cut) bad.push(k + ': обрезано «' + cut + '»'); };
      await see('макет');
      await page.evaluate(() => setMode('walk')); await see('прогулка');
      if (tag === 'больше, левша' || !tag) await shot(page, 'v8-walk-' + name + (tag ? '-lefty' : ''));
      await page.evaluate(() => toggleFly()); await see('полёт');
      await page.evaluate(() => { bpStart('cottage'); bpAt(48, 19, 40); UI.fine = UI.more = UI.fill = false; uiBp(); uiMode(); }); await see('прогулка с заготовкой');
      await page.evaluate(() => { UI.fine = true; uiBp(); uiMode(); }); await see('прогулка, «Точно»');
      await page.evaluate(() => { setMode('orbit'); UI.fine = false; uiBp(); }); await see('заготовка');
      const top0 = await page.evaluate(() => document.getElementById('bppanel').getBoundingClientRect().height);
      if (w <= 520 && top0 > 70) bad.push('панель заготовки не в одну строку: ' + top0);
      await page.evaluate(() => { UI.fine = true; uiBp(); }); await see('«Точно»');
      await page.evaluate(() => { G.bp.placed = true; UI.fine = false; bpRefresh(); }); await see('стройка');
      await page.evaluate(() => { UI.more = true; uiBp(); }); await see('стройка, «Ещё»');
      if (!tag) await shot(page, 'v8-more-' + name);
      await page.evaluate(() => { UI.fine = true; uiBp(); }); await see('стройка, «Точно»');
      await page.evaluate(() => { UI.fine = UI.more = false; UI.fill = true; uiBp(); }); await see('стройка, «Достроить»');
      await page.evaluate(() => { UI.fill = false; onAct('bpx', { dataset: {} }); });
      ok(!bad.length, `${name}, джойстики ${tag || 'обычные'}: ничего не наезжает ${bad.join(' | ')}`);
    }
    ok(page.errs.length === 0, `${name}: без ошибок JS ${page.errs.join('; ')}`);
    await ctx.close();
  }
  if (part('Заготовку тащат пальцем', true)) for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[3], SIZES[6]])) {
    const touch = w < 1300, { ctx, page } = await open(w, h, { hasTouch: touch });
    await newWorld(page, 'flat'); await cam5(page, [48, 20, 48], 45, 0.9, 0.4); await page.waitForTimeout(200);
    const F = touch ? await fingers(page) : null;
    const drag = async (a, b) => { if (touch) { await F('Start', [a]); for (let k = 1; k <= 8; k++) await F('Move', [[a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8]]); await page.waitForTimeout(60); await F('End'); } else { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move(...b, { steps: 8 }); await page.mouse.up(); } await page.waitForTimeout(250); };
    await page.click('[data-act="book"]'); await page.waitForTimeout(250); await pickBp(page, 'cottage'); await page.waitForTimeout(500);
    const a0 = await V(page), c0 = await proj(page, a0.o[0] + 4.5, a0.o[1] + 1, a0.o[2] + 4.5), to = [c0[0] + 60, c0[1] + 70];
    await drag(c0, to);
    const a1 = await V(page), want = await proj(page, a0.o[0] + 4.5, a0.o[1] + 1, a0.o[2] + 4.5);
    ok(a1.o[0] !== a0.o[0] || a1.o[2] !== a0.o[2], `${name}: постройка поехала за пальцем (${a0.o} → ${a1.o})`);
    ok(a1.yaw === a0.yaw && a1.pitch === a0.pitch && near(a1.t, a0.t, 0.001), `${name}: камера при этом стоит`);
    const c1 = await proj(page, a1.o[0] + 4.5, a1.o[1] + 1, a1.o[2] + 4.5); ok(Math.hypot(c1[0] - to[0], c1[1] - to[1]) < 30, `${name}: постройка под пальцем (мимо на ${Math.round(Math.hypot(c1[0] - to[0], c1[1] - to[1]))} px)`);
    ok(a1.o[1] === a0.o[1] && await page.evaluate(() => G.ghost.size > 100 && !R.ghostOff), `${name}: стоит на земле, подсказка пересчитана`);
    await shot(page, 'v8-bpdrag-' + name);
    // касание самой постройки её не двигает, касание земли — ставит туда, мимо постройки — вращает камеру
    if (touch) await page.touchscreen.tap(c1[0], c1[1]); else await page.mouse.click(c1[0], c1[1]);
    await page.waitForTimeout(450); ok(near((await V(page)).o, a1.o, 0.1), `${name}: коснулись постройки — осталась на месте`);
    const free = await page.evaluate(() => { for (let y = 120; y < innerHeight - 280; y += 20) for (let x = 90; x < innerWidth - 90; x += 20) if (!bpGrab(x, y) && hitAt(x, y, true).hit) return [x, y]; return null; });
    await drag(free, [free[0] + 50, free[1]]); const a2 = await V(page); ok(near(a2.o, a1.o, 0.1) && Math.abs(a2.yaw - a1.yaw) > 0.1, `${name}: потянули мимо постройки — вращается камера`);
    // высота, поднятая стрелкой, сохраняется, пока тащат
    await page.evaluate(() => { bpNudge('u'); bpNudge('u'); }); const a3 = await V(page), c3 = await proj(page, a3.o[0] + 4.5, a3.o[1] + 1, a3.o[2] + 4.5); await drag(c3, [c3[0] - 50, c3[1] + 20]); const a4 = await V(page);
    ok(a4.o[1] === a3.o[1] && a4.o[1] === a1.o[1] + 2 && !near(a4.o, a3.o, 0.1), `${name}: поднятая постройка остаётся поднятой`);
    // поворот — вокруг середины
    const r0 = await page.evaluate(() => [G.bp.o[0] + G.bp.size[0] / 2, G.bp.o[2] + G.bp.size[2] / 2]); await page.click('[data-act="bprot"]'); const r1 = await page.evaluate(() => [G.bp.o[0] + G.bp.size[0] / 2, G.bp.o[2] + G.bp.size[2] / 2]); ok(near(r0, r1, 1.01), `${name}: повернулась на месте`);
    // большая постройка тащится сдвигом, потом пересчитывается
    await page.evaluate(() => { bpStart('citadel'); CAM.dist = 90; CAM.t = [48, 20, 48]; need(); bpAt(48, 19, 48); }); await page.waitForTimeout(700);
    const b0 = await V(page); await drag([w / 2, h * 0.45], [w / 2 + 40, h * 0.45 + 10]); const b1 = await V(page);
    ok(!near(b1.o, b0.o, 0.1) && await page.evaluate(() => !R.ghostOff && G.bp.cells.length > 5000 && G.ghost.size > 5000), `${name}: крепость тоже тащится (${b0.o} → ${b1.o})`);
    ok(page.errs.length === 0, `${name}: без ошибок JS ${page.errs.join('; ')}`);
    await ctx.close();
  }
  if (part('Прогулка с прицелом (v8)', true)) for (const [name, w, h] of each(QUICK ? [SIZES[0]] : [SIZES[0], SIZES[1], SIZES[3]])) {
    const { ctx, page } = await open(w, h);
    await newWorld(page, 'flat');
    // дом 5 × 5 с крышей: смотрели внутрь — окажемся внутри
    await page.evaluate(() => { const L = []; for (let x = 45; x <= 51; x++) for (let z = 45; z <= 51; z++) { L.push([x, 24, z, BID.planks_oak, 0]); if (x === 45 || x === 51 || z === 45 || z === 51) for (let y = 20; y < 24; y++) L.push([x, y, z, BID.bricks, 0]); } editCells(L); CAM.t = [48, 21, 48]; setMode('walk'); });
    await page.waitForTimeout(500);
    let v = await V(page); ok(v.p[1] < 21 && v.p[0] > 46 && v.p[0] < 51, `${name}: из макета попали внутрь дома, а не на крышу (y ${v.p[1].toFixed(1)})`);
    // прицел и кнопки
    await page.evaluate(() => { CAM.p.x = 40.5; CAM.p.z = 40.5; CAM.p.y = 20; CAM.wyaw = 0; CAM.wpitch = -0.7; need(); }); await page.waitForTimeout(350);
    ok(await page.isVisible('#cross') && await page.isVisible('#bPut') && await page.isVisible('#bBrk'), `${name}: прицел и кнопки «Поставить» и «Сломать» на экране`);
    const F = await fingers(page), mid = (id) => page.evaluate((id) => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id);
    const put = await mid('bPut'), brk = await mid('bBrk'), n0 = await count(page, 'planks_oak');
    await F('Start', [put]); await page.waitForTimeout(120); ok(await page.evaluate(() => !!R.prev && R.prev.kind === 'ok'), `${name}: держим «Поставить» — видно, что встанет`); await shot(page, 'v8-walkput-' + name);
    await F('Move', [[put[0] - 90, put[1] - 60]]); await page.waitForTimeout(60); await F('End'); await page.waitForTimeout(80); ok(await count(page, 'planks_oak') === n0, `${name}: увели палец с кнопки — ничего`);
    await F('Start', [put]); await page.waitForTimeout(60); await F('End'); await page.waitForTimeout(150); ok(await count(page, 'planks_oak') === n0 + 1, `${name}: «Поставить» ставит туда, куда смотрит прицел`);
    await F('Start', [brk]); await page.waitForTimeout(120); ok(await page.evaluate(() => !!R.prev && R.prev.kind === 'break'), `${name}: «Сломать» подсвечивает блок`); await F('End'); await page.waitForTimeout(150); ok(await count(page, 'planks_oak') === n0, `${name}: «Сломать» ломает`);
    // дверь под прицелом: рука
    await page.evaluate(() => { editCells([[40, 20, 38, BID.lever, 2 | 0]]); CAM.wpitch = -0.6; editCells([[40, 20, 38, BID.lamp, 0]]); editCells([[40, 21, 38, BID.lever, 2]]); CAM.p.x = 40.5; CAM.p.z = 40.8; CAM.wyaw = 0; CAM.wpitch = Math.atan2(21.3 - 21.62, 2.3); need(); }); await page.waitForTimeout(350);
    ok(await page.evaluate(() => ST.crossHand && document.getElementById('bPut').dataset.k === 'hand'), `${name}: на рычаге «Поставить» становится рукой`); await shot(page, 'v8-hand-' + name);
    await F('Start', [put]); await page.waitForTimeout(60); await F('End'); await page.waitForTimeout(200); ok(await page.evaluate(() => (G.w.meta[idx(40, 21, 38)] & ON) !== 0), `${name}: рука нажимает рычаг`);
    // бег: джойстик за край
    const run = async (dy) => { await page.evaluate(() => { CAM.p.x = 20.5; CAM.p.z = 80.5; CAM.p.y = 20; CAM.p.vx = CAM.p.vz = 0; CAM.wyaw = 0; CAM.wpitch = -0.1; }); const z0 = (await V(page)).p[2]; await padDrag(page, 'L', 0, dy, 1200); return z0 - (await V(page)).p[2]; };
    const s1 = await run(-34), s2 = await run(-70); ok(s1 > 1.5 && s2 > s1 * 1.35, `${name}: джойстик за край — бег (${s1.toFixed(1)} и ${s2.toFixed(1)} блока)`);
    // в макет и обратно — туда же
    await page.waitForTimeout(500); const p0 = await V(page); await page.evaluate(() => { CAM.wyaw = 1; CAM.wpitch = -0.3; }); await page.click('[data-act="view"][data-v="orbit"]'); await page.waitForTimeout(200);
    await cam5(page, (await V(page)).t, 14, 0.6, 2); await page.waitForTimeout(150); await page.click('[data-act="view"][data-v="walk"]'); await page.waitForTimeout(200);
    const p1 = await V(page); ok(near(p0.p, p1.p, 0.1) && await page.evaluate(() => CAM.wyaw === 1), `${name}: вернулись в прогулку на то же место`);
    await page.click('[data-act="view"][data-v="orbit"]'); await page.waitForTimeout(150); ok(Math.abs((await V(page)).dist - 14) < 0.01, `${name}: приближение макета не сбилось`);
    await page.evaluate(() => { CAM.t = [70, 20, 70]; }); await page.click('[data-act="view"][data-v="walk"]'); await page.waitForTimeout(200); v = await V(page); ok(Math.hypot(v.p[0] - 70.5, v.p[2] - 70.5) < 1, `${name}: макет увезли — встали там, куда смотрели`);
    ok(page.errs.length === 0, `${name}: без ошибок JS ${page.errs.join('; ')}`);
    await ctx.close();
  }
  if (part('Нижняя панель и настройки управления (v8)')) {
    const { ctx, page } = await open(393, 852);
    await newWorld(page, 'flat');
    const again = async () => { await page.reload(); await page.waitForTimeout(400); if (await page.evaluate(() => __app.screen === 'home')) await page.click('[data-act="open"]'); await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 }); await page.waitForTimeout(200); };
    const F = await fingers(page), slot = (k) => page.evaluate((k) => { const r = document.querySelector('[data-slot="' + k + '"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, k);
    ok(await page.evaluate(() => { const h = document.getElementById('hotbar'); return h.scrollWidth > h.clientWidth + 100 && document.querySelectorAll('.slot').length === 9; }), 'девять блоков, панель листается');
    const s3 = await slot(3); await F('Start', [s3]); for (let k = 1; k <= 10; k++) await F('Move', [[s3[0] - k * 14, s3[1]]]); await F('End'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.getElementById('hotbar').scrollLeft > 60 && !ST.pins.size), 'палец листает панель вбок, ничего не закрепив');
    await page.evaluate(() => { document.getElementById('hotbar').scrollLeft = 0; });
    const s1 = await slot(1), keep = await page.evaluate(() => ST.hotbar[1]);
    await F('Start', [s1]); await page.waitForTimeout(620); await F('End'); await page.waitForTimeout(200);
    ok(await page.evaluate((k) => ST.pins.has(k) && !!document.querySelector('[data-slot="1"] .pn') && ST.slot === 0, keep), 'подержали блок — закреплён, замочек виден');
    await shot(page, 'v8-pin');
    await page.evaluate(() => { for (const k of ['stone', 'sand', 'glow', 'snow', 'gold', 'marble', 'bricks', 'grass', 'dirt', 'log_oak', 'glass', 'cobble']) if (BID[k]) pickBlock(BID[k]); });
    ok(await page.evaluate((k) => ST.hotbar[1] === k && ST.hotbar.length === 9 && new Set(ST.hotbar).size === 9, keep), 'двенадцать новых блоков — закреплённый на своём месте');
    await page.evaluate(() => saveNow(true)); await again();
    ok(await page.evaluate((k) => ST.pins.has(k) && ST.hotbar[1] === k, keep), 'после перезапуска закреплён');
    // «Управление»
    await page.click('[data-act="menu"]'); await page.click('#sheet [data-act="controls"]'); await page.waitForTimeout(200);
    await page.click('#sheet [data-act="cLook"][data-v="1.5"]'); await page.click('#sheet [data-act="cPad"][data-v="2"]'); await page.click('#sheet [data-act="cLefty"]'); await page.waitForTimeout(150); await shot(page, 'v8-controls');
    await page.click('#sheet [data-act="close"]'); await page.waitForTimeout(250);
    ok(await page.evaluate(() => { showHelp(); const t = document.getElementById('sheet').innerText; closeSheet(); return /Пипетка справа/.test(t) && /правый — идти/.test(t); }), 'для левши «Как играть» — тоже зеркально');
    const L = await page.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(); return { l: r('#joyL').left, r: r('#joyR').left, w: r('#joyL').width, t: r('#bTool').left, look: CTL.look }; });
    ok(L.l > 200 && L.r < 60 && Math.round(L.w) === 134 && L.t > 200 && L.look === 1.5, 'для левши — зеркально, джойстики больше'); await shot(page, 'v8-lefty');
    await again();
    ok(await page.evaluate(() => CTL.lefty && CTL.pad === 2 && CTL.look === 1.5 && document.getElementById('game').classList.contains('lefty')), 'настройки управления помнятся');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }
  if (part('Мышь, трекпад, клавиши (v8)')) {
    const { ctx, page } = await open(1512, 900, { hasTouch: false });
    await newWorld(page, 'flat'); await cam5(page, [48, 20, 48], 60, 0.9, 0.5); await page.waitForTimeout(200);
    const at = (q) => page.evaluate((q) => grabAt(q[0], q[1]), q), P = [400, 420], wheel = (dx, dy, o) => page.evaluate(([dx, dy, o]) => document.getElementById('cv').dispatchEvent(new WheelEvent('wheel', Object.assign({ deltaX: dx, deltaY: dy, clientX: 400, clientY: 420, bubbles: true, cancelable: true }, o || {}))), [dx, dy, o]);
    let A = await at(P); for (let k = 0; k < 4; k++) await wheel(0, -120); let B = await at(P), v = await V(page);
    ok(v.dist < 45 && near(A, B, 0.5), `колёсико приближает место под мышью (60 → ${v.dist.toFixed(0)})`);
    await page.waitForTimeout(300); await wheel(3, 24); await wheel(4, 60); await wheel(0, 30); let v2 = await V(page); ok(v2.dist === v.dist && !near(v2.t, v.t, 0.5), 'два пальца на трекпаде двигают мир и не приближают');
    await page.waitForTimeout(300); A = await at(P); await wheel(0, -20, { ctrlKey: true }); await wheel(0, -20.5, { ctrlKey: true }); B = await at(P); v = await V(page); ok(v.dist < v2.dist * 0.8 && near(A, B, 0.5), 'щипок на трекпаде приближает');
    await page.evaluate(() => { CTL.scroll = 'zoom'; }); await page.waitForTimeout(300); await wheel(0, 24); ok((await V(page)).dist > v.dist, 'настройка «Приблизить»: прокрутка всегда приближает'); await page.evaluate(() => { CTL.scroll = 'auto'; });
    // E: коротко — все блоки, держать — вращать; пробел и C — высота
    let y0 = (await V(page)).yaw; await page.keyboard.down('KeyE'); await page.waitForTimeout(700); await page.keyboard.up('KeyE'); await page.waitForTimeout(80); ok((await V(page)).yaw < y0 - 0.2 && !(await page.isVisible('#sheet')), 'держим E — макет вращается');
    await page.keyboard.press('KeyE'); await page.waitForTimeout(250); ok(await page.evaluate(() => UI.sheet === 'palette'), 'E коротко — все блоки'); await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    const h0 = (await V(page)).t[1]; await page.keyboard.down('Space'); await page.waitForTimeout(400); await page.keyboard.up('Space'); const h1 = (await V(page)).t[1]; await page.keyboard.down('KeyC'); await page.waitForTimeout(400); await page.keyboard.up('KeyC'); ok(h1 > h0 + 1 && (await V(page)).t[1] < h1 - 1, 'пробел и C — камеру выше и ниже');
    // средняя кнопка и I — пипетка
    let g = await proj(page, 46.5, 20, 46.5); await page.mouse.move(...g); await page.mouse.down({ button: 'middle' }); await page.mouse.up({ button: 'middle' }); await page.waitForTimeout(100); ok(await page.evaluate(() => ST.hotbar[ST.slot] === BID.grass), 'средняя кнопка — взять такой же');
    await page.keyboard.press('Digit4'); await page.keyboard.press('KeyI'); await page.mouse.click(...g); await page.waitForTimeout(350); ok(await page.evaluate(() => ST.hotbar[ST.slot] === BID.grass && !ST.pick) && (await V(page)).n === 0, 'I и клик — взять такой же, мир не изменился');
    // правый клик по блоку внизу — закрепить
    await page.click('[data-slot="2"]', { button: 'right' }); ok(await page.evaluate(() => ST.pins.has(ST.hotbar[2]) && ST.pins.size === 1), 'правый клик внизу закрепляет блок');
    // прогулка: клик захватывает мышь, взгляд идёт за мышью, клик ставит, колёсико меняет блок, Esc отпускает
    await page.evaluate(() => { CAM.t = [48, 20, 48]; }); await page.keyboard.press('KeyV'); await page.waitForTimeout(400); const w0 = (await V(page)).n;
    await page.mouse.click(756, 450); await page.waitForTimeout(400); const lock = await page.evaluate(() => ({ on: ST.locked, bad: !!ST.lockBad }));
    ok(lock.on, 'первый клик захватывает мышь'); ok((await V(page)).n === w0, 'и ничего не ставит');
    if (lock.on) {
      const q0 = await page.evaluate(() => CAM.wyaw); await page.evaluate(() => document.dispatchEvent(new MouseEvent('mousemove', { movementX: 60, movementY: 8, bubbles: true }))); ok(await page.evaluate((q) => Math.abs(CAM.wyaw - q) > 0.1, q0), 'взгляд идёт за мышью без нажатия');
      await page.evaluate(() => { CAM.wpitch = -0.8; need(); }); await page.waitForTimeout(100); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(150); ok((await V(page)).n === w0 + 1, 'клик ставит'); await shot(page, 'v8-mac-locked');
      const s0 = (await V(page)).slot; await page.mouse.wheel(0, 120); await page.waitForTimeout(120); ok((await V(page)).slot === (s0 + 1) % 9, 'колёсико — следующий блок');
      await page.keyboard.press('KeyE'); await page.waitForTimeout(300); ok(await page.evaluate(() => UI.sheet === 'palette' && !ST.locked), 'окно открыто — мышь свободна'); await page.click('#sheet .pb'); await page.waitForTimeout(1500); ok(await page.evaluate(() => ST.locked || !UI.sheet), 'выбрали блок — снова прогулка');
      // заготовка при захваченной мыши: панель с кнопками — мышь свободна, после «Строить здесь» клик снова захватывает
      if (!(await page.evaluate(() => ST.locked))) { await page.mouse.click(700, 420); await page.waitForTimeout(400); }
      await page.keyboard.press('KeyG'); await page.waitForTimeout(300); await page.evaluate(() => { CAM.wpitch = 0.1; }); await pickBp(page, 'cottage'); await page.waitForTimeout(500);
      ok(await page.evaluate(() => { const o = G.bp.o, s = G.bp.size, p = CAM.p, f = camBasis(CAM.wyaw, 0).f, q = (o[0] + s[0] / 2 - p.x) * f[0] + (o[2] + s[2] / 2 - p.z) * f[2]; return q > s[2] / 2 && q < 30; }), 'смотрели в небо — заготовка всё равно стоит перед нами');
      ok(await page.evaluate(() => !!G.bp && !G.bp.placed && !ST.locked && !canLock()), 'выбрали заготовку — мышь свободна для панели');
      await page.click('[data-act="bpgo"]'); await page.waitForTimeout(150); await page.mouse.click(700, 420); await page.waitForTimeout(400); ok(await page.evaluate(() => ST.locked && G.bp.placed), 'после «Строить здесь» клик снова захватывает мышь');
      await page.evaluate(() => { document.exitPointerLock(); onAct('bpx', { dataset: {} }); }); await page.waitForTimeout(200);
    }
    // бег: дважды W
    const go = async (dbl) => { await page.evaluate(() => { CAM.p.x = 20.5; CAM.p.z = 80.5; CAM.p.y = 20; CAM.p.fly = false; CAM.wyaw = 0; CAM.p.vx = CAM.p.vz = 0; }); const z = (await V(page)).p[2]; if (dbl) { await page.keyboard.press('KeyW'); await page.waitForTimeout(60); } await page.keyboard.down('KeyW'); await page.waitForTimeout(1200); await page.keyboard.up('KeyW'); await page.waitForTimeout(400); return z - (await V(page)).p[2]; };
    const g1 = await go(false), g2 = await go(true); ok(g1 > 1.5 && g2 > g1 * 1.3, `дважды W — бег (${g1.toFixed(1)} и ${g2.toFixed(1)} блока)`);
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }
  if (part('Снимок в рамке и файл мира')) {
    const { ctx, page } = await open(393, 852); await newWorld(page, 'flat', 'Альбом'); const Y = 20, L = []; for (let x = 40; x < 46; x++) for (let y = 0; y < 4; y++) L.push([x, y, 30, 'planks_oak']); for (const x of [42, 43]) for (const y of [1, 2]) L.push([x, y, 31, 'photoframe', 4]); await setup7(page, L);
    await cam5(page, [43, Y + 1.5, 31], 8, 0.3, 0); await page.waitForTimeout(250); await tap5(page, 42.5, Y + 1.5, 31.1); ok(await page.isVisible('#sheet [data-act="frshot"]') && !(await fits(page)), 'окно рамки ' + await fits(page)); await page.click('#sheet [data-act="frshot"]'); await page.waitForTimeout(400); await page.click('[data-act="phshot"]'); await page.waitForSelector('#sheet [data-act="shotframe"]'); await page.click('#sheet [data-act="shotframe"]'); await page.waitForTimeout(900);
    const id = await page.evaluate((Y) => { const t = [[42, 1], [43, 1], [42, 2], [43, 2]].map(([x, y]) => G.w.signs.get(idx(x, Y + y, 31))); return new Set(t).size === 1 && /^p:/.test(t[0] || '') ? t[0].slice(2) : ''; }, Y); ok(id, 'снимок — во всех четырёх рамках сразу'); await cam5(page, [43, Y + 1.5, 31], 6, 0.1, 0); await page.waitForTimeout(500); await shot(page, 'v7-frame');
    await page.waitForTimeout(1900); const file = await page.evaluate(async () => { await saveNow(); const i = worldInfo(SV.id); return worldFile(i, packWorld(G.w), await photosOf(i.view)); }).catch((e) => String(e)); ok(file.includes('"photos"') && file.length > 20000, 'в файле мира — и снимок (' + Math.round(file.length / 1024) + ' КБ)');
    await page.reload(); await page.waitForTimeout(400); if (await page.evaluate(() => __app.screen === 'home')) await page.click('[data-act="open"]'); await page.waitForFunction(() => __app.screen === 'game' && __app.loaded(), null, { timeout: 20000 }); const back = await page.waitForFunction((id) => photoTexture(id) !== null, id, { timeout: 8000, polling: 200 }).then(() => true, () => false); ok(back, 'после перезагрузки снимок на месте'); ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
    // на другом устройстве: открыть файл — снимок в рамке
    const o = await open(834, 1194), q = o.page; await q.evaluate(async (t) => { const id = await importWorld(await readWorldFile(new File([t], 'm.json'))); if (!photos().length) throw new Error('нет снимка ' + id); }, file).catch((e) => ok(false, 'файл открывается: ' + String(e).slice(0, 160))); ok(await q.evaluate(() => photos().length === 1), 'снимок приехал вместе с миром'); await o.ctx.close();
  }

  // ---------- версия 11: полировка ----------
  if (part('Заставка целиком (v11)', true)) for (const [name, w, h] of each(SIZES)) {
    // сцена рисуется в холст — смотрим, не упёрлась ли она в край, и не наезжает ли название, полоса и «Коснитесь»
    for (const sc of [1, 2, 3]) {
      const { ctx, page } = await open(w, h, { splash: true, q: '?scene=' + sc, reducedMotion: 'reduce' }); await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        document.getElementById('splash').classList.add('tap');
        const cv = document.getElementById('spCv'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, k = cv.height / cv.getBoundingClientRect().height; let y0 = 1e9, y1 = -1, x0 = 1e9, x1 = -1;
        for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 200) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
        const R = (s) => document.querySelector(s).getBoundingClientRect(), t = R('.sp-title'), b = R('.sp-bar'), c = R('.sp-tap');
        return { top: y0 / k, low: y1 / k, l: x0 / k, r: innerWidth - x1 / k, title: t.top, bar: b.bottom, tap: c.top, tapB: c.bottom, h: innerHeight };
      });
      ok(r.top >= 3 && r.l >= 3 && r.r >= 3, `${name}, сцена ${sc}: видна целиком (сверху ${Math.round(r.top)} px)`);
      ok(r.low <= r.title + 6 && r.bar <= r.tap && r.tapB <= r.h, `${name}, сцена ${sc}: название, полоса и «Коснитесь» друг на друга не наезжают`);
      await ctx.close();
    }
  }
  if (part('«Создать» всегда на виду (v11)')) for (const [name, w, h] of SIZES) {
    const { ctx, page } = await open(w, h); await page.click('[data-act="new"]'); await page.waitForTimeout(400);
    const seen = () => page.evaluate(() => { const b = document.querySelector('#sheet [data-act="create"]'), r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b; });
    ok(await seen(), `${name}: «Создать» видно сразу`);
    ok(await page.evaluate(() => { const s = document.getElementById('sheet'); s.scrollTop = 1e6; const b = s.querySelector('[data-act="create"]').parentNode.getBoundingClientRect(), p = [...s.querySelectorAll('[data-act="nsize"]')].pop().getBoundingClientRect(); return p.bottom <= b.top + 1; }), `${name}: последний выбор кнопкой не закрыт`);
    ok(await seen(), `${name}: и после прокрутки`); await shot(page, `new-${name}`); await ctx.close();
  }
  if (part('Прогулка начинается с простора (v11)')) {
    const { ctx, page } = await open(393, 852); const bad = [];
    const ahead = () => page.evaluate(() => { const { CAM, G, BID, BL } = __app, p = CAM.p, dx = -Math.sin(CAM.wyaw), dz = -Math.cos(CAM.wyaw); for (let d = 0.2; d < 24; d += 0.1) { const x = Math.floor(p.x + dx * d), y = Math.floor(p.y + 1.62), z = Math.floor(p.z + dz * d); if (x < 0 || z < 0 || x >= W || z >= D) return 24; const id = getId(G.w, x, y, z); if (id && (BL[id].solid || id === BID.water)) return d; } return 24; });
    for (const type of ['island', 'winter', 'desert', 'mount', 'isles']) for (let i = 0; i < 2; i++) {
      await newWorld(page, type); await page.evaluate(([t, i]) => { const w = genWorld(t, 11 + i); G.w.id.set(w.id); G.w.meta.set(w.meta); }, [type, i]);
      for (const yaw of [0.75, 2.6, 4.4]) { const a = await page.evaluate((y) => { CAM.mode = 'orbit'; ST.walkBack = null; CAM.t = [48, groundY(48, 48) + 1, 48]; CAM.yaw = y; setMode('walk'); }, yaw).then(ahead); if (a < 6) bad.push(type + ' ' + a.toFixed(1)); }
      await page.waitForTimeout(700); await page.click('[data-act="home"]'); await page.waitForTimeout(250);
    }
    ok(bad.length === 0, 'пять видов мира, 30 входов в прогулку: впереди не меньше шести блоков ' + bad.join(', '));
    // построили домик и пошли гулять — не лицом в угол; вернулись в прогулку — взгляд тот, что был
    await newWorld(page, 'flat'); await page.click('[data-act="book"]'); await page.waitForTimeout(300); await pickBp(page, 'cottage'); await page.waitForTimeout(400); await page.click('[data-act="bpgo"]'); await page.evaluate(() => onAct('bpfill', { dataset: { d: 'all' } })); await page.waitForTimeout(300);
    await page.click('[data-act="view"][data-v="walk"]'); await page.waitForTimeout(700); const a = await ahead(); ok(a >= 6, 'после постройки домика впереди ' + a.toFixed(1)); await shot(page, 'walk-house');
    const y = await page.evaluate(() => { CAM.wyaw += 0.7; need(); return CAM.wyaw; }); await page.waitForTimeout(200); await page.click('[data-act="view"][data-v="orbit"]'); await page.waitForTimeout(700); await page.click('[data-act="view"][data-v="walk"]'); await page.waitForTimeout(700); ok(Math.abs(await page.evaluate(() => CAM.wyaw) - y) < 0.01, 'вернулись в прогулку — смотрим туда же');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
  }
  if (part('Надписи целиком (v11)')) for (const [name, w, h] of [SIZES[0], SIZES[1], SIZES[5]]) {
    const { ctx, page } = await open(w, h); await newWorld(page, 'flat');
    const ph = (sel) => page.evaluate((s) => { const e = document.querySelector(s), c = getComputedStyle(e), g = document.createElement('canvas').getContext('2d'); g.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; return e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - g.measureText(e.placeholder).width; }, sel);
    await page.click('[data-act="palette"]'); await page.waitForTimeout(300); ok(await ph('#sheet input[type="search"]') >= 0, `${name}: подсказка поиска в палитре помещается`); await page.click('#sheet [data-act="close"]');
    await page.click('[data-act="book"]'); await page.waitForTimeout(300); ok(await ph('#bpQ') >= 0, `${name}: и в справочнике`); await pickBp(page, 'cottage'); await page.waitForTimeout(400); await page.click('[data-act="bpgo"]'); await page.evaluate(() => onAct('bpfill', { dataset: { d: 'all' } })); await page.waitForTimeout(500);
    const cut = await page.evaluate(() => [...document.querySelectorAll('.bppanel .bt b, .bppanel .bt small')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent)); ok(cut.length === 0, `${name}: «построено» — без обрезанных слов ` + cut.join(' / '));
    const long = await page.evaluate(() => { const b = document.querySelector('.bppanel .bt b'), s = document.querySelector('.bppanel .bt small'), t = [b.textContent, s.textContent], bad = []; for (const d of BLUEPRINTS) { b.textContent = d.name + (/построено/.test(t[0]) ? ': построено!' : ''); s.textContent = t[1].replace(/\d+/, d.cells.length); if (b.scrollWidth > b.clientWidth + 1 || s.scrollWidth > s.clientWidth + 1 || b.offsetHeight > 48) bad.push(d.name); } b.textContent = t[0]; s.textContent = t[1]; return bad; }); ok(!long.length, `${name}: и у остальных построек ` + long.slice(0, 5).join(' / ')); await shot(page, 'built-' + name); await ctx.close();
  }
  if (part('Живая стройка и вид (v11)')) {
    for (const [mode, opt] of [['обычно', {}], ['уменьшение движения', { reducedMotion: 'reduce' }], ['экономия', {}]]) {
      const { ctx, page } = await open(393, 852, opt); await newWorld(page, 'flat'); const on = mode === 'обычно';
      if (mode === 'экономия') await page.evaluate(() => { document.querySelector('[data-act="menu"]').click(); }).then(() => page.waitForTimeout(300)).then(() => page.click('#sheet [data-act="around"]')).then(() => page.waitForTimeout(300)).then(() => page.click('#sheet [data-act="eco"]')).then(() => page.click('#sheet [data-act="close"]'));
      const r = await page.evaluate(() => { const y = topOf(G.w, 48, 48), c = [[48, y, 48, BID.bricks, 0]]; popCells([]); editCells(c); popCells(c); const pops = FX.pops.length, d0 = LIFE.dots.length; crumbs(editCells([[48, y, 48, 0, 0]])); glFrame(camNow(), { ...skyOpt(), sel: null, under: false }); return { pops, dots: LIFE.dots.length - d0, eco: eco(), err: R.gl.getError() }; });
      ok(on ? r.pops === 1 && r.dots > 5 : r.pops === 0 && r.dots === 0, `${mode}: прыжок блока и крошки — ${on ? 'есть' : 'нет'} (${r.pops}, ${r.dots})`); ok(r.err === 0, `${mode}: WebGL без ошибок`);
      if (on) { await page.waitForTimeout(1500); ok(await page.evaluate(() => !FX.pops.length && !fxBusy()), 'эффект кончился — лишних кадров нет'); }
      ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
    }
    const { ctx, page } = await open(1194, 834); await newWorld(page, 'flat');
    // даль: рябь меньше, вблизи — точка в точку. Сравниваем с тем же кадром без сглаживания (uPx = 0)
    const r = await page.evaluate(() => {
      const gl = R.gl, w = R.cv.width, h = R.cv.height, u = R.pb.u, was = u.uPx, shot = (yaw) => { CAM.wyaw = yaw; glFrame(camNow(), { ...skyOpt(), sel: null, under: false, time: 1 }); const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
      setMode('walk'); CAM.anim = null; Object.assign(CAM.p, { x: 48, y: 20, z: 90, fly: false }); CAM.wpitch = -0.12;
      const diff = (a, b, y0, y1) => { let s = 0, n = 0; for (let y = Math.floor(h * y0); y < h * y1; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); n += 3; } return s / n; };
      const a = shot(0), b = shot(0.003); gl.useProgram(R.pb.p); u.uPx = null; gl.useProgram(R.pb.p); gl.uniform1f(was, 0); const c = shot(0), d = shot(0.003); u.uPx = was;
      return { far: diff(a, b, 0.42, 0.55), far0: diff(c, d, 0.42, 0.55), near: diff(a, c, 0, 0.15) };
    });
    ok(r.far0 > 0.5 && r.far < r.far0 * 0.6, `даль: рябь ${r.far.toFixed(1)} вместо ${r.far0.toFixed(1)}`); ok(r.near === 0, 'вблизи картинка точка в точку прежняя');
    // обложка: экран при этом не меняется, на ней — постройка
    await page.evaluate(() => { const c = []; for (let x = 20; x < 27; x++) for (let z = 20; z < 27; z++) for (let y = 20; y < 26; y++) c.push([x, y, z, BID.bricks, 0]); editCells(c); }); await page.waitForTimeout(500);
    const t = await page.evaluate(async () => { const im = new Image(); im.src = makeThumb(); await im.decode(); const c = document.createElement('canvas'); c.width = 240; c.height = 150; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, 240, 150).data; let red = 0, edge = 0; for (let y = 0; y < 150; y++) for (let x = 0; x < 240; x++) { const i = (y * 240 + x) * 4; if (d[i] > d[i + 1] * 1.25) { red++; if (!x || !y || x === 239 || y === 149) edge++; } } return { red: red / 36000, edge }; });
    ok(t.red > 0.12 && t.edge === 0, `обложка: постройка целиком и крупно (${Math.round(t.red * 100)} % картинки)`);
    // вышли во время записи — обложка всё равно есть
    await page.evaluate(() => { saveNow(); return leaveWorld(); }); ok(await page.evaluate(() => !!document.querySelector('.th img:not(.ph)')), 'вышли во время автосохранения — обложка есть');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
  }
  if (part('Копия для офлайна чинит себя (v11)')) {
    const { ctx, page } = await open(393, 852, { serviceWorkers: 'allow' }); await page.waitForFunction(async () => (await caches.keys()).some((k) => k.startsWith('app:')), null, { timeout: 9000, polling: 200 }); await page.reload(); await page.waitForTimeout(700);
    const left = () => page.evaluate(async () => { const k = (await caches.keys()).find((q) => q.startsWith('app:')); return k ? (await (await caches.open(k)).keys()).length : 0; });
    const all = await left(); await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('app:')) await caches.delete(k); }); const none = await left();
    await page.reload(); await page.waitForTimeout(1500); const back = await left(); ok(all > 3 && none === 0 && back === all, `копию стёрли, открыли с интернетом — она снова целая (${all} → ${none} → ${back})`);
    await ctx.setOffline(true); const o = await page.reload().then(() => page.waitForTimeout(500)).then(() => page.isVisible('[data-act="new"]')).catch(() => false); ok(o, 'и открывается без интернета'); await ctx.close();
  }

  // ---------- версия 12: тени от солнца ----------
  if (part('Тени от солнца (v12)')) {
    const { ctx, page } = await open(1194, 834); await page.addInitScript(() => { window.__shade = true; }); await page.reload(); await page.waitForTimeout(300); await newWorld(page, 'flat');
    // столб 1 × 1 × 6: где тень — считаем сами по солнцу и сверяем с картинкой; r — во сколько раз точка темнее, чем без теней
    const probe = (tod, pts, opt) => page.evaluate(([tod, pts, opt]) => {
      const gl = R.gl, w = R.cv.width, h = R.cv.height, cam = { ...camNow(), pos: [48.5, 46, 62], yaw: 0, pitch: -1.05 }, o = { ...skyOpt(), sky: skyAt(tod, 0), cov: 0.26, sel: null, under: false, time: 1, ...opt }, was = SHADE.mode;
      const px = (mode) => { SHADE.mode = mode; SHADE.dir = null; glFrame(cam, o); const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; }, on = px('on'), used = SHADE.used, off = px('off'); SHADE.mode = was;
      const at = (a, q) => { const m = R.mvp, v = [0, 1, 3].map((r) => m[r] * q[0] + m[4 + r] * q[1] + m[8 + r] * q[2] + m[12 + r]), X = Math.round((v[0] / v[2] * 0.5 + 0.5) * w), Y = Math.round((v[1] / v[2] * 0.5 + 0.5) * h); let s = 0; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) s += a[((Y + y) * w + X + x) * 4 + 1]; return s; };
      let same = true; for (let i = 0; i < on.length && same; i++) if (on[i] !== off[i]) same = false;
      return { used, same, sun: o.sky.sun, k: pts.map((q) => +(at(on, q) / at(off, q)).toFixed(2)) };
    }, [tod, pts, opt || {}]);
    await page.evaluate(() => { const Y = topOf(G.w, 48, 48), c = []; for (let y = 0; y < 6; y++) c.push([48, Y + y, 48, BID.bricks, 0]); editCells(c); ST.timeGo = false; }); await page.waitForTimeout(500);
    const Y = await page.evaluate(() => topOf(G.w, 40, 40));
    for (const tod of [8, 10, 14, 16]) {
      const s = await page.evaluate((t) => skyAt(t, 0).sun, tod), on = (h, side) => [48.5 - s[0] / s[1] * h + (side || 0) * s[2], Y + 0.01, 48.5 - s[2] / s[1] * h - (side || 0) * s[0]];
      const r = await probe(tod, [on(3), on(5), on(3, 2.2), on(3, -2.2), on(-3), on(8)]); ok(r.used && r.k[0] < 0.75 && r.k[1] < 0.75 && r.k.slice(2).every((k) => k > 0.97), `${tod} ч: тень столба там, где ей быть, рядом — светло (${r.k.join(' ')})`);
    }
    const flat = await probe(10, Array.from({ length: 30 }, (_, i) => [30 + i * 1.23, Y + 0.01, 36.4 + (i % 7) * 0.9])); ok(flat.k.every((k) => k > 0.98), 'на ровной траве без построек — ни пятен, ни ряби');
    // помосты 6 × 6 × 2 (утром смотрим на правый, днём на левый — туда не достаёт тень столба, а стена от солнца видна): кромки сверху светлые без пунктира, тень начинается прямо от стены
    await page.evaluate(() => { const Y = topOf(G.w, 40, 40), c = []; for (let x = 0; x < 6; x++) for (let z = 0; z < 6; z++) for (let y = 0; y < 2; y++) c.push([54 + x, Y + y, 46 + z, BID.stone, 0], [36 + x, Y + y, 46 + z, BID.stone, 0]); editCells(c); }); await page.waitForTimeout(500);
    for (const tod of [8.5, 10, 14.5, 15.6]) {
      const sx = await page.evaluate((t) => skyAt(t, 0).sun[0], tod), top = [], base = [], X = sx > 0 ? 54 : 36, far = sx > 0 ? 54 : 42, d = sx > 0 ? -1 : 1;
      for (let i = 0; i < 24; i++) { const t = 0.15 + i * 0.245; for (const e of [0.07, 5.93]) top.push([X + t, Y + 2, 46 + e], [X + e, Y + 2, 46 + t]); if (t > 0.5 && t < 5.5) base.push([far + d * 0.08, Y + 0.01, 46 + t]); }
      const r = await probe(tod, top.concat(base)), a = r.k.slice(0, top.length), b = r.k.slice(top.length); ok(Math.min(...a) > 0.95 && Math.max(...b) < 0.75, `${tod} ч: кромки помоста без пунктира (${Math.min(...a)}), у стены нет светлой нитки (${Math.max(...b)})`);
    }
    ok((await probe(23, [])).same && !(await probe(23, [])).used, 'ночью — картинка точно прежняя'); ok((await probe(10, [], { cov: 1 })).same, 'в пасмурную погоду — тоже');
    ok(await page.evaluate(() => { SHADE.mode = 'off'; glFrame(camNow(), { ...skyOpt(), sky: skyAt(10, 0), sel: null, under: false }); const r = R.pb === R.pb0 && !SHADE.used; SHADE.mode = 'auto'; return r; }), 'выключены — рисует прежняя программа');
    // построили и сломали — тень появилась и пропала; карта не пересчитывается без причины
    const n = await page.evaluate(async () => { ST.tod = 10; ST.todAnim = null; need(); await new Promise((r) => setTimeout(r, 900)); const a = SHADE.draws; for (let i = 0; i < 10; i++) { CAM.yaw += 0.05; need(); await new Promise((r) => setTimeout(r, 60)); } const b = SHADE.draws; editCells([[60, topOf(G.w, 60, 60), 60, BID.bricks, 0]]); await new Promise((r) => setTimeout(r, 700)); return [b - a, SHADE.draws - b, SHADE.dirty]; });
    ok(n[0] === 0 && n[1] >= 1 && n[1] <= 3 && !n[2], `крутим камеру — карта теней та же, построили — новая (${n})`);
    ok(await page.evaluate(() => R.gl.getError()) === 0, 'WebGL без ошибок'); await shot(page, 'shade');
    // «Авто»: не успевает — тени убираются раньше, чем чёткость, и на перезапуске их нет; выбор игрока главнее
    const slow = (mode) => page.evaluate((m) => { shadeSet(m); SHADE.used = true; const q = qualNew(); let i = 0; while (i++ < 80 && shadeOn() && !q.i) qualTick(q, 50, 5, shadeDrop); return [shadeOn(), q.i]; }, mode);
    const a = await slow('auto'), b = await slow('on'); ok(!a[0] && a[1] === 0, '«Авто»: устройство не успевает — тени убраны, чёткость прежняя'); ok(b[0] && b[1] > 0, '«Есть»: тени остаются, мягче становится чёткость');
    await slow('auto'); await page.reload(); await page.waitForTimeout(500); ok(await page.evaluate(() => !shadeOn() && SHADE.mode === 'auto' && shadeWait()), 'после перезапуска «Авто» помнит, что не успевало'); ok(await page.evaluate(() => { SHADE.slow = Date.now() - SHADE_REST - 1; return shadeOn(); }), 'через три дня попробует снова');
    ok(await page.evaluate(() => { SHADE.slow = 0; ST.eco = true; const r = !shadeOn(); shadeSet('on'); const t = shadeOn(); ST.eco = false; return r && t; }), 'экономия батареи: «Авто» — без теней, «Есть» — с тенями');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; ')); await ctx.close();
    for (const [name, w, h] of [SIZES[0], SIZES[5], SIZES[1]]) {
      const { ctx, page } = await open(w, h); await page.waitForTimeout(200); if (await page.evaluate(() => __app.screen !== 'home')) await page.click('[data-act="home"]'); await page.click('[data-act="settings"]'); await page.waitForTimeout(300);
      await page.click('#sheet [data-act="shade"][data-d="off"]'); ok(await page.evaluate(() => SHADE.mode === 'off' && document.querySelector('#sheet [data-act="shade"].on').dataset.d === 'off' && /Без теней/.test(document.querySelector('.shn').textContent)), `${name}: в настройках — «Нет»`); ok(!(await fits(page)), `${name}: настройки помещаются ` + await fits(page)); await shot(page, 'shade-set-' + name);
      await page.reload(); await page.waitForTimeout(400); ok(await page.evaluate(() => SHADE.mode) === 'off', `${name}: выбор помнится`); await ctx.close();
    }
  }

  await browser.close();
  server.close();
  console.log(fails ? `\nНе прошло: ${fails}` : '\nВсё прошло. Скриншоты — в .work/check/');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
