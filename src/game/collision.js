'use strict';
/* ---------- solid things: what blocks you is the same size as what you see ----------
   Everything is in world units (14.4 = 1 metre). People are upright capsules, vehicles are
   rotated boxes, buildings are boxes, street furniture is circles and rotated boxes. */
const BODY_R = 5.2, // a person's radius
  BODY_H = 26, // a person's height
  WATER_Y = -4, // sea level
  SWIM_Y = WATER_Y - 13; // where the feet hang while swimming; shallower than this and you wade

/* Street furniture. DCOL (models2d.js) holds the round parts, this holds the boxes: [centre x, centre z, half x, half z]. */
const DBOX = {
  stall_taco: [[0, -5, 27, 12]],
  stall_cantina: [[0, -5, 27, 12]],
  stall_ferre: [[0, -5, 27, 12]],
  cart: [[0, 0, 19, 11]],
  bench: [[0, -1, 16, 6]],
  umbrella: [[20, 4, 6, 16]],
};
// buildings whose walls stand outside or inside their ground plan: [sideways, front and back]
const BPAD = {
    tower: [14, 10],
    arena: [4, 4],
    lighthouse: [10, 10],
    yoga: [-10, -10],
    cathedral: [-10, 0],
    beachclub: [-8, -10],
  },
  NOPAD = [0, 0];
// light things stop people, but a car drives straight over them
const DLIGHT = { bench: 1, umbrella: 1, planter: 1 };
const decorAngle = (d) => (d.t.startsWith('stall') || d.t === 'bench' ? 0 : d.ph);
const decorScale = (d) => d.s * (0.88 + (d.v % 4) * 0.08);

/* push a circle out of a rotated box; returns [nx, ny, depth] or null */
function boxPush(px, py, r, bx, by, hx, hy, c, s) {
  const dx = px - bx,
    dy = py - by,
    u = dx * c + dy * s,
    w = -dx * s + dy * c;
  if (Math.abs(u) > hx + r || Math.abs(w) > hy + r) return null;
  const cu = clamp(u, -hx, hx),
    cw = clamp(w, -hy, hy);
  let nu = u - cu,
    nw = w - cw,
    d = Math.hypot(nu, nw),
    depth;
  if (d >= r) return null;
  if (d > 0.001) {
    nu /= d;
    nw /= d;
    depth = r - d;
  } else if (hx - Math.abs(u) < hy - Math.abs(w)) {
    nu = Math.sign(u) || 1;
    nw = 0;
    depth = hx - Math.abs(u) + r;
  } else {
    nu = 0;
    nw = Math.sign(w) || 1;
    depth = hy - Math.abs(w) + r;
  }
  return [nu * c - nw * s, nu * s + nw * c, depth];
}
/* vehicle size as drawn: the driving specs in VM run a little short, so read the real outline off the 3D model */
const VBOX = {};
function vehBox(k) {
  if (VBOX[k]) return VBOX[k];
  const m = VM[k],
    b = { l: m.l, w: m.w, top: m.top };
  if (!window.THREE || typeof vehGeo !== 'function') return b;
  let x = 0,
    z = 0,
    y = 0;
  for (const g of Object.values(vehGeo(k).g)) {
    const p = (g.attributes || (g.g && g.g.attributes) || {}).position;
    if (!p) continue;
    for (let i = 0; i < p.count; i++) {
      x = Math.max(x, Math.abs(p.getX(i)));
      y = Math.max(y, p.getY(i));
      z = Math.max(z, Math.abs(p.getZ(i)));
    }
  }
  // awnings, rotors and aerials stick out further than the body, so only trust a small correction sideways
  return (VBOX[k] = { l: clamp(x * 2, m.l, m.l + 8), w: clamp(z * 2, m.w, m.w + 6), top: clamp(y, m.top, m.top + 26) });
}
/* does a person-sized circle touch this vehicle? */
const vehPush = (v, x, y, r = BODY_R) =>
  boxPush(x, y, r, v.x, v.y, vehBox(v.m).l / 2, vehBox(v.m).w / 2, Math.cos(v.a), Math.sin(v.a));
const vehHigh = (v) => VM[v.m].fly && (v.gy || 0) - groundH(v.x, v.y, v.gy) > BODY_H;

function shove(o, nx, ny, d) {
  o.x += nx * d;
  o.y += ny * d;
  o.nx = nx;
  o.ny = ny;
}
/* keep a circle out of buildings and street furniture */
function collide(o, r, vehicle) {
  let hitB = null;
  // on a freeway, the lamps and roofs of the streets underneath are out of reach
  const up = o.gy > 45 && o.gy - fs(F.h, clamp(o.x, 1, W - 1), clamp(o.y, 1, H - 1)) > 45 && deckTop(o.x, o.y, o.gy) !== undefined;
  const R0 = r + 14;
  for (const [dx, dy] of [
    [0, 0],
    [R0, 0],
    [-R0, 0],
    [0, R0],
    [0, -R0],
  ])
    for (const b of bNear(o.x + dx, o.y + dy)) {
      if (b.flat || (up && b.H && (b.gy || 0) + b.H < o.gy - 2)) continue;
      const [ex, ey] = BPAD[b.kind] || NOPAD,
        p = boxPush(o.x, o.y, r, b.x + b.w / 2, b.y + b.d / 2, b.w / 2 + ex, b.d / 2 + ey, 1, 0);
      if (!p) continue;
      hitB = b;
      shove(o, ...p);
    }
  const m = 110, // biggest piece of furniture (a fountain)
    x0 = Math.floor((o.x - m) / BC),
    x1 = Math.floor((o.x + m) / BC),
    y0 = Math.floor((o.y - m) / BC),
    y1 = Math.floor((o.y + m) / BC);
  for (let yy = y0; yy <= y1; yy++)
    for (let xx = x0; xx <= x1; xx++) {
      const l = !up && dcells.get(yy * 1000 + xx);
      if (l)
        for (const d of l) {
          if (d.gone || (vehicle && DLIGHT[d.t])) continue;
          const R = DCOL[d.t],
            B = DBOX[d.t];
          if ((!R && !B) || Math.abs(o.x - d.x) > m || Math.abs(o.y - d.y) > m) continue;
          const k = decorScale(d);
          if (R) {
            const ex = o.x - d.x,
              ey = o.y - d.y,
              q = Math.hypot(ex, ey),
              mr = R * k + r;
            if (q < mr && q > 0.01) {
              shove(o, ex / q, ey / q, mr - q);
              hitB = hitB || d;
            }
          }
          if (B) {
            const a = decorAngle(d),
              c = Math.cos(a),
              s = Math.sin(a);
            for (const [bx, bz, hx, hz] of B) {
              // same rotation as the instanced mesh in plants.js
              const p = boxPush(
                o.x,
                o.y,
                r,
                d.x + (c * bx + s * bz) * k,
                d.y + (-s * bx + c * bz) * k,
                hx * k,
                hz * k,
                c,
                -s,
              );
              if (p) {
                shove(o, ...p);
                hitB = hitB || d;
              }
            }
          }
        }
    }
  const dk = deckCollide(o, r);
  hitB = hitB || dk;
  o.x = clamp(o.x, 40, W - 40);
  o.y = clamp(o.y, 40, H - 40);
  return hitB;
}

/* ground a person stands on, or the level they float at */
const swimAt = (x, y, from) => isWater(x, y, from) && groundH(x, y, from) < SWIM_Y;
const floorH = (x, y, from) => {
  const g = groundH(x, y, from);
  return g < SWIM_Y && isWater(x, y, from) ? SWIM_Y : g;
};
/* on different levels, such as one on a bridge and one under it */
const apart = (a, b) => Math.abs((a.gy || 0) - (b.gy || 0)) > 34;

/* ---------- people against people, people against vehicles ---------- */
const solidPed = (p) => !p.dead && !p.hid && !p.gone && !(p.down > 0);
function bodies() {
  const on = G.state === 'play' && !P.veh && !P.dead;
  for (const p of PED) p.gy = floorH(p.x, p.y, p.gy);
  const moved = new Set();
  const nudge = (o, nx, ny, d) => {
    o.x += nx * d;
    o.y += ny * d;
    moved.add(o);
  };
  // person to person
  for (let i = 0; i < PED.length; i++) {
    const a = PED[i];
    if (!solidPed(a)) continue;
    const ra = a.boss ? BODY_R * 1.22 : BODY_R;
    for (let j = i + 1; j < PED.length; j++) {
      const b = PED[j];
      if (Math.abs(a.x - b.x) > 14 || Math.abs(a.y - b.y) > 14 || !solidPed(b) || apart(a, b)) continue;
      const ex = b.x - a.x,
        ey = b.y - a.y,
        d = Math.hypot(ex, ey) || 0.01,
        o = ra + (b.boss ? BODY_R * 1.22 : BODY_R) - d;
      if (o <= 0) continue;
      const ka = a.still ? 0 : b.still ? 1 : 0.5;
      nudge(a, -ex / d, -ey / d, o * ka);
      nudge(b, ex / d, ey / d, o * (b.still ? 0 : 1 - ka));
    }
    if (on && !(P.down > 0)) {
      const ex = P.x - a.x,
        ey = P.y - a.y,
        d = Math.hypot(ex, ey) || 0.01,
        o = ra + BODY_R - d;
      if (o > 0 && (P.jz || 0) < BODY_H && !apart(P, a)) {
        const k = a.still || a.boss ? 1 : 0.55;
        nudge(P, ex / d, ey / d, o * k);
        nudge(a, -ex / d, -ey / d, o * (1 - k));
      }
    }
  }
  // targets you can shoot up are solid too
  if (on)
    for (const t of M.props)
      if (t.brk && !t.dead) {
        const ex = P.x - t.x,
          ey = P.y - t.y,
          d = Math.hypot(ex, ey) || 0.01;
        if (d < 12 + BODY_R) nudge(P, ex / d, ey / d, 12 + BODY_R - d);
      }
  // person to vehicle
  for (const v of VEH) {
    if (v.gone || v.sink > 0.6 || vehHigh(v)) continue;
    const m = VM[v.m],
      R = m.R + 8,
      mine = v === P.veh;
    const touch = (o, isP) => {
      if (Math.abs(o.x - v.x) > R || Math.abs(o.y - v.y) > R || apart(o, v)) return;
      if (isP && (P.jz || 0) > m.top) return;
      const q = vehPush(v, o.x, o.y);
      if (!q) return;
      if (o.kid) return kidDodge(o, v);
      const into = v.vx * q[0] + v.vy * q[1]; // how fast the vehicle is moving at the person
      if (into > 90 && !v.dead && !(isP ? P.inv > 0 : o.keepSafe || o.kid || o.kind === 'ally')) {
        const sp = Math.hypot(v.vx, v.vy),
          ang = Math.atan2(v.vy, v.vx);
        if (isP) {
          hurtP(Math.min(85, sp * 0.13 * (m.heavy || 1)));
          P.down = Math.max(P.down, 1.1);
          P.kx = Math.cos(ang) * Math.min(420, sp);
          P.ky = Math.sin(ang) * Math.min(420, sp);
        } else hurt(o, sp * 0.16 * (m.heavy || 1), mine ? 'p' : 'e', ang, 1.6);
        sfxAt('thud', v.x, v.y);
      }
      nudge(o, q[0], q[1], q[2]);
    };
    for (const p of PED) if (solidPed(p)) touch(p, false);
    if (on && !(P.down > 0)) touch(P, true);
  }
  for (const o of moved) collide(o, o === P ? 7 : 6);
}

/* ---------- ray and bullet tests ---------- */
const pedH = (p) => BODY_H * (p.boss ? 1.22 : 1);
/* does the segment a-b (at height h) pass through this vehicle's box? */
function vehHitAt(v, x, y, h, pad = 1) {
  const m = vehBox(v.m),
    g = (v.gy || 0) + (v.hz || 0);
  if (h < g - 2 || h > g + m.top + 2) return false;
  const dx = x - v.x,
    dy = y - v.y,
    c = Math.cos(v.a),
    s = Math.sin(v.a);
  return Math.abs(dx * c + dy * s) < m.l / 2 + pad && Math.abs(-dx * s + dy * c) < m.w / 2 + pad;
}
/* distance along a 3D ray to a person, or Infinity. o = origin, f = unit direction, both [x, height, y] */
function rayPed(o, f, p, r = BODY_R) {
  const ex = o[0] - p.x,
    ey = o[2] - p.y,
    a = f[0] * f[0] + f[2] * f[2];
  if (a < 1e-6) return Infinity;
  const b = ex * f[0] + ey * f[2],
    c = ex * ex + ey * ey - r * r,
    q = b * b - a * c;
  if (q < 0) return Infinity;
  const t = (-b - Math.sqrt(q)) / a;
  if (t < 0) return Infinity;
  const h = o[1] + f[1] * t,
    g = p.gy || 0;
  return h > g && h < g + pedH(p) ? t : Infinity;
}
function rayVeh(o, f, v) {
  const m = vehBox(v.m),
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    dx = o[0] - v.x,
    dy = o[2] - v.y,
    O = [dx * c + dy * s, o[1] - (v.gy || 0) - (v.hz || 0) - m.top / 2, -dx * s + dy * c],
    D2 = [f[0] * c + f[2] * s, f[1], -f[0] * s + f[2] * c],
    hs = [m.l / 2, m.top / 2, m.w / 2];
  let t0 = 0,
    t1 = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(D2[i]) < 1e-6) {
      if (Math.abs(O[i]) > hs[i]) return Infinity;
      continue;
    }
    const a = (-hs[i] - O[i]) / D2[i],
      b = (hs[i] - O[i]) / D2[i];
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  return t0 <= t1 && t0 > 0 ? t0 : Infinity;
}
