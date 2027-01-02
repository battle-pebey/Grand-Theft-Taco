'use strict';
/* ---------- people AI ---------- */
/* what one enemy bullet does to you. Their guns differ in rhythm and reach, not in how unfair they are */
const FOE_DMG = { pistol: 5, smg: 3, rifle: 4, shotgun: 4, heavy: 4, sniper: 14 };
const foeCat = (p) => WPN[p.wp].cat;
function shootAt(p, tx, ty, vx, vy) {
  const w = WPN[p.wp],
    shot = w.cat === 'shotgun';
  const d = dist(p.x, p.y, tx, ty),
    la = d / 1100;
  let a = Math.atan2(ty + vy * la * 0.8 - p.y, tx + vx * la * 0.8 - p.x);
  const acc = (p.cop ? 1 : 0.95) * BAL.acc * (p.blind > 0 ? 0.1 : 1) * (p.armT > 0 ? 0.35 : 1),
    s = (0.3 - 0.2 * clamp(acc, 0, 1.2)) * (P.special && P.who === 'brad' ? 1.5 : 1) * (P.veh ? 1 : ON_FOOT_SPREAD);
  a += rnd(-s, s);
  p.a = a;
  fireBullet(
    p.x,
    p.y,
    a,
    { sp: 1000, spr: shot ? 0.07 : 0.025, life: 0.66, n2: shot ? 5 : 1, rc: w.rc, cat: w.cat, noshell: w.noshell },
    'e',
    { dmg: FOE_DMG[w.cat] || 4, h: (p.gy || 0) + 20, to: playerTarget(), who: p },
  );
  gunAt(p.wp, p.x, p.y);
  p.fired = 0.4;
  p.rec = 1;
}
const ATK = { n: 0 };
setInterval(() => {
  ATK.n = 0;
}, 900);
function pedUpd(p, dt) {
  if (p.shot > 0) p.shot -= dt;
  if (p.mel > 0) p.mel -= dt;
  if (p.fired > 0) p.fired -= dt;
  if (p.rec > 0) p.rec -= dt * 7;
  if (p.armT > 0) p.armT -= dt;
  p.guardUp = false;
  if (p.kind !== 'ped' && p.hitT > 0) p.hitT -= dt;
  if (p.kx || p.ky) {
    p.x += p.kx * dt;
    p.y += p.ky * dt;
    p.kx *= Math.exp(-dt * 6);
    p.ky *= Math.exp(-dt * 6);
    collide(p, 7);
  }
  if (p.dead) {
    p.dt += dt;
    if (p.dt > 9 && !p.keepB) p.gone = 1;
    return;
  }
  if (p.down > 0) {
    p.down -= dt;
    if (p.groan !== undefined && (p.groan -= dt) < 0) {
      p.groan = rnd(2.5, 4.5);
      sayK(p, 'down', 2);
    }
    if (p.down <= 0) {
      p.fall = null;
      p.groan = undefined;
    }
    return;
  }
  if (p.stag > 0) {
    p.moving = 0;
    return;
  }
  if (p.blind > 0) {
    p.blind -= dt;
    if (rnd() < 0.2) part(p.x, p.y - 40, { c: '#ffef9f', r: 3, l: 0.5, g: 100 });
    p.x += rnd(-40, 40) * dt * 2;
    p.y += rnd(-40, 40) * dt * 2;
    p.pose = 'u';
    p.wk += dt * 5;
    if (p.kind === 'ped') return;
  }
  let mx = 0,
    my = 0,
    sp = p.sp,
    cw;
  const dP = dist(p.x, p.y, P.x, P.y);
  p.pose = null;
  if (p.kind === 'ped') {
    if (p.owner) return talkUpd(p, dt); // wants their car back: theft.js moves them
    if (p.still) {
      if (p.dance) {
        p.wk += dt * 7;
        p.moving = 1;
        p.a = p.a0 + Math.sin(G.t * 3 + p.x) * 0.6;
      } else p.moving = 0;
      return;
    }
    const go = lifeUpd(p, dt, dP); // pedestrians.js
    if (!go) {
      p.moving = 0;
      p.spd = 0;
      if (p.la !== undefined) p.a += angDiff(p.a, p.la) * (1 - Math.exp(-dt * 8));
      return;
    }
    [mx, my, sp] = go;
  } else if (p.kind === 'ally') {
    if (P.veh && dP < 150 && !VM[P.veh.m].bike) {
      p.hid = true;
    }
    if (p.hid) {
      if (!P.veh) {
        p.hid = false;
        const [x, y] = freeSpot(P.x, P.y, 60);
        p.x = x;
        p.y = y;
      } else {
        p.x = P.x;
        p.y = P.y;
        return;
      }
    }
    if (dP > 900) {
      const [x, y] = freeSpot(P.x, P.y, 120);
      p.x = x;
      p.y = y;
    }
    let t = null,
      bd = 460;
    for (const q of PED)
      if (q.kind === 'foe' && !q.dead && !q.guard) {
        const d = dist(p.x, p.y, q.x, q.y);
        if (d < bd) {
          bd = d;
          t = q;
        }
      }
    p.cd -= dt;
    if (t) {
      const a = Math.atan2(t.y - p.y, t.x - p.x);
      p.a = a;
      p.pose = 'a';
      if (p.cd < 0 && losClear(p.x, p.y, t.x, t.y)) {
        p.cd = rnd(0.5, 0.9);
        fireBullet(p.x, p.y, a + rnd(-0.05, 0.05), WPN.pistol, 'p', {
          dmg: 9,
          who: p,
          h: (p.gy || 0) + 20,
          to: bodyTarget(t),
        });
        gunAt('pistol', p.x, p.y);
      }
      if (bd < 150) {
        mx = -Math.cos(a);
        my = -Math.sin(a);
      }
    }
    if (dP > 130 && (!t || dP > 330)) {
      const a = Math.atan2(P.y - p.y, P.x - p.x);
      mx = Math.cos(a);
      my = Math.sin(a);
      sp = dP > 240 ? 205 : 120;
    }
  } else if (p.guard && !p.alert) {
    p.gt = (p.gt || rnd(3)) - dt;
    if (p.gt < 0) {
      p.gt = rnd(1.6, 3.4);
      p.gs = !p.gs;
      if (p.gs) p.ga = Math.atan2(p.hy - p.y, p.hx - p.x) + rnd(-1, 1);
      else p.lk = p.a + rnd(-1.6, 1.6);
    }
    if (p.gs) {
      mx = Math.cos(p.ga);
      my = Math.sin(p.ga);
      sp = 46;
    } else if (p.lk !== undefined) p.a += angDiff(p.a, p.lk) * dt * 2;
    const seeR = P.veh ? 300 : 210;
    if (
      dP < seeR &&
      (dP < 44 || Math.abs(angDiff(p.a, Math.atan2(P.y - p.y, P.x - p.x))) < 0.55) &&
      losClear(p.x, p.y, P.x, P.y)
    ) {
      p.sus = (p.sus || 0) + dt * (P.sprint ? 2.4 : 1.5);
      if (p.sus > 0.6) {
        alertGuards();
      }
    } else p.sus = Math.max(0, (p.sus || 0) - dt);
  } else {
    // hostile
    if (p.leave) {
      const a = Math.atan2(p.y - P.y, p.x - P.x);
      mx = Math.cos(a);
      my = Math.sin(a);
      if (dP > 800) p.gone = 1;
    } else if (p.wait && dP > (p.wait === true ? 520 : p.wait)) {
      p.moving = 0;
      p.a += Math.sin(G.t + p.x) * dt * 0.4;
      return;
    } else if (p.cop && !p.mis && (cw = copFoot(p, dt))) {
      [mx, my, sp] = cw; // searching, or running back to the car
    } else {
      p.wait = 0;
      const a = Math.atan2(P.y - p.y, P.x - p.x),
        mel = WPN[p.wp].mel,
        reach = P.veh ? !!vehPush(P.veh, p.x, p.y, 15) && !vehHigh(P.veh) : dP < (p.boss ? 28 : 24) + (p.near ? 3 : 0),
        see = losClear(p.x, p.y, P.x, P.y);
      p.cd -= dt;
      // once close enough they stay put until you are clearly further away, instead of starting and stopping
      if (p.rng === undefined) p.rng = rnd(90);
      const R = mel ? (reach ? 1e9 : 0) : (foeCat(p) === 'shotgun' ? 130 : 210 + p.rng) + (p.near ? 24 : 0);
      p.near = mel ? reach : dP <= R;
      p.backed = dP < (p.backed ? 125 : 100);
      p.a = a;
      p.guardUp = mel && dP < 130 && !P.veh;
      const flying = P.veh && VM[P.veh.m].fly;
      if (dP > R || !see) {
        mx = Math.cos(a);
        my = Math.sin(a);
        if (!see || solidAt(p.x + mx * 24, p.y + my * 24, 8)) {
          p.av = (p.av || 0) - dt;
          if (p.av <= 0) {
            p.av = rnd(0.7, 1.5);
            p.str = -p.str;
          }
          const b = a + p.str * 1.25;
          mx = Math.cos(b);
          my = Math.sin(b);
        }
      } else if (!mel) {
        p.sT = (p.sT || 0) - dt;
        if (p.sT < 0) {
          p.sT = rnd(0.8, 2);
          p.str = pick([-1, 0, 1]);
        }
        const b = a + (PI / 2) * p.str;
        if (p.str) {
          mx = Math.cos(b) * 0.6;
          my = Math.sin(b) * 0.6;
        }
        if (p.backed) {
          mx -= Math.cos(a);
          my -= Math.sin(a);
        }
      }
      if (p.boss && p.wp !== 'fists' && dP < 430) p.pose = 'a';
      if (P.dead || DLG.cut) {
      } else if (mel) {
        if (reach && p.cd < 0 && !P.veh) {
          if (npcSwing(p, P)) p.cd = rnd(0.55, 1.15);
        } else if (P.veh && reach && p.cd < 0) {
          p.cd = 0.9;
          p.mel = 0.2;
          hurtVeh(P.veh, 3, 'e');
          sfxAt('thud', p.x, p.y);
        }
      } else if (see && dP < (p.boss ? 520 : 430)) {
        p.pose = 'a';
        if (p.cd < 0 && (p.boss || p.burst > 0 || ATK.n < 3)) {
          if (!p.boss && p.burst <= 0) {
            ATK.n++;
          }
          const auto = WPN[p.wp].auto;
          if (p.burst <= 0) p.burst = auto ? rint(3, 6) : foeCat(p) === 'shotgun' ? 1 : rint(1, 3);
          shootAt(p, P.x, P.y, P.vx, P.vy);
          p.burst--;
          p.cd = p.burst > 0 ? (auto ? 0.1 : 0.28) : rnd(1, 2.1) / (p.boss ? 1.15 : 1);
          if (p.rk && rnd() < 0.16) lob('rocket', p.x, p.y, a, 'e', { dmg: 60, h: (p.gy || 0) + 20 });
        }
      }
    }
  }
  p.moving = mx || my ? 1 : 0;
  if (p.limp > 0) {
    p.limp -= dt;
    sp *= 0.5;
  }
  p.spd = p.moving ? sp : 0;
  if (p.moving) {
    if (p.stare) p.a += angDiff(p.a, p.la) * (1 - Math.exp(-dt * 12));
    else if (p.kind !== 'foe' || (p.guard && !p.alert)) p.a = Math.atan2(my, mx);
    const nx = p.x + mx * sp * dt,
      ny = p.y + my * sp * dt;
    if (p.kind === 'ped' || !isWater(nx, ny, p.gy) || isWater(p.x, p.y, p.gy)) {
      p.x = nx;
      p.y = ny;
    }
    p.wk += (dt * sp) / 17;
    collide(p, 7);
  }
}
function alertGuards() {
  let any = false;
  for (const p of PED)
    if (p.guard && !p.alert && !p.dead) {
      p.alert = 1;
      any = true;
      txtPop(p.x, p.y, '!', '#ff3355');
    }
  if (any) {
    SFX.heat();
    if (M.a) M.alerted = M.seen = true;
  }
}
/* ---------- population ---------- */
let popT = 0;
function populate() {
  const q = Q(),
    cx = CAM.x,
    cy = CAM.y,
    rg = regionAt(cx, cy).id,
    dens = { pd: 1, sc: 1, tr: 0.35, ls: 0.3, sm: 0.22, vc: 1.1 }[rg] * (M.a && M.a.quiet ? 0.3 : 1);
  let nc = 0,
    np = 0;
  for (const v of VEH) if (v.d && v.d.t === 'traffic') nc++;
  for (const p of PED) if (p.kind === 'ped' && !p.keep && !p.kid) np++;
  if (nc < q.car * Math.max(0.35, dens)) {
    const n = (() => {
      for (let i = 0; i < 12; i++) {
        const n = SPAWNN[Math.floor(rnd(SPAWNN.length))],
          d = dist(n.x, n.y, cx, cy);
        if (d > 760 && d < 1700 && !VEH.some((v) => dist(v.x, v.y, n.x, n.y) < 150)) return n;
      }
    })();
    if (n) {
      const e = E[pick(n.e.filter((k) => E[k].drive && (!E[k].one || E[k].a === n.id)))],
        o = e.a === n.id ? e.b : e.a,
        a = Math.atan2(N[o].y - n.y, N[o].x - n.x);
      const m = trafficPick(rg),
        on = n.sig ? Math.min(170, e.len * 0.5) : 0, // never in the middle of a junction with lights
        x = n.x + Math.cos(a) * on,
        y = n.y + Math.sin(a) * on;
      mkVeh(m, x - Math.sin(a) * laneOf({}, e), y + Math.cos(a) * laneOf({}, e), a, {
        gy: n.dk ? n.z : groundH(x, y, fs(F.h, x, y) + 4), // under a freeway means under it
        d: { t: 'traffic', from: n.id, to: o },
        vx: Math.cos(a) * 120,
        vy: Math.sin(a) * 120,
      });
    }
  }
  if (np < q.ped * dens) {
    for (let i = 0; i < 14; i++) {
      const a = rnd(TAU),
        d = rnd(520, 1050),
        x = cx + Math.cos(a) * d,
        y = cy + Math.sin(a) * d,
        ri = roadInfo(x, y);
      if (!ri || !ri.e.side || ri.d < 4 || ri.d > 26 || rawWater(x, y) || solidAt(x, y, 12)) continue;
      spawnPerson(x, y, rg);
      break;
    }
  }
  for (const v of VEH)
    if (!v.keep && v !== P.veh && dist(v.x, v.y, cx, cy) > (v.cop || v.dead ? 1700 : 2000)) v.gone = 1;
  for (const p of PED) if (!p.keep && p.kind !== 'ally' && dist(p.x, p.y, cx, cy) > 1500) p.gone = 1;
  parkUpd();
  streetParking();
}
