'use strict';
/* =====================================================================
   13 WORLD 3D: terrain, streets, buildings, landmarks, plants, water, sky
   ===================================================================== */
let R3 = null,
  SC = null,
  CAM3 = null,
  ATL = null;
const W3 = {};
const REDUCE = matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---------- ground painting (roads, markings, soil) ---------- */
function groundPaint(g, X, Y, w, h, fine) {
  const b = [X - CELL, Y - CELL, X + w + CELL, Y + h + CELL];
  g.lineJoin = 'round';
  g.fillStyle = '#8f8a58';
  g.fillRect(X, Y, w, h);
  layer(g, F.red, -0.6, 'rgba(150,95,60,.5)', b);
  layer(g, F.red, 0, '#a4603c', b);
  layer(g, F.jungle, -0.6, 'rgba(90,110,55,.55)', b);
  layer(g, F.jungle, 0, '#4f6a37', b);
  layer(g, F.rock, -0.6, 'rgba(125,115,95,.5)', b);
  layer(g, F.rock, 0, '#81796a', b);
  layer(g, F.snow, -1.2, 'rgba(200,208,214,.45)', b);
  layer(g, F.snow, 0, '#cdd6dd', b);
  layer(g, F.city, 0, '#a89d8c', b);
  layer(g, F.sand, 0, '#d9c094', b);
  layer(g, F.water, -0.55, 'rgba(214,190,145,.75)', b);
  layer(g, F.water, -0.22, '#b89d72', b);
  layer(g, F.water, 0, '#8f8562', b);
  layer(g, F.water, 1, '#4f6b62', b);
  layer(g, F.water, 2.4, '#24505a', b);
  if (fine) {
    for (let y = Math.floor(Y / 46) - 1; y < (Y + h) / 46 + 1; y++)
      for (let x = Math.floor(X / 46) - 1; x < (X + w) / 46 + 1; x++) {
        const r = h2(x, y, 61),
          px = (x + h2(x, y, 62)) * 46,
          py = (y + h2(x, y, 63)) * 46;
        if (fs(F.water, px, py) > -0.3 || fs(F.city, px, py) > 0) continue;
        const R = 14 + r * 46;
        const jg = fs(F.jungle, px, py) > 0,
          rd = fs(F.red, px, py) > 0,
          sn = fs(F.snow, px, py) > 0,
          rk = fs(F.rock, px, py) > 0,
          sd = fs(F.sand, px, py) > 0;
        const c = sn
          ? r < 0.5
            ? '150,170,190'
            : '255,255,255'
          : sd
            ? r < 0.5
              ? '150,115,70'
              : '245,228,190'
            : rd
              ? r < 0.4
                ? '95,45,25'
                : r < 0.75
                  ? '190,120,80'
                  : '120,110,60'
              : jg
                ? r < 0.5
                  ? '40,60,25'
                  : r < 0.8
                    ? '110,130,60'
                    : '95,75,45'
                : rk
                  ? r < 0.5
                    ? '70,64,55'
                    : '165,158,142'
                  : r < 0.5
                    ? '100,95,50'
                    : '170,155,95';
        const q = g.createRadialGradient(px, py, 0, px, py, R);
        q.addColorStop(0, `rgba(${c},.34)`);
        q.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = q;
        g.fillRect(px - R, py - R, R * 2, R * 2);
      }
  }
  const l = E.filter((e) => {
    if (e.dead || e.dk) return false;
    const p = N[e.a],
      q = N[e.b],
      m = 130;
    return (
      Math.max(p.x, q.x) > X - m &&
      Math.min(p.x, q.x) < X + w + m &&
      Math.max(p.y, q.y) > Y - m &&
      Math.min(p.y, q.y) < Y + h + m
    );
  });
  if (X < 4800 && Y + h > 4700 && Y < 9000) {
    const sm = [];
    for (let s = 0; s < TRACK.len; s += 13) {
      const p = trackAt(s);
      if (p.x > X - 60 && p.x < X + w + 60 && p.y > Y - 60 && p.y < Y + h + 60) sm.push(p);
    }
    for (const p of sm) {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a);
      g.fillStyle = 'rgba(105,96,88,.85)';
      g.fillRect(-9, -24, 18, 48);
      g.restore();
    }
  }
  const sideL = l.filter((e) => e.side);
  strokeEdges(g, sideL, (e) => (e.hw + e.side) * 2 + 4, '#7d7466');
  strokeEdges(g, sideL, (e) => (e.hw + e.side) * 2, '#b3aa9b');
  strokeEdges(g, sideL, (e) => e.hw * 2 + 7, '#8a857c');
  strokeEdges(
    g,
    l.filter((e) => e.t === 'dirt'),
    (e) => e.hw * 2 + 26,
    'rgba(130,95,60,.35)',
  );
  strokeEdges(
    g,
    l.filter((e) => e.t === 'hwy'),
    (e) => e.hw * 2 + 30,
    'rgba(120,105,85,.45)',
  );
  strokeEdges(
    g,
    l.filter((e) => e.t === 'hwy'),
    (e) => e.hw * 2 + 10,
    'rgba(90,82,72,.6)',
  );
  const RC = { dirt: '#9a7650', cob: '#8d8278', street: '#4b4a4b', ave: '#464547', hwy: '#4a494b' };
  for (const t in RC) {
    strokeEdges(
      g,
      l.filter((e) => e.t === t),
      (e) => e.hw * 2,
      RC[t],
    );
    if (t === 'dirt')
      strokeEdges(
        g,
        l.filter((e) => e.t === 'dirt'),
        (e) => 26,
        'rgba(120,88,55,.5)',
      );
  }
  for (const o of [-0.42, 0.42])
    for (const e of l)
      if (e.t !== 'dirt' && e.t !== 'cob' && e.t !== 'pier') {
        const a = N[e.a],
          c = N[e.b],
          ux = (c.x - a.x) / e.len,
          uy = (c.y - a.y) / e.len;
        for (const k of [-0.18, 0.18]) {
          const f = (o + k) * e.hw;
          g.strokeStyle = 'rgba(18,17,18,.17)';
          g.lineWidth = 11;
          g.beginPath();
          g.moveTo(a.x - uy * f, a.y + ux * f);
          g.lineTo(c.x - uy * f, c.y + ux * f);
          g.stroke();
        }
      }
  if (fine) {
    for (const e of l) {
      if (e.t === 'pier') continue;
      const a = N[e.a],
        c = N[e.b],
        ux = (c.x - a.x) / e.len,
        uy = (c.y - a.y) / e.len;
      if (e.t === 'cob') {
        const n = Math.floor((e.len * e.hw) / 80);
        for (let i = 0; i < n; i++) {
          const t = h2(i, e.id, 1) * e.len,
            o = (h2(i, e.id, 2) - 0.5) * 2 * (e.hw - 4),
            v = h2(i, e.id, 3);
          g.fillStyle = v < 0.5 ? `rgba(60,52,45,${0.2 + v * 0.4})` : `rgba(215,205,188,${(v - 0.3) * 0.45})`;
          ell(g, a.x + ux * t - uy * o, a.y + uy * t + ux * o, 4.4, 3.3);
          g.fill();
        }
      } else
        for (let i = 0; i < e.len / 20; i++) {
          const t = h2(i, e.id, 4) * e.len,
            o = (h2(i, e.id, 5) - 0.5) * 2 * (e.hw - 12),
            v = h2(i, e.id, 6),
            x = a.x + ux * t - uy * o,
            y = a.y + uy * t + ux * o;
          if (e.t === 'dirt' && v < 0.5) continue;
          if (v < 0.12) {
            g.fillStyle = 'rgba(28,27,28,.4)';
            g.save();
            g.translate(x, y);
            g.rotate(Math.atan2(uy, ux));
            g.fillRect(-10 - v * 90, -7, 20 + v * 180, 14);
            g.restore();
          } else if (v < 0.5) {
            g.strokeStyle = 'rgba(20,19,20,.38)';
            g.lineWidth = 0.55;
            g.beginPath();
            let X2 = x,
              Y2 = y;
            g.moveTo(X2, Y2);
            for (let k = 0; k < 5; k++) {
              X2 += (h2(i, k, e.id) - 0.5) * 22;
              Y2 += (h2(k, i, e.id) - 0.5) * 22;
              g.lineTo(X2, Y2);
            }
            g.stroke();
          } else {
            const R = 8 + v * 20,
              q = g.createRadialGradient(x, y, 0, x, y, R);
            const d = v < 0.8;
            q.addColorStop(0, d ? 'rgba(20,19,20,.22)' : 'rgba(180,175,165,.14)');
            q.addColorStop(1, 'rgba(20,19,20,0)');
            g.fillStyle = q;
            g.fillRect(x - R, y - R, R * 2, R * 2);
          }
        }
    }
  }
  strokeEdges(
    g,
    l.filter((e) => e.t === 'street'),
    (e) => 2,
    'rgba(226,190,90,.72)',
    [30, 34],
  );
  for (const e of l)
    if (e.t === 'ave' || e.t === 'hwy') {
      const a = N[e.a],
        c = N[e.b],
        ux = (c.x - a.x) / e.len,
        uy = (c.y - a.y) / e.len;
      for (const o of [-2.6, 2.6]) {
        g.strokeStyle = 'rgba(226,180,60,.85)';
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(a.x - uy * o, a.y + ux * o);
        g.lineTo(c.x - uy * o, c.y + ux * o);
        g.stroke();
      }
      g.strokeStyle = 'rgba(232,230,222,.7)';
      g.lineWidth = 1.8;
      for (const o of [-e.hw + 7, e.hw - 7]) {
        g.beginPath();
        g.moveTo(a.x - uy * o, a.y + ux * o);
        g.lineTo(c.x - uy * o, c.y + ux * o);
        g.stroke();
      }
    }
  const nn = new Set();
  for (const e of sideL) {
    nn.add(e.a);
    nn.add(e.b);
  }
  for (const id of nn) {
    const n = N[id];
    if (n.e.length < 3) continue;
    let hw = 0;
    for (const q of n.e) hw = Math.max(hw, E[q].hw);
    const cob = n.e.some((q) => E[q].t === 'cob') && !n.e.some((q) => E[q].t === 'ave');
    g.fillStyle = cob ? RC.cob : RC.street;
    g.fillRect(n.x - hw, n.y - hw, hw * 2, hw * 2);
    if (cob) continue;
    for (const q of n.e) {
      const e = E[q],
        o = N[e.a === id ? e.b : e.a],
        ux = (o.x - n.x) / e.len,
        uy = (o.y - n.y) / e.len,
        s = hw + 10,
        an = Math.atan2(uy, ux);
      for (let k = -e.hw + 12; k < e.hw - 6; k += 13) {
        g.save();
        g.translate(n.x + ux * s - uy * k, n.y + uy * s + ux * k);
        g.rotate(an);
        g.fillStyle = `rgba(232,229,218,${0.55 + h2(k | 0, id) * 0.3})`;
        g.fillRect(0, -3, 26, 6.4);
        g.restore();
      }
      g.save();
      g.translate(n.x + ux * (s + 34), n.y + uy * (s + 34));
      g.rotate(an);
      g.fillStyle = 'rgba(232,229,218,.75)';
      g.fillRect(0, -e.hw + 6, 5, e.hw - 8);
      g.restore();
    }
  }
  if (Y + h > 10650 && Y < 10760) {
    g.fillStyle = '#c9a27a';
    for (let x = Math.max(2620, Math.floor(X / 9) * 9); x < Math.min(11900, X + w); x += 9) {
      if (rawWater(x, 10716)) continue;
      g.fillStyle = ((x / 9) | 0) % 2 ? '#c39c74' : '#b58e68';
      g.fillRect(x, 10717, 8.4, 27);
    }
  }
  const as = PLACES.airstrip;
  if (Math.abs(as.x + 120 - X - w / 2) < w / 2 + 500 && Math.abs(as.y + 124 - Y - h / 2) < h / 2 + 100) {
    g.fillStyle = '#56534f';
    g.fillRect(as.x - 330, as.y + 76, 900, 96);
    g.fillStyle = 'rgba(235,232,222,.85)';
    for (let x = -300; x < 540; x += 70) g.fillRect(as.x + x, as.y + 121, 36, 5);
    for (let i = 0; i < 6; i++) g.fillRect(as.x - 318, as.y + 84 + i * 14, 46, 7);
  }
  for (const r of RAMPS) {
  }
}
function detailTex() {
  const S = 512,
    c = mk(S, S),
    g = c.getContext('2d'),
    im = g.createImageData(S, S),
    d = im.data;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const w = (f, s) => {
        const k = S / f,
          a = x / k,
          b = y / k,
          xi = a | 0,
          yi = b | 0;
        let u = a - xi,
          v = b - yi;
        u = u * u * (3 - 2 * u);
        v = v * v * (3 - 2 * v);
        const H = (p, q) => h2(p % f, q % f, s);
        return lerp(lerp(H(xi, yi), H(xi + 1, yi), u), lerp(H(xi, yi + 1), H(xi + 1, yi + 1), u), v);
      };
      const i = (y * S + x) * 4,
        a = w(8, 1) * 0.35 + w(32, 2) * 0.3 + w(128, 3) * 0.35,
        b = w(256, 4) * 0.5 + h2(x, y, 5) * 0.5;
      d[i] = a * 255;
      d[i + 1] = b * 255;
      d[i + 2] = (w(16, 6) * 0.5 + w(64, 7) * 0.5) * 255;
      d[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const t = ctex(c, { linear: 1, rep: 1 });
  return t;
}
function groundMat(map) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.93, metalness: 0, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uDet = { value: W3.det };
    s.uniforms.uSc = { value: CHUNK };
    s.fragmentShader =
      'uniform sampler2D uDet;uniform float uSc;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n{vec3 d1=texture2D(uDet,vUv*uSc/70.).rgb,d2=texture2D(uDet,vUv*uSc/13.).rgb,d3=texture2D(uDet,vUv*uSc/420.).rgb;diffuseColor.rgb*=(.74+.52*d1.r)*(.70+.60*d2.g)*(.84+.32*d3.b);}',
      );
  };
  m.customProgramCacheKey = () => 'ground';
  return m;
}
/* terrain tile geometry over a rectangle */
function terrGeo(x0, y0, w, h, step) {
  const nx = Math.round(w / step),
    ny = Math.round(h / step),
    p = new Float32Array((nx + 1) * (ny + 1) * 3),
    n = new Float32Array(p.length),
    u = new Float32Array((nx + 1) * (ny + 1) * 2),
    ix = [];
  let k = 0;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++, k++) {
      const x = x0 + i * step,
        y = y0 + j * step;
      p[k * 3] = x;
      p[k * 3 + 1] = fs(F.h, x, y);
      p[k * 3 + 2] = y;
      const e = CELL * 0.6,
        a = fs(F.h, x - e, y) - fs(F.h, x + e, y),
        b = fs(F.h, x, y - e) - fs(F.h, x, y + e),
        l = Math.hypot(a, 2 * e, b);
      n[k * 3] = a / l;
      n[k * 3 + 1] = (2 * e) / l;
      n[k * 3 + 2] = b / l;
      u[k * 2] = i / nx;
      u[k * 2 + 1] = 1 - j / ny;
      if (i < nx && j < ny) {
        const q = k + nx + 1;
        ix.push(k, q, k + 1, k + 1, q, q + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1));
  g.computeBoundingSphere();
  return g;
}
const NEAR = new Map();
function buildTerrain() {
  const S = 3072,
    c = mk(S, Math.round((S * H) / W)),
    g = c.getContext('2d');
  g.scale(S / W, S / W);
  groundPaint(g, 0, 0, W, H, false);
  const t = ctex(c);
  W3.farT = t;
  const fm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, envMapIntensity: 0.35 });
  W3.far = [];
  const nx = Math.ceil(W / CHUNK),
    ny = H / CHUNK;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = i * CHUNK,
        y = j * CHUNK,
        w = Math.min(CHUNK, W - x),
        geo = terrGeo(x, y, w, CHUNK, 80),
        u = geo.attributes.uv.array;
      for (let k = 0; k < u.length; k += 2) {
        u[k] = (x + u[k] * w) / W;
        u[k + 1] = 1 - (y + (1 - u[k + 1]) * CHUNK) / H;
      }
      const m = new THREE.Mesh(geo, fm);
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      SC.add(m);
      W3.far[j * 20 + i] = m;
    }
  // far mountains beyond the northern border, plus sea floor skirt
  const b = new GB();
  const rows = [];
  for (let j = 0; j <= 7; j++) {
    const row = [];
    for (let i = 0; i <= 80; i++) {
      const x = lerp(-5000, W + 5000, i / 80),
        z = -j * 420 + 30,
        h =
          j === 0
            ? x > 0 && x < W
              ? fs(F.h, x, 2)
              : 40
            : Math.max(0, 420 + j * 260 + (fbm(x / 1500, j * 1.7, 99) - 0.45) * 1700) * (j === 7 ? 0.7 : 1);
      row.push([x, h, z]);
    }
    rows.push(row);
  }
  b.grid(rows, {
    flip: 1,
    cf: (j, i, p) => {
      const s = smooth(300, 800, p[1] + (h2(i, j, 4) - 0.5) * 300);
      return [lerp(0.17, 0.78, s), lerp(0.16, 0.82, s), lerp(0.13, 0.88, s)];
    },
  });
  const wr = [];
  for (let j = 0; j <= 4; j++) {
    const row = [];
    for (let i = 0; i <= 50; i++) {
      const z = lerp(-200, 11300, i / 50);
      row.push([
        -j * 520 + 20,
        j
          ? Math.max(0, 120 + j * 70 + (fbm(z / 900, j * 2.3, 44) - 0.4) * 520) * smooth(11300, 9000, z)
          : Math.max(-4, fs(F.h, 2, clamp(z, 1, H - 1))),
        z,
      ]);
    }
    wr.push(row);
  }
  b.color(lin('#7d4c31')).grid(wr);
  const mm = new THREE.Mesh(
    b.geo(),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.3, side: THREE.DoubleSide }),
  );
  SC.add(mm);
}
function nearUpdate() {
  const r = Q().near || 1,
    cx = Math.floor(CAM.x / CHUNK),
    cy = Math.floor(CAM.y / CHUNK),
    want = [];
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const x = cx + i,
        y = cy + j;
      if (x < 0 || y < 0 || x * CHUNK >= W || y * CHUNK >= H) continue;
      want.push([Math.abs(i) + Math.abs(j), x, y]);
    }
  want.sort((a, b) => a[0] - b[0]);
  const keep = new Set(want.map((w) => w[2] * 20 + w[1]));
  for (const [k, m] of NEAR)
    if (!keep.has(k) && NEAR.size > want.length) {
      SC.remove(m);
      m.geometry.dispose();
      m.material.map.dispose();
      m.material.dispose();
      NEAR.delete(k);
      W3.far[k].visible = true;
      break;
    }
  for (const [, x, y] of want) {
    const k = y * 20 + x;
    if (NEAR.has(k)) continue;
    const S = Q().gtex || 2048,
      c = mk(S, S),
      g = c.getContext('2d');
    g.scale(S / CHUNK, S / CHUNK);
    g.translate(-x * CHUNK, -y * CHUNK);
    groundPaint(g, x * CHUNK, y * CHUNK, CHUNK, CHUNK, true);
    const w = Math.min(CHUNK, W - x * CHUNK),
      geo = terrGeo(x * CHUNK, y * CHUNK, w, CHUNK, CELL);
    if (w < CHUNK) {
      const u = geo.attributes.uv.array;
      for (let q = 0; q < u.length; q += 2) u[q] *= w / CHUNK;
    }
    const m = new THREE.Mesh(geo, groundMat(ctex(c)));
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    SC.add(m);
    NEAR.set(k, m);
    W3.far[k].visible = false;
    return true;
  }
  return false;
}
/* ---------- streets furniture geometry: slabs, decks, rails, ramps ---------- */
function buildStreets() {
  const S = new GB(),
    D2 = new GB(),
    K = new GB();
  const tile = 64;
  for (const b of BLOCKS) {
    if (b.wet) continue;
    const nx = Math.ceil((b.x1 - b.x0) / 40),
      ny = Math.ceil((b.y1 - b.y0) / 40),
      rows = [];
    for (let j = 0; j <= ny; j++) {
      const row = [];
      for (let i = 0; i <= nx; i++) {
        const x = lerp(b.x0, b.x1, i / nx),
          y = lerp(b.y0, b.y1, j / ny);
        row.push([x, fs(F.h, x, y) + 2.2, y, x / tile, y / tile]);
      }
      rows.push(row);
    }
    S.color(lin('#cfc8bb')).grid(rows, { flip: 1 });
    K.color(lin('#9a948a'));
    for (const [ax, ay, bx, by, n, sx, sy] of [
      [b.x0, b.y1, b.x1, b.y1, nx, 0, 1],
      [b.x1, b.y0, b.x0, b.y0, nx, 0, -1],
      [b.x1, b.y1, b.x1, b.y0, ny, 1, 0],
      [b.x0, b.y0, b.x0, b.y1, ny, -1, 0],
    ])
      for (let i = 0; i < n; i++) {
        const x0 = lerp(ax, bx, i / n),
          y0 = lerp(ay, by, i / n),
          x1 = lerp(ax, bx, (i + 1) / n),
          y1 = lerp(ay, by, (i + 1) / n),
          h0 = fs(F.h, x0, y0),
          h1 = fs(F.h, x1, y1);
        K.quad([x0, h0 - 3, y0], [x1, h1 - 3, y1], [x1, h1 + 2.2, y1], [x0, h0 + 2.2, y0]);
      }
  }
  const pc = mk(256, 256),
    pg = pc.getContext('2d'),
    r = mulberry(3);
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      pg.fillStyle = shade('#c2bcb0', (r() - 0.5) * 0.12);
      pg.fillRect(x * 64, y * 64, 64, 64);
      pg.strokeStyle = 'rgba(60,55,48,.55)';
      pg.lineWidth = 2;
      pg.strokeRect(x * 64, y * 64, 64, 64);
    }
  speckle(pg, 0, 0, 256, 256, 6000, 0.16, 0.12, r);
  blotch(pg, 0, 0, 256, 256, 10, 'rgba(50,42,34,.14)', r);
  const sm = new THREE.Mesh(
    S.geo(),
    new THREE.MeshStandardMaterial({
      map: ctex(pc, { rep: 1 }),
      vertexColors: true,
      roughness: 0.9,
      envMapIntensity: 0.4,
    }),
  );
  sm.receiveShadow = true;
  SC.add(sm);
  // plaza paving + villa pool
  const P2 = new GB();
  for (const p of PLZ) {
    const h = fs(F.h, p.x + p.w / 2, p.y + p.d / 2) + 2.5,
      t = tuv('plaza'),
      n = Math.round(p.w / 90),
      m = Math.round(p.d / 90);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const x0 = p.x + (i * p.w) / n,
          x1 = p.x + ((i + 1) * p.w) / n,
          z0 = p.y + (j * p.d) / m,
          z1 = p.y + ((j + 1) * p.d) / m;
        P2.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], t);
      }
  }
  W3.pl = P2;
  // bridges and piers
  const asph = lin('#48474a'),
    wood = lin('#8a6844');
  for (const e of E) {
    if (e.dead || e.dk) continue;
    const a = N[e.a],
      c = N[e.b],
      n = Math.ceil(e.len / 30),
      ux = (c.x - a.x) / e.len,
      uy = (c.y - a.y) / e.len,
      pier = e.t === 'pier',
      hw = e.hw + (pier ? 0 : e.side || 4);
    for (let i = 0; i < n; i++) {
      const t0 = i / n,
        t1 = (i + 1) / n,
        mx = lerp(a.x, c.x, (t0 + t1) / 2),
        my = lerp(a.y, c.y, (t0 + t1) / 2);
      const wet = Math.max(
        fs(F.water, mx, my),
        fs(F.water, mx - uy * hw, my + ux * hw),
        fs(F.water, mx + uy * hw, my - ux * hw),
      );
      if (wet < (pier ? -0.5 : -0.9)) continue;
      const pt = (t, o) => {
        const x = lerp(a.x, c.x, t),
          y = lerp(a.y, c.y, t),
          h = pier ? 7 : fs(F.lift, x, y);
        return [x - uy * o, h + 0.35, y + ux * o];
      };
      const A = pt(t0, hw),
        B = pt(t1, hw),
        C = pt(t1, -hw),
        D = pt(t0, -hw);
      const dn = (q) => [q[0], q[1] - (pier ? 2.5 : 7), q[2]];
      D2.color(pier ? shadeL(wood, 0.3) : e.t === 'cob' ? lin('#8d8278') : e.t === 'dirt' ? lin('#8a6d4c') : asph).quad(
        A,
        B,
        C,
        D,
      );
      if (pier)
        for (let u = t0, k = 0, st = 11 / e.len; u < t1 - st * 0.5; u += st, k++) {
          const v = Math.min(t1, u + st * 0.86),
            P0 = pt(u, hw - 1),
            P1 = pt(v, hw - 1),
            P2 = pt(v, 1 - hw),
            P3 = pt(u, 1 - hw);
          for (const q of [P0, P1, P2, P3]) q[1] += 0.5;
          D2.color(shadeL(wood, 0.6 + h2(i * 31 + k, e.id, 5) * 0.65)).quad(P0, P1, P2, P3);
        }
      D2.color(pier ? wood : lin('#aaa59b')).quad(dn(A), dn(B), B, A);
      D2.quad(dn(C), dn(D), D, C);
      D2.color(lin('#6a665f')).quad(dn(D), dn(C), dn(B), dn(A));
      if (!pier) {
        if (i % 2 === 0) {
          for (const s of [-1, 1]) {
            const q = pt((t0 + t1) / 2, s * (hw - 3));
            D2.color(lin('#c9c4b8')).box(q[0], q[1] + 7, q[2], 4, 14, 4);
          }
        }
        for (const s of [-1, 1]) {
          const p = pt(t0, s * (hw - 3)),
            q = pt(t1, s * (hw - 3));
          for (const y of [8, 14])
            D2.color(lin('#8f9396')).tube(
              [
                [p[0], p[1] + y, p[2]],
                [q[0], q[1] + y, q[2]],
              ],
              0.9,
              5,
              0,
            );
        }
        if (e.t !== 'cob' && e.t !== 'dirt') {
          D2.color(lin('#d9b24a'));
          const p = pt(t0, 1),
            q = pt(t1, 1),
            q2 = pt(t1, -1),
            p2 = pt(t0, -1);
          for (const v of [p, q, p2, q2]) v[1] += 0.15;
          D2.quad(p, q, q2, p2);
        }
        if (i % 4 === 1)
          D2.color(lin('#9a958b')).box(
            mx,
            (-50 + pt((t0 + t1) / 2, 0)[1]) / 2 - 4,
            my,
            Math.abs(uy) * hw * 1.4 + 12,
            50 + pt(t0, 0)[1],
            Math.abs(ux) * hw * 1.4 + 12,
          );
      } else if (i % 2 === 0)
        for (const s of [-1, 1]) {
          const q = pt(t0, s * (hw - 3));
          D2.color(lin('#5d4630')).cyl(q[0], -40, q[2], 2.6, 2.6, 58, 8);
          if (i % 4 === 0) D2.color(lin('#e6e0cf')).cyl(q[0], 16, q[2], 2.8, 2.8, 3, 8);
        }
    }
  }
  // rails
  const sp = 8;
  for (let s = 0; s < TRACK.len; s += sp) {
    const p = trackAt(s),
      q = trackAt(s + sp),
      h = fs(F.h, p.x, p.y) + 0.6,
      h1 = fs(F.h, q.x, q.y) + 0.6;
    K.color(lin('#4a3626')).with(M4.mul(M4.t(p.x, h, p.y), M4.ry(-p.a)), () => K.box(0, 0.6, 0, 3.4, 1.6, 36));
    K.color(lin('#8c8f92'));
    for (const o of [-13.7, 13.7]) {
      const f = (u, k) => [u.x - Math.sin(u.a) * o, k, u.y + Math.cos(u.a) * o];
      const A = f(p, h + 2.6),
        B = f(q, h1 + 2.6);
      const w = 1;
      K.quad(
        [A[0] - Math.sin(p.a) * w, A[1], A[2] + Math.cos(p.a) * w],
        [B[0] - Math.sin(q.a) * w, B[1], B[2] + Math.cos(q.a) * w],
        [B[0] + Math.sin(q.a) * w, B[1], B[2] - Math.cos(q.a) * w],
        [A[0] + Math.sin(p.a) * w, A[1], A[2] - Math.cos(p.a) * w],
      );
    }
  }
  // ramps
  for (const r2 of RAMPS) {
    const h = fs(F.h, r2.x, r2.y),
      L = r2.l / 2,
      w = r2.w / 2;
    K.with(M4.mul(M4.t(r2.x, h, r2.y), M4.ry(-r2.a)), () => {
      // plank deck on a timber frame
      const at = (x) => ((x + L) / (2 * L)) * r2.h + 0.2,
        n = 16;
      for (let i = 0; i < n; i++) {
        const x0 = -L + (i / n) * 2 * L,
          x1 = -L + ((i + 1) / n) * 2 * L - 0.5;
        K.color(shadeL(lin('#8d6b47'), 0.75 + 0.45 * h2(i, r2.x | 0)));
        K.quad([x0, at(x0), w], [x1, at(x1), w], [x1, at(x1), -w], [x0, at(x0), -w]);
        K.quad([x1, at(x1) - 1.6, -w], [x0, at(x0) - 1.6, -w], [x0, at(x0), -w], [x1, at(x1), -w]);
        K.quad([x0, at(x0) - 1.6, w], [x1, at(x1) - 1.6, w], [x1, at(x1), w], [x0, at(x0), w]);
      }
      K.color(lin('#54402c'));
      K.quad([-L, -1.4, -w], [L, r2.h - 1.6, -w], [L, r2.h - 1.6, w], [-L, -1.4, w]); // underside
      for (const u of [-0.1, 0.45, 0.94])
        for (const z of [-w + 3, 0, w - 3]) K.box(u * L, (at(u * L) - 8) / 2, z, 2.6, at(u * L) + 6, 2.6);
      for (const u of [0.45, 0.94]) K.box(u * L, at(u * L) * 0.5, 0, 1.6, 2.6, w * 2 - 4);
    });
  }
  const vm = (W3.vm = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0,
    envMapIntensity: 0.5,
  }));
  for (const g of [D2, K]) {
    const m = new THREE.Mesh(g.geo(), vm);
    m.castShadow = true;
    m.receiveShadow = true;
    SC.add(m);
  }
}
const shadeL = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
