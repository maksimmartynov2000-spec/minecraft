// ===================== Звук: синтез в самой игре (Web Audio), без файлов =====================
// sfx('place', 'wood') — поставить блок из дерева, sfx('break', 'stone'), sfx('step', 'grass'), sfx('lever') …
// sfx(имя, материал, расстояние) — с расстоянием тише. Звуки природы (море, птицы, сверчки, дождь) — ambTick в конце файла.
// На iPhone звук подчиняется переключателю «Без звука». Выключается в меню.
const AU = { ctx: null, master: null, out: null, noise: null, on: true };
function audioCtx() {
  if (!AU.on) return null;
  if (!AU.ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { AU.ctx = new C(); } catch (e) { return null; }
    AU.master = AU.ctx.createGain(); AU.master.gain.value = 0.55; AU.master.connect(AU.ctx.destination); AU.out = AU.master;
    const n = AU.ctx.sampleRate, buf = AU.ctx.createBuffer(1, n, n), d = buf.getChannelData(0);
    let s = 12345;
    for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; }
    AU.noise = buf;
  }
  if (AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => {});
  return AU.ctx;
}
// разблокировать звук первым касанием (iOS)
function audioUnlock() { if (AU.on) audioCtx(); }
function env(g, t, a, peak, dec) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}
function noiseHit(t, { freq = 1200, q = 1, type = 'bandpass', peak = 0.5, a = 0.004, dec = 0.12, rate = 1 }) {
  const c = AU.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = AU.noise; src.playbackRate.value = rate;
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  src.connect(f); f.connect(g); g.connect(AU.out);
  env(g, t, a, peak, dec);
  src.start(t, Math.random() * 0.5, a + dec + 0.05);
}
function tone(t, { f = 440, f2, type = 'sine', peak = 0.3, a = 0.005, dec = 0.15 }) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + dec);
  o.connect(g); g.connect(AU.out);
  env(g, t, a, peak, dec);
  o.start(t); o.stop(t + a + dec + 0.05);
}
// краска материала: [частота шума, добротность, длительность, тон «тела»]
const MAT_SND = {
  wood: { f: 700, q: 2.2, d: 0.11, body: 180 },
  stone: { f: 1500, q: 1.1, d: 0.09, body: 95 },
  grass: { f: 2600, q: 0.6, d: 0.13, type: 'highpass' },
  sand: { f: 3200, q: 0.5, d: 0.16, type: 'highpass' },
  wool: { f: 900, q: 0.4, d: 0.12, type: 'lowpass' },
  glass: { f: 3600, q: 4, d: 0.07, ring: 2400 },
  metal: { f: 2200, q: 6, d: 0.08, ring: 1320 },
  water: { f: 600, q: 1.5, d: 0.2, type: 'lowpass' },
  click: { f: 2500, q: 3, d: 0.03 },
  snow: { f: 4200, q: 0.8, d: 0.14 },
};
function matHit(t, mat, k, vol) {
  const m = MAT_SND[mat] || MAT_SND.stone;
  noiseHit(t, { freq: m.f * k, q: m.q, type: m.type || 'bandpass', peak: 0.55 * vol, dec: m.d });
  if (m.body) tone(t, { f: m.body * k, f2: m.body * k * 0.7, type: 'triangle', peak: 0.28 * vol, dec: m.d * 0.9 });
  if (m.ring) tone(t, { f: m.ring * k, type: 'sine', peak: 0.12 * vol, dec: 0.25 });
}
// громкость по расстоянию: в макете мир далеко всегда, поэтому там затухает медленнее
const distVol = (d) => (d === undefined ? 1 : clamp(1.2 / (1 + d / (CAM.mode === 'orbit' ? 90 : 11)), 0, 1));
function sfx(name, mat, dist) {
  if (!AU.on || name === 'none') return;
  const c = audioCtx(); if (!c) return;
  const v = distVol(dist); if (v < 0.03) return;
  if (v < 0.99) { const g = c.createGain(); g.gain.value = v; g.connect(AU.master); AU.out = g; setTimeout(() => g.disconnect(), 4000); }
  try { sfxPlay(c, name, mat); } finally { AU.out = AU.master; }
}
// голос животного: пила через фильтр, высота идёт по точкам [доля, частота]
function cry(t, dur, pts, { type = 'sawtooth', f0 = 900, q = 3, peak = 0.16, wob = 0 }) {
  const c = AU.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = type; f.type = 'bandpass'; f.frequency.value = f0; f.Q.value = q;
  o.frequency.setValueAtTime(pts[0][1], t);
  for (const [k, hz] of pts.slice(1)) o.frequency.linearRampToValueAtTime(hz, t + k * dur);
  if (wob) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = wob; lg.gain.value = pts[0][1] * 0.07; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.1); }
  o.connect(f); f.connect(g); g.connect(AU.out);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.18); g.gain.setValueAtTime(peak, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.05);
}
// ноты: две октавы белых клавиш (0…14); на пианино — ещё и чёрные (полутона s)
const NOTE_NAMES = ['До', 'Ре', 'Ми', 'Фа', 'Соль', 'Ля', 'Си'];
const noteSemi = (n) => Math.floor(n / 7) * 12 + [0, 2, 4, 5, 7, 9, 11][n % 7];
const noteName = (n) => NOTE_NAMES[n % 7] + (n >= 14 ? ' ³' : n >= 7 ? ' ²' : '');
// инструмент — от блока под нотным блоком
function noteVoice(id) { const b = BL[id]; return !b || !id ? 'piano' : { wood: 'marimba', stone: 'bass', metal: 'bell', glass: 'glass', wool: 'harp', grass: 'flute', sand: 'drum', water: 'glass' }[b.mat] || 'piano'; }
function playNote(n, voice, dist) { playSemi(noteSemi(n), voice, dist); }
function playSemi(s, voice, dist) {
  if (!AU.on) return;
  const c = audioCtx(); if (!c) return;
  const v = distVol(dist); if (v < 0.03) return;
  const g = c.createGain(); g.gain.value = v; g.connect(AU.master); AU.out = g; setTimeout(() => g.disconnect(), 4000);
  const t = c.currentTime + 0.005, f = 261.63 * Math.pow(2, s / 12);
  switch (voice) {
    case 'marimba': tone(t, { f, peak: 0.34, dec: 0.45 }); tone(t, { f: f * 4, peak: 0.07, dec: 0.1 }); break;
    case 'bass': tone(t, { f: f / 2, type: 'triangle', peak: 0.42, dec: 0.7 }); tone(t, { f: f / 4, peak: 0.2, dec: 0.7 }); break;
    case 'bell': tone(t, { f: f * 2, peak: 0.2, dec: 1.7 }); tone(t, { f: f * 5.4, peak: 0.06, dec: 0.8 }); break;
    case 'glass': tone(t, { f: f * 2, type: 'triangle', peak: 0.16, dec: 0.9 }); tone(t, { f: f * 6, peak: 0.04, dec: 0.4 }); break;
    case 'harp': tone(t, { f, type: 'triangle', peak: 0.3, a: 0.003, dec: 1.1 }); tone(t, { f: f * 2, peak: 0.08, dec: 0.5 }); break;
    case 'flute': tone(t, { f: f * 2, peak: 0.2, a: 0.05, dec: 0.55 }); noiseHit(t, { freq: f * 4, q: 6, peak: 0.04, a: 0.04, dec: 0.3 }); break;
    case 'drum': tone(t, { f: 90 + s * 9, f2: 48 + s * 4, peak: 0.5, dec: 0.22 }); noiseHit(t, { freq: 900 + s * 160, q: 0.8, peak: 0.22, dec: 0.08 }); break;
    default: tone(t, { f, type: 'triangle', peak: 0.32, a: 0.004, dec: 1.2 }); tone(t, { f: f * 2, peak: 0.12, dec: 0.7 }); tone(t, { f: f * 3, peak: 0.05, dec: 0.4 }); noiseHit(t, { freq: 2600, q: 1, peak: 0.03, dec: 0.02 });
  }
  AU.out = AU.master;
}
function sfxPlay(c, name, mat) {
  const t = c.currentTime + 0.005, r = 0.94 + Math.random() * 0.12;
  switch (name) {
    case 'place': matHit(t, mat, 1.0 * r, 1); break;
    case 'break':
      matHit(t, mat, 0.8 * r, 1);
      noiseHit(t + 0.03, { freq: 400, q: 0.7, type: 'lowpass', peak: 0.25, dec: 0.18 });
      if (mat === 'glass') { tone(t + 0.02, { f: 3100, peak: 0.08, dec: 0.3 }); tone(t + 0.05, { f: 4200, peak: 0.06, dec: 0.25 }); }
      break;
    case 'step': matHit(t, mat, 0.7 * r, 0.32); break;
    case 'lever': noiseHit(t, { freq: 1800, q: 4, peak: 0.4, dec: 0.03 }); tone(t + 0.035, { f: 240, type: 'square', peak: 0.06, dec: 0.04 }); break;
    case 'button': noiseHit(t, { freq: 2600, q: 5, peak: 0.35, dec: 0.025 }); noiseHit(t + 0.06, { freq: 2000, q: 5, peak: 0.15, dec: 0.02 }); break;
    case 'door_open': noiseHit(t, { freq: 500, q: 3, peak: 0.35, a: 0.03, dec: 0.25, rate: 0.6 }); tone(t, { f: 160, f2: 210, type: 'triangle', peak: 0.12, a: 0.04, dec: 0.25 }); break;
    case 'door_close': noiseHit(t, { freq: 450, q: 2, peak: 0.45, dec: 0.12 }); tone(t, { f: 120, f2: 80, type: 'triangle', peak: 0.25, dec: 0.12 }); break;
    case 'tick': tone(t, { f: 1100, type: 'sine', peak: 0.12, dec: 0.05 }); break;
    case 'deny': tone(t, { f: 220, f2: 180, type: 'triangle', peak: 0.16, dec: 0.12 }); break;
    case 'done': [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.09, { f, type: 'triangle', peak: 0.16, dec: 0.3 })); break;
    case 'layer': [659, 880].forEach((f, i) => tone(t + i * 0.08, { f, type: 'triangle', peak: 0.13, dec: 0.2 })); break;
    case 'switch': noiseHit(t, { freq: 3000, q: 5, peak: 0.3, dec: 0.02 }); tone(t + 0.02, { f: 620, type: 'triangle', peak: 0.07, dec: 0.05 }); break;
    case 'gate': noiseHit(t, { freq: 320, q: 2, peak: 0.4, a: 0.08, dec: 0.5, rate: 0.5 }); tone(t, { f: 90, f2: 130, type: 'sawtooth', peak: 0.06, a: 0.08, dec: 0.5 }); break;
    case 'lift': tone(t, { f: 110, f2: 165, type: 'sawtooth', peak: 0.05, a: 0.2, dec: 0.9 }); noiseHit(t, { freq: 700, q: 3, peak: 0.14, a: 0.1, dec: 0.6, rate: 0.6 }); tone(t + 0.05, { f: 988, peak: 0.1, dec: 0.35 }); break;
    case 'cart': noiseHit(t, { freq: 1700, q: 3, peak: 0.3, dec: 0.08 }); noiseHit(t + 0.12, { freq: 1500, q: 3, peak: 0.25, dec: 0.08 }); tone(t, { f: 1480, peak: 0.05, dec: 0.3 }); break;
    case 'whistle': for (const [k, d] of [[0, 0.16], [0.26, 0.5]]) for (const f of [740, 932, 1108]) tone(t + k, { f: f * 0.98, f2: f, type: 'triangle', peak: 0.075, a: 0.03, dec: d }); break;
    case 'couple': noiseHit(t, { freq: 1300, q: 3, peak: 0.4, dec: 0.06 }); noiseHit(t + 0.07, { freq: 900, q: 4, peak: 0.35, dec: 0.09 }); tone(t + 0.07, { f: 420, type: 'square', peak: 0.04, dec: 0.12 }); break;
    case 'splash': noiseHit(t, { freq: 900, q: 0.8, type: 'lowpass', peak: 0.4, a: 0.02, dec: 0.3 }); noiseHit(t + 0.05, { freq: 2600, q: 0.8, peak: 0.16, a: 0.03, dec: 0.25 }); break;
    case 'paddle': noiseHit(t, { freq: 700 * r, q: 0.9, type: 'lowpass', peak: 0.2, a: 0.06, dec: 0.3 }); noiseHit(t + 0.1, { freq: 2100 * r, q: 1, peak: 0.05, a: 0.05, dec: 0.25 }); break;
    case 'hello': { const f = ({ man: 135, woman: 215, kid: 300 }[mat] || 180) * r, v = { man: 620, woman: 850, kid: 1100 }[mat] || 700; cry(t, 0.14, [[0, f], [1, f * 1.12]], { f0: v, q: 2.4, peak: 0.24 }); cry(t + 0.17, 0.22, [[0, f * 1.3], [0.5, f * 1.42], [1, f]], { f0: v * 1.4, q: 2.4, peak: 0.24 }); break; }
    case 'rail': for (const k of [0, 0.09]) noiseHit(t + k, { freq: 1250 * r, q: 2.4, peak: 0.16, dec: 0.045 }); break;
    case 'sit': matHit(t, 'wool', 0.8 * r, 0.7); break;
    case 'launch': noiseHit(t, { freq: 1900, q: 1.4, peak: 0.28, a: 0.05, dec: 0.75, rate: 1.3 }); tone(t, { f: 420, f2: 1500, peak: 0.05, a: 0.05, dec: 0.85 }); break;
    case 'boom': tone(t, { f: 120, f2: 38, peak: 0.6, dec: 0.5 }); noiseHit(t, { freq: 420, q: 0.5, type: 'lowpass', peak: 0.7, dec: 0.4 }); for (let k = 0; k < 9; k++) noiseHit(t + 0.18 + Math.random() * 0.75, { freq: 3200 + Math.random() * 2500, q: 3, peak: 0.1, dec: 0.03 }); break;
    case 'sleep': [523, 440, 349].forEach((f, i) => tone(t + i * 0.28, { f, type: 'triangle', peak: 0.12, a: 0.04, dec: 0.7 })); break;
    case 'morning': [523, 659, 784].forEach((f, i) => tone(t + i * 0.13, { f, type: 'triangle', peak: 0.13, dec: 0.4 })); break;
    case 'shutter': noiseHit(t, { freq: 3400, q: 1.5, peak: 0.4, dec: 0.03 }); noiseHit(t + 0.09, { freq: 2300, q: 1.5, peak: 0.35, dec: 0.045 }); break;
    case 'cat': if (Math.random() < 0.4) { for (let k = 0; k < 16; k++) noiseHit(t + k * 0.045, { freq: 240, q: 1.5, type: 'lowpass', peak: 0.3, dec: 0.03 }); } else cry(t, 0.55 * r, [[0, 520 * r], [0.35, 760 * r], [1, 430 * r]], { f0: 1250, q: 1.8, peak: 0.2 }); break;
    case 'hen': for (const [k, f, d] of [[0, 520, 0.08], [0.13, 560, 0.08], [0.27, 700, 0.26]]) cry(t + k, d, [[0, f * r], [0.4, f * 1.35 * r], [1, f * 0.85 * r]], { type: 'square', f0: 1500, q: 2, peak: 0.12 }); break;
    case 'sheep': cry(t, 0.75 * r, [[0, 300 * r], [0.3, 340 * r], [1, 270 * r]], { f0: 950, q: 1.4, peak: 0.24, wob: 11 }); break;
    // версия 7
    case 'piston': noiseHit(t, { freq: 1100, q: 1.2, peak: 0.4, a: 0.01, dec: 0.14, rate: 0.7 }); tone(t, { f: 150, f2: 95, type: 'triangle', peak: 0.22, dec: 0.14 }); noiseHit(t + 0.17, { freq: 2300, q: 3, peak: 0.2, dec: 0.04 }); break;
    case 'bridge': for (let k = 0; k < 9; k++) noiseHit(t + k * 0.17, { freq: 1500 + (k % 2) * 350, q: 4, peak: 0.2, dec: 0.05 }); tone(t, { f: 74, f2: 96, type: 'sawtooth', peak: 0.05, a: 0.15, dec: 1.4 }); noiseHit(t + 1.66, { freq: 260, q: 1.2, type: 'lowpass', peak: 0.5, dec: 0.16 }); break;
    case 'doorbell': for (const [k, f] of [[0, 659.3], [0.42, 523.3]]) { tone(t + k, { f, peak: 0.26, dec: 1.1 }); tone(t + k, { f: f * 3, peak: 0.07, dec: 0.5 }); } break;
    case 'bell2': for (const k of [0, 0.16]) { tone(t + k, { f: 1568, peak: 0.12, dec: 0.5 }); tone(t + k, { f: 3920, peak: 0.035, dec: 0.25 }); } break;
    case 'key': tone(t, { f: 1046 + (+mat || 0) * 60, type: 'square', peak: 0.05, dec: 0.06 }); break;
    case 'code_ok': [784, 1047, 1319].forEach((f, i) => tone(t + i * 0.09, { f, type: 'triangle', peak: 0.16, dec: 0.18 })); noiseHit(t + 0.3, { freq: 1500, q: 4, peak: 0.3, dec: 0.05 }); break;
    case 'code_no': for (const k of [0, 0.18]) tone(t + k, { f: 185, type: 'square', peak: 0.09, dec: 0.12 }); break;
    case 'ride': [523, 659, 784, 659, 880, 784].forEach((f, i) => { tone(t + i * 0.15, { f, type: 'triangle', peak: 0.13, dec: 0.22 }); tone(t + i * 0.15, { f: f * 2, peak: 0.04, dec: 0.15 }); }); break;
    case 'esc': noiseHit(t, { freq: 520 * r, q: 2, peak: 0.1, a: 0.05, dec: 0.2, rate: 0.6 }); break;
    default: break;
  }
}
function setSound(on) {
  AU.on = !!on;
  if (!on && AU.ctx) { AU.ctx.close().catch(() => {}); AU.ctx = null; AMB.on = false; }
}

// ---------- звуки природы ----------
// Море и дождь — непрерывный шум через фильтр, громкость меняется плавно; птицы и сверчки — редкие короткие звуки.
const AMB = { on: false, sea: null, rain: null, rainF: null, at: 0, bird: 0, near: 0 };
function ambMake() {
  const c = AU.ctx;
  const loop = (rate, type, freq, q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = AU.noise; s.loop = true; s.playbackRate.value = rate; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(AU.master); s.start(); return [g, f]; };
  const sea = loop(0.5, 'lowpass', 520, 0.4), rain = loop(1, 'highpass', 1500, 0.3);
  AMB.sea = sea[0]; AMB.rain = rain[0]; AMB.rainF = rain[1]; AMB.on = true; AMB.ctx = c;
  // волны: громкость моря медленно «дышит»
  const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.11; AMB.lfo = lg; lg.gain.value = 0; l.connect(lg); lg.connect(sea[0].gain); l.start();
}
function ambStop() { if (AMB.on && AMB.ctx === AU.ctx && AU.ctx) { const t = AU.ctx.currentTime; for (const g of [AMB.sea.gain, AMB.rain.gain, AMB.lfo.gain]) g.setTargetAtTime(0, t, 0.2); } }
// сколько воды вокруг (0…1)
function seaNear() {
  const w = G.w, f = focusPt(); let n = 0;
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, r = 5 + (k % 3) * 6, x = Math.floor(f[0] + Math.cos(a) * r), z = Math.floor(f[2] + Math.sin(a) * r); if (x < 0 || z < 0 || x >= W || z >= D ? w.type !== 'flat' && !wType(w).edge : getId(w, x, topOf(w, x, z) - 1, z) === BID.water) n++; }
  return n / 24;
}
function ambTick(t) {
  if (!AU.on || !AU.ctx || AU.ctx.state !== 'running' || t < AMB.at) return;
  AMB.at = t + 400;
  if (!AMB.on || AMB.ctx !== AU.ctx) { if (ST.nature === false) return; ambMake(); }
  const c = AU.ctx, on = ST.nature === false ? 0 : 1, orbit = CAM.mode === 'orbit', far = orbit ? clamp(1.25 - CAM.dist / 130, 0.25, 1) : 1;
  AMB.near = lerp(AMB.near, Math.max(seaNear(), LIFE.falls.length ? 0.75 : 0), 0.35); // водопад рядом шумит как море
  const p = CAM.p, roof = !orbit && topOf(G.w, Math.floor(p.x), Math.floor(p.z)) > p.y + 1.9;
  const sea = on * far * clamp(AMB.near * 1.6, 0, 1) * (roof ? 0.4 : 1), T = c.currentTime;
  AMB.sea.gain.setTargetAtTime(sea * 0.085, T, 0.8); AMB.lfo.gain.setTargetAtTime(sea * 0.05, T, 0.8);
  AMB.rain.gain.setTargetAtTime(on * WX.rain * (roof ? 0.055 : 0.05) * far, T, 0.5);
  AMB.rainF.type = roof ? 'lowpass' : 'highpass'; AMB.rainF.frequency.setTargetAtTime(roof ? 900 : 1500, T, 0.2);
  if (roof && on && WX.rain > 0.5) for (let k = 0; k < 3; k++) noiseHit(T + Math.random() * 0.4, { freq: 900 + Math.random() * 900, q: 4, peak: 0.05, dec: 0.03 }); // капли по крыше
  if (!on || t < AMB.bird || WX.rain > 0.3) return;
  const g = c.createGain(); g.gain.value = far * (0.35 + Math.random() * 0.4) * (roof ? 0.4 : 1); g.connect(AU.master); AU.out = g; setTimeout(() => g.disconnect(), 3000);
  if (!G.dark && WX.snowf < 0.3) {
    AMB.bird = t + 2500 + Math.random() * 7000;
    if (AMB.near > 0.35 && Math.random() < 0.45) for (let k = 0; k < 3; k++) cry(T + k * 0.28, 0.22, [[0, 1250], [0.3, 1550], [1, 1000]], { type: 'triangle', f0: 1500, q: 1.2, peak: 0.12 }); // чайка
    else { const f = 2300 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4), up = Math.random() < 0.5; for (let k = 0; k < n; k++) tone(T + k * 0.11, { f: f * (up ? 1 : 1.25), f2: f * (up ? 1.3 : 0.95), peak: 0.13, a: 0.012, dec: 0.06 }); }
  } else if (G.dark && WX.snow < 0.5) {
    AMB.bird = t + 500 + Math.random() * 1400;
    for (let k = 0; k < 3; k++) tone(T + k * 0.055, { f: 4300, type: 'triangle', peak: 0.055, a: 0.006, dec: 0.03 }); // сверчок
  }
  AU.out = AU.master;
}
