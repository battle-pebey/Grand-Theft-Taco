'use strict';
/* =====================================================================
   GARAGES: drive in, change the car, keep it.
   Upgrades live in v.mod and change numbers in handling.js and looks in gfx/cars.js. Owned cars are saved in SAVE.garage.
   ===================================================================== */
const SWATCH = [
  ['Taco Red', '#b3141c'],
  ['Habanero', '#d9480f'],
  ['Mango', '#f2a313'],
  ['Elote Yellow', '#f4d03f'],
  ['Lime', '#7fb51c'],
  ['Cactus', '#1f6b3a'],
  ['Guacamole', '#4d6b2c'],
  ['Turquoise Coast', '#0f9aa0'],
  ['Pool Blue', '#2f8fd6'],
  ['Policía Blue', '#16325c'],
  ['Talavera Blue', '#1b3fb0'],
  ['Grape Soda', '#5b1f8a'],
  ['Bougainvillea', '#c2187a'],
  ['Bubblegum', '#f08bb4'],
  ['Mole Brown', '#3b2318'],
  ['Desert Sand', '#c7ad7b'],
  ['Oxblood', '#4a0d14'],
  ['Gold Tooth', '#b8892b'],
  ['Silver', '#b9bdc2'],
  ['Gunmetal', '#4a4f57'],
  ['Midnight', '#0d1420'],
  ['Black', '#08090a'],
  ['Cream', '#ece4cf'],
  ['White', '#f5f6f6'],
];
/* [key, name, options, looks only?]; an option is [value, name, price, line about it] */
const MODS = [
  [
    'engine',
    'Engine',
    [
      [0, 'Stock', 0, 'It runs. Mostly.'],
      [1, 'Cold air intake', 900, 'Breathes better than you do'],
      [2, 'Street tune', 2200, 'A cousin with a laptop'],
      [3, 'Full race build', 4800, 'Not legal in any country'],
    ],
  ],
  [
    'turbo',
    'Turbo',
    [
      [0, 'None', 0, ''],
      [1, 'Turbocharger', 3800, 'More top speed, and it whistles'],
    ],
  ],
  [
    'brakes',
    'Brakes',
    [
      [0, 'Stock', 0, ''],
      [1, 'Street pads', 400, 'Stops a little sooner'],
      [2, 'Sport discs', 1100, 'Stops quite a lot sooner'],
      [3, 'Race brakes', 2400, 'Hold on to your tacos'],
    ],
  ],
  [
    'tyres',
    'Tires',
    [
      [0, 'Stock', 0, ''],
      [1, 'Sport tires', 500, 'More grip'],
      [2, 'Semi slicks', 1400, 'Much more grip'],
      [3, 'Racing slicks', 2900, 'Glue'],
    ],
  ],
  [
    'suspension',
    'Suspension',
    [
      [0, 'Stock', 0, ''],
      [1, 'Lowered', 450, 'Less lean in corners'],
      [2, 'Sport coilovers', 1200, 'Lower and flatter'],
      [3, 'Slammed', 2200, 'Speed bumps are your enemy now'],
    ],
  ],
  [
    'armor',
    'Armor',
    [
      [0, 'None', 0, ''],
      [1, 'Plates in the doors', 1200, '+25% strength'],
      [2, 'Reinforced body', 2800, '+50% strength'],
      [3, 'Cartel spec', 5500, '+75% strength. Do not ask'],
    ],
  ],
  [
    'nitro',
    'Nitro',
    [
      [0, 'None', 0, ''],
      [1, 'Nitrous bottle', 2600, 'Same button as the taco truck'],
    ],
  ],
  [
    'hydro',
    'Hydraulics',
    [
      [0, 'None', 0, ''],
      [1, 'Hydraulic pumps', 1900, 'Makes the car jump'],
    ],
  ],
  ['col', 'Paint', SWATCH.map(([n, c]) => [c, n, 350, '']), 1],
  [
    'finish',
    'Finish',
    [
      ['metallic', 'Metallic', 200, 'Flakes that catch the sun'],
      ['gloss', 'Gloss', 200, 'Plain and shiny'],
      ['satin', 'Satin', 500, 'Soft shine'],
      ['matte', 'Matte', 600, 'No shine at all'],
      ['chrome', 'Chrome', 4000, 'Visible from space'],
    ],
    1,
  ],
  [
    'rims',
    'Wheels',
    [
      ['', 'Factory', 0, ''],
      ['#0b0b0c', 'Black', 500, ''],
      ['#d9dcdf', 'Polished silver', 500, ''],
      ['#d9a83a', 'Gold', 900, ''],
      ['#8c5a34', 'Bronze', 700, ''],
      ['#b3141c', 'Red', 600, ''],
      ['#f5f6f6', 'White', 600, ''],
    ],
    1,
  ],
  [
    'tint',
    'Windows',
    [
      [0, 'Clear', 0, ''],
      [1, 'Light smoke', 150, ''],
      [2, 'Dark smoke', 250, ''],
      [3, 'Limo', 400, 'Nobody can see you singing'],
    ],
    1,
  ],
  [
    'spoiler',
    'Spoiler',
    [
      [0, 'None', 0, ''],
      [1, 'Lip', 350, ''],
      [2, 'Street wing', 800, ''],
      [3, 'Race wing', 1500, 'Dries laundry too'],
    ],
    1,
  ],
  [
    'neon',
    'Neon',
    [
      ['', 'None', 0, ''],
      ['#ff2a85', 'Pink', 700, ''],
      ['#00d8ff', 'Blue', 700, ''],
      ['#39ff6a', 'Green', 700, ''],
      ['#ffb800', 'Amber', 700, ''],
      ['#9b4dff', 'Purple', 700, ''],
      ['#ff3020', 'Red', 700, ''],
    ],
    1,
  ],
  [
    'horn',
    'Horn',
    [
      [0, 'Factory', 0, ''],
      [1, 'Truck', 200, 'Big and rude'],
      [2, 'La Cucaracha', 450, 'You know the one'],
      [3, 'Mariachi trumpets', 600, 'For special occasions'],
      [4, 'Angry goat', 300, 'Clears a junction'],
    ],
  ],
];
const canMod = (k) => !VM[k].boat && !VM[k].fly && !VM[k].rail && !['tank', 'float', 'cart', 'loco', 'boxcar'].includes(k);
const garages = () => {
  if (typeof GARAGES !== 'undefined' && GARAGES.length) return GARAGES;
  const q = PLACES.garage; // until the drive-in buildings are on the map
  return q ? [{ name: q.name, x: q.x, y: q.y, a: -PI / 2 }] : [];
};
const ownCars = () => (SAVE.garage = SAVE.garage || []);
const carPrice = (k) => Math.round((VM[k].mx * 9 + VM[k].acc * 6 + (VM[k].heavy || 1) * 900) / 100) * 100;

function garageNear() {
  if (M.a || P.ent || G.garage) return null;
  for (const g of garages()) {
    const d = dist(P.x, P.y, g.x, g.y);
    if (d > (P.veh ? 85 : 60)) continue;
    const n = `<b>${esc(g.name)}</b>`,
      busy = () => {
        toast('The mechanics do not open the door while the police are watching.');
        SFX.bad();
      };
    if (P.veh) {
      if (!canMod(P.veh.m) || Math.hypot(P.vx, P.vy) > 130) return null;
      return { t: 'Drive into ' + n, f: () => (HEAT.lv ? busy() : openGarage(g, P.veh)) };
    }
    if (ownCars().length) return { t: 'Pick up one of your cars at ' + n, f: () => (HEAT.lv ? busy() : openGarage(g, null)) };
  }
  return null;
}
function openGarage(spot, v) {
  freeMouse();
  for (const k in KEY) KEY[k] = false;
  MOUSE.down = MOUSE.rdown = false;
  const g = (G.garage = { spot, v, cat: -1, i: 0, yaw: 0.7, pitch: 0.16, ty: 0.7, drag: 0, t: 0 });
  G.modal = true;
  document.body.classList.add('ingarage');
  if (v) {
    const b = spot.bay || spot;
    Object.assign(v, { x: b.x, y: b.y, a: b.a || 0, vx: 0, vy: 0, f: 0, av: 0, yr: 0, st: 0, ga: 0, gl: 0, thr: 0, slip: 0 });
    P.x = v.x;
    P.y = v.y;
    v.gy = groundH(v.x, v.y, v.gy);
    for (const o of VEH) if (o !== v && !o.mission && dist(o.x, o.y, v.x, v.y) < 100) o.gone = 1;
    purge(VEH);
    v.mod = v.mod || {};
    sfxAt('shutter', v.x, v.y);
  }
  g.keep = v ? JSON.stringify([v.col, v.mod]) : '';
  drawGarage();
}
function closeGarage() {
  const g = G.garage,
    v = g.v;
  if (v) {
    undoPreview();
    keepCar(v);
    if (v.op && v.op.hood) openDoor(v, 'hood', 0);
    // roll out nose first
    const a = (g.spot.a || 0) + PI;
    Object.assign(v, { x: g.spot.x, y: g.spot.y, a, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 });
    P.x = v.x;
    P.y = v.y;
    CAM.yaw = a;
    CAM.pitch = 0.17;
    sfxAt('shutter', v.x, v.y);
  }
  G.garage = null;
  G.modal = false;
  document.body.classList.remove('ingarage');
  const e = $('#garage');
  if (e) e.remove();
  grabMouse();
  saveGame(true);
  hudDirty = true;
}
/* owned cars are written back whenever they change */
function keepCar(v) {
  if (!v.own || v.slot === undefined) return;
  ownCars()[v.slot] = { m: v.m, col: v.col, mod: v.mod };
}
function undoPreview() {
  const g = G.garage;
  if (!g.v || !g.keep) return;
  const [c, m] = JSON.parse(g.keep);
  g.v.col = c;
  g.v.mod = m;
}
const modNow = (v, k) => (k === 'col' ? v.col : k === 'finish' ? v.mod.finish || 'metallic' : v.mod[k] || (typeof MODS.find((q) => q[0] === k)[2][0][0] === 'number' ? 0 : ''));
const setMod = (v, k, x) => {
  if (k === 'col') v.col = x;
  else v.mod = { ...v.mod, [k]: x };
};
/* the list on the left: [name, right-hand text, action, preview?, greyed out?, colour?] */
function garageRows() {
  const g = G.garage,
    v = g.v,
    d = typeof discount === 'function' ? discount() / 100 : 1,
    pr = (n) => Math.round((n * Math.min(1, d)) / 10) * 10,
    pay = (n, f) => () => {
      if (SAVE.cash < n) {
        SFX.bad();
        g.msg = 'Not enough money. The mechanic pretends not to notice.';
        return;
      }
      SAVE.cash -= n;
      f();
      SFX.coin();
      sfxAt('wrench', P.x, P.y);
      if (v) {
        g.keep = JSON.stringify([v.col, v.mod]);
        keepCar(v);
      }
      hudDirty = true;
    };
  if (g.cat === -2 || !v) {
    const l = ownCars().map((c, i) => [
      VM[c.m].n,
      v && v.slot === i ? 'This one' : 'Take it out',
      v && v.slot === i ? null : () => takeOut(i),
      null,
      0,
      c.col,
    ]);
    return l.length ? l : [['No cars yet', '', null, null, 1]];
  }
  if (g.cat === -1) {
    const hurtK = 1 - v.hp / maxHp(v),
      fix = hurtK > 0.01 || v.dents || v.off || v.out ? Math.max(50, pr(Math.round(hurtK * 600 + (v.dents ? 250 : 0)))) : 0,
      rows = [['Repair', fix ? '$' + fmt(fix) : 'Good as new', fix ? pay(fix, () => repairCar(v)) : null, null, !fix]];
    MODS.forEach((q, i) => {
      if (q[0] === 'hydro' && VM[v.m].hop) return;
      if (q[0] === 'nitro' && VM[v.m].nitro) return;
      if (!REAL[v.m] && ['finish', 'rims', 'tint', 'spoiler', 'suspension'].includes(q[0])) return;
      if (REAL[v.m] && REAL[v.m].x && ['col', 'finish', 'rims', 'tint', 'spoiler'].includes(q[0])) return; // one-piece models keep their paint
      if (VM[v.m].bike && ['hydro', 'neon', 'armor'].includes(q[0])) return;
      if (q[0] === 'engine' && VM[v.m].ev) q = ['engine', 'Motor', q[2]];
      if (q[0] === 'turbo' && VM[v.m].ev) return;
      const cur = q[2].find((o) => o[0] === modNow(v, q[0]));
      rows.push([q[1], cur ? cur[1] : 'Custom', () => ((g.cat = i), (g.i = Math.max(0, q[2].indexOf(cur))))]);
    });
    if (!v.own) {
      const p = pr(carPrice(v.m));
      rows.push([
        'Make it yours',
        ownCars().length >= 12 ? 'Garage full' : '$' + fmt(p),
        ownCars().length >= 12
          ? null
          : pay(p, () => {
              v.own = 1;
              v.slot = ownCars().length;
              ownCars().push({ m: v.m, col: v.col, mod: v.mod });
              g.msg = 'New papers, new plates. It is yours and waits here whenever you need it.';
            }),
      ]);
    }
    rows.push(['Your cars', ownCars().length + ' of 12', () => ((g.cat = -2), (g.i = 0))]);
    rows.push(['Drive out', '', closeGarage]);
    return rows;
  }
  const [key, , opts] = MODS[g.cat],
    saved = JSON.parse(g.keep),
    have = key === 'col' ? saved[0] : modNow({ col: saved[0], mod: saved[1] }, key);
  return opts.map(([x, n, p, line]) => [
    n,
    have === x ? 'Fitted' : p ? '$' + fmt(pr(p)) : 'Free',
    have === x
      ? null
      : pay(pr(p), () => {
          setMod(v, key, x);
          if (key === 'armor') v.hp = maxHp(v);
          g.msg = line;
        }),
    () => {
      undoPreview();
      setMod(v, key, x);
      if (key === 'horn') SFX.horn();
    },
    0,
    key === 'col' || key === 'neon' || key === 'rims' ? x : null,
    line,
  ]);
}
function repairCar(v) {
  v.hp = maxHp(v);
  v.dents = v.off = v.out = v.op = v.dark = null;
  v.swing = null;
  v.fire = v.burn = v.flat = v.steam = v.ra = v.rw = 0;
  const o = OB.veh.get(v);
  if (o) {
    dropVeh(o);
    OB.veh.delete(v);
  }
}
function takeOut(i) {
  const g = G.garage,
    c = ownCars()[i],
    b = g.spot.bay || g.spot;
  if (g.v) {
    undoPreview();
    keepCar(g.v);
    g.v.gone = 1;
  }
  for (const o of VEH) if (o.slot === i && o.own) o.gone = 1; // one of each: it is brought back from wherever you left it
  purge(VEH);
  const v = mkVeh(c.m, b.x, b.y, b.a || 0, { col: c.col, mod: c.mod || {}, own: 1, keep: 1, slot: i, taken: 1 });
  v.hp = maxHp(v);
  P.veh = v;
  P.x = v.x;
  P.y = v.y;
  g.v = v;
  g.cat = -1;
  g.i = 0;
  g.keep = JSON.stringify([v.col, v.mod]);
  SFX.select();
}
function drawGarage() {
  const g = G.garage;
  if (!g) return;
  let e = $('#garage');
  if (!e) {
    e = document.createElement('div');
    e.id = 'garage';
    document.body.appendChild(e);
    e.addEventListener('pointerdown', (q) => {
      if (q.target === e) g.drag = 1;
    });
    addEventListener('pointerup', () => (g.drag = 0));
    e.addEventListener('pointermove', (q) => {
      if (!g.drag) return;
      g.ty -= q.movementX * 0.008;
      g.pitch = clamp(g.pitch + q.movementY * 0.004, 0.02, 0.6);
    });
  }
  const rows = garageRows(),
    v = g.v,
    bar = (n, x) => `<div class="gs"><span>${n}</span><i style="--w:${Math.round(clamp(x, 0.04, 1) * 100)}%"></i></div>`;
  g.i = clamp(g.i, 0, rows.length - 1);
  const title = !v || g.cat === -2 ? 'Your cars' : g.cat >= 0 ? MODS[g.cat][1] : VM[v.m].n;
  e.innerHTML = `<div class="gp"><header><small>${esc(g.spot.name)}</small><h2>${esc(title)}</h2></header><ul role="listbox" aria-label="${esc(title)}">${rows
    .map(
      ([n, r, f, , dim, col], i) =>
        `<li role="option" data-i="${i}" aria-selected="${i === g.i}" class="${dim ? 'dim' : ''}">${col ? `<em style="background:${esc(col)}"></em>` : ''}<span>${esc(n)}</span><b>${esc(r)}</b></li>`,
    )
    .join('')}</ul><footer>${esc(g.msg || (rows[g.i] && rows[g.i][6]) || '')}</footer></div>${
    v
      ? `<div class="gi"><div class="gm">$${fmt(SAVE.cash)}</div>${bar('Top speed', topOf(v) / 1000)}${bar('Acceleration', pullOf(v) / 480)}${bar('Braking', (HND[v.m].brake * (1 + 0.12 * modOf(v, 'brakes'))) / 640)}${bar('Grip', gripOf(v) / 520)}${bar('Strength', maxHp(v) / 420)}</div>`
      : `<div class="gi"><div class="gm">$${fmt(SAVE.cash)}</div></div>`
  }<div class="gk"><span><kbd>↑</kbd><kbd>↓</kbd> Choose</span><span><kbd>Enter</kbd> Select</span><span><kbd>Esc</kbd> ${g.cat === -1 || !v ? 'Leave' : 'Back'}</span><span>Drag to look around</span></div>`;
  $$('li', e).forEach((li) => {
    li.onmouseenter = () => garagePick(+li.dataset.i);
    li.onclick = () => garageGo();
  });
  const on = $('li[aria-selected="true"]', e);
  if (on) on.scrollIntoView({ block: 'nearest' });
}
function garagePick(i) {
  const g = G.garage,
    n = garageRows().length;
  i = (i + n) % n;
  if (i === g.i && g.seen === g.cat) return;
  g.i = i;
  g.seen = g.cat;
  g.msg = '';
  const r = garageRows()[i];
  if (r[3]) r[3]();
  SFX.hover();
  const e = $('#garage');
  if (!e) return;
  // redraw without rebuilding the list under the pointer
  $$('li', e).forEach((li) => li.setAttribute('aria-selected', +li.dataset.i === i));
  const on = $('li[aria-selected="true"]', e);
  if (on) on.scrollIntoView({ block: 'nearest' });
  $('footer', e).textContent = r[6] || '';
  const v = g.v,
    st = $$('.gs i', e);
  if (v && st.length)
    [topOf(v) / 1000, pullOf(v) / 480, (HND[v.m].brake * (1 + 0.12 * modOf(v, 'brakes'))) / 640, gripOf(v) / 520, maxHp(v) / 420].forEach((x, k) =>
      st[k].style.setProperty('--w', Math.round(clamp(x, 0.04, 1) * 100) + '%'),
    );
}
function garageGo() {
  const g = G.garage,
    r = garageRows()[g.i];
  if (!r || !r[2]) return SFX.bad();
  g.msg = '';
  r[2]();
  if (G.garage) drawGarage();
}
function garageBack() {
  const g = G.garage;
  SFX.back();
  if (!g.v || g.cat === -1) return closeGarage();
  undoPreview();
  g.i = g.cat >= 0 ? 1 : 0;
  g.cat = -1;
  g.msg = '';
  drawGarage();
}
addEventListener(
  'keydown',
  (e) => {
    if (!G.garage) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    const c = e.code;
    if (c === 'ArrowUp' || c === 'KeyW') garagePick(G.garage.i - 1);
    else if (c === 'ArrowDown' || c === 'KeyS') garagePick(G.garage.i + 1);
    else if (e.repeat) return;
    else if (['Enter', 'Space', 'KeyE', 'ArrowRight', 'KeyD'].includes(c)) garageGo();
    else if (['Escape', 'Backspace', 'ArrowLeft', 'KeyA'].includes(c)) garageBack();
  },
  true,
);
/* camera circles the car and looks at the part you are changing */
const GVIEW = { rims: [1.35, 0.06], spoiler: [2.7, 0.24], neon: [0.9, 0.1], brakes: [1.3, 0.05], tyres: [1.3, 0.05], suspension: [1.45, 0.05], turbo: [0.25, 0.22], engine: [0.3, 0.24] };
function garageUpd(dt) {
  const g = G.garage,
    v = g.v,
    at = v || g.spot,
    L = v ? VM[v.m].l : 60;
  const k = g.cat >= 0 ? MODS[g.cat][0] : '';
  if (g.vk !== k) {
    g.vk = k;
    if (GVIEW[k]) [g.ty, g.tp] = GVIEW[k];
    else g.tp = 0.16;
    if (v) {
      const hood = k === 'engine' || k === 'turbo';
      if (hood || (v.op && v.op.hood)) openDoor(v, 'hood', hood ? 1 : 0);
    }
  }
  if (!g.drag && g.cat === -1) g.ty += dt * 0.1;
  if (!g.drag && g.tp !== undefined) g.pitch = lerp(g.pitch, g.tp, 1 - Math.exp(-dt * 3));
  g.yaw = lerp(g.yaw, g.ty, 1 - Math.exp(-dt * 5));
  const D2 = L * 0.72 + 36,
    a = (v ? v.a : g.spot.a || 0) + g.yaw,
    h = groundH(at.x, at.y),
    cx = Math.cos(a),
    cy = Math.sin(a);
  CAM.x = at.x;
  CAM.y = at.y;
  CAM.px = at.x + cx * D2 * Math.cos(g.pitch);
  CAM.pz = at.y + cy * D2 * Math.cos(g.pitch);
  CAM.py = h + 11 + Math.sin(g.pitch) * D2;
  const near = camBlock(at.x, h + 12, at.y, CAM.px, CAM.py, CAM.pz); // stay inside the walls
  CAM.px = lerp(at.x, CAM.px, near);
  CAM.pz = lerp(at.y, CAM.pz, near);
  CAM.py = lerp(h + 12, CAM.py, near);
  CAM.yaw = a + PI;
  CAM.pitch = Math.atan2(CAM.py - h - 9, D2 * Math.cos(g.pitch));
  CAM.fov = lerp(CAM.fov || 50, near < 0.95 ? 66 : 46, 0.2);
  // the car sits to the right of the menu
  CAM.yaw -= 0.16;
  theftUpd(dt);
}
