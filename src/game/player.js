'use strict';
/* ---------- player ---------- */
function playerUpd(dt) {
  if (P.dead) return;
  if (P.mel > 0) P.mel -= dt;
  if (P.fired > 0) P.fired -= dt;
  if (P.inv > 0) P.inv -= dt;
  // you catch your breath, but only back to half: the rest takes food, a medkit or a bed
  if (P.hp < 50 && G.rt - (P.lh || 0) > 4) P.hp = Math.min(50, P.hp + G.rdt * 7);
  if (P.blind > 0) P.blind -= dt;
  let ix = (KEY.KeyD || KEY.ArrowRight ? 1 : 0) - (KEY.KeyA || KEY.ArrowLeft ? 1 : 0),
    iy = (KEY.KeyS || KEY.ArrowDown ? 1 : 0) - (KEY.KeyW || KEY.ArrowUp ? 1 : 0);
  if (TOUCH.on && (TOUCH.mx || TOUCH.my)) {
    ix = TOUCH.mx;
    iy = TOUCH.my;
  }
  const L = Math.hypot(ix, iy);
  if (L > 1) {
    ix /= L;
    iy /= L;
  }
  if (DLG.lock) {
    ix = iy = 0;
  }
  const rix = ix,
    riy = iy;
  if (!TOUCH.abs && (!P.veh || VM[P.veh.m].heli)) {
    const c = Math.cos(CAM.yaw),
      s = Math.sin(CAM.yaw),
      fx = -iy,
      rx = ix;
    ix = c * fx - s * rx;
    iy = s * fx + c * rx;
  }
  if (P.special) {
    P.sp -= G.rdt * (SET.ammo ? 3 : 12);
    if (P.sp <= 0) {
      P.sp = 0;
      P.special = false;
    }
    hudDirty = true;
    if (rnd() < 0.3) part(P.x + rnd(-14, 14), P.y - rnd(0, 40), { c: CH[P.who].c, r: 4, l: 0.5, glow: 1, vz: 50 });
  } else if (P.sp < 100) P.sp = Math.min(100, P.sp + G.rdt * 2.4);
  const v = P.veh;
  if (TOUCH.on && !MOUSE.used) {
    P.aim = TOUCH.abs ? P.aim : L > 0.2 && !v ? Math.atan2(iy, ix) : v ? CAM.yaw : P.a;
  } else aimUpd();
  if (v) {
    const m = VM[v.m];
    if (m.heli) {
      v.thr = 0;
      v.st = 0;
      v.ix = ix;
      v.iy = iy;
      const sp = Math.hypot(v.vx, v.vy);
      if (L) v.a += angDiff(v.a, Math.atan2(iy, ix)) * Math.min(1, dt * 4);
      if (sp > m.mx) {
        v.vx *= m.mx / sp;
        v.vy *= m.mx / sp;
      }
      if (!L) {
        v.vx *= Math.exp(-dt * 1.6);
        v.vy *= Math.exp(-dt * 1.6);
      }
    } else if (TOUCH.abs && L > 0.15) {
      const da = angDiff(v.a, Math.atan2(iy, ix));
      if (Math.abs(da) > 2.3) {
        v.thr = -1;
        v.st = clamp(-angDiff(v.a + PI, Math.atan2(iy, ix)) * 2, -1, 1) * -1;
      } else {
        v.thr = L;
        v.st = clamp(da * 2.4, -1, 1);
      }
      v.hb = 0;
    } else {
      v.thr = -riy;
      v.st = lerp(v.st, rix, 1 - Math.exp(-dt * 11));
      v.hb = KEY.Space ? 1 : 0;
      if (m.k === 'biplane') {
        v.thr = Math.max(v.thr, 0.25);
      }
    }
    if (v.lockSpd && v.thr < 0) v.thr = 0;
    P.x = v.x;
    P.y = v.y;
    P.vx = v.vx;
    P.vy = v.vy;
    P.a = v.a;
    P.gy = v.gy || 0;
    P.jz = 0;
    SAVE.stats.km += (Math.hypot(v.vx, v.vy) * dt) / 40000;
    if (v.burn) {
      v.burn -= dt;
      if (v.burn <= 0) {
        wreck(v, 'e');
      }
    }
    if (v.hp < VM[v.m].hp * 0.35 && rnd() < 0.3)
      part(v.x, v.y - 14 - v.z, { c: pick(['#2b2330', '#6b6470']), r: 7, l: 1, gr: 12, a: 0.6, vz: 40 });
    // people ahead jump out of the way (hitting them is handled in collision.js)
    if (!vehHigh(v) && Math.hypot(v.vx, v.vy) > 110)
      for (const p of PED)
        if (
          p.kind === 'ped' &&
          p.st === 'walk' &&
          solidPed(p) &&
          !p.keepSafe &&
          dist(p.x, p.y, v.x + v.vx * 0.4, v.y + v.vy * 0.4) < 54
        ) {
          p.st = 'flee';
          p.ft = 1.2;
          p.fa = Math.atan2(p.y - v.y, p.x - v.x);
        }
  } else {
    if (P.kx || P.ky) {
      P.x += P.kx * dt;
      P.y += P.ky * dt;
      P.kx *= Math.exp(-dt * 5);
      P.ky *= Math.exp(-dt * 5);
      if (Math.abs(P.kx) + Math.abs(P.ky) < 4) P.kx = P.ky = 0;
    }
    if (P.down > 0) {
      P.down -= dt;
      collide(P, 7);
      P.vx = P.vy = 0;
      P.gy = floorH(P.x, P.y);
      P.jz = P.jv = 0;
      P.crouch = false;
      P.fl = null;
      return;
    }
    const wet = swimAt(P.x, P.y),
      wade = !wet && rawWater(P.x, P.y) && groundH(P.x, P.y) < WATER_Y - 4;
    if (wet && !P.wet) {
      SFX.splash();
      burst(P.x, P.y, 16, { s: 90, up: 130, r: 4, c: ['#eafcff', '#caf0f8', '#fff'], g: 300, l: 0.8 });
    }
    P.wet = wet;
    if (wet) P.crouch = false;
    P.sprint = KEY.ShiftLeft || KEY.ShiftRight || TOUCH.sprint || (TOUCH.abs && KEY.Space);
    if (P.sprint && L && P.crouch && !P.cov) P.crouch = false;
    if (P.limp > 0 || P.crouch || P.guard) P.sprint = false;
    const air = (P.jz || 0) > 0.5,
      sp =
        (wet ? (P.sprint ? 104 : 62) : CAM.ads ? 80 : P.sprint ? 205 : 118) *
        (wade ? 0.6 : 1) *
        (P.crouch ? 0.5 : 1) *
        (P.limp > 0 ? 0.62 : 1) *
        (P.guard ? 0.7 : 1) *
        (P.mv || P.stag > 0 ? 0.35 : 1) * // feet planted during a blow
        (P.land > 0 ? 1 - 0.75 * (P.land / P.land0) : 1) * // knees bend after a jump
        (P.jw > 0 ? 0.6 : 1) *
        (P.special && P.who === 'cletus' ? 1.35 : 1) *
        (SET.lowgrav ? 1.1 : 1);
    // in the air you keep the speed you left the ground with and can barely steer
    const grip = air ? (L ? 0.9 : 0.15) : wet ? 3.5 : 14;
    P.vx = lerp(P.vx, ix * sp, 1 - Math.exp(-dt * grip));
    P.vy = lerp(P.vy, iy * sp, 1 - Math.exp(-dt * grip));
    {
      const h0 = floorH(P.x, P.y),
        up = wet ? 25 : 11, // you can pull yourself out of the water onto a dock
        nx = P.x + P.vx * dt,
        ny = P.y + P.vy * dt,
        ok = (x, y) => floorH(x, y) - h0 - (P.jz || 0) < up;
      if (ok(nx, ny)) {
        P.x = nx;
        P.y = ny;
      } else if (ok(nx, P.y)) P.x = nx;
      else if (ok(P.x, ny)) P.y = ny;
    }
    P.moving = Math.hypot(P.vx, P.vy) > 20;
    if (P.moving) {
      P.wk += (dt * Math.hypot(P.vx, P.vy)) / 17;
      if (P.fired <= 0 && !P.guard && !P.mv) P.a = Math.atan2(P.vy, P.vx);
    }
    if ((P.fired > 0 && !WPN[P.wp].mel) || (P.guard && !P.mv)) P.a = P.fa || P.aim;
    if (P.cov && P.moving && Math.cos(Math.atan2(P.vy, P.vx) - P.cov.a) < -0.5) {
      P.cov = null;
      P.crouch = false;
    }
    if (wet && P.moving) {
      P.stk = (P.stk || 0) - dt * (P.sprint ? 1.6 : 1);
      if (P.stk <= 0) {
        P.stk = 0.75;
        sfxAt('splash', P.x, P.y);
        const a = P.a + rnd(-0.5, 0.5);
        burst(P.x + Math.cos(a) * 14, P.y + Math.sin(a) * 14, 5, {
          s: 26,
          up: 46,
          r: 2.4,
          c: '#eafcff',
          g: 220,
          l: 0.6,
        });
      }
    }
    collide(P, 7);
    {
      const g = floorH(P.x, P.y);
      if (P.gy === undefined) P.gy = g;
      const dh = P.gy - g;
      if (dh > 3 && !(P.jz > 0)) {
        P.jz = dh;
        P.jv = 0;
      }
      P.gy = g;
      // Jumping: bend the knees (P.jw), push off, coast, land and absorb it (P.land). Real gravity would be 141
      // units a second squared; a bit more keeps it snappy. A standing jump clears about 60 cm.
      if (P.land > 0) P.land -= dt;
      if (P.jz > 0 || P.jv > 0) {
        P.jz = (P.jz || 0) + (P.jv || 0) * dt;
        P.jv = (P.jv || 0) - (SET.lowgrav ? 45 : 175) * dt;
        if (P.jz <= 0) {
          const v = -P.jv;
          P.jz = 0;
          P.jv = 0;
          if (!wet) {
            P.land = P.land0 = clamp(v / 210, 0.12, 0.6);
            sfxAt(v > 110 ? 'thud' : 'step', P.x, P.y);
            if (v > 40) burst(P.x, P.y, 4, { s: 40, up: 12, r: 4, c: '#cbbfa8', l: 0.4, gr: 12, a: 0.35 });
            if (v > 150 && !SET.lowgrav) {
              // more than about 4.5 metres hurts
              hurtP(Math.min(P.hp - 5, (v - 150) * 0.55));
              P.limp = 4;
              shake(5);
              if (v > 190) {
                P.down = 1;
                P.fall = 'front';
              }
            }
          }
        }
      } else if (P.jw > 0) {
        P.jw -= dt;
        if (P.jw <= 0) {
          const run = Math.hypot(P.vx, P.vy) > 150;
          P.jv = SET.lowgrav ? 92 : run ? 64 : 58;
          P.jz = 0.1;
          P.jrun = run;
          SFX.whoosh();
        }
      } else if (KEY.Space && !P.jl && !wet && !TOUCH.abs && !DLG.lock && !(P.land > 0.1) && !P.mv && !(P.stag > 0)) {
        P.jw = Math.hypot(P.vx, P.vy) > 150 ? 0.05 : 0.11;
        P.jl = 1;
        P.crouch = false;
        P.cov = null;
      }
      if (!KEY.Space) P.jl = 0;
    }
  }
  playerFire(dt);
}
function toggleSpecial() {
  if (P.special) {
    P.special = false;
    return;
  }
  if (P.sp < 15) {
    toast(CH[P.who].sp + ' is still recharging.');
    SFX.bad();
    return;
  }
  if (P.who === 'kyle' && !P.veh) {
    toast('Five-Star Drift needs a vehicle.');
    return;
  }
  P.special = true;
  SFX.special();
  G.flash = 0.3;
  G.flashCol = CH[P.who].c;
  bark(P.who, pick(BARK[P.who].special));
  if (P.who === 'cletus') {
    P.hp = Math.min(100, P.hp + 30);
  }
  hudDirty = true;
}
function switchChar(w, quiet) {
  if (P.who === w || P.dead) return;
  if (M.a && M.a.solo) {
    toast('This one is solo. No tagging in.');
    SFX.bad();
    return;
  }
  stowChar();
  P.who = w;
  SAVE.char = w;
  const c = SAVE.chars[w];
  P.hp = c.hp;
  P.armor = c.armor;
  P.sp = c.sp;
  P.special = false;
  if (!curList().includes(P.wp)) P.wp = 'fists';
  P.rl = P.limp = P.armT = P.land = 0;
  P.mv = P.fl = P.thr = null;
  P.crouch = false;
  P.inv = 0.8;
  hudDirty = true;
  for (const p of PED)
    if (p.kind === 'ally') {
      if (p.look === w) p.look = G.lastWho || 'brad';
    }
  G.lastWho = w;
  if (!quiet) {
    SFX.tag();
    G.flash = 0.35;
    G.flashCol = CH[w].c;
    burst(P.x, P.y - 20, 26, { s: 220, up: 160, r: 4, c: CONF, l: 0.9, g: 200 });
    banner(CH[w].s.toUpperCase(), 'tags in', CH[w].c);
    bark(w, pick(BARK[w].tag));
  }
}
function stowChar() {
  const c = SAVE.chars[P.who];
  c.hp = Math.max(25, P.hp);
  c.armor = P.armor;
  c.sp = P.sp;
  G.lastWho = P.who;
}
function playerDown() {
  if (P.dead) return;
  P.dead = true;
  P.special = false;
  SAVE.stats.burned++;
  Radio.crime('burn');
  SFX.fail();
  G.deadT = 0;
  if (P.veh) exitVeh(true);
  banner(
    'WASTED',
    pick([
      'You have been thoroughly sunburned.',
      'Your travel insurance does not cover this.',
      'A pigeon has already claimed your spot.',
    ]),
    '#ff2a85',
    4,
  );
}
function respawn() {
  P.dead = false;
  P.hp = 100;
  P.limp = P.armT = P.rl = P.jz = P.jv = 0;
  P.mv = P.fl = P.fall = P.wnd = P.thr = null;
  P.crouch = false;
  P.armor = 0;
  P.down = 0;
  P.inv = 3;
  HEAT.clear(true);
  const fee = Math.min(SAVE.cash, Math.round(SAVE.cash * 0.08));
  SAVE.cash -= fee;
  let b = SHOPLIST[0],
    d = 1e12;
  for (const s of SHOPLIST)
    if (s.t === 'cantina') {
      const q = dist(P.x, P.y, s.x, s.y);
      if (q < d) {
        d = q;
        b = s;
      }
    }
  P.x = b.x + 30;
  P.y = b.y + 26;
  P.vx = P.vy = P.kx = P.ky = 0;
  CAM.x = P.x;
  CAM.y = P.y;
  for (const p of PED) if (p.kind === 'foe' && !p.keep) p.gone = 1;
  if (fee) toast(`Someone dragged you to ${b.name}. The tab was $${fmt(fee)}.`);
  hudDirty = true;
}
