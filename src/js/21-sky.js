// ===================== Время суток и погода (расчёты без рисования) =====================
// Время — часы 0…24. Солнце встаёт в 6 и садится в 18; светло примерно с 5:45 до 18:15.
const DAY_MIN = 22;               // минут на целые сутки, когда время идёт само (ночь — быстрее)
const sstep = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
const mix3v = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const unit3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const hourNorm = (h) => ((h % 24) + 24) % 24;
const sunElev = (tod) => Math.sin((tod - 6) / 12 * Math.PI);
const dayOf = (tod) => sstep(-0.2, 0.2, sunElev(tod));
const isDark = (tod) => dayOf(tod) < 0.35;
// Как выглядит небо в этот час. cover — облачность 0…1 (дождь и снег — около 1).
function skyAt(tod, cover) {
  const a = (tod - 6) / 12 * Math.PI, el = Math.sin(a), day = dayOf(tod);
  const dusk = Math.exp(-Math.pow((el - 0.06) / 0.2, 2)) * (1 - 0.75 * cover);
  let top = mix3v([0.012, 0.02, 0.06], [0.33, 0.56, 0.95], day), hor = mix3v([0.05, 0.075, 0.15], [0.76, 0.86, 0.98], day);
  top = mix3v(top, [0.3, 0.3, 0.56], dusk * 0.55); hor = mix3v(hor, [1.0, 0.6, 0.4], dusk * 0.72);
  const gr = lerp(0.045, 0.62, day), g2 = lerp(0.07, 0.72, day);
  top = mix3v(top, [gr * 0.9, gr * 0.95, gr * 1.04], cover * 0.85); hor = mix3v(hor, [g2 * 0.95, g2 * 0.98, g2 * 1.03], cover * 0.85);
  let light = mix3v([0.29, 0.34, 0.53], [1, 1, 0.98], day);
  light = mix3v(light, [light[0] * 1.04, light[1] * 0.86, light[2] * 0.74], dusk * 0.8);
  // луна: ночью землю и постройки видно (синеватый свет); днём и на рассвете всё как было
  const moon = Math.pow(1 - day, 3); light = [light[0] + 0.13 * moon, light[1] + 0.17 * moon, light[2] + 0.24 * moon];
  light = light.map((v) => v * (1 - 0.24 * cover));
  let cloud = mix3v([0.1, 0.12, 0.2], [1, 1, 1], day);
  cloud = mix3v(cloud, [1, 0.72, 0.6], dusk * 0.6); cloud = mix3v(cloud, [gr * 0.85, gr * 0.88, gr * 0.95], cover * 0.8);
  return { day, dusk, top, hor, light, cloud, sun: unit3([Math.cos(a), el * 0.95, -0.5]), moon: unit3([-Math.cos(a), -el * 0.95, -0.42]) };
}
// сколько часов прошло за dt секунд, когда время идёт само
const todRate = (tod) => 24 / (DAY_MIN * 60) * (isDark(tod) ? 1.55 : 0.76);

// Погода: 'clear' | 'rain' | 'snow'; режим 'auto' — меняется сама (чаще ясно). t — секунды с начала игры, seed — зерно мира
const WX_NAMES = { auto: 'Сама', clear: 'Ясно', rain: 'Дождь', snow: 'Снег' };
// type — вид мира: на зимнем острове вместо дождя снег, в пустыне всегда ясно
function autoWeather(t, seed, type) {
  const L = 420, k = Math.floor(t / L), r = hash3(k, 7, 3, seed | 0);
  if (k === 0 || (t % L) > 200) return 'clear';
  if (type === 'desert') return 'clear';
  if (type === 'winter') return r < 0.55 ? 'snow' : 'clear';
  return r < 0.36 ? 'rain' : r < 0.46 && type !== 'isles' ? 'snow' : 'clear';
}
const fmtHour = (h) => { const m = Math.floor(hourNorm(h) * 60 / 5) * 5; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

// верх столбца (самая верхняя непустая ячейка + 1): куда падают капли и откуда идёт дым. Запоминается до правки столбца
function topOf(w, x, z) {
  if (x < 0 || z < 0 || x >= W || z >= D) return w.type === 'flat' ? FLAT_TOP : SEA + 1;
  const k = x + W * z;
  if (w.top[k] !== 255) return w.top[k];
  let y = H - 1; while (y >= 0 && !w.id[idx(x, y, z)]) y--;
  return (w.top[k] = y + 1);
}
