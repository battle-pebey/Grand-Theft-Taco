'use strict';
/* =====================================================================
   03 ART: every sprite is drawn in code. No image files, nothing to 404.
   ===================================================================== */
const INK = '#241726';
/* ---------- VEHICLES: stacked slices give true 2.5D volume at any angle ---------- */
// l=length w=width; parts:[z0,z1,fn(g,z,c)]  c=body colour
const box =
  (x, y, w, h, r = 3) =>
  (g) => {
    rr(g, x, y, w, h, r);
    g.fill();
  };
function carParts(l, w, o = {}) {
  const L = l / 2,
    B = w / 2,
    h = o.h || 9,
    cab = o.cab || [-L * 0.45, L * 0.3],
    ch = o.ch || 8,
    rd = o.r || 6;
  return [
    [
      0,
      3,
      (g, z, c) => {
        g.fillStyle = '#1c1820';
        for (const sx of [-1, 1])
          for (const sy of [-1, 1]) {
            rr(g, sx * L * 0.62 - 5, sy * (B - 2) - 2.5, 10, 5, 2);
            g.fill();
          }
      },
    ],
    [
      2,
      h,
      (g, z, c) => {
        g.fillStyle = shade(c, -0.32 + (0.3 * (z - 2)) / (h - 2));
        rr(g, -L, -B, l, w, rd);
        g.fill();
        if (z > 4 && z < h - 1) {
          g.fillStyle = '#fff3b0';
          for (const s of [-1, 1]) {
            rr(g, L - 3, s * (B - 5) - 2.5, 4, 5, 1);
            g.fill();
          }
          g.fillStyle = '#e8303f';
          for (const s of [-1, 1]) {
            rr(g, -L - 1, s * (B - 5) - 2.5, 4, 5, 1);
            g.fill();
          }
        }
      },
    ],
    [
      h,
      h + 1,
      (g, z, c) => {
        g.fillStyle = c;
        rr(g, -L, -B, l, w, rd);
        g.fill();
        g.strokeStyle = shade(c, -0.28);
        g.lineWidth = 1;
        rr(g, -L + 3, -B + 3, l - 6, w - 6, rd - 2);
        g.stroke();
        if (o.deco) o.deco(g, c, L, B);
      },
    ],
    [
      h + 1,
      h + ch,
      (g, z, c) => {
        const t = (z - h) / ch,
          i = t * 4;
        g.fillStyle = z > h + ch - 2 ? c : '#2b3a4d';
        rr(g, cab[0] + i, -B + 3 + i * 0.6, cab[1] - cab[0] - i * 2, w - 6 - i * 1.2, 4);
        g.fill();
        if (z <= h + ch - 2) {
          g.fillStyle = '#7fd0e8';
          g.fillRect(cab[1] - i - 3, -B + 6, 2.5, w - 12);
        }
      },
    ],
    [
      h + ch,
      h + ch + 1,
      (g, z, c) => {
        g.fillStyle = shade(c, 0.18);
        rr(g, cab[0] + 4, -B + 5.5, cab[1] - cab[0] - 8, w - 11, 4);
        g.fill();
        if (o.roof) o.roof(g, c, cab, B);
      },
    ],
  ].concat(o.extra || []);
}
function bikeParts(l, o = {}) {
  return [
    [
      0,
      6,
      (g) => {
        g.fillStyle = '#1c1820';
        rr(g, -l / 2, -2, 9, 4, 2);
        g.fill();
        rr(g, l / 2 - 9, -2, 9, 4, 2);
        g.fill();
      },
    ],
    [
      4,
      9,
      (g, z, c) => {
        g.fillStyle = shade(c, -0.25 + (z - 4) * 0.06);
        rr(g, -l * 0.36, -3.5, l * 0.62, 7, 3);
        g.fill();
      },
    ],
    [
      9,
      11,
      (g, z, c) => {
        g.fillStyle = c;
        rr(g, -l * 0.1, -3, l * 0.32, 6, 2);
        g.fill();
        g.fillStyle = '#2a2029';
        rr(g, -l * 0.36, -3, l * 0.28, 6, 2);
        g.fill();
      },
    ],
    [
      11,
      13,
      (g) => {
        g.fillStyle = '#2a2029';
        g.fillRect(l * 0.24, -8, 3, 16);
      },
    ],
  ].concat(o.extra || []);
}
function boatParts(l, w, o = {}) {
  const L = l / 2,
    B = w / 2;
  const hull = (g, i) => {
    g.beginPath();
    g.moveTo(L - i * 2, 0);
    g.quadraticCurveTo(L * 0.55, -B + i, -L * 0.1, -B + i);
    g.lineTo(-L + i, -B + i + 1);
    g.lineTo(-L + i, B - i - 1);
    g.lineTo(-L * 0.1, B - i);
    g.quadraticCurveTo(L * 0.55, B - i, L - i * 2, 0);
    g.closePath();
  };
  return [
    [
      0,
      o.h || 8,
      (g, z, c) => {
        g.fillStyle = shade(c, -0.35 + z * 0.04);
        hull(g, 0);
        g.fill();
      },
    ],
    [
      o.h || 8,
      (o.h || 8) + 1,
      (g, z, c) => {
        g.fillStyle = c;
        hull(g, 0);
        g.fill();
        g.fillStyle = o.deck || '#f4e6cf';
        hull(g, 4);
        g.fill();
      },
    ],
  ].concat(o.extra || []);
}
const VM = {
  sedan: {
    n: 'Santa Rita',
    l: 62,
    w: 28,
    mx: 560,
    acc: 430,
    grip: 7,
    hp: 100,
    cols: ['#e4572e', '#f7c948', '#5bc0be', '#f4f1de', '#3d5a80', '#c1666b'],
    parts: carParts(62, 28),
  },
  taxi: {
    n: 'Taxi Libre',
    l: 60,
    w: 28,
    mx: 560,
    acc: 430,
    grip: 7,
    hp: 100,
    cols: ['#e8467c'],
    parts: carParts(60, 28, {
      deco: (g, c, L, B) => {
        g.fillStyle = '#fff';
        g.fillRect(-L + 2, -B + 10, L * 2 - 4, 8);
      },
      roof: (g) => {
        g.fillStyle = '#ffe14d';
        rr(g, -6, -5, 9, 10, 2);
        g.fill();
      },
    }),
  },
  lowrider: {
    n: 'La Baja',
    l: 72,
    w: 30,
    mx: 540,
    acc: 400,
    grip: 7,
    hp: 110,
    hop: 1,
    cols: ['#7b2d8b', '#c1121f', '#0f8b8d'],
    parts: carParts(72, 30, {
      h: 8,
      ch: 7,
      cab: [-22, 10],
      deco: (g, c, L, B) => {
        g.fillStyle = '#ffd166';
        g.fillRect(-L + 4, -B + 4, L * 2 - 8, 2);
        g.fillRect(-L + 4, B - 6, L * 2 - 8, 2);
        poly(g, [L - 24, 0, L - 14, -5, L - 6, 0, L - 14, 5]);
        g.fill();
      },
    }),
  },
  sport: {
    n: 'Relámpago',
    l: 64,
    w: 30,
    mx: 790,
    acc: 640,
    grip: 7.5,
    hp: 90,
    cols: ['#ff2a55', '#ffb800', '#00b4d8', '#111827'],
    parts: carParts(64, 30, {
      h: 7,
      ch: 6,
      cab: [-20, 10],
      deco: (g, c, L, B) => {
        g.fillStyle = 'rgba(255,255,255,.8)';
        g.fillRect(-L + 3, -3, L * 2 - 6, 2.4);
        g.fillRect(-L + 3, 1, L * 2 - 6, 2.4);
      },
      extra: [
        [
          8,
          14,
          (g, z) => {
            g.fillStyle = '#222';
            if (z < 13) {
              g.fillRect(-29, -11, 2, 2);
              g.fillRect(-29, 9, 2, 2);
            } else {
              g.fillRect(-32, -15, 6, 30);
            }
          },
        ],
      ],
    }),
  },
  suv: {
    n: 'Patrón XL',
    l: 66,
    w: 32,
    mx: 600,
    acc: 460,
    grip: 7,
    hp: 150,
    cols: ['#1f2430', '#6b705c', '#f1faee'],
    parts: carParts(66, 32, { h: 12, ch: 9, cab: [-28, 14] }),
  },
  pickup: {
    n: 'La Troca',
    l: 72,
    w: 31,
    mx: 580,
    acc: 450,
    grip: 6.5,
    hp: 140,
    cols: ['#bc4749', '#386641', '#e9c46a', '#a5a58d'],
    parts: carParts(72, 31, {
      h: 11,
      ch: 9,
      cab: [-4, 20],
      deco: (g, c, L, B) => {
        g.fillStyle = '#3b3036';
        rr(g, -L + 4, -B + 4, 30, B * 2 - 8, 2);
        g.fill();
      },
    }),
  },
  bestia: {
    n: 'La Bestia',
    l: 96,
    w: 40,
    mx: 620,
    acc: 520,
    grip: 6.5,
    hp: 420,
    heavy: 3,
    cols: ['#2b2d42'],
    parts: [
      [
        0,
        8,
        (g) => {
          g.fillStyle = '#18141c';
          for (const x of [-34, -6, 30])
            for (const s of [-1, 1]) {
              rr(g, x - 9, s * 19 - 5, 18, 10, 3);
              g.fill();
            }
        },
      ],
    ].concat(
      carParts(96, 36, {
        h: 17,
        ch: 11,
        cab: [4, 30],
        deco: (g, c, L, B) => {
          g.fillStyle = '#c1121f';
          g.fillRect(-L + 4, -3, L * 2 - 8, 6);
          g.fillStyle = '#d9d9d9';
          for (let i = 0; i < 5; i++)
            (poly(g, [L - 1, -14 + i * 7 - 3, L + 7, -14 + i * 7, L - 1, -14 + i * 7 + 3]), g.fill());
        },
      }).slice(1),
    ),
  },
  vocho: {
    n: 'El Vocho Loco',
    l: 52,
    w: 27,
    mx: 720,
    acc: 600,
    grip: 8,
    hp: 260,
    hop: 1,
    mg: 1,
    cols: ['#ffb800'],
    parts: carParts(52, 27, {
      h: 9,
      ch: 9,
      cab: [-18, 12],
      r: 12,
      deco: (g, c, L, B) => {
        g.fillStyle = '#ff2a85';
        g.fillRect(8, -3, 18, 6);
      },
      roof: (g) => {
        g.fillStyle = '#333';
        g.fillRect(-2, -7, 20, 3);
        g.fillRect(-2, 4, 20, 3);
      },
    }),
  },
  tacotruck: {
    n: 'The Birria-Mobile',
    l: 84,
    w: 36,
    mx: 560,
    acc: 420,
    grip: 6,
    hp: 300,
    nitro: 1,
    heavy: 1.8,
    cols: ['#ff7a1a'],
    parts: [
      [
        0,
        4,
        (g) => {
          g.fillStyle = '#1c1820';
          for (const x of [-26, 26])
            for (const s of [-1, 1]) {
              rr(g, x - 7, s * 16 - 3, 14, 6, 2);
              g.fill();
            }
        },
      ],
      [
        3,
        30,
        (g, z, c) => {
          const top = z > 27;
          g.fillStyle = z > 18 && z < 26 ? (z % 2 ? '#fff' : '#fff') : shade(c, -0.3 + 0.012 * z);
          rr(g, -42, -18, 62, 36, 3);
          g.fill();
          if (z < 22) {
            g.fillStyle = z > 12 ? '#8fdcf0' : shade(c, -0.15);
            rr(g, 18, -16, z > 12 ? 18 : 24, 32, 5);
            g.fill();
          }
          if (z > 12 && z < 21) {
            g.fillStyle = '#4a2c2a';
            g.fillRect(-32, 15, 34, 4);
          }
          if (top) {
            g.fillStyle = '#fff4d6';
            rr(g, -42, -18, 62, 36, 3);
            g.fill();
            for (let i = 0; i < 6; i++) {
              g.fillStyle = i % 2 ? '#e4002b' : '#0a8f4c';
              g.fillRect(-42 + i * 10.4, 14, 10.4, 5);
            }
          }
        },
      ],
      [
        30,
        38,
        (g, z) => {
          g.fillStyle = z > 36 ? '#8bc34a' : '#f2b134';
          ell(g, -12, 0, 13, 7);
          g.fill();
        },
      ],
    ],
  },
  flatbed: {
    n: 'Plataforma',
    l: 98,
    w: 34,
    mx: 480,
    acc: 330,
    grip: 6,
    hp: 240,
    heavy: 2.2,
    cols: ['#2a9d8f'],
    parts: [
      [
        0,
        4,
        (g) => {
          g.fillStyle = '#1c1820';
          for (const x of [-34, -20, 32])
            for (const s of [-1, 1]) {
              rr(g, x - 7, s * 15 - 3, 14, 6, 2);
              g.fill();
            }
        },
      ],
      [
        3,
        9,
        (g, z) => {
          g.fillStyle = z > 7 ? '#c39b6a' : '#6d4c33';
          rr(g, -49, -17, 70, 34, 2);
          g.fill();
        },
      ],
      [
        4,
        22,
        (g, z, c) => {
          g.fillStyle = z > 13 && z < 19 ? '#8fdcf0' : z > 20 ? shade(c, 0.2) : shade(c, -0.25 + z * 0.012);
          rr(g, 22, -16, 26, 32, 4);
          g.fill();
        },
      ],
      [
        9,
        20,
        (g, z) => {
          g.fillStyle = z > 18 ? '#b08968' : '#7f5539';
          rr(g, -44, -12, 26, 24, 2);
          g.fill();
          rr(g, -14, -12, 26, 24, 2);
          g.fill();
        },
      ],
    ],
  },
  bus: {
    n: 'El Chupacabra Express',
    l: 116,
    w: 36,
    mx: 560,
    acc: 300,
    grip: 5.5,
    hp: 320,
    heavy: 3,
    cols: ['#ffd000'],
    parts: [
      [
        0,
        4,
        (g) => {
          g.fillStyle = '#1c1820';
          for (const x of [-38, 36])
            for (const s of [-1, 1]) {
              rr(g, x - 8, s * 16 - 3, 16, 6, 2);
              g.fill();
            }
        },
      ],
      [
        3,
        28,
        (g, z, c) => {
          g.fillStyle = z > 14 && z < 23 ? '#34506b' : z > 26 ? shade(c, 0.35) : shade(c, -0.3 + z * 0.012);
          rr(g, -58, -18, 116, 36, 5);
          g.fill();
          if (z > 14 && z < 23) {
            g.fillStyle = c;
            for (let x = -50; x < 50; x += 16) g.fillRect(x, -18, 3, 36);
          }
        },
      ],
      [
        28,
        29,
        (g) => {
          g.fillStyle = '#e4002b';
          g.fillRect(-50, -2, 96, 4);
        },
      ],
    ],
  },
  police: {
    n: 'Patrulla Municipal',
    l: 62,
    w: 28,
    mx: 680,
    acc: 540,
    grip: 7.5,
    hp: 120,
    cop: 1,
    cols: ['#1d3557'],
    parts: carParts(62, 28, {
      deco: (g, c, L, B) => {
        g.fillStyle = '#fff';
        g.fillRect(-10, -B + 1, 22, B * 2 - 2);
      },
      roof: (g) => {
        g.fillStyle = '#ff2d3f';
        g.fillRect(-6, -9, 6, 9);
        g.fillStyle = '#2d7bff';
        g.fillRect(-6, 0, 6, 9);
      },
    }),
  },
  federal: {
    n: 'Federal Blindado',
    l: 80,
    w: 36,
    mx: 640,
    acc: 500,
    grip: 7,
    hp: 300,
    heavy: 2,
    cop: 1,
    cols: ['#20242f'],
    parts: carParts(80, 36, {
      h: 16,
      ch: 12,
      cab: [-34, 22],
      roof: (g) => {
        g.fillStyle = '#ff2d3f';
        g.fillRect(6, -12, 5, 11);
        g.fillStyle = '#2d7bff';
        g.fillRect(6, 1, 5, 11);
        g.fillStyle = '#fff';
        g.font = 'bold 9px sans-serif';
        g.fillText('PF', -22, 4);
      },
    }),
  },
  humvee: {
    n: 'Humvee',
    l: 78,
    w: 38,
    mx: 620,
    acc: 480,
    grip: 7,
    hp: 360,
    heavy: 2,
    cop: 1,
    mg: 1,
    cols: ['#6b6a3f'],
    parts: carParts(78, 38, {
      h: 14,
      ch: 10,
      cab: [-24, 16],
      roof: (g) => {
        g.fillStyle = '#3a3a26';
        circ(g, -4, 0, 7);
        g.fill();
        g.fillRect(0, -1.5, 20, 3);
      },
    }),
  },
  tank: {
    n: 'Tanque',
    l: 104,
    w: 54,
    mx: 300,
    acc: 260,
    grip: 9,
    hp: 900,
    heavy: 6,
    cop: 1,
    cannon: 1,
    cols: ['#5f6137'],
    parts: [
      [
        0,
        12,
        (g, z) => {
          g.fillStyle = z > 10 ? '#3b3a2a' : '#232218';
          rr(g, -52, -27, 104, 13, 5);
          g.fill();
          rr(g, -52, 14, 104, 13, 5);
          g.fill();
        },
      ],
      [
        6,
        17,
        (g, z, c) => {
          g.fillStyle = shade(c, -0.25 + (z - 6) * 0.02);
          rr(g, -48, -16, 94, 32, 4);
          g.fill();
        },
      ],
      [
        17,
        27,
        (g, z, c) => {
          g.fillStyle = z > 25 ? shade(c, 0.12) : shade(c, -0.2 + (z - 17) * 0.02);
          rr(g, -24, -15, 42, 30, 9);
          g.fill();
          if (z > 20 && z < 24) {
            g.fillStyle = '#3a3b24';
            g.fillRect(16, -3, 46, 6);
          }
        },
      ],
    ],
  },
  scooter: {
    n: '50cc "La Plegaria"',
    l: 36,
    w: 13,
    mx: 560,
    acc: 480,
    grip: 9,
    hp: 70,
    bike: 1,
    cols: ['#2ecc71'],
    parts: bikeParts(36, {
      extra: [
        [
          10,
          22,
          (g, z) => {
            g.fillStyle = z > 20 ? '#ffcf5c' : '#ff7a1a';
            rr(g, -20, -8, 14, 16, 2);
            g.fill();
          },
        ],
      ],
    }),
  },
  dirtbike: {
    n: 'Zancudo 250',
    l: 40,
    w: 12,
    mx: 720,
    acc: 620,
    grip: 8.5,
    hp: 80,
    bike: 1,
    cols: ['#e4002b', '#00a8ff'],
    parts: bikeParts(40),
  },
  atv: {
    n: 'Cuatri',
    l: 40,
    w: 26,
    mx: 560,
    acc: 480,
    grip: 7,
    hp: 100,
    open: 1,
    cols: ['#ff7f50'],
    parts: [
      [
        0,
        8,
        (g) => {
          g.fillStyle = '#1c1820';
          for (const x of [-14, 14])
            for (const s of [-1, 1]) {
              rr(g, x - 7, s * 11 - 4, 14, 8, 3);
              g.fill();
            }
        },
      ],
      [
        6,
        13,
        (g, z, c) => {
          g.fillStyle = shade(c, -0.2 + (z - 6) * 0.03);
          rr(g, -17, -7, 34, 14, 4);
          g.fill();
        },
      ],
    ],
  },
  cart: {
    n: 'Carrito Motorizado',
    l: 34,
    w: 20,
    mx: 440,
    acc: 460,
    grip: 8,
    hp: 60,
    open: 1,
    cols: ['#c0c7cf'],
    parts: [
      [
        0,
        3,
        (g) => {
          g.fillStyle = '#222';
          for (const x of [-12, 12])
            for (const s of [-1, 1]) {
              circ(g, x, s * 7, 3);
              g.fill();
            }
        },
      ],
      [
        4,
        17,
        (g, z, c) => {
          g.strokeStyle = z > 15 ? '#ff2a85' : c;
          g.lineWidth = 2;
          rr(g, -15, -9, 30, 18, 2);
          g.stroke();
          if (z < 6) {
            g.fillStyle = '#8b949c';
            rr(g, -15, -9, 30, 18, 2);
            g.fill();
          }
        },
      ],
    ],
  },
  float: {
    n: 'Calavera Flotante',
    l: 122,
    w: 50,
    mx: 330,
    acc: 240,
    grip: 7,
    hp: 800,
    heavy: 5,
    cols: ['#ff2a85'],
    parts: [
      [
        2,
        16,
        (g, z, c) => {
          g.fillStyle = z % 4 < 2 ? c : '#ffb800';
          rr(g, -61, -25, 122, 50, 6);
          g.fill();
        },
      ],
      [
        16,
        17,
        (g) => {
          g.fillStyle = '#6b21a8';
          rr(g, -59, -23, 118, 46, 5);
          g.fill();
          for (let i = 0; i < 9; i++) {
            g.fillStyle = i % 2 ? '#ff9f1c' : '#ffd93d';
            circ(g, -50 + i * 12.5, i % 2 ? -18 : 18, 4);
            g.fill();
          }
        },
      ],
      [
        17,
        46,
        (g, z) => {
          const t = (z - 17) / 29,
            r = 20 * Math.sin(Math.min(1, 0.45 + t * 0.9) * PI * 0.62 + 0.35);
          g.fillStyle = '#fffaf0';
          ell(g, 0, 0, r + 4, r);
          g.fill();
          if (z > 26 && z < 38) {
            g.fillStyle = INK;
            for (const s of [-1, 1]) {
              ell(g, r - 2, s * 7, 6, 4);
              g.fill();
            }
          }
        },
      ],
      [
        46,
        47,
        (g) => {
          g.fillStyle = '#ff2a85';
          circ(g, 0, 0, 6);
          g.fill();
        },
      ],
    ],
  },
  jetski: {
    n: 'Jet Ski',
    l: 42,
    w: 15,
    mx: 760,
    acc: 600,
    grip: 4.5,
    hp: 80,
    boat: 1,
    open: 1,
    cols: ['#00f0ff', '#ff2a85'],
    parts: boatParts(42, 15, {
      h: 7,
      extra: [
        [
          8,
          12,
          (g, z, c) => {
            g.fillStyle = INK;
            rr(g, -14, -4, 20, 8, 3);
            g.fill();
          },
        ],
      ],
    }),
  },
  speedboat: {
    n: 'Lancha Rápida',
    l: 92,
    w: 32,
    mx: 720,
    acc: 480,
    grip: 3.4,
    hp: 200,
    boat: 1,
    cols: ['#f1faee', '#c1121f'],
    parts: boatParts(92, 32, {
      h: 11,
      extra: [
        [
          12,
          20,
          (g, z, c) => {
            g.fillStyle = z > 18 ? c : '#8fdcf0';
            rr(g, -8, -10, 22, 20, 5);
            g.fill();
          },
        ],
      ],
    }),
  },
  glassboat: {
    n: 'Fondo de Cristal',
    l: 104,
    w: 42,
    mx: 600,
    acc: 420,
    grip: 3.4,
    hp: 500,
    boat: 1,
    heavy: 3,
    cols: ['#ffd166'],
    parts: boatParts(104, 42, {
      h: 11,
      deck: '#79dbe8',
      extra: [
        [
          26,
          28,
          (g) => {
            g.fillStyle = '#fff';
            rr(g, -34, -17, 56, 34, 4);
            g.fill();
            g.fillStyle = '#ff5e62';
            for (let i = 0; i < 4; i++) g.fillRect(-34 + i * 14, -17, 7, 34);
          },
        ],
      ],
    }),
  },
  airboat: {
    n: 'El Flamenco',
    l: 82,
    w: 36,
    mx: 700,
    acc: 560,
    grip: 2.6,
    hp: 260,
    boat: 1,
    amph: 1,
    mg: 1,
    cols: ['#ff6fb5'],
    parts: boatParts(82, 36, {
      h: 8,
      extra: [
        [
          9,
          15,
          (g) => {
            g.fillStyle = '#f5f0dc';
            ell(g, 32, 0, 9, 5);
            g.fill();
            g.fillStyle = INK;
            circ(g, 30, -3, 1.6);
            g.fill();
            circ(g, 30, 3, 1.6);
            g.fill();
          },
        ],
        [
          9,
          16,
          (g) => {
            g.fillStyle = '#4a3340';
            rr(g, -8, -7, 12, 14, 3);
            g.fill();
          },
        ],
        [
          10,
          34,
          (g, z) => {
            const h = Math.sqrt(Math.max(0, 1 - ((z - 22) / 12) ** 2)) * 16;
            g.fillStyle = z % 3 ? '#d9d9d9' : '#999';
            for (const s of [-1, 1]) {
              g.fillRect(-34, s * 8 - h * 0.48, 3, h * 0.96);
            }
          },
        ],
      ],
    }),
  },
  minisub: {
    n: 'Submarino Prestado',
    l: 70,
    w: 30,
    mx: 460,
    acc: 320,
    grip: 4,
    hp: 300,
    boat: 1,
    cols: ['#ffb800'],
    parts: [
      [
        0,
        13,
        (g, z, c) => {
          const i = Math.abs(z - 6) * 0.9;
          g.fillStyle = shade(c, -0.25 + z * 0.03);
          ell(g, 0, 0, 35 - i, 15 - i);
          g.fill();
        },
      ],
      [
        13,
        22,
        (g, z, c) => {
          g.fillStyle = z > 20 ? shade(c, 0.3) : '#8fdcf0';
          ell(g, 4, 0, 12, 9);
          g.fill();
        },
      ],
    ],
  },
  yacht: {
    n: 'Yate Liquidez',
    l: 190,
    w: 58,
    mx: 520,
    acc: 260,
    grip: 3,
    hp: 700,
    boat: 1,
    heavy: 6,
    cols: ['#ffffff'],
    parts: boatParts(190, 58, {
      h: 16,
      extra: [
        [
          17,
          30,
          (g, z) => {
            g.fillStyle = z > 20 && z < 26 ? '#27405a' : '#f7f7f2';
            rr(g, -66, -20, 104, 40, 10);
            g.fill();
          },
        ],
        [
          30,
          42,
          (g, z) => {
            g.fillStyle = z > 33 && z < 39 ? '#27405a' : '#ffffff';
            rr(g, -46, -15, 64, 30, 9);
            g.fill();
          },
        ],
      ],
    }),
  },
  narcosub: {
    n: 'Sumergible Sospechoso',
    l: 150,
    w: 38,
    mx: 420,
    acc: 220,
    grip: 4,
    hp: 900,
    boat: 1,
    heavy: 6,
    cols: ['#46606b'],
    parts: [
      [
        0,
        12,
        (g, z, c) => {
          const i = Math.abs(z - 5);
          g.fillStyle = shade(c, -0.3 + z * 0.03);
          ell(g, 0, 0, 75 - i * 2, 18 - i);
          g.fill();
        },
      ],
      [
        12,
        26,
        (g, z, c) => {
          g.fillStyle = shade(c, -0.1);
          rr(g, -8, -8, 30, 16, 6);
          g.fill();
        },
      ],
    ],
  },
  biplane: {
    n: 'Fumigador',
    l: 86,
    w: 104,
    mx: 820,
    acc: 420,
    grip: 8,
    hp: 180,
    fly: 1,
    mg: 1,
    cols: ['#ffd000'],
    parts: [
      [
        4,
        14,
        (g, z, c) => {
          g.fillStyle = shade(c, -0.2 + (z - 4) * 0.02);
          rr(g, -40, -7, 80, 14, 6);
          g.fill();
        },
      ],
      [
        6,
        8,
        (g) => {
          g.fillStyle = '#e4002b';
          rr(g, 4, -48, 22, 96, 5);
          g.fill();
          rr(g, -42, -18, 12, 36, 3);
          g.fill();
        },
      ],
      [
        14,
        20,
        (g) => {
          g.fillStyle = '#5b3a29';
          for (const y of [-34, -14, 12, 32]) {
            g.fillRect(8, y, 2, 2);
            g.fillRect(20, y, 2, 2);
          }
        },
      ],
      [
        12,
        22,
        (g) => {
          g.fillStyle = '#e4002b';
          g.fillRect(-42, -1.5, 12, 3);
        },
      ],
      [
        20,
        22,
        (g) => {
          g.fillStyle = '#ff4d5e';
          rr(g, 2, -52, 24, 104, 5);
          g.fill();
          g.fillStyle = '#fff';
          g.fillRect(2, -20, 24, 4);
          g.fillRect(2, 16, 24, 4);
        },
      ],
    ],
  },
  heli: {
    n: 'Helicóptero',
    l: 88,
    w: 34,
    mx: 680,
    acc: 420,
    grip: 3,
    hp: 320,
    fly: 1,
    heli: 1,
    mg: 1,
    cols: ['#5f6137', '#c1121f'],
    parts: [
      [
        4,
        20,
        (g, z, c) => {
          const i = Math.abs(z - 11) * 0.5;
          g.fillStyle = z > 9 && z < 15 ? '#2b3a4d' : shade(c, -0.2 + z * 0.012);
          ell(g, 10, 0, 26 - i, 14 - i);
          g.fill();
          g.fillStyle = shade(c, -0.15);
          if (z > 9 && z < 14) g.fillRect(-46, -2.5, 40, 5);
        },
      ],
      [
        8,
        20,
        (g, z, c) => {
          g.fillStyle = c;
          g.fillRect(-48, -1.5, 8, 3);
        },
      ],
    ],
  },
  jetpack: {
    n: 'Jet-Pack Prototipo',
    l: 24,
    w: 20,
    mx: 560,
    acc: 700,
    grip: 3.6,
    hp: 120,
    fly: 1,
    heli: 1,
    jet: 1,
    mg: 1,
    cols: ['#c0c7cf'],
    parts: [
      [
        6,
        20,
        (g, z, c) => {
          g.fillStyle = z > 18 ? '#ff2a85' : c;
          circ(g, -6, -6, 4);
          g.fill();
          circ(g, -6, 6, 4);
          g.fill();
        },
      ],
    ],
  },
  drone: {
    n: 'Dron Repartidor',
    l: 44,
    w: 44,
    mx: 560,
    acc: 640,
    grip: 4,
    hp: 110,
    fly: 1,
    heli: 1,
    mg: 1,
    quad: 1,
    cols: ['#2ecc71'],
    parts: [
      [
        6,
        9,
        (g) => {
          g.strokeStyle = '#333';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(-16, -16);
          g.lineTo(16, 16);
          g.moveTo(-16, 16);
          g.lineTo(16, -16);
          g.stroke();
        },
      ],
      [
        5,
        14,
        (g, z, c) => {
          g.fillStyle = z > 12 ? c : shade(c, -0.3);
          rr(g, -9, -8, 18, 16, 4);
          g.fill();
        },
      ],
    ],
  },
  loco: {
    n: 'Locomotora',
    l: 128,
    w: 40,
    hp: 2000,
    rail: 1,
    cols: ['#7a1f2b'],
    parts: [
      [
        0,
        6,
        (g) => {
          g.fillStyle = '#1c1820';
          rr(g, -60, -18, 120, 36, 3);
          g.fill();
        },
      ],
      [
        6,
        24,
        (g, z, c) => {
          g.fillStyle = shade(c, -0.25 + z * 0.012);
          rr(g, -10, -13, 72, 26, 10);
          g.fill();
        },
      ],
      [
        6,
        36,
        (g, z, c) => {
          g.fillStyle = z > 20 && z < 30 ? '#8fdcf0' : z > 34 ? '#ffb800' : shade(c, -0.2);
          rr(g, -60, -18, 46, 36, 3);
          g.fill();
        },
      ],
      [
        24,
        38,
        (g, z) => {
          g.fillStyle = z > 35 ? '#ffb800' : '#2b2330';
          circ(g, 44, 0, 6);
          g.fill();
        },
      ],
    ],
  },
  boxcar: {
    n: 'Vagón',
    l: 120,
    w: 40,
    hp: 2000,
    rail: 1,
    cols: ['#c8643a', '#2a7f7b', '#d9a441'],
    parts: [
      [
        0,
        6,
        (g) => {
          g.fillStyle = '#1c1820';
          rr(g, -58, -17, 116, 34, 3);
          g.fill();
        },
      ],
      [
        6,
        32,
        (g, z, c) => {
          g.fillStyle = z > 30 ? shade(c, 0.18) : shade(c, -0.3 + z * 0.012);
          rr(g, -60, -20, 120, 40, 3);
          g.fill();
        },
      ],
      [
        32,
        33,
        (g) => {
          g.strokeStyle = 'rgba(0,0,0,.25)';
          g.lineWidth = 2;
          for (let x = -50; x < 56; x += 14) {
            g.beginPath();
            g.moveTo(x, -18);
            g.lineTo(x, 18);
            g.stroke();
          }
        },
      ],
    ],
  },
};
for (const k in VM) {
  const m = VM[k];
  m.k = k;
  m.top = Math.max(...m.parts.map((p) => p[1]));
  m.R = Math.ceil(Math.hypot(m.l, m.w) / 2) + 10;
}
/* ---------- PEOPLE ---------- */
const SK = ['#f6c9a4', '#e8ab7c', '#c98556', '#a9683d', '#8a5230'];
const LOOKS = {
  brad: {
    skin: '#c98556',
    hair: '#241a1c',
    hs: 'short',
    shirt: '#f1e6cf',
    pants: '#40507a',
    hat: 'sombrero',
    stache: '#241a1c',
  },
  kyle: {
    skin: '#f3c6a0',
    hair: '#a5673f',
    hs: 'mop',
    shirt: '#2ecc71',
    pants: '#40507a',
    bag: '#ff7a1a',
    cap: '#2ecc71',
  },
  cletus: {
    skin: '#e58f66',
    hair: '#c9b28a',
    hs: 'mullet',
    shirt: '#e58f66',
    tank: '#f1ede2',
    pants: '#6f7f4f',
    shorts: 1,
    beard: '#c9b28a',
    iguana: 1,
  },
  chente: {
    skin: '#c98556',
    hair: '#e9e6df',
    hs: 'slick',
    shirt: '#fbf7ee',
    jacket: '#fbf7ee',
    pants: '#fbf7ee',
    hat: 'panama',
    stache: '#e9e6df',
  },
  morales: {
    skin: '#b8764a',
    hair: '#3a2b28',
    hs: 'short',
    shirt: '#2c3a55',
    pants: '#2c3a55',
    hat: 'cop',
    stache: '#3a2b28',
  },
  beto: {
    skin: '#b8764a',
    mask: '#ffb800',
    mask2: '#e4002b',
    shirt: '#6b21a8',
    cape: '#e4002b',
    pants: '#1f1a2e',
    wheel: 1,
  },
  abuela: { skin: '#c98556', hair: '#dcdce4', hs: 'bun', shirt: '#a855a0', dress: '#a855a0', apron: '#fff3d6' },
  thug: {
    skin: '#b8764a',
    hair: '#241a1c',
    hs: 'short',
    shirt: '#3b7a3b',
    pants: '#2d2a3a',
    hat: 'cowboy',
    hatc: '#efe2c0',
    stache: '#241a1c',
  },
  thug2: {
    skin: '#a9683d',
    hair: '#241a1c',
    hs: 'short',
    shirt: '#8f2d56',
    pants: '#252333',
    hat: 'cowboy',
    hatc: '#3c2a21',
    shades: 1,
  },
  heavy: {
    skin: '#a9683d',
    hair: '#241a1c',
    hs: 'bald',
    shirt: '#20242f',
    pants: '#20242f',
    vest: '#4c6b3a',
    stache: '#241a1c',
    big: 1,
  },
  cop1: { skin: '#c98556', hair: '#241a1c', hs: 'short', shirt: '#6fa8dc', pants: '#1d3557', hat: 'cop' },
  cop2: {
    skin: '#b8764a',
    hair: '#241a1c',
    hs: 'short',
    shirt: '#20242f',
    pants: '#20242f',
    hat: 'helmet',
    hatc: '#20242f',
    vest: '#39415a',
  },
  cop3: {
    skin: '#b8764a',
    hair: '#241a1c',
    hs: 'short',
    shirt: '#6b6a3f',
    pants: '#4e4e30',
    hat: 'helmet',
    hatc: '#55562f',
    vest: '#4e4e30',
  },
  mariachi: {
    skin: '#b8764a',
    hair: '#241a1c',
    hs: 'short',
    shirt: '#1f1a2e',
    pants: '#1f1a2e',
    hat: 'sombrero',
    hatc: '#1f1a2e',
    tie: '#e4002b',
    stache: '#241a1c',
  },
  skeleton: {
    skin: '#eafff8',
    hair: '#eafff8',
    hs: 'bald',
    shirt: '#0d0a14',
    pants: '#0d0a14',
    hat: 'sombrero',
    hatc: '#ff2a85',
    bones: '#00f0ff',
    skull: 1,
  },
  catrina: { skin: '#fffaf0', hair: '#241a1c', hs: 'bun', shirt: '#6b21a8', dress: '#6b21a8', skull: 1, flowers: 1 },
  luchador: { skin: '#b8764a', mask: '#00a8ff', mask2: '#fff', shirt: '#b8764a', pants: '#00a8ff', big: 1 },
  investor: { skin: '#f3c6a0', hair: '#6b4a34', hs: 'short', shirt: '#fff', vest: '#5a6478', pants: '#c8b79a' },
  tourist: {
    skin: '#f39a7c',
    hair: '#e8c36a',
    hs: 'short',
    shirt: '#ffef5c',
    pat: 'hawaii',
    pants: '#d8c9a5',
    shorts: 1,
    shades: 1,
  },
  tanner: { skin: '#f3b08a', hair: '#f1dc8a', hs: 'mop', shirt: '#ff9f1c', pants: '#00b4d8', shorts: 1, shades: 1 },
};
// people with one scene; only seen like this if their real model is missing
Object.assign(LOOKS, {
  mayor: LOOKS.mariachi,
  angry: LOOKS.investor,
  manager: LOOKS.investor,
  luthier: { skin: '#b8764a', hair: '#8f8a86', hs: 'short', shirt: '#5c4a3a', pants: '#4a3c30', stache: '#8f8a86' },
  hunter: { skin: '#e0a27a', hair: '#6b5a4a', hs: 'short', shirt: '#4f5d3a', vest: '#c9a66b', pants: '#5c4a3a' },
  flor: { skin: '#b8764a', hair: '#6b5a4a', hs: 'bun', shirt: '#8a7a68', pants: '#2a2a2e' },
});
for (let i = 0; i < 14; i++) {
  const f = i % 2;
  LOOKS['civ' + i] = {
    skin: SK[i % 5],
    hair: ['#241a1c', '#4a2f26', '#7a4a2c', '#2b2330'][i % 4],
    hs: f ? ['long', 'bun', 'pony'][i % 3] : ['short', 'mop', 'slick'][i % 3],
    shirt: WALLS[(i * 5 + 1) % WALLS.length],
    pants: ['#3d5a80', '#6b4f3a', '#2d2a3a', '#a5a58d'][i % 4],
    dress: f && i % 3 === 1 ? WALLS[(i * 3) % WALLS.length] : null,
    hat: i % 7 === 3 ? 'cowboy' : null,
    hatc: '#e6cf9a',
    stache: !f && i % 4 === 0 ? '#241a1c' : null,
  };
}
/* awning helper is still used by the illustrated loading cards */
function awning(g, x, y, w, c) {
  const n = Math.max(3, Math.round(w / 12)),
    s = w / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? '#fff8e7' : c;
    g.fillRect(x + i * s, y, s, 13);
  }
}
/* ---------- DECOR ---------- */
const dCache = {};
const DSZ = {
  palm: [110, 140],
  jungle: [110, 130],
  pine: [80, 110],
  snowpine: [80, 110],
  avo: [90, 90],
  mangrove: [110, 90],
  cactus: [60, 80],
  agave: [60, 44],
  rock: [60, 46],
  bush: [50, 40],
  fern: [50, 40],
  jaca: [100, 110],
  lamp: [40, 96],
  umbrella: [76, 90],
  towel: [50, 40],
  fountain: [130, 100],
  kiosk: [150, 140],
  bench: [50, 34],
  cart: [70, 80],
  planter: [40, 36],
  stall_taco: [90, 92],
  stall_cantina: [90, 96],
  stall_ferre: [90, 92],
};
const DCOL = {
  palm: 5,
  jungle: 7,
  pine: 5,
  snowpine: 5,
  avo: 6,
  jaca: 5.5,
  ficus: 5,
  cactus: 7,
  rock: 16,
  fountain: 62,
  kiosk: 54,
  lamp: 3.5,
  post: 5,
  sigpole: 3,
  hydrant: 3,
  bin: 4,
  ptable: 17,
  bigprop: 9,
  treebox: 4,
  planter: 9,
  mangrove: 6,
};
function decorSprite(t, v) {
  const k = t + v;
  if (dCache[k]) return dCache[k];
  const [w, h] = DSZ[t],
    S = 1.5,
    c = mk(w * S, h * S),
    g = c.getContext('2d'),
    r = mulberry(v * 77 + t.length * 13);
  g.scale(S, S);
  g.translate(w / 2, h - 10);
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.lineJoin = 'round';
  const blob = (x, y, R, col) => {
    g.fillStyle = INK;
    circ(g, x, y, R + 2);
    g.fill();
    g.fillStyle = col;
    circ(g, x, y, R);
    g.fill();
    g.fillStyle = shade(col, 0.18);
    circ(g, x - R * 0.25, y - R * 0.3, R * 0.55);
    g.fill();
  };
  const trunk = (x, h2, w2, col) => {
    g.fillStyle = INK;
    g.fillRect(x - w2 / 2 - 1.5, -h2, w2 + 3, h2 + 1.5);
    g.fillStyle = col;
    g.fillRect(x - w2 / 2, -h2, w2, h2);
  };
  const D2 = {
    palm() {
      const bx = (v - 1.5) * 5;
      g.lineWidth = 9;
      g.strokeStyle = INK;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(-bx * 0.6, -50, bx, -88);
      g.stroke();
      g.lineWidth = 5.5;
      g.strokeStyle = '#b07d4d';
      g.stroke();
      g.lineWidth = 1.4;
      g.strokeStyle = '#7a5230';
      for (let i = 1; i < 9; i++) {
        g.beginPath();
        g.moveTo(-4 + ((bx * i) / 9) * 0.4, -i * 9);
        g.lineTo(4 + ((bx * i) / 9) * 0.4, -i * 9 - 1);
        g.stroke();
      }
      for (let p = 0; p < 2; p++)
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + v * 0.3,
            x2 = bx + Math.cos(a) * 42,
            y2 = -88 + Math.sin(a) * 22 + 8;
          g.fillStyle = p ? (i % 2 ? '#2f9e58' : '#46b86a') : INK;
          const e = p ? 0 : 2.2;
          g.beginPath();
          g.moveTo(bx, -88 - e);
          g.quadraticCurveTo(bx + Math.cos(a) * 24, -104 + Math.sin(a) * 14 - e, x2 + Math.cos(a) * e, y2 + e);
          g.quadraticCurveTo(bx + Math.cos(a) * 22, -88 + Math.sin(a) * 14 + e, bx, -85 + e);
          g.fill();
        }
      g.fillStyle = '#6b3f1d';
      for (const s of [-4, 3]) (circ(g, bx + s, -83, 3.6), g.fill());
    },
    jungle() {
      trunk(0, 50, 9, '#6b4a2c');
      blob(-20, -58, 20, '#1f7a4d');
      blob(20, -60, 20, '#248a57');
      blob(0, -80, 25, '#2f9e63');
      blob(4, -52, 17, '#1f7a4d');
      if (v % 2) {
        g.fillStyle = '#ff5ea8';
        for (let i = 0; i < 6; i++) {
          circ(g, -22 + r() * 44, -90 + r() * 40, 3);
          g.fill();
        }
      }
    },
    pine() {
      trunk(0, 18, 8, '#6b4a2c');
      for (let i = 0; i < 4; i++) {
        const y = -12 - i * 20,
          R = 30 - i * 6;
        poly(g, [-R, y, 0, y - 34, R, y]);
        g.fillStyle = ['#1f5f4a', '#256b53', '#2b785d', '#328568'][i];
        g.fill();
        g.stroke();
      }
    },
    snowpine() {
      D2.pine();
      for (let i = 0; i < 4; i++) {
        const y = -12 - i * 20,
          R = 30 - i * 6;
        g.fillStyle = '#f4fbff';
        poly(g, [-R * 0.45, y - 18, 0, y - 34, R * 0.5, y - 17, R * 0.2, y - 14, -R * 0.1, y - 19]);
        g.fill();
      }
    },
    avo() {
      trunk(0, 20, 7, '#6b4a2c');
      blob(-13, -30, 17, '#4f7f3a');
      blob(13, -30, 17, '#5a8f42');
      blob(0, -46, 19, '#6aa34c');
      for (let i = 0; i < 6; i++) {
        g.fillStyle = '#26401f';
        ell(g, -22 + r() * 44, -50 + r() * 32, 3, 4.4);
        g.fill();
      }
    },
    mangrove() {
      g.lineWidth = 4;
      g.strokeStyle = '#5a3f2c';
      for (let i = -3; i < 4; i++) {
        g.beginPath();
        g.moveTo(0, -24);
        g.quadraticCurveTo(i * 7, -22, i * 9, 2);
        g.stroke();
      }
      g.strokeStyle = INK;
      blob(-20, -36, 16, '#3b7d4f');
      blob(20, -38, 16, '#2f6f45');
      blob(0, -50, 20, '#4a9160');
    },
    jaca() {
      trunk(0, 44, 8, '#7a5a44');
      for (const [x, y, R] of [
        [-20, -54, 19],
        [20, -56, 19],
        [0, -74, 23],
        [0, -50, 17],
      ])
        blob(x, y, R, v % 2 ? '#a05fd0' : '#b77be0');
    },
    cactus() {
      for (const p of [0, 1]) {
        g.strokeStyle = p ? '#4d8f4f' : INK;
        g.lineWidth = p ? 11 : 15;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(0, -4);
        g.lineTo(0, -54);
        g.stroke();
        g.lineWidth = p ? 8 : 12;
        g.beginPath();
        g.moveTo(0, -24);
        g.lineTo(-16, -28);
        g.lineTo(-16, -42);
        g.moveTo(0, -30);
        g.lineTo(15, -34);
        g.lineTo(15, -50);
        g.stroke();
      }
      g.fillStyle = '#ff2a85';
      circ(g, 0, -60, 4);
      g.fill();
    },
    agave() {
      for (const p of [0, 1])
        for (let i = 0; i < 11; i++) {
          const a = PI + (i / 10) * PI,
            L = 24;
          g.fillStyle = p ? (i % 2 ? '#4fa3a5' : '#6cc0bf') : INK;
          const e = p ? 0 : 2;
          poly(g, [
            Math.cos(a + PI / 2) * (4 + e),
            -4 + Math.sin(a + PI / 2) * (4 + e),
            Math.cos(a) * (L + e * 1.6),
            -4 + Math.sin(a) * (L + e * 1.6),
            -Math.cos(a + PI / 2) * (4 + e),
            -4 - Math.sin(a + PI / 2) * (4 + e),
          ]);
          g.fill();
        }
    },
    rock() {
      poly(g, [-22, 0, -18, -18, -4, -27, 12, -22, 22, -8, 20, 1]);
      g.fillStyle = '#9a8f8a';
      g.fill();
      g.stroke();
      poly(g, [-18, -18, -4, -27, 12, -22, 0, -12]);
      g.fillStyle = '#bdb3ad';
      g.fill();
    },
    bush() {
      blob(-10, -9, 10, '#6fa34a');
      blob(10, -9, 10, '#7bb055');
      blob(0, -15, 12, '#8bc063');
    },
    fern() {
      for (let i = 0; i < 9; i++) {
        const a = PI + (i / 8) * PI;
        g.strokeStyle = i % 2 ? '#2f9e63' : '#1f7a4d';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(Math.cos(a) * 10, -16, Math.cos(a) * 20, -4 + Math.sin(a) * 12);
        g.stroke();
      }
    },
    lamp() {
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -72);
      g.stroke();
      g.fillStyle = '#ffe9a8';
      rr(g, -7, -84, 14, 15, 4);
      g.fill();
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = INK;
      poly(g, [-9, -83, 0, -90, 9, -83]);
      g.fill();
      g.fillStyle = ['#ff2a85', '#00c2cb', '#ffb800', '#6b21a8'][v];
      poly(g, [2, -62, 18, -60, 18, -46, 13, -50, 8, -45, 2, -49]);
      g.fill();
    },
    umbrella() {
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -44);
      g.stroke();
      const c1 = ['#ff2a85', '#00c2cb', '#ffb800', '#e4572e'][v];
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? '#fff' : c1;
        g.beginPath();
        g.moveTo(0, -54);
        g.arc(0, -40, 30, PI + (i * PI) / 8, PI + ((i + 1) * PI) / 8);
        g.closePath();
        g.fill();
      }
      g.beginPath();
      g.arc(0, -40, 30, PI, 0);
      g.closePath();
      g.stroke();
    },
    towel() {
      g.fillStyle = ['#ff2a85', '#00c2cb', '#ffb800', '#e4572e'][v];
      rr(g, -18, -16, 36, 17, 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)';
      g.fillRect(-18, -12, 36, 3);
      g.fillRect(-18, -5, 36, 3);
    },
    fountain() {
      g.fillStyle = '#d8c3a5';
      ell(g, 0, -14, 58, 30);
      g.fill();
      g.stroke();
      g.fillStyle = '#48cae4';
      ell(g, 0, -18, 48, 23);
      g.fill();
      g.stroke();
      g.fillStyle = '#e9dcc4';
      rr(g, -7, -58, 14, 42, 3);
      g.fill();
      g.stroke();
      ell(g, 0, -58, 22, 9);
      g.fill();
      g.stroke();
      g.strokeStyle = '#caf0f8';
      g.lineWidth = 3;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(0, -66);
        g.quadraticCurveTo(s * 24, -72, s * 30, -22);
        g.stroke();
      }
    },
    kiosk() {
      g.fillStyle = '#e9dcc4';
      ell(g, 0, -10, 60, 24);
      g.fill();
      g.stroke();
      for (const x of [-46, -20, 20, 46]) {
        g.fillStyle = '#2a7f7b';
        g.fillRect(x - 3, -66, 6, 56);
        g.strokeRect(x - 3, -66, 6, 56);
      }
      g.fillStyle = '#c1440e';
      g.beginPath();
      g.moveTo(-62, -62);
      g.quadraticCurveTo(0, -140, 62, -62);
      g.quadraticCurveTo(0, -44, -62, -62);
      g.fill();
      g.stroke();
      g.fillStyle = '#ffd166';
      circ(g, 0, -104, 5);
      g.fill();
    },
    bench() {
      g.fillStyle = '#8a5a34';
      rr(g, -20, -18, 40, 6, 2);
      g.fill();
      g.stroke();
      rr(g, -20, -9, 40, 6, 2);
      g.fill();
      g.stroke();
      g.fillRect(-17, -4, 3, 6);
      g.fillRect(14, -4, 3, 6);
    },
    cart() {
      g.fillStyle = '#ffd93d';
      rr(g, -22, -26, 44, 20, 3);
      g.fill();
      g.stroke();
      g.fillStyle = INK;
      circ(g, -13, -4, 6);
      g.fill();
      circ(g, 13, -4, 6);
      g.fill();
      g.fillRect(-1.5, -62, 3, 38);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? '#fff' : '#e4002b';
        g.beginPath();
        g.moveTo(0, -68);
        g.arc(0, -52, 28, PI + (i * PI) / 6, PI + ((i + 1) * PI) / 6);
        g.closePath();
        g.fill();
      }
    },
    planter() {
      g.fillStyle = '#c65b3c';
      poly(g, [-12, -14, 12, -14, 9, 1, -9, 1]);
      g.fill();
      g.stroke();
      for (let i = 0; i < 7; i++) {
        g.fillStyle = i % 2 ? '#ff2a85' : '#46b86a';
        circ(g, -10 + i * 3.4, -17 - (i % 3) * 3, 4);
        g.fill();
      }
    },
    stall_taco() {
      stall('#e4002b', 'TACOS', '#ffcf5c');
    },
    stall_cantina() {
      stall('#6b21a8', 'CANTINA', '#00f0ff');
    },
    stall_ferre() {
      stall('#3a5a40', 'FERRE', '#ffb800');
    },
  };
  const stall = (c1, t, c2) => {
    g.fillStyle = '#8a5a34';
    rr(g, -32, -28, 64, 28, 3);
    g.fill();
    g.stroke();
    g.fillStyle = '#e9dcc4';
    g.fillRect(-32, -32, 64, 7);
    g.strokeRect(-32, -32, 64, 7);
    g.fillStyle = INK;
    g.fillRect(-31, -60, 4, 32);
    g.fillRect(27, -60, 4, 32);
    awning(g, -38, -66, 76, c1);
    g.fillStyle = INK;
    rr(g, -26, -82, 52, 15, 3);
    g.fill();
    g.fillStyle = c2;
    g.font = '800 11px "Trebuchet MS",sans-serif';
    g.textAlign = 'center';
    g.fillText(t, 0, -70.5);
    g.fillStyle = '#ffd166';
    for (let i = 0; i < 4; i++) {
      circ(g, -18 + i * 12, -34, 4);
      g.fill();
    }
  };
  D2[t]();
  c.w = w;
  c.h = h;
  return (dCache[k] = c);
}
