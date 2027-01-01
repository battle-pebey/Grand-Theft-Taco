'use strict';
/* ---------- the map in the pause menu: letters for jobs, click to set a GPS route ---------- */
function setGPS(x, y) {
  G.way = { x, y };
  M.routeT = 0;
  // the game is paused here, so work the route out now instead of on the next step
  if (!M.a) M.mkRoute(G.way);
}
function clearGPS() {
  G.way = null;
  M.routeT = 0;
  if (!M.a) M.route = null;
}
const MAPV = { z: 2.4 };
function mapScreen(b) {
  b.innerHTML = `<div id="mapwrap"><canvas id="mapc"></canvas><div id="mapinfo"></div><div id="maplist" class="scroll"></div></div>
   <div id="maphelp"><span><kbd>Click</kbd>Set or clear GPS</span><span><kbd>Scroll</kbd>Zoom</span><span><kbd>Drag</kbd>Move</span><span><kbd>Esc</kbd>Back to the game</span></div>`;
  const c = $('#mapc'),
    w = $('#mapwrap'),
    V2 = { z: MAPV.z, x: P.x, y: P.y };
  let hov = null;
  const fit = () => {
    const d = Math.min(2, devicePixelRatio || 1);
    c.width = w.clientWidth * d;
    c.height = w.clientHeight * d;
  };
  fit();
  const base = () => Math.min(w.clientWidth / W, w.clientHeight / H),
    sc = () => base() * V2.z,
    S = (x, y) => [(x - V2.x) * sc() + w.clientWidth / 2, (y - V2.y) * sc() + w.clientHeight / 2];
  const marks = mapMarks(true);
  const shown = () => marks.filter((m) => m.k !== 'shop' || V2.z > 1.7);
  const label = (g, t, x, y, px, col) => {
    g.font = `700 ${px}px Passion, Impact, sans-serif`;
    g.lineJoin = 'round';
    g.lineWidth = px * 0.22;
    g.strokeStyle = 'rgba(0,0,0,.75)';
    g.strokeText(t, x, y);
    g.fillStyle = col;
    g.fillText(t, x, y);
  };
  const OLD = { sm: [9600, 1500], tr: [2300, 5600], sc: [8000, 3000], ls: [13200, 7700], pd: [7600, 9250] };
  const draw = () => {
    if (!c.isConnected) return;
    V2.x = clamp(V2.x, 0, W);
    V2.y = clamp(V2.y, 0, H);
    const d = c.width / w.clientWidth,
      g = c.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = MAPCOL.sea;
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = 'high';
    g.drawImage(MAPC, ...S(0, 0), W * sc(), H * sc());
    const z = HEAT.zone;
    if (z) {
      g.fillStyle = 'rgba(214,40,40,.3)';
      circ(g, ...S(z.x, z.y), z.r * sc());
      g.fill();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const r of REG) {
      const o = r.lx !== undefined ? [r.lx, r.ly] : OLD[r.id];
      if (o) label(g, r.name, ...S(...o), clamp(11 * V2.z, 15, 34), 'rgba(255,255,255,.9)');
    }
    if (V2.z > 2.6)
      for (const p of Object.values(PLACES))
        if (!p.sea) label(g, p.name, ...S(p.x, p.y - 30), 13, 'rgba(255,255,255,.8)');
    if (M.route && M.route.length) {
      g.lineJoin = g.lineCap = 'round';
      for (const [lw, col] of [
        [8, 'rgba(0,0,0,.5)'],
        [5, gpsCol()],
      ]) {
        g.lineWidth = lw;
        g.strokeStyle = col;
        g.beginPath();
        g.moveTo(...S(P.x, P.y));
        for (const n of M.route) g.lineTo(...S(n.x, n.y));
        g.stroke();
      }
    }
    for (const m of shown()) drawMark(g, m, ...S(m.x, m.y), (m.k === 'job' ? 25 : 20) * (m === hov ? 1.35 : 1));
    if (G.way) drawMark(g, { i: 'map', c: GPSCOL.way }, ...S(G.way.x, G.way.y - 8 / sc()), 30);
    const [a, b2] = S(P.x, P.y);
    g.save();
    g.translate(a, b2);
    g.rotate(P.a);
    g.fillStyle = CH[P.who].c;
    g.strokeStyle = '#fff';
    g.lineWidth = 2.5;
    poly(g, [14, 0, -9, -9, -4, 0, -9, 9]);
    g.fill();
    g.stroke();
    g.restore();
  };
  const info = (m) => {
    const e = $('#mapinfo');
    if (!m) {
      e.innerHTML = '';
      return;
    }
    const mi = (dist(P.x, P.y, m.x, m.y) / 14.4 / 1609).toFixed(1);
    const sub =
      m.k === 'job'
        ? `${m.m.side ? 'Stranger' : CH[m.who].s}. ${m.m.b}`
        : m.k === 'sale'
          ? `For sale: $${fmt(blips().find((q) => q.pr && q.pr.t === m.n)?.pr.price || 0)}`
          : m.k === 'char'
            ? 'Call them from your phone to meet up.'
            : regionAt(m.x, m.y).name;
    e.innerHTML = `<h4>${esc(m.n)}</h4><p>${esc(sub)}</p><p class="mi">${mi} mi away</p>`;
  };
  const way = (m) => {
    if (G.way && dist(G.way.x, G.way.y, m.x, m.y) < 60) clearGPS();
    else setGPS(m.x, m.y);
    SFX.blip();
    draw();
  };
  // the list on the right, like the legend in the big games
  const L = $('#maplist'),
    groups = new Map();
  for (const m of marks) {
    const k = m.k === 'shop' ? 'shop' + m.s : m.k + m.n;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(m);
  }
  const near1 = (l) => l.reduce((a, q) => (dist(q.x, q.y, P.x, P.y) < dist(a.x, a.y, P.x, P.y) ? q : a));
  const rank = { b: 0, job: 1, char: 2, shop: 3, sale: 4 };
  const SHOPN = { taco: 'Food', cantina: 'Cantina: rest and save', ferre: 'Gun store', gun: 'Gun store', garage: 'Garage' };
  for (const l of [...groups.values()].sort((a, q) => rank[a[0].k] - rank[q[0].k])) {
    const m = near1(l),
      q = document.createElement('button');
    q.innerHTML = `<span class="mk" style="color:${m.c}">${m.l ? esc(m.l) : m.dot ? '●' : ico(m.i)}</span><span>${esc(m.k === 'shop' ? SHOPN[m.s] || m.n : m.n)}</span>${l.length > 1 ? `<small>${l.length}</small>` : ''}`;
    q.onmouseenter = q.onfocus = () => {
      hov = m;
      info(m);
      draw();
    };
    q.onclick = () => {
      V2.x = m.x;
      V2.y = m.y;
      way(m);
    };
    L.appendChild(q);
  }
  draw();
  document.fonts && document.fonts.ready.then(draw);
  const rs = () => {
    if (!c.isConnected) return removeEventListener('resize', rs);
    fit();
    draw();
  };
  addEventListener('resize', rs);
  const pos = (e) => {
    const r = c.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const pickAt = (x, y) => {
    let b3 = null,
      bd = 20;
    for (const m of shown()) {
      const q = S(m.x, m.y),
        d = Math.hypot(q[0] - x, q[1] - y) - (m.k === 'job' ? 5 : 0);
      if (d < bd) {
        bd = d;
        b3 = m;
      }
    }
    return b3;
  };
  const world = (x, y) => [(x - w.clientWidth / 2) / sc() + V2.x, (y - w.clientHeight / 2) / sc() + V2.y];
  c.addEventListener(
    'wheel',
    (e) => {
      const q = pos(e),
        a = world(...q);
      V2.z = MAPV.z = clamp(V2.z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), 1, 9);
      const n = world(...q); // keep the spot under the pointer still
      V2.x += a[0] - n[0];
      V2.y += a[1] - n[1];
      draw();
    },
    { passive: true },
  );
  let dr = null;
  c.onpointerdown = (e) => {
    dr = { x: e.clientX, y: e.clientY, vx: V2.x, vy: V2.y, m: 0 };
    c.setPointerCapture(e.pointerId);
  };
  c.onpointermove = (e) => {
    if (!dr) {
      const m = pickAt(...pos(e));
      if (m !== hov) {
        hov = m;
        info(m);
        draw();
      }
      return;
    }
    const dx = e.clientX - dr.x,
      dy = e.clientY - dr.y;
    if (Math.hypot(dx, dy) > 6) dr.m = 1;
    if (dr.m) {
      V2.x = dr.vx - dx / sc();
      V2.y = dr.vy - dy / sc();
      draw();
    }
  };
  c.onpointerup = (e) => {
    const was = dr;
    dr = null;
    if (!was || was.m) return;
    const q = pos(e),
      m = pickAt(...q);
    if (m) way(m);
    else {
      const [x, y] = world(...q);
      if (G.way && Math.hypot(S(G.way.x, G.way.y)[0] - q[0], S(G.way.x, G.way.y)[1] - q[1]) < 18) {
        clearGPS();
        SFX.blip();
        draw();
      } else if (x > 0 && y > 0 && x < W && y < H) way({ x, y });
    }
  };
}
