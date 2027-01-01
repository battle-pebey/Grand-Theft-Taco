'use strict';
/* =====================================================================
   HOW EACH VEHICLE DRIVES
   pull   how hard it accelerates (share of VM.acc)
   brake  stopping power, units/s²            grip   the most sideways force the tyres hold, units/s²
   lock   how far the front wheels turn, rad  slide  how easily the tail steps out under power (0 to 1)
   hb     grip left at the back with the handbrake on
   lean   body roll and nose-dive             soft   how much it bounces over kerbs
   mass   against other cars in a crash       gears  how many
   drive  which wheels are driven             snd    engine: [cylinders, idle rpm, red line, growl 0 to 1]
   One metre is 14.4 units, so 1 g is 141 units/s². Everything is a bit grippier than real life, as in any fun car game.
   ===================================================================== */
const HND0 = {
  pull: 0.44,
  brake: 340,
  grip: 300,
  lock: 0.6,
  slide: 0.2,
  hb: 0.4,
  lean: 1,
  soft: 1,
  mass: 1,
  gears: 5,
  drive: 'f',
  snd: [4, 850, 6200, 0.3],
};
const HND = {
  sedan: { pull: 0.42, grip: 285, lean: 1.1, drive: 'f' },
  taxi: { pull: 0.4, grip: 270, lean: 1.35, soft: 1.4, slide: 0.3, drive: 'r', snd: [4, 800, 5600, 0.35] },
  electric: { pull: 0.5, brake: 400, grip: 345, slide: 0.1, lean: 0.7, soft: 0.8, mass: 1.35, gears: 1, drive: 'a', snd: [0, 0, 9000, 0] },
  minivan: { pull: 0.42, brake: 290, grip: 235, lean: 1.7, soft: 1.5, mass: 1.35, drive: 'f', snd: [6, 750, 5600, 0.3] },
  hatch: { pull: 0.43, brake: 350, grip: 310, lock: 0.64, lean: 1.2, mass: 0.8, drive: 'f', snd: [3, 900, 6200, 0.3] },
  muscle: {
    pull: 0.52,
    brake: 380,
    grip: 290,
    slide: 0.85,
    hb: 0.32,
    lean: 1.1,
    mass: 1.2,
    gears: 6,
    drive: 'r',
    snd: [8, 700, 6800, 1],
  },
  clasico: { pull: 0.4, brake: 270, grip: 245, slide: 0.35, lean: 1.5, soft: 1.5, gears: 4, drive: 'r', snd: [4, 800, 5200, 0.45] },
  coupe: { pull: 0.46, brake: 360, grip: 320, slide: 0.6, lean: 0.9, mass: 0.92, drive: 'r', snd: [4, 900, 7000, 0.55] },
  compact: { pull: 0.38, brake: 320, grip: 280, lock: 0.68, lean: 1.5, soft: 1.4, mass: 0.65, drive: 'f', snd: [3, 950, 5800, 0.25] },
  golfito: { pull: 0.45, brake: 360, grip: 325, lock: 0.63, lean: 0.9, mass: 0.85, drive: 'f', snd: [4, 850, 6600, 0.35] },
  wagon: { pull: 0.4, brake: 310, grip: 265, lean: 1.3, soft: 1.2, mass: 1.15, drive: 'f', snd: [5, 800, 5600, 0.35] },
  combi: { pull: 0.38, brake: 270, grip: 215, lean: 1.9, soft: 1.6, mass: 1.4, drive: 'f', snd: [4, 750, 4600, 0.5] },
  offroad: { pull: 0.45, brake: 300, grip: 245, lock: 0.66, lean: 1.8, soft: 1.9, mass: 1.25, drive: 'a', snd: [6, 750, 5200, 0.6] },
  exotico: {
    pull: 0.53,
    brake: 470,
    grip: 400,
    lock: 0.55,
    slide: 0.55,
    lean: 0.4,
    soft: 0.6,
    mass: 0.9,
    gears: 6,
    drive: 'r',
    snd: [12, 1000, 8600, 0.8],
  },
  lowrider: {
    pull: 0.46,
    brake: 290,
    grip: 250,
    lock: 0.56,
    slide: 0.5,
    lean: 1.7,
    soft: 1.8,
    mass: 1.25,
    gears: 3,
    drive: 'r',
    snd: [8, 650, 5000, 0.8],
  },
  sport: {
    pull: 0.52,
    brake: 460,
    grip: 410,
    lock: 0.55,
    slide: 0.38,
    hb: 0.36,
    lean: 0.45,
    soft: 0.6,
    mass: 0.95,
    gears: 7,
    drive: 'r',
    snd: [8, 950, 8200, 0.9],
  },
  suv: {
    pull: 0.42,
    brake: 310,
    grip: 255,
    lean: 1.6,
    soft: 1.3,
    mass: 1.5,
    gears: 6,
    drive: 'a',
    snd: [6, 750, 5600, 0.5],
  },
  pickup: {
    pull: 0.45,
    brake: 290,
    grip: 240,
    slide: 0.55,
    lean: 1.5,
    soft: 1.5,
    mass: 1.45,
    drive: 'r',
    snd: [8, 700, 5200, 0.7],
  },
  bestia: { pull: 0.42, brake: 300, grip: 260, lean: 1.5, soft: 1.8, mass: 1, drive: 'a', snd: [8, 600, 4600, 1] },
  vocho: {
    pull: 0.46,
    brake: 360,
    grip: 340,
    slide: 0.35,
    lean: 1.3,
    soft: 1.5,
    mass: 0.75,
    gears: 4,
    drive: 'r',
    snd: [4, 900, 5800, 0.6],
  },
  tacotruck: {
    pull: 0.42,
    brake: 250,
    grip: 215,
    lock: 0.52,
    lean: 2.1,
    soft: 1.5,
    drive: 'r',
    snd: [6, 600, 4000, 0.7],
  },
  flatbed: { pull: 0.42, brake: 240, grip: 205, lock: 0.5, lean: 1.5, gears: 6, drive: 'r', snd: [6, 550, 3400, 0.9] },
  bus: { pull: 0.5, brake: 240, grip: 200, lock: 0.62, lean: 1.9, gears: 5, drive: 'r', snd: [6, 520, 3000, 0.9] },
  police: {
    pull: 0.48,
    brake: 420,
    grip: 350,
    slide: 0.3,
    lean: 0.9,
    mass: 1.2,
    gears: 6,
    drive: 'r',
    snd: [8, 750, 6200, 0.7],
  },
  federal: { pull: 0.45, brake: 320, grip: 265, lean: 1.3, gears: 6, drive: 'a', snd: [8, 650, 4600, 0.8] },
  swat: { pull: 0.43, brake: 300, grip: 255, lean: 1.5, soft: 1.2, gears: 6, drive: 'r', snd: [8, 600, 4200, 0.8] },
  humvee: { pull: 0.42, brake: 300, grip: 265, lean: 1.3, soft: 1.5, gears: 4, drive: 'a', snd: [8, 600, 3800, 0.9] },
  tank: { pull: 0.5, brake: 400, grip: 420, lean: 0.35, gears: 4, drive: 'a', snd: [12, 500, 2600, 1] },
  scooter: { pull: 0.42, brake: 330, grip: 330, lock: 0.7, gears: 1, drive: 'r', snd: [1, 1500, 8500, 0.2] },
  dirtbike: {
    pull: 0.52,
    brake: 400,
    grip: 370,
    lock: 0.66,
    slide: 0.4,
    gears: 6,
    drive: 'r',
    snd: [1, 1700, 10500, 0.7],
  },
  atv: { pull: 0.5, brake: 340, grip: 290, slide: 0.45, lean: 1.3, soft: 1.6, mass: 0.6, drive: 'a', snd: [1, 1400, 8000, 0.5] },
  cart: { pull: 0.5, brake: 300, grip: 250, lean: 0.8, soft: 1.8, mass: 0.35, gears: 1, snd: [1, 1600, 7000, 0.2] },
  float: { pull: 0.5, brake: 240, grip: 230, lean: 0.8, gears: 3, snd: [6, 500, 2800, 0.8] },
};
Object.assign(HND, {
  deportiva: { pull: 0.55, brake: 460, grip: 420, lock: 0.6, slide: 0.3, gears: 6, drive: 'r', snd: [4, 1300, 13000, 0.6] },
  crucero: { pull: 0.5, brake: 340, grip: 310, lock: 0.56, slide: 0.35, drive: 'r', snd: [2, 850, 5600, 1] },
  copbike: { pull: 0.52, brake: 430, grip: 380, lock: 0.6, gears: 6, drive: 'r', snd: [2, 1050, 8200, 0.6] },
  schoolbus: { pull: 0.48, brake: 230, grip: 190, lock: 0.62, lean: 2, soft: 1.4, drive: 'r', snd: [6, 540, 3000, 0.9] },
  boxtruck: { pull: 0.44, brake: 245, grip: 200, lock: 0.56, lean: 2.1, soft: 1.3, drive: 'r', snd: [4, 600, 3600, 0.9] },
  ambulance: { pull: 0.44, brake: 290, grip: 235, lean: 1.8, soft: 1.3, drive: 'r', snd: [8, 650, 4800, 0.6] },
  firetruck: { pull: 0.46, brake: 250, grip: 205, lock: 0.6, lean: 1.5, gears: 6, drive: 'r', snd: [6, 560, 2800, 1] },
  garbage: { pull: 0.46, brake: 230, grip: 190, lock: 0.6, lean: 1.8, gears: 6, drive: 'r', snd: [6, 520, 2700, 1] },
  limo: { pull: 0.4, brake: 290, grip: 230, lock: 0.66, lean: 1.5, soft: 1.6, drive: 'r', snd: [8, 600, 5200, 0.35] },
  rancho: { pull: 0.43, brake: 270, grip: 230, slide: 0.45, lean: 1.7, soft: 1.7, gears: 4, drive: 'r', snd: [8, 620, 4600, 0.9] },
  abuelo: { pull: 0.38, brake: 220, grip: 205, slide: 0.35, lean: 2, soft: 2, gears: 3, drive: 'r', snd: [6, 550, 3600, 0.8] },
});
for (const k in VM) HND[k] = Object.assign({}, HND0, HND[k]);
/* cars people lock. Bikes, carts and boats have no door to lock. */
const hasDoors = (k) => !VM[k].bike && !VM[k].open && !VM[k].boat && !VM[k].fly && !VM[k].rail && !['tank', 'float'].includes(k);

/* ---------- garage upgrades change these numbers ---------- */
const modOf = (v, k) => (v.mod && v.mod[k]) || 0;
const topOf = (v) => VM[v.m].mx * (1 + 0.035 * modOf(v, 'engine') + 0.05 * modOf(v, 'turbo'));
const pullOf = (v) => VM[v.m].acc * HND[v.m].pull * (1 + 0.1 * modOf(v, 'engine') + 0.12 * modOf(v, 'turbo'));
const gripOf = (v) => HND[v.m].grip * (1 + 0.07 * modOf(v, 'tyres') + 0.04 * modOf(v, 'suspension'));
const maxHp = (v) => (v.mission ? v.mhp || VM[v.m].hp : VM[v.m].hp * (1 + 0.25 * modOf(v, 'armor')));
const massOf = (v) => {
  const m = VM[v.m];
  return m.rail ? 1e6 : (m.heavy || 1) * (m.bike ? 0.35 : 1) * HND[v.m].mass;
};

/* ---------- engine: gear and revs, for the sound and the feel ---------- */
function revs(v, dt) {
  const h = HND[v.m],
    top = topOf(v),
    f = Math.abs(v.f || 0),
    n = h.gears,
    // each gear covers a wider slice of the speed range than the one before
    edge = (g) => top * 1.03 * Math.pow(g / n, 0.82);
  let g = v.gear || 1;
  if ((v.f || 0) < -8) g = 1;
  else if (g < n && f > edge(g) * 0.97) g++;
  else if (g > 1 && f < edge(g - 1) * 0.8) g--;
  if (g !== v.gear) {
    if (g > (v.gear || 1)) v.shift = 0.16; // a moment off the power while it changes up
    v.gear = g;
  }
  if (v.shift > 0) v.shift -= dt;
  const on = v.hotw > 0 || v.dead || v.stall > 0 ? 0 : 1,
    lo = g > 1 ? edge(g - 1) * 0.6 : 0,
    want = on ? clamp(0.13 + 0.87 * ((f - lo) / (edge(g) - lo)), 0.13, 1) + (v.wspin || 0) * 0.55 : 0;
  v.rpm = lerp(v.rpm || 0, Math.min(1.02, want), 1 - Math.exp(-dt * (v.shift > 0 ? 16 : 7)));
}

/* ---------- tyres: everything on wheels ----------
   f is speed along the car, l is speed sideways. The tyres can only cancel so much l per second; past that the car slides. */
function drive(v, f, l, dt, surface) {
  const m = VM[v.m],
    h = HND[v.m],
    mine = v === P.veh,
    star = P.special && P.who === 'kyle' && mine,
    // police in pursuit were trained for this
    ai = v.d ? (v.cop && v.d.t === 'chase' ? 5 : 2.3) : 1, // computer drivers brake and corner harder, or they would never stay on the road
    off = v.hotw > 0 || v.stall > 0,
    top = topOf(v) * surface * (v.nitro > 0 ? 1.5 : 1) * (mine && P.who === 'kyle' ? 1.06 : 1),
    hurt = v.dead ? 0 : 0.72 + 0.28 * clamp(v.hp / (maxHp(v) * 0.4), 0, 1), // a battered engine is down on power
    flats = v.flat || 0;
  let thr = off ? 0 : v.thr,
    a = 0;
  const u = clamp(Math.abs(f) / Math.max(1, top), 0, 1.2);
  if (thr > 0) {
    if (f < -4) a = h.brake * thr * ai;
    else a = pullOf(v) * ai * hurt * thr * (1 - Math.pow(u, 2.2)) * (v.shift > 0 ? 0.25 : 1) * (v.nitro > 0 ? 2.1 : 1);
  } else if (thr < 0) a = f > 4 ? h.brake * (1 + 0.12 * modOf(v, 'brakes')) * thr * ai : pullOf(v) * 0.7 * thr;
  // wheelspin: launching a powerful rear-drive car, or a burnout with the brake held
  const burn = v.hb && thr > 0.5 && Math.abs(f) < 60;
  v.wspin = lerp(
    v.wspin || 0,
    burn ? 1 : thr > 0.9 && f > 0 && f < 110 && h.drive !== 'f' && pullOf(v) > 190 && mine ? 0.5 : 0,
    1 - Math.exp(-dt * 8),
  );
  if (burn) a = 0;
  f += a * dt;
  if (thr === 0) f *= Math.exp(-dt * 0.35);
  f -= Math.sign(f) * Math.min(Math.abs(f), (14 + flats * 40 + f * f * 0.00006) * dt);
  if (f > top) f = lerp(f, top, 1 - Math.exp(-dt * 1.6));
  if (f < -top * 0.3) f = -top * 0.3;
  if (v.hb) f -= Math.sign(f) * Math.min(Math.abs(f), h.brake * 0.55 * dt);

  // steering: the wheels turn less the faster you go, and the nose cannot turn faster than the grip allows
  const sp = Math.abs(f),
    lim = gripOf(v) * ai * (star ? 1.6 : 1) * (surface < 0.9 ? 0.72 : 1) * (1 - 0.14 * Math.min(3, flats)) * (WX.a > 0.4 ? 0.85 : 1),
    lock = h.lock * (1 - 0.45 * clamp(sp / 700, 0, 1)),
    base = m.l * 0.6,
    loose = v.hb ? 1.75 : 1 + h.slide * clamp(thr, 0, 1) * clamp(sp / 120, 0, 1) * 0.35;
  let yaw = (f * Math.tan(v.st * lock)) / base;
  const most = (lim / Math.max(70, sp)) * 1.06 * loose;
  yaw = clamp(yaw, -most, most);
  if (m.k === 'tank' && !v.dead) yaw = v.st * 0.95;
  if (v.dead) yaw = 0;
  yaw += flats % 2 ? (v.flatSide || 1) * clamp(sp / 400, 0, 1) * 0.25 : 0; // one flat tyre pulls to that side
  // a sliding car wants to point the way it is going, which is what lets you catch a slide by steering into it
  const beta = Math.atan2(l, Math.max(40, sp));
  yaw += beta * (v.hb ? 0.5 : 1.7) * clamp(sp / 90, 0, 1);
  v.yr = lerp(v.yr || 0, yaw, 1 - Math.exp(-dt * (m.heavy > 1 ? 7 : 11)));
  v.a += (v.yr + (v.av || 0)) * dt;
  // the car turned under its own momentum, so part of the forward speed is now sideways
  const t = (v.yr + (v.av || 0)) * dt,
    c = Math.cos(t),
    s = Math.sin(t),
    f2 = f * c + l * s,
    l2 = -f * s + l * c;
  f = f2;
  l = l2;
  if (v.av) {
    v.av *= Math.exp(-dt * 2.4);
    if (Math.abs(v.av) < 0.02) v.av = 0;
  }
  const hold = lim * (v.hb ? h.hb : v.wspin > 0.3 ? 0.6 : 1) * (Math.abs(v.av || 0) > 0.8 ? 0.5 : 1),
    cut = Math.min(Math.abs(l) * (1 - Math.exp(-dt * 14)), hold * dt * 1.15);
  l -= Math.sign(l) * cut;
  // sideways tyres scrub off speed
  f -= Math.sign(f) * Math.min(Math.abs(f), Math.abs(l) * 0.32 * dt);
  v.ga = lerp(v.ga || 0, a * (thr < 0 || f > 2 ? 1 : 0.5) - (v.hb ? h.brake * 0.4 * Math.sign(f) : 0), 1 - Math.exp(-dt * 9)); // forward push, for squat and dive
  v.gl = lerp(v.gl || 0, f * v.yr, 1 - Math.exp(-dt * 9)); // sideways push, for body roll
  return [f, l];
}
