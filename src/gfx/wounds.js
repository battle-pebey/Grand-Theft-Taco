'use strict';
/* =====================================================================
   Wounds on people. A wound is a small patch cut out of the person's own surface where the bullet went in, moved by the
   same bones, so it lies flat on skin and clothes and bends with them. Each bullet leaves a torn hole and the blood
   that soaks outwards from it. combat.js says who was hit and where (p.wnd); actions.js calls RChar.wound.
   ===================================================================== */
const WND = { mat: null, skin: new Map(), geo: new WeakMap(), max: 12 };
/* the pictures: everything is drawn on a clear 256 px square whose edge stays empty */
function woundTex(seed, f) {
  const c = mk(256, 256),
    g = c.getContext('2d');
  f(g, mulberry(seed));
  const t = ctex(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
/* an uneven closed outline around the middle */
function ragged(g, r, x, y, R, rough, n = 46) {
  const k = [r() * TAU, r() * TAU, r() * TAU];
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      d =
        R *
        (1 +
          rough * (0.5 * Math.sin(a * 2 + k[0]) + 0.35 * Math.sin(a * 5 + k[1]) + 0.3 * Math.sin(a * 9 + k[2])) +
          (r() - 0.5) * rough * 0.5);
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
}
const WOUND_PIC = {
  // a hole in cloth: dark inside, loose threads, a wet rim
  cloth(g, r) {
    g.fillStyle = 'rgba(46,4,4,.8)';
    g.filter = 'blur(7px)';
    ragged(g, r, 128, 128, 62, 0.35);
    g.fill();
    g.filter = 'blur(1px)';
    g.fillStyle = '#1d0303';
    ragged(g, r, 128, 128, 42, 0.4);
    g.fill();
    for (let i = 0; i < 30; i++) {
      const a = r() * TAU,
        d = 32 + r() * 12,
        l = 7 + r() * 17;
      g.strokeStyle = pick2(r, ['rgba(70,16,14,.9)', 'rgba(30,5,5,.95)', 'rgba(112,40,36,.7)']);
      g.lineWidth = 1 + r() * 2;
      g.beginPath();
      g.moveTo(128 + Math.cos(a) * d, 128 + Math.sin(a) * d);
      g.lineTo(128 + Math.cos(a + 0.25) * (d + l), 128 + Math.sin(a + 0.25) * (d + l));
      g.stroke();
    }
    g.fillStyle = '#060101';
    ragged(g, r, 129, 130, 30, 0.35);
    g.fill();
    g.fillStyle = 'rgba(130,14,12,.55)';
    ragged(g, r, 120, 143, 9, 0.5);
    g.fill();
  },
  // a hole in skin: bruised around it, a scraped red ring, raised edge, dark middle
  skin(g, r) {
    g.filter = 'blur(12px)';
    g.fillStyle = 'rgba(92,20,34,.55)';
    ragged(g, r, 128, 128, 74, 0.25);
    g.fill();
    g.filter = 'blur(3px)';
    g.fillStyle = 'rgba(122,18,14,.95)';
    ragged(g, r, 128, 128, 45, 0.25);
    g.fill();
    g.filter = 'blur(2px)';
    g.strokeStyle = 'rgba(206,104,86,.65)';
    g.lineWidth = 5;
    ragged(g, r, 126, 124, 39, 0.22);
    g.stroke();
    g.filter = 'blur(1px)';
    g.fillStyle = '#3c0505';
    ragged(g, r, 128, 128, 33, 0.3);
    g.fill();
    g.fillStyle = '#080101';
    ragged(g, r, 129, 130, 23, 0.3);
    g.fill();
  },
  // blood soaked into cloth: darkest in the middle, a slightly darker tide mark, and a longer stain downwards
  soak(g, r) {
    const lobe = (R, c, b) => {
      g.filter = `blur(${b}px)`;
      g.fillStyle = c;
      ragged(g, r, 128, 104, R, 0.28);
      g.fill();
      for (let i = 0; i < 5; i++) {
        const x = 128 + (r() - 0.5) * R * 1.1,
          l = R * (0.7 + r() * 1.1);
        ragged(g, r, x, 104 + l * 0.5, R * (0.22 + r() * 0.2), 0.3);
        g.fill();
        g.fillRect(x - R * 0.06, 104, R * 0.12, l * (0.9 + r() * 0.7));
      }
    };
    lobe(66, 'rgba(118,9,9,.72)', 5);
    lobe(52, 'rgba(98,5,5,.72)', 7);
    lobe(30, 'rgba(62,3,3,.7)', 9);
    g.filter = 'none';
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU,
        d = 62 + r() * 46;
      g.fillStyle = 'rgba(104,8,8,.8)';
      g.beginPath();
      g.arc(128 + Math.cos(a) * d, 112 + Math.sin(a) * d, 0.8 + r() * 2.6, 0, TAU);
      g.fill();
    }
  },
  // blood on bare skin does not soak in: it runs down in thin lines
  run(g, r) {
    g.lineCap = 'round';
    g.filter = 'blur(1.2px)';
    g.fillStyle = 'rgba(96,6,6,.9)';
    ragged(g, r, 128, 46, 17, 0.4);
    g.fill();
    for (const [x0, l, w] of [
      [0, 176, 8],
      [-9, 96, 5],
      [8, 124, 5.5],
      [13, 52, 3.5],
    ]) {
      let x = 128 + x0;
      g.strokeStyle = 'rgba(92,5,5,.9)';
      for (let y = 46; y < 46 + l; y += 7) {
        const nx = x + (r() - 0.5) * 4.5;
        g.lineWidth = w * (1 - ((y - 46) / l) * 0.45);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(nx, y + 7);
        g.stroke();
        x = nx;
      }
      g.fillStyle = 'rgba(74,3,3,.95)';
      g.beginPath();
      g.ellipse(x, 46 + l, w * 0.62, w * 0.95, 0, 0, TAU);
      g.fill();
    }
  },
  // a blade: a long thin opening
  cut(g, r) {
    const slit = (w, c, b) => {
      g.filter = `blur(${b}px)`;
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(26, 148);
      g.quadraticCurveTo(128, 112 - w, 230, 104);
      g.quadraticCurveTo(128, 118 + w, 26, 148);
      g.fill();
    };
    slit(34, 'rgba(96,10,10,.6)', 6);
    slit(17, 'rgba(112,12,10,.95)', 2);
    slit(7, '#1a0202', 1);
  },
  // a fist: a bruise that breaks the skin only a little
  bruise(g, r) {
    g.filter = 'blur(20px)';
    g.fillStyle = 'rgba(92,28,62,.5)';
    ragged(g, r, 128, 128, 68, 0.3);
    g.fill();
    g.fillStyle = 'rgba(122,22,34,.5)';
    ragged(g, r, 120, 122, 36, 0.3);
    g.fill();
    g.filter = 'blur(1px)';
    g.strokeStyle = 'rgba(112,12,12,.7)';
    for (let i = 0; i < 9; i++) {
      const x = 102 + r() * 42,
        y = 104 + r() * 36;
      g.lineWidth = 1 + r() * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 7 + r() * 13, y + 2 + r() * 5);
      g.stroke();
    }
  },
};
function woundMat(kind, n) {
  WND.mat = WND.mat || {};
  const k = kind + n;
  if (WND.mat[k]) return WND.mat[k];
  const wet = kind === 'run' || kind === 'skin' || kind === 'cut';
  const top = kind !== 'soak' && kind !== 'run' && kind !== 'bruise';
  const map = woundTex(31 + n * 17 + kind.length, WOUND_PIC[kind]);
  return (WND.mat[k] = new THREE.MeshStandardMaterial({
    map,
    skinning: true,
    transparent: true,
    depthWrite: false,
    color: kind === 'bruise' ? 0xffffff : 0x9a8a8a,
    roughness: wet ? 0.35 : 0.9,
    metalness: 0,
    envMapIntensity: wet ? 0.3 : 0.1,
    polygonOffset: true,
    polygonOffsetFactor: top ? -4 : -2,
    polygonOffsetUnits: top ? -8 : -4,
  }));
}
/* is the surface bare skin here? Reads the colour of the person's own picture at that spot. */
function bareSkin(mesh, u, v) {
  const img = mesh.material.map && mesh.material.map.image;
  if (!img) return false;
  let d = WND.skin.get(img);
  if (!d) {
    const c = mk(128, 128),
      g = c.getContext('2d');
    g.drawImage(img, 0, 0, 128, 128);
    d = g.getImageData(0, 0, 128, 128).data;
    WND.skin.set(img, d);
  }
  const at = (q) => Math.floor((((q % 1) + 1) % 1) * 127.99),
    i = (at(mesh.material.map.flipY ? 1 - v : v) * 128 + at(u)) * 4,
    r = d[i],
    gr = d[i + 1],
    b = d[i + 2];
  // skin of any tone is a warm hue: red over green over blue, in fairly fixed steps
  return r > 45 && r > gr * 1.12 && gr > b * 1.02 && r < gr * 2.1 && r - b > 18;
}
const _wv = new THREE.Vector3(),
  _wn = new THREE.Vector3(),
  _wT = new THREE.Vector3(),
  _wB = new THREE.Vector3(),
  _wD = new THREE.Vector3(),
  _wO = new THREE.Vector3(),
  _wC = new THREE.Vector3(),
  _wN = new THREE.Vector3();
/* a model file may store its numbers as small integers; this gives the real ones */
function plain(at) {
  const a = at.isInterleavedBufferAttribute ? at.data.array : at.array,
    k = at.normalized
      ? { 1: a instanceof Int8Array ? 127 : 255, 2: a instanceof Int16Array ? 32767 : 65535 }[a.BYTES_PER_ELEMENT] || 1
      : 1,
    n = at.itemSize,
    out = new Float32Array(at.count * n),
    f = ['getX', 'getY', 'getZ', 'getW'];
  for (let i = 0; i < at.count; i++) for (let j = 0; j < n; j++) out[i * n + j] = at[f[j]](i) / k;
  return out;
}
function plainGeo(g) {
  if (!WND.geo.has(g)) {
    const o = {};
    for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) o[k] = plain(g.attributes[k]);
    WND.geo.set(g, o);
  }
  return WND.geo.get(g);
}
/* where every point of a skinned mesh is right now, in the world: [x, y, z, ...] */
function posedPoints(m) {
  const g = plainGeo(m.geometry),
    n = g.position.length / 3,
    out = new Float32Array(n * 3),
    S = m.skeleton,
    M = S.bones.map((b, i) =>
      new THREE.Matrix4().multiplyMatrices(b.matrixWorld, S.boneInverses[i]).multiply(m.bindMatrix),
    );
  for (let i = 0; i < n; i++) {
    let x = 0,
      y = 0,
      z = 0;
    for (let j = i * 4; j < i * 4 + 4; j++) {
      const w = g.skinWeight[j];
      if (!w) continue;
      _wv.fromArray(g.position, i * 3).applyMatrix4(M[g.skinIndex[j]]);
      x += _wv.x * w;
      y += _wv.y * w;
      z += _wv.z * w;
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}
/* lay a patch over the mesh it was cut from, or over the same mesh of a copy of the model */
function stick(m, geo, mat) {
  const d = new THREE.SkinnedMesh(geo, mat);
  d.position.copy(m.position);
  d.quaternion.copy(m.quaternion);
  d.scale.copy(m.scale);
  d.bind(m.skeleton, m.bindMatrix);
  d.userData.wound = true;
  d.frustumCulled = false;
  d.receiveShadow = true;
  d.renderOrder = mat.polygonOffsetFactor < -3 ? 3 : 2;
  m.parent.add(d);
  return d;
}
/* cut a square patch of side 2R around C, seen along -N with T to the right and B up, out of the meshes it touches */
function cutPatch(list, R, off, mat) {
  const made = [];
  for (const { m, i, P3 } of list) {
    const g = m.geometry,
      ix = g.index,
      n = ix.count,
      pos = [],
      nor = [],
      uv = [],
      si = [],
      sw = [],
      A = plainGeo(g),
      u = [0, 0, 0],
      v = [0, 0, 0];
    for (let t = 0; t < n; t += 3) {
      let near = false,
        deep = true;
      const id = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
      for (let j = 0; j < 3; j++) {
        const i = id[j] * 3;
        _wv.set(P3[i], P3[i + 1], P3[i + 2]).sub(_wC);
        u[j] = _wv.dot(_wT) / (2 * R) + 0.5;
        v[j] = (_wv.dot(_wB) + off * R) / (2 * R) + 0.5;
        if (Math.abs(_wv.dot(_wN)) < R * 0.8 + 0.6) deep = false;
      }
      if (deep) continue;
      near = Math.min(...u) < 1 && Math.max(...u) > 0 && Math.min(...v) < 1 && Math.max(...v) > 0;
      if (!near) continue;
      // only the side that faces the bullet
      const a = id[0] * 3,
        b = id[1] * 3,
        c = id[2] * 3;
      _wv.set(P3[b] - P3[a], P3[b + 1] - P3[a + 1], P3[b + 2] - P3[a + 2]);
      _wn.set(P3[c] - P3[a], P3[c + 1] - P3[a + 1], P3[c + 2] - P3[a + 2]);
      if (_wv.cross(_wn).normalize().dot(_wN) < -0.05) continue;
      for (let j = 0; j < 3; j++) {
        const i = id[j];
        for (let c2 = 0; c2 < 3; c2++) {
          pos.push(A.position[i * 3 + c2]);
          nor.push(A.normal[i * 3 + c2]);
        }
        uv.push(u[j], v[j]);
        for (let c2 = 0; c2 < 4; c2++) {
          si.push(A.skinIndex[i * 4 + c2]);
          sw.push(A.skinWeight[i * 4 + c2]);
        }
      }
    }
    if (!pos.length) continue;
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    q.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    q.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    const d = stick(m, q, mat);
    d.userData.i = i;
    made.push(d);
  }
  return made;
}
Object.assign(RChar.prototype, {
  /* q = { zone, ang, kind: 'shot' | 'cut' | 'bruise', dx, dy, h, big }: where the line of the bullet passed, from the
     middle of the person, in world units. Only the nearest surface along that line is marked. */
  wound(q, lying) {
    const list = (this.wnds = this.wnds || []);
    // the same person drawn again after being out of sight: their patches still fit, whatever pose they are in now
    if (q.cut && q.cut.model === RB.map[this.L]) {
      const bodies = this.bodies(),
        w = { parts: [], t: 99, grow: null };
      for (const c of q.cut.list) w.parts.push(stick(bodies[c.i], c.geo, c.mat));
      list.push(w);
      return;
    }
    const hid = this.bone.Head && this.bone.Head.scale.x < 0.5;
    if (hid) this.head(true); // first person leaves the head out
    this.g.updateMatrixWorld(true);
    const skins = this.bodies().map((m, i) => ({ m, i, P3: posedPoints(m) }));
    this.g.getWorldPosition(_wO);
    _wO.x += q.dx;
    _wO.z += q.dy;
    _wO.y += q.h;
    _wD.set(Math.cos(q.ang), 0, Math.sin(q.ang));
    if (lying) {
      // hit while nobody was looking and already on the ground: mark the side that shows
      const b = this.bone[{ head: 'Head', leg: 'L_Thigh', arm: 'R_Forearm' }[q.zone] || 'Spine1'];
      b.getWorldPosition(_wO);
      _wD.set(0, -1, 0);
    }
    // the point closest to the line, preferring the side the bullet came from
    let best = 1e9,
      hit = null,
      hi = 0;
    // somebody bent over has their face in front of their chest, so go by the part of the body that was hit
    const face = (s) => /head/i.test(s.m.material.name),
      some = skins.filter((s) => face(s) === (q.zone === 'head')),
      right = some.length ? some : skins;
    for (const s of right) {
      const a = s.P3;
      for (let i = 0; i < a.length; i += 3) {
        _wv.set(a[i], a[i + 1], a[i + 2]).sub(_wO);
        const t = _wv.dot(_wD),
          c = _wv.addScaledVector(_wD, -t).length() * 3.2 + t;
        if (c < best) {
          best = c;
          hit = s;
          hi = i / 3;
        }
      }
    }
    if (hit) {
      const a = hit.P3,
        near = (_wC.set(a[hi * 3], a[hi * 3 + 1], a[hi * 3 + 2]), _wC.clone());
      // move from that corner to where the line really goes in, if it does
      _wv.copy(_wO).sub(near);
      _wv.addScaledVector(_wD, -_wv.dot(_wD));
      if (_wv.length() < 1.1) _wC.add(_wv);
      // which way the surface faces there: the average of the triangles around it, pulled towards the gun
      _wN.copy(_wD).multiplyScalar(-0.35);
      const ix = hit.m.geometry.index;
      for (let t = 0; t < ix.count; t += 3) {
        const A = ix.getX(t) * 3,
          B = ix.getX(t + 1) * 3,
          C = ix.getX(t + 2) * 3;
        if (Math.abs(a[A] - near.x) + Math.abs(a[A + 1] - near.y) + Math.abs(a[A + 2] - near.z) > 1.6) continue;
        _wv.set(a[B] - a[A], a[B + 1] - a[A + 1], a[B + 2] - a[A + 2]);
        _wn.set(a[C] - a[A], a[C + 1] - a[A + 1], a[C + 2] - a[A + 2]);
        _wv.cross(_wn);
        if (_wv.dot(_wD) < 0) _wN.addScaledVector(_wv.normalize(), 0.3);
      }
      _wN.normalize();
      _wB.set(0, 1, 0).addScaledVector(_wN, -_wN.y);
      if (_wB.lengthSq() < 0.02) _wB.set(0, 0, 1).addScaledVector(_wN, -_wN.z);
      _wB.normalize();
      _wT.crossVectors(_wB, _wN);
      const U2 = plainGeo(hit.m.geometry).uv,
        skin = q.zone === 'head' || bareSkin(hit.m, U2[hi * 2], U2[hi * 2 + 1]),
        v = Math.floor(rnd(3)),
        w = { parts: [], t: 0, grow: null };
      const add = (kind, R, off = 0) => {
        const l = cutPatch(right, R * U, off, woundMat(kind, v));
        w.parts.push(...l);
        return l;
      };
      if (q.kind === 'bruise') add('bruise', rnd(0.055, 0.075));
      else {
        const big = q.big ? 1.5 : 1,
          r = (skin ? rnd(0.026, 0.032) : rnd(0.03, 0.037)) * big,
          // off shifts the picture so that the blood starts at the hole
          flow = skin
            ? add('run', rnd(0.06, 0.085) * big, 0.64)
            : add('soak', rnd(0.11, 0.155) * big * (q.zone === 'torso' ? 1 : 0.72), 0.19);
        w.grow = flow.map((d) => ({ uv: d.geometry.attributes.uv, a: d.geometry.attributes.uv.array.slice() }));
        w.cy = skin ? 0.82 : 0.595;
        w.fast = skin ? 1.6 : 7;
        add(q.kind === 'cut' ? 'cut' : skin ? 'skin' : 'cloth', q.kind === 'cut' ? rnd(0.06, 0.09) : r);
        woundGrow(w, 0);
      }
      q.cut = {
        model: RB.map[this.L],
        list: w.parts.map((d) => ({ i: d.userData.i, geo: d.geometry, mat: d.material })),
      };
      list.push(w);
      while (list.length > WND.max) dropWound(list.shift());
    }
    if (hid) this.head(false);
  },
  /* the parts of the model that can be marked, always in the same order */
  bodies() {
    const l = [];
    this.inner.traverse((m) => {
      if (m.isSkinnedMesh && !m.userData.wound && m.geometry.index && !m.material.transparent) l.push(m);
    });
    return l;
  },
  /* the blood spreads for a few seconds after the hit */
  bleedOn(dt) {
    for (const w of this.wnds || []) if (w.grow) woundGrow(w, dt);
  },
  unwound() {
    for (const w of this.wnds || []) dropWound(w);
    this.wnds = null;
    this.wn = 0;
  },
});
function woundGrow(w, dt) {
  w.t += dt;
  const u = Math.min(1, w.t / w.fast),
    k = 1 / lerp(0.3, 1, 1 - (1 - u) * (1 - u));
  for (const q of w.grow) {
    const o = q.uv.array;
    for (let i = 0; i < o.length; i += 2) {
      o[i] = 0.5 + (q.a[i] - 0.5) * k;
      o[i + 1] = w.cy + (q.a[i + 1] - w.cy) * k;
    }
    q.uv.needsUpdate = true;
  }
  if (u >= 1) w.grow = null;
}
function dropWound(w) {
  for (const d of w.parts) {
    if (d.parent) d.parent.remove(d);
    d.geometry.dispose(); // frees the graphics memory; it is sent again if the patch is used again
  }
}
