// Проверка «Шахты» в настоящем браузере (Chromium, WebGL): заставка; вид на телефонах, iPad и компьютере, светлая и тёмная тема;
// стройка касаниями (поставить, сломать, отменить, взять блок), заготовка по слоям до конца, механизм (рычаг → лампы),
// прогулка (клавиши и джойстик), ночь, сохранение после перезагрузки, файл мира (сохранить и открыть), переименовать и удалить,
// самообновление (в списке — сразу, в мире — плашка и возврат в мир), работа без интернета.
// Запуск: node tools/check.js   (нужен Playwright)      node tools/check.js quick — меньше экранов
// Скриншоты — в .work/check/ (посмотреть глазами).
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WORK = path.join(ROOT, '.work', 'check');
fs.rmSync(WORK, { recursive: true, force: true });
fs.mkdirSync(WORK, { recursive: true });
const QUICK = process.argv.includes('quick');

const SITE = path.join(ROOT, '.work', 'site');
fs.mkdirSync(SITE, { recursive: true });
const SRC = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const put = (build, ver) => fs.writeFileSync(path.join(SITE, 'index.html'), SRC.replace(/(name="app-build" content=")[^"]*/, '$1' + build)
  .replace(/(name="app-version" content=")[^"]*/, '$1' + (ver || SRC_VER)));
const SRC_VER = (SRC.match(/name="app-version" content="(\d+)"/) || [])[1];
for (const f of ['sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']) fs.copyFileSync(path.join(ROOT, f), path.join(SITE, f));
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
    const ctx = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 1300, colorScheme: 'light' }, opt));
    const page = await ctx.newPage();
    page.errs = [];
    page.on('pageerror', (e) => page.errs.push(String(e)));
    if (!opt.splash) await page.addInitScript(() => { window.__noSplash = true; localStorage.setItem('sht:helped', 'true'); });
    await page.goto(url + (opt.q || ''));
    await page.waitForTimeout(250);
    return { ctx, page };
  };
  const newWorld = async (page, type, name) => {
    await page.click('[data-act="new"]');
    if (name) await page.fill('#nwName', name);
    if (type === 'flat') await page.click('[data-act="ntype"][data-t="flat"]');
    await page.click('[data-act="create"]');
    await page.waitForFunction(() => __app.screen === 'game' && __app.G.w && document.getElementById('loading').hidden, null, { timeout: 20000 });
    await page.waitForTimeout(300);
  };
  // экранная точка середины верхней грани ячейки (по последнему кадру)
  const proj = (page, x, y, z) => page.evaluate(([x, y, z]) => {
    const m = __app.R.mvp, cv = __app.R.cv;
    const v = [x, y, z, 1], o = [0, 0, 0, 0];
    for (let r = 0; r < 4; r++) o[r] = m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * v[3];
    return [(o[0] / o[3] * 0.5 + 0.5) * cv.clientWidth, (1 - (o[1] / o[3] * 0.5 + 0.5)) * cv.clientHeight];
  }, [x, y, z]);
  const count = (page, key) => page.evaluate((k) => { const w = __app.G.w, id = __app.BID[k]; let n = 0; for (let i = 0; i < w.id.length; i++) if (w.id[i] === id) n++; return n; }, key);

  // ---------- заставка ----------
  console.log('Заставка:');
  for (const sc of [1, 2, 3]) {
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
  {
    const { ctx, page } = await open(393, 852, { splash: true });
    await page.waitForTimeout(2500);
    await shot(page, 'splash-anim-2s');
    await page.mouse.click(200, 400);
    await page.waitForTimeout(300);
    ok(await page.isVisible('#splash'), 'касание до 5-й секунды ничего не делает');
    await page.waitForFunction(() => document.getElementById('splash') && document.getElementById('splash').classList.contains('tap'), null, { timeout: 8000 }).catch(() => {});
    ok(await page.evaluate(() => !!document.querySelector('#splash.tap')), 'после 5 секунд — «Коснитесь, чтобы начать»');
    await shot(page, 'splash-tap');
    await page.mouse.click(200, 400);
    await page.waitForTimeout(900);
    ok(!(await page.isVisible('#splash')), 'касание открывает приложение');
    await ctx.close();
  }
  {
    const { ctx, page } = await open(393, 852, { splash: true });
    const t0 = Date.now();
    await page.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 16000 }).catch(() => {});
    const dt = (Date.now() - t0) / 1000;
    ok(dt > 8.5 && dt < 12.5, `без касания уходит сама примерно через 10 с (${dt.toFixed(1)} с)`);
    ok(page.errs.length === 0, 'заставка без ошибок ' + page.errs.join('; '));
    await ctx.close();
  }

  // ---------- вид ----------
  console.log('Вид:');
  for (const [name, w, h] of (QUICK ? [SIZES[0], SIZES[3]] : SIZES)) {
    for (const scheme of (QUICK || !['iphone15', 'ipadpro11-land'].includes(name) ? ['light'] : ['light', 'dark'])) {
      const { ctx, page } = await open(w, h, { colorScheme: scheme });
      const tag = name + (scheme === 'dark' ? '-dark' : '');
      await newWorld(page, name === 'mac' ? 'flat' : 'island');
      await page.click('[data-act="home"]');
      await page.waitForTimeout(400);
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag}: список миров без прокрутки вбок`);
      await shot(page, 'home-' + tag);
      await page.click('[data-act="open"]');
      await page.waitForFunction(() => __app.screen === 'game' && document.getElementById('loading').hidden, null, { timeout: 20000 });
      await page.waitForTimeout(400);
      await shot(page, 'game-' + tag);
      const hud = await page.evaluate(() => {
        const vis = [...document.querySelectorAll('#game button')].filter((b) => b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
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
      ok(hud.slots >= 4, `${tag}: внизу ${hud.slots} ячеек с блоками`);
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
  console.log('Стройка:');
  {
    const { ctx, page } = await open(393, 852);
    await newWorld(page, 'flat', 'Проверка');
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 24; C.pitch = 0.75; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(300);
    const n0 = await count(page, 'planks_oak');
    let [sx, sy] = await proj(page, 48.5, 20, 48.5);
    await page.touchscreen.tap(sx, sy);
    await page.waitForTimeout(200);
    ok(await count(page, 'planks_oak') === n0 + 1, 'касание ставит блок');
    [sx, sy] = await proj(page, 48.5, 21, 48.5);
    await page.touchscreen.tap(sx, sy);
    await page.waitForTimeout(200);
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
    await page.waitForTimeout(150);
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

  // ---------- заготовка и механизм ----------
  console.log('Заготовки:');
  for (const [bp, W0, H0] of [['lamps', 393, 852], ['house', 1194, 834]]) {
    const { ctx, page } = await open(W0, H0, { hasTouch: false });
    await newWorld(page, 'flat');
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 34; C.pitch = 0.9; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(300);
    await page.click('[data-act="book"]');
    await page.waitForTimeout(300);
    await page.click(`#sheet [data-act="bp"][data-id="${bp}"]`);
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
    while (guard++ < 1500) {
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
    ok(await page.evaluate(() => /построено/.test(document.getElementById('bppanel').textContent)), `${bp}: панель пишет «построено»`);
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
  console.log('Прогулка:');
  {
    const { ctx, page } = await open(1512, 900, { hasTouch: false });
    await newWorld(page, 'island');
    await page.click('[data-act="view"][data-v="walk"]');
    await page.waitForTimeout(800);
    const p0 = await page.evaluate(() => ({ x: __app.CAM.p.x, z: __app.CAM.p.z, g: __app.CAM.p.onGround }));
    ok(p0.g, 'в прогулке стоим на земле');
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
    // джойстик пальцем: касание слева и сдвиг вверх
    await page.evaluate(async () => {
      const cv = document.getElementById('cv');
      const ev = (t, x, y) => cv.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true }));
      ev('pointerdown', 150, 280); await new Promise((r) => setTimeout(r, 50));
      ev('pointermove', 150, 220);
      await new Promise((r) => setTimeout(r, 900));
      ev('pointerup', 150, 220);
    });
    const p1 = await page.evaluate(() => [__app.CAM.p.x, __app.CAM.p.z]);
    ok(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 1.2, 'джойстик двигает');
    await shot(page, 'walk-touch-iphone-land');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
  }

  // ---------- сохранение, файл, переименовать, удалить ----------
  console.log('Сохранение:');
  {
    const { ctx, page } = await open(1194, 834, { hasTouch: false, acceptDownloads: true });
    await newWorld(page, 'flat', 'Мой город');
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 24; C.pitch = 0.75; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(300);
    for (let k = 0; k < 3; k++) { const [sx, sy] = await proj(page, 48.5, 20 + k, 48.5); await page.mouse.click(sx, sy); await page.waitForTimeout(100); }
    ok(await count(page, 'planks_oak') === 3, 'поставлено 3 блока');
    await page.waitForTimeout(2000); // сохранение через 1,5 с после правки
    await page.reload();
    await page.waitForTimeout(500);
    ok(await page.evaluate(() => __app.screen === 'home' && __app.worlds().length === 1), 'после перезагрузки мир в списке');
    await page.click('[data-act="open"]');
    await page.waitForFunction(() => __app.screen === 'game' && document.getElementById('loading').hidden, null, { timeout: 20000 });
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
    await page.waitForFunction(() => __app.screen === 'game' && document.getElementById('loading').hidden, null, { timeout: 20000 });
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

  // ---------- самообновление ----------
  console.log('Самообновление:');
  {
    const { ctx, page } = await open(393, 852);
    await page.waitForTimeout(2000);
    ok(await page.evaluate(() => __app.on && __app.found === null), 'та же сборка — ничего не происходит');
    ok(/^\d+$/.test(SRC_VER || '') && await page.evaluate(() => __app.version) === SRC_VER, 'номер версии — целое число (' + SRC_VER + ')');
    await page.click('[data-act="settings"]').catch(() => {});
    await page.waitForTimeout(300);
    ok(await page.evaluate((v) => (document.querySelector('.sheet') || document.body).innerText.includes('Версия ' + v), SRC_VER), 'в настройках — «Версия ' + SRC_VER + '»');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    put('2026-01-02·bbbbbbbb');
    await page.evaluate(() => __app.check());
    await page.waitForFunction(() => window.__app && __app.build === '2026-01-02·bbbbbbbb', null, { timeout: 6000 }).catch(() => {});
    ok(await page.evaluate(() => __app.build) === '2026-01-02·bbbbbbbb', 'в списке миров — обновилось само');
    ok(!/[?&]v=/.test(page.url()), 'адрес после обновления чистый');
    await page.waitForTimeout(300);
    await newWorld(page, 'flat');
    await page.evaluate(() => { const C = __app.CAM; C.t = [48, 20, 48]; C.dist = 24; C.pitch = 0.75; C.yaw = 0.6; __app.need(); });
    await page.waitForTimeout(300);
    const [sx, sy] = await proj(page, 48.5, 20, 48.5);
    await page.touchscreen.tap(sx, sy);
    await page.waitForTimeout(100);
    put('2026-01-03·cccccccc', '999');
    await page.evaluate(() => __app.check());
    await page.waitForTimeout(600);
    ok(await page.evaluate(() => __app.build) === '2026-01-02·bbbbbbbb', 'в мире — не перезагрузилось');
    ok(await page.isVisible('#updbar'), 'в мире — плашка «Обновить»');
    ok((await page.innerText('#updbar')).includes('Вышла версия 999'), 'на плашке — номер новой версии');
    await shot(page, 'updbar');
    await page.click('#updbar [data-upd="go"]');
    await page.waitForFunction(() => window.__app && __app.build === '2026-01-03·cccccccc' && __app.screen === 'game' && __app.G.w, null, { timeout: 15000 }).catch(() => {});
    ok(await page.evaluate(() => __app.build === '2026-01-03·cccccccc' && __app.screen === 'game'), '«Обновить» — обновилось и вернулось в мир');
    ok(await count(page, 'planks_oak') === 1, 'только что поставленный блок не пропал');
    await page.waitForFunction(() => /Обновлено до версии 999/.test(document.body.innerText), null, { timeout: 4000 }).catch(() => {});
    ok(await page.evaluate(() => /Обновлено до версии 999/.test(document.body.innerText)), 'после обновления — «Обновлено до версии 999»');
    ok(page.errs.length === 0, 'без ошибок JS ' + page.errs.join('; '));
    await ctx.close();
    put('2026-01-01·aaaaaaaa');
  }

  // ---------- без интернета ----------
  console.log('Без интернета:');
  {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { window.__noSplash = true; });
    const lurl = url.replace('127.0.0.1', 'localhost');
    await page.goto(lurl);
    await page.evaluate(() => navigator.serviceWorker.register('sw.js'));
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForTimeout(500);
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForTimeout(300);
    ok(await page.isVisible('[data-act="new"]'), 'без интернета приложение открывается');
    await page.click('[data-act="new"]'); await page.click('[data-act="create"]');
    await page.waitForFunction(() => __app.screen === 'game' && document.getElementById('loading').hidden, null, { timeout: 20000 }).catch(() => {});
    ok(await page.evaluate(() => __app.screen === 'game' && !!__app.G.w), 'без интернета создаётся и открывается мир');
    await ctx.close();
  }

  await browser.close();
  server.close();
  console.log(fails ? `\nНе прошло: ${fails}` : '\nВсё прошло. Скриншоты — в .work/check/');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
