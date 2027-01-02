'use strict';
/* ---------- plants and street props (instanced around the camera) ---------- */
const PLANT = {};
function plantGeo() {
  const leafM = (o) => {
    const m = new THREE.MeshStandardMaterial(
      Object.assign({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, envMapIntensity: 0.45 }, o),
    );
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = W3.uT;
      s.vertexShader =
        'uniform float uT;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{float k=max(0.,position.y-8.)*.012;float ph=instanceMatrix[3][0]*.013+instanceMatrix[3][2]*.017;transformed.x+=(sin(uT*1.3+ph)+.4*sin(uT*3.1+ph*2.+position.z*.1))*k*k*3.;transformed.z+=cos(uT*1.1+ph)*k*k*2.;}\n#endif',
        );
    };
    m.customProgramCacheKey = () => 'leaf';
    return m;
  };
  W3.leaf = leafM({});
  W3.solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.45 });
  const G = (k, f, mat = 'solid', lod) => {
    for (const far of lod ? [0, 1] : [-1]) {
      const b = new GB();
      LOD = far === 1;
      f(b, mulberry(k.length * 7 + 3));
      PLANT[k] = PLANT[k] || [];
      PLANT[k].push({ g: b.geo(), m: mat, far });
    }
    LOD = false;
  };
  let LOD = false;
  // palm: curved ringed trunk + pinnate fronds with real leaflets
  G(
    'palm',
    (b, r) => {
      const tp = [];
      for (let i = 0; i <= 9; i++) {
        const u = i / 9;
        tp.push([Math.pow(u, 1.8) * 13, u * 106, Math.sin(u * 2) * 2]);
      }
      b.tube(
        tp,
        (t) => 4.6 * (1 - t * 0.42) + (t < 0.08 ? 2.4 * (1 - t / 0.08) : 0) + Math.abs(Math.sin(t * 46)) * 0.35,
        10,
        0,
      );
      for (let i = 0; i < b.c.length; i += 3) {
        const k = 0.7 + 0.5 * h2(i, 2);
        b.c[i] = 0.26 * k;
        b.c[i + 1] = 0.185 * k;
        b.c[i + 2] = 0.115 * k;
      }
      const top = tp[9];
      b.color(lin('#5a3a1f'));
      for (let i = 0; i < 5; i++)
        b.sph(top[0] + Math.cos(i * 1.3) * 4, top[1] - 3, top[2] + Math.sin(i * 1.3) * 4, 3.2, 3.6, 3.2, 8, 6);
      for (let f = 0; f < 17; f++) {
        const a = f * 2.4 + r() * 0.3,
          el = lerp(0.95, -0.42, f / 17),
          L = 58 + r() * 12,
          pts = [];
        for (let i = 0; i <= 8; i++) {
          const u = i / 8,
            d = L * u;
          pts.push([
            top[0] + Math.cos(a) * d * Math.cos(el * (1 - u * 0.6)),
            top[1] + 2 + Math.sin(el) * d * 0.8 - u * u * L * 0.52,
            top[2] + Math.sin(a) * d * Math.cos(el * (1 - u * 0.6)),
          ]);
        }
        const gr = shadeL(lin(pick2(r, ['#4f7a2e', '#5b8636', '#456d2a'])), f > 13 ? 0.7 : 1),
          br = f > 14 ? lin('#8a7a40') : gr;
        b.color(lin('#7a8a42')).tube(pts, (t) => 0.75 * (1 - t * 0.8), 4, 0);
        const sx = -Math.sin(a),
          sz = Math.cos(a);
        const nl = LOD ? 11 : 27;
        for (let i = 1; i < nl; i++) {
          const u = i / nl,
            k = u * 8,
            j = Math.min(7, k | 0),
            v = k - j,
            p = [0, 1, 2].map((q) => lerp(pts[j][q], pts[j + 1][q], v)),
            ll = (1 - Math.pow(Math.abs(u * 2 - 0.85), 2.2) * 0.62) * 21;
          for (const s of [-1, 1]) {
            const tip = [
                p[0] + sx * s * ll + Math.cos(a) * ll * 0.42,
                p[1] - ll * 0.42,
                p[2] + sz * s * ll + Math.sin(a) * ll * 0.42,
              ],
              w = LOD ? 2.6 : 1.25,
              ux = Math.cos(a) * w,
              uz = Math.sin(a) * w;
            const c = shadeL(br, 0.75 + r() * 0.5);
            const n = [sx * s * 0.35, 0.93, sz * s * 0.35];
            const v0 = b.v(p[0] - ux, p[1], p[2] - uz, ...n, 0, 0, shadeL(c, 0.7)),
              v1 = b.v(p[0] + ux, p[1], p[2] + uz, ...n, 0, 0, shadeL(c, 0.7)),
              v2 = b.v(
                (p[0] + tip[0]) / 2 + ux * 1.1,
                (p[1] + tip[1]) / 2 + 1.4,
                (p[2] + tip[2]) / 2 + uz * 1.1,
                ...n,
                0,
                0,
                c,
              ),
              v3 = b.v(
                (p[0] + tip[0]) / 2 - ux * 0.6,
                (p[1] + tip[1]) / 2 + 1.4,
                (p[2] + tip[2]) / 2 - uz * 0.6,
                ...n,
                0,
                0,
                c,
              ),
              v4 = b.v(...tip, ...n, 0, 0, shadeL(c, 1.2));
            b.i.push(v0, v1, v2, v0, v2, v3, v3, v2, v4);
          }
        }
      }
    },
    'leaf',
    1,
  );
  // broadleaf: branching trunk + leaf cards as real shapes
  const tree = (k, o) =>
    G(
      k,
      (b, r) => {
        const th = o.th,
          cs = [];
        b.color(lin(o.bark || '#5a4632'));
        const br = (p, d, L, rad, lv) => {
          const q = [p[0] + d[0] * L, p[1] + d[1] * L, p[2] + d[2] * L],
            m = [
              (p[0] + q[0]) / 2 + (r() - 0.5) * L * 0.16,
              (p[1] + q[1]) / 2,
              (p[2] + q[2]) / 2 + (r() - 0.5) * L * 0.16,
            ];
          b.tube([p, m, q], (t) => rad * (1 - t * 0.42), lv ? 5 : 8, 0);
          if (lv >= 2) {
            cs.push(q);
            return;
          }
          const n = lv ? 3 : o.br || 4;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU + r(),
              s = o.sp || 0.75;
            const nd = [d[0] * 0.5 + Math.cos(a) * s, 0.62 + r() * 0.35, d[2] * 0.5 + Math.sin(a) * s],
              l = Math.hypot(...nd);
            br(
              q,
              nd.map((v) => v / l),
              L * (o.lk || 0.72),
              rad * 0.58,
              lv + 1,
            );
          }
          cs.push(q);
        };
        br([0, 0, 0], [0, 1, 0], th, o.r || 5, 0);
        const cy = cs.reduce((a, c) => a + c[1], 0) / cs.length;
        for (const c of cs) {
          const R = o.R * (0.8 + r() * 0.5);
          for (let i = 0; i < (o.n || 34) * (LOD ? 0.5 : 2.3); i++) {
            const u = r() * 2 - 1,
              a = r() * TAU,
              q = Math.cbrt(r()) * R,
              s = Math.sqrt(1 - u * u),
              p = [c[0] + Math.cos(a) * s * q, c[1] + u * q * 0.72, c[2] + Math.sin(a) * s * q];
            const nx = p[0] * 0.7,
              ny = (p[1] - cy) * 1.1 + 14,
              nz = p[2] * 0.7,
              l = Math.hypot(nx, ny, nz) || 1,
              n = [nx / l, ny / l, nz / l];
            const sz = o.lf * (LOD ? 1.05 : 0.52) * (0.7 + r() * 0.7),
              e = r() * TAU,
              t1 = [Math.cos(e) * sz, (r() - 0.5) * sz * 1.1, Math.sin(e) * sz],
              t2 = [-Math.sin(e) * sz * 0.55, (r() - 0.3) * sz * 0.6, Math.cos(e) * sz * 0.55];
            const col = shadeL(lin(pick2(r, o.c)), (0.55 + 0.6 * smooth(-R, R, p[1] - c[1])) * (0.85 + r() * 0.3));
            const V = (x, y) =>
              b.v(
                p[0] + t1[0] * x + t2[0] * y,
                p[1] + t1[1] * x + t2[1] * y,
                p[2] + t1[2] * x + t2[2] * y,
                ...n,
                0,
                0,
                col,
              );
            const a0 = V(-1, 0),
              a1 = V(-0.25, 1),
              a2 = V(1, 0),
              a3 = V(-0.25, -1);
            b.i.push(a0, a1, a2, a0, a2, a3);
          }
        }
      },
      'leaf',
      1,
    );
  tree('jungle', { th: 46, r: 5.4, R: 25, lf: 6.6, n: 40, c: ['#3f6a2c', '#4f7d34', '#5d8c3c', '#35592a'] });
  tree('avo', { th: 22, r: 4, R: 17, lf: 4.6, n: 34, lk: 0.8, c: ['#3f6429', '#4d7432', '#59813a'], sp: 0.9 });
  tree('jaca', {
    th: 54,
    r: 4.6,
    R: 21,
    lf: 4.6,
    n: 44,
    c: ['#8a63c0', '#9d78d2', '#7a55ae', '#b08fe0'],
    bark: '#6a5a4a',
  });
  // round laurel, the tree of every Mexican pavement
  tree('ficus', { th: 40, r: 3.8, R: 17, lf: 4.2, n: 44, lk: 0.5, c: ['#3c6330', '#4a7439', '#2f5428', '#587f40'], bark: '#8a8074', sp: 0.7 });
  tree('mangrove', { th: 20, r: 4, R: 20, lf: 5, n: 34, c: ['#47703a', '#557f42', '#3c6233'], br: 5 });
  G('mangrove', (b, r) => {
    b.color(lin('#5a4a38'));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      b.tube(
        [
          [Math.cos(a) * 2, 16, Math.sin(a) * 2],
          [Math.cos(a) * 14, 13, Math.sin(a) * 14],
          [Math.cos(a) * 21, -14, Math.sin(a) * 21],
        ],
        1.1,
        5,
        0,
      );
    }
  });
  G(
    'bush',
    (b, r) => {
      for (let i = 0; i < 300; i++) {
        const a = r() * TAU,
          u = r(),
          q = 13 * Math.sqrt(r()),
          p = [Math.cos(a) * q, u * 14 * (1 - q / 20) + 1, Math.sin(a) * q],
          n = [p[0] * 0.05, 0.8, p[2] * 0.05],
          e = r() * TAU,
          s = 1.4 + r() * 1.5,
          c = shadeL(lin(pick2(r, ['#7a8a40', '#66793a', '#8a9650'])), 0.55 + u * 0.6);
        const V = (x, y, z) => b.v(p[0] + x, p[1] + y, p[2] + z, ...n, 0, 0, c);
        const a0 = V(-Math.cos(e) * s, 0, -Math.sin(e) * s),
          a1 = V(0, s * 0.8, s * 0.3),
          a2 = V(Math.cos(e) * s, s * 0.4, Math.sin(e) * s),
          a3 = V(0, -s * 0.4, -s * 0.3);
        b.i.push(a0, a1, a2, a0, a2, a3);
      }
    },
    'leaf',
  );
  G(
    'fern',
    (b, r) => {
      for (let f = 0; f < 11; f++) {
        const a = (f / 11) * TAU + r() * 0.3,
          L = 17 + r() * 6;
        for (let i = 1; i < 11; i++) {
          const u = i / 11,
            d = L * u,
            p = [Math.cos(a) * d, Math.sin(u * 2.4) * 11, Math.sin(a) * d],
            w = (1 - u) * 5 + 1,
            c = shadeL(lin('#4f8236'), 0.7 + u * 0.5);
          const a0 = b.v(p[0], p[1], p[2], 0, 1, 0, 0, 0, c),
            a1 = b.v(p[0] - Math.sin(a) * w, p[1] - 1.4, p[2] + Math.cos(a) * w, 0, 1, 0, 0, 0, c),
            a2 = b.v(p[0] + Math.cos(a) * 1.7, p[1], p[2] + Math.sin(a) * 1.7, 0, 1, 0, 0, 0, c),
            a3 = b.v(p[0] + Math.sin(a) * w, p[1] - 1.4, p[2] - Math.cos(a) * w, 0, 1, 0, 0, 0, c);
          b.i.push(a0, a1, a2, a0, a2, a3);
        }
      }
    },
    'leaf',
  );
  const pine = (k, snow) =>
    G(
      k,
      (b, r) => {
        b.color(lin('#4a3626')).cyl(0, 0, 0, 4.4, 1, 104, 8, { open: 1 });
        const nt = LOD ? 9 : 17,
          wd = LOD ? 0.26 : 0.13;
        for (let t = 0; t < nt; t++) {
          const y = 14 + (t * 92) / nt,
            R = 31 * (1 - t / (nt + 0.6)),
            n = LOD ? 8 : 19;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU + t * 0.7,
              l = R * (0.78 + r() * 0.4);
            const c = shadeL(lin(pick2(r, ['#2f4f35', '#3a5c3c', '#28452f'])), 0.8 + (t / nt) * 0.38);
            const p0 = [0, y + 7, 0],
              p1 = [Math.cos(a - wd) * l * 0.62, y - 1, Math.sin(a - wd) * l * 0.62],
              p2 = [Math.cos(a) * l, y - 6.5, Math.sin(a) * l],
              p3 = [Math.cos(a + wd) * l * 0.62, y - 1, Math.sin(a + wd) * l * 0.62];
            const nn = [Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6];
            const sn = snow && r() < 0.8 ? [0.66, 0.71, 0.77] : shadeL(c, 1.15);
            const q = [
              b.v(...p0, ...nn, 0, 0, c),
              b.v(...p1, ...nn, 0, 0, c),
              b.v(...p2, ...nn, 0, 0, sn),
              b.v(...p3, ...nn, 0, 0, snow ? sn : c),
            ];
            b.i.push(q[0], q[2], q[1], q[0], q[3], q[2]);
          }
        }
      },
      'leaf',
      1,
    );
  pine('pine', 0);
  pine('snowpine', 1);
  G('cactus', (b) => {
    const rib = (pts, R) => {
      const rows = [];
      for (let j = 0; j < pts.length; j++) {
        const row = [],
          u = j / (pts.length - 1),
          rr2 = R * (u > 0.86 ? Math.sqrt(1 - Math.pow((u - 0.86) / 0.145, 2)) : 1) * (u < 0.05 ? 0.86 : 1);
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * TAU,
            k = rr2 * (1 + 0.13 * Math.cos(a * 10));
          row.push([pts[j][0] + Math.cos(a) * k, pts[j][1], pts[j][2] + Math.sin(a) * k]);
        }
        rows.push(row);
      }
      b.grid(rows, {
        wrap: 1,
        flip: 1,
        cf: (j, i) => shadeL(lin('#5d7f4a'), 0.75 + 0.35 * Math.max(0, Math.cos((i / 24) * TAU * 10))),
      });
    };
    const L = (x, z, y0, y1) => [...Array(12)].map((_, i) => [x, lerp(y0, y1, i / 11), z]);
    rib(L(0, 0, -4, 74), 7);
    b.color(lin('#5d7f4a')).tube(
      [
        [0, 30, 0],
        [-16, 31, 0],
        [-19, 40, 0],
      ],
      4.6,
      10,
      0,
    );
    rib(L(-19, 0, 38, 62), 4.8);
    b.tube(
      [
        [0, 38, 0],
        [15, 39, 2],
        [18, 47, 2],
      ],
      4.4,
      10,
      0,
    );
    rib(L(18, 2, 45, 72), 4.6);
    b.color(lin('#d9407a'));
    for (let i = 0; i < 5; i++) b.sph(Math.cos(i) * 3, 74, Math.sin(i) * 3, 1.8, 2.2, 1.8, 6, 4);
  });
  G('agave', (b, r) => {
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4,
        k = i / 30,
        el = lerp(0.25, 1.35, k),
        L = lerp(26, 20, k),
        w = 3.1,
        c = shadeL(lin(pick2(r, ['#6f9a9a', '#7fa8a4', '#648f92'])), 0.7 + k * 0.4),
        ca = Math.cos(a),
        sa = Math.sin(a),
        dir = [ca * Math.cos(el), Math.sin(el), sa * Math.cos(el)];
      const P = (u, s, up) => [
        dir[0] * L * u - sa * w * s * (1 - u * u) + 0,
        dir[1] * L * u - u * u * 2 + up,
        dir[2] * L * u + ca * w * s * (1 - u * u),
      ];
      const rows = [0, 0.35, 0.7, 1].map((u) => [P(u, -1, 0.9), P(u, 0, -0.6), P(u, 1, 0.9)]);
      b.color(c).grid(rows);
      b.grid(rows, { flip: 1 });
    }
  });
  G('rock', (b, r) => {
    const rows = [];
    for (let j = 0; j <= 8; j++) {
      const row = [];
      for (let i = 0; i <= 12; i++) {
        const a = ((i % 12) / 12) * TAU,
          f = (j / 8) * PI,
          k = 1 + 0.42 * (vn(Math.cos(a) * 2 + 5, f * 1.6 + Math.sin(a) * 2, 7) - 0.5);
        row.push([Math.cos(a) * Math.sin(f) * 20 * k, Math.cos(f) * 15 * k + 5, Math.sin(a) * Math.sin(f) * 16 * k]);
      }
      rows.push(row);
    }
    b.grid(rows, { wrap: 1, flip: 0, cf: (j, i) => shadeL(lin('#8a8378'), 0.7 + h2(i % 12, j) * 0.5) });
  });
  // street props
  G('lamp', (b) => {
    b.color(lin('#24282b'));
    b.lathe(
      [
        [4, 0],
        [4, 3],
        [2.6, 7],
        [1.6, 10],
        [1.3, 64],
        [2.2, 66],
        [1, 68],
      ],
      10,
    );
    b.tube(
      [
        [0, 64, 0],
        [0, 71, 0],
        [6, 75, 0],
        [13, 74, 0],
      ],
      0.9,
      6,
    );
    b.color(lin('#24282b')).cyl(13, 71, 0, 4.4, 1.4, 4, 10);
    b.color([1.6, 1.4, 0.95]).sph(13, 70, 0, 3.1, 2.6, 3.1, 10, 7);
    b.color(lin('#a3324f')).box(5, 52, 0, 0.5, 16, 8);
  });
  G('bench', (b) => {
    b.color(lin('#7a5636'));
    for (let i = 0; i < 4; i++) b.box(0, 7, -3 + i * 2.2, 30, 0.9, 1.8);
    for (let i = 0; i < 3; i++) b.box(0, 10 + i * 2.6, -5, 30, 1.8, 0.8);
    b.color(lin('#232527'));
    for (const s of [-12, 12]) {
      b.box(s, 3.5, 0, 1.4, 7, 8);
      b.box(s, 10, -5.6, 1.4, 14, 1.2);
    }
  });
  G('planter', (b, r) => {
    b.color(lin('#a8553a')).lathe(
      [
        [6, 0],
        [8, 10],
        [9, 11],
        [8, 12],
        [0, 11],
      ],
      16,
    );
    for (let i = 0; i < 26; i++) {
      b.color(lin(pick2(r, ['#c0305a', '#d9662a', '#3f7a3a', '#4f8a44', '#e0b030'])));
      const a = r() * TAU,
        q = r() * 8;
      b.sph(Math.cos(a) * q, 13 + r() * 7, Math.sin(a) * q, 2.2, 2, 2.2, 5, 4);
    }
  });
  G('umbrella', (b) => {
    b.color(lin('#e6dfcc')).cyl(0, 0, 0, 0.8, 0.8, 34, 8);
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        c = ((i + 1) / n) * TAU,
        R = 25;
      b.color(lin(i % 4 < 2 ? '#d9d2c0' : '#c23a34'));
      const p = [0, 38, 0],
        q = [Math.cos(a) * R, 27, Math.sin(a) * R],
        s = [Math.cos(c) * R, 27, Math.sin(c) * R];
      b.quad(p, p, s, q);
      b.quad(p, p, q, s);
    }
    b.color(lin('#efe9db')).box(20, 5, 8, 10, 1.6, 28);
    b.box(20, 9, -9, 10, 8, 1.6);
  });
  G('towel', (b) => {
    b.color(lin('#c23a5a')).box(0, 0.6, 0, 14, 0.8, 28);
    b.color(lin('#efe9db'));
    for (let i = 0; i < 4; i++) b.box(0, 1.05, -10 + i * 6.6, 14, 0.2, 2);
  });
  G('fountain', (b) => {
    b.color(lin('#c4b698')).lathe(
      [
        [60, 0],
        [62, 4],
        [60, 14],
        [55, 14],
        [54, 9],
        [0, 8],
      ],
      32,
    );
    b.lathe(
      [
        [9, 8],
        [7, 14],
        [6, 34],
        [26, 40],
        [28, 44],
        [24, 44],
        [6, 40],
        [5, 58],
        [14, 62],
        [15, 64],
        [0, 64],
      ],
      24,
    );
    b.color(lin('#4a98a4')).cyl(0, 8, 0, 54, 54, 3.4, 32);
    b.cyl(0, 40, 0, 24, 24, 2.6, 24);
    b.color([0.75, 0.85, 0.9]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      b.tube(
        [
          [0, 66, 0],
          [Math.cos(a) * 9, 72, Math.sin(a) * 9],
          [Math.cos(a) * 20, 54, Math.sin(a) * 20],
          [Math.cos(a) * 23, 43, Math.sin(a) * 23],
        ],
        0.5,
        4,
        0,
      );
      b.tube(
        [
          [Math.cos(a) * 27, 43, Math.sin(a) * 27],
          [Math.cos(a) * 37, 34, Math.sin(a) * 37],
          [Math.cos(a) * 42, 12, Math.sin(a) * 42],
        ],
        0.5,
        4,
        0,
      );
    }
  });
  G('kiosk', (b) => {
    b.color(lin('#c4b698')).cyl(0, 0, 0, 56, 54, 14, 8);
    b.color(lin('#2f5b57'));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      b.cyl(Math.cos(a) * 46, 14, Math.sin(a) * 46, 1.8, 1.6, 52, 8);
      const c = ((i + 1) / 8) * TAU;
      for (const y of [20, 30])
        b.tube(
          [
            [Math.cos(a) * 46, y, Math.sin(a) * 46],
            [Math.cos(c) * 46, y, Math.sin(c) * 46],
          ],
          0.7,
          5,
          0,
        );
    }
    b.color(lin('#a04a30')).lathe(
      [
        [56, 64],
        [54, 68],
        [36, 82],
        [18, 92],
        [4, 104],
        [0, 108],
      ],
      8,
    );
    b.lathe(
      [
        [54, 66],
        [0, 70],
      ].reverse(),
      8,
    );
    b.color(lin('#d9b04a')).sph(0, 110, 0, 3, 5, 3, 8, 6);
  });
  const stall = (k, c1, f) =>
    G('stall_' + k, (b, r) => {
      b.color(lin('#7a5636')).box(0, 9, -6, 52, 18, 16);
      b.color(lin('#c9ccce')).box(0, 18.6, -5, 54, 1.4, 20);
      b.color(lin('#4a4d50'));
      for (const x of [-25, 25]) for (const z of [-14, 10]) b.cyl(x, 0, z, 1, 1, 44, 6);
      for (let i = 0; i < 12; i++) {
        b.color(lin(i % 2 ? '#efe8d6' : c1));
        const x0 = -29 + (i * 58) / 12,
          x1 = x0 + 58 / 12;
        b.quad([x0, 40, 18], [x1, 40, 18], [x1, 48, -18], [x0, 48, -18]);
        b.quad([x1, 39.6, 18], [x0, 39.6, 18], [x0, 47.6, -18], [x1, 47.6, -18]);
        b.quad([x0, 36, 18], [x1, 36, 18], [x1, 40, 18], [x0, 40, 18]);
      }
      f(b, r);
    });
  stall('taco', '#b3322a', (b, r) => {
    b.color(lin('#a8421f')).lathe(
      [
        [0, 0],
        [4, 1],
        [7, 9],
        [6, 18],
        [3, 24],
        [0, 25],
      ],
      14,
      -15,
      20,
      -6,
    );
    b.color(lin('#d9a03a')).sph(-15, 46, -6, 3, 2.4, 3, 8, 6);
    for (let i = 0; i < 7; i++) {
      b.color(lin(['#3f7a3a', '#b3322a', '#e6dcc0', '#d9a03a'][i % 4])).lathe(
        [
          [0, 0],
          [3.4, 1],
          [3.8, 3],
        ],
        10,
        -2 + i * 4,
        19.4,
        -8 + (i % 2) * 6,
      );
    }
    b.color([1.8, 1.2, 0.6]).sph(0, 37, 0, 1.6, 2, 1.6, 8, 6);
  });
  stall('cantina', '#5a2a7a', (b, r) => {
    for (let i = 0; i < 12; i++)
      b.color(lin(['#6a4a1a', '#2f6a3a', '#c9b06a', '#8fb8c0'][i % 4])).lathe(
        [
          [1.7, 0],
          [1.7, 6],
          [0.7, 8],
          [0.7, 10.5],
        ],
        8,
        -20 + i * 3.6,
        19.3,
        -10 + (i % 2) * 4,
      );
    b.color([1.4, 0.5, 1.6]).sph(0, 37, 0, 1.6, 2, 1.6, 8, 6);
  });
  stall('ferre', '#2f4a35', (b, r) => {
    for (let i = 0; i < 9; i++)
      b.color(lin(i % 2 ? '#8d9094' : '#a8642a')).box(-20 + i * 5, 24 + (i % 3) * 2, -13, 1.4, 11 + (i % 3) * 4, 0.8);
    b.color(lin('#7a5636')).box(0, 30, -14.4, 50, 18, 1);
    b.color(lin('#3a5a3a')).box(12, 22, -3, 12, 6, 8);
  });
  G('cart', (b) => {
    b.color(lin('#d9b23a')).box(0, 13, 0, 36, 15, 20);
    b.color(lin('#e9e3d2')).box(0, 21, 0, 38, 1.4, 22);
    b.color(lin('#1c1c1e'));
    for (const s of [-1, 1])
      for (const x of [-11, 11]) b.with(M4.mul(M4.t(x, 5, s * 10), M4.rx(PI / 2)), () => b.cyl(0, -1, 0, 5, 5, 2, 14));
    b.color(lin('#c9ccce')).cyl(0, 20, 0, 0.7, 0.7, 28, 6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        c = ((i + 1) / 12) * TAU;
      b.color(lin(i % 2 ? '#efe8d6' : '#c23a34'));
      b.quad(
        [0, 54, 0],
        [0, 54, 0],
        [Math.cos(c) * 24, 45, Math.sin(c) * 24],
        [Math.cos(a) * 24, 45, Math.sin(a) * 24],
      );
      b.quad(
        [0, 54, 0],
        [0, 54, 0],
        [Math.cos(a) * 24, 45, Math.sin(a) * 24],
        [Math.cos(c) * 24, 45, Math.sin(c) * 24],
      );
    }
  });
  for (const k in PLANT)
    for (const p of PLANT[k]) {
      const cap =
        {
          palm: 260,
          jungle: 420,
          pine: 420,
          snowpine: 420,
          agave: 700,
          lamp: 200,
          bush: 260,
          fern: 300,
          rock: 200,
          avo: 260,
          mangrove: 260,
          cactus: 160,
          jaca: 200,
          ficus: 260,
          planter: 160,
        }[k] || 60;
      const m = (p.im = new THREE.InstancedMesh(p.g, p.m === 'leaf' ? W3.leaf : W3.solid, cap));
      m.castShadow = k !== 'towel' && k !== 'fern' && p.far !== 1;
      m.receiveShadow = true;
      m.frustumCulled = false;
      m.count = 0;
      m.cap = cap;
      SC.add(m);
    }
  // grass blades
  const gb = new GB();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      q = i * 0.55,
      x = Math.cos(a) * q,
      z = Math.sin(a) * q,
      h = 6 + (i % 3) * 2.4,
      l = (i % 2 ? 1 : -1) * 2;
    const v0 = gb.v(x - 0.55, 0, z, 0, 1, 0, 0, 0, [0.35, 0.35, 0.35]),
      v1 = gb.v(x + 0.55, 0, z, 0, 1, 0, 0, 0, [0.35, 0.35, 0.35]),
      v2 = gb.v(x + l, h, z + l * 0.4, 0, 1, 0, 0, 0, [1, 1, 1]);
    gb.i.push(v0, v1, v2);
  }
  const gm = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    side: THREE.DoubleSide,
    envMapIntensity: 0.4,
  });
  W3.grass = new THREE.InstancedMesh(gb.geo(), gm, 3200);
  W3.grass.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3200 * 3), 3);
  W3.grass.count = 0;
  W3.grass.receiveShadow = true;
  W3.grass.frustumCulled = false;
  SC.add(W3.grass);
}
const IM4 = () => new Float32Array(16);
function setInst(im, i, x, y, z, ry, s, sy = s) {
  const c = Math.cos(ry) * s,
    q = Math.sin(ry) * s,
    a = im.instanceMatrix.array,
    k = i * 16;
  a[k] = c;
  a[k + 1] = 0;
  a[k + 2] = -q;
  a[k + 3] = 0;
  a[k + 4] = 0;
  a[k + 5] = sy;
  a[k + 6] = 0;
  a[k + 7] = 0;
  a[k + 8] = q;
  a[k + 9] = 0;
  a[k + 10] = c;
  a[k + 11] = 0;
  a[k + 12] = x;
  a[k + 13] = y;
  a[k + 14] = z;
  a[k + 15] = 1;
}
let plx = 1e9,
  plz = 1e9,
  grx = 1e9,
  grz = 1e9;
function plantsUpdate(force) {
  const cx = CAM3.position.x,
    cz = CAM3.position.z,
    D = Q().dd || 1700;
  if (force || dist(cx, cz, plx, plz) > 130) {
    plx = cx;
    plz = cz;
    const n = {},
      L = [];
    for (let y = Math.floor((cz - D) / BC); y <= Math.floor((cz + D) / BC); y++)
      for (let x = Math.floor((cx - D) / BC); x <= Math.floor((cx + D) / BC); x++) {
        const l = dcells.get(y * 1000 + x);
        if (!l) continue;
        const dd = dist((x + 0.5) * BC, (y + 0.5) * BC, cx, cz);
        if (dd > D + 280) continue;
        L.push([dd, l]);
      }
    L.sort((a, b) => a[0] - b[0]);
    for (const [, l] of L)
      for (const d of l) {
        const p = PLANT[d.t];
        if (!p || d.gone) continue;
        const fr = dist(d.x, d.y, cx, cz) > (Q().near ? 430 : 200);
        const ky = d.t + (p[0].far === -1 ? '' : fr ? 'f' : 'n'),
          i = n[ky] || 0;
        if (i >= p[0].im.cap) continue;
        n[ky] = i + 1;
        if (d.gy === undefined) {
          d.gy = groundH(d.x, d.y) - 0.5;
          if (d.t === 'mangrove') d.gy = Math.max(d.gy, -6);
          d.ry =
            d.t.startsWith('stall') || d.t === 'bench'
              ? 0
              : d.t === 'lamp'
                ? (() => {
                    const i2 = roadInfo(d.x, d.y);
                    if (!i2) return 0;
                    const a = N[i2.e.a],
                      b = N[i2.e.b],
                      u = clamp(((d.x - a.x) * (b.x - a.x) + (d.y - a.y) * (b.y - a.y)) / i2.e.len ** 2, 0, 1);
                    return Math.atan2(-(lerp(a.y, b.y, u) - d.y), lerp(a.x, b.x, u) - d.x);
                  })()
                : d.ph;
        }
        for (const q of p)
          if ((q.far === -1 && p[0].far === -1) || q.far === (fr ? 1 : 0) || (q.far === -1 && !fr))
            setInst(
              q.im,
              q.far === -1 && p[0].far !== -1 ? i : i,
              d.x,
              d.gy,
              d.y,
              d.ry,
              d.s * (0.88 + (d.v % 4) * 0.08),
            );
      }
    for (const k in PLANT)
      for (const p of PLANT[k]) {
        p.im.count = (p.far === -1 ? (PLANT[k][0].far === -1 ? n[k] : n[k + 'n']) : n[k + (p.far ? 'f' : 'n')]) || 0;
        p.im.instanceMatrix.needsUpdate = true;
      }
  }
  if (Q().grass && (force || dist(cx, cz, grx, grz) > 60)) {
    grx = cx;
    grz = cz;
    const im = W3.grass,
      G2 = 15,
      R = Q().grass;
    let i = 0;
    const c = new THREE.Color();
    for (let y = Math.floor((cz - R) / G2); y < (cz + R) / G2 && i < 3200; y++)
      for (let x = Math.floor((cx - R) / G2); x < (cx + R) / G2 && i < 3200; x++) {
        const px = (x + h2(x, y, 71)) * G2,
          py = (y + h2(x, y, 72)) * G2;
        if (dist(px, py, cx, cz) > R) continue;
        const jg = fs(F.jungle, px, py),
          rk = fs(F.rock, px, py),
          sn = fs(F.snow, px, py),
          rd = fs(F.red, px, py),
          v = h2(x, y, 73);
        if (sn > -0.3 || fs(F.city, px, py) > -0.3 || fs(F.sand, px, py) > -0.2 || fs(F.water, px, py) > -0.5) continue;
        if (v > (jg > 0 ? 0.95 : rd > 0 ? 0.2 : rk > 0 ? 0.3 : 0.55)) continue;
        if (
          roadAt(px, py, 8) ||
          solidAt(px, py, 2) ||
          (Math.abs(px - PLACES.airstrip.x - 120) < 460 && Math.abs(py - PLACES.airstrip.y - 124) < 52)
        )
          continue;
        setInst(im, i, px, groundH(px, py) - 0.3, py, v * 40, 0.8 + v * 0.8);
        const k = 0.7 + v * 0.5;
        jg > 0
          ? c.setRGB(0.12 * k, 0.24 * k, 0.05 * k)
          : rd > 0
            ? c.setRGB(0.36 * k, 0.26 * k, 0.09 * k)
            : c.setRGB(0.3 * k, 0.29 * k, 0.1 * k);
        im.setColorAt(i, c);
        i++;
      }
    im.count = i;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  } else if (!Q().grass) W3.grass.count = 0;
}
function buildPapel() {
  const b = new GB();
  for (const p of PAPEL) {
    const n = Math.floor((p[2] - p[0]) / 11),
      y0 = Math.max(fs(F.h, p[0], p[1]), fs(F.h, p[2], p[3])) + 78,
      pt = (u) => [lerp(p[0], p[2], u), y0 - 30 * u * (1 - u) * 2, p[1]];
    b.color(lin('#2a2626')).tube([0, 0.25, 0.5, 0.75, 1].map(pt), 0.3, 3, 0);
    if (h2(p[0], p[1], 3) < 0.4) {
      const q = pt(0.2);
      prop('pinata', q[0], q[1] - 15, q[2], h2(p[1], 5) * 6, 0.85);
    }
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        q = pt(u);
      b.color(lin(['#d9327a', '#25b3bd', '#e0a020', '#6fae3a', '#e6e0d0'][(i + (p[1] | 0)) % 5]));
      const w = 4.4,
        h = 10;
      const f = (s) => {
        const a = b.v(q[0] - w, q[1], q[2], 0, 0, s),
          c = b.v(q[0] + w, q[1], q[2], 0, 0, s),
          l = [];
        for (let k = 0; k <= 6; k++) l.push(b.v(q[0] + w - (k * w) / 3, q[1] - h + (k % 2 ? 2.4 : 0), q[2], 0, 0, s));
        for (let k = 0; k < 6; k++) {
          const m = k < 3 ? c : a;
          s > 0 ? b.i.push(m, l[k + 1], l[k]) : b.i.push(m, l[k], l[k + 1]);
        }
        s > 0 ? b.i.push(a, l[3], c) : b.i.push(a, c, l[3]);
      };
      f(1);
      f(-1);
    }
    for (const e of [0, 1]) {
      const q = pt(e);
      b.color(lin('#4a4d50')).cyl(q[0], q[1] - 80, q[2], 1, 0.8, 82, 6);
    }
  }
  const m = new THREE.Mesh(b.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
  m.castShadow = true;
  SC.add(m);
}
