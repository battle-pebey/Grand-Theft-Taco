'use strict';
/* ---------- master update ---------- */
const purge = (a) => {
  for (let i = a.length - 1; i >= 0; i--) if (a[i].gone) a.splice(i, 1);
};
function worldUpd(dt, pdt) {
  chT -= dt;
  if (chT < 0 || !CHF) {
    chT = 1;
    CHF = pathField(P.x, P.y);
  }
  if (G.state === 'play') playerUpd(pdt);
  for (const v of VEH) {
    if (v.flash > 0) v.flash -= dt;
    const mine = v === P.veh;
    if (v.d && !v.dead && !mine) aiDrive(v, dt);
    else if (!mine && !v.dead) {
      v.thr = 0;
      v.st = 0;
      if (!VM[v.m].rail) {
        v.vx *= Math.exp(-dt * 1.4);
        v.vy *= Math.exp(-dt * 1.4);
      }
    }
    vehPhys(v, mine ? pdt : dt);
    if (v.dead) {
      v.dt += dt;
      if (rnd() < 0.2)
        part(v.x, v.y - 10, { c: pick(['#2b2330', '#ff7a1a', '#6b6470']), r: 8, l: 1, gr: 10, a: 0.6, vz: 50 });
      if (v.dt > 14) v.gone = 1;
      continue;
    }
    if (v.d && (v.cop || v.foe) && G.state === 'play' && !P.dead && !DLG.cut) {
      v.cd -= dt;
      const d = dist(v.x, v.y, P.x, P.y);
      if (v.blind > 0) v.blind -= dt;
      else if (v.cd < 0 && d < 460 && (VM[v.m].fly || losClear(v.x, v.y, P.x, P.y))) {
        const a = Math.atan2(P.y + P.vy * 0.2 - v.y, P.x + P.vx * 0.2 - v.x);
        if (VM[v.m].cannon) {
          v.cd = 3.2;
          lob('rocket', v.x, v.y, a, 'e', { dmg: 70, h: (v.gy || 0) + VM[v.m].top * 0.8 });
          sfxAt('boom', v.x, v.y);
        } else if (HEAT.lv > 1 || v.foe) {
          const mg = VM[v.m].mg;
          v.bn = (v.bn || 0) + 1;
          v.cd = v.bn % 5 ? (mg ? 0.12 : 0.3) : rnd(1, 2);
          const s = (0.26 - 0.15 * clamp(BAL.acc, 0, 1.2)) * (P.veh ? 1 : ON_FOOT_SPREAD);
          fireBullet(v.x, v.y, a + rnd(-s, s), { sp: 850, spr: 0.02, life: 0.62 }, 'e', {
            dmg: 5,
            h: (v.gy || 0) + VM[v.m].top * 0.6,
            to: playerTarget(),
          });
          sfxAt('smg', v.x, v.y);
        }
      }
      if (v.crew > 0 && v.cop && !P.veh && d < 230 && !VM[v.m].boat) {
        const t = v.m === 'police' ? 'cop1' : v.m === 'federal' ? 'cop2' : 'cop3';
        for (let i = 0; i < Math.min(2, v.crew); i++) {
          const [x, y] = freeSpot(v.x, v.y, 50);
          mkFoe(t, x, y);
        }
        v.crew = 0;
        v.d = null;
        v.siren = true;
      }
    }
  }
  vehPairs();
  for (const v of VEH) vehAlt(v, v === P.veh ? pdt : dt);
  crowdUpd(dt);
  for (const p of PED) pedUpd(p, dt);
  bodies();
  bulUpd(dt);
  HEAT.upd(dt);
  for (let i = FIRES.length - 1; i >= 0; i--) {
    const f = FIRES[i];
    f.t -= dt;
    if (rnd() < 0.8 * Q().part)
      part(f.x + rnd(-f.r, f.r) * 0.7, f.y + rnd(-f.r, f.r) * 0.5, {
        c: pick(['#00c2ff', '#5bc0be', '#ffb800', '#ff7a1a']),
        r: rnd(5, 11),
        l: 0.5,
        vz: 60,
        glow: 1,
        gr: -8,
      });
    for (const p of PED) if (!p.dead && p.kind !== 'ally' && dist(f.x, f.y, p.x, p.y) < f.r) hurt(p, 34 * dt, f.own);
    for (const v of VEH) if (dist(f.x, f.y, v.x, v.y) < f.r + 16 && v !== P.veh) hurtVeh(v, 60 * dt, f.own);
    if (!P.veh && dist(f.x, f.y, P.x, P.y) < f.r * 0.8) hurtP(14 * dt);
    if (f.t <= 0) FIRES.splice(i, 1);
  }
  for (let i = PICKS.length - 1; i >= 0; i--) {
    const k = PICKS[i];
    k.t += dt;
    if (dist(k.x, k.y, P.x, P.y) < (P.veh ? 46 : 28) && G.state === 'play') {
      PICKS.splice(i, 1);
      if (k.k === 'cash') {
        SAVE.cash += k.v;
        txtPop(k.x, k.y, '+$' + k.v, '#7CFF6B');
        SFX.coin();
      } else if (k.k === 'ammo') {
        const w = pick(ammoDrops()) || 'pistol';
        SAVE.ammo[w] = Math.min(WPN[w].max, SAVE.ammo[w] + { pistol: 18, smg: 30 }[w]);
        txtPop(k.x, k.y, WPN[w].n, '#ffb800');
        SFX.tick();
      } else if (k.k === 'hp') {
        P.hp = Math.min(100, P.hp + 25);
        txtPop(k.x, k.y, '+25', '#ff5a6e');
        SFX.heal();
      } else if (k.k === 'elote') {
        SAVE.ammo.elote = Math.min(15, SAVE.ammo.elote + 1);
        txtPop(k.x, k.y, 'Elote!', '#ffd93d');
        SFX.tick();
      }
      hudDirty = true;
    } else if (k.t > 40) PICKS.splice(i, 1);
  }
  popT -= dt;
  if (popT < 0) {
    popT = 0.22;
    populate();
  }
  purge(VEH);
  purge(PED);
  if (P.dead) {
    G.deadT += G.rdt;
    if (G.deadT > 3.4) {
      if (M.a) M.fail('You went down.');
      else respawn();
    }
  }
}
function fxUpd(dt) {
  for (let i = PRT.length - 1; i >= 0; i--) {
    const p = PRT[i];
    p.t += dt;
    if (p.t > p.l) {
      PRT.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vz -= p.g * dt;
    p.z += p.vz * dt;
    if (p.z < 0) {
      p.z = 0;
      p.vz *= -0.3;
      p.vx *= 0.6;
    }
    p.r = Math.max(0.3, p.r + p.gr * dt);
  }
  for (let i = RING.length - 1; i >= 0; i--) {
    RING[i].t += dt * 2.4;
    if (RING[i].t > 1) RING.splice(i, 1);
  }
  for (let i = SKID.length - 1; i >= 0; i--) {
    SKID[i].t -= dt;
    if (SKID[i].t < 0) SKID.splice(i, 1);
  }
  G.shake *= Math.exp(-dt * 6);
  if (G.hurt > 0) G.hurt -= dt * 2;
  if (G.flash > 0) G.flash -= dt;
}
