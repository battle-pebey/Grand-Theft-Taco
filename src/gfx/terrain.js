'use strict';
/* ---------- terrain heights ---------- */
const BLOCKS = [],
  RAMPS = [];
let PYR = null;
function chamfer(D) {
  const S = GW + 1,
    R = GH + 1;
  for (let y = 0; y < R; y++)
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      let v = D[i];
      if (x) v = Math.min(v, D[i - 1] + 40);
      if (y) {
        v = Math.min(v, D[i - S] + 40);
        if (x) v = Math.min(v, D[i - S - 1] + 56);
        if (x < S - 1) v = Math.min(v, D[i - S + 1] + 56);
      }
      D[i] = v;
    }
  for (let y = R - 1; y >= 0; y--)
    for (let x = S - 1; x >= 0; x--) {
      const i = y * S + x;
      let v = D[i];
      if (x < S - 1) v = Math.min(v, D[i + 1] + 40);
      if (y < R - 1) {
        v = Math.min(v, D[i + S] + 40);
        if (x) v = Math.min(v, D[i + S - 1] + 56);
        if (x < S - 1) v = Math.min(v, D[i + S + 1] + 56);
      }
      D[i] = v;
    }
}
function buildHeights() {
  const n = (GW + 1) * (GH + 1),
    h = (F.h = new Float32Array(n)),
    lf = (F.lift = new Float32Array(n)),
    dR = new Float32Array(n).fill(1e6),
    dW = new Float32Array(n).fill(1e6);
  for (const e of E) {
    if (e.dead) continue;
    const a = N[e.a],
      b = N[e.b],
      k = Math.ceil(e.len / 20);
    for (let i = 0; i <= k; i++) {
      const x = lerp(a.x, b.x, i / k),
        y = lerp(a.y, b.y, i / k),
        q = Math.round(y / CELL) * (GW + 1) + Math.round(x / CELL);
      dR[q] = 0;
      if (e.t !== 'pier' && !e.dk && fs(F.water, x, y) > -0.25) dW[q] = 0;
    }
  }
  chamfer(dR);
  chamfer(dW);
  F.dR = dR;
  let i = 0;
  for (let gy = 0; gy <= GH; gy++)
    for (let gx = 0; gx <= GW; gx++, i++) {
      const x = gx * CELL,
        y = gy * CELL,
        w = F.water[i],
        r1 = fbm(x / 900, y / 900, 61),
        r2 = fbm(x / 420, y / 420, 71);
      const cf = 1 - smooth(-7, -1, F.city[i]),
        far = smooth(110, 620, dR[i]);
      let v = 16 * r1;
      v += smooth(0, 7, F.red[i]) * (150 * r1 * r1 + 60 * far * r2);
      v += smooth(0, 6, F.jungle[i]) * (70 * r1 + 90 * far * r2 * r2);
      const up = smooth(2650, 700, y);
      v += up * 240 * smooth(0.2, 0.8, r1 + 0.1);
      const rg = 1 - Math.abs(vn(x / 620, y / 620, 88) * 2 - 1);
      v += far * smooth(2500, 1100, y) * (rg * rg * 980 + r2 * 260);
      v *= cf * smooth(0.2, 4.5, -w);
      const L = (lf[i] = 24 * smooth(500, 110, dW[i]));
      const land = Math.max(1.5 + v, L);
      h[i] = w > 0 ? -4 - Math.min(70, w * 24) : lerp(-4, land, smooth(0, 0.75, -w));
    }
  // flatten pads under rural buildings and places
  const pad = (x0, y0, x1, y1, m) => {
    const cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      H0 = Math.max(1.5, fs(h, cx, y1 + 30));
    for (let gy = Math.floor((y0 - m) / CELL); gy <= Math.ceil((y1 + m) / CELL); gy++)
      for (let gx = Math.floor((x0 - m) / CELL); gx <= Math.ceil((x1 + m) / CELL); gx++) {
        if (gx < 0 || gy < 0 || gx > GW || gy > GH) continue;
        const x = gx * CELL,
          y = gy * CELL,
          d = Math.max(x0 - x, x - x1, y0 - y, y - y1, 0),
          k = gy * (GW + 1) + gx;
        if (F.water[k] > -0.3) continue;
        h[k] = lerp(H0, h[k], smooth(20, m, d));
      }
  };
  for (const b of BLD)
    if (fs(F.city, b.x + b.w / 2, b.y + b.d / 2) < 0 && b.kind !== 'hedge')
      pad(b.x - 20, b.y - 20, b.x + b.w + 20, b.y + b.d + 20, 170);
  const as = PLACES.airstrip;
  pad(as.x - 330, as.y + 60, as.x + 570, as.y + 180, 220);
  // city slabs (raised pavements)
  const hw = (i, pd) => (pd ? 58 : i === 2 || i === 6 ? 88 : 62);
  for (let j = 0; j < 8; j++)
    for (let i2 = 0; i2 < 8; i2++)
      BLOCKS.push({ x0: CX[i2] + hw(i2), x1: CX[i2 + 1] - hw(i2 + 1), y0: CY[j] + hw(j), y1: CY[j + 1] - hw(j + 1) });
  for (let j = 0; j < 2; j++)
    for (let i2 = 0; i2 < 14; i2++)
      BLOCKS.push({ x0: PX[i2] + 58, x1: PX[i2 + 1] - 58, y0: PY[j] + 58, y1: PY[j + 1] - (j ? 88 : 58) });
  const vw = (i, k) => (VAVE[k].includes(i) ? 88 : 62);
  for (let j = 0; j < 8; j++)
    for (let i2 = 0; i2 < 7; i2++)
      if (j !== 6 && !(i2 === 2 && j === 4))
        BLOCKS.push({
          x0: VX[i2] + vw(i2, 'x'),
          x1: VX[i2 + 1] - vw(i2 + 1, 'x'),
          y0: VY[j] + vw(j, 'y'),
          y1: VY[i2 === 2 && j === 3 ? 5 : j + 1] - vw(j + 1, 'y'), // the park is two blocks in one
          v: 1,
        });
  for (const b of BLOCKS) {
    b.wet = 0;
    for (let k = 0; k < 25; k++)
      if (fs(F.water, lerp(b.x0, b.x1, (k % 5) / 4), lerp(b.y0, b.y1, ((k / 5) | 0) / 4)) > -0.8) b.wet = 1;
  }
  const bi = new Map();
  for (const b of BLOCKS)
    if (!b.wet)
      for (let y = Math.floor(b.y0 / 200); y <= Math.floor(b.y1 / 200); y++)
        for (let x = Math.floor(b.x0 / 200); x <= Math.floor(b.x1 / 200); x++) {
          const k = y * 1000 + x;
          if (!bi.has(k)) bi.set(k, []);
          bi.get(k).push(b);
        }
  F.bi = bi;
  buildDecks(h);
  // stunt ramps
  const rp = (x, y, a, hh = 26) => {
    if (!solidAt(x, y, 50) && !rawWater(x, y))
      RAMPS.push({ x, y, a, w: 58, l: 92, h: hh, c: Math.cos(a), s: Math.sin(a) });
  };
  for (const [x, a] of [
    [3300, 0],
    [5600, 0],
    [6900, PI],
    [8600, 0],
    [10700, PI],
  ])
    rp(x, 10830, a, 30);
  for (const k of ['canyon', 'agave', 'orchard', 'distillery', 'pyramid', 'base', 'border', 'airstrip', 'dam'])
    for (const q of nodeKey[PLACES[k] ? k : 'canyon'].e.slice(0, 1)) {
      const e = E[q],
        a = N[e.a],
        b = N[e.b],
        an = Math.atan2(b.y - a.y, b.x - a.x);
      rp(lerp(a.x, b.x, 0.5) - Math.sin(an) * (e.hw + 62), lerp(a.y, b.y, 0.5) + Math.cos(an) * (e.hw + 62), an);
    }
  PYR = BLD.find((b) => b.kind === 'pyramid');
  PYR.flat = true;
  PYR.n = 9;
  PYR.st = 22;
  PYR.in = 14;
  PYR.gy = fs(h, PYR.x + PYR.w / 2, PYR.y + PYR.d / 2);
}
/* height of the ground here. Where a freeway passes over, from (a height) says which level you mean;
   left out, it is the level the player is on. */
function groundH(x, y, from) {
  const up = deckTop(x, y, from);
  if (up !== undefined) return up;
  let h = fs(F.h, x, y);
  const w = fs(F.water, x, y);
  if (w > -1.2) {
    const e = deckAt(x, y);
    if (e) h = Math.max(h, e.t === 'pier' ? 7 : fs(F.lift, x, y));
  }
  const l = F.bi.get(Math.floor(y / 200) * 1000 + Math.floor(x / 200));
  if (l)
    for (const b of l)
      if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) {
        h += 2.2;
        break;
      }
  for (const r of RAMPS) {
    const dx = x - r.x,
      dy = y - r.y;
    if (dx * dx + dy * dy > 9000) continue;
    const u = dx * r.c + dy * r.s + r.l / 2,
      v = -dx * r.s + dy * r.c;
    if (u > 0 && u < r.l && Math.abs(v) < r.w / 2) h += (u / r.l) * r.h;
  }
  if (PYR && x > PYR.x && x < PYR.x + PYR.w && y > PYR.y && y < PYR.y + PYR.d + 14) {
    const q = PYR,
      m = Math.min(x - q.x, q.x + q.w - x, y - q.y, q.y + q.d - y),
      H = q.n * q.st;
    let t = m < 0 ? 0 : Math.min(H, (Math.floor(m / q.in) + 1) * q.st);
    if (Math.abs(x - q.x - q.w / 2) < 37) t = clamp(((q.y + q.d + 14 - y) / 14) * q.st, 0, H);
    h = Math.max(h, q.gy + t);
  }
  return h;
}
