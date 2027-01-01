'use strict';
/* =====================================================================
   12 VEHICLES: lofted bodywork, glass, wheels, lights. Metres, facing +X.
   ===================================================================== */
const VMAT = {};
function vmats() {
  if (VMAT.trim) return VMAT;
  VMAT.trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05 });
  VMAT.metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.9,
    envMapIntensity: 1.2,
  });
  VMAT.glass = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.018, 0.026, 0.032),
    roughness: 0.06,
    metalness: 0.25,
    transparent: true,
    opacity: 0.62,
    envMapIntensity: 1.6,
  });
  VMAT.lampF = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.8, 0.8, 0.76),
    roughness: 0.15,
    metalness: 0.1,
    emissive: new THREE.Color(1, 0.92, 0.75),
    emissiveIntensity: 0.25,
  });
  VMAT.lampR = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.4, 0.01, 0.01),
    roughness: 0.25,
    emissive: new THREE.Color(1, 0.03, 0.02),
    emissiveIntensity: 0.2,
  });
  VMAT.lampB = VMAT.lampR.clone();
  VMAT.lampB.emissiveIntensity = 2.4;
  VMAT.red = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.5, 0.01, 0.02),
    roughness: 0.2,
    emissive: new THREE.Color(1, 0.02, 0.05),
    emissiveIntensity: 0.2,
  });
  VMAT.blue = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.01, 0.05, 0.5),
    roughness: 0.2,
    emissive: new THREE.Color(0.03, 0.15, 1),
    emissiveIntensity: 0.2,
  });
  return VMAT;
}
const paints = {};
function paint(col, dead) {
  const k = col + (dead ? 'x' : '');
  if (paints[k]) return paints[k];
  const c = lin(col),
    M = dead ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;
  const m = new M(
    dead
      ? { color: new THREE.Color(0.02, 0.018, 0.017), roughness: 0.95, vertexColors: true }
      : {
          color: new THREE.Color(...c),
          roughness: 0.42,
          metalness: 0.28,
          clearcoat: 0.9,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1,
          vertexColors: true,
        },
  );
  return (paints[k] = m);
}
class VB {
  constructor() {
    for (const k of ['paint', 'trim', 'metal', 'glass', 'lampF', 'lampR', 'red', 'blue']) this[k] = new GB();
    this.wh = [];
    this.seat = null;
  }
  all(m, f) {
    const o = [];
    for (const k of VB.K) o.push(this[k].at(m));
    f(this);
    VB.K.forEach((k, i) => (this[k].m = o[i]));
  }
  done() {
    const s = M4.s(U),
      r = {};
    for (const k of VB.K) {
      const b = this[k];
      if (!b.p.length) continue;
      for (let i = 0; i < b.p.length; i++) b.p[i] *= U;
      r[k] = b.geo();
    }
    return { g: r, wh: this.wh, seat: this.seat, rot: this.rot, plate: this.plate };
  }
}
VB.K = ['paint', 'trim', 'metal', 'glass', 'lampF', 'lampR', 'red', 'blue'];
const WGEO = {};
function wheelGeo(r, w, st) {
  const k = r + '_' + w + '_' + st;
  if (WGEO[k]) return WGEO[k];
  const b = new GB();
  b.at(M4.mul(M4.s(U), M4.rx(PI / 2)));
  b.color('#151516');
  b.lathe(
    [
      [r * 0.66, -w / 2],
      [r * 0.93, -w / 2],
      [r, -w * 0.36],
      [r * 1.0, -w * 0.1],
      [r * 0.985, -w * 0.08],
      [r * 0.985, w * 0.08],
      [r, w * 0.1],
      [r, w * 0.36],
      [r * 0.93, w / 2],
      [r * 0.66, w / 2],
    ],
    26,
  );
  if (st === 'bike') {
    b.color('#b9bcc0');
    b.lathe(
      [
        [r * 0.7, -w * 0.3],
        [r * 0.64, 0],
        [r * 0.7, w * 0.3],
      ],
      24,
    );
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      b.tube(
        [
          [0, (i % 2 ? 1 : -1) * w * 0.3, 0],
          [Math.cos(a) * r * 0.68, 0, Math.sin(a) * r * 0.68],
        ],
        0.004,
        4,
        0,
      );
    }
    b.cyl(0, -w * 0.5, 0, 0.035, 0.035, w, 10);
  } else {
    const c = st === 'truck' ? '#8f9296' : st === 'steel' ? '#c4c7ca' : st === 'gold' ? '#c9a24a' : '#b4b8bd';
    for (const s of [-1, 1]) {
      b.color('#2a2b2d');
      b.lathe(
        s > 0
          ? [
              [0, w * 0.1],
              [r * 0.66, w * 0.12],
            ]
          : [
              [r * 0.66, -w * 0.12],
              [0, -w * 0.1],
            ],
        20,
      );
      b.color(c);
      b.lathe(
        s > 0
          ? [
              [r * 0.6, w * 0.3],
              [r * 0.64, w * 0.49],
              [r * 0.7, w * 0.49],
            ]
          : [
              [r * 0.7, -w * 0.49],
              [r * 0.64, -w * 0.49],
              [r * 0.6, -w * 0.3],
            ],
        26,
      );
      const n = st === 'truck' ? 8 : st === 'steel' ? 0 : 5;
      if (n)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          b.with(M4.ry(a), () =>
            b.box(r * 0.36, s * w * 0.36, 0, r * 0.56, w * 0.12, r * (n > 5 ? 0.12 : 0.17), { taper: 1 }),
          );
        }
      else
        b.lathe(
          s > 0
            ? [
                [0, w * 0.46],
                [r * 0.3, w * 0.44],
                [r * 0.42, w * 0.32],
                [r * 0.62, w * 0.34],
              ]
            : [
                [r * 0.62, -w * 0.34],
                [r * 0.42, -w * 0.32],
                [r * 0.3, -w * 0.44],
                [0, -w * 0.46],
              ],
          22,
        );
      b.cyl(0, s > 0 ? w * 0.3 : -w * 0.46, 0, r * 0.14, r * 0.14, w * 0.16, 12);
    }
  }
  return (WGEO[k] = b.geo());
}
/* generic lofted car body. spec in metres */
function carBody(v, s) {
  const L = s.L / 2,
    W = s.W / 2,
    R = s.r,
    ST = [],
    wx = s.wx;
  for (let i = 0; i <= 46; i++) {
    const u = (i / 46) * 2 - 1;
    ST.push(Math.sign(u) * Math.pow(Math.abs(u), 0.86) * L);
  }
  const y0 = s.sill,
    arch = (x) => {
      let h = y0;
      for (const w of wx) {
        const d = Math.abs(x - w),
          q = R * 1.2;
        if (d < q) h = Math.max(h, R + Math.sqrt(q * q - d * d) * 0.98);
      }
      return h;
    };
  const wid = (x) => {
    const u = x / L,
      e = Math.abs(u);
    return (
      W *
      (1 - (u > 0 ? s.noseT : s.tailT) * Math.pow(e, s.rp || 4)) *
      (1 + 0.012 * Math.max(0, ...wx.map((w) => 1 - Math.abs(x - w) / (R * 1.7))))
    );
  };
  const [c0, c1, c2, c3] = s.cab;
  const deck = (x) => {
    const f = smooth(c3 - 0.1, L, x),
      r = smooth(c0 + 0.1, -L, x);
    let y = s.belt;
    if (x > c2) y = lerp(s.belt, s.hood, smooth(c3 - 0.05, c3 + 0.5, x));
    if (x < c1) y = lerp(s.belt, s.trunk, smooth(c0 + 0.05, c0 - 0.35, x));
    y -= Math.pow(Math.max(0, (x - (L - 0.35)) / 0.35), 2) * (s.nd || 0.16);
    y -= Math.pow(Math.max(0, (-x - (L - 0.3)) / 0.3), 2) * (s.td || 0.08);
    return y;
  };
  const rows = ST.map((x) => {
    const w = wid(x),
      a = Math.min(arch(x), deck(x) - 0.09),
      d = deck(x),
      m = lerp(a, d, 0.55),
      cr = s.crown || 0.03;
    const inA = a > y0 + 0.02;
    const h = [
      [0, Math.max(y0, a - 0.02)],
      [w * 0.86, a],
      [w * 0.965, a + 0.015],
      [w, lerp(a, m, 0.55)],
      [w * 1.0, m],
      [w * 0.985, d - 0.075],
      [w * 0.955, d - 0.02],
      [w * 0.88, d + 0.004],
      [w * 0.6, d + cr * 0.6],
      [0, d + cr],
    ];
    const row = [];
    for (const [z, y] of h) row.push([x, y, z]);
    for (let i = h.length - 2; i >= 1; i--) row.push([x, h[i][1], -h[i][0]]);
    row.push([x, h[0][1], 0]);
    return row;
  });
  // close the ends with a rounded cap
  const cap = (r, x) => r.map((p) => [x, lerp(p[1], (s.sill + s.hood) / 2, 0.18), p[2] * 0.86]);
  rows.unshift(cap(rows[0], -L - 0.045));
  rows.push(cap(rows[rows.length - 1], L + 0.045));
  const nC = rows[0].length;
  v.paint.color(WHITE);
  v.paint.grid(rows, {
    flip: 1,
    cf: (j, i, p) =>
      i <= 1 || i >= nC - 2 ? [0.05, 0.05, 0.05] : s.two && p[1] < s.two ? lin(s.twoC || '#dddddd') : WHITE,
  });
  for (const e of [0, rows.length - 1]) {
    const r = rows[e],
      x = r[0][0],
      cy = (s.sill + s.hood) / 2;
    const row0 = r.map((p) => [x + (e ? 0.012 : -0.012), cy, 0]);
    v.paint.grid(e ? [r, row0] : [row0, r], { flip: 1 });
  }
  v.wid = wid;
  v.deck = deck;
  v.arch = arch;
  // greenhouse
  if (s.roof) {
    const wb = (x) => wid(x) * 0.9,
      wr = W * (s.tumble || 0.74),
      yr = s.roof,
      G = v.glass;
    const bl = [c0, s.belt, 0],
      P1 = v.paint;
    const B = (x, y, z) => [x, y, z];
    const yb = (x) => deck(x) - 0.012,
      xr0 = c1,
      xr1 = c2;
    const face = (gb, a, b, c, d, n = 6, bow = 0) => {
      const rs = [];
      for (let j = 0; j <= 3; j++) {
        const row = [];
        for (let i = 0; i <= n; i++) {
          const u = i / n,
            t = j / 3;
          const p = [0, 1, 2].map((k) => lerp(lerp(a[k], b[k], u), lerp(d[k], c[k], u), t));
          const q = Math.sin(u * PI) * bow;
          p[0] += q;
          row.push(p);
        }
        rs.push(row);
      }
      gb.grid(rs, {});
    };
    const zb0 = wb(c0),
      zb3 = wb(c3);
    const bw = 0.09;
    // windshield + rear glass (front faces +x: order from right to left)
    face(
      G,
      B(c3, yb(c3), zb3),
      B(c3, yb(c3), -zb3),
      B(xr1, yr - 0.03, -wr),
      B(xr1, yr - 0.03, wr),
      10,
      s.bow === undefined ? 0.1 : s.bow,
    );
    if (!s.noRear)
      face(G, B(c0, yb(c0), -zb0), B(c0, yb(c0), zb0), B(xr0, yr - 0.03, wr), B(xr0, yr - 0.03, -wr), 10, -0.06);
    for (const q of [1, -1]) {
      const a = B(c0, yb(c0), q * zb0),
        b = B(c3, yb(c3), q * zb3),
        c = B(xr1, yr - 0.03, q * wr),
        d = B(xr0, yr - 0.03, q * wr);
      const gl = q > 0 ? [a, b, c, d] : [b, a, d, c];
      face(s.panel ? P1 : G, ...gl, 4);
      const pil = (u, w0, gb = P1) => {
        const lo = lerp(c0, c3, u),
          hi = lerp(xr0, xr1, u),
          zl = lerp(zb0, zb3, u) + 0.006,
          zh = wr + 0.006;
        const A = B(lo - w0 / 2, yb(lo), q * zl),
          Bb = B(lo + w0 / 2, yb(lo), q * zl),
          Cc = B(hi + w0 / 2, yr - 0.02, q * zh),
          Dd = B(hi - w0 / 2, yr - 0.02, q * zh);
        q > 0 ? gb.quad(A, Bb, Cc, Dd) : gb.quad(Bb, A, Dd, Cc);
      };
      P1.color(WHITE);
      if (!s.panel) {
        pil(0.02, 0.09);
        pil(0.985, 0.075);
        v.trim.color('#101113');
        for (const u of s.bp || [0.52]) pil(u, 0.08, v.trim);
        if (s.cp) pil(s.cp, 0.2);
        v.trim.color('#101113');
        v.trim.tube(
          [
            [c0, yb(c0) + 0.012, q * (zb0 + 0.008)],
            [lerp(c0, c3, 0.5), yb(0) + 0.012, q * (lerp(zb0, zb3, 0.5) + 0.012)],
            [c3, yb(c3) + 0.012, q * (zb3 + 0.008)],
          ],
          0.012,
          5,
          0,
        );
      }
      P1.tube(
        [
          [c3 + 0.005, yb(c3), q * zb3],
          [lerp(c3, xr1, 0.5) + 0.015, lerp(yb(c3), yr, 0.5), q * lerp(zb3, wr, 0.5)],
          [xr1, yr - 0.02, q * wr],
        ],
        0.024,
        6,
      );
      P1.tube(
        [
          [c0, yb(c0), q * zb0],
          [xr0, yr - 0.02, q * wr],
        ],
        0.026,
        6,
      );
      // mirror
      if (!s.nomir) {
        P1.rbox(c3 - 0.12, s.belt + 0.09, q * (wid(c3) + 0.1), 0.12, 0.12, 0.19, 0.5, 6);
        v.metal.color('#cfd6dc').box(c3 - 0.182, s.belt + 0.09, q * (wid(c3) + 0.1), 0.006, 0.085, 0.15);
        v.trim.box(c3 - 0.12, s.belt + 0.045, q * (wid(c3) + 0.01), 0.05, 0.03, 0.1);
      }
    }
    const rl = [],
      nR = 8;
    for (let j = 0; j <= nR; j++) {
      const x = lerp(xr0 - 0.02, xr1 + 0.02, j / nR),
        e = Math.sin((j / nR) * PI),
        row = [];
      for (let i = 0; i <= 10; i++) {
        const u = (i / 10) * 2 - 1;
        row.push([
          x,
          yr - 0.032 + (0.03 + 0.03 * Math.pow(e, 0.4)) * (1 - Math.pow(Math.abs(u), 3.2)) + 0.012 * e,
          u * (wr + 0.012),
        ]);
      }
      rl.push(row);
    }
    P1.color(WHITE).grid(rl, {});
    v.trim.color('#0e0f10').box((xr0 + xr1) / 2, yr - 0.045, 0, xr1 - xr0, 0.02, wr * 1.9);
    // interior
    const fx = lerp(c0, c3, 0.56);
    v.trim.color(s.seatC || '#3a2c26');
    for (const q of [-1, 1]) {
      v.trim.rbox(fx - 0.05, s.sill + 0.32, q * W * 0.42, 0.5, 0.16, 0.46, 0.4, 6);
      v.trim.with(M4.mul(M4.t(fx - 0.32, s.sill + 0.62, q * W * 0.42), M4.rz(0.2)), () =>
        v.trim.rbox(0, 0, 0, 0.14, 0.6, 0.44, 0.4, 6),
      );
    }
    v.trim.color('#17181a').rbox(c3 - 0.22, s.belt - 0.03, 0, 0.4, 0.2, W * 1.6, 0.4, 6);
    v.trim.with(M4.mul(M4.t(c3 - 0.5, s.belt - 0.02, -W * 0.42), M4.mul(M4.rz(-0.5), M4.rz(PI / 2))), () => {
      const p = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * TAU;
        p.push([Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18]);
      }
      v.trim.tube(p, 0.016, 6, 0);
    });
    v.seat = [fx - 0.12, s.sill + 0.32, -W * 0.42];
  }
  // wheel wells, wheels
  for (const w of wx) v.trim.color('#08080a').box(w, R + 0.12, 0, R * 2.3, R * 1.7, W * 1.5);
  for (const w of wx)
    for (const q of [1, -1])
      v.wh.push({
        p: [w, R, q * (W - s.tw / 2 - 0.015)],
        r: R,
        w: s.tw,
        st: s.rim || 'alloy',
        f: w === Math.max(...wx),
      });
  // side sculpture: door gaps, handles, sill trim
  const side = (x, y0b, y1b, q, gb, w = 0.012) => {
    const z = (y) => {
      const a = arch(x),
        d = deck(x),
        m = lerp(a, d, 0.55),
        W1 = wid(x);
      return y < m ? W1 * lerp(0.985, 1, smooth(a, m, y)) : W1 * lerp(1, 0.97, smooth(m, d, y));
    };
    const pt = [];
    for (let i = 0; i <= 5; i++) {
      const y = lerp(y0b, y1b, i / 5);
      pt.push([x, y, q * (z(y) + 0.0015)]);
    }
    gb.tube(pt, w / 2, 4, 0);
  };
  v.trim.color('#0a0a0b');
  for (const q of [1, -1]) {
    for (const x of s.doors || []) side(x, Math.max(arch(x), s.sill + 0.05), deck(x) - 0.03, q, v.trim);
    v.metal.color(s.hc || '#c9cdd2');
    for (let i = 0; i < (s.doors || []).length - 1; i++) {
      const x = s.doors[i] + 0.13,
        hw = wid(x);
      v.metal.rbox(x, s.belt - 0.13, q * (hw + 0.012), 0.15, 0.028, 0.03, 0.5, 5);
    }
    const tr = [];
    for (let i = 0; i <= 8; i++) {
      const x = lerp(wx[0] + R * 1.25, wx[wx.length - 1] - R * 1.25, i / 8);
      tr.push([x, s.sill + 0.03, q * (wid(x) * 0.985)]);
    }
    v.trim.color('#17181a').tube(tr, 0.035, 6);
  }
  // front + rear fascia
  const F = L + 0.02,
    hy = s.hy || lerp(s.sill, s.hood, 0.62),
    fw = wid(L - 0.02);
  const lampG = (gb, x, y, z, w, h, sx) => gb.rbox(x, y, z, 0.2, h, w, s.rl ? 1 : 0.4, 7);
  for (const q of [1, -1]) {
    if (s.lampF !== 0) {
      v.metal.color('#8d9196');
      v.metal.rbox(F - 0.05, hy, q * (fw - s.lw * 0.62), 0.2, s.lh + 0.035, s.lw + 0.04, s.rl ? 1 : 0.4, 7);
      lampG(v.lampF, F - 0.035, hy, q * (fw - s.lw * 0.62), s.lw, s.lh, 1);
    }
    if (s.lampR !== 0)
      lampG(
        v.lampR,
        -L + 0.03,
        s.ry || hy + 0.05,
        q * (wid(-L + 0.02) - (s.rw || s.lw) * 0.6),
        s.rw || s.lw,
        s.rh || s.lh,
        -1,
      );
  }
  v.trim.color('#0c0d0f');
  if (s.grille !== 0) {
    const gw = fw * 2 - s.lw * 2.5;
    v.trim.rbox(F + 0.0, hy - 0.01, 0, 0.1, s.gh || 0.16, gw, 0.3, 6);
    v.metal.color('#d0d4d8');
    for (let i = 0; i < (s.slats || 4); i++)
      v.metal.box(
        F + 0.048,
        hy - (s.gh || 0.16) / 2 + ((i + 0.6) * (s.gh || 0.16)) / ((s.slats || 4) + 0.2),
        0,
        0.012,
        0.012,
        gw * 0.94,
      );
  }
  const bump = (x, q) => {
    const pt = [];
    for (let i = 0; i <= 8; i++) {
      const u = (i / 8) * 2 - 1;
      pt.push([x - q * Math.pow(Math.abs(u), 3) * 0.16, s.by || s.sill + 0.12, u * (fw + 0.01)]);
    }
    const gb = s.chrome ? v.metal : v.trim;
    gb.color(s.chrome ? '#d6dade' : '#1b1c1f');
    gb.tube(pt, s.bh || 0.055, 8);
  };
  bump(L + 0.05, 1);
  bump(-L - 0.05, -1);
  v.trim.color('#ece8da');
  v.trim.box(-L - 0.062, s.ply || s.sill + 0.27, 0, 0.012, 0.11, 0.32);
  v.trim.box(L + 0.112, s.by || s.sill + 0.13, 0, 0.012, 0.1, 0.3);
  v.trim.color('#1d5c3a').box(-L - 0.0695, (s.ply || s.sill + 0.27) + 0.035, 0, 0.004, 0.025, 0.3);
  v.trim.color('#1a1a1a').box(-L - 0.0695, (s.ply || s.sill + 0.27) - 0.012, 0, 0.004, 0.045, 0.24);
  v.metal
    .color('#6f7276')
    .with(M4.mul(M4.t(-L - 0.09, s.sill + 0.02, W * 0.5), M4.rz(-PI / 2)), () =>
      v.metal.cyl(0, -0.1, 0, 0.03, 0.03, 0.14, 10),
    );
}
const CS = (l, w, o) =>
  Object.assign(
    {
      L: l / U,
      W: w / U,
      r: 0.32,
      tw: 0.21,
      sill: 0.2,
      noseT: 0.16,
      tailT: 0.13,
      lw: 0.34,
      lh: 0.13,
      cab: [-1.45, -0.85, 0.35, 1.0],
      belt: 0.88,
      hood: 0.82,
      trunk: 0.86,
      roof: 1.42,
      wx: [-1.28, 1.3],
      doors: [-0.98, 0.0, 0.92],
      cp: 0.12,
    },
    o,
  );
const BIKE = (v, o) => {
  const h = o.h || 0.5,
    wb = o.wb,
    r = o.r,
    P = v.paint.color(WHITE),
    T = v.trim,
    X = v.metal;
  v.wh.push(
    { p: [-wb / 2, r, 0], r, w: o.tw || 0.1, st: 'bike' },
    { p: [wb / 2, r, 0], r, w: o.tw || 0.1, st: 'bike', f: 1 },
  );
  X.color('#b7babd');
  for (const s of [-1, 1]) {
    X.tube(
      [
        [wb / 2, r, s * 0.075],
        [wb / 2 - 0.2, 0.88, s * 0.07],
        [wb / 2 - 0.24, 1.0, s * 0.06],
      ],
      0.022,
      7,
    );
    X.tube(
      [
        [-wb / 2, r, s * 0.07],
        [0, r + 0.06, s * 0.08],
      ],
      0.022,
      6,
    );
  }
  T.color('#151618');
  T.tube(
    [
      [wb / 2 - 0.27, 1.02, -0.36],
      [wb / 2 - 0.22, 1.0, -0.18],
      [wb / 2 - 0.24, 1.0, 0],
      [wb / 2 - 0.22, 1.0, 0.18],
      [wb / 2 - 0.27, 1.02, 0.36],
    ],
    0.016,
    7,
  );
  T.color('#0d0d0e');
  for (const s of [-1, 1])
    T.tube(
      [
        [wb / 2 - 0.262, 1.018, s * 0.26],
        [wb / 2 - 0.285, 1.025, s * 0.39],
      ],
      0.025,
      7,
    );
  if (o.sc) {
    P.grid(
      [
        [0.5, 0.98],
        [0.44, 0.7],
        [0.36, 0.42],
        [0.2, 0.27],
      ].map(([x, y]) => [-1, -0.5, 0, 0.5, 1].map((u) => [x - Math.abs(u) * 0.09, y, u * (0.2 + 0.03 * (1 - y))])),
      {},
    );
    P.grid(
      [
        [0.5, 0.98],
        [0.44, 0.7],
        [0.36, 0.42],
        [0.2, 0.27],
      ].map(([x, y]) =>
        [-1, -0.5, 0, 0.5, 1].map((u) => [x - Math.abs(u) * 0.09 - 0.02, y, u * (0.2 + 0.03 * (1 - y))]),
      ),
      { flip: 1 },
    );
    P.rbox(0.04, 0.25, 0, 0.55, 0.07, 0.36, 0.4, 6);
    P.loft(
      [
        { c: [-0.85, 0.62, 0], rx: 0.06, rz: 0.05 },
        { c: [-0.7, 0.6, 0], rx: 0.17, rz: 0.14 },
        { c: [-0.4, 0.52, 0], rx: 0.19, rz: 0.21 },
        { c: [-0.14, 0.46, 0], rx: 0.17, rz: 0.2 },
        { c: [-0.1, 0.44, 0], rx: 0.1, rz: 0.12 },
      ],
      14,
      { ax: 'x', cap: 1 },
    );
    P.rbox(wb / 2, r + 0.2, 0, 0.42, 0.12, 0.17, 0.8, 7);
    T.color('#241d1a').rbox(-0.42, 0.75, 0, 0.72, 0.11, 0.27, 0.5, 7);
    P.rbox(0.44, 1.02, 0, 0.16, 0.16, 0.22, 0.7, 6);
    v.lampF.sph(0.53, 1.02, 0, 0.03, 0.065, 0.075, 12, 8);
    v.lampR.rbox(-0.87, 0.66, 0, 0.05, 0.07, 0.15, 0.5, 5);
    T.color('#d9661a').rbox(-0.78, 1.1, 0, 0.5, 0.48, 0.5, 0.16, 7);
    T.color('#f7f0df').box(-0.78, 1.12, 0.252, 0.34, 0.14, 0.006);
    T.box(-0.78, 1.12, -0.252, 0.34, 0.14, 0.006);
    T.box(-1.034, 1.12, 0, 0.006, 0.14, 0.34);
    X.color('#8b8e92').box(-0.78, 0.83, 0, 0.4, 0.03, 0.34);
  } else {
    P.loft(
      [
        { c: [-0.42, 0.74, 0], rx: 0.09, rz: 0.04 },
        { c: [-0.1, 0.78, 0], rx: 0.13, rz: 0.1 },
        { c: [0.2, 0.84, 0], rx: 0.13, rz: 0.12 },
        { c: [0.36, 0.88, 0], rx: 0.07, rz: 0.08 },
      ],
      12,
      { ax: 'x', cap: 1 },
    );
    T.color('#1c1a1a').rbox(-0.42, 0.86, 0, 0.8, 0.09, 0.22, 0.5, 7);
    X.color('#55585c').rbox(0.02, 0.5, 0, 0.36, 0.36, 0.26, 0.5, 7);
    T.color('#26282b');
    for (let i = 0; i < 5; i++) T.box(0.02, 0.42 + i * 0.05, 0, 0.38, 0.014, 0.3);
    P.color(WHITE).rbox(wb / 2 + 0.02, r + 0.3, 0, 0.6, 0.035, 0.16, 0.6, 7);
    P.with(M4.mul(M4.t(-0.86, 0.86, 0), M4.rz(-0.16)), () => P.rbox(0, 0, 0, 0.5, 0.03, 0.17, 0.6, 7));
    P.rbox(0.52, 0.98, 0, 0.05, 0.26, 0.24, 0.5, 6);
    v.lampF.rbox(0.55, 0.94, 0, 0.03, 0.1, 0.14, 0.5, 5);
    v.lampR.rbox(-1.08, 0.9, 0, 0.03, 0.05, 0.1, 0.5, 5);
    X.color('#a6a9ad').tube(
      [
        [0.1, 0.4, 0.14],
        [-0.2, 0.42, 0.17],
        [-0.6, 0.66, 0.16],
        [-0.95, 0.76, 0.15],
      ],
      (t) => 0.03 + 0.02 * t,
      8,
    );
    X.tube(
      [
        [-wb / 2, r, -0.09],
        [-0.1, 0.45, -0.1],
      ],
      0.02,
      5,
    );
    T.color('#d9a020').tube(
      [
        [-0.3, 0.76, 0],
        [-0.5, 0.42, 0],
      ],
      0.035,
      7,
    );
  }
  v.seat = [-0.32, o.sc ? 0.8 : 0.9, 0];
};
/* boat hull: loft along x */
function hull(v, L, W, D2, o = {}) {
  const H = o.h || D2,
    rows = [],
    in2 = [];
  for (let j = 0; j <= 18; j++) {
    const u = j / 18,
      x = lerp(-L / 2, L / 2, u),
      f = smooth(0.45, 1, u),
      w = (W / 2) * (1 - Math.pow(f, 1.7) * 0.985),
      dk = H + (o.sheer || 0.22) * f * f,
      k = lerp(-0.22, 0.12 + H * 0.4, f * f);
    rows.push([
      [x, k, 0],
      [x, lerp(k, 0.06, 0.55) + 0.05 * f, w * 0.55],
      [x, 0.1 + 0.2 * f, w * 0.86],
      [x, lerp(0.1, dk, 0.6), w * 0.97],
      [x, dk, w],
      [x, dk + 0.03, w * 0.985],
      [x, dk + 0.02, w * 0.93],
    ]);
    in2.push([
      [x, dk + 0.02, w * 0.93],
      [x, o.fl || 0.16, w * 0.86],
      [x, o.fl || 0.16, 0],
    ]);
  }
  const mir = (r) => [
    ...r.map((p) => [p[0], p[1], p[2]]),
    ...r
      .slice(0, -1)
      .reverse()
      .map((p) => [p[0], p[1], -p[2]]),
  ];
  const P = v.paint.color(WHITE);
  for (const s of [1, -1]) {
    P.grid(
      rows.map((r) => r.map((p) => [p[0], p[1], p[2] * s])),
      { flip: s > 0 ? 1 : 0, cf: (j, i) => (i <= 2 ? lin(o.kc || '#23303a') : i === 3 && o.st ? lin(o.st) : WHITE) },
    );
    v.trim.color(o.dc || '#d9d2c2').grid(
      in2.map((r) => r.map((p) => [p[0], p[1], p[2] * s])),
      { flip: s > 0 ? 1 : 0 },
    );
  }
  const t = rows[0];
  P.color(WHITE);
  const pts = [];
  for (const p of t.slice(0, 6)) pts.push(p);
  const c = [-L / 2, 0.2, 0];
  for (let i = 0; i < pts.length - 1; i++)
    for (const s of [1, -1]) {
      const a = [pts[i][0], pts[i][1], pts[i][2] * s],
        b = [pts[i + 1][0], pts[i + 1][1], pts[i + 1][2] * s];
      s > 0 ? P.quad(c, c, b, a) : P.quad(c, c, a, b);
      const nn = P.n.length;
      for (let k = nn - 12; k < nn; k += 3) {
        P.n[k] = -1;
        P.n[k + 1] = 0;
        P.n[k + 2] = 0;
      }
    }
}
const V3 = {
  sedan: (v) => carBody(v, CS(62, 28, { chrome: 0 })),
  taxi: (v) => {
    carBody(v, CS(60, 28, { two: 0.55, twoC: '#f2efe6', wx: [-1.25, 1.26] }));
    v.trim.color('#ffd447').rbox(-0.2, 1.56, 0, 0.26, 0.16, 0.62, 0.4, 6);
    v.trim.color('#1a1a1a').box(-0.068, 1.56, 0, 0.004, 0.09, 0.4);
  },
  lowrider: (v) => {
    carBody(
      v,
      CS(72, 30, {
        sill: 0.13,
        belt: 0.76,
        hood: 0.72,
        trunk: 0.74,
        roof: 1.2,
        cab: [-1.35, -0.75, 0.25, 0.85],
        wx: [-1.5, 1.6],
        doors: [-0.65, 0.75],
        r: 0.3,
        rim: 'gold',
        chrome: 1,
        lw: 0.42,
        lh: 0.12,
        noseT: 0.06,
        tailT: 0.07,
        gh: 0.17,
        slats: 7,
        cp: 0.16,
        bp: [0.6],
        seatC: '#e8dcc4',
        hc: '#e0c060',
      }),
    );
    v.paint.color('#ffc44a');
    for (const q of [1, -1])
      v.paint.tube(
        [
          [-2.3, 0.56, q * 1.015],
          [0, 0.57, q * 1.045],
          [2.3, 0.55, q * 1.01],
        ],
        0.008,
        4,
      );
  },
  sport: (v) => {
    carBody(
      v,
      CS(64, 30, {
        sill: 0.13,
        belt: 0.74,
        hood: 0.62,
        trunk: 0.78,
        roof: 1.14,
        cab: [-1.5, -0.75, 0.12, 0.98],
        wx: [-1.32, 1.42],
        doors: [-0.5, 0.86],
        r: 0.335,
        tw: 0.27,
        noseT: 0.2,
        tailT: 0.09,
        rp: 3,
        nd: 0.24,
        lw: 0.36,
        lh: 0.075,
        hy: 0.55,
        gh: 0.1,
        slats: 2,
        by: 0.24,
        cp: 0.1,
        bp: [],
        tumble: 0.68,
        rw: 0.6,
        rh: 0.06,
        ry: 0.68,
        crown: 0.05,
      }),
    );
    const P = v.paint.color(WHITE);
    P.rbox(-2.12, 1.02, 0, 0.3, 0.035, 1.7, 0.5, 7);
    for (const q of [1, -1]) v.trim.color('#151618').box(-2.1, 0.9, q * 0.55, 0.09, 0.24, 0.04);
    v.trim.rbox(2.2, 0.17, 0, 0.3, 0.03, 1.75, 0.5, 6);
    for (const q of [1, -1]) v.trim.color('#0c0d0e').rbox(-0.75, 0.55, q * 1.02, 0.42, 0.16, 0.06, 0.6, 6);
  },
  suv: (v) => {
    carBody(
      v,
      CS(66, 32, {
        sill: 0.33,
        belt: 1.12,
        hood: 1.08,
        trunk: 1.1,
        roof: 1.82,
        cab: [-2.1, -1.95, 0.42, 0.98],
        wx: [-1.38, 1.42],
        doors: [-1.05, -0.05, 0.9],
        r: 0.4,
        tw: 0.27,
        noseT: 0.09,
        tailT: 0.05,
        lw: 0.34,
        lh: 0.17,
        gh: 0.26,
        slats: 5,
        cp: 0.24,
        bp: [0.34, 0.66],
        tumble: 0.84,
        by: 0.46,
        bh: 0.08,
        rw: 0.16,
        rh: 0.4,
        ry: 1.0,
        nd: 0.1,
      }),
    );
    v.metal.color('#c0c4c8');
    for (const q of [1, -1])
      v.metal.tube(
        [
          [-1.8, 1.87, q * 0.82],
          [-1.7, 1.93, q * 0.82],
          [0.2, 1.93, q * 0.82],
          [0.34, 1.86, q * 0.82],
        ],
        0.022,
        6,
      );
  },
  pickup: (v) => {
    carBody(
      v,
      CS(72, 31, {
        sill: 0.34,
        belt: 1.06,
        hood: 1.03,
        trunk: 1.0,
        roof: 1.72,
        cab: [-0.62, -0.52, 0.46, 1.05],
        wx: [-1.55, 1.62],
        doors: [-0.42, 0.98],
        r: 0.4,
        tw: 0.26,
        noseT: 0.07,
        tailT: 0.02,
        lw: 0.32,
        lh: 0.19,
        gh: 0.24,
        slats: 3,
        chrome: 1,
        by: 0.46,
        bh: 0.075,
        cp: 0,
        bp: [],
        tumble: 0.84,
        rw: 0.14,
        rh: 0.32,
        ry: 0.86,
        nd: 0.08,
      }),
    );
    bed(v, -2.38, -0.78, 0.98, 1.0);
  },
  bestia: (v) => {
    const s = CS(96, 40, {
      L: 6.4,
      W: 2.35,
      sill: 0.72,
      belt: 1.62,
      hood: 1.58,
      trunk: 1.5,
      roof: 2.35,
      cab: [-0.3, -0.15, 1.0, 1.65],
      wx: [-2.35, -1.15, 2.2],
      doors: [-0.1, 1.55],
      r: 0.6,
      tw: 0.42,
      noseT: 0.06,
      tailT: 0.02,
      lw: 0.34,
      lh: 0.2,
      gh: 0.34,
      slats: 6,
      by: 0.9,
      bh: 0.11,
      rim: 'truck',
      cp: 0,
      bp: [],
      tumble: 0.82,
      rw: 0.16,
      rh: 0.34,
      ry: 1.3,
      nd: 0.06,
    });
    carBody(v, s);
    bed(v, -3.05, -0.5, 1.12, 1.5);
    v.metal.color('#aeb2b6');
    for (let i = 0; i < 9; i++) {
      const z = lerp(-1, 1, i / 8);
      v.metal.with(M4.mul(M4.t(3.3, 0.95, z), M4.rz(-PI / 2)), () => v.metal.cyl(0, 0, 0, 0.055, 0.002, 0.4, 8));
    }
    for (const q of [1, -1]) {
      for (let i = 0; i < 6; i++)
        v.metal.with(M4.mul(M4.t(-2.7 + i * 0.95, 1.25, q * 1.17), M4.rx((q * PI) / 2)), () =>
          v.metal.cyl(0, 0, 0, 0.045, 0.002, 0.22, 7),
        );
      v.metal.color('#c9cdd0').tube(
        [
          [-0.55, 1.2, q * 0.95],
          [-0.55, 2.9, q * 0.95],
        ],
        0.07,
        9,
      );
    }
    v.paint.color('#b3202a').box(2.0, 1.62, 0, 2.2, 0.02, 0.6);
    v.lampF.sph(0.1, 2.5, 0.45, 0.05, 0.09, 0.09, 10, 6);
    v.lampF.sph(0.1, 2.5, -0.45, 0.05, 0.09, 0.09, 10, 6);
    v.lampF.sph(0.1, 2.5, 0, 0.05, 0.09, 0.09, 10, 6);
  },
  vocho: (v) => {
    const P = v.paint.color(WHITE);
    carBody(
      v,
      CS(52, 27, {
        L: 3.6,
        W: 1.62,
        sill: 0.24,
        belt: 0.92,
        hood: 0.86,
        trunk: 0.8,
        roof: 1.5,
        cab: [-1.42, -0.6, 0.28, 0.68],
        wx: [-1.12, 1.14],
        doors: [-0.42, 0.62],
        r: 0.32,
        tw: 0.2,
        noseT: 0.42,
        tailT: 0.46,
        rp: 2.2,
        nd: 0.36,
        td: 0.34,
        lampF: 0,
        lampR: 0,
        grille: 0,
        chrome: 1,
        by: 0.36,
        bh: 0.035,
        cp: 0.12,
        bp: [0.3],
        tumble: 0.68,
        crown: 0.13,
        rim: 'steel',
        bow: 0.06,
      }),
    );
    for (const q of [1, -1]) {
      for (const x of [1.14, -1.12]) {
        const ar = [];
        for (let j = 0; j <= 12; j++) {
          const a = lerp(-0.25, PI + 0.25, j / 12),
            row = [];
          for (const [r, z] of [
            [0.4, 0.46],
            [0.44, 0.66],
            [0.42, 0.79],
            [0.36, 0.83],
          ])
            row.push([x + Math.cos(a) * r * 1.12, 0.32 + Math.sin(a) * r, q * z]);
          ar.push(row);
        }
        P.grid(ar, { flip: q > 0 ? 0 : 1 });
        P.grid(ar, { flip: q > 0 ? 1 : 0 });
      }
      v.metal.color('#d6dade').sph(1.5, 0.68, q * 0.55, 0.1, 0.115, 0.115, 14, 8);
      v.lampF.sph(1.55, 0.69, q * 0.55, 0.075, 0.1, 0.1, 14, 8);
      v.lampR.rbox(-1.52, 0.64, q * 0.66, 0.09, 0.16, 0.1, 0.7, 6);
    }
    v.trim.color('#17181a');
    for (const q of [1, -1]) {
      v.trim.rbox(-0.1, 1.62, q * 0.36, 0.9, 0.1, 0.1, 0.4, 6);
      v.metal.color('#4a4d52');
      v.metal.with(M4.mul(M4.t(0.3, 1.63, q * 0.36), M4.rz(-PI / 2)), () => v.metal.cyl(0, 0, 0, 0.03, 0.03, 0.62, 8));
    }
    v.metal.color('#c0c4c8').tube(
      [
        [-0.7, 1.56, -0.5],
        [-0.7, 1.62, -0.5],
        [-0.7, 1.62, 0.5],
        [-0.7, 1.56, 0.5],
      ],
      0.02,
      6,
    );
    P.color('#e0218a').box(1.15, 0.93, 0, 0.9, 0.012, 0.34);
    v.metal.color('#d6dade').tube(
      [
        [-1.75, 0.3, 0.3],
        [-2.0, 0.32, 0.3],
      ],
      0.04,
      8,
    );
    v.metal.tube(
      [
        [-1.75, 0.3, -0.3],
        [-2.0, 0.32, -0.3],
      ],
      0.04,
      8,
    );
  },
  tacotruck: (v) => {
    const P = v.paint.color(WHITE),
      T = v.trim,
      L2 = 2.9;
    boxVan(v, { x0: -2.9, x1: 1.35, w: 2.3, y0: 0.5, y1: 2.95, cab: 1, wx: [-1.7, 1.95], r: 0.42 });
    T.color('#f2ead8');
    T.box(-0.75, 2.985, 0, 4.3, 0.06, 2.34);
    T.color('#15110f').box(-0.8, 1.86, 1.16, 2.6, 0.86, 0.03);
    v.metal.color('#c8ccd0').box(-0.8, 1.4, 1.32, 2.7, 0.05, 0.34);
    T.color('#6b4a30').box(-0.8, 1.9, 0.9, 2.5, 0.8, 0.02);
    for (let i = 0; i < 10; i++) {
      T.color(i % 2 ? '#f4f0e6' : '#c62f2f');
      T.quad(
        [-2.15 + i * 0.27, 2.0, 1.95],
        [-1.88 + i * 0.27, 2.0, 1.95],
        [-1.88 + i * 0.27, 2.36, 1.17],
        [-2.15 + i * 0.27, 2.36, 1.17],
      );
      T.quad(
        [-1.88 + i * 0.27, 1.99, 1.95],
        [-2.15 + i * 0.27, 1.99, 1.95],
        [-2.15 + i * 0.27, 2.35, 1.17],
        [-1.88 + i * 0.27, 2.35, 1.17],
      );
    }
    for (const [c, y] of [
      ['#c62f2f', 0.86],
      ['#f4f0e6', 0.98],
      ['#1f8a4c', 1.1],
    ])
      for (const q of [1, -1]) P.color(shade(c, 0)).box(-0.78, y, q * 1.156, 4.24, 0.1, 0.012);
    v.sign = { t: 'BIRRIA KYLE', x: -0.78, y: 2.62, z: 1.17, w: 3.4, h: 0.42, both: 1 };
    T.color('#d8a24a');
    const pts = [];
    for (let j = 0; j <= 10; j++) {
      const a = (j / 10) * PI;
      pts.push([Math.cos(a), Math.sin(a)]);
    }
    for (const q of [0.13, -0.13]) {
      const rows = [
        pts.map(([x, y]) => [-0.8 + x * 0.62, 3.05 + y * 0.5, q]),
        pts.map(([x, y]) => [-0.8 + x * 0.02, 3.05, q * 1.02]),
      ];
      T.grid(rows, { flip: q > 0 ? 1 : 0 });
      T.grid(rows, { flip: q > 0 ? 0 : 1 });
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 17) * PI;
      T.color(['#5d9a3a', '#c62f2f', '#7a3a22', '#f0e2b0'][i % 4]).sph(
        -0.8 + Math.cos(a) * 0.55,
        3.05 + Math.sin(a) * 0.45,
        0,
        0.09,
        0.09,
        0.11,
        7,
        5,
      );
    }
  },
  flatbed: (v) => {
    boxVan(v, {
      x0: 0.9,
      x1: 1.6,
      w: 2.2,
      y0: 0.55,
      y1: 2.2,
      cab: 1,
      wx: [-2.3, -1.35, 2.35],
      r: 0.46,
      nobox: 1,
      x2: 3.3,
    });
    v.trim.color('#6d4c33').box(-1.2, 0.98, 0, 4.3, 0.12, 2.25);
    v.metal.color('#4a4d50').box(-0.9, 0.72, 0, 5.2, 0.22, 0.8);
    for (const q of [1, -1]) v.metal.box(-1.2, 0.9, q * 1.13, 4.3, 0.1, 0.04);
    v.metal.color('#8d9094').box(0.92, 1.5, 0, 0.06, 1.1, 2.1);
    v.trim.color('#9a7148').box(-2.2, 1.46, 0.0, 1.4, 0.85, 1.6);
    v.trim.box(-0.6, 1.4, 0.0, 1.3, 0.72, 1.5);
    v.trim.color('#5b3f28');
    for (const x of [-2.75, -1.65, -1.1, -0.1]) v.trim.box(x, 1.45, 0, 0.07, 0.9, 1.64);
  },
  bus: (v) => {
    boxVan(v, { x0: -3.95, x1: 3.3, w: 2.4, y0: 0.55, y1: 2.95, cab: 0, wx: [-2.4, 2.35], r: 0.48, bus: 1 });
    v.sign = { t: 'EL CHUPACABRA EXPRESS', x: -0.4, y: 2.72, z: 1.225, w: 5.4, h: 0.3, both: 1 };
  },
  police: (v) => {
    carBody(v, CS(62, 28, { two: 0, wx: [-1.28, 1.3], rim: 'steel' }));
    v.trim.color('#f0f1f2');
    for (const q of [1, -1])
      v.trim.grid(
        [0.34, 0.5, 0.66, 0.8].map((y) =>
          [-0.96, -0.5, 0, 0.5, 0.92].map((x) => [x, y, q * (v.wid(x) * (y < 0.6 ? 1.001 : 0.998) + 0.004)]),
        ),
        { flip: q > 0 ? 0 : 1 },
      );
    v.sign = { t: 'POLICÍA', x: 0, y: 0.6, z: 0.985, w: 1.3, h: 0.26, both: 1, dark: 1 };
    lightbar(v, -0.25, 1.5, 1.0);
    v.trim.color('#141517').tube(
      [
        [2.24, 0.35, -0.5],
        [2.3, 0.75, -0.5],
        [2.3, 0.75, 0.5],
        [2.24, 0.35, 0.5],
      ],
      0.03,
      6,
    );
  },
  federal: (v) => {
    carBody(
      v,
      CS(80, 36, {
        sill: 0.5,
        belt: 1.42,
        hood: 1.34,
        trunk: 1.4,
        roof: 2.22,
        cab: [-2.45, -2.38, 0.75, 1.3],
        wx: [-1.7, 1.75],
        doors: [-1.2, 0.1, 1.2],
        r: 0.48,
        tw: 0.32,
        noseT: 0.05,
        tailT: 0.03,
        lw: 0.3,
        lh: 0.2,
        gh: 0.3,
        slats: 5,
        cp: 0.3,
        bp: [0.45, 0.72],
        tumble: 0.88,
        by: 0.64,
        bh: 0.1,
        rim: 'truck',
        rw: 0.14,
        rh: 0.36,
        ry: 1.2,
        nd: 0.08,
      }),
    );
    lightbar(v, 0.35, 2.3, 1.3);
    v.sign = { t: 'FEDERAL', x: -1.7, y: 1.18, z: 1.265, w: 1.4, h: 0.34, both: 1 };
    v.trim.color('#101113').tube(
      [
        [2.85, 0.55, -0.8],
        [2.98, 1.25, -0.8],
        [2.98, 1.25, 0.8],
        [2.85, 0.55, 0.8],
      ],
      0.05,
      7,
    );
    v.trim.tube(
      [
        [2.97, 0.9, -0.8],
        [2.97, 0.9, 0.8],
      ],
      0.035,
      6,
    );
  },
  humvee: (v) => {
    carBody(
      v,
      CS(78, 38, {
        sill: 0.52,
        belt: 1.24,
        hood: 1.2,
        trunk: 1.24,
        roof: 1.86,
        cab: [-1.4, -1.3, 0.5, 0.78],
        wx: [-1.72, 1.68],
        doors: [-0.95, -0.1, 0.72],
        r: 0.5,
        tw: 0.36,
        noseT: 0.02,
        tailT: 0.02,
        lw: 0.2,
        lh: 0.2,
        rl: 1,
        gh: 0.32,
        slats: 0,
        cp: 0.1,
        bp: [0.55],
        tumble: 0.86,
        by: 0.66,
        bh: 0.06,
        rim: 'truck',
        rw: 0.12,
        rh: 0.12,
        ry: 1.0,
        nd: 0.14,
        bow: 0,
      }),
    );
    const T = v.trim.color('#1b1d16');
    for (let i = 0; i < 7; i++) T.box(2.72, 1.02, -0.42 + i * 0.14, 0.03, 0.26, 0.05);
    v.metal.color('#2a2c2e').cyl(-0.35, 1.9, 0, 0.42, 0.42, 0.08, 16);
    v.metal.box(-0.35, 2.08, 0, 0.3, 0.24, 0.24);
    v.metal.with(M4.mul(M4.t(-0.2, 2.1, 0), M4.rz(-PI / 2)), () => v.metal.cyl(0, 0, 0, 0.035, 0.03, 1.1, 8));
    v.paint.color(WHITE).box(-1.95, 1.4, 0, 1.2, 0.3, 2.2);
  },
  tank: (v) => {
    const P = v.paint.color(WHITE),
      T = v.trim;
    for (const s of [1, -1]) {
      const z = s * 1.45;
      T.color('#17181a');
      const pr = [
        [-3.1, 0.75],
        [-2.7, 0.12],
        [2.6, 0.12],
        [3.2, 0.72],
        [2.9, 1.12],
        [-2.9, 1.12],
      ];
      for (let i = 0; i < 6; i++) {
        const a = pr[i],
          b = pr[(i + 1) % 6];
        const A = [a[0], a[1], z - 0.3],
          B = [b[0], b[1], z - 0.3],
          C = [b[0], b[1], z + 0.3],
          D = [a[0], a[1], z + 0.3];
        T.quad(D, C, B, A);
        T.quad(A, B, C, D);
        const n = Math.round(dist(...a, ...b) / 0.24);
        T.color('#26282a');
        for (let k = 0; k < n; k++)
          T.with(
            M4.mul(
              M4.t(lerp(a[0], b[0], (k + 0.5) / n), lerp(a[1], b[1], (k + 0.5) / n), z),
              M4.rz(Math.atan2(b[1] - a[1], b[0] - a[0])),
            ),
            () => T.box(0, 0, 0, 0.13, 0.09, 0.64),
          );
        T.color('#17181a');
      }
      v.metal.color('#3b3d34');
      for (let i = 0; i < 7; i++)
        v.metal.with(M4.mul(M4.t(-2.45 + i * 0.82, 0.5, z + s * 0.18), M4.rx(PI / 2)), () =>
          v.metal.cyl(0, -0.12, 0, 0.36, 0.36, 0.24, 16),
        );
      P.rbox(0, 1.22, z, 6, 0.1, 0.74, 0.2, 6);
    }
    P.box(-0.1, 1.0, 0, 5.6, 0.7, 2.3);
    P.with(M4.t(0, 1.52, 0), () => P.box(-0.2, 0, 0, 5.2, 0.4, 2.9, { taper: 0.86 }));
    P.loft(
      [
        { c: [-0.5, 1.68, 0], rx: 1.35, rz: 1.25 },
        { c: [-0.5, 1.85, 0], rx: 1.5, rz: 1.3 },
        { c: [-0.5, 2.25, 0], rx: 1.25, rz: 1.05 },
        { c: [-0.5, 2.42, 0], rx: 0.9, rz: 0.8 },
      ],
      20,
      { cap: 1 },
    );
    v.metal.color('#3b3d34').with(M4.mul(M4.t(0.8, 2.06, 0), M4.rz(-PI / 2)), () => {
      v.metal.cyl(0, 0, 0, 0.13, 0.1, 3.2, 12);
      v.metal.cyl(0, 2.9, 0, 0.15, 0.15, 0.4, 12);
      v.metal.cyl(0, 1.4, 0, 0.14, 0.14, 0.5, 12);
    });
    P.cyl(-0.8, 2.42, 0.4, 0.32, 0.3, 0.12, 14);
    v.lampF.sph(2.6, 1.25, 0.95, 0.05, 0.09, 0.09, 10, 6);
    v.lampF.sph(2.6, 1.25, -0.95, 0.05, 0.09, 0.09, 10, 6);
  },
  scooter: (v) => BIKE(v, { wb: 1.3, r: 0.24, tw: 0.11, sc: 1 }),
  dirtbike: (v) => BIKE(v, { wb: 1.44, r: 0.33, tw: 0.1 }),
  atv: (v) => {
    const P = v.paint.color(WHITE);
    for (const x of [-0.65, 0.65])
      for (const q of [1, -1]) v.wh.push({ p: [x, 0.3, q * 0.5], r: 0.3, w: 0.26, st: 'truck', f: x > 0 });
    v.metal.color('#4a4d50').rbox(0, 0.42, 0, 1.2, 0.22, 0.4, 0.3, 6);
    P.loft(
      [
        { c: [-0.95, 0.74, 0], rx: 0.3, rz: 0.04 },
        { c: [-0.6, 0.78, 0], rx: 0.34, rz: 0.07 },
        { c: [0, 0.7, 0], rx: 0.2, rz: 0.12 },
        { c: [0.5, 0.8, 0], rx: 0.36, rz: 0.09 },
        { c: [0.98, 0.68, 0], rx: 0.3, rz: 0.05 },
      ],
      14,
      { ax: 'x', cap: 1 },
    );
    for (const x of [-0.65, 0.65]) for (const q of [1, -1]) P.rbox(x, 0.66, q * 0.48, 0.74, 0.06, 0.34, 0.5, 7);
    v.trim.color('#1c1a1a').rbox(-0.25, 0.86, 0, 0.72, 0.13, 0.32, 0.5, 7);
    v.trim.tube(
      [
        [0.35, 1.1, -0.36],
        [0.42, 1.08, 0],
        [0.35, 1.1, 0.36],
      ],
      0.02,
      7,
    );
    v.metal.tube(
      [
        [0.6, 0.6, 0],
        [0.42, 1.08, 0],
      ],
      0.03,
      7,
    );
    v.metal.color('#2a2c2e');
    for (const x of [0.85, -0.9])
      for (let i = -2; i < 3; i++)
        v.metal.tube(
          [
            [x - 0.2, 0.88, i * 0.14],
            [x + 0.2, 0.88, i * 0.14],
          ],
          0.012,
          5,
        );
    for (const q of [1, -1]) {
      v.lampF.sph(1.0, 0.74, q * 0.2, 0.04, 0.06, 0.07, 10, 6);
      v.lampR.rbox(-1.02, 0.76, q * 0.2, 0.03, 0.05, 0.1, 0.5, 5);
    }
    v.seat = [-0.22, 0.92, 0];
  },
  cart: (v) => {
    const M = v.metal.color('#b9bdc2');
    for (const x of [-0.4, 0.4])
      for (const q of [1, -1]) v.wh.push({ p: [x, 0.09, q * 0.26], r: 0.09, w: 0.05, st: 'steel', f: x > 0 });
    M.box(0, 0.2, 0, 1.1, 0.05, 0.6);
    const bar = (a, b) => M.tube([a, b], 0.009, 4, 0);
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      for (const q of [1, -1]) bar([lerp(-0.35, 0.6, u), 0.42, q * 0.26], [lerp(-0.4, 0.68, u), 0.95, q * 0.31]);
    }
    for (let j = 0; j < 6; j++) {
      const y = lerp(0.42, 0.95, j / 5),
        e = lerp(0.26, 0.31, j / 5),
        x1 = lerp(0.6, 0.68, j / 5);
      bar([-0.38, y, e], [x1, y, e]);
      bar([-0.38, y, -e], [x1, y, -e]);
      bar([x1, y, -e], [x1, y, e]);
    }
    M.tube(
      [
        [-0.5, 0.95, -0.31],
        [-0.62, 1.02, -0.28],
        [-0.62, 1.02, 0.28],
        [-0.5, 0.95, 0.31],
      ],
      0.016,
      6,
    );
    for (const q of [1, -1])
      M.tube(
        [
          [-0.45, 0.2, q * 0.24],
          [-0.42, 0.95, q * 0.3],
        ],
        0.014,
        6,
      );
    v.trim.color('#d81f6a').tube(
      [
        [-0.62, 1.02, -0.26],
        [-0.62, 1.02, 0.26],
      ],
      0.022,
      7,
    );
    v.trim.color('#1c1d20').rbox(-0.35, 0.32, 0, 0.4, 0.2, 0.42, 0.3, 6);
    v.lampF.sph(0.62, 0.3, 0, 0.03, 0.05, 0.05, 8, 6);
    v.trim.color('#3a3d42').rbox(-0.7, 0.42, 0, 0.4, 0.08, 0.4, 0.5, 6);
    v.seat = [-0.72, 0.5, 0];
  },
  float: (v) => {
    const T = v.trim,
      P = v.paint.color(WHITE);
    P.box(0, 0.75, 0, 8.4, 1.1, 3.4);
    T.color('#0c0c0d');
    for (const x of [-2.8, 2.8])
      for (const q of [1, -1]) v.wh.push({ p: [x, 0.38, q * 1.45], r: 0.38, w: 0.26, st: 'truck', f: x > 0 });
    for (let i = 0; i < 30; i++) {
      T.color(['#e0218a', '#f0a020', '#1fa5a0', '#7a35b0'][i % 4]);
      for (const q of [1, -1])
        (T.quad(
          [-4.2 + i * 0.28, 0.2, q * 1.72],
          [-3.92 + i * 0.28, 0.2, q * 1.72],
          [-3.92 + i * 0.28, 0.95, q * 1.71],
          [-4.2 + i * 0.28, 0.95, q * 1.71].slice(),
        ),
          T.quad(
            [-3.92 + i * 0.28, 0.2, q * 1.72],
            [-4.2 + i * 0.28, 0.2, q * 1.72],
            [-4.2 + i * 0.28, 0.95, q * 1.71],
            [-3.92 + i * 0.28, 0.95, q * 1.71],
          ));
    }
    T.color('#4a2360').box(0, 1.33, 0, 8.2, 0.06, 3.2);
    T.color('#f1ead8');
    const sk = (th, ph) => {
      const c = Math.cos(ph),
        y = Math.sin(ph),
        x = Math.cos(th) * c,
        z = Math.sin(th) * c;
      let r = 1.35;
      if (y < -0.1) r *= 1 - 0.24 * smooth(-0.1, -1, y);
      const fr = Math.max(0, x);
      r -=
        0.32 * gs(y - 0.05, 0.17) * gs(z - 0.36, 0.19) * (fr > 0.3 ? 1 : 0) +
        0.32 * gs(y - 0.05, 0.17) * gs(z + 0.36, 0.19) * (fr > 0.3 ? 1 : 0);
      r -= 0.2 * gs(y + 0.27, 0.09) * gs(z, 0.1) * (fr > 0.4 ? 1 : 0);
      r += 0.09 * gs(y + 0.15, 0.1) * (gs(z - 0.6, 0.16) + gs(z + 0.6, 0.16)) * (fr > 0.2 ? 1 : 0);
      return [0.4 + x * r, 2.75 + y * r * 1.05, z * r * 0.86];
    };
    const rows = [];
    for (let j = 0; j <= 36; j++) {
      const row = [];
      for (let i = 0; i <= 56; i++) row.push(sk(((i / 56) * 2 - 1) * PI, lerp(-PI / 2, PI / 2, j / 36)));
      rows.push(row);
    }
    T.grid(rows, {
      wrap: 1,
      cf: (j, i, p) => {
        const x = p[0] - 0.4,
          y = (p[1] - 2.75) / 1.4,
          z = p[2] / 1.16;
        if (x > 0.4 && gs(y - 0.05, 0.13) * gs(Math.abs(z) - 0.38, 0.14) > 0.5) return [0.01, 0.008, 0.012];
        if (x > 0.5 && y < -0.45 && y > -0.62 && Math.abs(z) < 0.5)
          return Math.abs(Math.sin(z * 26)) > 0.82 || Math.abs(y + 0.535) < 0.02 ? [0.03, 0.02, 0.03] : lin('#f1ead8');
        return lin('#f1ead8');
      },
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 11 - 0.5) * PI * 1.15;
      T.color(['#e0218a', '#f0a020', '#d6303a'][i % 3]);
      for (let k = 0; k < 7; k++) {
        const w = (k / 7) * TAU;
        T.sph(
          0.62,
          3.55 + Math.cos(a) * 0.62 + Math.sin(w) * 0.12,
          Math.sin(a) * 1.12 + Math.cos(w) * 0.12,
          0.07,
          0.1,
          0.1,
          7,
          5,
        );
      }
      T.color('#ffe28a').sph(0.7, 3.55 + Math.cos(a) * 0.62, Math.sin(a) * 1.12, 0.06, 0.07, 0.07, 7, 5);
    }
    for (let i = 0; i < 40; i++) {
      T.color(['#f0a020', '#e8781a', '#e0218a'][i % 3]).sph(
        -4 + i * 0.205,
        1.42,
        (i % 2 ? 1 : -1) * 1.45,
        0.13,
        0.1,
        0.13,
        7,
        5,
      );
    }
    for (let i = 0; i < 14; i++) {
      v.lampF.sph(-3.8 + i * 0.58, 1.0, 1.75, 0.05, 0.05, 0.05, 7, 5);
      v.lampF.sph(-3.8 + i * 0.58, 1.0, -1.75, 0.05, 0.05, 0.05, 7, 5);
    }
  },
  jetski: (v) => {
    hull(v, 2.9, 1.02, 0.42, { h: 0.34, st: '#1a1a1d', fl: 0.3 });
    const P = v.paint.color(WHITE);
    P.loft(
      [
        { c: [-0.9, 0.46, 0], rx: 0.2, rz: 0.12 },
        { c: [-0.2, 0.52, 0], rx: 0.24, rz: 0.16 },
        { c: [0.5, 0.6, 0], rx: 0.32, rz: 0.22 },
        { c: [1.0, 0.52, 0], rx: 0.22, rz: 0.14 },
        { c: [1.3, 0.42, 0], rx: 0.08, rz: 0.05 },
      ],
      14,
      { ax: 'x', cap: 1 },
    );
    v.trim.color('#17181a').rbox(-0.45, 0.72, 0, 1.1, 0.16, 0.34, 0.5, 7);
    v.trim.tube(
      [
        [0.42, 1.0, -0.34],
        [0.5, 0.98, 0],
        [0.42, 1.0, 0.34],
      ],
      0.02,
      7,
    );
    v.trim.rbox(0.5, 0.86, 0, 0.24, 0.24, 0.22, 0.5, 6);
    v.glass.quad([0.72, 0.84, 0.24], [0.72, 0.84, -0.24], [0.6, 1.08, -0.18], [0.6, 1.08, 0.18]);
    v.seat = [-0.4, 0.84, 0];
  },
  speedboat: (v) => {
    hull(v, 6.4, 2.2, 0.8, { h: 0.72, fl: 0.24, st: '#1f3f6a', dc: '#cfc6b4' });
    const T = v.trim;
    for (const q of [1, -1])
      for (const x of [-0.3, -1.5]) {
        T.color('#e9e3d4').rbox(x, 0.55, q * 0.5, 0.6, 0.3, 0.6, 0.4, 6);
        T.rbox(x - 0.28, 0.9, q * 0.5, 0.14, 0.55, 0.58, 0.4, 6);
      }
    v.paint.color(WHITE);
    const dk = [];
    for (let j = 0; j <= 6; j++) {
      const x = lerp(0.7, 3.1, j / 6),
        u = (x + 3.2) / 6.4,
        f = smooth(0.45, 1, u),
        w = 1.1 * (1 - Math.pow(f, 1.7) * 0.985) * 0.95,
        y = 0.75 + 0.22 * f * f;
      dk.push([-1, -0.5, 0, 0.5, 1].map((k) => [x, y + 0.07 * (1 - k * k), k * w]));
    }
    v.paint.grid(dk, {});
    const g = [];
    for (let j = 0; j <= 2; j++)
      g.push(
        [...Array(9)].map((_, i) => {
          const a = (i / 8 - 0.5) * 2.2;
          return [0.62 + Math.cos(a) * 0.42 - j * 0.14, 0.8 + j * 0.2, Math.sin(a) * (1.0 - j * 0.05)];
        }),
      );
    v.glass.grid(g, {});
    v.glass.grid(g, { flip: 1 });
    T.color('#17181a').rbox(0.45, 0.75, 0.5, 0.3, 0.3, 0.6, 0.4, 6);
    v.metal.color('#d0d4d8').tube(
      [
        [1.6, 1.1, -0.62],
        [2.8, 1.16, -0.18],
        [3.0, 1.17, 0],
        [2.8, 1.16, 0.18],
        [1.6, 1.1, 0.62],
      ],
      0.018,
      6,
    );
    for (const q of [-0.4, 0.4]) {
      T.color('#1b1c1f').rbox(-3.42, 0.95, q, 0.5, 0.62, 0.36, 0.4, 7);
      v.metal.color('#55585c').box(-3.4, 0.4, q, 0.16, 0.7, 0.12);
    }
    v.seat = [-0.35, 0.66, 0.5];
  },
  glassboat: (v) => {
    hull(v, 7.2, 2.9, 0.8, { h: 0.8, fl: 0.3, st: '#e8b93a', dc: '#7fc8d4' });
    const T = v.trim;
    for (const x of [-2.4, 0, 1.6])
      for (const q of [1, -1])
        v.metal.color('#d9dcdf').tube(
          [
            [x, 0.8, q * 1.2],
            [x, 2.4, q * 1.15],
          ],
          0.03,
          7,
        );
    for (let i = 0; i < 10; i++) {
      T.color(i % 2 ? '#f6f1e4' : '#e0523a').box(-2.55 + i * 0.46, 2.46, 0, 0.46, 0.05, 2.7);
    }
    for (const q of [1, -1])
      for (let i = 0; i < 4; i++) T.color('#d8a25a').rbox(-2 + i * 0.95, 0.56, q * 0.95, 0.7, 0.09, 0.5, 0.3, 5);
    T.color('#2a2c2e').rbox(1.7, 0.85, 0, 0.4, 0.8, 0.7, 0.3, 6);
    v.seat = [1.2, 0.6, 0];
  },
  airboat: (v) => {
    hull(v, 5.6, 2.4, 0.5, { h: 0.4, fl: 0.3, sheer: 0.3, st: '#2a1a22', dc: '#b9a48a' });
    const M = v.metal.color('#4b4e52'),
      T = v.trim;
    M.rbox(-1.55, 1.25, 0, 0.9, 0.6, 0.6, 0.3, 7);
    for (const q of [1, -1]) {
      M.tube(
        [
          [-1.2, 0.35, q * 0.6],
          [-1.55, 1.0, q * 0.3],
        ],
        0.04,
        7,
      );
      M.tube(
        [
          [-2.1, 0.35, q * 0.6],
          [-1.6, 1.0, q * 0.3],
        ],
        0.04,
        7,
      );
      T.color('#26282b').rbox(-1.55, 1.42, q * 0.36, 0.6, 0.16, 0.14, 0.3, 6);
    }
    M.color('#c9ccd0');
    const ring = (r, x) => {
      const p = [];
      for (let i = 0; i <= 30; i++) {
        const a = (i / 30) * TAU;
        p.push([x, 1.55 + Math.cos(a) * r, Math.sin(a) * r]);
      }
      M.tube(p, 0.022, 6, 0);
    };
    for (const x of [-2.05, -2.5]) {
      for (const r of [0.4, 0.75, 1.12]) ring(r, x);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        M.tube(
          [
            [x, 1.55, 0],
            [x, 1.55 + Math.cos(a) * 1.12, Math.sin(a) * 1.12],
          ],
          0.009,
          4,
          0,
        );
      }
    }
    for (const q of [1, -1]) v.paint.color(WHITE).box(-2.85, 1.55, q * 0.35, 0.5, 1.5, 0.05);
    M.color('#3b3d40');
    for (const q of [0.35, -0.35])
      M.tube(
        [
          [-0.5, 0.35, q],
          [-0.75, 1.1, q],
        ],
        0.03,
        7,
      );
    T.color('#e8dcc4').rbox(-0.72, 1.2, 0, 0.6, 0.14, 0.75, 0.4, 7);
    T.rbox(-0.98, 1.6, 0, 0.14, 0.75, 0.72, 0.4, 7);
    v.seat = [-0.72, 1.24, 0];
    T.color('#ece3c8');
    T.loft(
      [
        { c: [1.9, 0.72, 0], rx: 0.24, rz: 0.16 },
        { c: [2.3, 0.76, 0], rx: 0.26, rz: 0.18 },
        { c: [2.55, 0.7, 0], rx: 0.17, rz: 0.1 },
        { c: [3.1, 0.68, 0], rx: 0.13, rz: 0.06 },
        { c: [3.35, 0.67, 0], rx: 0.1, rz: 0.05 },
      ],
      12,
      { ax: 'x', cap: 1 },
    );
    T.color('#0f0d0c');
    for (const q of [1, -1]) {
      T.sph(2.28, 0.88, q * 0.14, 0.07, 0.05, 0.06, 8, 6);
      T.color('#f7f2df');
      for (let i = 0; i < 8; i++) T.cyl(2.55 + i * 0.1, 0.57, q * (0.15 - i * 0.006), 0.002, 0.015, 0.06, 5);
      T.color('#0f0d0c');
    }
    v.rot = { k: 'prop', p: [-2.28, 1.55, 0], r: 1.02, ax: 'x' };
  },
  minisub: (v) => {
    const P = v.paint.color(WHITE);
    P.loft(
      [
        { c: [-2.4, 0.35, 0], rx: 0.1, rz: 0.1 },
        { c: [-2.1, 0.35, 0], rx: 0.5, rz: 0.5 },
        { c: [-1.2, 0.35, 0], rx: 0.9, rz: 0.85 },
        { c: [0.6, 0.35, 0], rx: 0.95, rz: 0.9 },
        { c: [1.7, 0.35, 0], rx: 0.75, rz: 0.72 },
        { c: [2.25, 0.35, 0], rx: 0.3, rz: 0.3 },
      ],
      22,
      { ax: 'x', cap: 1 },
    );
    P.cyl(-0.1, 1.1, 0, 0.55, 0.5, 0.5, 18);
    v.glass.sph(-0.1, 1.6, 0, 0.5, 0.42, 0.5, 20, 12);
    v.metal.color('#2c2f33').lathe(
      [
        [0.52, 1.56],
        [0.56, 1.6],
        [0.52, 1.64],
      ],
      20,
      -0.1,
      0,
      0,
    );
    for (const q of [1, -1]) {
      v.metal.color('#c9a24a').with(M4.mul(M4.t(0.9, 0.4, q * 0.86), M4.rx(PI / 2)), () =>
        v.metal.lathe(
          [
            [0.2, -0.05],
            [0.28, 0],
            [0.2, 0.05],
          ],
          16,
        ),
      );
      P.box(-1.9, 0.35, q * 0.8, 0.7, 0.06, 0.7);
      v.lampF.sph(1.95, 0.85, q * 0.35, 0.1, 0.12, 0.12, 10, 8);
    }
    P.box(-1.95, 1.0, 0, 0.6, 0.8, 0.06);
    v.rot = { k: 'prop', p: [-2.5, 0.35, 0], r: 0.42, ax: 'x' };
  },
  yacht: (v) => {
    hull(v, 13.2, 3.9, 1.7, { h: 1.5, fl: 1.1, sheer: 0.45, st: '#20304a', dc: '#b98a5a' });
    const P = v.paint.color(WHITE),
      T = v.trim;
    const dk = (y, x0, x1, w, h) => {
      P.loft(
        [
          { c: [x0, y + h / 2, 0], rx: w * 0.9, rz: h / 2, e: 0.35 },
          { c: [lerp(x0, x1, 0.15), y + h / 2, 0], rx: w, rz: h / 2, e: 0.35 },
          { c: [lerp(x0, x1, 0.75), y + h / 2, 0], rx: w * 0.92, rz: h / 2, e: 0.4 },
          { c: [x1, y + h * 0.32, 0], rx: w * 0.45, rz: h * 0.22, e: 0.5 },
        ],
        20,
        { ax: 'x', cap: 1 },
      );
      for (const q of [1, -1])
        v.glass.grid(
          [0, 1].map((j) =>
            [...Array(8)].map((_, i) => {
              const u = i / 7;
              return [
                lerp(x0 + 0.4, lerp(x0, x1, 0.8), u),
                y + h * (0.42 + 0.34 * j),
                q * (w * lerp(1.0, 0.93, u) + 0.012),
              ];
            }),
          ),
          { flip: q > 0 ? 0 : 1 },
        );
    };
    dk(1.45, -4.6, 2.6, 1.6, 1.3);
    dk(2.75, -3.6, 1.2, 1.35, 1.15);
    P.box(-1.2, 4.1, 0, 0.12, 0.6, 2.4);
    P.box(-1.1, 4.42, 0, 0.9, 0.08, 2.5);
    v.metal.color('#d9dcdf').tube(
      [
        [1.8, 2.55, -1.3],
        [5.2, 2.65, -0.6],
        [6.3, 2.7, 0],
        [5.2, 2.65, 0.6],
        [1.8, 2.55, 1.3],
      ],
      0.025,
      6,
    );
    for (let i = 0; i < 6; i++)
      for (const q of [1, -1])
        v.metal.tube(
          [
            [2 + i * 0.75, 2.0, q * (1.27 - i * 0.13)],
            [2 + i * 0.75, 2.58, q * (1.27 - i * 0.13)],
          ],
          0.015,
          5,
        );
    T.color('#e8a03a');
    for (let i = 0; i < 3; i++) T.rbox(-5.4, 1.4, -1 + i, 1.1, 0.2, 0.55, 0.4, 5);
    v.seat = [0.6, 2.9, 0];
  },
  narcosub: (v) => {
    const P = v.paint.color(WHITE);
    P.loft(
      [
        { c: [-5.3, 0.1, 0], rx: 0.2, rz: 0.2 },
        { c: [-4.6, 0.1, 0], rx: 0.9, rz: 0.6 },
        { c: [-2, 0.1, 0], rx: 1.3, rz: 0.8 },
        { c: [2.5, 0.1, 0], rx: 1.3, rz: 0.8 },
        { c: [4.6, 0.15, 0], rx: 0.8, rz: 0.55 },
        { c: [5.4, 0.2, 0], rx: 0.15, rz: 0.15 },
      ],
      20,
      { ax: 'x', cap: 1 },
    );
    P.rbox(-0.6, 1.2, 0, 2.0, 1.1, 1.1, 0.4, 8);
    v.glass.box(0.41, 1.4, 0, 0.03, 0.3, 0.8);
    v.trim.color('#17181a').tube(
      [
        [-1.2, 1.6, 0.2],
        [-1.2, 2.6, 0.2],
        [-1.0, 2.7, 0.2],
      ],
      0.05,
      7,
    );
    v.trim.color('#7a4a30');
    for (let i = 0; i < 9; i++)
      v.trim.box(-3.5 + i * 0.8, 0.86 + ((0.01 * i) % 2), ((i % 3) - 1) * 0.4, 0.5, 0.02, 0.3);
  },
  biplane: (v) => {
    const P = v.paint.color(WHITE);
    P.loft(
      [
        { c: [-3.0, 1.35, 0], rx: 0.08, rz: 0.16 },
        { c: [-2.2, 1.3, 0], rx: 0.22, rz: 0.3 },
        { c: [-0.6, 1.2, 0], rx: 0.42, rz: 0.46 },
        { c: [1.2, 1.15, 0], rx: 0.48, rz: 0.5 },
        { c: [2.1, 1.15, 0], rx: 0.5, rz: 0.52 },
        { c: [2.5, 1.15, 0], rx: 0.38, rz: 0.4 },
      ],
      18,
      { ax: 'x', cap: 1 },
    );
    const wing = (y, x, c, span, col) => {
      const g = v.paint.color(col);
      const pr = [
        [0.5, 0],
        [0.38, 0.06],
        [0.1, 0.085],
        [-0.25, 0.05],
        [-0.5, 0],
        [-0.25, -0.03],
        [0.1, -0.045],
        [0.38, -0.03],
        [0.5, 0],
      ];
      const rows = [];
      for (let j = 0; j <= 10; j++) {
        const z = lerp(-span / 2, span / 2, j / 10),
          e = 1 - Math.pow(Math.abs(j / 5 - 1), 8) * 0.35;
        rows.push(pr.map((p) => [x + p[0] * c * e, y + p[1] * c * e + Math.abs(z) * 0.03, z]));
      }
      g.grid(rows, {});
      for (const e of [0, 10]) {
        const r = rows[e],
          c0 = r.map(() => [x, y + Math.abs(rows[e][0][2]) * 0.03, rows[e][0][2]]);
        g.grid(e ? [r, c0] : [c0, r], {});
      }
    };
    wing(0.85, 0.85, 1.15, 7.0, '#c81d2e');
    wing(2.35, 1.1, 1.15, 7.6, '#c81d2e');
    v.paint.color('#f4efe2');
    for (const z of [-2.6, 2.6]) v.paint.box(1.1, 2.52, z, 1.0, 0.012, 0.5);
    v.metal.color('#8d7a5a');
    for (const z of [-2.7, 2.7])
      for (const x of [0.6, 1.25])
        v.metal.tube(
          [
            [x, 0.92, z],
            [x + 0.15, 2.4, z],
          ],
          0.028,
          6,
        );
    for (const z of [-0.45, 0.45])
      v.metal.tube(
        [
          [1.1, 1.5, z * 0.8],
          [1.2, 2.35, z],
        ],
        0.025,
        6,
      );
    v.metal.color('#b9bcc0').tube(
      [
        [0.6, 0.95, -2.7],
        [1.4, 2.4, -0.5],
      ],
      0.007,
      4,
    );
    v.metal.tube(
      [
        [0.6, 0.95, 2.7],
        [1.4, 2.4, 0.5],
      ],
      0.007,
      4,
    );
    const f = v.paint.color('#c81d2e');
    f.box(-2.75, 1.45, 0, 0.7, 0.05, 2.3);
    f.with(M4.t(-2.8, 1.9, 0), () => f.box(0, 0, 0, 0.75, 1.0, 0.06, { taper: 0.7 }));
    for (const q of [1, -1]) {
      v.metal.color('#5a5d60').tube(
        [
          [1.3, 0.8, q * 0.25],
          [1.4, 0.35, q * 0.7],
        ],
        0.035,
        6,
      );
      v.wh.push({ p: [1.4, 0.32, q * 0.75], r: 0.32, w: 0.14, st: 'steel' });
    }
    v.trim.color('#1b1512').sph(-0.35, 1.62, 0, 0.4, 0.1, 0.3, 14, 6);
    v.glass.quad([0.12, 1.6, 0.28], [0.12, 1.6, -0.28], [0.0, 1.95, -0.22], [0.0, 1.95, 0.22]);
    v.metal.color('#3a3c40').cyl(2.45, 1.15, 0, 0.001, 0.001, 0.001, 3);
    v.trim.color('#26282b');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      v.trim.with(M4.mul(M4.t(2.45, 1.15 + Math.cos(a) * 0.26, Math.sin(a) * 0.26), M4.rz(-PI / 2)), () =>
        v.trim.cyl(0, -0.1, 0, 0.07, 0.07, 0.2, 8),
      );
    }
    v.rot = { k: 'prop', p: [2.72, 1.15, 0], r: 1.15, ax: 'x' };
    v.seat = [-0.4, 1.02, 0];
  },
  heli: (v) => {
    const P = v.paint.color(WHITE);
    P.loft(
      [
        { c: [-1.6, 1.75, 0], rx: 0.32, rz: 0.42 },
        { c: [-0.9, 1.5, 0], rx: 0.78, rz: 0.82 },
        { c: [0.2, 1.38, 0], rx: 0.95, rz: 0.92 },
        { c: [1.1, 1.3, 0], rx: 0.88, rz: 0.82 },
        { c: [1.8, 1.15, 0], rx: 0.6, rz: 0.52 },
        { c: [2.25, 1.0, 0], rx: 0.18, rz: 0.18 },
      ],
      22,
      { ax: 'x', cap: 1 },
    );
    v.glass.loft(
      [
        { c: [0.5, 1.62, 0], rx: 0.955, rz: 0.74 },
        { c: [1.15, 1.48, 0], rx: 0.9, rz: 0.72 },
        { c: [1.75, 1.26, 0], rx: 0.63, rz: 0.5 },
        { c: [2.12, 1.1, 0], rx: 0.3, rz: 0.24 },
      ],
      22,
      { ax: 'x', cap: 1 },
    );
    P.loft(
      [
        { c: [-1.4, 1.95, 0], rx: 0.26, rz: 0.3 },
        { c: [-4.2, 2.15, 0], rx: 0.1, rz: 0.12 },
      ],
      12,
      { ax: 'x', cap: 1 },
    );
    P.box(-4.25, 2.55, 0, 0.55, 1.1, 0.07);
    P.box(-3.7, 2.15, 0, 0.45, 0.05, 1.3);
    P.rbox(-0.3, 2.35, 0, 1.5, 0.5, 0.8, 0.5, 7);
    v.metal.color('#3a3c40').cyl(-0.2, 2.5, 0, 0.08, 0.06, 0.5, 10);
    for (const q of [1, -1]) {
      v.metal.tube(
        [
          [-1.6, 0.12, q * 0.95],
          [1.5, 0.12, q * 0.95],
          [1.9, 0.28, q * 0.95],
        ],
        0.05,
        7,
      );
      for (const x of [-0.8, 0.9])
        v.metal.tube(
          [
            [x, 0.8, q * 0.55],
            [x, 0.12, q * 0.95],
          ],
          0.04,
          6,
        );
      v.trim.color('#17181a').rbox(0.1, 0.75, q * 1.05, 1.1, 0.2, 0.2, 0.5, 6);
      v.metal.with(M4.mul(M4.t(0.6, 0.75, q * 1.05), M4.rz(-PI / 2)), () => v.metal.cyl(0, 0, 0, 0.04, 0.04, 0.6, 8));
    }
    v.lampF.sph(2.1, 0.8, 0, 0.1, 0.1, 0.1, 10, 8);
    v.rot = { k: 'rotor', p: [-0.2, 3.02, 0], r: 4.6, ax: 'y', tail: [-4.25, 2.75, 0.12] };
  },
  jetpack: (v) => {
    const P = v.paint.color(WHITE);
    for (const q of [1, -1]) {
      P.loft(
        [
          { c: [-0.28, 0.95, q * 0.17], rx: 0.07, rz: 0.07 },
          { c: [-0.28, 1.05, q * 0.17], rx: 0.12, rz: 0.12 },
          { c: [-0.28, 1.55, q * 0.17], rx: 0.12, rz: 0.12 },
          { c: [-0.28, 1.7, q * 0.17], rx: 0.03, rz: 0.03 },
        ],
        14,
        { cap: 1 },
      );
      v.metal.color('#3a3c40').cyl(-0.28, 0.8, q * 0.17, 0.12, 0.07, 0.17, 14);
      v.trim.color('#d81f6a').box(-0.28, 1.4, q * 0.17, 0.25, 0.08, 0.25);
      v.metal.tube(
        [
          [-0.2, 1.1, q * 0.3],
          [0.1, 1.02, q * 0.38],
          [0.38, 1.05, q * 0.36],
        ],
        0.022,
        7,
      );
    }
    v.trim.color('#17181a').rbox(-0.2, 1.3, 0, 0.14, 0.5, 0.4, 0.4, 6);
    v.seat = [0, 0.0, 0];
    v.stand = 1;
  },
  drone: (v) => {
    const P = v.paint.color(WHITE),
      M = v.metal.color('#2b2d31');
    P.rbox(0, 0.75, 0, 1.2, 0.4, 0.9, 0.5, 8);
    v.trim.color('#d9661a').rbox(0, 0.35, 0, 0.8, 0.45, 0.7, 0.2, 6);
    for (const a of [1, -1])
      for (const b of [1, -1]) {
        M.tube(
          [
            [a * 0.4, 0.75, b * 0.3],
            [a * 1.1, 0.85, b * 1.1],
          ],
          0.05,
          7,
        );
        M.cyl(a * 1.1, 0.78, b * 1.1, 0.12, 0.1, 0.18, 12);
        const p = [];
        for (let i = 0; i <= 20; i++) {
          const w = (i / 20) * TAU;
          p.push([a * 1.1 + Math.cos(w) * 0.6, 0.95, b * 1.1 + Math.sin(w) * 0.6]);
        }
        M.tube(p, 0.018, 5, 0);
      }
    v.lampF.sph(0.6, 0.78, 0, 0.05, 0.08, 0.08, 10, 6);
    v.rot = { k: 'quad', p: [1.1, 0.98, 1.1], r: 0.55, ax: 'y' };
  },
  loco: (v) => {
    const P = v.paint.color(WHITE),
      M = v.metal,
      T = v.trim;
    railWheels(v, 8.6);
    T.color('#17181a').box(0, 0.95, 0, 8.8, 0.35, 2.5);
    P.loft(
      [
        { c: [-0.7, 2.2, 0], rx: 1.05, rz: 1.05 },
        { c: [3.6, 2.2, 0], rx: 1.05, rz: 1.05 },
      ],
      26,
      { ax: 'x', cap: 1 },
    );
    M.color('#c9a24a');
    for (const x of [-0.2, 1.2, 2.6, 3.55])
      M.with(M4.mul(M4.t(x, 2.2, 0), M4.rz(PI / 2)), () =>
        M.lathe(
          [
            [1.065, -0.05],
            [1.085, 0],
            [1.065, 0.05],
          ],
          26,
        ),
      );
    T.color('#1b1c1f').cyl(3.65, 1.2, 0, 0.0, 0.0, 0.001, 3);
    T.cyl(3.0, 3.15, 0, 0.2, 0.32, 0.9, 16);
    M.cyl(1.4, 3.15, 0, 0.3, 0.22, 0.45, 16);
    M.sph(1.4, 3.6, 0, 0.22, 0.16, 0.22, 14, 8);
    P.box(-2.6, 2.5, 0, 2.9, 2.8, 2.6);
    T.color('#17181a').box(-2.6, 4.0, 0, 3.3, 0.16, 2.9);
    for (const q of [1, -1]) {
      v.glass.quad(
        ...(q > 0
          ? [
              [-3.6, 2.7, 1.31],
              [-1.7, 2.7, 1.31],
              [-1.7, 3.6, 1.31],
              [-3.6, 3.6, 1.31],
            ]
          : [
              [-1.7, 2.7, -1.31],
              [-3.6, 2.7, -1.31],
              [-3.6, 3.6, -1.31],
              [-1.7, 3.6, -1.31],
            ]),
      );
      M.color('#8d9094').tube(
        [
          [-2.6, 0.75, q * 1.32],
          [2.8, 0.75, q * 1.32],
        ],
        0.06,
        7,
      );
    }
    T.color('#8a1f2a');
    for (let i = 0; i < 9; i++)
      T.tube(
        [
          [4.4, 1.0, -1 + i * 0.25],
          [4.95, 0.25, -1 + i * 0.25],
        ],
        0.035,
        5,
      );
    v.lampF.sph(4.4, 3.0, 0, 0.12, 0.24, 0.24, 14, 8);
  },
  boxcar: (v) => {
    const P = v.paint.color(WHITE),
      T = v.trim;
    railWheels(v, 8.4);
    T.color('#1b1c1f').box(0, 0.95, 0, 8.5, 0.3, 2.4);
    P.box(0, 2.55, 0, 8.4, 2.9, 2.7);
    P.color([0.8, 0.8, 0.8]);
    for (let i = 0; i < 15; i++) for (const q of [1, -1]) P.box(-4 + i * 0.57, 2.55, q * 1.37, 0.09, 2.85, 0.06);
    P.color(WHITE).box(0, 2.45, 1.42, 2.2, 2.5, 0.06);
    P.box(0, 2.45, -1.42, 2.2, 2.5, 0.06);
    v.metal.color('#8d9094').box(0, 4.05, 0, 8.5, 0.12, 2.8);
    v.metal.box(0, 4.14, 0, 8.0, 0.05, 0.6);
  },
};
function bed(v, x0, x1, w, y) {
  const T = v.trim.color('#161719');
  T.box((x0 + x1) / 2, y + 0.055, 0, x1 - x0, 0.02, w * 1.62);
  const P = v.paint.color(WHITE);
  for (const q of [1, -1]) P.rbox((x0 + x1) / 2, y + 0.13, q * w * 0.92, x1 - x0 + 0.08, 0.3, 0.11, 0.3, 6);
  P.rbox(x0 + 0.02, y + 0.13, 0, 0.08, 0.3, w * 1.85, 0.3, 6);
  v.metal.color('#c9cdd2').tube(
    [
      [x1 - 0.05, y + 0.1, -w * 0.84],
      [x1 - 0.05, y + 0.78, -w * 0.76],
      [x1 - 0.05, y + 0.78, w * 0.76],
      [x1 - 0.05, y + 0.1, w * 0.84],
    ],
    0.035,
    7,
  );
}
function lightbar(v, x, y, w) {
  v.trim.color('#141517').rbox(x, y, 0, 0.26, 0.05, w + 0.1, 0.4, 6);
  v.red.rbox(x, y + 0.07, -w * 0.27, 0.22, 0.11, w * 0.48, 0.4, 6);
  v.blue.rbox(x, y + 0.07, w * 0.27, 0.22, 0.11, w * 0.48, 0.4, 6);
  v.metal.color('#d0d4d8').box(x, y + 0.06, 0, 0.2, 0.1, 0.08);
}
function railWheels(v, L) {
  const M = v.metal.color('#55585c');
  for (const x of [-L * 0.36, -L * 0.24, L * 0.24, L * 0.36])
    for (const q of [1, -1])
      M.with(M4.mul(M4.t(x, 0.46, q * 0.95), M4.rx(PI / 2)), () => {
        M.cyl(0, -0.07, 0, 0.46, 0.46, 0.14, 18);
        M.cyl(0, -0.1, 0, 0.1, 0.1, 0.2, 10);
      });
  for (const x of [-L * 0.3, L * 0.3]) v.trim.color('#1d1f22').box(x, 0.62, 0, 2, 0.3, 2.1);
}
function boxVan(v, o) {
  const P = v.paint.color(WHITE),
    T = v.trim,
    w = o.w / 2,
    x2 = o.x2 || o.x1 + (o.bus ? 0.75 : 1.45);
  if (!o.nobox) {
    const y0 = o.y0,
      y1 = o.y1;
    P.loft(
      [
        { c: [o.x0, (y0 + y1) / 2, 0], rx: w * 0.97, rz: ((y1 - y0) / 2) * 0.985, e: 0.16 },
        { c: [o.x0 + 0.06, (y0 + y1) / 2, 0], rx: w, rz: (y1 - y0) / 2, e: 0.16 },
        { c: [o.x1 - 0.02, (y0 + y1) / 2, 0], rx: w, rz: (y1 - y0) / 2, e: 0.16 },
      ],
      40,
      { ax: 'x', cap: 1 },
    );
  }
  T.color('#0c0c0d').box((o.x0 + x2) / 2 - 0.3, 0.55, 0, x2 - o.x0 - 0.6, 0.3, o.w * 0.7);
  for (const x of o.wx)
    for (const q of [1, -1]) {
      v.wh.push({ p: [x, o.r, q * (w - 0.16)], r: o.r, w: 0.28, st: 'truck', f: x === Math.max(...o.wx) });
      T.color('#0a0a0b');
      const ar = [];
      for (let j = 0; j <= 12; j++) {
        const a = (j / 12) * PI;
        ar.push([
          [x + Math.cos(a) * o.r * 1.2, o.r + Math.sin(a) * o.r * 1.2, q * (w + 0.012)],
          [x + Math.cos(a) * o.r * 0.2, o.r + Math.sin(a) * o.r * 0.2, q * (w + 0.012)],
        ]);
      }
      T.grid(ar, { flip: q > 0 ? 1 : 0 });
    }
  if (o.bus) {
    for (const q of [1, -1]) {
      T.color('#101214');
      for (let i = 0; i < 8; i++) {
        const x = o.x0 + 0.55 + i * 0.83,
          a = [x - 0.34, 1.72, q * (w + 0.012)],
          b = [x + 0.34, 1.72, q * (w + 0.012)],
          c = [x + 0.34, 2.42, q * (w + 0.008)],
          d = [x - 0.34, 2.42, q * (w + 0.008)];
        q > 0 ? v.glass.quad(a, b, c, d) : v.glass.quad(b, a, d, c);
      }
      T.color('#1a1a1c');
      for (const y of [1.1, 1.4]) T.box((o.x0 + o.x1) / 2, y, q * (w + 0.008), o.x1 - o.x0, 0.05, 0.012);
    }
    P.rbox(o.x1 + 0.45, 1.25, 0, 1.0, 1.0, o.w * 0.8, 0.35, 7);
    const X = o.x1 + 0.012;
    v.glass.quad([X, 1.75, w * 0.86], [X, 1.75, -w * 0.86], [X, 2.62, -w * 0.82], [X, 2.62, w * 0.82]);
    for (const q of [1, -1]) {
      v.lampF.sph(o.x1 + 0.96, 1.15, q * 0.68, 0.05, 0.13, 0.13, 12, 8);
      v.lampR.rbox(o.x0 - 0.02, 1.1, q * 0.9, 0.06, 0.2, 0.2, 0.5, 6);
    }
    T.color('#0e0f11').rbox(o.x1 + 0.96, 1.2, 0, 0.04, 0.45, 0.95, 0.3, 6);
    T.rbox(o.x1 + 1.0, 0.62, 0, 0.16, 0.2, o.w * 0.95, 0.3, 6);
    v.seat = [o.x1 - 0.5, 1.05, -0.6];
    return;
  }
  // cab
  const X0 = o.x1 - 0.03,
    X1 = x2,
    Y = o.y1 > 2.6 ? 2.35 : o.y1;
  const cb = [
    [X0, Y, w * 0.93],
    [lerp(X0, X1, 0.42), Y, w * 0.92],
    [lerp(X0, X1, 0.76), 1.5, w * 0.965],
    [X1, 1.28, w * 0.93],
    [X1 + 0.03, 0.62, w * 0.93],
    [X0, 0.55, w * 0.95],
  ];
  const n = cb.length;
  for (const q of [1, -1]) {
    const c = [lerp(X0, X1, 0.45), 1.2, q * w * 0.96];
    for (let i = 0; i < n; i++) {
      const a = [cb[i][0], cb[i][1], q * cb[i][2]],
        b = [cb[(i + 1) % n][0], cb[(i + 1) % n][1], q * cb[(i + 1) % n][2]];
      q > 0 ? P.quad(c, c, b, a) : P.quad(c, c, a, b);
      const N2 = P.n.length;
      for (let k = N2 - 12; k < N2; k += 3) {
        P.n[k] = 0;
        P.n[k + 1] = 0.08;
        P.n[k + 2] = q;
      }
    }
    const a = [X0 + 0.14, 1.5, q * (w * 0.97 + 0.004)],
      b = [lerp(X0, X1, 0.7), 1.52, q * (w * 0.97 + 0.004)],
      d = [lerp(X0, X1, 0.42), Y - 0.13, q * (w * 0.935 + 0.006)],
      e2 = [X0 + 0.14, Y - 0.13, q * (w * 0.94 + 0.006)];
    q > 0 ? v.glass.quad(a, b, d, e2) : v.glass.quad(b, a, e2, d);
    T.color('#101113').tube(
      [
        [X0 + 0.08, 0.7, q * (w * 0.965)],
        [X0 + 0.08, 1.5, q * (w * 0.972)],
      ],
      0.008,
      4,
    );
    v.metal.color('#c9cdd2').rbox(X0 + 0.25, 1.36, q * (w * 0.975), 0.16, 0.03, 0.03, 0.5, 5);
    P.rbox(lerp(X0, X1, 0.72), 1.72, q * (w + 0.17), 0.1, 0.3, 0.18, 0.4, 6);
    T.box(lerp(X0, X1, 0.72), 1.58, q * (w + 0.06), 0.04, 0.03, 0.16);
    v.lampF.rbox(X1 + 0.03, 0.98, q * (w * 0.7), 0.08, 0.2, 0.3, 0.5, 7);
    v.lampR.rbox(o.nobox ? -3.36 : o.x0 - 0.02, 0.92, q * (w * 0.82), 0.06, 0.2, 0.16, 0.5, 6);
  }
  for (let i = 0; i < n; i++) {
    const a = cb[i],
      b = cb[(i + 1) % n];
    (i === 1 ? v.glass : P).quad([a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], -b[2]], [a[0], a[1], -a[2]]);
  }
  T.color('#0e0f11').rbox(X1 + 0.03, 0.98, 0, 0.05, 0.26, w * 0.9, 0.3, 6);
  v.metal.color('#c9cdd2');
  for (let i = 0; i < 4; i++) v.metal.box(X1 + 0.062, 0.9 + i * 0.055, 0, 0.01, 0.014, w * 0.85);
  T.color('#1b1c1f').rbox(X1 + 0.08, 0.6, 0, 0.16, 0.18, o.w * 0.96, 0.3, 6);
  T.color('#3a2c26').rbox(X0 + 0.35, 1.0, 0, 0.5, 0.18, w * 1.6, 0.4, 6);
  v.seat = [X0 + 0.38, 1.0, -w * 0.45];
}
const VGEO = {};
function vehGeo(k) {
  if (VGEO[k]) return VGEO[k];
  const v = new VB();
  (V3[k] || V3.sedan)(v);
  const r = v.done();
  r.sign = v.sign;
  r.stand = v.stand;
  const q = REAL[k]; // real models know where their driver sits
  if (q && q.seat) r.seat = [q.seat[2] * (q.k || 1), q.seat[1] * (q.k || 1), -q.seat[0] * (q.k || 1)];
  return (VGEO[k] = r);
}
const signC = {};
function vehSign(t, dark) {
  const k = t + (dark || '');
  if (signC[k]) return signC[k];
  const c = mk(512, 96),
    g = c.getContext('2d');
  g.font = '900 78px "Trebuchet MS",Impact,sans-serif';
  let f = 78;
  const w = g.measureText(t).width;
  if (w > 490) f *= 490 / w;
  g.font = '900 ' + f + 'px "Trebuchet MS",Impact,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (!dark) {
    g.lineWidth = 10;
    g.strokeStyle = '#1a1210';
    g.strokeText(t, 256, 50);
  }
  g.fillStyle = dark ? '#1d3557' : '#ffe9b0';
  g.fillText(t, 256, 50);
  return (signC[k] = new THREE.MeshStandardMaterial({
    map: ctex(c),
    transparent: true,
    roughness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  }));
}
class Veh3 {
  constructor(v) {
    this.k = v.m;
    this.col = v.col;
    const G = vehGeo(v.m),
      M = vmats();
    this.G = G;
    this.g = new THREE.Group();
    this.b = new THREE.Group();
    this.g.add(this.b);
    this.p = {};
    for (const k in G.g) {
      const m = new THREE.Mesh(G.g[k], k === 'paint' ? paint(v.col) : M[k]);
      m.castShadow = k === 'paint' || k === 'trim' || k === 'metal';
      m.receiveShadow = k !== 'glass';
      if (k === 'glass') m.renderOrder = 3;
      this.b.add(m);
      this.p[k] = m;
    }
    this.w = G.wh.map((w) => {
      const m = new THREE.Mesh(
        wheelGeo(w.r, w.w, w.st),
        M.wheel || (M.wheel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 })),
      );
      m.position.set(w.p[0] * U, w.p[1] * U, w.p[2] * U);
      m.castShadow = true;
      m.rotation.order = 'YXZ';
      this.g.add(m);
      m.f = w.f;
      m.r = w.r * U;
      return m;
    });
    if (G.sign) {
      const s = G.sign,
        q = new THREE.PlaneGeometry(s.w * U, s.h * U);
      for (const k of s.both ? [1, -1] : [1]) {
        const m = new THREE.Mesh(q, vehSign(s.t, s.dark));
        m.position.set(s.x * U, s.y * U, s.z * U * k + k * 0.12);
        if (k < 0) m.rotation.y = PI;
        this.b.add(m);
      }
    }
    if (G.rot) {
      const b = new GB();
      b.at(M4.s(U));
      b.color('#1d1f22');
      const r = G.rot.r;
      if (G.rot.ax === 'y')
        for (let i = 0; i < (G.rot.k === 'rotor' ? 4 : 2); i++)
          b.with(M4.ry((i * PI) / (G.rot.k === 'rotor' ? 2 : 1)), () => b.box(r / 2, 0, 0, r, 0.03, r * 0.055));
      else for (let i = 0; i < 2; i++) b.with(M4.rx(i * PI), () => b.box(0, r / 2, 0, 0.03, r, r * 0.13));
      const geo = b.geo();
      if (!M.rotor) M.rotor = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
      const ps =
        G.rot.k === 'quad'
          ? [
              [1.1, 0.98, 1.1],
              [-1.1, 0.98, 1.1],
              [1.1, 0.98, -1.1],
              [-1.1, 0.98, -1.1],
            ]
          : [G.rot.p];
      this.r = ps.map((p) => {
        const m = new THREE.Mesh(geo, M.rotor);
        m.position.set(p[0] * U, p[1] * U, p[2] * U);
        this.b.add(m);
        return m;
      });
      if (!M.disc)
        M.disc = new THREE.MeshBasicMaterial({
          color: 0x888c92,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
      this.ds = ps.map((p) => {
        const m = new THREE.Mesh(new THREE.CircleGeometry(r * U, 28), M.disc);
        m.position.set(p[0] * U, p[1] * U, p[2] * U);
        if (G.rot.ax === 'y') m.rotation.x = -PI / 2;
        else m.rotation.y = PI / 2;
        this.b.add(m);
        return m;
      });
    }
    this.sp = 0;
  }
  kill() {
    if (this.dead) return;
    this.dead = 1;
    const d = paint('#000000', 1);
    for (const k in this.p) this.p[k].material = d;
    if (this.p.glass) this.p.glass.visible = false;
    for (const w of this.w) w.rotation.z = 0.2;
  }
}
