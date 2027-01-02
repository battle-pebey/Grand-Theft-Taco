'use strict';
/* ---------- people ---------- */
function mkPed(look, x, y, o = {}) {
  const p = Object.assign(
    {
      kind: 'ped',
      look,
      x,
      y,
      a: PI / 2,
      hp: 40,
      wk: rnd(4),
      sp: rnd(19, 26),
      st: 'walk',
      cd: rnd(1),
      down: 0,
      blind: 0,
      mel: 0,
      shot: 0,
    },
    o,
  );
  PED.push(p);
  return p;
}
function mkFoe(type, x, y, o = {}) {
  const t = FOE[type];
  const arms = (t.cop ? COP_ARMS[type] : ARMS[t.w]) || [t.w],
    w = rnd() < 0.45 ? t.w : pick(arms);
  const p = mkPed(
    t.look,
    x,
    y,
    Object.assign(
      {
        kind: 'foe',
        type,
        wp: w,
        sp: t.sp * 0.86,
        hp: t.hp * (t.nk ? 1 : hpK()),
        cop: t.cop,
        nk: t.nk,
        st: 'fight',
        str: rnd() < 0.5 ? 1 : -1,
        burst: 0,
      },
      o,
    ),
  );
  p.mhp = p.hp;
  return p;
}
function freeSpot(x, y, r = 90, water) {
  for (let i = 0; i < 40; i++) {
    const a = rnd(TAU),
      d = rnd(r * 0.3, r) * (1 + i * 0.02),
      X = x + Math.cos(a) * d,
      Y = y + Math.sin(a) * d;
    if (X < 60 || Y < 60 || X > W - 60 || Y > H - 60) continue;
    if (!solidAt(X, Y, 16) && (water ? rawWater(X, Y) : !isWater(X, Y))) return [X, Y];
  }
  return [x, y];
}
function panic(x, y, r) {
  for (const p of PED)
    if (p.kind === 'ped' && !p.keep && dist(x, y, p.x, p.y) < r && p.st !== 'flee') {
      if (p.kid || p.still) continue;
      if (rnd() < 0.3) sayK(p, 'scream', 2);
      runFrom(p, x, y, rnd(4, 8));
    }
}
/* zone: 'head', 'arm' or 'leg'; anything else counts as the torso. What a wound does to people is in pedestrians.js. */
function hurt(p, dmg, own, ang = 0, knock = 0, zone) {
  if (p.dead || p.inv || p.kid) return;
  p.hp -= dmg * (zone === 'head' && p.boss ? 1.6 : ZONE[zone] || 1);
  // bleeding goes on every frame: only the end of it is an event
  if (own !== 'bleed' || p.hp <= 0) woundOf(p, dmg, own, zone, knock);
  if (own === 'p') {
    if (p.guard) alertGuards();
    if (p.kind === 'ped') {
      if (!p.began) crime(4); // hitting back when they swung first is self-defence
      if (WPN[P.wp].mel && !P.veh) onlookers(p);
      else panic(p.x, p.y, 360);
    } else if (p.cop) crime(6);
  }
  if (knock) {
    p.down = Math.max(p.down, 1.1 * knock);
    p.kx = Math.cos(ang) * 170;
    p.ky = Math.sin(ang) * 170;
  }
  if (p.hp <= 0) {
    p.dead = true;
    p.dt = 0;
    p.down = 99;
    p.kx = Math.cos(ang) * 200;
    p.ky = Math.sin(ang) * 200;
    if (own === 'p' || own === 'bleed') {
      P.sp = Math.min(100, P.sp + 8);
      if (p.kind === 'foe') {
        SAVE.stats.sicarios++;
        Radio.crime('kill');
        if (!p.boss && rnd() < 0.75) drop(p);
        if (p.cop) crime(14);
      } else if (p.kind === 'ped') crime(16);
    }
    if (M.a) M.onKill(p);
  }
  if (own !== 'bleed') hitBack(p, own, zone);
}
const ammoDrops = () => WORD.filter((w) => WPN[w].dmg && !WPN[w].mel && SAVE.own[w]);
function drop(p) {
  const r = rnd();
  PICKS.push({
    k: r < 0.36 || (r < 0.7 && !ammoDrops().length) ? 'cash' : r < 0.7 ? 'ammo' : r < 0.93 ? 'hp' : 'elote',
    x: p.x + rnd(-14, 14),
    y: p.y + rnd(-8, 8),
    t: 0,
    v: rint(20, 90),
  });
}
/* (x, y) = where it came from, zone = what it hit. A vest only covers the torso; a leg wound slows you down for a
   while and an arm wound spoils your aim. */
function hurtP(dmg, x, y, zone, hit = { kind: 'bruise' }) {
  if (P.inv > 0 || P.dead || SET.god || G.state !== 'play') return;
  dmg *= BAL.dmg * ({ head: 2.2, arm: 0.7, leg: 0.75 }[zone] || 1);
  if (P.special && P.who === 'cletus') dmg *= 0.1;
  if (P.armor > 0 && (!zone || zone === 'torso')) {
    const a = Math.min(P.armor, dmg * 0.7);
    P.armor -= a;
    dmg -= a;
  }
  P.hp -= dmg;
  P.lh = G.rt;
  G.hurt = 1;
  hudDirty = true;
  M.dmg = (M.dmg || 0) + dmg;
  if (zone === 'leg') P.limp = 3.5;
  if (zone === 'arm') P.armT = 4;
  if (x !== undefined && zone && !P.veh) {
    const a = Math.atan2(P.y - y, P.x - x);
    if (!P.mv && P.fl === null) flinch(P, zone, a, 0.2);
    if (dmg > 2) gore(P, zone, a, hit.kind === 'bruise' ? 4 : dmg * 1.5, P.x, P.y, undefined, hit);
  }
  if (rnd() < 0.4) SFX.hurt();
  shake(2);
  if (P.hp <= 0) {
    P.fall = P.fall || pick(['back', 'front', 'knees', 'side']);
    playerDown();
  }
}
function crime(n) {
  if (M.a && M.a.noheat) return;
  if (G.state !== 'play') return;
  let seen = n > 13;
  if (!seen)
    for (const p of PED)
      if ((p.kind === 'ped' || p.cop) && !p.dead && dist(p.x, p.y, P.x, P.y) < 420) {
        seen = true;
        break;
      }
  if (!seen) return;
  G.crime = Math.min(HEAT.cap, (G.crime || 0) + n * BAL.heat);
  HEAT.recalc();
}
