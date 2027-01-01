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
  mags: {}, // rounds left in each gun's magazine
  rl: 0, // reload time left
  blm: 0, // how far recoil and movement have opened up the aim
  rec: 0, // recoil still shaking the gun
  stT: 0, // fighting stance time left
  crouch: false,
  limp: 0,
  armT: 0,
  fl: null, // the hit the body is still reacting to
  mv: null, // the blow being thrown
};
/* Weapons. cat = weapon wheel slot, m = file in models/weapons, mag = magazine size, rl = reload seconds, rc = kick,
   spr = spread in radians, sp = bullet speed, max = most rounds you can carry, qty = rounds per purchase,
   pen = how many bodies a bullet passes through, hold = hands on it, fg/fy = where the front hand goes (metres ahead
   of and above the grip), zoom = aiming field of view. Without a price, no shop sells it. */
const gun = (n, cat, o) =>
  Object.assign({ n, ic: '🔫', cat, sp: 2300, life: 0.36, hold: cat === 'pistol' ? 1 : 2, rl: 1.6, rc: 1 }, o);
const WPN = {
  // hand to hand
  fists: { n: 'Fists', ic: '✊', cat: 'melee', mel: 1, dmg: 13, rng: 21, hold: 0 },
  chancla: {
    n: 'The Slipper',
    ic: '🩴',
    cat: 'melee',
    m: 'chancla',
    mel: 1,
    dmg: 17,
    rng: 24,
    hold: 1,
    price: 40,
    desc: 'For slapping. Never for throwing.',
  },
  // no longer sold, but an old save that owns one keeps it
  machete: { n: 'Rusty Machete', ic: '🔪', cat: 'melee', m: 'machete', mel: 1, blade: 1, dmg: 40, rng: 28, hold: 1, only: 'cletus' },
  // pistols
  pistol: gun('Pistol', 'pistol', { m: 'service_pistol', dmg: 19, cd: 0.19, spr: 0.022, mag: 12, rl: 1.3, max: 240, price: 150, qty: 60 }),
  pocketpistol: gun('Pocket Pistol', 'pistol', { m: 'compact_pistol', dmg: 16, cd: 0.16, spr: 0.028, mag: 7, rl: 1.1, rc: 0.8, max: 240, price: 90, qty: 49 }),
  combatpistol: gun('Silenced Pistol', 'pistol', { m: 'suppressed_pistol', dmg: 21, cd: 0.18, spr: 0.019, mag: 12, rl: 1.3, rc: 0.8, quiet: 1, max: 240, price: 650, qty: 60 }),
  snubrevolver: gun('Snub Revolver', 'pistol', { m: 'snub_revolver', dmg: 36, cd: 0.34, spr: 0.034, mag: 5, rl: 2, rc: 1.9, noshell: 1, max: 120, price: 380, qty: 30 }),
  cowboyrevolver: gun('Cowboy Revolver', 'pistol', { m: 'western_revolver', dmg: 48, cd: 0.48, spr: 0.017, mag: 6, rl: 2.6, rc: 2.3, noshell: 1, max: 120, price: 800, qty: 30 }),
  revolver: gun('Heavy Revolver', 'pistol', { m: 'steel_revolver', dmg: 64, cd: 0.58, spr: 0.013, mag: 6, rl: 2.4, rc: 2.8, noshell: 1, max: 120, price: 1400, qty: 24 }),
  pistol50: gun('.50 Pistol', 'pistol', { m: 'hand_cannon', dmg: 42, cd: 0.33, spr: 0.024, mag: 9, rl: 1.5, rc: 2.2, max: 150, price: 1100, qty: 36 }),
  // submachine guns
  microsmg: gun('Micro SMG', 'smg', { m: 'wire_stock_submachine_gun', dmg: 11, cd: 0.058, spr: 0.058, auto: 1, mag: 20, rl: 1.5, rc: 0.55, fg: 0.13, fy: 0.02, max: 480, price: 500, qty: 120 }),
  appistol: gun('Machine Pistol', 'smg', { m: 'machine_pistol', dmg: 13, cd: 0.066, spr: 0.046, auto: 1, mag: 33, rl: 1.5, rc: 0.6, fg: 0.2, fy: 0.04, max: 480, price: 850, qty: 132 }),
  smg: gun('SMG', 'smg', { m: 'tube_submachine_gun', dmg: 13, cd: 0.078, spr: 0.04, auto: 1, mag: 32, rc: 0.5, fg: 0.3, fy: 0.03, max: 480, price: 600, qty: 160 }),
  compactsmg: gun('Compact SMG', 'smg', { m: 'compact_submachine_gun', dmg: 14, cd: 0.072, spr: 0.036, auto: 1, mag: 30, rc: 0.5, fg: 0.26, fy: 0.06, max: 480, price: 950, qty: 150 }),
  assaultsmg: gun('Assault SMG', 'smg', { m: 'top_loading_bullpup', dmg: 16, cd: 0.08, spr: 0.03, auto: 1, mag: 50, rl: 2.1, rc: 0.5, fg: 0.13, fy: 0.03, max: 500, price: 1500, qty: 150 }),
  drumsmg: gun('Gangster SMG', 'smg', { m: 'drum_submachine_gun', dmg: 15, cd: 0.085, spr: 0.044, auto: 1, mag: 50, rl: 2.5, rc: 0.65, fg: 0.33, fy: 0.03, max: 500, price: 1300, qty: 150 }),
  // shotguns: n2 = pellets
  sawnoff: gun('Sawed-Off Shotgun', 'shotgun', { m: 'sawed_off_shotgun', dmg: 11, n2: 10, sp: 1700, life: 0.17, cd: 0.75, spr: 0.17, mag: 4, rl: 2.1, rc: 3.4, pump: 1, fg: 0.26, fy: 0.0, max: 60, price: 450, qty: 24 }),
  doublebarrel: gun('Double Barrel', 'shotgun', { m: 'double_barrel_shotgun', dmg: 14, n2: 10, sp: 1900, life: 0.19, cd: 0.3, spr: 0.12, mag: 2, rl: 2, rc: 3.6, noshell: 1, fg: 0.36, fy: 0.02, max: 60, price: 600, qty: 24 }),
  shotgun: gun('Pump Shotgun', 'shotgun', { m: 'pump_shotgun', dmg: 11, n2: 8, sp: 1900, life: 0.21, cd: 0.8, spr: 0.1, mag: 6, rl: 2.6, rc: 3, pump: 1, fg: 0.42, fy: 0.02, max: 80, price: 700, qty: 24 }),
  combatshotgun: gun('Combat Shotgun', 'shotgun', { m: 'semi_auto_shotgun', dmg: 10, n2: 8, sp: 1900, life: 0.21, cd: 0.38, spr: 0.105, mag: 8, rl: 2.6, rc: 2.5, fg: 0.36, fy: 0.06, max: 96, price: 1700, qty: 32 }),
  bullpupshotgun: gun('Bullpup Shotgun', 'shotgun', { m: 'bullpup_shotgun', dmg: 10, n2: 8, sp: 1900, life: 0.21, cd: 0.34, spr: 0.11, mag: 10, rl: 2.1, rc: 2.3, fg: 0.22, fy: 0.04, max: 96, price: 2400, qty: 40 }),
  drumshotgun: gun('Drum Shotgun', 'shotgun', { m: 'drum_shotgun', dmg: 9, n2: 8, sp: 1900, life: 0.2, cd: 0.24, spr: 0.125, auto: 1, mag: 12, rl: 2.8, rc: 2.2, fg: 0.36, fy: 0.05, max: 120, price: 3600, qty: 48 }),
  // rifles
  leverrifle: gun('Cowboy Rifle', 'rifle', { m: 'lever_action_rifle', dmg: 52, cd: 0.62, spr: 0.012, life: 0.55, mag: 8, rl: 2.4, rc: 2, pump: 1, pen: 1, fg: 0.34, fy: 0.02, max: 120, price: 1200, qty: 32 }),
  musket: gun('Antique Musket', 'rifle', { m: 'flintlock_musket', dmg: 130, cd: 0.9, spr: 0.02, life: 0.5, mag: 1, rl: 3.2, rc: 3.8, noshell: 1, smoke: 1, fg: 0.4, fy: 0.02, max: 40, price: 300, qty: 12 }),
  ar: gun('Assault Rifle', 'rifle', { m: 'classic_assault_rifle', dmg: 24, cd: 0.105, spr: 0.026, life: 0.5, auto: 1, mag: 30, rl: 2, rc: 0.95, pen: 1, fg: 0.33, fy: 0.06, max: 360, price: 1800, qty: 120 }),
  foldrifle: gun('Folding Rifle', 'rifle', { m: 'folding_stock_carbine', dmg: 22, cd: 0.095, spr: 0.03, life: 0.48, auto: 1, mag: 30, rl: 1.9, rc: 0.9, pen: 1, fg: 0.3, fy: 0.07, max: 360, price: 1600, qty: 120 }),
  compactrifle: gun('Compact Rifle', 'rifle', { m: 'compact_rifle', dmg: 20, cd: 0.082, spr: 0.032, life: 0.45, auto: 1, mag: 30, rl: 1.8, rc: 0.85, pen: 1, fg: 0.27, fy: 0.02, max: 360, price: 1900, qty: 120 }),
  carbine: gun('Carbine Rifle', 'rifle', { m: 'tactical_carbine', dmg: 22, cd: 0.085, spr: 0.02, life: 0.52, auto: 1, mag: 30, rl: 1.9, rc: 0.72, pen: 1, fg: 0.31, fy: 0.05, max: 360, price: 2300, qty: 120 }),
  bullpup: gun('Bullpup Rifle', 'rifle', { m: 'bullpup_rifle', dmg: 21, cd: 0.076, spr: 0.022, life: 0.52, auto: 1, mag: 30, rl: 2.1, rc: 0.68, pen: 1, fg: 0.14, fy: 0.02, max: 360, price: 2700, qty: 120 }),
  battlerifle: gun('Battle Rifle', 'rifle', { m: 'battle_rifle', dmg: 38, cd: 0.15, spr: 0.016, life: 0.58, auto: 1, mag: 20, rl: 2.2, rc: 1.6, pen: 1, fg: 0.34, fy: 0.03, max: 240, price: 3400, qty: 80 }),
  // sniper rifles
  sniper: gun('Hunting Rifle', 'sniper', { m: 'hunting_rifle', dmg: 100, cd: 1.25, spr: 0.003, sp: 3200, life: 0.7, mag: 5, rl: 2.5, rc: 3.2, pen: 1, bolt: 1, zoom: 17, fg: 0.34, fy: 0.02, max: 80, price: 2800, qty: 20 }),
  vintagesniper: gun('Old Army Sniper', 'sniper', { m: 'scoped_bolt_rifle', dmg: 115, cd: 1.45, spr: 0.003, sp: 3200, life: 0.72, mag: 5, rl: 2.8, rc: 3.6, pen: 2, bolt: 1, zoom: 15, fg: 0.34, fy: 0.02, max: 80, price: 2400, qty: 20 }),
  marksman: gun('Marksman Rifle', 'sniper', { m: 'marksman_rifle', dmg: 60, cd: 0.36, spr: 0.005, sp: 3000, life: 0.65, mag: 10, rl: 2.2, rc: 2, pen: 1, zoom: 22, fg: 0.33, fy: 0.06, max: 120, price: 3800, qty: 40 }),
  heavysniper: gun('Heavy Sniper', 'sniper', { m: 'bolt_action_sniper', dmg: 220, cd: 1.6, spr: 0.002, sp: 3600, life: 0.8, mag: 5, rl: 3, rc: 5, pen: 3, bolt: 1, zoom: 10, fg: 0.34, fy: 0.05, max: 60, price: 9000, qty: 15 }),
  // heavy
  mg: gun('Light Machine Gun', 'heavy', { m: 'box_fed_machine_gun', dmg: 26, cd: 0.08, spr: 0.038, life: 0.52, auto: 1, mag: 100, rl: 3.8, rc: 0.85, pen: 1, fg: 0.3, fy: 0.04, max: 600, price: 5200, qty: 200 }),
  oldmg: gun('Old Army MG', 'heavy', { m: 'top_fed_machine_gun', dmg: 30, cd: 0.11, spr: 0.034, life: 0.52, auto: 1, mag: 47, rl: 3.2, rc: 1, pen: 1, fg: 0.3, fy: 0.04, max: 480, price: 4300, qty: 141 }),
  minigun: gun('Minigun', 'heavy', { m: 'rotary_gun', dmg: 15, cd: 0.034, spr: 0.05, life: 0.5, auto: 1, mag: 300, rl: 4.5, rc: 0.35, pen: 1, spin: 1, hip: 1, fg: 0.12, fy: 0.0, max: 1200, price: 15000, qty: 600 }),
  glauncher: gun('Grenade Launcher', 'heavy', { m: 'grenade_launcher', thr: 'grenade', shot: 1, cd: 0.7, spr: 0.02, mag: 6, rl: 3.2, rc: 2.5, noshell: 1, fg: 0.24, fy: 0.02, max: 30, price: 7500, qty: 12 }),
  rpg: gun('Rocket Launcher', 'heavy', { m: 'rocket_launcher', thr: 'rocket', shot: 1, dmg: 130, cd: 1.2, mag: 1, rl: 2.6, rc: 4, noshell: 1, fg: 0.2, fy: 0.02, max: 15, price: 6000, qty: 5 }),
  rocket: gun('Guitar Launcher', 'heavy', {
    ic: '🎸',
    thr: 'rocket',
    shot: 1,
    cd: 1.2,
    mag: 1,
    rl: 2.2,
    rc: 4,
    noshell: 1,
    fg: 0.3,
    fy: 0.03,
    max: 12,
    price: 1500,
    qty: 4,
  }),
  // thrown
  grenade: { n: 'Grenade', ic: '💣', cat: 'throw', m: 'frag_grenade', thr: 'grenade', cd: 0.9, hold: 1, max: 20, price: 400, qty: 5 },
  elote: { n: 'Corn Grenade', ic: '🌽', cat: 'throw', thr: 'elote', cd: 0.9, hold: 1, max: 15, price: 300, qty: 5 },
  molotov: { n: 'Tequila Molotov', ic: '🍾', cat: 'throw', thr: 'molotov', cd: 0.9, hold: 1, max: 15, price: 300, qty: 5 },
};
const WORD = Object.keys(WPN);
const CATS = ['melee', 'pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'heavy', 'throw'];
for (const w of WORD) {
  const q = WPN[w];
  if (q.dmg && !q.mel && !q.desc) q.desc = `Damage ${q.dmg * (q.n2 || 1)} · ${q.mag}-round magazine`;
  if (!q.mel && !(SAVE.ammo[w] >= 0)) SAVE.ammo[w] = 0;
}
const FOE = {
  investor: { look: 'investor', hp: 38, w: 'fists', sp: 112 },
  thug: { look: 'thug', hp: 55, w: 'pistol', sp: 105 },
  thug2: { look: 'thug2', hp: 60, w: 'smg', sp: 112 },
  heavy: { look: 'heavy', hp: 170, w: 'shotgun', sp: 86 },
  cop1: { look: 'cop1', hp: 55, w: 'pistol', sp: 110, cop: 1 },
  cop2: { look: 'cop2', hp: 90, w: 'smg', sp: 112, cop: 1 },
  cop3: { look: 'cop3', hp: 120, w: 'smg', sp: 115, cop: 1 },
  skeleton: { look: 'skeleton', hp: 50, w: 'pistol', sp: 108 },
  catrina: { look: 'catrina', hp: 85, w: 'smg', sp: 108 },
  luchador: { look: 'luchador', hp: 120, w: 'fists', sp: 120 },
  guard: { look: 'thug', hp: 55, w: 'pistol', sp: 105 },
  ghost: { look: 'catrina', hp: 60, w: 'pistol', sp: 120 },
};
/* not everybody in a gang owns the same gun. mkFoe swaps the listed weapon for one from the same row */
const ARMS = {
  pistol: ['pistol', 'pistol', 'pocketpistol', 'snubrevolver', 'cowboyrevolver'],
  smg: ['smg', 'microsmg', 'compactsmg', 'appistol', 'ar', 'foldrifle'],
  shotgun: ['shotgun', 'sawnoff', 'doublebarrel', 'combatshotgun'],
};
const COP_ARMS = {
  cop1: ['pistol', 'pistol', 'revolver'],
  cop2: ['assaultsmg', 'carbine', 'shotgun'],
  cop3: ['carbine', 'bullpup', 'battlerifle'],
};
const hpK = () => BAL.hp;
const canUse = (w) => !WPN[w].only || WPN[w].only === P.who;
function curList() {
  return WORD.filter(
    (w) => w === 'fists' || (canUse(w) && (SAVE.own[w] || (!WPN[w].mel && (SAVE.ammo[w] > 0 || SET.ammo)))),
  );
}
function cycleWeapon(d) {
  const l = curList(),
    i = Math.max(0, l.indexOf(P.wp));
  P.wp = l[(i + d + l.length) % l.length];
  onWeaponChange();
  SFX.tick();
  hudDirty = true;
}
const hasAmmo = (w) => WPN[w].mel || SET.ammo || SAVE.ammo[w] > 0;
/* rounds in the loaded magazine; they are part of SAVE.ammo[w]. null for anything without a magazine */
const magOf = (w) => {
  const m = WPN[w].mag;
  if (!m) return null;
  const n = P.mags[w] === undefined ? m : P.mags[w];
  return SET.ammo ? n : Math.min(n, SAVE.ammo[w]);
};
Object.defineProperty(P, 'mag', { get: () => magOf(P.wp) });
const useAmmo = (w) => {
  if (WPN[w].mag) P.mags[w] = magOf(w) - 1;
  if (!WPN[w].mel && !SET.ammo) SAVE.ammo[w]--;
  hudDirty = true;
};
function reloadWeapon(w = P.wp) {
  const W2 = WPN[w],
    m = magOf(w);
  if (m === null || P.rl > 0 || P.dead || m >= W2.mag || (!SET.ammo && SAVE.ammo[w] <= m)) return false;
  P.rl = P.rl0 = W2.rl;
  P.rlw = w;
  sfxAt('reload', P.x, P.y, W2.cat, W2.rl);
  return true;
}
function onWeaponChange() {
  P.rl = 0;
  P.blm = 0;
  P.cd = Math.max(P.cd, 0.22);
  P.sw = 0.3;
}
/* number keys: each press moves on to the next gun in that slot */
function selectSlot(n) {
  const l = curList().filter((w) => WPN[w].cat === CATS[n - 1]);
  if (!l.length) return;
  P.wp = l[(l.indexOf(P.wp) + 1) % l.length];
  onWeaponChange();
  SFX.tick();
  hudDirty = true;
}
