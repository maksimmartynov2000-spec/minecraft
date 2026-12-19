// ===================== Сетка для видеокарты =====================
// Мир режется на куски 16³; у каждого куска — два набора треугольников: обычные (и с дырами — листва, стекло) и вода.
// Вершина — 8 чисел: x, y, z, u, v, свет неба, свет ламп, затенение (грань × мягкая тень в углах).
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
  const t = b.texOn && (meta & ON) ? b.texOn : b.tex;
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
    pts.push([x + c[0], y + cy, z + c[2], u, v, ls / ln / 15, lb / ln / 15, FACE_SHADE[f] * AO_K[ao]]);
    aos.push(ao);
  }
  out.quad(pts, aos[0] + aos[2] < aos[1] + aos[3]);
}

// ---------- коробочки: мелкие предметы (факел, рычаг, дверь…) ----------
// b = [x0,y0,z0,x1,y1,z1] в шестнадцатых; tile(f) — плитка для грани; skip — грань, которую не рисовать (прижата к опоре)
function boxMesh(out, x, y, z, b, tile, l, skip, uvShift) {
  const x0 = b[0] / 16, y0 = b[1] / 16, z0 = b[2] / 16, x1 = b[3] / 16, y1 = b[4] / 16, z1 = b[5] / 16;
  const sky = (l >> 4) / 15, blk = (l & 15) / 15;
  const sh = uvShift || [0, 0, 0];
  for (let f = 0; f < 6; f++) {
    if (f === skip) continue;
    const t = tile(f);
    if (t < 0) continue;
    const pts = [];
    for (const c of FACE_V[f]) {
      const px = c[0] ? x1 : x0, py = c[1] ? y1 : y0, pz = c[2] ? z1 : z0;
      const [lu, lv] = faceUV(f, clamp(px - sh[0], 0, 1), clamp(py - sh[1], 0, 1), clamp(pz - sh[2], 0, 1));
      const [u, v] = tileUV(t, lu, lv);
      pts.push([x + px, y + py, z + pz, u, v, sky, blk, FACE_SHADE[f]]);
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
    const link = (n && BL[n].mech) || getId(w, X, y + 1, Z) === BID.wire || getId(w, X, y - 1, Z) === BID.wire;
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
    default: return [];
  }
}

function crossMesh(out, x, y, z, tile, l) {
  const sky = (l >> 4) / 15, blk = (l & 15) / 15, a = 0.15, c = 0.85;
  const P = [[[a, a], [c, c]], [[a, c], [c, a]]];
  for (const [[x0, z0], [x1, z1]] of P) {
    const q = (u, yy) => { const [tu, tv] = tileUV(tile, u, 1 - yy); return [x + lerp(x0, x1, u), y + yy, z + lerp(z0, z1, u), tu, tv, sky, blk, 0.9]; };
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
      cubeFace(outB, w, x, y, z, f, TILE.water, top);
    }
  } else if (b.shape === 'cross') {
    crossMesh(out, x, y, z, TILE[b.tex.side], lightAt(w, x, y, z));
  } else {
    const l = lightAt(w, x, y, z);
    for (const s of shapeBoxes(w, x, y, z, id, meta)) boxMesh(out, x, y, z, s.b, s.tile, l, s.skip, s.uv);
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
