'use strict';
/* =====================================================================
   GRAND THEFT TACO  —  an original single-player game
   01 CORE: helpers, settings, save data, input
   ===================================================================== */
const TAU = Math.PI * 2,
  PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  dist = (a, b, c, d) => Math.hypot(c - a, d - b);
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
  rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const angDiff = (a, b) => {
  let d = (b - a) % TAU;
  if (d > PI) d -= TAU;
  if (d < -PI) d += TAU;
  return d;
};
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (n) => Math.floor(n).toLocaleString('en-US');
function mulberry(s) {
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function h2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vn(x, y, s = 0) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  let u = x - xi,
    v = y - yi;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return lerp(lerp(h2(xi, yi, s), h2(xi + 1, yi, s), u), lerp(h2(xi, yi + 1, s), h2(xi + 1, yi + 1, s), u), v);
}
const fbm = (x, y, s = 0) =>
  vn(x, y, s) * 0.55 + vn(x * 2.1, y * 2.1, s + 1) * 0.3 + vn(x * 4.3, y * 4.3, s + 2) * 0.15;
function shade(hex, f) {
  // f<0 darker, >0 lighter
  let n = parseInt(hex.slice(1), 16),
    r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  const t = f < 0 ? 0 : 255,
    p = Math.abs(f);
  r = Math.round(r + (t - r) * p);
  g = Math.round(g + (t - g) * p);
  b = Math.round(b + (t - b) * p);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
function rr(g, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function circ(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
}
function ell(g, x, y, a, b, r = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, TAU);
}
function poly(g, p) {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]);
  g.closePath();
}
class LRU {
  constructor(n) {
    this.n = n;
    this.m = new Map();
  }
  get(k) {
    const v = this.m.get(k);
    if (v !== undefined) {
      this.m.delete(k);
      this.m.set(k, v);
    }
    return v;
  }
  set(k, v) {
    this.m.set(k, v);
    if (this.m.size > this.n) this.m.delete(this.m.keys().next().value);
    return v;
  }
}

/* ---------- persistent settings + save ---------- */
// the storage names predate the game's new title; keeping them keeps everyone's saves
const SKEY = 'chancla-heat-settings-v1',
  GKEY = 'chancla-heat-save-v1';
const store = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
};
const SET = Object.assign(
  {
    quality: 'high',
    showFps: false,
    dynamic: true,
    shake: 70,
    subSize: 'medium',
    subtitles: true,
    minimap: 'north',
    aim: true,
    master: 80,
    music: 55,
    sfx: 80,
    voice: 90,
    voiceTier: 1,
    neuralUrl: 'http://localhost:8880/v1/audio/speech',
    neuralKind: 'openai',
    station: 0,
    auto: true,
    sens: 50,
    invert: false,
    god: false,
    ammo: false,
    heat5: false,
    lowgrav: false,
  },
  store.get(SKEY) || {},
);
if (!store.get(SKEY) && matchMedia && matchMedia('(pointer:coarse)').matches) SET.quality = 'low';
const saveSettings = () => store.set(SKEY, SET);
const QUAL = {
  low: {
    shadow: false,
    ped: 10,
    car: 9,
    weather: false,
    part: 0.35,
    skid: false,
    bloom: false,
    ripple: false,
    light: 0.5,
    scale: 0.8,
    haze: false,
    flies: false,
  },
  medium: {
    shadow: true,
    ped: 20,
    car: 15,
    weather: true,
    part: 0.7,
    skid: false,
    bloom: false,
    ripple: true,
    light: 0.5,
    scale: 1,
    haze: false,
    flies: false,
  },
  high: {
    shadow: true,
    ped: 32,
    car: 22,
    weather: true,
    part: 1,
    skid: true,
    bloom: false,
    ripple: true,
    light: 0.5,
    scale: 1,
    haze: false,
    flies: false,
  },
  ultra: {
    shadow: true,
    ped: 42,
    car: 28,
    weather: true,
    part: 2,
    skid: true,
    bloom: true,
    ripple: true,
    light: 0.5,
    scale: 1.25,
    haze: true,
    flies: true,
  },
};
const Q = () => QUAL[SET.quality] || QUAL.high;
/* one balance for everybody: enemy accuracy, damage taken, mission time, heat gain, vehicle damage, enemy health */
const BAL = { acc: 0.75, dmg: 1, timer: 1.15, heat: 1, veh: 1, hp: 1 };
const newSave = () => ({
  v: 2,
  char: 'brad',
  cash: 500,
  spanish: 1,
  xp: 0,
  done: {},
  ending: null,
  props: {},
  time: 0.3,
  stats: { tacos: 0, sicarios: 0, stolen: 0, pesos: 0, chats: 0, busted: 0, burned: 0, boom: 0, km: 0 },
  side: {},
  chars: {
    brad: { hp: 100, armor: 0, sp: 100 },
    kyle: { hp: 100, armor: 0, sp: 100 },
    cletus: { hp: 100, armor: 0, sp: 100 },
  },
  spots: {}, // where each character was last left
  // everyone starts with bare fists; guns are bought, or handed over when a mission needs one
  ammo: { pistol: 0, smg: 0, shotgun: 0, elote: 0, molotov: 0, rocket: 0 },
  own: {},
  pos: null,
});
let SAVE = (() => {
  const n = newSave(),
    s = store.get(GKEY);
  if (!s || !(s.v === 1 || s.v === 2)) return n;
  if (s.v === 1) {
    // saves from before the slipper stopped being a thrown weapon and the free starting guns went away
    s.v = 2;
    if (s.ammo) delete s.ammo.chancla;
    if (s.own) delete s.own.chancla;
    if (!Object.keys(s.done || {}).length) s.ammo = s.own = {};
  }
  for (const k of ['stats', 'chars', 'ammo', 'own', 'spots']) s[k] = Object.assign(n[k], s[k]);
  return Object.assign(n, s);
})();
const hasSave = () => !!store.get(GKEY);
function saveGame(silent) {
  if (typeof P !== 'undefined' && G.started) {
    SAVE.pos = [Math.round(P.x), Math.round(P.y)];
  }
  const ok = store.set(GKEY, SAVE);
  if (!silent)
    toast(
      ok
        ? 'Game saved. Your crimes are backed up.'
        : 'This browser is blocking saves, so progress lasts until you close the tab.',
    );
}

/* ---------- input ---------- */
const KEY = {},
  HIT = {};
const MOUSE = { x: innerWidth / 2, y: innerHeight / 2, down: false, rdown: false, used: false };
const TOUCH = { on: false, mx: 0, my: 0, fire: false };
const G = {
  state: 'boot',
  t: 0,
  rt: 0,
  dt: 0,
  started: false,
  paused: false,
  shake: 0,
  slow: 1,
  flash: 0,
  flashCol: '#fff',
};
addEventListener('keydown', (e) => {
  if (
    e.target &&
    /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) &&
    e.target.type !== 'range' &&
    e.target.type !== 'checkbox'
  )
    return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code) && G.state !== 'menu')
    e.preventDefault();
  if (!e.repeat) {
    KEY[e.code] = true;
    HIT[e.code] = true;
  }
  onKey(e);
});
addEventListener('keyup', (e) => {
  KEY[e.code] = false;
});
addEventListener('blur', () => {
  for (const k in KEY) KEY[k] = false;
  MOUSE.down = false;
});
addEventListener('mousemove', (e) => {
  MOUSE.x = e.clientX;
  MOUSE.y = e.clientY;
  MOUSE.used = true;
});
addEventListener('mousedown', (e) => {
  if (e.target.id === 'game') {
    if (e.button === 0) MOUSE.down = true;
    if (e.button === 2) MOUSE.rdown = true;
  }
});
addEventListener('mouseup', (e) => {
  if (e.button === 0) MOUSE.down = false;
  if (e.button === 2) MOUSE.rdown = false;
});
addEventListener('contextmenu', (e) => {
  if (e.target.id === 'game') e.preventDefault();
});
const hit = (c) => {
  if (HIT[c]) {
    HIT[c] = false;
    return true;
  }
  return false;
};
const DESK = window.desktop || null; // set by the Electron wrapper
function toggleFullscreen() {
  if (DESK) {
    DESK.toggleFullscreen();
    return;
  }
  try {
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen().catch(() => {});
  } catch (e) {}
}
function quitDesktop() {
  if (G.started) saveGame(true);
  if (DESK) {
    DESK.quit();
    return;
  }
  window.close();
  setTimeout(
    () =>
      modal(
        'Quit to desktop',
        'This button closes the game window in the Windows .exe build. In a browser, just close the tab. Your progress is saved.',
      ),
    150,
  );
}
