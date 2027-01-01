'use strict';
/* ---------- vehicles ---------- */
/* A vehicle needs a height before the first frame. Without one the camera got a NaN height from it and the
   screen stayed black for good, which is what happened whenever a mission handed you a vehicle. */
function restVeh(v) {
  const n = v.gy === undefined && N.find((q) => q.dk && Math.abs(q.x - v.x) < 90 && Math.abs(q.y - v.y) < 90); // on a freeway
  v.gy = VM[v.m].boat && rawWater(v.x, v.y) ? WATER_Y : groundH(v.x, v.y, n ? n.z : v.gy);
  v.vh = v.pt = v.rl = 0;
}
function mkVeh(m, x, y, a = 0, o = {}) {
  const M2 = VM[m];
  const v = Object.assign(
    {
      m,
      x,
      y,
      a,
      vx: 0,
      vy: 0,
      hp: M2.hp,
      col: pick(M2.cols),
      z: 0,
      slip: 0,
      thr: 0,
      st: 0,
      hb: 0,
      stuck: 0,
      d: null,
      cd: 0,
    },
    o,
  );
  restVeh(v);
  VEH.push(v);
  return v;
}
function hurtVeh(v, dmg, own) {
  if (v.dead || v.inv || VM[v.m].rail || (M.st && M.st.k === 'speed' && v === P.veh && own !== 'x')) return;
  if (v === P.veh && (SET.god || (P.special && P.who === 'kyle' && own !== 'p'))) return;
  if (v === P.veh) dmg *= BAL.veh * (own === 'e' && v.mission ? 0.45 : own === 'e' ? 0.7 : 1);
  v.hp -= dmg;
  v.flash = 0.08;
  if (own === 'p' && v.d && v.d.t === 'traffic') {
    crime(3);
    v.d.rush = 4;
  }
  if (v.hp <= 0) {
    if (v === P.veh && !v.burn) {
      v.burn = 1.6;
      toast('Get out! It is about to blow!');
      return;
    }
    wreck(v, own);
  }
}
function wreck(v, own = 'e') {
  if (v.dead) return;
  v.dead = true;
  v.dt = 0;
  v.d = null;
  v.siren = false;
  if (P.veh === v) {
    exitVeh(true);
    hurtP(35);
  }
  explode(v.x, v.y, 120, 110, own === 'p' ? 'p' : 'e', { wreck: 1 });
  v.ocol = v.col;
  v.col = '#3a3438';
  if (M.a) M.onWreck(v, own);
}
function spawnNode(r0, r1) {
  for (let i = 0; i < 30; i++) {
    const n = SPAWNN[Math.floor(rnd(SPAWNN.length))],
      d = dist(n.x, n.y, P.x, P.y);
    if (d > r0 && d < r1 && !VEH.some((v) => dist(v.x, v.y, n.x, n.y) < 130)) return n;
  }
  return null;
}
const PARK = [];
function parkSetup() {
  const p = (m, k, dx, dy, a = 0) => PARK.push({ m, x: PLACES[k].x + dx, y: PLACES[k].y + dy, a });
  p('sport', 'villa', 150, 40);
  p('scooter', 'abuela', 70, 20);
  p('airboat', 'swamp', 160, 230, 0);
  p('pickup', 'compound', 90, 10);
  p('vocho', 'arena', 150, 24);
  p('lowrider', 'gym', 120, 22);
  p('atv', 'beach', 0, 0);
  p('biplane', 'airstrip', 160, 40, 0);
  p('dirtbike', 'trainyard', 90, 0);
  p('tacotruck', 'abuela', 190, 26);
  p('heli', 'base', 150, 20);
  p('bestia', 'hacienda', 120, 10);
  for (const [k, m] of [
    ['marina', 'jetski'],
    ['pierA', 'jetski'],
    ['marina', 'speedboat'],
    ['cargodock', 'speedboat'],
  ])
    p(m, k, m === 'jetski' ? 90 : -120, 110 + (m === 'jetski' ? 0 : 30), 0);
  p('sport', 'resort', 140, 24);
  p('taxi', 'plaza', 220, 130);
  p('suv', 'border', 100, 20);
  p('dirtbike', 'canyon', 50, 0);
}
function parkUpd() {
  for (const q of PARK) {
    const d = dist(q.x, q.y, P.x, P.y);
    if (
      d < 1500 &&
      d > (q.once ? 700 : 0) &&
      (!q.v || !VEH.includes(q.v) || dist(q.v.x, q.v.y, q.x, q.y) > 900) &&
      !VEH.some((v) => dist(v.x, v.y, q.x, q.y) < 60)
    ) {
      q.v = mkVeh(q.m, q.x, q.y, q.a, { parked: 1 });
      q.once = 1;
    }
  }
}
/* AI steering: v.d = {t:traffic|chase|flee|route|air|sea,...} */
function pickNext(v, from, to, mode) {
  const n = N[to];
  const opts = [];
  for (const q of n.e) {
    const e = E[q];
    if (!e.drive || e.dead || (e.one && e.a !== to)) continue;
    const o = e.a === to ? e.b : e.a;
    if (o === from && n.e.length > 1) continue;
    opts.push(o);
  }
  if (!opts.length) return from;
  if (mode === 'chase') {
    let b = opts[0];
    for (const q of n.e) {
      const o = E[q].a === to ? E[q].b : E[q].a;
      if (!(E[q].one && E[q].a !== to) && CHF[o] < CHF[b]) b = o;
    }
    return b;
  }
  if (mode === 'flee') {
    return opts.sort((a, b) => score(b) - score(a))[0];
  }
  return pick(opts);
  function score(o) {
    return dist(N[o].x, N[o].y, P.x, P.y) + rnd(160) + (N[o].e.length < 2 ? -900 : 0);
  }
}
let CHF = null,
  chT = 0;
function aiDrive(v, dt) {
  const d = v.d,
    m = VM[v.m];
  let tx, ty, want;
  const sp = Math.hypot(v.vx, v.vy);
  if (d.t === 'speed') return speederUpd(v, dt); // drivers.js
  if (d.t === 'wait') {
    v.thr = 0;
    v.hb = 1;
    return;
  }
  if (v.cop && (d.t === 'chase' || d.t === 'air')) {
    [tx, ty, want] = copDrive(v, dt, sp);
    if (!v.d) return; // the crew just got out
  } else if (d.t === 'air' || d.t === 'sea') {
    let gx = P.x,
      gy = P.y;
    if (d.pts) {
      const q = d.pts[d.i % d.pts.length];
      gx = q[0];
      gy = q[1];
      if (dist(v.x, v.y, gx, gy) < 160) {
        d.i = (d.i || 0) + 1;
        if (d.i >= d.pts.length && d.once) {
          d.arr = 1;
        }
      }
    } else if (d.away) {
      const a = Math.atan2(v.y - P.y, v.x - P.x);
      gx = v.x + Math.cos(a) * 400;
      gy = v.y + Math.sin(a) * 400;
    } else {
      d.o = (d.o || rnd(TAU)) + dt * 0.5;
      gx += Math.cos(d.o) * 280;
      gy += Math.sin(d.o) * 220;
    }
    want = d.sp || m.mx * 0.72;
    tx = gx;
    ty = gy;
  } else {
    if (d.t === 'chase' && (dist(v.x, v.y, P.x, P.y) < 300 || m.boat)) {
      tx = P.x + P.vx * 0.3;
      ty = P.y + P.vy * 0.3;
      want = P.veh ? m.mx * 0.95 : dist(v.x, v.y, P.x, P.y) > 150 ? 220 : 0;
    } else {
      if (d.to === undefined) {
        const n = nearestNode(v.x, v.y, true, v.gy);
        d.from = n.id;
        d.to = pickNext(v, -1, n.id, d.t);
        if (dist(v.x, v.y, n.x, n.y) > 120)
          ((d.to = n.id),
            (d.from = N[n.id].e.length ? (E[N[n.id].e[0]].a === n.id ? E[N[n.id].e[0]].b : E[N[n.id].e[0]].a) : n.id));
      }
      let A = N[d.from],
        B = N[d.to];
      const L = dist(A.x, A.y, B.x, B.y) || 1,
        ux = (B.x - A.x) / L,
        uy = (B.y - A.y) / L;
      const pr = (v.x - A.x) * ux + (v.y - A.y) * uy;
      const e = E[A.e.find((q) => E[q].a === d.to || E[q].b === d.to)];
      if (!d.ln) d.ln = rint(1, 3);
      const lane = e && e.dk ? (e.t === 'fwy' ? (d.ln - 2) * 52 : 0) : (e ? e.hw : 60) * (d.t === 'traffic' ? 0.46 : 0.3);
      if (pr > L - (42 + sp * 0.13)) {
        if (d.t === 'route') {
          d.pi = (d.pi || 0) + 1;
          if (d.pi >= d.path.length - 1) {
            if (d.loop) {
              d.pi = 0;
            } else {
              d.t = 'wait';
              d.arr = 1;
              return;
            }
          }
          d.from = d.path[d.pi].id;
          d.to = d.path[d.pi + 1] ? d.path[d.pi + 1].id : d.from;
        } else {
          const nx = pickNext(v, d.from, d.to, d.t);
          d.from = d.to;
          d.to = nx;
        }
        return;
      }
      const la = clamp(pr + 50 + sp * 0.22, 0, L);
      tx = A.x + ux * la - uy * lane;
      ty = A.y + uy * la + ux * lane;
      want =
        d.sp ||
        (d.t === 'traffic'
          ? d.rush > 0
            ? 420
            : e && e.t === 'fwy'
              ? 480 - d.ln * 40
              : e && (e.t === 'hwy' || e.t === 'ramp')
              ? 270
              : 170
          : d.t === 'flee'
            ? m.mx * 0.74
            : m.mx * 0.74);
      if (d.rush) d.rush = Math.max(0, d.rush - dt);
      if (d.t === 'traffic' && !(d.rush > 0)) want = Math.min(want, sigLimit(e, d.to, L - pr));
      if (L - pr < 150 && d.t === 'traffic' && !(e && e.t === 'fwy') && B.e.length > 2) want = Math.min(want, 130);
    }
  }
  const da = angDiff(v.a, Math.atan2(ty - v.y, tx - v.x));
  v.st = clamp(da * 2.6, -1, 1);
  if (Math.abs(da) > 0.9) want = Math.min(want, 130);
  if (d.t === 'traffic' || d.polite) {
    const fx = Math.cos(v.a),
      fy = Math.sin(v.a),
      look = 50 + sp * 0.45;
    const chk = (o) => {
      if (apart(o, v)) return;
      const ox = o.x - v.x,
        oy = o.y - v.y,
        f = ox * fx + oy * fy;
      if (f > 8 && f < look + m.l / 2 && Math.abs(-ox * fy + oy * fx) < 26) {
        want = Math.min(want, Math.max(0, (f - m.l / 2 - 34) * 2));
        return true;
      }
    };
    for (const o of VEH) if (o !== v && Math.abs(o.x - v.x) < 240 && Math.abs(o.y - v.y) < 240) chk(o);
    if (!P.veh && chk(P) && rnd() < 0.01) sfxAt('horn', v.x, v.y);
    for (const o of PED) if (!o.dead && Math.abs(o.x - v.x) < 120 && Math.abs(o.y - v.y) < 120) chk(o);
    if (d.t === 'traffic') want = driverMind(v, dt, want, sp);
  }
  v.thr = clamp((want - sp) / 60, -1, 1);
  v.hb = 0;
  if (want <= 0 && sp < 30) {
    v.vx *= 0.8;
    v.vy *= 0.8;
    v.thr = 0;
  }
  if (sp < 16 && want > 60 && d.t !== 'air') {
    v.stuck += dt;
    if (v.stuck > 1.3) {
      v.rev = 0.9;
      v.stuck = 0;
      v.sc = (v.sc || 0) + 1;
      if (v.sc > 3 && dist(v.x, v.y, CAM.x, CAM.y) > 1000 && d.t === 'traffic') v.gone = 1;
    }
  } else if (sp > 60) v.stuck = 0;
  if (v.rev > 0) {
    v.rev -= dt;
    v.thr = -1;
    v.st = -v.st;
  }
}
function vehPhys(v, dt) {
  const m = VM[v.m];
  if (m.rail) return;
  const c = Math.cos(v.a),
    s = Math.sin(v.a);
  if (m.heli && !v.dead && v === P.veh) {
    v.vx += (v.ix || 0) * m.acc * 1.9 * dt;
    v.vy += (v.iy || 0) * m.acc * 1.9 * dt;
  }
  let f = v.vx * c + v.vy * s,
    l = -v.vx * s + v.vy * c;
  const wet = rawWater(v.x, v.y);
  let mx = m.mx,
    acc = m.acc;
  if (m.fly) {
    v.z = lerp(v.z, v === P.veh || v.d ? 92 : 0, 1 - Math.exp(-dt * 2.4));
  } else {
    if (!m.boat) {
      const rd = roadAt(v.x, v.y, 0, v.gy);
      if (!rd) {
        mx *= m.bike || m.k === 'atv' || m.k === 'bestia' ? 0.86 : 0.68;
      } else if (rd.t === 'dirt' && !m.bike) mx *= 0.88;
    } else if (!wet) {
      if (m.amph) mx *= 0.72;
      else mx *= 0.05;
    }
  }
  if (v.nitro > 0) {
    mx *= 1.5;
    acc *= 2.2;
    v.nitro -= dt;
    if (rnd() < 0.8)
      part(v.x - c * m.l * 0.5, v.y - s * m.l * 0.5, {
        c: pick(['#00f0ff', '#fff', '#ffb800']),
        r: 6,
        l: 0.3,
        glow: 1,
        z: 8,
        gr: -10,
      });
  }
  if (v.cop && v.boost) {
    mx *= v.boost;
    acc *= v.boost * 1.15;
  }
  if (v === P.veh && P.who === 'kyle') {
    mx *= 1.06;
  }
  if (v.dead) {
    f *= Math.exp(-dt * 3);
    l *= Math.exp(-dt * 5);
  } else {
    if (v.thr > 0) f += acc * v.thr * dt * (f < 0 ? 2.2 : 1);
    else if (v.thr < 0) f += (f > 0 ? acc * 1.9 : acc * 0.6) * v.thr * dt;
    else f *= Math.exp(-dt * (m.boat ? 0.5 : 0.9));
    if (f > mx) f = lerp(f, mx, 1 - Math.exp(-dt * 3));
    if (f < -mx * 0.35) f = -mx * 0.35;
    if (v.hb) f *= Math.exp(-dt * 1.1);
    const tr = (m.heavy ? 2.1 : m.bike ? 3.5 : 2.9) * (v.hb ? 1.45 : 1) * (m.k === 'tank' ? 0.6 : 1);
    v.a +=
      v.st * tr * dt * clamp(f / (m.boat || m.fly ? 150 : 130), -1, 1) * (1 - 0.3 * clamp(Math.abs(f) / 900, 0, 1));
  }
  const g = v.hb
    ? 1.5
    : m.heli && v === P.veh
      ? 0.9
      : m.grip * (P.special && P.who === 'kyle' && v === P.veh ? 1.5 : 1);
  l *= Math.exp(-dt * g);
  v.slip = Math.abs(l);
  const c2 = Math.cos(v.a),
    s2 = Math.sin(v.a);
  v.vx = f * c2 - l * s2;
  v.vy = f * s2 + l * c2;
  v.f = f;
  if (m.heli && v === P.veh) {
    v.vx *= Math.exp(-dt * 0.3);
  }
  if (v.hop > 0) {
    v.hop -= dt * 2.4;
    v.hz = Math.sin(Math.max(0, v.hop) * PI) * (SET.lowgrav ? 60 : 20);
  } else v.hz = 0;
  if (SET.lowgrav && !m.fly && Math.abs(f) > 420 && v === P.veh && !(v.hop > 0) && rnd() < 0.01) v.hop = 1;
  if (m.fly) {
    v.x += v.vx * dt;
    v.y += v.vy * dt;
    v.x = clamp(v.x, 60, W - 60);
    v.y = clamp(v.y, 60, H - 60);
    if (v.z < 30 && !v.d && v !== P.veh) collide(v, m.w * 0.4, 1);
    return;
  }
  if (!m.boat) {
    const g0 = v.gy === undefined ? groundH(v.x, v.y) : v.gy,
      k = m.l * 0.45,
      g1 = groundH(v.x + Math.cos(v.a) * k * Math.sign(v.f || 1), v.y + Math.sin(v.a) * k * Math.sign(v.f || 1), v.gy);
    if (g1 - g0 > 17 && !(v.air > 0.05)) {
      v.x -= v.vx * dt * 1.2;
      v.y -= v.vy * dt * 1.2;
      const s = Math.hypot(v.vx, v.vy);
      v.vx *= -0.25;
      v.vy *= -0.25;
      if (s > 130) impact(v, s * 0.7);
    }
  }
  // hull collision
  const r = m.w * 0.5,
    off = m.l * 0.5 - r,
    pts = off > 8 ? [-off, off] : [0],
    sp0 = Math.hypot(v.vx, v.vy);
  let h = null;
  // move in steps shorter than the car is wide, so a fast car cannot jump through a wall
  const n = Math.max(1, Math.ceil((sp0 * dt) / (r * 0.8)));
  for (let k = 0; k < n && !h; k++) {
    v.x += (v.vx * dt) / n;
    v.y += (v.vy * dt) / n;
    for (const o of pts) {
      const q = { x: v.x + c2 * o, y: v.y + s2 * o, gy: v.gy };
      const ox = q.x,
        oy = q.y;
      if (collide(q, r, 1)) {
        v.x += q.x - ox;
        v.y += q.y - oy;
        h = q;
      }
    }
  }
  if (m.boat && !m.amph) {
    const q = [v.x + c2 * off, v.y + s2 * off];
    if (!rawWater(q[0], q[1])) {
      v.vx *= Math.exp(-dt * 9);
      v.vy *= Math.exp(-dt * 9);
      if (!rawWater(v.x, v.y)) {
        v.x -= v.vx * dt * 1.2;
        v.y -= v.vy * dt * 1.2;
      }
    }
  }
  if (h && h.nx !== undefined) {
    const vn = v.vx * h.nx + v.vy * h.ny;
    if (vn < 0) {
      v.vx -= 1.25 * vn * h.nx;
      v.vy -= 1.25 * vn * h.ny;
      if (-vn > 130) {
        impact(v, -vn);
      }
    }
  }
  if (!m.boat && wet && !roadAt(v.x, v.y, 6, v.gy) && !(v.gy > 12) && !v.dead) {
    v.sink = (v.sink || 0) + dt;
    v.vx *= Math.exp(-dt * 3);
    v.vy *= Math.exp(-dt * 3);
    if (v.sink > 0.25 && v.sink - dt <= 0.25) {
      sfxAt('splash', v.x, v.y);
      burst(v.x, v.y, 14, { s: 140, up: 160, r: 5, c: ['#caf0f8', '#fff'], g: 300 });
    }
    if (v.sink > 1.6) {
      if (v.mission) {
        const n = nearestNode(v.x, v.y, true, v.gy);
        v.x = n.x;
        v.y = n.y;
        v.gy = undefined;
        restVeh(v);
        v.vx = v.vy = 0;
        v.sink = 0;
        if (v === P.veh) {
          P.x = v.x;
          P.y = v.y;
          CAM.x = v.x;
          CAM.y = v.y;
          toast('A fisherman pulled you out. He is still laughing.');
        }
        return;
      }
      if (v === P.veh) {
        exitVeh(true);
        toast('That vehicle is now a reef. You can swim.');
      }
      v.gone = 1;
      if (M.a) M.onWreck(v, 'e');
    }
  } else v.sink = 0;
  if (Q().skid && !m.boat && v.slip > 85 && dist(v.x, v.y, CAM.x, CAM.y) < 900) {
    for (const k of [-1, 1])
      SKID.push({
        x: v.x - c2 * m.l * 0.3 - s2 * k * m.w * 0.4,
        y: v.y - s2 * m.l * 0.3 + c2 * k * m.w * 0.4,
        a: v.a,
        t: 9,
      });
    if (SKID.length > 520) SKID.splice(0, SKID.length - 520);
    if (rnd() < 0.35) part(v.x - c2 * m.l * 0.4, v.y - s2 * m.l * 0.4, { c: '#e8dcc8', r: 7, l: 0.5, a: 0.4, gr: 14 });
  } else if (!m.boat && sp0 > 220 && rnd() < 0.14 && !roadAt(v.x, v.y) && dist(v.x, v.y, CAM.x, CAM.y) < 900)
    part(v.x - c2 * m.l * 0.4, v.y - s2 * m.l * 0.4, {
      c: regionAt(v.x, v.y).id === 'tr' ? '#d0764a' : '#d9c49a',
      r: 8,
      l: 0.7,
      a: 0.45,
      gr: 16,
    });
  if (m.boat && wet && sp0 > 90 && rnd() < 0.6)
    for (const k of [-1, 1])
      part(v.x - c2 * m.l * 0.35 - s2 * k * m.w * 0.4, v.y - s2 * m.l * 0.35 + c2 * k * m.w * 0.4, {
        c: '#eafcff',
        r: 5,
        l: 0.8,
        a: 0.8,
        gr: 9,
        vx: -s2 * k * 30,
        vy: c2 * k * 30,
      });
}
function impact(v, s) {
  const near = dist(v.x, v.y, CAM.x, CAM.y) < 800;
  if (near) SFX.crash(clamp(s / 500, 0.15, 1));
  if (v === P.veh) {
    shake(s / 60);
    if (s > 420) Radio.crime('crash');
    if (M.a && M.a.fragile && s > 190) {
      M.a.frag = (M.a.frag || 0) + s / 16;
    }
  }
  hurtVeh(v, Math.max(0, s - (v === P.veh ? 260 : 150)) * (v === P.veh ? 0.05 : 0.09), 'e');
  if (near) burst(v.x, v.y, 5, { s: 140, up: 80, r: 3, c: ['#ffd166', '#fff', '#c0c7cf'], l: 0.35 });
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
      const dx = b.x - a.x,
        dy = b.y - a.y,
        R = A.R + B.R;
      if (Math.abs(dx) > R || Math.abs(dy) > R || apart(a, b)) continue;
      const oa = A.l * 0.5 - A.w * 0.5,
        ob = B.l * 0.5 - B.w * 0.5;
      for (const p of oa > 8 ? [-oa, 0, oa] : [0])
        for (const q of ob > 8 ? [-ob, 0, ob] : [0]) {
          const ax = a.x + Math.cos(a.a) * p,
            ay = a.y + Math.sin(a.a) * p,
            bx = b.x + Math.cos(b.a) * q,
            by = b.y + Math.sin(b.a) * q;
          let ex = bx - ax,
            ey = by - ay,
            d = Math.hypot(ex, ey),
            mr = (A.w + B.w) * 0.5;
          if (d < mr && d > 0.01) {
            ex /= d;
            ey /= d;
            const ma = A.rail ? 1e6 : (A.heavy || 1) * (A.bike ? 0.5 : 1),
              mb = B.rail ? 1e6 : (B.heavy || 1) * (B.bike ? 0.5 : 1),
              o = mr - d;
            a.x -= (ex * o * mb) / (ma + mb);
            a.y -= (ey * o * mb) / (ma + mb);
            b.x += (ex * o * ma) / (ma + mb);
            b.y += (ey * o * ma) / (ma + mb);
            const rv = (b.vx - a.vx) * ex + (b.vy - a.vy) * ey;
            if (rv < 0) {
              const J = (-1.3 * rv) / (1 / ma + 1 / mb);
              a.vx -= (J / ma) * ex;
              a.vy -= (J / ma) * ey;
              b.vx += (J / mb) * ex;
              b.vy += (J / mb) * ey;
              if (-rv > 120) {
                const s = -rv;
                const pa = a === P.veh,
                  pb = b === P.veh;
                impact(pa ? a : b, s * (pa ? mb / (ma + mb) : ma / (ma + mb)) * 1.4);
                const o2 = pa ? b : a;
                if (pa || pb) {
                  hurtVeh(o2, Math.max(0, s - 110) * 0.22 * ((pa ? A.heavy : B.heavy) || 1) ** 0.5, 'p');
                  if (o2.cop && Math.hypot(P.vx, P.vy) > Math.hypot(o2.vx, o2.vy) + 60) crime(2);
                }
              }
            }
          }
        }
    }
  }
}
/* ---------- enter / exit ---------- */
function enterVeh(v) {
  if (v.dead) return;
  if (v.d && v.d.t === 'traffic') {
    const p = mkPed('civ' + rint(0, 13), v.x - Math.sin(v.a) * 34, v.y + Math.cos(v.a) * 34, {
      st: 'flee',
      ft: 6,
      fa: rnd(TAU),
    });
    txtPop(p.x, p.y, pick(['My car!', 'Hey! HEY!', 'I still owe money on that!', 'Thief!']), '#ffe14d');
    crime(9);
    SAVE.stats.stolen++;
    Radio.crime('steal', VM[v.m].n);
  } else if (!v.own && v.parked && !v.taken) {
    v.taken = 1;
    SAVE.stats.stolen++;
  }
  if (v.cop) {
    crime(12);
    v.cop = false;
    v.siren = false;
  }
  v.d = null;
  v.crew = 0;
  v.parked = 0;
  v.block = 0;
  P.veh = v;
  v.tmp = 0;
  SFX.thud();
  if (VM[v.m].k === 'tacotruck') SFX.jingle();
  const nm = VM[v.m].n;
  toast(
    nm +
      (VM[v.m].nitro
        ? '  ·  X for nitro'
        : VM[v.m].hop
          ? '  ·  X for hydraulics'
          : VM[v.m].mg
            ? '  ·  click to fire guns'
            : ''),
  );
  if (SET.station) ticker(STN[SET.station].n, STN[SET.station].tag);
  hudDirty = true;
}
function exitVeh(force) {
  const v = P.veh;
  if (!v) return;
  const m = VM[v.m];
  if (!force && Math.hypot(v.vx, v.vy) > 260 && !m.fly) {
    toast('Slow down first. You are not that kind of flexible.');
    return;
  }
  if (!force && m.fly && (solidAt(v.x, v.y, 10) || isWater(v.x, v.y))) {
    toast('Find open ground before you hop out.');
    return;
  }
  P.veh = null;
  const side = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ].map(([a, b]) => ({
    x: v.x + Math.sin(v.a) * a * (m.w / 2 + 16) + Math.cos(v.a) * b * (m.l / 2 + 16),
    y: v.y - Math.cos(v.a) * a * (m.w / 2 + 16) + Math.sin(v.a) * b * (m.l / 2 + 16),
  }));
  let q =
    side.find(
      (s) =>
        !solidAt(s.x, s.y, 12) && !isWater(s.x, s.y) && !VEH.some((o) => o !== v && !o.gone && vehPush(o, s.x, s.y)),
    ) ||
    side.find((s) => !solidAt(s.x, s.y, 12) && !isWater(s.x, s.y)) ||
    side.find((s) => !solidAt(s.x, s.y, 10)) ||
    side[0];
  P.x = q.x;
  P.y = q.y;
  P.gy = groundH(q.x, q.y, v.gy);
  P.vx = P.vy = 0;
  if (m.fly) {
    v.vx *= 0.2;
    v.vy *= 0.2;
  }
  SFX.thud();
  hudDirty = true;
}
