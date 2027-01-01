'use strict';
/* ---------- the sidewalk network ----------
   Every road with a pavement gets a walkable line on both sides. At junctions the lines meet at the corners and
   cross the road only at the crosswalks. Built once from the road graph, so new streets are picked up by themselves. */
const WALK = { n: null, key: new Map(), off: 16.5 };
function walkNet() {
  if (WALK.n) return WALK.n;
  const L = (WALK.n = []),
    painted = new Map();
  if (typeof XWALK !== 'undefined') for (const c of XWALK) painted.set(c.n + '_' + c.e, c);
  const link = (a, b, k, o = {}) => {
    a.l.push({ to: b.id, k, ...o });
    b.l.push({ to: a.id, k, ...o });
  };
  for (const n of N) {
    const arms = n.e.map((q) => E[q]).filter((e) => !e.dead);
    if (!arms.some((e) => e.side)) continue;
    const hw = Math.max(...arms.map((e) => e.hw)),
      junction = arms.length > 2,
      spokes = arms
        .map((e) => {
          const o = N[e.a === n.id ? e.b : e.a],
            l = e.len || 1;
          return { e, ux: (o.x - n.x) / l, uy: (o.y - n.y) / l };
        })
        .sort((a, b) => Math.atan2(a.uy, a.ux) - Math.atan2(b.uy, b.ux));
    for (const q of spokes) {
      if (!q.e.side) continue;
      const back = junction ? hw + 23 : 2;
      for (const s of [-1, 1]) {
        // s is the side seen from the junction looking down the road
        let pt = null;
        for (const off of [WALK.off, 20, 12]) {
          const w = (q.e.hw + off) * s,
            x = n.x + q.ux * back - q.uy * w,
            y = n.y + q.uy * back + q.ux * w;
          if (!isWater(x, y) && !solidAt(x, y, 5)) {
            pt = [x, y];
            break;
          }
        }
        if (!pt) continue;
        const o = { id: L.length, n: n.id, e: q.e, s, x: pt[0], y: pt[1], l: [] };
        L.push(o);
        WALK.key.set(n.id + '_' + q.e.id + '_' + s, o);
        q[s] = o;
      }
      if (junction && q[1] && q[-1])
        link(q[1], q[-1], 'cross', {
          x: n.x + q.ux * back,
          y: n.y + q.uy * back,
          ux: q.ux,
          uy: q.uy,
          hw: q.e.hw,
          c: painted.get(n.id + '_' + q.e.id),
        });
    }
    // round the corner to the next road
    for (let i = 0; i < spokes.length && spokes.length > 1; i++) {
      const a = spokes[i],
        b = spokes[(i + 1) % spokes.length];
      if (a !== b && a[1] && b[-1]) link(a[1], b[-1], 'corner');
    }
  }
  const clear = (a, b) => {
    const k = Math.ceil(dist(a.x, a.y, b.x, b.y) / 30);
    for (let i = 1; i < k; i++) {
      const x = lerp(a.x, b.x, i / k),
        y = lerp(a.y, b.y, i / k);
      if (isWater(x, y) || solidAt(x, y, 2)) return false;
    }
    return true;
  };
  for (const e of E) {
    if (e.dead || !e.side) continue;
    for (const s of [-1, 1]) {
      const a = WALK.key.get(e.a + '_' + e.id + '_' + s),
        b = WALK.key.get(e.b + '_' + e.id + '_' + -s);
      if (a && b && clear(a, b)) link(a, b, 'along');
    }
  }
  return L;
}
/* put someone on the network at the nearest stretch of sidewalk */
function walkJoin(p) {
  const L = walkNet(),
    i = roadInfo(p.x, p.y);
  let best = null,
    bd = 1e9;
  if (i && i.e.side)
    for (const n of [i.e.a, i.e.b])
      for (const s of [-1, 1]) {
        const o = WALK.key.get(n + '_' + i.e.id + '_' + s);
        if (!o || !o.l.length) continue;
        const a = N[i.e.a],
          b = N[i.e.b],
          side = Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) || 1,
          mine = (n === i.e.a ? s : -s) === side,
          d = dist(p.x, p.y, o.x, o.y) + (mine ? 0 : 5000) + rnd(300);
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
  if (!best)
    for (const o of L) {
      const d = dist(p.x, p.y, o.x, o.y);
      if (d < bd && o.l.length) {
        bd = d;
        best = o;
      }
    }
  if (!best || bd > 7000) return false;
  walkTo(p, best, null);
  return true;
}
function walkTo(p, o, via) {
  p.from = p.to;
  p.to = o.id;
  p.via = via;
  p.tx = o.x + rnd(-3, 3);
  p.ty = o.y + rnd(-3, 3);
  p.legT = 0;
}
/* choose the next stretch: towards the errand if there is one, never straight back */
function walkPick(p) {
  const o = walkNet()[p.to],
    g = p.goal;
  let best = null,
    bs = 1e9;
  p.been = [p.to, ...(p.been || [])].slice(0, 6);
  for (const l of o.l) {
    const t = WALK.n[l.to];
    let s = g ? dist(t.x, t.y, g.x, g.y) + rnd(90) : rnd(300);
    if (l.to === p.from) s += 2500;
    if (p.been.includes(l.to)) s += 900;
    if (l.k === 'cross') s += g ? 30 : 110;
    if (s < bs) {
      bs = s;
      best = l;
    }
  }
  return best;
}
/* is it safe to step out? People wait for the light, and for cars that would reach them before they are across */
function crossClear(l) {
  if (l.c && typeof sigWalk === 'function' && !sigWalk(l.c)) return false;
  for (const v of VEH) {
    const ox = l.x - v.x,
      oy = l.y - v.y;
    if (Math.abs(ox) > 560 || Math.abs(oy) > 560 || v.dead) continue;
    const sp = Math.hypot(v.vx, v.vy);
    if (sp < 45) continue;
    const f = (ox * v.vx + oy * v.vy) / sp,
      w = Math.abs(ox * v.vy - oy * v.vx) / sp;
    if (f > -10 && f < sp * 2.6 && w < l.hw + 12) return false;
  }
  return true;
}
