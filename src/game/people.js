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
  const p = mkPed(
    t.look,
    x,
    y,
    Object.assign(
      {
        kind: 'foe',
        type,
        wp: t.w,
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
function collide(o, r) {
  let hitB = null;
  for (const [dx, dy] of [
    [0, 0],
    [r, 0],
    [-r, 0],
    [0, r],
    [0, -r],
  ])
    for (const b of bNear(o.x + dx, o.y + dy)) {
      if (b.flat) continue;
      const cx = clamp(o.x, b.x, b.x + b.w),
        cy = clamp(o.y, b.y, b.y + b.d);
      let ex = o.x - cx,
        ey = o.y - cy,
        d = Math.hypot(ex, ey);
      if (d >= r) continue;
      hitB = b;
      if (d > 0.01) {
        ex /= d;
        ey /= d;
        o.x += ex * (r - d);
        o.y += ey * (r - d);
        o.nx = ex;
        o.ny = ey;
      } else {
        const l = o.x - b.x,
          R = b.x + b.w - o.x,
          t = o.y - b.y,
          B = b.y + b.d - o.y,
          m = Math.min(l, R, t, B);
        if (m === l) {
          o.x = b.x - r;
          o.nx = -1;
          o.ny = 0;
        } else if (m === R) {
          o.x = b.x + b.w + r;
          o.nx = 1;
          o.ny = 0;
        } else if (m === t) {
          o.y = b.y - r;
          o.nx = 0;
          o.ny = -1;
        } else {
          o.y = b.y + b.d + r;
          o.nx = 0;
          o.ny = 1;
        }
      }
    }
  const gx = Math.floor(o.x / BC),
    gy = Math.floor(o.y / BC);
  for (let yy = gy - (o.y % BC < 60 ? 1 : 0); yy <= gy + (o.y % BC > 340 ? 1 : 0); yy++)
    for (let xx = gx - (o.x % BC < 60 ? 1 : 0); xx <= gx + (o.x % BC > 340 ? 1 : 0); xx++) {
      const l = dcells.get(yy * 1000 + xx);
      if (l)
        for (const d of l) {
          const R = DCOL[d.t];
          if (!R) continue;
          const ex = o.x - d.x,
            ey = o.y - (d.y - (d.t === 'fountain' || d.t === 'kiosk' ? 12 : 2)),
            q = Math.hypot(ex, ey),
            mr = R * d.s + r * 0.8;
          if (q < mr && q > 0.01) {
            o.x += (ex / q) * (mr - q);
            o.y += (ey / q) * (mr - q);
            o.nx = ex / q;
            o.ny = ey / q;
            hitB = hitB || d;
          }
        }
    }
  o.x = clamp(o.x, 40, W - 40);
  o.y = clamp(o.y, 40, H - 40);
  return hitB;
}
function panic(x, y, r) {
  for (const p of PED)
    if (p.kind === 'ped' && !p.keep && dist(x, y, p.x, p.y) < r && p.st !== 'flee') {
      p.st = 'flee';
      p.ft = rnd(4, 8);
      p.fa = Math.atan2(p.y - y, p.x - x) + rnd(-0.5, 0.5);
    }
}
function hurt(p, dmg, own, ang = 0, knock = 0) {
  if (p.dead || p.inv) return;
  p.hp -= dmg;
  p.shot = 0.12;
  if (own === 'p') {
    burst(p.x, p.y - 20, 5, { s: 90, up: 60, r: 3, c: ['#ff2a85', '#ffb800', '#fff'], l: 0.4 });
    if (p.guard) alertGuards();
    if (p.kind === 'ped') {
      crime(4);
      panic(p.x, p.y, 360);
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
    if (own === 'p') {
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
}
function drop(p) {
  const r = rnd();
  PICKS.push({
    k: r < 0.36 ? 'cash' : r < 0.7 ? 'ammo' : r < 0.93 ? 'hp' : 'elote',
    x: p.x + rnd(-14, 14),
    y: p.y + rnd(-8, 8),
    t: 0,
    v: rint(20, 90),
  });
}
function hurtP(dmg, x, y) {
  if (P.inv > 0 || P.dead || SET.god || G.state !== 'play') return;
  dmg *= D().dmg;
  if (P.special && P.who === 'cletus') dmg *= 0.1;
  if (P.armor > 0) {
    const a = Math.min(P.armor, dmg * 0.7);
    P.armor -= a;
    dmg -= a;
  }
  P.hp -= dmg;
  P.shot = 0.15;
  P.lh = G.rt;
  G.hurt = 1;
  hudDirty = true;
  M.dmg = (M.dmg || 0) + dmg;
  if (rnd() < 0.4) SFX.hurt();
  shake(2);
  if (P.hp <= 0) playerDown();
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
  G.crime = Math.min(330, (G.crime || 0) + n * D().heat);
  HEAT.recalc();
}
