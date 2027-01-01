'use strict';
/* =====================================================================
   Recorded moves (models/animations/actions.glb) and how people hold weapons.
   RChar.pose calls actionPre before the animation mixer runs and actionPost after it.
   s.p is the person from the game (P or an entry of PED); this file only reads from it.
   ===================================================================== */
const FIDGET = ['look_around', 'breathe', 'yawn', 'arms_folded', 'shake_head'];
const ACT = { clips: {}, ready: false };
const LEGS = /Pelvis|Thigh|Calf|Foot|Toe|^Bip01\./;
function loadActions() {
  if (!THREE.GLTFLoader || !RB.ready) return Promise.resolve();
  return new Promise((ok) =>
    new THREE.GLTFLoader().load(
      'models/animations/actions.glb',
      (g) => {
        for (const c of g.animations) {
          c.tracks = c.tracks.filter(
            (t) => t.name.endsWith('.quaternion') || /^Bip01(_Pelvis)?\.position$/.test(t.name),
          );
          ACT.clips[c.name] = c;
          // the same move for somebody whose legs are busy walking
          ACT.clips[c.name + '#up'] = new THREE.AnimationClip(
            c.name + '#up',
            c.duration,
            c.tracks.filter((t) => !LEGS.test(t.name)),
          );
        }
        ACT.ready = true;
        ok();
        // small things people do while they stand around; not worth waiting for
        new THREE.GLTFLoader().load(
          'models/animations/male.glb',
          (m) => {
            for (const c of m.animations)
              if (FIDGET.includes(c.name) || /^(walk|run)_hurt$/.test(c.name)) {
                c.tracks = c.tracks.filter(
                  (t) => t.name.endsWith('.quaternion') || /^Bip01(_Pelvis)?\.position$/.test(t.name),
                );
                ACT.clips[c.name] = c;
              }
          },
          undefined,
          () => {},
        );
      },
      undefined,
      (e) => {
        console.warn('actions failed to load', e.message || '');
        ok();
      },
    ),
  );
}
const ease = (x) => smooth(0, 1, x);
/* blows that have a recording: [clip, start, moment of impact, end] in clip seconds */
const BLOW = {
  jab: ['punch_jab', 0.05, 0.3, 0.72],
  cross: ['punch_cross', 0.08, 0.4, 0.92],
  haymaker: ['punch_hook', 0.02, 0.27, 0.48],
  overhead: ['throw', 0.14, 0.42, 1.1],
  chop: ['throw', 0.14, 0.42, 1.1],
};
/* the others: where the striking hand goes, in metres (+x = their left, y = up, +z = forward), at the wind-up, the
   impact and the follow-through, and how far the shoulders turn at each */
const PATH = {
  hook: ['L', [0.42, 1.36, 0.16], [-0.02, 1.5, 0.5], [-0.24, 1.44, 0.3], [0.5, -0.7, -0.8]],
  body: ['L', [0.3, 1.08, 0.04], [0.02, 1.14, 0.56], [-0.05, 1.18, 0.42], [0.4, -0.55, -0.5]],
  uppercut: ['R', [-0.2, 0.95, 0.06], [-0.02, 1.52, 0.44], [0.02, 1.78, 0.3], [-0.5, 0.55, 0.7]],
  slap: ['R', [-0.66, 1.34, -0.06], [-0.04, 1.52, 0.56], [0.42, 1.36, 0.3], [-0.7, 0.35, 0.8]],
  backslap: ['R', [0.36, 1.42, 0.2], [-0.08, 1.52, 0.58], [-0.66, 1.42, 0.16], [0.7, 0, -0.7]],
  slash: ['R', [-0.6, 1.5, -0.06], [-0.04, 1.28, 0.6], [0.4, 1.06, 0.3], [-0.7, 0.3, 0.8]],
  backslash: ['R', [0.34, 1.2, 0.2], [-0.06, 1.28, 0.6], [-0.66, 1.46, 0.1], [0.7, 0, -0.7]],
};
/* in first person the recorded jab and cross pass below the eyes, so they follow these instead */
const EYE = {
  jab: ['L', [0.13, 1.42, 0.3], [0, 1.55, 0.74], [0.1, 1.46, 0.45], [0.2, -0.3, -0.1]],
  cross: ['R', [-0.13, 1.42, 0.28], [0, 1.55, 0.76], [-0.1, 1.46, 0.45], [-0.2, 0.35, 0.1]],
  haymaker: ['R', [-0.5, 1.5, 0.2], [0.02, 1.54, 0.7], [0.3, 1.38, 0.4], [-0.5, 0.35, 0.6]],
};

/* choose the recorded moves for this frame. Returns true when they control the whole body */
function actionPre(rc, s, dt) {
  const p = s.p;
  if (!p || !ACT.ready) return false;
  const want = {},
    me = p === P,
    moving = (s.st === 'walk' || s.st === 'panic') && (s.sp || 0) > 8;
  let full = false,
    rate = 14;
  const use = (n, t, legs = true, w = 1) => {
    want[legs ? n : n + '#up'] = [t, w];
    full = full || legs;
  };
  // how long this state has lasted, so a fall plays from its start
  const key = p.dead ? 'dead' : p.down > 0 ? 'down' : 'up';
  if (rc.ak !== key || rc.ap !== p) {
    rc.at = rc.ap === p || !p.dead || (p.dt || 0) < 0.3 ? 0 : 9;
    rc.ak = key;
    rc.ap = p;
    rc.dn0 = p.down;
  }
  rc.at += dt;
  rc.tip = null;
  const t = rc.at;
  if (s.st === 'sit' || s.st === 'bike') return false;
  if (key === 'dead') {
    rate = 20;
    const f = p.fall || 'back';
    if (f === 'back') use(p.hard ? 'knockback' : 'death', p.hard ? Math.min(t, 0.86) : clamp(0.24 + t * 1.5, 0, 2.36));
    else {
      // knees give way, then the body tips over and goes limp
      use('sneak_idle', 0.5, true, t < 0.16 ? 1 : 1 - ease((t - 0.16) / 0.5) * 0.72);
      const k = ease((t - (f === 'knees' ? 0.3 : 0.12)) / 0.42);
      rc.tip = f === 'side' ? [0.25 * k, (rc.g.id % 2 ? 1 : -1) * 1.45 * k] : [1.42 * k, 0.12 * k];
    }
  } else if (key === 'down') {
    rate = 20;
    const up = Math.min(1.2, rc.dn0 * 0.62);
    if (p.down > up) use('knockback', clamp(0.08 + t * 1.3, 0, 0.86));
    else use('get_up', 1.56 * (1 - p.down / up));
  } else if (s.st !== 'swim') {
    const air = (p.jz || 0) > 0.5 && me;
    if (me && P.jw > 0) use('jump_start', 0);
    else if (air && !P.jrun) use('jump_air', 0.5 + t * 0.2);
    else if (me && P.land > 0 && !air) {
      const k = 1 - P.land / P.land0;
      use('jump_land', 0.13 + k * 0.85, !moving || P.land0 > 0.4, moving ? 0.45 * (1 - k) : 1 - k * k);
    } else if (p.crouch) {
      use(moving ? 'sneak_walk' : 'sneak_idle', moving ? (s.wk * 0.52) % 2 : (s.t * 0.6) % 2.9);
    }
    // the character you play: fidgets when left alone, limps when badly hurt
    if (me) {
      if (s.st !== 'idle' || s.aim || s.guard || s.talk || p.mv || p.fl || p.crouch || P.rl > 0 || P.land > 0) {
        rc.fi = null;
        rc.ft = rnd(5, 9);
      } else if (!rc.fi) {
        if ((rc.ft = (rc.ft || 0) - dt) < 0) {
          const one = !rc.wm || WPN[rc.wm.userData.w].hold !== 2;
          const n = pick(one ? FIDGET : ['look_around', 'breathe']);
          if (ACT.clips[n]) rc.fi = { n, t: 0 };
        }
      } else {
        const d = ACT.clips[rc.fi.n].duration;
        rate = 5;
        rc.fi.t += dt;
        if (rc.fi.t < d - 0.25) use(rc.fi.n, rc.fi.t);
        else {
          rc.fi = null;
          rc.ft = rnd(6, 14);
        }
      }
      const v = (s.sp || 0) / 1.12 / U,
        h = v > 3 ? 'run_hurt' : 'walk_hurt';
      if (s.st === 'walk' && v > 0.6 && (P.limp > 0 || P.hp < 22) && !air && !s.aim && !p.crouch && ACT.clips[h]) {
        rate = 6;
        rc.lt =
          ((rc.lt || 0) + dt * (v > 3 ? clamp(v / 5, 0.7, 1.7) : clamp(v / 0.9, 0.7, 2.4))) % ACT.clips[h].duration;
        use(h, rc.lt);
      }
    }
    const q = p.mv;
    if (q) {
      const m = MOVES[q.k],
        b = BLOW[q.k];
      rate = 30;
      use('fight_stance_enter', 0.83, !moving);
      if (b) {
        const u = q.t < m.hit ? lerp(b[1], b[2], ease(q.t / m.hit)) : lerp(b[2], b[3], (q.t - m.hit) / (m.dur - m.hit));
        delete want['fight_stance_enter' + (moving ? '#up' : '')];
        use(b[0], u, !moving);
      }
    } else if (me && P.thr) use('throw', lerp(0.14, 0.75, 1 - P.thr.t / 0.42), !moving);
    else if (s.guard && !air) use('fight_stance_enter', 0.83, !moving);
    if (p.fl && !q) use(p.fl.zone === 'head' ? 'hit_head' : 'hit_chest', 0.33 * (1 - p.fl.t / p.fl.t0), false);
  }
  const C = (rc.cl = rc.cl || {});
  for (const n in want) if (!C[n]) C[n] = { a: rc.mixer.clipAction(ACT.clips[n]).play(), w: 0 };
  let busy = 0;
  for (const n in C) {
    const c = C[n],
      q = want[n];
    c.w += ((q ? q[1] : 0) - c.w) * (1 - Math.exp(-dt * rate));
    if (!q && c.w < 0.01) {
      c.a.stop();
      delete C[n];
      continue;
    }
    if (q) c.a.time = clamp(q[0], 0, c.a.getClip().duration - 0.001);
    c.a.timeScale = 0;
    c.a.enabled = true;
    // the mixer averages by weight, so a big number is what "instead of walking" means
    c.a.setEffectiveWeight(Math.min(60, c.w / Math.max(0.016, 1 - c.w)));
    c.a.setEffectiveTimeScale(0);
    if (!n.endsWith('#up')) busy = Math.max(busy, c.w);
  }
  return full || busy > 0.5;
}

/* ---------- reaching, turning and gripping ---------- */
const _s = new THREE.Vector3(),
  _e = new THREE.Vector3(),
  _h = new THREE.Vector3(),
  _t = new THREE.Vector3(),
  _pl = new THREE.Vector3(),
  _m1 = new THREE.Matrix4(),
  _m2 = new THREE.Matrix4(),
  _fw = new THREE.Vector3(),
  _up = new THREE.Vector3(),
  _sd = new THREE.Vector3(),
  _Z = new THREE.Vector3(0, 0, 1);
Object.assign(RChar.prototype, {
  /* a bone's position in the character's own space */
  at3(name, out) {
    const b = this.bone[name];
    b.updateWorldMatrix(true, false);
    return this.g.worldToLocal(b.getWorldPosition(out));
  },
  /* put a hand at (x,y,z) metres, elbow towards (px,py,pz) */
  reach(side, x, y, z, px, py, pz, k = 1) {
    const S = this.at3(side + '_UpperArm', _s),
      E = this.at3(side + '_Forearm', _e),
      H2 = this.at3(side + '_Hand', _h),
      a = S.distanceTo(E),
      b = E.distanceTo(H2);
    _t.set(x * U, y * U, z * U).sub(S);
    const d = clamp(_t.length(), Math.abs(a - b) + 0.1, a + b - 0.05);
    _t.normalize();
    const u = (a * a + d * d - b * b) / (2 * d),
      h = Math.sqrt(Math.max(0, a * a - u * u));
    _pl.set(px, py, pz);
    _pl.addScaledVector(_t, -_pl.dot(_t)).normalize();
    const ex = _t.x * u + _pl.x * h,
      ey = _t.y * u + _pl.y * h,
      ez = _t.z * u + _pl.z * h,
      tx = _t.x * d,
      ty = _t.y * d,
      tz = _t.z * d;
    this.point(side + '_UpperArm', side + '_Forearm', ex, ey, ez, k);
    this.point(side + '_Forearm', side + '_Hand', tx - ex, ty - ey, tz - ez, k);
  },
  /* turn a bone by an angle about an axis given in the character's own space */
  turn(name, ax, ay, az, ang) {
    const b = this.bone[name];
    if (!b || !ang) return;
    b.parent.updateWorldMatrix(true, false);
    b.parent.getWorldQuaternion(_p).invert();
    this.g.getWorldQuaternion(_w);
    _d.set(ax, ay, az).applyQuaternion(_w).applyQuaternion(_p).normalize();
    b.quaternion.premultiply(_q.setFromAxisAngle(_d, ang));
  },
  /* aim the fingers along f with the thumb towards u (character space) */
  palm(side, f, u) {
    const hb = this.bone[side + '_Hand'];
    if (!hb || !this.bone[side + '_Finger2'] || !this.bone[side + '_Finger0']) return;
    const basis = (F, T, out) => {
      F.normalize();
      T.addScaledVector(F, -T.dot(F)).normalize();
      _sd.crossVectors(F, T);
      return out.makeBasis(F, T, _sd);
    };
    this.at3(side + '_Hand', _h);
    this.at3(side + '_Finger2', _fw).sub(_h);
    this.at3(side + '_Finger1', _up);
    this.at3(side + '_Finger4', _e);
    _up.sub(_e); // little finger to index finger: the thumb side
    basis(_fw, _up, _m1);
    basis(_s.set(...f), _t.set(...u), _m2);
    _m2.multiply(_m1.transpose());
    _q.setFromRotationMatrix(_m2); // in character space
    this.g.getWorldQuaternion(_w);
    _q.premultiply(_w).multiply(_w.invert());
    hb.getWorldQuaternion(_w);
    _q.multiply(_w);
    hb.parent.getWorldQuaternion(_p).invert();
    hb.quaternion.copy(_p.multiply(_q));
  },
  /* close a hand: 0 = flat, 1 = fist. In this skeleton every finger joint bends about its own z axis. */
  grip(side, k) {
    for (const n of [0, 1, 2, 3, 4])
      for (const j of ['', '1', '2']) {
        const nm = `${side}_Finger${n}${j}`,
          b = this.bone[nm];
        if (!b) continue;
        const a = n ? (j === '' ? 1.3 : j === '1' ? 1.55 : 0.9) : j === '' ? 0.1 : 0.6;
        b.quaternion.copy(this.rest[nm]).multiply(_q.setFromAxisAngle(_Z, a * k));
      }
  },
  head(on) {
    const b = this.bone.Head;
    if (b) b.scale.setScalar(on ? 1 : 0.001);
  },
  /* stain the body where it was hit */
  wound(q) {
    const S = q.ang !== undefined && q.h > 12 ? (q.zone === 'arm' ? 1 : 0) : 0,
      name =
        q.zone === 'head'
          ? 'Head'
          : q.zone === 'leg'
            ? (q.h > 7 ? ['L_Thigh', 'R_Thigh'] : ['L_Calf', 'R_Calf'])[this.g.id % 2]
            : S
              ? ['L_UpperArm', 'R_UpperArm'][this.g.id % 2]
              : q.h > 16
                ? 'Spine2'
                : 'Spine1',
      b = this.bone[name];
    if (!b) return;
    const list = (this.wnds = this.wnds || []);
    if (list.length > 9) return;
    const r = { head: 0.085, leg: 0.06, arm: 0.045 }[q.zone] || 0.115,
      m = new THREE.Mesh(bloodGeo(), bloodMat());
    b.updateWorldMatrix(true, false);
    b.getWorldPosition(_a);
    const a = q.ang + PI + rnd(-0.5, 0.5);
    m.position.set(
      _a.x + Math.cos(a) * r * U,
      _a.y + (q.zone === 'head' ? 0.07 : rnd(-0.05, 0.08)) * U,
      _a.z + Math.sin(a) * r * U,
    );
    m.scale.setScalar(rnd(0.7, 1.2) * (q.zone === 'head' ? 1 : 1.2));
    m.rotation.set(rnd(TAU), rnd(TAU), rnd(TAU));
    b.attach(m);
    list.push(m);
  },
  clean() {
    for (const m of this.wnds || []) if (m.parent) m.parent.remove(m);
    this.wnds = null;
    this.wn = 0;
    this.ap = null;
    this.gp = null;
    this.head(true);
    for (const n in this.cl || {}) this.cl[n].a.stop();
    this.cl = null;
  },
});
let BLG = null,
  BLM = null;
const bloodMat = () =>
  BLM ||
  (BLM = new THREE.MeshStandardMaterial({ color: 0x3a0303, roughness: 0.35, metalness: 0, envMapIntensity: 0.4 }));
function bloodGeo() {
  if (BLG) return BLG;
  const b = new GB(),
    r = mulberry(9);
  for (let i = 0; i < 9; i++) {
    const d = i ? 0.25 + r() * 0.5 : 0,
      a = r() * TAU,
      z = (i ? 0.16 + r() * 0.2 : 0.5) * 0.9;
    b.sph(Math.cos(a) * d, Math.sin(a) * d * 0.8, (r() - 0.5) * 0.3, z, z, z * 0.5, 8, 6);
  }
  return (BLG = b.geo());
}

/* after the recorded moves: blows without a recording, the jolt of a hit, and weapons in hands */
function actionPost(rc, s, dt) {
  const p = s.p,
    me = p === P,
    up = !p.dead && !(p.down > 0);
  if (rc.tip) {
    rc.m.rotation.x += rc.tip[0];
    rc.m.rotation.z = rc.tip[1];
    const k = Math.max(Math.abs(rc.tip[0]), Math.abs(rc.tip[1])) / 1.45;
    rc.m.position.y += k * 1.9;
    // keep the middle of the body, not the feet, where the game has the person
    rc.m.position.z -= Math.sin(rc.tip[0]) * 11;
    rc.m.position.x = Math.sin(rc.tip[1]) * 11;
  } else rc.m.rotation.z = rc.m.position.x = 0;
  // a hit throws the chest and head the way the bullet or fist was going
  if (p.fl && up) {
    const u = 1 - p.fl.t / p.fl.t0,
      k = Math.sin(Math.min(1, u * 2.4) * (PI / 2)) * (1 - ease((u - 0.35) / 0.65)),
      f = Math.cos(p.fl.a) * k,
      l = -Math.sin(p.fl.a) * k,
      z = p.fl.zone;
    if (z !== 'leg') {
      const j = z === 'head' ? 0.28 : 0.42;
      rc.turn('Spine1', 1, 0, 0, f * j);
      rc.turn('Spine1', 0, 0, 1, -l * j);
      rc.turn('Spine1', 0, 1, 0, p.fl.v * k * 0.5);
      if (z === 'head') {
        rc.turn('Head', 1, 0, 0, f * 0.7);
        rc.turn('Head', 0, 1, 0, (l || p.fl.v * 0.4) * 0.9);
      }
    } else {
      rc.turn(p.fl.v > 0 ? 'L_Calf' : 'R_Calf', 1, 0, 0, k * 0.7);
      rc.turn('Spine', 1, 0, 0, k * 0.35);
    }
  }
  const q = p.mv;
  if (q && up) {
    const m = MOVES[q.k],
      w = PATH[q.k] || (s.eye && EYE[q.k]),
      a = clamp(q.t / m.hit, 0, 1),
      b = clamp((q.t - m.hit) / (m.dur - m.hit), 0, 1);
    if (w) {
      const [side, A, B, C, T] = w,
        wind = ease(a / 0.45),
        go = a < 0.45 ? 0 : Math.pow((a - 0.45) / 0.55, 1.6),
        out = ease(b / 0.45),
        back = ease((b - 0.4) / 0.6),
        v = [0, 1, 2].map((i) => lerp(lerp(A[i], B[i], go), C[i], out));
      rc.turn('Spine1', 0, 1, 0, lerp(lerp(T[0] * wind, T[1], go), T[2], out) * (1 - back) * -0.8);
      rc.reach(side, ...v, side === 'L' ? 0.8 : -0.8, -0.5, -0.3, wind * (1 - back));
    } else if (q.k === 'kick' || q.k === 'stomp') {
      const lift = ease(a / 0.5) * (1 - ease(b)),
        ext = Math.pow(clamp((a - 0.5) / 0.5, 0, 1), 1.5) * (1 - ease(b * 1.6));
      if (q.k === 'kick') {
        rc.turn('Spine', 1, 0, 0, -0.35 * lift);
        rc.point('R_Thigh', 'R_Calf', -0.06, lerp(-0.25, 0.02, ext), 1, lift);
        rc.point('R_Calf', 'R_Foot', 0, lerp(-1, -0.02, ext), lerp(-0.25, 1, ext), lift);
      } else {
        rc.turn('Spine', 1, 0, 0, 0.3 * lift);
        rc.point('R_Thigh', 'R_Calf', -0.05, lerp(0.1, -0.8, ext), 0.9, lift);
        rc.point('R_Calf', 'R_Foot', 0, -1, lerp(-0.3, 0.1, ext), lift);
      }
    }
  }
  if (up && s.eye && s.guard) {
    // keep the guard where the eyes can see it
    const b = Math.sin(s.t * 2.2) * 0.008,
      on = q ? (PATH[q.k] || EYE[q.k] || [])[0] : 0;
    if (on !== 'L') rc.reach('L', 0.13, 1.44 + b, 0.44, 0.7, -1, 0);
    if (on !== 'R') rc.reach('R', -0.15, 1.45 - b, 0.46, -0.7, -1, 0);
  }
  if (up && (q || s.guard)) {
    rc.grip('L', 1);
    if (!rc.wm) rc.grip('R', 1);
  }
  if (p.crouch && up) rc.turn('Spine1', 1, 0, 0, s.aim ? -0.55 : -0.3);
  if (up && !(me && P.wet)) holdWeapon(rc, s, dt);
  else if (rc.wm) followHand(rc);
  if (p.wnd && (rc.wn || 0) < p.wnd.length) {
    rc.wn = rc.wn || 0;
    while (rc.wn < p.wnd.length) rc.wound(p.wnd[rc.wn++]);
  }
}
const _qa = new THREE.Quaternion(),
  _em = new THREE.Euler();
/* a weapon that simply hangs in, or swings with, the right hand */
function followHand(rc) {
  const w = rc.wm;
  rc.at3('R_Hand', _h);
  rc.at3('R_Finger2' in rc.bone ? 'R_Finger2' : 'R_Hand', _fw).sub(_h);
  const l = _fw.length() || 1;
  _fw.divideScalar(l);
  rc.at3('R_Forearm', _e);
  _up.subVectors(_h, _e).normalize(); // along the forearm
  const W2 = WPN[w.userData.w],
    f =
      W2.mel || W2.thr
        ? _sd
            .copy(_fw)
            .lerp(_s.set(0, 0.35, 0.75), W2.mel ? 0.45 : 0)
            .normalize()
        : _sd
            .copy(_up)
            .lerp(_s.set(0, -0.4, 0.5), 0.35)
            .normalize();
  w.position.copy(_h).addScaledVector(_fw, l * 0.85);
  _t.set(0, 1, 0);
  if (Math.abs(f.y) > 0.9) _t.set(0, 0, 1);
  _m1.lookAt(f, _s.set(0, 0, 0), _t);
  w.quaternion.setFromRotationMatrix(_m1);
  rc.grip('R', 0.85);
  rc.gp = null;
}
/* Guns: first decide where the gun is, then bring both hands to it. Everything is in metres from the feet. */
function holdWeapon(rc, s, dt) {
  const wm = rc.wm;
  if (!wm) return;
  const w = wm.userData.w,
    W2 = WPN[w],
    p = s.p,
    me = p === P,
    two = W2.hold === 2,
    moving = s.st === 'walk' && (s.sp || 0) > 8;
  if (W2.mel || (W2.thr && !W2.shot) || p.mv) return followHand(rc);
  const rl = me && P.rl > 0 ? 1 - P.rl / P.rl0 : -1,
    rec = me ? P.rec : Math.max(0, p.rec || 0) * 0.5,
    aim = s.aim;
  if (!two && !aim && rl < 0 && !s.eye) return followHand(rc);
  const pitch = aim ? s.pitch || 0 : 0,
    c = Math.cos(pitch),
    sn = Math.sin(pitch),
    low = p.crouch ? -0.42 : 0;
  // where: grip position, yaw and pitch of the barrel
  let g;
  if (W2.hip) g = aim ? [-0.2, 1.06, 0.3, 0, pitch] : [-0.2, 1.0, 0.24, 0.35, -0.3];
  else if (aim && two) {
    // the stock sits in the right shoulder, and the whole gun swings around it
    const r = 0.3;
    g = [-0.12, 1.39 + sn * r, c * r - 0.01, 0, pitch];
  } else if (aim) g = [-0.03, 1.47 + sn * 0.56, 0.02 + c * 0.54, 0, pitch];
  else if (s.eye) {
    const b = moving ? Math.sin(s.wk * PI) * 0.012 : Math.sin(s.t * 1.6) * 0.004;
    g = two ? [-0.16, 1.33 + b, 0.27, 0.16, 0.02] : [-0.14, 1.38 + b, 0.44, 0.1, 0.06];
  } else if (two) {
    const b = moving ? Math.sin(s.wk * PI) * 0.03 : Math.sin(s.t * 1.6) * 0.006;
    g = [-0.17, 1.06 + b, 0.2, 0.75, -0.38];
  } else g = [-0.1, 1.3, 0.4, 0.2, 0.1];
  if (rl >= 0) g = two ? [-0.13, 1.24, 0.24, 0.3, 0.32] : [-0.06, 1.36, 0.4, 0.25, 0.42];
  g[1] += low;
  const G2 = (rc.gp = rc.gp || g.slice()),
    k = 1 - Math.exp(-dt * (aim ? 22 : 11));
  for (let i = 0; i < 5; i++) G2[i] += (g[i] - G2[i]) * k;
  const kick = Math.min(1.4, rec),
    yaw = G2[3],
    pt = G2[4] + kick * (two ? 0.07 : 0.2),
    cp = Math.cos(pt),
    F = [Math.sin(yaw) * cp, Math.sin(pt), Math.cos(yaw) * cp],
    R2 = [-Math.cos(yaw), 0, Math.sin(yaw)], // the gun's right
    Up = [F[1] * R2[2] * -1 + F[2] * R2[1], F[0] * R2[2] - F[2] * R2[0], F[1] * R2[0] - F[0] * R2[1]];
  if (Up[1] < 0) Up.forEach((v, i) => (Up[i] = -v));
  const back = kick * (two ? 0.035 : 0.05),
    gx = G2[0] - F[0] * back,
    gy = G2[1] - F[1] * back,
    gz = G2[2] - F[2] * back;
  if (aim && two && !W2.hip) {
    rc.turn('Spine1', 0, 1, 0, -0.38); // right shoulder back
    rc.turn('Head', 0, 1, 0, 0.3);
    rc.turn('Head', 0, 0, 1, 0.12);
  }
  // right hand: the wrist is just behind and below the grip
  rc.reach('R', gx - F[0] * 0.075, gy - F[1] * 0.075 - 0.01, gz - F[2] * 0.075, -0.55, -1, -0.15);
  rc.palm('R', [F[0] - Up[0] * 0.35, F[1] - Up[1] * 0.35, F[2] - Up[2] * 0.35], Up);
  rc.grip('R', 0.9);
  // left hand: front of the gun, or around the other hand on a pistol, or fetching a magazine
  let fz = two ? W2.fg || 0.3 : 0.02,
    fy = two ? (W2.fy || 0) - 0.02 : -0.03,
    side = two ? 0.015 : 0.03,
    away = 0;
  if (rl >= 0) {
    // to the magazine, down to the belt, back to the magazine, then to the front (or work the slide)
    const mz = two ? 0.13 : 0,
      my = -0.1;
    const u = rl < 0.2 ? ease(rl / 0.2) : rl < 0.75 ? 1 : 1 - ease((rl - 0.75) / 0.25);
    fz = lerp(fz, mz, u);
    fy = lerp(fy, my, u);
    away = rl < 0.2 || rl > 0.68 ? 0 : Math.sin(((rl - 0.2) / 0.48) * PI);
  } else if (me && (W2.pump || W2.bolt) && P.cd > 0 && P.cd < W2.cd * 0.72 && W2.pump) {
    fz -= Math.sin(clamp(1 - P.cd / (W2.cd * 0.72), 0, 1) * PI) * 0.09;
  }
  let lx = gx + F[0] * fz + Up[0] * fy - R2[0] * side,
    ly = gy + F[1] * fz + Up[1] * fy,
    lz = gz + F[2] * fz + Up[2] * fy - R2[2] * side;
  lx = lerp(lx, 0.2, away);
  ly = lerp(ly, 0.98 + low, away);
  lz = lerp(lz, 0.1, away);
  rc.reach('L', lx - F[0] * 0.05 + (two ? 0.03 : 0.05), ly - 0.045, lz - F[2] * 0.07, 0.6, -1, 0.05);
  rc.palm(
    'L',
    two ? [F[0] * 0.45 + R2[0] * 0.8, F[1] * 0.45 + 0.2, F[2] * 0.45 + R2[2] * 0.8] : [F[0] - 0.45, F[1] - 0.1, F[2]],
    two ? F : [0.35, 1, 0],
  );
  rc.grip('L', 0.7);
  wm.position.set(gx * U, gy * U, gz * U);
  _em.set(-pt, yaw, rl >= 0 ? -0.25 * Math.sin(rl * PI) : 0, 'YXZ');
  wm.quaternion.setFromEuler(_em);
}
