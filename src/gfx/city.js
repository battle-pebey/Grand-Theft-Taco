'use strict';
/* ---------- skyscrapers, Vista City landmarks, gun stores, garages, street furniture, traffic lights ---------- */
/* a wall loop through points in order: front left, front right, back right, back left */
function ringWall(B, pts, y0, h, o) {
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    B.wall(p[0], p[1], q[0], q[1], y0, h, o);
  });
  if (o.top === 0) return;
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length,
    cz = pts.reduce((s, p) => s + p[1], 0) / pts.length,
    c = [cx, y0 + h, cz];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    B.A.quad([p[0], y0 + h, p[1]], [q[0], y0 + h, q[1]], c, c, tuv('roofF'));
  });
}
const cutBox = (x, z, w, d, k) => [
  [x + k, z + d],
  [x + w - k, z + d],
  [x + w, z + d - k],
  [x + w, z + k],
  [x + w - k, z],
  [x + k, z],
  [x, z + k],
  [x, z + d - k],
];
const oval = (cx, cz, rx, rz, n) =>
  [...Array(n)].map((_, i) => {
    const a = PI / 2 + PI / n - (i / n) * TAU;
    return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz];
  });
/* window textures that read well on a tall building: [unlit, lit, tile width, tile height] */
const SKIN = {
  glass: ['curt', 'curtL', 120, 150],
  blue: ['blueG', 'blueGL', 120, 150],
  bronze: ['bronzeG', 'bronzeGL', 120, 150],
  grid: ['gridW', 'gridWL', 110, 150],
  band: ['band', 'bandL', 130, 150],
  rib: ['rib', 'ribL', 88, 86],
  arch: ['arch', 'archL', 46, 46],
  balc: ['balc', 'balcL', 46, 43],
};
const skinOpt = (k, seed, top) => {
  const s = SKIN[k];
  return { bay: s[2], fh: s[3], top, t: (f, i) => s[h2(i, f, seed) < 0.5 ? 1 : 0] };
};
function roofClutter(P, x, z, w, d, y, r, big) {
  for (let i = 0; i < (big ? 7 : 4); i++) {
    const a = x + 16 + r() * (w - 32),
      c = z + 14 + r() * (d - 28);
    P.color(lin('#a9acae')).box(a, y + 5, c, 16, 10, 12);
    P.color(lin('#3a3c3f')).cyl(a, y + 10, c, 4.4, 4.4, 0.6, 12);
  }
  P.color(lin('#8f8b82')).box(x + w * 0.5, y + 16, z + d * 0.35, Math.min(46, w * 0.34), 32, Math.min(38, d * 0.3));
  P.color(lin('#6a6c6e')).tube(
    [
      [x + 12, y + 4, z + d * 0.7],
      [x + w * 0.6, y + 4, z + d * 0.7],
      [x + w * 0.6, y + 4, z + d * 0.45],
    ],
    1.8,
    6,
    0,
  );
}
function parapet(P, x, z, w, d, y, h, col) {
  P.color(lin(col));
  P.box(x + w / 2, y + h / 2, z + 2, w, h, 4);
  P.box(x + w / 2, y + h / 2, z + d - 2, w, h, 4);
  P.box(x + 2, y + h / 2, z + d / 2, 4, h, d);
  P.box(x + w - 2, y + h / 2, z + d / 2, 4, h, d);
}
/* one tower. b.fl storeys, b.st picks the shape */
function skyTower(B, b, gy, r) {
  const A = B.A,
    P = B.P,
    { x, y: z, w, d } = b,
    fl = b.fl,
    Ht = fl * 43,
    cx = x + w / 2,
    cz = z + d / 2,
    sd = b.seed,
    st = b.st === undefined ? Math.floor(r() * 7) : b.st,
    pale = ['#e8e4da', '#d7cdbb', '#cfd4d6', '#dcc8b0', '#bfc6c9', '#e2d6c2', '#c9b9a6'],
    glassy = ['#ffffff', '#cfe6ff', '#ffe9c8', '#d5fff2', '#e8dcff'],
    col = pick2(r, pale),
    tint = pick2(r, glassy);
  b.H = Ht;
  b.gy = gy;
  // street level: lobby and shops behind glass, a canopy over the door
  const base = Math.min(Ht * 0.3, fl > 14 ? 96 : 48);
  A.color(lin(shade(col, -0.18)));
  B.wall(x, z + d, x + w, z + d, gy - 30, 30, { fl: 1, t: 'conc' });
  B.boxT(x, z, w, d, gy, base, {
    fl: base > 60 ? 2 : 1,
    bay: 48,
    top: 'roofF',
    t: (f, i, n) => (f ? 'glass' : i === (n >> 1) ? 'door2' : ['shopA', 'glass', 'shopC', 'glass'][(i + sd) % 4]),
  });
  P.color(lin(shade(col, 0.1))).box(cx, gy + base, cz, w + 5, 5, d + 5);
  P.color(lin('#2a2d30')).box(cx, gy + 42, z + d + 12, 54, 2.4, 26);
  for (const s of [-24, 24]) P.cyl(cx + s, gy, z + d + 23, 1.1, 1.1, 41, 8);
  const y0 = gy + base + 2,
    H1 = Ht - base;
  let topY = gy + Ht,
    tx = x,
    tz = z,
    tw = w,
    td = d,
    plain = true;
  const fins = (X, Z, Wd, D, y, h, c, every = 30) => {
    P.color(lin(c));
    for (let i = 0; i <= Math.round(Wd / every); i++)
      for (const s of [Z - 1.2, Z + D + 1.2]) P.box(X + (i * Wd) / Math.round(Wd / every), y + h / 2, s, 2.2, h, 3.4);
    for (let i = 0; i <= Math.round(D / every); i++)
      for (const s of [X - 1.2, X + Wd + 1.2]) P.box(s, y + h / 2, Z + (i * D) / Math.round(D / every), 3.4, h, 2.2);
  };
  if (st === 0) {
    // glass slab with a sloping crown
    A.color(lin(tint));
    B.boxT(x + 4, z + 4, w - 8, d - 8, y0, H1, skinOpt('blue', sd, 0));
    fins(x + 4, z + 4, w - 8, d - 8, y0, H1, '#dfe4e6', 44);
    const k = Math.min(90, w * 0.5),
      a = gy + Ht,
      X0 = x + 4,
      X1 = x + w - 4,
      Z0 = z + 4,
      Z1 = z + d - 4,
      uv = tuv('blueG');
    A.color(lin(tint));
    A.quad([X0, a, Z1], [X1, a, Z1], [X1, a + k, Z1], [X1, a + k, Z1], uv);
    A.quad([X1, a, Z0], [X0, a, Z0], [X1, a + k, Z0], [X1, a + k, Z0], uv);
    A.quad([X1, a, Z1], [X1, a, Z0], [X1, a + k, Z0], [X1, a + k, Z1], uv);
    A.quad([X0, a, Z1], [X1, a + k, Z1], [X1, a + k, Z0], [X0, a, Z0], tuv('roofF'));
    b.H = Ht + k * 0.5;
    plain = false;
  } else if (st === 1) {
    // art deco: setbacks, stone ribs, a lit crown and a spire
    const steps = [
      [0, 0.5, 0],
      [0.5, 0.74, 0.09],
      [0.74, 0.9, 0.19],
      [0.9, 1, 0.29],
    ];
    for (const [a, e, i] of steps) {
      const X = x + w * i * 0.9,
        Z = z + d * i * 0.9,
        Wd = w * (1 - i * 1.8),
        D = d * (1 - i * 1.8),
        yy = y0 + H1 * a,
        h = H1 * (e - a);
      A.color(lin(col));
      B.boxT(X, Z, Wd, D, yy, h, skinOpt('rib', sd + a * 9, 'roofF'));
      fins(X, Z, Wd, D, yy, h + 8, shade(col, 0.14), 44);
      P.color(lin(shade(col, 0.2))).box(X + Wd / 2, yy + h, Z + D / 2, Wd + 8, 6, D + 8);
    }
    P.color(lin('#c9a24a')).lathe(
      [
        [w * 0.2, 0],
        [w * 0.17, 16],
        [w * 0.1, 40],
        [5, 66],
        [1.5, 130],
        [0, 131],
      ],
      8,
      cx,
      gy + Ht,
      cz,
    );
    P.color([4, 0.2, 0.15]).sph(cx, gy + Ht + 132, cz, 2.6, 2.6, 2.6, 8, 6);
    plain = false;
  } else if (st === 2) {
    // concrete grid, deep windows, a glowing penthouse
    A.color(lin(col));
    B.boxT(x + 3, z + 3, w - 6, d - 6, y0, H1 * 0.93, skinOpt('grid', sd, 'roofF'));
    A.color(lin(tint));
    B.boxT(x + 16, z + 16, w - 32, d - 32, y0 + H1 * 0.93, H1 * 0.07, { fl: 1, bay: 60, t: 'glass' });
    P.color(lin(col)).box(cx, gy + Ht + 2, cz, w, 5, d);
    topY = gy + Ht + 4;
  } else if (st === 3) {
    // eight-sided glass with a cut crown
    const k = Math.min(w, d) * 0.22;
    A.color(lin(tint));
    ringWall(B, cutBox(x + 4, z + 4, w - 8, d - 8, k), y0, H1 * 0.84, skinOpt('bronze', sd, 1));
    ringWall(B, cutBox(x + 18, z + 18, w - 36, d - 36, k), y0 + H1 * 0.84, H1 * 0.16, skinOpt('bronze', sd + 1, 1));
    P.color(lin('#e0d8c6'));
    for (const q of cutBox(x + 4, z + 4, w - 8, d - 8, k)) P.cyl(q[0], y0, q[1], 2.6, 2.6, H1 * 0.84 + 12, 6);
    tx = x + 22;
    tz = z + 22;
    tw = w - 44;
    td = d - 44;
  } else if (st === 4) {
    // two slabs side by side with sky bridges
    const s = w >= d,
      g = (s ? w : d) * 0.12,
      half = ((s ? w : d) - g) / 2,
      low = H1 * 0.8;
    A.color(lin(tint));
    if (s) {
      B.boxT(x, z, half, d, y0, H1, skinOpt('glass', sd, 'roofF'));
      B.boxT(x + half + g, z, half, d, y0, low, skinOpt('glass', sd + 3, 'roofF'));
    } else {
      B.boxT(x, z, w, half, y0, low, skinOpt('glass', sd, 'roofF'));
      B.boxT(x, z + half + g, w, half, y0, H1, skinOpt('glass', sd + 3, 'roofF'));
    }
    P.color(lin('#e9e9e4'));
    for (const u of [0.3, 0.55, 0.78])
      P.box(cx, y0 + H1 * u, cz, s ? g + 4 : w * 0.4, 20, s ? d * 0.4 : g + 4);
    P.color(lin('#f0f0ec'));
    for (const [X, Z, Wd, D, h] of s
      ? [
          [x, z, half, d, H1],
          [x + half + g, z, half, d, low],
        ]
      : [
          [x, z, w, half, low],
          [x, z + half + g, w, half, H1],
        ]) {
      P.box(X + 2, y0 + h / 2 + 8, Z + 2, 6, h + 16, 6);
      P.box(X + Wd - 2, y0 + h / 2 + 8, Z + 2, 6, h + 16, 6);
      P.box(X + 2, y0 + h / 2 + 8, Z + D - 2, 6, h + 16, 6);
      P.box(X + Wd - 2, y0 + h / 2 + 8, Z + D - 2, 6, h + 16, 6);
      P.box(X + Wd / 2, y0 + h + 13, Z + D / 2, Wd, 4, D);
    }
    plain = false;
  } else if (st === 5) {
    // rounded tower with white floor bands
    A.color(lin(tint));
    const n = 16,
      k = H1 > 900 ? [0, 0.6, 0.85, 1] : [0, 1];
    for (let i = 0; i < k.length - 1; i++) {
      const s = 0.49 - i * 0.07;
      ringWall(B, oval(cx, cz, w * s, d * s, n), y0 + H1 * k[i], H1 * (k[i + 1] - k[i]), {
        n: 1,
        fh: 150,
        top: 1,
        t: (f) => (h2(f, i, sd) < 0.5 ? 'bandL' : 'band'),
      });
    }
    tx = cx - w * 0.2;
    tz = cz - d * 0.2;
    tw = w * 0.4;
    td = d * 0.4;
  } else {
    // flats: balconies all the way up
    A.color(lin(col));
    B.boxT(x + 8, z + 8, w - 16, d - 16, y0, H1, skinOpt('balc', sd, 'roofF'));
    for (let f = 0; f < Math.round(H1 / 43); f++) {
      const y = y0 + f * 43;
      P.color(lin('#f1ede3')).box(cx, y, cz, w, 3, d);
      P.color(lin(f % 2 ? '#a9c0c6' : '#9fb7be'));
      P.box(cx, y + 8, z + d - 0.5, w, 11, 0.8);
      P.box(cx, y + 8, z + 0.5, w, 11, 0.8);
      P.box(x + 0.5, y + 8, cz, 0.8, 11, d);
      P.box(x + w - 0.5, y + 8, cz, 0.8, 11, d);
    }
  }
  if (plain) {
    parapet(P, tx, tz, tw, td, topY - 1, 11, shade(col, -0.1));
    roofClutter(P, tx, tz, tw, td, topY, r, tw > 120);
    if (fl > 20 && r() < 0.5) {
      // helipad
      P.color(lin('#5c6063')).cyl(tx + tw * 0.5, topY + 34, tz + td * 0.72, 30, 30, 4, 24);
      P.color(lin('#f2f0e6')).lathe(
        [
          [22, 0],
          [25, 0.3],
          [26, 0],
        ],
        28,
        tx + tw * 0.5,
        topY + 38.2,
        tz + td * 0.72,
      );
      for (const s of [-6, 6]) P.box(tx + tw * 0.5 + s, topY + 38.3, tz + td * 0.72, 3, 0.5, 20);
      P.box(tx + tw * 0.5, topY + 38.3, tz + td * 0.72, 12, 0.5, 3);
    } else if (fl > 12) {
      P.color(lin('#9a9da0')).cyl(tx + tw * 0.5, topY + 30, tz + td * 0.35, 1.6, 0.5, 90, 6);
      P.color([4, 0.2, 0.15]).sph(tx + tw * 0.5, topY + 121, tz + td * 0.35, 2.2, 2.2, 2.2, 6, 5);
    }
    if (fl < 15 && r() < 0.55) {
      // advert on the roof edge
      const q = Math.min(tw - 10, 130);
      P.color(lin('#4a4e52'));
      for (const s of [-0.4, 0, 0.4]) P.box(cx + s * q, topY + 22, tz + td - 12, 2, 44, 2);
      P.box(cx, topY + 46, tz + td - 10, q + 4, q / 2 + 4, 3);
      putAd(cx, tz + td - 8, topY + 46, q, q / 2, 0, adBoard(sd % 14));
    }
  }
  if (fl > 9 && h2(sd, 4) < 0.6)
    B.sign(
      ['BANCO NADA', 'GRUPO BIGOTE', 'SEGUROS OJALÁ', 'VISTA TRUST', 'NACHO CAPITAL', 'TELECOM ¿BUENO?', 'LAW & BARGAIN'][sd % 7],
      cx,
      z + d + 2,
      gy + base - 9,
      Math.min(150, w - 30),
      14,
      0,
      NEONC[sd % 5],
    );
}
/* a giant taco, standing on its fold, k = size */
function tacoGeo(G, k) {
  const shell = lin('#e2a63a'),
    N2 = 22,
    R = 60 * k;
  for (const s of [-1, 1]) {
    const rows = [];
    for (let j = 0; j <= 8; j++) {
      const v = j / 8,
        row = [];
      for (let i = 0; i <= N2; i++) {
        const a = PI + (i / N2) * PI,
          q = R * lerp(0.02, 1, v);
        row.push([
          Math.cos(a) * q,
          R + Math.sin(a) * q,
          s * (4 * k + Math.pow(1 - v * Math.abs(Math.sin(a)), 1.4) * 17 * k) + Math.sin(i * 2.1 + j) * k * 0.5,
        ]);
      }
      rows.push(row);
    }
    const cf = (j, i) => shadeL(shell, 0.75 + h2(i, j, 4) * 0.45);
    G.grid(rows, { cf });
    G.grid(rows, { cf, flip: 1 });
  }
  // filling piled along the open top
  const r = mulberry(12);
  for (let i = 0; i < 150; i++) {
    const u = r() * 2 - 1,
      c = ['#4f9a3a', '#6bb04a', '#c8321f', '#7a3f22', '#8a4a28', '#f2c53d', '#f4ead0'][(r() * 7) | 0],
      s = (3 + r() * 5) * k;
    G.color(lin(c)).sph(u * R * 0.93, R * (0.93 + r() * 0.16), (r() - 0.5) * 38 * k, s * 1.3, s * 0.8, s, 6, 5);
  }
}
Object.assign(LM3, {
  sky: (B, b, gy, r) => skyTower(B, b, gy, r),
  gwall(B, b) {
    b.H = b.h;
  },
  lake(B, b) {
    b.H = 5;
  },
  tacotower(B, b, gy, r) {
    b.fl = 38;
    b.st = 2;
    skyTower(B, b, gy, r);
    const y = gy + b.H;
    B.P.color(lin('#2a2d30')).cyl(b.x + b.w / 2, y, b.y + b.d / 2, 26, 20, 40, 16);
    W3.taco = [b.x + b.w / 2, y + 36, b.y + b.d / 2];
    for (const [z, a] of [
      [b.y + b.d + 3, 0],
      [b.y - 3, PI],
    ])
      B.sign('TACO TOWER', b.x + b.w / 2, z, y - 42, b.w * 0.86, 44, a, '#ffb52e');
    b.H += 40;
  },
  cityhall(B, b, gy, r) {
    const A = B.A,
      P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2;
    b.H = 150;
    A.color(lin('#efe7d6'));
    B.boxT(x, z, w, d - 30, gy - 20, 140, { fl: 3, bay: 46, t: (f, i) => (f ? (i % 2 ? 'archL' : 'arch') : 'stone') });
    P.color(lin('#f4eee0')).box(cx, gy + 122, z + d / 2 - 15, w + 10, 8, d - 18);
    for (let i = 0; i < 6; i++) P.box(cx, gy + 2 + i * 3, z + d - 6 - i * 5, w * 0.5 - i * 4, 3.2, 40 - i * 5);
    for (let i = 0; i < 8; i++)
      P.loft(
        [
          { c: [cx - w * 0.2 + (i * w * 0.4) / 7, gy + 18, z + d - 20], rx: 7.5 },
          { c: [cx - w * 0.2 + (i * w * 0.4) / 7, gy + 23, z + d - 20], rx: 5.6 },
          { c: [cx - w * 0.2 + (i * w * 0.4) / 7, gy + 104, z + d - 20], rx: 4.8 },
          { c: [cx - w * 0.2 + (i * w * 0.4) / 7, gy + 110, z + d - 20], rx: 7.5 },
        ],
        14,
        { cap: 1 },
      );
    P.box(cx, gy + 116, z + d - 20, w * 0.46, 12, 36);
    // dome
    P.color(lin('#e9e1cf')).cyl(cx, gy + 124, z + d * 0.42, 58, 56, 44, 28);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      P.cyl(cx + Math.cos(a) * 60, gy + 126, z + d * 0.42 + Math.sin(a) * 60, 2.6, 2.6, 40, 8);
    }
    P.color(lin('#c79a3a')).sph(cx, gy + 168, z + d * 0.42, 57, 62, 57, 28, 14, 1, { v1: 0.5 });
    P.color(lin('#e9e1cf')).cyl(cx, gy + 226, z + d * 0.42, 13, 11, 24, 12);
    P.color(lin('#c79a3a')).cyl(cx, gy + 250, z + d * 0.42, 12, 0.5, 30, 12);
    B.sign('VISTA CITY HALL', cx, z + d - 1, gy + 116, w * 0.36, 9, 0, '#3a2c14', '#efe7d6');
    // bronze mayor on a burro
    const sx = cx,
      sz = z + d + 34,
      br = lin('#6b5a3a');
    P.color(lin('#b9b0a0')).box(sx, gy + 9, sz, 44, 18, 24);
    P.color(br).sph(sx, gy + 36, sz, 16, 9, 7.5, 14, 10);
    for (const [a, c] of [
      [-10, -4],
      [-10, 4],
      [10, -4],
      [10, 4],
    ])
      P.cyl(sx + a, gy + 18, sz + c, 1.8, 2.4, 16, 8);
    P.tube(
      [
        [sx + 12, gy + 40, sz],
        [sx + 20, gy + 50, sz],
      ],
      4.4,
      8,
    );
    P.sph(sx + 25, gy + 51, sz, 8, 4.4, 4, 10, 8);
    for (const s of [-1, 1]) P.cyl(sx + 19, gy + 53, sz + s * 2.6, 1.6, 0.4, 11, 6);
    P.sph(sx - 1, gy + 52, sz, 6.4, 10, 6, 12, 9);
    P.sph(sx, gy + 66, sz, 4.6, 5.4, 4.6, 12, 9);
    P.cyl(sx, gy + 69.5, sz, 15, 14, 1.4, 20).cyl(sx, gy + 70, sz, 5.4, 3, 8, 14);
    P.tube(
      [
        [sx + 2, gy + 58, sz + 5],
        [sx + 12, gy + 62, sz + 9],
        [sx + 17, gy + 74, sz + 9],
      ],
      1.9,
      7,
    );
    addD('treebox', sx - 16, sz);
    addD('treebox', sx, sz);
    addD('treebox', sx + 16, sz);
  },
  stadium(B, b, gy, r) {
    const P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2,
      cz = z + d / 2,
      n = 40;
    b.H = 150;
    B.A.color(lin('#dfe3e4'));
    const ring = (k) => oval(cx, cz, (w / 2) * k, (d / 2) * k, n);
    ringWall(B, ring(0.99), gy - 20, 150, { n: 1, fl: 3, top: 0, t: (f) => (f === 0 ? 'shopB' : f === 1 ? 'band' : 'ribL') });
    const R = [0.99, 0.9, 0.8, 0.7, 0.56].map(ring),
      H = [130, 112, 78, 48, 8];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (let k = 0; k < 4; k++) {
        const a = R[k][i],
          q = R[k][j],
          e = R[k + 1][j],
          f = R[k + 1][i];
        P.color(shadeL(lin(['#1f6f4a', '#f2f0e6', '#c8321f'][((i / 13) | 0) % 3]), 0.8 + 0.3 * h2(i, k)));
        P.quad([a[0], gy + H[k], a[1]], [q[0], gy + H[k], q[1]], [e[0], gy + H[k + 1], e[1]], [f[0], gy + H[k + 1], f[1]]);
      }
      // roof ring on masts
      const o = ring(1.02)[i],
        o2 = ring(1.02)[j],
        m = ring(0.76)[i],
        m2 = ring(0.76)[j];
      P.color(lin('#f4f4ef')).quad([o[0], gy + 152, o[1]], [o2[0], gy + 152, o2[1]], [m2[0], gy + 168, m2[1]], [m[0], gy + 168, m[1]]);
      P.quad([m[0], gy + 166, m[1]], [m2[0], gy + 166, m2[1]], [o2[0], gy + 150, o2[1]], [o[0], gy + 150, o[1]]);
      if (i % 4 === 0) P.color(lin('#8d9498')).cyl(o[0], gy, o[1], 3.4, 2.4, 190, 8);
    }
    P.color(lin('#4f8f3c')).box(cx, gy + 6, cz, w * 0.6, 3, d * 0.5);
    for (let i = 0; i < 8; i++)
      P.color(lin(i % 2 ? '#5a9c45' : '#4a8838')).box(cx + (i - 3.5) * w * 0.07, gy + 7.7, cz, w * 0.07, 0.4, d * 0.46);
    P.color(lin('#f4f4ef')).box(cx, gy + 8.1, cz, 1.4, 0.3, d * 0.46);
    B.sign('ESTADIO VISTA', cx, z + d + 3, gy + 118, 190, 30, 0, '#ffffff', '#14402c');
  },
  hat(B, b, gy, r) {
    // observation tower wearing a sombrero
    const P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2,
      cz = z + d / 2;
    b.H = 130;
    B.A.color(lin('#d9cdb8'));
    B.boxT(x, z, w, d, gy - 20, 64, { fl: 1, bay: 50, fh: 60, t: (f, i, n) => (i === (n >> 1) ? 'door2' : 'shopA') });
    P.color(lin('#e9e6dd'));
    P.lathe(
      [
        [34, 40],
        [20, 150],
        [14, 420],
        [17, 640],
        [30, 690],
      ],
      20,
      cx,
      gy,
      cz,
    );
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + PI / 4;
      P.tube(
        [
          [cx + Math.cos(a) * 60, gy + 30, cz + Math.sin(a) * 60],
          [cx + Math.cos(a) * 26, gy + 230, cz + Math.sin(a) * 26],
          [cx + Math.cos(a) * 12, gy + 420, cz + Math.sin(a) * 12],
        ],
        5,
        8,
        0,
      );
    }
    const straw = lin('#e0b654'),
      red = lin('#c8321f');
    P.color(straw).lathe(
      [
        [30, 690],
        [90, 694],
        [136, 712],
        [150, 738],
        [144, 741],
        [122, 722],
        [70, 712],
        [58, 760],
        [44, 812],
        [20, 832],
        [0, 834],
      ],
      40,
      cx,
      gy,
      cz,
    );
    P.color(red).lathe(
      [
        [70.5, 713],
        [67, 730],
        [64.5, 740],
      ],
      40,
      cx,
      gy,
      cz,
    );
    P.lathe(
      [
        [151, 737],
        [152, 742],
        [145, 743],
      ],
      40,
      cx,
      gy,
      cz,
    );
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU;
      P.color([1.8, 1.5, 0.9]).sph(cx + Math.cos(a) * 150, gy + 735, cz + Math.sin(a) * 150, 3, 3, 3, 6, 5);
      if (i % 2) P.color(lin('#f4efe0')).sph(cx + Math.cos(a) * 104, gy + 712, cz + Math.sin(a) * 104, 7, 1.6, 7, 6, 4);
    }
    B.sign('THE HAT — REVOLVING RESTAURANT (STUCK)', cx, z + d + 3, gy + 32, w * 0.94, 11, 0, '#ffb52e');
  },
  mall(B, b, gy, r) {
    const P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2;
    b.H = 110;
    B.A.color(lin('#e9dfce'));
    B.boxT(x, z, w, d, gy - 20, 120, { fl: 2, bay: 56, t: (f, i) => (f ? (i % 3 ? 'plain' : 'glass') : ['shopA', 'shopB', 'shopC', 'glass'][i % 4]) });
    parapet(P, x, z, w, d, gy + 99, 14, '#c8b9a0');
    roofClutter(P, x, z, w, d, gy + 100, r, 1);
    const rows = [...Array(9)].map((_, j) => {
      const a = (j / 8) * PI;
      return [
        [cx - Math.cos(a) * 62, gy + 70 + Math.sin(a) * 66, z + d * 0.25],
        [cx - Math.cos(a) * 62, gy + 70 + Math.sin(a) * 66, z + d + 20],
      ];
    });
    P.color(lin('#8fb0ba')).grid(rows, { flip: 1 });
    P.color(lin('#c8321f')).box(cx, gy + 54, z + d + 10, 140, 8, 26);
    B.sign('MEGA MALL VISTA', cx, z + d + 22, gy + 92, 120, 26, 0, '#ff4f9a');
    ['ZAPATOS Y MÁS ZAPATOS', 'GAP (IN SECURITY)', 'FOOD COURT: SUPREME'].forEach((t, i) =>
      B.sign(t, x + w * [0.17, 0.83, 0.17][i], z + d + 3, gy + [78, 78, 52][i], w * 0.28, 15, 0, NEONC[i + 1]),
    );
  },
  wheel(B, b, gy, r) {
    const P = B.P,
      { x, y: z, w, d } = b,
      cx = x + w / 2,
      cz = z + d / 2;
    b.H = 24;
    P.color(lin('#8a6844')).box(cx, gy + 4, cz, w, 10, d);
    P.color(lin('#e9e9e4'));
    for (const s of [-1, 1])
      for (const q of [-1, 1])
        P.tube(
          [
            [cx + q * 64, gy + 4, cz + s * 25],
            [cx, gy + 190, cz + s * 15],
          ],
          4,
          8,
        );
    W3.wheel = [cx, gy + 190, cz];
    B.sign('LA RUEDA', cx, z + d + 2, gy + 16, 90, 14, 0, '#35e0e8');
  },
  modshop(B, b, gy, r) {
    b.H = 78;
    b.gy = gy;
    const M = M4.mul(M4.t(b.x + b.w / 2, gy, b.y + b.d / 2), M4.ry(b.south ? 0 : PI)),
      olds = [B.A, B.P, B.S].map((g) => [g, g.at(M)]),
      A = B.A,
      P = B.P,
      w = b.w,
      d = b.d,
      L = -w / 2,
      F2 = d / 2,
      h = 78,
      part = L + 96;
    // outside, with the bay (left) open at the front
    A.color(lin('#5b6a72'));
    B.wall(part, F2, w / 2, F2, 0, h, { fl: 1, n: 2, t: (f, i) => (i ? 'shopC' : 'door2') });
    B.wall(w / 2, F2, w / 2, -F2, -20, h + 20, { fl: 1, bay: 60, t: 'corr' });
    B.wall(w / 2, -F2, L, -F2, -20, h + 20, { fl: 1, bay: 60, t: 'brick' });
    B.wall(L, -F2, L, F2, -20, h + 20, { fl: 1, bay: 60, t: (f, i) => (i === 1 ? 'mural' : 'brick') });
    B.wall(L, F2, part, F2, 58, 20, { fl: 1, n: 2, t: 'conc' }); // above the door
    B.flat(L, -F2, w, d, h, 'roofF');
    // inside the bay
    A.color(lin('#c9ced0'));
    B.wall(L + 7, F2, L + 7, -F2 + 7, 0, h - 4, { fl: 1, t: 'corr' }); // faces in
    B.wall(part - 7, -F2 + 7, part - 7, F2, 0, h - 4, { fl: 1, t: 'corr' });
    B.wall(L + 7, -F2 + 7, part - 7, -F2 + 7, 0, h - 4, { fl: 1, t: 'mural' });
    B.flat(L + 7, -F2 + 7, 82, d - 7, 0.5, 'conc', 40);
    P.color(lin('#3a3d40')).quad([L + 7, h - 4, -F2 + 7], [part - 7, h - 4, -F2 + 7], [part - 7, h - 4, F2], [L + 7, h - 4, F2]);
    // door frame, and the shutter rolled up above
    P.color(lin('#f2c230'));
    for (const s of [L + 4, part - 4]) P.box(s, 29, F2 + 1, 8, 58, 4);
    P.color(lin('#8d9498')).with(M4.mul(M4.t(L + 8, 54, F2 - 6), M4.rz(-PI / 2)), () => P.cyl(0, 0, 0, 5, 5, 80, 12));
    // painted floor box, lift arms, tool chests, tyres
    P.color(lin('#f2c230'));
    for (const s of [-1, 1]) P.box(L + 48 + s * 26, 0.9, -2, 1.6, 0.4, 84);
    P.color(lin('#c8321f'));
    for (const s of [-1, 1]) P.box(L + 48 + s * 34, 24, -34, 5, 48, 7);
    for (let i = 0; i < 3; i++) P.color(lin(['#c8321f', '#1f5f9f', '#22262a'][i])).box(L + 24 + i * 24, 9, -F2 + 15, 20, 18, 11);
    for (let i = 0; i < 6; i++)
      P.color(lin('#16171a')).with(M4.t(L + 17, 3 + (i % 3) * 5, 34 + ((i / 3) | 0) * 16), () =>
        P.tube(
          [...Array(13)].map((_, k) => [Math.cos((k / 12) * TAU) * 5.4, 0, Math.sin((k / 12) * TAU) * 5.4]),
          2.3,
          6,
          0,
        ),
      );
    P.color([2.6, 2.7, 2.8]);
    for (const q of [-36, 0, 36]) P.box(L + 48, h - 6, q, 56, 1.4, 3);
    // pink and cyan neon
    for (const [c, y] of [
      [[2.6, 0.3, 1.4], h + 3],
      [[0.2, 2.1, 2.4], h + 6.5],
    ])
      P.color(c).box(0, y, F2 + 2, w + 3, 1.3, 1.3);
    parapet(P, L, -F2, w, d, h, 9, '#22262a');
    B.sign(b.name.toUpperCase(), 0, F2 + 3, h + 24, 176, 30, 0, '#39e0d8', '#10131a');
    P.color(lin('#22262a'));
    for (const s of [-70, 70]) P.box(s, h + 8, F2 - 2, 3, 20, 3);
    B.sign('PAINT · TURBO · REGRET', part + 48, F2 + 3, 66, 84, 9, 0, '#ffb52e');
    for (const [g, o] of olds) g.m = o;
    // concrete apron from the street to the door
    const s = b.south ? 1 : -1;
    CITY.solid
      .at(b.x, b.y)
      .color(lin('#9a968c'))
      .box(b.x + b.w / 2, gy - 1.4, b.y + b.d / 2 + s * (d / 2 + 16), w, 3, 32);
  },
});
HS.gunstore = { col: '#39443b', fl: 1, tile: false, s: 'GUNS · AMMO · EXTRA CHEESE' };
function gunstoreExtras(B, b) {
  const P = B.P,
    gy = b.gy,
    cx = b.x + b.w / 2,
    f = b.y + b.d,
    y = gy + b.H;
  B.sign('AMMU-NACHO', cx, f - 4, y + 24, Math.min(b.w, 150), 30, 0, '#ffb52e', '#16181a');
  P.color(lin('#2a2d30'));
  for (const s of [-0.4, 0.4]) P.box(cx + s * Math.min(b.w, 150), y + 12, f - 5, 3, 26, 3);
  // a corn chip dripping cheese, with a bullet stuck in it
  const t = [cx, y + 40, f - 12];
  P.color(lin('#e8b243'));
  const c3 = [
    [-26, 0],
    [26, 0],
    [0, 44],
  ];
  for (const s of [1, -1]) {
    const q = c3.map((p) => [t[0] + p[0], t[1] + p[1], t[2] + s * 3]);
    s > 0 ? P.quad(q[0], q[1], q[2], q[2]) : P.quad(q[1], q[0], q[2], q[2]);
  }
  for (let i = 0; i < 3; i++) {
    const a = c3[i],
      q = c3[(i + 1) % 3];
    P.quad([t[0] + a[0], t[1] + a[1], t[2] - 3], [t[0] + q[0], t[1] + q[1], t[2] - 3], [t[0] + q[0], t[1] + q[1], t[2] + 3], [t[0] + a[0], t[1] + a[1], t[2] + 3]);
  }
  P.color(lin('#f6c81f'));
  for (let i = 0; i < 9; i++) P.sph(t[0] - 20 + i * 5, t[1] + 7 - (i % 3) * 3, t[2] + 3.5, 4, 5 + (i % 3) * 3, 2.4, 8, 6);
  P.with(M4.mul(M4.t(t[0], t[1] + 18, t[2] - 14), M4.rx(PI / 2)), () => {
    P.color(lin('#c99a3a')).cyl(0, 0, 0, 5, 5, 24, 14);
    P.color(lin('#a8562e')).cyl(0, 24, 0, 4.6, 0.6, 13, 14);
  });
  // sandbags by the wall
  P.color(lin('#a08f68'));
  for (let i = 0; i < 9; i++) P.rbox(b.x + 9 + (i % 5) * 9 + (i > 4 ? 4 : 0), gy + 3 + (i > 4 ? 5 : 0), f + 6, 10, 5.6, 7, 0.5, 5);
}

/* ---------- park, kerbs, poles and other street furniture ---------- */
// [across, down, kind, turn, size] in a park
const PARKTHINGS = [
  [0.12, 0.2, 'picnic', 0.3, 1],
  [0.24, 0.14, 'picnic', 1.2, 1],
  [0.8, 0.18, 'picnic', 2, 1],
  [0.9, 0.3, 'picnic', 0.1, 1],
  [0.66, 0.1, 'coffee', 0.2, 1],
  [0.17, 0.27, 'jacaranda', 0, 0.62],
  [0.87, 0.12, 'jacaranda', 2, 0.7],
  [0.1, 0.86, 'jacaranda', 4, 0.66],
  [0.9, 0.84, 'jacaranda', 1, 0.6],
  // nobody knows who keeps moving them closer to the lake
  [0.3, 0.8, 'gnome', 3, 1],
  [0.33, 0.82, 'gnome', 2.6, 1],
  [0.36, 0.83, 'gnome', 3.3, 1],
  [0.7, 0.84, 'gnome', 3.6, 1.4],
];
function buildParks() {
  for (const p of PARKS) {
    for (const [u, v, k, a, s] of PARKTHINGS) {
      const x = p.x + p.w * u,
        z = p.y + p.d * v;
      if (solidAt(x, z, 8)) continue;
      prop(k, x, fs(F.h, x, z) + 2.4, z, a, s);
      if (k !== 'gnome') addD(k === 'jacaranda' ? 'jaca' : 'ptable', x, z);
    }
    const y = fs(F.h, p.cx, p.cy) + 2.5,
      S = CITY.solid.at(p.cx, p.cy),
      patch = (x, z, w, d, h, c) => {
        const n = Math.ceil(w / 50),
          m = Math.ceil(d / 50);
        for (let j = 0; j < m; j++)
          for (let i = 0; i < n; i++) {
            const x0 = x + (i * w) / n,
              x1 = x + ((i + 1) * w) / n,
              z0 = z + (j * d) / m,
              z1 = z + ((j + 1) * d) / m,
              H = (a, b) => fs(F.h, a, b) + 2.3 + h;
            S.color(shadeL(lin(c), 0.86 + h2(i, j, w | 0) * 0.28));
            S.quad([x0, H(x0, z1), z1], [x1, H(x1, z1), z1], [x1, H(x1, z0), z0], [x0, H(x0, z0), z0]);
          }
      };
    patch(p.x + 8, p.y + 8, p.w - 16, p.d - 16, 0.15, '#5f8240');
    patch(p.x + p.w / 2 - 17, p.y + 8, 34, p.d - 16, 0.35, '#c9b48c');
    patch(p.x + 8, p.y + p.d * 0.36, p.w - 16, 26, 0.33, '#c9b48c');
    // the lake, with a stone rim; solid boxes keep you out of it
    const n = 48,
      rim = (k, h) => [...Array(n + 1)].map((_, i) => [p.cx + Math.cos((i / n) * TAU) * p.rx * k, y + h, p.cy + Math.sin((i / n) * TAU) * p.ry * k]);
    S.color(lin('#a39c8e')).grid([rim(1.06, -1), rim(1.06, 4), rim(1, 4), rim(0.99, 0)], { flip: 1 });
    const wt = new THREE.Mesh(
      new THREE.CircleGeometry(1, 48),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(0.03, 0.17, 0.17), roughness: 0.08, metalness: 0.15, envMapIntensity: 1.3 }),
    );
    wt.rotation.x = -PI / 2;
    wt.scale.set(p.rx, p.ry, 1);
    wt.position.set(p.cx, y + 1.6, p.cy);
    wt.receiveShadow = true;
    SC.add(inRefl(wt));
    S.color([0.75, 0.85, 0.9]);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      S.tube(
        [0, 0.3, 0.6, 1].map((u) => [p.cx + Math.cos(a) * u * 26, y + 2 + Math.sin(u * PI * 0.97) * 44 + (1 - u) * 8, p.cy + Math.sin(a) * u * 26]),
        0.7,
        4,
        0,
      );
    }
    // trajineras: the painted party boats of Xochimilco
    for (const [u, v, a, nm] of [
      [-0.5, 0.25, 0.5, 'LUPITA'],
      [0.45, -0.35, -0.4, 'NO TIPS'],
    ])
      S.with(M4.mul(M4.t(p.cx + p.rx * u, y + 2, p.cy + p.ry * v), M4.ry(a)), () => {
        S.color(lin('#2a6fa0')).box(0, 2, 0, 62, 5, 20, { taper: 1.06 });
        S.color(lin('#e0902a')).box(0, 4.8, 0, 64, 1.2, 21);
        for (const s of [-24, 24]) for (const q of [-9, 9]) S.cyl(s, 5, q, 0.8, 0.8, 22, 6);
        for (let i = 0; i < 8; i++) S.color(lin(i % 2 ? '#d9327a' : '#f2c230')).box(-24.5 + i * 7, 28, 0, 7, 1.6, 23);
        for (let i = 0; i < 16; i++) S.color(lin(['#d9327a', '#f2c230', '#25b3bd', '#6fae3a'][i % 4])).sph(-26, 27 + Math.sin((i / 15) * PI) * 13, -11 + i * 1.47, 2.4, 2.4, 2.4, 6, 5);
      });
  }
}
function buildKerbs() {
  // a stone kerb round every pavement, yellow or red where you may not park
  for (const b of BLOCKS) {
    if (b.wet) continue;
    const S = CITY.solid.at(b.x0, b.y0);
    for (const [ax, ay, bx, by] of [
      [b.x0, b.y1, b.x1, b.y1],
      [b.x1, b.y1, b.x1, b.y0],
      [b.x1, b.y0, b.x0, b.y0],
      [b.x0, b.y0, b.x0, b.y1],
    ]) {
      const L = dist(ax, ay, bx, by),
        n = Math.round(L / 36),
        ux = (bx - ax) / L,
        uy = (by - ay) / L;
      for (let i = 0; i < n; i++) {
        const t0 = (i / n) * L,
          t1 = ((i + 1) / n) * L - 0.5,
          P2 = (t, o, h) => {
            const x = ax + ux * t + uy * o,
              y = ay + uy * t - ux * o;
            return [x, fs(F.h, x, y) + h, y];
          },
          end = Math.min(i, n - 1 - i) < 3;
        S.color(shadeL(lin(end ? (h2(b.x0 | 0, b.y0 | 0) < 0.3 ? '#a8352a' : '#c9a032') : '#bdb8ad'), 0.82 + h2(i, ax | 0, ay | 0) * 0.3));
        // o: + is into the pavement
        S.quad(P2(t0, -0.7, -3), P2(t1, -0.7, -3), P2(t1, -0.2, 2.5), P2(t0, -0.2, 2.5));
        S.quad(P2(t0, -0.2, 2.5), P2(t1, -0.2, 2.5), P2(t1, 4, 2.5), P2(t0, 4, 2.5));
      }
    }
  }
}
function buildFurniture() {
  const side = (e, t, s, o) => {
    const a = N[e.a],
      b = N[e.b],
      nx = (-(b.y - a.y) / e.len) * s,
      ny = ((b.x - a.x) / e.len) * s;
    return [lerp(a.x, b.x, t) + nx * (e.hw + o), lerp(a.y, b.y, t) + ny * (e.hw + o), Math.atan2(-nx, -ny)];
  };
  // somewhere to sit down with your tacos, and gnomes in the front gardens of Vista City
  for (const c of SHOPLIST.filter((c) => c.t === 'taco' || c.t === 'cantina'))
    for (const s of [-1, 1]) {
      const x = c.x + s * 62,
        z = c.y + 14;
      if (solidAt(x, z, 14) || rawWater(x, z) || roadAt(x, z, 14, 0)) continue;
      prop('cafe', x, groundH(x, z, 0), z, s + c.x);
      addD('planter', x, z);
    }
  for (const b of BLD)
    if (b.x > ISLE.x0 && b.rural && h2(b.seed, 91) < 0.5) {
      const x = b.x + b.w * 0.2,
        z = b.y + b.d + 9;
      if (!solidAt(x, z, 3)) prop('gnome', x, groundH(x, z, 0), z, h2(b.seed, 4) - 0.5);
    }
  const wires = [];
  for (const e of E) {
    if (e.dead || !e.side || e.len < 300) continue;
    const isle = N[e.a].x > ISLE.x0;
    for (const [t, s, k] of [
      [0.2, -1, 'hydrant'],
      [0.36, 1, 'bin'],
      [0.64, -1, 'bin'],
      [0.8, 1, 'mail'],
      [0.44, 1, 'meter'],
      [0.52, 1, 'meter'],
      [0.6, 1, 'meter'],
      [0.44, -1, 'meter'],
      [0.52, -1, 'meter'],
      [0.24, 1, 'tope'],
      [0.56, -1, 'news'],
      [0.28, 1, 'bench'],
      [0.72, -1, 'bench'],
    ]) {
      if (h2(e.id, (t * 100) | 0, s + 5) > (k === 'meter' ? 0.55 : k === 'tope' ? 0.16 : 0.5)) continue;
      const [x, y, a] = side(e, t, s, k === 'meter' ? 5 : k === 'bench' ? e.side - 5 : 6);
      if (rawWater(x, y) || solidAt(x, y, 6)) continue;
      const g = groundH(x, y, 0),
        S = CITY.solid.at(x, y);
      if (k === 'bench') prop('bench', x, g, y, a);
      if (k === 'hydrant') prop('hydrant', x, g, y, a);
      if (k === 'bin') {
        const q = h2(e.id, 31, s);
        prop(q < 0.6 ? 'trashcan' : 'box' + (q < 0.8 ? 1 : 2), x, g, y, a + PI);
        if (!isle && q < 0.25) prop('trashbag', x - Math.cos(a) * 9, g, y + Math.sin(a) * 9, q * 20);
      }
      S.with(M4.mul(M4.t(x, g, y), M4.ry(a)), () => {
        if (k === 'mail') {
          S.color(lin('#1f5f9f')).box(0, 8.5, 0, 7, 12, 7);
          S.sph(0, 14.5, 0, 3.5, 3.4, 3.5, 12, 8, 0.6);
          S.color(lin('#15181a'));
          for (const q of [-2.6, 2.6]) S.box(q, 1.4, 0, 1, 2.8, 5);
          S.box(0, 13, 3.6, 5, 0.9, 0.3);
        } else if (k === 'meter') {
          S.color(lin('#6c7276')).cyl(0, 0, 0, 0.7, 0.7, 15, 6);
          S.color(lin('#3a4044')).sph(0, 17, 0, 2, 2.8, 1.5, 10, 7);
        } else if (k === 'news') {
          for (const [q, c] of [
            [-5, '#d9a32a'],
            [5, '#c8321f'],
          ]) {
            S.color(lin(c)).box(q, 8, 0, 8, 13, 7);
            S.color(lin('#dfe6e8')).box(q, 10, 3.6, 6, 6, 0.3);
          }
        } else if (k === 'tope') {
          // TOPE! the sign everybody in Mexico has learned to respect
          S.color(lin('#8d9498')).cyl(0, 0, 0, 0.8, 0.8, 42, 6);
          S.with(M4.mul(M4.t(0, 46, 0.9), M4.rz(PI / 4)), () => S.color(lin('#f2c230')).box(0, 0, 0, 17, 17, 0.6));
          S.color(lin('#161616')).box(0, 44, 1.4, 16, 1.2, 0.3);
          for (const q of [-4.5, 4.5]) S.sph(q, 44.6, 1.4, 4, 3.6, 0.5, 10, 6, 1, { v1: 0.5 });
        }
      });
      if (k === 'bench') for (const q of [-9, 0, 9]) addD('bin', x + Math.cos(a) * q, y - Math.sin(a) * q);
      else if (k !== 'meter') addD(k === 'hydrant' ? 'hydrant' : 'bin', x, y);
    }
    // old town: crooked power poles and too many cables
    if (!isle && e.t === 'street' && sigAxis(e) && h2(e.id, 77) < 0.55) {
      const p = [0.16, 0.5, 0.84].map((t) => side(e, t, 1, 4)).filter((q) => !rawWater(q[0], q[1]));
      p.forEach((q, i) => {
        const g = groundH(q[0], q[1], 0),
          S = CITY.solid.at(q[0], q[1]);
        S.with(M4.mul(M4.t(q[0], g, q[1]), M4.mul(M4.rz((h2(e.id, i) - 0.5) * 0.05), M4.ry(0))), () => {
          S.color(lin('#8c857a')).cyl(0, -4, 0, 2.6, 1.7, 124, 8);
          S.color(lin('#6a4a30')).box(0, 112, 0, 30, 2, 2);
          S.box(0, 100, 0, 22, 2, 2);
          S.color(lin('#c9ced0'));
          for (const u of [-13, -6, 6, 13]) S.cyl(u, 113, 0, 1, 0.8, 3.4, 6);
          if (i === 1) S.color(lin('#7c8488')).cyl(0, 78, 5.6, 4.4, 4.4, 15, 12);
        });
        addD('bin', q[0], q[1]);
        if (i) wires.push([p[i - 1], q]);
      });
    }
  }
  for (const [a, b] of wires) {
    const S = CITY.solid.at(a[0], a[1]),
      ga = groundH(a[0], a[1], 0),
      gb = groundH(b[0], b[1], 0);
    S.color(lin('#17181a'));
    for (const [o, h, s] of [
      [-13, 116, 8],
      [-6, 116, 10],
      [6, 116, 7],
      [13, 116, 11],
      [-9, 102, 14],
      [8, 101, 17],
    ])
      S.tube(
        [0, 0.25, 0.5, 0.75, 1].map((u) => [lerp(a[0], b[0], u) + o, lerp(ga, gb, u) + h - s * 4 * u * (1 - u), lerp(a[1], b[1], u)]),
        0.3,
        3,
        0,
      );
  }
}

/* ---------- traffic lights ---------- */
const HEADS = []; // { x, h, y, a, n, ax, walk }
function buildLights() {
  const M = (x, y) => CITY.metal.at(x, y),
    S = (x, y) => CITY.solid.at(x, y),
    steel = lin('#4c5257'),
    black = lin('#141618');
  for (const n of SIGS) {
    const arms = n.e.map((q) => E[q]).filter((e) => e.side);
    for (const e of arms) {
      const o = N[e.a === n.id ? e.b : e.a],
        ux = (n.x - o.x) / e.len,
        uy = (n.y - o.y) / e.len,
        ax = sigAxis(e),
        // width of the street being crossed
        across = Math.max(...arms.filter((f) => sigAxis(f) !== ax).map((f) => f.hw), 62),
        x = n.x + ux * (across + 9) - uy * (e.hw + 9),
        y = n.y + uy * (across + 9) + ux * (e.hw + 9),
        g = groundH(x, y, 0),
        L = e.hw * 0.56 + 9, // from the pole to over the lane
        an = Math.atan2(-ux, -uy); // heads face the traffic
      if (rawWater(x, y)) continue;
      addD('sigpole', x, y);
      M(x, y)
        .color(steel)
        .cyl(x, g, y, 2.6, 1.7, 80, 10)
        .cyl(x, g, y, 4, 3.4, 4, 10)
        .tube(
          [
            [x, g + 74, y],
            [x + uy * L * 0.5, g + 79, y - ux * L * 0.5],
            [x + uy * L, g + 80, y - ux * L],
          ],
          1.3,
          6,
        );
      const head = (X, H, Y, k) => {
        S(X, Y).with(M4.mul(M4.t(X, H, Y), M4.ry(an)), (G) => {
          G.color(black).box(0, 0, 0, 6.4 * k, 18 * k, 4 * k);
          G.color(lin('#c9a032')).box(0, 0, -2.4 * k, 9 * k, 20.6 * k, 0.5);
          for (const q of [-5.6, 0, 5.6]) {
            G.color(lin('#26292c')).sph(0, q * k, 2 * k, 2.3 * k, 2.3 * k, 0.5, 10, 5);
            G.color(black).box(0, (q + 2.7) * k, 3.8 * k, 5 * k, 0.5, 3.6 * k);
          }
        });
        HEADS.push({ x: X, h: H, y: Y, a: an, n, ax, k });
      };
      head(x + uy * L, g + 69, y - ux * L, 1);
      head(x + uy * 4.6, g + 46, y - ux * 4.6, 0.8);
      // little man for people crossing beside this pole
      const px = x - ux * 3.4,
        py = y - uy * 3.4;
      S(px, py).with(M4.mul(M4.t(px, g + 30, py), M4.ry(an)), (G) => G.color(black).box(0, 0, 0, 7, 7.4, 3.4));
      HEADS.push({ x: px, h: g + 30, y: py, a: an, n, ax, walk: 1 });
    }
  }
  const geo = new THREE.CircleGeometry(1, 14);
  W3.sig = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ toneMapped: false }), 500);
  W3.sig.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(1500), 3);
  W3.sig.frustumCulled = false;
  W3.sig.count = 0;
  SC.add(W3.sig);
}
const SIGC = { g: [0.1, 1, 0.45], y: [1, 0.66, 0.05], r: [1, 0.07, 0.05], w: [0.92, 0.95, 1], d: [1, 0.35, 0.05] };
function lightsUpd(night) {
  const im = W3.sig,
    a = im.instanceMatrix.array,
    c = im.instanceColor.array;
  let i = 0;
  for (const h of HEADS) {
    if (Math.abs(h.x - CAM.px) > 1300 || Math.abs(h.y - CAM.pz) > 1300 || i >= 500) continue;
    let s, oy, R, k;
    if (h.walk) {
      // people walk alongside moving traffic, so this man follows the same lights
      s = sigState(h.n, h.ax) === 'g' ? 'w' : 'd';
      oy = 0;
      R = 2.5;
      k = 1.8;
    } else {
      s = sigState(h.n, h.ax);
      oy = { g: -5.6, y: 0, r: 5.6 }[s] * h.k;
      R = 2.3 * h.k;
      k = 2.6 * h.k;
    }
    const q = i * 16,
      co = Math.cos(h.a),
      si = Math.sin(h.a),
      X = h.x + si * k,
      Y = h.y + co * k;
    a.set([co * R, 0, -si * R, 0, 0, R, 0, 0, si, 0, co, 0, X, h.h + oy, Y, 1], q);
    c.set(SIGC[s], i * 3);
    i++;
    if (!h.walk) pxAdd(FXP.a, X + si * 2, h.h + oy, Y + co * 2, 20 + night * 22, ...SIGC[s], 0.3 + night * 0.35);
  }
  im.count = i;
  im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true;
}
/* ---------- moving landmarks ---------- */
function buildMovers() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.6 }),
    mesh = (g) => {
      const m = new THREE.Mesh(g.geo(), mat);
      m.castShadow = true;
      SC.add(inRefl(m));
      return m;
    };
  if (W3.taco) {
    const g = new GB();
    tacoGeo(g, 2.6);
    W3.tacoM = mesh(g);
    W3.tacoM.position.set(...W3.taco);
  }
  if (W3.wheel) {
    const g = new GB(),
      R = 165,
      n = 16,
      pt = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
    g.color(lin('#f2f2ee'));
    for (const z of [-9, 9]) {
      for (const r of [R, R * 0.86]) g.tube([...Array(49)].map((_, i) => pt((i / 48) * TAU, r, z)), 1.8, 6, 0);
      for (let i = 0; i < n; i++) g.tube([pt((i / n) * TAU, 4, z), pt((i / n) * TAU, R, z)], 1, 5, 0);
    }
    for (let i = 0; i < 48; i++) g.color([[2, 0.4, 1.2], [0.3, 1.8, 2], [2, 1.5, 0.4]][i % 3]).sph(...pt((i / 48) * TAU, R + 3, 9), 2.2, 2.2, 2.2, 6, 5);
    g.color(lin('#c8321f')).with(M4.rx(PI / 2), () => g.cyl(0, -16, 0, 11, 11, 32, 18));
    W3.wheelM = mesh(g);
    W3.wheelM.position.set(...W3.wheel);
    W3.cabs = [...Array(n)].map((_, i) => {
      const c = new GB();
      c.color(lin(['#d9327a', '#25b3bd', '#e0a020', '#6fae3a'][i % 4])).rbox(0, -13, 0, 22, 12, 17, 0.45, 7);
      c.box(0, 4, 0, 24, 1.6, 18);
      c.color(lin('#e9e9e4'));
      for (const s of [-9, 9]) for (const q of [-7, 7]) c.cyl(s, -10, q, 0.5, 0.5, 14, 5);
      return mesh(c);
    });
  }
}
function cityFx(night) {
  lightsUpd(night);
  propsUpd(night);
  if (W3.tacoM) W3.tacoM.rotation.y = G.rt * 0.25;
  if (W3.wheelM && dist(CAM.px, CAM.pz, W3.wheel[0], W3.wheel[2]) < 6000) {
    const a = G.rt * 0.07;
    W3.wheelM.rotation.z = a;
    W3.cabs.forEach((c, i) => {
      const q = a + (i / W3.cabs.length) * TAU;
      c.position.set(W3.wheel[0] + Math.cos(q) * 165, W3.wheel[1] + Math.sin(q) * 165 - 2, W3.wheel[2]);
    });
  }
}
function buildCity3D() {
  buildParks();
  buildLots3D();
  buildKerbs();
  buildFurniture();
  buildLights();
  buildMovers();
  cityDone();
}
