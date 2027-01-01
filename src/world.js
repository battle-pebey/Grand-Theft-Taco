'use strict';
/* =====================================================================
   02 WORLD: terrain fields, road graph, buildings, landmarks, decor
   ===================================================================== */
const W = 24320, // the mainland is the first 16000, Vista City's island the rest
  H = 12800,
  CELL = 40,
  GW = W / CELL,
  GH = H / CELL,
  CHUNK = 1280;
const REG = [
  { id: 'pd', name: 'Puerto Dorado', tag: 'Sun, sand & subpoenas', c: '#ff9a5a', lx: 7300, ly: 10330 },
  { id: 'sc', name: 'San Cristóbal', tag: 'Central Valley', c: '#f2c14e', lx: 8080, ly: 5700 },
  { id: 'tr', name: 'Los Altos & Tierra Roja', tag: 'Agave highlands', c: '#e06a3b', lx: 2400, ly: 5900 },
  { id: 'ls', name: 'La Selva & Costa Verde', tag: 'Jungle & swamp coast', c: '#3fae6a', lx: 13100, ly: 5900 },
  { id: 'sm', name: 'Sierra Madre Norte', tag: 'Mountain border', c: '#8fb8de', lx: 7600, ly: 1500 },
  { id: 'vc', name: 'Vista City', tag: 'Skyscrapers & parking fines', c: '#b388ff', lx: 20170, ly: 6300 },
];
function regionAt(x, y) {
  if (x > ISLE.x0) return REG[5];
  const n = (vn(x / 900, y / 900, 5) - 0.5) * 500;
  if (y < 2600 + n * 0.6) return REG[4];
  if (y > 9150 + n * 0.2) return REG[0];
  if (x < 4700 + n) return REG[2];
  if (x > 11200 + n) return REG[3];
  return REG[1];
}
const RIVER = [
  [6900, 1100],
  [6300, 2000],
  [5000, 2900],
  [4950, 4300],
  [5050, 5600],
  [4900, 7000],
  [5000, 8300],
  [4850, 9300],
  [4950, 10400],
  [4900, 11700],
];
/* Vista City's island: a rounded box. dIsle is the distance to its shore, negative on land. */
const ISLE = { x0: 16200, cx: 20200, cy: 7420, hx: 3000, hy: 3500, r: 900 };
function dIsle(x, y) {
  const a = Math.abs(x - ISLE.cx) - ISLE.hx + ISLE.r,
    b = Math.abs(y - ISLE.cy) - ISLE.hy + ISLE.r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - ISLE.r;
}
function dSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay,
    l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0;
  t = clamp(t, 0, 1);
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}
function dRiver(x, y) {
  let d = 1e9;
  for (let i = 1; i < RIVER.length; i++)
    d = Math.min(d, dSeg(x, y, RIVER[i - 1][0], RIVER[i - 1][1], RIVER[i][0], RIVER[i][1]));
  return d;
}
const F = {};
for (const k of ['water', 'red', 'jungle', 'rock', 'snow', 'city', 'sand'])
  F[k] = new Float32Array((GW + 1) * (GH + 1));
function buildFields() {
  let i = 0;
  for (let gy = 0; gy <= GH; gy++)
    for (let gx = 0; gx <= GW; gx++, i++) {
      const x = gx * CELL,
        y = gy * CELL,
        n = fbm(x / 700, y / 700, 11) * 2 - 1,
        m = fbm(x / 260, y / 260, 23) * 2 - 1;
      let w = (y - (11230 + n * 90 + m * 40)) / 160;
      w = Math.max(w, (x - (15050 + n * 420 + m * 90)) / 160);
      if (x > 4300 && x < 8200) w = Math.max(w, (92 + m * 26 - dRiver(x, y)) / 80);
      w = Math.max(w, 1.3 - Math.hypot((x - 7000) / 900, (y - 880) / 420) * 1.3 - m * 0.12);
      if (x > 13000 && y > 7000 && y < 9100)
        w = Math.max(w, (fbm(x / 420, y / 420, 77) - 0.52) * 7 - Math.max(0, 13300 - x) / 150);
      if (x > 12700 && x < 15200 && y > 7350 && y < 8650)
        w = Math.max(w, (75 - Math.abs(y - 8000 - Math.sin(x / 400) * 220)) / 80);
      const isle = x > ISLE.x0,
        di = isle ? dIsle(x, y) + n * 130 + m * 50 : 1e6;
      if (isle) w = di / 160;
      F.water[i] = w;
      const south = (9180 + n * 160 - y) / 120,
        north = (y - 2560 - n * 180) / 120;
      F.red[i] = Math.min((4720 + n * 280 - x) / 120, south, north);
      F.jungle[i] = Math.min((x - 11150 - n * 280) / 120, (ISLE.x0 - 200 - x) / 120, south, north);
      F.rock[i] = (2560 + n * 180 - y) / 120;
      F.snow[i] = (1450 + n * 420 + m * 120 - y) / 120;
      F.city[i] = Math.max(
        Math.min(x - 5360, 10800 - x, y - 3070, 8330 - y) / 60 + m * 0.4,
        Math.min(x - 2560, 11990 - x, y - 9400, 10700 - y) / 60 + m * 0.4,
        Math.min(x - 17760, 22580 - x, y - 4270, 8330 - y) / 60 + m * 0.4,
        Math.min(x - 17760, 22580 - x, y - 9270, 10330 - y) / 60 + m * 0.4,
      );
      F.sand[i] = isle ? (di + 330 + m * 30) / 60 : (y - (10660 + m * 30)) / 60;
    }
}
function fs(f, x, y) {
  x = clamp(x / CELL, 0, GW - 0.01);
  y = clamp(y / CELL, 0, GH - 0.01);
  const a = x | 0,
    b = y | 0,
    u = x - a,
    v = y - b,
    i = b * (GW + 1) + a,
    j = i + GW + 1;
  return (f[i] * (1 - u) + f[i + 1] * u) * (1 - v) + (f[j] * (1 - u) + f[j + 1] * u) * v;
}
const rawWater = (x, y) => fs(F.water, x, y) > 0;
const isWater = (x, y, from) => rawWater(x, y) && !deckAt(x, y) && !deckTop(x, y, from);

/* ---------- road graph ---------- */
const N = [],
  E = [];
const nodeKey = {};
const RT = {
  street: { hw: 62, side: 26, col: '#5d5766' },
  ave: { hw: 88, side: 28, col: '#575162' },
  cob: { hw: 58, side: 24, col: '#a08a76' },
  hwy: { hw: 78, side: 0, col: '#54505c' },
  dirt: { hw: 50, side: 0, col: '#b07d4d' },
  pier: { hw: 44, side: 0, col: '#a87a4f' },
  // one-way, with heights of their own: see highway.js
  fwy: { hw: 92, side: 0, col: '#4a494b' },
  ramp: { hw: 46, side: 0, col: '#4a494b' },
};
function node(x, y, name) {
  const o = { id: N.length, x, y, e: [], name };
  N.push(o);
  if (name) nodeKey[name] = o;
  return o;
}
function edge(a, b, t) {
  if (a === b) return;
  const e = {
    id: E.length,
    a: a.id,
    b: b.id,
    t,
    hw: RT[t].hw,
    side: RT[t].side,
    len: dist(a.x, a.y, b.x, b.y),
    drive: t !== 'pier',
  };
  E.push(e);
  a.e.push(e.id);
  b.e.push(e.id);
}
/* nearest road node. from is the height of whoever asks: freeway nodes only count when they are on that level */
const nearestNode = (x, y, drv, from) => {
  let b = null,
    d = 1e12;
  if (from === undefined && Math.abs(x - P.x) < 60 && Math.abs(y - P.y) < 60) from = myLevel();
  const up = from !== undefined && deckTop(x, y, from) !== undefined;
  for (const n of N) {
    if (drv && !n.drv) continue;
    if (n.dk ? from === undefined || Math.abs(n.z - from) > 40 : up && from - fs(F.h, n.x, n.y) > 40) continue;
    const q = (n.x - x) ** 2 + (n.y - y) ** 2;
    if (q < d) {
      d = q;
      b = n;
    }
  }
  return b;
};
const CX = [],
  CY = [],
  PX = [],
  PY = [9500, 10050, 10600],
  VX = [],
  VY = [];
const VAVE = { x: [1, 5], y: [3] }; // which Vista City streets are avenues
const PLACES = {},
  LAND = [],
  BLD = [],
  DECOR = [],
  LAMPS = [],
  PAPEL = [];
function route(t, pts) {
  // Catmull-Rom through points / named nodes
  const p = pts.map((q) =>
    typeof q === 'string' ? nodeKey[q] : q.id !== undefined ? q : { x: q[0], y: q[1], name: q[2] },
  );
  let prev = p[0].id !== undefined ? p[0] : node(p[0].x, p[0].y, p[0].name);
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)],
      b = p[i],
      c = p[i + 1],
      d = p[Math.min(p.length - 1, i + 2)];
    const L = dist(b.x, b.y, c.x, c.y),
      k = Math.max(1, Math.round(L / 230));
    for (let s = 1; s <= k; s++) {
      const u = s / k,
        u2 = u * u,
        u3 = u2 * u;
      let nd;
      if (s === k) nd = c.id !== undefined ? c : c.n || (c.n = node(c.x, c.y, c.name));
      else
        nd = node(
          0.5 *
            (2 * b.x +
              (c.x - a.x) * u +
              (2 * a.x - 5 * b.x + 4 * c.x - d.x) * u2 +
              (3 * b.x - a.x - 3 * c.x + d.x) * u3),
          0.5 *
            (2 * b.y +
              (c.y - a.y) * u +
              (2 * a.y - 5 * b.y + 4 * c.y - d.y) * u2 +
              (3 * b.y - a.y - 3 * c.y + d.y) * u3),
        );
      edge(prev, nd, t);
      prev = nd;
    }
  }
}
function buildRoads() {
  for (let i = 0; i < 9; i++) CX.push(5600 + i * 620);
  for (let j = 0; j < 9; j++) CY.push(3300 + j * 600);
  for (let i = 0; i < 15; i++) PX.push(2700 + i * 650);
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) node(CX[i], CY[j], 'c' + i + '_' + j);
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 9; i++) {
      if (i < 8 && !(j === 4 && i === 3))
        edge(nodeKey['c' + i + '_' + j], nodeKey['c' + (i + 1) + '_' + j], j === 2 || j === 6 ? 'ave' : 'street');
      if (j < 8 && !(i === 7 && j === 6))
        edge(nodeKey['c' + i + '_' + j], nodeKey['c' + i + '_' + (j + 1)], i === 2 || i === 6 ? 'ave' : 'street');
    }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 15; i++) node(PX[i], PY[j], 'p' + i + '_' + j);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 15; i++) {
      if (i < 14) edge(nodeKey['p' + i + '_' + j], nodeKey['p' + (i + 1) + '_' + j], j === 2 ? 'ave' : 'cob');
      if (j < 2) edge(nodeKey['p' + i + '_' + j], nodeKey['p' + i + '_' + (j + 1)], 'cob');
    }
  // highways between city and coast
  route('ave', ['c2_8', [6840, 8470, 'x2n'], [6840, 9130, 'x2s'], 'p6_0']);
  route('ave', ['c6_8', [9320, 8470, 'x3n'], [9320, 9130, 'x3s'], 'p10_0']);
  // west: Tierra Roja loop
  route('hwy', [
    'c0_2',
    [5100, 4540],
    [4500, 4500, 'w_east'],
    [3900, 4850, 'trainyard'],
    [3300, 4500],
    [2700, 4350, 'orchard'],
    [1900, 4550, 'hacienda'],
    [1250, 5200],
    [1100, 6000, 'canyon'],
  ]);
  route('hwy', [
    'w_east',
    [4350, 5500],
    [3900, 6100],
    [3300, 6500, 'distillery'],
    [2600, 7000],
    [2100, 7500, 'agave'],
    [1700, 8200],
    [2200, 8800],
    [2330, 9010, 'aEnd'],
    ['p0_0'].map((k) => nodeKey[k])[0],
  ]);
  route('dirt', ['canyon', [1000, 6800], [1500, 7300], 'agave']);
  route('dirt', ['distillery', [3700, 7300], [4000, 8000, 'bullring'], [3700, 8700], nodeKey['p1_0']]);
  route('dirt', ['c0_6', [5000, 6900], [4400, 6700], 'distillery']);
  route('dirt', ['orchard', [2450, 3700], [2000, 3200, 'orchardtop'], [1500, 3700], 'hacienda']);
  // east: jungle
  route('hwy', [
    'c8_2',
    [10770, 4525, 'x5w'],
    [11430, 4525, 'x5e'],
    [11800, 4850],
    [12500, 5200, 'pyramid'],
    [13300, 5500],
    [14200, 5850],
    [14700, 6300, 'dock'],
  ]);
  route('hwy', [
    'c8_6',
    [10770, 6925, 'x4w'],
    [11430, 6925, 'x4e'],
    [11950, 6750],
    [12600, 6500, 'village'],
    [13300, 6700, 'compound'],
    [14000, 6500],
    'dock',
  ]);
  route('dirt', ['village', [12350, 5900], 'pyramid']);
  route('dirt', ['compound', [13100, 7100, 'swamp']]);
  route('dirt', ['village', [12250, 7400], [12100, 8300, 'yoga'], [11900, 8900], 'p14_0']);
  route('hwy', ['p14_1', [12300, 10150], [12800, 10300, 'lighthouse']]);
  // north: Sierra
  route('hwy', [
    'c4_0',
    [8150, 2800],
    [8500, 2300],
    [8300, 1750, 'dam'],
    [8950, 1500],
    [9500, 1000],
    [10200, 700, 'border'],
  ]);
  route('hwy', ['dam', [9300, 2050], [10400, 2150], [10950, 2090, 'bEnd'], [11500, 1900], [12400, 1700, 'base']]);
  route('hwy', ['base', [12700, 2500], [12600, 3300], [12300, 4200], 'pyramid']);
  route('dirt', [
    'c0_0',
    [5300, 2900],
    [4800, 2300, 'n48'],
    [4000, 2000],
    [3100, 1750, 'airstrip'],
    [2500, 2500],
    [2300, 2900],
    'orchardtop',
  ]);
  route('dirt', ['airstrip', [3700, 1300], [4500, 900, 'peak'], [5200, 1300], 'n48']);
  // piers
  route('pier', ['p5_2', [5950, 10900], [5950, 11420, 'pierA']]);
  route('pier', ['p11_2', [9850, 10900], [9850, 11480, 'marina']]);
  route('pier', ['dock', [15000, 6330], [15420, 6340, 'cargodock']]);
  buildIsleRoads();
  // merge crossings that are not at nodes
  let changed = true,
    guard = 0;
  while (changed && guard++ < 60) {
    changed = false;
    outer: for (let i = 0; i < E.length; i++) {
      const e = E[i];
      if (e.dead) continue;
      const a = N[e.a],
        b = N[e.b];
      for (let j = i + 1; j < E.length; j++) {
        const f = E[j];
        if (f.dead || f.a === e.a || f.a === e.b || f.b === e.a || f.b === e.b) continue;
        const c = N[f.a],
          d = N[f.b];
        const den = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
        if (Math.abs(den) < 1e-6) continue;
        const u = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / den,
          v = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / den;
        if (u > 0.02 && u < 0.98 && v > 0.02 && v < 0.98) {
          const n = node(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u);
          for (const q of [e, f]) {
            q.dead = true;
            for (const z of [q.a, q.b]) N[z].e = N[z].e.filter((k) => k !== q.id);
          }
          edge(a, n, e.t);
          edge(n, b, e.t);
          edge(c, n, f.t);
          edge(n, d, f.t);
          changed = true;
          break outer;
        }
      }
    }
  }
  buildHighway();
  for (const n of N) n.drv = n.e.some((k) => E[k].drive);
  // keep only the main connected drivable component as spawnable
  const seen = new Set(),
    st = [nodeKey['c4_4'].id];
  while (st.length) {
    const k = st.pop();
    if (seen.has(k)) continue;
    seen.add(k);
    for (const q of N[k].e) {
      const e = E[q];
      if (e.drive) st.push(e.a === k ? e.b : e.a);
    }
  }
  for (const n of N) if (!seen.has(n.id)) n.drv = false;
}
function buildIsleRoads() {
  for (let i = 0; i < 8; i++) VX.push(18000 + i * 620);
  for (let j = 0; j < 7; j++) VY.push(4500 + j * 600);
  VY.push(9500, 10100);
  const k = (i, j) => nodeKey['v' + i + '_' + j];
  for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) node(VX[i], VY[j], 'v' + i + '_' + j);
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 8; i++) {
      // no street through the middle of the park
      if (i < 7 && !(i === 2 && j === 4)) edge(k(i, j), k(i + 1, j), VAVE.y.includes(j) ? 'ave' : 'street');
      if (j < 8 && j !== 6) edge(k(i, j), k(i, j + 1), VAVE.x.includes(i) ? 'ave' : 'street');
    }
  route('ave', ['v1_6', [18620, 8470, 'x6n'], [18620, 9130, 'x6s'], 'v1_7']);
  route('ave', ['v5_6', [21100, 8470, 'x7n'], [21100, 9130, 'x7s'], 'v5_7']);
  route('hwy', ['v7_6', [22660, 8400], [22900, 8800, 'vEnd'], [22660, 9200], 'v7_7']);
  route('pier', ['v3_0', [19860, 4050], [19860, 3420, 'vpier']]);
}
const RCELL = 160,
  roadCells = new Map();
function indexRoads() {
  for (const e of E) {
    if (e.dead) continue;
    const a = N[e.a],
      b = N[e.b],
      m = e.hw + e.side + 30;
    for (let y = Math.floor((Math.min(a.y, b.y) - m) / RCELL); y <= Math.floor((Math.max(a.y, b.y) + m) / RCELL); y++)
      for (
        let x = Math.floor((Math.min(a.x, b.x) - m) / RCELL);
        x <= Math.floor((Math.max(a.x, b.x) + m) / RCELL);
        x++
      ) {
        if (dSeg((x + 0.5) * RCELL, (y + 0.5) * RCELL, a.x, a.y, b.x, b.y) > m + RCELL * 0.75) continue;
        const k = y * 1000 + x;
        let l = roadCells.get(k);
        if (!l) roadCells.set(k, (l = []));
        l.push(e);
      }
  }
}
function roadInfo(x, y) {
  let best = null,
    d = 1e9;
  const l = roadCells.get(Math.floor(y / RCELL) * 1000 + Math.floor(x / RCELL));
  if (l)
    for (const e of l) {
      const a = N[e.a],
        b = N[e.b],
        q = dSeg(x, y, a.x, a.y, b.x, b.y) - e.hw;
      if (e.dk && !(Math.abs(deckH(e, x, y) - myLevel()) < 40)) continue;
      if (q < d) {
        d = q;
        best = e;
      }
    }
  return best ? { e: best, d } : null;
}
/* the road here. from is a height: with it, freeways on another level are left out */
const roadAt = (x, y, pad = 0, from) => {
  const l = roadCells.get(Math.floor(y / RCELL) * 1000 + Math.floor(x / RCELL));
  if (l)
    for (const e of l) {
      const a = N[e.a],
        b = N[e.b];
      if (dSeg(x, y, a.x, a.y, b.x, b.y) >= e.hw + pad) continue;
      if (e.dk && from !== undefined && Math.abs(deckH(e, x, y) - from) > 40) continue;
      return e;
    }
  return null;
};

/* the bridge or pier you can stand on here: same outline as the deck that gets drawn (streets.js), ends included */
function deckAt(x, y, pad = 0) {
  const l = roadCells.get(Math.floor(y / RCELL) * 1000 + Math.floor(x / RCELL));
  if (l)
    for (const e of l) {
      if (e.dk) continue;
      const a = N[e.a],
        b = N[e.b],
        hw = e.hw + (e.t === 'pier' ? 0 : e.side || 4) + pad,
        u = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / (e.len * e.len);
      if (dSeg(x, y, a.x, a.y, b.x, b.y) > hw) continue;
      if ((u < 0 && a.e.length < 2) || (u > 1 && b.e.length < 2)) continue; // past a dead end
      return e;
    }
  return null;
}

/* ---------- path fields (Dijkstra over road graph) ---------- */
function pathField(tx, ty) {
  const D = new Float64Array(N.length).fill(1e12),
    done = new Uint8Array(N.length),
    s = nearestNode(tx, ty, true);
  D[s.id] = 0;
  const open = [s.id];
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (D[open[i]] < D[open[bi]]) bi = i;
    const k = open.splice(bi, 1)[0];
    if (done[k]) continue;
    done[k] = 1;
    for (const q of N[k].e) {
      const e = E[q];
      if (!e.drive) continue;
      if (e.one && e.b !== k) continue; // one-way: you can only arrive at k from e.a
      const o = e.a === k ? e.b : e.a,
        nd = D[k] + (e.dk ? e.len * 0.6 : e.len); // the freeway is faster
      if (nd < D[o]) {
        D[o] = nd;
        open.push(o);
      }
    }
  }
  return D;
}
function routeFrom(field, x, y) {
  const out = [];
  let n = nearestNode(x, y, true),
    g = 0;
  while (n && g++ < 400) {
    out.push(n);
    let b = null,
      bd = 1e12;
    for (const q of n.e) {
      const e = E[q];
      if (!e.drive || (e.one && e.a !== n.id)) continue;
      const o = N[e.a === n.id ? e.b : e.a],
        d = field[o.id] + (e.dk ? e.len * 0.6 : e.len);
      if (field[o.id] < field[n.id] && d < bd) {
        b = o;
        bd = d;
      }
    }
    n = b;
  }
  return out;
}

/* ---------- buildings + landmarks ---------- */
const bcells = new Map(),
  BC = 400;
const WALLS = [
  '#f2a65a',
  '#e4572e',
  '#f7c948',
  '#5bc0be',
  '#e86a92',
  '#8ac6d0',
  '#f4e3b2',
  '#b5e48c',
  '#c77dff',
  '#ff8fa3',
  '#e9c46a',
  '#7fb7be',
  '#fff1d0',
  '#d97757',
];
const SHOPS = [
  'TACOS EL ARREPENTIDO',
  'CANTINA LA PENÚLTIMA',
  'ABARROTES LUPITA',
  'ELOTES DON MEMO',
  'MARISCOS EL PRIMO LEJANO',
  'LLANTAS RAMÍREZ',
  'CAFÉ SIN PRISA',
  'DULCERÍA LA MUELA',
  'FARMACIA SIMPÁTICA',
  'ZAPATERÍA LA CHANCLA',
  'PANADERÍA EL BIGOTE',
  'LAVANDERÍA ESPUMA',
  'TELAS DOÑA CUCA',
  'NEVERÍA POLO NORTE',
  'PELUQUERÍA EL TRUENO',
  'TORTAS LA GORDA FELIZ',
  'VIDEOCLUB 1994',
  'NOTARÍA (QUIZÁS)',
];
function addB(b) {
  b.id = BLD.length;
  b.seed = b.seed || Math.floor(h2(b.x, b.y, 3) * 1e6);
  BLD.push(b);
  for (let y = Math.floor((b.y - b.h) / BC); y <= Math.floor((b.y + b.d) / BC); y++)
    for (let x = Math.floor(b.x / BC); x <= Math.floor((b.x + b.w) / BC); x++) {
      const k = y * 1000 + x;
      let l = bcells.get(k);
      if (!l) bcells.set(k, (l = []));
      l.push(b);
    }
  return b;
}
const bNear = (x, y) => bcells.get(Math.floor(y / BC) * 1000 + Math.floor(x / BC)) || [];
function solidAt(x, y, p = 0) {
  for (const b of bNear(x, y))
    if (!b.flat && x > b.x - p && x < b.x + b.w + p && y > b.y - p && y < b.y + b.d + p) return b;
  return null;
}
function losClear(x, y, x2, y2) {
  const d = dist(x, y, x2, y2),
    n = Math.ceil(d / 28);
  for (let i = 1; i < n; i++) if (solidAt(lerp(x, x2, i / n), lerp(y, y2, i / n))) return false;
  return true;
}
function place(key, name, x, y, o = {}) {
  PLACES[key] = Object.assign({ key, name, x, y }, o);
}
function landmark(key, name, kind, x, y, w, d, h, o = {}) {
  addB(Object.assign({ x, y, w, d, h, kind, name, lm: true }, o.b || {}));
  place(key, name, o.mx || x + w / 2, o.my || y + d + 46, o);
}
const dcells = new Map();
function addD(t, x, y, s = 1, r = 0) {
  const d = { t, x, y, s, r, v: Math.floor(h2(x, y, 9) * 4), ph: h2(x, y, 8) * TAU };
  DECOR.push(d);
  const k = Math.floor(y / BC) * 1000 + Math.floor(x / BC);
  let l = dcells.get(k);
  if (!l) dcells.set(k, (l = []));
  l.push(d);
  return d;
}
const LMBLOCK = {
  // city landmarks: block i,j -> key,name,kind,height
  '1_5': ['abuela', "Abuela Lupe's House", 'abuela', 62],
  '5_5': ['arena', 'Arena Nueva León', 'arena', 150],
  '4_2': ['cathedral', 'Catedral de San Cristóbal', 'cathedral', 190],
  '1_2': ['mercado', 'Mercado Central', 'market', 60],
  '6_1': ['eats', 'Ándale Eats HQ', 'tower', 230],
  '6_2': ['bank', 'Banco del Sol', 'tower', 270],
  '0_1': ['gym', "Don Beto's Gym", 'gym', 90],
  '2_0': ['police', 'Comandancia Federal', 'police', 120],
  '6_4': ['tv', 'TeleBigote Studios', 'tv', 120],
  '3_6': ['reserve', 'Reserva Nacional del Aguacate', 'reserve', 130],
  '5_0': ['hotel', 'Hotel Imperial', 'tower', 240],
  '4_7': ['metro', 'Metro Zócalo', 'metro', 50],
  '7_4': ['pollo', 'El Pollo Filósofo', 'pollo', 70],
  '0_7': ['garage', 'Taller El Mofle', 'garage', 64],
};
function buildCity() {
  const hwOf = (arr, i, vert) =>
    vert ? (i === 2 || i === 6 ? 88 + 28 : 62 + 26) : i === 2 || i === 6 ? 88 + 28 : 62 + 26;
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 8; i++) {
      const x0 = CX[i] + hwOf(0, i, 1) + 6,
        x1 = CX[i + 1] - hwOf(0, i + 1, 1) - 6,
        y0 = CY[j] + hwOf(0, j) + 6,
        y1 = CY[j + 1] - hwOf(0, j + 1) - 6,
        k = i + '_' + j,
        w = x1 - x0,
        d = y1 - y0;
      const lm = LMBLOCK[k];
      if (k === '3_3' || k === '3_4' || k === '6_6') {
        plaza(x0, y0, w, d, k);
        continue;
      }
      if (lm) {
        const [key, name, kind, h] = lm,
          bd = Math.min(d - 20, kind === 'tower' ? 170 : kind === 'arena' ? d - 40 : kind === 'market' ? d - 60 : 230),
          bw =
            kind === 'tower'
              ? w * 0.62
              : kind === 'abuela' || kind === 'metro' || kind === 'pollo' || kind === 'garage'
                ? w * 0.55
                : w - 30,
          bx = x0 + (w - bw) / 2,
          by = y1 - bd - 8;
        landmark(key, name, kind, bx, by, bw, bd, h, { my: y1 + 18, mx: bx + bw / 2 });
        if (d - bd > 150) lots(x0, y0, w, d - bd - 46, 1, k, true);
        if (kind !== 'arena' && kind !== 'market') {
          addD('palm', x0 + 16, y1 - 14);
          addD('palm', x1 - 16, y1 - 14);
        }
        continue;
      }
      lots(x0, y0, w, d, 2, k, false, i >= 4 && i <= 6 && j <= 3);
    }
  // Puerto Dorado
  const PL = {
    '1_1': ['villa', "José's Villa", 'villa', 64],
    '8_1': ['resort', 'Resort Todo Incluido', 'resort', 110],
    '4_1': ['beachclub', 'Puerto Dorado Beach Club', 'beachclub', 60],
    '6_0': ['timeshare', 'Paraíso Timeshares', 'tower', 120],
    '10_1': ['yachtclub', 'Club de Yates', 'yacht', 70],
    '12_1': ['spring', 'Hotel Spring Break', 'resort', 110],
  };
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 14; i++) {
      const x0 = PX[i] + 90,
        x1 = PX[i + 1] - 90,
        y0 = PY[j] + 90,
        y1 = PY[j + 1] - (j === 1 ? 122 : 90),
        w = x1 - x0,
        d = y1 - y0;
      if (fs(F.water, (x0 + x1) / 2, (y0 + y1) / 2) > -2.6 && i === 3) continue;
      const lm = PL[i + '_' + j];
      if (lm) {
        const [key, name, kind, h] = lm,
          bd = kind === 'villa' ? 130 : kind === 'tower' ? 150 : 170,
          bw = kind === 'tower' ? w * 0.5 : w * 0.78;
        landmark(key, name, kind, x0 + (w - bw) / 2, y1 - bd - (kind === 'villa' ? 120 : 4), bw, bd, h, {
          my: y1 + 24,
          mx: (x0 + x1) / 2,
        });
        if (kind === 'villa') {
          POOL.x = x0 + w / 2;
          POOL.y = y1 - 56;
          POOL.w = w * 0.62;
          POOL.h = 84;
        }
        for (let q = 0; q < 4; q++) addD('palm', x0 + (q * w) / 3, y0 + 16);
        continue;
      }
      if ((i + j) % 5 === 2) {
        plaza(x0, y0, w, d, 'pd' + i);
        continue;
      }
      lots(x0, y0, w, d, 2, 'p' + i + '_' + j, false, false, true);
    }
}
/* ---------- Vista City ---------- */
const LMV = {
  // block i,j -> key, name, kind, share of the block it fills
  '3_2': ['tacotower', 'Taco Tower', 'tacotower', 0.62, 0.62],
  '5_4': ['vistahall', 'Vista City Hall', 'cityhall', 0.8, 0.55],
  '1_1': ['stadium', 'Estadio Vista', 'stadium', 0.98, 0.98],
  '6_2': ['hat', 'The Hat', 'hat', 0.42, 0.42],
  '0_4': ['mall', 'Mega Mall Vista', 'mall', 0.94, 0.8],
  '6_7': ['vhotel', 'Hotel Ocean Vista', 'resort', 0.78, 0.46],
};
function buildVista() {
  const hw = (i, k) => (VAVE[k].includes(i) ? 88 + 28 : 62 + 26) + 6;
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 7; i++) {
      if (j === 6) continue; // the freeway runs here
      const x0 = VX[i] + hw(i, 'x'),
        x1 = VX[i + 1] - hw(i + 1, 'x'),
        y0 = VY[j] + hw(j, 'y'),
        y1 = VY[j + 1] - hw(j + 1, 'y'),
        w = x1 - x0,
        d = y1 - y0,
        k = i + '_' + j,
        lm = LMV[k];
      if (k === '2_4') continue;
      if (k === '2_3') {
        park(x0, y0, w, VY[5] - hw(5, 'y') - y0);
        continue;
      }
      if (lm) {
        const bw = w * lm[3],
          bd = d * lm[4];
        landmark(lm[0], lm[1], lm[2], x0 + (w - bw) / 2, y1 - bd - (lm[4] < 0.7 ? 40 : 4), bw, bd, 200, {
          my: y1 + 20,
          mx: (x0 + x1) / 2,
        });
        if (lm[4] < 0.7)
          for (const u of [0.06, 0.2, 0.8, 0.94]) for (const v of [0.1, 0.9]) addD('palm', x0 + w * u, y0 + d * v);
        continue;
      }
      const r = mulberry(i * 31 + j * 7 + 5),
        f = clamp(1.12 - Math.hypot((i - 3.6) / 3.1, (j - 2.2) / 2.9), 0, 1);
      if (f > 0.42) {
        // downtown: two or three towers on a block, tallest in the middle
        const n = f > 0.8 || r() < 0.5 ? 2 : 3,
          along = r() < 0.5;
        let u = 0;
        for (let q = 0; q < n; q++) {
          const s = q === n - 1 ? 1 - u : lerp(1 / n, 0.5 + r() * 0.16, 0.7) * (n === 3 ? 0.72 : 1),
            g = 9,
            B = along
              ? [x0 + w * u + g, y0 + g, w * s - g * 2, d - g * 2]
              : [x0 + g, y0 + d * u + g, w - g * 2, d * s - g * 2];
          u += s;
          tower(B[0], B[1], B[2], B[3], Math.round(8 + f * f * (16 + r() * 24)), r);
        }
      } else if (f > 0.16) {
        // around it: mid-rise blocks with the odd tower
        for (let q = 0; q < 4; q++) {
          const X = x0 + (q % 2) * (w / 2) + 5,
            Y = y0 + (q >> 1) * (d / 2) + 5;
          if (r() < 0.62) tower(X, Y, w / 2 - 10, d / 2 - 10, 5 + Math.floor(r() * 9), r);
          else lots(X, Y, w / 2 - 10, d / 2 - 10, 1, 'vm' + i + j + q, q < 2, true, true);
        }
      } else if (j < 7 && (i * 3 + j) % 11 === 4) plaza(x0, y0, w, d, 'v' + i);
      else lots(x0, y0, w, d, 2, 'vr' + i + '_' + j, false, false, true);
    }
  place('vbeach', 'Vista Beach', 20170, 10560);
  place('vpier', 'Vista Pier', nodeKey.vpier.x, nodeKey.vpier.y + 60);
  // the wheel stands on the sand beside the pier
  landmark('wheel', 'La Rueda de la Fortuna', 'wheel', 20060, 4040, 150, 60, 300, { mx: 19960, my: 4090 });
}
function tower(x, y, w, d, fl, r) {
  addB({ x, y, w, d, h: fl * 43, kind: 'sky', fl, st: Math.floor(r() * 7) });
}
const PARKS = [];
function park(x, y, w, d) {
  PARKS.push({ x, y, w, d, cx: x + w * 0.5, cy: y + d * 0.58, rx: w * 0.3, ry: d * 0.17 });
  place('vpark', 'Parque Vista', x + w / 2, y + d + 20);
  const p = PARKS[0];
  for (const [a, b] of [
    [1, 0.38],
    [0.86, 0.68],
    [0.5, 0.94],
  ])
    addB({ x: p.cx - p.rx * a, y: p.cy - p.ry * b, w: p.rx * a * 2, d: p.ry * b * 2, h: 5, kind: 'lake' });
  addD('kiosk', x + w / 2, y + d * 0.22, 1.1);
  for (let i = 0; i < 90; i++) {
    const X = x + 20 + h2(i, 1, 7) * (w - 40),
      Y = y + 20 + h2(i, 2, 7) * (d - 40),
      q = Math.hypot((X - p.cx) / (p.rx + 46), (Y - p.cy) / (p.ry + 46));
    if (q < 1 || dist(X, Y, x + w / 2, y + d * 0.22) < 105 || Math.abs(X - x - w / 2) < 26) continue;
    addD(i % 5 === 0 ? 'jaca' : i % 5 === 1 ? 'palm' : 'ficus', X, Y, 0.9 + h2(i, 3) * 0.5);
  }
  for (let i = 0; i < 14; i++) {
    const Y = y + 60 + i * ((d - 120) / 13);
    if (Math.abs(Y - p.cy) > p.ry + 20 && Math.abs(Y - y - d * 0.22) > 80) addD('bench', x + w / 2 + (i % 2 ? 34 : -34), Y);
  }
}
/* ---------- garages where cars get modified ----------
   x, y: in front of the door. a: heading to drive in. bay: where the car stands inside. */
const GARAGES = [];
function garage(name, cx, y, south) {
  // the door faces south (towards larger y) or north; the walls are solid, the middle is open
  const w = 190,
    d = 130,
    x = cx - w / 2,
    t = 8,
    s = south ? 1 : -1;
  addB({ x, y, w, d, h: 78, kind: 'modshop', name, flat: true, south });
  const wall = (X, Y, Wd, D) => addB({ x: X, y: Y, w: Wd, d: D, h: 78, kind: 'gwall' });
  wall(x, y, t, d);
  wall(x + w - t, y, t, d);
  wall(south ? x + 88 : x + w - 96, y, t, d); // between the bay and the office
  wall(x, south ? y : y + d - t, w, t);
  wall(south ? x + 92 : x, south ? y + d - t : y, w - 92, t);
  const bx = south ? x + 48 : x + w - 48,
    by = y + d / 2;
  GARAGES.push({
    name,
    x: bx,
    y: by + s * (d / 2 + 44),
    a: south ? -PI / 2 : PI / 2,
    bay: { x: bx, y: by, a: south ? -PI / 2 : PI / 2 },
  });
}
function buildGarages() {
  garage('Los Tacos Customs', 7770, 8206, false);
  garage('Los Tacos Customs', 7740, 9282, true);
  garage('Los Tacos Customs', 19860, 8206, false);
  garage('Los Tacos Customs', 20480, 9282, true);
  const q = nodeKey.w_east,
    [x, y] = clearLot(q.x - 95, q.y - 260, 190, 130);
  garage('Los Tacos Customs Rural', x + 95, y, true);
}
const POOL = { x: 0, y: 0, w: 0, h: 0 };
function lots(x0, y0, w, d, rows, k, short, down, pd) {
  let s = 0;
  for (const c of k) s = (s * 31 + c.charCodeAt(0)) | 0;
  const r = mulberry(s);
  const rd = rows === 2 ? (d - 36) / 2 : Math.min(d, 170);
  for (let q = 0; q < rows; q++) {
    let x = x0;
    const y = y0 + q * (rd + 36);
    while (x < x0 + w - 60) {
      let bw = Math.min(100 + r() * 90, x0 + w - x);
      if (x0 + w - x - bw < 70) bw = x0 + w - x;
      const south = q === rows - 1 && !short;
      const bd = rd - (south ? 0 : r() * 20),
        h = south ? (down ? 100 + r() * 70 : pd ? 54 + r() * 50 : 60 + r() * 70) : 42 + r() * 22;
      const cx = x + bw / 2;
      if (fs(F.water, cx, y + bd / 2) < -0.7 && !roadAt(cx, y + bd / 2, 30)) {
        addB({
          x: x + 3,
          y,
          w: bw - 6,
          d: bd,
          h,
          kind: 'house',
          col: WALLS[Math.floor(r() * WALLS.length)],
          shop: south && r() < 0.62 ? SHOPS[Math.floor(r() * SHOPS.length)] : null,
        });
      }
      x += bw + (r() < 0.22 ? 22 : 0);
    }
  }
}
function plaza(x, y, w, d, k) {
  const cx = x + w / 2,
    cy = y + d / 2;
  PLZ.push({ x, y, w, d });
  addD(k === '3_3' ? 'kiosk' : 'fountain', cx, cy, 1.2);
  for (let a = 0; a < 8; a++) {
    const q = (a / 8) * TAU + 0.4;
    addD(a % 2 ? 'jaca' : 'palm', cx + Math.cos(q) * w * 0.37, cy + Math.sin(q) * d * 0.37);
  }
  for (const s of [-1, 1]) {
    addD('bench', cx + s * 70, cy + 66);
    addD('cart', cx + s * 120, cy - 20);
  }
  if (k === '3_3') place('plaza', 'Plaza de las Palomas', cx, cy + 90);
  PAPEL.push([x + 20, y + 40, x + w - 20, y + 40], [x + 20, y + d - 30, x + w - 20, y + d - 30]);
}
const PLZ = [];
/* nearest spot to (x,y) where a w*d building touches no road, water or other building */
function lotFree(x, y, w, d) {
  for (const e of E) {
    const a = N[e.a],
      b = N[e.b],
      m = e.hw + 34;
    if (
      Math.max(a.x, b.x) < x - m ||
      Math.min(a.x, b.x) > x + w + m ||
      Math.max(a.y, b.y) < y - m ||
      Math.min(a.y, b.y) > y + d + m
    )
      continue;
    const n = Math.ceil(e.len / 16);
    for (let i = 0; i <= n; i++) {
      const px = lerp(a.x, b.x, i / n),
        py = lerp(a.y, b.y, i / n);
      if (px > x - m && px < x + w + m && py > y - m && py < y + d + m) return false;
    }
  }
  for (const b of BLD)
    if (x < b.x + b.w + 20 && x + w + 20 > b.x && y < b.y + b.d + 20 && y + d + 20 > b.y) return false;
  for (const u of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) if (fs(F.water, x + w * u, y + d * v) > -0.7) return false;
  return true;
}
function clearLot(x, y, w, d) {
  if (lotFree(x, y, w, d)) return [x, y];
  for (let r = 24; r < 900; r += 24)
    for (let k = 0; k < 32; k++) {
      const a = -PI / 2 + (((k % 2 ? -1 : 1) * Math.ceil(k / 2)) / 32) * TAU,
        X = x + Math.cos(a) * r,
        Y = y + Math.sin(a) * r;
      if (lotFree(X, Y, w, d)) return [X, Y];
    }
  return [x, y];
}
function buildRural() {
  const at = (k) => nodeKey[k];
  const L = (key, name, kind, n, w, d, h, o = {}) => {
    const q = at(n),
      [bx, by] = clearLot(q.x - w / 2 + (o.ox || 0), q.y - d - 96 + (o.oy || 0), w, d);
    landmark(key, name, kind, bx, by, w, d, h, Object.assign({ mx: q.x, my: q.y }, o));
  };
  L('hacienda', 'Hacienda Don Chente', 'hacienda', 'hacienda', 360, 200, 96);
  L('orchard', 'El Huerto Sagrado', 'shed', 'orchard', 120, 80, 46, { ox: -150 });
  L('distillery', 'Destilería La Penúltima', 'distillery', 'distillery', 300, 170, 110);
  L('trainyard', 'Estación Tierra Roja', 'station', 'trainyard', 260, 110, 64);
  L('bullring', 'Plaza de Toros Vieja', 'bullring', 'bullring', 380, 300, 90);
  L('airstrip', 'Pista El Zopilote', 'hangar', 'airstrip', 240, 150, 80);
  L('compound', "Cletus's Compound", 'compound', 'compound', 250, 130, 56);
  L('pyramid', 'Pirámide del Eco', 'pyramid', 'pyramid', 460, 360, 230, { oy: -10 });
  L('village', 'Pueblo Costa Verde', 'market', 'village', 220, 110, 50);
  L('yoga', 'Retiro Om Shanti Cancún', 'yoga', 'yoga', 220, 150, 70);
  L('dock', 'Puerto Costa Verde', 'warehouse', 'dock', 280, 130, 80);
  L('dam', 'Presa Sierra Madre', 'dam', 'dam', 220, 120, 90, { ox: 20 });
  L('base', 'Base Militar 7', 'base', 'base', 420, 190, 80);
  L('border', 'Cruce Fronterizo', 'border', 'border', 340, 80, 80);
  L('peak', 'Teleférico del Pico', 'cable', 'peak', 170, 110, 90);
  L('lighthouse', 'Faro del Gringo', 'lighthouse', 'lighthouse', 90, 80, 230);
  place('canyon', 'Cañón del Tren', at('canyon').x, at('canyon').y);
  place('agave', 'Campos de Agave', at('agave').x, at('agave').y);
  place('swamp', 'Manglar La Llorona', at('swamp').x, at('swamp').y);
  place('marina', 'Marina Dorada', at('marina').x, at('marina').y - 60);
  place('pierA', 'Muelle Viejo', at('pierA').x, at('pierA').y - 60);
  place('cargodock', 'Muelle de Carga', at('cargodock').x - 50, at('cargodock').y);
  place('malecon', 'El Malecón', PX[7], 10715);
  place('beach', 'Playa Dorada', 7600, 10900);
  place('strip2', 'Mirador Rojo', at('orchardtop').x, at('orchardtop').y);
  // open-water points
  place('bay', 'Bahía Dorada', 7600, 11900, { sea: 1 });
  place('reef', 'Arrecife del Sello', 3600, 12100, { sea: 1 });
  place('deep', 'Fosa Azul', 11300, 12200, { sea: 1 });
  place('cove', 'Caleta del Faro', 12500, 12180, { sea: 1 });
  place('grotto', 'Gruta Escondida', 15640, 9500, { sea: 1 });
  place('mang', 'Laguna de los Lagartos', 14200, 8000, { sea: 1 });
  place('costa', 'Costa Verde', 15650, 7300, { sea: 1 });
  place('rivermid', 'Río Bravo-ish', 4960, 6300, { sea: 1 });
  place('rivermouth', 'Boca del Río', 4920, 11500, { sea: 1 });
  // scattered houses near rural roads
  for (let i = 0; i < 150; i++) {
    const e = E[Math.floor(h2(i, 7, 1) * E.length)];
    if (e.dead || e.side || e.dk || e.t === 'pier') continue;
    const a = N[e.a],
      b = N[e.b],
      t = h2(i, 8, 1),
      s = h2(i, 9, 1) < 0.5 ? -1 : 1,
      L2 = e.len || 1,
      nx = -(b.y - a.y) / L2,
      ny = (b.x - a.x) / L2;
    const bw = 80 + h2(i, 3) * 60,
      bd = 60 + h2(i, 4) * 30,
      off = e.hw + 90 + h2(i, 5) * 60,
      cx = lerp(a.x, b.x, t) + nx * s * off,
      cy = lerp(a.y, b.y, t) + ny * s * off;
    let ok = true;
    for (let yy = -1; yy <= 1; yy++)
      for (let xx = -1; xx <= 1; xx++) {
        const px = cx + xx * bw * 0.6,
          py = cy + yy * (bd * 0.6 + 10);
        if (roadAt(px, py, 20) || fs(F.water, px, py) > -0.4 || solidAt(px, py, 30)) ok = false;
      }
    for (const k in PLACES) if (dist(cx, cy, PLACES[k].x, PLACES[k].y) < 170) ok = false;
    if (ok)
      addB({
        x: cx - bw / 2,
        y: cy - bd / 2,
        w: bw,
        d: bd,
        h: 38 + h2(i, 6) * 16,
        kind: 'house',
        col: WALLS[Math.floor(h2(i, 2) * WALLS.length)],
        rural: true,
      });
  }
}
/* shops: taquerías, cantinas, armories */
const SHOPLIST = [];
function buildShops() {
  const T = [
    ['taco', 'c1_4'],
    ['taco', 'c5_2'],
    ['taco', 'c7_7'],
    ['taco', 'p5_1'],
    ['taco', 'p11_1'],
    ['taco', 'village', 150],
    ['taco', 'trainyard', 150],
    ['taco', 'base', 240],
    ['cantina', 'c3_1'],
    ['cantina', 'c5_7'],
    ['cantina', 'p7_1'],
    ['cantina', 'p2_1'],
    ['cantina', 'w_east', 0],
    ['cantina', 'dock', -170],
    ['cantina', 'border', -230],
    ['taco', 'v1_5'],
    ['taco', 'v3_4'],
    ['taco', 'v5_7'],
    ['cantina', 'v2_2'],
    ['cantina', 'v6_5'],
    ['cantina', 'v3_8'],
  ];
  // gun stores are buildings: the corner building of a block, or one of their own in the country
  const guns = (x, y) => SHOPLIST.push({ t: 'ferre', x, y, name: 'Ammu-Nacho' });
  for (const k of ['c4_6', 'c1_1', 'p9_1', 'v1_3', 'v5_6', 'v4_8']) {
    const q = nodeKey[k];
    let b = null,
      d = 1e9;
    for (const o of BLD)
      if ((o.kind === 'house' || o.kind === 'sky') && o.x > q.x && o.x < q.x + 560 && o.y < q.y && o.y + o.d > q.y - 170) {
        const s = dist(o.x, o.y + o.d, q.x, q.y);
        if (s < d) ((d = s), (b = o));
      }
    if (!b) continue;
    b.kind = 'gunstore';
    b.h = 60;
    guns(b.x + b.w / 2, b.y + b.d + 6);
  }
  for (const [k, ox] of [
    ['distillery', 260],
    ['compound', -260],
  ]) {
    const q = nodeKey[k],
      [x, y] = clearLot(q.x + ox - 70, q.y - 190, 140, 90);
    addB({ x, y, w: 140, d: 90, h: 60, kind: 'gunstore', rural: true });
    guns(x + 70, y + 96);
  }
  let i = 0;
  for (const [t, n, ox] of T) {
    const q = nodeKey[n],
      city = ox === undefined;
    const x = q.x + (city ? 112 : ox),
      y = q.y + (city ? -88 : -74);
    const nm = {
      taco: ['Taquería El Milagro', 'Taquería Dos Salsas', 'Taquería La Tía Brava'],
      cantina: ['Cantina La Penúltima', 'Cantina El Grito', 'Cantina Media Luna'],
    }[t];
    SHOPLIST.push({ t, x, y, name: nm[i++ % nm.length] });
    addD('stall_' + t, x, y - 16);
  }
}

/* ---------- train ---------- */
const TRACK = (() => {
  const p = [
      [3600, 4990],
      [2500, 5150],
      [1700, 5500],
      [700, 6100],
      [500, 7100],
      [900, 8100],
      [1500, 8700],
      [2700, 8350],
      [3300, 7700],
      [4100, 7000],
      [4400, 6100],
      [4450, 5300],
    ],
    o = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length],
      b = p[i],
      c = p[(i + 1) % p.length],
      d = p[(i + 2) % p.length];
    for (let s = 0; s < 14; s++) {
      const u = s / 14,
        u2 = u * u,
        u3 = u2 * u;
      o.push([
        0.5 *
          (2 * b[0] +
            (c[0] - a[0]) * u +
            (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * u2 +
            (3 * b[0] - a[0] - 3 * c[0] + d[0]) * u3),
        0.5 *
          (2 * b[1] +
            (c[1] - a[1]) * u +
            (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * u2 +
            (3 * b[1] - a[1] - 3 * c[1] + d[1]) * u3),
      ]);
    }
  }
  let l = 0;
  o.forEach((q, i) => {
    q.s = l;
    const n = o[(i + 1) % o.length];
    q.l = dist(q[0], q[1], n[0], n[1]);
    l += q.l;
  });
  o.len = l;
  return o;
})();
function trackAt(s) {
  s = ((s % TRACK.len) + TRACK.len) % TRACK.len;
  let lo = 0,
    hi = TRACK.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (TRACK[m].s <= s) lo = m;
    else hi = m - 1;
  }
  const a = TRACK[lo],
    b = TRACK[(lo + 1) % TRACK.length],
    u = (s - a.s) / a.l;
  return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
const dTrack = (x, y) => {
  let d = 1e9;
  for (let i = 0; i < TRACK.length; i++) {
    const a = TRACK[i],
      b = TRACK[(i + 1) % TRACK.length];
    d = Math.min(d, dSeg(x, y, a[0], a[1], b[0], b[1]));
  }
  return d;
};

function buildDecor() {
  // street lamps + papel picado over city streets
  for (const e of E) {
    if (e.dead || !e.side) continue;
    const a = N[e.a],
      b = N[e.b],
      nx = -(b.y - a.y) / e.len,
      ny = (b.x - a.x) / e.len,
      o = e.hw + 6;
    const horiz = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
    for (const t of [0.28, 0.72]) {
      const s = t < 0.5 ? 1 : -1,
        x = lerp(a.x, b.x, t) + nx * o * s,
        y = lerp(a.y, b.y, t) + ny * o * s;
      if (rawWater(x, y) || roadAt(x, y, -4)) continue; // not in the middle of a street that crosses here
      addD('lamp', x, y);
      LAMPS.push({ x, y });
    }
    if (!horiz && h2(e.id, 4) < 0.42)
      for (const t of [0.4, 0.6]) PAPEL.push([a.x - e.hw - 10, lerp(a.y, b.y, t), a.x + e.hw + 10, lerp(a.y, b.y, t)]);
    if (horiz && h2(e.id, 5) < 0.5)
      for (const t of [0.4, 0.5, 0.6]) {
        const x = lerp(a.x, b.x, t),
          y = a.y + e.hw + 7;
        if (!rawWater(x, y)) addD(h2(x | 0, y | 0) < 0.4 ? 'planter' : h2(x | 0, 3) < 0.5 ? 'jaca' : 'ficus', x, y);
      }
  }
  for (const e of E) {
    if (e.dead || e.side || e.t !== 'hwy' || h2(e.id, 6) > 0.4) continue;
    const a = N[e.a],
      b = N[e.b],
      nx = -(b.y - a.y) / e.len,
      ny = (b.x - a.x) / e.len,
      x = a.x + nx * (e.hw + 16),
      y = a.y + ny * (e.hw + 16);
    if (!solidAt(x, y, 10) && !rawWater(x, y) && !roadAt(x, y, 6)) {
      addD('lamp', x, y);
      LAMPS.push({ x, y });
    }
  }
  // beach
  for (let x = 2500; x < 12000; x += 74) {
    const y = 10770 + h2(x, 1) * 330;
    if (fs(F.water, x, y) < -0.7 && !roadAt(x, y, 40))
      addD(h2(x, 2) < 0.4 ? 'umbrella' : h2(x, 2) < 0.75 ? 'palm' : 'towel', x, y);
  }
  for (let x = 2600; x < 11900; x += 170) if (!roadAt(x, 10716, 4) && !rawWater(x, 10716)) addD('palm', x, 10716);
  // wilderness
  const free = (x, y, p) => !roadAt(x, y, p) && !solidAt(x, y, 24) && fs(F.water, x, y) < -0.45;
  const sandy = (x, y) => fs(F.sand, x, y) > -1.5 || fs(F.water, x, y) > -2.2; // nothing leafy grows on the beach
  const nearP = (x, y, r) => {
    for (const k in PLACES) {
      const q = PLACES[k];
      if (Math.abs(q.x - x) < r && Math.abs(q.y - y) < r) return true;
    }
    return false;
  };
  for (let gy = 0; gy < H / 90; gy++)
    for (let gx = 0; gx < W / 90; gx++) {
      const r = h2(gx, gy, 31),
        x = (gx + h2(gx, gy, 32)) * 90,
        y = (gy + h2(gx, gy, 33)) * 90;
      if (x < 60 || x > W - 60 || y < 60 || y > H - 60) continue;
      if (fs(F.city, x, y) > -0.3) continue;
      const wv = fs(F.water, x, y);
      if (wv > -0.45) {
        if (wv < 0.5 && fs(F.jungle, x, y) > 0 && r < 0.4 && !roadAt(x, y, 24) && y > 6900 && x < 15000)
          addD('mangrove', x, y, 0.8 + r);
        continue;
      }
      if (!free(x, y, 26) || nearP(x, y, 130) || (x < 4800 && y > 4800 && y < 8900 && dTrack(x, y) < 46)) continue;
      const g = fbm(x / 500, y / 500, 41);
      if (fs(F.snow, x, y) > 0) {
        if (r < 0.42) addD('snowpine', x, y, 0.8 + r);
        else if (r < 0.5) addD('rock', x, y, 1 + r);
      } else if (fs(F.rock, x, y) > 0) {
        if (r < 0.2 + g * 0.4) addD('pine', x, y, 0.8 + r * 0.6);
        else if (r < 0.72 && r > 0.6) addD('rock', x, y, 0.8 + r);
      } else if (fs(F.jungle, x, y) > 0) {
        if (r < 0.32 + g * 0.35) addD(r < 0.16 ? 'palm' : 'jungle', x, y, 0.85 + r * 0.5);
        else if (r < 0.8 && r > 0.6) addD('fern', x, y);
      } else if (fs(F.red, x, y) > 0) {
        const orch = x > 2050 && x < 3300 && y > 3250 && y < 4200,
          ag = (y > 6700 && x < 3300) || (x > 3400 && y > 5700 && y < 6300);
        if (orch) {
          if (r < 0.8) addD('avo', Math.round(x / 110) * 110, Math.round(y / 100) * 100);
        } else if (ag) {
          if (r < 0.9) addD('agave', Math.round(x / 64) * 64, Math.round(y / 56) * 56);
        } else if (r < 0.13) addD('cactus', x, y, 0.8 + r * 3);
        else if (r < 0.2) addD('rock', x, y, 0.8);
        else if (r < 0.27 && !sandy(x, y)) addD('bush', x, y);
      } else if (r < 0.12) addD('palm', x, y);
      else if (r < 0.3 && !sandy(x, y)) addD('bush', x, y);
    }
  // Don Chente's hedge maze
  const m = PLACES.hacienda;
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++)
      if (
        (i * 3 + j * 5) % 4 !== 0 &&
        ![
          [0, 0],
          [84, 0],
          [0, 66],
          [84, 66],
          [42, 33],
        ].some(([a, b]) => roadAt(m.x - 330 + i * 96 + a, m.y + 110 + j * 78 + b, 16))
      )
        addB({
          x: m.x - 330 + i * 96,
          y: m.y + 110 + j * 78,
          w: i % 2 ? 84 : 20,
          d: i % 2 ? 20 : 66,
          h: 34,
          kind: 'hedge',
        });
}
function buildWorld() {
  buildFields();
  buildRoads();
  indexRoads();
  buildCity();
  buildVista();
  buildGarages();
  buildRural();
  buildShops();
  buildDecor();
  buildLots();
  for (const n of N) if (n.drv && n.e.length > 1) SPAWNN.push(n);
}
const SPAWNN = [];
