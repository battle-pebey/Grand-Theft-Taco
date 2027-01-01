'use strict';
/* =====================================================================
   05 ENGINE: entities, physics, AI, combat, street heat, population
   ===================================================================== */
const VEH = [],
  PED = [],
  BUL = [],
  PRT = [],
  PICKS = [],
  FIRES = [],
  SKID = [],
  RING = [];
const CAM = { x: 7600, y: 10300 };
const CH = {
  brad: {
    n: 'Brad "El Gringo" Vance',
    s: 'Brad',
    c: '#00a8ff',
    sp: 'Wall Street Panic',
    spd: 'Slows time while he screams buzzwords',
    stats: { Driving: 55, Shooting: 80, 'Spanish Fluency': 10, 'Sunburn Resistance': 3 },
  },
  kyle: {
    n: 'Kyle "Güero" Miller',
    s: 'Kyle',
    c: '#2ecc71',
    sp: 'Five-Star Drift',
    spd: 'Slows time behind any wheel',
    stats: { Driving: 95, Shooting: 45, 'Spanish Fluency': 48, 'Sunburn Resistance': 30 },
  },
  cletus: {
    n: 'Cletus "El Diablo" O\'Malley',
    s: 'Cletus',
    c: '#ff7f50',
    sp: 'Florida Man Rage',
    spd: 'Near-bulletproof, massive melee',
    stats: { Driving: 62, Shooting: 66, 'Spanish Fluency': 22, 'Sunburn Resistance': 88 },
  },
};
const WHO = ['brad', 'kyle', 'cletus'];
const P = {
  x: 7250,
  y: 10740,
  a: PI / 2,
  vx: 0,
  vy: 0,
  who: 'brad',
  hp: 100,
  armor: 0,
  sp: 100,
  veh: null,
  wk: 0,
  cd: 0,
  aim: 0,
  wp: 'fists',
  special: false,
  inv: 0,
  down: 0,
  shot: 0,
  blind: 0,
  isP: true,
  fired: 0,
  mel: 0,
};
const WPN = {
  fists: { n: 'Fists', ic: '✊', mel: 1, dmg: 16, rng: 44, cd: 0.34 },
  machete: { n: 'Rusty Machete', ic: '🔪', mel: 1, dmg: 46, rng: 54, cd: 0.4, only: 'cletus' },
  chancla: { n: 'La Chancla Táctica', ic: '🩴', thr: 'chancla', dmg: 24, cd: 0.55, max: 60, price: 120, qty: 20 },
  pistol: { n: 'La Discreta', ic: '🔫', dmg: 19, sp: 1150, cd: 0.2, spr: 0.035, max: 240, price: 150, qty: 60 },
  smg: { n: 'La Matraca', ic: '🎶', dmg: 11, sp: 1150, cd: 0.075, spr: 0.09, max: 480, auto: 1, price: 600, qty: 150 },
  shotgun: {
    n: 'El Trueno',
    ic: '💥',
    dmg: 11,
    n2: 8,
    sp: 1050,
    cd: 0.75,
    spr: 0.2,
    max: 60,
    life: 0.32,
    price: 700,
    qty: 24,
  },
  elote: { n: 'Elote Grenade', ic: '🌽', thr: 'elote', cd: 0.8, max: 15, price: 300, qty: 5 },
  molotov: { n: 'Tequila Molotov', ic: '🍾', thr: 'molotov', cd: 0.8, max: 15, price: 300, qty: 5 },
  rocket: { n: 'Guitarrón Launcher', ic: '🎸', thr: 'rocket', cd: 1.2, max: 12, price: 1500, qty: 4 },
};
const WORD = ['fists', 'machete', 'chancla', 'pistol', 'smg', 'shotgun', 'elote', 'molotov', 'rocket'];
const FOE = {
  investor: { look: 'investor', hp: 38, w: 'fists', sp: 112 },
  thug: { look: 'thug', hp: 55, w: 'pistol', sp: 105 },
  thug2: { look: 'thug2', hp: 60, w: 'smg', sp: 112 },
  heavy: { look: 'heavy', hp: 170, w: 'shotgun', sp: 86 },
  cop1: { look: 'cop1', hp: 55, w: 'pistol', sp: 110, cop: 1 },
  cop2: { look: 'cop2', hp: 90, w: 'smg', sp: 112, cop: 1 },
  cop3: { look: 'cop3', hp: 120, w: 'smg', sp: 115, cop: 1 },
  abuela: { look: 'abuela', hp: 60, w: 'chancla', sp: 96, cop: 1, nk: 1 },
  skeleton: { look: 'skeleton', hp: 50, w: 'pistol', sp: 108 },
  catrina: { look: 'catrina', hp: 85, w: 'smg', sp: 108 },
  luchador: { look: 'luchador', hp: 120, w: 'fists', sp: 120 },
  guard: { look: 'thug', hp: 55, w: 'pistol', sp: 105 },
  ghost: { look: 'catrina', hp: 60, w: 'pistol', sp: 120 },
};
const hpK = () => D().hp;
function curList() {
  return WORD.filter(
    (w) =>
      w === 'fists' ||
      (w === 'machete' && P.who === 'cletus') ||
      ((SAVE.own[w] || SAVE.ammo[w] > 0 || SET.ammo) && !WPN[w].mel),
  );
}
function cycleWeapon(d) {
  const l = curList(),
    i = Math.max(0, l.indexOf(P.wp));
  P.wp = l[(i + d + l.length) % l.length];
  SFX.tick();
  hudDirty = true;
}
const hasAmmo = (w) => WPN[w].mel || SET.ammo || SAVE.ammo[w] > 0;
const useAmmo = (w) => {
  if (!WPN[w].mel && !SET.ammo) SAVE.ammo[w]--;
  hudDirty = true;
};
