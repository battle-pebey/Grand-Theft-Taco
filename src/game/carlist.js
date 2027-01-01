'use strict';
/* =====================================================================
   REAL CARS: which 3D model (models/cars/*.glb) each vehicle in VM uses.
   All measurements are in metres in the model's own space: x = the car's left, y = up, z = forward.
   seat   where the driver's hips go        cut   light models come in one piece, so their doors and lids are cut out here
   Anything not listed (trucks, bikes, boats, aircraft) is built in gfx/vehicles.js.
   ===================================================================== */
const REAL = {
  sedan: { file: 'sedan', l: 4.9, w: 1.84, h: 1.51, seat: [0.38, 0.47, 0.0] },
  electric: { file: 'electric', l: 4.69, w: 1.86, h: 1.45, seat: [0.42, 0.4, -0.02] },
  minivan: { file: 'minivan', l: 5.1, w: 1.94, h: 1.79, seat: [0.41, 0.66, 0.06] },
  hatch: { file: 'hatchback', l: 3.99, w: 1.76, h: 1.52, seat: [0.37, 0.52, -0.28] },
  muscle: { file: 'muscle', l: 4.8, w: 1.92, h: 1.37, seat: [0.38, 0.33, -0.3] },
  sport: { file: 'supercar', l: 4.5, w: 2.1, h: 1.19, seat: [0, 0.18, 0.1] },
  police: {
    file: 'sedan',
    l: 4.9,
    w: 1.84,
    h: 1.51,
    seat: [0.38, 0.47, 0.0],
    bar: [0, 1.49, -0.2],
    doors: '#f2f4f5',
    sign: 'POLICÍA',
  },
  taxi: {
    file: 'traffic_sedan',
    l: 4.7,
    w: 1.78,
    h: 1.45,
    seat: [0.37, 0.43, 0.08],
    taxi: [0, 1.43, 0],
    doors: '#f6f2e8',
    sign: 'TAXI LIBRE',
    cut: { door: [-0.28, 0.9, 0.34, 1.36], trunk: [-1.42, 0.8], hood: [1.02, 0.8] },
  },
  clasico: {
    file: 'traffic_sedan',
    l: 4.7,
    w: 1.78,
    h: 1.45,
    seat: [0.37, 0.43, 0.08],
    cut: { door: [-0.28, 0.9, 0.34, 1.36], trunk: [-1.42, 0.8], hood: [1.02, 0.8] },
  },
  lowrider: {
    file: 'traffic_coupe',
    l: 4.5,
    w: 1.78,
    h: 1.3,
    low: 0.09,
    rim: '#d9a83a',
    seat: [0.37, 0.32, -0.16],
    cut: { door: [-0.6, 0.62, 0.3, 1.26], trunk: [-1.62, 0.74], hood: [0.84, 0.8] },
  },
  coupe: {
    file: 'traffic_coupe',
    l: 4.5,
    w: 1.78,
    h: 1.36,
    seat: [0.37, 0.36, -0.16],
    cut: { door: [-0.6, 0.62, 0.3, 1.26], trunk: [-1.62, 0.74], hood: [0.84, 0.8] },
  },
  compact: {
    file: 'traffic_compact',
    l: 3.7,
    w: 1.56,
    h: 1.49,
    seat: [0.32, 0.5, 0.02],
    cut: { door: [-0.34, 0.72, 0.28, 1.38], gate: [-1.42, 0.62], hood: [1.0, 0.72] },
  },
  golfito: {
    file: 'traffic_hatchback',
    l: 4.1,
    w: 1.66,
    h: 1.4,
    seat: [0.34, 0.42, 0.06],
    cut: { door: [-0.3, 0.8, 0.34, 1.3], gate: [-1.55, 0.6], hood: [1.0, 0.8] },
  },
  wagon: {
    file: 'traffic_wagon',
    l: 4.8,
    w: 1.78,
    h: 1.51,
    seat: [0.37, 0.46, 0.06],
    cut: { door: [-0.25, 0.9, 0.34, 1.4], gate: [-1.85, 0.62], hood: [1.02, 0.84] },
  },
  combi: {
    file: 'traffic_minivan',
    l: 4.8,
    w: 1.76,
    h: 1.84,
    seat: [0.4, 0.72, 0.42],
    cut: { door: [0.2, 1.12, 0.36, 1.68], gate: [-2.02, 0.6], hood: [1.55, 0.98] },
  },
  suv: {
    file: 'traffic_suv',
    l: 4.9,
    w: 1.98,
    h: 1.84,
    seat: [0.42, 0.74, 0.1],
    cut: { door: [-0.18, 0.96, 0.46, 1.72], gate: [-2.08, 0.72], hood: [1.14, 1.06] },
  },
  offroad: {
    file: 'traffic_offroad',
    l: 4.2,
    w: 1.86,
    h: 1.67,
    seat: [0.4, 0.62, -0.18],
    cut: { door: [-0.5, 0.5, 0.56, 1.62], gate: [-1.68, 0.6, 'side'], hood: [0.6, 0.94] },
  },
  pickup: {
    file: 'traffic_pickup',
    l: 5.4,
    w: 1.94,
    h: 1.77,
    seat: [0.42, 0.72, 0.34],
    cut: { door: [0.1, 1.2, 0.5, 1.7], gate: [-2.55, 0.72, 'down'], hood: [1.48, 1.04] },
  },
  exotico: {
    file: 'traffic_sport',
    l: 4.5,
    w: 1.9,
    h: 1.2,
    seat: [0.37, 0.2, 0.02],
    cut: { door: [-0.52, 0.76, 0.26, 1.08], trunk: [-1.0, 0.72], hood: [1.14, 0.6] },
  },
  federal: {
    file: 'traffic_suv',
    k: 1.1,
    l: 4.9,
    w: 1.98,
    h: 1.84,
    seat: [0.42, 0.74, 0.1],
    bar: [0, 1.86, 0.1],
    sign: 'FEDERAL',
    cut: { door: [-0.18, 0.96, 0.46, 1.72], gate: [-2.08, 0.72], hood: [1.14, 1.06] },
  },
  swat: { file: 'police_van', x: 1, l: 5.6, w: 2.25, h: 3.1, seat: [0.5, 1.35, 0.9], bar: [0, 2.95, 1.0], sign: 'SWAT', plate: [1.14, 1.75, -1.5] },
  humvee: {
    file: 'traffic_offroad',
    k: 1.22,
    l: 4.2,
    w: 1.86,
    h: 1.67,
    seat: [0.4, 0.66, -0.18],
    sign: 'EJÉRCITO',
    cut: { door: [-0.5, 0.5, 0.56, 1.62], gate: [-1.68, 0.6, 'side'], hood: [0.6, 0.94] },
  },
  /* solid models (x): nothing opens and nobody shows through the windows; from inside you see a drawn cab.
     bars = where the hands go on a handlebar: [height, forward, half width] */
  dirtbike: { file: 'motorcycle_dirt', x: 1, l: 2.1, w: 0.82, h: 1.35, seat: [0, 1.06, -0.24], bars: [1.38, 0.24, 0.34] },
  deportiva: { file: 'motorcycle_sport', x: 1, l: 2.06, w: 0.8, h: 1.25, seat: [0, 0.98, -0.4], bars: [1.12, 0.36, 0.33] },
  crucero: { file: 'motorcycle', x: 1, l: 2.34, w: 0.95, h: 1.2, seat: [0, 0.8, -0.42], bars: [1.15, 0.24, 0.4] },
  copbike: { file: 'motorcycle_police', x: 1, l: 2.25, w: 0.95, h: 1.4, seat: [0, 1.02, -0.36], bars: [1.3, 0.28, 0.36] },
  scooter: { file: 'scooter', x: 1, l: 1.8, w: 0.8, h: 1.2, seat: [0, 0.94, -0.3], bars: [1.1, 0.24, 0.3] },
  heli: { file: 'helicopter', cop: 'helicopter_police', x: 1, k: 0.62, l: 10, w: 2.6, h: 4.4, seat: [0.5, 1.9, 2.9] },
  bus: { file: 'city_bus', x: 1, l: 9.2, w: 2.55, h: 3.3, seat: [0.72, 1.25, 3.3] },
  tacotruck: { file: 'taco_truck', x: 1, l: 5.8, w: 2.4, h: 3.3, seat: [0.55, 1.55, 1.0] },
  flatbed: { file: 'tow_truck', x: 1, l: 7.2, w: 2.3, h: 2.9, seat: [0.5, 1.6, 1.5] },
  schoolbus: { file: 'school_bus', x: 1, l: 8.6, w: 2.4, h: 3.2, seat: [0.65, 1.55, 2.7] },
  boxtruck: { file: 'box_truck', x: 1, l: 6.8, w: 2.4, h: 3.4, seat: [0.55, 1.5, 1.95] },
  ambulance: { file: 'ambulance', x: 1, l: 5.6, w: 2.3, h: 2.95, seat: [0.5, 1.25, 0.9] },
  firetruck: { file: 'fire_truck', x: 1, l: 8.8, w: 2.6, h: 3.4, seat: [0.65, 1.65, 3.1] },
  garbage: { file: 'garbage_truck', x: 1, l: 7, w: 2.45, h: 3.5, seat: [0.6, 1.7, 2.45] },
  limo: { file: 'limousine', x: 1, l: 8.5, w: 2, h: 1.71, seat: [0.42, 0.66, 1.55] },
  rancho: { file: 'pickup_classic', x: 1, l: 5.4, w: 2.05, h: 2.05, seat: [0.45, 1, 0.3] },
  abuelo: { file: 'pickup_old', x: 1, l: 5, w: 1.95, h: 2.05, seat: [0.4, 0.95, 0.05] },
};
/* vehicles that did not exist before the real models came in */
Object.assign(VM, {
  electric: { n: 'Voltaje S', mx: 680, acc: 660, hp: 110, ev: 1, cols: ['#e9ecef', '#1b1f27', '#a11d2b', '#3c5a7d'] },
  minivan: { n: 'Familiar 7', mx: 540, acc: 380, hp: 150, cols: ['#7d8791', '#45617d', '#6b1f2a', '#d9d5c9'] },
  hatch: { n: 'Chispa', mx: 570, acc: 440, hp: 95, cols: ['#c5282f', '#f0efe9', '#2f6f9f', '#e2a32b'] },
  muscle: { n: 'Toro GT', mx: 740, acc: 620, hp: 130, cols: ['#c8641b', '#16181d', '#b3122a', '#1f4fa0', '#e8e4da'] },
  clasico: { n: 'Don Clásico', mx: 530, acc: 390, hp: 110, cols: ['#8c7a3c', '#7a2a24', '#dcd6c4', '#39564a', '#33405c'] },
  coupe: { n: 'Cometa', mx: 640, acc: 520, hp: 100, cols: ['#2440a8', '#b01f2e', '#e8e8e6', '#20242c'] },
  compact: { n: 'Pulga', mx: 500, acc: 400, hp: 75, cols: ['#45b4d8', '#e7c53a', '#d9574a', '#9ccf6a', '#f2efe6'] },
  golfito: { n: 'Golfito', mx: 580, acc: 450, hp: 95, cols: ['#e0c93a', '#b6bcc2', '#a3272f', '#2c4868'] },
  wagon: { n: 'Vagoneta', mx: 560, acc: 410, hp: 115, cols: ['#5f97a3', '#5c4a3a', '#c9c5ba', '#39493a'] },
  combi: { n: 'Combi Ruta 7', mx: 520, acc: 370, hp: 150, cols: ['#6b1a26', '#f0eee8', '#2a5a44', '#c9a23a'] },
  offroad: { n: 'Montaña 4x4', mx: 560, acc: 450, hp: 150, cols: ['#38432a', '#8a3a22', '#c9b98a', '#2b2e33'] },
  deportiva: { n: 'Avispón 600', mx: 800, acc: 760, hp: 75, bike: 1, cols: ['#2f8fe0'] },
  crucero: { n: 'Lone Coyote', mx: 660, acc: 560, hp: 90, bike: 1, cols: ['#15161a'] },
  swat: { n: 'SWAT Van', mx: 640, acc: 480, hp: 340, heavy: 2, cop: 1, cols: ['#14161a'] },
  copbike: { n: 'Police Motorcycle', mx: 740, acc: 660, hp: 90, bike: 1, cols: ['#f4f6f7'] },
  schoolbus: { n: 'School Bus', mx: 470, acc: 300, hp: 300, heavy: 2.8, cols: ['#f2c230'] },
  boxtruck: { n: 'Mudanzas Moving Truck', mx: 490, acc: 320, hp: 240, heavy: 2, cols: ['#eef0f0'] },
  ambulance: { n: 'Ambulance', mx: 620, acc: 450, hp: 220, heavy: 1.6, cols: ['#f5f6f6'] },
  firetruck: { n: 'Fire Truck', mx: 520, acc: 330, hp: 420, heavy: 3, cols: ['#c0161c'] },
  garbage: { n: 'Garbage Truck', mx: 440, acc: 290, hp: 340, heavy: 2.8, cols: ['#eceeee'] },
  limo: { n: 'Quinceañera Limo', mx: 560, acc: 370, hp: 160, heavy: 1.3, cols: ['#f6f6f4'] },
  rancho: { n: 'El Ranchero', mx: 540, acc: 410, hp: 160, cols: ['#e6d3a4'] },
  abuelo: { n: 'Grandpa’s Truck', mx: 440, acc: 320, hp: 150, cols: ['#8a5a3c'] },
  exotico: { n: 'Colibrí R', mx: 800, acc: 660, hp: 90, cols: ['#c8161f', '#e8b21c', '#f1f1ef', '#15181d'] },
});
VM.sedan.cols = ['#8f1f26', '#c9ccd0', '#20252d', '#34506f', '#e9e6de', '#4b5a48'];
VM.sport.cols = ['#c51a22', '#e0a21a', '#0f5f93', '#15171b', '#e9e9e7'];
VM.suv.cols = ['#1c1f24', '#5d6168', '#e6e4dd', '#43262a'];
VM.pickup.cols = ['#8e2f2b', '#2c5a3a', '#c9a64a', '#8d8f8b', '#22344d'];
VM.lowrider.cols = ['#5b1f74', '#9c1020', '#0d6f74', '#c24a12'];
VM.taxi.cols = ['#d8326c'];
VM.police.cols = ['#16325c'];
VM.federal.cols = ['#14161a'];
VM.humvee.cols = ['#5c6138'];
for (const k in REAL) {
  const m = VM[k],
    q = REAL[k],
    s = 14.4 * (q.k || 1);
  m.l = q.l * s;
  m.w = q.w * s;
  m.grip = m.grip || 7;
  m.k = k;
  m.parts = m.parts && m.top ? m.parts : carParts(m.l, m.w);
  m.top = q.h * s;
  m.R = Math.ceil(Math.hypot(m.l, m.w) / 2) + 10;
}
/* what drives around where: [vehicle, how common] */
const TRAFFIC = {
  pd: [
    ['sedan', 3],
    ['golfito', 3],
    ['compact', 3],
    ['coupe', 3],
    ['taxi', 3],
    ['suv', 3],
    ['electric', 2],
    ['hatch', 2],
    ['muscle', 1.5],
    ['lowrider', 1.5],
    ['sport', 1],
    ['exotico', 1],
    ['minivan', 1],
    ['offroad', 1],
    ['scooter', 3],
    ['deportiva', 1],
    ['crucero', 1],
    ['limo', 0.6],
    ['bus', 1],
    ['ambulance', 0.4],
    ['garbage', 0.5],
  ],
  sc: [
    ['taxi', 5],
    ['clasico', 3],
    ['golfito', 3],
    ['compact', 4],
    ['combi', 3],
    ['wagon', 3],
    ['sedan', 2],
    ['hatch', 2],
    ['pickup', 2],
    ['lowrider', 2],
    ['suv', 2],
    ['coupe', 2],
    ['minivan', 1],
    ['scooter', 3],
    ['dirtbike', 1],
    ['crucero', 1],
    ['bus', 1.5],
    ['schoolbus', 0.8],
    ['boxtruck', 1],
    ['garbage', 0.6],
    ['ambulance', 0.4],
    ['firetruck', 0.3],
    ['abuelo', 0.8],
  ],
  rural: [
    ['pickup', 5],
    ['rancho', 3],
    ['abuelo', 3],
    ['boxtruck', 1],
    ['crucero', 1],
    ['offroad', 4],
    ['clasico', 3],
    ['wagon', 3],
    ['suv', 2],
    ['combi', 2],
    ['dirtbike', 3],
    ['sedan', 1],
    ['atv', 1],
  ],
};
function trafficPick(region) {
  const l = TRAFFIC[region] || TRAFFIC.rural;
  let r = rnd(l.reduce((n, q) => n + q[1], 0));
  for (const [k, w] of l) if ((r -= w) <= 0) return k;
  return l[0][0];
}
