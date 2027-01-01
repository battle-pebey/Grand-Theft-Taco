'use strict';
/* ---------- scene boot ---------- */
/* draw at the screen's own sharpness, but never more pixels than the quality level can afford */
function sizeView() {
  const q = Q(),
    d = Math.min(devicePixelRatio || 1, 2),
    want = q.pr > 1 ? Math.max(d, q.pr) : d * q.pr;
  R3.setPixelRatio(Math.min(want, Math.sqrt(q.px / Math.max(1, innerWidth * innerHeight))));
  R3.setSize(innerWidth, innerHeight, false);
  CAM3.aspect = innerWidth / innerHeight;
}
function resize() {
  if (!R3) return;
  const q = Q();
  sizeView();
  CAM3.far = q.far + 6000;
  CAM3.updateProjectionMatrix();
  for (const [l, n] of [
    [W3.sun, q.sm],
    [W3.sunFar, q.smf],
  ]) {
    l.shadow.mapSize.set(n, n);
    if (l.shadow.map) {
      l.shadow.map.dispose();
      l.shadow.map = null;
    }
    l.castShadow = q.shadow;
  }
  W3.sunFar.shadow.needsUpdate = true;
  R3.shadowMap.enabled = q.shadow;
  for (const [k, m] of NEAR) {
    SC.remove(m);
    m.geometry.dispose();
    m.material.map.dispose();
    m.material.dispose();
    W3.far[k].visible = true;
  }
  NEAR.clear();
  plx = grx = 1e9;
  W3.dirty = 1;
}
addEventListener('resize', () => {
  if (R3) {
    sizeView();
    CAM3.updateProjectionMatrix();
  }
  hudDirty = true;
});
function boot3D() {
  patchChunks();
  R3 = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  R3.outputEncoding = THREE.sRGBEncoding;
  R3.toneMapping = THREE.ACESFilmicToneMapping;
  R3.toneMappingExposure = 1;
  R3.shadowMap.enabled = true;
  R3.shadowMap.type = THREE.PCFSoftShadowMap;
  GFX.aniso = Math.min(8, R3.capabilities.getMaxAnisotropy());
  SC = new THREE.Scene();
  SC.fog = new THREE.FogExp2(0xffffff, 0.0001);
  CAM3 = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 1.2, 22000);
  CAM3.rotation.order = 'YXZ';
  W3.uT = { value: 0 };
  W3.uNight = { value: 0 };
  W3.uWet = { value: 0 };
  W3.det = detailTex();
  W3.hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a60, 0.6);
  SC.add(W3.hemi);
  makeSun();
  W3.lp = [];
  for (let i = 0; i < 6; i++) {
    const l = new THREE.PointLight(0xffc27a, 0, 230, 2);
    SC.add(l);
    W3.lp.push(l);
  }
  W3.fl = new THREE.PointLight(0xffa040, 0, 600, 2);
  SC.add(W3.fl);
  // two lights for the nearest light bars (police.js)
  W3.copLt = [0, 1].map(() => {
    const l = new THREE.PointLight(0xff1020, 0, 460, 1.6);
    SC.add(l);
    return l;
  });
  W3.hl = new THREE.SpotLight(0xfff0d0, 0, 900, 0.5, 0.65, 1.4);
  SC.add(W3.hl);
  SC.add(W3.hl.target);
}
/* [what the loading screen says, rough cost, step] */
const BOOT3D = [
  ['Starting the renderer', 1, boot3D],
  ['Mixing concrete', 4, () => (ATL = makeAtlas())],
  ['Mixing concrete', 3, buildSurfaces],
  ['Shaping the land', 3, buildHeights],
  ['Painting the sky', 2, () => (W3.env = true)],
  ['Painting the sky', 1, buildSky],
  ['Filling the ocean', 1, buildWater],
  ['Shaping the land', 4, buildTerrain],
  ['Paving the streets', 3, buildStreets],
  ['Raising the freeway', 2, buildHighway3D],
  ['Building the city', 5, buildBuildings],
  ['Building the city', 2, buildCity3D],
  ['Planting palm trees', 2, plantGeo],
  ['Building the city', 1, buildPapel],
  [
    'Building the city',
    1,
    () => {
      fxInit();
      resize();
    },
  ],
];
/* ---------- particles, glows, rain ---------- */
const FXP = {};
function mkPts(cap, add) {
  const g = new THREE.BufferGeometry();
  for (const [n, s] of [
    ['position', 3],
    ['aC', 4],
    ['aS', 1],
  ])
    g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(cap * s), s));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uH: { value: 700 }, uL: { value: 1 } },
    vertexShader:
      'attribute vec4 aC;attribute float aS;varying vec4 vC;uniform float uH;void main(){vC=aC;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(aS*uH/max(1.,-p.z),1.,420.);gl_Position=projectionMatrix*p;vec4 q=projectionMatrix*(p+vec4(0.,0.,min(min(aS*.5,20.),-p.z*.5),0.));gl_Position.z=q.z/q.w*gl_Position.w;}', // drawn a little nearer, so the road does not cut a glow in half
    fragmentShader: add
      ? 'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.);gl_FragColor=vec4(pow(vC.rgb*a*vC.a,vec3(2.2))*2.2,a*vC.a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
      : 'varying vec4 vC;uniform float uL;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float a=smoothstep(1.,.35,d)*(.72+.28*smoothstep(.5,-.5,q.y));gl_FragColor=vec4(vC.rgb*(.82+.35*(.5-gl_PointCoord.y))*uL,a*vC.a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}',
  });
  const o = new THREE.Points(g, m);
  o.frustumCulled = false;
  o.renderOrder = add ? 6 : 5;
  SC.add(o);
  return { o, g, m, cap, n: 0, p: g.attributes.position.array, c: g.attributes.aC.array, s: g.attributes.aS.array };
}
const pxAdd = (q, x, h, y, s, r, g, b, a) => {
  if (q.n >= q.cap) return;
  const i = q.n++;
  q.p[i * 3] = x;
  q.p[i * 3 + 1] = h;
  q.p[i * 3 + 2] = y;
  q.c[i * 4] = r;
  q.c[i * 4 + 1] = g;
  q.c[i * 4 + 2] = b;
  q.c[i * 4 + 3] = a;
  q.s[i] = s;
};
const pxEnd = (q) => {
  q.g.setDrawRange(0, q.n);
  for (const k of ['position', 'aC', 'aS']) q.g.attributes[k].needsUpdate = true;
};
function fxInit() {
  FXP.a = mkPts(1500, true);
  FXP.n = mkPts(1500, false);
  const lg = (n) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    return g;
  };
  FXP.rain = new THREE.LineSegments(
    lg(900),
    new THREE.LineBasicMaterial({ color: 0xb8c8d8, transparent: true, opacity: 0.34 }),
  );
  FXP.rain.frustumCulled = false;
  SC.add(FXP.rain);
  combatFxInit();
  const pc = mk(128, 128),
    g = pc.getContext('2d'),
    q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(255,255,255,.9)');
  q.addColorStop(0.5, 'rgba(255,255,255,.35)');
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = q;
  g.fillRect(0, 0, 128, 128);
  const pt = ctex(pc);
  const pg = new THREE.PlaneGeometry(1, 1);
  pg.rotateX(-PI / 2);
  FXP.pool = new THREE.InstancedMesh(
    pg,
    new THREE.MeshBasicMaterial({
      map: pt,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      fog: false,
    }),
    260,
  );
  FXP.pool.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(260 * 3), 3);
  FXP.pool.frustumCulled = false;
  FXP.pool.count = 0;
  FXP.pool.renderOrder = 2;
  SC.add(FXP.pool);
  const sg = new THREE.PlaneGeometry(1, 1);
  sg.rotateX(-PI / 2);
  FXP.skid = new THREE.InstancedMesh(
    sg,
    new THREE.MeshBasicMaterial({
      color: 0x0a0a0a,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    520,
  );
  FXP.skid.frustumCulled = false;
  FXP.skid.count = 0;
  SC.add(FXP.skid);
  const rg = new THREE.RingGeometry(0.82, 1, 48);
  rg.rotateX(-PI / 2);
  FXP.ring = [...Array(4)].map(() => {
    const m = new THREE.Mesh(
      rg,
      new THREE.MeshBasicMaterial({
        color: 0xffd9a0,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    m.visible = false;
    SC.add(m);
    return m;
  });
}
const hexC = {};
const hx = (h) =>
  hexC[h] ||
  (hexC[h] = lin(
    h[0] === '#' && h.length === 4 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h[0] === '#' ? h : '#ffffff',
  ));
