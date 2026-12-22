// ===================== Сетка для видеокарты =====================
// Мир режется на куски 16³; у каждого куска — два набора треугольников: обычные (и с дырами — листва, стекло) и вода.
// Вершина — 8 чисел: x, y, z, u, v, свет неба, свет ламп, затенение (грань × мягкая тень в углах; у верхних граней — с минусом:
// так шейдер знает, куда ложится снег).
const VSTRIDE = 8;
// углы граней против часовой стрелки, если смотреть снаружи
const FACE_V = [
  [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], // +x
  [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], // −x
  [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], // +y
  [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], // −y
  [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], // +z
  [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], // −z
];
const FACE_SHADE = [0.74, 0.74, 1, 0.55, 0.87, 0.87];
const AO_K = [0.46, 0.66, 0.83, 1];
// текстурные координаты по положению точки на грани
function faceUV(f, x, y, z) {
  switch (f) {
    case 0: return [1 - z, 1 - y];
    case 1: return [z, 1 - y];
    case 2: return [x, z];
    case 3: return [x, 1 - z];
    case 4: return [x, 1 - y];
    default: return [1 - x, 1 - y];
  }
}
const TU = TS / ATLAS_W, TV = TS / ATLAS_H;
function tileUV(t, lu, lv) {
  return [((t % ATLAS_COLS) + 0.0005 + lu * 0.999) * TU, (Math.floor(t / ATLAS_COLS) + 0.0005 + lv * 0.999) * TV];
}

class MeshBuf {
  constructor() { this.a = new Float32Array(4096); this.n = 0; }
  v(x, y, z, u, v, s, b, sh) {
    if (this.n + VSTRIDE > this.a.length) { const na = new Float32Array(this.a.length * 2); na.set(this.a); this.a = na; }
    const a = this.a, n = this.n;
    a[n] = x; a[n + 1] = y; a[n + 2] = z; a[n + 3] = u; a[n + 4] = v; a[n + 5] = s; a[n + 6] = b; a[n + 7] = sh;
    this.n = n + VSTRIDE;
  }
  // четырёхугольник: p[4] = [x,y,z,u,v,s,b,sh]; flip — делить по другой диагонали (чтобы тени в углах были ровными)
  quad(p, flip) {
    const o = flip ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
    for (const k of o) { const q = p[k]; this.v(q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7]); }
  }
  done() { return this.a.slice(0, this.n); }
}

function lightAt(w, x, y, z) {
  if (!inb(x, y, z)) return y >= H ? 0xF0 : (y < 0 ? 0 : 0xF0);
  return w.light[idx(x, y, z)];
}
const opaqueAt = (w, x, y, z) => (inb(x, y, z) ? T_OPAQUE[w.id[idx(x, y, z)]] : 0);

function cubeTile(b, meta, f) {
  if (b.id === BID.colorlamp) return TILE['cl_' + (meta & FMASK) + (meta & ON ? '_on' : '_off')];
  if (b.turnTop && f === 2 && (meta & FMASK) < 2) return TILE[b.tex.top + '_x']; // разметка — вдоль дороги
  const t = b.texOn && (meta & ON) ? b.texOn : b.tex;
  if (t.front && f === (meta & FMASK) && f !== 2 && f !== 3) return TILE[t.front];
  if (t.front && b.orient && !(meta & FMASK) && f === 4) return TILE[t.front]; // без направления — лицом к +z
  return TILE[f === 2 ? t.top : f === 3 ? t.bottom : t.side];
}

// грань куба с мягкими тенями и сглаженным светом
function cubeFace(out, w, x, y, z, f, tile, ytop) {
  const n = DIRS[f], fx = x + n[0], fy = y + n[1], fz = z + n[2];
  const ax = f < 2 ? 1 : 0, ay = f === 2 || f === 3 ? 1 : 0; // ось нормали
  const pts = [], aos = [];
  for (const c of FACE_V[f]) {
    // смещения вдоль двух касательных осей
    const t1 = [0, 0, 0], t2 = [0, 0, 0];
    if (ax) { t1[1] = c[1] ? 1 : -1; t2[2] = c[2] ? 1 : -1; } else if (ay) { t1[0] = c[0] ? 1 : -1; t2[2] = c[2] ? 1 : -1; } else { t1[0] = c[0] ? 1 : -1; t2[1] = c[1] ? 1 : -1; }
    const s1 = opaqueAt(w, fx + t1[0], fy + t1[1], fz + t1[2]), s2 = opaqueAt(w, fx + t2[0], fy + t2[1], fz + t2[2]);
    const cc = opaqueAt(w, fx + t1[0] + t2[0], fy + t1[1] + t2[1], fz + t1[2] + t2[2]);
    const ao = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
    let ls = 0, lb = 0, ln = 0;
    const add = (X, Y, Z) => { const l = lightAt(w, X, Y, Z); ls += l >> 4; lb += l & 15; ln++; };
    add(fx, fy, fz);
    if (!s1) add(fx + t1[0], fy + t1[1], fz + t1[2]);
    if (!s2) add(fx + t2[0], fy + t2[1], fz + t2[2]);
    if (!cc && !(s1 && s2)) add(fx + t1[0] + t2[0], fy + t1[1] + t2[1], fz + t1[2] + t2[2]);
    const cy = c[1] ? ytop : 0;
    const [lu, lv] = faceUV(f, c[0], c[1] ? ytop : 0, c[2]);
    const [u, v] = tileUV(tile, lu, lv);
    pts.push([x + c[0], y + cy, z + c[2], u, v, ls / ln / 15, lb / ln / 15, (f === 2 ? -1 : 1) * FACE_SHADE[f] * AO_K[ao]]);
    aos.push(ao);
  }
  out.quad(pts, aos[0] + aos[2] < aos[1] + aos[3]);
}

// ---------- коробочки: мелкие предметы (факел, рычаг, дверь…) ----------
// b = [x0,y0,z0,x1,y1,z1] в шестнадцатых; tile(f) — плитка для грани; skip — грань, которую не рисовать (прижата к опоре)
// cw = {w, x, y, z} — для куска мира: грань, прижатая к непрозрачному соседу, не рисуется,
// а прижатая к краю ячейки берёт свет соседа (так стол у стены и ступенька под крышей освещены верно)
const BOX_EDGE = [(b) => b[3] >= 16, (b) => b[0] <= 0, (b) => b[4] >= 16, (b) => b[1] <= 0, (b) => b[5] >= 16, (b) => b[2] <= 0];
function boxMesh(out, x, y, z, b, tile, l, skip, uvShift, cw) {
  const x0 = b[0] / 16, y0 = b[1] / 16, z0 = b[2] / 16, x1 = b[3] / 16, y1 = b[4] / 16, z1 = b[5] / 16;
  const sh = uvShift || [0, 0, 0];
  for (let f = 0; f < 6; f++) {
    if (f === skip) continue;
    const t = tile(f);
    if (t < 0) continue;
    let ll = l;
    if (cw && BOX_EDGE[f](b)) {
      const n = DIRS[f], X = cw.x + n[0], Y = cw.y + n[1], Z = cw.z + n[2];
      if (opaqueAt(cw.w, X, Y, Z)) continue;
      ll = lightAt(cw.w, X, Y, Z);
    }
    const sky = (ll >> 4) / 15, blk = (ll & 15) / 15;
    const pts = [];
    for (const c of FACE_V[f]) {
      const px = c[0] ? x1 : x0, py = c[1] ? y1 : y0, pz = c[2] ? z1 : z0;
      const [lu, lv] = faceUV(f, clamp(px - sh[0], 0, 1), clamp(py - sh[1], 0, 1), clamp(pz - sh[2], 0, 1));
      const [u, v] = tileUV(t, lu, lv);
      pts.push([x + px, y + py, z + pz, u, v, sky, blk, f === 2 ? -1 : FACE_SHADE[f]]);
    }
    out.quad(pts, false);
  }
}
// коробочка в «напольной» системе (опора снизу) → повернуть к грани крепления a
function orientBox(b, a) {
  const m = (p) => {
    const [lx, ly, lz] = p;
    switch (a) {
      case 3: return [lx, 16 - ly, lz];
      case 0: return [ly, lz, lx];
      case 1: return [16 - ly, lz, lx];
      case 4: return [lx, lz, ly];
      case 5: return [lx, lz, 16 - ly];
      default: return [lx, ly, lz];
    }
  };
  const p = m([b[0], b[1], b[2]]), q = m([b[3], b[4], b[5]]);
  return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.max(p[2], q[2])];
}
const DOOR_BOX = {
  4: [[0, 0, 0, 16, 16, 3], [0, 0, 0, 3, 16, 16]],
  5: [[0, 0, 13, 16, 16, 16], [13, 0, 0, 16, 16, 16]],
  0: [[0, 0, 0, 3, 16, 16], [0, 0, 13, 16, 16, 16]],
  1: [[13, 0, 0, 16, 16, 16], [0, 0, 0, 16, 16, 3]],
};
const TRAP_BOX = { 4: [0, 0, 0, 16, 16, 3], 5: [0, 0, 13, 16, 16, 16], 0: [0, 0, 0, 3, 16, 16], 1: [13, 0, 0, 16, 16, 16] };
const hfacing = (m) => { const f = m & FMASK; return f === 0 || f === 1 || f === 4 || f === 5 ? f : 4; };
// провод соединяется с соседом: провод (в том числе на ступеньку выше/ниже) или любой механизм рядом
function wireLinks(w, x, y, z) {
  const out = [];
  for (const f of [0, 1, 4, 5]) {
    const X = x + DIRS[f][0], Z = z + DIRS[f][2];
    const n = getId(w, X, y, Z);
    const link = (n && (BL[n].mech || T_CONS[n])) || getId(w, X, y + 1, Z) === BID.wire || getId(w, X, y - 1, Z) === BID.wire;
    if (link) out.push(f);
  }
  return out;
}
// Коробочки предмета (в шестнадцатых, уже повернутые) и плитки — общие для рисунка, выделения и столкновений.
// Возвращает [{b, tile(f), skip, uv}]
function shapeBoxes(w, x, y, z, id, meta) {
  const b = BL[id], T = TILE, on = !!(meta & ON), a = meta & FMASK;
  switch (b.shape) {
    case 'torch': {
      if (a === 2) return [{ b: [7, 0, 7, 9, 10, 9], tile: (f) => (f === 2 ? T.torch_top : f === 3 ? -1 : T.torch) }];
      const bb = orientBox([7, 1, 3, 9, 3, 13], a);
      return [{ b: bb, tile: (f) => (f === 2 ? T.torch_top : f === 3 ? -1 : T.torch), uv: [0, 3 / 16, 0] }];
    }
    case 'lever': {
      const base = orientBox([5, 0, 4, 11, 3, 12], a);
      const st = orientBox(on ? [7, 3, 9, 9, 10, 11] : [7, 3, 5, 9, 10, 7], a);
      const tip = orientBox(on ? [7, 10, 9, 9, 12, 11] : [7, 10, 5, 9, 12, 7], a);
      return [
        { b: base, tile: () => T.cobble, skip: a ^ 1 },
        { b: st, tile: () => T.stick },
        { b: tip, tile: () => (on ? T.tip_on : T.tip_off) },
      ];
    }
    case 'button': return [{ b: orientBox([5, 0, 6, 11, on ? 1 : 2, 10], a), tile: () => T.smoothstone, skip: a ^ 1 }];
    case 'plate': return [{ b: [1, 0, 1, 15, on ? 0.5 : 1, 15], tile: () => T.smoothstone, skip: 3 }];
    case 'wire': {
      const t = () => (on ? T.wire_on : T.wire_off);
      const out = [{ b: [6, 0, 6, 10, 1, 10], tile: t, skip: 3 }];
      const arm = { 0: [10, 0, 7, 16, 1, 9], 1: [0, 0, 7, 6, 1, 9], 4: [7, 0, 10, 9, 1, 16], 5: [7, 0, 0, 9, 1, 6] };
      for (const f of (w ? wireLinks(w, x, y, z) : [0, 1])) out.push({ b: arm[f], tile: t, skip: 3 });
      return out;
    }
    case 'door': {
      const f = hfacing(meta), t = meta & UP ? T.door_top : T.door_bottom;
      return [{ b: DOOR_BOX[f][on ? 1 : 0], tile: () => t }];
    }
    case 'trapdoor': {
      const f = hfacing(meta);
      return [{ b: on ? TRAP_BOX[f] : [0, 0, 0, 16, 3, 16], tile: () => T.trapdoor }];
    }
    default: return shapeBoxes2(w, x, y, z, id, meta);
  }
}
// ---------- формы версии 2 ----------
// поворот коробки вокруг вертикали: коробки задаются «лицом к +z» (f = 4), n — шагов ROT_F до нужного f
const ROT_N = { 4: 0, 1: 1, 5: 2, 0: 3 };
function rotBox(b, f) {
  let [x0, y0, z0, x1, y1, z1] = b;
  for (let k = 0; k < (ROT_N[f] || 0); k++) { const nx0 = 16 - z1, nx1 = 16 - z0; z0 = x0; z1 = x1; x0 = nx0; x1 = nx1; }
  return [x0, y0, z0, x1, y1, z1];
}
const hface = (m) => { const f = m & FMASK; return f === 0 || f === 1 || f === 4 || f === 5 ? f : 4; };
// с кем соединяются забор, ограда, панель (горизонтальные соседи)
function links(w, x, y, z, kind) {
  const out = [];
  if (!w) return [0, 1];
  for (const f of [0, 1, 4, 5]) {
    const X = x + DIRS[f][0], Z = z + DIRS[f][2], n = getId(w, X, y, Z);
    if (!n) continue;
    const s = BL[n].shape;
    if (isSupport(n) && n !== BID.leaves_oak && !BL[n].rm.includes('cut')) { out.push(f); continue; }
    if (kind === 'fence' && (s === 'fence' || s === 'gate')) out.push(f);
    else if (kind === 'wall' && (s === 'wall' || s === 'gate')) out.push(f);
    else if (kind === 'pane' && (s === 'pane' || n === BID.glass)) out.push(f);
  }
  return out;
}
const tilesOf = (b) => (f) => TILE[f === 2 ? b.tex.top : f === 3 ? b.tex.bottom : b.tex.side];
const one = (name) => () => TILE[name];
function shapeBoxes2(w, x, y, z, id, meta) {
  const b = BL[id], T = TILE, up = !!(meta & UP), on = !!(meta & ON), f = hface(meta), tl = b.tex ? tilesOf(b) : null;
  const B = (box, tile, extra) => Object.assign({ b: box, tile: tile || tl }, extra || {});
  switch (b.shape) {
    case 'slab': return [B(up ? [0, 8, 0, 16, 16, 16] : [0, 0, 0, 16, 8, 16])];
    case 'stairs': {
      // лицо (низкая сторона) — к f, высокая половина — с обратной стороны; перевёрнутые (UP) — зеркально по высоте
      const hb = rotBox(up ? [0, 0, 0, 16, 8, 8] : [0, 8, 0, 16, 16, 8], f);
      return [B(up ? [0, 8, 0, 16, 16, 16] : [0, 0, 0, 16, 8, 16]), B(hb)];
    }
    case 'fence': {
      const out = [B([6, 0, 6, 10, 16, 10])];
      const arm = { 0: [10, 0, 7, 16, 0, 9], 1: [0, 0, 7, 6, 0, 9], 4: [7, 0, 10, 9, 0, 16], 5: [7, 0, 0, 9, 0, 6] };
      for (const g of links(w, x, y, z, 'fence')) { const a = arm[g]; out.push(B([a[0], 6, a[2], a[3], 9, a[5]]), B([a[0], 12, a[2], a[3], 15, a[5]])); }
      return out;
    }
    case 'gate': {
      // калитка поперёк взгляда; открыта — створки повёрнуты к игроку
      const out = [B(rotBox([0, 0, 7, 2, 16, 9], f)), B(rotBox([14, 0, 7, 16, 16, 9], f))];
      if (!on) out.push(B(rotBox([2, 6, 7, 14, 9, 9], f)), B(rotBox([2, 12, 7, 14, 15, 9], f)), B(rotBox([7, 9, 7, 9, 12, 9], f)));
      else out.push(B(rotBox([0, 6, 9, 2, 9, 15], f)), B(rotBox([0, 12, 9, 2, 15, 15], f)), B(rotBox([14, 6, 9, 16, 9, 15], f)), B(rotBox([14, 12, 9, 16, 15, 15], f)));
      return out;
    }
    case 'pane': {
      let ls = w ? links(w, x, y, z, 'pane') : [];
      if (!ls.length) ls = f === 0 || f === 1 ? [4, 5] : [0, 1];
      const arm = { 0: [8, 0, 7, 16, 16, 9], 1: [0, 0, 7, 8, 16, 9], 4: [7, 0, 8, 9, 16, 16], 5: [7, 0, 0, 9, 16, 8] };
      return [B([7, 0, 7, 9, 16, 9])].concat(ls.map((g) => B(arm[g])));
    }
    case 'wall': {
      const ls = links(w, x, y, z, 'wall');
      const straight = ls.length === 2 && ((ls.includes(0) && ls.includes(1)) || (ls.includes(4) && ls.includes(5)));
      const above = w ? getId(w, x, y + 1, z) : 0;
      const out = [];
      if (!straight || above) out.push(B([4, 0, 4, 12, 16, 12]));
      const arm = { 0: [8, 0, 5, 16, 14, 11], 1: [0, 0, 5, 8, 14, 11], 4: [5, 0, 8, 11, 14, 16], 5: [5, 0, 0, 11, 14, 8] };
      for (const g of ls) {
        if (!b.bal) { out.push(B(arm[g])); continue; }
        // балюстрада: низ, перила и две точёные балясины
        const a = arm[g], ax = g < 2 ? 0 : 2, near = [8, 0, 8, 0, 8, 0][g], bx = (lo, hi, y0, y1, h) => { const q = [8 - h, y0, 8 - h, 8 + h, y1, 8 + h]; q[ax] = lo; q[ax + 3] = hi; return B(q); };
        out.push(B([a[0], 0, a[2], a[3], 2, a[5]]), B([a[0], 13, a[2], a[3], 16, a[5]]));
        for (const c of [near + 2, near + 5.4]) out.push(bx(c - 0.8, c + 0.8, 2, 13, 0.8), bx(c - 1.4, c + 1.4, 4, 8, 1.4));
      }
      return out;
    }
    case 'column': {
      const same = (dy) => w && BL[getId(w, x, y + dy, z)].shape === 'column';
      const out = [B([3, 0, 3, 13, 16, 13])];
      if (!same(-1)) out.push(B([1, 0, 1, 15, 3, 15]));
      if (!same(1)) out.push(B([1, 13, 1, 15, 16, 15]));
      return out;
    }
    case 'ladder': return [{ b: orientBox([0, 0, 0, 16, 1, 16], meta & FMASK), tile: tl }];
    case 'painting': {
      const a = meta & FMASK, pic = TILE[b.tex.side], e = b.full ? 0 : 1;
      return [{ b: orientBox([e, 0, e, 16 - e, 1, 16 - e], a), tile: (g) => (g === a ? pic : b.bare ? -1 : b.full ? pic : T.planks_dark), skip: a ^ 1 }];
    }
    case 'carpet': return [B([0, 0, 0, 16, 1, 16])];
    case 'table': {
      const out = [B([0, 13, 0, 16, 16, 16])];
      for (const [lx, lz] of [[1, 1], [13, 1], [1, 13], [13, 13]]) out.push(B([lx, 0, lz, lx + 2, 13, lz + 2]));
      return out;
    }
    case 'chair': {
      const out = [B([2, 7, 2, 14, 9, 14]), B(rotBox([2, 9, 2, 14, 18, 4], f))];
      for (const [lx, lz] of [[2, 2], [12, 2], [2, 12], [12, 12]]) out.push(B([lx, 0, lz, lx + 2, 7, lz + 2]));
      return out;
    }
    case 'bed': {
      const head = !!(meta & UP), wool = TILE[b.wool], wh = T.wool_white, pl = T.planks_oak;
      const out = [{ b: [0, 3, 0, 16, 6, 16], tile: () => pl }, { b: [0, 6, 0, 16, 9, 16], tile: (g) => (head && g === 2 ? wh : wool) }];
      // ножки — по углам со стороны своей ячейки
      for (const lb of [[0, 0, 0, 3, 3, 3], [13, 0, 0, 16, 3, 3]]) out.push({ b: rotBox(lb, head ? f : f ^ 1), tile: () => pl });
      if (head) {
        out.push({ b: rotBox([2, 9, 9, 14, 12, 15], f ^ 1), tile: () => wh });
        out.push({ b: rotBox([0, 0, 13, 16, 15, 16], f ^ 1), tile: () => pl });
      } else out.push({ b: rotBox([0, 0, 13, 16, 11, 16], f), tile: () => pl });
      return out;
    }
    case 'chest':
      if (on) return [{ b: [1, 0, 1, 15, 9, 15], tile: (g) => (g === f ? T.chest_front : g === 2 ? T.chest_in : g === 3 ? T.chest_top : T.chest_side) }, { b: rotBox([1, 9, 1, 15, 21, 4], f), tile: (g) => (g === f ? T.chest_top : T.chest_side) }];
      return [{ b: [1, 0, 1, 15, 14, 15], tile: (g) => (g === f ? T.chest_front : g === 2 || g === 3 ? T.chest_top : T.chest_side) }];
    case 'pot': {
      const out = [{ b: [5, 0, 5, 11, 6, 11], tile: (g) => (g === 2 ? T.dirt : T.pot) }];
      if (b.plant === 'cactus') out.push({ b: [6, 6, 6, 10, 15, 10], tile: one('cactus') });
      else out.push({ cross: [4, 5, 4, 12, 15, 12], tile: one(b.plant) });
      return out;
    }
    case 'lantern': {
      const lt = (b.lt || 'lantern') + (on ? '_off' : '');
      if (b.lt) return (meta & FMASK) === 3
        ? [{ b: [4, 2, 4, 12, 11, 12], tile: one(lt) }, { cross: [6, 11, 6, 10, 16, 10], tile: one('chain') }]
        : [{ b: [4, 0, 4, 12, 9, 12], tile: one(lt) }, { b: [7, 9, 7, 9, 11, 9], tile: one('lamppost') }];
      if ((meta & FMASK) === 3) return [{ b: [5, 2, 5, 11, 10, 11], tile: one(lt) }, { b: [6, 10, 6, 10, 11, 10], tile: one('lamppost') }, { cross: [6, 11, 6, 10, 16, 10], tile: one('chain') }];
      return [{ b: [5, 0, 5, 11, 8, 11], tile: one(lt) }, { b: [6, 8, 6, 10, 9, 10], tile: one('lamppost') }, { b: [7, 9, 7, 9, 11, 9], tile: one('lamppost') }];
    }
    case 'candles': {
      const out = [];
      for (const [cx, cz, h] of [[4, 5, 7], [9, 4, 5], [7, 10, 6]]) {
        out.push({ b: [cx, 0, cz, cx + 2, h, cz + 2], tile: (g) => (g === 2 ? T.candle : T.candle) });
        if (!on) out.push({ b: [cx + 0.5, h, cz + 0.5, cx + 1.5, h + 1.5, cz + 1.5], tile: one('torch_top') });
      }
      return out;
    }
    case 'chandelier': {
      const out = [{ cross: [6, 9, 6, 10, 16, 10], tile: one('chain') }, { b: [2, 8, 7, 14, 9, 9], tile: one('lamppost') }, { b: [7, 8, 2, 9, 9, 14], tile: one('lamppost') }];
      for (const [cx, cz] of [[2, 7], [12, 7], [7, 2], [7, 12]]) {
        out.push({ b: [cx, 9, cz, cx + 2, 12, cz + 2], tile: one('candle') });
        if (!on) out.push({ b: [cx + 0.5, 12, cz + 0.5, cx + 1.5, 13.5, cz + 1.5], tile: one('torch_top') });
      }
      return out;
    }
    case 'streetlamp': return [
      { b: [6, 0, 6, 10, 2, 10], tile: one('lamppost') }, { b: [7, 2, 7, 9, 9, 9], tile: one('lamppost') },
      { b: [4, 9, 4, 12, 10, 12], tile: one('lamppost') }, { b: [5, 10, 5, 11, 15, 11], tile: one(on ? 'lantern_off' : 'lantern') }, { b: [4, 15, 4, 12, 16, 12], tile: one('lamppost') },
    ];
    case 'bush': return [B([1, 0, 1, 15, 14, 15])];
    case 'lily': return [{ b: [0, -1.8, 0, 16, -1.6, 16], tile: (g) => (g === 2 || g === 3 ? T.lily : -1) }];
    // ---------- версия 5 ----------
    case 'sign': {
      const a = meta & FMASK, brd = one('sign_board'), pst = one('planks_dark');
      if (a === 2) { const sf = signDir(meta); return [B(rotBox(SIGN_FLOOR, sf), brd), B(rotBox([7, 0, 7.2, 9, 6, 8.8], sf), pst)]; }
      return [B(orientBox(SIGN_WALL, a), brd, { skip: a ^ 1 })];
    }
    case 'timer': {
      const out = [B([2, 0, 2, 14, 3, 14], (g) => (g === 2 ? T.timer_top : T.stone_dark))], n = [2, 3, 4, 1][bits2(meta)];
      for (let k = 0; k < n; k++) out.push(B([3 + k * 2.6, 0, 14, 5 + k * 2.6, 2, 15], one(on ? 'tip_on' : 'tip_off')));
      out.push(B([6.5, 3, 6.5, 9.5, 4.5, 9.5], one(on ? 'tip_on' : 'tip_off')));
      return out;
    }
    case 'logic': {
      const top = T[['logic_and', 'logic_or', 'logic_not', 'logic_not'][bits2(meta)]], c = one(on ? 'tip_on' : 'tip_off'), R0 = (q) => rotBox(q, f);
      // стрелка — на краю f ^ 1 (выход), светлые контакты — входы
      return [B([0, 0, 0, 16, 2, 16], (g) => (g === 2 ? top : T.smoothstone)), B(R0([6, 2, 1, 10, 3.5, 2.5]), c), B(R0([7, 2, 0, 9, 3.5, 1]), c), B(R0([4.5, 2, 2.5, 11.5, 3.5, 3.5]), c),
        B(R0([7, 2, 14.5, 9, 3, 16]), one('iron')), B(R0([0, 2, 7, 1.5, 3, 9]), one('iron')), B(R0([14.5, 2, 7, 16, 3, 9]), one('iron'))];
    }
    case 'sensor': return [B([1, 0, 1, 15, 5, 15], (g) => (g === 2 ? (on ? T.sensor_on : T.sensor_off) : T.planks_dark))];
    case 'lift': return [B([0, 0, 0, 16, 3, 16], (g) => (g === 2 ? T.lift_top : T.iron))];
    case 'sgate': {
      const t = one('sgate');
      if (!on || !w) return [B(rotBox([0, 0, 7, 16, 16, 9], f), t)];
      // открыты: створки сложились по краям, наверху — направляющая
      const pl = f < 2 ? [5, 4] : [1, 0], out = [];
      const same = (g) => { const d = DIRS[g], X = x + d[0], Y = y + d[1], Z = z + d[2]; return getId(w, X, Y, Z) === id && ((getMeta(w, X, Y, Z) & FMASK) < 2) === (f < 2); };
      const strip = { 1: [0, 0, 6, 2.5, 16, 10], 0: [13.5, 0, 6, 16, 16, 10], 5: [6, 0, 0, 10, 16, 2.5], 4: [6, 0, 13.5, 10, 16, 16] };
      for (const g of pl) if (!same(g)) out.push(B(strip[g], t));
      if (!same(2)) out.push(B(f < 2 ? [7, 15, 0, 9, 16, 16] : [0, 15, 7, 16, 16, 9], t));
      return out;
    }
    case 'rail': {
      const up = w ? railOf(w, x, y, z).up : -1;
      return [B(up < 0 ? [0, 0, 0, 16, 1, 16] : [0, 0, 0, 16, 9, 16])];
    }
    default: return b.model ? modelBoxes(b, f, on) : shapeBoxes7(w, x, y, z, id, meta, f, on, up, tl, B);
  }
}
const SIGN_WALL = [1, 0, 4, 15, 1.5, 12], SIGN_FLOOR = [0.5, 6, 7, 15.5, 15, 9];

// ---------- рельсы ----------
// Куда ведут рельсы в ячейке: a, b — две грани-выхода, up — грань, к которой рельсы поднимаются (−1 — ровные).
// Соседние рельсы (на том же уровне, на клетку выше или ниже) соединяются сами: сначала прямые, потом поворот.
const isRail = (id) => !!id && BL[id].shape === 'rail';
function railOf(w, x, y, z) {
  const con = [], ups = [];
  for (const f of HF) {
    const X = x + DIRS[f][0], Z = z + DIRS[f][2];
    if (isRail(getId(w, X, y, Z))) con.push(f);
    else if (isRail(getId(w, X, y + 1, Z)) && !T_OPAQUE[getId(w, x, y + 1, z)]) { con.push(f); ups.push(f); }
    else if (isRail(getId(w, X, y - 1, Z)) && !T_OPAQUE[getId(w, X, y, Z)]) con.push(f);
  }
  if (ups.length) return { a: ups[0] ^ 1, b: ups[0], up: ups[0] };
  const m = hface(getMeta(w, x, y, z));
  // стрелка: рельсы с трёх (или четырёх) сторон. stem — общий конец, fwd — прямо, side — вбок; ON — путь вбок
  if (con.length >= 3 && getId(w, x, y, z) === BID.rail_switch) {
    const lone = con.length === 3 ? con.find((f) => !con.includes(f ^ 1)) : con.find((f) => f >> 1 !== m >> 1), ax = con.filter((f) => f >> 1 !== lone >> 1);
    const stem = ax.includes(m) ? m : ax[0];
    return { a: stem, b: getMeta(w, x, y, z) & ON ? lone : stem ^ 1, up: -1, stem, fwd: stem ^ 1, side: lone };
  }
  if (con.length >= 2) {
    const pr = [[0, 1], [4, 5]].filter(([p, q]) => con.includes(p) && con.includes(q));
    if (pr.length) { const p = pr.find((q) => q.includes(m)) || pr[0]; return { a: p[0], b: p[1], up: -1 }; }
    return { a: con[0], b: con[1], up: -1 };
  }
  const g = con.length ? con[0] : m;
  return { a: g, b: g ^ 1, up: -1 };
}
function railMesh(out, w, x, y, z, id, l) {
  const r = railOf(w, x, y, z);
  if (r.stem !== undefined) { // стрелка: оба пути, рабочий — сверху; фонарик у бокового пути: зелёный — прямо, рыжий — вбок
    const on = r.b === r.side, at = [0.5 + DIRS[r.side][0] * 0.36 + DIRS[r.stem][0] * 0.4, 0.5 + DIRS[r.side][2] * 0.36 + DIRS[r.stem][2] * 0.4];
    railQuad(out, x, y, z, r.a, on ? r.fwd : r.side, -1, BID.rail, l, 0.035); railQuad(out, x, y, z, r.a, r.b, -1, BID.rail, l, 0.085);
    const X = at[0] * 16, Z = at[1] * 16;
    boxMesh(out, x, y, z, [X - 1, 0, Z - 1, X + 1, 4, Z + 1], () => TILE.darkiron, l); boxMesh(out, x, y, z, [X - 1.4, 4, Z - 1.4, X + 1.4, 6.8, Z + 1.4], () => (on ? TILE.tip_on : TILE.wool_lime), l);
    return;
  }
  railQuad(out, x, y, z, r.a, r.b, r.up, id, l, 0.0625);
}
function railQuad(out, x, y, z, a, b, up, id, l, y0) {
  const r = { a, b, up }, straight = (a ^ 1) === b;
  let n = 0, tile = TILE[BL[id].tex.side];
  if (straight) n = r.a < 2 ? 1 : 0;
  else { tile = TILE.rail_curve; while (n < 4) { const p = rotFace(4, n), q = rotFace(0, n); if ((p === r.a && q === r.b) || (p === r.b && q === r.a)) break; n++; } }
  const sky = (l >> 4) / 15, blk = (l & 15) / 15, u = r.up < 0 ? null : DIRS[r.up];
  const pt = (px, pz) => {
    // высота: у края, к которому поднимаемся, — на блок выше
    const h = u ? clamp(0.5 + (px - 0.5) * u[0] + (pz - 0.5) * u[2], 0, 1) : 0;
    let cx = px - 0.5, cz = pz - 0.5; // обратный поворот точки к «образцовой» плитке
    for (let k = 0; k < n % 4; k++) { const t = cx; cx = cz; cz = -t; }
    const [tu, tv] = tileUV(tile, clamp(cx + 0.5, 0, 1), clamp(cz + 0.5, 0, 1));
    return [x + px, y + y0 + h, z + pz, tu, tv, sky, blk, -1];
  };
  const p = [pt(0, 1), pt(1, 1), pt(1, 0), pt(0, 0)];
  out.quad(p, false);
  if (u) out.quad([p[1], p[0], p[3], p[2]], false);
}
// предмет версии 3 из описания model (05-blocks.js): коробки «лицом к +z» поворачиваются к f
function modelBoxes(b, f, on) {
  if (!b._mt) b._mt = b.model.map((m) => {
    if (typeof m[0] === 'object') return { cross: m.slice(1), name: m[0].x };
    const sp = m[6], o = typeof sp === 'string' ? { s: sp, f: sp, t: sp, b: sp } : Object.assign({}, sp);
    for (const k of ['f', 't', 'b']) if (!(k in o)) o[k] = o.s;
    return { box: m.slice(0, 6), o };
  });
  return b._mt.filter((m) => !(m.cross && on && b.modelOn && b.modelOn[m.name] === 'void')).map((m) => {
    if (m.cross) return { cross: rotBox(m.cross, f), tile: one(m.name) };
    const n = (k) => (m.o[k] ? TILE[(on && b.modelOn && b.modelOn[m.o[k]]) || m.o[k]] : -1);
    const ts = n('s'), tf = n('f'), tt = n('t'), tb = n('b');
    return { b: rotBox(m.box, f), tile: (g) => (g === 2 ? tt : g === 3 ? tb : g === f ? tf : ts) };
  });
}
// твёрдые коробочки для ходьбы (в шестнадцатых): у забора и ограды — во всю высоту, открытая калитка — проходима
function collShape(w, x, y, z, id, meta) {
  const b = BL[id];
  // забор, ограда и калитка выше прыжка (24/16), панель — в блок
  if (b.shape === 'gate') return meta & ON ? [] : [rotBox([0, 0, 6, 16, 24, 10], hface(meta))];
  if (b.shape === 'bridge') return [rotBox(meta & UP ? [0, 0, 16 - BR_T, 16, 16, 16] : [0, 16 - BR_T, 0, 16, 16, 16], hface(meta))];
  if (b.shape === 'cable') return [[5, 0, 5, 11, 16, 11]];
  if (b.shape === 'escalator') return escSteps(hface(meta));
  if (b.shape === 'fence' || b.shape === 'wall' || b.shape === 'pane') return shapeBoxes(w, x, y, z, id, meta).map((s) => [s.b[0], 0, s.b[2], s.b[3], b.shape === 'pane' ? 16 : 24, s.b[5]]);
  return shapeBoxes(w, x, y, z, id, meta).filter((s) => s.b).map((s) => s.b);
}

// растение крестом; bx — рамка в шестнадцатых (по умолчанию почти во всю ячейку)
function crossMesh(out, x, y, z, tile, l, bx) {
  const sky = (l >> 4) / 15, blk = (l & 15) / 15;
  const a = bx ? bx[0] / 16 : 0.15, c = bx ? bx[3] / 16 : 0.85, a2 = bx ? bx[2] / 16 : a, c2 = bx ? bx[5] / 16 : c;
  const y0 = bx ? bx[1] / 16 : 0, y1 = bx ? bx[4] / 16 : 1;
  const P = [[[a, a2], [c, c2]], [[a, c2], [c, a2]]];
  for (const [[x0, z0], [x1, z1]] of P) {
    const q = (u, v) => { const [tu, tv] = tileUV(tile, u, 1 - v); return [x + lerp(x0, x1, u), y + lerp(y0, y1, v), z + lerp(z0, z1, u), tu, tv, sky, blk, 0.9]; };
    const p = [q(0, 0), q(1, 0), q(1, 1), q(0, 1)];
    out.quad(p, false);
    out.quad([p[1], p[0], p[3], p[2]], false);
  }
}

// одна ячейка → треугольники (общая часть для кусков мира и для «призрака» заготовки)
function blockMesh(out, outB, w, x, y, z, id, meta) {
  const b = BL[id];
  if (b.shape === 'cube') {
    const t = b.tex;
    for (let f = 0; f < 6; f++) {
      const n = DIRS[f], nid = getId(w, x + n[0], y + n[1], z + n[2]);
      if (T_OPAQUE[nid]) continue;
      if (nid === id && b.cullSame) continue;
      if (!t) continue;
      cubeFace(out, w, x, y, z, f, cubeTile(b, meta, f), 1);
    }
  } else if (b.shape === 'liquid') {
    const top = getId(w, x, y + 1, z) === id ? 1 : 0.875;
    for (let f = 0; f < 6; f++) {
      const n = DIRS[f], nid = getId(w, x + n[0], y + n[1], z + n[2]);
      if (T_OPAQUE[nid] || nid === id) continue;
      if (f === 3 && !inb(x, y - 1, z)) continue;
      if (f !== 2 && f !== 3 && y <= (w.type === 'flat' ? FLAT_TOP - 1 : SEA) && !inb(x + n[0], y, z + n[2])) continue; // за краем мира — океан: стенка воды там не видна
      cubeFace(outB, w, x, y, z, f, TILE.water, top);
    }
  } else if (b.shape === 'cross') {
    crossMesh(out, x, y, z, TILE[b.tex.side], lightAt(w, x, y, z));
  } else shapeMesh(out, w, x, y, z, id, meta, lightAt(w, x, y, z), { w, x, y, z });
}
// предмет из коробочек (и маленьких «крестов»: цветок в горшке, цепь). cw — сосед для отсечения граней (null — призрак)
function shapeMesh(out, w, x, y, z, id, meta, l, cw) {
  if (cw && BL[id].shape === 'rail') { railMesh(out, w, x, y, z, id, l); return; }
  if (BL[id].group === 'art') { artMesh(out, w, x, y, z, id, meta, l, cw); return; }
  if (cw && BL[id].shape === 'escalator') { for (const s of escPanels(w, x, y, z, id, meta)) boxMesh(out, x, y, z, s.b, s.tile, l, s.skip, s.uv, cw); return; } // ступени едут — их рисует 52b-life7.js
  for (const s of shapeBoxes(w, x, y, z, id, meta)) {
    if (s.cross) crossMesh(out, x, y, z, s.tile(0), l, s.cross);
    else boxMesh(out, x, y, z, s.b, s.tile, l, s.skip, s.uv, cw);
  }
}

function meshChunk(w, cx, cy, cz) {
  const out = new MeshBuf(), outB = new MeshBuf();
  const X0 = cx * CS, Y0 = cy * CS, Z0 = cz * CS;
  for (let y = Y0; y < Y0 + CS; y++) for (let z = Z0; z < Z0 + CS; z++) {
    let i = idx(X0, y, z);
    for (let x = X0; x < X0 + CS; x++, i++) {
      const id = w.id[i];
      if (id) blockMesh(out, outB, w, x, y, z, id, w.meta[i]);
    }
  }
  return { op: out.done(), bl: outB.done() };
}
