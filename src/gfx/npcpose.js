'use strict';
/* ---------- gestures for everyday people ----------
   Drawn on top of the walk, run, idle and talk animations. Directions are in the person's own space:
   x to their left, y up, z forward. p.act names the gesture, p.actK is how far through a punch or kick is. */
const PHONE = {};
function phoneMesh(nice) {
  if (NPCM.phone[nice]) return NPCM.phone[nice].clone(); // the real one: the screen faces +z
  if (!PHONE[nice]) {
    const b = new GB();
    b.color(lin(nice ? '#c9c4bb' : '#2b2d33')).box(0, 0, 0, nice ? 1.08 : 0.85, nice ? 2.3 : 1.75, nice ? 0.14 : 0.3);
    b.color(lin(nice ? '#0b0d12' : '#3c5a4a')).box(
      0,
      nice ? 0 : 0.35,
      nice ? 0.08 : 0.16,
      nice ? 0.98 : 0.62,
      nice ? 2.16 : 0.75,
      0.03,
    );
    PHONE[nice] = b.geo();
    PHONE.m = PHONE.m || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.3 });
  }
  return new THREE.Mesh(PHONE[nice], PHONE.m);
}
/* body size. Real child models are child-sized already; until they are there, a small figure stands in */
function npcSize(o, p) {
  const me = p.me,
    k = p.boss ? 1.22 : p.kid && !RB.has(p.look) ? 0.66 * me.ht : me ? me.ht : 1;
  o.g.scale.setScalar(k);
  if (o.b && o.b.head) o.b.head.scale.setScalar(p.kid ? 1.35 : 1);
}
const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const _e = new THREE.Vector3();
/* turn a bone about an axis of the person's own space */
function twist(c, name, x, y, z, a) {
  const b = c.bone[name];
  if (!b || !a) return;
  b.parent.updateWorldMatrix(true, false);
  b.parent.getWorldQuaternion(_p).invert();
  c.g.getWorldQuaternion(_w);
  _e.set(x, y, z).applyQuaternion(_w).applyQuaternion(_p).normalize();
  _q.setFromAxisAngle(_e, a);
  b.quaternion.premultiply(_q);
}
function armK(c, s, u, f, k) {
  c.point(s + '_UpperArm', s + '_Forearm', u[0], u[1], u[2], k);
  c.point(s + '_Forearm', s + '_Hand', f[0], f[1], f[2], k);
}
/* the phone lies in the right palm: screen away from the palm, top towards the index finger */
const _f = new THREE.Vector3(),
  _n = new THREE.Vector3(),
  _m4 = new THREE.Matrix4();
function holdPhone(c, film) {
  const at = (n, v) => c.g.worldToLocal(c.bone[n].getWorldPosition(v)),
    ph = c.ph,
    mid = c.bone.R_Finger2 ? 'R_Finger2' : 'R_Hand';
  at('R_Hand', _a);
  if (film || !c.bone.R_Finger1 || !c.bone.R_Finger4) {
    at(mid, ph.position);
    ph.position.y += 0.6;
    ph.position.z += 0.5;
    ph.rotation.set(0, PI, 0);
    return;
  }
  at('R_Finger2', _f).sub(_a).normalize();
  at('R_Finger1', _d).sub(at('R_Finger4', _b)).normalize();
  _n.crossVectors(_d, _f).normalize();
  _d.crossVectors(_f, _n);
  ph.position.copy(_a).addScaledVector(_f, 1.45).addScaledVector(_n, 0.42).addScaledVector(_d, 0.3);
  _b.crossVectors(_d, _n);
  ph.quaternion.setFromRotationMatrix(_m4.makeBasis(_b, _d, _n));
}
/* close the hands, with the fingers of the recorded fighting stance */
let FIST = null;
function makeFists(c) {
  const clip = NPCM.x.a.fight_stance_enter;
  if (!clip) return;
  FIST =
    FIST ||
    clip.tracks
      .filter((t) => /Finger/.test(t.name) && t.name.endsWith('.quaternion'))
      .map((t) => [
        t.name.replace('Bip01_', '').replace('.quaternion', ''),
        new THREE.Quaternion().fromArray(t.values, t.values.length - 4),
      ]);
  for (const [n, q] of FIST) if (c.bone[n]) c.bone[n].quaternion.copy(q);
}
/* returns how far the hips drop */
function npcPose(c, s, dt, drop) {
  const p = s.npc,
    me = p.me,
    t = s.t + (s.ph || 0),
    act = s.st === 'down' || s.st === 'swim' || p.kind === 'ally' ? null : p.act;
  if (p.kind === 'ally') return drop;
  // blend in and out, so gestures do not snap
  if (act !== c.gk) {
    if (act && c.gw < 0.25) c.gk = act;
    else if (act) c.gk = act;
  }
  c.gw = lerp(c.gw || 0, act ? 1 : 0, 1 - Math.exp(-dt * (p.sw ? 30 : 9)));
  const k = c.gw,
    g = act || c.gl;
  if (act) c.gl = act;
  const walking = s.st === 'walk' || s.st === 'panic';
  if (me && walking && !act) {
    // everyone carries themselves a little differently
    twist(c, 'Spine', 1, 0, 0, me.lean);
    twist(c, 'Spine1', 0, 0, 1, Math.sin(c.step.time * 5.1) * 0.03 * me.sway);
  }
  if (p.glance > 0) twist(c, 'Neck', 0, 1, 0, Math.sin(clamp(p.glance / 1.6, 0, 1) * PI) * 1.2);
  let phone = 0;
  if (g && k > 0.02) {
    const q = p.actK || 0,
      hit = Math.sin(clamp(q, 0, 1) * PI); // out and back
    if (c.clipAct === g && g !== 'cower') phone = g === 'phone' ? 1 : g === 'text' ? 2 : 0;
    else
      switch (g) {
        case 'phone':
          armK(c, 'R', [-0.5, -0.8, 0.35], [0.28, 1, 0.12], k);
          twist(c, 'Head', 0, 0, 1, 0.12 * k);
          phone = 1;
          if (!walking && s.talk) armK(c, 'L', [0.35, -0.8, 0.3], [0.1, 0.1 + Math.sin(t * 2.3) * 0.5, 0.9], k * 0.8);
          break;
        case 'text':
          armK(c, 'R', [-0.18, -0.95, 0.22], [0.3, 0.42, 0.85], k);
          armK(c, 'L', [0.18, -0.95, 0.22], [-0.3, 0.38, 0.85], k);
          twist(c, 'Neck', 1, 0, 0, 0.3 * k);
          twist(c, 'Head', 1, 0, 0, 0.28 * k);
          phone = 2;
          break;
        case 'film':
          armK(c, 'R', [-0.3, -0.25, 0.9], [0.22, 0.65, 0.7], k);
          armK(c, 'L', [0.15, -0.45, 0.85], [-0.55, 0.6, 0.5], k);
          phone = 2;
          break;
        case 'watch':
          armK(c, 'L', [0.3, -0.75, 0.55], [-0.75, 0.35, 0.55], k);
          twist(c, 'Neck', 1, 0, 0, 0.3 * k);
          twist(c, 'Head', 0, 1, 0, 0.25 * k);
          break;
        case 'scratch':
          armK(c, 'R', [-0.85, 0.35, 0.25], [0.55, 0.8 + Math.sin(t * 16) * 0.06, -0.1], k);
          break;
        case 'stretch':
          armK(c, 'R', [-0.45, 1, -0.05], [0.25, 1, 0], k);
          armK(c, 'L', [0.45, 1, -0.05], [-0.25, 1, 0], k);
          twist(c, 'Spine1', 1, 0, 0, -0.16 * k);
          break;
        case 'hips':
          armK(c, 'R', [-0.72, -0.7, -0.15], [0.62, -0.6, 0.35], k);
          armK(c, 'L', [0.72, -0.7, -0.15], [-0.62, -0.6, 0.35], k);
          break;
        case 'crossed':
          armK(c, 'R', [-0.3, -0.85, 0.42], [0.85, 0.22, 0.42], k);
          armK(c, 'L', [0.3, -0.85, 0.42], [-0.85, 0.12, 0.5], k);
          break;
        case 'pockets':
          armK(c, 'R', [-0.25, -1, -0.12], [0.1, -0.95, 0.3], k);
          armK(c, 'L', [0.25, -1, -0.12], [-0.1, -0.95, 0.3], k);
          break;
        case 'wave':
          armK(c, 'R', [-0.8, 0.1, 0.25], [-0.15 + Math.sin(t * 9) * 0.4, 1, 0.1], k);
          break;
        case 'hands': {
          const a = Math.sin(t * 11) * 0.03;
          armK(c, 'R', [-0.85, 0.15, 0.2], [-0.12 + a, 1, 0.12], k);
          armK(c, 'L', [0.85, 0.15, 0.2], [0.12 + a, 1, 0.12], k);
          twist(c, 'Spine1', 1, 0, 0, -0.06 * k);
          break;
        }
        case 'cower':
          if (c.clipAct !== 'cower') {
            c.leg('L', mix3([0.1, -1, 0.1], [0.14, -0.5, 0.85], k), mix3([0, -1, 0], [0.02, -0.75, -0.65], k));
            c.leg('R', mix3([-0.1, -1, 0.1], [-0.14, -0.5, 0.85], k), mix3([0, -1, 0], [-0.02, -0.75, -0.65], k));
            drop += 0.5 * k;
            twist(c, 'Spine', 1, 0, 0, 0.5 * k);
          }
          armK(c, 'R', [-0.5, 0.35, 0.8], [0.5, 0.75, -0.3], k);
          armK(c, 'L', [0.5, 0.35, 0.8], [-0.5, 0.75, -0.3], k);
          break;
        case 'rant': {
          const a = Math.sin(t * 7),
            b = Math.sin(t * 4.3 + 1);
          twist(c, 'Spine1', 1, 0, 0, 0.14 * k);
          armK(c, 'R', [-0.35, -0.3, 0.85], [0.05, 0.15 + a * 0.3, 1], k); // finger in your face
          armK(c, 'L', [0.65, -0.7, 0.2], [0.55, 0.3 + b * 0.45, 0.75], k);
          break;
        }
        case 'guard':
        case 'jab':
        case 'cross':
        case 'hook':
        case 'kick': {
          // left foot forward, fists up, weight moving
          const b = Math.sin(t * 6.5) * 0.02,
            mv = s.sp > 5;
          if (!mv) {
            c.leg('L', [0.16, -0.95, 0.42], [0.02, -1, -0.12]);
            c.leg('R', [-0.2, -0.95, -0.3], [-0.04, -0.9, -0.42]);
            drop += 0.075 + b;
          }
          let uR = [-0.34, -0.8, 0.38],
            fR = [0.34, 0.88, 0.42],
            uL = [0.3, -0.62, 0.66],
            fL = [-0.2, 0.84, 0.55],
            turn = -0.35;
          if (g === 'jab') {
            uL = mix3(uL, [0.02, 0.06, 1], hit);
            fL = mix3(fL, [-0.06, 0.06, 1], hit);
            turn -= hit * 0.3;
          } else if (g === 'cross') {
            uR = mix3(uR, [0.06, 0.06, 1], hit);
            fR = mix3(fR, [0.08, 0.06, 1], hit);
            turn += hit * 0.95;
          } else if (g === 'hook') {
            uR = mix3(uR, [-0.85, 0.02, 0.5], Math.min(1, hit * 1.4));
            fR = mix3(fR, [0.9, 0.08, 0.5], hit);
            turn += -0.35 + q * 1.5;
          } else if (g === 'kick') {
            c.leg(
              'R',
              mix3([-0.2, -0.95, -0.3], [-0.05, 0.05, 1], hit),
              mix3([0, -0.9, -0.42], [0, 0.02, 1], hit * hit),
            );
            twist(c, 'Spine', 1, 0, 0, -0.22 * hit);
          }
          twist(c, 'Spine', 0, 1, 0, turn * 0.5 * k);
          twist(c, 'Spine2', 0, 1, 0, turn * 0.5 * k);
          twist(c, 'Neck', 0, 1, 0, -turn * 0.85 * k);
          armK(c, 'R', uR, fR, k);
          armK(c, 'L', uL, fL, k);
          twist(c, 'Neck', 1, 0, 0, 0.1 * k);
          makeFists(c);
          break;
        }
      }
  }
  if (p.hold && p.par)
    armK(
      c,
      p.slot ? 'L' : 'R',
      p.slot ? [0.7, 0.3, 0.1] : [-0.7, 0.3, 0.1],
      p.slot ? [0.5, 0.85, 0] : [-0.5, 0.85, 0],
      0.9,
    );
  // wounds: a jolt where it landed, a hand on it afterwards, a dragging leg
  if (p.hitT > 0 && s.st !== 'down') {
    const h = Math.sin(clamp(p.hitT / 0.45, 0, 1) * PI);
    if (p.hitZ === 'head') twist(c, 'Neck', 1, 0.5, 0, -0.6 * h);
    else if (p.hitZ === 'push') twist(c, 'Spine', 0, 1, 0, 0.5 * h);
    else {
      twist(c, 'Spine', 1, 0, 0, 0.35 * h);
      armK(c, 'L', [0.3, -0.85, 0.4], [-0.75, 0.1, 0.45], h);
    }
  }
  if (p.limp > 0 && walking) {
    const a = Math.sin(c.step.time * 5.1);
    twist(c, 'Spine', 0, 0, 1, 0.1 + a * 0.12);
    twist(c, 'Spine', 1, 0, 0, 0.2);
    armK(c, 'R', [-0.3, -0.95, 0.15], [0.1, -0.9, 0.4], 0.8);
    drop += Math.max(0, a) * 0.05;
  }
  if (p.armT > 0) armK(c, 'L', [0.25, -0.85, 0.4], [-0.9, 0.15, 0.35], 0.85);
  // the phone in their hand
  const show = phone && act && k > 0.5 && c.bone.R_Hand;
  if (show) {
    const nice = me && me.newPhone ? 1 : 0;
    if (!c.ph || c.phN !== nice) {
      if (c.ph) c.g.remove(c.ph);
      c.ph = phoneMesh(nice);
      c.phN = nice;
      c.g.add(c.ph);
    }
    c.g.updateWorldMatrix(true, true);
    holdPhone(c, g === 'film');
  }
  if (c.ph) c.ph.visible = !!show;
  return drop;
}
