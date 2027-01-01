'use strict';
/* ---------- particles ---------- */
function part(x, y, o) {
  const cap = 700 * Q().part;
  if (PRT.length > cap) PRT.shift();
  PRT.push(Object.assign({ x, y, z: 0, vx: 0, vy: 0, vz: 0, t: 0, l: 0.6, r: 4, c: '#fff', g: 0, gr: 0, a: 1 }, o));
}
function burst(x, y, n, o) {
  n = Math.ceil(n * Q().part);
  for (let i = 0; i < n; i++) {
    const a = rnd(TAU),
      s = rnd(0.3, 1) * (o.s || 120);
    part(
      x,
      y,
      Object.assign({}, o, {
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s * 0.7,
        vz: rnd(0, o.up || 80),
        c: Array.isArray(o.c) ? pick(o.c) : o.c,
        l: (o.l || 0.6) * rnd(0.6, 1.2),
        r: (o.r || 4) * rnd(0.6, 1.3),
      }),
    );
  }
}
const CONF = ['#ff2a85', '#00f0ff', '#ffb800', '#7CFF6B', '#fff'];
function txtPop(x, y, t, c = '#fff') {
  part(x, y, { txt: t, c, l: 1.1, vz: 42, z: 40 });
}
function shake(v) {
  G.shake = Math.min(26, G.shake + (v * SET.shake) / 100);
}
function explode(x, y, r = 130, dmg = 120, own = 'p', o = {}) {
  sfxAt('boom', x, y);
  if (dist(x, y, CAM.x, CAM.y) < 1000) shake(14);
  RING.push({ x, y, t: 0, r });
  burst(x, y, 22, { s: 260, up: 170, r: 11, c: ['#ffb800', '#ff7a1a', '#fff3b0', '#e4002b'], l: 0.7, glow: 1, gr: -6 });
  burst(x, y, 12, { s: 120, up: 120, r: 15, c: ['#4a4152', '#2b2330'], l: 1.3, gr: 10, a: 0.7 });
  if (o.conf) burst(x, y, 40, { s: 300, up: 260, r: 4, c: CONF, l: 1.6, g: 240 });
  for (const v of [...VEH]) {
    const d = dist(x, y, v.x, v.y);
    if (d < r + 20 && !v.dead)
      hurtVeh(
        v,
        dmg * (1 - d / (r + 40)) * (v === P.veh ? (own === 'x' || o.wreck ? 0.12 : 0.4) : own === 'p' ? 1.4 : 1),
        own,
      );
    if (d < r && !VM[v.m].rail) {
      const a = Math.atan2(v.y - y, v.x - x);
      v.vx += Math.cos(a) * 200;
      v.vy += Math.sin(a) * 200;
    }
  }
  for (const p of [...PED]) {
    const d = dist(x, y, p.x, p.y);
    if (d < r) hurt(p, dmg * (1 - d / (r + 30)), own, Math.atan2(p.y - y, p.x - x), 1);
  }
  if (own === 'p' && !o.safe)
    for (const t of [...M.props]) if (t.brk && !t.dead && dist(x, y, t.x, t.y) < r) propHit(t, dmg);
  const d = dist(x, y, P.x, P.y);
  if (d < r && !P.veh && !(own === 'p' && o.safe))
    hurtP(dmg * (o.wreck ? 0.2 : own === 'p' ? 0.16 : 0.4) * (1 - d / r), x, y);
  panic(x, y, 600);
  SAVE.stats.boom++;
  if (own === 'p') {
    crime(14);
    Radio.crime('boom');
  }
}
