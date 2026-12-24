// ===================== Версия 12: настоящие тени от солнца =====================
// Мир один раз рисуется «глазами солнца» в карту глубин 2048 × 2048 — сразу весь, поэтому от камеры она не зависит и перерисовывается,
// только когда солнце сдвинулось или что-то построили. Потом каждая точка блока сверяется с картой: ближе к солнцу что-то есть — тень.
// Теней нет (выключены, ночь, пасмурно) — работает прежняя программа блоков R.pb0: и картинка, и время кадра те же, что без этого файла.
// Настройка sht:shade: 'auto' — пока устройство успевает, 'on', 'off'. Не успевает — «Авто» убирает их на три дня (sht:shadeSlow).
const SHADE = { n: 2048, t: 0, dir: null, dirty: true, fail: false, mode: store.get('shade', 'auto'), slow: +store.get('shadeSlow', 0) || 0, draws: 0 };
const SHADE_REST = 3 * 24 * 3600 * 1000;
const shadeWait = () => { const d = Date.now() - SHADE.slow; return d >= 0 && d < SHADE_REST; };
const shadeOn = () => !SHADE.fail && (SHADE.mode === 'on' || (SHADE.mode !== 'off' && !eco() && !shadeWait() && (!window.__calm || !!window.__shade)));
// насколько тени видны: у горизонта, ночью и в пасмурную погоду их нет
const shadeK = (sk, cover) => sstep(0.1, 0.34, sk.sun[1]) * (1 - sstep(0.15, 0.7, cover));
// «Авто»: долго не успеваем — сначала убрать тени, чёткость прежняя. Выбрал сам игрок — не трогаем
function shadeDrop() {
  if (SHADE.mode !== 'auto' || !shadeOn() || !SHADE.used) return false;
  SHADE.slow = Date.now(); store.set('shadeSlow', SHADE.slow); need(); return true;
}
function shadeSet(mode) { SHADE.mode = mode; store.set('shade', mode); SHADE.slow = 0; store.set('shadeSlow', 0); SHADE.dirty = true; need(); }
const SH_DEPTH_V = `attribute vec3 aPos; attribute vec2 aUV; uniform mat4 uMVP; uniform float uPS; varying vec2 vUV; varying float vZ;
void main(){ vUV = aUV; gl_Position = uMVP * vec4(aPos * uPS, 1.0); vZ = gl_Position.z * 0.5 + 0.5; }`;
const SH_DEPTH_F = HP + `uniform sampler2D uTex; varying vec2 vUV; varying float vZ;
void main(){ if (texture2D(uTex, vUV).a < 0.5) discard; vec2 e = fract(clamp(vZ, 0.0, 0.9999) * vec2(1.0, 255.0)); e.x -= e.y / 255.0; gl_FragColor = vec4(e, 0.0, 1.0); }`;
function shadeInit() {
  if (R.pbS) return true;
  const gl = R.gl;
  try {
    if (!gl.getExtension('OES_standard_derivatives')) throw new Error('ext');
    const p = glProgram(gl, SH_BLOCK_V, '#extension GL_OES_standard_derivatives : enable\n#define SUNSHADE\n' + SH_BLOCK_F), n = SHADE.n = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
    R.sd = glProgram(gl, SH_DEPTH_V, SH_DEPTH_F);
    R.shTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, R.shTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    R.shFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, R.shFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.shTex, 0);
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, n, n); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    const okFb = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0);
    if (!okFb) throw new Error('fb');
    gl.useProgram(p.p); gl.uniform1i(p.u.uT4, 1); gl.uniform1i(p.u.uT1, 2); gl.uniform1i(p.u.uSM, 3); gl.uniform1f(p.u.uSN, n);
    R.pbS = p; SHADE.dirty = true; return true;
  } catch (e) { SHADE.fail = true; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); return false; } // не вышло — играем без теней
}
// взгляд солнца: весь мир от дна до самого верхнего занятого куска помещается в карту
function shadeMat(sun, top) {
  const f = sun.map((v) => -v), b = camBasis(Math.atan2(-f[0], -f[2]), Math.asin(clamp(f[1], -1, 1))), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], ax = [b.r, b.u, f];
  for (const x of [0, W]) for (const y of [0, top]) for (const z of [0, D]) ax.forEach((a, i) => { const v = a[0] * x + a[1] * y + a[2] * z; lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); });
  const m = new Float32Array(16);
  ax.forEach((a, i) => { const k = 1.99 / (hi[i] - lo[i]); for (let c = 0; c < 3; c++) m[c * 4 + i] = a[c] * k; m[12 + i] = -(hi[i] + lo[i]) / 2 * k; });
  m[15] = 1; return { m, size: Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 1.99 * 2 };
}
function shadeDraw(sun) {
  const gl = R.gl, p = R.sd; let top = 16;
  R.chunks.forEach((c, k) => { if (c.opN) top = Math.max(top, (Math.floor(k / (NCX * NCZ)) + 1) * CS); });
  const L = shadeMat(sun, top); SHADE.m = L.m; SHADE.off = 2.1 * L.size / SHADE.n;
  gl.bindFramebuffer(gl.FRAMEBUFFER, R.shFb); gl.viewport(0, 0, SHADE.n, SHADE.n); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tex); gl.uniform1i(p.u.uTex, 0); gl.uniformMatrix4fv(p.u.uMVP, false, L.m); gl.uniform1f(p.u.uPS, 1 / PACK_POS);
  gl.enableVertexAttribArray(p.a.aPos); gl.enableVertexAttribArray(p.a.aUV);
  for (const c of R.chunks) if (c.opN) { gl.bindBuffer(gl.ARRAY_BUFFER, c.op); gl.vertexAttribPointer(p.a.aPos, 3, gl.SHORT, false, 16, 0); gl.vertexAttribPointer(p.a.aUV, 2, gl.UNSIGNED_SHORT, true, 16, 8); gl.drawArrays(gl.TRIANGLES, 0, c.opN); }
  gl.disableVertexAttribArray(p.a.aPos); gl.disableVertexAttribArray(p.a.aUV);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  SHADE.dir = sun.slice(); SHADE.t = now(); SHADE.dirty = false; SHADE.draws++;
}
// перед кадром: насколько видны тени (0 — рисуем прежней программой); карта — не чаще 8 раз в секунду
function shadeFrame(opt) {
  SHADE.used = false;
  if (opt.plain || opt.under || !shadeOn()) return 0;
  const k = shadeK(opt.sky, ((opt.cov || 0) - 0.26) / 0.74); if (k < 0.02 || !shadeInit()) return 0;
  const s = opt.sky.sun, d = SHADE.dir, turned = !d || Math.hypot(s[0] - d[0], s[1] - d[1], s[2] - d[2]) > 0.006;
  if (SHADE.dirty || turned) { if (!d || now() - SHADE.t > 120) shadeDraw(s); else need(); }
  SHADE.used = true; return k;
}
function shadeBind(k) {
  const gl = R.gl, u = R.pb.u; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, R.shTex); gl.activeTexture(gl.TEXTURE0);
  gl.uniformMatrix4fv(u.uSP, false, SHADE.m); gl.uniform1f(u.uSO, SHADE.off); gl.uniform3fv(u.uSun, SHADE.dir); gl.uniform1f(u.uSK, k);
}
const SHADE_OPTS = [['auto', 'Авто'], ['on', 'Есть'], ['off', 'Нет']];
const shadeNote = () => (SHADE.fail ? 'На этом устройстве тени не работают' : SHADE.mode === 'on' ? 'Есть всегда, даже если игра идёт медленнее' : SHADE.mode === 'off' ? 'Без теней — так быстрее и меньше расход батареи' : shadeWait() ? 'Устройство не успевало — тени убраны. Включить всё равно — «Есть»' : 'Есть, пока устройство успевает; в экономии батареи их нет');
const shadeRow = () => '<div class="cat">Тени от солнца</div>' + opts('shade', SHADE_OPTS, SHADE.mode) + '<p class="shn">' + shadeNote() + '</p>';
