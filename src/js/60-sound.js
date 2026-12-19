// ===================== Звук: синтез в самой игре (Web Audio), без файлов =====================
// sfx('place', 'wood') — поставить блок из дерева, sfx('break', 'stone'), sfx('step', 'grass'), sfx('lever') …
// На iPhone звук подчиняется переключателю «Без звука». Выключается в меню.
const AU = { ctx: null, master: null, noise: null, on: true };
function audioCtx() {
  if (!AU.on) return null;
  if (!AU.ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { AU.ctx = new C(); } catch (e) { return null; }
    AU.master = AU.ctx.createGain(); AU.master.gain.value = 0.55; AU.master.connect(AU.ctx.destination);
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
  src.connect(f); f.connect(g); g.connect(AU.master);
  env(g, t, a, peak, dec);
  src.start(t, Math.random() * 0.5, a + dec + 0.05);
}
function tone(t, { f = 440, f2, type = 'sine', peak = 0.3, a = 0.005, dec = 0.15 }) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + dec);
  o.connect(g); g.connect(AU.master);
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
};
function matHit(t, mat, k, vol) {
  const m = MAT_SND[mat] || MAT_SND.stone;
  noiseHit(t, { freq: m.f * k, q: m.q, type: m.type || 'bandpass', peak: 0.55 * vol, dec: m.d });
  if (m.body) tone(t, { f: m.body * k, f2: m.body * k * 0.7, type: 'triangle', peak: 0.28 * vol, dec: m.d * 0.9 });
  if (m.ring) tone(t, { f: m.ring * k, type: 'sine', peak: 0.12 * vol, dec: 0.25 });
}
function sfx(name, mat) {
  if (!AU.on) return;
  const c = audioCtx(); if (!c) return;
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
    default: break;
  }
}
function setSound(on) {
  AU.on = !!on;
  if (!on && AU.ctx) { AU.ctx.close().catch(() => {}); AU.ctx = null; }
}
