'use strict';
/* =====================================================================
   LOTS: ready-made buildings (models/buildings/*.glb) on free plots.
   MODELS gives each one its walls, in metres, seen from above with the front towards +y.
   ===================================================================== */
const MODELS = {
  // w, d: plot size, h: height, r: how far away it is drawn, b: solid boxes [x, y, width, depth]
  adobe_house: { w: 7.8, d: 6.9, h: 4.8, b: [[-3.9, -3.2, 7.4, 6]] },
  auto_repair_garage: { w: 12, d: 12.1, h: 5.8, b: [[-3, -6, 9, 9], [-6, -1.5, 3, 4.5]] },
  convenience_store: { w: 16.1, d: 7.6, h: 5.6, b: [[-8, -3.8, 16, 6.5], [1.4, 2.7, 2.5, 1]] },
  gas_station: { w: 11.4, d: 14.3, h: 6.2, b: [[-4.2, -6.7, 8.5, 4], [-4.7, 1.8, 9.5, 2]] },
  gas_station_modern: {
    w: 17.7,
    d: 15.4,
    h: 6.2,
    b: [[-7.4, -7.2, 15, 3.5], [-4.9, -0.7, 2, 1.5], [3.1, -0.7, 1.5, 1.5], [-0.9, 4.3, 2, 3], [-4.9, 4.3, 1.5, 1], [3, 4.3, 1.5, 2], [-8.9, 5.8, 1, 1.5], [7.6, 5.8, 1, 1.5]],
  },
  lifeguard_tower: { w: 3.9, d: 4.2, h: 4.6, b: [[-1.8, -1.9, 3.6, 3.8]] },
  mexican_house: { w: 7.4, d: 6.4, h: 8.6, b: [[-3.5, -3.1, 7, 5.5]] },
  mexican_village_house: { w: 9.7, d: 9.3, h: 5.6, b: [[-4.2, -3.6, 8.3, 7.4]] },
  mission_church: { w: 14.8, d: 10.6, h: 12, b: [[-7.3, -5.3, 14.6, 10]] },
  office_mid_rise: { w: 19.2, d: 21.5, h: 26, r: 7000, b: [[-9.4, -10.5, 18.8, 18.9], [-1.1, 8.2, 2.5, 1.5]] },
  police_station: { w: 15.6, d: 16.3, h: 10.5, b: [[-7.4, -8.1, 14.8, 11.3], [-2.8, 4.3, 2.5, 2], [0.5, 4.3, 2.2, 2]] },
  skyscraper_art_deco: { w: 32.2, d: 28.3, h: 170, r: 12000, b: [[-12.6, -8.2, 25, 16.5], [-16.1, -14.2, 10, 10], [6.2, -14.2, 10, 10], [-16.1, 4.3, 10, 10], [6.2, 4.3, 10, 10]] },
  storefront_row: { w: 17.7, d: 17.5, h: 9, b: [[-8.8, -8.7, 17.6, 15.6]] },
  stucco_apartments: { w: 11.1, d: 11.6, h: 16, b: [[-5.5, -5.3, 11, 10.3]] },
  stucco_house: { w: 15, d: 15.3, h: 8, b: [[-7, -5.7, 14, 11], [1.5, 5.3, 5.5, 2], [-7, 5.3, 5, 2], [1.5, -7.2, 5.5, 1.5], [-7, -7.2, 5, 1.5]] },
  warehouse: { w: 18.8, d: 13.8, h: 8, b: [[-9.3, -6.4, 18.4, 11.9]] },
  water_tower: { w: 11.6, d: 11.7, h: 32, r: 6000, b: [[-4, -4.4, 8, 8.8]] },
};
// [x, y, which way the front looks: 0 south, 1 east, 2 north, 3 west]. Flat, empty ground beside a road.
const LOTS = {
  skyscraper_art_deco: [
    [22278, 4203, 0],
    [22636, 9800, 3],
  ],
  office_mid_rise: [
    [20418, 4252, 0],
    [22587, 7860, 3],
    [20666, 10347, 2],
    [17752, 7020, 1],
    [17752, 10040, 1],
  ],
  mission_church: [
    [2030, 2840, 1],
    [9878, 3130, 0],
  ],
  police_station: [
    [9630, 3089, 0],
    [17789, 4980, 1],
  ],
  gas_station_modern: [
    [2502, 10380, 1],
    [22543, 6060, 3],
    [21658, 10303, 2],
  ],
  gas_station: [
    [5404, 4020, 1],
    [13010, 2570, 3],
    [8600, 2660, 3],
  ],
  water_tower: [
    [1850, 3560, 2],
    [12020, 4550, 1],
    [22517, 6720, 3],
  ],
  auto_repair_garage: [
    [9010, 3119, 0],
  ],
  warehouse: [
    [19364, 4307, 0],
    [19550, 9307, 0],
    [22532, 5280, 3],
    [17807, 6540, 1],
  ],
  storefront_row: [
    [2487, 9720, 1],
    [12013, 9665, 3],
    [5381, 5580, 1],
    [7026, 3081, 0],
    [10436, 3081, 0],
    [19612, 10319, 2],
    [18806, 4281, 0],
  ],
  convenience_store: [
    [6340, 9358, 0],
    [2895, 9358, 0],
    [6530, 3152, 0],
    [5452, 6120, 1],
    [22487, 7560, 3],
    [20728, 4352, 0],
  ],
  stucco_apartments: [
    [10435, 9329, 0],
    [3805, 9329, 0],
    [7380, 9329, 0],
    [7336, 3123, 0],
    [10736, 3420, 3],
    [5423, 5340, 1],
    [21286, 10276, 2],
    [22516, 6420, 3],
    [17823, 7440, 1],
  ],
  stucco_house: [
    [11997, 10380, 3],
    [5820, 9302, 0],
    [21472, 4296, 0],
    [18124, 10303, 2],
    [17796, 5280, 1],
    [20604, 8303, 2],
    [17796, 7920, 1],
    [22543, 7020, 3],
  ],
  mexican_house: [
    [6795, 10183, 2],
    [10825, 9916, 0],
    [2566, 9995, 1],
    [5460, 6720, 1],
    [8328, 3160, 0],
    [10699, 5400, 3],
    [5460, 3720, 1],
    [8576, 8239, 2],
    [7940, 5820, 1],
  ],
  adobe_house: [
    [4280, 4280, 0],
    [1400, 8240, 1],
    [1040, 5180, 1],
    [4550, 6890, 2],
    [2570, 2660, 3],
    [10040, 2300, 2],
    [12110, 2030, 2],
  ],
  mexican_village_house: [
    [1310, 6170, 3],
    [4550, 5630, 3],
    [13550, 5900, 2],
    [12548, 2658, 1],
    [12830, 7160, 1],
    [13640, 5360, 0],
    [12560, 7070, 3],
  ],
};
/* things that belong beside a building: [model, metres right of the middle, metres in front of it, turn, solid as] */
const LOTEXTRA = {
  adobe_house: [['donkey', 5.6, 1, 0.5, 'planter'], ['agave', -5, 2.4, 0, 'post'], ['agave', -5.6, 0.6, 2, 'post']],
  mexican_village_house: [['chihuahua', 2.2, 5.2, 0.4, 0], ['agave', 5.8, 1, 1, 'post']],
  mexican_house: [['chihuahua', -1.2, 3.1, -0.4, 0]],
  mission_church: [['catrina', -5.6, 6.3, 0.2, 'planter'], ['mariachi', 5.6, 6.3, -0.2, 'planter']],
  convenience_store: [['vending', -5.6, 3.3, 0, 'planter'], ['atm', -4.2, 3.2, 0, 'post']],
  warehouse: [['dumpster', -6, 6.4, 0, 'planter'], ['dumpster', -3.9, 6.4, 0.1, 'planter']],
  storefront_row: [['luchador', 0, 8.3, 0, 'planter']],
  lifeguard_tower: [['surfboard', 2.9, 1, 0.3, 'post'], ['surfboard', 3.9, 0.7, -0.2, 'post']],
};
const MODELLED = []; // every ready-made building: { k, x, y, t }
function putModel(k, x, y, t) {
  const m = MODELS[k],
    U = 14.4,
    turn = (a, b) => [[a, b], [b, -a], [-a, -b], [-b, a]][t];
  for (const [bx, by, w, d] of m.b) {
    const p = turn(bx * U, by * U),
      q = turn((bx + w) * U, (by + d) * U);
    addB({
      x: x + Math.min(p[0], q[0]),
      y: y + Math.min(p[1], q[1]),
      w: Math.abs(p[0] - q[0]),
      d: Math.abs(p[1] - q[1]),
      h: m.h * U,
      kind: 'gwall',
      model: k,
    });
  }
  const o = { k, x, y, t, more: [] };
  for (const [p, a, b, s, solid] of LOTEXTRA[k] || []) {
    const q = turn(a * U, b * U),
      X = x + q[0],
      Y = y + q[1];
    if (solidAt(X, Y, 5) || roadAt(X, Y, 4, 0)) continue;
    o.more.push([p, X, Y, (t * PI) / 2 + s]);
    if (solid) addD(solid === 'planter' ? 'bigprop' : 'post', X, Y);
  }
  MODELLED.push(o);
}
function buildLots() {
  for (const k in LOTS) for (const [x, y, t] of LOTS[k]) putModel(k, x, y, t);
  // lifeguards keep an eye on the beaches
  for (let x = 2900; x < W - 1700; x += 780) {
    if (x > 13000 && x < ISLE.x0) continue;
    let y = 9700;
    while (y < H - 200 && !rawWater(x, y)) y += 20;
    y -= 130;
    if (y < 9700 || y > H - 400) continue;
    if ([-60, 0, 60].some((a) => [-50, 0, 50].some((b) => solidAt(x + a, y + b, 10) || rawWater(x + a, y + b) || roadAt(x + a, y + b, 10, 0)))) continue;
    if (DECOR.some((d) => dist(d.x, d.y, x, y) < 60) || Object.values(PLACES).some((p) => dist(p.x, p.y, x, y) < 160)) continue;
    putModel('lifeguard_tower', x, y, 0);
  }
}
