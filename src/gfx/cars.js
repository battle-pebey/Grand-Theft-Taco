'use strict';
/* =====================================================================
   DRAWING VEHICLES: real car models, doors, dents, drivers with their hands on the wheel, loose parts
   game/vehicles.js, game/crash.js and game/theft.js decide what happens; this copies it to the screen.
   What it reads from a vehicle v:
     op     how far each door or lid is open, 0 to 1 (hood, trunk, door_fl, door_fr, door_rl, door_rr)
     off    parts that have come off             out    windows that are broken (fl, fr, rl, rr, w = windscreen)
     dents  [{x,y,z,nx,nz,r,d}] in model metres  dn     goes up when dents change
   ===================================================================== */
const _v1 = new THREE.Vector3(),
  _v2 = new THREE.Vector3(),
  _v3 = new THREE.Vector3(),
  _v4 = new THREE.Vector3(),
  _q1 = new THREE.Quaternion(),
  _q2 = new THREE.Quaternion(),
  _e1 = new THREE.Euler();

class RealCar {
  constructor(v) {
    const R = (this.R = REAL[v.m]),
      T = (this.T = (v.cop && !v.army && CARS.files[R.cop]) || CARS.files[R.file]);
    this.k = v.m;
    this.look = carLook(v);
    this.real = 1;
    this.g = new THREE.Group();
    this.b = new THREE.Group(); // leans and bounces on its springs
    this.g.add(this.b);
    const s = U * (R.k || 1),
      low = (R.low || 0) + ((v.mod && v.mod.suspension) || 0) * 0.02;
    this.s = s;
    // model space (nose +Z) to game space (nose +X)
    this.m = new THREE.Group();
    this.m.rotation.y = PI / 2;
    this.m.scale.setScalar(s);
    this.m.position.y = -low * s;
    this.b.add(this.m);
    this.wg = new THREE.Group();
    this.wg.rotation.y = PI / 2;
    this.wg.scale.setScalar(s);
    this.g.add(this.wg);
    this.n = {};
    this.w = [];
    this.meshes = [];
    for (const n in T.nodes) {
      const N2 = T.nodes[n],
        o = new THREE.Group();
      o.position.fromArray(N2.at);
      if (N2.q) o.quaternion.copy(N2.q);
      o.q0 = o.quaternion.clone();
      o.p0 = o.position.clone();
      const col = n.startsWith('door') ? R.doors : null;
      for (const q of N2.g) {
        const rim = R.rim && n.startsWith('wheel') && q.name === 'wheel' ? null : undefined,
          mo = { col, two: N2.two || (T.light && n === 'body') ? 1 : 0, rim, wash: v.army ? v.col : 0 };
        if (v.mod && v.mod.rims && n.startsWith('wheel') && /rim|wheel|steel|palette/i.test(q.name))
          mo.rim = v.mod.rims;
        else if (R.rim && n.startsWith('wheel')) mo.rim = R.rim;
        const m = new THREE.Mesh(q.geo, carMat(q.mat, q.name, v, mo));
        m.base = q.geo;
        m.src = q.mat;
        m.mo = mo;
        m.part = n;
        m.castShadow = q.name !== 'glass' && (q.name === 'paint' || n.startsWith('wheel') || !T.light);
        m.receiveShadow = q.name !== 'glass';
        if (q.name === 'glass') m.renderOrder = 3;
        o.add(m);
        this.meshes.push(m);
      }
      if (n.startsWith('wheel')) {
        o.rotation.order = 'YXZ';
        o.f = n[6] === 'f'; // front wheels steer
        o.r = N2.at[1] * s;
        this.wg.add(o);
        this.w.push(o);
      } else this.m.add(o);
      this.n[n] = o;
    }
    // the stalks beside the supercar's wheel stay where they are when it turns
    const st = this.n.steering_wheel && this.n.steering_wheel.children.filter((m) => m.src.name === 'Hardware');
    if (st && st.length) {
      const g = new THREE.Group();
      g.position.copy(this.n.steering_wheel.position);
      g.quaternion.copy(this.n.steering_wheel.quaternion);
      for (const m of st) g.add(m);
      this.m.add(g);
      this.n.stalks = g;
    }
    this.p = {};
    // the far copy
    this.far = new THREE.Group();
    for (const q of T.far) {
      const m = new THREE.Mesh(q.geo, carMat(q.mat, q.name, v, { wash: v.army ? v.col : 0 }));
      m.src = q.mat;
      m.castShadow = q.name === 'paint';
      if (q.name === 'glass') m.renderOrder = 3;
      this.far.add(m);
    }
    this.far.visible = false;
    this.m.add(this.far);
    if (R.cut || (R.x && !VM[v.m].bike)) {
      const c = new THREE.Mesh(cabin(v.m), vmats().trim);
      c.receiveShadow = true;
      this.cab = c;
      this.m.add(c);
      const sw = new THREE.Mesh(wheelRim(), vmats().trim);
      sw.position.set(R.seat[0], R.seat[1] + 0.37, Math.min(doorOf(v.m)[1] - 0.22, R.seat[2] + 0.5));
      sw.rotation.x = 0.42;
      sw.q0 = sw.quaternion.clone();
      this.m.add(sw);
      this.n.steering_wheel = sw;
      // floor of the trunk, so an open lid does not show the road
      const gate = R.cut && (R.cut.trunk || R.cut.gate),
        tz = gate && gate[0],
        by = gate && gate[1];
      if (gate && v.m !== 'pickup') {
        const L = tz + R.l / 2,
          bx = new THREE.Mesh(boxOut(R.w * 0.8, by * 0.62, Math.max(0.3, L - 0.1)), vmats().trim);
        bx.position.set(0, by * 0.62, tz - L / 2 + (R.cut.gate ? 0.1 : 0));
        this.m.add(bx);
      }
    }
    for (const [what, at] of [
      ['police_lightbar', R.bar],
      ['taxi_sign', R.taxi],
    ])
      if (at && CARS.files[what])
        for (const q of CARS.files[what].nodes.body.g) {
          const m = new THREE.Mesh(q.geo, q.mat);
          m.position.set(at[0], at[1] + (what === 'taxi_sign' ? 0.02 : 0), at[2]);
          this.m.add(m);
        }
    if (R.bar) {
      this.bar = R.bar;
      const gl = (this.beacon = [1, -1].map((q) => {
        const m = new THREE.Mesh(
          CARS.bg || (CARS.bg = new THREE.BoxGeometry(0.42, 0.1, 0.24)),
          q > 0 ? vmats().red : vmats().blue,
        );
        m.position.set(R.bar[0] + q * 0.3, R.bar[1] + 0.09, R.bar[2]);
        this.m.add(m);
        return m;
      }));
      void gl;
    }
    if (R.sign) {
      const t = signPlate(R.sign, v.m === 'humvee' ? '#1c1f12' : v.m === 'taxi' ? '#8c1743' : v.m === 'federal' || v.m === 'swat' ? '#ffffff' : '#12305a');
      for (const [n, q] of [
        ['door_fl', 1],
        ['door_fr', -1],
      ])
        if (this.n[n]) {
          const m = new THREE.Mesh(CARS.sg || (CARS.sg = new THREE.PlaneGeometry(0.62, 0.13)), t);
          m.position.set(q * (R.w / 2 + 0.035 - Math.abs(T.nodes[n].at[0])), 0.66 - T.nodes[n].at[1] + (R.h > 1.6 ? 0.3 : 0), (q > 0 ? -1 : -1) * 0.62);
          m.rotation.y = (q * PI) / 2;
          this.n[n].add(m);
        }
      // solid models have no doors to hang it on
      if (R.plate)
        for (const q of [1, -1]) {
          const m = new THREE.Mesh(CARS.sg || (CARS.sg = new THREE.PlaneGeometry(0.62, 0.13)), t);
          m.scale.setScalar(2.2);
          m.position.set(q * R.plate[0], R.plate[1], R.plate[2]);
          m.rotation.y = (q * PI) / 2;
          this.m.add(m);
        }
    }
    if (v.mod && v.mod.spoiler && !['muscle', 'sport', 'exotico'].includes(v.m)) {
      const m = new THREE.Mesh(spoilerGeo(v.mod.spoiler), carMat({ uuid: 'sp', userData: {} }, 'paint', v));
      m.position.set(0, (R.cut && R.cut.gate ? R.h - 0.08 : R.h * 0.63), -R.l / 2 + (R.cut && R.cut.gate ? 0.3 : 0.28));
      m.scale.x = R.w / 1.8;
      m.castShadow = true;
      this.m.add(m);
    }
    const S = R.seat;
    this.G = { bar: R.bars, seat: [S[2] * (R.k || 1), S[1] * (R.k || 1), -S[0] * (R.k || 1)], real: 1 };
    if (this.n.rotor) {
      this.r = [this.n.rotor];
      this.ds = [];
      this.G.rot = { ax: 'y' };
    }
  }
  /* crumple every part that was hit */
  dent(v) {
    this.dn = v.dn;
    for (const m of this.meshes) {
      if (m.part.startsWith('wheel') || m.part === 'steering_wheel') continue;
      const g = dentGeo(m.base, this.T.nodes[m.part].at, v.dents, m.geometry === m.base ? null : m.geometry);
      if (g && g !== m.geometry) {
        m.geometry = g;
        if (this.dead) continue; // burnt out: keep the char
        m.mo = { ...m.mo, dent: 1 };
        m.material = carMat(m.src, m.material.name, v, m.mo);
      }
    }
  }
  windows(v) {
    this.on = JSON.stringify(v.out || {});
    const o = v.out || {};
    for (const m of this.meshes)
      if (m.material.name === 'glass') {
        const side = m.part.startsWith('door') ? m.part.slice(5) : null;
        if (side) m.visible = !o[side];
        else if (m.part === 'body' && o.w) m.material = carMat(m.src, 'glass', v, { frost: 1 });
        else if (m.part === 'trunk' && o.back) m.visible = false;
      }
  }
  kill() {
    if (this.dead) return;
    this.dead = 1;
    const d = charMat();
    for (const q of [this.m, this.wg])
      q.traverse((o) => {
        if (!o.isMesh) return;
        if (o.material.name === 'glass') o.visible = false;
        o.material = d;
      });
  }
  free() {
    for (const m of this.meshes) if (m.geometry !== m.base) m.geometry.dispose();
  }
}
/* everything that changes how the car is built, so a new paint job rebuilds it */
const carLook = (v) => v.col + (v.mod ? JSON.stringify(v.mod) : '');
function boxOut(w, h, d) {
  const b = new GB();
  b.color('#17181a');
  const x = w / 2,
    z = d / 2;
  b.quad([-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z]);
  b.quad([x, 0, z], [-x, 0, z], [-x, h * 0.6, z], [x, h * 0.6, z]);
  b.quad([-x, 0, z], [-x, 0, -z], [-x, h * 0.6, -z], [-x, h * 0.6, z]);
  b.quad([x, 0, -z], [x, 0, z], [x, h * 0.6, z], [x, h * 0.6, -z]);
  return b.geo();
}
const _sp = {};
function spoilerGeo(k) {
  if (_sp[k]) return _sp[k];
  const b = new GB();
  if (k === 1) b.rbox(0, 0.05, -0.06, 1.5, 0.05, 0.2, 0.4, 7);
  else {
    const h = k === 2 ? 0.24 : 0.42;
    b.with(M4.mul(M4.t(0, h, -0.1), M4.rx(-0.12)), () => b.rbox(0, 0, 0, k === 2 ? 1.5 : 1.75, 0.035, 0.28, 0.4, 7));
    for (const q of [-1, 1]) {
      b.box(q * 0.5, h / 2, -0.05, 0.03, h, 0.1);
      if (k === 3) b.box(q * 0.87, h, -0.1, 0.02, 0.16, 0.3);
    }
  }
  return (_sp[k] = b.geo());
}
const _plates = {};
function signPlate(t, col) {
  if (_plates[t]) return _plates[t];
  const c = mk(512, 108),
    g = c.getContext('2d');
  g.font = '900 92px "Arial Narrow",Arial,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = col;
  g.fillText(t, 256, 58, 500);
  return (_plates[t] = new THREE.MeshStandardMaterial({
    map: ctex(c),
    transparent: true,
    roughness: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  }));
}

/* ---------- one vehicle on screen ---------- */
const newVeh3 = (v) => (realOf(v.m) ? new RealCar(v) : Object.assign(new Veh3(v), { look: carLook(v) }));
const firstPerson = (v) => v === P.veh && CAM.view === 2 && !DLG.cut && !G.garage;
function placeVeh(v, o, d, dt) {
  const m = VM[v.m],
    g = o.g,
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    gh = (x, y) => groundH(x, y, v.gy);
  g.position.set(v.x, (v.gy || 0) + (v.hz || 0), v.y);
  const air = v.air > 0.05;
  if (!m.fly && !m.boat && !air && d < 1500) {
    const L = m.l * 0.36,
      Wd = m.w * 0.4,
      f = gh(v.x + c * L, v.y + s * L),
      b = gh(v.x - c * L, v.y - s * L),
      r = gh(v.x - s * Wd, v.y + c * Wd),
      l = gh(v.x + s * Wd, v.y - c * Wd),
      mx = m.k === 'tank' ? 0.9 : 0.7;
    v.pt = lerp(v.pt || 0, clamp(Math.atan2(f - b, L * 2), -mx, mx), 1 - Math.exp(-dt * 13));
    // positive roll puts the right side down
    v.rl = lerp(v.rl || 0, clamp(Math.atan2(l - r, Wd * 2), -0.5, 0.5), 1 - Math.exp(-dt * 13));
    if (Math.abs(f - b) < 30) g.position.y = Math.max(g.position.y, (f + b) / 2);
  } else if (air) {
    if (v.tumP || v.tumR) {
      // blown into the air: tumble
      v.pt = (v.pt || 0) + v.tumP * dt;
      v.rl = (v.rl || 0) + v.tumR * dt;
    } else v.pt = lerp(v.pt || 0, clamp((v.vh || 0) / 260, -0.45, 0.4), 1 - Math.exp(-dt * 3));
  } else if (m.boat) {
    v.pt = lerp(v.pt || 0, clamp((v.f || 0) / 2600, 0, 0.16) + Math.sin(G.t * 1.6 + v.x) * 0.018, 0.1);
    v.rl = lerp(
      v.rl || 0,
      (v.st || 0) * 0.12 * clamp((v.f || 0) / 300, -1, 1) + Math.sin(G.t * 1.3 + v.y) * 0.02,
      0.1,
    );
  } else if (m.fly) {
    v.pt = lerp(
      v.pt || 0,
      m.heli
        ? -clamp(Math.hypot(v.vx, v.vy) / m.mx, 0, 1) * 0.22
        : clamp((v.gy - (v.pg || v.gy)) / Math.max(dt, 0.001) / 500, -0.35, 0.35),
      0.06,
    );
    v.pg = v.gy;
    v.rl = lerp(v.rl || 0, m.heli ? clamp((-v.vx * s + v.vy * c) / 900, -0.35, 0.35) : (v.st || 0) * 0.75, 0.07);
  }
  g.rotation.order = 'YZX';
  g.rotation.set((v.rl || 0) + (v.ra || 0), -v.a, (v.pt || 0) - (v.pa || 0));
  if (v.ra) g.position.y += rollLift(m, v.ra); // rolled over: rests on its side or roof
  if (v.pa) g.position.y += Math.sin(v.pa) * m.l * 0.36; // tail up, front wheels still on the road
  // springs: squat, dive, body roll and bouncing over kerbs
  if (!m.bike && !m.boat && !m.fly && !m.rail) {
    const H = HND[v.m],
      stiff = 1 - 0.18 * ((v.mod && v.mod.suspension) || 0),
      tq = v.dead ? 0 : clamp(((v.ga || 0) / 340) * 0.05 * H.lean * stiff, -0.085, 0.085) + (v.squash || 0),
      tl = v.dead ? 0 : clamp((-(v.gl || 0) / 300) * 0.068 * H.lean * stiff, -0.15, 0.15),
      h = Math.min(dt, 0.033);
    o.gy0 = o.gy0 === undefined ? g.position.y : o.gy0;
    const jump = clamp(g.position.y - o.gy0, -8, 8);
    o.gy0 = g.position.y;
    o.bv = (o.bv || 0) - jump * 0.55 * H.soft * (jump > 0.5 || jump < -0.5 ? 14 : 2);
    for (const [q, qv, t, k, cc] of [
      ['sq', 'sqv', tq, 130, 11],
      ['ln', 'lnv', tl, 110, 10],
      ['bh', 'bv', 0, 260, 13],
    ]) {
      o[qv] = (o[qv] || 0) + ((t - (o[q] || 0)) * k - (o[qv] || 0) * cc) * h;
      o[q] = (o[q] || 0) + o[qv] * h;
    }
    o.bh = clamp(o.bh, -1.8, 2.6);
    const idle = v.rpm > 0.05 && !m.ev ? Math.sin(G.t * 70) * 0.012 * (HND[v.m].snd[3] + 0.3) : 0,
      flat = (v.flat || 0) * 0.35;
    o.b.rotation.set(o.ln + idle * 0.02, 0, o.sq);
    o.b.position.y = o.bh + idle - flat;
  }
  if (m.bike) g.rotation.x = (v.st || 0) * 0.5 * clamp((v.f || 0) / 300, -1, 1) + (v.rl || 0) * 0.3;
}
function spinWheels(v, o, dt) {
  const f = v.f || 0,
    turn = (v.st || 0) * (HND[v.m].lock || 0.5) * (1 - 0.4 * clamp(Math.abs(f) / 700, 0, 1));
  for (const w of o.w) {
    const r = w.r || 5,
      sp = (w.f ? f : v.hb && !v.wspin ? 0 : f) + (v.wspin && !w.f ? 420 * v.wspin : 0);
    if (o.real) {
      w.rotation.y = w.f ? -turn : 0;
      w.rotation.x += (sp / r) * dt;
    } else {
      w.rotation.y = w.f ? -turn : 0;
      w.rotation.z -= (sp / r) * dt;
    }
  }
}
/* Where a car's steering wheel really is: the middle of the rim, its radius and the column's direction, pointing away
   from the driver. Measured from the rim itself, because the models do not agree on how their wheel is turned. */
function swAxis(o) {
  if (o.swA) return o.swA;
  const sw = o.n.steering_wheel,
    P = [],
    v = new THREE.Vector3(),
    M = new THREE.Matrix4().compose(sw.position, sw.quaternion, sw.scale);
  sw.p0 = sw.position.clone();
  sw.q0 = sw.quaternion.clone();
  const all = sw.geometry ? [sw] : sw.children;
  let X = 0;
  for (const m of all) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      X = Math.max(X, Math.abs(v.x));
      P.push(v.clone().applyMatrix4(M));
    }
  }
  // the two sides of the rim lie in its plane: the line through them, seen from the side, gives the tilt
  const S = P.filter((q) => Math.abs(q.x - sw.p0.x) > X * 0.72),
    a = S.reduce((t, q) => t.add(q), new THREE.Vector3()).divideScalar(S.length || 1);
  let yy = 0,
    zz = 0,
    yz = 0;
  for (const q of S) {
    yy += (q.y - a.y) ** 2;
    zz += (q.z - a.z) ** 2;
    yz += (q.y - a.y) * (q.z - a.z);
  }
  const t = 0.5 * Math.atan2(2 * yz, yy - zz), // direction of the rim in the y-z plane
    ax = new THREE.Vector3(0, -Math.sin(t), Math.cos(t));
  if (ax.z < 0) ax.negate();
  a.x = sw.p0.x;
  return (o.swA = { ax, c: a, r: X - 0.014, up: new THREE.Vector3(0, ax.z, -ax.y) });
}
/* doors, hood, trunk, steering wheel, missing parts */
function moveParts(v, o) {
  const op = v.op || {},
    off = v.off || {};
  for (const n of CAR_PARTS) {
    const q = o.n[n];
    if (!q) continue;
    q.visible = !off[n];
    const k = op[n] || 0;
    if (q.k0 === k) continue;
    q.k0 = k;
    q.position.copy(q.p0);
    const how = o.T.nodes[n].how;
    let x = 0,
      y = 0;
    if (n === 'hood') x = -0.85 * k;
    else if (n === 'trunk') {
      if (how === 'down') x = -1.5 * k;
      else if (how === 'side') y = 1.5 * k;
      else x = 1.15 * k;
    } else if (v.m === 'minivan' && n[5] === 'r') {
      q.position.z -= 0.85 * k;
      q.position.x += (n[6] === 'l' ? 1 : -1) * Math.min(0.12, k);
    } else y = (n[6] === 'l' ? -1 : 1) * 1.1 * k; // hinged at the front, so the back edge swings out
    q.quaternion.copy(q.q0).multiply(_q1.setFromEuler(_e1.set(x, y, 0, 'XYZ')));
  }
  const sw = o.n.steering_wheel;
  if (sw) {
    o.sa = lerp(o.sa || 0, (v.st || 0) * 1.9, 0.25);
    const A = swAxis(o),
      q = _q1.setFromAxisAngle(A.ax, o.sa);
    // turn about the middle of the rim, along the column, whichever way the model was built
    sw.quaternion.copy(q).multiply(sw.q0);
    sw.position.copy(sw.p0).sub(A.c).applyQuaternion(q).add(A.c);
  }
}

/* ---------- the person behind the wheel ---------- */
function freeDriver(o) {
  if (!o.dr) return;
  const h = o.dr.bone && o.dr.bone.Head;
  if (h) h.scale.setScalar(1);
  if (o.dr.clean) o.dr.clean();
  o.dr.weapon(null);
  o.b.remove(o.dr.g);
  (POOL3[o.dr.L] = POOL3[o.dr.L] || []).push(o.dr);
  o.dr = null;
}
function driverFace(v) {
  if (v === P.veh) return P.who;
  return driverLook(v); // melee.js
}
/* bend an arm so the hand reaches a point given in the character's own space */
const reach = (ch, side, x, y, z) => limb(ch, side + '_UpperArm', side + '_Forearm', side + '_Hand', x, y, z, side === 'L' ? 0.45 : -0.45, -1);
/* two-bone reach: n1 to n2 to n3, the end at x, y, z and the joint bending towards (ox, oy) */
function limb(ch, n1, n2, n3, x, y, z, ox, oy) {
  const B = ch.bone,
    up = B[n1],
    fo = B[n2],
    ha = B[n3];
  if (!up || !fo || !ha) return;
  ch.g.updateWorldMatrix(true, true);
  const S = ch.g.worldToLocal(up.getWorldPosition(_v1)),
    E3 = ch.g.worldToLocal(fo.getWorldPosition(_v2)),
    H3 = ch.g.worldToLocal(ha.getWorldPosition(_v3)),
    a = S.distanceTo(E3),
    b = E3.distanceTo(H3);
  _v4.set(x, y, z).sub(S);
  const d = clamp(_v4.length(), Math.abs(a - b) + 0.1, (a + b) * 0.995),
    u = _v4.normalize(),
    cosA = (a * a + d * d - b * b) / (2 * a * d),
    h = Math.sqrt(Math.max(0, 1 - cosA * cosA)) * a;
  // elbows hang down and a little outwards, knees point up
  const dot = ox * u.x + oy * u.y,
    px = ox - dot * u.x,
    py = oy - dot * u.y,
    pz = -dot * u.z,
    pl2 = Math.hypot(px, py, pz) || 1,
    ex = u.x * cosA * a + (px / pl2) * h,
    ey = u.y * cosA * a + (py / pl2) * h,
    ez = u.z * cosA * a + (pz / pl2) * h,
    tx = u.x * d - ex,
    ty = u.y * d - ey,
    tz = u.z * d - ez;
  ch.point(n1, n2, ex, ey, ez);
  ch.point(n2, n3, tx, ty, tz);
}
function fist(ch, side, k) {
  for (const f of [1, 2, 3, 4])
    for (const j of ['', '1', '2']) {
      const b = ch.bone[side + '_Finger' + f + j];
      if (!b) continue;
      if (!b.q0) b.q0 = b.quaternion.clone();
      b.quaternion.copy(b.q0).multiply(_q1.setFromAxisAngle(_v1.set(0, 0, 1), k));
    }
}
function driverUpd(v, o, d, dt) {
  const m = VM[v.m],
    mine = v === P.veh,
    want =
      !v.dead &&
      (mine || ((v.d || v.drvDead || v.seatd) && (d < (Q().drv || 0) || m.bike)) || v.show) &&
      o.G.seat &&
      !m.rail &&
      !G.garage &&
      !(REAL[v.m] && REAL[v.m].x && o.real && !m.bike && !firstPerson(v)) &&
      !v.nodrv;
  if (!want) return freeDriver(o);
  const L = driverFace(v);
  if (o.dr && o.dr.L !== L) freeDriver(o);
  if (!o.dr) {
    const p = POOL3[L];
    o.dr = p && p.length ? p.pop() : newChar(L);
    o.dr.g.position.set(0, 0, 0);
    o.b.add(o.dr.g);
    o.dr.g.rotation.set(0, PI / 2, 0);
    o.dr.g.visible = true;
    o.dr.by = 0;
    o.dr.fresh = 1;
    if (o.dr.m) o.dr.m.rotation.set(0, 0, 0);
  }
  const ch = o.dr,
    S = o.G.seat,
    st = o.G.stand ? 'air' : m.bike ? 'bike' : 'sit',
    fp = firstPerson(v);
  ch.g.position.set(S[0] * U, (S[1] - (st === 'sit' ? 0.5 : st === 'bike' ? 0.72 : 0)) * U, S[2] * U);
  const gun = mine && !v.nogun && !m.mg && !m.cannon && seatGun(),
    aiming = gun && (MOUSE.rdown || P.fired > 0) && !(v.hotw > 0);
  if (d > 500 && (G.fr + ch.g.id) % 4) return;
  ch.weapon(aiming ? gun : null);
  const talk = mine && ((DLG.cur && DLG.cur.w === P.who) || G.speaker === P.who || v.drvTalk > 0);
  if (o.dr.fresh) dt = 1; // straight into the seat, no easing
  o.dr.fresh = 0;
  ch.pose({ st, t: G.t, sp: 0, talk, aim: aiming ? 'one' : 0, pitch: clamp(-CAM.pitch * 0.8, -0.5, 0.5) }, d > 500 ? dt * 4 : dt);
  const head = ch.bone && ch.bone.Head;
  if (head) head.scale.setScalar(fp ? 0.001 : 1);
  ch.g.visible = !(fp && !head);
  if (!ch.bone) return;
  // slumped over the wheel
  if (v.drvDead) {
    ch.point('Spine1', 'Neck', 0.1, 0.55, 0.85);
    ch.point('Neck', 'Head', 0.2, -0.1, 1);
    return;
  }
  if (st === 'bike' || st === 'air') {
    const B = o.G.bar;
    if (st === 'bike' && B && d < 260)
      for (const s of ['L', 'R']) {
        if (s === 'R' && aiming) continue;
        reach(ch, s, (s === 'L' ? 1 : -1) * B[2] * U, (B[0] + 0.03) * U - ch.g.position.y, (B[1] + 0.02) * U - ch.g.position.x);
        fist(ch, s, 0.9);
      }
    if (aiming) aimArm(v, ch, fp);
    return;
  }
  // hands at ten to two, turning with the wheel
  const near = d < 260;
  if (near) {
    // feet on the floor, by the pedals
    const fy = Math.max(0.3, 0.2 + S[1] * 0.27) * U - ch.g.position.y;
    for (const s of ['L', 'R']) limb(ch, s + '_Thigh', s + '_Calf', s + '_Foot', (s === 'L' ? 0.13 : -0.1) * U, fy, 0.66 * U, s === 'L' ? 0.25 : -0.25, 1);
    const sw = o.n && o.n.steering_wheel;
    o.g.updateMatrixWorld(true);
    for (const s of ['L', 'R']) {
      if (s === 'R' && aiming) continue;
      const q = s === 'L' ? 1 : -1,
        a = (v.hotw > 0 ? -0.9 : 0.35) + 0.0,
        turn = clamp(o.sa || 0, -1.15, 1.15); // past this the hands slide on the rim
      let x, y, z;
      if (v.hotw > 0) {
        // digging under the steering column
        x = (q * 0.07 + Math.sin(G.t * 17 + q) * 0.02) * U;
        y = (0.74 + Math.sin(G.t * 13 + q * 2) * 0.02) * U;
        z = 0.44 * U;
      } else if (sw) {
        // the hand closes round the rim: fingers point away from the driver, thumb along the rim
        const A = swAxis(o),
          an = (q > 0 ? a : PI - a) + turn,
          cs = Math.cos(an),
          sn = Math.sin(an),
          dir = (x, y, z) => {
            _v2.set(x, y, z).applyQuaternion(sw.parent.getWorldQuaternion(_q2)).applyQuaternion(ch.g.getWorldQuaternion(_q2).invert());
            return [_v2.x, _v2.y, _v2.z];
          };
        sw.parent.updateWorldMatrix(true, false);
        _v3.copy(A.c).addScaledVector(A.up, sn * A.r);
        _v3.x += cs * A.r;
        // wrist behind the rim and a little outside it
        _v3.addScaledVector(A.ax, -0.072).addScaledVector(A.up, sn * 0.022);
        _v3.x += cs * 0.022;
        const F = dir(A.ax.x - cs * 0.25, A.ax.y - sn * 0.25 * A.up.y, A.ax.z - sn * 0.25 * A.up.z),
          Th = dir(-sn * q, cs * q * A.up.y, cs * q * A.up.z);
        sw.parent.localToWorld(_v3);
        ch.g.worldToLocal(_v3);
        if (ch.palm) {
          ch.reach(s, _v3.x / U, _v3.y / U, _v3.z / U, q * 0.45, -1, -0.1);
          ch.palm(s, F, Th);
          ch.grip(s, 0.88);
          continue;
        }
        x = _v3.x;
        y = _v3.y;
        z = _v3.z;
      } else {
        x = q * 0.17 * U;
        y = (0.98 + turn * q * 0.08) * U;
        z = 0.42 * U;
      }
      reach(ch, s, x, y, z);
      fist(ch, s, 0.75);
    }
  }
  if (aiming) aimArm(v, ch, fp);
}
function aimArm(v, ch, fp) {
  {
    // one-handed out of the window or through the windscreen, wherever the player is looking
    const rel = -angDiff(v.a, P.fired > 0 ? P.fa : P.aim),
      pt = clamp(-CAM.pitch, -0.5, 0.5),
      cx = Math.sin(rel),
      cz = Math.cos(rel),
      far = fp ? 0.5 : 0.56,
      kick = P.muz > 0 ? 0.05 : 0;
    const sh = ch.g.worldToLocal(ch.bone.R_UpperArm.getWorldPosition(_v1)),
      bx = sh.x + 0.12 * U,
      by = sh.y + 0.02 * U,
      bz = sh.z;
    // the same grip as on foot: wrist behind the gun, palm closed around it, barrel where you look
    const pc = Math.cos(pt),
      F = [cx * pc, Math.sin(pt), cz * pc],
      Up = [-cx * F[1], pc, -cz * F[1]],
      G = [bx / U + F[0] * (far - kick), by / U + pt * 0.1 + kick + (fp ? 0.17 : 0.06) + F[1] * 0.4, bz / U + F[2] * (far - kick)];
    ch.reach('R', G[0] - F[0] * 0.075, G[1] - F[1] * 0.075 - 0.01, G[2] - F[2] * 0.075, -0.55, -1, -0.15);
    ch.palm('R', [F[0] - Up[0] * 0.35, F[1] - Up[1] * 0.35, F[2] - Up[2] * 0.35], Up);
    ch.grip('R', 0.9);
    if (ch.wm) {
      ch.wm.position.set(G[0] * U, G[1] * U, G[2] * U);
      ch.wm.quaternion.setFromEuler(_em.set(-pt - kick * 3, rel, 0, 'YXZ'));
    }
  }
}
/* the gun you would fire from this seat; same choice as playerFire in combat.js */
const seatGun = () =>
  (carGun(P.wp) && hasAmmo(P.wp) ? P.wp : curList().find((k) => carGun(k) && hasAmmo(k))) || null;

/* ---------- lights ---------- */
function lampsUpd(night) {
  for (const m of CARS.lampF) m.emissiveIntensity = 0.15 + night * 3;
  for (const m of CARS.lampR) m.emissiveIntensity = 0.2 + night * 1.2;
  for (const m of CARS.lampL) m.emissiveIntensity = 0.06 + night * 1.5;
}
function carLights(v, o, d, night) {
  const m = VM[v.m],
    h0 = o.g.position.y,
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    L = m.l * 0.5,
    blink = (v.alarm > 0 || v.stall > 0) && !v.dead && G.t % 0.7 < 0.35,
    want = v.lts === 1 ? 1 : v.lts === 2 ? 0 : night > 0.25 ? night : 0,
    on = (v.dead || v.hotw > 0 || (!v.d && v !== P.veh && !v.lts) ? 0 : want) || (blink ? 0.8 : 0),
    braking = !v.dead && (v === P.veh ? v.hb || (v.thr < 0 && v.f > 20) : v.d && (v.thr < -0.2 || Math.abs(v.f) < 12));
  if (o.p.lampR && !v.dead) o.p.lampR.material = braking ? vmats().lampB : vmats().lampR;
  if (o.real && !v.dead && o.brk !== !!braking) {
    o.brk = !!braking;
    for (const q of o.meshes)
      if (q.material.name === 'taillight') q.material = carMat(q.src, 'taillight', v, { ...q.mo, brake: o.brk ? 1 : 0 });
  }
  const lx = o.real ? 0.37 : 0.36,
    hy = o.real ? REAL[v.m].h * o.s * 0.45 : m.top * 0.38,
    lamp = (q) => !(v.dark && v.dark[q < 0 ? 'l' : 'r']);
  if (d < 1700) {
    for (const q of m.bike ? [0] : [-lx, lx]) {
      if (on > 0 && lamp(q)) {
        const x = v.x + c * L - s * m.w * q,
          y = v.y + s * L + c * m.w * q,
          f = clamp(((CAM.px - x) * c + (CAM.pz - y) * s) / Math.max(1, dist(CAM.px, CAM.pz, x, y)), 0, 1);
        if (!m.rail) pxAdd(FXP.a, x, h0 + hy, y, 9 + f * 34, 1, 0.92, 0.72, (0.2 + f * 0.75) * on);
      }
      if (on > 0 || braking) {
        const x2 = v.x - c * (L + 0.5) - s * m.w * q,
          y2 = v.y - s * (L + 0.5) + c * m.w * q,
          f = clamp(-((CAM.px - x2) * c + (CAM.pz - y2) * s) / Math.max(1, dist(CAM.px, CAM.pz, x2, y2)), 0, 1),
          k = (braking ? 0.95 : 0.5) * (0.25 + night * 0.6) * f;
        if (k > 0.03) pxAdd(FXP.a, x2, h0 + hy * 1.25, y2, braking ? 15 : 9, 1, 0.05, 0.03, k);
      }
    }
    if (on > 0 && night > 0.15 && !m.boat && !m.fly && d < 1200)
      poolAt(v.x + c * (L + 76), v.y + s * (L + 76), v.gy + 0.9, 230, 130, -v.a, 1, 0.9, 0.68, 0.4 * on * night);
    const ind = v.ind && v.d && !v.dead && !blink && G.t % 0.8 < 0.45 ? v.ind : 0;
    if (blink || ind)
      for (const q of ind ? [ind] : [-1, 1])
        for (const e of [-1, 1])
          pxAdd(FXP.a, v.x + c * L * 0.97 * e - s * m.w * 0.42 * q, h0 + hy, v.y + s * L * 0.97 * e + c * m.w * 0.42 * q, 16, 1, 0.45, 0.05, 0.9);
  }
  if (v.mod && v.mod.neon && !v.dead && d < 900) {
    const q = lin(v.mod.neon);
    poolAt(v.x, v.y, v.gy + 0.8, m.l * 1.5, m.w * 2.1, -v.a, q[0], q[1], q[2], 0.5 + night * 0.8);
  }
  if (v.fire && d < 1000) poolAt(v.x, v.y, v.gy + 1, 260, 260, 0, 1, 0.42, 0.1, 0.45 + Math.sin(G.t * 23) * 0.12);
  if (v.siren && !v.dead) {
    lightbarFx(v, h0, night); // gfx/police.js
  }
  if (o.beacon) {
    const on = !!v.siren && !v.dead,
      p = on && barPhase(v);
    // red on the right of the car, blue on the left
    o.beacon.forEach((q, i) => (q.visible = on && (p.l ? i === 0 : i === 1) && p.k > 0.5));
  }
}

/* ---------- every frame ---------- */
function syncVeh(dt, night) {
  const live = new Set();
  lampsUpd(night);
  for (const v of VEH) {
    const d = dist(v.x, v.y, CAM.px, CAM.pz);
    if (d > (VM[v.m].rail ? 4500 : 2600)) continue;
    live.add(v);
    let o = OB.veh.get(v);
    if (!o || o.k !== v.m || (o.look !== carLook(v) && !v.dead)) {
      if (o) dropVeh(o);
      o = newVeh3(v);
      OB.veh.set(v, o);
      SC.add(o.g);
    }
    const g = o.g,
      m = VM[v.m];
    if (v.dead) o.kill();
    placeVeh(v, o, d, dt);
    spinWheels(v, o, dt);
    if (o.real) {
      if (v.dents && o.dn !== v.dn && d < 900) o.dent(v);
      const far = d > 330 && !v.dents && !v.out && !v.op && v !== P.veh;
      if (o.isFar !== far) {
        o.isFar = far;
        o.far.visible = far;
        for (const n in o.n) if (o.n[n].parent === o.m) o.n[n].visible = !far;
        for (const n in o.n) o.n[n].k0 = -1;
      }
      if (!far) {
        if (v.out && o.on !== JSON.stringify(v.out)) o.windows(v);
        moveParts(v, o);
        for (const n of WHEELS) if (v.off && v.off[n] && o.n[n]) o.n[n].visible = false;
      }
      if (o.cab) o.cab.visible = d < 420;
      if (o.R.x && !m.bike) {
        // a solid model hides everything from the inside, so the drawn cab takes over in first person
        const fp = firstPerson(v);
        o.cab.visible = fp;
        for (const n in o.n) o.n[n].visible = n === 'steering_wheel' ? fp : !fp && !far;
        for (const w of o.w) w.visible = !fp;
      }
    } else if (v.dents && o.dn !== v.dn && d < 900) dentDrawn(v, o);
    if (o.r) {
      const on = (v === P.veh || v.d) && !v.dead;
      o.rs = lerp(o.rs || 0, on ? 1 : 0, 0.05);
      for (const q of o.r) {
        if (o.G.rot.ax === 'y') q.rotation.y += o.rs * dt * 34;
        else q.rotation.x += o.rs * dt * 38;
      }
      for (const q of o.ds) q.visible = o.rs > 0.4;
    }
    carLights(v, o, d, night);
    driverUpd(v, o, d, dt);
    if (o.G.stand && v === P.veh && rnd() < 0.8) {
      const c = Math.cos(v.a),
        s = Math.sin(v.a);
      for (const q of [-1, 1])
        part(v.x - c * 4 - s * q * 2.4, v.y - s * 4 + c * q * 2.4, {
          abs: v.gy + 10,
          c: pick(['#ffb800', '#7fd8ff', '#fff']),
          r: 3,
          l: 0.25,
          vz: -120,
          glow: 1,
        });
    }
    // the far side of the map has nothing to do with how the car looks: only big or near vehicles cast shadows
    void m;
    g.visible = true;
  }
  sweep(OB.veh, live, dropVeh);
  syncLoose(dt);
  if (P.veh) seatCam(P.veh);
}
function dropVeh(o) {
  SC.remove(o.g);
  freeDriver(o);
  if (o.free) o.free();
}
/* dents on the vehicles that are drawn in code: their geometry is in world units with the nose on +X */
function dentDrawn(v, o) {
  o.dn = v.dn;
  const l = v.dents.map((d) => ({ x: d.z * U, y: d.y * U, z: -d.x * U, nx: d.nz, nz: -d.nx, r: d.r * U, d: d.d * U }));
  for (const k of ['paint', 'trim', 'metal', 'glass']) {
    const m = o.p[k];
    if (!m) continue;
    const g = dentGeo(m.base || (m.base = m.geometry), [0, 0, 0], l, m.dented);
    if (g) m.geometry = m.dented = g;
  }
}

/* ---------- first person: the camera sits in the driver's head and tilts with the car ---------- */
function seatCam(v) {
  const o = OB.veh.get(v);
  if (!o || !firstPerson(v) || !o.G.seat) return;
  const S = o.G.seat,
    m = VM[v.m];
  if (m.fly && !m.heli) return;
  // sit as high as the roof allows, so the road shows over the dashboard
  const up = m.bike ? 0.7 : o.G.stand ? 0.78 : REAL[v.m] && o.real ? clamp(REAL[v.m].h - 0.2 - S[1], 0.74, 0.86) : 0.78,
    fwd = m.bike ? 0.2 : 0.06;
  o.g.updateMatrixWorld(true);
  _v1.set((S[0] + fwd) * U, (S[1] + up) * U, S[2] * U);
  o.b.localToWorld(_v1);
  CAM3.position.copy(_v1);
  CAM.px = _v1.x;
  CAM.py = _v1.y;
  CAM.pz = _v1.z;
  // what the car does beyond pointing somewhere: slope, roll and lean
  o.b.getWorldQuaternion(_q1);
  _q2.setFromAxisAngle(_v2.set(0, 1, 0), -v.a).invert();
  _q1.multiply(_q2);
  CAM3.quaternion.premultiply(_q1);
  if (CAM3.near !== 0.7) {
    CAM3.near = 0.7;
    CAM3.updateProjectionMatrix();
  }
  CAM3.updateMatrixWorld();
}

/* ---------- loose parts, glass, people in orbit ---------- */
const LOOSE = new Map();
let SHARD = null;
function syncLoose() {
  if (CAM3.near === 0.7 && !(P.veh && firstPerson(P.veh))) {
    CAM3.near = 1.2;
    CAM3.updateProjectionMatrix();
  }
  const live = new Set();
  for (const q of DEB) {
    live.add(q);
    let o = LOOSE.get(q);
    if (!o) {
      o = new THREE.Group();
      const T = q.m && REAL[q.m] && CARS.files[REAL[q.m].file],
        N2 = T && T.nodes[q.n];
      if (N2) {
        const in2 = new THREE.Group();
        in2.rotation.y = PI / 2;
        in2.scale.setScalar(U * (REAL[q.m].k || 1));
        for (const s of N2.g) {
          const c = new THREE.Mesh(s.geo, q.burnt ? charMat() : carMat(s.mat, s.name, q.v, { col: q.n.startsWith('door') ? REAL[q.m].doors : null, two: 1 }));
          if (!s.geo.boundingBox) s.geo.computeBoundingBox();
          c.castShadow = true;
          in2.add(c);
        }
        if (!N2.mid) {
          const b = new THREE.Box3();
          for (const s of N2.g) b.union(s.geo.boundingBox || s.geo.computeBoundingBox() || s.geo.boundingBox);
          N2.mid = b.getCenter(new THREE.Vector3());
        }
        for (const c of in2.children) c.position.copy(N2.mid).negate();
        o.add(in2);
      } else if (q.pk || q.pl) {
        // a lamp post, bin or hydrant knocked off its foot
        const in2 = new THREE.Group();
        in2.rotation.y = q.tall ? q.turn : 0;
        in2.scale.setScalar(q.sc || 1);
        if (q.pk)
          for (const s of PROPK[q.pk].parts || []) {
            const c = new THREE.Mesh(s.g, s.m);
            c.matrixAutoUpdate = false;
            c.matrix.copy(s.pre);
            c.castShadow = true;
            in2.add(c);
          }
        else
          for (const s of PLANT[q.pl]) {
            if (s.far === 1) continue;
            const c = new THREE.Mesh(s.g, s.im.material);
            c.castShadow = true;
            in2.add(c);
          }
        o.add(in2);
      } else {
        const c = new THREE.Mesh(scrapGeo(q.n === 'wheel' ? 'wheel' : q.s % 4), q.n === 'wheel' ? vmats().trim : q.bit ? bitMat(q.bit) : charMat());
        c.scale.setScalar(q.n === 'wheel' ? 1 : q.z);
        c.castShadow = true;
        o.add(c);
      }
      o.rotation.order = 'YXZ';
      SC.add(o);
      LOOSE.set(q, o);
    }
    o.position.set(q.x, q.h, q.y);
    o.rotation.set(q.rx, q.ry, q.rz);
    if (q.fire > 0) pxAdd(FXP.a, q.x, q.h + 3, q.y, 16, 1, 0.42, 0.1, 0.7);
  }
  for (const y of YEET) {
    live.add(y);
    let o = LOOSE.get(y);
    if (!o) {
      o = new THREE.Group();
      o.ch = getChar(y.look);
      SC.remove(o.ch.g);
      o.ch.g.position.set(0, -13, 0);
      o.ch.g.rotation.set(0, 0, 0);
      o.add(o.ch.g);
      SC.add(o);
      LOOSE.set(y, o);
    }
    o.position.set(y.x, y.h, y.y);
    o.rotation.set(y.t * 7, -y.a, y.t * 9);
    o.ch.pose({ st: 'panic', t: G.t * 1.6, sp: 0, talk: 1 }, 0.016);
  }
  sweep(LOOSE, live, (o) => {
    SC.remove(o);
    if (o.ch) {
      o.remove(o.ch.g);
      putChar(o.ch);
    }
  });
  // glass
  if (!SHARD) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0.1, 0.2, 0.3, 0, 1]), 3));
    g.computeVertexNormals();
    SHARD = new THREE.InstancedMesh(
      g,
      new THREE.MeshStandardMaterial({
        color: 0xcfe6e4,
        roughness: 0.08,
        metalness: 0.5,
        envMapIntensity: 2,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
      }),
      400,
    );
    SHARD.frustumCulled = false;
    SC.add(SHARD);
  }
  SHARD.count = Math.min(400, SHARDS.length);
  const M = CARS.mx || (CARS.mx = new THREE.Matrix4());
  for (let i = 0; i < SHARD.count; i++) {
    const s = SHARDS[i];
    M.compose(_v1.set(s.x, s.h, s.y), _q1.setFromEuler(_e1.set(s.r, s.r * 1.7, s.r * 0.6)), _v2.setScalar(s.z));
    SHARD.setMatrixAt(i, M);
  }
  SHARD.instanceMatrix.needsUpdate = true;
}
const _scr = {};
const _bit = {};
const bitMat = (c) => (_bit[c] = _bit[c] || new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide }));
function scrapGeo(k) {
  if (_scr[k]) return _scr[k];
  const b = new GB();
  if (k === 'wheel') {
    b.color('#121213');
    b.with(M4.rx(PI / 2), () => b.cyl(0, -1.4, 0, 4.8, 4.8, 2.8, 18));
  } else {
    const r = mulberry(k + 3),
      w = 5 + r() * 5,
      h = 3 + r() * 4,
      rows = [];
    for (let j = 0; j <= 3; j++) rows.push([0, 1, 2, 3].map((i) => [(i / 3 - 0.5) * w, (r() - 0.5) * 2, (j / 3 - 0.5) * h]));
    b.grid(rows, {});
  }
  return (_scr[k] = b.geo());
}
