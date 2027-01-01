'use strict';
/* =====================================================================
   GETTING INTO CARS: breaking in, hotwiring, alarms, throwing drivers 500 miles, and owners who want their car back
   enterVeh(v) starts whatever this car needs. While it runs, P.ent holds it; cancelEnter() stops it.
   ===================================================================== */
const YEET = []; // drivers on their way out of the state

/* a spot beside the car. side -1 = the driver's (left) door, 1 = the passenger's */
function besideCar(v, side, out = 9, along = 0.04) {
  const m = VM[v.m],
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    a = along * m.l,
    b = side * (m.w / 2 + out);
  return [v.x + c * a - s * b, v.y + s * a + c * b];
}
const sideOf = (v, x, y) => (-(x - v.x) * Math.sin(v.a) + (y - v.y) * Math.cos(v.a) < 0 ? -1 : 1);
const openDoor = (v, n, k = 1) => {
  v.op = v.op || {};
  v.swing = v.swing || {};
  v.swing[n] = k;
  if (v.op[n] === undefined) v.op[n] = 0;
};
const isMine = (v) => v.own || v.mission || v.taken || v.mine;

function enterVeh(v, now) {
  if (v.dead) return;
  if (P.ent) return cancelEnter();
  const manned = v.d && v.d.t !== 'air' && v.d.t !== 'sea' && !v.drvDead;
  if (now || (!manned && (isMine(v) || !hasDoors(v.m)) && VM[v.m].bike) || VM[v.m].boat || VM[v.m].fly || v.cop) {
    if (manned && !now) throwDriver(v);
    return takeVeh(v);
  }
  const side = sideOf(v, P.x, P.y),
    locked = !manned && !isMine(v) && hasDoors(v.m) && !v.left;
  let sd = side;
  const [sx, sy] = besideCar(v, side);
  if (solidAt(sx, sy, 5) || VEH.some((o) => o !== v && vehPush(o, sx, sy, 4))) sd = -side;
  P.ent = { v, t: 0, side: sd, k: manned ? 'jack' : locked ? 'smash' : 'open', x: P.x, y: P.y };
  if (manned) {
    v.hold = 1; // the driver has stopped for you
    v.vx *= 0.3;
    v.vy *= 0.3;
  }
}
function cancelEnter() {
  const e = P.ent;
  if (!e) return;
  P.ent = null;
  e.v.hold = 0;
}
/* runs instead of walking while the player is getting in (called from playerUpd) */
function enterUpd(dt) {
  const e = P.ent,
    v = e.v,
    [x, y] = besideCar(v, e.side),
    door = 'door_f' + (e.side < 0 ? 'l' : 'r'),
    at = (t) => e.t >= t && e.t - dt < t;
  if (v.dead || v.gone || P.dead || P.down > 0 || dist(P.x, P.y, v.x, v.y) > VM[v.m].R + 90) return cancelEnter();
  if (Math.hypot(v.vx, v.vy) > 20) {
    v.vx *= Math.exp(-dt * 6);
    v.vy *= Math.exp(-dt * 6);
  }
  // walk to the door first
  const d = dist(P.x, P.y, x, y);
  if (d > 4 && !e.there) {
    const a = Math.atan2(y - P.y, x - P.x),
      st = Math.min(d, 150 * dt);
    P.x += Math.cos(a) * st;
    P.y += Math.sin(a) * st;
    P.a = a;
    P.vx = Math.cos(a) * 130;
    P.vy = Math.sin(a) * 130;
    P.moving = true;
    P.wk += (dt * 130) / 17;
    P.gy = floorH(P.x, P.y, v.gy);
    e.walk = (e.walk || 0) + dt;
    if (e.walk > 1.3) e.there = 1;
    return;
  }
  e.there = 1;
  P.x = x;
  P.y = y;
  P.vx = P.vy = 0;
  P.moving = false;
  P.gy = floorH(P.x, P.y, v.gy);
  P.a = P.fa = v.a + (e.side < 0 ? PI / 2 : -PI / 2);
  e.t += dt;
  if (e.k === 'open') {
    if (at(0.05)) {
      openDoor(v, door);
      sfxAt('doorOpen', x, y);
    }
    if (e.t > 0.5) takeVeh(v);
  } else if (e.k === 'smash') {
    if (at(0.06)) {
      P.mel = 0.22;
      SFX.whoosh();
    }
    if (at(0.2)) {
      breakGlass(v, 'f' + (e.side < 0 ? 'l' : 'r'));
      alarmOn(v);
      crime(5);
      v.keyless = 1;
      if (rnd() < 0.22) callOwner(v);
    }
    if (at(0.6)) {
      openDoor(v, door);
      sfxAt('doorOpen', x, y);
    }
    if (e.t > 1.05) {
      v.hotw = rnd(1.9, 2.9);
      SAVE.stats.stolen++;
      Radio.crime('steal', VM[v.m].n);
      takeVeh(v);
    }
  } else if (e.k === 'jack') {
    if (at(0.06)) {
      openDoor(v, door);
      if (VM[v.m].bike) SFX.whoosh();
      else sfxAt('doorOpen', x, y);
    }
    if (at(0.3)) {
      P.mel = 0.22;
      throwDriver(v, e.side);
    }
    if (e.t > 0.85) {
      v.hold = 0;
      takeVeh(v);
    }
  }
}
/* sit down in it */
function takeVeh(v) {
  P.ent = null;
  if (v.dead || v.gone) return;
  if (v.cop) {
    crime(12);
    v.cop = false;
    v.siren = false;
  }
  if (!v.own && v.parked && !v.taken && !v.keyless && hasDoors(v.m) === false) SAVE.stats.stolen++;
  v.taken = 1;
  v.hold = 0;
  v.stall = 0;
  v.d = null;
  v.left = null;
  v.drvDead = 0;
  v.crew = 0;
  v.parked = 0;
  v.block = 0;
  P.veh = v;
  v.tmp = 0;
  for (const n in v.op || {}) if (n.startsWith('door')) openDoor(v, n, 0);
  sfxAt('doorShut', v.x, v.y);
  if (!(v.hotw > 0) && !VM[v.m].ev) sfxAt('starter', v.x, v.y, v);
  if (VM[v.m].k === 'tacotruck') SFX.jingle();
  const m = VM[v.m];
  toast(
    m.n +
      (m.nitro || modOf(v, 'nitro')
        ? '  ·  nitro ready'
        : m.hop || modOf(v, 'hydro')
          ? '  ·  hydraulics ready'
          : m.mg
            ? '  ·  click to fire guns'
            : ''),
  );
  if (SET.station) ticker(STN[SET.station].n, STN[SET.station].tag);
  hudDirty = true;
}
/* called by exitVeh */
function leaveCar(v, force) {
  P.ent = null;
  if (!hasDoors(v.m)) return;
  openDoor(v, 'door_fl', 1);
  if (!force) sfxAt('doorOpen', v.x, v.y);
  v.shutT = 0.7;
  v.alarm = Math.min(v.alarm || 0, 3);
}

/* ---------- drivers ---------- */
const FLEWN = [
  'The driver has been relocated. 500 miles, give or take.',
  'Air traffic control reports one (1) driver.',
  'Somewhere in Guatemala, a man lands in a fountain.',
  'The driver is now somebody else’s problem, in another time zone.',
  'New record: 500 miles. The seat belt stayed.',
  'He will be back. By bus. In three days.',
];
function throwDriver(v, side = -1) {
  const look = driverFace(v),
    [x, y] = besideCar(v, side, 16),
    traffic = v.d && v.d.t === 'traffic';
  SAVE.stats.stolen++;
  Radio.crime('steal', VM[v.m].n);
  if (traffic) crime(9);
  v.d = null;
  // now and then you pick somebody who does not fly. They get up, and they want their car back.
  if (traffic && rnd() < 0.24) {
    const p = typeof driverOut === 'function' ? driverOut(v, { side }) : mkPed(look, x, y, {});
    if (p && !p.kid) {
      wantBack(p, v);
      p.down = 1.1;
      p.kx = Math.sin(v.a) * -side * 150;
      p.ky = Math.cos(v.a) * side * 150;
      return;
    }
  }
  const a = Math.atan2(y - v.y, x - v.x) + rnd(-0.25, 0.25);
  YEET.push({ look, x, y, h: (v.gy || 0) + 20, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, vh: 520, a, t: 0 });
  sfxAt('yeet', x, y);
  burst(x, y, 12, { s: 130, up: 70, r: 6, c: ['#e9e4d8', '#cfc6b4'], l: 0.6, gr: 12, a: 0.6 });
  txtPop(x, y, pick(['My car!', 'I just waxed iiiit!', 'Tell my wife!', 'Not agaaain!', 'I have insuraaance!']), '#ffe14d');
  toast(pick(FLEWN));
}
/* p wants car v back: runs after it, pulls the player out, drives off */
const ANGRY = []; // {p, v, t, pull}
function wantBack(p, v) {
  p.still = 1; // npc.js leaves people alone when they stand still; this file moves them
  p.keep = 1;
  p.owner = 1;
  p.hp = Math.max(p.hp, 60);
  ANGRY.push({ p, v, t: 0, pull: 0, say: 0 });
}
function callOwner(v) {
  for (let i = 0; i < 12; i++) {
    const a = rnd(TAU),
      d = rnd(130, 230),
      x = v.x + Math.cos(a) * d,
      y = v.y + Math.sin(a) * d;
    if (solidAt(x, y, 10) || isWater(x, y) || !losClear(x, y, v.x, v.y)) continue;
    const p = mkPed('civ' + rint(0, 13), x, y, {});
    wantBack(p, v);
    return;
  }
}
function angryUpd(dt) {
  for (let i = ANGRY.length - 1; i >= 0; i--) {
    const q = ANGRY[i],
      { p, v } = q,
      done = () => {
        ANGRY.splice(i, 1);
        p.still = p.keep = p.owner = 0;
        if (!p.dead) {
          p.st = 'flee';
          p.ft = 5;
          p.fa = rnd(TAU);
        }
      };
    q.t += dt;
    if (p.dead || p.gone || v.dead || v.gone || q.t > 40 || dist(p.x, p.y, v.x, v.y) > 900 || (v.d && v !== P.veh)) {
      done();
      continue;
    }
    if (p.down > 0) {
      q.pull = 0;
      continue;
    }
    const in_ = P.veh === v,
      side = sideOf(v, p.x, p.y),
      [x, y] = besideCar(v, in_ ? -1 : side, 8),
      d = dist(p.x, p.y, x, y),
      sp = Math.hypot(v.vx, v.vy);
    q.say -= dt;
    if (q.say < 0 && d < 400) {
      q.say = rnd(2.5, 4.5);
      txtPop(p.x, p.y, pick(['Hey! That is MY car!', 'Get out of my car!', 'Ratero! Come back!', 'I still have payments on that!', 'My kid’s car seat is in there!']), '#ff8a5a');
      sfxAt('shout', p.x, p.y);
    }
    if (d > 10) {
      q.pull = 0;
      // run round the car rather than through it
      let a = Math.atan2(y - p.y, x - p.x);
      if (vehPush(v, p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 14, 7)) {
        const e = Math.atan2(p.y - v.y, p.x - v.x) + PI / 2,
          back = Math.cos(e) * Math.cos(a) + Math.sin(e) * Math.sin(a) < 0;
        a = e + (back ? PI : 0);
      }
      const r = 178 * dt;
      p.x += Math.cos(a) * r;
      p.y += Math.sin(a) * r;
      p.a = a;
      p.st = 'flee'; // running animation
      p.moving = 1;
      p.wk += r / 17;
      collide(p, 6);
      continue;
    }
    p.a = v.a + PI / 2;
    p.moving = 0;
    if (in_ && !v.mission) {
      if (sp > 70) {
        q.pull = 0;
        continue;
      }
      if (q.pull === 0) {
        openDoor(v, 'door_fl', 1);
        sfxAt('doorOpen', v.x, v.y);
        toast('The owner is dragging you out. Drive!');
      }
      q.pull += dt;
      p.mel = 0.12;
      if (q.pull > 1.25) {
        exitVeh(true);
        const [px, py] = besideCar(v, -1, 22);
        P.x = px;
        P.y = py;
        P.down = 1.1;
        P.kx = Math.sin(v.a) * 120;
        P.ky = -Math.cos(v.a) * 120;
        SFX.punch();
        hurtP(6);
        q.won = 1;
        q.pull = 0.3;
      }
      continue;
    }
    if (!in_ && !v.d) {
      q.pull += dt;
      openDoor(v, 'door_f' + (side < 0 ? 'l' : 'r'), 1);
      if (q.pull > 0.8 && !(P.ent && P.ent.v === v)) {
        // back behind the wheel, and gone
        v.rider = p.look;
        v.d = { t: 'traffic', rush: 9 };
        v.taken = 0;
        v.hotw = 0;
        v.alarm = 0;
        for (const n in v.op || {}) openDoor(v, n, 0);
        sfxAt('doorShut', v.x, v.y);
        sfxAt('horn', v.x, v.y);
        txtPop(v.x, v.y, pick(['And STAY out!', 'Learn to walk!', 'Gracias for nothing!']), '#ff8a5a');
        p.gone = 1;
        ANGRY.splice(i, 1);
      }
    }
  }
}

/* ---------- alarm, hotwire, doors ---------- */
function alarmOn(v) {
  if (v.alarm > 0 || v.own || v.mission || VM[v.m].bike) return;
  v.alarm = rnd(11, 16);
}
function theftUpd(dt) {
  for (const v of VEH) {
    if (v.hotw > 0 && v === P.veh) {
      v.hotw -= dt;
      v.hwN = (v.hwN || 0) - dt;
      if (v.hwN <= 0) {
        v.hwN = rnd(0.35, 0.6);
        sfxAt(v.hotw > 0.7 ? 'spark' : 'crank', v.x, v.y);
        const c = Math.cos(v.a),
          s = Math.sin(v.a);
        burst(v.x + c * 6 + s * 5, v.y + s * 6 - c * 5, 3, { s: 30, up: 40, r: 1.2, c: ['#bfe8ff', '#fff'], l: 0.18, glow: 1, z: 11 });
      }
      if (v.hotw <= 0) {
        v.hotw = 0;
        sfxAt('starter', v.x, v.y, v);
        v.alarm = Math.min(v.alarm || 0, 5);
        v.rpm = 0.5;
      }
    }
    // doors ease open and shut
    if (v.swing && v.op) {
      for (const n in v.swing) {
        const t = v.swing[n],
          q = v.op[n] || 0,
          k = q + clamp(t - q, -dt * 3.4, dt * 3.6);
        v.op[n] = k;
        if (k === t) {
          delete v.swing[n];
          if (t === 0) delete v.op[n];
        }
      }
      if (!Object.keys(v.op).length && !v.dents) v.op = null;
    }
    if (v.shutT > 0) {
      v.shutT -= dt;
      if (v.shutT <= 0 && P.veh !== v) {
        openDoor(v, 'door_fl', 0);
        sfxAt('doorShut', v.x, v.y);
      }
    }
  }
  for (let i = YEET.length - 1; i >= 0; i--) {
    const y = YEET[i];
    y.t += dt;
    y.vh -= 70 * dt;
    y.x += y.vx * dt;
    y.y += y.vy * dt;
    y.h += y.vh * dt;
    if (rnd() < 0.6) part(y.x, y.y, { abs: y.h, c: '#f4f1e8', r: 5, l: 0.6, gr: 10, a: 0.5 });
    if (y.t > 3.4) {
      // gone, with a twinkle
      part(y.x, y.y, { abs: y.h, c: '#ffffff', r: 60, l: 0.5, glow: 1, gr: -90 });
      SFX.ding();
      YEET.splice(i, 1);
    }
  }
  angryUpd(dt);
}

/* ---------- lights and trunk ---------- */
function toggleLights() {
  const v = P.veh;
  if (!v) return;
  v.lts = ((v.lts || 0) + 1) % 3;
  SFX.tick();
  toast(['Headlights: automatic', 'Headlights: on', 'Headlights: off'][v.lts]);
}
const hasTrunk = (v) => hasDoors(v.m) && !REAL[v.m]?.x && realOf(v.m) && !(v.off && v.off.trunk);
/* the car whose trunk the player is standing at, if any */
function trunkNear() {
  if (P.veh || P.ent) return null;
  for (const v of VEH) {
    if (v.dead || v.d || !hasTrunk(v) || Math.hypot(v.vx, v.vy) > 20) continue;
    const c = Math.cos(v.a),
      s = Math.sin(v.a),
      b = VM[v.m].l / 2 + 10;
    if (dist(P.x, P.y, v.x - c * b, v.y - s * b) < 19) return v;
  }
  return null;
}
const LOOT = [
  ['a spare tyre and broken dreams', null],
  ['a cooler full of cold sodas', () => (P.sp = 100)],
  ['a first aid kit', () => (P.hp = Math.min(100, P.hp + 40))],
  ['somebody’s emergency cash', () => (SAVE.cash += rint(40, 260))],
  ['a very confused chicken', () => SFX.chicken()],
  ['a bulletproof vest, barely used', () => (P.armor = Math.min(100, P.armor + 45))],
  ['three hundred unsold mixtapes', null],
  ['a box of bullets', () => ammoDrops().forEach((w) => (SAVE.ammo[w] = Math.min(WPN[w].max, SAVE.ammo[w] + 30)))],
  ['a piñata that looks like you', null],
  ['a folded lawn chair. It is a nice chair', null],
];
function toggleTrunk() {
  const v = P.veh || trunkNear();
  if (!v || !hasTrunk(v)) return;
  const open = ((v.swing && v.swing.trunk) ?? (v.op && v.op.trunk) ?? 0) > 0.5;
  if (!open && !isMine(v)) {
    toast('Locked. Maybe the front window is easier.');
    SFX.bad();
    return;
  }
  openDoor(v, 'trunk', open ? 0 : 1);
  sfxAt(open ? 'trunkShut' : 'trunkOpen', v.x, v.y);
  if (!open && !v.looted && !v.own && !v.mission && !P.veh) {
    v.looted = 1;
    const [n, f] = pick(LOOT);
    setTimeout(() => toast('In the trunk: ' + n + '.'), 500);
    if (f) f();
    hudDirty = true;
  }
}

/* ---------- cars parked along the kerb ---------- */
function streetParking() {
  let n = 0;
  for (const v of VEH) if (v.curb && !v.d) n++;
  const want = { pd: 9, sc: 9 }[regionAt(CAM.x, CAM.y).id] || 2;
  if (n >= Math.round(want * clamp(Q().car / 22, 0.4, 1.2)) || (M.a && M.a.quiet)) return;
  for (let i = 0; i < 6; i++) {
    const a = rnd(TAU),
      d = rnd(500, 1300),
      ri = roadInfo(CAM.x + Math.cos(a) * d, CAM.y + Math.sin(a) * d);
    if (!ri || !ri.e.side || ri.e.dead || ri.e.len < 300) continue;
    const e = ri.e,
      A = N[e.a],
      B = N[e.b],
      u = rnd(0.28, 0.72),
      sd = rnd() < 0.5 ? 1 : -1,
      ux = (B.x - A.x) / e.len,
      uy = (B.y - A.y) / e.len,
      off = (e.hw - 5) * sd,
      x = lerp(A.x, B.x, u) - uy * off,
      y = lerp(A.y, B.y, u) + ux * off;
    if (dist(x, y, CAM.x, CAM.y) < 420 || solidAt(x, y, 22) || isWater(x, y)) continue;
    const t = { x, y };
    if (collide(t, 16, 1) || VEH.some((v) => dist(v.x, v.y, x, y) < 95)) continue;
    const q = regionAt(x, y).id;
    let k = trafficPick(q);
    while (VM[k].bike || VM[k].open) k = trafficPick(q);
    mkVeh(k, x, y, Math.atan2(uy, ux) + (sd < 0 ? PI : 0) + rnd(-0.03, 0.03), { parked: 1, curb: 1, looks: 1 });
    return;
  }
}
