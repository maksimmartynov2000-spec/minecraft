// ===================== Рисование (WebGL, без библиотек) =====================
// Небо (градиент, солнце, луна, звёзды, облака) → куски мира → животные и вагонетки → океан вокруг → вода → дым, дождь, искры →
// призрак заготовки → область → рамка выделения.
// Камера: pos, yaw (поворот; 0 — смотрим на −z), pitch (вверх — плюс), fov.
const M4 = {
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]); },
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  view(pos, r, u, f) { return new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -(r[0] * pos[0] + r[1] * pos[1] + r[2] * pos[2]), -(u[0] * pos[0] + u[1] * pos[1] + u[2] * pos[2]), f[0] * pos[0] + f[1] * pos[1] + f[2] * pos[2], 1]); },
};
function camBasis(yaw, pitch) {
  const cp = Math.cos(pitch);
  const f = [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
  const r = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { f, r, u };
}

// На iPhone mediump — 16 бит: для координат мира этого мало, поэтому везде highp, где он есть.
const HP = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;
const SH_BLOCK_V = `
attribute vec3 aPos; attribute vec2 aUV; attribute vec3 aL;
uniform mat4 uMVP; uniform vec3 uCam; uniform vec3 uOff; uniform float uPS; uniform float uPx;
varying vec2 vUV; varying vec3 vL; varying float vDist; varying vec3 vW; varying float vF;
// vF — сколько точек плитки приходится на точку экрана (землю под острым углом видно сжатой)
void main(){ vec3 p = aPos * uPS + uOff; vUV = aUV; vL = aL; vW = p; vDist = length(p - uCam); vF = vDist * uPx * (aL.z < 0.0 ? 1.0 / sqrt(clamp(abs(uCam.y - p.y) / max(vDist, 0.1), 0.05, 1.0)) : 1.0); gl_Position = uMVP * vec4(p, 1.0);}`;
// vL: свет неба, свет ламп, затенение (со знаком минус — верхняя грань: на неё ложится снег и дождь)
const SH_BLOCK_F = HP + `
uniform sampler2D uTex; uniform float uDay; uniform vec3 uSky; uniform vec3 uFog; uniform vec2 uFogR; uniform float uAlpha; uniform float uWater; uniform float uTime; uniform vec4 uTint;
uniform vec4 uWT; uniform vec3 uWM; uniform float uSnow; uniform float uWet; uniform sampler2D uT4; uniform sampler2D uT1;
varying vec2 vUV; varying vec3 vL; varying float vDist; varying vec3 vW; varying float vF;
#ifdef SUNSHADE
uniform sampler2D uSM; uniform float uSN; uniform float uSO; uniform float uSK; uniform mat4 uSP; uniform vec3 uSun;
float lit1(vec2 p, float z){ return step(z, dot(texture2D(uSM, p).rg, vec2(1.0, 1.0 / 255.0))); }
// освещено ли солнцем. Грань от солнца — всегда в тени; остальные сверяем с картой, чуть отступив от грани (uSO — две точки карты):
// иначе у кромок блоков пунктир. Наклонные плоскости (трава, цветы) отступают к солнцу
float sunlit(){
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), a = abs(n); float ax = step(0.97, max(a.x, max(a.y, a.z)));
  float face = mix(1.0, smoothstep(0.0, 0.1, dot(n, uSun)), ax); if (face <= 0.0) return 0.0;
  vec3 s = (uSP * vec4(vW + mix(uSun, n, ax) * uSO, 1.0)).xyz * 0.5 + 0.5;
  vec2 q = s.xy * uSN - 0.5, f = fract(q), b = (floor(q) + 0.5) / uSN; float e = 1.0 / uSN, z = s.z - 0.0002;
  return face * mix(mix(lit1(b, z), lit1(b + vec2(e, 0.0), z), f.x), mix(lit1(b + vec2(0.0, e), z), lit1(b + e, z), f.x), f.y); }
#endif
float cv(float x){ return mix(x, x / (3.0 - 2.0 * x), 0.55); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec4 t; float far = 0.0;
  if (uWater > 0.5) {
    // вода течёт: плитка едет по миру двумя слоями
    vec2 g = vW.xz + vec2(vW.y * 0.7);
    vec2 a = (floor(fract(g + uTime * vec2(0.11, 0.07)) * 16.0) + 0.5) / 16.0, b = (floor(fract(g.yx * 0.5 - uTime * vec2(0.06, 0.09)) * 16.0) + 0.5) / 16.0;
    t = mix(texture2D(uTex, uWT.xy + a * uWT.zw), texture2D(uTex, uWT.xy + b * uWT.zw), 0.45);
    t.rgb = mix(t.rgb, uWM, smoothstep(25.0, 90.0, vDist)); // вдали рисунок воды мельче точки экрана — ровный цвет, без ряби
  } else {
    t = texture2D(uTex, vUV);
    // вдали точки плитки мельче точек экрана: вместо случайных — средний цвет четверти плитки, потом всей. Каждая плитка усредняется
    // сама по себе, соседние не смешиваются — швов нет. Дырки в листве вдали заполняются, стекло и цветы остаются с дырками.
    far = smoothstep(0.8, 1.9, vF);
    if (far > 0.0) {
      vec4 m = texture2D(uT1, vUV); float full = step(0.6, m.a);
      m = mix(texture2D(uT4, vUV), m, smoothstep(2.6, 6.0, vF));
      if (t.a > 0.5) t.rgb = mix(t.rgb, m.rgb, far); else if (full > 0.5 && m.a > 0.4 && far > 0.5) t = vec4(m.rgb, 1.0);
    }
  }
  vec3 c;
  if (t.a < 0.5) {
    // стекло ночью: если рядом свет (лампа, факел за окном) — окно светится тёплым
    float g = clamp(cv(vL.y) * 1.5 - 0.35, 0.0, 1.0) * (1.0 - uDay);
    if (t.a < 0.08 || g < 0.15 || uAlpha < 0.99) discard;
    c = vec3(1.0, 0.78, 0.45) * (0.45 + 0.6 * g);
  } else {
    float sky = cv(clamp(vL.x, 0.0, 1.0));
    float up = vL.z < 0.0 ? smoothstep(0.8, 0.97, vL.x) : 0.0;
    if (uSnow > 0.0 && uWater < 0.5) t.rgb = mix(t.rgb, vec3(0.92, 0.95, 1.0) * (0.95 + 0.05 * mix(h2(floor(vW.xz * 16.0)), 0.5, far)), 0.94 * up * clamp(uSnow * 1.7 - 0.7 * h2(floor(vW.xz * 8.0 + 0.01)), 0.0, 1.0));
    vec3 skyCol = uSky * sky * (1.0 - 0.16 * uWet * up);
#ifdef SUNSHADE
    // в глубине комнаты и так темно — там солнце ничего не меняет; на стенах тень мягче, чем на земле
    if (uSK > 0.0 && uWater < 0.5) skyCol *= 1.0 - vec3(0.47, 0.42, 0.33) * (vL.z < 0.0 ? 1.0 : 0.72) * uSK * smoothstep(0.3, 0.85, vL.x) * (1.0 - sunlit());
#endif
    vec3 blkCol = vec3(1.0, 0.84, 0.62) * cv(clamp(vL.y, 0.0, 1.0)) * 1.05;
    vec3 light = max(max(skyCol, blkCol), vec3(0.045, 0.05, 0.07));
    c = t.rgb * light * abs(vL.z);
    if (uWater > 0.5) c += vec3(0.32, 0.34, 0.36) * uDay * vL.x * step(0.985, fract(h2(floor(vW.xz * 4.0)) + uTime * 0.09)) * (1.0 - smoothstep(50.0, 130.0, vDist));
  }
  c = mix(c, uTint.rgb, uTint.a);
  float f = clamp((vDist - uFogR.x) / (uFogR.y - uFogR.x), 0.0, 1.0);
  gl_FragColor = vec4(mix(c, uFog, f * f * (3.0 - 2.0 * f)), uAlpha);
}`;
const SH_SKY_V = `attribute vec2 aP; varying vec2 vP; void main(){ vP = aP; gl_Position = vec4(aP, 0.9999, 1.0); }`;
const SH_SKY_F = HP + `
uniform vec3 uR; uniform vec3 uU; uniform vec3 uF; uniform vec2 uT; uniform float uDay; uniform float uDusk; uniform vec3 uSun; uniform vec3 uMoon; uniform vec3 uTop; uniform vec3 uHor;
uniform sampler2D uCl; uniform vec3 uCO; uniform vec3 uCC; uniform float uCov;
varying vec2 vP;
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main(){
  vec3 d = normalize(uF + vP.x * uT.x * uR + vP.y * uT.y * uU);
  float h = d.y;
  vec3 c = mix(uHor, uTop, pow(clamp(h, 0.0, 1.0), 0.55));
  if (h < 0.0) c = uHor * (1.0 + h * 0.25);
  float clr = 1.0 - smoothstep(0.55, 0.95, uCov);
  float s = dot(d, uSun);
  c += uDusk * vec3(0.95, 0.38, 0.12) * pow(max(s, 0.0), 6.0) * 0.55 * (1.0 - smoothstep(0.0, 0.7, abs(h)));
  float vs = smoothstep(-0.03, 0.03, h);
  c += vs * clr * vec3(1.0, mix(0.92, 0.62, uDusk), mix(0.7, 0.35, uDusk)) * (smoothstep(0.9984, 0.9991, s) * 1.2 + pow(max(s, 0.0), 300.0) * 0.35) * smoothstep(0.0, 0.25, uDay + uDusk);
  float m = dot(d, uMoon), cr = dot(d, normalize(uMoon + vec3(0.018, 0.012, 0.0)));
  c += vs * clr * (1.0 - uDay) * vec3(0.85, 0.88, 0.95) * smoothstep(0.9987, 0.9992, m) * (1.0 - 0.85 * smoothstep(0.9989, 0.9993, cr));
  vec3 q = floor(d * 260.0);
  c += clr * (1.0 - uDay) * (1.0 - 0.7 * uDusk) * step(0.9975, h3(q)) * smoothstep(0.02, 0.2, h) * (0.5 + 0.5 * h3(q + 3.0)) * 0.9;
  if (h > 0.015) {
    vec2 p = (uCO.xy + d.xz / h * uCO.z) / 1792.0;
    float n = texture2D(uCl, p).r * 0.7 + texture2D(uCl, p * 2.0 + 0.37).r * 0.3;
    float k = step(1.0 - uCov * 0.62 - 0.17, n);
    c = mix(c, uCC * (0.93 + 0.07 * step(0.72, n)), k * smoothstep(0.015, 0.16, h) * 0.86);
  }
  gl_FragColor = vec4(c, 1.0);
}`;
const SH_PLAIN_V = `
attribute vec3 aPos; uniform mat4 uMVP; varying vec3 vW;
void main(){ vW = aPos; gl_Position = uMVP * vec4(aPos, 1.0); }`;
const SH_PLAIN_F = HP + `
uniform vec4 uCol; uniform float uDay; uniform vec3 uCam; uniform vec3 uFog; uniform vec2 uFogR; uniform float uTime; uniform float uWave; uniform float uSnow; uniform sampler2D uTex; uniform vec4 uWT; uniform vec3 uWM;
varying vec3 vW;
void main(){
  float vDist = length(vW - uCam); // в каждой точке: у океана треугольники огромные, между углами расстояние не прямая
  vec3 c = uCol.rgb;
  if (uWave > 1.5) { // пески за краем пустыни — та же плитка, что и у блоков
    vec2 a = (floor(fract(vW.xz) * 16.0) + 0.5) / 16.0;
    c *= mix(mix(texture2D(uTex, uWT.xy + a * uWT.zw).rgb, uWM, smoothstep(30.0, 100.0, vDist)), vec3(0.9, 0.93, 0.98), 0.94 * uSnow);
  } else if (uWave > 0.5) { // океан — та же вода, что и у берега
    vec2 g = vW.xz + vec2(vW.y * 0.7);
    vec2 a = (floor(fract(g + uTime * vec2(0.11, 0.07)) * 16.0) + 0.5) / 16.0, b = (floor(fract(g.yx * 0.5 - uTime * vec2(0.06, 0.09)) * 16.0) + 0.5) / 16.0;
    c *= mix(mix(texture2D(uTex, uWT.xy + a * uWT.zw), texture2D(uTex, uWT.xy + b * uWT.zw), 0.45).rgb, uWM, smoothstep(25.0, 90.0, vDist));
    c += uDay * vec3(0.32, 0.34, 0.36) * step(0.985, fract(fract(sin(dot(floor(vW.xz * 4.0), vec2(12.9898, 78.233))) * 43758.5453) + uTime * 0.09)) * (1.0 - smoothstep(50.0, 130.0, vDist));
  }
  float f = clamp((vDist - uFogR.x) / (uFogR.y - uFogR.x), 0.0, 1.0);
  gl_FragColor = vec4(mix(c, uFog, f * f * (3.0 - 2.0 * f)), uCol.a);
}`;
// цветные точки и брызги: дым, капли, снег, искры, светлячки
const SH_DOT_V = `attribute vec3 aPos; attribute vec4 aCol; uniform mat4 uMVP; varying vec4 vC; void main(){ vC = aCol; gl_Position = uMVP * vec4(aPos, 1.0); }`;
const SH_DOT_F = `precision mediump float; varying vec4 vC; void main(){ gl_FragColor = vC; }`;

const R = {
  gl: null, cv: null, ok: false, chunks: [], dpr: 1,
  dayMix: 1, ghostBuf: null, ghostN: 0, ghostWrongBuf: null, ghostWrongN: 0, ghostDim: null, ghostDimN: 0, ghostDirty: true, ghostStyle: store.get('ghost', 'mat') === 'outline' ? 'outline' : 'mat',
  prev: null, prevBuf: null, prevN: 0, prevDirty: false,
  sel: null, lost: false,
};
function glProgram(gl, vs, fs) {
  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, a = {};
  const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < nu; i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
  for (let i = 0; i < na; i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
  return { p, u, a };
}
function glInit(canvas) {
  R.cv = canvas;
  const opt = { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
  const gl = canvas.getContext('webgl', opt) || canvas.getContext('experimental-webgl', opt);
  if (!gl) return false;
  R.gl = gl;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); R.lost = true; R.ok = false; }, false);
  canvas.addEventListener('webglcontextrestored', () => { R.lost = false; R.ghostMat = null; glSetup(); for (let k = 0; k < NCX * NCY * NCZ; k++) G.dirty.add(k); R.ghostDirty = true; }, false);
  glSetup();
  return R.ok;
}
function glSetup() {
  const gl = R.gl;
  R.pb = R.pb0 = glProgram(gl, SH_BLOCK_V, SH_BLOCK_F); R.pbS = null; SHADE.dir = null; // 51-shade: программа с тенями — когда понадобится
  R.ps = glProgram(gl, SH_SKY_V, SH_SKY_F);
  R.pp = glProgram(gl, SH_PLAIN_V, SH_PLAIN_F);
  R.pd = glProgram(gl, SH_DOT_V, SH_DOT_F);
  if (typeof lifeSetup === 'function') lifeSetup();
  // атлас
  const atlas = getAtlas();
  R.avg = atlas.avg;
  R.tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, R.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ATLAS_W, ATLAS_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(atlas.data.buffer));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  for (const [tile, wt, wm] of [['water', 'wt', 'wm'], ['sand', 'st', 'sm']]) { const n = TILE[tile], [u0, v0] = tileUV(n, 0, 0), [u1, v1] = tileUV(n, 1, 1); R[wt] = [u0, v0, u1 - u0, v1 - v0];
    // средний цвет воды и песка — для дали
    const A = getAtlas().data, m = [0, 0, 0], X = (n % ATLAS_COLS) * TS, Y = Math.floor(n / ATLAS_COLS) * TS;
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) for (let k = 0; k < 3; k++) m[k] += A[((Y + y) * ATLAS_W + X + x) * 4 + k] / 255 / TS / TS;
    R[wm] = m; }
  farTex(gl, atlas.data);
  // облака: шум 128 × 128, повторяется
  {
    const N = 128, r = rng(77), L = [32, 16, 8].map((p) => { const m = N / p, g = new Float32Array(m * m); for (let i = 0; i < g.length; i++) g[i] = r(); return (x, y) => { const fx = x / p, fy = y / p, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = smooth(fx - x0), ty = smooth(fy - y0), q = (a, b) => g[(a % m) + m * (b % m)]; return lerp(lerp(q(x0, y0), q(x0 + 1, y0), tx), lerp(q(x0, y0 + 1), q(x0 + 1, y0 + 1), tx), ty); }; });
    const px = new Uint8Array(N * N * 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = clamp((L[0](x, y) * 0.5 + L[1](x, y) * 0.32 + L[2](x, y) * 0.18 - 0.2) / 0.6, 0, 1) * 255; px[(x + N * y) * 3] = px[(x + N * y) * 3 + 1] = px[(x + N * y) * 3 + 2] = v; }
    R.cloudTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, R.cloudTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, N, N, 0, gl.RGB, gl.UNSIGNED_BYTE, px); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  R.areaBuf = gl.createBuffer();
  R.skyBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, R.skyBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  R.chunks = [];
  for (let k = 0; k < NCX * NCY * NCZ; k++) R.chunks.push({ op: null, opN: 0, bl: null, blN: 0 });
  R.planeBuf = gl.createBuffer(); R.floorBuf = gl.createBuffer(); R.selBuf = gl.createBuffer();
  R.ghostBuf = gl.createBuffer(); R.ghostWrongBuf = gl.createBuffer(); R.ghostDim = gl.createBuffer(); R.prevBuf = gl.createBuffer(); R.ghostEdgeBuf = gl.createBuffer(); R.ghostEdgeN = 0;
  R.planeFor = null;
  R.ok = true;
}
// уменьшенный атлас для дали: 4 × 4 и 1 × 1 точка на плитку, прозрачные точки в цвет не идут, прозрачность — доля закрашенного
function farAtlas(A, n) {
  const q = TS / n, w = ATLAS_W / q, h = ATLAS_H / q, out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, k = 0;
    for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const s = ((y * q + j) * ATLAS_W + x * q + i) * 4; if (A[s + 3] > 127) { r += A[s]; g += A[s + 1]; b += A[s + 2]; k++; } }
    const o = (y * w + x) * 4; if (k) { out[o] = r / k; out[o + 1] = g / k; out[o + 2] = b / k; } out[o + 3] = k / q / q * 255;
  }
  return { data: out, w, h };
}
function farTex(gl, A) {
  [[1, 4], [2, 1]].forEach(([unit, n]) => {
    const f = farAtlas(A, n); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, f.w, f.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, f.data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  });
  gl.activeTexture(gl.TEXTURE0); gl.useProgram(R.pb.p); gl.uniform1i(R.pb.u.uT4, 1); gl.uniform1i(R.pb.u.uT1, 2);
}
// число кусков зависит от размера мира: при смене размера — новые буферы
function glWorldSize() {
  const n = NCX * NCY * NCZ, gl = R.gl;
  if (R.chunks.length === n) return;
  for (const c of R.chunks) { if (c.op) gl.deleteBuffer(c.op); if (c.bl) gl.deleteBuffer(c.bl); }
  R.chunks = [];
  for (let k = 0; k < n; k++) R.chunks.push({ op: null, opN: 0, bl: null, blN: 0 });
  R.planeFor = null;
}
function glResize() {
  if (!R.cv) return;
  const full = Math.min(window.devicePixelRatio || 1, 2), dpr = Math.max(full * qualK(), Math.min(full, 0.75)); // 53-fx11: устройство не успевает — чуть мягче
  const w = Math.max(1, Math.round(R.cv.clientWidth * dpr)), h = Math.max(1, Math.round(R.cv.clientHeight * dpr));
  if (R.cv.width !== w || R.cv.height !== h) { R.cv.width = w; R.cv.height = h; }
  R.dpr = dpr;
}
function upload(buf, data) {
  const gl = R.gl;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
}
// Куски мира лежат в памяти видеокарты сжато: 16 байт на вершину вместо 32 (координаты — в 1/128 блока, текстура — 16 бит, свет — 8 бит).
const PACK_POS = 128;
function packVerts(v) {
  const n = v.length / VSTRIDE, buf = new ArrayBuffer(n * 16), s = new Int16Array(buf), u = new Uint16Array(buf), b = new Int8Array(buf);
  for (let i = 0, a = 0; i < n; i++, a += VSTRIDE) {
    const h = i * 8, c = i * 16 + 12;
    s[h] = Math.round(v[a] * PACK_POS); s[h + 1] = Math.round(v[a + 1] * PACK_POS); s[h + 2] = Math.round(v[a + 2] * PACK_POS);
    u[h + 4] = Math.round(v[a + 3] * 65535); u[h + 5] = Math.round(v[a + 4] * 65535);
    b[c] = Math.round(v[a + 5] * 127); b[c + 1] = Math.round(v[a + 6] * 127); b[c + 2] = Math.round(clamp(v[a + 7], -1, 1) * 127);
  }
  return buf;
}
// перестроить грязные куски: ближние к камере сначала, не дольше budget мс
function glRemesh(camPos, budget) {
  if (!R.ok || !G.w || !G.dirty.size) return 0;
  const gl = R.gl, t0 = now();
  const list = [...G.dirty].map((k) => {
    const cx = k % NCX, cz = Math.floor(k / NCX) % NCZ, cy = Math.floor(k / (NCX * NCZ));
    const dx = cx * CS + 8 - camPos[0], dy = cy * CS + 8 - camPos[1], dz = cz * CS + 8 - camPos[2];
    return [k, cx, cy, cz, dx * dx + dy * dy + dz * dz];
  }).sort((a, b) => a[4] - b[4]);
  let n = 0;
  for (const [k, cx, cy, cz] of list) {
    const m = meshChunk(G.w, cx, cy, cz), c = R.chunks[k];
    if (!c.op) { c.op = gl.createBuffer(); c.bl = gl.createBuffer(); }
    upload(c.op, packVerts(m.op)); c.opN = m.op.length / VSTRIDE;
    upload(c.bl, packVerts(m.bl)); c.blN = m.bl.length / VSTRIDE;
    G.dirty.delete(k); n++; SHADE.dirty = true;
    if (budget && now() - t0 > budget) break;
  }
  return n;
}
function unbindBlock() {
  const gl = R.gl, a = R.pb.a;
  gl.disableVertexAttribArray(a.aPos); gl.disableVertexAttribArray(a.aUV); gl.disableVertexAttribArray(a.aL);
}
function bindBlockAttribs(buf, packed) {
  const gl = R.gl, a = R.pb.a;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.uniform1f(R.pb.u.uPS, packed ? 1 / PACK_POS : 1);
  if (packed) {
    gl.enableVertexAttribArray(a.aPos); gl.vertexAttribPointer(a.aPos, 3, gl.SHORT, false, 16, 0);
    gl.enableVertexAttribArray(a.aUV); gl.vertexAttribPointer(a.aUV, 2, gl.UNSIGNED_SHORT, true, 16, 8);
    gl.enableVertexAttribArray(a.aL); gl.vertexAttribPointer(a.aL, 3, gl.BYTE, true, 16, 12);
    return;
  }
  gl.enableVertexAttribArray(a.aPos); gl.vertexAttribPointer(a.aPos, 3, gl.FLOAT, false, VSTRIDE * 4, 0);
  gl.enableVertexAttribArray(a.aUV); gl.vertexAttribPointer(a.aUV, 2, gl.FLOAT, false, VSTRIDE * 4, 12);
  gl.enableVertexAttribArray(a.aL); gl.vertexAttribPointer(a.aL, 3, gl.FLOAT, false, VSTRIDE * 4, 20);
}
// океан и дно вокруг мира: по четыре прямоугольника, мир внутри не закрывают
function planeData(y) {
  const E = 900, out = [];
  const rect = (x0, z0, x1, z1) => out.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1);
  rect(-E, -E, W + E, 0); rect(-E, D, W + E, D + E); rect(-E, 0, 0, D); rect(W, 0, W + E, D);
  return new Float32Array(out);
}
// одна полупрозрачная ячейка (призрак заготовки, предпросмотр под пальцем); inf — насколько раздуть куб (в шестнадцатых)
function ghostCell(out, x, y, z, id, meta, L, inf) {
  const b = BL[id];
  if (b.shape === 'cube' || b.shape === 'liquid') boxMesh(out, x, y, z, [-inf, -inf, -inf, 16 + inf, 16 + inf, 16 + inf], (f) => (b.shape === 'liquid' ? TILE.water : cubeTile(b, meta, f)), L);
  else if (b.shape === 'cross') crossMesh(out, x, y, z, TILE[b.tex.side], L);
  else shapeMesh(out, G.w, x, y, z, id, meta, L, null);
}
// «призрак» заготовки: ячейки как коробочки во весь свет.
// Подсветка «По материалам»: у каждого материала свой цвет (как кружки в окне «Материалы») — отдельный буфер на цвет.
function ghostMesh() {
  const cur = new MeshBuf(), wrong = new MeshBuf(), dim = new MeshBuf(), edges = [];
  const outline = R.ghostStyle === 'outline', bymat = R.ghostStyle === 'mat';
  const mc = bymat ? MAT_COLS.map(() => ({ cur: new MeshBuf(), dim: new MeshBuf() })) : null;
  for (const [i, [id, meta, isCur, col]] of G.ghost) {
    const [x, y, z] = cellXYZ(i);
    let out = !isCur ? dim : replaceable(G.w.id[i]) || bpSoilAt(x, y, z) ? cur : wrong;
    if (mc && out !== wrong) out = mc[col || 0][out === cur ? 'cur' : 'dim'];
    ghostCell(out, x, y, z, id, meta, 0xF0, out === wrong ? 0.4 : 0.15);
    if (outline && out === cur) edges.push(selData([x, y, z, x + 1, y + 1, z + 1], 0.035));
  }
  let n = 0; for (const e of edges) n += e.length;
  const ed = new Float32Array(n); n = 0; for (const e of edges) { ed.set(e, n); n += e.length; }
  upload(R.ghostEdgeBuf, ed); R.ghostEdgeN = ed.length / 3;
  upload(R.ghostBuf, cur.done()); R.ghostN = cur.n / VSTRIDE;
  upload(R.ghostWrongBuf, wrong.done()); R.ghostWrongN = wrong.n / VSTRIDE;
  upload(R.ghostDim, dim.done()); R.ghostDimN = dim.n / VSTRIDE;
  if (!R.ghostMat) R.ghostMat = MAT_COLS.map((h) => ({ rgb: [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255], cb: R.gl.createBuffer(), db: R.gl.createBuffer(), cn: 0, dn: 0 }));
  R.ghostMat.forEach((g, k) => {
    if (mc) { upload(g.cb, mc[k].cur.done()); g.cn = mc[k].cur.n / VSTRIDE; upload(g.db, mc[k].dim.done()); g.dn = mc[k].dim.n / VSTRIDE; }
    else if (g.cn || g.dn) { upload(g.cb, new Float32Array(0)); upload(g.db, new Float32Array(0)); g.cn = g.dn = 0; }
  });
  R.ghostMatN = R.ghostMat.reduce((a, g) => a + g.cn + g.dn, 0);
  R.ghostDirty = false;
}
// предпросмотр: что встанет (или что уберётся), пока палец на экране. p = {cells: [[x, y, z, id, meta]], kind: 'ok' | 'bad' | 'break'} или null
function setPreview(p) {
  const key = p ? p.kind + JSON.stringify(p.cells) : '';
  if (key === R.prevKey) return;
  R.prevKey = key; R.prev = p; R.prevDirty = true;
}
function prevMesh() {
  const out = new MeshBuf();
  if (R.prev) for (const [x, y, z, id, meta] of R.prev.cells) if (id) ghostCell(out, x, y, z, id, meta, 0xF0, R.prev.kind === 'break' ? 0.5 : 0.2);
  upload(R.prevBuf, out.done()); R.prevN = out.n / VSTRIDE; R.prevDirty = false;
}
// рамка выделения: 12 рёбер тонкими брусками
function selData(b, th) {
  const out = [];
  const bar = (x0, y0, z0, x1, y1, z1) => {
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    const f = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]];
    for (const q of f) for (const k of [0, 1, 2, 0, 2, 3]) out.push(...v[q[k]]);
  };
  const [x0, y0, z0, x1, y1, z1] = b, t = th;
  for (const y of [y0, y1]) for (const z of [z0, z1]) bar(x0 - t, y - t, z - t, x1 + t, y + t, z + t);
  for (const x of [x0, x1]) for (const z of [z0, z1]) bar(x - t, y0 - t, z - t, x + t, y1 + t, z + t);
  for (const x of [x0, x1]) for (const y of [y0, y1]) bar(x - t, y - t, z0 - t, x + t, y + t, z1 + t);
  return new Float32Array(out);
}

// грани коробки (заливка области)
function boxFill(b) {
  const [x0, y0, z0, x1, y1, z1] = b, v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], out = [];
  for (const q of [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]]) for (const k of [0, 1, 2, 0, 2, 3]) out.push(...v[q[k]]);
  return new Float32Array(out);
}

// плоскости видимости из матрицы
function frustum(m) {
  const p = [];
  const row = (r) => [m[r], m[4 + r], m[8 + r], m[12 + r]];
  const r0 = row(0), r1 = row(1), r2 = row(2), r3 = row(3);
  for (const [a, s] of [[r0, 1], [r0, -1], [r1, 1], [r1, -1], [r2, 1], [r2, -1]]) p.push([r3[0] + s * a[0], r3[1] + s * a[1], r3[2] + s * a[2], r3[3] + s * a[3]]);
  return p;
}
function boxVisible(pl, x0, y0, z0, x1, y1, z1) {
  for (const q of pl) if (q[0] * (q[0] > 0 ? x1 : x0) + q[1] * (q[1] > 0 ? y1 : y0) + q[2] * (q[2] > 0 ? z1 : z0) + q[3] < 0) return false;
  return true;
}

// как подсвечивать заготовку (выбор в панели заготовки, хранится в sht:ghost): [прозрачность, оттенок] для «потом»,
// [прозрачность, пульс, оттенок] для «сейчас»
const GHOST_STYLE = {
  mat: { name: 'По материалам', dim: [0.24, [1, 1, 1, 0.42]], cur: [0.58, 0.26, [1, 1, 1, 0.58]] },
  outline: { name: 'Контур', dim: [0.2, [0.75, 0.9, 1, 0.35]], cur: [0.45, 0.15, [1, 0.92, 0.5, 0.25]] },
};
// Область под инструментом (43-tools.js): {box: [x0, y0, z0, x1, y1, z1] в ячейках, kind: 'ok' | 'bad' | 'break'} или null
function setAreaBox(p) { R.area = p; need(); }
// кадр. cam = {pos, yaw, pitch, fov, far};
// opt = {sky: skyAt(…), cov — облачность, wind — сдвиг облаков, snow, wet — 0…1, time, sel: коробка или null, under: под водой}
function glFrame(cam, opt) {
  if (!R.ok || R.lost) return;
  const gl = R.gl, w = R.cv.width, h = R.cv.height, sk = opt.sky;
  const shK = shadeFrame(opt); R.pb = shK ? R.pbS : R.pb0;
  const ln = opt.lens; // лупа: кадр крупнее вокруг точки (nx, ny), в левом нижнем углу холста
  if (ln) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, ln.n, ln.n); gl.viewport(0, 0, ln.n, ln.n); } else gl.viewport(0, 0, w, h);
  const day = sk.day, top = sk.top, hor = sk.hor, snow = opt.snow || 0;
  let fog = hor, fogR = [cam.fogNear, cam.fogFar];
  if (opt.under) { fog = [0.06 * (0.3 + day), 0.16 * (0.3 + day), 0.38 * (0.3 + day)]; fogR = [1, 18]; }
  const asp = w / h, bas = camBasis(cam.yaw, cam.pitch);
  let P = M4.persp(cam.fov, asp, 0.05, cam.far || 1200);
  if (ln) P = M4.mul(new Float32Array([ln.zx, 0, 0, 0, 0, ln.zy, 0, 0, 0, 0, 1, 0, -ln.nx * ln.zx, -ln.ny * ln.zy, 0, 1]), P);
  const V = M4.view(cam.pos, bas.r, bas.u, bas.f), MVP = M4.mul(P, V);
  R.mvp = MVP; R.bas = bas; R.asp = asp;
  // небо
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
  gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (!opt.under) {
    const ps = R.ps; gl.useProgram(ps.p);
    gl.uniform3fv(ps.u.uR, bas.r); gl.uniform3fv(ps.u.uU, bas.u);
    const ty = Math.tan(cam.fov / 2), tx = ty * asp;
    gl.uniform3fv(ps.u.uF, ln ? bas.f.map((f, i) => f + ln.nx * tx * bas.r[i] + ln.ny * ty * bas.u[i]) : bas.f);
    gl.uniform2f(ps.u.uT, ln ? tx / ln.zx : tx, ln ? ty / ln.zy : ty); gl.uniform1f(ps.u.uDay, day); gl.uniform1f(ps.u.uDusk, sk.dusk);
    gl.uniform3fv(ps.u.uSun, sk.sun); gl.uniform3fv(ps.u.uMoon, sk.moon); gl.uniform3fv(ps.u.uTop, top); gl.uniform3fv(ps.u.uHor, hor);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.cloudTex); gl.uniform1i(ps.u.uCl, 0);
    gl.uniform3f(ps.u.uCO, cam.pos[0] + (opt.wind || 0), cam.pos[2] + (opt.wind || 0) * 0.35, Math.max(70, 118 - cam.pos[1])); gl.uniform3fv(ps.u.uCC, sk.cloud); gl.uniform1f(ps.u.uCov, opt.cov || 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.skyBuf);
    gl.enableVertexAttribArray(ps.a.aP); gl.vertexAttribPointer(ps.a.aP, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(ps.a.aP);
  }
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  // мир
  const pb = R.pb; gl.useProgram(pb.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tex); gl.uniform1i(pb.u.uTex, 0);
  gl.uniformMatrix4fv(pb.u.uMVP, false, MVP); gl.uniform3fv(pb.u.uCam, cam.pos); gl.uniform3f(pb.u.uOff, 0, 0, 0);
  gl.uniform1f(pb.u.uDay, day); gl.uniform3fv(pb.u.uSky, sk.light); gl.uniform4fv(pb.u.uWT, R.wt); gl.uniform3fv(pb.u.uWM, R.wm); gl.uniform1f(pb.u.uSnow, snow); gl.uniform1f(pb.u.uWet, opt.wet || 0); gl.uniform3fv(pb.u.uFog, fog); gl.uniform2fv(pb.u.uFogR, fogR);
  gl.uniform1f(pb.u.uPx, 2 * Math.tan(cam.fov / 2) * TS / (ln ? ln.zy * ln.n : h));
  gl.uniform1f(pb.u.uAlpha, 1); gl.uniform1f(pb.u.uWater, 0); gl.uniform1f(pb.u.uTime, opt.time); gl.uniform4f(pb.u.uTint, 0, 0, 0, 0);
  if (shK) shadeBind(shK);
  const pl = frustum(MVP), vis = [], far2 = (fogR[1] + 16) * (fogR[1] + 16);
  for (let k = 0; k < R.chunks.length; k++) {
    const cx = k % NCX, cz = Math.floor(k / NCX) % NCZ, cy = Math.floor(k / (NCX * NCZ));
    if (!boxVisible(pl, cx * CS, cy * CS, cz * CS, cx * CS + CS, cy * CS + CS, cz * CS + CS)) continue;
    const c = R.chunks[k];
    if ((cx * CS + 8 - cam.pos[0]) ** 2 + (cy * CS + 8 - cam.pos[1]) ** 2 + (cz * CS + 8 - cam.pos[2]) ** 2 > far2) continue; // целиком в тумане
    vis.push([c, cx * CS + 8, cy * CS + 8, cz * CS + 8]);
    if (!c.opN) continue;
    bindBlockAttribs(c.op, true);
    gl.drawArrays(gl.TRIANGLES, 0, c.opN);
  }
  if (FX.pops.length) popsDraw(MVP);
  // животные, вагонетки, таблички, рыбки (52-life.js)
  if (typeof lifeSolid === 'function') lifeSolid(cam, opt);
  unbindBlock();
  // дно океана и океан
  const pp = R.pp;
  const dunes = wType(G.w).edge === 'sand'; // пустыня: за краем мира — пески, а не океан
  const seaY = G.w.type === 'flat' ? FLAT_TOP + 0.55 : dunes ? SEA + 1 : SEA + 0.875;
  if (R.planeFor !== G.w.type + W) { upload(R.planeBuf, planeData(seaY)); upload(R.floorBuf, planeData(G.w.type === 'flat' ? 8 : 6)); R.planeFor = G.w.type + W; }
  gl.useProgram(pp.p);
  gl.uniformMatrix4fv(pp.u.uMVP, false, MVP); gl.uniform3fv(pp.u.uCam, cam.pos); gl.uniform3fv(pp.u.uFog, fog); gl.uniform2fv(pp.u.uFogR, fogR); gl.uniform1f(pp.u.uTime, opt.time);
  const lt = sk.light;
  gl.uniform1i(pp.u.uTex, 0); gl.uniform4fv(pp.u.uWT, R.wt); gl.uniform3fv(pp.u.uWM, R.wm); gl.uniform1f(pp.u.uDay, day);
  gl.uniform4f(pp.u.uCol, 0.05 * lt[0], 0.05 * lt[1], 0.05 * lt[2], 1); gl.uniform1f(pp.u.uWave, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.floorBuf); gl.enableVertexAttribArray(pp.a.aPos); gl.vertexAttribPointer(pp.a.aPos, 3, gl.FLOAT, false, 0, 0);
  gl.disable(gl.CULL_FACE);
  gl.drawArrays(gl.TRIANGLES, 0, 24);
  if (dunes) {
    gl.uniform4fv(pp.u.uWT, R.st); gl.uniform3fv(pp.u.uWM, R.sm); const q = 1 - 0.16 * (opt.wet || 0);
    gl.uniform4f(pp.u.uCol, lt[0] * q, lt[1] * q, lt[2] * q, 1); gl.uniform1f(pp.u.uWave, 2); gl.uniform1f(pp.u.uSnow, snow);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.planeBuf); gl.vertexAttribPointer(pp.a.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 24);
  }
  // вода: сначала дальние куски
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  if (!dunes) {
    gl.uniform4f(pp.u.uCol, lt[0], lt[1], lt[2], 0.78); gl.uniform1f(pp.u.uWave, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.planeBuf); gl.vertexAttribPointer(pp.a.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 24);
  }
  gl.disableVertexAttribArray(pp.a.aPos);
  gl.useProgram(pb.p);
  gl.uniform1f(pb.u.uAlpha, 0.78); gl.uniform1f(pb.u.uWater, 1);
  vis.sort((a, b) => {
    const da = (a[1] - cam.pos[0]) ** 2 + (a[2] - cam.pos[1]) ** 2 + (a[3] - cam.pos[2]) ** 2;
    const db = (b[1] - cam.pos[0]) ** 2 + (b[2] - cam.pos[1]) ** 2 + (b[3] - cam.pos[2]) ** 2;
    return db - da;
  });
  for (const [c] of vis) { if (!c.blN) continue; bindBlockAttribs(c.bl, true); gl.drawArrays(gl.TRIANGLES, 0, c.blN); }
  gl.uniform1f(pb.u.uWater, 0); gl.uniform1f(pb.u.uSnow, 0); gl.uniform1f(pb.u.uWet, 0); gl.uniform3f(pb.u.uSky, Math.max(0.55, lt[0]), Math.max(0.6, lt[1]), Math.max(0.7, lt[2]));
  unbindBlock();
  // дым, капли, снег, искры
  if (typeof lifeDots === 'function' && !opt.under && !ln) { lifeDots(cam, opt, MVP, bas); gl.useProgram(pb.p); }
  if (shK) gl.uniform1f(pb.u.uSK, 0);
  // призрак заготовки
  if (G.ghost.size || R.ghostN || R.ghostWrongN || R.ghostDimN || R.ghostMatN) {
    if (R.ghostDirty) ghostMesh();
    gl.enable(gl.CULL_FACE);
    const pulse = 0.5 + 0.5 * Math.sin(opt.time * 3.2);
    gl.uniform2f(pb.u.uFogR, 1e5, 2e5);
    const gs = GHOST_STYLE[R.ghostStyle] || GHOST_STYLE.mat;
    // большую заготовку тащат пальцем: до пересчёта она просто сдвинута
    const go = R.ghostOff, GM = go ? M4.mul(MVP, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, go[0], go[1], go[2], 1])) : MVP;
    if (go) gl.uniformMatrix4fv(pb.u.uMVP, false, GM);
    if (R.ghostDimN) { gl.uniform1f(pb.u.uAlpha, gs.dim[0]); gl.uniform4fv(pb.u.uTint, gs.dim[1]); bindBlockAttribs(R.ghostDim); gl.drawArrays(gl.TRIANGLES, 0, R.ghostDimN); }
    if (R.ghostN) { gl.uniform1f(pb.u.uAlpha, gs.cur[0] + gs.cur[1] * pulse); gl.uniform4fv(pb.u.uTint, gs.cur[2]); bindBlockAttribs(R.ghostBuf); gl.drawArrays(gl.TRIANGLES, 0, R.ghostN); }
    if (R.ghostMatN) for (const g of R.ghostMat) {
      const [r, gg, bb] = g.rgb;
      if (g.dn) { gl.uniform1f(pb.u.uAlpha, gs.dim[0]); gl.uniform4f(pb.u.uTint, r, gg, bb, gs.dim[1][3]); bindBlockAttribs(g.db); gl.drawArrays(gl.TRIANGLES, 0, g.dn); }
      if (g.cn) { gl.uniform1f(pb.u.uAlpha, gs.cur[0] + gs.cur[1] * pulse); gl.uniform4f(pb.u.uTint, r, gg, bb, gs.cur[2][3]); bindBlockAttribs(g.cb); gl.drawArrays(gl.TRIANGLES, 0, g.cn); }
    }
    if (R.ghostWrongN) { gl.uniform1f(pb.u.uAlpha, 0.5); gl.uniform4f(pb.u.uTint, 1, 0.15, 0.1, 0.55); bindBlockAttribs(R.ghostWrongBuf); gl.drawArrays(gl.TRIANGLES, 0, R.ghostWrongN); }
    gl.uniform4f(pb.u.uTint, 0, 0, 0, 0); gl.uniform2fv(pb.u.uFogR, fogR);
    unbindBlock();
    // «Контур»: яркие рёбра ячеек, которые можно ставить сейчас; сквозь стены — бледнее
    if (R.ghostStyle === 'outline' && R.ghostEdgeN && R.ghostN) {
      gl.useProgram(pp.p);
      gl.uniformMatrix4fv(pp.u.uMVP, false, GM); gl.uniform1f(pp.u.uWave, 0); gl.uniform2f(pp.u.uFogR, 1e5, 2e5);
      gl.bindBuffer(gl.ARRAY_BUFFER, R.ghostEdgeBuf); gl.enableVertexAttribArray(pp.a.aPos); gl.vertexAttribPointer(pp.a.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.disable(gl.DEPTH_TEST); gl.uniform4f(pp.u.uCol, 1, 0.85, 0.1, 0.3 + 0.2 * pulse); gl.drawArrays(gl.TRIANGLES, 0, R.ghostEdgeN);
      gl.enable(gl.DEPTH_TEST); gl.uniform4f(pp.u.uCol, 1, 0.9, 0.15, 1); gl.drawArrays(gl.TRIANGLES, 0, R.ghostEdgeN);
      gl.disableVertexAttribArray(pp.a.aPos);
      if (go) gl.uniformMatrix4fv(pp.u.uMVP, false, MVP);
      gl.useProgram(pb.p);
      gl.uniform2fv(pb.u.uFogR, fogR);
    }
    if (go) gl.uniformMatrix4fv(pb.u.uMVP, false, MVP);
  }
  // предпросмотр под пальцем
  if (R.prev || R.prevN) {
    if (R.prevDirty) prevMesh();
    if (R.prevN && R.prev) {
      gl.enable(gl.CULL_FACE);
      gl.uniform2f(pb.u.uFogR, 1e5, 2e5);
      const k = R.prev.kind;
      if (k === 'ok') { gl.uniform1f(pb.u.uAlpha, 0.62); gl.uniform4f(pb.u.uTint, 0.85, 0.97, 1, 0.18); }
      else if (k === 'bad') { gl.uniform1f(pb.u.uAlpha, 0.5); gl.uniform4f(pb.u.uTint, 1, 0.18, 0.12, 0.55); }
      else { gl.uniform1f(pb.u.uAlpha, 0.45); gl.uniform4f(pb.u.uTint, 1, 0.12, 0.08, 0.6); }
      bindBlockAttribs(R.prevBuf); gl.drawArrays(gl.TRIANGLES, 0, R.prevN);
      gl.uniform4f(pb.u.uTint, 0, 0, 0, 0); gl.uniform2fv(pb.u.uFogR, fogR);
      unbindBlock();
    }
  }
  // область: прозрачная коробка и рамка
  if (R.area) {
    const q = R.area.box, e = 0.02, b = [q[0] - e, q[1] - e, q[2] - e, q[3] + 1 + e, q[4] + 1 + e, q[5] + 1 + e];
    const col = R.area.kind === 'ok' ? [0.25, 0.62, 1] : R.area.kind === 'bad' ? [1, 0.25, 0.15] : [1, 0.72, 0.1];
    const d = Math.hypot(clamp(cam.pos[0], b[0], b[3]) - cam.pos[0], clamp(cam.pos[1], b[1], b[4]) - cam.pos[1], clamp(cam.pos[2], b[2], b[5]) - cam.pos[2]);
    const edge = selData(b, clamp(d * 0.0032, 0.015, 0.14)), fill = boxFill(b), all = new Float32Array(edge.length + fill.length);
    all.set(fill); all.set(edge, fill.length); upload(R.areaBuf, all);
    gl.useProgram(pp.p); gl.uniformMatrix4fv(pp.u.uMVP, false, MVP); gl.uniform1f(pp.u.uWave, 0); gl.uniform2f(pp.u.uFogR, 1e5, 2e5); gl.disable(gl.CULL_FACE);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.areaBuf); gl.enableVertexAttribArray(pp.a.aPos); gl.vertexAttribPointer(pp.a.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.uniform4f(pp.u.uCol, col[0], col[1], col[2], 0.2); gl.drawArrays(gl.TRIANGLES, 0, fill.length / 3);
    gl.disable(gl.DEPTH_TEST); gl.uniform4f(pp.u.uCol, col[0], col[1], col[2], 0.35); gl.drawArrays(gl.TRIANGLES, fill.length / 3, edge.length / 3);
    gl.enable(gl.DEPTH_TEST); gl.uniform4f(pp.u.uCol, col[0], col[1], col[2], 1); gl.drawArrays(gl.TRIANGLES, fill.length / 3, edge.length / 3);
    gl.disableVertexAttribArray(pp.a.aPos);
  }
  // рамка выделения
  if (opt.sel) {
    const d = Math.hypot(opt.sel[0] - cam.pos[0], opt.sel[1] - cam.pos[1], opt.sel[2] - cam.pos[2]);
    const data = selData(opt.sel, clamp(d * 0.0022, 0.008, 0.09));
    upload(R.selBuf, data);
    gl.useProgram(pp.p);
    gl.uniform4f(pp.u.uCol, day > 0.5 ? 0.05 : 0.95, day > 0.5 ? 0.05 : 0.95, day > 0.5 ? 0.08 : 0.95, 0.7); gl.uniform1f(pp.u.uWave, 0);
    gl.uniform2f(pp.u.uFogR, 1e5, 2e5);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.selBuf); gl.enableVertexAttribArray(pp.a.aPos); gl.vertexAttribPointer(pp.a.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / 3);
    gl.disableVertexAttribArray(pp.a.aPos);
  }
  gl.depthMask(true); gl.disable(gl.BLEND); if (ln) gl.disable(gl.SCISSOR_TEST);
}
// луч из точки экрана (CSS-пиксели) по последнему кадру
function screenRay(cam, sx, sy) {
  const cw = R.cv.clientWidth, ch = R.cv.clientHeight;
  const nx = (sx / cw) * 2 - 1, ny = 1 - (sy / ch) * 2;
  const b = camBasis(cam.yaw, cam.pitch), ty = Math.tan(cam.fov / 2), tx = ty * (cw / ch);
  const d = [b.f[0] + nx * tx * b.r[0] + ny * ty * b.u[0], b.f[1] + nx * tx * b.r[1] + ny * ty * b.u[1], b.f[2] + nx * tx * b.r[2] + ny * ty * b.u[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  return [d[0] / l, d[1] / l, d[2] / l];
}
