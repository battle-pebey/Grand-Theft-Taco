'use strict';
/* ---------- things you pick up in missions, and the rings on the ground ---------- */
const MPICK = {
  '📦': (b) => {
    b.color('#b98a52').box(0, 6, 0, 14, 11, 11);
    b.color('#d9c08c').box(0, 11.6, 0, 14.1, 0.3, 2.4).box(0, 9, 5.6, 2.4, 5, 0.2).box(0, 9, -5.6, 2.4, 5, 0.2);
    b.color('#8d6636').box(0, 6, 5.56, 13, 0.3, 0.1).box(-3, 4, 5.6, 4, 3, 0.1);
  },
  '🔥': (b) => {
    // cutting torch with its two gas bottles
    b.color('#2a5d9c').cyl(-3, 0, 0, 2.3, 2.3, 11, 14).sph(-3, 11, 0, 2.3, 1.6, 2.3, 14, 8);
    b.color('#b03020').cyl(3, 0, 0, 2.3, 2.3, 9, 14).sph(3, 9, 0, 2.3, 1.6, 2.3, 14, 8);
    b.color('#c9a24a').cyl(-3, 12, 0, 0.7, 0.7, 2, 8).cyl(3, 10, 0, 0.7, 0.7, 2, 8);
    b.color('#1b1b1d').tube(
      [
        [-3, 13, 0.5],
        [-2, 15, 3],
        [2, 14, 4.5],
        [5, 11, 4],
      ],
      0.35,
      6,
    );
    b.color('#c9a24a').tube(
      [
        [5, 11, 4],
        [7, 15, 4],
        [9, 16, 4],
      ],
      0.5,
      8,
    );
    b.color('#3a3a3d').box(0, 0.6, 0, 11, 1.2, 6);
  },
  '🎺': (b) => {
    // folded charro suit with its hat on top
    b.color('#17171c').rbox(0, 2, 0, 15, 4, 10, 0.3).rbox(0, 5, 0, 14, 3, 9.4, 0.3);
    b.color('#d9b45a').box(-2.4, 6.7, 0, 0.7, 0.3, 8).box(2.4, 6.7, 0, 0.7, 0.3, 8);
    b.color('#a32638').rbox(0, 6.9, 3, 4, 1, 2, 0.5);
    sombrero(b, 7.4, '#17171c');
  },
  '💻': (b) => {
    b.color('#9ea2a8').box(0, 0.5, 2, 15, 0.9, 10);
    b.color('#26272b').box(0, 1, 1, 13, 0.15, 5.5).box(0, 1, 5.5, 4, 0.15, 2.4);
    b.with(M4.mul(M4.t(0, 1, -3), M4.rx(-0.3)), () => {
      b.color('#9ea2a8').box(0, 5, -0.3, 15, 10, 0.5);
      b.color([0.25, 0.9, 1.4]).box(0, 5, 0, 13.6, 8.6, 0.12);
      b.color('#fff3c0').box(-3, 6.5, 0.1, 5, 0.7, 0.1).box(-2, 5, 0.1, 7, 0.5, 0.1).box(-3, 3.8, 0.1, 5, 0.5, 0.1);
    });
  },
  '📁': (b) => {
    b.color('#c59a4a').box(0, 8, -0.7, 14, 11, 0.3).box(-4, 14, -0.7, 5, 1.6, 0.3);
    b.color('#f4f1e6').box(0.4, 8.4, -0.2, 12.6, 10.4, 0.4);
    b.color('#d9ad58').box(0, 7.4, 0.3, 14, 9.8, 0.3);
    b.color('#b3202a').box(0, 8, 0.5, 9, 2.4, 0.1);
  },
  '🐓': (b) => {
    // El Gallo 3000, the robot rooster
    b.color('#b9bec6').sph(0, 9, 0, 6, 5, 4, 16, 12, 0.8);
    b.color('#8f959e').loft(
      [
        { c: [4, 11, 0], rx: 2.6 },
        { c: [5.5, 16, 0], rx: 1.7 },
        { c: [6, 18, 0], rx: 2.1 },
        { c: [6, 20, 0], rx: 0.5 },
      ],
      12,
      { cap: 1 },
    );
    b.color('#c4232b').box(6, 21, 0, 3.4, 1.8, 0.6).box(7.4, 16, 0, 1, 2, 0.8);
    b.color('#e0a92e').loft(
      [
        { c: [7.8, 18.3, 0], rx: 0.9 },
        { c: [11, 17.8, 0], rx: 0.1 },
      ],
      8,
      { ax: 'x' },
    );
    b.color([2.2, 0.15, 0.1]).sph(7.3, 19, 1.5, 0.6, 0.6, 0.6).sph(7.3, 19, -1.5, 0.6, 0.6, 0.6);
    for (const [i, c] of ['#1f6f5c', '#2a5d9c', '#7a2f8f'].entries())
      b.color(c).tube(
        [
          [-5, 10, (i - 1) * 1.4],
          [-9, 15 + i, (i - 1) * 2],
          [-12, 13 + i, (i - 1) * 2.6],
        ],
        0.8,
        6,
      );
    b.color('#e0a92e');
    for (const z of [-2, 2]) b.cyl(0, 0.6, z, 0.5, 0.5, 5, 8).box(1, 0.4, z, 5, 0.7, 2);
  },
  '🔑': (b) => {
    b.color('#c9a24a');
    for (const [s, a] of [
      [1, 0.25],
      [-1, -0.2],
    ])
      b.with(M4.mul(M4.t(s, 9, s * 0.6), M4.rz(a)), () => {
        b.cyl(0, -9, 0, 0.6, 0.6, 9, 8).box(1.2, -8, 0, 2, 0.9, 0.7).box(1, -6.2, 0, 1.6, 0.9, 0.7);
        ringTube(b, 0, 2, 0, 2.2, 0.6);
      });
    b.color('#8d9096');
    ringTube(b, 0, 13.4, 0, 2.6, 0.3);
    b.color('#d5601f').rbox(-4.4, 9, 0, 3, 6, 1.6, 0.5);
  },
  '🌶️': (b) => {
    // the stolen salsa: a stone bowl
    b.color('#4b4a4c').loft(
      [
        { c: [0, 2, 0], rx: 4 },
        { c: [0, 4.5, 0], rx: 8 },
        { c: [0, 9, 0], rx: 9.4 },
        { c: [0, 9.6, 0], rx: 8.6 },
      ],
      22,
    );
    for (let i = 0; i < 3; i++) b.cyl(Math.cos(i * 2.09) * 4, 0, Math.sin(i * 2.09) * 4, 1, 1.6, 4, 8);
    b.color('#a5160f').cyl(0, 8.2, 0, 8.6, 8.6, 0.5, 22);
    b.color('#2f7a2c').sph(3, 8.9, 2, 1, 0.3, 0.7).sph(-4, 8.9, -1, 0.8, 0.3, 1).sph(0, 8.9, -4, 1, 0.3, 0.6);
    b.color('#c4231a').tube(
      [
        [-2, 9, 2],
        [1, 10.5, 1],
        [5, 12, -1],
      ],
      (t) => 1.1 - t * 0.5,
      8,
    );
    b.color('#3c7a2b').tube(
      [
        [5, 12, -1],
        [6.4, 13.4, -1.4],
      ],
      0.35,
      6,
    );
  },
  '🛡️': (b) => {
    b.color('#767d84').box(0, 8, 0, 14, 15, 1.2).color('#8d949b').box(1.6, 8.6, 1.6, 13, 14, 1.2);
    b.color('#4b5157');
    for (const x of [-3.6, 6.8]) for (const y of [2.8, 14.4]) b.sph(x, y, 2.3, 0.7, 0.7, 0.4, 8, 6);
    b.color('#c98a1e').box(1.6, 8.6, 2.25, 11, 1.4, 0.1);
  },
  '💀': (b) => {
    // painted festival skull mask
    b.color('#f1ece0').sph(0, 11, 0, 6, 6.6, 4.6, 20, 14).rbox(0, 4.6, 1, 7, 5, 6, 0.6);
    b.color('#15131a').sph(-2.5, 10.4, 3.7, 1.8, 2, 1.2).sph(2.5, 10.4, 3.7, 1.8, 2, 1.2).sph(0, 7.6, 4.4, 0.8, 1, 0.5);
    for (let i = -2; i <= 2; i++) b.box(i * 1.15, 4.6, 4, 0.2, 2, 0.4);
    b.color('#d52f6a')
      .sph(0, 14.4, 4, 1.1, 1.1, 0.5)
      .color('#1f9d8b')
      .sph(-2.2, 14, 3.6, 0.6, 0.6, 0.5)
      .sph(2.2, 14, 3.6, 0.6, 0.6, 0.5);
    b.color('#e0a92e').sph(-4.6, 7.6, 3, 0.7, 0.7, 0.5).sph(4.6, 7.6, 3, 0.7, 0.7, 0.5);
  },
  '📡': (b) => {
    // seismic sensor: a spike, a can and an aerial
    b.color('#d9a520').cyl(0, 3, 0, 4.4, 4.4, 7, 18);
    b.color('#2b2d31').cyl(0, 10, 0, 4.6, 4.2, 1.2, 18).cyl(0, 2, 0, 4.6, 4.6, 1, 18).cyl(0, 11, 0, 0.25, 0.15, 9, 6);
    b.color('#a7acb3').cyl(0, 0, 0, 0.2, 1.4, 2, 10);
    b.color([0.2, 2.2, 0.4]).sph(2.4, 11.4, 2, 0.6, 0.6, 0.6);
    b.color('#f0eee4').box(0, 7, 4.4, 4, 3, 0.2);
  },
  '🦎': (b) => {
    // Princess, the iguana
    b.color('#4f8f3a').loft(
      [
        { c: [-17, 1, 2], rx: 0.2 },
        { c: [-10, 1.8, 1], rx: 0.9 },
        { c: [-4, 3, 0], rx: 2 },
        { c: [1, 3.6, 0], rx: 2.8 },
        { c: [5, 4, 0], rx: 2.1 },
        { c: [8, 5, 0], rx: 2 },
        { c: [11, 4.8, 0], rx: 1.1 },
        { c: [12, 4.7, 0], rx: 0.3 },
      ],
      14,
      { ax: 'x' },
    );
    b.color('#6fb04f').sph(8, 2.8, 0, 1.5, 1.6, 1);
    for (const x of [-3, 4])
      for (const z of [-1, 1])
        b.tube(
          [
            [x, 3, z * 2],
            [x + 1, 2.4, z * 4.4],
            [x + 1.6, 0.4, z * 5],
          ],
          0.7,
          6,
        );
    b.color('#c9d65a');
    for (let i = 0; i < 9; i++) b.cyl(-6 + i * 1.5, 5 + Math.sin(i * 0.36) * 1.6, 0, 0.5, 0.02, 1.8, 5);
    b.color('#f4b92f').sph(9, 6, 1.5, 0.5, 0.5, 0.4).sph(9, 6, -1.5, 0.5, 0.5, 0.4);
    b.color('#e85aa0').cyl(7, 6.4, 0, 1.3, 1.5, 0.8, 10); // her little crown
    for (let i = 0; i < 5; i++) b.cyl(7 + Math.cos(i * 1.257) * 1.3, 7, Math.sin(i * 1.257) * 1.3, 0.35, 0.02, 1.2, 5);
  },
  '🥑': (b) => {
    // the Golden Avocado on its stand
    b.color('#2a1c14').cyl(0, 0, 0, 5.4, 4.6, 2.4, 20).cyl(0, 2.4, 0, 2.4, 1.6, 2, 14);
    b.color([1.05, 0.68, 0.14]).loft(
      [
        { c: [0, 4.2, 0], rx: 2 },
        { c: [0, 6, 0], rx: 4.8 },
        { c: [0, 9, 0], rx: 5.7 },
        { c: [0, 13, 0], rx: 4.1 },
        { c: [0, 16, 0], rx: 2.5 },
        { c: [0, 17.4, 0], rx: 0.5 },
      ],
      22,
    );
    b.color('#6b4a22').cyl(0, 17, 0, 0.4, 0.3, 1.6, 6);
  },
  '📷': (b) => {
    b.color('#1d1e21').rbox(0, 6, 0, 13, 8.6, 5, 0.25).box(0, 11, 0, 5, 2.4, 3.6);
    b.color('#8d9096').box(-4.6, 10.6, 0, 2, 0.8, 2);
    b.with(M4.mul(M4.t(0, 6, 2), M4.rx(PI / 2)), () => {
      b.color('#2c2d31').cyl(0, 0, 0, 3.4, 3.4, 3, 18).cyl(0, 3, 0, 3.7, 3.7, 1.4, 18);
      b.color('#20344f').cyl(0, 4.3, 0, 2.7, 2.7, 0.2, 18);
    });
  },
  '✖️': (b) => {
    // survey stake with a flag and a painted cross on the floor
    b.color('#b3202a').with(M4.ry(PI / 4), () => b.box(0, 0.3, 0, 20, 0.3, 3).box(0, 0.3, 0, 3, 0.3, 20));
    b.color('#c9a66b').box(0, 7, 0, 1.2, 14, 1.2);
    b.color('#e8541e').box(3.6, 12, 0, 6, 4, 0.3);
  },
  '📻': (b) => {
    b.color('#2b2d31')
      .cyl(0, 0, 0, 4.4, 3.8, 1.4, 20)
      .tube(
        [
          [0, 1, 0],
          [0, 7, -1],
          [0, 11, 1],
        ],
        0.5,
        8,
      );
    b.color('#a7acb3').with(M4.mul(M4.t(0, 11, 1), M4.rx(0.7)), () => b.sph(0, 1.6, 0, 2, 3.2, 2, 14, 10));
    b.color([2, 0.2, 0.15]).cyl(0, 9.4, 0.3, 1, 1, 0.6, 12);
  },
  '🎆': (b) => {
    // a bundle of rockets
    for (const [i, c] of ['#c4232b', '#1f6fb0', '#e0a92e', '#2f8f4a', '#8a2f8f'].entries()) {
      const a = i * 1.257,
        x = Math.cos(a) * 2.6,
        z = Math.sin(a) * 2.6;
      b.color(c).cyl(x, 5, z, 1.5, 1.5, 9, 12).color('#f4f1e6').cyl(x, 9, z, 1.55, 1.55, 1, 12);
      b.color(c).cyl(x, 14, z, 1.9, 0.05, 3, 12).color('#c9a66b').cyl(x, 0, z, 0.3, 0.3, 5, 6);
    }
    b.color('#3a2a1c').cyl(0, 7, 0, 4.4, 4.4, 0.8, 16);
  },
  '🐾': (b) => {
    // plaster cast of a very odd footprint
    b.color('#e9e4d6').cyl(0, 0, 0, 9, 8.4, 1.8, 26);
    b.color('#8c8372').sph(0, 1.7, 2, 3.4, 0.5, 3);
    for (const x of [-3.6, 0, 3.6])
      b.sph(x, 1.7, -2.6 - (x ? 0 : 1), 1.1, 0.5, 2).cyl(x, 1.5, -5.4 - (x ? 0 : 1), 0.5, 0.3, 0.5, 6);
  },
};
function sombrero(b, y, c) {
  b.color(c).loft(
    [
      { c: [0, y + 2, 0], rx: 9.4 },
      { c: [0, y + 0.4, 0], rx: 7 },
      { c: [0, y, 0], rx: 4 },
      { c: [0, y + 3.4, 0], rx: 2.8 },
      { c: [0, y + 5.6, 0], rx: 1.8 },
      { c: [0, y + 6.2, 0], rx: 0.2 },
    ],
    24,
  );
  b.color('#d9b45a');
  ringTube(b, 0, y + 2, 0, 9.4, 0.3, 1);
  ringTube(b, 0, y + 1, 0, 3.8, 0.35, 1);
}
function ringTube(b, x, y, z, r, t, flat) {
  const p = [];
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * TAU,
      c = Math.cos(a) * r,
      s = Math.sin(a) * r;
    p.push(flat ? [x + c, y, z + s] : [x + c, y + s, z]);
  }
  b.tube(p, t, 6, 0);
}
const MPG = {};
function missionPick(ic) {
  if (!MPICK[ic]) ic = '📦';
  if (!MPG[ic]) {
    const b = new GB();
    MPICK[ic](b);
    MPG[ic] = b.geo();
    if (!W3.mpm)
      W3.mpm = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.45,
        metalness: 0.15,
        side: THREE.DoubleSide,
      });
  }
  const o = new THREE.Mesh(MPG[ic], W3.mpm);
  o.castShadow = true;
  return o;
}

/* The ring: a sheet of light that is solid at the ground and fades out upwards, with a bright edge on the floor.
   All rings share the shapes; only the two materials belong to one ring, because of the colour. */
function ringTex() {
  if (W3.rtx) return W3.rtx;
  const c = mk(4, 128),
    g = c.getContext('2d'),
    f = g.createLinearGradient(0, 128, 0, 0);
  f.addColorStop(0, 'rgba(255,255,255,1)');
  f.addColorStop(0.07, 'rgba(255,255,255,.75)');
  f.addColorStop(0.35, 'rgba(255,255,255,.3)');
  f.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = f;
  g.fillRect(0, 0, 4, 128);
  const d = mk(256, 256),
    q = d.getContext('2d'),
    e = q.createRadialGradient(128, 128, 0, 128, 128, 128);
  e.addColorStop(0, 'rgba(255,255,255,.10)');
  e.addColorStop(0.8, 'rgba(255,255,255,.22)');
  e.addColorStop(0.9, 'rgba(255,255,255,.95)');
  e.addColorStop(0.95, 'rgba(255,255,255,.95)');
  e.addColorStop(1, 'rgba(255,255,255,0)');
  q.fillStyle = e;
  q.fillRect(0, 0, 256, 256);
  return (W3.rtx = [new THREE.CanvasTexture(c), new THREE.CanvasTexture(d)]);
}
function ringMesh(m) {
  const [wall, floor] = ringTex(),
    o = new THREE.Group(),
    col = new THREE.Color(...lin(m.c)),
    mat = (map) =>
      new THREE.MeshBasicMaterial({
        color: col,
        map,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      });
  W3.rcy = W3.rcy || new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, 0.5, 0);
  W3.rfl = W3.rfl || new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
  o.add(new THREE.Mesh(W3.rcy, mat(wall)), new THREE.Mesh(W3.rfl, mat(floor)));
  o.children[0].renderOrder = 5;
  o.children[1].renderOrder = 4;
  return o;
}
function ringUpd(o, m, h) {
  const [w, f] = o.children,
    d = dist(m.x, m.y, CAM.px, CAM.pz),
    // stands out from far away without hiding the street: thin when you are inside it, taller the farther you are
    a = (m.dim ? 0.35 : 1) * clamp(d / 90, 0.35, 1) * clamp((1900 - d) / 500, 0, 1),
    R = m.r * 0.8,
    beat = Math.sin(G.t * 2.2);
  o.visible = a > 0.01;
  o.position.set(m.x, h, m.y);
  w.scale.set(R, 15 + clamp(d / 30, 0, 26) + beat, R);
  w.position.y = 0.4;
  w.material.opacity = 0.62 * a;
  f.scale.set(R * 1.06, 1, R * 1.06);
  f.position.y = 0.9;
  f.material.opacity = 0.8 * a;
  if (!m.dim) poolAt(m.x, m.y, h + 1, R * 4, R * 4, 0, ...lin(m.c), 0.3);
}
