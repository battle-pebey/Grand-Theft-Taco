'use strict';
/* ---------- people behind the wheel ----------
   Every car in traffic has a driver with the same hidden patience and temper as people on foot. */
/* who is driving: decided the first time anyone needs to know */
function driverOf(v) {
  if (v.drv) return v.drv;
  const posh = ['sport', 'suv'].includes(v.m),
    jobs = JOBMIX[regionAt(v.x, v.y).id] || JOBMIX[''],
    able = jobs.filter((j) => j !== 'tourist' && (!posh || JOBS[j].pay > 0));
  const me = v.drvMe || persona(null, { job: v.m === 'taxi' ? 'courier' : pick(able.length ? able : jobs) });
  if (!v.rider) v.rider = me.look;
  return (v.drv = { me, mad: 0, tail: 0 });
}
/* put the driver on the street beside the car, as the same person */
function driverOut(v, o = {}) {
  const me = driverOf(v).me,
    w = vehBox(v.m).w / 2 + 9,
    at = [1, -1].map((s) => [v.x + Math.sin(v.a) * w * s, v.y - Math.cos(v.a) * w * s]),
    [x, y] = at.find(([a, b]) => !solidAt(a, b, 7)) || at[0];
  const p = mkPed(me.look, x, y, { me, sp: me.sp, a: v.a, car: v, onRoad: 1, ...o });
  v.drvMe = me;
  v.drv = null;
  v.rider = null;
  v.d = null;
  v.left = p;
  return p;
}
function driverIn(v, p) {
  v.rider = p.me.look;
  v.drvMe = p.me;
  v.drv = null;
  v.left = null;
  v.d = { t: 'traffic', rush: 1.5 };
  p.gone = 1;
  sfxAt('thud', v.x, v.y);
}
const honk = (v, n = 1) => {
  if (v.honkT > G.t) return;
  v.honkT = G.t + 0.9 + rnd(1.2) / n;
  sfxAt('horn', v.x, v.y);
};
/* called by aiDrive for traffic: returns the speed this driver wants after looking at the player */
function driverMind(v, dt, want, sp) {
  if (G.state !== 'play' || P.dead || DLG.cut || VM[v.m].rail || v.tmp) return pedAhead(v, want, sp);
  const d = dist(v.x, v.y, P.x, P.y);
  if (v.bub) {
    v.bub.x = v.x;
    v.bub.y = v.y;
    if (v.bub.t >= v.bub.l) v.bub = null;
  }
  if (d > 420) return pedAhead(v, want, sp);
  const D = driverOf(v),
    m = D.me,
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    f = (P.x - v.x) * c + (P.y - v.y) * s,
    w = -(P.x - v.x) * s + (P.y - v.y) * c,
    half = VM[v.m].l / 2,
    ps = Math.hypot(P.vx, P.vy);
  // rammed by the player
  if (D.hp !== undefined && v.hp < D.hp - 3 && d < 190 && P.veh) {
    D.mad += m.pat * 0.55;
    sayK(v, 'rammed', 2);
  }
  D.hp = v.hp;
  // a gun in their face
  if (CROWD.aim === v && d < 260) {
    D.gun = (D.gun || 0) + dt;
    if (D.gun > 0.35 && !D.fled) {
      D.fled = 1;
      sayK(v, 'carGun', 2);
      if (d < 130 && sp < 120 && rnd() < 0.5 && !VM[v.m].bike) {
        const p = driverOut(v);
        runFrom(p, P.x, P.y, rnd(7, 11), rnd() < 0.5);
        p.car = null;
        p.told = 0;
        crime(4);
        return 0;
      }
      v.d.rush = 7;
    }
  }
  if (v.d.rush > 2 && D.fled) return want;
  // running the player over: aim at them, but never with a child in the way
  if (v.d.ram > 0) {
    v.d.ram -= dt;
    const kid = PED.some((p) => p.kid && dist(p.x, p.y, v.x + c * 70, v.y + s * 70) < 90);
    if (kid || P.veh || f < -half - 20 || v.d.ram <= 0) {
      v.d.ram = 0;
      v.d.rush = 4;
      D.mad = 0;
    } else {
      v.st = clamp(angDiff(v.a, Math.atan2(P.y - v.y, P.x - v.x)) * 2.6, -1, 1);
      return 380;
    }
  }
  // somebody standing or parked in the way
  const inWay = f > 0 && f < half + 78 && Math.abs(w) < (P.veh ? 30 : 24) && (!P.veh || ps < 25);
  if (inWay && sp < 45) {
    const o = D.mad / m.pat;
    D.mad += dt;
    const q = D.mad / m.pat;
    if (o < 0.15 && q >= 0.15) honk(v);
    if (q > 0.3) honk(v, 1 + q * 2);
    if (o < 0.35 && q >= 0.35) sayK(v, 'honk', 1);
    if (o < 0.7 && q >= 0.7) sayK(v, 'carYell', 2);
    if (q >= 1) return driverSnap(v, D, want);
  } else D.mad = Math.max(0, D.mad - dt * 0.25);
  if (D.mad >= m.pat) return driverSnap(v, D, want);
  // being tailgated
  const close =
    P.veh && f < 0 && f > -half - 150 && Math.abs(w) < 34 && Math.abs(angDiff(v.a, P.veh.a)) < 0.5 && ps > 25;
  D.tail = close ? D.tail + dt : Math.max(0, D.tail - dt * 0.5);
  const t = D.tail / (3 + m.pat * 0.5);
  if (!D.tail) D.ts = 0;
  if (t > 0.4 && !D.ts) {
    D.ts = 1;
    honk(v);
    sayK(v, 'tail', 1);
  } else if (t > 0.9 && D.ts === 1) {
    D.ts = 2;
    sayK(v, 'tail2', 2);
    if (m.temper === 'timid') v.d.rush = 6;
    else D.brake = 1.1;
  } else if (t > 1.5 && D.ts === 2) {
    D.ts = 3;
    if (m.temper === 'hot' || m.temper === 'brave') D.stop = 1;
    else {
      v.d.rush = 8;
      if (rnd() < 0.4) crime(14); // phoned in from the car
    }
  }
  if (D.brake > 0) {
    D.brake -= dt;
    return 0;
  }
  if (D.stop) {
    if (sp < 18) {
      D.stop = 0;
      return driverSnap(v, D, want, 1);
    }
    return 0;
  }
  return pedAhead(v, want, sp);
}
/* out of patience */
function driverSnap(v, D, want, out) {
  const m = D.me,
    b = VM[v.m];
  D.mad = 0;
  const canOut = !b.bike && !armed(),
    angry = m.temper === 'hot' || m.temper === 'brave';
  if (!out && !P.veh && !(P.inv > 0) && (angry ? rnd() < 0.5 : m.temper === 'calm' && rnd() < 0.25)) {
    sayK(v, 'ram', 2);
    honk(v);
    v.d.ram = 3;
    return 380;
  }
  if (canOut && (out || angry || rnd() < 0.35)) {
    const p = driverOut(v);
    v.vx = v.vy = 0;
    startFight(p, 'getout');
    return 0;
  }
  // give up: back off and go round
  sayK(v, 'carYell', 1);
  v.rev = 1.1;
  const f = v.d.from;
  v.d.from = v.d.to;
  v.d.to = f;
  return want;
}
/* stop for people who are crossing or waiting at the kerb. Impatient drivers do not stop for the ones waiting. */
function pedAhead(v, want, sp) {
  if (v.d.rush > 2.5) return want;
  const c = Math.cos(v.a),
    s = Math.sin(v.a),
    look = 70 + sp * 0.75,
    half = VM[v.m].l / 2;
  for (const p of PED) {
    if (p.dead || Math.abs(p.x - v.x) > 260 || Math.abs(p.y - v.y) > 260) continue;
    const x = p.xs === 2 || p.kid || (p.xs === 1 && p.xt > 1.2 && (!v.drv || v.drv.me.temper !== 'hot'));
    if (!x || (p.kid && !p.par.xs)) continue;
    const l = (p.par || p).xl;
    if (!l || (l.c && typeof sigWalk === 'function' && p.xs === 1)) continue;
    const f = (l.x - v.x) * c + (l.y - v.y) * s,
      w = Math.abs(-(l.x - v.x) * s + (l.y - v.y) * c);
    if (f < half + 6 || f > look + half || w > l.hw * 0.75 || Math.abs(c * l.ux + s * l.uy) < 0.7) continue;
    want = Math.min(want, Math.sqrt(180 * Math.max(0, f - half - 24)));
  }
  return want;
}

/* ---------- the speeding car ----------
   Running across the street away from a crosswalk is a gamble: 50% for people on the street, 10% for the player's
   characters. Children never run across, and a speeding car brakes for them. */
const SPEED = 540;
/* is there a straight, empty stretch of road for a fast car to come down? k: distance along edge e */
function riskPlan(e, k, s, gap = 620) {
  const a = N[e.a],
    b = N[e.b],
    ux = (b.x - a.x) / e.len,
    uy = (b.y - a.y) / e.len,
    x0 = a.x + ux * k,
    y0 = a.y + uy * k,
    opts = [];
  for (const dir of [1, -1]) {
    const dx = ux * dir,
      dy = uy * dir,
      lane = e.hw * 0.46,
      at = (d) => [x0 - dx * d - dy * lane, y0 - dy * d + dx * lane];
    for (const D of [gap + 480, gap + 240, gap]) {
      let ok = true;
      for (let d = 0; d <= D && ok; d += 45) {
        const [x, y] = at(d),
          r = roadAt(x, y, -6);
        ok = r && r.drive && !isWater(x, y) && !solidAt(x, y, 14);
        if (ok)
          for (const v of VEH)
            if (dist(v.x, v.y, x, y) < 48 && (Math.hypot(v.vx, v.vy) < 60 || d > D - 120)) ok = false;
      }
      if (!ok) continue;
      const [x, y] = at(D);
      if (seen({ x, y }) && D < 900) continue;
      opts.push({ x, y, dx, dy, D, lane: lane * dir, e });
      break;
    }
  }
  return opts.length ? pick(opts) : null;
}
/* sends the car; returns how long the runner should hesitate so the two meet */
function sendSpeeder(who, q, side) {
  const v = mkVeh(pick(['sport', 'sedan', 'suv', 'lowrider']), q.x, q.y, Math.atan2(q.dy, q.dx), {
    d: { t: 'speed', who, dx: q.dx, dy: q.dy, life: q.D / SPEED + 2.5, sp: SPEED, e: q.e, lane: q.lane },
    vx: q.dx * SPEED,
    vy: q.dy * SPEED,
  });
  if (who.dash) who.dash.car = v;
  const toLane = Math.abs(side * (q.e.hw + WALK.off) - q.lane) / (RUN * 1.15);
  return Math.max(0.15, q.D / SPEED - toLane);
}
function speederUpd(v, dt) {
  const d = v.d,
    w = d.who,
    ox = w.x - v.x,
    oy = w.y - v.y,
    f = ox * d.dx + oy * d.dy;
  d.life -= dt;
  const kid = PED.some(
    (p) =>
      p.kid &&
      Math.abs((p.x - v.x) * d.dy - (p.y - v.y) * d.dx) < 45 &&
      (p.x - v.x) * d.dx + (p.y - v.y) * d.dy > 0 &&
      dist(p.x, p.y, v.x, v.y) < 260,
  );
  if (f < -10 || d.life < 0 || w.dead || w.gone || w.down > 0 || (w === P && (P.veh || P.dead || DLG.cut)) || kid) {
    if (kid) sfxAt('horn', v.x, v.y);
    v.d = { t: 'traffic', rush: kid ? 0 : 6 };
    if (kid) v.vx = v.vy = 0;
    v.drvMe = { ...driverOf(v).me, temper: 'hot' };
    return;
  }
  // another car got in between: stand on the brakes instead of ploughing into it
  const need = (d.sp * d.sp) / 1300 + 60,
    block = VEH.some((o) => {
      if (o === v || o.gone || apart(o, v)) return false;
      const ax = (o.x - v.x) * d.dx + (o.y - v.y) * d.dy,
        pe = Math.abs((o.x - v.x) * d.dy - (o.y - v.y) * d.dx),
        vo = o.vx * d.dx + o.vy * d.dy;
      return ax > 0 && ax < f + 60 && ax < need + VM[o.m].l / 2 - vo * 0.35 && pe < VM[v.m].w / 2 + VM[o.m].l / 2;
    });
  if (block) {
    v.d = { t: 'traffic' };
    v.lock = 0.5;
    sfxAt('horn', v.x, v.y);
    return;
  }
  if (!d.h && f < 420) {
    d.h = 1;
    sfxAt('horn', v.x, v.y);
  }
  const t = f / d.sp,
    base = Math.atan2(d.dy, d.dx);
  let aim = f < 330 ? clamp(angDiff(base, Math.atan2(oy, ox)), -0.4, 0.4) : 0;
  // for the player the speed adapts, so the car gets there when they do
  if (w === P) {
    const a = N[d.e.a],
      b = N[d.e.b],
      ux = (b.x - a.x) / d.e.len,
      uy = (b.y - a.y) / d.e.len,
      off = (x, y) => -(x - a.x) * uy + (y - a.y) * ux, // how far from the middle of the road
      wP = off(w.x, w.y),
      vP = -w.vx * uy + w.vy * ux,
      left = (d.lane - wP) / (vP || 1),
      edge = d.e.hw - VM[v.m].w / 2 - 4;
    if (left > 0.15) d.sp = clamp(f / left, 380, 820);
    // stay on the road: whoever reached the other pavement got away with it
    const to = clamp(off(w.x + w.vx * t, w.y + w.vy * t), -edge, edge),
      dir = d.dx * ux + d.dy * uy;
    aim = f < 420 ? clamp(Math.atan2((to - off(v.x, v.y)) * dir, Math.max(f, 40)), -0.4, 0.4) : 0;
  }
  v.a += clamp(angDiff(v.a, base + aim), -2.6 * dt, 2.6 * dt);
  v.vx = Math.cos(v.a) * d.sp;
  v.vy = Math.sin(v.a) * d.sp;
  v.thr = 1;
  v.st = 0;
  v.hb = 0;
}
/* the player's own 10%: decided once each time they start to run across a street */
const RISK = { t: 0, n: 0, hit: 0, in: 0 };
function crossRisk(dt) {
  RISK.t -= dt;
  const ps = Math.hypot(P.vx, P.vy);
  if (P.veh || P.wet || ps < 150 || M.a || P.inv > 0) return;
  const i = roadInfo(P.x, P.y);
  if (i && i.d < 0 && RISK.in) RISK.t = Math.max(RISK.t, 1.5); // still the same crossing
  if (RISK.t > 0) return;
  RISK.in = 0;
  for (const look of [90, 150, 210, 270]) {
    const x = P.x + (P.vx / ps) * look,
      y = P.y + (P.vy / ps) * look,
      e = roadAt(x, y, -8);
    if (!e || !e.drive || e.dk || (i && i.d < 0)) continue;
    const a = N[e.a],
      b = N[e.b],
      ux = (b.x - a.x) / e.len,
      uy = (b.y - a.y) / e.len;
    if (Math.abs((P.vx * ux + P.vy * uy) / ps) > 0.65) continue; // running along it, not across
    const k = (x - a.x) * ux + (y - a.y) * uy;
    // crossing at a crosswalk is safe
    if (
      [N[e.a], N[e.b]].some((n) => n.e.length > 2 && dist(n.x, n.y, x, y) < Math.max(...n.e.map((q) => E[q].hw)) + 48)
    )
      return;
    const q = riskPlan(e, k, 1, 560);
    if (!q) continue;
    RISK.t = 4;
    RISK.in = 1;
    RISK.n++;
    if (rnd() >= 0.1) return;
    RISK.hit++;
    sendSpeeder(P, q, 1);
    return;
  }
}
