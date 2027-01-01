'use strict';
/* ---------- the freeway in 3D: road surface, walls, pillars, lamps, signs, the sea bridge ---------- */
/* static meshes are split into squares so the ones out of view cost nothing */
class Cells {
  constructor(mat, o = {}) {
    this.m = new Map();
    this.mat = mat;
    this.o = o;
  }
  at(x, y) {
    const k = Math.floor(x / 2000) + ',' + Math.floor(y / 2000);
    if (!this.m.has(k)) this.m.set(k, new GB());
    return this.m.get(k);
  }
  done() {
    for (const g of this.m.values()) {
      if (!g.p.length) continue;
      const m = new THREE.Mesh(g.geo(), this.mat);
      m.castShadow = this.o.cast !== false;
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      SC.add(inRefl(m));
    }
  }
}
function roadTex(kind) {
  // across the texture: the full width of the road. Along it: 360 units (25 m)
  const S = 1024,
    c = mk(S, S),
    g = c.getContext('2d'),
    r = mulberry(kind === 'fwy' ? 5 : 8);
  g.fillStyle = kind === 'fwy' ? '#56555a' : '#504f53';
  g.fillRect(0, 0, S, S);
  const lanes = kind === 'fwy' ? [0.218, 0.5, 0.782] : [0.5];
  // rubber worn into the wheel tracks, oil down the middle
  for (const l of lanes)
    for (const [o, w, a] of [
      [-0.05, 0.045, 0.2],
      [0.05, 0.045, 0.2],
      [0, 0.03, 0.1],
    ]) {
      const k = kind === 'fwy' ? 1 : 2,
        x = (l + o * k) * S,
        q = g.createLinearGradient(x - w * k * S, 0, x + w * k * S, 0);
      q.addColorStop(0, 'rgba(15,15,17,0)');
      q.addColorStop(0.5, `rgba(15,15,17,${a})`);
      q.addColorStop(1, 'rgba(15,15,17,0)');
      g.fillStyle = q;
      g.fillRect(x - w * k * S, 0, w * k * S * 2, S);
    }
  speckle(g, 0, 0, S, S, 26000, 0.3, 0.22, r, 2.2);
  blotch(g, 0, 0, S, S, 9, 'rgba(20,20,22,.16)', r);
  // sealed cracks and an expansion joint
  g.strokeStyle = 'rgba(16,16,18,.7)';
  g.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    let x = r() * S,
      y = r() * S;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 7; k++) g.lineTo((x += (r() - 0.5) * 70), (y += (r() - 0.3) * 60));
    g.stroke();
  }
  g.fillStyle = 'rgba(14,14,16,.6)';
  g.fillRect(0, 508, S, 7);
  const line = (x, w, col, y0, h) => {
    g.fillStyle = col;
    g.fillRect(x * S - w / 2, y0, w, h);
    g.fillStyle = 'rgba(40,40,42,.35)';
    for (let i = 0; i < h / 7; i++) g.fillRect(x * S - w / 2 + r() * w, y0 + r() * h, 2 + r() * 3, 2 + r() * 4);
  };
  if (kind === 'fwy') {
    line(0.05, 9, '#d9a93a', 0, S); // yellow on the median side
    line(0.95, 9, '#dedcd4', 0, S);
    for (const x of [0.359, 0.641]) {
      line(x, 9, '#dedcd4', 90, 300);
      line(x, 9, '#dedcd4', 602, 300);
      g.fillStyle = '#c8452e'; // cat's eyes
      for (const y of [40, 552]) g.fillRect(x * S - 7, y, 14, 9);
    }
    // rumble strip on the shoulder
    g.fillStyle = 'rgba(20,20,22,.45)';
    for (let y = 0; y < S; y += 32) g.fillRect(0.963 * S, y, 24, 13);
  } else {
    line(0.1, 16, '#d9a93a', 0, S);
    line(0.9, 16, '#dedcd4', 0, S);
  }
  const t = ctex(c, { rep: 1 });
  t.wrapS = THREE.ClampToEdgeWrapping;
  return t;
}
/* signs and billboards share one picture */
const ADS = [];
let ADC = null;
const ADW = 512,
  ADH = 256;
function adUV(key, draw) {
  let i = ADS.indexOf(key);
  if (i < 0) {
    if (!ADC) {
      ADC = mk(2048, 4096);
      ADC.g = ADC.getContext('2d');
    }
    i = ADS.length;
    ADS.push(key);
    const g = ADC.g;
    g.save();
    g.translate((i % 4) * ADW, (i >> 2) * ADH);
    g.beginPath();
    g.rect(0, 0, ADW, ADH);
    g.clip();
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    draw(g);
    g.restore();
  }
  const x = i % 4,
    y = i >> 2;
  return [x / 4 + 0.001, 1 - (y + 1) / 16 + 0.0005, (x + 1) / 4 - 0.001, 1 - y / 16 - 0.0005];
}
function fitText(g, t, x, y, w, size, font = '800', fam = 'Arial,Helvetica,sans-serif') {
  g.font = `${font} ${size}px ${fam}`;
  const m = g.measureText(t).width;
  if (m > w) g.font = `${font} ${(size * w) / m}px ${fam}`;
  g.fillText(t, x, y);
}
const roadSign = (lines, o = {}) =>
  adUV('sign' + lines.join('|') + (o.exit || ''), (g) => {
    g.fillStyle = o.bg || '#0b6a3c';
    g.fillRect(0, 0, ADW, ADH);
    g.strokeStyle = '#f1f3ef';
    g.lineWidth = 7;
    rr(g, 12, 12, ADW - 24, ADH - 24, 22);
    g.stroke();
    g.fillStyle = '#f4f6f2';
    const top = o.exit ? 74 : 20;
    if (o.exit) {
      g.fillStyle = '#f2c230';
      g.fillRect(30, 28, 190, 42);
      g.fillStyle = '#141414';
      fitText(g, o.exit, 125, 50, 170, 34);
      g.fillStyle = '#f4f6f2';
    }
    const n = lines.length,
      h = (ADH - 20 - top) / n;
    lines.forEach((t, i) => fitText(g, t, ADW / 2, top + h * (i + 0.5), ADW - 70, Math.min(68, h * 0.8)));
  });
const ADLIST = [
  ['AMMU-NACHO', 'Guns. Ammo. Extra cheese.', '#1b1b1f', '#ffb52e', '🌮'],
  ['LICENCIADO RAMÍREZ', 'Injured? Guilty? Both? Call me.', '#16324f', '#f4f1e6', '⚖️'],
  ['EL CHURRO MÁS LARGO', 'Now with its own zip code', '#8c1d2f', '#ffe3b0', '🥖'],
  ['DENTISTA DON CHUY', 'You will feel it. We promise.', '#e9f4f4', '#15707a', '🦷'],
  ['ABUELA FOR MAYOR', 'You look thin. Vote.', '#f3d9e0', '#8a1f4a', '👵'],
  ['TEQUILA LA PENÚLTIMA', 'There is always one more', '#0e2a22', '#f2d45c', '🥃'],
  ['LUCHA LIBRE FRIDAY', 'El Trueno vs. His Own Knees', '#3a0d5e', '#ffdc3a', '🤼'],
  ['LOS TACOS CUSTOMS', 'We pimp it. You finance it.', '#10131a', '#39e0d8', '🔧'],
  ['HOT SAUCE: NO REGRETS', 'Regrets sold separately', '#b3210f', '#fff3d2', '🌶️'],
  ['VISTA CITY CONDOS', 'From $2 million. Closet not included.', '#dfe7ee', '#22303d', '🏙️'],
  ['PIÑATA INSURANCE', 'Because Tuesday happens', '#1f7fb4', '#fff7dc', '🪅'],
  ['CHANCLAS LUPITA', 'Comfort. Fear. Respect.', '#f5c33b', '#58220c', '🩴'],
  ['TELEBIGOTE 7½', 'News you can almost trust', '#20242c', '#ff5a8a', '📺'],
  ['BURRO MOTORS', 'Zero emissions. Mostly.', '#3f6b3a', '#fdf4d6', '🫏'],
];
const adBoard = (i) => {
  const [a, b, bg, fg, ic] = ADLIST[i % ADLIST.length];
  return adUV('ad' + (i % ADLIST.length), (g) => {
    const q = g.createLinearGradient(0, 0, ADW, ADH);
    q.addColorStop(0, bg);
    q.addColorStop(1, shade(bg, -0.25));
    g.fillStyle = q;
    g.fillRect(0, 0, ADW, ADH);
    g.globalAlpha = 0.1;
    g.fillStyle = fg;
    for (let k = 0; k < 12; k++) {
      g.beginPath();
      g.moveTo(400, 128);
      g.arc(400, 128, 420, (k / 12) * TAU, ((k + 0.5) / 12) * TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    g.font = '150px "Noto Color Emoji","Segoe UI Emoji","Apple Color Emoji",serif';
    g.fillStyle = fg;
    g.fillText(ic, 410, 130);
    g.textAlign = 'left';
    const w = a.split(' '),
      cut = a.length > 12 && w.length > 1 ? Math.ceil(w.length / 2) : w.length,
      L = [w.slice(0, cut).join(' '), w.slice(cut).join(' ')].filter((t) => t);
    L.forEach((t, k) => fitText(g, t, 26, L.length > 1 ? 62 + k * 66 : 94, 290, 64, '900', 'Hanken,Arial,sans-serif'));
    fitText(g, b, 28, 206, 300, 27, '700');
  });
};
const CITY = {}; // shared builders: see cityParts()
function cityParts() {
  CITY.solid = new Cells(W3.vm);
  CITY.metal = new Cells(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.6, envMapIntensity: 0.9 }),
  );
  CITY.ads = new Cells(null, { cast: false });
}
/* a flat picture facing angle a (0 faces +z), middle at x, y, height h */
function putAd(x, y, h, w, t, a, uv) {
  CITY.ads.at(x, y).with(M4.mul(M4.t(x, h, y), M4.ry(a)), (g) =>
    g.quad([-w / 2, -t / 2, 0], [w / 2, -t / 2, 0], [w / 2, t / 2, 0], [-w / 2, t / 2, 0], uv),
  );
}
function buildHighway3D() {
  cityParts();
  const mats = {};
  for (const k of ['fwy', 'ramp'])
    mats[k] = new Cells(
      new THREE.MeshStandardMaterial({ map: roadTex(k), roughness: 0.9, metalness: 0, envMapIntensity: 0.35 }),
      { cast: false },
    );
  const conc = lin('#a9a59b'),
    dark = lin('#77736b');
  for (const c of HWY) {
    const n = c.n.length,
      nx = [],
      ny = [];
    for (let i = 0; i < n; i++) {
      const a = c.e[Math.max(0, i - 1)],
        b = c.e[Math.min(n - 2, i)],
        x = a.ux + b.ux,
        y = a.uy + b.uy,
        l = Math.hypot(x, y),
        k = 1 / Math.max(0.75, (a.ux * x + a.uy * y) / l); // keep the width through a bend
      nx.push((-y / l) * k);
      ny.push((x / l) * k);
    }
    const wd = c.n.map((_, i) => (c.e[Math.max(0, i - 1)].hw + c.e[Math.min(n - 2, i)].hw) / 2 / c.hw);
    let v = 0;
    const lift = c.main ? 0.55 : 0.3;
    c.e.forEach((e, i) => {
      const A = N[e.a],
        B = N[e.b],
        R = mats[c.t].at(A.x, A.y),
        S = CITY.solid.at(A.x, A.y),
        M = CITY.metal.at(A.x, A.y),
        m = e.rn;
      // slip roads stop at the kerb of the street they meet
      let u0 = 0,
        u1 = 1;
      if (!A.dk) u0 = Math.min(0.8, (c.main ? 40 : 88) / e.len);
      if (!B.dk) u1 = 1 - Math.min(0.8, (c.main ? 40 : 88) / e.len);
      const P2 = (t, s, h = 0) => {
        s *= lerp(wd[i], wd[i + 1], t);
        const X = lerp(A.x, B.x, t) + lerp(nx[i], nx[i + 1], t) * s,
          Y = lerp(A.y, B.y, t) + lerp(ny[i], ny[i + 1], t) * s;
        return [X, lerp(e.za, e.zb, t) + h, Y];
      };
      const hw = c.hw;
      for (let q = 0; q < m; q++) {
        const t0 = lerp(u0, u1, q / m),
          t1 = lerp(u0, u1, (q + 1) / m),
          v0 = (v + t0 * e.len) / 360,
          v1 = (v + t1 * e.len) / 360,
          l0 = P2(t0, -hw, lift),
          l1 = P2(t1, -hw, lift),
          r0 = P2(t0, hw, lift),
          r1 = P2(t1, hw, lift);
        R.quad(l0, r0, r1, l1, [0, v0, 1, v1]);
        // body of the deck
        const mid = P2((t0 + t1) / 2, 0),
          gr = fs(F.h, mid[0], mid[2]),
          high = mid[1] - gr >= WALLED - 6,
          D = high ? 11 : Math.max(2, mid[1] - gr + 6);
        const dn = (p, k) => [p[0], p[1] - k, p[2]];
        if (mid[1] - gr > 3) {
          S.color(high ? conc : dark);
          S.quad(dn(r0, D), dn(r1, D), r1, r0);
          S.quad(dn(l1, D), dn(l0, D), l0, l1);
          if (high) S.color(dark).quad(dn(l0, D), dn(l1, D), dn(r1, D), dn(r0, D));
        }
        for (const s of [0, 1]) {
          const g = s ? 1 : -1;
          if (!e.rail[s][q]) {
            // soft shoulder down to the land
            if (mid[1] - gr < 9) {
              const a = P2(t0, g * hw, lift - 0.1),
                b = P2(t1, g * hw, lift - 0.1),
                a2 = P2(t0, g * (hw + 16), 0),
                b2 = P2(t1, g * (hw + 16), 0);
              a2[1] = Math.min(a[1], fs(F.h, a2[0], a2[2]) - 0.6);
              b2[1] = Math.min(b[1], fs(F.h, b2[0], b2[2]) - 0.6);
              S.color(lin('#8c8474'));
              s ? S.quad(a, a2, b2, b) : S.quad(a2, a, b, b2);
            }
            continue;
          }
          // concrete barrier, sloped on the road side, with a steel rail on top
          const pf = [
            [hw - 5.5, lift],
            [hw - 3.6, 4],
            [hw - 2.6, 11.5],
            [hw, 11.5],
            [hw, -1],
          ];
          S.color(conc);
          for (let k = 0; k < 4; k++) {
            const a = P2(t0, g * pf[k][0], pf[k][1]),
              b = P2(t1, g * pf[k][0], pf[k][1]),
              a2 = P2(t0, g * pf[k + 1][0], pf[k + 1][1]),
              b2 = P2(t1, g * pf[k + 1][0], pf[k + 1][1]);
            s ? S.quad(a, a2, b2, b) : S.quad(a2, a, b, b2);
          }
          if (high || c.main) {
            const a = P2(t0, g * (hw - 1.3), 16),
              b = P2(t1, g * (hw - 1.3), 16);
            M.color(lin('#9aa0a4')).tube([a, b], 0.9, 5, 0);
            M.cyl(a[0], a[1] - 5, a[2], 0.6, 0.6, 5, 5, { open: 1 });
          }
          if (q % 2 === 0) {
            const p = P2(t0, g * (hw - 4.6), 6.5);
            S.color(s ? [0.9, 0.9, 0.85] : [1.1, 0.5, 0.05]).box(p[0], p[1], p[2], 1.2, 1.2, 1.2);
          }
        }
      }
      v += e.len;
    });
  }
  // pillars with a cap under the deck
  for (const p of PILLARS) {
    const g = p.sea ? -60 : fs(F.h, p.x, p.y) - 6,
      S = CITY.solid.at(p.x, p.y),
      top = p.z - 10.5;
    S.color(conc).cyl(p.x, g, p.y, p.r * 1.05, p.r * 0.92, top - 16 - g, 14, { open: 1 });
    S.with(M4.mul(M4.t(p.x, top - 8, p.y), M4.ry(-p.a)), () => {
      const w = p.hw * 0.78,
        r = p.r * 0.95;
      // hammerhead: narrow at the column, wide under the road
      for (const s of [-1, 1]) {
        const q = (a, b, c2, d) => (s > 0 ? S.quad(a, b, c2, d) : S.quad(d, c2, b, a));
        q([-r, -9, 0], [-r, 1, s * w], [-r, 8, s * w], [-r, 8, 0]);
        q([r, 8, 0], [r, 8, s * w], [r, 1, s * w], [r, -9, 0]);
        q([-r, -9, 0], [r, -9, 0], [r, 1, s * w], [-r, 1, s * w]);
        q([-r, 1, s * w], [r, 1, s * w], [r, 8, s * w], [-r, 8, s * w]);
      }
    });
    if (p.sea) S.color(dark).cyl(p.x, -12, p.y, p.r * 1.9, p.r * 1.9, 16, 14);
    else if (h2(p.x | 0, p.y | 0, 3) < 0.45 && fs(F.city, p.x, p.y) > -12) {
      // painted bands, like the murals on the columns of a Mexican overpass
      const col = ['#d9327a', '#25b3bd', '#e0a020', '#6fae3a', '#c8452e'];
      for (let i = 0; i < 4; i++)
        S.color(lin(col[(i + (p.x | 0)) % 5])).cyl(p.x, g + 12 + i * 8, p.y, p.r * 1.07, p.r * 1.07, 7.2, 14, { open: 1 });
    }
  }
  highwayFurniture();
  seaBridge();
  for (const k in mats) mats[k].done();
}
function highwayFurniture() {
  const pole = lin('#8d9498');
  // lamps along the outer edge, one every 30 m or so
  for (const c of HWY) {
    if (!c.main) continue;
    let run = 200;
    for (const e of c.e) {
      for (run += e.len; run > 430; run -= 430) {
        const u = clamp(e.len - (run - 430), 8, e.len - 8),
          a = N[e.a],
          z = lerp(e.za, e.zb, u / e.len),
          o = e.hw - 2,
          x = a.x + e.ux * u - e.uy * o,
          y = a.y + e.uy * u + e.ux * o;
        if (deckJoins(e, x - e.uy * 18, y + e.ux * 18, z) || e.len < 60) continue;
        const hx = x + e.uy * 24,
          hy = y - e.ux * 24,
          M = CITY.metal.at(x, y);
        M.color(pole).cyl(x, z, y, 1.9, 1.1, 66, 8);
        M.tube([[x, z + 64, y], [x + e.uy * 9, z + 68, y - e.ux * 9], [hx, z + 67, hy]], 0.8, 5, 0);
        M.color(lin('#3a3f43')).with(M4.mul(M4.t(hx, z + 66, hy), M4.ry(-Math.atan2(-e.ux, e.uy))), () =>
          M.box(0, 0, 0, 14, 2, 5),
        );
        CITY.solid.at(x, y).color([1.5, 1.3, 0.9]).box(hx, z + 64.8, hy, 8, 0.5, 3.6);
        LAMPS.push({ x, y, gy: z, hx, hy });
      }
    }
  }
  // gantries: text, which carriageway, where
  const gantry = (c, x, y, boards) => {
    const n = chainNode(c, x, y),
      e = c.e[Math.min(c.e.length - 1, c.n.indexOf(n))],
      a = N[e.a],
      z = e.za,
      M = CITY.metal.at(a.x, a.y),
      // the boards face drivers coming along the road
      an = Math.atan2(-e.ux, -e.uy);
    M.color(pole).with(M4.mul(M4.t(a.x, z, a.y), M4.ry(an)), () => {
      const w = e.hw + 6;
      for (const s of [-1, 1]) M.cyl(s * w, -6, 0, 3, 2.4, 118, 10);
      for (const y2 of [86, 108]) M.box(0, y2, 0, w * 2, 2.4, 2.4);
      for (let i = -6; i < 6; i++)
        M.tube(
          [
            [(i * w) / 6, i % 2 ? 86 : 108, 0],
            [((i + 1) * w) / 6, i % 2 ? 108 : 86, 0],
          ],
          0.8,
          4,
          0,
        );
      const k = boards.length;
      boards.forEach((b, i) => {
        const bw = Math.min(84, (w * 1.9) / k),
          X = lerp(-w, w, (i + 0.5) / k);
        M.color(lin('#4c5356')).box(X, 97, 3.2, bw, bw / 2, 1.6);
        M.color(pole);
        const c2 = Math.cos(an),
          s2 = Math.sin(an);
        putAd(a.x + c2 * X + s2 * 4.2, a.y - s2 * X + c2 * 4.2, z + 97, bw - 2, bw / 2 - 1, an, b);
      });
    });
  };
  // the driver's left is the first board
  const AE = HWY[0],
    AW = HWY[1],
    BN = HWY[2],
    BS = HWY[3],
    s = roadSign;
  gantry(AE, 5200, 8915, [s(['San Cristóbal', 'Centro']), s(['Puerto Dorado', 'Beach ↘'], { exit: 'EXIT 1' })]);
  gantry(AE, 7900, 8915, [s(['Vista City ↑', 'Sierra Madre ↑']), s(['Arena District ↘'], { exit: 'EXIT 2' })]);
  gantry(AE, 10350, 8915, [s(['Sierra Madre ↖', 'Jungle ↖']), s(['Vista City', '↑  Bridge'])]);
  gantry(AE, 13700, 9450, [s(['Vista City', 'Bring coins'], { bg: '#1d4f91' }), s(['No U-turn', 'ya ni modo'], { bg: '#8c1f1a' })]);
  gantry(AE, 17250, 8915, [s(['Downtown ↑', 'City Hall ↑']), s(['West Vista ↘'], { exit: 'EXIT 7' })]);
  gantry(AE, 19750, 8915, [s(['Ocean Dr ↑']), s(['Financial District ↘'], { exit: 'EXIT 8' })]);
  gantry(AW, 22350, 8685, [s(['Mainland ↑', 'Jungle ↑']), s(['Financial District ↘'], { exit: 'EXIT 8' })]);
  gantry(AW, 20000, 8685, [s(['Mainland ↑']), s(['West Vista ↘'], { exit: 'EXIT 7' })]);
  gantry(AW, 16900, 8685, [s(['Leaving Vista City', 'Come back richer'], { bg: '#1d4f91' }), s(['San Cristóbal', '4 miles'])]);
  gantry(AW, 12350, 8800, [s(['San Cristóbal ↑', 'Puerto Dorado ↑']), s(['Sierra Madre ↘', 'Jungle ↘'])]);
  gantry(AW, 8150, 8685, [s(['Tierra Roja ↑']), s(['Centro ↘'], { exit: 'EXIT 1' })]);
  gantry(BN, 11215, 8060, [s(['Sierra Madre ↑', 'Border ↑']), s(['La Selva ↘'], { exit: 'EXIT 4' })]);
  gantry(BN, 11215, 5750, [s(['Border ↑', '4 hr wait']), s(['Pyramid ↘', 'Gift shop ↘'], { exit: 'EXIT 5' })]);
  gantry(BS, 10985, 3250, [s(['Vista City ↑', 'Coast ↑']), s(['San Cristóbal ↘'], { exit: 'EXIT 5' })]);
  gantry(BS, 10985, 5700, [s(['Coast ↑']), s(['San Cristóbal ↘'], { exit: 'EXIT 4' })]);
  // billboards beside the road
  let i = 0;
  for (const [x, y, a, h] of [
    [5900, 8395, PI, 150],
    [7300, 9230, 0, 150],
    [8350, 8390, PI, 150],
    [10050, 9240, 0, 150],
    [12700, 9480, 0.3, 90],
    [13950, 9080, PI, 90],
    [14300, 9640, 0, 90],
    [11440, 5700, PI / 2, 150],
    [10820, 6050, -PI / 2, 150],
    [11420, 3900, PI / 2, 130],
    [10800, 3250, -PI / 2, 110],
    [17700, 8380, PI, 150],
    [19750, 9240, 0, 150],
    [20050, 8390, PI, 150],
    [22100, 9240, 0, 150],
  ])
    billboard(x, y, a, h, i++);
}
/* two-sided billboard on a steel post */
function billboard(x, y, a, h, i, w = 190) {
  const g = fs(F.h, x, y),
    M = CITY.metal.at(x, y),
    t = w / 2;
  if (rawWater(x, y) || solidAt(x, y, 14)) return;
  M.color(lin('#5b6064')).cyl(x, g - 6, y, 5.5, 4.2, h - t / 2 + 6, 12);
  addD('post', x, y);
  M.with(M4.mul(M4.t(x, g + h, y), M4.ry(a)), () => {
    M.box(0, 0, 0, w + 6, t + 6, 5);
    M.color(lin('#3c4144')).box(0, -t / 2 - 5, 12, w, 1.2, 9);
    for (let k = -2; k <= 2; k++) M.box(k * w * 0.2, -t / 2 - 3, 17, 5, 2, 4);
  });
  for (const s of [0, PI]) putAd(x + Math.sin(a + s) * 3.2, y + Math.cos(a + s) * 3.2, g + h, w, t, a + s, adBoard(i + (s ? 5 : 0)));
}
/* cable-stayed span over the strait */
function seaBridge() {
  const [E1, W1] = HWY,
    at = (c, x) => {
      for (const e of c.e) {
        const a = N[e.a],
          b = N[e.b];
        if ((a.x - x) * (b.x - x) <= 0) {
          const u = (x - a.x) / (b.x - a.x);
          return [x, lerp(a.y, b.y, u), lerp(e.za, e.zb, u), e];
        }
      }
    };
  const white = lin('#dfe3e4');
  for (const tx of [15650, 16450]) {
    const p = at(E1, tx),
      q = at(W1, tx),
      M = CITY.solid.at(tx, p[1]),
      oy = p[1] + 104, // outside edges
      iy = q[1] - 104,
      z = (p[2] + q[2]) / 2,
      H2 = 430;
    M.color(white);
    for (const [y, s] of [
      [oy, -1],
      [iy, 1],
    ]) {
      // legs lean in and meet above the road
      M.tube(
        [
          [tx, -70, y + s * -10],
          [tx, z + 20, y],
          [tx, z + H2 * 0.62, y + s * 62],
          [tx, z + H2, y + s * 92],
        ],
        (u) => lerp(17, 9, u),
        10,
        0,
      );
      pillarAt(tx, y, 18, z + 200);
      M.color(lin('#8b8f8f')).cyl(tx, -14, y + s * -6, 40, 36, 20, 18).color(white);
    }
    for (const k of [-20, 0.62 * H2, H2]) {
      const in2 = k < 0 ? 0 : k === H2 ? 92 : 62;
      M.box(tx, z + k - (k < 0 ? 4 : 0), (oy + iy) / 2, 20, 14, oy - iy - in2 * 2);
    }
    M.color([4, 0.2, 0.15]).sph(tx, z + H2 + 16, (oy + iy) / 2, 4, 4, 4, 8, 6);
    // cables
    const C = CITY.metal.at(tx, p[1]);
    C.color(lin('#e6e9ea'));
    for (const [c, y, s] of [
      [E1, oy, -1],
      [W1, iy, 1],
    ])
      for (const d of [-1, 1])
        for (let i = 1; i <= 9; i++) {
          const f = at(c, tx + d * i * 42);
          if (f)
            C.tube(
              [
                [f[0], f[2] + 11, f[1] - s * 90],
                [tx, z + H2 * (0.5 + 0.05 * i), y + s * lerp(50, 88, i / 9)],
              ],
              0.9,
              4,
              0,
            );
        }
  }
}
function pillarAt(x, y, r, z) {
  const k = Math.floor(y / BC) * 1000 + Math.floor(x / BC);
  if (!pcells.has(k)) pcells.set(k, []);
  pcells.get(k).push({ x, y, r, z });
}
function cityDone() {
  CITY.ads.mat = new THREE.MeshStandardMaterial({
    map: ctex(ADC),
    roughness: 0.55,
    emissive: new THREE.Color(1, 1, 1),
    emissiveIntensity: 0.1,
  });
  CITY.ads.mat.emissiveMap = CITY.ads.mat.map;
  W3.adm = CITY.ads.mat;
  for (const k of ['solid', 'metal', 'ads']) CITY[k].done();
}
