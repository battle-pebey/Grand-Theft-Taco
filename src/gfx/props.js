'use strict';
/* =====================================================================
   REAL PROPS: models/props/*.glb, drawn only near the camera.
   prop(kind, x, height, z, turn) puts one down while the city is built. Each kind loads the first time you
   come close to one, and all copies of it share one draw call per surface.
   ===================================================================== */
const PROPK = {
  // f: file, r: how far away it is drawn, only: which pieces of a kit, at: how to move those pieces, s: size
  hydrant: { f: 'fire_hydrant', r: 900 },
  trashcan: { f: 'metal_trash_can', r: 800 },
  trashbag: { f: 'trashbag', r: 700 },
  bench: { f: 'street_seating', r: 1000, only: /^(seat|seat_back|legs_single|legs_double|back_support_.|arm_rest_01|arm_rest_02|crossbar)$/, at: [0.95, 0, 0] },
  box1: { f: 'utility_box_01', r: 900 },
  box2: { f: 'utility_box_02', r: 900 },
  picnic: { f: 'picnic_table', r: 1200 },
  cafe: { f: 'cafe_table_set', r: 900 },
  coffee: { f: 'coffee_cart', r: 1200 },
  gnome: { f: 'garden_gnome', r: 600 },
  pinata: { f: 'pinata', r: 1300 },
  aircon: { f: 'aircon_unit', r: 900 },
  jacaranda: { f: 'tree_jacaranda', r: 2600 },
  // the fire escape comes apart: a landing with a railing, the stairs up to the next one, and the ladder at the bottom
  feDeck: { f: 'fire_escape_kit', r: 1900, only: /platform_middle/, at: [0.93, -7.77, 0.69] },
  feRail: { f: 'fire_escape_kit', r: 1900, only: /railing_middle/, at: [0.93, -8.77, 0.69] },
  feStairs: { f: 'fire_escape_kit', r: 1900, only: /stairs/, at: [0.93, -2.05, 0.69], sy: 0.747 },
  feLadder: { f: 'fire_escape_kit', r: 1900, only: /ladder/, at: [-1.6, -7.98, 0.69], sy: 0.52 },
};
const M_UNIT = 14.4, // game units in a metre
  PC = 800; // cell size
const PROPFILE = {};
let prAt = [1e9, 1e9],
  prDirty = 0;
function prop(k, x, h, z, a = 0, s = 1) {
  const K = PROPK[k],
    c = Math.floor(z / PC) * 1000 + Math.floor(x / PC);
  K.cells = K.cells || new Map();
  if (!K.cells.has(c)) K.cells.set(c, []);
  K.cells.get(c).push([x, h, z, a, s]);
}
const propFile = (f) =>
  (PROPFILE[f] =
    PROPFILE[f] ||
    new Promise((ok, no) => (THREE.GLTFLoader ? new THREE.GLTFLoader().load('models/props/' + f + '.glb', ok, undefined, no) : no())));
function propLoad(K) {
  K.parts = [];
  propFile(K.f).then(
    (g) => {
      g.scene.updateMatrixWorld(true);
      const at = K.at || [0, 0, 0],
        pre = new THREE.Matrix4()
          .makeScale(M_UNIT, M_UNIT * (K.sy || 1), M_UNIT)
          .multiply(new THREE.Matrix4().makeTranslation(...at));
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        let n = o;
        while (K.only && n && !K.only.test(n.name)) n = n.parent;
        if (!n) return;
        const m = o.material;
        m.envMapIntensity = 0.7;
        if (m.transparent && m.map) ((m.transparent = false), (m.alphaTest = 0.4), (m.depthWrite = true));
        K.parts.push({ g: o.geometry, m, pre: pre.clone().multiply(o.matrixWorld) });
      });
      prDirty = 1;
    },
    () => {}, // without the file the street simply has one thing less
  );
}
/* fill the instances again once the camera has moved a little */
function propsUpd() {
  const x = CAM.px,
    z = CAM.pz;
  if (!Number.isFinite(x) || (!prDirty && Math.hypot(x - prAt[0], z - prAt[1]) < 90)) return;
  prAt = [x, z];
  prDirty = 0;
  const q = SET.quality === 'low' ? 0.55 : SET.quality === 'medium' ? 0.8 : 1,
    M = new THREE.Matrix4(),
    R = new THREE.Matrix4();
  for (const k in PROPK) {
    const K = PROPK[k],
      r = K.r * q,
      l = [];
    if (!K.cells) continue;
    for (let j = Math.floor((z - r) / PC); j <= Math.floor((z + r) / PC); j++)
      for (let i = Math.floor((x - r) / PC); i <= Math.floor((x + r) / PC); i++)
        for (const p of K.cells.get(j * 1000 + i) || []) if (Math.hypot(p[0] - x, p[2] - z) < r) l.push(p);
    if (l.length && !K.parts) propLoad(K);
    for (const p of K.parts || []) {
      if (!p.im || p.im.instanceMatrix.count < l.length) {
        if (!l.length) continue;
        if (p.im) (SC.remove(p.im), p.im.dispose());
        p.im = new THREE.InstancedMesh(p.g, p.m, Math.ceil(l.length * 1.4) + 4);
        p.im.frustumCulled = false;
        p.im.castShadow = p.im.receiveShadow = true;
        SC.add(p.im);
      }
      l.forEach((t, i) => {
        M.makeRotationY(t[3]).scale(new THREE.Vector3(t[4], t[4], t[4])).setPosition(t[0], t[1], t[2]);
        p.im.setMatrixAt(i, R.multiplyMatrices(M, p.pre));
      });
      p.im.count = l.length;
      p.im.visible = l.length > 0;
      p.im.instanceMatrix.needsUpdate = true;
    }
  }
}
/* a fire escape on a wall: middle (x, z), street height h, direction a, landings from the first floor up */
function fireEscape(x, h, z, a, floors, fh) {
  for (let q = 1; q < floors; q++) {
    prop('feDeck', x, h + q * fh, z, a);
    prop('feRail', x, h + q * fh, z, a);
    if (q < floors - 1) prop('feStairs', x, h + q * fh, z, a);
  }
  prop('feLadder', x, h + fh + 15, z, a);
}
