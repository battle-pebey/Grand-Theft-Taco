'use strict';
/* ---------- shooting ---------- */
/* The player used to be a 2-metre-wide target. Now that bullets have to touch the body, enemies aim tighter to stay as dangerous. */
const ON_FOOT_SPREAD = 0.5;
const bodyTarget = (t) => ({ x: t.x, y: t.y, h: (t.gy || 0) + (t.m ? VM[t.m].top * 0.5 : 17) });
const playerTarget = () => (P.veh ? bodyTarget(P.veh) : { x: P.x, y: P.y, h: (P.gy || 0) + (P.jz || 0) + 17 });
/* climb rate that takes something from height h at (x,y) to target t at speed sp */
const climb = (x, y, h, t, sp) => ((t.h - h) / Math.max(30, dist(x, y, t.x, t.y))) * sp;
const gunH = (x, y) => groundH(clamp(x, 1, W - 1), clamp(y, 1, H - 1)) + 19;
/* What a shot leaves behind, for the graphics to draw: DEC = marks on walls, ground and cars, SHELL = brass in the
   air and on the floor, MUZ = muzzle flashes (who fired, so the flash sits on the real end of the gun). */
const DEC = [],
  SHELL = [],
  MUZ = [];
function addMark(k, x, y, h, nx, ny, nh, r, o = {}) {
  if (DEC.length > 240) DEC.shift();
  DEC.push(Object.assign({ k, x, y, h, nx, ny, nh, r, a: rnd(TAU), t: 0, l: 45 }, o));
}
function muzzle(who, x, y, h, a, w) {
  MUZ.push({
    who,
    x,
    y,
    h,
    a,
    t: 0,
    l: w.quiet ? 0.02 : 0.055,
    s: w.quiet ? 0.35 : w.n2 ? 1.6 : 1 + (w.rc || 1) * 0.12,
  });
  if (MUZ.length > 12) MUZ.shift();
  if (w.smoke)
    burst(x + Math.cos(a) * 18, y + Math.sin(a) * 18, 10, {
      abs: h,
      s: 40,
      up: 30,
      r: 8,
      c: '#d8d4cc',
      l: 1.4,
      gr: 14,
      a: 0.5,
    });
  if (w.noshell || w.mel || w.thr) return;
  const s = a + PI / 2 + rnd(-0.35, 0.35),
    v = rnd(34, 62);
  SHELL.push({
    x: x + Math.cos(a) * 7,
    y: y + Math.sin(a) * 7,
    h: h - 1,
    vx: Math.cos(s) * v,
    vy: Math.sin(s) * v,
    vh: rnd(40, 75),
    a: rnd(TAU),
    sp: rnd(-22, 22),
    t: w.pump || w.bolt ? -0.35 : 0, // pumped and bolt guns throw the case out when the action is worked
    big: w.cat === 'shotgun' ? 2 : w.cat === 'pistol' || w.cat === 'smg' ? 0 : 1,
  });
  if (SHELL.length > 70) SHELL.shift();
}
/* o.h = height of the muzzle, o.to = {x,y,h} the shot is meant for, o.who = who fires */
function fireBullet(x, y, a, w, own, o = {}) {
  const n = w.n2 || 1,
    sp = w.sp || 1100,
    h = o.h === undefined ? gunH(x, y) : o.h,
    up = o.to ? climb(x, y, h, o.to, sp) : 0;
  for (let i = 0; i < n; i++) {
    const r = (w.spr || 0.03) * (o.sprK || 1) * Math.sqrt(rnd()),
      t = rnd(TAU),
      b = a + Math.cos(t) * r;
    BUL.push({
      x: x + Math.cos(b) * 3,
      y: y + Math.sin(b) * 3,
      x0: x,
      y0: y,
      vx: Math.cos(b) * sp,
      vy: Math.sin(b) * sp,
      hh: h,
      vh: up + Math.sin(t) * r * sp,
      l: w.life || 0.62,
      dmg: o.dmg || w.dmg,
      pen: w.pen || 0,
      pel: n > 1,
      own,
    });
  }
  muzzle(o.who || null, x, y, h, a, w);
}
function lob(k, x, y, a, own, o = {}) {
  const t = k === 'rocket' ? 2.2 : 0.85;
  const sp =
    k === 'rocket'
      ? 620
      : o.sp ||
        clamp(dist(x, y, o.tx || x + Math.cos(a) * 300, o.ty || y + Math.sin(a) * 300) / t, 80, 620) *
          (o.fast ? 1.5 : 1);
  const h = o.h === undefined ? gunH(x, y) : o.h;
  BUL.push({
    k,
    x: x + Math.cos(a) * 16,
    y: y + Math.sin(a) * 16,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp,
    hh: h,
    vh: o.to ? climb(x, y, h, o.to, sp) : 0,
    l: t,
    l0: t,
    own,
    a,
    dmg: o.dmg || WPN[k].dmg || 80,
    by: o.by,
  });
}
function targetFor(x, y, a, cone, range, veh) {
  let b = null,
    bs = 1e9;
  for (const p of PED)
    if (p.kind === 'foe' && !p.dead && !p.leave) {
      const d = dist(x, y, p.x, p.y);
      if (d > range) continue;
      const q = Math.abs(angDiff(a, Math.atan2(p.y - y, p.x - x)));
      if (q < cone && d * (1 + q * 3) < bs && losClear(x, y, p.x, p.y)) {
        bs = d * (1 + q * 3);
        b = p;
      }
    }
  if (veh)
    for (const v of VEH)
      if (v !== P.veh && !v.dead && (v.cop || v.tgt || v.foe)) {
        const d = dist(x, y, v.x, v.y);
        if (d > range) continue;
        const q = Math.abs(angDiff(a, Math.atan2(v.y - y, v.x - x)));
        if (q < cone && d * (1 + q * 3) < bs) {
          bs = d * (1 + q * 3);
          b = v;
        }
      }
  return b;
}
/* how wide the player's shots scatter right now, as a multiple of the gun's own spread */
const aimSpread = () =>
  (CAM.ads && MOUSE.rdown ? 0.6 : 1.35) *
  (P.crouch ? 0.7 : 1) *
  (P.moving ? (P.sprint ? 2 : 1.35) : 1) *
  ((P.jz || 0) > 1 ? 2.2 : 1) *
  (P.armT > 0 ? 1.7 : 1) *
  (1 + P.blm * 1.5) *
  (P.special && P.who === 'brad' ? 0.2 : 1);
const bestGun = () =>
  ['carbine', 'ar', 'smg', 'shotgun', 'pistol', ...WORD].find(
    (k) => WPN[k].dmg && !WPN[k].mel && SAVE.own[k] && hasAmmo(k),
  );
/* guns small enough to fire out of a car window */
const carGun = (k) => WPN[k].cat === 'pistol' || WPN[k].cat === 'smg';
function playerFire(dt) {
  P.cd -= dt;
  const v = P.veh,
    m = v && VM[v.m],
    down = MOUSE.down || TOUCH.fire;
  let a = P.aim;
  const auto = SET.aim || TOUCH.on;
  P.lock = null;
  if (auto && !WPN[P.wp].zoom) {
    const t = targetFor(P.x, P.y, a, TOUCH.on && !MOUSE.used ? PI : 0.3, 560, true);
    P.lock = t;
    // with the crosshair already on somebody the shot goes exactly where it points, so you can pick head, arm or leg
    if (t && !AIM.o) {
      const la = dist(P.x, P.y, t.x, t.y) / (WPN[P.wp].sp || 1150);
      a = Math.atan2(t.y + (t.vy || 0) * la - P.y, t.x + (t.vx || 0) * la - P.x);
    }
  }
  P.fa = a;
  if (P.muz > 0) P.muz -= dt;
  P.blm = Math.max(0, P.blm - dt * (1.2 + P.blm * 3));
  P.rec = Math.max(0, P.rec - dt * (2 + P.rec * 9));
  if (P.rl > 0) {
    P.rl -= dt;
    if (P.rlw !== P.wp && !v) P.rl = 0;
    else if (P.rl <= 0) {
      P.mags[P.rlw] = SET.ammo ? WPN[P.rlw].mag : Math.min(WPN[P.rlw].mag, SAVE.ammo[P.rlw]);
      hudDirty = true;
    }
  }
  throwUpd(dt);
  const spin = WPN[P.wp].spin && !v;
  P.spin = spin && down && P.rl <= 0 ? Math.min(1, (P.spin || 0) + dt * 1.8) : Math.max(0, (P.spin || 0) - dt);
  if (!down) {
    P.held = false;
    return;
  }
  if (P.cd > 0 || P.down > 0 || P.stag > 0 || (!v && P.wet)) return;
  const to = P.lock && !AIM.o ? bodyTarget(P.lock) : { x: AIM.x, y: AIM.y, h: AIM.h };
  if (m && (m.mg || m.cannon) && !v.nogun) {
    if (m.cannon) {
      P.cd = 1.3;
      lob('rocket', v.x, v.y, a, 'p', { dmg: 140, h: (v.gy || 0) + m.top * 0.8, to });
      SFX.boom();
      shake(6);
    } else {
      P.cd = 0.085;
      fireBullet(v.x, v.y, a, { dmg: 15, sp: 1800, spr: 0.035, life: 0.45 }, 'p', {
        h: (v.gy || 0) + (m.fly ? 4 : m.top * 0.7),
        to,
        who: v,
      });
      SFX.smg();
    }
    P.fired = 0.3;
    P.muz = 0.07;
    if (!m.fly || rnd() < 0.05) crime(0.6);
    return;
  }
  let w = P.wp,
    W2 = WPN[w];
  if (v && !(carGun(w) && hasAmmo(w))) {
    w = curList().find((k) => carGun(k) && hasAmmo(k));
    if (!w) return;
    W2 = WPN[w];
  }
  if (!hasAmmo(w)) {
    SFX.dry();
    hudDirty = true;
    if (M.st && M.st.give === w) {
      SAVE.ammo[w] = 6;
      P.cd = 1.2;
      toast('Beto tosses you more ammo.');
      return;
    }
    const n = bestGun();
    P.wp = n || 'fists';
    onWeaponChange();
    P.cd = 0.25;
    toast(n ? 'Empty. Switched to ' + WPN[n].n + '.' : 'Out of ammo. A gun store can help.');
    return;
  }
  if (P.rl > 0) return;
  if (W2.mag && magOf(w) <= 0) {
    if (!P.held) SFX.dry();
    reloadWeapon(w);
    return;
  }
  if (spin && P.spin < 1) {
    P.fired = 0.3;
    return;
  }
  if (P.held && W2.thr && !W2.shot && !TOUCH.fire) return;
  P.held = true;
  P.cd = (W2.cd || 0.3) * (P.special && P.who === 'brad' ? 0.6 : 1);
  P.fired = 0.35;
  P.a = a;
  if (W2.mel) return playerSwing(w, a);
  useAmmo(w);
  const h = v
    ? (v.gy || 0) + (m.fly ? 4 : Math.min(m.top * 0.7, 18))
    : (P.gy || 0) + (P.jz || 0) + (P.crouch ? 13.5 : 20);
  if (W2.thr && !W2.shot) {
    // the arm swings first, the thing leaves the hand a moment later
    const mw = mouseWorld();
    P.thr = { k: W2.thr, t: 0.42, a, tx: mw.x, ty: mw.y, to, done: false };
    return;
  }
  const kick = W2.rc * (P.crouch ? 0.7 : 1) * (v ? 0.4 : 1);
  P.rec = Math.min(1.6, P.rec + 0.3 + kick * 0.25);
  P.blm = Math.min(1.5, P.blm + 0.1 + W2.rc * 0.09);
  CAM.pitch = clamp(CAM.pitch - kick * 0.0075, -0.75, 1.25);
  CAM.yaw += rnd(-1, 1) * kick * 0.0035;
  P.muz = 0.07;
  if (W2.thr) {
    const mw = mouseWorld();
    lob(W2.thr, P.x, P.y, a, 'p', { tx: mw.x, ty: mw.y, h, to, fast: 1, dmg: W2.dmg });
    muzzle(P, P.x, P.y, h, a, W2);
    SFX[w]();
    shake(4);
    crime(8);
    return;
  }
  fireBullet(P.x, P.y, a, W2, 'p', { sprK: aimSpread(), h, to, who: P });
  SFX[w]();
  if (W2.pump || W2.bolt) setTimeout(() => G.state === 'play' && SFX.rack(), W2.bolt ? 420 : 260);
  shake(0.5 + W2.rc * (v ? 0.5 : 1));
  if (W2.quiet) return panic(P.x, P.y, 90);
  crime(1);
  panic(P.x, P.y, 420);
}
function throwUpd(dt) {
  const q = P.thr;
  if (!q) return;
  q.t -= dt;
  if (!q.done && q.t <= 0.2) {
    q.done = true;
    const v = P.veh,
      h = v ? (v.gy || 0) + VM[v.m].top * 0.7 : (P.gy || 0) + (P.jz || 0) + 24;
    SFX.whoosh();
    lob(q.k, P.x, P.y, q.a, 'p', { tx: q.tx, ty: q.ty, h, to: q.to });
  }
  if (q.t <= 0) P.thr = null;
}
/* quick throw without switching weapons */
function throwGrenade() {
  const w = ['grenade', 'elote', 'molotov'].find((k) => SAVE.own[k] && hasAmmo(k));
  if (!w || P.thr || P.down > 0 || P.dead || P.wet || P.rl > 0 || G.state !== 'play') {
    if (!w) SFX.dry();
    return;
  }
  useAmmo(w);
  const mw = mouseWorld();
  P.a = P.fa || P.a;
  P.fired = 0.35;
  P.thr = { k: WPN[w].thr, t: 0.42, a: P.fa || P.a, tx: mw.x, ty: mw.y, to: { x: AIM.x, y: AIM.y, h: AIM.h } };
}

/* ---------- where a bullet lands on a body ----------
   Heights are fractions of the person: legs up to the hips, torso to the collar, then neck and head. Arms hang
   beside the torso. Returns null for a miss. */
const PERSON = { head: 2.3, body: 3.5, leg: 3.4 };
function bodyHit(p, ox, oy, oh, x, y, h, fat = 0) {
  const k = p.boss ? 1.22 : 1,
    g = (p.gy || 0) + (p.jz || 0),
    ex = x - ox,
    ey = y - oy,
    L2 = ex * ex + ey * ey,
    u = L2 ? clamp(((p.x - ox) * ex + (p.y - oy) * ey) / L2, 0, 1) : 0,
    d = Math.hypot(ox + ex * u - p.x, oy + ey * u - p.y) - fat,
    z = oh + (h - oh) * u - g,
    H2 = pedH(p) * (p.crouch ? 0.68 : 1);
  if (p.down > 0) return z > -1 && z < 7 + fat && d < 9 ? 'torso' : null; // lying on the ground
  if (z < -fat || z > H2 + fat) return null;
  const q = z / H2;
  if (q > 0.85) return d < PERSON.head * k ? 'head' : null;
  if (q > 0.47) return d < PERSON.body * k ? 'torso' : d < BODY_R * k ? 'arm' : null;
  return d < PERSON.leg * k ? 'leg' : null;
}
/* which wall of a building the bullet went into: [x, y, normal x, normal y] */
function wallHit(b, ox, oy, x, y) {
  const ex = x - ox || 1e-6,
    ey = y - oy || 1e-6,
    tx = ((ex > 0 ? b.x : b.x + b.w) - ox) / ex,
    ty = ((ey > 0 ? b.y : b.y + b.d) - oy) / ey,
    onX = (tx >= 0 && tx <= 1 && (tx > ty || ty > 1)) || ty < 0,
    t = clamp(onX ? tx : ty, 0, 1);
  return [ox + ex * t, oy + ey * t, onX ? -Math.sign(ex) : 0, onX ? 0 : -Math.sign(ey)];
}
/* dust, sparks, a hole and a sound where a bullet stops */
function bulletMark(k, x, y, h, nx, ny, nh, v) {
  if (dist(x, y, CAM.x, CAM.y) > 1100) return;
  const fly = (n, o) => {
    for (let i = 0; i < n * Math.max(0.4, Q().part); i++) {
      const s = rnd(20, o.s);
      part(x, y, {
        ...o,
        abs: h,
        vx: nx * s + rnd(-0.6, 0.6) * s,
        vy: ny * s + rnd(-0.6, 0.6) * s,
        vz: nh * s + rnd(0, o.up || 40),
        l: o.l * rnd(0.5, 1.2),
      });
    }
  };
  if (k === 'metal') {
    fly(7, { s: 150, c: '#ffd27a', r: 1.1, l: 0.28, glow: 1, g: 300 });
    addMark('metal', x, y, h, nx, ny, nh, 0.55, v ? { v } : {});
    sfxAt('clang', x, y);
  } else if (k === 'glass') {
    fly(9, { s: 90, c: '#dff3ff', r: 1, l: 0.7, g: 300 });
    sfxAt('glass', x, y);
  } else if (k === 'water') {
    fly(6, { s: 30, up: 120, c: '#eafcff', r: 2.4, l: 0.6, g: 260 });
  } else {
    const dirt = k === 'dirt';
    fly(4, { s: 34, c: dirt ? '#8a6f4e' : '#c9c1b4', r: 4, l: 0.6, gr: 12, a: 0.55 });
    fly(4, { s: 110, c: dirt ? '#6d5638' : '#a39c90', r: 1, l: 0.5, g: 320 });
    if (!dirt) fly(2, { s: 130, c: '#ffe0a0', r: 0.8, l: 0.16, glow: 1, g: 200 });
    addMark(dirt ? 'dirt' : 'hole', x, y, h, nx, ny, nh, dirt ? 1.1 : 0.8);
    if (rnd() < 0.3) sfxAt('ricochet', x, y);
  }
}
/* ---------- blood ----------
   Never for children, and the skeleton costume only loses dust. */
/* hit = { x, y, h, kind: 'shot' | 'cut' | 'bruise' }: a point on the line of the blow, for the wound it leaves */
function gore(p, zone, ang, power, x = p.x, y = p.y, h, hit = {}) {
  if (p.kid || p.keepSafe) return;
  if (h === undefined) h = (p.gy || 0) + (zone === 'head' ? 24 : zone === 'leg' ? 7 : 17);
  const near = dist(x, y, CAM.x, CAM.y) < 900,
    bone = p.look === 'skeleton',
    c = bone ? ['#e8e0cc', '#cfc6ae'] : ['#6d0606', '#8a0a0a', '#520404'],
    big = zone === 'head' ? 1.7 : 1,
    n = Math.round(clamp(5 + power * 0.22, 5, 22) * big * Math.max(0.4, Q().part)),
    fx = Math.cos(ang),
    fy = Math.sin(ang);
  const base = (p.gy || 0) + (p.jz || 0),
    w = {
      zone,
      ang,
      kind: hit.kind || 'shot',
      big: power > 55,
      dx: (hit.x === undefined ? x : hit.x) - p.x,
      dy: (hit.y === undefined ? y : hit.y) - p.y,
      h: (hit.h === undefined ? h : hit.h) - base,
    };
  (p.wnd = p.wnd || []).push(w); // gfx/wounds.js marks the body here
  // a strong bullet comes out of the other side
  if (w.kind === 'shot' && power >= 28 && zone !== 'head') p.wnd.push({ ...w, ang: ang + PI, big: true });
  if (!near || (w.kind === 'bruise' && zone !== 'head')) return;
  for (let i = 0; i < n; i++) {
    const s = rnd(15, 60 + power * 1.6),
      w = rnd(-0.5, 0.5);
    part(x, y, {
      abs: h,
      c: pick(c),
      r: rnd(0.8, 2.3) * big,
      l: rnd(0.35, 0.8),
      g: 330,
      vx: (fx - fy * w) * s,
      vy: (fy + fx * w) * s,
      vz: rnd(-10, 70),
    });
  }
  // a mist that hangs for a moment, and a little spray back towards the gun
  for (let i = 0; i < 3 * big; i++)
    part(x + fx * rnd(5), y + fy * rnd(5), {
      abs: h,
      c: c[0],
      r: rnd(3, 6) * big,
      l: 0.35,
      gr: 16,
      a: 0.45,
      vx: fx * 30,
      vy: fy * 30,
    });
  if (bone) return;
  // drops on the ground behind the body
  for (let i = 0; i < 2 + big * 2; i++) {
    const d = rnd(4, 14 + power * 0.5),
      w = rnd(-0.5, 0.5),
      X = x + (fx - fy * w) * d,
      Y = y + (fy + fx * w) * d;
    if (!solidAt(X, Y) && !rawWater(X, Y)) addMark('drop', X, Y, floorH(X, Y), 0, 0, 1, rnd(0.8, 2.6) * big, { l: 60 });
  }
  // and on the wall, if one is close behind
  let ox = x,
    oy = y;
  for (let d = 4; d < 46; d += 4) {
    const X = x + fx * d,
      Y = y + fy * d,
      b = solidAt(X, Y);
    if (b) {
      const q = wallHit(b, ox, oy, X, Y);
      if (h < (b.gy || 0) + (b.H || 60))
        addMark('splat', q[0], q[1], h + rnd(-2, 2), q[2], q[3], 0, rnd(4, 7) * big * (1 - d / 90), { l: 90 });
      break;
    }
    ox = X;
    oy = Y;
  }
}
/* which way somebody goes down: 'back', 'front', 'side' or 'knees' */
function fallFor(p, ang, zone, power) {
  const d = Math.abs(angDiff(p.a, ang));
  if (zone === 'head' && power < 90) return 'knees';
  if (zone === 'leg') return 'front';
  return d < 0.9 ? 'front' : d > 2.2 ? (rnd() < 0.3 ? 'knees' : 'back') : 'side';
}
const canHit = (p) => !p.dead && !p.hid && !p.kid && p.kind !== 'ally' && !p.keepSafe;
/* hit marker by the crosshair */
const hitMark = (kill, head) => (G.hm = { t: kill ? 0.4 : 0.2, kill, head });
function bulUpd(dt) {
  for (let i = BUL.length - 1; i >= 0; i--) {
    const b = BUL[i];
    b.l -= dt;
    let kill = b.l <= 0;
    const rocket = b.k === 'rocket',
      thrown = b.k && !rocket;
    if (b.hh === undefined) {
      b.hh = gunH(b.x, b.y);
      b.vh = b.own === 'p' ? 0 : climb(b.x, b.y, b.hh, playerTarget(), Math.hypot(b.vx, b.vy));
    }
    if (rocket) {
      const t = b.own === 'p' ? targetFor(b.x, b.y, Math.atan2(b.vy, b.vx), 1.6, 700, true) : P;
      if (t) {
        const s = Math.hypot(b.vx, b.vy),
          c = Math.atan2(b.vy, b.vx),
          tr = 3.4 * dt,
          n = c + clamp(angDiff(c, Math.atan2(t.y - b.y, t.x - b.x)), -tr, tr);
        b.vx = Math.cos(n) * s;
        b.vy = Math.sin(n) * s;
        b.vh = clamp(climb(b.x, b.y, b.hh, t === P ? playerTarget() : bodyTarget(t), s), -s, s);
      }
      if (rnd() < 0.8) part(b.x, b.y, { abs: b.hh, c: pick(['#ffb800', '#aaa', '#fff']), r: 6, l: 0.4, gr: 8, a: 0.7 });
    }
    // small steps, and every test looks at the whole step, so nothing slips through
    const st = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 8)),
      fat = rocket ? 5 : 0;
    for (let k = 0; k < st && !kill; k++) {
      const ox = b.x,
        oy = b.y,
        oh = b.hh;
      b.x += (b.vx * dt) / st;
      b.y += (b.vy * dt) / st;
      if (thrown) {
        if (solidAt(b.x, b.y, 2)) {
          b.x = ox;
          b.y = oy;
          b.vx = b.vy = 0;
        }
        continue;
      }
      b.hh += (b.vh * dt) / st;
      const w = solidAt(b.x, b.y),
        gr = Math.max(WATER_Y, groundH(clamp(b.x, 1, W - 1), clamp(b.y, 1, H - 1)));
      // the wall or ground it runs into; people and cars in front of that are checked first
      let stop = null;
      if (b.hh < gr) {
        const u = clamp((oh - gr) / Math.max(0.01, oh - b.hh), 0, 1);
        b.x = lerp(ox, b.x, u);
        b.y = lerp(oy, b.y, u);
        b.hh = gr;
        stop = [gr <= WATER_Y ? 'water' : roadAt(b.x, b.y) ? 'stone' : 'dirt', 0, 0, 1];
      } else if (w && b.hh < (w.gy || 0) + (w.H || 60)) {
        const q = wallHit(w, ox, oy, b.x, b.y);
        b.x = q[0];
        b.y = q[1];
        stop = ['stone', q[2], q[3], 0];
      }
      const ang = Math.atan2(b.vy, b.vx),
        mine = b.own === 'p';
      if (mine) {
        for (const p of PED) {
          if (Math.abs(p.x - b.x) > 20 || Math.abs(p.y - b.y) > 20 || !canHit(p) || (b.hit && b.hit.includes(p)))
            continue;
          const z = bodyHit(p, ox, oy, oh, b.x, b.y, b.hh, fat);
          if (!z) continue;
          if (!rocket) {
            bulletPed(p, b.dmg, ang, z, b);
            if (b.pen-- > 0) {
              (b.hit = b.hit || []).push(p);
              b.dmg *= 0.7;
              continue;
            }
          }
          kill = true;
          break;
        }
      } else {
        const z = !P.veh && !P.dead && bodyHit(P, ox, oy, oh, b.x, b.y, b.hh, fat);
        if (z) {
          if (!rocket) hurtP(b.dmg, b.x0, b.y0, z, { x: b.x, y: b.y, h: b.hh, kind: 'shot' });
          kill = true;
          break;
        }
        for (const p of PED)
          if (p.kind === 'ally' && !p.dead && !p.hid && bodyHit(p, ox, oy, oh, b.x, b.y, b.hh, fat)) {
            kill = true;
            break;
          }
      }
      if (!kill)
        for (const v of VEH) {
          if (v.dead || (mine ? v === P.veh : v.cop || v.foe) || !vehHitAt(v, b.x, b.y, b.hh, 1 + fat)) continue;
          kill = true;
          if (rocket) break;
          const zone = bulletDriver(v, ox, oy, oh, b);
          if (zone) {
            if (mine) hurtDriver(v, b.dmg, ang, 'p', zone);
            else if (v === P.veh) hurtP(b.dmg * 0.5, b.x0, b.y0, zone);
            if (!VM[v.m].open && !VM[v.m].bike) bulletMark('glass', b.x, b.y, b.hh, -Math.cos(ang), -Math.sin(ang), 0);
          } else {
            hurtVeh(v, b.dmg * 0.8, b.own);
            bulletMark('metal', ...vehFace(v, ox, oy, b.x, b.y, b.hh), v);
          }
          if (mine) hitMark(v.dead, false);
          break;
        }
      if (!kill && b.own === 'p')
        for (const t of M.props)
          if (!t.dead && t.brk && b.hh < (t.gy || 0) + 42 && dSeg(t.x, t.y, ox, oy, b.x, b.y) < 13) {
            kill = true;
            if (!rocket) propHit(t, b.dmg);
            break;
          }
      if (!kill && stop) {
        kill = true;
        if (!b.k) bulletMark(stop[0], b.x, b.y, b.hh, stop[1], stop[2], stop[3]);
      }
    }
    if (kill) {
      if (rocket) explode(b.x, b.y, 130, b.dmg || 120, b.own, {});
      else if (b.k === 'grenade') explode(b.x, b.y, 125, 150, b.own, {});
      else if (b.k === 'elote') eloteBoom(b.x, b.y, b.own);
      else if (b.k === 'molotov') fireAt(b.x, b.y, b.own);
      BUL.splice(i, 1);
    }
  }
}
function eloteBoom(x, y, own) {
  sfxAt('boom', x, y);
  SFX.splash();
  shake(8);
  RING.push({ x, y, t: 0, r: 140, c: '#fff3b0' });
  burst(x, y, 40, { s: 260, up: 220, r: 6, c: ['#ffd93d', '#fff8e7', '#ffef9f', '#e4572e'], l: 1, g: 300 });
  for (const p of PED) {
    const d = dist(x, y, p.x, p.y);
    if (d < 150 && !p.dead && !p.kid && p.kind !== 'ally') {
      hurt(p, 34, own, Math.atan2(p.y - y, p.x - x), 0.8);
      p.blind = 6;
    }
  }
  for (const v of VEH)
    if (v !== P.veh && dist(x, y, v.x, v.y) < 150) {
      hurtVeh(v, 30, own);
      v.blind = 4;
    }
  for (const t of M.props) if (t.brk && !t.dead && dist(x, y, t.x, t.y) < 130) propHit(t, 60);
  if (own === 'p') crime(8);
}
function fireAt(x, y, own) {
  SFX.glass();
  sfxAt('fire', x, y);
  FIRES.push({ x, y, t: 5.5, own, r: 74 });
  burst(x, y, 14, { s: 140, up: 90, r: 7, c: ['#00c2ff', '#5bc0be', '#ffb800'], l: 0.6, glow: 1 });
  if (own === 'p') crime(8);
}
function propHit(t, d) {
  t.hp -= d;
  t.shot = 0.1;
  burst(t.x, t.y - 14, 3, { s: 90, up: 70, r: 3, c: ['#ffd166', '#fff'], l: 0.3 });
  if (t.hp <= 0 && !t.dead) {
    t.dead = true;
    explode(t.x, t.y, 110, 60, 'p', { safe: 1, conf: t.conf });
    M.onProp(t);
  }
}
