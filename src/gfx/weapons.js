'use strict';
/* ---------- weapons ----------
   Everything here has the barrel (or tip) along +Z, up along +Y and the origin where the right hand closes.
   WPN[w].m names a file in models/weapons; they load the first time somebody holds one, and a simple shape stands in
   until then. The joke weapons have no file and are built below. */
const WMODEL = {};
function weaponModel(file) {
  const q = WMODEL[file];
  if (q || !THREE.GLTFLoader) return q;
  const m = (WMODEL[file] = { scene: null, muz: null, wait: [] });
  new THREE.GLTFLoader().load(
    `models/weapons/${file}.glb`,
    (g) => {
      g.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g.scene),
        mark = g.scene.getObjectByName('muzzle');
      m.muz = mark ? mark.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, box.max.y * 0.5, box.max.z);
      g.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true;
        o.material.envMapIntensity = 1.1;
      });
      m.scene = g.scene;
      for (const f of m.wait) f();
      m.wait = [];
    },
    undefined,
    (e) => console.warn('weapon model missing: ' + file, e.message || ''),
  );
  return m;
}
/* load what the player owns, and what gangs and police carry, before it is needed */
function warmWeapons() {
  const l = new Set(WORD.filter((w) => SAVE.own[w]));
  for (const t of [ARMS, COP_ARMS]) for (const r of Object.values(t)) for (const w of r) l.add(w);
  const q = [...l].filter((w) => WPN[w].m);
  const iv = setInterval(() => (q.length ? weaponModel(WPN[q.shift()].m) : clearInterval(iv)), 120);
}
const WG = {};
let WMAT = null;
function weaponGeo(w) {
  if (WG[w]) return WG[w];
  const b = new GB();
  b.at(M4.s(U));
  const c = (h) => b.color(h);
  const X = {
    pistol() {
      c('#2b2d31').rbox(0, 0.045, 0.06, 0.03, 0.042, 0.2, 0.3, 5);
      c('#3b3d42').box(0, 0.05, 0.165, 0.014, 0.014, 0.02);
      c('#4a2f1f').with(M4.rx(0.22), () => b.rbox(0, -0.03, -0.012, 0.028, 0.12, 0.046, 0.4, 5));
    },
    smg() {
      c('#2b2d31').rbox(0, 0.045, 0.05, 0.042, 0.06, 0.3, 0.3, 5);
      b.cyl(0, 0.05, 0.2, 0.012, 0.012, 0.001, 8);
      b.with(M4.mul(M4.t(0, 0.05, 0.19), M4.rx(PI / 2)), () => b.cyl(0, 0, 0, 0.011, 0.011, 0.13, 8));
      c('#c08a2e').rbox(0, 0.045, 0.0, 0.046, 0.03, 0.12, 0.4, 5);
      c('#1c1d20');
      b.box(0, -0.05, 0.09, 0.026, 0.16, 0.034);
      b.rbox(0, -0.03, -0.02, 0.026, 0.11, 0.042, 0.4, 5);
      b.box(0, 0.04, -0.16, 0.02, 0.02, 0.14);
      b.box(0, 0.02, -0.23, 0.022, 0.09, 0.02);
    },
    shotgun() {
      c('#2b2d31');
      b.with(M4.mul(M4.t(0, 0.055, 0.05), M4.rx(PI / 2)), () => {
        b.cyl(0, 0, 0, 0.013, 0.013, 0.52, 10);
        b.cyl(0, 0, 0.028, 0.011, 0.011, 0.44, 10);
      });
      c('#6a3f22').rbox(0, 0.03, 0.3, 0.045, 0.05, 0.17, 0.4, 6);
      b.rbox(0, 0.02, -0.02, 0.04, 0.07, 0.18, 0.4, 6);
      b.with(M4.mul(M4.t(0, -0.02, -0.17), M4.rx(-0.2)), () => b.rbox(0, 0, 0, 0.038, 0.1, 0.26, 0.4, 6));
    },
    rocket() {
      c('#8a4a22');
      b.with(M4.t(0.0, 0.03, 0.1), () => {
        b.loft(
          [
            { c: [0, 0, -0.36], rx: 0.03, rz: 0.04 },
            { c: [0, 0, -0.33], rx: 0.15, rz: 0.07 },
            { c: [0, 0, -0.18], rx: 0.2, rz: 0.085 },
            { c: [0, 0, -0.02], rx: 0.14, rz: 0.075 },
            { c: [0, 0, 0.12], rx: 0.155, rz: 0.078 },
            { c: [0, 0, 0.24], rx: 0.12, rz: 0.07 },
            { c: [0, 0, 0.27], rx: 0.03, rz: 0.04 },
          ],
          20,
          { ax: 'z', cap: 1 },
        );
        c('#d8a860').sph(0, 0.07, -0.1, 0.15, 0.015, 0.26, 18, 6);
        c('#1a0f0a').sph(0, 0.083, -0.02, 0.05, 0.004, 0.05, 14, 4);
        c('#3a2216').box(0, 0.04, 0.48, 0.05, 0.03, 0.46);
        c('#d9b04a');
        for (let i = -2; i < 3; i++) b.box(i * 0.009, 0.062, 0.3, 0.002, 0.002, 0.76);
        c('#1c1d20');
        b.with(M4.mul(M4.t(0, 0, 0.26), M4.rx(PI / 2)), () => b.cyl(0, 0, 0, 0.035, 0.04, 0.16, 12));
      });
    },
    chancla() {
      chanclaG(b, M4.mul(M4.t(0, 0.02, 0.07), M4.ry(PI / 2)));
    },
    elote() {
      b.with(M4.mul(M4.t(0, -0.02, 0.05), M4.id()), () => {
        c('#e8c040').loft(
          [
            { c: [0, -0.05, 0], rx: 0.02, rz: 0.02 },
            { c: [0, -0.03, 0], rx: 0.034, rz: 0.034 },
            { c: [0, 0.06, 0], rx: 0.034, rz: 0.034 },
            { c: [0, 0.12, 0], rx: 0.012, rz: 0.012 },
          ],
          12,
          { cap: 1 },
        );
        c('#f6efdc');
        for (let i = 0; i < 12; i++)
          b.sph(Math.cos(i * 2) * 0.03, -0.02 + i * 0.01, Math.sin(i * 2) * 0.03, 0.008, 0.008, 0.008, 5, 4);
        c('#5d8a3a');
        for (const s of [0, 2.1, 4.2])
          b.tube(
            [
              [0, -0.05, 0],
              [Math.cos(s) * 0.04, -0.02, Math.sin(s) * 0.04],
              [Math.cos(s) * 0.055, 0.04, Math.sin(s) * 0.055],
            ],
            0.012,
            5,
          );
      });
    },
    molotov() {
      c('#3f9ab0').lathe(
        [
          [0, -0.09],
          [0.036, -0.09],
          [0.038, 0.03],
          [0.014, 0.065],
          [0.013, 0.11],
        ],
        14,
        0,
        0,
        0.05,
      );
      c('#f3ead2').cyl(0, -0.06, 0.05, 0.0395, 0.0395, 0.06, 14, { open: 1 });
      c('#c8502a').tube(
        [
          [0, 0.1, 0.05],
          [0.01, 0.14, 0.055],
          [-0.008, 0.17, 0.05],
        ],
        (t) => 0.009 * (1 - t * 0.5),
        6,
      );
    },
    machete() {
      c('#4a2c1a').rbox(0, 0.0, -0.0, 0.028, 0.034, 0.13, 0.4, 5);
      c('#a8a49c');
      b.quad([0.002, -0.02, 0.07], [0.002, -0.035, 0.5], [0.002, 0.02, 0.54], [0.002, 0.018, 0.07]);
      b.quad([-0.002, 0.018, 0.07], [-0.002, 0.02, 0.54], [-0.002, -0.035, 0.5], [-0.002, -0.02, 0.07]);
      c('#8a5a3a').box(0.0, 0.0, 0.2, 0.006, 0.01, 0.1);
    },
  };
  const q = WPN[w] || {};
  (X[w] || X[{ pistol: 'pistol', smg: 'smg', heavy: 'smg' }[q.cat]] || X.shotgun)();
  return (WG[w] = b.geo());
}
function chanclaG(b, m) {
  b.with(m, () => {
    b.color('#d81f6a');
    const sh = (y, k) =>
      [...Array(25)].map((_, i) => {
        const a = (i / 24) * TAU,
          cx = Math.cos(a),
          z = Math.sin(a);
        return [cx * 0.135 * k, y, z * (cx > 0 ? 0.052 : 0.043) * k];
      });
    b.grid([sh(0, 0.96), sh(0.006, 1), sh(0.02, 1), sh(0.026, 0.97)], { wrap: 1 });
    b.grid([sh(0.026, 0.97), sh(0.026, 0.001)], { wrap: 1 });
    b.grid([sh(0, 0.001), sh(0, 0.96)], { wrap: 1 });
    b.color('#f0b429');
    for (const s of [-1, 1])
      b.tube(
        [
          [-0.03, 0.025, s * 0.044],
          [0.03, 0.062, s * 0.03],
          [0.075, 0.026, 0],
        ],
        0.008,
        6,
      );
  });
}
/* a weapon to put in somebody's hand. userData.muz = the end of the barrel */
function weaponMesh(w) {
  const g = new THREE.Group(),
    file = WPN[w] && WPN[w].m,
    M2 = file && weaponModel(file);
  g.userData.w = w;
  g.userData.muz = new THREE.Vector3(0, 0.06, WPN[w] && WPN[w].hold === 2 ? 0.55 : 0.18).multiplyScalar(U);
  const real = () => {
    g.clear();
    const o = M2.scene.clone(true);
    o.scale.multiplyScalar(U);
    g.add(o);
    g.userData.muz.copy(M2.muz).multiplyScalar(U);
  };
  if (M2 && M2.scene) real();
  else {
    if (!WMAT) WMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 });
    const m = new THREE.Mesh(weaponGeo(w), WMAT);
    m.castShadow = true;
    g.add(m);
    if (M2) M2.wait.push(real);
  }
  return g;
}
/* for menu icons: the finished model, or null while its file is loading */
function weaponIconObj(w) {
  const file = WPN[w] && WPN[w].m;
  if (w === 'fists' || (file && !(weaponModel(file) || {}).scene)) return null;
  return weaponMesh(w);
}
