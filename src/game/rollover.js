'use strict';
/* =====================================================================
   ROLLOVERS, NOSE-STANDS AND STREET FURNITURE THAT BREAKS
   v.ra, v.rw = how far the car has rolled onto its side, and how fast (radians, + is onto its right side)
   v.pa, v.pw = tail in the air after running into something
   The car is a box: it tips over its lowest edge, gravity pulls its weight down, and it settles on wheels, side or roof.
   ===================================================================== */
const ROLLG = 260; // as strong as the gravity for jumps
const canRoll = (v) => {
  const m = VM[v.m];
  return !m.bike && !m.boat && !m.fly && !m.rail && m.k !== 'tank' && !v.inv;
};
/* height of the middle of the floor above the ground when rolled by a */
function rollLift(m, a) {
  const c = Math.cos(a),
    s = Math.sin(a),
    w = m.w / 2,
    h = m.top * 0.92;
  return -Math.min(-w * Math.abs(s), h * c - w * Math.abs(s), 0);
}
const rollWeight = (m, a) => rollLift(m, a) + Math.cos(a) * m.top * 0.4;
const rolled = (v) => Math.abs(v.ra || 0) > 0.6; // wheels no longer on the road
/* a sideways kick of dl units/s trips the car over its wheels */
function rollKick(v, dl, hard = 1) {
  if (!canRoll(v)) return;
  const m = VM[v.m],
    k2 = (m.w * m.w + m.top * m.top) / 3;
  if (Math.abs(dl) < 120) return;
  v.rw = clamp((v.rw || 0) + ((dl * m.top * 0.4) / k2) * 0.62 * hard, -7.5, 7.5);
}
function noseKick(v, dv) {
  if (!canRoll(v) || dv < 190) return;
  v.pw = Math.min(2.6, (v.pw || 0) + (dv - 130) * 0.0042 * (VM[v.m].heavy > 1 ? 0.4 : 1));
}
function rollUpd(v, dt) {
  const m = VM[v.m];
  if (v.pw || v.pa) {
    v.pw = (v.pw || 0) - ((ROLLG * 0.75) / (m.l * 0.5)) * dt;
    v.pa = clamp((v.pa || 0) + v.pw * dt, 0, 0.7);
    if (v.pa <= 0) {
      if (v.pw < -0.8) {
        sfxAt('thud', v.x, v.y);
        if (v === P.veh) shake(4);
      }
      v.pa = 0;
      v.pw = v.pw < -1 ? -v.pw * 0.25 : 0;
      if (v.pw < 0.3) v.pw = 0;
    }
  }
  if (!v.ra && !v.rw) return;
  if (v.ra === undefined) v.ra = 0;
  const k2 = (m.w * m.w + m.top * m.top) / 3,
    air = v.air > 0.05,
    n = Math.max(1, Math.ceil(dt / 0.012)),
    h = dt / n;
  let hit = 0;
  for (let i = 0; i < n; i++) {
    const a = v.ra,
      side = Math.round(a / (PI / 2)) * (PI / 2); // the face it is nearest to lying on
    if (!air) {
      const slope = (rollWeight(m, a + 0.01) - rollWeight(m, a - 0.01)) / 0.02;
      if (Math.abs(a - side) > 0.03) v.rw -= ((ROLLG * slope) / k2) * h;
    }
    const b = a + v.rw * h;
    // slapping down flat on a face: most of the spin is gone
    if (!air && (a - side) * (b - side) <= 0 && Math.abs(a - side) + Math.abs(b - side) > 1e-6) {
      hit = Math.max(hit, Math.abs(v.rw));
      const need = Math.sqrt((2 * ROLLG * Math.max(0, rollWeight(m, side + Math.sign(v.rw) * 0.5) - rollWeight(m, side))) / k2);
      v.rw *= Math.abs(v.rw) > need * 1.25 ? 0.82 : 0.4;
      if (Math.abs(v.rw) < 0.5) {
        v.rw = 0;
        v.ra = side;
        break;
      }
    }
    v.ra = b;
  }
  if (!v.rw && Math.abs(v.ra) > TAU - 0.05) v.ra = 0;
  if (Math.abs(v.ra) < 0.01 && !v.rw) v.ra = v.rw = 0;
  const over = rolled(v),
    sp = Math.hypot(v.vx, v.vy);
  if (hit > 1.2 && over) {
    const s = Math.sin(v.a),
      c = Math.cos(v.a),
      q = Math.sign(v.ra) || 1;
    sfxAt('crash', v.x, v.y, clamp(hit / 6, 0.25, 0.9));
    if (nearCam(v.x, v.y, 500)) shake(hit * 1.6);
    hurtVeh(v, hit * 3, 'e');
    burst(v.x, v.y, 12, { s: 150, up: 60, r: 3, c: ['#ffd166', '#fff', '#c0c7cf'], l: 0.35, z: 6 });
    dent(v, v.x - s * m.w * 0.5 * q + c * rnd(-0.3, 0.3) * m.l, v.y + c * m.w * 0.5 * q + s * rnd(-0.3, 0.3) * m.l, s * q, -c * q, clamp(hit / 7, 0.2, 0.8));
    if (hasDoors(v.m)) {
      breakGlass(v, (rnd() < 0.5 ? 'f' : 'r') + (q > 0 ? 'r' : 'l'));
      if (Math.abs(v.ra) > 2.4) breakGlass(v, 'w');
    }
    if (v === P.veh) hurtP(Math.min(14, hit * 2));
  }
  if (over && sp > 50) {
    // metal on asphalt
    if (rnd() < 0.7) scrape(v, v.x + rnd(-12, 12), v.y + rnd(-8, 8));
  }
  v.over = over && Math.abs(v.rw) < 0.4 && sp < 40 ? (v.over || 0) + dt : 0;
  if (!v.over || v.dead) return;
  const back = (power) => {
    // over the nearest edge towards the wheels
    const d = -Math.sign(Math.atan2(Math.sin(v.ra), Math.cos(v.ra))) || 1;
    v.rw = d * power;
  };
  if (v === P.veh) {
    // rock it back with the steering, like shifting your weight; after a while it goes by itself
    if (v.over > 0.5 && Math.abs(v.st) > 0.5) v.rw += Math.sign(v.st) * 9 * dt;
    if (v.over > 0.6 && !v.tipT) {
      v.tipT = 1;
      toast('Steer left and right to roll back over, or get out.');
    }
    if (v.over > (v.mission ? 1.3 : 3)) back(5.4);
  } else if (v.mission || v.cop || v.foe || v.keep || v.tgt) {
    if (v.over > 1.5) back(5.4);
  } else if (v.d && v.over > 1.6) {
    // the driver climbs out and gets away from it
    const p = driverOut(v);
    p.car = null;
    runFrom(p, v.x, v.y, rnd(4, 7));
  }
  if (!v.mission && !v.keep && !v.tgt && v !== P.veh && v.over > 6) v.hp -= maxHp(v) * 0.03 * dt; // leaking petrol; carFx lights it
}

/* ---------- things on the pavement that give way to a car ---------- */
// how fast a normal car must be going, and how much of its speed it loses
const BREAKS = { lamp: [150, 0.26], hydrant: [75, 0.12], bin: [60, 0.06], cactus: [90, 0.12], post: [90, 0.08], sigpole: [230, 0.34] };
const BROKEN = [],
  SPOUT = [];
function breakDecor(v, d) {
  const B = d && d.t && BREAKS[d.t];
  if (!B || d.gone) return false;
  const sp = Math.hypot(v.vx, v.vy),
    dx = d.x - v.x,
    dy = d.y - v.y,
    L = Math.hypot(dx, dy) || 1,
    into = (v.vx * dx + v.vy * dy) / L;
  if (into < B[0] / Math.sqrt(massOf(v)) || sp < 30) return false;
  const near = PROPK && ['trashcan', 'box1', 'box2', 'hydrant'];
  let pk = null,
    pe = null;
  if (d.t === 'bin' || d.t === 'hydrant') {
    for (const k of near) {
      const C = PROPK[k].cells,
        l = C && C.get(Math.floor(d.y / PC) * 1000 + Math.floor(d.x / PC));
      pe = l && l.find((q) => !q.gone && Math.abs(q[0] - d.x) < 4 && Math.abs(q[2] - d.y) < 4);
      if (pe) {
        pk = k;
        break;
      }
    }
    if (!pe) return false; // a mailbox or a bench, bolted down
    pe.gone = 1;
    prDirty = 1;
  } else if (!PLANT[d.t]) return false;
  d.gone = 1;
  plx = 1e9; // draw the street again without it
  const lp = d.t === 'lamp' && LAMPS.find((q) => Math.abs(q.x - d.x) < 1 && Math.abs(q.y - d.y) < 1);
  if (lp) lp.gone = 1;
  BROKEN.push({ d, pe, lp, t: 0 });
  const a = Math.atan2(v.vy, v.vx),
    tall = d.t === 'lamp' || d.t === 'post' || d.t === 'sigpole' || d.t === 'cactus',
    s = d.s * (0.88 + (d.v % 4) * 0.08);
  addDeb({
    n: 'prop',
    pk,
    pl: pk ? null : d.t,
    sc: pk ? pe[4] : s,
    tall: tall ? 1 : 0,
    th: 0.12,
    om: into / 130,
    dir: a,
    turn: (pk ? pe[3] : d.ry || 0) + a,
    x: d.x,
    y: d.y,
    h: (d.gy || groundH(d.x, d.y, v.gy)) + (tall ? 0.5 : 4),
    vx: v.vx * (tall ? 0.5 : 0.95) + rnd(-20, 20),
    vy: v.vy * (tall ? 0.5 : 0.95) + rnd(-20, 20),
    vh: tall ? 0 : rnd(60, 130) + into * 0.2,
    ry: pk ? pe[3] : 0,
  });
  if (d.t === 'hydrant') SPOUT.push({ x: d.x, y: d.y, h: groundH(d.x, d.y, v.gy), t: 28 });
  const left = 1 - B[1] / massOf(v) ** 0.7;
  const c = { x: d.x, y: d.y, nx: -dx / L, ny: -dy / L };
  v.vx *= left;
  v.vy *= left;
  sfxAt('clank', d.x, d.y);
  impact(v, into * (0.25 + B[1] * 1.3), c);
  return true;
}
function brokenUpd(dt) {
  for (let i = SPOUT.length - 1; i >= 0; i--) {
    const q = SPOUT[i];
    q.t -= dt;
    if (nearCam(q.x, q.y, 1100))
      for (let k = 0; k < 3; k++)
        part(q.x + rnd(-2, 2), q.y + rnd(-2, 2), { z: 4, vz: rnd(150, 230), vx: rnd(-26, 26), vy: rnd(-26, 26), g: 300, c: pick(['#e6f4fb', '#cfe8f5', '#ffffff']), r: rnd(3, 6), l: rnd(0.8, 1.3), gr: 5, a: 0.55 });
    if (q.t <= 0) SPOUT.splice(i, 1);
  }
  for (let i = BROKEN.length - 1; i >= 0; i--) {
    const q = BROKEN[i];
    q.t += dt;
    // the city repairs it while nobody is looking
    if (q.t < 40 || nearCam(q.d.x, q.d.y, 2000)) continue;
    q.d.gone = 0;
    if (q.pe) q.pe.gone = 0;
    if (q.lp) q.lp.gone = 0;
    prDirty = 1;
    BROKEN.splice(i, 1);
  }
}
