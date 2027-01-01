'use strict';
/* =====================================================================
   FREEWAY: one-way carriageways and slip roads with heights of their own,
   so they can pass over streets, the river and the sea. Also traffic lights.

   A freeway edge has e.dk (it is a deck), e.one (drive from e.a to e.b only)
   and, once the land is shaped, e.za and e.zb, the heights of its ends.
   Everything that asks "how high is the ground here" goes through deckTop.
   ===================================================================== */
const HWY = []; // chains of nodes: { t, hw, n: [nodes], L: [clearance above the land], main, from, to }
const PILLARS = [],
  pcells = new Map();
const OVER = 92, // road height where the freeway crosses a street
  STEP = 17, // the highest step you can take without noticing it
  WALLED = 62; // lower than this the deck stands on solid walls, higher it stands on pillars
const myLevel = () => {
  const h = P.veh ? P.veh.gy : P.gy === undefined ? undefined : P.gy + (P.jz || 0);
  return Number.isFinite(h) ? h : undefined;
};

/* ---------- laying the route ---------- */
function curvePts(pts, step = 210) {
  // a smooth curve through [x, y, ...values], safe for uneven spacing; values are blended in a straight line
  const o = [pts[0].slice()];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[i],
      c = pts[i + 1],
      d = pts[Math.min(pts.length - 1, i + 2)],
      l = dist(b[0], b[1], c[0], c[1]),
      la = dist(a[0], a[1], b[0], b[1]),
      ld = dist(c[0], c[1], d[0], d[1]),
      k = Math.max(1, Math.round(l / step));
    for (let s = 1; s <= k; s++) {
      const u = s / k,
        u2 = u * u,
        u3 = u2 * u,
        q = (j) =>
          b[j] * (2 * u3 - 3 * u2 + 1) +
          ((c[j] - a[j]) * l * (u3 - 2 * u2 + u)) / (la + l || 1) +
          c[j] * (3 * u2 - 2 * u3) +
          ((d[j] - b[j]) * l * (u3 - u2)) / (l + ld || 1);
      o.push([q(0), q(1), ...b.slice(2).map((v, j) => lerp(v, c[j + 2], u))]);
    }
  }
  return o;
}
function chain(t, nodes, L, o = {}) {
  const c = Object.assign({ t, hw: RT[t].hw, n: nodes, L, e: [] }, o);
  for (let i = 1; i < nodes.length; i++) {
    edge(nodes[i - 1], nodes[i], t);
    const e = E[E.length - 1];
    e.hw = c.hw;
    e.dk = 1;
    e.one = 1;
    e.ch = c;
    e.ux = (nodes[i].x - nodes[i - 1].x) / e.len;
    e.uy = (nodes[i].y - nodes[i - 1].y) / e.len;
    c.e.push(e);
  }
  HWY.push(c);
  return c;
}
const deckNode = (x, y) => {
  const n = node(x, y);
  n.dk = 1;
  return n;
};
/* two carriageways either side of a centre line. pts: [x, y, clearance with the line, clearance against it] */
function carriageways(pts, start, end, off = 115) {
  const c = curvePts(pts),
    side = (s) =>
      c.map((p, i) => {
        const a = c[Math.max(0, i - 1)],
          b = c[Math.min(c.length - 1, i + 1)],
          l = dist(a[0], a[1], b[0], b[1]);
        return [deckNode(p[0] - ((b[1] - a[1]) / l) * off * s, p[1] + ((b[0] - a[0]) / l) * off * s), p[s > 0 ? 2 : 3]];
      });
  const go = (l, a, b) => {
    const n = l.map((q) => q[0]),
      L = l.map((q) => q[1]);
    if (a) (n.unshift(a), L.unshift(0));
    if (b) (n.push(b), L.push(0));
    return chain('fwy', n, L, { main: 1, ga: a, gb: b });
  };
  return [go(side(1), start, end), go(side(-1).reverse(), end, start)];
}
const chainNode = (c, x, y) =>
  c.n.reduce((b, n) => (n.dk && dist(n.x, n.y, x, y) < dist(b.x, b.y, x, y) ? n : b), c.n[1]);
function slip(from, a, pts, b, to, hw = 46) {
  const c = curvePts([[a.x, a.y], ...pts, [b.x, b.y]], 120),
    n = c.slice(1, -1).map((p) => deckNode(p[0], p[1]));
  return chain('ramp', [a, ...n, b], null, { from, to, hw });
}
/* four slip roads joining a freeway to the street it crosses. X: the street's nodes on each carriageway's side */
function diamond(cs, X, back = 1180, ahead = 1180) {
  cs.forEach((c, k) => {
    const x = X[k],
      n0 = chainNode(c, x.x, x.y),
      i = c.n.indexOf(n0),
      n1 = c.n[i + 1],
      l = dist(n0.x, n0.y, n1.x, n1.y),
      ux = (n1.x - n0.x) / l,
      uy = (n1.y - n0.y) / l,
      // x measured from the carriageway: along it and to its right
      lat = (x.x - n0.x) * -uy + (x.y - n0.y) * ux,
      cx = x.x + uy * lat,
      cy = x.y - ux * lat,
      at = (u, s) => [cx + ux * u - uy * s, cy + uy * u + ux * s],
      B = k ? ahead : back,
      A = k ? back : ahead,
      off = chainNode(c, ...at(-B, 0)),
      on = chainNode(c, ...at(A, 0)),
      bo = (off.x - cx) * ux + (off.y - cy) * uy,
      ao = (on.x - cx) * ux + (on.y - cy) * uy;
    slip(c, off, [at(bo + 150, 58), at(bo + 300, 150), at(bo + 440, 164), at(-250, lat - 18)], x, null);
    slip(null, x, [at(250, lat - 18), at(ao - 440, 164), at(ao - 300, 150), at(ao - 150, 58)], on, c);
  });
}
function buildHighway() {
  const k = nodeKey,
    A = carriageways(
      [
        [2720, 8975, 0, 0],
        [3180, 8890, 50, 50],
        [3640, 8830, OVER, OVER],
        [4400, 8800, OVER, OVER],
        [6000, 8800, OVER, OVER],
        [9900, 8800, OVER, OVER],
        [10680, 8800, OVER, 0],
        [11080, 8800, OVER, 0],
        [11950, 8810, OVER, OVER],
        [12450, 8960, OVER, OVER],
        [13300, 9290, 10, 10],
        [14000, 9370, 0, 0],
        [14500, 9330, 14, 14],
        [15500, 9170, 140, 140],
        [16500, 8930, 140, 140],
        [17200, 8805, OVER, OVER],
        [17700, 8800, OVER, OVER],
        [22200, 8800, OVER, OVER],
        [22600, 8800, 36, 36],
      ],
      k.aEnd,
      k.vEnd,
    ),
    B = carriageways(
      [
        [11100, 8300, OVER, 52],
        [11100, 7750, OVER, OVER],
        [11100, 5200, OVER, OVER],
        [11100, 3900, OVER, OVER],
        [11100, 3400, 50, 50],
        [11085, 2900, 0, 0],
        [11010, 2420, 0, 0],
      ],
      null,
      k.bEnd,
    );
  // B[0] runs north, B[1] south
  diamond(A, [k.x2s, k.x2n]);
  diamond(A, [k.x3s, k.x3n]);
  diamond(A, [k.x6s, k.x6n]);
  diamond(A, [k.x7s, k.x7n]);
  diamond(B, [k.x4e, k.x4w], 960);
  diamond(B, [k.x5e, k.x5w]);
  // the split where the northern freeway leaves the coastal one
  const nb = B[0].n[0],
    sb = B[1].n[B[1].n.length - 1],
    P2 = (...p) => p;
  slip(
    A[0],
    chainNode(A[0], 10580, 8915),
    [P2(10820, 8880), P2(10985, 8765), P2(11105, 8600), P2(11190, 8440)],
    nb,
    null,
    60,
  );
  slip(null, sb, [P2(10950, 8425), P2(10860, 8540), P2(10760, 8605)], chainNode(A[1], 10580, 8685), A[1], 60);
  slip(
    A[1],
    chainNode(A[1], 11820, 8685),
    [P2(11650, 8615), P2(11490, 8530), P2(11370, 8400), P2(11290, 8250)],
    chainNode(B[0], 11215, 8060),
    B[0],
    60,
  );
  // narrow the northern freeway to two lanes where it joins, a step at a time
  B[0].e.slice(0, 3).forEach((e, i) => (e.hw = 68 + i * 8));
  B[1].e.slice(-3).forEach((e, i) => (e.hw = 84 - i * 8));
  buildSignals();
}

/* ---------- heights ---------- */
const deckH = (e, x, y) => {
  if (e.za === undefined) return NaN;
  return lerp(e.za, e.zb, clamp(((x - N[e.a].x) * e.ux + (y - N[e.a].y) * e.uy) / e.len, 0, 1));
};
const dkCells = new Map(),
  DC = 160;
const dkNear = (x, y) => dkCells.get(Math.floor(y / DC) * 1000 + Math.floor(x / DC));
const deckDist = (e, x, y) => dSeg(x, y, N[e.a].x, N[e.a].y, N[e.b].x, N[e.b].y);
/* height of the freeway surface at this spot, seen from a height; undefined when there is none at or below it */
function deckTop(x, y, from) {
  const l = dkNear(x, y);
  if (!l) return undefined;
  const lv = from === undefined ? myLevel() : from;
  let b, cap;
  if (lv === undefined && !rawWater(x, y)) return undefined; // nobody to ask: street level, or the bridge over water
  for (const e of l) {
    const z = deckH(e, x, y);
    if (!(lv === undefined || z <= lv + STEP) || deckDist(e, x, y) >= e.hw) continue;
    // the rounded end of a neighbouring piece only fills the gap in a bend: on a slope it is higher than the road here
    const u = (x - N[e.a].x) * e.ux + (y - N[e.a].y) * e.uy,
      top = z + (e.ch && e.ch.main ? 0.55 : 0.3); // as thick as the asphalt drawn on it
    if (u < 0 || u > e.len) cap = cap === undefined ? top : Math.max(cap, top);
    else b = b === undefined ? top : Math.max(b, top);
  }
  return b === undefined ? cap : b;
}
/* is another deck joined on at this spot and height? then there is no edge to fall off */
const deckJoins = (e, x, y, z) =>
  (dkNear(x, y) || []).some((f) => f !== e && Math.abs(deckH(f, x, y) - z) < 20 && deckDist(f, x, y) < f.hw + 2);
function buildDecks(h) {
  const land = (x, y) => (fs(F.water, x, y) > -0.6 ? 0 : fs(h, x, y));
  const z = new Map();
  for (const c of HWY.filter((c) => c.main)) {
    const n = c.n.length,
      b = c.n.map((q) => land(q.x, q.y)),
      wet = c.n.map((q) => fs(F.water, q.x, q.y) > -0.6),
      blur = (a, k) => {
        for (; k--; ) a = a.map((v, i) => (a[Math.max(0, i - 1)] + v * 2 + a[Math.min(n - 1, i + 1)]) / 4);
        return a;
      };
    const g = blur(b, 14),
      L = blur(c.L, 2);
    let s = c.n.map((q, i) => Math.max(g[i] + L[i], b[i] + (L[i] > 70 ? 82 : 1.5), wet[i] ? 16 : 0));
    s = blur(s, 2).map((v, i) => Math.max(v, b[i] + 1.2));
    for (let k = 0; k < 2; k++) {
      // shave the top off anything too steep
      const d = (i) => dist(c.n[i].x, c.n[i].y, c.n[i - 1].x, c.n[i - 1].y) * 0.14;
      for (let i = 1; i < n; i++) s[i] = Math.min(s[i], Math.max(s[i - 1] + d(i), b[i] + 1.2));
      for (let i = n - 1; i; i--) s[i - 1] = Math.min(s[i - 1], Math.max(s[i] + d(i), b[i - 1] + 1.2));
    }
    // come down gently to the street at an end
    for (const [end, i0, d] of [
      [c.ga, 0, 1],
      [c.gb, n - 1, -1],
    ]) {
      if (!end) continue;
      s[i0] = b[i0] + 0.9;
      let run = 0;
      for (let i = i0 + d; i >= 0 && i < n; i += d) {
        run += dist(c.n[i].x, c.n[i].y, c.n[i - d].x, c.n[i - d].y);
        s[i] = clamp(s[i], s[i0] - run * 0.09, s[i0] + run * 0.09);
      }
    }
    c.z = s;
    c.n.forEach((q, i) => q.dk && (q.z = s[i]));
  }
  const on = (c, q) => {
    // height of a main carriageway beside q, while the slip road still overlaps it
    let b = null,
      d = 1e9;
    c.n.forEach((p, i) => {
      const r = c.n[i + 1];
      if (!r) return;
      const s = dSeg(q.x, q.y, p.x, p.y, r.x, r.y);
      if (s < d) {
        d = s;
        const l = dist(p.x, p.y, r.x, r.y) ** 2;
        b = lerp(c.z[i], c.z[i + 1], clamp(((q.x - p.x) * (r.x - p.x) + (q.y - p.y) * (r.y - p.y)) / l, 0, 1));
      }
    });
    return [b, d];
  };
  for (const c of HWY.filter((c) => !c.main)) {
    const n = c.n.length,
      s = new Array(n);
    let i0 = 0,
      i1 = n - 1;
    s[0] = c.n[0].dk ? c.n[0].z : land(c.n[0].x, c.n[0].y) + 0.9;
    s[n - 1] = c.n[n - 1].dk ? c.n[n - 1].z : land(c.n[n - 1].x, c.n[n - 1].y) + 0.9;
    const wide = (m) => m.hw + c.hw + 8;
    if (c.from)
      for (let i = 1; i < n; i++) {
        const [v, d] = on(c.from, c.n[i]);
        if (d > wide(c.from)) break;
        s[(i0 = i)] = v;
      }
    if (c.to)
      for (let i = n - 2; i > i0; i--) {
        const [v, d] = on(c.to, c.n[i]);
        if (d > wide(c.to)) break;
        s[(i1 = i)] = v;
      }
    let run = [0];
    for (let i = i0 + 1; i <= i1; i++) run.push(run[run.length - 1] + dist(c.n[i].x, c.n[i].y, c.n[i - 1].x, c.n[i - 1].y));
    for (let i = i0 + 1; i < i1; i++) {
      const u = run[i - i0] / run[run.length - 1];
      s[i] = Math.max(lerp(s[i0], s[i1], lerp(u, u * u * (3 - 2 * u), 0.55)), land(c.n[i].x, c.n[i].y) + 0.9);
    }
    c.z = s;
    c.n.forEach((q, i) => q.dk && (q.z = s[i]));
  }
  for (const c of HWY)
    c.e.forEach((e, i) => {
      e.za = c.z[i];
      e.zb = c.z[i + 1];
      const a = N[e.a],
        b = N[e.b],
        m = e.hw + 40;
      for (let y = Math.floor((Math.min(a.y, b.y) - m) / DC); y <= Math.floor((Math.max(a.y, b.y) + m) / DC); y++)
        for (let x = Math.floor((Math.min(a.x, b.x) - m) / DC); x <= Math.floor((Math.max(a.x, b.x) + m) / DC); x++) {
          const k = y * 1000 + x;
          if (!dkCells.has(k)) dkCells.set(k, []);
          dkCells.get(k).push(e);
        }
    });
  // fit the land to the road: cut where it would poke through, fill where the road lies on the ground
  const near = new Map();
  for (const c of HWY)
    for (const e of c.e) {
      const a = N[e.a],
        b = N[e.b],
        m = e.hw + 210;
      for (let gy = Math.ceil((Math.min(a.y, b.y) - m) / CELL); gy * CELL < Math.max(a.y, b.y) + m; gy++)
        for (let gx = Math.ceil((Math.min(a.x, b.x) - m) / CELL); gx * CELL < Math.max(a.x, b.x) + m; gx++) {
          if (gx < 0 || gy < 0 || gx > GW || gy > GH) continue;
          const i = gy * (GW + 1) + gx;
          if (F.water[i] > -0.5) continue;
          const d = deckDist(e, gx * CELL, gy * CELL) - e.hw,
            top = deckH(e, gx * CELL, gy * CELL) - 2.4,
            q = near.get(i) || [1e9, 1e9, 1e9];
          if (d < 55) q[0] = Math.min(q[0], top); // never higher than the lowest deck
          if (d < q[1]) ((q[1] = d), (q[2] = top));
          near.set(i, q);
        }
    }
  for (const [i, [low, d, top]] of near) {
    const k = 1 - smooth(45, 210, d),
      v = h[i];
    if (Math.abs(top - v) < 15 || v > top) h[i] = lerp(v, top, k);
    if (h[i] > low) h[i] = low;
  }
  // edges you can fall off get a wall, and high decks get pillars
  for (const c of HWY) {
    let run = 0;
    for (const e of c.e) {
      const a = N[e.a],
        n = (e.rn = Math.max(1, Math.round(e.len / 32)));
      e.rail = [new Uint8Array(n), new Uint8Array(n)];
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * e.len,
          x = a.x + e.ux * u,
          y = a.y + e.uy * u,
          zz = deckH(e, x, y);
        for (const s of [0, 1]) {
          const o = (e.hw + 14) * (s ? 1 : -1),
            X = x - e.uy * o,
            Y = y + e.ux * o,
            drop = zz - Math.max(fs(h, X, Y), -4);
          const median = c.main && !s && dist(x, y, N[c.e[0].a].x, N[c.e[0].a].y) > 420;
          e.rail[s][i] = (drop > 9 || median) && !deckJoins(e, X, Y, zz) ? 1 : 0;
        }
      }
      run += e.len;
      const sea = fs(F.water, a.x, a.y) > 1;
      if (run < (sea ? 420 : 215)) continue;
      for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        const x = a.x + e.ux * e.len * t,
          y = a.y + e.uy * e.len * t,
          zz = deckH(e, x, y),
          r = e.hw > 80 ? 13 : 9;
        if (zz - fs(h, x, y) < WALLED - 6) break;
        if (deckAt(x, y, 20) || roadCells.get(Math.floor(y / RCELL) * 1000 + Math.floor(x / RCELL)).some((f) => !f.dk && dSeg(x, y, N[f.a].x, N[f.a].y, N[f.b].x, N[f.b].y) < f.hw + f.side + 16)) continue;
        if ((dkNear(x, y) || []).some((f) => f.ch !== c && deckH(f, x, y) < zz - 25 && deckDist(f, x, y) < f.hw + 18)) continue;
        const p = { x, y, r, z: zz, a: Math.atan2(e.uy, e.ux), hw: e.hw, sea };
        PILLARS.push(p);
        const k = Math.floor(y / BC) * 1000 + Math.floor(x / BC);
        if (!pcells.has(k)) pcells.set(k, []);
        pcells.get(k).push(p);
        run = 0;
        break;
      }
    }
  }
}

/* ---------- solid edges ---------- */
/* keep a circle (with a height, o.gy) on its deck, out of the walls under a deck and out of the pillars */
function deckCollide(o, r) {
  const h = o.gy === undefined ? undefined : o.gy + (o === P ? P.jz || 0 : 0);
  if (h === undefined) return null;
  let hit = null;
  const l = dkNear(o.x, o.y);
  if (l)
    for (const e of l) {
      const a = N[e.a],
        u = (o.x - a.x) * e.ux + (o.y - a.y) * e.uy;
      if (u < 0 || u > e.len) continue;
      const s = -(o.x - a.x) * e.uy + (o.y - a.y) * e.ux,
        w = Math.abs(s),
        sg = s < 0 ? -1 : 1;
      if (w > e.hw + r) continue;
      const z = lerp(e.za, e.zb, u / e.len);
      let d = 0;
      if (Math.abs(h - z) < 20) {
        if (h > z + 13 || !e.rail[s > 0 ? 1 : 0][Math.min(e.rn - 1, Math.floor((u / e.len) * e.rn))]) continue;
        if (w < e.hw) d = Math.min(0, e.hw - 4 - r - w);
        else d = e.hw + r - w;
      } else if (z > h && z - fs(F.h, o.x, o.y) < WALLED) {
        // from the street: a ramp too low to pass under. Ignore it where a lower deck covers it
        d = e.hw + r - w;
      }
      if (!d) continue;
      hit = e;
      shove(o, -e.uy * sg * Math.sign(d), e.ux * sg * Math.sign(d), Math.abs(d));
    }
  const x0 = Math.floor((o.x - 40) / BC),
    x1 = Math.floor((o.x + 40) / BC),
    y0 = Math.floor((o.y - 40) / BC),
    y1 = Math.floor((o.y + 40) / BC);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++)
      for (const p of pcells.get(y * 1000 + x) || []) {
        if (h > p.z - 20) continue;
        const ex = o.x - p.x,
          ey = o.y - p.y,
          q = Math.hypot(ex, ey);
        if (q < p.r + r && q > 0.01) {
          shove(o, ex / q, ey / q, p.r + r - q);
          hit = hit || p;
        }
      }
  return hit;
}

/* ---------- traffic lights and crosswalks ---------- */
const SIGS = [], // junctions with lights
  XWALK = []; // { n, e, x, y, ax, ay, bx, by }: a crosswalk over edge e beside junction n, waiting spots a and b
const SIGT = 27; // seconds for a full cycle
function buildSignals() {
  const want = [];
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 9; j++) if (i === 2 || i === 6 || j === 2 || j === 6) want.push('c' + i + '_' + j);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 9; j++)
      if (VAVE.x.includes(i) || VAVE.y.includes(j) || (i > 1 && i < 6 && j > 0 && j < 6)) want.push('v' + i + '_' + j);
  for (const k of want) {
    const n = nodeKey[k];
    if (n.e.filter((q) => E[q].side).length < 3) continue;
    n.sig = 1 + (n.id % 7) * 3.9;
    SIGS.push(n);
  }
  for (const n of N) {
    const arms = n.e.map((q) => E[q]).filter((e) => e.side);
    if (n.e.length < 3 || !arms.length) continue;
    if (arms.some((e) => e.t === 'cob') && !arms.some((e) => e.t === 'ave')) continue; // no stripes on cobbles
    const hw = Math.max(...n.e.map((q) => E[q].hw));
    for (const e of arms) {
      const o = N[e.a === n.id ? e.b : e.a],
        ux = (o.x - n.x) / e.len,
        uy = (o.y - n.y) / e.len,
        x = n.x + ux * (hw + 23),
        y = n.y + uy * (hw + 23),
        w = e.hw + 12;
      XWALK.push({ n: n.id, e: e.id, x, y, ax: x - uy * w, ay: y + ux * w, bx: x + uy * w, by: y - ux * w });
    }
  }
}
/* light for one direction of a junction: axis 0 is east-west traffic, 1 north-south */
function sigState(n, axis) {
  const t = (G.t + n.sig + (axis ? SIGT / 2 : 0)) % SIGT;
  return t < 10.5 ? 'g' : t < 12.5 ? 'y' : 'r';
}
const sigAxis = (e) => (Math.abs(N[e.a].x - N[e.b].x) > Math.abs(N[e.a].y - N[e.b].y) ? 0 : 1);
const sigGo = (e, to) => (N[to].sig ? sigState(N[to], sigAxis(e)) : 'g');
/* may people cross here now? only with enough time left to reach the other side */
function sigWalk(c) {
  const n = N[c.n];
  if (!n.sig) return true;
  const t = (G.t + n.sig + (sigAxis(E[c.e]) ? 0 : SIGT / 2)) % SIGT;
  return t < 6.5;
}
/* how fast traffic may come up to the junction ahead, left units away */
function sigLimit(e, to, left) {
  if (!e || !N[to].sig) return 1e9;
  const s = sigGo(e, to),
    stop = left - 150;
  if (s === 'g' || stop < -45 || (s === 'y' && stop < 60)) return 1e9;
  return Math.max(0, stop * 1.6);
}
