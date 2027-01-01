'use strict';
/* ---------- fists, blades, wounds, and people in vehicles ---------- */
/* Every blow: dur = length in seconds, hit = when it lands, k = share of the weapon's damage, arm = what swings,
   at = where it lands, stag = how long it rocks the other person, knock = chance of putting them on the floor. */
const MOVES = {
  jab: { dur: 0.32, hit: 0.13, k: 0.8, arm: 'L', at: 'head', stag: 0.22 },
  cross: { dur: 0.4, hit: 0.17, k: 1.15, arm: 'R', at: 'head', stag: 0.3 },
  body: { dur: 0.4, hit: 0.17, k: 1.05, arm: 'L', at: 'torso', stag: 0.35 },
  hook: { dur: 0.46, hit: 0.2, k: 1.35, arm: 'L', at: 'head', stag: 0.42, knock: 0.12 },
  uppercut: { dur: 0.54, hit: 0.25, k: 1.7, arm: 'R', at: 'head', stag: 0.5, knock: 0.5 },
  kick: { dur: 0.6, hit: 0.28, k: 1.5, arm: 'leg', at: 'torso', stag: 0.5, knock: 0.6, reach: 6 },
  haymaker: { dur: 0.62, hit: 0.3, k: 2, arm: 'R', at: 'head', stag: 0.6, knock: 0.85, reach: 5 },
  stomp: { dur: 0.6, hit: 0.3, k: 1.9, arm: 'leg', at: 'torso', stag: 0.3, low: 1 },
  slap: { dur: 0.36, hit: 0.16, k: 0.9, arm: 'R', at: 'head', stag: 0.3 },
  backslap: { dur: 0.38, hit: 0.17, k: 1, arm: 'R', at: 'head', stag: 0.35 },
  overhead: { dur: 0.52, hit: 0.26, k: 1.7, arm: 'R', at: 'head', stag: 0.55, knock: 0.25 },
  slash: { dur: 0.42, hit: 0.19, k: 1, arm: 'R', at: 'torso', stag: 0.35 },
  backslash: { dur: 0.44, hit: 0.2, k: 1.1, arm: 'R', at: 'torso', stag: 0.35 },
  chop: { dur: 0.56, hit: 0.28, k: 1.6, arm: 'R', at: 'torso', stag: 0.5, knock: 0.3 },
};
const COMBO = {
  fists: [
    ['jab', 'cross', 'hook', 'uppercut'],
    ['jab', 'jab', 'cross', 'kick'],
    ['cross', 'hook', 'body', 'uppercut'],
    ['jab', 'body', 'cross', 'kick'],
  ],
  chancla: [
    ['slap', 'backslap', 'slap', 'overhead'],
    ['backslap', 'slap', 'overhead'],
  ],
  blade: [['slash', 'backslash', 'chop']],
};
const inArc = (o, a, p, arc) => Math.abs(angDiff(a, Math.atan2(p.y - o.y, p.x - o.x))) < arc;
const level = (o, p) => Math.abs((p.gy || 0) - (o.gy || 0) - (o.jz || 0)) < 20;

/* start a blow. The player works through a combo; a pause of a second starts a new one */
function playerSwing(w, a) {
  const W2 = WPN[w];
  if (P.mv || P.rl > 0) return;
  P.stT = 4;
  const foes = PED.filter((p) => canHit(p) && dist(P.x, P.y, p.x, p.y) < 50 && level(P, p) && inArc(P, a, p, 1)).sort(
      (p, q) => dist(P.x, P.y, p.x, p.y) - dist(P.x, P.y, q.x, q.y),
    ),
    up = foes.find((p) => !(p.down > 0)),
    low = !up && foes.find((p) => p.down > 0 && dist(P.x, P.y, p.x, p.y) < 26),
    rider = !up && !low && riderNear(P.x, P.y, a, 46);
  const list = COMBO[w] || COMBO[W2.blade ? 'blade' : 'fists'];
  if (!P.combo || G.t - P.combo.t > 1 || P.combo.i >= P.combo.l.length) P.combo = { l: pick(list), i: 0 };
  let k = P.combo.l[P.combo.i++];
  if (low) k = 'stomp';
  else if (P.sprint && P.moving && w === 'fists') k = 'haymaker';
  else if (rider && w === 'fists') k = 'haymaker';
  P.combo.t = G.t + MOVES[k].dur;
  // step in when the target is just out of reach
  const t = up || low || rider;
  if (t) {
    P.a = a = Math.atan2(t.y - P.y, t.x - P.x);
    const gap = dist(P.x, P.y, t.x, t.y) - W2.rng * 0.75;
    if (gap > 0) {
      P.kx = Math.cos(a) * gap * 9;
      P.ky = Math.sin(a) * gap * 9;
    }
  }
  P.mv = { k, t: 0, a, w, done: false };
  P.mel = MOVES[k].dur;
  P.cd = MOVES[k].dur * 0.92;
  SFX.whoosh();
}
/* make a person throw a punch at the player (P) or at another person. Returns false while they are still busy */
function npcSwing(p, t) {
  if (p.mv || p.dead || p.down > 0 || p.stag > 0 || p.kid) return false;
  const w = WPN[p.wp] && WPN[p.wp].mel ? p.wp : 'fists',
    l = COMBO[w] || COMBO.fists;
  if (!p.combo || p.combo.i >= p.combo.l.length) p.combo = { l: pick(l), i: 0 };
  const k = p.combo.l[p.combo.i++];
  p.a = Math.atan2(t.y - p.y, t.x - p.x);
  p.mv = { k, t: 0, a: p.a, w, done: false, to: t };
  p.mel = MOVES[k].dur;
  sfxAt('whoosh', p.x, p.y);
  return true;
}
const blowSound = (w, x, y, hard) =>
  sfxAt(w === 'chancla' ? 'slap' : WPN[w].blade ? 'stab' : hard ? 'punchHard' : 'punch', x, y);
function landPlayer(q) {
  const m = MOVES[q.k],
    W2 = WPN[q.w],
    rage = P.special && P.who === 'cletus',
    dm = W2.dmg * m.k * (rage ? 3.4 : 1),
    R = W2.rng + (m.reach || 0);
  if (P.down > 0 || P.veh) return;
  let h = false;
  for (const p of [...PED]) {
    if (!canHit(p) || (p.down > 0 && !m.low)) continue;
    if (dist(P.x, P.y, p.x, p.y) > R + BODY_R || !inArc(P, q.a, p, 0.8) || !level(P, p)) continue;
    strike(p, dm, 'p', q, rage);
    h = true;
    if (!rage && !W2.blade) break; // one fist, one face
  }
  const fx = P.x + Math.cos(q.a) * R,
    fy = P.y + Math.sin(q.a) * R;
  if (!h) {
    const r = riderNear(P.x, P.y, q.a, R + 14);
    if (r) {
      hurtDriver(r.v, dm * 1.6, q.a, 'p', 'torso', true);
      h = true;
    }
  }
  if (!h)
    for (const v of VEH)
      if (!v.dead && !vehHigh(v) && vehPush(v, fx, fy, 5)) {
        hurtVeh(v, dm * 0.4, 'p');
        sfxAt('clang', fx, fy);
        h = true;
        break;
      }
  for (const t of M.props)
    if (!t.dead && t.brk && dist(fx, fy, t.x, t.y) < 18) {
      propHit(t, dm);
      h = true;
    }
  if (h) {
    blowSound(q.w, P.x, P.y, m.k > 1.3);
    shake(1.5 + m.k * 2);
  }
}
/* a blow arrives on a person */
function strike(p, dm, own, q, rage) {
  const m = MOVES[q.k],
    a = q.a,
    was = p.dead,
    knock = p.boss || m.low ? 0 : rage ? 1 : rnd() < (m.knock || 0) ? 0.8 : 0;
  p.fall = p.fall || (m.at === 'head' ? pick(['back', 'side', 'knees']) : 'back');
  hurt(p, dm, own, a, knock, 'torso');
  flinch(p, m.at, a, m.stag);
  if (!knock && !p.dead) {
    p.kx = (p.kx || 0) + Math.cos(a) * 34 * m.k;
    p.ky = (p.ky || 0) + Math.sin(a) * 34 * m.k;
  }
  if (WPN[q.w].blade) gore(p, m.at, a, dm);
  else if (m.at === 'head' && (p.dead || p.hp < (p.mhp || 40) * 0.5)) gore(p, 'head', a, 4); // split lip
  if (!p.dead) p.fall = null;
  if (own === 'p') hitMark(p.dead && !was, false);
}
/* rock a body back from a hit: read by the animations, and it interrupts what the person was doing */
function flinch(p, zone, ang, t = 0.25) {
  p.fl = { zone, a: angDiff(p.a, ang), t, t0: t, v: rnd(-1, 1) };
  if (p !== P && !p.boss) {
    p.stag = Math.max(p.stag || 0, t);
    p.mv = null;
    p.cd = Math.max(p.cd || 0, t);
  }
}
/* a bullet arrives on a person */
function bulletPed(p, dmg, ang, zone, b) {
  const was = p.dead,
    power = dmg * (b && b.pel ? 2 : 1);
  p.fall = fallFor(p, ang, zone, power);
  p.hard = (b && b.pel) || power > 95; // thrown off their feet rather than crumpling
  hurt(p, dmg, 'p', ang, 0, zone);
  gore(p, zone, ang, dmg);
  sfxAt(zone === 'head' ? 'headshot' : 'flesh', p.x, p.y);
  if (p.dead) {
    const f = Math.min(260, 40 + power * 2);
    p.kx = Math.cos(ang) * f;
    p.ky = Math.sin(ang) * f;
  } else {
    flinch(p, zone, ang, zone === 'leg' ? 0.4 : 0.28);
    if (!p.boss) p.bleed = Math.min(6, (p.bleed || 0) + dmg * 0.05);
  }
  hitMark(p.dead && !was, zone === 'head');
}

/* ---------- drivers and riders ----------
   Traffic has no person behind the wheel until something happens to them; these functions work out where they sit,
   hurt them, and put them into the world when they leave the vehicle. */
const driverLook = (v) =>
  v.rider ||
  (v.cop
    ? v.m === 'police'
      ? 'cop1'
      : v.m === 'federal'
        ? 'cop2'
        : 'cop3'
    : v.foe
      ? 'thug2'
      : 'civ' + (Math.abs(Math.round(v.sd || (v.sd = rint(1, 900)))) % 14));
const openVeh = (v) => !!(VM[v.m].bike || VM[v.m].open);
/* the driver's spot in the world, or null if there is nobody to hit */
function driverAt(v) {
  const m = VM[v.m];
  if (v.dead || m.rail || m.cannon || !(v === P.veh || (v.d && !v.drvDead)) || typeof vehGeo !== 'function')
    return null;
  const S = vehGeo(v.m).seat;
  if (!S) return null;
  const c = Math.cos(v.a),
    s = Math.sin(v.a),
    g = (v.gy || 0) + (v.hz || 0);
  return {
    v,
    x: v.x + (c * S[0] - s * S[2]) * U,
    y: v.y + (s * S[0] + c * S[2]) * U,
    gy: v.gy || 0,
    h: g + S[1] * U, // the hips
  };
}
/* does this step of a bullet pass through whoever is driving? Doors stop most of what comes in below the window */
function bulletDriver(v, ox, oy, oh, b) {
  const q = driverAt(v);
  if (!q) return null;
  const sp = Math.hypot(b.vx, b.vy) || 1,
    ux = b.vx / sp,
    uy = b.vy / sp,
    f = (q.x - ox) * ux + (q.y - oy) * uy;
  if (f < 0 || Math.abs((q.x - ox) * uy - (q.y - oy) * ux) > 4.2) return null;
  const z = (oh + (b.vh / sp) * f - q.h) / U; // metres above the seat
  if (z < (openVeh(v) ? -0.5 : 0.12) || z > 0.95) return null;
  if (!openVeh(v) && z < 0.3 && rnd() < 0.6) return null;
  return z > 0.66 ? 'head' : 'torso';
}
/* point and direction on the outside of a vehicle where something flew in */
function vehFace(v, ox, oy, x, y, h) {
  const B = vehBox(v.m),
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    f = (X, Y) => [(X - v.x) * c + (Y - v.y) * s, -(X - v.x) * s + (Y - v.y) * c],
    p = f(ox, oy),
    q = f(x, y),
    hx = B.l / 2,
    hy = B.w / 2,
    onX = Math.abs(p[0]) - hx > Math.abs(p[1]) - hy,
    lx = onX ? Math.sign(p[0]) * hx : clamp(q[0], -hx, hx),
    ly = onX ? clamp(q[1], -hy, hy) : Math.sign(p[1]) * hy,
    nx = onX ? Math.sign(p[0]) : 0,
    ny = onX ? 0 : Math.sign(p[1]);
  return [v.x + lx * c - ly * s, v.y + lx * s + ly * c, h, nx * c - ny * s, nx * s + ny * c, 0];
}
function hurtDriver(v, dmg, ang, own = 'p', zone = 'torso', melee) {
  const q = driverAt(v);
  if (!q || v === P.veh) return false;
  // in a mission vehicle the job is to stop the vehicle, so the damage goes there
  if (v.tgt || v.mission || v.keep || v.inv) {
    hurtVeh(v, dmg * (zone === 'head' ? 2.4 : 1.5), own);
    return true;
  }
  const look = driverLook(v);
  if (v.dhp === undefined) v.dhp = v.cop ? { cop1: 55, cop2: 90, cop3: 120 }[look] : v.foe ? 60 : 40;
  v.dhp -= dmg * (melee ? 1 : ZONE_K[zone]);
  const dead = v.dhp <= 0;
  if (!melee) {
    gore({ x: q.x, y: q.y, gy: q.gy, look }, zone, ang, dmg, q.x, q.y, q.h + (zone === 'head' ? 11 : 6));
    sfxAt('flesh', q.x, q.y);
  }
  if (own === 'p') {
    hitMark(dead, zone === 'head');
    crime(dead ? (v.cop ? 14 : 16) : v.cop ? 6 : 4);
    panic(v.x, v.y, 360);
  }
  if (VM[v.m].bike || (melee && openVeh(v))) {
    // off the bike, whether that hit killed them or not
    ejectDriver(v, { ang, speed: melee ? 120 : 70, dead, wounded: dmg });
  } else if (dead) {
    v.drvDead = 1;
    v.drvLook = look;
    v.d = null;
    v.siren = v.siren && v.cop;
    v.hornT = 3.5; // slumped on the horn
    v.st = rnd(-0.5, 0.5);
    if (v.crew > 1 && v.cop) {
      for (let i = 1; i < Math.min(3, v.crew); i++) mkFoe(look, ...freeSpot(v.x, v.y, 50));
      v.crew = 0;
    }
  } else if (v.d) v.d.rush = 6;
  return true;
}
/* Put the driver into the world next to (or flying off) the vehicle and leave it empty.
   o: ang, speed = which way and how fast they fly, dead, wounded = damage already taken */
function ejectDriver(v, o = {}) {
  if (!v.d && !v.drvDead) return null;
  const S = (typeof vehGeo === 'function' && vehGeo(v.m).seat) || [0, 0, -1],
    m = VM[v.m],
    side = m.bike ? (o.ang === undefined ? 1 : Math.sign(Math.sin(o.ang - v.a)) || 1) : Math.sign(S[2]) || -1,
    off = m.w / 2 + 9,
    look = v.drvLook || driverLook(v),
    dead = o.dead || v.drvDead,
    a = o.ang === undefined ? v.a + (PI / 2) * side : o.ang,
    x = v.x - Math.sin(v.a) * side * off,
    y = v.y + Math.cos(v.a) * side * off;
  const p = v.cop
    ? mkFoe(look, x, y, { a })
    : v.foe
      ? mkFoe('thug2', x, y, { a })
      : mkPed(look, x, y, { a, st: 'flee', ft: 7, fa: a });
  p.gy = floorH(x, y);
  p.jz = Math.max(0, (v.gy || 0) + 6 - p.gy);
  p.kx = Math.cos(a) * (o.speed || 0) + v.vx * 0.5;
  p.ky = Math.sin(a) * (o.speed || 0) + v.vy * 0.5;
  p.down = 1.6;
  p.fall = 'side';
  if (o.wounded) p.hp = Math.max(6, p.hp - o.wounded);
  if (dead) {
    p.dead = true;
    p.hp = 0;
    p.dt = 0;
    p.down = 99;
    p.bled = 1;
  }
  v.d = null;
  v.drvDead = 0;
  v.drvLook = null;
  v.crew = 0;
  return p;
}
/* the nearest rider or open-car driver in front of (x, y), for fists */
function riderNear(x, y, a, r) {
  let best = null,
    bd = r;
  for (const v of VEH) {
    if (v === P.veh || !v.d || !openVeh(v) || Math.abs(v.x - x) > 90 || Math.abs(v.y - y) > 90) continue;
    const q = driverAt(v);
    if (!q || Math.abs(q.gy - (P.gy || 0)) > 20) continue;
    const d = dist(x, y, q.x, q.y);
    if (d < bd && Math.abs(angDiff(a, Math.atan2(q.y - y, q.x - x))) < 0.95) {
      bd = d;
      best = q;
    }
  }
  return best;
}

/* ---------- crouching and cover ---------- */
function toggleCrouch() {
  if (P.veh || P.wet || P.down > 0) return;
  P.crouch = !P.crouch;
  P.cov = null;
}
function takeCover() {
  if (P.cov) {
    P.cov = null;
    P.crouch = false;
    return;
  }
  if (P.veh || P.wet || P.down > 0) return;
  let best = null,
    bd = 40;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    for (let d = 8; d < bd; d += 4) {
      const x = P.x + Math.cos(a) * d,
        y = P.y + Math.sin(a) * d,
        b = solidAt(x, y),
        v = !b && VEH.find((q) => !vehHigh(q) && Math.hypot(q.vx, q.vy) < 20 && vehPush(q, x, y, 2));
      if (b || v) {
        bd = d;
        best = { a, low: !b };
        break;
      }
    }
  }
  if (!best) return;
  P.cov = best;
  P.crouch = true;
  P.kx = Math.cos(best.a) * Math.max(0, bd - 12) * 5;
  P.ky = Math.sin(best.a) * Math.max(0, bd - 12) * 5;
  SFX.thud();
}

/* ---------- every frame: blows, wounds, falling brass, old marks ---------- */
function combatUpd(dt) {
  const step = (p, land) => {
    if (p.fl && (p.fl.t -= dt) <= 0) p.fl = null;
    if (p.stag > 0) p.stag -= dt;
    const q = p.mv;
    if (!q) return;
    const m = MOVES[q.k];
    q.t += dt;
    if (!q.done && q.t >= m.hit) {
      q.done = true;
      land(q);
    }
    if (q.t >= m.dur) p.mv = null;
  };
  if (P.veh || P.down > 0 || P.dead) P.mv = null;
  if (P.veh) {
    P.crouch = false;
    P.cov = null;
    // somebody died in this seat: they have to get out first
    if (P.veh.drvDead) ejectDriver(P.veh, { speed: 20 });
  }
  step(P, landPlayer);
  if (P.stT > 0) P.stT -= dt;
  if (P.limp > 0) P.limp -= dt;
  if (P.armT > 0) P.armT -= dt;
  P.guard = !P.veh && WPN[P.wp].mel && MOUSE.rdown && !(P.down > 0);
  if (P.guard) P.stT = Math.max(P.stT, 0.5);
  for (const p of PED) {
    step(p, (q) => {
      const t = q.to,
        m = MOVES[q.k];
      if (t === P ? P.veh || P.dead : t.dead || t.kid) return;
      if (dist(p.x, p.y, t.x, t.y) > WPN[q.w].rng + (m.reach || 0) + BODY_R + 2 || !level(p, t)) return;
      const k = m.k * (p.boss ? 1.8 : 1);
      if (t !== P) strike(t, 11 * k, 'n', q, false);
      else {
        const block = P.guard && Math.abs(angDiff(P.a, q.a + PI)) < 1.1;
        hurtP(6 * k * (block ? 0.25 : 1), p.x, p.y, 'torso');
        if (!block) {
          flinch(P, m.at, q.a, m.stag);
          P.stag = m.stag * 0.6;
          P.kx = Math.cos(q.a) * 30 * k;
          P.ky = Math.sin(q.a) * 30 * k;
          if (m.knock && rnd() < m.knock * 0.3 && !P.dead) {
            P.down = 0.9;
            P.fall = 'back';
          }
        }
        P.stT = 4;
        sfxAt(block ? 'thud' : m.k > 1.3 ? 'punchHard' : 'punch', p.x, p.y);
      }
      if (t !== P) blowSound(q.w, p.x, p.y, m.k > 1.3);
    });
    // thrown off a bike or a roof: fall to the ground
    if (p.jz > 0) {
      p.jv = (p.jv || 0) - 210 * dt;
      p.jz = Math.max(0, p.jz + p.jv * dt);
      if (!p.jz) {
        p.jv = 0;
        sfxAt('thud', p.x, p.y);
      }
    }
    if (p.kid) continue;
    if (p.hp < (p.hpl === undefined ? p.hp : p.hpl) - 1.5) cry(p);
    p.hpl = p.hp;
    if (p.dead && p.dt > 0.45 && !p.fell) {
      p.fell = 1;
      sfxAt('fall', p.x, p.y);
    }
    if (p.bleed > 0 && !p.dead && !p.boss) {
      p.bleed = Math.max(0, p.bleed - dt * 0.35);
      hurt(p, p.bleed * dt, 'bleed');
      p.drip = (p.drip || 0) - dt * (0.6 + p.bleed * 0.5);
      if (p.drip < 0 && p.look !== 'skeleton') {
        p.drip = 0.5;
        if (dist(p.x, p.y, CAM.x, CAM.y) < 700 && !rawWater(p.x, p.y))
          addMark('drop', p.x + rnd(-3, 3), p.y + rnd(-3, 3), p.gy || 0, 0, 0, 1, rnd(0.7, 1.6), { l: 50 });
      }
    }
    // a pool spreads under somebody who was shot, cut or run over
    if (p.dead && !p.pool && p.dt > 0.7 && (p.wnd || p.bled) && p.look !== 'skeleton') {
      p.pool = 1;
      if (!rawWater(p.x, p.y)) addMark('pool', p.x, p.y, p.gy || 0, 0, 0, 1, rnd(9, 14), { l: 70, grow: 5 });
    }
    // blasts leave more behind
    if (p.dead && !p.gib && p.dt < 0.2 && RING.some((r) => r.t < 0.3 && dist(r.x, r.y, p.x, p.y) < r.r * 0.6)) {
      p.gib = 1;
      for (let i = 0; i < 3; i++) gore(p, pick(['torso', 'leg', 'head']), rnd(TAU), 60);
    }
  }
  for (const v of VEH)
    if (v.hornT > 0) {
      v.hornT -= dt;
      v.hornN = (v.hornN || 0) - dt;
      if (v.hornN < 0) {
        v.hornN = 0.32;
        sfxAt('horn', v.x, v.y);
      }
    }
  for (let i = SHELL.length - 1; i >= 0; i--) {
    const s = SHELL[i];
    s.t += dt;
    if (s.t < 0) continue;
    if (s.t > 9) {
      SHELL.splice(i, 1);
      continue;
    }
    if (s.rest) continue;
    s.vh -= 260 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.h += s.vh * dt;
    s.a += s.sp * dt;
    const g = floorH(s.x, s.y) + 0.25;
    if (s.h <= g) {
      s.h = g;
      if (!s.n) sfxAt('shell', s.x, s.y, s.big);
      s.n = (s.n || 0) + 1;
      s.vh *= -0.35;
      s.vx *= 0.5;
      s.vy *= 0.5;
      if (s.n > 3 || Math.abs(s.vh) < 8) s.rest = true;
    }
  }
  for (let i = DEC.length - 1; i >= 0; i--) {
    const d = DEC[i];
    d.t += dt;
    if (d.t > d.l || (d.v && (d.v.gone || d.v.dead))) DEC.splice(i, 1);
  }
  for (let i = MUZ.length - 1; i >= 0; i--) if ((MUZ[i].t += dt) > MUZ[i].l) MUZ.splice(i, 1);
  if (G.hm && (G.hm.t -= dt) <= 0) G.hm = null;
}
