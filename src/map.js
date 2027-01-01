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
const MS = 1 / 12;
function buildMap() {
  const c = mk(W * MS, H * MS),
    g = c.getContext('2d');
  g.scale(MS, MS);
  const b = [0, 0, W, H];
  g.fillStyle = '#d8d08c';
  g.fillRect(0, 0, W, H);
  layer(g, F.red, 0, '#d98a62', b);
  layer(g, F.jungle, 0, '#7cb87a', b);
  layer(g, F.rock, 0, '#bdb5a2', b);
  layer(g, F.snow, 0, '#f2f7fa', b);
  layer(g, F.city, 0, '#e9d8b6', b);
  layer(g, F.sand, 0, '#f7e3b4', b);
  layer(g, F.water, 0, '#58bfd0', b);
  layer(g, F.water, 1.5, '#3aa6c0', b);
  g.fillStyle = 'rgba(150,95,70,.55)';
  for (const q of BLD) if (q.kind !== 'hedge') g.fillRect(q.x, q.y, q.w, q.d);
  g.strokeStyle = '#4a3a4a';
  g.lineWidth = 22;
  g.setLineDash([60, 40]);
  g.beginPath();
  for (let s = 0; s <= TRACK.len; s += 60) {
    const p = trackAt(s);
    s ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
  }
  g.stroke();
  g.setLineDash([]);
  const l = E.filter((e) => !e.dead);
  strokeEdges(g, l, (e) => e.hw * 1.5 + 46, '#6b5560');
  strokeEdges(
    g,
    l,
    (e) => e.hw * 1.5 + 10,
    (e) => '#fff',
  );
  for (const t of ['dirt', 'cob', 'street', 'ave', 'hwy', 'pier'])
    strokeEdges(
      g,
      l.filter((e) => e.t === t),
      (e) => e.hw * 1.5 + 10,
      { dirt: '#e8c89c', cob: '#fff3dc', street: '#ffffff', ave: '#ffe08a', hwy: '#ffc04d', pier: '#c99a6a' }[t],
    );
  MAPC = c;
}
function drawRadar(c, size) {
  const g = c.getContext('2d'),
    d = Math.min(2, window.devicePixelRatio || 1);
  if (c.width !== size * d) {
    c.width = c.height = size * d;
  }
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, size, size);
  const R = size / 2;
  g.save();
  circ(g, R, R, R - 5);
  g.clip();
  g.fillStyle = '#3aa6c0';
  g.fillRect(0, 0, size, size);
  const sp = P.veh ? Math.hypot(P.vx, P.vy) : 0,
    z = lerp(0.105, 0.062, clamp(sp / 700, 0, 1));
  const rot = SET.minimap === 'rotate' ? -(P.veh ? P.veh.a : P.a) - PI / 2 : 0;
  G.rrot = G.rrot === undefined ? rot : G.rrot + angDiff(G.rrot, rot) * 0.12;
  g.translate(R, R);
  g.rotate(G.rrot);
  g.scale(z, z);
  g.translate(-P.x, -P.y);
  g.drawImage(MAPC, 0, 0, W, H);
  if (M.route && M.route.length) {
    g.strokeStyle = M.col || '#ff2a85';
    g.lineWidth = 58;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(P.x, P.y);
    for (const n of M.route) g.lineTo(n.x, n.y);
    g.stroke();
  }
  const dot = (x, y, r, col) => {
    g.fillStyle = INK;
    circ(g, x, y, (r + 1.6) / z);
    g.fill();
    g.fillStyle = col;
    circ(g, x, y, r / z);
    g.fill();
  };
  for (const p of PED)
    if (p.kind === 'foe' && !p.dead && !p.leave)
      dot(p.x, p.y, 3, p.cop ? (Math.floor(G.t * 4) % 2 ? '#ff2040' : '#2d7bff') : '#ff2a55');
    else if (p.kind === 'ally' && !p.hid) dot(p.x, p.y, 3, '#fff');
  for (const v of VEH)
    if (v.cop && !v.dead && v.d) dot(v.x, v.y, 4, Math.floor(G.t * 4) % 2 ? '#ff2040' : '#2d7bff');
    else if (v.foe || v.tgt) dot(v.x, v.y, 4.5, v.good ? '#2ecc71' : '#ff2a55');
  for (const t of M.props) if (!t.dead) dot(t.x, t.y, 3.6, '#ffb800');
  g.restore();
  const icon = (x, y, ic, col, clampIt) => {
    let dx = (x - P.x) * z,
      dy = (y - P.y) * z;
    const c2 = Math.cos(G.rrot),
      s2 = Math.sin(G.rrot),
      q = dx * c2 - dy * s2;
    dy = dx * s2 + dy * c2;
    dx = q;
    const l = Math.hypot(dx, dy),
      mR = R - 15;
    if (l > mR) {
      if (!clampIt) return;
      dx *= mR / l;
      dy *= mR / l;
    }
    g.fillStyle = INK;
    circ(g, R + dx, R + dy, 10);
    g.fill();
    g.fillStyle = col;
    circ(g, R + dx, R + dy, 8.2);
    g.fill();
    g.font = '11px serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fff';
    g.fillText(ic, R + dx, R + dy + 0.5);
  };
  if (!M.a || HEAT.lv === 0)
    for (const s of SHOPLIST) icon(s.x, s.y, { taco: '🌮', cantina: '🍺', ferre: '🔧' }[s.t], '#fff6df');
  for (const b of blips()) icon(b.x, b.y, b.ic, b.c, b.main);
  if (G.way) icon(G.way.x, G.way.y, '✕', '#ff2a85', true);
  g.save();
  g.translate(R, R);
  g.rotate(G.rrot + (P.veh ? P.veh.a : P.a));
  g.fillStyle = '#fff';
  g.strokeStyle = INK;
  g.lineWidth = 2.4;
  poly(g, [10, 0, -7, -7, -3, 0, -7, 7]);
  g.fill();
  g.stroke();
  g.restore();
  g.lineWidth = 5;
  g.strokeStyle = INK;
  circ(g, R, R, R - 4);
  g.stroke();
  g.lineWidth = 2.4;
  g.strokeStyle = CH[P.who].c;
  circ(g, R, R, R - 4);
  g.stroke();
  if (HEAT.lv && HEAT.seen < 0.1) {
    g.globalAlpha = 0.4 + 0.4 * Math.sin(G.rt * 8);
    g.strokeStyle = '#ff2040';
    g.lineWidth = 5;
    circ(g, R, R, R - 8);
    g.stroke();
    g.globalAlpha = 1;
  }
  const nx = R + Math.sin(-G.rrot) * (R - 12) * -1 * -1,
    ny = R - Math.cos(G.rrot) * (R - 12);
  g.fillStyle = '#fff';
  g.font = '800 11px "Trebuchet MS",sans-serif';
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.strokeText('N', nx, ny);
  g.fillText('N', nx, ny);
}
