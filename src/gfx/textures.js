'use strict';
/* ---------- textures ---------- */
function ctex(c, o = {}) {
  const t = new THREE.CanvasTexture(c);
  t.encoding = o.linear ? THREE.LinearEncoding : THREE.sRGBEncoding;
  if (o.rep) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  t.anisotropy = GFX.aniso;
  if (o.nomip) {
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
  }
  return t;
}
const GFX = { aniso: 4 };
function speckle(g, x, y, w, h, n, a, b, r = mulberry(7), s = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${(r() * a).toFixed(3)})` : `rgba(255,255,255,${(r() * b).toFixed(3)})`;
    const q = 0.6 + r() * s;
    g.fillRect(x + r() * (w - q), y + r() * (h - q), q, q);
  }
}
function blotch(g, x, y, w, h, n, c, r = mulberry(9)) {
  for (let i = 0; i < n; i++) {
    const X = x + r() * w,
      Y = y + r() * h,
      R = (0.05 + r() * 0.22) * w,
      q = g.createRadialGradient(X, Y, 0, X, Y, R);
    q.addColorStop(0, c);
    q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)'));
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = q;
    g.fillRect(X - R, Y - R, R * 2, R * 2);
    g.restore();
  }
}
/* building atlas: colour + height(normal) + ORM(tint mask / roughness / metal) + emissive; 8x8 tiles of 256px */
const TILE = {
  plain: 0,
  win: 1,
  winL: 2,
  shut: 3,
  shutL: 4,
  arch: 5,
  archL: 6,
  door: 7,
  door2: 8,
  shopA: 9,
  shopB: 10,
  curt: 11,
  curtL: 12,
  rib: 13,
  ribL: 14,
  brick: 15,
  stone: 16,
  corr: 17,
  roofT: 18,
  roofF: 19,
  wood: 20,
  adobe: 21,
  pyr: 22,
  thatch: 23,
  garage: 24,
  balc: 25,
  balcL: 26,
  orn: 27,
  hedge: 28,
  pave: 29,
  tala: 30,
  plaza: 31,
  conc: 32,
  glass: 33,
  shopC: 34,
  mural: 35,
  blueG: 36,
  blueGL: 37,
  bronzeG: 38,
  bronzeGL: 39,
  gridW: 40,
  gridWL: 41,
  band: 42,
  bandL: 43,
};
function makeAtlas() {
  const S = 2048,
    T = 256,
    C = mk(S, S),
    Hc = mk(S, S),
    O = mk(S, S),
    Em = mk(S, S),
    c = C.getContext('2d'),
    h = Hc.getContext('2d'),
    o = O.getContext('2d'),
    e = Em.getContext('2d');
  h.fillStyle = '#808080';
  h.fillRect(0, 0, S, S);
  o.fillStyle = 'rgb(255,220,0)';
  o.fillRect(0, 0, S, S);
  e.fillStyle = '#000';
  e.fillRect(0, 0, S, S);
  c.fillStyle = '#ddd';
  c.fillRect(0, 0, S, S);
  const tile = (n, f) => {
    const i = TILE[n],
      x = (i % 8) * T,
      y = (i >> 3) * T;
    for (const g of [c, h, o, e]) {
      g.save();
      g.beginPath();
      g.rect(x, y, T, T);
      g.clip();
      g.translate(x, y);
    }
    f(mulberry(i * 31 + 5));
    for (const g of [c, h, o, e]) g.restore();
  };
  const R = (g, col, x, y, w, q) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, q);
  };
  const stucco = (r, base = '#e8e4dc') => {
    R(c, base, 0, 0, T, T);
    blotch(c, 0, 0, T, T, 14, 'rgba(90,70,50,.10)', r);
    speckle(c, 0, 0, T, T, 2600, 0.07, 0.09, r);
    speckle(h, 0, 0, T, T, 2600, 0.16, 0.16, r, 3);
    const g = c.createLinearGradient(0, 0, 0, T);
    g.addColorStop(0, 'rgba(60,45,35,.16)');
    g.addColorStop(0.1, 'rgba(60,45,35,0)');
    g.addColorStop(0.86, 'rgba(70,55,40,0)');
    g.addColorStop(1, 'rgba(70,55,40,.2)');
    c.fillStyle = g;
    c.fillRect(0, 0, T, T);
    c.strokeStyle = 'rgba(60,45,35,.10)';
    for (let i = 0; i < 4; i++) {
      c.lineWidth = 1 + r() * 3;
      c.beginPath();
      const x = r() * T;
      c.moveTo(x, 0);
      c.lineTo(x + r() * 6 - 3, 40 + r() * 120);
      c.stroke();
    }
  };
  const pane = (x, y, w, q, lit, r, o2 = {}) => {
    // glass with frame, reflection, mullions, sill
    R(h, '#505050', x - 7, y - 7, w + 14, q + 14);
    R(c, o2.f || '#efece4', x - 7, y - 7, w + 14, q + 14);
    R(o, 'rgb(0,150,0)', x - 7, y - 7, w + 14, q + 14);
    R(h, '#a8a8a8', x - 7, y - 7, w + 14, q + 14);
    R(h, '#383838', x, y, w, q);
    const g = c.createLinearGradient(x, y, x + w, y + q);
    g.addColorStop(0, '#5e7485');
    g.addColorStop(0.45, '#2c3a45');
    g.addColorStop(1, '#1a242c');
    c.fillStyle = g;
    c.fillRect(x, y, w, q);
    R(o, 'rgb(0,28,90)', x, y, w, q);
    if (o2.cur !== 0) {
      c.fillStyle = ['rgba(225,214,190,.8)', 'rgba(190,110,90,.75)', 'rgba(120,150,170,.7)'][(r() * 3) | 0];
      const k = w * (0.18 + r() * 0.2);
      c.fillRect(x, y, k, q);
      c.fillRect(x + w - k, y, k, q);
      for (let i = 0; i < 5; i++) {
        c.fillStyle = 'rgba(0,0,0,.10)';
        c.fillRect(x + (i * k) / 5, y, k / 10, q);
        c.fillRect(x + w - k + (i * k) / 5, y, k / 10, q);
      }
    }
    c.fillStyle = 'rgba(255,255,255,.12)';
    poly(c, [x + w * 0.2, y, x + w * 0.42, y, x + w * 0.12, y + q, x, y + q, x, y + q * 0.7]);
    c.fill();
    const mu = o2.f || '#efece4';
    if (!o2.nm) {
      R(c, mu, x + w / 2 - 3, y, 6, q);
      R(c, mu, x, y + q * 0.36, w, 5);
      R(h, '#989898', x + w / 2 - 3, y, 6, q);
      R(h, '#989898', x, y + q * 0.36, w, 5);
      R(o, 'rgb(0,150,0)', x + w / 2 - 3, y, 6, q);
    }
    if (lit) {
      const l = e.createRadialGradient(x + w / 2, y + q * 0.3, 4, x + w / 2, y + q / 2, w);
      const L = ['255,196,110', '255,214,150', '190,225,255'][r() < 0.75 ? (r() * 2) | 0 : 2];
      l.addColorStop(0, `rgba(${L},1)`);
      l.addColorStop(1, `rgba(${L},.45)`);
      e.fillStyle = l;
      e.fillRect(x, y, w, q);
      if (!o2.nm) {
        R(e, '#000', x + w / 2 - 3, y, 6, q);
        R(e, '#000', x, y + q * 0.36, w, 5);
      }
    }
    R(c, 'rgba(0,0,0,.35)', x, y, w, 7);
    R(c, 'rgba(0,0,0,.3)', x - 7, y + q + 13, w + 14, 5);
    if (!o2.ns) {
      R(c, '#d8d2c6', x - 14, y + q + 7, w + 28, 9);
      R(h, '#d8d8d8', x - 14, y + q + 7, w + 28, 9);
      R(o, 'rgb(0,200,0)', x - 14, y + q + 7, w + 28, 9);
    }
  };
  tile('plain', (r) => stucco(r));
  for (const L of [0, 1]) {
    tile(L ? 'winL' : 'win', (r) => {
      stucco(r);
      pane(74, 62, 108, 128, L, r);
    });
    tile(L ? 'shutL' : 'shut', (r) => {
      stucco(r);
      pane(86, 56, 84, 140, L, r);
      const s = ['#2f6b62', '#7c3b34', '#3c5577'][(r() * 3) | 0];
      for (const x of [34, 176]) {
        R(c, s, x, 50, 46, 152);
        R(h, '#c0c0c0', x, 50, 46, 152);
        R(o, 'rgb(0,170,0)', x, 50, 46, 152);
        for (let y = 58; y < 196; y += 11) {
          R(c, 'rgba(0,0,0,.32)', x + 5, y, 36, 4);
          R(h, '#8a8a8a', x + 5, y, 36, 4);
          R(c, 'rgba(255,255,255,.12)', x + 5, y + 5, 36, 2);
        }
      }
    });
    tile(L ? 'archL' : 'arch', (r) => {
      stucco(r);
      for (const [g, k] of [
        [c, '#e9dcc2'],
        [h, '#c4c4c4'],
        [o, 'rgb(0,190,0)'],
      ]) {
        g.fillStyle = k;
        g.beginPath();
        g.arc(128, 98, 66, PI, 0);
        g.lineTo(194, 240);
        g.lineTo(62, 240);
        g.fill();
      }
      pane(80, 96, 96, 144, L, r, { ns: 1, f: '#5b3b28' });
      c.fillStyle = '#22303a';
      c.beginPath();
      c.arc(128, 96, 48, PI, 0);
      c.fill();
      if (L) {
        e.fillStyle = 'rgba(255,196,110,.8)';
        e.beginPath();
        e.arc(128, 96, 48, PI, 0);
        e.fill();
      }
    });
    tile(L ? 'curtL' : 'curt', (r) => {
      R(c, '#5d6a73', 0, 0, T, T);
      R(o, 'rgb(0,90,120)', 0, 0, T, T);
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          const g = c.createLinearGradient(0, y * 64, 0, y * 64 + 64);
          const b = 0.8 + r() * 0.35;
          g.addColorStop(0, shade('#4d6f86', b > 1 ? 0.12 : -0.1));
          g.addColorStop(1, '#233440');
          c.fillStyle = g;
          c.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
          R(o, 'rgb(0,18,170)', x * 64 + 3, y * 64 + 3, 58, 58);
          R(h, '#6a6a6a', x * 64 + 3, y * 64 + 3, 58, 58);
          if (L && r() < 0.5) R(e, ['#ffd9a0', '#ffe9c8', '#cfe6ff'][(r() * 3) | 0], x * 64 + 4, y * 64 + 10, 56, 44);
        }
    });
    tile(L ? 'ribL' : 'rib', (r) => {
      stucco(r, '#dcdad4');
      for (const y of [26, 154]) {
        R(h, '#404040', 0, y, T, 78);
        const g = c.createLinearGradient(0, y, 0, y + 78);
        g.addColorStop(0, '#4c5e6b');
        g.addColorStop(1, '#1f2a32');
        c.fillStyle = g;
        c.fillRect(0, y, T, 78);
        R(o, 'rgb(0,26,110)', 0, y, T, 78);
        for (let x = 0; x < T; x += 64) {
          R(c, '#c9c7c0', x - 3, y, 6, 78);
          R(h, '#aaa', x - 3, y, 6, 78);
          R(o, 'rgb(0,150,0)', x - 3, y, 6, 78);
          if (L && r() < 0.55) R(e, '#ffe2b0', x + 4, y + 4, 56, 70);
        }
        R(c, 'rgba(0,0,0,.4)', 0, y, T, 8);
      }
    });
    tile(L ? 'balcL' : 'balc', (r) => {
      stucco(r);
      pane(48, 40, 160, 206, L, r, { ns: 1, f: '#d9d9d4' });
    });
  }
  // tall buildings: four storeys to a tile. The red channel of o lets the wall colour tint the glass
  for (const L of [0, 1]) {
    const glassy = (k, top, bot, frame) =>
      tile(k + (L ? 'L' : ''), (r) => {
        R(c, frame, 0, 0, T, T);
        R(o, 'rgb(90,80,150)', 0, 0, T, T);
        R(h, '#909090', 0, 0, T, T);
        for (let y = 0; y < 4; y++)
          for (let x = 0; x < 4; x++) {
            const X = x * 64 + 2,
              Y = y * 64 + 2,
              g = c.createLinearGradient(0, Y, 0, Y + 48);
            g.addColorStop(0, shade(top, (r() - 0.5) * 0.24));
            g.addColorStop(1, shade(bot, (r() - 0.5) * 0.2));
            c.fillStyle = g;
            c.fillRect(X, Y, 60, 48);
            R(c, shade(bot, -0.25), X, Y + 50, 60, 11); // floor slab behind the glass
            R(o, 'rgb(150,16,205)', X, Y, 60, 48);
            R(o, 'rgb(150,50,190)', X, Y + 50, 60, 11);
            R(h, '#707070', X, Y, 60, 60);
            if (L && r() < 0.42) R(e, ['#ffd9a0', '#ffe9c8', '#cfe6ff'][(r() * 3) | 0], X + 1, Y + 4, 58, 42);
          }
      });
    glassy('blueG', '#8fc0dd', '#3f6f92', '#c5ced3');
    glassy('bronzeG', '#b98d5e', '#5c412c', '#3a2f28');
    tile(L ? 'gridWL' : 'gridW', (r) => {
      stucco(r, '#e6e3db');
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          const X = x * 64 + 11,
            Y = y * 64 + 10;
          R(h, '#303030', X, Y, 42, 46);
          const g = c.createLinearGradient(0, Y, 0, Y + 46);
          g.addColorStop(0, '#1b252c');
          g.addColorStop(0.3, '#56707f');
          g.addColorStop(1, '#2b3a44');
          c.fillStyle = g;
          c.fillRect(X, Y, 42, 46);
          R(c, 'rgba(0,0,0,.45)', X, Y, 42, 7);
          R(c, 'rgba(0,0,0,.3)', X, Y, 5, 46);
          R(c, '#9a968c', X + 20, Y, 2, 46);
          if (r() < 0.35) R(c, 'rgba(226,218,200,.8)', X + 5, Y + 7, 37, 8 + r() * 22);
          R(o, 'rgb(0,26,110)', X, Y, 42, 46);
          if (L && r() < 0.45) R(e, ['#ffd9a0', '#ffe2b0', '#dfeaff'][(r() * 3) | 0], X + 5, Y + 7, 37, 38);
        }
    });
    tile(L ? 'bandL' : 'band', (r) => {
      stucco(r, '#eceae4');
      for (let y = 0; y < 4; y++) {
        const Y = y * 64 + 18,
          g = c.createLinearGradient(0, Y, 0, Y + 42);
        g.addColorStop(0, '#6f93a6');
        g.addColorStop(1, '#22323d');
        c.fillStyle = g;
        c.fillRect(0, Y, T, 42);
        R(h, '#404040', 0, Y, T, 42);
        R(o, 'rgb(70,18,190)', 0, Y, T, 42);
        R(c, 'rgba(0,0,0,.35)', 0, Y, T, 5);
        for (let x = 0; x < 4; x++) {
          R(c, '#c9ccca', x * 64, Y, 2, 42);
          if (L && r() < 0.5) R(e, '#ffe2b0', x * 64 + 3, Y + 5, 60, 36);
        }
      }
    });
  }
  tile('door', (r) => {
    stucco(r);
    R(c, '#cfc0a2', 62, 30, 132, 226);
    R(h, '#c8c8c8', 62, 30, 132, 226);
    const w = ['#5b3520', '#2f5b57', '#6b2a2a', '#344a66'][(r() * 4) | 0];
    R(c, w, 76, 46, 104, 210);
    R(h, '#686868', 76, 46, 104, 210);
    R(o, 'rgb(0,130,0)', 62, 30, 132, 226);
    for (const x of [84, 132])
      for (const y of [58, 128, 196]) {
        R(c, 'rgba(0,0,0,.28)', x, y, 40, 54);
        R(c, 'rgba(255,255,255,.09)', x + 4, y + 4, 32, 46);
        R(h, '#8a8a8a', x + 4, y + 4, 32, 46);
      }
    c.fillStyle = '#d8b45a';
    circ(c, 168, 152, 6);
    c.fill();
  });
  tile('door2', (r) => {
    stucco(r);
    R(c, '#8c8f92', 60, 36, 136, 220);
    R(c, '#2b3640', 70, 46, 116, 120);
    R(o, 'rgb(0,40,120)', 70, 46, 116, 120);
    R(o, 'rgb(0,110,120)', 60, 166, 136, 90);
    R(h, '#606060', 70, 46, 116, 120);
    R(e, 'rgba(255,214,150,.8)', 74, 50, 108, 112);
  });
  const shop = (n, f) =>
    tile(n, (r) => {
      stucco(r);
      R(h, '#404040', 10, 20, 236, 212);
      R(c, '#1d252b', 10, 20, 236, 212);
      R(o, 'rgb(0,30,80)', 10, 20, 236, 212);
      f(r);
      c.fillStyle = 'rgba(255,255,255,.07)';
      poly(c, [30, 20, 96, 20, 26, 232, 10, 232, 10, 90]);
      c.fill();
      for (const x of [8, 124, 242]) {
        R(c, '#b9b3a6', x, 18, 8, 216);
        R(h, '#bbb', x, 18, 8, 216);
        R(o, 'rgb(0,90,150)', x, 18, 8, 216);
      }
      R(c, '#776a5c', 0, 232, T, 24);
      R(o, 'rgb(180,200,0)', 0, 232, T, 24);
    });
  shop('shopA', (r) => {
    R(e, 'rgba(255,210,140,.55)', 14, 24, 228, 204);
    R(c, '#3a2f28', 14, 24, 228, 204);
    for (let y = 70; y < 232; y += 54) {
      R(c, '#6e5a45', 18, y + 26, 220, 5);
      R(c, 'rgba(0,0,0,.35)', 18, y + 31, 220, 9);
      let x = 20;
      while (x < 226) {
        const k = 8 + r() * 22,
          q = 8 + r() * 12;
        c.fillStyle = shade(
          ['#8f4a3a', '#a58a55', '#5f7a5a', '#b9b09c', '#5a7288', '#94704f'][(r() * 6) | 0],
          (r() - 0.5) * 0.3,
        );
        if (r() < 0.4) {
          ell(c, x + q / 2, y + 26 - k * 0.4, q / 2, k * 0.42);
          c.fill();
        } else c.fillRect(x, y + 26 - k, q, k);
        x += q + 2 + r() * 9;
      }
    }
  });
  shop('shopB', (r) => {
    R(e, 'rgba(255,190,110,.65)', 14, 24, 228, 204);
    R(c, '#7a4a2c', 14, 160, 228, 72);
    R(c, '#e8d9b8', 14, 150, 228, 12);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = ['#a33', '#d8a03a', '#5b8a3a'][i % 3];
      ell(c, 40 + i * 44, 142, 14, 9);
      c.fill();
    }
    R(c, '#f0ead8', 30, 44, 80, 66);
    c.fillStyle = '#8a2f2a';
    for (let i = 0; i < 5; i++) c.fillRect(38, 54 + i * 11, 50 + r() * 14, 3);
  });
  shop('shopC', (r) => {
    for (let y = 20; y < 232; y += 12) {
      R(c, y % 24 ? '#8f9498' : '#a3a8ab', 10, y, 236, 12);
      R(h, '#909090', 10, y, 236, 7);
      R(h, '#505050', 10, y + 7, 236, 5);
    }
    R(o, 'rgb(60,110,140)', 10, 20, 236, 212);
    c.strokeStyle = 'rgba(180,40,110,.6)';
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(50, 170);
    c.bezierCurveTo(80, 60, 120, 220, 150, 110);
    c.bezierCurveTo(170, 60, 200, 190, 214, 120);
    c.stroke();
  });
  tile('garage', (r) => {
    stucco(r);
    for (let y = 30; y < 256; y += 28) {
      R(c, '#b7b3a8', 24, y, 208, 28);
      R(h, '#b0b0b0', 24, y + 2, 208, 22);
      R(h, '#4a4a4a', 24, y + 24, 208, 4);
      R(c, 'rgba(0,0,0,.25)', 24, y + 24, 208, 4);
    }
    R(o, 'rgb(120,120,60)', 24, 30, 208, 226);
  });
  const blocks = (bw, bh, base, var2, jit, mor, off) => (r) => {
    R(c, mor, 0, 0, T, T);
    R(h, '#484848', 0, 0, T, T);
    for (let y = 0, k = 0; y < T; y += bh, k++)
      for (let x = -(k % 2) * bw * off; x < T; x += bw) {
        const v = (r() - 0.5) * var2;
        c.fillStyle = shade(base, v);
        const a = x + 1.5 + r() * jit,
          b = y + 1.5 + r() * jit,
          w = bw - 3 - r() * jit * 2,
          q = bh - 3 - r() * jit * 2;
        c.fillRect(a, b, w, q);
        h.fillStyle = `rgb(${[0, 0, 0].map(() => 150 + ((v * 160) | 0)).join()})`;
        h.fillRect(a, b, w, q);
      }
    blotch(c, 0, 0, T, T, 10, 'rgba(40,30,20,.12)', r);
    speckle(c, 0, 0, T, T, 3000, 0.12, 0.08, r);
    speckle(h, 0, 0, T, T, 2600, 0.2, 0.12, r, 3);
    R(o, 'rgb(255,225,0)', 0, 0, T, T);
  };
  tile('brick', blocks(32, 16, '#b4664a', 0.3, 1, '#a59c8e', 0.5));
  tile('stone', blocks(64, 42.67, '#cdbfa3', 0.22, 2, '#8f8570', 0.5));
  tile('pyr', blocks(51.2, 32, '#b3a583', 0.3, 4, '#6f6750', 0.5));
  tile('orn', (r) => {
    blocks(64, 64, '#dccba4', 0.14, 1, '#a3947a', 0.5)(r);
    for (const y of [0, 226]) {
      R(c, '#e6d8b5', 0, y, T, 30);
      R(h, '#dcdcdc', 0, y + 3, T, 22);
    }
    for (let x = 16; x < T; x += 32) {
      R(h, '#5a5a5a', x - 5, 232, 10, 18);
      R(c, 'rgba(0,0,0,.2)', x - 5, 232, 10, 18);
    }
  });
  tile('corr', (r) => {
    for (let x = 0; x < T; x += 16) {
      const g = c.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, '#8f9699');
      g.addColorStop(0.5, '#d5dadb');
      g.addColorStop(1, '#8f9699');
      c.fillStyle = g;
      c.fillRect(x, 0, 16, T);
      const q = h.createLinearGradient(x, 0, x + 16, 0);
      q.addColorStop(0, '#404040');
      q.addColorStop(0.5, '#c8c8c8');
      q.addColorStop(1, '#404040');
      h.fillStyle = q;
      h.fillRect(x, 0, 16, T);
    }
    blotch(c, 0, 0, T, T, 9, 'rgba(140,70,30,.3)', r);
    R(o, 'rgb(255,130,120)', 0, 0, T, T);
    speckle(c, 0, 0, T, T, 1200, 0.15, 0.05, r);
  });
  tile('roofT', (r) => {
    R(c, '#7d3a24', 0, 0, T, T);
    R(h, '#303030', 0, 0, T, T);
    for (let y = 0; y < T; y += 32)
      for (let x = 0; x < T; x += 25.6) {
        const v = (r() - 0.5) * 0.35,
          g = c.createLinearGradient(x, 0, x + 25.6, 0),
          b = shade('#b8593a', v);
        g.addColorStop(0, shade(b, -0.45));
        g.addColorStop(0.45, shade(b, 0.12));
        g.addColorStop(1, shade(b, -0.4));
        c.fillStyle = g;
        c.fillRect(x, y, 24, 31);
        const q = h.createLinearGradient(x, 0, x + 25.6, 0);
        q.addColorStop(0, '#383838');
        q.addColorStop(0.5, '#e0e0e0');
        q.addColorStop(1, '#383838');
        h.fillStyle = q;
        h.fillRect(x, y, 25, 30);
        R(c, 'rgba(0,0,0,.35)', x, y + 28, 25, 4);
      }
    R(o, 'rgb(40,215,0)', 0, 0, T, T);
  });
  tile('roofF', (r) => {
    R(c, '#a59f95', 0, 0, T, T);
    blotch(c, 0, 0, T, T, 24, 'rgba(60,55,50,.2)', r);
    speckle(c, 0, 0, T, T, 7000, 0.22, 0.18, r);
    speckle(h, 0, 0, T, T, 5000, 0.3, 0.3, r);
    c.strokeStyle = 'rgba(50,45,40,.4)';
    c.lineWidth = 2;
    for (let i = 1; i < 3; i++) {
      c.beginPath();
      c.moveTo(0, i * 86);
      c.lineTo(T, i * 86);
      c.stroke();
    }
    R(o, 'rgb(160,240,0)', 0, 0, T, T);
  });
  tile('wood', (r) => {
    for (let y = 0; y < T; y += 32) {
      c.fillStyle = shade('#8a6543', (r() - 0.5) * 0.35);
      c.fillRect(0, y, T, 31);
      R(h, '#a0a0a0', 0, y + 2, T, 27);
      R(h, '#303030', 0, y + 29, T, 3);
      R(c, 'rgba(0,0,0,.45)', 0, y + 29, T, 3);
      for (let i = 0; i < 14; i++) {
        c.fillStyle = `rgba(40,20,5,${r() * 0.22})`;
        c.fillRect(r() * T, y + r() * 28, 30 + r() * 90, 1.4);
      }
    }
    R(o, 'rgb(220,210,0)', 0, 0, T, T);
  });
  tile('adobe', (r) => {
    stucco(r, '#c99a6b');
    blotch(c, 0, 0, T, T, 20, 'rgba(120,70,30,.2)', r);
  });
  tile('thatch', (r) => {
    R(c, '#a98a54', 0, 0, T, T);
    for (let i = 0; i < 2600; i++) {
      const x = r() * T,
        y = r() * T,
        l = 20 + r() * 40;
      c.strokeStyle = r() < 0.5 ? `rgba(70,45,15,${r() * 0.5})` : `rgba(230,200,130,${r() * 0.5})`;
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + r() * 8 - 4, y + l);
      c.stroke();
      h.strokeStyle = r() < 0.5 ? '#444' : '#bbb';
      h.beginPath();
      h.moveTo(x, y);
      h.lineTo(x + r() * 8 - 4, y + l);
      h.stroke();
    }
    R(o, 'rgb(200,245,0)', 0, 0, T, T);
  });
  tile('hedge', (r) => {
    R(c, '#24401c', 0, 0, T, T);
    R(h, '#202020', 0, 0, T, T);
    for (let i = 0; i < 2200; i++) {
      const x = r() * T,
        y = r() * T,
        s = 3 + r() * 6;
      c.fillStyle = shade('#4d7a35', (r() - 0.6) * 0.6);
      ell(c, x, y, s, s * 0.55, r() * PI);
      c.fill();
      const v = (80 + r() * 150) | 0;
      h.fillStyle = `rgb(${v},${v},${v})`;
      ell(h, x, y, s, s * 0.55, r() * PI);
      h.fill();
    }
    R(o, 'rgb(0,200,0)', 0, 0, T, T);
  });
  tile('pave', (r) => {
    blocks(64, 64, '#b8b1a4', 0.12, 0.5, '#7f786c', 0)(r);
  });
  tile('conc', (r) => {
    stucco(r, '#b9b7b2');
    for (const y of [0, 128]) {
      R(c, 'rgba(0,0,0,.25)', 0, y, T, 3);
      R(h, '#404040', 0, y, T, 3);
    }
  });
  tile('glass', (r) => {
    const g = c.createLinearGradient(0, 0, T, T);
    g.addColorStop(0, '#7592a5');
    g.addColorStop(1, '#1d2b35');
    c.fillStyle = g;
    c.fillRect(0, 0, T, T);
    R(o, 'rgb(0,14,160)', 0, 0, T, T);
    R(e, 'rgba(150,190,220,.25)', 0, 0, T, T);
  });
  tile('tala', (r) => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const X = x * 64,
          Y = y * 64;
        R(c, '#f3efe2', X + 1, Y + 1, 62, 62);
        c.fillStyle = '#1f4f9c';
        for (let k = 0; k < 4; k++) {
          c.save();
          c.translate(X + 32, Y + 32);
          c.rotate((k * PI) / 2);
          ell(c, 14, 0, 12, 6);
          c.fill();
          c.restore();
        }
        c.fillStyle = '#e2a32b';
        circ(c, X + 32, Y + 32, 6);
        c.fill();
        c.fillStyle = '#c0482c';
        for (const [a, b] of [
          [1, 1],
          [63, 1],
          [1, 63],
          [63, 63],
        ]) {
          circ(c, X + a, Y + b, 10);
          c.fill();
        }
        R(h, '#a0a0a0', X + 2, Y + 2, 60, 60);
      }
    R(o, 'rgb(0,60,0)', 0, 0, T, T);
  });
  tile('plaza', (r) => {
    blocks(42.67, 42.67, '#c0a283', 0.16, 0.5, '#8a7560', 0)(r);
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 6; x++)
        if ((x + y) % 3 === 0) R(c, 'rgba(150,70,45,.45)', x * 42.67 + 2, y * 42.67 + 2, 39, 39);
    R(o, 'rgb(0,190,0)', 0, 0, T, T);
  });
  tile('mural', (r) => {
    stucco(r, '#e8c9a0');
    const g = c.createLinearGradient(0, 0, 0, T);
    g.addColorStop(0, '#1f8f8f');
    g.addColorStop(1, '#e07a3a');
    c.fillStyle = g;
    c.fillRect(0, 0, T, T);
    c.fillStyle = '#ffc247';
    circ(c, 128, 120, 56);
    c.fill();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      c.beginPath();
      c.moveTo(128 + Math.cos(a - 0.1) * 62, 120 + Math.sin(a - 0.1) * 62);
      c.lineTo(128 + Math.cos(a) * 100, 120 + Math.sin(a) * 100);
      c.lineTo(128 + Math.cos(a + 0.1) * 62, 120 + Math.sin(a + 0.1) * 62);
      c.fill();
    }
    c.fillStyle = '#2c5d34';
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.moveTo(i * 42, 256);
      c.quadraticCurveTo(i * 42 + 12, 170, i * 42 + 30, 150 + r() * 30);
      c.quadraticCurveTo(i * 42 + 34, 210, i * 42 + 30, 256);
      c.fill();
    }
    speckle(c, 0, 0, T, T, 2600, 0.12, 0.1, r);
    R(o, 'rgb(0,220,0)', 0, 0, T, T);
  });
  // height -> normal map
  const hd = h.getImageData(0, 0, S, S),
    src = hd.data,
    nm = h.createImageData(S, S),
    d = nm.data;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4,
        l = src[(y * S + Math.max(0, x - 1)) * 4],
        r = src[(y * S + Math.min(S - 1, x + 1)) * 4],
        u = src[(Math.max(0, y - 1) * S + x) * 4],
        b = src[(Math.min(S - 1, y + 1) * S + x) * 4];
      const nx = ((l - r) / 255) * 1.7,
        ny = ((b - u) / 255) * 1.7,
        k = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      d[i] = (nx * k * 0.5 + 0.5) * 255;
      d[i + 1] = (ny * k * 0.5 + 0.5) * 255;
      d[i + 2] = (k * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  h.putImageData(nm, 0, 0);
  return { map: ctex(C), normal: ctex(Hc, { linear: 1 }), orm: ctex(O, { linear: 1 }), em: ctex(Em) };
}
const tuv = (n) => {
  const i = typeof n === 'number' ? n : TILE[n],
    q = 4 / 2048;
  return [(i % 8) / 8 + q, 1 - ((i >> 3) + 1) / 8 + q, ((i % 8) + 1) / 8 - q, 1 - (i >> 3) / 8 - q];
};
