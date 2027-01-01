'use strict';
/* =====================================================================
   10 GFX: geometry builder, procedural PBR textures, terrain heights
   World units: 1 metre = 14.4 units. Sim (x,y) maps to 3D (x, height, z=y).
   ===================================================================== */
const U = 14.4;
const lin = (() => {
  const c = {};
  return (h) => {
    if (c[h]) return c[h];
    const n = parseInt(h.slice(1), 16),
      f = (v) => {
        v /= 255;
        return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
    return (c[h] = [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)]);
  };
})();
const WHITE = [1, 1, 1];
/* 4x4 helpers, column-major */
const M4 = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  t: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  s: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rx(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
  },
  ry(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
  },
  rz(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  },
};
class GB {
  // geometry builder: merged, indexed, vertex-coloured, optional skin weights
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.i = [];
    this.si = null;
    this.sw = null;
    this.m = null;
    this.col = WHITE;
    this.w = null;
    this.uvr = null;
  }
  color(h) {
    this.col = typeof h === 'string' ? lin(h) : h;
    return this;
  }
  at(m) {
    const o = this.m;
    this.m = o ? M4.mul(o, m) : m;
    return o;
  } // returns previous matrix so callers can restore it
  with(m, f) {
    const o = this.at(m);
    f(this);
    this.m = o;
    return this;
  }
  skin(w) {
    this.w = w;
    if (!this.si) {
      this.si = [];
      this.sw = [];
    }
    return this;
  }
  v(x, y, z, nx, ny, nz, u = 0, v = 0, c = this.col, w = this.w) {
    const m = this.m;
    if (m) {
      const X = m[0] * x + m[4] * y + m[8] * z + m[12],
        Y = m[1] * x + m[5] * y + m[9] * z + m[13],
        Z = m[2] * x + m[6] * y + m[10] * z + m[14],
        A = m[0] * nx + m[4] * ny + m[8] * nz,
        B = m[1] * nx + m[5] * ny + m[9] * nz,
        C = m[2] * nx + m[6] * ny + m[10] * nz,
        l = Math.hypot(A, B, C) || 1;
      x = X;
      y = Y;
      z = Z;
      nx = A / l;
      ny = B / l;
      nz = C / l;
    }
    const r = this.uvr;
    if (r) {
      u = r[0] + u * r[2];
      v = r[1] + v * r[3];
    }
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.u.push(u, v);
    this.c.push(c[0], c[1], c[2]);
    if (this.si) {
      const q = w || [[0, 1]];
      for (let k = 0; k < 4; k++) {
        this.si.push(q[k] ? q[k][0] : 0);
        this.sw.push(q[k] ? q[k][1] : 0);
      }
    }
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) {
    this.i.push(a, b, c);
  }
  // quad from four corners, counter-clockwise seen from outside
  quad(a, b, c, d, uv = [0, 0, 1, 1]) {
    const B = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) + Math.abs(b[2] - a[2]) < 1e-6 ? c : b,
      x1 = B[0] - a[0],
      y1 = B[1] - a[1],
      z1 = B[2] - a[2],
      x2 = d[0] - a[0],
      y2 = d[1] - a[1],
      z2 = d[2] - a[2];
    let nx = y1 * z2 - z1 * y2,
      ny = z1 * x2 - x1 * z2,
      nz = x1 * y2 - y1 * x2;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const i = this.v(...a, nx, ny, nz, uv[0], uv[1]);
    this.v(...b, nx, ny, nz, uv[2], uv[1]);
    this.v(...c, nx, ny, nz, uv[2], uv[3]);
    this.v(...d, nx, ny, nz, uv[0], uv[3]);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return this;
  }
  box(cx, cy, cz, w, h, d, o = {}) {
    const x = w / 2,
      y = h / 2,
      z = d / 2,
      t = o.taper === undefined ? 1 : o.taper,
      X = x * t,
      Z = z * (o.taperZ === undefined ? t : o.taperZ),
      q = (a, b, c, e) =>
        this.quad(
          a.map((v, i) => v + [cx, cy, cz][i]),
          b.map((v, i) => v + [cx, cy, cz][i]),
          c.map((v, i) => v + [cx, cy, cz][i]),
          e.map((v, i) => v + [cx, cy, cz][i]),
        );
    q([-x, -y, z], [x, -y, z], [X, y, Z], [-X, y, Z]);
    q([x, -y, -z], [-x, -y, -z], [-X, y, -Z], [X, y, -Z]);
    q([x, -y, z], [x, -y, -z], [X, y, -Z], [X, y, Z]);
    q([-x, -y, -z], [-x, -y, z], [-X, y, Z], [-X, y, -Z]);
    q([-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z]);
    if (!o.noB) q([-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]);
    return this;
  }
  // rounded box: superellipsoid-ish shell with soft normals
  rbox(cx, cy, cz, w, h, d, e = 0.35, seg = 8) {
    return this.sph(cx, cy, cz, w / 2, h / 2, d / 2, seg * 2, seg, e);
  }
  sph(cx, cy, cz, rx, ry, rz, sg = 14, rg = 10, e = 1, o = {}) {
    const S = (v, q) => Math.sign(v) * Math.pow(Math.abs(v), q),
      st = this.p.length / 3,
      v0 = o.v0 || 0,
      v1 = o.v1 || 1;
    for (let j = 0; j <= rg; j++) {
      const f = (v0 + ((v1 - v0) * j) / rg) * PI,
        sf = Math.sin(f),
        cf = Math.cos(f);
      for (let i = 0; i <= sg; i++) {
        const t = (i / sg) * TAU,
          ct = Math.cos(t),
          s = Math.sin(t);
        const x = S(sf, e) * S(ct, e),
          y = S(cf, e),
          z = S(sf, e) * S(s, e);
        let nx = (S(sf, 2 - e) * S(ct, 2 - e)) / rx,
          ny = S(cf, 2 - e) / ry,
          nz = (S(sf, 2 - e) * S(s, 2 - e)) / rz;
        const l = Math.hypot(nx, ny, nz) || 1;
        this.v(cx + x * rx, cy + y * ry, cz + z * rz, nx / l, ny / l, nz / l, 1 - i / sg, 1 - j / rg);
      }
    }
    for (let j = 0; j < rg; j++)
      for (let i = 0; i < sg; i++) {
        const a = st + j * (sg + 1) + i,
          b = a + sg + 1;
        this.i.push(a, a + 1, b, a + 1, b + 1, b);
      }
    return this;
  }
  cyl(x, y, z, r0, r1, h, sg = 14, o = {}) {
    const st = this.p.length / 3,
      sl = (r0 - r1) / h;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i <= sg; i++) {
        const t = (i / sg) * TAU,
          c = Math.cos(t),
          s = Math.sin(t),
          r = j ? r1 : r0,
          l = Math.hypot(1, sl);
        this.v(x + c * r, y + j * h, z + s * r, c / l, sl / l, s / l, (i / sg) * (o.ur || 1), j);
      }
    for (let i = 0; i < sg; i++) {
      const a = st + i,
        b = a + sg + 1;
      this.i.push(a, b, a + 1, a + 1, b, b + 1);
    }
    if (!o.open) {
      for (const [j, r, ny] of [
        [1, r1, 1],
        [0, r0, -1],
      ]) {
        if (r < 0.001) continue;
        const c0 = this.v(x, y + j * h, z, 0, ny, 0, 0.5, 0.5);
        for (let i = 0; i <= sg; i++) {
          const t = (i / sg) * TAU;
          this.v(
            x + Math.cos(t) * r,
            y + j * h,
            z + Math.sin(t) * r,
            0,
            ny,
            0,
            0.5 + Math.cos(t) * 0.5,
            0.5 + Math.sin(t) * 0.5,
          );
        }
        for (let i = 0; i < sg; i++)
          ny > 0 ? this.i.push(c0, c0 + i + 2, c0 + i + 1) : this.i.push(c0, c0 + i + 1, c0 + i + 2);
      }
    }
    return this;
  }
  // grid of points rows[j][i]=[x,y,z,u,v]; smooth normals; closed wraps columns
  grid(rows, o = {}) {
    const R = rows.length,
      C = rows[0].length,
      st = this.p.length / 3,
      N2 = new Float64Array(R * C * 3),
      at = (j, i) => rows[j][i],
      fl = o.flip ? -1 : 1;
    const idx = [];
    for (let j = 0; j < R - 1; j++)
      for (let i = 0; i < C - 1; i++) {
        const a = j * C + i,
          b = a + 1,
          c = a + C,
          d = c + 1;
        idx.push(fl > 0 ? [a, b, c] : [a, c, b], fl > 0 ? [b, d, c] : [b, c, d]);
      }
    for (const [a, b, c] of idx) {
      const A = at((a / C) | 0, a % C),
        B = at((b / C) | 0, b % C),
        D2 = at((c / C) | 0, c % C),
        x1 = B[0] - A[0],
        y1 = B[1] - A[1],
        z1 = B[2] - A[2],
        x2 = D2[0] - A[0],
        y2 = D2[1] - A[1],
        z2 = D2[2] - A[2],
        nx = y1 * z2 - z1 * y2,
        ny = z1 * x2 - x1 * z2,
        nz = x1 * y2 - y1 * x2;
      for (const k of [a, b, c]) {
        N2[k * 3] += nx;
        N2[k * 3 + 1] += ny;
        N2[k * 3 + 2] += nz;
      }
    }
    if (o.wrap)
      for (let j = 0; j < R; j++) {
        const a = j * C * 3,
          b = (j * C + C - 1) * 3;
        for (let k = 0; k < 3; k++) {
          const s = N2[a + k] + N2[b + k];
          N2[a + k] = N2[b + k] = s;
        }
      }
    for (let j = 0; j < R; j++)
      for (let i = 0; i < C; i++) {
        const q = at(j, i),
          k = (j * C + i) * 3,
          l = Math.hypot(N2[k], N2[k + 1], N2[k + 2]) || 1;
        this.v(
          q[0],
          q[1],
          q[2],
          N2[k] / l,
          N2[k + 1] / l,
          N2[k + 2] / l,
          q[3] === undefined ? i / (C - 1) : q[3],
          q[4] === undefined ? j / (R - 1) : q[4],
          o.cf ? o.cf(j, i, q) : this.col,
          o.wf ? o.wf(j, i, q) : this.w,
        );
      }
    for (const [a, b, c] of idx) this.i.push(st + a, st + b, st + c);
    return this;
  }
  // loft: rings of {c:[x,y,z], rx, rz, rb(back rz), e(squareness), ax:'y'|'x', w, col}
  loft(rings, sg = 16, o = {}) {
    const rows = rings.map((r, j) => {
      const row = [];
      for (let i = 0; i <= sg; i++) {
        const t = (i / sg) * TAU,
          ct = Math.cos(t),
          s = Math.sin(t),
          e = r.e || 1,
          X = Math.sign(ct) * Math.pow(Math.abs(ct), e) * r.rx,
          Z =
            Math.sign(s) *
            Math.pow(Math.abs(s), e) *
            (s < 0 && r.rb !== undefined ? r.rb : r.rz === undefined ? r.rx : r.rz);
        const c = r.c;
        row.push(
          o.ax === 'x'
            ? [c[0], c[1] + Z, c[2] + X, i / sg, j / (rings.length - 1)]
            : o.ax === 'z'
              ? [c[0] + X, c[1] + Z, c[2], i / sg, j / (rings.length - 1)]
              : [c[0] + X, c[1] + (r.tz || 0) * Z + (r.tx || 0) * X, c[2] + Z, i / sg, j / (rings.length - 1)],
        );
      }
      return row;
    });
    const ak = o.ax === 'x' ? 0 : o.ax === 'z' ? 2 : 1,
      asc = rings[rings.length - 1].c[ak] >= rings[0].c[ak];
    let flip = o.ax === 'z' ? false : true;
    if (!asc) flip = !flip;
    this.grid(rows, {
      wrap: 1,
      flip: flip,
      wf: o.w ? (j) => rings[j].w : null,
      cf: o.cf || (rings[0].col ? (j) => rings[j].col : null),
    });
    if (o.cap)
      for (const [j, sgn] of [
        [0, -1],
        [rings.length - 1, 1],
      ]) {
        if (o.cap === 2 && j === 0) continue;
        const r = rings[j],
          row = rows[j];
        const ax = o.ax === 'x' ? [sgn, 0, 0] : o.ax === 'z' ? [0, 0, sgn] : [0, sgn, 0];
        const up =
          rings[rings.length - 1].c[o.ax === 'x' ? 0 : o.ax === 'z' ? 2 : 1] >
          rings[0].c[o.ax === 'x' ? 0 : o.ax === 'z' ? 2 : 1]
            ? 1
            : -1;
        const n = ax.map((v) => v * up),
          c0 = this.v(...r.c, ...n, 0.5, 0.5, r.col || this.col, r.w || this.w);
        for (const q of row) this.v(q[0], q[1], q[2], ...n, 0.5, 0.5, r.col || this.col, r.w || this.w);
        for (let i = 0; i < sg; i++) {
          const A = row[i],
            B = row[i + 1],
            x1 = A[0] - r.c[0],
            y1 = A[1] - r.c[1],
            z1 = A[2] - r.c[2],
            x2 = B[0] - r.c[0],
            y2 = B[1] - r.c[1],
            z2 = B[2] - r.c[2];
          const d = (y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2];
          d > 0 ? this.i.push(c0, c0 + 1 + i, c0 + 2 + i) : this.i.push(c0, c0 + 2 + i, c0 + 1 + i);
        }
      }
    return this;
  }
  tube(pts, r, sg = 8, cap = 1) {
    // swept tube along points; r is number or fn(t)
    const n = pts.length,
      rows = [];
    let up = [0, 1, 0];
    for (let k = 0; k < n; k++) {
      const a = pts[Math.max(0, k - 1)],
        b = pts[Math.min(n - 1, k + 1)];
      let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l = Math.hypot(...d) || 1;
      d = d.map((v) => v / l);
      if (Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.95)
        up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
      const sl = Math.hypot(...s) || 1;
      s = s.map((v) => v / sl);
      const q = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]],
        R = typeof r === 'function' ? r(k / (n - 1)) : r,
        row = [];
      for (let i = 0; i <= sg; i++) {
        const t = (i / sg) * TAU,
          c = Math.cos(t) * R,
          e = Math.sin(t) * R;
        row.push([
          pts[k][0] + s[0] * c + q[0] * e,
          pts[k][1] + s[1] * c + q[1] * e,
          pts[k][2] + s[2] * c + q[2] * e,
          i / sg,
          k / (n - 1),
        ]);
      }
      rows.push(row);
    }
    this.grid(rows, { wrap: 1 });
    if (cap)
      for (const k of [0, n - 1])
        this.sph(
          ...pts[k],
          typeof r === 'function' ? r(k / (n - 1)) : r,
          typeof r === 'function' ? r(k / (n - 1)) : r,
          typeof r === 'function' ? r(k / (n - 1)) : r,
          Math.max(6, sg),
          4,
        );
    return this;
  }
  lathe(pf, sg = 20, cx = 0, cy = 0, cz = 0) {
    const rows = pf.map(([r, y], j) => {
      const row = [];
      for (let i = 0; i <= sg; i++) {
        const t = (i / sg) * TAU;
        row.push([cx + Math.cos(t) * r, cy + y, cz + Math.sin(t) * r, i / sg, j / (pf.length - 1)]);
      }
      return row;
    });
    return this.grid(rows, { wrap: 1, flip: 1 });
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    if (this.si) {
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(this.si), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(this.sw), 4));
    }
    const V = this.p.length / 3;
    g.setIndex(new THREE.BufferAttribute(V > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}
