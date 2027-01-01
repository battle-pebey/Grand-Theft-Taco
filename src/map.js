'use strict';
/* =====================================================================
   06 MAP: contour painter, clock + weather, radar and pause map
   ===================================================================== */
function contour(g, f, lv, x0, y0, x1, y1, line) {
  const gx0 = Math.max(0, Math.floor(x0 / CELL)),
    gy0 = Math.max(0, Math.floor(y0 / CELL)),
    gx1 = Math.min(GW, Math.ceil(x1 / CELL)),
    gy1 = Math.min(GH, Math.ceil(y1 / CELL)),
    S = GW + 1;
  for (let y = gy0; y < gy1; y++) {
    let run = -1;
    for (let x = gx0; x <= gx1; x++) {
      let a,
        b,
        c,
        d,
        full = false;
      if (x < gx1) {
        const i = y * S + x;
        a = f[i] - lv;
        b = f[i + 1] - lv;
        c = f[i + S + 1] - lv;
        d = f[i + S] - lv;
        full = a > 0 && b > 0 && c > 0 && d > 0;
      }
      if (full) {
        if (run < 0) run = x;
        continue;
      }
      if (run >= 0) {
        if (!line) g.rect(run * CELL, y * CELL, (x - run) * CELL, CELL);
        run = -1;
      }
      if (x >= gx1 || (a <= 0 && b <= 0 && c <= 0 && d <= 0)) continue;
      const X = x * CELL,
        Y = y * CELL,
        p = [],
        q = [];
      if (a > 0) p.push(X, Y);
      if (a > 0 !== b > 0) {
        const u = X + (CELL * a) / (a - b);
        p.push(u, Y);
        q.push(u, Y);
      }
      if (b > 0) p.push(X + CELL, Y);
      if (b > 0 !== c > 0) {
        const u = Y + (CELL * b) / (b - c);
        p.push(X + CELL, u);
        q.push(X + CELL, u);
      }
      if (c > 0) p.push(X + CELL, Y + CELL);
      if (c > 0 !== d > 0) {
        const u = X + (CELL * d) / (d - c);
        p.push(u, Y + CELL);
        q.push(u, Y + CELL);
      }
      if (d > 0) p.push(X, Y + CELL);
      if (d > 0 !== a > 0) {
        const u = Y + (CELL * a) / (a - d);
        p.push(X, u);
        q.push(X, u);
      }
      if (line) {
        for (let k = 0; k + 3 < q.length; k += 4) {
          g.moveTo(q[k], q[k + 1]);
          g.lineTo(q[k + 2], q[k + 3]);
        }
      } else {
        g.moveTo(p[0], p[1]);
        for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]);
        g.closePath();
      }
    }
  }
}
function layer(g, f, lv, col, b, edge) {
  g.beginPath();
  contour(g, f, lv, ...b);
  g.fillStyle = col;
  g.fill();
  if (edge) {
    g.beginPath();
    contour(g, f, lv, ...b, true);
    g.strokeStyle = edge;
    g.lineWidth = 5;
    g.stroke();
  }
}
function strokeEdges(g, l, w, col, dash) {
  g.strokeStyle = col;
  g.lineCap = dash ? 'butt' : 'round';
  g.setLineDash(dash || []);
  for (const e of l) {
    const a = N[e.a],
      b = N[e.b];
    g.lineWidth = w(e);
    if (g.lineWidth <= 0) continue;
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  g.setLineDash([]);
}
/* ---------- time of day ---------- */
const SKY = [
  [0, [70, 78, 150], 0.95],
  [0.2, [96, 92, 160], 0.85],
  [0.26, [255, 190, 160], 0.3],
  [0.33, [255, 236, 205], 0],
  [0.5, [255, 255, 250], 0],
  [0.66, [255, 240, 212], 0],
  [0.75, [255, 186, 132], 0.12],
  [0.81, [232, 120, 132], 0.5],
  [0.87, [112, 92, 170], 0.85],
  [1, [70, 78, 150], 0.95],
];
let AMB = [255, 255, 255],
  DARK = 0,
  SUN = { x: 0.4, y: 0.25, a: 0.28 };
function skyUpd() {
  const t = SAVE.time;
  let i = 1;
  while (i < SKY.length - 1 && SKY[i][0] < t) i++;
  const a = SKY[i - 1],
    b = SKY[i],
    u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  AMB = a[1].map((v, k) => lerp(v, b[1][k], u));
  DARK = lerp(a[2], b[2], u);
  if (WX.a > 0) {
    AMB = AMB.map((v, k) => lerp(v, v * [0.72, 0.8, 0.9][k], WX.a));
    DARK = Math.max(DARK, WX.a * 0.3);
  }
  const d = clamp((t - 0.25) / 0.5, 0, 1);
  SUN.x = lerp(-1, 1, d);
  SUN.y = 0.26;
  SUN.a = t > 0.24 && t < 0.8 ? 0.3 * (1 - WX.a * 0.7) : 0.16;
}
const WX = { k: 'clear', a: 0, t: 60, drops: [] };
function weatherUpd(dt) {
  if (SET.dynamic && G.state === 'play') SAVE.time = (SAVE.time + dt / 540) % 1;
  WX.t -= dt;
  if (WX.t < 0) {
    WX.t = rnd(70, 150);
    WX.k = SET.dynamic && Q().weather && rnd() < 0.32 ? 'rain' : 'clear';
  }
  const on = WX.k === 'rain' && SET.dynamic && Q().weather;
  WX.a = clamp(WX.a + (on ? dt : -dt) * 0.25, 0, 1);
}
/* ---------- world map bitmap (radar + pause map) ---------- */
let MAPC = null;
const MAPCOL = { sea: '#5b7f96', land: '#7d8167' };
const ROADCOL = { dirt: '#a8977a', cob: '#c2bfb6', pier: '#a08a6c', ave: '#ecebe6', hwy: '#e8c372', fwy: '#eeb04f', ramp: '#eeb04f' };
function buildMap() {
  const MS = Math.min(1 / 8, 3072 / Math.max(W, H)),
    c = mk(W * MS, H * MS),
    g = c.getContext('2d');
  g.scale(MS, MS);
  const b = [0, 0, W, H];
  g.fillStyle = MAPCOL.land;
  g.fillRect(0, 0, W, H);
  layer(g, F.red, 0, '#8f7862', b);
  layer(g, F.jungle, 0, '#5f7353', b);
  layer(g, F.rock, 0, '#85827a', b);
  layer(g, F.snow, 0, '#c9cdd0', b);
  layer(g, F.city, 0, '#85847f', b);
  layer(g, F.sand, 0, '#b9ab87', b);
  layer(g, F.water, 0, '#7397aa', b);
  layer(g, F.water, 1.5, MAPCOL.sea, b);
  g.fillStyle = 'rgba(62,62,60,.62)';
  for (const q of BLD) if (q.kind !== 'hedge') g.fillRect(q.x, q.y, q.w, q.d);
  g.strokeStyle = '#3d3b39';
  g.lineWidth = 18;
  g.setLineDash([60, 40]);
  g.beginPath();
  for (let s = 0; s <= TRACK.len; s += 60) {
    const p = trackAt(s);
    s ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
  }
  g.stroke();
  g.setLineDash([]);
  const l = E.filter((e) => !e.dead),
    big = (e) => e.t === 'fwy' || e.t === 'ramp',
    wide = (e) => e.hw * 1.5 + 10;
  const paint = (list, order) => {
    strokeEdges(g, list, (e) => wide(e) + 34, '#4b4b49');
    for (const t of order)
      strokeEdges(
        g,
        list.filter((e) => e.t === t),
        wide,
        ROADCOL[t] || '#dad9d4',
      );
  };
  const kinds = [...new Set(l.map((e) => e.t))],
    rank = ['dirt', 'cob', 'pier'],
    top = ['ave', 'hwy'];
  paint(
    l.filter((e) => !big(e)),
    [...rank, ...kinds.filter((t) => !rank.includes(t) && !top.includes(t)), ...top],
  );
  // motorways pass over everything else
  paint(l.filter(big), ['ramp', 'fwy']);
  MAPC = c;
}
/* ---------- markers, shared by the radar and the pause map ---------- */
const SHOPICO = { taco: 'food', cantina: 'bar', ferre: 'pistol', gun: 'pistol', garage: 'wrench', clothes: 'shirt' };
const GPSCOL = { job: '#f2c640', way: '#a65fe0' };
const gpsCol = () => (M.a ? GPSCOL.job : GPSCOL.way);
/* every marker: x, y, n (name), and a letter `l` or an icon `i`, in colour `c`; `main` ones stay on the radar's edge */
function mapMarks(all) {
  const o = [];
  if (!M.a || HEAT.lv === 0 || all) {
    for (const s of SHOPLIST) o.push({ x: s.x, y: s.y, n: s.name, i: SHOPICO[s.t] || 'store', c: '#fff', k: 'shop', s: s.t });
    if (typeof GARAGES !== 'undefined')
      for (const s of GARAGES) o.push({ x: s.x, y: s.y, n: s.name || 'Garage', i: 'wrench', c: '#fff', k: 'shop', s: 'garage' });
  }
  for (const w of WHO) {
    const q = w !== P.who && typeof charSpot === 'function' && charSpot(w);
    if (q) o.push({ x: q.x, y: q.y, n: CH[w].s, i: 'person', c: CH[w].c, k: 'char', who: w });
  }
  for (const b of blips()) {
    const q = { x: b.x, y: b.y, c: b.c, m: b.m, main: b.main, k: 'b' };
    if (b.m) {
      q.n = b.m.t;
      q.l = b.letter || (b.m.side ? '?' : CH[b.m.who].s[0]);
      q.who = b.who || b.m.who;
      q.k = 'job';
    } else if (b.pr) {
      q.n = b.pr.t;
      q.i = 'house';
      q.c = '#7fd08a';
      q.k = 'sale';
    } else {
      q.n = 'Objective';
      q.dot = 1;
      q.c = GPSCOL.job;
    }
    o.push(q);
  }
  return o;
}
function drawMark(g, m, x, y, s) {
  g.save();
  g.shadowColor = 'rgba(0,0,0,.95)';
  g.shadowBlur = s * 0.14;
  if (m.l || m.dot) {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    if (m.dot) {
      circ(g, x, y, s * 0.36);
      g.fillStyle = m.c;
      g.fill();
      g.lineWidth = s * 0.1;
      g.strokeStyle = '#111';
      g.stroke();
    } else {
      g.font = `700 ${s * 1.4}px Passion, Impact, sans-serif`;
      g.lineWidth = s * 0.26;
      g.strokeStyle = '#0c0c0c';
      g.strokeText(m.l, x, y);
      g.fillStyle = m.c;
      g.fillText(m.l, x, y);
    }
  } else {
    drawIco(g, m.i, x + 0.6, y + 0.8, s * 1.12, '#0c0c0c');
    drawIco(g, m.i, x, y, s, m.c);
  }
  g.restore();
}
/* what the police can see. HEAT.cones() is exact; without it, guess from the officers nearby */
function copCones() {
  if (HEAT.cones) return HEAT.cones() || [];
  if (!HEAT.lv || HEAT.seen < 1) return [];
  const o = [];
  for (const p of PED) if (p.cop && !p.dead) o.push({ x: p.x, y: p.y, a: p.a, r: 440, w: 0.6 });
  for (const v of VEH) if (v.cop && !v.dead && v.d) o.push({ x: v.x, y: v.y, a: v.a, r: 520, w: 0.5 });
  return o;
}
const heatPhase = () => (HEAT.phase !== undefined ? HEAT.phase : HEAT.lv ? (HEAT.seen > 1 ? 'search' : 'chase') : null);
const RAD = { big: 0, z: 0.09 };
function drawRadar(c, w, h) {
  const g = c.getContext('2d'),
    d = Math.min(2, window.devicePixelRatio || 1);
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
    c.width = Math.round(w * d);
    c.height = Math.round(h * d);
  }
  g.setTransform(d, 0, 0, d, 0, 0);
  g.fillStyle = MAPCOL.sea;
  g.fillRect(0, 0, w, h);
  const cx = w / 2,
    cy = h * (SET.radar === 'north' ? 0.5 : 0.62), // more of the road ahead than behind
    sp = P.veh ? Math.hypot(P.vx, P.vy) : 0,
    want = (RAD.big > 0 ? 0.045 : lerp(0.1, 0.055, clamp(sp / 700, 0, 1))) * (w / 260),
    z = (RAD.z = lerp(RAD.z, want, 0.1)),
    rot = SET.radar === 'north' ? 0 : -(CAM.yaw === undefined ? P.a : CAM.yaw) - PI / 2;
  G.rrot = rot;
  g.save();
  g.translate(cx, cy);
  g.rotate(rot);
  g.scale(z, z);
  g.translate(-P.x, -P.y);
  g.drawImage(MAPC, 0, 0, W, H);
  const zone = HEAT.zone;
  if (zone) {
    g.fillStyle = 'rgba(214,40,40,.3)';
    circ(g, zone.x, zone.y, zone.r);
    g.fill();
  }
  if (M.route && M.route.length) {
    g.lineJoin = g.lineCap = 'round';
    for (const [lw, col] of [
      [8.5, 'rgba(0,0,0,.45)'],
      [5.5, gpsCol()],
    ]) {
      g.strokeStyle = col;
      g.lineWidth = lw / z;
      g.beginPath();
      g.moveTo(P.x, P.y);
      for (const n of M.route) g.lineTo(n.x, n.y);
      g.stroke();
    }
  }
  for (const q of copCones()) {
    g.fillStyle = 'rgba(92,160,255,.38)';
    g.beginPath();
    if (q.w < PI) g.moveTo(q.x, q.y);
    g.arc(q.x, q.y, q.r, q.a - q.w, q.a + q.w);
    g.fill();
  }
  const dot = (x, y, r, col) => {
    circ(g, x, y, (r + 1.3) / z);
    g.fillStyle = '#0c0c0c';
    g.fill();
    circ(g, x, y, r / z);
    g.fillStyle = col;
    g.fill();
  };
  const rb = Math.floor(G.rt * 4) % 2 ? '#e5383b' : '#3d8bff';
  for (const p of PED)
    if (p.kind === 'foe' && !p.dead && !p.leave) dot(p.x, p.y, p.cop ? 2.8 : 3, p.cop ? rb : '#e5383b');
    else if (p.kind === 'ally' && !p.hid) dot(p.x, p.y, 3, '#6fb7ff');
  for (const v of VEH)
    if (v.cop && !v.dead && v.d) dot(v.x, v.y, 4, rb);
    else if (v.foe || v.tgt) dot(v.x, v.y, 4.5, v.good ? '#6fb7ff' : '#e5383b');
  for (const t of M.props) if (!t.dead) dot(t.x, t.y, 3.2, '#58c26a');
  g.restore();
  const cs = Math.cos(rot),
    sn = Math.sin(rot),
    pad = 11;
  const at = (x, y, clampIt) => {
    const a = (x - P.x) * z,
      b = (y - P.y) * z;
    let dx = a * cs - b * sn,
      dy = a * sn + b * cs;
    const k = Math.min(
      1,
      (dx > 0 ? w - pad - cx : cx - pad) / Math.max(1e-6, Math.abs(dx)),
      (dy > 0 ? h - pad - cy : cy - pad) / Math.max(1e-6, Math.abs(dy)),
    );
    if (k < 1 && !clampIt) return null;
    return [cx + dx * k, cy + dy * k];
  };
  const marks = mapMarks();
  if (G.way) marks.push({ x: G.way.x, y: G.way.y, i: 'map', c: GPSCOL.way, main: 1 });
  for (const m of marks) {
    const q = at(m.x, m.y, m.main || (m.k === 'job' && m.who === P.who && !m.m.side));
    if (q) drawMark(g, m, q[0], q[1], 15);
  }
  const ph = heatPhase();
  if (ph === 'chase' || ph === 'search') {
    const q = g.createLinearGradient(0, 0, w, 0),
      f = ph === 'chase' ? 0.5 + 0.5 * Math.sin(G.rt * 9) : 0,
      k = ph === 'chase' ? 0.5 : 0.22;
    q.addColorStop(0, `rgba(230,40,50,${k * (1 - f)})`);
    q.addColorStop(0.45, 'rgba(230,40,50,0)');
    q.addColorStop(0.55, 'rgba(50,110,255,0)');
    q.addColorStop(1, `rgba(50,110,255,${k * f})`);
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  }
  // north
  const nk = at(P.x, P.y - 1e6, true);
  g.font = '700 16px Passion, Impact, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 3.5;
  g.strokeStyle = '#0c0c0c';
  g.strokeText('N', ...nk);
  g.fillStyle = '#fff';
  g.fillText('N', ...nk);
  // you
  g.save();
  g.translate(cx, cy);
  g.rotate(rot + (P.veh ? P.veh.a : P.a));
  g.shadowColor = 'rgba(0,0,0,.9)';
  g.shadowBlur = 3;
  g.fillStyle = '#fff';
  g.strokeStyle = '#0c0c0c';
  g.lineWidth = 1.6;
  poly(g, [9, 0, -6, -6, -3, 0, -6, 6]);
  g.fill();
  g.stroke();
  g.restore();
}
