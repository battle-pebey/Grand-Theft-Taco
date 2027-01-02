'use strict';
/* =====================================================================
   REAL CAR MODELS: loading, paint, cutting doors and lids into one-piece models, dents.
   Model space is metres with the car's left on +X and its nose on +Z. Dents use the same space.
   ===================================================================== */
/* lampF, lampR, lampL: lamp materials that get brighter at night (see lampsUpd in cars.js) */
const CARS = { files: {}, ready: false, lampF: [], lampR: [], lampL: [] };
const CAR_PARTS = ['hood', 'trunk', 'door_fl', 'door_fr', 'door_rl', 'door_rr'];
const WHEELS = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr', 'wheel_f', 'wheel_r'];

/* ---------- loading ---------- */
CARS.load = async function (progress = () => {}) {
  if (!THREE.GLTFLoader) return;
  const loader = new THREE.GLTFLoader(),
    want = [...new Set(Object.values(REAL).flatMap((r) => (r.cop ? [r.file, r.cop] : [r.file]))), 'police_lightbar', 'taxi_sign'];
  let n = 0;
  for (const f of want) {
    try {
      const g = await new Promise((ok, no) => loader.load('models/cars/' + f + '.glb', ok, undefined, no));
      const cut = Object.values(REAL).find((r) => r.file === f && r.cut);
      this.files[f] = prepModel(f, g.scene, cut && cut.cut);
    } catch (e) {
      console.error('Car model ' + f + ' did not load, using the drawn one', e); // vehicles.js still has a stand-in
    }
    progress(++n / want.length);
  }
  for (const k in REAL) if (this.files[REAL[k].file]) VBOX[k] = { l: VM[k].l, w: VM[k].w, top: VM[k].top };
  this.ready = true;
};
const realOf = (k) => (REAL[k] && CARS.files[REAL[k].file] ? REAL[k] : null);

/* read every mesh under a node into plain float geometry, in the node's own space */
function bakeNode(node) {
  const out = [];
  node.updateMatrixWorld(true);
  // the node's own scale belongs to the packed numbers, so it is baked in and only its place and turn are taken out
  const wp = new THREE.Vector3(),
    wq = new THREE.Quaternion();
  node.matrixWorld.decompose(wp, wq, new THREE.Vector3());
  const inv = new THREE.Matrix4().compose(wp, wq, new THREE.Vector3(1, 1, 1)).invert();
  node.traverse((o) => {
    if (!o.isMesh) return;
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld),
      nm = new THREE.Matrix3().getNormalMatrix(m),
      src = o.geometry,
      P = src.attributes.position,
      N3 = src.attributes.normal,
      T = src.attributes.uv,
      n = P.count,
      p = new Float32Array(n * 3),
      q = new Float32Array(n * 3),
      t = new Float32Array(n * 2),
      v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, i);
      unquant(P, v);
      v.applyMatrix4(m).toArray(p, i * 3);
      if (N3) {
        v.fromBufferAttribute(N3, i);
        v.applyMatrix3(nm).normalize().toArray(q, i * 3);
      }
      if (T) {
        const A = T.array,
          s = !T.normalized ? 1 : A instanceof Uint8Array ? 255 : A instanceof Int16Array ? 32767 : 65535;
        t[i * 2] = T.getX(i) / s;
        t[i * 2 + 1] = T.getY(i) / s;
      }
    }
    const idx = src.index ? Array.from(src.index.array) : [...Array(n).keys()];
    out.push({ mat: o.material, p, n: q, t, i: idx });
  });
  return out;
}
/* r128 hands back the raw integers of normalised attributes */
function unquant(a, v) {
  if (!a.normalized) return;
  const A = a.array,
    k = A instanceof Int16Array ? 32767 : A instanceof Uint16Array ? 65535 : A instanceof Int8Array ? 127 : 255;
  v.divideScalar(k);
}
function toGeo(s) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(s.p instanceof Float32Array ? s.p : new Float32Array(s.p), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(s.n instanceof Float32Array ? s.n : new Float32Array(s.n), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(s.t instanceof Float32Array ? s.t : new Float32Array(s.t), 2));
  g.setIndex(s.i);
  return g;
}
/* join surfaces that use the same material: [{mat,p,n,t,i, at}] */
function joinSurfaces(list) {
  const by = new Map();
  for (const s of list) {
    let o = by.get(s.mat);
    if (!o) by.set(s.mat, (o = { mat: s.mat, p: [], n: [], t: [], i: [] }));
    const b = o.p.length / 3,
      a = s.at || [0, 0, 0];
    for (let k = 0; k < s.p.length; k += 3) o.p.push(s.p[k] + a[0], s.p[k + 1] + a[1], s.p[k + 2] + a[2]);
    for (const x of s.n) o.n.push(x);
    for (const x of s.t) o.t.push(x);
    for (const x of s.i) o.i.push(x + b);
  }
  return [...by.values()];
}
/* split a surface with a box into [inside, outside]; triangles on the border are cut cleanly */
function splitBox(s, box) {
  const mk2 = () => ({ mat: s.mat, p: [], n: [], t: [], i: [] }),
    I = mk2(),
    O = mk2();
  const planes = [];
  for (let a = 0; a < 3; a++) {
    if (box[0][a] > -90) planes.push([a, box[0][a], 1]);
    if (box[1][a] < 90) planes.push([a, box[1][a], -1]);
  }
  const V3a = (k) => [
    s.p[k * 3],
    s.p[k * 3 + 1],
    s.p[k * 3 + 2],
    s.n[k * 3],
    s.n[k * 3 + 1],
    s.n[k * 3 + 2],
    s.t[k * 2],
    s.t[k * 2 + 1],
  ];
  const put = (o, poly2) => {
    if (poly2.length < 3) return;
    const b = o.p.length / 3;
    for (const v of poly2) {
      o.p.push(v[0], v[1], v[2]);
      o.n.push(v[3], v[4], v[5]);
      o.t.push(v[6], v[7]);
    }
    for (let k = 1; k < poly2.length - 1; k++) o.i.push(b, b + k, b + k + 1);
  };
  for (let t = 0; t < s.i.length; t += 3) {
    let cur = [V3a(s.i[t]), V3a(s.i[t + 1]), V3a(s.i[t + 2])];
    for (const [a, d, sg] of planes) {
      const inn = [],
        out = [];
      for (let k = 0; k < cur.length; k++) {
        const A = cur[k],
          B = cur[(k + 1) % cur.length],
          da = (A[a] - d) * sg,
          db = (B[a] - d) * sg;
        (da >= 0 ? inn : out).push(A);
        if (da >= 0 !== db >= 0) {
          const u = da / (da - db),
            m = A.map((x, j) => x + (B[j] - x) * u);
          inn.push(m);
          out.push(m);
        }
      }
      put(O, out);
      cur = inn;
      if (cur.length < 3) break;
    }
    if (cur.length >= 3) put(I, cur);
  }
  return [I, O];
}
/* take out the flat baked-in seats and dashboard: cabin() draws proper ones */
function gut(body, cut, B) {
  const z0 = cut.trunk ? cut.trunk[0] + 0.25 : cut.gate[2] === 'down' ? cut.door[0] - 0.2 : cut.gate[0] + 0.3,
    z1 = cut.hood[0] + 0.1,
    x = B.w / 2 - 0.17,
    y0 = cut.door[2] + 0.06,
    y1 = B.h - 0.14;
  for (const s of body) {
    if (s.mat.name === 'glass') continue;
    const keep = [];
    for (let t = 0; t < s.i.length; t += 3) {
      const P = [0, 1, 2].map((k) => s.i[t + k] * 3),
        V = P.map((q) => [s.p[q], s.p[q + 1], s.p[q + 2]]),
        mid = (a) => (V[0][a] + V[1][a] + V[2][a]) / 3,
        hit = (q) => Math.abs(q[0]) < x && q[1] > y0 && q[1] < y1 && q[2] > z0 && q[2] < z1,
        ux = V[1].map((e, a) => e - V[0][a]),
        uy = V[2].map((e, a) => e - V[0][a]),
        nx = ux[1] * uy[2] - ux[2] * uy[1],
        ny = ux[2] * uy[0] - ux[0] * uy[2],
        nz = ux[0] * uy[1] - ux[1] * uy[0],
        flat = Math.abs(ny) > 0.75 * Math.hypot(nx, ny, nz) && V.every((q) => q[1] < y1 - 0.1 && q[2] < z1 + 0.05);
      // small pieces wholly inside, and the big flat sheets that close the cab off at window height
      const inside = V.every(hit) || (flat && hit([mid(0), mid(1), mid(2)]));
      if (!inside) keep.push(s.i[t], s.i[t + 1], s.i[t + 2]);
    }
    s.i = keep;
  }
}
/* Cut a one-piece body into doors, hood and trunk. cut = {door:[z0,z1,y0,y1], trunk|gate:[z,y,how], hood:[z,y]} */
function cutBody(body, cut, B) {
  let rest = body;
  const nodes = {};
  const take = (name, box, pivot, how) => {
    const mine = [],
      left = [];
    for (const s of rest) {
      const [a, b] = splitBox(s, box);
      if (a.i.length) mine.push(a);
      if (b.i.length) left.push(b);
    }
    if (!mine.length) return;
    rest = left;
    for (const s of mine)
      for (let k = 0; k < s.p.length; k += 3) {
        s.p[k] -= pivot[0];
        s.p[k + 1] -= pivot[1];
        s.p[k + 2] -= pivot[2];
      }
    nodes[name] = { at: pivot, s: mine, how, two: true };
  };
  const far = 99,
    [z0, z1, y0, y1] = cut.door,
    wx = B.w / 2,
    in_ = wx * 0.62;
  take('door_fl', [[in_, y0, z0], [far, y1, z1]], [wx - 0.06, 0.8, z1]);
  take('door_fr', [[-far, y0, z0], [-in_, y1, z1]], [-wx + 0.06, 0.8, z1]);
  if (cut.trunk) {
    const [z, y] = cut.trunk;
    take('trunk', [[-wx * 0.84, y, -far], [wx * 0.84, far, z]], [0, B.deck ? B.deck(z) : y + 0.12, z]);
  } else if (cut.gate) {
    const [z, y, how] = cut.gate,
      x = wx * (how === 'down' ? 0.84 : 0.86),
      top = how === 'down' ? far : B.h * 0.93;
    take(
      'trunk',
      [[-x, y, -far], [x, top, z]],
      how === 'side' ? [-x, y, z] : how === 'down' ? [0, y, z - 0.1] : [0, top, z],
      how || 'gate',
    );
  }
  const [hz, hy] = cut.hood;
  take('hood', [[-wx * 0.82, hy, hz], [wx * 0.82, far, B.l / 2 - 0.18]], [0, hy + 0.1, hz]);
  nodes.body = { at: [0, 0, 0], s: rest };
  return nodes;
}
/* move a part's origin to where it hinges: doors at the front edge, hood at the back, trunk at its front top edge */
function hinge(o, n) {
  const a = [1e9, 1e9, 1e9],
    b = [-1e9, -1e9, -1e9];
  for (const s of o.s)
    for (let i = 0; i < s.p.length; i++) {
      a[i % 3] = Math.min(a[i % 3], s.p[i]);
      b[i % 3] = Math.max(b[i % 3], s.p[i]);
    }
  const d = n.startsWith('door') ? [n.endsWith('l') ? b[0] - 0.1 : a[0] + 0.1, (a[1] + b[1]) / 2, b[2]] : n === 'hood' ? [0, b[1], a[2]] : [0, b[1], b[2]];
  for (const s of o.s) for (let i = 0; i < s.p.length; i++) s.p[i] -= d[i % 3];
  for (let i = 0; i < 3; i++) o.at[i] += d[i];
}
function prepModel(file, scene, cut) {
  scene.updateMatrixWorld(true);
  const root = scene.getObjectByName(file) || scene.children[0] || scene,
    nodes = {},
    light = file.startsWith('traffic_');
  const named = ['body', 'rotor', 'steering_wheel', ...CAR_PARTS, ...WHEELS];
  let any = false;
  for (const n of named) {
    const o = scene.getObjectByName(n);
    if (!o) continue;
    any = true;
    const at = new THREE.Vector3();
    o.getWorldPosition(at);
    const q = new THREE.Quaternion();
    o.getWorldQuaternion(q);
    nodes[n] = { at: at.toArray(), q, s: joinSurfaces(bakeNode(o)) };
    if (CAR_PARTS.includes(n)) hinge(nodes[n], n);
  }
  if (!any) nodes.body = { at: [0, 0, 0], s: joinSurfaces(bakeNode(root)) };
  for (const n in nodes)
    for (const s of nodes[n].s) {
      if (light && s.mat.map && /paint/.test(s.mat.name) && !s.mat.userData.masked) maskPaint(s.mat);
    }
  const T = { file, light, nodes };
  if (light && cut) {
    const b = nodes.body;
    for (const s of b.s)
      for (let k = 0; k < s.p.length; k += 3) for (let a = 0; a < 3; a++) s.p[k + a] += b.at[a];
    const spec = Object.values(REAL).find((r) => r.file === file),
      B = { l: spec.l, w: spec.w, h: spec.h };
    gut(b.s, cut, B);
    Object.assign(nodes, cutBody(b.s, cut, B));
  }
  // seams open: the cut edges of one-piece cars are paper thin, so show both sides
  for (const n in nodes) nodes[n].g = nodes[n].s.map((s) => ({ mat: s.mat, geo: toGeo(s), name: s.mat.name }));
  // one merged copy for the distance: same look, a third of the draw calls
  const all = [];
  for (const n of ['body', ...CAR_PARTS, 'steering_wheel', 'rotor'])
    if (nodes[n]) for (const s of nodes[n].s) if (!nodes[n].q || n !== 'steering_wheel') all.push({ ...s, at: nodes[n].at });
  T.far = joinSurfaces(all).map((s) => ({ mat: s.mat, geo: toGeo(s), name: s.mat.name }));
  for (const n in nodes) delete nodes[n].s;
  return T;
}
/* The one-piece cars have their colour baked into the texture. Turn the painted parts grey and remember where they
   are (in the alpha channel), so the same car can come in any colour while lamps, trim and badges keep theirs. */
function maskPaint(mat) {
  mat.userData.masked = 1;
  const img = mat.map.image,
    S = Math.min(1024, img.width),
    c = mk(S, S),
    g = c.getContext('2d');
  g.drawImage(img, 0, 0, S, S);
  const d = g.getImageData(0, 0, S, S).data,
    hist = new Map();
  const key = (r, a, b) => ((r >> 4) << 8) | ((a >> 4) << 4) | (b >> 4);
  for (let i = 0; i < d.length; i += 16) {
    const m = Math.max(d[i], d[i + 1], d[i + 2]);
    if (m < 14) continue;
    const k = key(d[i], d[i + 1], d[i + 2]);
    hist.set(k, (hist.get(k) || 0) + 1);
  }
  let best = 0,
    bn = 0;
  for (const [k, n] of hist) if (n > bn) ((bn = n), (best = k));
  const D = [((best >> 8) & 15) * 16 + 8, ((best >> 4) & 15) * 16 + 8, (best & 15) * 16 + 8],
    lum = (r, a, b) => r * 0.3 + a * 0.59 + b * 0.11,
    dl = Math.max(8, lum(...D)),
    len = Math.hypot(...D) || 1,
    out = new Uint8Array(d.length);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i],
      a = d[i + 1],
      b = d[i + 2],
      l = lum(r, a, b),
      q = Math.hypot(r, a, b) || 1,
      same = (r * D[0] + a * D[1] + b * D[2]) / (q * len), // 1 when the hue matches
      k = smooth(0.965, 0.99, same) * smooth(0.3, 0.55, l / dl) * (1 - smooth(1.9, 2.6, l / dl)),
      w = clamp((l / dl) * 200, 0, 255);
    out[i] = lerp(r, w, k);
    out[i + 1] = lerp(a, w, k);
    out[i + 2] = lerp(b, w, k);
    out[i + 3] = k * 255;
  }
  const t = new THREE.DataTexture(out, S, S, THREE.RGBAFormat);
  t.encoding = THREE.sRGBEncoding;
  t.flipY = false;
  t.wrapS = mat.map.wrapS;
  t.wrapT = mat.map.wrapT;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = GFX.aniso || 4;
  t.needsUpdate = true;
  mat.map = t;
}

/* ---------- materials ---------- */
const CMAT = {};
/* finishes sold in the garage: [roughness, metalness, clearcoat, environment strength] */
const FINISH = {
  gloss: [0.38, 0.1, 1, 1],
  metallic: [0.3, 0.62, 1, 1.15],
  matte: [0.82, 0.05, 0, 0.5],
  satin: [0.55, 0.35, 0.25, 0.8],
  chrome: [0.04, 1, 1, 1.7],
};
function carMat(src, name, v, o = {}) {
  const col = o.col || v.col,
    fin = (v.mod && v.mod.finish) || 'metallic',
    tint = (v.mod && v.mod.tint) || 0,
    isPaint = name === 'paint',
    isGlass = name === 'glass',
    k =
      src.uuid +
      (isPaint ? col + fin : '') +
      (isGlass ? (o.frost ? 'f' : tint) : '') +
      (o.dent ? 'd' : '') +
      (o.two ? '2' : '') +
      (o.rim || '') +
      (o.wash || '') +
      (o.brake ? 'b' : '');
  if (CMAT[k]) return CMAT[k];
  let m;
  if (isPaint) {
    const [r, mt, cc, env] = FINISH[fin] || FINISH.metallic;
    m = new THREE.MeshPhysicalMaterial({
      map: src.map || null,
      normalMap: src.normalMap || null,
      roughness: r,
      metalness: mt,
      clearcoat: cc,
      clearcoatRoughness: 0.1,
      envMapIntensity: env,
    });
    m.color.setRGB(...lin(col));
    if (src.userData.masked) tintByAlpha(m);
  } else if (isGlass) {
    m = new THREE.MeshPhysicalMaterial({
      color: o.frost ? 0xcfd8d8 : 0x0a0f12,
      roughness: o.frost ? 0.75 : 0.05,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: o.frost ? 0.5 : [0.38, 0.6, 0.78, 0.93][tint],
      envMapIntensity: 1.5,
      depthWrite: false,
      side: o.frost ? THREE.DoubleSide : THREE.FrontSide,
    });
    if (o.frost) m.map = crackTex();
  } else {
    m = src.clone();
    if (o.wash) m.color.setRGB(...lin(o.wash)); // army colours over a civilian model
    if (m.envMapIntensity !== undefined) m.envMapIntensity = 0.9;
    if (name === 'taillight') {
      m.emissive = new THREE.Color(1, 0.02, 0.01);
      m.emissiveIntensity = o.brake ? 2.6 : 0.25;
      if (!o.brake) CARS.lampR.push(m);
    }
    if (name === 'headlight') {
      m.emissive = new THREE.Color(1, 0.93, 0.8);
      m.emissiveIntensity = 0.2;
      CARS.lampF.push(m);
    }
    if (name === 'lights' && m.map) {
      m.emissive = new THREE.Color(1, 1, 1);
      m.emissiveMap = m.map;
      m.emissiveIntensity = o.brake ? 1.1 : 0.15;
      if (!o.brake) CARS.lampL.push(m);
    }
    if (o.rim) {
      m.color.set(o.rim);
      m.metalness = 0.9;
      m.roughness = 0.25;
    }
  }
  m.name = name;
  if (o.dent) m.vertexColors = true;
  if (o.two) m.side = THREE.DoubleSide;
  return (CMAT[k] = m);
}
function tintByAlpha(m) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( vec3( 1.0 ), opacity );')
      .replace(
        '#include <map_fragment>',
        `vec4 tx = mapTexelToLinear( texture2D( map, vUv ) );
        diffuseColor.rgb = mix( tx.rgb, diffuse * tx.r * 1.75, tx.a );`,
      )
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n diffuseColor.a = opacity;');
  };
  m.customProgramCacheKey = () => 'cartint';
}
let _crack = null;
function crackTex() {
  if (_crack) return _crack;
  const c = mk(256, 256),
    g = c.getContext('2d'),
    r = mulberry(5);
  g.fillStyle = '#9fb0b2';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(255,255,255,.9)';
  for (let k = 0; k < 7; k++) {
    const x = r() * 256,
      y = r() * 256;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + r() * 0.3;
      g.lineWidth = 0.6 + r();
      g.beginPath();
      g.moveTo(x, y);
      let px = x,
        py = y;
      for (let j = 0; j < 5; j++) {
        px += Math.cos(a + r() * 0.5) * 18;
        py += Math.sin(a + r() * 0.5) * 18;
        g.lineTo(px, py);
      }
      g.stroke();
    }
  }
  _crack = ctex(c);
  _crack.wrapS = _crack.wrapT = THREE.RepeatWrapping;
  return _crack;
}
let _char = null;
const charMat = () =>
  _char ||
  (_char = new THREE.MeshStandardMaterial({
    color: 0x0b0908,
    roughness: 0.96,
    metalness: 0.15,
    envMapIntensity: 0.25,
    side: THREE.DoubleSide,
  }));

/* ---------- dents ----------
   Each dent pushes nearby vertices along its direction, with some noise so the metal looks crumpled, and scrapes
   the paint. base = the untouched geometry, at = where this part sits on the car. */
function dentGeo(base, at, dents, prev) {
  const P0 = base.attributes.position.array,
    N0 = base.attributes.normal.array,
    n = P0.length / 3;
  let hitAny = false;
  for (const d of dents) {
    if (!base.boundingSphere) base.computeBoundingSphere();
    const c = base.boundingSphere.center,
      q = Math.hypot(c.x + at[0] - d.x, c.y + at[1] - d.y, c.z + at[2] - d.z);
    if (q < base.boundingSphere.radius + d.r) hitAny = true;
  }
  if (!hitAny) return prev || null;
  const g = prev || base.clone(),
    P1 = g.attributes.position.array,
    N1 = g.attributes.normal.array;
  let C = g.attributes.color;
  if (!C) g.setAttribute('color', (C = new THREE.BufferAttribute(new Float32Array(n * 3), 3)));
  const col = C.array,
    had = base.attributes.color;
  for (let i = 0; i < n; i++) {
    const x = P0[i * 3] + at[0],
      y = P0[i * 3 + 1] + at[1],
      z = P0[i * 3 + 2] + at[2];
    let dx = 0,
      dy = 0,
      dz = 0,
      s = 0;
    for (const d of dents) {
      const ex = x - d.x,
        ey = (y - d.y) * 0.75,
        ez = z - d.z,
        q = Math.sqrt(ex * ex + ey * ey + ez * ez);
      if (q > d.r) continue;
      const w = 1 - q / d.r,
        k = w * w * (3 - 2 * w),
        // folds: same spot on neighbouring panels gets the same push, so no gaps open up
        f = vn(x * 7 + 40, (y + z) * 7 + 40, 3) - 0.5,
        m = d.d * k * (0.8 + f * 1.1);
      dx += d.nx * m + f * d.d * 0.35 * k;
      dy += (f - 0.25) * d.d * 0.5 * k;
      dz += d.nz * m + (vn((x + y) * 6 + 20, z * 6 + 60, 7) - 0.5) * d.d * 0.35 * k;
      s = Math.max(s, k * Math.min(1, d.d * 4.5));
    }
    P1[i * 3] = P0[i * 3] + dx;
    P1[i * 3 + 1] = P0[i * 3 + 1] + dy;
    P1[i * 3 + 2] = P0[i * 3 + 2] + dz;
    const j = s * 0.9;
    let a = N0[i * 3] + (vn(y * 11 + 9, z * 11 + 70, 11) - 0.5) * j * 1.7,
      b = N0[i * 3 + 1] + (vn(x * 11 + 50, z * 11 + 70, 13) - 0.5) * j * 1.7,
      c = N0[i * 3 + 2] + (vn(x * 11 + 50, y * 11 + 9, 17) - 0.5) * j * 1.7;
    const l = Math.hypot(a, b, c) || 1;
    N1[i * 3] = a / l;
    N1[i * 3 + 1] = b / l;
    N1[i * 3 + 2] = c / l;
    const sc = 1 - s * (0.3 + 0.55 * vn(x * 18 + 30, (y + z) * 18 + 30, 19));
    for (let q = 0; q < 3; q++) col[i * 3 + q] = (had ? had.array[i * 3 + q] : 1) * sc;
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = C.needsUpdate = true;
  return g;
}

/* ---------- interiors for the cars that come without one ---------- */
const CABIN = {};
/* the driver's door: [back, front, bottom, top] in metres */
const doorOf = (k) => (REAL[k].cut ? REAL[k].cut.door : [REAL[k].seat[2] - 0.5, REAL[k].seat[2] + 0.72, REAL[k].seat[1] - 0.4, REAL[k].seat[1] + 1]);
function cabin(k) {
  if (CABIN[k]) return CABIN[k];
  const R = REAL[k],
    [sx, sy, sz] = R.seat,
    b = new GB(),
    W2 = R.w / 2 - 0.1,
    [d0, d1, dy0] = doorOf(k),
    seats = R.w < 1.7 ? 0.42 : 0.48,
    dash = d1 - 0.02,
    belt = sy + 0.38,
    cA = '#1b1c1f',
    cB = k === 'lowrider' ? '#6a1630' : k === 'taxi' ? '#3a3026' : '#2c2a29';
  b.color('#101113').box(0, dy0 + 0.02, (d0 + d1) / 2 - 0.35, W2 * 2, 0.05, d1 - d0 + 1.3);
  const seat = (x, z, w) => {
    b.color(cB).rbox(x, sy - 0.05, z + 0.08, w, 0.17, 0.52, 0.4, 7);
    b.with(M4.mul(M4.t(x, sy + 0.3, z - 0.2), M4.rx(-0.2)), () => {
      b.rbox(0, 0, 0, w, 0.66, 0.15, 0.4, 7);
      b.color(cA).rbox(0, 0.42, 0, w * 0.55, 0.17, 0.1, 0.5, 6);
    });
  };
  seat(sx, sz, seats);
  seat(-sx, sz, seats);
  if (k !== 'pickup' && k !== 'exotico' && R.l > 3.9) seat(0, sz - 0.88, W2 * 1.8);
  // dashboard with a hood over the dials, centre console, screen, pedals
  b.color(cA).rbox(0, belt - 0.03, dash + 0.12, W2 * 2, 0.24, 0.52, 0.35, 8);
  b.color('#141518').rbox(sx, belt + 0.1, dash + 0.02, 0.36, 0.1, 0.26, 0.5, 7);
  b.color('#232428').box(0, sy - 0.02, (sz + dash) / 2 + 0.02, 0.2, 0.2, dash - sz - 0.1);
  b.color([0.08, 0.16, 0.22]).box(0, belt - 0.02, dash - 0.145, 0.2, 0.12, 0.012);
  b.color([0.5, 0.52, 0.5]);
  for (const q of [-0.075, 0.075])
    b.with(M4.mul(M4.t(sx + q, belt + 0.085, dash - 0.085), M4.rx(PI / 2 - 0.3)), () => b.cyl(0, 0, 0, 0.055, 0.055, 0.012, 16));
  b.color('#d8402a');
  for (const q of [-0.075, 0.075]) b.box(sx + q, belt + 0.1, dash - 0.1, 0.005, 0.045, 0.004);
  for (const q of [-1, 1]) {
    b.color('#0c0d0e').box(q * 0.17, belt - 0.02, dash - 0.142, 0.09, 0.06, 0.012); // air vents
    b.color(cA).box(q * (W2 - 0.01), sy + 0.16, (d0 + d1) / 2, 0.05, 0.42, d1 - d0); // door cards
    b.color(cB).rbox(q * (W2 - 0.06), sy + 0.24, (d0 + d1) / 2 - 0.05, 0.09, 0.06, 0.5, 0.4, 6);
  }
  b.color('#3a3c40').box(sx - 0.08, dy0 + 0.13, dash + 0.1, 0.07, 0.1, 0.02).box(sx + 0.06, dy0 + 0.13, dash + 0.1, 0.05, 0.12, 0.02);
  b.color('#0d0d0f').cyl(0, sy + 0.08, sz + 0.34, 0.016, 0.016, 0.14, 8).sph(0, sy + 0.24, sz + 0.34, 0.03, 0.035, 0.03, 10, 7);
  if (R.x) {
    // solid model: draw the frame around the driver as well
    const top = sy + 0.98,
      fz = dash + 0.42;
    b.color('#26272b');
    for (const q of [-1, 1]) {
      b.tube([[q * W2, belt + 0.02, fz], [q * (W2 - 0.08), top, dash - 0.12]], 0.045, 8, 0);
      b.tube([[q * W2, belt, d0], [q * (W2 - 0.08), top, d0]], 0.05, 8, 0);
      b.tube([[q * (W2 - 0.08), top, dash - 0.12], [q * (W2 - 0.08), top, d0]], 0.05, 8, 0);
      // door mirrors
      b.tube([[q * (W2 + 0.04), belt + 0.12, dash], [q * (W2 + 0.2), belt + 0.2, dash]], 0.014, 6, 0);
      b.rbox(q * (W2 + 0.24), belt + 0.26, dash, 0.16, 0.26, 0.06, 0.4, 7);
    }
    b.tube([[-W2 + 0.08, top, dash - 0.12], [W2 - 0.08, top, dash - 0.12]], 0.05, 8, 0);
    b.box(0, sy + 0.2, sz - 0.62, W2 * 2, 1.5, 0.05);
    b.color('#8f8b82').box(0, top + 0.03, (d0 + dash) / 2 - 0.1, W2 * 1.85, 0.02, dash - d0 + 0.1);
    b.color('#15161a').rbox(0, top - 0.12, dash - 0.16, 0.24, 0.07, 0.03, 0.5, 6);
    return (CABIN[k] = b.geo());
  }
  const [hz, hy] = R.cut.hood; // bulkhead, so nobody looks into the nose from behind
  b.color('#0c0d0e').box(0, (dy0 + hy) / 2 + 0.04, hz + 0.02, W2 * 2, hy - dy0 + 0.1, 0.02);
  b.box(0, (belt + hy) / 2 + 0.03, (hz + dash) / 2 + 0.1, W2 * 1.96, 0.02, Math.max(0.1, hz - dash - 0.1));
  b.color('#8f8b82').box(0, R.h - 0.075, sz - 0.15, W2 * 1.35, 0.012, 1.0); // roof lining
  b.color('#15161a').rbox(0, R.h - 0.19, d1 - (R.h > 1.6 ? 0.3 : 0.42), 0.22, 0.07, 0.03, 0.5, 6); // mirror
  return (CABIN[k] = b.geo());
}
/* steering wheel for those cabins and the drawn trucks: rim in the local XY plane, column along Z */
let _sw = null;
function wheelRim() {
  if (_sw) return _sw;
  const b = new GB(),
    p = [];
  for (let i = 0; i <= 28; i++) p.push([Math.cos((i / 28) * TAU) * 0.185, Math.sin((i / 28) * TAU) * 0.185, 0]);
  b.color('#141416').tube(p, 0.016, 8, 0);
  for (const a of [0, PI, -PI / 2])
    b.tube([[Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.02], [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0]], 0.014, 6, 0);
  b.color('#1d1e22').rbox(0, 0, 0.02, 0.15, 0.12, 0.05, 0.6, 8);
  b.color('#9a9da2').sph(0, 0, -0.008, 0.016, 0.016, 0.006, 10, 6);
  return (_sw = b.geo());
}
