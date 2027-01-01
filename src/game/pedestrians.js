'use strict';
/* ---------- everyday people: errands, moods and reactions ----------
   p.me is who they are (lives.js). p.st is what they are doing:
   walk, flee, talk (to the player), chat (to each other), visit (at a shop), hands (hands up), cower, angry (yelling),
   fight, call (phoning the police), film. p.act is the gesture that gfx/npcpose.js draws. */
const CROWD = { aim: null, aimD: 0, bodies: [], t: 0, dash: { n: 0, hit: 0 } };
const RUN = 74, // a real run, about 5 m/s
  HURRY = 58;
const armed = () => !WPN[P.wp].mel && (!P.veh || P.fired > 0);
const unarmed = (p) =>
  !armed() || (P.fired <= 0 && !MOUSE.rdown && p.me.temper !== 'timid' && dist(p.x, p.y, P.x, P.y) < 60);

/* once per frame: who the player is pointing a gun at, and which bodies lie around */
function crowdUpd(dt) {
  CROWD.aim = null;
  if (G.state !== 'play' || P.dead || DLG.cut) return;
  if (armed() && hasAmmo(P.wp) && (MOUSE.rdown || P.fired > 0 || TOUCH.fire)) {
    const a = P.fired > 0 && P.fa !== undefined ? P.fa : P.aim;
    let bd = 1e9;
    const see = (o, d, r) => {
      if (d > 360 || d > bd || Math.abs(angDiff(a, Math.atan2(o.y - P.y, o.x - P.x))) > Math.atan2(r, d) + 0.05) return;
      if (!losClear(P.x, P.y, o.x, o.y)) return;
      bd = d;
      CROWD.aim = o;
      CROWD.aimD = d;
    };
    for (const p of PED) if (p.kind === 'ped' && !p.dead && !p.still && !p.kid) see(p, dist(p.x, p.y, P.x, P.y), 9);
    for (const v of VEH)
      if (v.d && v.d.t === 'traffic' && !v.dead && v !== P.veh) see(v, dist(v.x, v.y, P.x, P.y), VM[v.m].w * 0.6);
  }
  CROWD.t -= dt;
  if (CROWD.t < 0) {
    CROWD.t = 0.4;
    CROWD.bodies = PED.filter((p) => p.dead && p.dt < 9);
  }
  crossRisk(dt);
}

/* ---------- families ---------- */
function mkKids(p, n) {
  p.kids = [];
  for (let i = 0; i < n; i++) {
    const k = mkPed('kid' + rint(0, 3), p.x + rnd(-10, 10), p.y + rnd(-10, 10), {
      kid: 1,
      inv: 1,
      keepSafe: 1,
      par: p,
      slot: i,
      sp: p.sp,
    });
    k.me = {
      ...p.me,
      look: k.look,
      v: isWoman(k.look) ? 'kidg' : 'kidb',
      vp: rnd(0.96, 1.08),
      pat: 99,
      ht: rnd(0.9, 1.06),
      lean: 0,
      sway: 1,
      kid: 1,
    };
    p.kids.push(k);
  }
}
/* Children stay with their grown-up, and nothing in the game can hurt them. */
function kidUpd(p, dt) {
  const q = p.par;
  p.act = null;
  p.down = p.blind = 0;
  p.hp = 40;
  if (!q || q.gone || q.dead || q.down > 0) {
    // the grown-up is out of action: run to safety and leave the scene
    p.alone = 1;
    const d = dist(p.x, p.y, P.x, P.y);
    if (d > 420 && !seen(p)) p.gone = 1;
    const a = Math.atan2(p.y - P.y, p.x - P.x);
    return go2(p, a, RUN * 1.1, dt);
  }
  const s = p.slot ? 1 : -1,
    fast = q.st === 'flee' || q.xs === 2,
    c = Math.cos(q.a),
    n = Math.sin(q.a),
    // hand in hand over the road, otherwise a few steps around the grown-up
    gap = fast ? 11 : 13 + Math.sin(G.t * 0.5 + p.slot * 2) * 3,
    tx = q.x - n * gap * s + c * (fast ? 0 : Math.sin(G.t * 0.7 + p.slot) * 7),
    ty = q.y + c * gap * s + n * (fast ? 0 : Math.sin(G.t * 0.7 + p.slot) * 7),
    d = dist(p.x, p.y, tx, ty);
  if (d > 500) {
    p.x = tx;
    p.y = ty;
  }
  if (rnd() < dt * 0.05 && !fast && dist(p.x, p.y, P.x, P.y) < 220) sayK(p, 'kid');
  p.hold = q.xs === 2 && d < 14;
  if (d < 4 || (!q.moving && d < 10)) {
    p.la = q.moving ? q.a : Math.atan2(q.y - p.y, q.x - p.x);
    if (!q.moving && p.slot === 0) p.act = 'hop';
    return null;
  }
  const sp = Math.min(RUN * 1.25, (q.moving ? q.spd || q.sp : 20) * (d > 9 ? 1.5 : 1.02));
  p.skip = d > 9 && !fast;
  return [(tx - p.x) / d, (ty - p.y) / d, sp];
}
/* A vehicle about to touch a child: the child jumps aside, out of its path */
function kidDodge(p, v) {
  const c = Math.cos(v.a),
    s = Math.sin(v.a),
    w = -(p.x - v.x) * s + (p.y - v.y) * c,
    side = w < 0 ? -1 : 1,
    out = vehBox(v.m).w / 2 + BODY_R + 1;
  if (Math.abs(w) < out) {
    p.x += -s * (side * out - w);
    p.y += c * (side * out - w);
  }
}
const seen = (p) =>
  typeof inView === 'function'
    ? inView(p.x, p.y, 40) && dist(p.x, p.y, CAM.px, CAM.pz) < 900
    : dist(p.x, p.y, P.x, P.y) < 700;

/* ---------- getting around things ---------- */
const COSTLY = [0, 0.5, 1, 1.6, 2.3];
function spotFree(p, a, r) {
  const x = p.x + Math.cos(a) * r,
    y = p.y + Math.sin(a) * r,
    o = { x, y };
  if (collide(o, 6)) return false;
  if (!P.veh && !P.dead && dist(x, y, P.x, P.y) < 11) return false;
  if (isWater(x, y)) return false;
  for (const v of VEH)
    if (Math.abs(v.x - x) < 90 && Math.abs(v.y - y) < 90 && !vehHigh(v) && v !== p.car && vehPush(v, x, y, 6.5))
      return false;
  for (const q of PED)
    if (q !== p && !q.moving && !q.dead && !q.kid && q.par !== p && Math.abs(q.x - x) < 10 && Math.abs(q.y - y) < 10)
      return false;
  if (!p.onRoad) {
    const i = roadInfo(x, y);
    if (i && i.e.side && i.d < -7) return false; // stay off the road
  }
  return true;
}
/* walk in direction a, stepping around whatever is there */
function go2(p, a, sp, dt) {
  p.avT = (p.avT || 0) - dt;
  if (p.avT <= 0) {
    p.avT = 0.13;
    p.avA = null;
    const s = p.avS || (rnd() < 0.5 ? 1 : -1);
    for (const k of COSTLY) {
      const hit = k ? [s, -s] : [1];
      for (const q of hit)
        if (p.avA === null && spotFree(p, a + k * q, 15)) {
          p.avA = k * q;
          p.avS = q;
          if (k) p.avT = 0.32;
        }
      if (p.avA !== null) break;
    }
  }
  if (p.avA === null) {
    p.stuck = (p.stuck || 0) + dt;
    if (p.stuck > 2.5) {
      // boxed in: push through for a moment, or quietly leave if nobody is looking
      if (p.stuck > 9 && !seen(p)) p.gone = 1;
      return [Math.cos(a), Math.sin(a), sp * 0.6];
    }
    return null;
  }
  p.stuck = Math.max(0, (p.stuck || 0) - dt);
  // turn smoothly instead of snapping
  const want = a + p.avA;
  p.ha = p.ha === undefined ? want : p.ha + angDiff(p.ha, want) * (1 - Math.exp(-dt * 7));
  if (Math.abs(angDiff(p.ha, want)) > 1.4) p.ha = want;
  return [Math.cos(p.ha), Math.sin(p.ha), sp];
}

/* ---------- errands ---------- */
function newGoal(p) {
  const h = SAVE.time * 24,
    near = SHOPLIST.filter((s) => dist(s.x, s.y, p.x, p.y) < 1900);
  const shop = (h > 11 && h < 15) || h > 18 ? 0.6 : 0.35;
  p.goal = null;
  if (near.length && rnd() < shop) {
    const s = pick(near);
    p.goal = { x: s.x + rnd(-24, 24), y: s.y + rnd(14, 26), shop: s };
  } else {
    const L = walkNet();
    for (let i = 0; i < 12; i++) {
      const o = L[rint(0, L.length - 1)],
        d = dist(o.x, o.y, p.x, p.y);
      if (d > 500 && d < 2600) {
        p.goal = { x: o.x, y: o.y };
        break;
      }
    }
  }
  p.goalT = G.t;
}
function startCall(p) {
  p.call = { l: p.me.J.call, i: 0, t: rnd(0.5, 3), end: rnd(14, 40) };
}
/* the quiet things people do with their hands while walking or waiting */
function smallStuff(p, dt) {
  const m = p.me;
  if (p.call) {
    const c = p.call;
    c.end -= dt;
    c.t -= dt;
    p.act = 'phone';
    if (c.t < 0) {
      c.t = rnd(4, 7.5); // the other side is talking
      if (c.i < c.l.length) npcSay(p, c.l[c.i++], 0);
      else if (c.end < 0) p.call = null;
    }
    return;
  }
  if (p.fid > 0) {
    p.fid -= dt;
    p.act = p.fidK;
    return;
  }
  p.nextFid = (p.nextFid === undefined ? rnd(2, 20) : p.nextFid) - dt;
  if (p.nextFid < 0) {
    p.nextFid = rnd(8, 30) * (1.3 - m.busy * 0.6);
    const r = rnd();
    if (r < 0.3 + m.busy * 0.2 && !p.kids) startCall(p);
    else if (r < 0.68 && !p.kids) {
      p.fidK = 'text';
      p.fid = rnd(6, 16);
    } else if (p.moving) {
      p.fidK = m.late ? 'watch' : pick(['watch', 'scratch', 'pockets', 'wave']);
      p.fid = p.fidK === 'pockets' ? rnd(6, 14) : rnd(1.4, 2.4);
    } else {
      p.fidK = pick(['watch', 'scratch', 'stretch', 'hips', 'crossed', 'pockets']);
      p.fid = rnd(2, 6);
    }
  }
}

/* ---------- reactions ---------- */
const faceP = (p) => (p.la = Math.atan2(P.y - p.y, P.x - p.x));
function runFrom(p, x, y, t, wild) {
  p.st = 'flee';
  p.ft = t;
  p.fa = Math.atan2(p.y - y, p.x - x) + rnd(-0.4, 0.4);
  p.wild = wild === undefined ? rnd() < 0.3 : wild;
  p.call = null;
  p.fid = 0;
  p.onRoad = p.xs = p.dashing = 0;
  p.to = undefined;
}
function callPolice(p) {
  p.st = 'call';
  p.ct = 4.5;
  p.call = null;
  sayK(p, 'police', 2);
}
/* patience ran out, or somebody hit them */
function snap(p, k = 'fight') {
  const m = p.me;
  p.mad = 0;
  if (p.kids || m.temper === 'timid' || (armed() && m.temper !== 'brave')) {
    sayK(p, p.kids ? 'protect' : 'walkaway', 1);
    runFrom(p, P.x, P.y, rnd(3, 6), false);
    return;
  }
  if (m.temper === 'calm' && rnd() < 0.6) {
    if (rnd() < 0.5) callPolice(p);
    else {
      sayK(p, 'walkaway', 1);
      p.goal = null;
      p.hurryT = 8;
    }
    return;
  }
  startFight(p, k);
}
function startFight(p, k = 'fight') {
  p.st = 'fight';
  p.began = 1; // they started it, so hitting back is self-defence
  p.cd = rnd(0.5, 1);
  p.ftT = 0;
  p.call = null;
  p.fid = 0;
  p.to = undefined;
  p.hp = Math.max(p.hp, 46);
  sayK(p, k, 2);
}
function annoy(p, n, quiet) {
  const m = p.me,
    o = (p.mad || 0) / m.pat;
  p.mad = (p.mad || 0) + n;
  p.madT = G.t;
  const q = p.mad / m.pat;
  if (quiet) return;
  if (o < 0.3 && q >= 0.3) sayK(p, 'blocked', 1);
  else if (o < 0.65 && q >= 0.65) {
    sayK(p, 'yell', 2);
    p.st = 'angry';
    p.at = 2.2;
  } else if (q >= 1) snap(p);
}

/* what somebody notices about the player and the street; runs a few times a second */
function senses(p, dt, dP) {
  const m = p.me,
    busy = p.st === 'flee' || p.st === 'hands' || p.st === 'cower' || p.st === 'fight';
  // a gun pointed at them
  if (CROWD.aim === p) {
    p.gunT = (p.gunT || 0) + dt;
    if (!busy && p.gunT > 0.18) {
      p.call = null;
      if (p.kids) {
        sayK(p, 'protect', 2);
        runFrom(p, P.x, P.y, rnd(6, 9), false);
      } else if (dP > 190 || (m.temper === 'timid' && rnd() < 0.4)) {
        sayK(p, 'scream', 2);
        runFrom(p, P.x, P.y, rnd(5, 9));
      } else if (m.temper === 'brave' && dP < 70) {
        sayK(p, 'bravegun', 1);
        startFight(p);
      } else {
        p.st = m.temper === 'timid' ? 'cower' : 'hands';
        p.ht = rnd(1.5, 3);
        sayK(p, 'gun', 2);
      }
    }
    return;
  }
  p.gunT = Math.max(0, (p.gunT || 0) - dt * 0.5);
  if (busy || p.st === 'talk' || p.st === 'call') return;
  // somebody else is being threatened, or a gun is out
  if (!p.sawGun && dP < 230 && armed() && !P.veh && losClear(p.x, p.y, P.x, P.y)) {
    const point = CROWD.aim || P.fired > 0,
      ahead = Math.abs(angDiff(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 1.5;
    if (point || (ahead && dP < 110)) {
      p.sawGun = 1;
      const r = rnd();
      if (p.kids || r < 0.5) {
        sayK(p, p.kids ? 'protect' : 'sawgun', point ? 2 : 1);
        runFrom(p, P.x, P.y, rnd(3, 7), false);
      } else if (point && r < 0.7 && dP > 90) {
        p.st = 'film';
        p.at = rnd(4, 8);
        sayK(p, 'film', 0);
      } else if (point) callPolice(p);
      else sayK(p, 'sawgun', 1);
      return;
    }
  }
  // a body in the street
  for (const b of CROWD.bodies)
    if (p.sawB !== b && dist(b.x, b.y, p.x, p.y) < 130 && losClear(p.x, p.y, b.x, b.y)) {
      p.sawB = b;
      npcCry(p, 'gasp', 0.7);
      sayK(p, p.kids ? 'protect' : 'body', 2);
      if (p.kids || m.temper === 'timid') runFrom(p, b.x, b.y, rnd(4, 7));
      else {
        p.st = rnd() < 0.5 ? 'call' : 'film';
        p.ct = 4.5;
        p.at = rnd(3, 6);
        p.lookAt = b;
        p.quietCall = !(dP < 260);
      }
      return;
    }
  if (dP > 340) return;
  const toP = Math.atan2(P.y - p.y, P.x - p.x),
    v = P.veh,
    ps = Math.hypot(P.vx, P.vy);
  // a car rushing past
  if (v && ps > 210 && dP < 58 && !(p.nearT > G.t)) {
    p.nearT = G.t + 8;
    sayK(p, 'near', 2);
    annoy(p, m.pat * 0.25, 1);
  }
  // being run into
  if (!v && !(P.down > 0) && dP < 12.5 && ps > 90 && !(p.bumpT > G.t)) {
    p.bumpT = G.t + 2.5;
    p.hitT = 0.35;
    p.hitZ = 'push';
    sayK(p, 'bump', 1);
    annoy(p, m.pat * 0.34, 1);
    if (p.mad >= m.pat) snap(p);
    return;
  }
  // being followed, on foot or by a crawling car
  const behind = Math.abs(angDiff(p.a + PI, toP)) < 0.75,
    alongWith = Math.abs(angDiff(p.a, Math.atan2(P.vy, P.vx))) < 0.8;
  if (p.moving && behind && dP < (v ? 210 : 135) && ps > 10 && ps < 130 && alongWith) p.fol = (p.fol || 0) + dt;
  else p.fol = Math.max(0, (p.fol || 0) - dt * 0.45);
  const f = p.fol / (4 + m.pat * 0.6);
  if (f > 0.4 && !(p.folS > 0)) {
    p.folS = 1;
    sayK(p, 'notice', 0);
    p.glance = 1.6;
    p.hurryT = 6;
  } else if (f > 0.75 && p.folS === 1) {
    p.folS = 2;
    sayK(p, 'warn', 1);
    p.glance = 1.6;
    p.hurryT = 12;
  } else if (f > 1.15 && p.folS === 2) {
    p.folS = 3;
    if (m.temper === 'hot' || m.temper === 'brave') startFight(p);
    else if (rnd() < 0.5) callPolice(p);
    else {
      sayK(p, 'scream', 2);
      runFrom(p, P.x, P.y, rnd(6, 10));
    }
    return;
  } else if (!p.fol) p.folS = 0;
  // stood in front of, or stared at
  const front = Math.abs(angDiff(p.ha === undefined ? p.a : p.ha, toP)) < 0.85 || Math.abs(angDiff(p.a, toP)) < 0.7;
  if (!v && dP < 21 && front && ps < 60) {
    p.blk = (p.blk || 0) + dt;
    if (p.blk > 0.5 && !p.saidEx) {
      p.saidEx = 1;
      sayK(p, p.st === 'walk' && !(p.pause > 0) ? 'excuse' : 'stare', 0);
    }
    if (p.blk > 1.3) annoy(p, dt);
  } else {
    p.blk = Math.max(0, (p.blk || 0) - dt);
    if (!p.blk) p.saidEx = 0;
    if (G.t - (p.madT || 0) > 3) p.mad = Math.max(0, (p.mad || 0) - dt * 0.6);
  }
  if (!v && dP < 60 && ps < 130 && !p.saidHi && p.st === 'walk' && !p.call && front) {
    p.saidHi = 1;
    const r = rnd();
    if (r < 0.35) npcSay(p, r < 0.13 ? lineFor('hi', m.v) : pick(m.J.say), 0);
  }
}

/* ---------- the walk itself ---------- */
function startDash(p) {
  /* running across away from the crosswalk. Half the time a speeding car turns up (drivers.js). */
  const o = walkNet()[p.to],
    e = o && o.e;
  if (!e || p.kids || e.t === 'fwy' || p.via !== 'along') return false;
  const a = N[e.a],
    b = N[e.b],
    ux = (b.x - a.x) / e.len,
    uy = (b.y - a.y) / e.len,
    k = (p.x - a.x) * ux + (p.y - a.y) * uy,
    w = -(p.x - a.x) * uy + (p.y - a.y) * ux;
  if (k < 190 || k > e.len - 190 || Math.abs(Math.abs(w) - e.hw - WALK.off) > 12) return false;
  const s = Math.sign(w),
    far = -s * (e.hw + WALK.off),
    tx = a.x + ux * k - uy * far,
    ty = a.y + uy * k + ux * far;
  const c = { x: tx, y: ty };
  if (collide(c, 7) || isWater(tx, ty)) return false;
  const plan = riskPlan(e, k, s); // where a speeding car could come from; none fits: do not run
  if (!plan) return false;
  // carry on along the other pavement afterwards
  const other = o.l.find((l) => l.k === 'cross'),
    mate = WALK.key.get(o.n + '_' + e.id + '_' + -o.s);
  if (!mate && !other) return false;
  p.dash = { tx, ty, next: (mate || WALK.n[other.to]).id, t: 0, wait: 0.5, w0: w };
  p.st = 'walk';
  p.call = null;
  p.fid = 0;
  sayK(p, 'late', 1);
  CROWD.dash.n++;
  if (rnd() < 0.5) {
    CROWD.dash.hit++;
    p.dash.wait = sendSpeeder(p, plan, s);
    p.dash.doom = 1;
  }
  return true;
}
function dashUpd(p, dt) {
  const d = p.dash;
  d.t += dt;
  const a = Math.atan2(d.ty - p.y, d.tx - p.x);
  p.onRoad = 1;
  if (d.t < d.wait) {
    p.la = a;
    p.act = 'watch';
    return null;
  }
  // no speeding car was meant for them: they still look before they run
  if (!d.doom && !d.go && d.t < 9 && !crossClear({ x: p.x, y: p.y, hw: 70 })) {
    p.la = a;
    return null;
  }
  d.go = 1;
  const v = d.car;
  if (v && !v.gone && v.d && v.d.t === 'speed' && dist(v.x, v.y, p.x, p.y) < 150) {
    p.la = Math.atan2(v.y - p.y, v.x - p.x); // frozen in the headlights
    p.act = 'hands';
    if (!d.cry) d.cry = sayK(p, 'scream', 2) || 1;
    return null;
  }
  if (dist(p.x, p.y, d.tx, d.ty) < 9 || d.t > 16) {
    p.dash = null;
    p.onRoad = 0;
    walkTo(p, walkNet()[d.next], 'along');
    return null;
  }
  return [Math.cos(a), Math.sin(a), RUN * 1.15];
}
function strollUpd(p, dt) {
  const m = p.me;
  if (p.dash) return dashUpd(p, dt);
  if (p.hurryT > 0) p.hurryT -= dt;
  smallStuff(p, dt);
  if (p.pause > 0) {
    p.pause -= dt;
    return null;
  }
  if (p.to === undefined) {
    if (!walkJoin(p)) return go2(p, p.a + rnd(-0.1, 0.1), m.sp, dt);
    p.onRoad = 1; // may have to step off the road first
  }
  if (!p.goal || G.t - p.goalT > 150) newGoal(p);
  const net = walkNet();
  // close to the errand: leave the pavement for the last steps
  if (
    p.goal &&
    p.goal.shop &&
    !p.xs &&
    dist(p.x, p.y, p.goal.x, p.goal.y) < 150 &&
    losClear(p.x, p.y, p.goal.x, p.goal.y)
  ) {
    const i = roadInfo(p.x, p.y);
    if (!i || i.d > 2 || dist(p.x, p.y, p.goal.x, p.goal.y) < 40) {
      p.tx = p.goal.x;
      p.ty = p.goal.y;
      if (dist(p.x, p.y, p.tx, p.ty) < 12) {
        p.st = 'visit';
        p.vt = rnd(6, 16);
        p.shop = p.goal.shop;
        p.goal = null;
        p.to = undefined;
        return null;
      }
      return go2(p, Math.atan2(p.ty - p.y, p.tx - p.x), m.sp, dt);
    }
  }
  p.legT = (p.legT || 0) + dt;
  if (p.xs === 1) {
    // at the kerb
    const l = p.xl,
      o = net[l.to];
    p.xt += dt;
    p.la = Math.atan2(o.y - p.y, o.x - p.x);
    p.onRoad = 0;
    if (p.xt > 0.5 && crossClear(l)) {
      p.xs = 2;
      walkTo(p, o, 'cross');
      if (p.kids && rnd() < 0.5) sayK(p, 'parent');
    } else if (p.xt > 30) {
      p.xs = 0;
      p.goal = null;
      p.been = [l.to];
      const q = walkPick(p);
      if (q && q.k !== 'cross') walkTo(p, net[q.to], q.k);
      else p.xt = 0;
    }
    return null;
  }
  if (dist(p.x, p.y, p.tx, p.ty) < 8) {
    p.xs = 0;
    p.onRoad = 0;
    if (p.goal && !p.goal.shop && dist(p.x, p.y, p.goal.x, p.goal.y) < 60) {
      // arrived: into the building if nobody is looking, otherwise a moment on the phone and off again
      if (!seen(p)) return ((p.gone = 1), null);
      p.goal = null;
      p.pause = rnd(2, 6);
      return null;
    }
    const l = walkPick(p);
    if (!l) return ((p.to = undefined), null);
    if (l.k === 'cross') {
      p.xs = 1;
      p.xl = l;
      p.xt = 0;
      return null;
    }
    walkTo(p, net[l.to], l.k);
  }
  if (p.xs !== 2 && p.onRoad) {
    const i = roadInfo(p.x, p.y);
    if (!i || i.d > 4) p.onRoad = 0;
  }
  if (p.xs === 2) p.onRoad = 1;
  else if (p.via === 'corner') p.onRoad = 0;
  // in a hurry: run across the middle of the street now and then
  if (
    m.late &&
    p.via === 'along' &&
    p.legT > 2 &&
    !p.xs &&
    !p.noDash &&
    rnd() < dt * 0.09 &&
    byPlayer(p, 1000) &&
    startDash(p)
  ) {
    p.noDash = 1;
    return null;
  }
  if (!p.call && !p.fid && rnd() < dt * 0.012 && !p.xs) p.pause = rnd(1.5, 5);
  if (p.legT > 90) {
    p.to = undefined;
    p.legT = 0;
  }
  const sp =
    (p.xs === 2 ? Math.max(m.sp * 1.3, 24) : m.sp) *
    (p.hurryT > 0 ? 1.45 : m.late ? 1.18 : 1) *
    (p.act === 'text' ? 0.8 : 1);
  return go2(p, Math.atan2(p.ty - p.y, p.tx - p.x), p.kids ? Math.min(sp, 24) : sp, dt);
}
const byPlayer = (p, r) => dist(p.x, p.y, P.x, P.y) < r;

/* ---------- a fist fight with the player ---------- */
const BLOWS = [
  // gesture, seconds, reach, damage, how often
  ['jab', 0.34, 22, 4, 5],
  ['cross', 0.44, 23, 6, 3],
  ['hook', 0.5, 20, 8, 2],
  ['kick', 0.62, 27, 9, 1],
];
function fightUpd(p, dt, dP) {
  const m = p.me;
  p.ftT += dt;
  faceP(p);
  p.stare = 1; // face the player while moving
  if (p.kids) return (runFrom(p, P.x, P.y, 6, false), null);
  if (P.dead || P.down > 2) {
    sayK(p, 'won', 1);
    return endFight(p);
  }
  if (dP > 430 || p.ftT > 45) {
    sayK(p, 'walkaway', 2);
    return endFight(p);
  }
  if ((armed() && (MOUSE.rdown || P.fired > 0) && m.temper !== 'brave') || p.hp < (m.temper === 'brave' ? 7 : 15)) {
    sayK(p, 'quit', 2);
    runFrom(p, P.x, P.y, rnd(5, 9), false);
    return null;
  }
  if (rnd() < dt * 0.16) sayK(p, 'taunt', 2);
  if (p.sw) {
    // a blow in progress: it lands halfway, and only if the player is still there
    const w = p.sw;
    w.t += dt;
    p.act = w.m[0];
    p.actK = clamp(w.t / w.m[1], 0, 1);
    if (!w.hit && w.t > w.m[1] * 0.5) {
      w.hit = 1;
      if (P.veh) {
        if (vehPush(P.veh, p.x, p.y, 17) && !vehHigh(P.veh)) {
          hurtVeh(P.veh, 2, 'e');
          sfxAt('thud', p.x, p.y);
        }
      } else if (
        dP < w.m[2] + 4 &&
        Math.abs(angDiff(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 0.8 &&
        (P.jz || 0) < 16
      ) {
        SFX.punch();
        hurtP(w.m[3], p.x, p.y);
        const a = Math.atan2(P.y - p.y, P.x - p.x);
        P.kx = Math.cos(a) * 34;
        P.ky = Math.sin(a) * 34;
      } else SFX.whoosh();
    }
    if (w.t > w.m[1]) p.sw = null;
    return null;
  }
  p.act = dP < 110 ? 'guard' : null;
  p.cd -= dt;
  const a = Math.atan2(P.y - p.y, P.x - p.x),
    reach = P.veh ? vehPush(P.veh, p.x, p.y, 13) && !vehHigh(P.veh) : dP < 21;
  if (!reach) {
    p.onRoad = 1;
    return go2(p, a, dP > 60 ? RUN * 1.15 : 36, dt);
  }
  if (p.cd < 0 && !DLG.cut) {
    const bag = BLOWS.flatMap((q) => Array(q[4]).fill(q));
    p.sw = { m: pick(bag), t: 0, hit: 0 };
    if (rnd() < 0.3) npcCry(p, 'effort', 0.7);
    // combinations now and then, otherwise a breather
    p.cd = rnd() < 0.35 ? 0.1 : rnd(0.7, 1.5);
    return null;
  }
  // circle and keep the distance
  if (!p.circT || p.circT < G.t) {
    p.circT = G.t + rnd(0.6, 1.6);
    p.circ = pick([-1, 0, 1]);
  }
  const b = a + (PI / 2) * p.circ,
    back = dP < 15 ? -0.8 : 0;
  if (!p.circ && !back) return null;
  return [Math.cos(b) * Math.abs(p.circ) + Math.cos(a) * back, Math.sin(b) * Math.abs(p.circ) + Math.sin(a) * back, 17];
}
function endFight(p) {
  p.sw = null;
  p.began = 0;
  p.mad = 0;
  p.hurryT = 10;
  if (p.car && !p.car.gone && !p.car.dead && !p.car.d && p.car !== P.veh) p.st = 'tocar';
  else p.st = 'walk';
  return null;
}

/* ---------- one frame of an everyday person: returns [x, y, speed] to move, or null to stand ---------- */
function lifeUpd(p, dt, dP) {
  if (!p.me) {
    p.me = persona(p.look, { rg: regionAt(p.x, p.y).id });
    p.sp = p.me.sp;
  }
  p.act = null;
  p.stare = 0;
  p.la = undefined;
  if (p.talkT > 0) p.talkT -= dt;
  if (p.glance > 0) p.glance -= dt;
  if (p.hitT > 0) p.hitT -= dt;
  if (p.bub) {
    if (p.bub.t >= p.bub.l) p.bub = null;
    else {
      p.bub.x = p.x;
      p.bub.y = p.y;
      p.bub.gh = p.gy;
    }
  }
  if (p.kid) return kidUpd(p, dt);
  if (G.state === 'play' && !P.dead && !DLG.cut) {
    p.sn = (p.sn === undefined ? rnd(0.15) : p.sn) + dt;
    if (p.sn > 0.12) {
      if (dP < 440) senses(p, p.sn, dP);
      p.sn = 0;
    }
  }
  const m = p.me;
  switch (p.st) {
    case 'flee': {
      p.ft -= dt;
      p.pose = p.wild ? 'u' : 'r';
      p.call = null;
      if (p.ft < 0) {
        p.st = 'walk';
        p.to = undefined;
        p.hurryT = 6;
        // once they are safe, some report it
        if (!p.told && (p.gunT > 0 || p.robbed) && dP > 200 && rnd() < 0.35) {
          p.told = 1;
          callPolice(p);
        }
        return null;
      }
      if (rnd() < dt * 0.3) rnd() < 0.45 ? npcCry(p, 'scream', 0.8) : sayK(p, 'scream', 2);
      const tx = p.x + Math.cos(p.fa) * 26,
        ty = p.y + Math.sin(p.fa) * 26;
      if (solidAt(tx, ty, 8) || isWater(tx, ty)) p.fa += p.str0 || (p.str0 = pick([-1.2, 1.2]));
      p.onRoad = 1;
      return [Math.cos(p.fa), Math.sin(p.fa), p.kids ? RUN * 0.9 : RUN * (1.05 + (m.ht - 1))];
    }
    case 'talk':
      faceP(p);
      p.tt -= dt;
      if (p.tt < 0) p.st = 'walk';
      return null;
    case 'chat': {
      const q = p.mate;
      p.at -= dt;
      if (p.at < 0 || !q || q.dead || q.gone || q.st !== 'chat') {
        p.st = 'walk';
        p.mate = null;
        return null;
      }
      p.la = Math.atan2(q.y - p.y, q.x - p.x);
      if (p.lead) {
        p.ct -= dt;
        if (p.ct < 0) {
          p.ct = rnd(3.5, 5.5);
          p.turn = !p.turn;
          const s = p.turn ? p : q;
          if (rnd() < 0.15) npcCry(p.turn ? q : p, 'laugh', 0.5);
          if (!sayK(s, p.turn ? 'chatA' : 'chatB', 0)) s.talkT = 2.6; // too far to hear, but still seen talking
        }
      }
      p.act = p.talkT > 0 ? null : 'crossed';
      return null;
    }
    case 'visit':
      p.vt -= dt;
      p.la = Math.atan2(p.shop.y - 10 - p.y, p.shop.x - p.x);
      smallStuff(p, dt);
      if (p.vt < 0) p.st = 'walk';
      return null;
    case 'hands':
    case 'cower': {
      faceP(p);
      p.act = p.st;
      if (CROWD.aim === p) {
        p.ht = rnd(1.2, 2.5);
        if (rnd() < dt * 0.25) sayK(p, 'beg', 2);
        if (p.gunT > 2.4 && dP < 75 && !p.robbed) {
          p.robbed = 1;
          sayK(p, 'rob', 2);
          PICKS.push({ k: 'cash', x: p.x + Math.cos(p.la) * 14, y: p.y + Math.sin(p.la) * 14, t: 0, v: m.cash });
          crime(3);
        }
      } else {
        p.ht -= dt;
        if (p.ht < 0) runFrom(p, P.x, P.y, rnd(5, 9), false);
      }
      return null;
    }
    case 'angry':
      faceP(p);
      p.act = 'rant';
      p.at -= dt;
      if (p.at < 0) p.st = 'walk';
      return null;
    case 'call':
    case 'film': {
      const o = p.lookAt && !p.lookAt.gone ? p.lookAt : P;
      p.la = Math.atan2(o.y - p.y, o.x - p.x);
      p.act = p.st === 'call' ? 'phone' : 'film';
      if (p.st === 'call') {
        p.ct -= dt;
        if (p.ct < 0) {
          if (!p.quietCall && !(M.a && M.a.noheat)) crime(14);
          p.quietCall = 0;
          p.lookAt = null;
          runFrom(p, P.x, P.y, 4, false);
        }
      } else if ((p.at -= dt) < 0) {
        p.st = 'walk';
        p.lookAt = null;
      }
      return null;
    }
    case 'tocar': {
      // back behind the wheel
      const v = p.car;
      if (!v || v.gone || v.dead || v.d || v === P.veh) {
        p.st = 'walk';
        p.car = null;
        return null;
      }
      if (vehPush(v, p.x, p.y, 15)) {
        driverIn(v, p);
        return null;
      }
      p.onRoad = 1;
      return go2(p, Math.atan2(v.y - p.y, v.x - p.x), HURRY * 0.6, dt);
    }
    case 'fight':
      return fightUpd(p, dt, dP);
  }
  return strollUpd(p, dt);
}

/* ---------- being hurt ----------
   Where it lands decides how much it hurts and what it does: the head is usually the end, a leg makes you limp,
   an arm is no use for a while. */
const ZONE = { head: 4, arm: 0.55, leg: 0.6 };
function woundOf(p, dmg, own, zone, knock) {
  if (p.boss) return;
  npcCry(p, p.hp <= 0 ? 'death' : 'hurt');
  p.hitT = 0.45;
  p.hitZ = zone || 'torso';
  if (zone === 'leg') {
    p.limp = Math.max(p.limp || 0, p.kind === 'ped' ? 40 : 7);
    if (p.hp > 0 && !knock && dmg > 5 && rnd() < 0.45) {
      p.down = Math.max(p.down, rnd(0.9, 1.8));
      p.fall = p.fall || 'knees';
    }
  } else if (zone === 'arm') {
    p.armT = Math.max(p.armT || 0, 2.5);
    p.cd = Math.max(p.cd || 0, 0.9);
    p.burst = 0;
  }
  if (p.kind !== 'ped' || !p.me) return;
  // shot or beaten badly, but not dead: lie there and ask for help, then limp off
  if (p.hp <= 0 && p.hp > -11 && zone !== 'head' && !p.saved && rnd() < 0.4) {
    p.saved = 1;
    p.hp = 9;
    p.down = rnd(5, 9);
    p.limp = 60;
    p.groan = 1.2;
  }
}
/* how an everyday person answers being hit */
function hitBack(p, own, zone) {
  if (p.dead || p.kind !== 'ped' || !p.me || p.kid) return;
  p.pause = 0;
  p.sw = null;
  sayK(p, zone === 'leg' ? 'leg' : 'hurt', 2);
  if (own !== 'p') return;
  const fists = WPN[P.wp].mel && !P.veh;
  if (p.st === 'fight') return;
  if (fists && !p.kids && p.hp > 15 && (p.me.temper === 'hot' || p.me.temper === 'brave' || rnd() < 0.2)) startFight(p);
  else runFrom(p, P.x, P.y, rnd(5, 9), false);
}
/* a punch-up draws a small crowd; gunfire empties the street (panic) */
function onlookers(p0) {
  for (const p of PED) {
    if (p === p0 || p.kind !== 'ped' || p.keep || p.dead || p.kid || p.still || !p.me) continue;
    if (!['walk', 'visit', 'chat'].includes(p.st) || p.dash || dist(p.x, p.y, p0.x, p0.y) > 210) continue;
    const r = rnd();
    if (p.kids || r < 0.35) {
      sayK(p, p.kids ? 'protect' : 'scream', 2);
      runFrom(p, p0.x, p0.y, rnd(3, 6), false);
    } else if (r < 0.75) {
      p.st = 'film';
      p.at = rnd(4, 9);
      p.lookAt = p0;
      if (rnd() < 0.5) sayK(p, 'film', 0);
    } else if (r < 0.87) callPolice(p);
  }
}

/* ---------- new people for the street ---------- */
function spawnPerson(x, y, rg) {
  const me = persona(null, { rg });
  const p = mkPed(me.look, x, y, { me, sp: me.sp });
  const r = rnd();
  if (r < 0.13 && !me.late && me.job !== 'tourist') {
    // a parent, out with one or two children
    me.temper = me.temper === 'hot' ? 'calm' : me.temper;
    mkKids(p, rnd() < 0.35 ? 2 : 1);
  } else if (r < 0.27) {
    // two friends talking on the pavement
    const a = rnd(TAU),
      m2 = persona(null, { rg }),
      q = { x: x + Math.cos(a) * 15, y: y + Math.sin(a) * 15 },
      i = roadInfo(q.x, q.y);
    if (!solidAt(q.x, q.y, 7) && i && i.d > 3) {
      const o = mkPed(m2.look, q.x, q.y, { me: m2, sp: m2.sp, st: 'chat', mate: p, at: rnd(20, 60) });
      Object.assign(p, { st: 'chat', mate: o, at: o.at, lead: 1, ct: rnd(1, 3) });
    }
  } else if (r < 0.27 + 0.16 * me.busy * 2) startCall(p);
  return p;
}
