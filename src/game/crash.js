'use strict';
/* =====================================================================
   CRASHES, DAMAGE, FIRE AND FLYING PARTS
   Speeds are units/s (14.4 = 1 m/s; 400 is about 100 km/h). Damage is stored on the vehicle (see gfx/cars.js).
   ===================================================================== */
const DEB = [], // loose parts: doors, hoods, wheels, scrap
  SHARDS = [], // bits of window glass
  BOOM = []; // later stages of an explosion
const nearCam = (x, y, r = 900) => dist(x, y, CAM.x, CAM.y) < r;
const inst = (v) => (massOf(v) * (VM[v.m].l ** 2 + VM[v.m].w ** 2)) / 12; // how hard it is to spin

/* ---------- hitting a wall, a lamp post, a building ---------- */
function hitWall(v, h, r) {
  const vn = v.vx * h.nx + v.vy * h.ny;
  if (vn >= 0) return;
  const m = VM[v.m],
    px = h.x - h.nx * r,
    py = h.y - h.ny * r,
    rx = px - v.x,
    ry = py - v.y,
    rn = rx * h.ny - ry * h.nx,
    M1 = massOf(v),
    I = inst(v),
    e = -vn > 260 ? 0.08 : 0.2, // the harder the hit, the more the metal soaks up
    J = (-(1 + e) * vn) / (1 / M1 + (rn * rn) / I),
    tx = -h.ny,
    ty = h.nx,
    vt = v.vx * tx + v.vy * ty,
    Jt = clamp(-vt * M1 * 0.5, -J * 0.3, J * 0.3); // scraping along the wall
  v.vx += (J * h.nx + Jt * tx) / M1;
  v.vy += (J * h.ny + Jt * ty) / M1;
  // never keep moving into the wall
  const left = v.vx * h.nx + v.vy * h.ny;
  if (left < 0) {
    v.vx -= left * h.nx;
    v.vy -= left * h.ny;
  }
  // sideways into something solid trips the car over
  rollKick(v, (h.nx * Math.sin(v.a) - h.ny * Math.cos(v.a)) * -vn);
  if (!m.boat) v.av = clamp((v.av || 0) + ((rn * J + (rx * ty - ry * tx) * Jt) / I) * 0.55, -5, 5);
  if (-vn > 130) impact(v, -vn, { x: px, y: py, nx: h.nx, ny: h.ny });
  else if (Math.abs(vt) > 120 && rnd() < 0.35) scrape(v, px, py);
}
function scrape(v, x, y) {
  if (!nearCam(x, y)) return;
  burst(x, y, 2, { s: 130, up: 60, r: 2, c: ['#ffd166', '#fff3b0'], l: 0.25, glow: 1, z: 7 });
  if ((v.scr || 0) < G.t) {
    v.scr = G.t + 0.22;
    sfxAt('scrape', x, y);
  }
}

/* what a hit at speed s does. c = {x,y,nx,ny}: where, and which way the metal is pushed */
function impact(v, s, c) {
  const near = nearCam(v.x, v.y, 800),
    mine = v === P.veh;
  if (near) mine ? SFX.crash(clamp(s / 500, 0.15, 1)) : sfxAt('crash', v.x, v.y, clamp(s / 480, 0.15, 1));
  if (c) noseKick(v, s * clamp(-(c.nx * Math.cos(v.a) + c.ny * Math.sin(v.a)), 0, 1));
  if (near && s > 170) bits(v, s, c);
  if (mine) {
    shake(s / 38);
    if (s > 430 && !(G.crashN > G.t) && !v.mission) {
      G.crashT = 0.9;
      G.crashN = G.t + 7;
    }
    if (s > 420) Radio.crime('crash');
    if (M.a && M.a.fragile && s > 190) {
      M.a.frag = (M.a.frag || 0) + s / 16;
    }
  }
  if (v.parked && !v.taken && hasDoors(v.m) && s > 60) alarmOn(v);
  hurtVeh(v, Math.max(0, s - (mine ? 260 : 150)) * (mine ? 0.05 : 0.09), 'e');
  if (near) burst(c ? c.x : v.x, c ? c.y : v.y, 5 + s / 60, { s: 110 + s * 0.3, up: 90, r: 2.6, c: ['#ffd166', '#fff', '#c0c7cf'], l: 0.35, z: 8 });
  if (c) {
    const k = clamp((s - 90) / 560, 0.06, 1);
    dent(v, c.x, c.y, c.nx, c.ny, k);
    if (s > 300) {
      // a big one folds the whole end, not just one spot
      const w = VM[v.m].w * 0.36;
      for (const q of [-w, w]) dent(v, c.x - c.ny * q, c.y + c.nx * q, c.nx, c.ny, k * rnd(0.55, 0.95));
    }
    if (s > 470 && rnd() < 0.3 && hasDoors(v.m) && !v.mission) loseWheel(v, c);
    // steam from a broken radiator
    if (s > 260 && !v.dead && !VM[v.m].ev && c.nx * Math.cos(v.a) + c.ny * Math.sin(v.a) < -0.6) v.steam = Math.max(v.steam || 0, rnd(12, 25));
  }
  // the driver of an ordinary car needs a moment after a big one
  if (s > 300 && v.d && v.d.t === 'traffic' && !v.stall) {
    v.stall = rnd(2.5, 6);
    if (rnd() < 0.18) v.hornT = rnd(2, 5); // head on the horn
    if (s > 560 && !v.keep && !v.tgt && rnd() < 0.4 && hurtDriver(v, 200, v.a, 'e')) v.hornT = rnd(4, 9); // did not survive it
  }
  if (mine && !v.dead) {
    const front = c ? -(c.nx * Math.cos(v.a) + c.ny * Math.sin(v.a)) : 0,
      m = VM[v.m];
    if (s > 320) hurtP(Math.min(45, (s - 320) * (m.heavy > 1 ? 0.03 : 0.07)));
    if (!v.mission && !P.dead && P.veh === v && front > 0.6) {
      if ((m.bike && s > 250) || (hasDoors(v.m) && !m.heavy && s > 590)) thrownOut(v, s);
    }
  }
}
/* bits of bumper, plastic and lamp glass */
const BITCOL = ['#15171a', '#22252a', '#8d9298', '#b9361f'];
function bits(v, s, c) {
  const n = Math.min(9, 1 + s / 75) * Math.min(1, Q().part),
    x = c ? c.x : v.x,
    y = c ? c.y : v.y;
  for (let i = 0; i < n; i++)
    addDeb({
      n: 'scrap',
      bit: rnd() < 0.5 && typeof v.col === 'string' ? v.col : pick(BITCOL),
      x: x + rnd(-5, 5),
      y: y + rnd(-5, 5),
      h: (v.gy || 0) + rnd(4, 11),
      vx: v.vx * 0.5 + rnd(-1, 1) * (60 + s * 0.35),
      vy: v.vy * 0.5 + rnd(-1, 1) * (60 + s * 0.35),
      vh: rnd(40, 90 + s * 0.25),
      z: rnd(0.16, 0.5),
    });
}
function loseWheel(v, c) {
  const a = Math.cos(v.a),
    s = Math.sin(v.a),
    dx = c.x - v.x,
    dy = c.y - v.y,
    n = (dx * a + dy * s > 0 ? 'f' : 'r') + (-dx * s + dy * a > 0 ? 'r' : 'l');
  dropPart(v, 'wheel_' + n, 0, 0, 1.3);
  v.flat = Math.max(1, v.flat || 0);
  v.flatSide = n[1] === 'r' ? 1 : -1;
}
/* over the handlebars, or through the windscreen */
function thrownOut(v, s) {
  const a = Math.atan2(v.vy, v.vx) || v.a,
    c = Math.cos(v.a),
    q = Math.sin(v.a),
    L = VM[v.m].l / 2 + 14;
  if (!VM[v.m].bike) breakGlass(v, 'w');
  exitVeh(true);
  const x = v.x + c * L,
    y = v.y + q * L;
  if (!solidAt(x, y, 8)) {
    P.x = x;
    P.y = y;
  }
  P.kx = Math.cos(v.a) * Math.min(520, s * 0.8);
  P.ky = Math.sin(v.a) * Math.min(520, s * 0.8);
  P.down = 1.7;
  void a;
  hurtP(24);
  toast(pick(['Seat belts exist. Just saying.', 'You left the vehicle without opening a door.', 'That windscreen was load-bearing.']));
}

/* ---------- dents and broken parts ---------- */
function dent(v, x, y, nx, ny, k) {
  const m = VM[v.m];
  if (m.rail || m.fly || m.boat || v.inv) return;
  const u = (m.l && REAL[v.m] && REAL[v.m].k) || 1,
    S = 14.4 * u,
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    dx = x - v.x,
    dy = y - v.y,
    // model space: nose on z, the car's left on x
    z = clamp((dx * c + dy * s) / S, -m.l / 2 / S, m.l / 2 / S),
    q = clamp(-(-dx * s + dy * c) / S, -m.w / 2 / S, m.w / 2 / S),
    nz = nx * c + ny * s,
    nq = -(-nx * s + ny * c);
  k *= 1 - 0.16 * modOf(v, 'armor');
  const L = (v.dents = v.dents || []),
    old = L.find((d) => Math.hypot(d.x - q, d.z - z) < 0.45);
  v.dn = (v.dn || 0) + 1;
  if (old) {
    old.d = Math.min(0.56, old.d + k * 0.18);
    old.r = Math.min(1.3, old.r + k * 0.14);
  } else {
    L.push({ x: q, y: rnd(0.45, 0.8) * (m.top > 24 ? 1.15 : 1), z, nx: nq, nz, r: 0.42 + k * 0.72, d: 0.03 + k * 0.4 });
    if (L.length > 14) L.shift();
  }
  if (!hasDoors(v.m)) return;
  const f = z / (m.l / 2 / S),
    side = q > 0 ? 'l' : 'r',
    op = (v.op = v.op || {});
  const loose = (n, chance) => {
    if (v.off && v.off[n]) return;
    if (rnd() < chance) dropPart(v, n, nx, ny);
    else op[n] = Math.max(op[n] || 0, rnd(0.08, 0.35));
  };
  if (f > 0.62) {
    if (k > 0.2) {
      v.dark = v.dark || {};
      if (Math.abs(q) > 0.25 || k > 0.5) v.dark[side] = 1;
    }
    if (k > 0.42) loose('hood', k > 0.75 ? 0.5 : 0.06);
    if (k > 0.5) breakGlass(v, 'w');
  } else if (f < -0.62) {
    if (k > 0.4) loose('trunk', k > 0.75 ? 0.4 : 0.05);
    if (k > 0.45) breakGlass(v, 'back');
  } else {
    const e = f > 0.02 ? 'f' : 'r';
    if (k > 0.28) breakGlass(v, e + side);
    if (k > 0.5) loose('door_' + e + side, k > 0.7 ? 0.45 : 0.08);
  }
}
/* which = fl, fr, rl, rr, w (windscreen) or back */
function breakGlass(v, which) {
  v.out = v.out || {};
  if (v.out[which]) return;
  v.out[which] = 1;
  if (!nearCam(v.x, v.y)) return;
  const m = VM[v.m],
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    lx = which === 'w' ? m.l * 0.18 : which === 'back' ? -m.l * 0.32 : which[0] === 'f' ? 2 : -m.l * 0.18,
    lz = which.length > 2 || which === 'w' ? 0 : (which[1] === 'l' ? -1 : 1) * m.w * 0.48,
    x = v.x + c * lx - s * lz,
    y = v.y + s * lx + c * lz;
  sfxAt('glass', x, y);
  for (let i = 0; i < 26 * Math.min(1, Q().part); i++) {
    if (SHARDS.length > 390) SHARDS.shift();
    SHARDS.push({
      x: x + rnd(-5, 5),
      y: y + rnd(-5, 5),
      h: (v.gy || 0) + m.top * rnd(0.6, 0.85),
      vx: v.vx * 0.6 + rnd(-60, 60) - s * lz * 2,
      vy: v.vy * 0.6 + rnd(-60, 60) + c * lz * 2,
      vh: rnd(10, 90),
      z: rnd(0.35, 1.1),
      r: rnd(6),
      w: rnd(-14, 14),
      t: 0,
    });
  }
}
/* let a part fall off and fly */
function dropPart(v, n, nx = 0, ny = 0, hard = 1) {
  v.off = v.off || {};
  if (v.off[n]) return;
  v.off[n] = 1;
  const m = VM[v.m],
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    at = {
      hood: [0.32, 0, 0.6],
      trunk: [-0.4, 0, 0.6],
      door_fl: [0.06, -0.5, 0.45],
      door_fr: [0.06, 0.5, 0.45],
      door_rl: [-0.18, -0.5, 0.45],
      door_rr: [-0.18, 0.5, 0.45],
      wheel_fl: [0.3, -0.5, 0.2],
      wheel_fr: [0.3, 0.5, 0.2],
      wheel_rl: [-0.3, -0.5, 0.2],
      wheel_rr: [-0.3, 0.5, 0.2],
    }[n],
    lx = at[0] * m.l,
    lz = at[1] * m.w,
    ox = c * lx - s * lz,
    oy = s * lx + c * lz,
    o = Math.hypot(ox, oy) || 1;
  addDeb({
    m: v.m,
    v: { col: v.col, mod: v.mod, m: v.m },
    n,
    burnt: v.dead,
    x: v.x + ox,
    y: v.y + oy,
    h: (v.gy || 0) + at[2] * m.top,
    vx: v.vx * 0.7 + (ox / o) * rnd(60, 160) * hard + nx * 60,
    vy: v.vy * 0.7 + (oy / o) * rnd(60, 160) * hard + ny * 60,
    vh: rnd(70, 190) * hard,
    ry: -v.a,
    fire: v.dead && rnd() < 0.5 ? rnd(2, 6) : 0,
  });
}
function addDeb(o) {
  if (DEB.length > 60) DEB.shift();
  DEB.push(
    Object.assign(
      { t: 0, s: rint(0, 99), z: 1, rx: 0, ry: 0, rz: 0, wx: rnd(-9, 9), wy: rnd(-6, 6), wz: rnd(-9, 9), fire: 0 },
      o,
    ),
  );
}

/* ---------- blowing up ---------- */
function carBoom(v) {
  const m = VM[v.m];
  if (m.rail || m.boat || v.sink > 0.3) return;
  v.op = { hood: 0.6, trunk: 0.5, door_fl: rnd(0.3, 0.9), door_fr: rnd(0.3, 0.9) };
  v.fire = 0;
  v.alarm = 0;
  if (!m.fly && !m.bike) {
    // the shell jumps, tumbles and comes down hard
    v.gy += 3;
    v.vh = 130 / (m.heavy || 1) + 60;
    v.air = 0.06;
    v.tumP = rnd(-1, 1) * 2.4;
    v.tumR = rnd(-1, 1) * 3;
    v.av = rnd(-2, 2);
    for (let i = 0; i < 5; i++) {
      const a = rnd(TAU);
      dent(v, v.x + Math.cos(a) * m.l * 0.5, v.y + Math.sin(a) * m.w * 0.5, -Math.cos(a), -Math.sin(a), rnd(0.5, 1));
    }
  }
  if (hasDoors(v.m)) {
    for (const n of ['hood', 'trunk', 'door_fl', 'door_fr', 'door_rl', 'door_rr']) if (rnd() < 0.55) dropPart(v, n, 0, 0, 2);
    for (const w of ['fl', 'fr', 'rl', 'rr', 'w', 'back']) breakGlass(v, w);
    dropPart(v, pick(['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']), 0, 0, 2.2);
  }
  for (let i = 0; i < (m.bike ? 5 : 11) * Q().part; i++) {
    const a = rnd(TAU),
      q = rnd(120, 420);
    addDeb({
      n: 'scrap',
      x: v.x,
      y: v.y,
      h: (v.gy || 0) + 12,
      vx: Math.cos(a) * q,
      vy: Math.sin(a) * q,
      vh: rnd(120, 380),
      z: rnd(0.4, 1.2),
      fire: rnd() < 0.6 ? rnd(1, 4) : 0,
    });
  }
  // the flash and first ball come from explode(); then a rising fireball, a second ring, a late fuel pop and a smoke column
  BOOM.push({ x: v.x, y: v.y, v, t: 0, k: 0, late: rnd(0.7, 1.5), size: m.bike ? 0.5 : Math.min(1.6, (m.heavy || 1) ** 0.4) });
}
function boomUpd(dt) {
  for (let i = BOOM.length - 1; i >= 0; i--) {
    const b = BOOM[i],
      z = b.size;
    b.t += dt;
    const fire = ['#fff3b0', '#ffb800', '#ff7a1a', '#e4572e'];
    if (b.k === 0) {
      b.k = 1;
      G.flash = Math.max(G.flash || 0, nearCam(b.x, b.y, 420) ? 0.22 : 0);
      G.flashCol = '#ffe2a8';
      burst(b.x, b.y, 30 * z, { s: 380 * z, up: 60, r: 8, c: fire, l: 0.35, glow: 1, gr: 20, z: 8 }); // ground-level blast
    }
    if (b.t < 0.55)
      for (let k = 0; k < 3; k++) {
        const a = rnd(TAU),
          q = rnd(26) * z;
        part(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q, {
          z: 20 + b.t * 130,
          vz: rnd(90, 190),
          c: pick(fire),
          r: rnd(11, 20) * z,
          l: rnd(0.35, 0.7),
          gr: 22,
          glow: 1,
        });
      }
    if (b.k === 1 && b.t > 0.12) {
      b.k = 2;
      RING.push({ x: b.x, y: b.y, t: 0, r: 210 * z });
      shake(10);
    }
    if (b.t < 1.6 && rnd() < 0.8)
      part(b.x + rnd(-18, 18), b.y + rnd(-18, 18), { z: 40 + b.t * 70, vz: rnd(60, 130), c: pick(['#1a1716', '#2b2624', '#3a3330']), r: rnd(12, 20) * z, l: rnd(1.6, 2.8), gr: 16, a: 0.75 });
    if (b.k === 2 && b.t > b.late) {
      b.k = 3;
      sfxAt('pop', b.v.x, b.v.y);
      shake(5);
      burst(b.v.x, b.v.y, 16 * z, { s: 200, up: 240, r: 8, c: fire, l: 0.5, glow: 1, z: 12, gr: 8 });
      for (let k = 0; k < 3; k++) addDeb({ n: 'scrap', x: b.v.x, y: b.v.y, h: (b.v.gy || 0) + 14, vx: rnd(-200, 200), vy: rnd(-200, 200), vh: rnd(160, 300), z: 0.6, fire: 2 });
    }
    if (b.t > 2) BOOM.splice(i, 1);
  }
}

/* ---------- smoke, fire, skids ---------- */
function carFx(v, dt) {
  const m = VM[v.m];
  if (m.rail || v.gone) return;
  const d = dist(v.x, v.y, CAM.x, CAM.y),
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    rear = ['sport', 'exotico', 'vocho', 'bus'].includes(v.m) ? -1 : 1,
    ex = v.x + c * m.l * 0.36 * rear,
    ey = v.y + s * m.l * 0.36 * rear,
    top = m.top * 0.55 + (v.hz || 0),
    show = d < 1100 && !m.boat && !(m.fly && v.z < 1);
  if (v.dead) {
    if (!show || v.sink > 0.3) return;
    const k = 1 - clamp(v.dt / 14, 0, 1);
    if (rnd() < 0.55 * k) part(v.x + rnd(-14, 14), v.y + rnd(-10, 10), { z: 14, vz: rnd(40, 80), c: pick(['#ffb800', '#ff7a1a', '#e4572e']), r: rnd(6, 12), l: 0.45, glow: 1, gr: -8 });
    if (rnd() < 0.4) part(v.x + rnd(-10, 10), v.y + rnd(-8, 8), { z: 22, vz: rnd(50, 90), vx: 14, c: pick(['#161413', '#2b2624']), r: 9, l: 2.4, gr: 14, a: 0.7 });
    return;
  }
  const hp = v.hp / maxHp(v);
  if (v.steam > 0) {
    v.steam -= dt;
    if (show && rnd() < 0.5) part(ex + rnd(-7, 7), ey + rnd(-7, 7), { z: top, vz: rnd(40, 75), vx: v.vx * 0.2, vy: v.vy * 0.2, c: pick(['#f3f6f7', '#dfe6e8']), r: 4, l: 1.2, gr: 15, a: 0.34 });
  }
  if (show && hp < 0.6) {
    // white steam, then grey, then black
    const k = hp < 0.18 ? 0.75 : hp < 0.38 ? 0.45 : 0.16;
    if (rnd() < k * Math.min(1, Q().part))
      part(ex + rnd(-5, 5), ey + rnd(-5, 5), {
        z: top,
        vz: rnd(34, 60),
        vx: v.vx * 0.25,
        vy: v.vy * 0.25,
        c: hp < 0.18 ? pick(['#121010', '#241f1d']) : hp < 0.38 ? pick(['#4a4544', '#6b6470']) : '#dfe3e4',
        r: hp < 0.38 ? 6 : 4,
        l: hp < 0.18 ? 1.7 : 1.1,
        gr: 13,
        a: hp < 0.38 ? 0.65 : 0.4,
      });
  }
  // below an eighth the engine catches fire, and the fire finishes the job
  if (hp < 0.13 && !v.fire && !v.inv && !m.boat && !m.fly) {
    v.fire = 1;
    sfxAt('fire', v.x, v.y);
    if (v === P.veh && !v.burn) toast('The engine is on fire. Bail out!');
  }
  if (v.fire && hp > 0.2) v.fire = 0; // repaired
  if (v.fire) {
    if (!v.mission && !v.tgt && !(v === P.veh && SET.god)) {
      v.hp -= maxHp(v) * 0.02 * dt;
      if (v.hp <= 0 && !v.burn) v.burn = 1.2;
    }
    if (show) {
      for (let k = 0; k < 2; k++)
        part(ex + rnd(-9, 9), ey + rnd(-9, 9), { z: top, vz: rnd(60, 110), vx: v.vx * 0.5, vy: v.vy * 0.5, c: pick(['#ffb800', '#ff7a1a', '#fff3b0', '#e4572e']), r: rnd(5, 10), l: 0.4, glow: 1, gr: -9 });
    }
    if (v.d && v.d.t === 'traffic' && !v.bail) {
      v.bail = 1;
      const p = driverOut(v);
      p.car = null;
      runFrom(p, v.x, v.y, 8);
    }
  }
  // the player's countdown runs in player.js; an abandoned or empty car still has to blow
  if (v.burn > 0 && v !== P.veh) {
    v.burn -= dt;
    if (v.burn <= 0) wreck(v, 'e');
  }
  // exhaust: a puff when pulling away or changing gear
  if (show && d < 380 && !m.ev && !m.bike && v.rpm > 0.1 && hasDoors(v.m) && rnd() < (v.shift > 0 ? 0.5 : v.thr > 0.6 && Math.abs(v.f) < 90 ? 0.3 : 0.03))
    part(v.x - c * m.l * 0.5 + s * m.w * 0.28, v.y - s * m.l * 0.5 - c * m.w * 0.28, { z: 4, vx: -c * 30, vy: -s * 30, vz: 10, c: '#a8a8ac', r: 2.4, l: 0.7, gr: 7, a: 0.3 });
}
/* skid marks and tyre smoke: c, s = heading, sp = speed */
function tyreFx(v, c, s, sp, dt) {
  const m = VM[v.m],
    lock = !v.dead && ((v.hb && Math.abs(v.f) > 90) || (v.thr < -0.9 && v.f > 190 && v === P.veh) || (v.lock > 0 && v.f > 60)),
    spin = (v.wspin || 0) > 0.3,
    slide = v.slip > 62;
  v.skid = lerp(v.skid || 0, slide ? clamp(v.slip / 220, 0.35, 1) : spin ? 0.7 : lock ? 0.5 : 0, 1 - Math.exp(-dt * 12));
  if (!nearCam(v.x, v.y) || v.air > 0.05 || v.sink > 0) return;
  const road = !!roadAt(v.x, v.y, 4, v.gy);
  if (slide || lock || spin) {
    if (Q().skid && road) {
      // one mark every few units travelled, front wheels too when everything is sliding
      v.skd = (v.skd || 0) + Math.max(sp, spin ? 60 : 0) * dt;
      if (v.skd > 8) {
        const back = Math.min(8, Math.floor(v.skd / 9)), // a fast car covers several marks in one step
          ux = sp > 30 ? v.vx / sp : 0,
          uy = sp > 30 ? v.vy / sp : 0;
        v.skd = 0;
        const dir = sp > 30 ? Math.atan2(v.vy, v.vx) : v.a;
        for (const e of slide && v.slip > 130 ? [-0.3, 0.3] : [-0.3])
          for (const k of m.bike ? [0] : [-1, 1])
            for (let b = 0; b <= back; b++)
              SKID.push({ x: v.x + c * m.l * e - s * k * m.w * 0.4 - ux * b * 9, y: v.y + s * m.l * e + c * k * m.w * 0.4 - uy * b * 9, a: dir, t: 22 });
        if (SKID.length > 520) SKID.splice(0, SKID.length - 520);
      }
    }
    const k = (spin ? 0.9 : slide ? clamp(v.slip / 160, 0.3, 0.9) : 0.3) * Math.min(1, Q().part);
    if (rnd() < k)
      for (const e of m.bike ? [0] : [-1, 1])
        part(v.x - c * m.l * 0.32 - s * e * m.w * 0.42, v.y - s * m.l * 0.32 + c * e * m.w * 0.42, {
          z: 3,
          vz: rnd(8, 22),
          vx: v.vx * 0.15 + rnd(-14, 14),
          vy: v.vy * 0.15 + rnd(-14, 14),
          c: road ? pick(['#e9e9ea', '#d5d6d8', '#f4f4f4']) : '#c9a878',
          r: rnd(5, 9),
          l: rnd(0.9, 1.7),
          gr: 17,
          a: 0.42,
        });
  } else if (sp > 220 && rnd() < 0.14 && !road)
    part(v.x - c * m.l * 0.4, v.y - s * m.l * 0.4, { c: regionAt(v.x, v.y).id === 'tr' ? '#d0764a' : '#d9c49a', r: 8, l: 0.7, a: 0.45, gr: 16 });
}

/* ---------- things in the air ---------- */
function looseUpd(dt) {
  const fall = (q, g, bounce) => {
    q.t += dt;
    q.vh -= g * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.h += q.vh * dt;
    const gr = groundH(clamp(q.x, 1, W - 1), clamp(q.y, 1, H - 1), q.h) + 0.8;
    if (q.h < gr) {
      q.h = gr;
      const loud = -q.vh;
      q.vh = loud > 40 ? loud * bounce : 0;
      q.vx *= 0.62;
      q.vy *= 0.62;
      return loud;
    }
    return 0;
  };
  for (let i = DEB.length - 1; i >= 0; i--) {
    const q = DEB[i];
    if (q.tall) {
      // a post goes over like a tree, sliding a little on its foot
      q.t += dt;
      if (!q.flat) {
        q.om += 2.6 * Math.sin(Math.max(0.1, q.th)) * dt;
        q.th += q.om * dt;
        if (q.th > PI / 2 - 0.03) {
          q.th = PI / 2 - 0.03;
          if (q.om > 0.7) {
            sfxAt('clank', q.x, q.y);
            q.om *= -0.22;
          } else q.flat = 1;
        }
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vx *= Math.exp(-dt * 3);
      q.vy *= Math.exp(-dt * 3);
      q.ry = -q.dir;
      q.rz = -q.th;
      if (q.t > 40 || (q.t > 6 && !nearCam(q.x, q.y, 1500))) DEB.splice(i, 1);
      continue;
    }
    const hit1 = fall(q, 300, 0.34);
    if (hit1 > 0) {
      q.wx *= 0.5;
      q.wy *= 0.6;
      q.wz *= 0.5;
      if (hit1 > 90 && nearCam(q.x, q.y, 500) && q.n !== 'scrap') sfxAt('clank', q.x, q.y);
      if (q.vh === 0 && !q.flat) {
        q.flat = 1; // come to rest lying down
        const on = q.n.startsWith('door') || q.n.startsWith('wheel') ? PI / 2 : 0;
        q.rz = q.n.startsWith('door') || q.n === 'wheel' ? on : Math.round(q.rz / PI) * PI;
        q.rx = q.n.startsWith('wheel_') ? PI / 2 : 0;
        if (q.n.startsWith('door')) ((q.rx = PI / 2), (q.rz = 0));
        q.wx = q.wy = q.wz = 0;
      }
    }
    if (solidAt(q.x, q.y, 2) && !q.flat) {
      q.vx *= -0.4;
      q.vy *= -0.4;
      q.x += q.vx * dt * 2;
      q.y += q.vy * dt * 2;
    }
    q.rx += q.wx * dt;
    q.ry += q.wy * dt;
    q.rz += q.wz * dt;
    if (q.fire > 0) q.fire -= dt;
    if (q.fire > 0 && rnd() < 0.3) part(q.x, q.y, { abs: q.h, c: '#2b2624', r: 4, l: 0.8, gr: 8, a: 0.5, vz: 30 });
    if (q.t > 26 || (q.t > 6 && !nearCam(q.x, q.y, 1300))) DEB.splice(i, 1);
  }
  for (let i = SHARDS.length - 1; i >= 0; i--) {
    const q = SHARDS[i];
    if (q.t < 2.5 || q.vh) {
      fall(q, 320, 0.25);
      q.r += q.w * dt * (q.vh ? 1 : 0);
    } else q.t += dt;
    if (q.t > 20) SHARDS.splice(i, 1);
  }
}

/* ---------- vehicle against vehicle: real outlines, one contact, spin ---------- */
function obbHit(a, b) {
  const A = vehBox(a.m),
    B = vehBox(b.m),
    ca = Math.cos(a.a),
    sa = Math.sin(a.a),
    cb = Math.cos(b.a),
    sb = Math.sin(b.a),
    dx = b.x - a.x,
    dy = b.y - a.y;
  let best = 1e9,
    nx = 0,
    ny = 0;
  for (const [x, y] of [
    [ca, sa],
    [-sa, ca],
    [cb, sb],
    [-sb, cb],
  ]) {
    const ra = (Math.abs(x * ca + y * sa) * A.l + Math.abs(-x * sa + y * ca) * A.w) / 2,
      rb = (Math.abs(x * cb + y * sb) * B.l + Math.abs(-x * sb + y * cb) * B.w) / 2,
      d = dx * x + dy * y,
      o = ra + rb - Math.abs(d);
    if (o <= 0) return null;
    if (o < best) {
      best = o;
      const k = d < 0 ? -1 : 1;
      nx = x * k;
      ny = y * k;
    }
  }
  // contact point: the middle of every corner that is inside the other box
  let px = 0,
    py = 0,
    n = 0;
  for (const [u, c, s, bx, o, co, so, bo] of [
    [b, cb, sb, B, a, ca, sa, A],
    [a, ca, sa, A, b, cb, sb, B],
  ])
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const x = u.x + (c * i * bx.l) / 2 - (s * j * bx.w) / 2,
          y = u.y + (s * i * bx.l) / 2 + (c * j * bx.w) / 2,
          ex = x - o.x,
          ey = y - o.y;
        if (Math.abs(ex * co + ey * so) <= bo.l / 2 + 0.5 && Math.abs(-ex * so + ey * co) <= bo.w / 2 + 0.5) {
          px += x;
          py += y;
          n++;
        }
      }
  if (!n) {
    px = a.x + dx / 2;
    py = a.y + dy / 2;
    n = 1;
  }
  return { nx, ny, o: best, x: px / n, y: py / n };
}
/* how far two cars overlap along one direction */
function deep(a, b, nx, ny) {
  let r = -((b.x - a.x) * nx + (b.y - a.y) * ny);
  for (const v of [a, b]) {
    const B = vehBox(v.m),
      c = Math.cos(v.a),
      s = Math.sin(v.a);
    r += (Math.abs(nx * c + ny * s) * B.l + Math.abs(-nx * s + ny * c) * B.w) / 2;
  }
  return r;
}
function vehPairs() {
  for (let i = 0; i < VEH.length; i++) {
    const a = VEH[i],
      A = VM[a.m];
    if (A.fly && a.z > 30) continue;
    for (let j = i + 1; j < VEH.length; j++) {
      const b = VEH[j],
        B = VM[b.m];
      if (B.fly && b.z > 30) continue;
      const R = A.R + B.R;
      if (Math.abs(b.x - a.x) > R || Math.abs(b.y - a.y) > R) continue;
      if (Math.abs((a.gy || 0) - (b.gy || 0)) > 30 || (A.rail && B.rail)) continue;
      const k = obbHit(a, b);
      if (!k) continue;
      // at speed the cars are deep inside each other by now: step back to where they first touched
      if (k.o > 4)
        for (const u of [1, 0.8, 0.6, 0.4, 0.2]) {
          const t = (G.dt || 0) * u,
            q = obbHit(a, { m: b.m, a: b.a, x: b.x - (b.vx - a.vx) * t, y: b.y - (b.vy - a.vy) * t });
          if (!q) continue;
          const o = deep(a, b, q.nx, q.ny);
          if (o > 0 && o < 60) Object.assign(k, q, { o });
          break;
        }
      const { nx, ny } = k,
        ma = massOf(a),
        mb = massOf(b),
        tot = ma + mb;
      a.x -= (nx * k.o * mb) / tot;
      a.y -= (ny * k.o * mb) / tot;
      b.x += (nx * k.o * ma) / tot;
      b.y += (ny * k.o * ma) / tot;
      const rax = k.x - a.x,
        ray = k.y - a.y,
        rbx = k.x - b.x,
        rby = k.y - b.y,
        wa = (a.av || 0) + (a.yr || 0),
        wb = (b.av || 0) + (b.yr || 0),
        rvx = b.vx - wb * rby - (a.vx - wa * ray),
        rvy = b.vy + wb * rbx - (a.vy + wa * rax),
        rv = rvx * nx + rvy * ny;
      if (rv >= 0) continue;
      const Ia = inst(a),
        Ib = inst(b),
        ca = rax * ny - ray * nx,
        cb = rbx * ny - rby * nx,
        e = -rv > 250 ? 0.06 : 0.22,
        J = (-(1 + e) * rv) / (1 / ma + 1 / mb + (ca * ca) / Ia + (cb * cb) / Ib),
        // metal on metal drags sideways too
        tx = -ny,
        ty = nx,
        rt = rvx * tx + rvy * ty,
        Jt = clamp(-rt / (1 / ma + 1 / mb), -J * 0.35, J * 0.35),
        jx = J * nx + Jt * tx,
        jy = J * ny + Jt * ty;
      if (!A.rail) {
        a.vx -= jx / ma;
        a.vy -= jy / ma;
        a.av = clamp((a.av || 0) - ((rax * jy - ray * jx) / Ia) * 0.7, -6, 6);
      }
      if (!B.rail) {
        b.vx += jx / mb;
        b.vy += jy / mb;
        b.av = clamp((b.av || 0) + ((rbx * jy - rby * jx) / Ib) * 0.7, -6, 6);
      }
      // hit from the side, or hitting sideways: it may go over
      rollKick(a, (jx * Math.sin(a.a) - jy * Math.cos(a.a)) / ma);
      rollKick(b, (-jx * Math.sin(b.a) + jy * Math.cos(b.a)) / mb);
      const s = -rv;
      if (s <= 120) {
        if (Math.abs(rt) > 90 && rnd() < 0.3) scrape(a, k.x, k.y);
        for (const v of [a, b]) if (v.parked && !v.taken && hasDoors(v.m) && s > 40) alarmOn(v);
        continue;
      }
      const pa = a === P.veh,
        pb = b === P.veh;
      const hitv = (v, share, sx) => impact(v, s * share * 1.4, { x: k.x, y: k.y, nx: nx * sx, ny: ny * sx });
      if (pa || pb) {
        const me = pa ? a : b,
          o2 = pa ? b : a;
        hitv(me, (pa ? mb : ma) / tot, pa ? -1 : 1);
        dent(o2, k.x, k.y, pa ? nx : -nx, pa ? ny : -ny, clamp((s - 90) / 480, 0.06, 1));
        if (s > 260 && o2.d && o2.d.t === 'traffic') o2.stall = Math.max(o2.stall || 0, rnd(1.5, 4));
        if (o2.parked && !o2.taken && hasDoors(o2.m)) alarmOn(o2);
        hurtVeh(o2, Math.max(0, s - 110) * 0.22 * ((pa ? A.heavy : B.heavy) || 1) ** 0.5, 'p');
        if (o2.cop && Math.hypot(P.vx, P.vy) > Math.hypot(o2.vx, o2.vy) + 60) crime(2);
      } else {
        hitv(a, mb / tot, -1);
        hitv(b, ma / tot, 1);
      }
    }
  }
}

/* ---------- once a frame, for every vehicle ---------- */
function carsUpd(dt) {
  for (const v of VEH) {
    if (v.stall > 0) {
      v.stall -= dt;
      if (v.d) v.thr = 0;
    }
    if (v.hornT > 0) {
      v.hornT -= dt;
      if ((v.hornN || 0) < G.t) {
        v.hornN = G.t + 0.3;
        sfxAt('hornLong', v.x, v.y, v);
      }
    }
    if (v.alarm > 0) v.alarm -= dt;
    if (canRoll(v)) rollUpd(v, dt);
    if (v.lock > 0) v.lock -= dt;
    carFx(v, dt);
    if (v.tumP && !(v.air > 0.05)) {
      // landed after being blown up
      v.tumP = v.tumR = 0;
      sfxAt('crash', v.x, v.y);
      if (nearCam(v.x, v.y, 500)) shake(6);
      burst(v.x, v.y, 10, { s: 160, up: 50, r: 7, c: ['#8a8078', '#5a524c'], l: 0.8, gr: 10, a: 0.5 });
    }
  }
  boomUpd(dt);
  brokenUpd(dt);
  looseUpd(dt);
  theftUpd(dt);
}
