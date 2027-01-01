'use strict';
/* =====================================================================
   09 MAIN: input routing, camera, game loop, boot
   ===================================================================== */
function near2(o, r) {
  return dist(P.x, P.y, o.x, o.y) < r;
}
/* What a key press would do right now: {t: the words on the prompt, f: what happens, k: which key}.
   Missions are not here: they start when you step into their ring (M.idle). */
function context() {
  if (DLG.cut || MINI.on || G.modal || P.dead || G.sw) return null;
  if (!M.a)
    for (const b of blips()) {
      if (!b.pr || !near2(b, P.veh ? 90 : 54)) continue;
      return {
        k: 'E',
        t: `Buy <b>${esc(b.pr.t)}</b> for $${fmt(b.pr.price)} (earns $${b.pr.inc} a minute)`,
        f: () => {
          if (SAVE.cash < b.pr.price) {
            toast('You cannot afford it. The realtor is trying not to laugh.');
            SFX.bad();
            return;
          }
          SAVE.cash -= b.pr.price;
          SAVE.props[b.pr.id] = 1;
          SFX.pass();
          banner('SOLD', b.pr.t + ' is yours', CH[P.who].c, 3.4, 'PROPERTY');
          saveGame(true);
        },
      };
    }
  if (P.veh) return null;
  for (const s of SHOPLIST)
    if (dist(P.x, P.y, s.x, s.y + 10) < 58)
      return {
        k: 'E',
        t: `${s.t === 'taco' ? 'Eat at' : s.t === 'cantina' ? 'Rest at' : 'Browse'} <b>${esc(s.name)}</b>`,
        f: () => UI.shop(s),
      };
  for (const w in Crew.body) {
    const b = Crew.body[w];
    if (!b.gone && near2(b, 46))
      return {
        k: 'E',
        t: `Hang out with <b>${CH[w].s}</b>`,
        f: () => {
          Crew.join(w, b.x, b.y);
          DLG.say([w + '|' + lineFor(w, 'arrive')]);
        },
      };
  }
  const v = nearVeh();
  if (v) return { k: 'F', t: `${v.d ? 'Steal' : 'Take'} <b>${esc(VM[v.m].n)}</b>`, f: () => enterVeh(v) };
  const b = chatty();
  if (b) return { k: 'E', t: 'Practice your Spanish', f: () => talk(b) };
  return null;
}
/* somebody close enough, and calm enough, to talk to */
function chatty() {
  if (P.veh || HEAT.lv || (M.a && !(M.st && M.st.k === 'go'))) return null;
  let b = null,
    d = 50;
  for (const p of PED)
    if (p.kind === 'ped' && !p.dead && !p.keep && p.st === 'walk') {
      const q = dist(p.x, p.y, P.x, P.y);
      if (q < d) {
        d = q;
        b = p;
      }
    }
  return b;
}
function nearVeh() {
  let b = null,
    bd = 1e9;
  for (const v of VEH) {
    if (v.dead || v.tgt || VM[v.m].rail || (VM[v.m].fly && v.z > 40)) continue;
    const d = dist(v.x, v.y, P.x, P.y) - VM[v.m].l * 0.4;
    if (d < 44 && d < bd && Math.hypot(v.vx, v.vy) < 240) {
      bd = d;
      b = v;
    }
  }
  return b;
}
/* E: talk, buy, shop. In a car it is the horn. */
function interact() {
  const c = context();
  if (c && c.k !== 'F') c.f();
  else if (P.veh) horn();
  else {
    const b = chatty();
    if (b) talk(b);
  }
}
/* F: in and out of vehicles */
function vehKey() {
  if (P.ent && window.cancelEnter) return window.cancelEnter();
  if (P.veh) return exitVeh();
  const v = nearVeh();
  if (v) enterVeh(v);
  else if (TOUCH.on) interact();
}
function horn() {
  SFX.horn();
  if (P.veh.m === 'tacotruck') SFX.jingle();
  panic(P.x, P.y, 120);
}
/* keys whose work belongs to other files; they do nothing until that file defines the function */
const HOOK = {
  KeyR: 'reloadWeapon',
  KeyG: 'throwGrenade',
  ControlLeft: 'toggleCrouch',
  KeyH: 'toggleLights',
  KeyK: 'toggleTrunk',
};
function vehSpecial() {
  const v = P.veh;
  if (!v) return;
  const m = VM[v.m];
  if (m.hop) {
    if (!(v.hop > 0)) {
      v.hop = 1;
      SFX.hop();
      for (const p of PED)
        if (p.kind === 'foe' && !p.dead && dist(p.x, p.y, v.x, v.y) < 110)
          hurt(p, 20, 'p', Math.atan2(p.y - v.y, p.x - v.x), 1);
    }
  } else if (m.nitro) {
    if ((v.nt || 0) < G.t) {
      v.nitro = 2.2;
      v.nt = G.t + 7;
      SFX.special();
      SFX.jingle();
    } else toast('Nitro is cooling down.');
  } else SFX.horn();
}
function onKey(e) {
  const c = e.code;
  if (c === 'F11') {
    e.preventDefault();
    toggleFullscreen();
    return;
  }
  if (/^F[567]$/.test(c)) e.preventDefault(); // F5 would reload the page
  if (G.state === 'loading') {
    if (c === 'Space' || c === 'Enter' || c === 'Escape') LOAD.skip = true;
    return;
  }
  if (MINI.on) {
    if (!e.repeat) HITS.push({ code: c, key: +(c.match(/\d$/) || [0])[0] });
    e.preventDefault();
    return;
  }
  if (G.modal) {
    const q = c.match(/^(?:Digit|Numpad)([1-9])$/);
    if (q) {
      const b = $$('#modal .opt')[q[1] - 1];
      if (b && !b.disabled) b.click();
    }
    if (c === 'Escape' && $('#lv')) closeModal();
    return;
  }
  if (!$('#panel').classList.contains('hide')) {
    if (c === 'Escape') UI.closePanel();
    return;
  }
  if (G.state === 'title') {
    const b = $$('#menu button'),
      i = b.indexOf(document.activeElement);
    if (c === 'ArrowDown' || c === 'KeyS') {
      b[(i + 1) % b.length].focus();
      SFX.hover();
    }
    if (c === 'ArrowUp' || c === 'KeyW') {
      b[(i - 1 + b.length) % b.length].focus();
      SFX.hover();
    }
    return;
  }
  if (G.state !== 'play') return;
  if (G.paused) {
    if (c === 'Escape' || c === 'KeyP') UI.resume();
    else if (c === 'KeyQ' || (c === 'ArrowLeft' && e.target.type !== 'range')) (UI.go(UI.tab - 1), SFX.pluck());
    else if (c === 'KeyE' || (c === 'ArrowRight' && e.target.type !== 'range')) (UI.go(UI.tab + 1), SFX.pluck());
    return;
  }
  if (e.repeat || G.sw) return;
  if (DLG.cut) {
    if (c === 'Escape') DLG.skip();
    else if (['Space', 'Enter', 'KeyE'].includes(c)) DLG.tap();
    return;
  }
  if (HOOK[c]) return void (window[HOOK[c]] && window[HOOK[c]]());
  const n = c.match(/^Digit([1-9])$/);
  if (n) {
    const w = curList()[n[1] - 1];
    if (window.selectSlot) window.selectSlot(+n[1]);
    else if (w) {
      P.wp = w;
      SFX.tick();
      hudDirty = true;
    }
    return;
  }
  // the same keys as GTA V on a PC
  switch (c) {
    case 'Escape':
    case 'KeyP':
      UI.pause();
      break;
    case 'KeyM':
      UI.pause(0);
      break;
    case 'F5':
      switchChar('brad');
      break;
    case 'F6':
      switchChar('kyle');
      break;
    case 'F7':
      switchChar('cletus');
      break;
    case 'CapsLock':
      toggleSpecial();
      break;
    case 'KeyV':
      CAM.view = (CAM.view + 1) % 4;
      CAM.zoom = 1;
      CST.t = 0;
      ticker('Camera', VIEWS[CAM.view]);
      SFX.tick();
      break;
    case 'KeyE':
    case 'Enter':
      interact();
      break;
    case 'KeyF':
      vehKey();
      break;
    case 'KeyQ':
      if (P.veh) Radio.tune(1);
      else if (window.takeCover) window.takeCover();
      break;
    case 'Period':
      if (P.veh) Radio.tune(1);
      break;
    case 'Comma':
      if (P.veh) Radio.tune(-1);
      break;
    case 'KeyX':
      vehSpecial();
      break;
    case 'KeyT':
      intimidate();
      break;
    case 'Digit0':
      cycleWeapon(1);
      break;
  }
}
/* touch controls */
function touchSetup() {
  if (!(matchMedia('(pointer:coarse)').matches && 'ontouchstart' in window)) return;
  TOUCH.on = true;
  document.body.classList.add('touch');
  const s = $('#stick'),
    k = $('#knob'),
    n = $('#knob i');
  let id = null,
    ox = 0,
    oy = 0;
  s.addEventListener(
    'touchstart',
    (e) => {
      const t = e.changedTouches[0];
      id = t.identifier;
      ox = t.clientX;
      oy = t.clientY;
      k.style.left = ox - 56 + 'px';
      k.style.bottom = innerHeight - oy - 56 - (innerHeight - s.getBoundingClientRect().bottom) + 'px';
      e.preventDefault();
    },
    { passive: false },
  );
  s.addEventListener(
    'touchmove',
    (e) => {
      for (const t of e.changedTouches)
        if (t.identifier === id) {
          const dx = t.clientX - ox,
            dy = t.clientY - oy,
            l = Math.hypot(dx, dy) || 1,
            m = Math.min(46, l);
          n.style.transform = `translate(${(dx / l) * m}px,${(dy / l) * m}px)`;
          TOUCH.mx = ((dx / l) * m) / 46;
          TOUCH.my = ((dy / l) * m) / 46;
        }
      e.preventDefault();
    },
    { passive: false },
  );
  const lk = {};
  cv.addEventListener(
    'touchstart',
    (e) => {
      for (const t of e.changedTouches) lk[t.identifier] = [t.clientX, t.clientY];
      e.preventDefault();
    },
    { passive: false },
  );
  cv.addEventListener(
    'touchmove',
    (e) => {
      for (const t of e.changedTouches) {
        const q = lk[t.identifier];
        if (!q) continue;
        lookBy((t.clientX - q[0]) * 0.0065, (t.clientY - q[1]) * 0.005);
        q[0] = t.clientX;
        q[1] = t.clientY;
      }
      e.preventDefault();
    },
    { passive: false },
  );
  const end = (e) => {
    for (const t of e.changedTouches)
      if (t.identifier === id) {
        id = null;
        TOUCH.mx = TOUCH.my = 0;
        n.style.transform = '';
      }
  };
  s.addEventListener('touchend', end);
  s.addEventListener('touchcancel', end);
  $$('#touch .b').forEach((b) => {
    b.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        audioInit();
        if (b.dataset.k) onKey({ code: b.dataset.k, preventDefault() {}, target: b });
        else TOUCH[b.dataset.t] = true;
        if (b.dataset.t === 'sprint' && P.veh) KEY.Space = true;
      },
      { passive: false },
    );
    b.addEventListener('touchend', () => {
      if (b.dataset.t) TOUCH[b.dataset.t] = false;
      if (b.dataset.t === 'sprint') KEY.Space = false;
    });
  });
}
$('#dlg').addEventListener('click', () => DLG.tap());
$('#dskip').addEventListener('click', (e) => {
  e.stopPropagation();
  DLG.skip();
});
/* ---------- flow ---------- */
function resetWorld() {
  VEH.length = PED.length = BUL.length = PRT.length = PICKS.length = FIRES.length = SKID.length = 0;
  TRAIN.cars = [];
  P.veh = null;
  P.dead = false;
  P.down = 0;
  P.special = false;
  P.act = null;
  DLG.lock = false;
  Crew.reset();
  for (const q of PARK) ((q.v = null), (q.once = 0));
}
function startGame(m) {
  audioInit();
  if (!m) SAVE.char = CH[SAVE.char] ? SAVE.char : 'brad';
  resetWorld();
  G.state = 'play';
  G.started = true;
  G.paused = false;
  HEAT.clear(true);
  $('#title').classList.add('hide');
  $('#hud').classList.remove('hide');
  if (TOUCH.on) $('#touch').classList.remove('hide');
  P.who = SAVE.char;
  stowSafe();
  if (P.hp <= 0) P.hp = 100;
  P.wp = 'fists';
  for (const k in HUDC) delete HUDC[k];
  const p = SAVE.pos;
  if (p && !solidAt(p[0], p[1], 10) && !isWater(p[0], p[1])) {
    P.x = p[0];
    P.y = p[1];
  } else {
    P.x = PLACES.malecon.x - 60;
    P.y = PLACES.malecon.y + 12;
  }
  grabMouse();
  CAM.x = P.x;
  CAM.y = P.y;
  CAM.yaw = -PI / 2;
  CAM.pitch = 0.16;
  P.gy = undefined;
  P.jz = 0;
  SAVE.time = SAVE.time > 0.24 && SAVE.time < 0.72 ? SAVE.time : 0.36;
  for (let i = 0; i < 30; i++) populate();
  if (m) {
    M.start(m, true);
    return;
  }
  const fresh = !Object.keys(SAVE.done).length;
  if (fresh) {
    M.start(MIS[0], true);
  } else {
    const n = M.next();
    banner(
      'WELCOME BACK',
      n ? `${CH[n.who].s} has a job at ${pl(n.at).name}` : 'The story is done. The beach is not.',
      CH[P.who].c,
      4,
    );
  }
  saveGame(true);
}
function toTitle(noSave) {
  if (M.a) M.cleanup();
  if (G.started && !noSave) saveGame(true);
  DLG.clear();
  G.started = false;
  resetWorld();
  HEAT.clear(true);
  BUL.length = 0;
  UI.title();
}
function fastTravel(p) {
  if (M.a) {
    toast('Not during a mission.');
    SFX.bad();
    UI.resume();
    return;
  }
  if (HEAT.lv) {
    toast('No driver will pick you up with heat.');
    SFX.bad();
    UI.resume();
    return;
  }
  if (SAVE.cash < 50) {
    toast('Ride Gringo costs $50. You have less than that.');
    SFX.bad();
    UI.resume();
    return;
  }
  SAVE.cash -= 50;
  $('#pause').classList.add('hide');
  const t = $('#taxi');
  t.innerHTML = `🚕 RIDE GRINGO<p>${esc(pick(['Your driver, Chucho, has opinions about your shoes.', 'You are sharing this ride with a goat.', "The meter is running. So is the driver's cousin.", 'Five stars, or he keeps your sandals.']))}</p>`;
  t.classList.remove('hide');
  SFX.taxi();
  G.travel = true;
  setTimeout(() => {
    if (P.veh) exitVeh(true);
    const [x, y] = isWater(p.x, p.y) || solidAt(p.x, p.y, 12) ? freeSpot(p.x, p.y, 120) : [p.x, p.y + 16];
    P.x = x;
    P.y = y;
    P.vx = P.vy = 0;
    P.gy = undefined;
    CAM.x = P.x;
    CAM.y = P.y;
    G.way = null;
    for (const v of VEH) if (!v.keep) v.gone = 1;
    for (const q of PED) if (!q.keep) q.gone = 1;
    purge(VEH);
    purge(PED);
    for (let i = 0; i < 24; i++) populate();
    t.classList.add('hide');
    G.travel = false;
    UI.resume();
    toast('Welcome to ' + p.n + '.');
  }, 1500);
}
/* ---------- loop ---------- */
function tickGame(rdt) {
  G.rdt = rdt;
  G.rt += rdt;
  const play = G.state === 'play',
    frozen = G.paused || (G.modal && !P.dead) || MINI.on || G.travel || UI.failOpen;
  if (play && MINI.on) MINI.upd(rdt);
  if (play && frozen) {
    hudUpd(rdt);
    fxUpd(0);
    return;
  }
  let sl = 1;
  if (play && P.special && (P.who === 'brad' || P.who === 'kyle')) sl = 0.38;
  G.slow = lerp(G.slow, sl, 0.14);
  const dt = rdt * G.slow * (DLG.cut ? 0.85 : 1),
    pdt = rdt * lerp(G.slow, 1, 0.62);
  G.dt = dt;
  G.t += dt;
  worldUpd(dt, pdt);
  if (play) {
    M.upd(dt);
    Crew.upd(rdt);
  } else if (G.state === 'title') trainUpd(dt);
  DLG.upd(rdt);
  weatherUpd(rdt);
  fxUpd(dt);
  camUpd(rdt);
  if (play) {
    Radio.upd(rdt);
    const c = context();
    G.prompt = c ? `<kbd>${c.k || 'E'}</kbd>${c.t}` : '';
    hudUpd(rdt);
    if (G.trip > 0 && !M.a) G.trip -= rdt;
  }
  Engine.upd();
}
let last = 0;
G.fa = 0.016;
function frame(ts) {
  requestAnimationFrame(frame);
  const raw = Math.min(0.25, (ts - last) / 1000 || 0.016);
  last = ts;
  G.fa = lerp(G.fa, raw, 0.06);
  const dt = Math.min(raw, 1 / 24);
  if (G.state === 'loading') {
    loadDraw(raw);
    G.rt += raw;
    return;
  }
  if (G.state === 'title') {
    P.x = CAM.x;
    P.y = CAM.y;
    SAVEt();
  }
  try {
    autoQ(raw);
    tickGame(dt);
    if (!(G.paused && G.fr % 40)) render();
    else G.fr++;
  } catch (err) {
    G.err = (G.err || 0) + 1;
    if (G.err < 6) console.error((err && err.stack) || err);
  }
}
/* step quality down once if this computer is struggling, unless the player picked a level */
let slowT = 0;
function autoQ(raw) {
  if (!SET.auto || G.state !== 'play' || G.paused || document.hidden || G.modal) return;
  slowT = G.fa > 1 / 27 ? slowT + raw : Math.max(0, slowT - raw * 2);
  if (slowT > 5) {
    slowT = 0;
    const o = ['ultra', 'high', 'medium', 'low'],
      i = o.indexOf(SET.quality);
    if (i < 3) {
      SET.quality = o[i + 1];
      saveSettings();
      resize();
      toast('Graphics set to ' + o[i + 1] + ' to keep things smooth. You can change this in Settings.');
    }
  }
}
let savedT = null;
function SAVEt() {
  SAVE.time = 0.772;
}
function fatal(m) {
  $('#tip').textContent = m;
  $('#lwhat').textContent = '';
  LOAD.dead = true;
}
/* Everything that has to be built before the title screen, in order. Each step is its own frame so the loading
   screen keeps moving, and each weight is roughly how long the step takes. */
function bootSteps() {
  return [
    ['Laying out the map', 2, buildWorld],
    ['Laying out the map', 1, parkSetup],
    ['Laying out the map', 3, buildMap],
    ...BOOT3D,
    ['Getting everyone dressed', 8, (sub) => RB.load(sub)],
    [
      'Filling the streets',
      2,
      () => {
        Voice.load();
        touchSetup();
        P.x = CAM.x = 7600;
        P.y = CAM.y = 10700;
        for (let i = 0; i < 40; i++) populate();
      },
    ],
  ];
}
async function boot() {
  G.state = 'loading';
  requestAnimationFrame(frame);
  // a hidden window gets no animation frames, so never wait on one for long
  const paint = () =>
    new Promise((ok) => {
      const t = setTimeout(ok, 60);
      requestAnimationFrame(() => setTimeout(() => (clearTimeout(t), ok()), 0));
    });
  await paint();
  if (!window.THREE) {
    fatal(
      'Three.js could not load. Check your internet connection, then reload. (The Windows app has its own copy and works offline.)',
    );
    return;
  }
  const steps = bootSteps(),
    all = steps.reduce((n, s) => n + s[1], 0);
  let done = 0;
  try {
    for (const [what, w, f] of steps) {
      loadAt(done / all, what);
      await paint();
      await f((u) => loadAt((done + w * u) / all));
      done += w;
    }
  } catch (e) {
    console.error((e && e.stack) || e);
    fatal('This device could not start 3D graphics (WebGL). Update your browser or graphics driver and try again.');
    return;
  }
  loadAt(1, 'Ready');
  LOAD.ready = true;
}
setInterval(() => {
  if (G.state === 'play' && !M.a && !G.paused && !P.dead) saveGame(true);
}, 45000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.state === 'play' && !G.paused && !DLG.cut && !MINI.on && !G.modal) UI.pause();
});
boot();
