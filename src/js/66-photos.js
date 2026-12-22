// ===================== Альбом и рамки со своими снимками =====================
// Снимок из фоторежима: JPEG до 640 px по длинной стороне. Хранится там же, где миры (dbPut), под именем «ph:<номер>»;
// список — localStorage «sht:photos» [{id, a — ширина / высота, t — когда}]. В рамке — текст «p:<номер>» (w.signs), в файл мира снимки едут сами.
const PHOTO = { tex: new Map(), url: new Map() }, PHOTO_MAX = 60, PHOTO_SIDE = 640;
const photos = () => store.get('photos', []).filter((p) => p && typeof p.id === 'string' && p.a > 0);
const photoOf = (text) => (/^p:[\w-]{1,30}$/.test(text || '') ? text.slice(2) : '');
async function photoAdd(cv) {
  const l = photos(); if (l.length >= PHOTO_MAX) throw new Error('В альбоме уже ' + PHOTO_MAX + ' снимков — удалите лишние');
  const k = Math.min(1, PHOTO_SIDE / Math.max(cv.width, cv.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(cv.width * k)); c.height = Math.max(1, Math.round(cv.height * k));
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.84)); if (!blob) throw new Error('Не получилось сохранить снимок');
  const id = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  await dbPut('ph:' + id, new Uint8Array(await blob.arrayBuffer()));
  store.set('photos', [{ id, a: Math.round(c.width / c.height * 1000) / 1000, t: Date.now() }, ...photos()]);
  return id;
}
async function photoDel(id) {
  store.set('photos', photos().filter((p) => p.id !== id));
  const u = PHOTO.url.get(id); if (u) { URL.revokeObjectURL(u); PHOTO.url.delete(id); }
  const t = PHOTO.tex.get(id); if (t && t.tex) R.gl.deleteTexture(t.tex); PHOTO.tex.delete(id);
  await dbDel('ph:' + id); need();
}
async function photoUrl(id) {
  if (PHOTO.url.has(id)) return PHOTO.url.get(id);
  const b = await dbGet('ph:' + id).catch(() => null); if (!b) return '';
  const u = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); PHOTO.url.set(id, u); return u;
}
// текстура снимка: 512 × 512 с уменьшенными копиями (издалека не рябит); пока грузится — null
function photoTexture(id) {
  let r = PHOTO.tex.get(id); if (r) return r.tex;
  PHOTO.tex.set(id, r = { tex: null });
  photoUrl(id).then((u) => {
    if (!u) return;
    const im = new Image();
    im.onload = () => {
      if (!R.ok || PHOTO.tex.get(id) !== r) return;
      const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, 512, 512);
      const gl = R.gl; r.a = im.naturalWidth / im.naturalHeight; r.tex = canvasTex(c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.bindTexture(gl.TEXTURE_2D, R.tex); need();
      if (PHOTO.tex.size > 24) for (const [k, v] of PHOTO.tex) { if (k === id || !v.tex) continue; gl.deleteTexture(v.tex); PHOTO.tex.delete(k); break; }
    };
    im.src = u;
  });
  return null;
}
// снимок на всю группу соединённых рамок (кадр обрезан по форме рамки)
function photoQuad(out, runs, w, i, x, y, z, text) {
  const id = photoOf(text); if (!id) return;
  const seen = runs.seen || (runs.seen = new Set()); if (seen.has(i)) return;
  const G0 = artGroup(w, x, y, z); for (const c of G0.cells) seen.add(idx(c[0], c[1], c[2]));
  const tex = photoTexture(id); if (!tex) return;
  const a = PHOTO.tex.get(id).a, b = G0.n / G0.m, ku = Math.min(1, b / a), kv = Math.min(1, a / b), from = out.n / VSTRIDE;
  for (const c of G0.cells) {
    const [p, q] = artIJ(G0, c[0], c[1], c[2]), l = w.light[idx(c[0], c[1], c[2])], sky = (l >> 4) / 15, blk = (l & 15) / 15;
    const V = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => [...wallPt(G0.f, c[0], c[1], c[2], u, v, 1.35 / 16), 0.5 + ((p + u) / G0.n - 0.5) * ku, 0.5 + ((q + v) / G0.m - 0.5) * kv]);
    for (const k of QI) out.v(V[k][0], V[k][1], V[k][2], V[k][3], V[k][4], sky, blk, 0.98);
  }
  runs.push([tex, from, out.n / VSTRIDE - from]);
}
// повесить снимок в рамку (и во все соединённые с ней)
function frameSet(at, id) {
  if (getId(G.w, at[0], at[1], at[2]) !== BID.photoframe) return false;
  const g = artGroup(G.w, at[0], at[1], at[2]), t = id ? 'p:' + id : '';
  editCells(g.cells.map(([x, y, z]) => [x, y, z, BID.photoframe, getMeta(G.w, x, y, z), t])); need(); return true;
}
// снимки, которые висят в мире (для файла мира): {номер: base64}
async function photosOf(view) {
  const out = {}; if (!view || !Array.isArray(view.signs)) return out;
  for (const s of view.signs) { const id = Array.isArray(s) && photoOf(s[1]); if (!id || out[id]) continue; const b = await dbGet('ph:' + id).catch(() => null); if (b) out[id] = b64enc(b); }
  return out;
}
async function photosPut(list) {
  if (!list || typeof list !== 'object') return;
  const have = photos(), add = [];
  for (const [id, data] of Object.entries(list).slice(0, PHOTO_MAX)) {
    if (!photoOf('p:' + id) || typeof data !== 'string' || have.some((p) => p.id === id)) continue;
    let b; try { b = b64dec(data); } catch (e) { continue; }
    if (b[0] !== 0xff || b[1] !== 0xd8 || b.length > 2e6) continue; // не JPEG
    await dbPut('ph:' + id, b); add.push({ id, a: 1.5, t: Date.now() });
  }
  if (add.length) store.set('photos', [...add, ...photos()]);
}
// ---------- окно «Фото в рамку» ----------
function showFrame(x, y, z) {
  UI.frameAt = [x, y, z];
  const g = artGroup(G.w, x, y, z), cur = g.cells.map((c) => photoOf(G.w.signs.get(idx(c[0], c[1], c[2])))).find(Boolean) || '', l = photos();
  let h = head('Фото в рамку');
  h += '<p class="note">' + (g.cells.length > 1 ? 'Рамка ' + g.n + ' × ' + g.m + ' — одно фото на всю.' : 'Рамки рядом сливаются в одну большую: поставьте 2 × 2 или 3 × 2.') + '</p>';
  h += '<div class="btns"><button type="button" class="btn primary" data-act="frshot">' + ICO.cam + 'Сделать снимок</button>' + (cur ? '<button type="button" class="btn" data-act="frset" data-id="">Убрать фото</button>' : '') + '</div>';
  if (l.length) h += '<div class="cat">Альбом</div><div class="album">' + l.map((p) => '<div class="ph' + (p.id === cur ? ' on' : '') + '"><button type="button" class="pi" data-act="frset" data-id="' + p.id + '" aria-label="Повесить этот снимок"><img data-ph="' + p.id + '" alt=""></button><button type="button" class="gb phd" data-act="phdel" data-id="' + p.id + '" aria-label="Удалить снимок">' + ICO.x + '</button></div>').join('') + '</div>';
  openSheet('frame', h, true); albumLoad();
}
function albumLoad() { for (const im of document.querySelectorAll('#sheet img[data-ph]')) photoUrl(im.dataset.ph).then((u) => { if (u) im.src = u; }); }
