'use strict';
/* =====================================================================
   HOW ORDINARY PEOPLE DRIVE
   A car in traffic plans its next turn early, signals, slows down for the bend and follows a smooth line through the
   junction. It keeps a few seconds behind the car in front, stops at the line for a red light, lets crossing and
   oncoming cars go first, and drives round something that blocks the lane. About one driver in fourteen is a maniac
   who does none of that. What a driver thinks of the player (honking, rage) is in drivers.js.
   v.d = { t: 'traffic', from, to, nx: node after that, ln: freeway lane, way: the line being followed, rush: fleeing }
   Along that line: s = distance, sideways + is to the right. 14.4 units are a metre.
   ===================================================================== */
const WILD = 0.07; // share of maniacs
const TOWN = { street: 170, ave: 190, cob: 120, dirt: 140, hwy: 270, ramp: 230 };
function styleOf(v) {
  if (v.sty) return v.sty;
  const m = VM[v.m],
    wild = v.wild === undefined ? !(m.heavy > 1) && !v.cop && rnd() < WILD : v.wild;
  v.wild = wild;
  if (wild) v.drvMe = { ...driverOf(v).me, temper: 'hot' };
  return (v.sty = wild
    ? { wild, pace: rnd(1.6, 1.95), gap: 0.3, near: 9, acc: 190, brk: 210, lat: 210 }
    : { wild, pace: rnd(0.9, 1.08), gap: rnd(1, 1.6), near: rnd(16, 24), acc: rnd(48, 66), brk: 75, lat: rnd(68, 86) });
}
/* somebody running for their life drives like this for a moment */
const FLEE = { wild: false, flee: true, pace: 1, gap: 0.45, near: 12, acc: 160, brk: 170, lat: 170 };

const edgeTo = (a, b) => {
  const q = N[a] && N[a].e.find((k) => E[k].a === b || E[k].b === b);
  return q === undefined ? null : E[q];
};
const laneOf = (d, e) => (e.dk ? (e.t === 'fwy' ? ((d.ln || 2) - 2) * Math.min(52, e.hw - 32) : 0) : e.hw * 0.46);
/* where to go after node `to`: mostly straight on, hardly ever into a dead end or back */
function nextTurn(from, to) {
  const A = N[from],
    n = N[to],
    a0 = Math.atan2(n.y - A.y, n.x - A.x);
  let sum = 0;
  const o = [];
  for (const k of n.e) {
    const e = E[k];
    if (!e.drive || e.dead || (e.one && e.a !== to)) continue;
    const b = e.a === to ? e.b : e.a;
    if (b === from) continue;
    const t = Math.abs(angDiff(a0, Math.atan2(N[b].y - n.y, N[b].x - n.x))),
      w = (t < 0.5 ? 3 : t < 1.9 ? 1 : 0.05) * (N[b].e.length < 2 ? 0.03 : 1);
    o.push([b, w]);
    sum += w;
  }
  if (!o.length) return from;
  let r = rnd(sum);
  for (const [b, w] of o) if ((r -= w) <= 0) return b;
  return o[0][0];
}
/* the line from here, through the next junction, and on */
function planWay(v, d, S) {
  const A = N[d.from],
    B = N[d.to],
    C = N[d.nx],
    e1 = edgeTo(d.from, d.to),
    e2 = edgeTo(d.to, d.nx);
  if (!e1 || !e2) return null;
  const L1 = dist(A.x, A.y, B.x, B.y) || 1,
    L2 = dist(B.x, B.y, C.x, C.y) || 1,
    ux = (B.x - A.x) / L1,
    uy = (B.y - A.y) / L1,
    wx = (C.x - B.x) / L2,
    wy = (C.y - B.y) / L2,
    turn = angDiff(Math.atan2(uy, ux), Math.atan2(wy, wx)),
    // a bus swings wide for a right turn, or its back wheels climb the kerb
    wide = turn > 0.6 && VM[v.m].l > 105 ? 1 : 0,
    o1 = laneOf(d, e1) - wide * 10,
    o2 = laneOf(d, e2) - wide * 24,
    on1 = (k) => [B.x + ux * k - uy * o1, B.y + uy * k + ux * o1],
    on2 = (k) => [B.x + wx * k - wy * o2, B.y + wy * k + wx * o2],
    pts = [];
  const add = (p, lim = 1e9) => {
    const q = pts[pts.length - 1],
      l = q ? dist(q.x, q.y, p[0], p[1]) : 0;
    if (q && l < 1) return;
    pts.push({ x: p[0], y: p[1], s: q ? q.s + l : 0, lim });
  };
  const pr = (v.x - A.x) * ux + (v.y - A.y) * uy;
  let t1, t2, P1;
  const k = ux * wy - uy * wx; // sine of the turn
  if (Math.abs(turn) > 2.6) {
    t1 = t2 = Math.min(30, L1 * 0.3);
  } else if (Math.abs(k) > 0.4) {
    // corner: from lane to lane, round the point where the two lanes meet
    const q = on1(0),
      r = on2(0),
      a = ((r[0] - q[0]) * wy - (r[1] - q[1]) * wx) / k,
      b = ((r[0] - q[0]) * uy - (r[1] - q[1]) * ux) / k,
      c = Math.min(turn > 0 ? 56 : 88, L1 * 0.45 + a, L2 * 0.45 - b);
    P1 = on1(a);
    t1 = Math.max(4, c - a);
    t2 = Math.max(4, c + b);
  } else {
    const t = Math.min(34 + Math.abs(o2 - o1) * 2.2 + Math.abs(turn) * 120, L1 * 0.45, L2 * 0.45);
    t1 = t2 = t;
  }
  const P0 = on1(-t1),
    P2 = on2(t2);
  if (pr < L1 - t1) add(on1(Math.max(pr, -60) - L1));
  if (Math.abs(turn) > 2.6) {
    const r = (o1 + o2) / 2;
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * PI;
      add([P0[0] + uy * (r - Math.cos(a) * r) + ux * Math.sin(a) * r, P0[1] - ux * (r - Math.cos(a) * r) + uy * Math.sin(a) * r], 60);
    }
  } else {
    const bend = Math.abs(turn) > 0.05 || Math.abs(o1 - o2) > 3,
      n = bend ? 10 : 1,
      M1 = P1 || [(P0[0] + P2[0]) / 2, (P0[1] + P2[1]) / 2];
    const at = (u) =>
      P1
        ? [0, 1].map((i) => (1 - u) * (1 - u) * P0[i] + 2 * u * (1 - u) * M1[i] + u * u * P2[i])
        : [ux, uy].map((a, i) => {
            // no lane crossing to aim for: an S that leaves and arrives in the direction of the road
            const b = [wx, wy][i],
              h = (t1 + t2) / 3;
            return (1 - u) ** 3 * P0[i] + 3 * u * (1 - u) ** 2 * (P0[i] + a * h) + 3 * u * u * (1 - u) * (P2[i] - b * h) + u ** 3 * P2[i];
          });
    const q = [];
    for (let i = 0; i <= n; i++) q.push(at(i / n));
    q.forEach((p, i) => {
      let lim = 1e9;
      if (i && i < n) {
        const a = dist(q[i - 1][0], q[i - 1][1], p[0], p[1]),
          h = Math.abs(angDiff(Math.atan2(p[1] - q[i - 1][1], p[0] - q[i - 1][0]), Math.atan2(q[i + 1][1] - p[1], q[i + 1][0] - p[0])));
        if (h > 0.01) lim = Math.sqrt((S.lat * a) / h);
      }
      add(p, lim);
    });
  }
  const end = pts[pts.length - 1].s;
  // winding roads are made of short pieces: look several bends ahead, or the ramp tightens faster than you can brake
  const caps = [];
  let p = d.to,
    q = d.nx,
    far = end;
  for (let i = 0; i < 6 && far < end + 520 && N[q].e.length === 2; i++) {
    const r = N[q].e.map((k) => (E[k].a === q ? E[k].b : E[k].a)).find((k) => k !== p);
    if (r === undefined) break;
    const h = Math.abs(angDiff(Math.atan2(N[q].y - N[p].y, N[q].x - N[p].x), Math.atan2(N[r].y - N[q].y, N[r].x - N[q].x))),
      l = dist(N[p].x, N[p].y, N[q].x, N[q].y);
    far += l;
    if (h > 0.08) caps.push({ s: far - l * 0.5, lim: Math.sqrt((S.lat * Math.min(160, l)) / h) });
    p = q;
    q = r;
  }
  add(on2(Math.max(t2 + 20, L2 * 0.75)));
  const hw = Math.max(...B.e.map((q) => E[q].hw));
  return {
    key: d.from + '_' + d.to,
    pts,
    caps,
    end, // here the next piece begins
    turn,
    e: e1,
    e2,
    // middle of the junction, and how far from it the front bumper waits
    mid: L1 - Math.max(pr, -60),
    box: Math.min(hw + 40, L1 * 0.4),
    cross: B.e.length > 2 && !e1.dk && !e2.dk,
  };
}
/* the point at distance s, and which way the line runs there */
function wayAt(w, s, sh = 0) {
  const p = w.pts;
  let i = 1;
  while (i < p.length - 1 && p[i].s < s) i++;
  const a = p[i - 1],
    b = p[i],
    l = b.s - a.s || 1,
    u = (s - a.s) / l,
    tx = (b.x - a.x) / l,
    ty = (b.y - a.y) / l;
  return { x: a.x + tx * u * l - ty * sh, y: a.y + ty * u * l + tx * sh, tx, ty, s };
}
function wayPos(v, w) {
  // how far along, looking a little either side of where it was
  let best = 1e9,
    s = w.s || 0;
  const p = w.pts;
  for (let i = 1; i < p.length; i++) {
    if (p[i].s < (w.s || 0) - 40 || p[i - 1].s > (w.s || 0) + 130) continue;
    const a = p[i - 1],
      l = p[i].s - a.s || 1,
      tx = (p[i].x - a.x) / l,
      ty = (p[i].y - a.y) / l,
      k = clamp((v.x - a.x) * tx + (v.y - a.y) * ty, 0, l),
      q = Math.hypot(a.x + tx * k - v.x, a.y + ty * k - v.y);
    if (q < best - 0.01) {
      best = q;
      s = a.s + k;
    }
  }
  w.s = s;
  return best;
}
/* the first thing in the way along the line, moved sideways by sh. Returns { o, gap, v: its speed along the line, side } */
function inWay(v, w, sh, look, slack = 5) {
  const m = VM[v.m],
    half = m.l / 2,
    step = 18,
    fx = Math.cos(v.a),
    fy = Math.sin(v.a),
    S = [];
  for (let s = half * 0.6; s < look + half + 95; s += step) S.push(wayAt(w, w.s + s, sh));
  let best = null;
  const test = (o, l, wd, bike) => {
    const dx = o.x - v.x,
      dy = o.y - v.y;
    if (Math.abs(dx) > look + 190 || Math.abs(dy) > look + 190 || dx * fx + dy * fy < -half * 0.4) return;
    for (const q of S) {
      if (best && q.s - w.s - half > best.gap + 90) return;
      const ex = o.x - q.x,
        ey = o.y - q.y,
        al = ex * q.tx + ey * q.ty;
      if (Math.abs(al) > step / 2 + 0.01) continue;
      const pe = -ex * q.ty + ey * q.tx,
        c = l ? Math.abs(Math.cos(o.a) * q.tx + Math.sin(o.a) * q.ty) : 1,
        n = l ? Math.sqrt(Math.max(0, 1 - c * c)) : 0,
        ea = l ? (c * l + n * wd) / 2 : wd / 2,
        ep = l ? (n * l + c * wd) / 2 : wd / 2;
      if (Math.abs(pe) > ep + m.w / 2 + slack) continue;
      const gap = q.s + al - w.s - half - ea;
      if (gap < look && (!best || gap < best.gap)) best = { o, gap, v: (o.vx || 0) * q.tx + (o.vy || 0) * q.ty, side: pe + sh, wide: ep, far: q.s + al + ea, bike };
      return;
    }
  };
  for (const o of VEH) if (o !== v && !o.gone && !apart(o, v) && !(VM[o.m].fly && o.z > 30)) test(o, VM[o.m].l, VM[o.m].w);
  for (const p of PED) if (!p.dead && !p.gone && Math.abs(p.x - v.x) < 260 && Math.abs(p.y - v.y) < 260 && !apart(p, v)) test(p, 0, 16, 1);
  if (!P.veh && !P.dead && G.state === 'play') test(P, 0, 16, 1);
  return best;
}
/* is there room to use the other side for a while? */
function sideFree(v, w, sh, far) {
  const e = w.e,
    at = laneOf(v.d, e) + sh,
    m = VM[v.m],
    half = m.l / 2;
  if (Math.abs(at) > e.hw - m.w / 2 + 4) return false;
  if (e.one && Math.abs(at) > e.hw - m.w / 2 - 2) return false;
  if (w.cross && w.mid - w.box - w.s < far * 0.8) return false; // not just before a junction
  for (let s = 40; s < Math.min(far, 200); s += 26) {
    const q = wayAt(w, w.s + s, sh);
    if (collide({ x: q.x, y: q.y, gy: v.gy }, m.w / 2 + 1, 1)) return false; // lamp posts, bins
  }
  for (const o of VEH) {
    if (o === v || apart(o, v)) continue;
    const q = wayAt(w, w.s),
      dx = o.x - v.x,
      dy = o.y - v.y,
      al = dx * q.tx + dy * q.ty,
      pe = -(o.x - q.x) * q.ty + (o.y - q.y) * q.tx - sh,
      vo = o.vx * q.tx + o.vy * q.ty;
    if (Math.abs(pe) > (m.w + VM[o.m].w) / 2 + 6) continue;
    const reach = vo < -20 ? far * 2.4 : far;
    if (al > -half - VM[o.m].l / 2 - (vo > 60 ? 70 : 6) && al < reach) return false;
  }
  return true;
}

/* ---------- who goes first at a junction ---------- */
const JUNC = new Map(); // node id -> [{ v, w, t }] cars on their way through
function juncClean(id) {
  const l = JUNC.get(id);
  if (!l) return [];
  const k = l.filter((q) => !q.v.gone && !q.v.dead && q.v.d && q.v.d.way === q.w && VEH.includes(q.v) && !(q.v.stall > 0) && G.t - q.t < 9);
  if (k.length) JUNC.set(id, k);
  else JUNC.delete(id);
  return k;
}
function waysCross(a, b) {
  const pa = a.w.pts,
    pb = b.w.pts;
  for (let s = a.w.mid - a.w.box; s <= a.w.end; s += 22) {
    const p = wayAt(a.w, s);
    for (let r = Math.max(b.w.s, b.w.mid - b.w.box); r <= b.w.end; r += 22) {
      const q = wayAt(b.w, r);
      if (Math.abs(p.x - q.x) < 36 && Math.abs(p.y - q.y) < 36) return true;
    }
  }
  void pa;
  void pb;
  return false;
}
/* may this car drive into the junction now? */
function mayEnter(v, w, line, lead) {
  const id = v.d.to,
    l = juncClean(id),
    me = { v, w, t: G.t };
  if (l.some((q) => q.v === v)) return true;
  // never stop in the middle of a junction
  if (lead && lead.v < 25 && !lead.bike && lead.far - lead.wide * 2 < w.end + VM[v.m].l * 0.8) {
    if (lead.gap > line) return false;
  }
  for (const q of l) {
    if (q.w.key === w.key) continue; // came from the same street: just follow
    if (waysCross(me, q)) return false;
  }
  // turning left: oncoming cars first
  if (w.turn < -0.6 && w.turn > -2.6)
    for (const o of VEH) {
      const x = o.d && o.d.way;
      if (!x || o === v || o.d.to !== id || o.d.from === v.d.from || x.turn < -0.6 || o.dead || o.stall > 0) continue;
      const left = x.mid - x.box - x.s;
      if (left < 190 && left > -60 && Math.hypot(o.vx, o.vy) > 30 && Math.cos(o.a - v.a) < -0.7 && sigGo(x.e, id) !== 'r') return false;
    }
  l.push(me);
  JUNC.set(id, l);
  return true;
}

/* ---------- once a tick ---------- */
function trafficDrive(v, dt) {
  const d = v.d,
    m = VM[v.m],
    half = m.l / 2,
    sp = Math.hypot(v.vx, v.vy),
    S = d.rush > 0 && !v.wild ? FLEE : styleOf(v);
  if (d.rush) d.rush = Math.max(0, d.rush - dt);
  v.hb = 0;
  if (!d.ln) d.ln = rint(1, 3);
  if (d.to === undefined || !edgeTo(d.from, d.to)) {
    const r = roadAt(v.x, v.y, 0, v.gy);
    if (r && r.drive && !r.dead) {
      // on a street already: carry on the way the car points
      const k = r.one || (N[r.b].x - N[r.a].x) * Math.cos(v.a) + (N[r.b].y - N[r.a].y) * Math.sin(v.a) > 0;
      [d.from, d.to] = k ? [r.a, r.b] : [r.b, r.a];
    } else {
      const n = nearestNode(v.x, v.y, true, v.gy),
        o = pickNext(v, -1, n.id, d.t);
      d.from = n.id;
      d.to = o;
      if (!edgeTo(n.id, o)) {
        v.thr = v.st = 0;
        return;
      }
      // already past that node, or still on the way to it?
      const b = N[o];
      if ((v.x - n.x) * (b.x - n.x) + (v.y - n.y) * (b.y - n.y) < 0 && !edgeTo(n.id, o).one) [d.from, d.to] = [o, n.id];
    }
    d.way = null;
  }
  if (!d.way || d.way.key !== d.from + '_' + d.to) {
    d.nx = nextTurn(d.from, d.to);
    d.way = planWay(v, d, S);
    if (!d.way) {
      d.to = undefined;
      v.thr = 0;
      return;
    }
  }
  let w = d.way;
  const off = wayPos(v, w);
  if (off > 190) {
    d.to = undefined;
    d.way = null;
    return;
  }
  if (w.s >= w.end - 1) {
    d.from = d.to;
    d.to = d.nx;
    d.nx = nextTurn(d.from, d.to);
    d.way = planWay(v, d, S);
    if (!d.way) {
      d.to = undefined;
      return;
    }
    w = d.way;
    wayPos(v, w);
  }

  /* steering: aim at a point further along the line */
  d.sh = d.sh || 0;
  d.shT = d.shT || 0;
  d.sh += clamp(d.shT - d.sh, -1, 1) * Math.min(Math.abs(d.shT - d.sh), (26 + sp * 0.3) * dt);
  const ld = clamp(26 + sp * 0.34, 30, 190),
    weave = v.wild && sp > 200 ? Math.sin(G.t * 1.7 + v.sty.pace * 50) * 7 : 0,
    T = wayAt(w, w.s + ld, d.sh + weave),
    al = angDiff(v.a, Math.atan2(T.y - v.y, T.x - v.x)),
    H = HND[v.m],
    lock = H.lock * (1 - 0.45 * clamp(sp / 700, 0, 1));
  v.st = Math.abs(al) > 1.5 ? Math.sign(al) : clamp(Math.atan(((2 * Math.sin(al)) / Math.max(24, dist(v.x, v.y, T.x, T.y))) * m.l * 0.6) / lock, -1, 1);

  /* how fast: the road, the bend ahead, whatever is in front, lights and other cars at the junction */
  const e = w.e;
  let v0 = d.sp || (S.flee ? 420 : (e.t === 'fwy' ? 480 - d.ln * 40 : TOWN[e.t] || 170) * (S.wild && e.t !== 'street' && e.t !== 'ave' ? 1 + (S.pace - 1) * 0.6 : S.pace));
  if (Math.abs(al) > 0.9) v0 = Math.min(v0, 75);
  if (off > 60) v0 = Math.min(v0, 130);
  for (const q of w.pts) {
    const k = q.s - w.s;
    if (q.lim < 1e8 && k > -12 && k < 420) v0 = Math.min(v0, Math.sqrt(q.lim * q.lim + 2 * S.brk * 0.8 * Math.max(0, k - 8)));
  }
  for (const q of w.caps) v0 = Math.min(v0, Math.sqrt(q.lim * q.lim + 2 * S.brk * 0.8 * Math.max(0, q.s - w.s)));
  let a = S.acc * (1 - Math.pow(sp / Math.max(20, v0), sp > v0 ? 2 : 4));
  // keep a gap of a few seconds (the "intelligent driver" rule used in traffic research)
  const follow = (gap, vo, near, secs) => {
    const want = near + Math.max(0, sp * secs + (sp * (sp - vo)) / (2 * Math.sqrt(S.acc * S.brk)));
    const k = S.acc * (1 - Math.pow(sp / Math.max(20, v0), 4) - (want / Math.max(2, gap)) ** 2);
    // brake only as hard as it takes
    return Math.max(k, -Math.max(S.brk * 1.4, (1.3 * Math.max(0, sp - vo) ** 2) / (2 * Math.max(3, gap - 5))));
  };
  const look = clamp(70 + sp * 1.7, 90, 460),
    // far from the camera, looking ahead three times less often is plenty
    lead = d.seen && (G.fr2 = (G.fr2 || 0) + 1) % 3 && dist(v.x, v.y, CAM.x, CAM.y) > 800 ? d.lead : inWay(v, w, d.sh, look);
  d.lead = lead;
  d.seen = 1;
  let why = '';
  if (lead) {
    const k = follow(lead.gap, lead.v, lead.bike ? S.near + 8 : S.near, lead.bike ? 0.5 : S.gap);
    if (k < a) {
      a = k;
      why = 'car';
    }
  }
  // merging: a car from the other road that reaches the join first is one to follow already
  if (w.mid > w.s && w.mid - w.s < 420 && N[d.to].e.length > 2 && (e.dk || w.e2.dk) && !S.wild) {
    const left = w.mid - w.s;
    for (const o of VEH) {
      const x = o.d && o.d.way;
      if (!x || o === v || o.dead || o.d.to !== d.to || o.d.nx !== d.nx || o.d.from === d.from) continue;
      if (w.e2.t === 'fwy' && Math.abs((o.d.ln || 2) - (d.ln || 2)) > 0.5) continue;
      const l = x.mid - x.s;
      if (l > left || (l === left && o.m > v.m)) continue;
      const k = follow(Math.max(6, left - l - half - VM[o.m].l / 2), Math.hypot(o.vx, o.vy), S.near, S.gap * 0.7);
      if (k < a) {
        a = Math.max(k, -S.brk * 2);
        why = 'merge';
      }
    }
  }
  const line = w.mid - w.box - half - w.s, // from the bumper to the stop line
    sig = N[d.to].sig ? sigGo(e, d.to) : 0;
  if (w.cross && line > -14) {
    let stop = false;
    if (!S.wild && !S.flee) {
      if (sig === 'r' || (sig === 'y' && line > (sp * sp) / 260)) stop = true;
      else if (line < 40 + sp * 0.9 && !mayEnter(v, w, line, lead)) stop = true;
      if (!sig && line < 130) a = Math.min(a, (Math.max(112, Math.sqrt(112 * 112 + 150 * Math.max(0, line))) - sp) * 1.5); // look both ways
    } else if (line < 40) mayEnter(v, w, line, null);
    if (stop) {
      const k = line < 5 ? -S.brk * 3 : follow(line + 3, 0, 4, 0.25);
      if (k < a) {
        a = k;
        why = 'line';
      }
    }
  }

  /* something that will not move: wait a moment, then go round it. Maniacs overtake everything. */
  const O = lead && lead.o,
    stuckThing = lead && !lead.bike && lead.v < 8 && (!O.d || O.stall > 0 || O.dead || O === P.veh || O.hold) && lead.gap < 90,
    slow = S.wild && lead && !lead.bike && lead.v > -20 && lead.v < v0 * 0.75 && lead.gap < 150;
  d.wt = stuckThing || slow ? (d.wt || 0) + dt : 0;
  if (!d.shT && (stuckThing ? d.wt > (S.wild ? 0.4 : O === P.veh ? 4.5 : 2.2) : d.wt > 0.25)) {
    const need = lead.wide + m.w / 2 + 8,
      far = (stuckThing ? 130 : 260) + Math.max(0, lead.gap);
    for (const q of [lead.side - need, lead.side + need])
      if (!d.shT && Math.abs(q) < 90 && sideFree(v, w, q, far)) {
        d.shT = q;
        d.shO = O;
        if (lead.gap < 46 && stuckThing && !(v.rev > 0)) v.rev = 0.9; // room to pull out
      }
  } else if (d.shT) {
    // back to the own lane once past it
    const q = d.shO,
      b = q && !q.gone && VEH.includes(q) ? (q.x - v.x) * Math.cos(v.a) + (q.y - v.y) * Math.sin(v.a) : -1e3,
      past = !q || b < -(half + VM[q.m].l / 2 + 14) || b > 420,
      home = past && !inWay(v, w, 0, 30 + sp * 0.3);
    d.shL = (d.shL || 0) + dt;
    if (home || (w.cross && line < 30) || d.shL > 14) d.shT = d.shL = 0;
  }
  // somebody is coming straight at us
  if (lead && !lead.bike && lead.v < -110 && lead.gap < (sp - lead.v) * 1.1) {
    honk(v, 3);
    const q = d.shT || 16;
    if (!d.shT && Math.abs(laneOf(d, e) + q) < e.hw - m.w / 2 + 12) ((d.shT = q), (d.shO = O), (d.shL = 12.5));
  }
  if (S.wild && why === 'car' && lead.gap < 60 && rnd() < dt * 0.8) honk(v, 2);

  /* what they make of the player and of people crossing */
  const st = v.st,
    cap = driverMind(v, dt, 9999, sp);
  if (!v.d) return; // got out
  if (d.ram > 0) a = 260;
  else {
    v.st = st;
    if (cap < 9999) {
      const k = (cap - sp) * 2.4;
      if (k < a) {
        a = k;
        why = 'person';
      }
    }
  }

  d.why = why;
  /* feet */
  const u = clamp(Math.abs(v.f || 0) / Math.max(1, topOf(v)), 0, 1),
    push = Math.max(20, pullOf(v) * 2.3 * (1 - Math.pow(u, 2.2)));
  if (a >= 0) v.thr = clamp((a + 14) / push, 0, 1);
  else v.thr = -clamp(-a / (H.brake * 2.3), 0, 1);
  if (a < 0 && sp < 9) {
    v.vx *= 0.7;
    v.vy *= 0.7;
    v.thr = 0;
  }
  if (a < -230 && sp > 130) {
    v.lock = 0.25; // wheels lock, tyres squeal
    if (rnd() < 0.05) honk(v);
  }
  // turn signal: nobody expects one from a maniac
  const near = w.mid - w.s < 260 && w.cross;
  v.ind = S.wild || S.flee ? 0 : near && Math.abs(w.turn) > 0.6 ? Math.sign(w.turn) : Math.abs(d.shT - d.sh) > 12 ? Math.sign(d.shT - d.sh) : 0;

  /* truly stuck against something: back up, further each time */
  if (sp < 12 && a > 25 && !(v.rev > 0)) {
    v.stuck += dt;
    if (v.stuck > 1.6) {
      v.sc = (v.sc || 0) + 1;
      v.rev = 0.9 + (v.sc % 3) * 0.5;
      v.stuck = 0;
      if (v.sc > 3 && dist(v.x, v.y, CAM.x, CAM.y) > 1000) v.gone = 1;
    }
  } else if (sp > 60) {
    v.stuck = 0;
    v.sc = 0;
  }
  if (v.rev > 0) {
    v.rev -= dt;
    v.thr = -0.5;
    v.st = d.shT && d.wt > 0 ? 0 : -v.st;
  }
}
