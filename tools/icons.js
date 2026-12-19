// Рисует значки приложения тем же кодом, что и игра (текстуры процедурные, свои):
// небо, остров из блоков — трава, земля, сверху маленький домик из досок с черепицей.
// icon-512.png, icon-192.png, apple-touch-icon.png и icon-maskable-512.png (рисунок в «безопасной зоне»).
// Запуск: node tools/icons.js   (нужен Playwright и собранный index.html). Перерисовывать — только если меняется рисунок.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 600, height: 600 } });
  await page.addInitScript(() => { window.__noSplash = true; });
  await page.goto('file://' + path.join(ROOT, 'index.html'));
  await page.waitForTimeout(300);
  for (const [name, size, scale] of [['icon-512.png', 512, 1], ['icon-192.png', 192, 1], ['apple-touch-icon.png', 180, 1], ['icon-maskable-512.png', 512, 0.78]]) {
    const url = await page.evaluate(([size, scale]) => {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      const bg = g.createLinearGradient(0, 0, 0, size); bg.addColorStop(0, '#5F98DF'); bg.addColorStop(1, '#BFDBF6');
      g.fillStyle = bg; g.fillRect(0, 0, size, size);
      const k = size * 0.14 * scale, ox = size / 2, oy = size * 0.5 + k * 0.1;
      const cells = [];
      for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) cells.push([x, 0, z, 'grass']);
      for (const [x, z] of [[0, 0], [-1, 0], [0, -1], [1, 0], [0, 1]]) cells.push([x, -1, z, 'dirt']);
      cells.push([0, -2, 0, 'stone']);
      cells.push([-1, 1, -1, 'planks_oak'], [0, 1, -1, 'planks_oak'], [-1, 1, 0, 'planks_oak'], [0, 1, 0, 'planks_oak']);
      cells.push([-1, 2, -1, 'roof'], [0, 2, -1, 'roof'], [-1, 2, 0, 'roof'], [0, 2, 0, 'roof'], [1, 1, 1, 'flower_red']);
      cells.sort((a, b) => (a[0] + a[2]) - (b[0] + b[2]) || a[1] - b[1]);
      for (const [x, y, z, key] of cells) {
        const b = __app.BL[__app.BID[key]];
        if (b.shape === 'cross') { isoBox(g, x, y - 0.6, z, [5, 0, 5, 11, 12, 11], () => TILE[b.tex.side], k, ox, oy); continue; }
        isoBox(g, x, y - 0.6, z, key === 'roof' ? [-1, 0, -1, 17, 7, 17] : [0, 0, 0, 16, 16, 16], (f) => cubeTile(b, 0, f), k, ox, oy);
      }
      return c.toDataURL('image/png');
    }, [size, scale]);
    fs.writeFileSync(path.join(ROOT, name), Buffer.from(url.split(',')[1], 'base64'));
    console.log('  ✓ ' + name);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
