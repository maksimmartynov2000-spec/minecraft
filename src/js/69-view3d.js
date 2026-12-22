// ===================== Постройка со всех сторон: своя маленькая сцена для справочника и конструктора =====================
// Отдельный холст с WebGL. Заготовка ставится в мир-черновик PV.w и рисуется теми же функциями, что и мир:
// на время рисования подменяются R (холст, программа, текстура) и G.w — pvWith.
const PV = { cv: null, gl: null, w: null, cells: [], id: '', yaw: 0.6, pitch: 0.42, zoom: 1, spin: true, drag: null, c: [0, 0, 0], r: 10, op: null, bl: null, opN: 0, blN: 0, fail: false };
function pvInit() {
  if (PV.gl) return true;
  if (PV.fail || !R.ok) return false;
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) { PV.fail = true; return false; }
  Object.assign(PV, { cv, gl, pb: glProgram(gl, SH_BLOCK_V, SH_BLOCK_F), op: gl.createBuffer(), bl: gl.createBuffer(), life: gl.createBuffer(), sign: gl.createBuffer(), signTex: new Map(), clock: { text: '', tex: null }, photo: new Map() });
  cv.setAttribute('role', 'img');
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); Object.assign(PV, { gl: null, cv: null, id: '' }); });
  PV.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, PV.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ATLAS_W, ATLAS_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(getAtlas().data.buffer));
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  pvInput(cv);
  return true;
}
function pvWith(fn) {
  const s = [R.gl, R.pb, R.tex, LIFE.buf, LIFE.signBuf, LIFE.signTex, LIFE.mesh, CLOCK.tex, CLOCK.text, PHOTO.tex, G.w];
  [R.gl, R.pb, R.tex, LIFE.buf, LIFE.signBuf, LIFE.signTex, LIFE.mesh, CLOCK.tex, CLOCK.text, PHOTO.tex, G.w] = [PV.gl, PV.pb, PV.tex, PV.life, PV.sign, PV.signTex, PV.mesh, PV.clock.tex, PV.clock.text, PV.photo, PV.w];
  try { return fn(); } finally {
    PV.mesh = LIFE.mesh; PV.clock.tex = CLOCK.tex; PV.clock.text = CLOCK.text;
    [R.gl, R.pb, R.tex, LIFE.buf, LIFE.signBuf, LIFE.signTex, LIFE.mesh, CLOCK.tex, CLOCK.text, PHOTO.tex, G.w] = s;
  }
}
const PV_O = 2; // угол постройки в черновике
// поставить заготовку в черновик и собрать треугольники
function pvLoad(id) {
  const d = bpGet(id); if (!d || !pvInit()) return false;
  if (!PV.w || PV.w.id.length !== W * H * D) { PV.w = makeWorld('flat', 0, W); PV.w.light.fill(0xF0); PV.w.folkOff = false; }
  const w = PV.w, cs = new Set();
  for (const i of PV.cells) { w.id[i] = 0; w.meta[i] = 0; }
  w.mech.clear(); w.rides.clear(); w.rs.clear(); w.rideKey = ''; w.signs.clear(); w.ents = []; PV.cells = [];
  for (const [x0, y0, z0, n, meta, text] of d.cells) {
    const x = x0 + PV_O, y = y0 + 1, z = z0 + PV_O; if (!inb(x, y, z)) continue;
    rawSet(w, x, y, z, n, meta); const i = idx(x, y, z); PV.cells.push(i); if (text && BL[n].text) w.signs.set(i, text);
    for (const e of [[0, 0, 0], ...DIRS]) { const X = x + e[0], Y = y + e[1], Z = z + e[2]; if (inb(X, Y, Z)) cs.add((X >> 4) + NCX * ((Z >> 4) + NCZ * (Y >> 4))); }
  }
  pvWith(() => {
    for (const [x, y, z, n, meta] of d.items || []) { const X = x + PV_O, Y = y + 1, Z = z + PV_O, r = planItem(w, { x: X, y: Y, z: Z, face: 2, id: getId(w, X, Y, Z), meta: getMeta(w, X, Y, Z) }, BL[n].key, ITEM_YAW[meta & FMASK]); if (r.ent) entPut(w, r.ent, true); }
    const op = [], bl = []; let a = 0, b = 0;
    for (const k of cs) { const m = meshChunk(w, k % NCX, Math.floor(k / (NCX * NCZ)), Math.floor(k / NCX) % NCZ); if (m.op.length) { op.push(m.op); a += m.op.length; } if (m.bl.length) { bl.push(m.bl); b += m.bl.length; } }
    const join = (l, n) => { const o = new Float32Array(n); let p = 0; for (const q of l) { o.set(q, p); p += q.length; } return packVerts(o); };
    upload(PV.op, join(op, a)); PV.opN = a / VSTRIDE; upload(PV.bl, join(bl, b)); PV.blN = b / VSTRIDE;
  });
  const [sx, sy, sz] = d.size;
  PV.id = id; PV.c = [PV_O + sx / 2, 1 + sy / 2, PV_O + sz / 2]; PV.r = Math.max(2.2, Math.hypot(sx, sy, sz) / 2); PV.sz = d.size;
  return true;
}
// расстояние, с которого постройка помещается в кадр: по углам её коробки
function pvFit(bas, asp, fov) {
  const t = Math.tan(fov / 2), [sx, sy, sz] = PV.sz; let need = 1;
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) {
    const v = [a * sx / 2, b * sy / 2, c * sz / 2], dot = (q) => q[0] * v[0] + q[1] * v[1] + q[2] * v[2], f = dot(bas.f);
    need = Math.max(need, Math.abs(dot(bas.u)) / t - f, Math.abs(dot(bas.r)) / t / asp - f);
  }
  return need * 1.06;
}
function pvDraw(w, h, yaw, pitch, zoom, time) {
  const gl = PV.gl, cv = PV.cv;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  pvWith(() => {
    const Y = Math.PI + yaw, bas = camBasis(Y, -pitch), fov = 0.5, dist = pvFit(bas, w / h, fov) / zoom, pos = PV.c.map((v, i) => v - bas.f[i] * dist);
    const MVP = M4.mul(M4.persp(fov, w / h, Math.max(0.1, dist - PV.r * 2.2), dist + PV.r * 2.5), M4.view(pos, bas.r, bas.u, bas.f)), pb = R.pb, u = pb.u;
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND);
    gl.useProgram(pb.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tex); gl.uniform1i(u.uTex, 0);
    gl.uniformMatrix4fv(u.uMVP, false, MVP); gl.uniform3fv(u.uCam, pos); gl.uniform3f(u.uOff, 0, 0, 0); gl.uniform1f(u.uDay, 1); gl.uniform3f(u.uSky, 1, 1, 1);
    gl.uniform4fv(u.uWT, R.wt); gl.uniform3fv(u.uWM, R.wm); gl.uniform1f(u.uSnow, 0); gl.uniform1f(u.uWet, 0); gl.uniform3f(u.uFog, 0.8, 0.9, 1); gl.uniform2f(u.uFogR, 1e5, 2e5);
    gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uWater, 0); gl.uniform1f(u.uTime, time); gl.uniform4f(u.uTint, 0, 0, 0, 0);
    if (PV.opN) { bindBlockAttribs(PV.op, true); gl.drawArrays(gl.TRIANGLES, 0, PV.opN); }
    const out = LIFE.mesh = LIFE.mesh || new MeshBuf(), cam = { pos, fogFar: 1e4 }; out.n = 0;
    for (const e of PV.w.ents) if (isPet(e)) petMesh(out, e); else if (e.k === 'cart') cartMesh(out, e); else if (e.k === 'boat') boatMesh(out, e, 0); else if (isFolk(e)) folkMesh(out, e);
    life7(out, cam, { time });
    gl.disable(gl.CULL_FACE);
    if (out.n) { upload(LIFE.buf, out.a.subarray(0, out.n)); bindBlockAttribs(LIFE.buf); gl.drawArrays(gl.TRIANGLES, 0, out.n / VSTRIDE); }
    signsDraw(cam);
    if (PV.blN) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(u.uAlpha, 0.78); gl.uniform1f(u.uWater, 1); bindBlockAttribs(PV.bl, true); gl.drawArrays(gl.TRIANGLES, 0, PV.blN); }
    unbindBlock();
  });
}
// вертеть пальцем, приближать двумя пальцами или колёсиком
function pvInput(cv) {
  const pts = new Map(); let d0 = 0, z0 = 1;
  const two = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.addEventListener('pointerdown', (e) => { PV.spin = false; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { d0 = two(); z0 = PV.zoom; } try { cv.setPointerCapture(e.pointerId); } catch (q) { /* не страшно */ } e.preventDefault(); });
  cv.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) PV.zoom = clamp(z0 * two() / Math.max(20, d0), 0.6, 5);
    else { PV.yaw -= dx * 0.011; PV.pitch = clamp(PV.pitch + dy * 0.008, -0.25, 1.45); }
    PV.dirty = true; e.preventDefault();
  });
  for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, (e) => pts.delete(e.pointerId));
  cv.addEventListener('wheel', (e) => { PV.spin = false; PV.zoom = clamp(PV.zoom * Math.exp(-e.deltaY * 0.002), 0.6, 5); PV.dirty = true; e.preventDefault(); }, { passive: false });
}
// показать постройку в рамке el (окно справочника); keep — не менять поворот
function pvShow(el, id, keep) {
  if (!el) return false;
  if (!pvLoad(id)) { el.innerHTML = '<img alt="" src="' + bpIcon(id) + '">'; return false; }
  if (!keep) { PV.yaw = 0.62; PV.pitch = 0.36; PV.zoom = 1; PV.spin = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) && !eco(); }
  if (PV.cv.parentNode !== el) { el.innerHTML = ''; el.appendChild(PV.cv); }
  PV.cv.setAttribute('aria-label', bpGet(id).name + ': вид со всех сторон'); PV.dirty = true;
  if (!PV.run) { PV.run = true; PV.t = now(); requestAnimationFrame(pvTick); }
  return true;
}
function pvTick(t) {
  const cv = PV.cv;
  if (!cv || !cv.isConnected || !PV.gl) { PV.run = false; return; }
  const dt = Math.min(0.1, Math.max(0, (now() - PV.t) / 1000)); PV.t = now();
  if (PV.spin) { PV.yaw += dt * 0.35; PV.dirty = true; }
  const r = cv.parentNode.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(1, Math.round(r.width * k)), h = Math.max(1, Math.round(r.height * k));
  if (w !== cv.width || h !== cv.height) PV.dirty = true;
  if (PV.dirty) { PV.dirty = false; pvDraw(w, h, PV.yaw, PV.pitch, PV.zoom, t / 1000); }
  requestAnimationFrame(pvTick);
}
// картинка для карточки справочника
function pvIcon(id, n) {
  if (!pvLoad(id)) return null;
  pvDraw(n, n, 0.62, 0.42, 1, 0);
  const url = PV.cv.toDataURL(); PV.id = '';
  return url;
}
