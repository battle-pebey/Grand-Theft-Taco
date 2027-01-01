'use strict';
/* ---------- buildings ---------- */
const SIGNS = [];
let SGC = null;
function signUV(t, col, bg) {
  const k = t + col;
  let i = SIGNS.findIndex((s) => s.k === k);
  if (i < 0) {
    if (SIGNS.length >= 256) i = SIGNS.length - 1;
    else {
      i = SIGNS.length;
      SIGNS.push({ k });
      if (!SGC) {
        SGC = mk(2048, 4096);
        SGC.g = SGC.getContext('2d');
        SGC.g.fillStyle = '#111';
        SGC.g.fillRect(0, 0, 2048, 4096);
      }
      const g = SGC.g,
        x = (i % 4) * 512,
        y = (i >> 2) * 64;
      g.fillStyle = bg || '#14100f';
      g.fillRect(x, y, 512, 64);
      g.strokeStyle = col;
      g.lineWidth = 3;
      g.strokeRect(x + 5, y + 5, 502, 54);
      let f = 42;
      g.font = `900 ${f}px "Trebuchet MS",Impact,sans-serif`;
      const w = g.measureText(t).width;
      if (w > 480) f *= 480 / w;
      g.font = `900 ${f}px "Trebuchet MS",Impact,sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = col;
      g.fillText(t, x + 256, y + 34);
    }
  }
  return [
    (i % 4) * 0.25 + 0.002,
    1 - ((i >> 2) + 1) / 64 + 0.0005,
    ((i % 4) + 1) * 0.25 - 0.002,
    1 - (i >> 2) / 64 - 0.0005,
  ];
}
const NEONC = ['#ff4f9a', '#35e0e8', '#ffb52e', '#8dff7a', '#ff6a4a'];
class Bld {
  constructor(A, P, S) {
    this.A = A;
    this.P = P;
    this.S = S;
  }
  wall(x0, z0, x1, z1, y0, h, o = {}) {
    // wall runs from (x0,z0) to (x1,z1); outside is on the right-hand side when walking that way reversed
    const L = dist(x0, z0, x1, z1),
      n = o.n || Math.max(1, Math.round(L / (o.bay || 44))),
      fl = o.fl || Math.max(1, Math.round(h / (o.fh || 43))),
      A = this.A;
    for (let f = 0; f < fl; f++)
      for (let i = 0; i < n; i++) {
        const u0 = i / n,
          u1 = (i + 1) / n,
          a = lerp(x0, x1, u0),
          b = lerp(z0, z1, u0),
          c = lerp(x0, x1, u1),
          d = lerp(z0, z1, u1),
          ya = y0 + (f * h) / fl,
          yb = ya + h / fl;
        A.quad(
          [a, ya, b],
          [c, ya, d],
          [c, yb, d],
          [a, yb, b],
          tuv(typeof o.t === 'function' ? o.t(f, i, n, fl) : o.t || 'plain'),
        );
      }
  }
  boxT(x, z, w, d, y0, h, o = {}) {
    const X = x + w,
      Z = z + d;
    this.wall(x, Z, X, Z, y0, h, o);
    this.wall(X, Z, X, z, y0, h, o);
    this.wall(X, z, x, z, y0, h, o);
    this.wall(x, z, x, Z, y0, h, o);
    if (o.top !== 0) this.flat(x, z, w, d, y0 + h, o.top || 'roofF', o.ts);
  }
  flat(x, z, w, d, y, t = 'roofF', ts = 80) {
    const nx = Math.max(1, Math.round(w / ts)),
      nz = Math.max(1, Math.round(d / ts));
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++)
        this.A.quad(
          [x + (i * w) / nx, y, z + ((j + 1) * d) / nz],
          [x + ((i + 1) * w) / nx, y, z + ((j + 1) * d) / nz],
          [x + ((i + 1) * w) / nx, y, z + (j * d) / nz],
          [x + (i * w) / nx, y, z + (j * d) / nz],
          tuv(t),
        );
  }
  hip(x, z, w, d, y, h, ov = 6, t = 'roofT') {
    x -= ov;
    z -= ov;
    w += ov * 2;
    d += ov * 2;
    const A = this.A,
      long = w >= d,
      i = Math.min(w, d) / 2,
      R1 = long ? [x + i, z + d / 2] : [x + w / 2, z + i],
      R2 = long ? [x + w - i, z + d / 2] : [x + w / 2, z + d - i];
    const c = [
        [x, z + d],
        [x + w, z + d],
        [x + w, z],
        [x, z],
      ],
      P = (q) => [q[0], y, q[1]],
      T = (q) => [q[0], y + h, q[1]];
    const strip = (a, b, rb, ra) => {
      const L = dist(...a, ...b),
        n = Math.max(1, Math.round(L / 50)),
        v = 2;
      for (let j = 0; j < v; j++)
        for (let k = 0; k < n; k++) {
          const q = (u, s) => {
            const p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)],
              r = [lerp(ra[0], rb[0], u), lerp(ra[1], rb[1], u)];
            return [lerp(p[0], r[0], s), y + h * s, lerp(p[1], r[1], s)];
          };
          A.quad(q(k / n, j / v), q((k + 1) / n, j / v), q((k + 1) / n, (j + 1) / v), q(k / n, (j + 1) / v), tuv(t));
        }
    };
    if (long) {
      strip(c[0], c[1], R2, R1);
      strip(c[2], c[3], R1, R2);
      strip(c[1], c[2], R2, R2);
      strip(c[3], c[0], R1, R1);
    } else {
      strip(c[0], c[1], R2, R2);
      strip(c[1], c[2], R1, R2);
      strip(c[2], c[3], R1, R1);
      strip(c[3], c[0], R2, R1);
    }
    this.P.color(lin('#6b4a35')).box(x + w / 2, y - 1.5, z + d / 2, w, 3, d);
  }
  sign(t, x, z, y, w, h, ang, col, bg) {
    const s = this.S,
      u = signUV(t, col, bg);
    s.with(M4.mul(M4.t(x, y, z), M4.ry(ang)), () =>
      s.quad([-w / 2, -h / 2, 1.6], [w / 2, -h / 2, 1.6], [w / 2, h / 2, 1.6], [-w / 2, h / 2, 1.6], u),
    );
    this.P.color(lin('#1a1614')).with(M4.mul(M4.t(x, y, z), M4.ry(ang)), () => this.P.box(0, 0, 0, w + 2, h + 2, 2.6));
  }
}
function frontOf(b) {
  // which sides touch a street: angle of outward normal for rotation.y
  const c = [
    [b.x + b.w / 2, b.y + b.d + 34, 0],
    [b.x + b.w + 34, b.y + b.d / 2, PI / 2],
    [b.x + b.w / 2, b.y - 34, PI],
    [b.x - 34, b.y + b.d / 2, -PI / 2],
  ];
  return c.map(([x, y]) => {
    const i = roadInfo(x, y);
    return i && i.d < 34;
  });
}
function house3(B, b, o = {}) {
  const r = mulberry(b.seed),
    gy =
      Math.min(fs(F.h, b.x, b.y), fs(F.h, b.x + b.w, b.y), fs(F.h, b.x, b.y + b.d), fs(F.h, b.x + b.w, b.y + b.d)) +
      (b.rural ? 0 : 2.2),
    x = b.x,
    z = b.y,
    w = b.w,
    d = b.d,
    A = B.A,
    P = B.P;
  const dt = !b.rural && b.x > 7700 && b.x < 10200 && b.y < 6200 && b.y > 3200;
  const tall = dt && r() < (b.y < 5000 ? 0.42 : 0.2);
  if (tall && !o.fl) {
    // the big ones downtown get a shape of their own
    b.fl = Math.round(9 + r() * r() * 20 + (b.y < 5000 ? 5 : 0));
    return skyTower(B, b, gy, r);
  }
  let fl =
    o.fl ||
    (b.rural
      ? 1
      : tall
        ? 6 + Math.floor(r() * r() * 17)
        : dt
          ? 2 + Math.floor(r() * 4)
          : b.y > 9300
            ? 1 + Math.floor(r() * 3)
            : 1 + Math.floor(r() * r() * 3.4));
  const fh = 43,
    Ht = fl * fh + 4;
  b.H = Ht;
  b.gy = gy;
  const fr = b.rural ? [true, false, false, false] : frontOf(b);
  if (!fr.some((q) => q)) fr[0] = true;
  const pal = [
    '#ddd3bf',
    '#c08452',
    '#a9573f',
    '#cba056',
    '#86a396',
    '#b58a8c',
    '#8d9ea8',
    '#e2dccf',
    '#adb394',
    '#9a8d9c',
    '#c69a87',
    '#cdb383',
    '#8a9c98',
    '#e4d9c3',
  ];
  const col =
    o.col ||
    (tall ? pick2(r, ['#cfcac0', '#b9b4aa', '#d8cfc0', '#a8adb0', '#c4b7a4']) : pal[Math.floor(r() * pal.length)]);
  A.color(lin(col));
  const mod = tall && r() < 0.6,
    st = mod
      ? r() < 0.5
        ? ['curt', 'curtL']
        : ['rib', 'ribL']
      : pick2(r, [
          ['win', 'winL'],
          ['shut', 'shutL'],
          ['arch', 'archL'],
          ['win', 'winL'],
        ]),
    gf = ['shopA', 'shopB', 'shopC', 'shopB'];
  const sides = [
    [x, z + d, x + w, z + d],
    [x + w, z + d, x + w, z],
    [x + w, z, x, z],
    [x, z, x, z + d],
  ];
  const shop = b.shop || (dt && !b.rural);
  A.color(lin(col));
  sides.forEach((s, k) => {
    const f = fr[k],
      n = Math.max(1, Math.round(dist(s[0], s[1], s[2], s[3]) / 44)),
      di = Math.floor(r() * n);
    B.wall(...s, gy - 34, 34, { fl: 1, t: mod ? 'conc' : 'stone' });
    B.wall(...s, gy, Ht, {
      fl,
      n,
      t: (q, i) => {
        if (q === 0)
          return f
            ? i === di
              ? 'door'
              : shop
                ? gf[Math.floor(h2(i + k * 7, b.seed) * 4)]
                : h2(i, b.seed + k) < 0.75
                  ? st[h2(i, b.seed, 2) < 0.5 ? 1 : 0]
                  : 'plain'
            : b.rural && h2(i, k, b.seed) < 0.35
              ? st[0]
              : 'plain';
        if (mod) return st[h2(i, q, b.seed + k) < 0.45 ? 1 : 0];
        return h2(i, q + k * 9, b.seed) < (f ? 0.82 : 0.42) ? st[h2(i, q, b.seed + k * 3) < 0.45 ? 1 : 0] : 'plain';
      },
    });
  });
  const top = gy + Ht;
  facadeTrim(B, b, { sides, fr, fl, fh, Ht, gy, mod, tall, col, st, shop, seed: b.seed });
  const tile = o.tile !== undefined ? o.tile : !tall && r() < (b.rural ? 0.7 : 0.36);
  if (tile) {
    B.hip(x, z, w, d, top, Math.min(w, d) * 0.24, 7);
  } else {
    B.flat(x, z, w, d, top - 1, 'roofF');
    const pc = lin(shade(col, -0.12));
    P.color(pc);
    const ph = mod ? 12 : 9,
      t = 3.6;
    P.box(x + w / 2, top + ph / 2 - 1, z + t / 2, w, ph, t);
    P.box(x + w / 2, top + ph / 2 - 1, z + d - t / 2, w, ph, t);
    P.box(x + t / 2, top + ph / 2 - 1, z + d / 2, t, ph, d);
    P.box(x + w - t / 2, top + ph / 2 - 1, z + d / 2, t, ph, d);
    if (!mod) {
      P.color(lin(shade(col, 0.18)));
      P.box(x + w / 2, top - 2, z + d + 0.8, w + 2, 3.4, 1.8);
      P.box(x + w / 2, top + ph - 1, z + d - t / 2, w + 2, 1.6, t + 2);
    }
    const tx = x + 18 + r() * (w - 36),
      tz = z + 18 + r() * (d - 36);
    if (!mod) {
      P.color(lin(r() < 0.6 ? '#1b1b1d' : '#c9c4b8'));
      P.cyl(tx, top - 1, tz, 8.5, 8.5, 15, 14);
      P.cyl(tx, top + 14, tz, 8.5, 3, 4, 14);
      P.color(lin('#8d8f90')).cyl(tx, top + 18, tz, 3, 3, 1.4, 10);
    }
    if (r() < 0.6 || tall) {
      const a = x + w * 0.3 + r() * w * 0.3,
        c = z + d * 0.3 + r() * d * 0.3;
      P.color(lin(shade(col, -0.05))).box(a, top + 14, c, 34, 30, 28);
      P.color(lin('#5a5d60')).box(a, top + 29.5, c, 37, 2, 31);
    }
    for (let i = 0; i < (tall ? 5 : 2); i++) {
      const a = x + 14 + r() * (w - 28),
        c = z + 14 + r() * (d - 28);
      P.color(lin('#a9acae')).box(a, top + 4, c, 13, 9, 9);
      P.color(lin('#3a3c3f')).box(a, top + 4, c + 4.7, 10, 6, 0.4);
    }
    if (!mod && r() < 0.5) {
      const zz = z + d * 0.55;
      P.color(lin('#8d8f90'));
      P.cyl(x + 9, top, zz, 0.6, 0.6, 25, 5);
      P.cyl(x + w - 9, top, zz, 0.6, 0.6, 25, 5);
      P.tube(
        [
          [x + 9, top + 24, zz],
          [x + w / 2, top + 21, zz],
          [x + w - 9, top + 24, zz],
        ],
        0.25,
        3,
        0,
      );
      for (let i = 0; i < 6; i++) {
        P.color(lin(pick2(r, ['#d9d4c6', '#b04a3a', '#3f6f9f', '#d9a03a', '#6a8a5a'])));
        const a = x + 18 + (i * (w - 40)) / 6;
        P.quad([a, top + 9, zz], [a + 9, top + 9, zz], [a + 9, top + 22.6, zz], [a, top + 22.6, zz]);
        P.quad([a + 9, top + 9, zz], [a, top + 9, zz], [a, top + 22.6, zz], [a + 9, top + 22.6, zz]);
      }
    }
    if (tall) {
      roofPlant(P, x, z, w, d, top, r, mod);
      P.color(lin('#8d8f90')).cyl(x + w * 0.5, top + 20, z + d * 0.5, 1, 0.4, 60, 6);
      P.color([3, 0.1, 0.1]).sph(x + w * 0.5, top + 81, z + d * 0.5, 1.8, 1.8, 1.8, 6, 5);
    }
  }
  // street dressing
  const ang = [0, PI / 2, PI, -PI / 2];
  fr.forEach((f, k) => {
    if (!f) return;
    const s = sides[k],
      L = dist(s[0], s[1], s[2], s[3]),
      n = Math.max(1, Math.round(L / 44)),
      mx = (s[0] + s[2]) / 2,
      mz = (s[1] + s[3]) / 2,
      nx = [0, 1, 0, -1][k],
      nz = [1, 0, -1, 0][k];
    if (shop && k === fr.indexOf(true)) {
      const t = b.shop || SHOPS[Math.floor(r() * SHOPS.length)];
      B.sign(t, mx + nx * 2.4, mz + nz * 2.4, gy + 49, Math.min(L - 10, 150), 12, ang[k], NEONC[Math.floor(r() * 5)]);
      if (r() < 0.8) {
        const c = [lin(pick2(r, ['#b3322a', '#1f6f4a', '#2a5a8a', '#c07a22'])), lin('#e9e3d2')],
          m = Math.round(L / 9);
        P.with(M4.mul(M4.t(mx, gy + 41, mz), M4.ry(ang[k])), () => {
          for (let i = 0; i < m; i++) {
            const a = -L / 2 + 4 + (i * (L - 8)) / m,
              q = a + (L - 8) / m;
            P.color(c[i % 2]).quad([a, -9, 24], [q, -9, 24], [q, 0, 1], [a, 0, 1]);
            P.quad([q, -9.4, 24], [a, -9.4, 24], [a, -0.4, 1], [q, -0.4, 1]);
            P.quad([a, -13, 24], [q, -13, 24], [q, -9, 24], [a, -9, 24]);
          }
        });
      }
    }
    const esc = !mod && fl > 2 && L > 84 && h2(b.seed, k, 41) < 0.6; // old blocks wear a fire escape instead of balconies
    if (esc) fireEscape(mx + nx * 0.4, gy, mz + nz * 0.4, ang[k], Math.min(fl, 9), fh);
    if (!mod && fl > 1) {
      const u = lerp(0.18, 0.82, r());
      for (let q = 1; q < Math.min(fl, 6); q++)
        if (r() < 0.62 && !esc)
          for (let i = 0; i < n; i++)
            if (h2(i, q, b.seed + 77) < 0.4) {
              const c = lerp(-L / 2, L / 2, (i + 0.5) / n);
              P.with(M4.mul(M4.t(mx, gy + q * fh, mz), M4.ry(ang[k])), () => {
                P.color(lin('#c9c1b0')).box(c, 1, 7, 36, 2.6, 14);
                P.color(lin('#26282b'));
                P.box(c, 15, 13.4, 36, 1.1, 1.1);
                for (const e of [-17.6, 17.6]) P.box(c + e, 15, 7, 1, 1, 13);
                for (let v = 0; v < 11; v++) P.box(c - 17 + v * 3.4, 8.4, 13.4, 0.6, 13, 0.6);
                for (const e of [-17.6, 17.6]) for (let v = 0; v < 3; v++) P.box(c + e, 8.4, 2 + v * 4.4, 0.6, 13, 0.6);
                if (r() < 0.6)
                  for (let v = 0; v < 6; v++) {
                    P.color(lin(pick2(r, ['#c0305a', '#d9662a', '#3f7a3a', '#e0b030'])));
                    P.sph(c - 13 + v * 5.2, 5.5, 11, 2.8, 2.5, 2.4, 6, 4);
                  }
              });
            }
      if (r() < 0.5)
        prop('aircon', mx + nx * 3 + Math.cos(ang[k]) * (u - 0.5) * L, gy + fh * (esc ? 2.1 : 1.1), mz + nz * 3 - Math.sin(ang[k]) * (u - 0.5) * L, ang[k]);
    }
    // power meter, conduit, step
    P.with(M4.mul(M4.t(mx, gy, mz), M4.ry(ang[k])), () => {
      P.color(lin('#7d7f80')).box(L * 0.44, 22, 1.2, 5, 7, 2.4);
      P.box(L * 0.44, Ht * 0.5, 0.8, 1, Ht - 30, 1);
    });
  });
  if (b.rural) {
    P.color(lin('#6b4f36'));
    for (let i = 0; i < 9; i++) {
      const a = x - 24 + (i * (w + 48)) / 8;
      P.box(a, gy + 7, z + d + 44, 2.4, 16, 2.4);
    }
    for (const y of [5, 11]) P.box(x + w / 2, gy + y, z + d + 44, w + 48, 1.8, 1.2);
  }
}
/* real depth on the facades, so the sun draws shadows on them: plinth, corner stones, window sills and heads,
   string courses, a stepped cornice, downpipes; slabs, fins and a lobby canopy on the modern blocks */
function facadeTrim(B, b, o) {
  const P = B.P,
    { sides, fr, fl, fh, Ht, gy, mod, col, st, seed } = o,
    ang = [0, PI / 2, PI, -PI / 2],
    sm = lin(shade(col, 0.22)),
    dk = lin(shade(col, -0.3)),
    stone = lin('#a89f90'),
    fH = Ht / fl;
  sides.forEach((s, k) => {
    const L = dist(s[0], s[1], s[2], s[3]),
      n = Math.max(1, Math.round(L / 44)),
      bay = L / n,
      f = fr[k];
    P.with(M4.mul(M4.t((s[0] + s[2]) / 2, gy, (s[1] + s[3]) / 2), M4.ry(ang[k])), () => {
      if (mod) {
        const metal = lin(st[0] === 'curt' ? '#3d444a' : '#b5b1a8');
        for (let q = 1; q <= fl; q++) P.color(metal).box(0, q * fH - 1.2, 0.9, L + 1.8, 2.6, 1.8);
        for (let i = 0; i <= n; i++) P.color(metal).box(-L / 2 + i * bay, (Ht + fH) / 2, 1.5, 1.7, Ht - fH, 3);
        if (f && L > 80) {
          P.color(lin('#33383c')).box(0, fH - 4, 13, Math.min(L * 0.5, 96), 2.6, 26);
          P.color([1.5, 1.25, 0.9]).box(0, fH - 5.5, 13, Math.min(L * 0.5, 96) - 8, 0.5, 20);
        }
        return;
      }
      P.color(stone).box(0, 3.4, 0.7, L + 1.4, 6.8, 1.4);
      if (!f) return;
      for (const e of [-1, 1])
        for (let y = 7, i = 0; y < Ht - 8; y += 9.2, i++)
          P.color(sm).box(e * (L / 2 - (i % 2 ? 2.6 : 3.8)), y + 4.4, 0.6, i % 2 ? 5.2 : 7.6, 8.4, 1.2);
      if (fl > 1) P.color(sm).box(0, fH - 1, 1.1, L + 2, 2.8, 2.2);
      P.color(sm).box(0, Ht - 5.5, 1.3, L + 2.6, 2.6, 2.6);
      P.color(sm).box(0, Ht - 2.4, 2.1, L + 4.2, 3.6, 4.2);
      for (let i = 0, m = Math.round(L / 11); i < m; i++)
        P.color(sm).box(-L / 2 + ((i + 0.5) * L) / m, Ht - 8, 1, 3.4, 2.6, 2);
      for (let q = 1; q < Math.min(fl, 9); q++)
        for (let i = 0; i < n; i++) {
          if (h2(i, q + k * 9, seed) >= 0.82) continue; // same dice as the wall: no window here
          const x = -L / 2 + (i + 0.5) * bay,
            y = q * fH;
          if (st[0] === 'arch') continue;
          P.color(sm).box(x, y + fH * 0.215, 1.5, bay * 0.56, 1.7, 3);
          P.color(sm).box(x, y + fH * 0.805, 1.1, bay * 0.56, 2.2, 2.2);
        }
      const e = h2(seed, k) < 0.5 ? -1 : 1;
      P.color(dk).cyl(e * (L / 2 - 9.5), 2, 2, 0.85, 0.85, Ht - 8, 6);
    });
  });
}
/* lift house, louvred plant, ducts, cooling fans and a mast base on top of a tower */
function roofPlant(P, x, z, w, d, top, r, mod) {
  const cx = x + w / 2,
    cz = z + d / 2,
    a = w * 0.44,
    c = d * 0.4,
    h = 26 + r() * 20;
  P.color(lin(mod ? '#70777c' : '#a39c90')).box(cx, top + h / 2, cz, a, h, c);
  P.color(lin('#3b4044'));
  for (let y = 5; y < h - 3; y += 3.2) {
    P.box(cx, top + y, cz + c / 2 + 0.5, a * 0.8, 1.1, 1);
    P.box(cx + a / 2 + 0.5, top + y, cz, 1, 1.1, c * 0.8);
  }
  P.color(lin('#8f9497')).box(cx, top + h + 1, cz, a + 4, 2, c + 4);
  for (let i = 0; i < 3; i++) {
    const X = x + w * (0.2 + i * 0.3),
      Z = z + d * 0.87;
    P.color(lin('#a5a9ab')).box(X, top + 6, Z, 17, 12, 13);
    P.color(lin('#2b2e31')).cyl(X, top + 12, Z, 5.4, 5.4, 1, 12);
  }
  P.color(lin('#9ba0a3')).tube(
    [
      [x + w * 0.16, top + 5, z + d * 0.2],
      [x + w * 0.5, top + 5, z + d * 0.2],
      [x + w * 0.5, top + 5, z + d * 0.34],
    ],
    2.6,
    8,
    0,
  );
}
const pick2 = (r, a) => a[Math.floor(r() * a.length)];
const LM3 = {
  // landmark builders: B, b(footprint), gy(ground), r
  tower(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      Ht = { 'Ándale Eats HQ': 760, 'Banco del Sol': 980, 'Hotel Imperial': 840 }[b.name] || 360;
    b.H = Ht;
    const c =
        { 'Ándale Eats HQ': '#cfd8d4', 'Banco del Sol': '#d9cba8', 'Hotel Imperial': '#c9a08c' }[b.name] || '#c9d2d4',
      { x, y: z, w, d } = b;
    A.color(lin('#b9b2a5'));
    B.boxT(x - 14, z - 10, w + 28, d + 20, gy - 30, 30 + 66, {
      fl: 2,
      t: (f, i) => (f ? 'curtL' : 'glass'),
      top: 'roofF',
    });
    A.color(lin(c));
    const t = b.name === 'Hotel Imperial' ? ['balc', 'balcL'] : ['curt', 'curtL'];
    const st = [
      [0, 0.62, 0],
      [0.62, 0.86, 12],
      [0.86, 1, 26],
    ];
    for (const [a, e, i] of st)
      B.boxT(x + i, z + i * 0.7, w - i * 2, d - i * 1.4, gy + 66 + (Ht - 66) * a, (Ht - 66) * (e - a), {
        t: (f, i2, n) => t[h2(i2, f, b.seed + a * 100) < 0.45 ? 1 : 0],
      });
    P.color(lin('#e6dfcf'));
    for (const [a, , i] of st)
      P.box(x + w / 2, gy + 66 + (Ht - 66) * a + 3, z + d / 2, w - i * 2 + 6, 6, d - i * 1.4 + 6);
    for (let i = 0; i <= 6; i++)
      for (const s of [z - 1, z + d + 1])
        P.color(lin('#a9a294')).box(x + (i * w) / 6, gy + 66 + (Ht - 66) * 0.31, s, 3.6, (Ht - 66) * 0.62, 4);
    P.color(lin('#8d9094')).cyl(x + w / 2, gy + Ht, z + d / 2, 4, 1, 130, 8);
    P.color([4, 0.15, 0.15]).sph(x + w / 2, gy + Ht + 132, z + d / 2, 3, 3, 3, 8, 6);
    B.sign(b.name.toUpperCase(), x + w / 2, z + d + 18, gy + 80, w * 0.9, 20, 0, '#ffe9b0');
    B.sign(b.name.toUpperCase(), x + w / 2, z + d + 4, gy + 66 + (Ht - 66) * 0.57, w * 0.8, 34, 0, '#ffcf5a');
    P.color(lin('#7d2f2a')).box(x + w / 2, gy + 44, z + d + 32, 74, 4, 46);
    for (const s of [-32, 32]) P.color(lin('#c9a24a')).cyl(x + w / 2 + s, gy, z + d + 50, 1.6, 1.6, 43, 10);
  },
  villa(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b;
    b.H = 110;
    A.color(lin('#f2dfca'));
    const W = (f, i, n) => (f ? 'balcL' : i % 2 ? 'archL' : 'arch');
    B.boxT(x, z, w * 0.62, d, gy - 10, 96, { fl: 2, t: W, top: 0 });
    B.hip(x, z, w * 0.62, d, gy + 86, 30, 9);
    A.color(lin('#e9b39a'));
    B.boxT(x + w * 0.62, z + 16, w * 0.38, d - 16, gy - 10, 58, { fl: 1, t: 'archL', top: 'roofF' });
    A.color(lin('#f2dfca'));
    B.boxT(x + w * 0.7, z + 20, 52, 52, gy + 48, 70, { fl: 2, t: 'arch', top: 0 });
    B.hip(x + w * 0.7, z + 20, 52, 52, gy + 118, 24, 7);
    P.color(lin('#f7f1e6'));
    for (let i = 0; i < 8; i++) P.cyl(x + w * 0.64 + i * w * 0.045, gy + 48, z + d - 3, 1.6, 1.6, 14, 6);
    P.box(x + w * 0.81, gy + 63, z + d - 3, w * 0.36, 2.4, 4);
    for (let i = 0; i < 60; i++)
      P.color(lin(pick2(r, ['#c81d6a', '#e0407f', '#3f7a3a']))).sph(
        x + w * 0.62 + (r() - 0.5) * 26,
        gy + 60 + r() * 30,
        z + d + 2 + r() * 4,
        3.4,
        3.4,
        3,
        5,
        4,
      );
    // pool terrace
    const p = POOL;
    P.color(lin('#e8dcc6')).box(p.x, gy - 1.2, p.y, p.w + 44, 5, p.h + 34);
    P.color(lin('#c9b795')).box(p.x, gy + 1.6, p.y, p.w + 4, 1, p.h + 4);
    W3.poolY = gy + 2.4;
    for (let i = 0; i < 4; i++) {
      const a = p.x - p.w / 2 + 20 + (i * p.w) / 3.6,
        q = p.y + p.h / 2 + 15;
      P.color(lin('#efe9db'));
      P.box(a, gy + 6, q, 26, 2, 9);
      P.with(M4.mul(M4.t(a - 13, gy + 9, q), M4.rz(0.7)), () => P.box(-4, 3, 0, 12, 2, 9));
    }
  },
  arena(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2,
      cz = z + d / 2,
      Ht = 150;
    b.H = 230;
    A.color(lin('#b23a34'));
    B.boxT(x, z, w, d, gy - 20, 20 + Ht, {
      fl: 3,
      bay: 52,
      t: (f, i) => (f === 0 ? (i % 2 ? 'door2' : 'shopC') : f === 1 ? 'plain' : 'archL'),
      top: 'roofF',
    });
    P.color(lin('#e9dcc0'));
    for (const y of [52, 104, 150]) P.box(cx, gy + y, cz, w + 7, 5, d + 7);
    for (let i = 0; i <= 10; i++) {
      P.box(x + (i * w) / 10, gy + 75, z + d + 1, 8, 150, 5);
      P.box(x + (i * w) / 10, gy + 75, z - 1, 8, 150, 5);
    }
    const rows = [];
    for (let j = 0; j <= 10; j++) {
      const a = ((j / 10) * PI) / 2,
        rr2 = Math.cos(a);
      rows.push(
        [...Array(37)].map((_, i) => {
          const t = (i / 36) * TAU;
          return [cx + Math.cos(t) * w * 0.46 * rr2, gy + Ht + Math.sin(a) * 92, cz + Math.sin(t) * d * 0.45 * rr2];
        }),
      );
    }
    P.grid(rows, { wrap: 1, flip: 1, cf: (j, i) => lin(i % 3 === 0 ? '#d9b04a' : '#c9c2b2') });
    P.color(lin('#d9b04a')).sph(cx, gy + Ht + 98, cz, 10, 12, 10, 12, 8);
    B.sign('ARENA NUEVA LEÓN', cx, z + d + 10, gy + 128, w * 0.86, 44, 0, '#ffd24a', '#2a0c10');
    B.sign('LUCHA LIBRE · VIERNES', cx, z + d + 8, gy + 92, w * 0.6, 18, 0, '#ff5a8a');
    for (const [u, c, c2] of [
      [-0.36, '#1f7fc0', '#ffffff'],
      [0.36, '#1f9d57', '#6b21a8'],
    ]) {
      const mx = cx + u * w,
        my = gy + 76,
        mz = z + d + 8;
      P.color(lin('#efe4cc')).box(mx, my, mz, 54, 66, 3);
      P.color(lin(c)).sph(mx, my, mz + 2, 20, 26, 9, 18, 12);
      P.color(lin(c2));
      for (const s of [-1, 1]) P.sph(mx + s * 8, my + 4, mz + 9.4, 6.5, 4.6, 2.4, 10, 6);
      P.color([0.02, 0.02, 0.02]);
      for (const s of [-1, 1]) P.sph(mx + s * 8, my + 4, mz + 11, 3.6, 2.4, 1.6, 8, 5);
      P.color(lin(c2)).sph(mx, my - 12, mz + 8.6, 8, 4, 2.4, 10, 6);
    }
  },
  cathedral(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2;
    b.H = 420;
    A.color(lin('#e6cfa0'));
    B.boxT(x + 40, z, w - 80, d - 10, gy - 20, 170, {
      fl: 3,
      bay: 48,
      t: (f, i) => (f === 1 ? 'arch' : 'orn'),
      top: 'roofF',
    });
    B.wall(x + 56, z + d - 8, x + w - 56, z + d - 8, gy + 150, 54, { fl: 1, t: 'orn' });
    P.color(lin('#d9bd88'));
    for (const s of [-1, 1]) {
      const tx = cx + s * (w / 2 - 46),
        tz = z + d - 46;
      A.color(lin('#e9d4a8'));
      B.boxT(tx - 36, tz - 36, 72, 76, gy - 20, 250, {
        fl: 5,
        bay: 72,
        t: (f) => (f === 4 ? 'arch' : f === 2 ? 'archL' : 'orn'),
        top: 'roofF',
      });
      P.color(lin('#e6cfa0'));
      for (const y of [88, 176, 228]) P.box(tx, gy + y, tz + 2, 82, 7, 86);
      A.color(lin('#e6cfa0'));
      B.boxT(tx - 27, tz - 25, 54, 54, gy + 230, 66, { fl: 1, bay: 54, t: 'arch', top: 'roofF' });
      P.color(lin('#3f7f7a')).sph(tx, gy + 296, tz + 2, 29, 34, 29, 18, 10, 1, { v1: 0.5 });
      P.color(lin('#d9b04a')).box(tx, gy + 346, tz + 2, 2.6, 36, 2.6);
      P.box(tx, gy + 352, tz + 2, 15, 2.6, 2.6);
    }
    P.color(lin('#c9694a')).sph(cx, gy + 182, z + d * 0.4, 62, 70, 62, 26, 12, 1, { v1: 0.5 });
    P.color(lin('#e6cfa0')).cyl(cx, gy + 150, z + d * 0.4, 64, 64, 34, 26);
    P.cyl(cx, gy + 248, z + d * 0.4, 12, 10, 22, 12);
    P.color(lin('#d9b04a')).sph(cx, gy + 276, z + d * 0.4, 10, 12, 10, 12, 8);
    P.color(lin('#4a2c1a'));
    P.box(cx, gy + 34, z + d - 5, 50, 72, 8);
    P.with(M4.t(cx, gy + 70, z + d - 5), () => P.sph(0, 0, 0, 25, 25, 4, 18, 10));
    P.color([0.18, 0.5, 0.75]).with(M4.mul(M4.t(cx, gy + 128, z + d - 7), M4.rx(PI / 2)), () =>
      P.lathe(
        [
          [0, 1],
          [20, 1],
          [22, 0],
        ],
        24,
      ),
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      P.color(lin('#efe0b8')).tube(
        [
          [cx, gy + 128, z + d - 5],
          [cx + Math.cos(a) * 21, gy + 128 + Math.sin(a) * 21, z + d - 5],
        ],
        1,
        5,
        0,
      );
    }
    for (let i = 0; i < 4; i++)
      P.color(lin('#b9ad95')).box(cx, gy + 1.4 + i * 2.6 - 4, z + d + 26 - i * 6, 110 - i * 8, 3, 40 - i * 2);
  },
  market(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b;
    b.H = 88;
    A.color(lin('#e3d2ae'));
    B.boxT(x, z, w, d, gy - 20, 84, {
      fl: 1,
      bay: 50,
      fh: 90,
      t: (f, i) => (i % 3 === 1 ? 'door2' : i % 3 ? 'shopB' : 'arch'),
      top: 'roofF',
    });
    const n = Math.max(2, Math.round(w / 70));
    for (let i = 0; i < n; i++) {
      const xx = x + ((i + 0.5) * w) / n,
        rw = w / n / 2 - 3;
      const rows = [0, 1, 2, 3, 4, 5, 6].map((j) => {
        const a = (j / 6) * PI;
        return [
          [xx - Math.cos(a) * rw, gy + 64 + Math.sin(a) * 24, z + 6],
          [xx - Math.cos(a) * rw, gy + 64 + Math.sin(a) * 24, z + d - 6],
        ];
      });
      P.color(lin(i % 2 ? '#b9c0c2' : '#a8b0b3')).grid(rows, { flip: 1 });
    }
    B.sign(b.name.toUpperCase(), x + w / 2, z + d + 3, gy + 72, Math.min(w * 0.7, 230), 20, 0, '#ffb52e');
    for (let i = 0; i < Math.floor(w / 42); i++) {
      const a = x + 20 + i * 42,
        q = z + d + 14;
      P.color(lin('#6d4b2f')).box(a, gy + 6, q, 30, 10, 15);
      for (let k = 0; k < 14; k++)
        P.color(lin(['#c23b2a', '#e0902a', '#5b8a3a', '#d9c040', '#7a3a7a'][(i + ((k / 5) | 0)) % 5])).sph(
          a - 12 + (k % 7) * 4,
          gy + 12,
          q - 4 + ((k / 7) | 0) * 7,
          2.5,
          2.3,
          2.5,
          6,
          4,
        );
      P.color(lin(['#b3322a', '#1f6f4a', '#2a5a8a'][i % 3])).quad(
        [a - 19, gy + 34, q + 12],
        [a + 19, gy + 34, q + 12],
        [a + 19, gy + 43, z + d + 1],
        [a - 19, gy + 43, z + d + 1],
      );
      P.quad(
        [a + 19, gy + 33.6, q + 12],
        [a - 19, gy + 33.6, q + 12],
        [a - 19, gy + 42.6, z + d + 1],
        [a + 19, gy + 42.6, z + d + 1],
      );
    }
  },
  reserve(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2;
    b.H = 190;
    A.color(lin('#d9d6c4'));
    B.boxT(x, z, w, d - 34, gy - 20, 160, { fl: 3, bay: 52, t: (f, i) => (f === 0 ? 'stone' : 'ribL'), top: 'roofF' });
    P.color(lin('#e6e2d2')).box(cx, gy + 3, z + d - 14, w * 0.8, 14, 60);
    for (let i = 0; i < 8; i++) {
      const a = cx - w * 0.35 + i * w * 0.1;
      P.loft(
        [
          { c: [a, gy + 10, z + d - 4], rx: 8, rz: 8 },
          { c: [a, gy + 14, z + d - 4], rx: 6.4, rz: 6.4 },
          { c: [a, gy + 102, z + d - 4], rx: 5.4, rz: 5.4 },
          { c: [a, gy + 108, z + d - 4], rx: 8.4, rz: 8.4 },
        ],
        14,
        { cap: 1 },
      );
    }
    P.box(cx, gy + 114, z + d - 14, w * 0.82, 13, 52);
    const a = [cx - w * 0.42, gy + 120, z + d + 12],
      c = [cx + w * 0.42, gy + 120, z + d + 12],
      t = [cx, gy + 166, z + d + 12];
    P.quad(a, c, t, t);
    P.quad([a[0], a[1], z + d - 40], a, t, [t[0], t[1], z + d - 40]);
    P.quad(c, [c[0], c[1], z + d - 40], [t[0], t[1], z + d - 40], t);
    P.color(lin('#2f5a2c')).sph(cx, gy + 138, z + d + 13, 12, 16, 3, 16, 10);
    P.color(lin('#c9d98a')).sph(cx, gy + 137, z + d + 15, 9, 12.5, 2, 16, 10);
    P.color(lin('#6a4326')).sph(cx, gy + 134, z + d + 16.4, 5, 5, 2, 12, 8);
    B.sign('RESERVA NACIONAL DEL AGUACATE', cx, z + d + 13, gy + 114, w * 0.7, 11, 0, '#cfe88a', '#2a3320');
    P.color(lin('#4a3420')).box(cx, gy + 44, z + d - 33, 46, 70, 4);
  },
  metro(B, b, gy, r) {
    const P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2;
    b.H = 60;
    B.A.color(lin('#e08a2a'));
    B.boxT(x, z, w, d * 0.5, gy - 20, 72, { fl: 1, t: (f, i) => (i % 2 ? 'door2' : 'plain') });
    P.color(lin('#e08a2a')).box(cx, gy + 52, z + d * 0.7, w, 5, d * 0.6);
    for (const s of [-1, 1])
      for (const q of [0.55, 0.95]) P.color(lin('#3a3c40')).cyl(cx + s * (w / 2 - 6), gy, z + d * q, 2.4, 2.4, 50, 10);
    for (let i = 0; i < 9; i++)
      P.color(lin(i % 2 ? '#5a5752' : '#6a665f')).box(cx, gy + 1 - i * 4.5, z + d * 0.95 - i * 10, w * 0.6, 4, 11);
    B.sign('METRO ZÓCALO', cx, z + d * 1.01, gy + 52, w * 0.6, 13, 0, '#ffffff', '#c05a10');
  },
  beachclub(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b;
    b.H = 100;
    A.color(lin('#e9dcc2'));
    B.boxT(x + 20, z + 10, w - 40, d - 60, gy - 20, 72, { fl: 1, t: (f, i) => (i % 2 ? 'shopB' : 'archL'), top: 0 });
    B.hip(x + 4, z, w - 8, d - 20, gy + 52, 44, 10, 'thatch');
    for (let i = 0; i < 8; i++)
      P.color(lin('#7a5636')).cyl(x + 10 + (i * (w - 20)) / 7, gy, z + d - 16, 2.4, 2.2, 54, 8);
    B.sign('BEACH CLUB', x + w / 2, z + d - 8, gy + 62, 120, 22, 0, '#35e0e8');
    P.color(lin('#8a6040')).box(x + w / 2, gy + 10, z + d - 34, w * 0.6, 20, 10);
    for (let i = 0; i < 9; i++) {
      P.color(lin('#c9a24a')).cyl(x + w * 0.24 + i * w * 0.065, gy, z + d - 20, 1, 1, 13, 6);
      P.color(lin('#b3322a')).cyl(x + w * 0.24 + i * w * 0.065, gy + 13, z + d - 20, 5, 5, 2.4, 12);
    }
  },
  resort(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b;
    b.H = 360;
    A.color(lin(b.name[0] === 'R' ? '#f0e2cc' : '#f0c9b8'));
    B.boxT(x, z + d * 0.3, w, d * 0.42, gy - 20, 350, {
      fl: 8,
      bay: 40,
      t: (f, i) => (f === 0 ? 'shopA' : h2(i, f, b.seed) < 0.5 ? 'balcL' : 'balc'),
    });
    for (let f = 1; f < 8; f++) {
      P.color(lin('#f6f1e6')).box(x + w / 2, gy - 20 + f * 43.75, z + d * 0.72 + 7, w, 3, 15);
      P.color(lin('#8fb0ba')).box(x + w / 2, gy - 20 + f * 43.75 + 9, z + d * 0.72 + 14, w, 12, 0.7);
      for (let i = 0; i <= Math.round(w / 40); i++)
        P.color(lin('#f6f1e6')).box(x + i * 40, gy - 20 + f * 43.75 + 21, z + d * 0.72 + 7, 1.6, 42, 14);
    }
    A.color(lin('#e6d4b8'));
    B.boxT(x + w * 0.2, z + d * 0.72, w * 0.6, d * 0.28, gy - 20, 66, { fl: 1, t: 'shopA' });
    P.color(lin('#e6d4b8')).box(x + w / 2, gy + 338, z + d * 0.5, w * 0.3, 26, 40);
    B.sign(b.name.toUpperCase(), x + w / 2, z + d * 0.72 + 16, gy + 318, w * 0.7, 34, 0, '#ff6a4a');
    B.sign('BIENVENIDOS', x + w / 2, z + d + 2, gy + 40, 90, 12, 0, '#35e0e8');
  },
  yacht(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b;
    b.H = 96;
    A.color(lin('#eef2f2'));
    B.boxT(x, z, w, d, gy - 20, 70, { fl: 1, t: (f, i) => 'ribL' });
    B.boxT(x + 30, z + 20, w - 60, d - 50, gy + 50, 42, { fl: 1, t: 'curtL' });
    P.color(lin('#f7f7f4')).box(x + w / 2, gy + 94, z + d / 2, w - 30, 4, d - 20);
    B.sign('CLUB DE YATES', x + w / 2, z + d + 3, gy + 42, 150, 20, 0, '#9fd8ff', '#0f2a4a');
    P.color(lin('#e9e6dc')).cyl(x + w - 24, gy, z + d + 20, 1.8, 1, 150, 8);
  },
  hacienda(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2;
    b.H = 130;
    A.color(lin('#efdfbf'));
    const wing = (X, Z, Wd, D2) => {
      B.boxT(X, Z, Wd, D2, gy - 20, 104, { fl: 2, t: (f, i) => (f ? 'shutL' : 'archL'), top: 0 });
      B.hip(X, Z, Wd, D2, gy + 84, 24, 8);
    };
    wing(x, z, w, 58);
    wing(x, z + 58, 58, d - 58);
    wing(x + w - 58, z + 58, 58, d - 58);
    wing(x + 58, z + d - 46, w - 116, 46);
    P.color(lin('#efdfbf'));
    for (let i = 0; i < 10; i++) {
      const a = x + 18 + (i * (w - 36)) / 9;
      P.cyl(a, gy, z + d + 22, 4, 3.6, 46, 10);
    }
    P.box(cx, gy + 49, z + d + 22, w - 24, 7, 8);
    A.color(lin('#efdfbf'));
    for (let i = 0; i < Math.round(w / 50); i++) {
      const a = x + i * 50,
        q = a + 50;
      A.quad(
        [a, gy + 50, z + d + 30],
        [q, gy + 50, z + d + 30],
        [q, gy + 68, z + d - 2],
        [a, gy + 68, z + d - 2],
        tuv('roofT'),
      );
    }
    A.color(lin('#efdfbf'));
    B.boxT(cx - 26, z + d - 50, 52, 56, gy + 84, 56, { fl: 1, t: 'arch', top: 0 });
    B.hip(cx - 26, z + d - 50, 52, 56, gy + 140, 20, 6);
    P.color(lin('#c9a24a')).sph(cx, gy + 118, z + d + 7.4, 9, 9, 2, 14, 8);
    P.color(lin('#c9bfa6')).cyl(cx, gy, z + d * 0.52, 30, 30, 8, 24);
    P.color(lin('#3f8f9a')).cyl(cx, gy + 7.5, z + d * 0.52, 27, 27, 1, 24);
    P.color(lin('#c9bfa6')).lathe(
      [
        [4, 0],
        [4, 24],
        [14, 26],
        [14, 28],
        [0, 28],
      ],
      16,
      cx,
      gy + 8,
      z + d * 0.52,
    );
  },
  shed(B, b, gy) {
    const { x, y: z, w, d } = b;
    b.H = 66;
    B.A.color(lin('#a0583a'));
    B.boxT(x, z, w, d, gy - 20, 66, { fl: 1, t: (f, i) => (i === 1 ? 'garage' : 'wood'), top: 0 });
    B.hip(x, z, w, d, gy + 46, 24, 8, 'corr');
  },
  distillery(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b;
    b.H = 150;
    A.color(lin('#c0714e'));
    B.boxT(x, z, w * 0.7, d, gy - 20, 120, {
      fl: 2,
      t: (f, i) => (f ? 'archL' : i % 3 === 1 ? 'garage' : 'arch'),
      top: 0,
    });
    B.hip(x, z, w * 0.7, d, gy + 100, 30, 8);
    A.color(lin('#b9a58a'));
    B.boxT(x + w * 0.7, z + 30, w * 0.3, d - 30, gy - 20, 76, { fl: 1, t: 'arch' });
    for (let i = 0; i < 3; i++) {
      const a = x + w * 0.76 + i * 32,
        q = z + d * 0.6;
      P.color(lin('#b5672c')).lathe(
        [
          [13, 0],
          [15, 6],
          [15, 30],
          [9, 42],
          [4, 54],
          [4, 72],
          [0, 73],
        ],
        20,
        a,
        gy + 56,
        q,
      );
      P.tube(
        [
          [a, gy + 126, q],
          [a + 10, gy + 134, q],
          [a + 22, gy + 120, q],
          [a + 22, gy + 60, q],
        ],
        2.4,
        8,
      );
    }
    P.color(lin('#a0583a')).cyl(x + w * 0.2, gy + 90, z + d * 0.3, 11, 8, 110, 14);
    B.sign('DESTILERÍA LA PENÚLTIMA', x + w * 0.35, z + d + 3, gy + 88, w * 0.6, 20, 0, '#8dff7a');
    for (let i = 0; i < 11; i++) {
      const a = x + w * 0.05 + i * 21,
        q = z + d + 16;
      P.color(lin('#7a4e2c'));
      P.with(M4.mul(M4.t(a, gy + 9 + (i % 2) * 0, q), M4.rx(PI / 2)), () => {
        P.lathe(
          [
            [0, -12],
            [7.6, -12],
            [9.4, 0],
            [7.6, 12],
            [0, 12],
          ],
          14,
        );
        P.color(lin('#3a3c3e'));
        for (const y of [-9, -3.5, 3.5, 9])
          P.lathe(
            [
              [8.6, y - 0.8],
              [9.3, y],
              [8.6, y + 0.8],
            ],
            14,
          );
      });
    }
  },
  station(B, b, gy, r) {
    house3(B, Object.assign(b, { shop: 'ESTACIÓN TIERRA ROJA', rural: false }), { col: '#dcb464', fl: 2, tile: true });
    const P = B.P,
      { x, y: z, w, d } = b;
    P.color(lin('#b9ad95')).box(x + w / 2, gy + 2, z + d + 30, w + 60, 8, 34);
    for (let i = 0; i < 6; i++)
      P.color(lin('#4a3420')).cyl(x - 10 + (i * (w + 20)) / 5, gy + 4, z + d + 42, 2, 2, 44, 8);
    P.color(lin('#8a4a30')).box(x + w / 2, gy + 50, z + d + 26, w + 50, 3, 44);
  },
  bullring(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2,
      cz = z + d / 2,
      n = 36;
    b.H = 110;
    A.color(lin('#c8744a'));
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU,
        a1 = ((i + 1) / n) * TAU,
        p = (a, k) => [cx + ((Math.cos(a) * w) / 2) * k, cz + ((Math.sin(a) * d) / 2) * k];
      const [ax, az] = p(a1, 0.98),
        [bx, bz] = p(a0, 0.98);
      B.wall(ax, az, bx, bz, gy - 20, 120, { fl: 2, n: 1, t: (f) => (f ? 'arch' : 'archL') });
      const [cx0, cz0] = p(a0, 0.62),
        [cx1, cz1] = p(a1, 0.62);
      P.color(lin(i % 2 ? '#b0a48c' : '#a3967e'));
      for (let s = 0; s < 6; s++) {
        const k0 = lerp(0.62, 0.97, s / 6),
          k1 = lerp(0.62, 0.97, (s + 1) / 6),
          y = gy + 22 + s * 13,
          q0 = p(a0, k0),
          q1 = p(a1, k0),
          q2 = p(a1, k1),
          q3 = p(a0, k1);
        P.quad([q0[0], y + 13, q0[1]], [q1[0], y + 13, q1[1]], [q2[0], y + 13, q2[1]], [q3[0], y + 13, q3[1]]);
        P.quad([q1[0], y, q1[1]], [q0[0], y, q0[1]], [q0[0], y + 13, q0[1]], [q1[0], y + 13, q1[1]]);
      }
      const o = p(a0, 0.98),
        o1 = p(a1, 0.98),
        k0 = p(a0, 0.93),
        k1 = p(a1, 0.93);
      P.color(lin('#e0cba0')).quad(
        [k0[0], gy + 104, k0[1]],
        [k1[0], gy + 104, k1[1]],
        [o1[0], gy + 104, o1[1]],
        [o[0], gy + 104, o[1]],
      );
      P.color(lin('#d9b278')).quad([cx, gy + 20, cz], [cx, gy + 20, cz], [cx1, gy + 20, cz1], [cx0, gy + 20, cz0]);
    }
    B.sign('PLAZA DE TOROS', cx, z + d + 4, gy + 78, 130, 20, 0, '#ffb52e');
  },
  hangar(B, b, gy) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b;
    b.H = 130;
    const rows = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * PI;
      rows.push([
        [x + w / 2 - (Math.cos(a) * w) / 2, gy - 10 + Math.sin(a) * 130, z],
        [x + w / 2 - (Math.cos(a) * w) / 2, gy - 10 + Math.sin(a) * 130, z + d],
      ]);
    }
    P.color(lin('#a9b0b3')).grid(rows, { flip: 1 });
    A.color(lin('#a9b0b3'));
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * PI,
        a1 = ((i + 1) / 8) * PI,
        p = (a) => [x + w / 2 - (Math.cos(a) * w) / 2, gy - 10 + Math.sin(a) * 130];
      const q = p(a0),
        s = p(a1);
      A.quad([q[0], gy - 10, z + d], [s[0], gy - 10, z + d], [s[0], s[1], z + d], [q[0], q[1], z + d], tuv('corr'));
      A.quad([s[0], gy - 10, z], [q[0], gy - 10, z], [q[0], q[1], z], [s[0], s[1], z], tuv('corr'));
    }
    P.color(lin('#23262a')).box(x + w / 2, gy + 36, z + d + 1, w * 0.62, 78, 2);
    B.sign('PISTA EL ZOPILOTE', x + w / 2, z + d + 3, gy + 90, 120, 18, 0, '#ffb52e');
    P.color(lin('#c8502a')).cyl(x + w + 50, gy, z + d, 1.5, 1.5, 60, 6);
    P.with(M4.mul(M4.t(x + w + 50, gy + 56, z + d), M4.rz(-PI / 2 - 0.2)), () => {
      for (let i = 0; i < 5; i++)
        P.color(lin(i % 2 ? '#f2efe4' : '#c8502a')).cyl(0, i * 8, 0, 6 - i * 0.8, 5.2 - i * 0.8, 8, 10, { open: 1 });
    });
  },
  compound(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b;
    b.H = 70;
    A.color(lin('#a08a6c'));
    B.boxT(x, z, w * 0.6, d * 0.7, gy - 20, 64, { fl: 1, t: (f, i) => (i % 2 ? 'win' : 'wood'), top: 0 });
    B.hip(x, z, w * 0.6, d * 0.7, gy + 44, 18, 10, 'corr');
    A.color(lin('#8a7a60'));
    B.boxT(x + w * 0.66, z + 10, w * 0.32, d * 0.5, gy - 20, 58, { fl: 1, t: 'corr', top: 'corr' });
    for (const s of [0, 1, 2]) P.color(lin('#6a5236')).cyl(x + 20 + s * w * 0.25, gy, z + d * 0.7 + 26, 2, 2, 40, 8);
    A.color(lin('#a08a6c'));
    A.quad(
      [x, gy + 38, z + d * 0.7 + 32],
      [x + w * 0.6, gy + 38, z + d * 0.7 + 32],
      [x + w * 0.6, gy + 48, z + d * 0.7],
      [x, gy + 48, z + d * 0.7],
      tuv('corr'),
    );
    B.sign('KEEP OUT / PÁSELE', x + w * 0.3, z + d * 0.7 + 33, gy + 44, 110, 12, 0, '#ff6a4a');
    P.color(lin('#ff6fb5'));
    P.tube(
      [
        [x + w * 0.8, gy, z + d * 0.8],
        [x + w * 0.8, gy + 16, z + d * 0.8],
      ],
      0.7,
      5,
    );
    P.sph(x + w * 0.8, gy + 20, z + d * 0.8, 7, 5, 4, 10, 7);
    P.tube(
      [
        [x + w * 0.8 + 6, gy + 22, z + d * 0.8],
        [x + w * 0.8 + 11, gy + 29, z + d * 0.8],
        [x + w * 0.8 + 7, gy + 34, z + d * 0.8],
        [x + w * 0.8 + 11, gy + 34, z + d * 0.8],
      ],
      1.2,
      6,
    );
    for (let i = 0; i < 5; i++)
      P.color(lin('#1a1a1c')).with(M4.t(x + w * 0.7, gy + 3 + i * 5, z + d * 0.95), () =>
        P.tube(
          [...Array(17)].map((_, k) => [Math.cos((k / 16) * TAU) * 8, 0, Math.sin((k / 16) * TAU) * 8]),
          2.6,
          6,
          0,
        ),
      );
  },
  pyramid(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      n = 9,
      st = 22,
      inn = 14,
      { x, y: z, w, d } = b;
    b.H = 260;
    gy = b.gy = PYR.gy;
    for (let i = 0; i < n; i++) {
      const k = i * inn;
      A.color(shadeL(lin('#d6c69c'), 0.82 + h2(i, 3) * 0.2));
      B.boxT(x + k, z + k, w - k * 2, d - k * 2, gy + i * st - (i ? 0 : 30), st + (i ? 0 : 30), {
        fl: i ? 1 : 2,
        bay: 44,
        t: 'pyr',
        top: 'pyr',
        ts: 44,
      });
      P.color(shadeL(lin('#b9a87e'), 0.9 + h2(i, 5) * 0.2));
      for (const s of [z + k, z + d - k]) P.box(x + w / 2, gy + (i + 1) * st - 1.5, s, w - k * 2 + 4, 4, 4);
      for (const s of [x + k, x + w - k]) P.box(s, gy + (i + 1) * st - 1.5, z + d / 2, 4, 4, d - k * 2 + 4);
    }
    const run = n * inn,
      Hh = n * st;
    for (let i = 0; i < 36; i++) {
      const u = i / 36;
      P.color(shadeL(lin('#cdbd92'), 0.86 + (i % 2) * 0.1)).box(
        x + w / 2,
        gy + ((i + 0.5) * Hh) / 36 - 6,
        z + d + 14 - u * run - run / 72 + 1,
        76,
        Hh / 36 + 11,
        run / 36 + 9,
      );
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++)
        P.color(lin('#a8976d')).box(
          x + w / 2 + s * 43,
          gy + (i + 0.55) * st + 1,
          z + d + 14 - (i + 0.5) * inn - 2,
          10,
          st + 10,
          inn + 18,
        );
    const ty = gy + Hh,
      tz = z + run;
    A.color(lin('#d6c69c'));
    B.boxT(x + w / 2 - 62, tz + 8, 124, 44, ty, 44, {
      fl: 1,
      bay: 42,
      t: (f, i, q) => (q > 2 && i === 1 ? 'arch' : 'pyr'),
      top: 'pyr',
    });
    P.color(lin('#b9a87e')).box(x + w / 2, ty + 47, tz + 30, 134, 7, 54);
    for (let i = 0; i < 7; i++) P.box(x + w / 2 - 54 + i * 18, ty + 57, tz + 30, 9, 16, 8);
    for (let i = 0; i < 60; i++) {
      const e = Math.floor(r() * 8),
        k = e * inn + 7;
      P.color(lin(pick2(r, ['#4f7a3a', '#5d8a44', '#3f6530']))).sph(
        x + k + r() * (w - k * 2),
        gy + (e + 1) * st + 1,
        z + d - k + (r() - 0.5) * 8,
        3 + r() * 4,
        2.4 + r() * 3,
        3,
        5,
        4,
      );
    }
    B.sign('GIFT SHOP', x + w * 0.86, z + d + 16, gy + 34, 60, 12, 0, '#ff4f9a');
    A.color(lin('#c9a27a'));
    B.boxT(x + w * 0.8, z + d - 6, 56, 20, gy - 10, 38, { fl: 1, bay: 56, t: 'shopA' });
  },
  yoga(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b;
    b.H = 90;
    P.color(lin('#a87e54')).box(x + w / 2, gy + 3, z + d / 2, w + 20, 8, d + 30);
    A.color(lin('#dcc49c'));
    B.boxT(x + 20, z + 10, w - 40, d - 50, gy, 48, { fl: 1, t: (f, i) => (i % 2 ? 'balcL' : 'wood'), top: 0 });
    B.hip(x + 4, z - 4, w - 8, d - 16, gy + 48, 48, 10, 'thatch');
    for (let i = 0; i < 6; i++)
      P.color(lin('#6f4e30')).cyl(x + 12 + (i * (w - 24)) / 5, gy + 6, z + d - 26, 2.2, 2, 44, 8);
    B.sign('OM SHANTI (WIFI $90)', x + w / 2, z + d - 22, gy + 42, 120, 12, 0, '#8dff7a');
    for (let i = 0; i < 5; i++) {
      P.color(lin(['#c0407a', '#3f8f9a', '#d99a3a', '#6a4a9a', '#5b8a3a'][i])).box(
        x + 24 + i * 36,
        gy + 8,
        z + d + 4,
        12,
        1,
        26,
      );
    }
  },
  warehouse(B, b, gy, r) {
    const { x, y: z, w, d } = b,
      P = B.P;
    b.H = 110;
    B.A.color(lin('#5f86a0'));
    B.boxT(x, z, w, d, gy - 20, 96, { fl: 1, bay: 70, fh: 100, t: (f, i) => (i % 2 ? 'corr' : 'garage'), top: 0 });
    B.hip(x, z, w, d, gy + 76, 26, 6, 'corr');
    B.sign('PUERTO COSTA VERDE', x + w / 2, z + d + 3, gy + 66, 170, 18, 0, '#ffffff', '#1f3f5a');
    for (let i = 0; i < 9; i++) {
      const l = i % 3,
        a = x - 60 + ((i / 3) | 0) * 8,
        q = z + 20 + l * 34;
      P.color(lin(['#b04a2a', '#2a6a7a', '#c79a3a', '#5a7a4a'][i % 4])).box(
        a - ((i / 3) | 0) * 8,
        gy + 16 + ((i / 3) | 0) * 33,
        q,
        78,
        32,
        30,
      );
      for (let k = 0; k < 9; k++)
        P.color([0.05, 0.05, 0.05]).box(
          a - ((i / 3) | 0) * 8 - 36 + k * 9,
          gy + 16 + ((i / 3) | 0) * 33,
          q + 15.4,
          1.2,
          29,
          0.6,
        );
    }
  },
  dam(B, b, gy, r) {
    const P = B.P,
      A = B.A,
      { x, y: z, w, d } = b;
    b.H = 130;
    A.color(lin('#cfcfca'));
    B.boxT(x, z, w, d, gy - 60, 150, { fl: 3, t: (f, i) => (f === 2 ? 'ribL' : 'conc') });
    for (let i = 0; i < 5; i++) P.color(lin('#b9b9b4')).box(x - 140 + i * 30, gy + 20, z + d / 2, 14, 120, 40);
    P.color(lin('#c4c4be')).box(x - 150, gy + 36, z + d / 2, 300, 90, 20);
    P.color(lin('#e6f2f4'));
    for (let i = 0; i < 4; i++)
      P.quad(
        [x - 138 + i * 30, gy - 30, z + d / 2 + 24],
        [x - 112 + i * 30, gy - 30, z + d / 2 + 24],
        [x - 112 + i * 30, gy + 40, z + d / 2 + 11],
        [x - 138 + i * 30, gy + 40, z + d / 2 + 11],
      );
    B.sign('PRESA SIERRA MADRE', x + w / 2, z + d + 3, gy + 66, 150, 16, 0, '#9fe8ff');
  },
  base(B, b, gy, r) {
    const P = B.P,
      A = B.A,
      { x, y: z, w, d } = b;
    b.H = 110;
    A.color(lin('#8f9068'));
    B.boxT(x + 50, z, w - 100, d, gy - 20, 90, { fl: 2, t: (f, i) => (f ? 'rib' : i % 4 === 2 ? 'garage' : 'plain') });
    for (const s of [x, x + w - 44]) {
      A.color(lin('#7d7e58'));
      B.boxT(s, z + d - 60, 44, 44, gy - 20, 150, { fl: 3, t: (f) => (f === 2 ? 'ribL' : 'conc') });
      P.color(lin('#4a4b34')).box(s + 22, gy + 134, z + d - 38, 56, 5, 56);
      P.color([2.2, 2.1, 1.6]).sph(s + 22, gy + 144, z + d - 20, 5, 5, 5, 10, 7);
    }
    P.color(lin('#6a6c6e'));
    for (let i = 0; i <= 16; i++) {
      const a = x - 60 + (i * (w + 120)) / 16;
      if (Math.abs(a - x - w / 2) < 50) continue;
      P.cyl(a, gy, z + d + 26, 1.2, 1.2, 40, 6);
    }
    for (const y of [10, 24, 38])
      for (const s of [-1, 1]) P.box(x + w / 2 + s * (w / 4 + 45), gy + y, z + d + 26, w / 2 - 30, 0.8, 0.8);
    P.color(lin('#6f705a')).cyl(x + w / 2, gy + 70, z + d * 0.5, 46, 46, 2, 28);
    P.color(lin('#efe9d6')).box(x + w / 2, gy + 72.5, z + d * 0.5, 40, 0.6, 6);
    P.box(x + w / 2 - 17, gy + 72.5, z + d * 0.5, 6, 0.6, 44);
    P.box(x + w / 2 + 17, gy + 72.5, z + d * 0.5, 6, 0.6, 44);
    B.sign('BASE MILITAR 7', x + w / 2, z + d + 3, gy + 58, 140, 18, 0, '#e0ecc0', '#2a2c1c');
  },
  border(B, b, gy, r) {
    const P = B.P,
      { x, y: z, w, d } = b;
    b.H = 90;
    for (let i = 0; i < 6; i++) {
      const a = x + (i * w) / 5;
      P.color(lin('#d9d6cc')).box(a, gy + 30, z + d / 2, 12, 66, d);
      if (i < 5) {
        P.color(
          [
            [0.1, 2.2, 0.4],
            [2.4, 0.1, 0.1],
          ][i % 2],
        ).sph(a + w / 10, gy + 52, z + d + 4, 3, 3, 2, 8, 6);
        P.color(lin(i % 2 ? '#c62f2f' : '#f0ece0')).box(a + w / 10, gy + 14, z + d, w / 5 - 16, 2.4, 2.4);
      }
    }
    P.color(lin('#efece2')).box(x + w / 2, gy + 68, z + d / 2, w + 50, 12, d + 50);
    B.sign('FRONTERA — 4 HRS DE ESPERA', x + w / 2, z + d + 27, gy + 68, 250, 13, 0, '#ffffff', '#1d3557');
    b.flat = false;
  },
  cable(B, b, gy, r) {
    const P = B.P,
      { x, y: z, w, d } = b;
    b.H = 110;
    B.A.color(lin('#b8443c'));
    B.boxT(x, z, w, d, gy - 20, 90, { fl: 1, bay: 56, fh: 90, t: (f, i) => (i === 1 ? 'shopA' : 'wood'), top: 0 });
    B.hip(x, z, w, d, gy + 70, 46, 14, 'corr');
    B.sign('TELEFÉRICO', x + w / 2, z + d + 3, gy + 60, 110, 18, 0, '#ffffff', '#7a1f1a');
    P.color(lin('#2a2c2e'));
    const e = [x + w / 2 + 900, fs(F.h, x + w / 2 + 900, z - 500) + 190, z - 500];
    P.tube([[x + w / 2, gy + 92, z], [(x + w / 2 + e[0]) / 2, gy + 110, (z + e[2]) / 2], e], 1, 5, 0);
    P.color(lin('#8d9094')).cyl(e[0], e[1] - 190, e[2], 10, 5, 196, 10);
    P.color(lin('#e0b03a')).rbox(
      lerp(x + w / 2, e[0], 0.4),
      lerp(gy + 92, e[1], 0.4) - 28,
      lerp(z, e[2], 0.4),
      44,
      30,
      26,
      0.4,
      8,
    );
    P.color(lin('#2a3640')).rbox(
      lerp(x + w / 2, e[0], 0.4),
      lerp(gy + 92, e[1], 0.4) - 24,
      lerp(z, e[2], 0.4),
      44.6,
      13,
      26.6,
      0.4,
      8,
    );
  },
  lighthouse(B, b, gy, r) {
    const P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2,
      cz = z + d / 2;
    b.H = 330;
    B.A.color(lin('#efe8d8'));
    B.boxT(x - 10, z + 10, w + 20, d, gy - 20, 58, { fl: 1, t: 'arch', top: 0 });
    B.hip(x - 10, z + 10, w + 20, d, gy + 38, 18, 6);
    for (let i = 0; i < 7; i++) {
      const a = i / 7,
        c = (i + 1) / 7;
      P.color(lin(i % 2 ? '#b8322a' : '#f2ece0')).cyl(cx, gy + a * 270, cz, 30 - a * 12, 30 - c * 12, 270 / 7, 26, {
        open: 1,
      });
    }
    P.color(lin('#2a2c2e')).cyl(cx, gy + 270, cz, 24, 24, 4, 24);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      P.cyl(cx + Math.cos(a) * 23, gy + 274, cz + Math.sin(a) * 23, 0.6, 0.6, 11, 5);
    }
    P.color([3, 2.6, 1.4]).cyl(cx, gy + 276, cz, 10, 10, 24, 16);
    P.color(lin('#b8322a')).cyl(cx, gy + 302, cz, 17, 1, 20, 20);
    W3.light = [cx, gy + 288, cz];
  },
  hedge(B, b, gy) {
    B.A.color(WHITE);
    b.H = 44;
    B.boxT(b.x, b.y, b.w, b.d, gy - 20, 62, { fl: 1, bay: 44, t: 'hedge', top: 'hedge', ts: 44 });
  },
};
const HS = {
  abuela: { col: '#c9707f', fl: 1, tile: true, s: 'TACOS DE BIRRIA — LUPE' },
  gym: { col: '#7a4a96', fl: 2, s: 'GIMNASIO BETO' },
  police: { col: '#8aa6b8', fl: 3, s: 'COMANDANCIA FEDERAL' },
  tv: { col: '#d08a95', fl: 3, s: 'TELEBIGOTE — CANAL 7½' },
  pollo: { col: '#dcae40', fl: 1, s: 'EL POLLO FILÓSOFO' },
  garage: { col: '#c06a44', fl: 1, s: 'TALLER EL MOFLE' },
};
function buildBuildings() {
  const G2 = new Map(),
    get = (x, y) => {
      const k = Math.floor(y / 1600) * 40 + Math.floor(x / 1600);
      if (!G2.has(k)) G2.set(k, new Bld(new GB(), new GB(), new GB()));
      return G2.get(k);
    };
  for (const b of BLD) {
    const B = get(b.x + b.w / 2, b.y + b.d / 2),
      r = mulberry(b.seed);
    if (b.kind === 'house') house3(B, b);
    else if (HS[b.kind]) {
      const h = HS[b.kind];
      b.shop = h.s;
      house3(B, b, h);
      const gy = b.gy,
        P = B.P,
        cx = b.x + b.w / 2;
      if (b.kind === 'gunstore') gunstoreExtras(B, b);
      if (b.kind === 'pollo') {
        const y = gy + b.H + 30,
          z = b.y + b.d * 0.5;
        P.color(lin('#f4efe2')).sph(cx, y, z, 34, 28, 24, 18, 12);
        P.sph(cx + 26, y + 34, z, 15, 16, 14, 14, 10);
        P.color(lin('#c62f2f'));
        for (let i = 0; i < 3; i++) P.sph(cx + 18 + i * 8, y + 52 - Math.abs(i - 1) * 3, z, 5, 7, 4, 8, 6);
        P.color(lin('#e0902a')).cyl(cx + 44, y + 32, z, 0.01, 0.01, 0.01, 3);
        P.with(M4.mul(M4.t(cx + 38, y + 32, z), M4.rz(-PI / 2)), () => P.cyl(0, 0, 0, 5, 0.4, 14, 10));
        P.color([0.02, 0.02, 0.02]);
        const gl = [...Array(17)].map((_, i) => [
          cx + 32 + Math.cos((i / 16) * TAU) * 0,
          y + 37 + Math.sin((i / 16) * TAU) * 6,
          z + 10 + Math.cos((i / 16) * TAU) * 6,
        ]);
        P.tube(gl, 0.7, 5, 0);
      }
      if (b.kind === 'tv')
        for (const s of [-1, 1]) {
          P.color(lin('#d9dcdf'));
          P.with(M4.mul(M4.t(cx + s * 44, gy + b.H + 26, b.y + b.d * 0.5), M4.mul(M4.ry(s * 0.5), M4.rx(1))), () => {
            P.lathe(
              [
                [0, 0],
                [14, 3],
                [26, 12],
              ],
              20,
            );
            P.lathe(
              [
                [26, 12.5],
                [14, 3.5],
                [0, 0.5],
              ],
              20,
            );
            P.cyl(0, 2, 0, 0.8, 0.8, 18, 6);
          });
          P.color(lin('#6a6c6e')).cyl(cx + s * 44, gy + b.H, b.y + b.d * 0.5, 3, 3, 24, 8);
        }
    } else {
      const gy = fs(F.h, b.x + b.w / 2, b.y + b.d / 2) + (fs(F.city, b.x, b.y) > 0 ? 2.2 : 0);
      b.gy = gy;
      (LM3[b.kind] || LM3.shed)(B, b, gy, r);
    }
    if (!b.H) b.H = 60;
  }
  // plaza paving uses the same atlas
  const q = get(8000, 5000);
  const base = q.A.p.length / 3;
  for (const k of ['p', 'n', 'u', 'c']) for (const v of W3.pl[k]) q.A[k].push(v);
  for (const v of W3.pl.i) q.A.i.push(v + base);
  const m = (W3.bm = new THREE.MeshStandardMaterial({
    map: ATL.map,
    normalMap: ATL.normal,
    roughnessMap: ATL.orm,
    metalnessMap: ATL.orm,
    emissiveMap: ATL.em,
    emissive: new THREE.Color(1, 1, 1),
    emissiveIntensity: 0,
    roughness: 1,
    metalness: 1,
    vertexColors: true,
    envMapIntensity: 1,
  }));
  facadeSurface(m);
  const sm = (W3.sm = new THREE.MeshStandardMaterial({
    map: ctex(SGC),
    emissiveMap: null,
    emissive: new THREE.Color(1, 1, 1),
    emissiveIntensity: 0.15,
    roughness: 0.4,
  }));
  sm.emissiveMap = sm.map;
  W3.pm = propSurface(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.02, envMapIntensity: 0.8 }),
    'bld',
  );
  for (const [, B] of G2)
    for (const [g, mt, cs] of [
      [B.A, m, 1],
      [B.P, W3.pm, 1],
      [B.S, sm, 0],
    ]) {
      if (!g.p.length) continue;
      const o = new THREE.Mesh(g.geo(), mt);
      o.castShadow = !!cs;
      o.receiveShadow = true;
      o.matrixAutoUpdate = false;
      SC.add(inRefl(o));
    }
}
