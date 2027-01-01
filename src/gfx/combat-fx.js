'use strict';
/* =====================================================================
   What fighting looks like: tracers, muzzle flashes, brass, bullet holes, blood, crosshair.
   Reads BUL, MUZ, SHELL and DEC (game/combat.js) and never changes the game.
   ===================================================================== */
const CFX = { ready: false };
/* draw a small texture once; f gets a 128x128 canvas context and a seeded random */
function fxTex(seed, f) {
  const c = mk(128, 128),
    g = c.getContext('2d');
  f(g, mulberry(seed));
  return ctex(c);
}
const blot = (g, r, n, spread, size) => {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU,
      d = Math.pow(r(), 0.7) * spread,
      s = size * (0.3 + r()) * (1 - d / 70);
    g.beginPath();
    g.ellipse(
      64 + Math.cos(a) * d,
      64 + Math.sin(a) * d,
      Math.max(0.6, s),
      Math.max(0.5, s * (0.6 + r() * 0.5)),
      a,
      0,
      TAU,
    );
    g.fill();
  }
};
function combatFxInit() {
  // tracers: thin quads that always face the camera, bright at the head and fading to nothing
  const N2 = 220,
    g = new THREE.BufferGeometry(),
    ix = new Uint16Array(N2 * 6);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N2 * 12), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N2 * 12), 3));
  for (let i = 0; i < N2; i++)
    ix.set(
      [0, 1, 2, 2, 1, 3].map((v) => v + i * 4),
      i * 6,
    );
  g.setIndex(new THREE.BufferAttribute(ix, 1));
  CFX.tr = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  CFX.tr.frustumCulled = false;
  CFX.tr.renderOrder = 6;
  SC.add(CFX.tr);
  CFX.trN = N2;

  // muzzle flash: a star seen from the front and two long tongues seen from the side
  const star = fxTex(3, (c, r) => {
      c.translate(64, 64);
      const q = c.createRadialGradient(0, 0, 0, 0, 0, 60);
      q.addColorStop(0, 'rgba(255,255,240,1)');
      q.addColorStop(0.25, 'rgba(255,214,120,.95)');
      q.addColorStop(0.6, 'rgba(255,130,30,.5)');
      q.addColorStop(1, 'rgba(255,80,0,0)');
      c.fillStyle = q;
      c.beginPath();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU,
          d = i % 2 ? 14 + r() * 8 : 34 + r() * 28;
        c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
      }
      c.fill();
    }),
    tongue = fxTex(5, (c) => {
      const q = c.createLinearGradient(0, 0, 128, 0);
      q.addColorStop(0, 'rgba(255,255,235,1)');
      q.addColorStop(0.3, 'rgba(255,205,110,.9)');
      q.addColorStop(1, 'rgba(255,90,10,0)');
      c.fillStyle = q;
      c.beginPath();
      c.moveTo(0, 54);
      c.quadraticCurveTo(40, 22, 128, 64);
      c.quadraticCurveTo(40, 106, 0, 74);
      c.fill();
    }),
    fm = (map) =>
      new THREE.MeshBasicMaterial({
        map,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      });
  const M1 = fm(star),
    M2 = fm(tongue),
    front = new THREE.PlaneGeometry(1, 1),
    side = new THREE.PlaneGeometry(1, 0.6);
  side.translate(0.5, 0, 0);
  side.rotateY(-PI / 2); // the tongue now runs along +Z
  CFX.muz = [...Array(8)].map(() => {
    const o = new THREE.Group();
    o.add(new THREE.Mesh(front, M1));
    for (const a of [0, PI / 2]) {
      const s = new THREE.Mesh(side, M2);
      s.rotation.z = a;
      o.add(s);
    }
    o.visible = false;
    o.renderOrder = 7;
    SC.add(o);
    return o;
  });

  // brass
  const cg = new THREE.CylinderGeometry(0.085, 0.095, 0.42, 8);
  cg.rotateZ(PI / 2);
  CFX.shell = new THREE.InstancedMesh(
    cg,
    new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.3 }),
    72,
  );
  CFX.shell.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(72 * 3), 3);
  CFX.shell.count = 0;
  CFX.shell.frustumCulled = false;
  SC.add(CFX.shell);

  // marks that lie on a surface
  const pg = new THREE.PlaneGeometry(2, 2),
    red = (c, a = 1) => (c.fillStyle = `rgba(255,255,255,${a})`);
  const mark = (tex, o, cap) => {
    const m = new THREE.InstancedMesh(
      pg,
      new THREE.MeshStandardMaterial(
        Object.assign(
          {
            map: tex,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            polygonOffsetUnits: -4,
            roughness: 0.9,
          },
          o,
        ),
      ),
      cap,
    );
    m.count = 0;
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.renderOrder = 1;
    SC.add(m);
    return m;
  };
  const hole = (rim, ring) => (c, r) => {
    c.fillStyle = ring;
    blot(c, r, 34, 30, 9);
    c.strokeStyle = 'rgba(40,36,32,.55)';
    for (let i = 0; i < 7; i++) {
      const a = r() * TAU;
      c.lineWidth = 1 + r();
      c.beginPath();
      c.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14);
      c.lineTo(64 + Math.cos(a + 0.2) * (30 + r() * 24), 64 + Math.sin(a + 0.2) * (30 + r() * 24));
      c.stroke();
    }
    c.fillStyle = rim;
    c.beginPath();
    c.arc(64, 64, 19, 0, TAU);
    c.fill();
    c.fillStyle = '#050505';
    c.beginPath();
    c.arc(64, 65, 12, 0, TAU);
    c.fill();
  };
  const blood = { color: 0x260101, roughness: 0.3, envMapIntensity: 0.35 };
  CFX.mark = {
    hole: mark(fxTex(11, hole('#4c463f', 'rgba(205,198,186,.5)')), {}, 130),
    metal: mark(fxTex(12, hole('#d8d8da', 'rgba(190,190,195,.55)')), { metalness: 0.6, roughness: 0.35 }, 90),
    dirt: mark(
      fxTex(13, (c, r) => {
        c.fillStyle = 'rgba(40,28,16,.5)';
        blot(c, r, 40, 46, 13);
      }),
      {},
      90,
    ),
    drop: mark(
      fxTex(14, (c, r) => {
        red(c);
        blot(c, r, 3, 8, 40);
        blot(c, r, 16, 52, 7);
      }),
      blood,
      240,
    ),
    splat: mark(
      fxTex(15, (c, r) => {
        red(c, 0.92);
        blot(c, r, 14, 26, 24);
        blot(c, r, 70, 60, 7);
        for (let i = 0; i < 7; i++) {
          // runs
          const x = 34 + r() * 60;
          c.fillRect(x, 60, 1.5 + r() * 2.5, 20 + r() * 42);
        }
      }),
      blood,
      90,
    ),
    pool: mark(
      fxTex(16, (c, r) => {
        red(c, 0.96);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU,
            d = 20 + r() * 12;
          c.beginPath();
          c.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 18 + r() * 10, 0, TAU);
          c.fill();
        }
        c.fillRect(44, 44, 40, 40);
      }),
      Object.assign({}, blood, { roughness: 0.16, envMapIntensity: 0.5 }),
      60,
    ),
  };
  const d = document.createElement('div');
  d.id = 'hitm';
  document.body.appendChild(d);
  const s = document.createElement('div');
  s.id = 'scope';
  document.body.appendChild(s);
  CFX.hm = d;
  CFX.scope = s;
  CFX.ready = true;
}
const _z = new THREE.Vector3(0, 0, 1),
  _n = new THREE.Vector3(),
  _o = new THREE.Object3D(),
  _mz = new THREE.Vector3(),
  _cq = new THREE.Quaternion();
/* the real end of the barrel of whoever fired, as drawn; null if they are not on screen */
function muzzleOf(who) {
  const c = who === P ? PLC : who && OB.ped.get(who);
  if (!c || !c.wm || !c.g.parent) return null;
  c.g.updateMatrixWorld(true);
  return c.wm.localToWorld(_mz.copy(c.wm.userData.muz));
}
function combatFx(dt) {
  if (!CFX.ready) return null;
  // ---- tracers
  const P3 = CFX.tr.geometry.attributes.position,
    C3 = CFX.tr.geometry.attributes.color,
    a = P3.array,
    col = C3.array;
  let n = 0;
  for (const b of BUL) {
    if (b.k || b.hh === undefined || n >= CFX.trN) continue;
    const s = Math.hypot(b.vx, b.vy, b.vh || 0) || 1,
      dx = b.vx / s,
      dy = b.vy / s,
      dh = (b.vh || 0) / s,
      gone = b.x0 === undefined ? 40 : dist(b.x0, b.y0, b.x, b.y) - 9,
      L = Math.min(gone, b.own === 'p' ? 78 : 46);
    if (L < 4) continue;
    const ex = b.x - CAM.px,
      eh = b.hh - CAM.py,
      ey = b.y - CAM.pz,
      D2 = Math.hypot(ex, eh, ey);
    // sideways from both the flight and the line of sight
    let wx = dh * ey - dy * eh,
      wh = dy * ex - dx * ey,
      wy = dx * eh - dh * ex;
    const wl = Math.hypot(wx, wh, wy) || 1,
      w = (0.11 + D2 * 0.0011) / wl;
    wx *= w;
    wh *= w;
    wy *= w;
    const i = n * 12,
      tx = b.x - dx * L,
      th = b.hh - dh * L,
      ty = b.y - dy * L;
    a.set(
      [
        b.x + wx,
        b.hh + wh,
        b.y + wy,
        b.x - wx,
        b.hh - wh,
        b.y - wy,
        tx + wx * 0.3,
        th + wh * 0.3,
        ty + wy * 0.3,
        tx - wx * 0.3,
        th - wh * 0.3,
        ty - wy * 0.3,
      ],
      i,
    );
    if (b.own === 'p') col.set([1, 0.86, 0.5, 1, 0.86, 0.5, 0.05, 0.02, 0, 0.05, 0.02, 0], i);
    else col.set([1, 0.5, 0.28, 1, 0.5, 0.28, 0.05, 0.01, 0, 0.05, 0.01, 0], i);
    n++;
  }
  CFX.tr.geometry.setDrawRange(0, n * 6);
  P3.needsUpdate = C3.needsUpdate = true;

  // ---- muzzle flashes
  let light = null,
    best = 0;
  CFX.muz.forEach((o, i) => {
    const m = MUZ[MUZ.length - 1 - i];
    o.visible = !!m && !(m.who === P && CAM.scope);
    if (!m) return;
    const q = muzzleOf(m.who);
    if (q) o.position.copy(q);
    else o.position.set(m.x + Math.cos(m.a) * 13, m.h, m.y + Math.sin(m.a) * 13);
    if (!m.rot) m.rot = rnd(0.1, TAU);
    const k = m.s * (1 - (m.t / m.l) * 0.5);
    o.rotation.set(0, PI / 2 - m.a, 0);
    o.rotateZ(m.rot);
    o.children[0].scale.setScalar(5.2 * k);
    o.children[1].scale.setScalar(8.5 * k);
    o.children[2].scale.setScalar(8.5 * k);
    const d = dist(o.position.x, o.position.z, CAM.px, CAM.pz);
    pxAdd(FXP.a, o.position.x, o.position.y, o.position.z, 20 * k, 1, 0.62, 0.25, 0.5);
    const v = (m.s * 0.34) / (1 + d / 260);
    if (v > best) {
      best = v;
      light = [v, o.position.x + Math.cos(m.a) * 5, o.position.y + 2, o.position.z + Math.sin(m.a) * 5];
    }
  });

  // ---- brass
  let sn = 0;
  for (const s of SHELL) {
    if (s.t < 0 || sn >= 72) continue;
    _o.position.set(s.x, s.h, s.y);
    _o.rotation.set(s.rest ? 0 : s.a * 0.7, s.a, s.rest ? 0 : s.a * 1.3);
    _o.scale.set(1 + s.big * 0.7, 1 + s.big * 0.5, 1 + s.big * 0.5);
    _o.updateMatrix();
    CFX.shell.setMatrixAt(sn, _o.matrix);
    CFX.shell.setColorAt(sn, poolC.setRGB(...(s.big === 2 ? [0.62, 0.05, 0.04] : [0.86, 0.6, 0.22])));
    sn++;
  }
  CFX.shell.count = sn;
  if (sn) CFX.shell.instanceMatrix.needsUpdate = CFX.shell.instanceColor.needsUpdate = true;

  // ---- marks
  for (const k in CFX.mark) CFX.mark[k].count = 0;
  for (const d of DEC) {
    const M2 = CFX.mark[d.k];
    if (!M2 || M2.count >= M2.instanceMatrix.count) continue;
    let { x, y, h, nx, ny, nh } = d;
    if (d.v) {
      // stuck to a vehicle: remember the spot relative to it
      const v = d.v,
        c = Math.cos(v.a),
        s = Math.sin(v.a),
        g = (v.gy || 0) + (v.hz || 0);
      if (!d.at)
        d.at = [
          (x - v.x) * c + (y - v.y) * s,
          -(x - v.x) * s + (y - v.y) * c,
          h - g,
          nx * c + ny * s,
          -nx * s + ny * c,
        ];
      const q = d.at;
      x = v.x + q[0] * c - q[1] * s;
      y = v.y + q[0] * s + q[1] * c;
      h = g + q[2];
      nx = q[3] * c - q[4] * s;
      ny = q[3] * s + q[4] * c;
    }
    if (dist(x, y, CAM.px, CAM.pz) > 1300) continue;
    if (nh > 0.9 && !d.slope) {
      // lie along the slope
      const e = 3,
        sx = (floorH(x + e, y) - floorH(x - e, y)) / (2 * e),
        sy = (floorH(x, y + e) - floorH(x, y - e)) / (2 * e);
      d.slope = Math.abs(sx) < 1 && Math.abs(sy) < 1 ? [-sx, 1, -sy] : [0, 1, 0];
    }
    const S = d.slope;
    if (S) _n.set(S[0], S[1], S[2]).normalize();
    else _n.set(nx, nh, ny).normalize();
    const end = clamp((d.l - d.t) / 4, 0, 1),
      r = d.r * (d.grow ? 0.25 + 0.75 * smooth(0, d.grow, d.t) : 1) * end,
      lift = S ? 0.5 : 0.12;
    _o.position.set(x + _n.x * lift, h + _n.y * lift, y + _n.z * lift);
    _o.quaternion.setFromUnitVectors(_z, _n);
    if (d.k !== 'splat') _o.quaternion.multiply(_cq.setFromAxisAngle(_z, d.a));
    _o.scale.set(r, r, 1);
    _o.updateMatrix();
    M2.setMatrixAt(M2.count++, _o.matrix);
  }
  for (const k in CFX.mark) if (CFX.mark[k].count) CFX.mark[k].instanceMatrix.needsUpdate = true;
  aimHud();
  return light;
}
/* crosshair: opens up with movement and recoil, closes when you aim. Hit marker: white for a hit, red for a kill */
function aimHud() {
  const W2 = WPN[P.wp],
    xh = $('#xh'),
    mel = W2.mel && !P.veh,
    px = innerHeight / 2 / Math.tan(((CAM.fov || 60) * PI) / 360),
    gap = mel ? 0 : clamp((W2.spr || 0.02) * aimSpread() * px, 3, 90);
  CFX.gap = lerp(CFX.gap || gap, gap, 0.35);
  xh.style.setProperty('--g', CFX.gap.toFixed(1) + 'px');
  xh.dataset.k = mel ? 'dot' : W2.cat === 'shotgun' ? 'ring' : P.rl > 0 ? 'load' : '';
  const on = !!CAM.scope && G.state === 'play' && !G.paused && !DLG.cut;
  if (CFX.on !== on) {
    CFX.on = on;
    document.body.classList.toggle('scoped', on);
  }
  const h = G.hm && G.state === 'play' && !DLG.cut ? G.hm : null,
    k = h ? (h.kill ? 'kill' : h.head ? 'head' : 'hit') : '';
  if (CFX.hk !== k) CFX.hm.className = CFX.hk = k;
  if (h) CFX.hm.style.opacity = clamp(h.t / 0.15, 0, 1);
}
