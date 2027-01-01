'use strict';
/* ---------- police: light bars, searchlights, roadblock props ---------- */
/* Two quick flashes on one side, then two on the other, the way a real light bar runs. Slow when reduced motion is on. */
function barPhase(v) {
  if (REDUCE) return { l: Math.sin(G.t * 3) > 0 ? 1 : 0, k: 0.6 };
  const u = (G.t * 2.4 + (v.ph || (v.ph = rnd()))) % 1,
    q = (u * 2) % 1;
  return { l: u < 0.5 ? 1 : 0, k: q < 0.22 || (q > 0.34 && q < 0.6) ? 1 : 0.12 };
}
const barX = (v) => (REAL[v.m] && REAL[v.m].bar ? REAL[v.m].bar[2] * U * (REAL[v.m].k || 1) : 0); // along the roof
const BARS3 = []; // light bars seen this frame, for the two real lights
function lightbarFx(v, h, night) {
  const m = VM[v.m],
    { l, k } = barPhase(v),
    c = Math.cos(v.a),
    s = Math.sin(v.a),
    x = v.x + c * barX(v),
    y = v.y + s * barX(v),
    d = dist(x, y, CAM.px, CAM.pz),
    top = h + m.top + 3,
    R = l ? 1 : 0.06,
    B = l ? 0.06 : 1,
    GR = l ? 0.04 : 0.16,
    sd = (l ? -1 : 1) * m.w * 0.26;
  const day = 0.45 + 0.55 * night;
  // the lamp itself, its flare, and a wide soft haze around the car
  pxAdd(FXP.a, x - s * sd, top, y + c * sd, 26, R, GR + 0.1, B, 0.95 * k);
  pxAdd(FXP.a, x - s * sd, top, y + c * sd, 86, R, GR, B, 0.6 * k * day);
  if (d < 1100) pxAdd(FXP.a, x - s * sd * 3, top, y + c * sd * 3, 300, R, GR, B, 0.13 * k * (0.25 + night));
  // colour sweeping over the road on both sides
  if (d < 1500) {
    const g = (v.gy || 0) + 1,
      a = G.t * 5 + v.ph * 6;
    poolAt(v.x - s * sd * 9, v.y + c * sd * 9, g, 250, 250, 0, R, GR, B, 0.26 * k * day);
    if (d < 800) poolAt(v.x + Math.cos(a) * 95, v.y + Math.sin(a) * 95, g + 0.2, 210, 70, -a, R, GR, B, 0.2 * day);
  }
  BARS3.push([d, x - s * sd * 2, top + 7, y + c * sd * 2, l, k]);
}
const POL3 = {};
function policeGeo() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    im = (b, n) => {
      const q = new THREE.InstancedMesh(b.geo(), mat, n);
      q.frustumCulled = false;
      q.castShadow = true;
      q.count = 0;
      SC.add(q);
      return q;
    };
  // striped barrier, 32 units wide and about hip height
  let b = new GB();
  for (const y of [8.5, 13])
    for (let i = 0; i < 8; i++) b.color(lin(i % 2 ? '#f2efe6' : '#e2571c')).box(-14 + i * 4, y, 0, 4, 3, 0.8);
  for (const x of [-11, 11])
    for (const z of [-1, 1]) {
      b.color(lin('#d9d5c8')).tube(
        [
          [x, 15, 0],
          [x, 0, z * 4.6],
        ],
        0.55,
        6,
      );
    }
  for (const x of [-11, 11]) b.color([2.6, 1.3, 0.15]).sph(x, 16, 0, 1.3, 1.5, 1.3, 8, 6);
  POL3.bar = im(b, 40);
  b = new GB();
  b.color(lin('#22201f')).box(0, 0.4, 0, 6.4, 0.8, 6.4);
  for (const [y0, y1, r0, r1, c] of [
    [0.8, 4, 2.5, 1.85, '#e2571c'],
    [4, 6, 1.85, 1.45, '#f4f1ea'],
    [6, 8, 1.45, 1, '#e2571c'],
    [8, 9, 1, 0.75, '#f4f1ea'],
    [9, 10.5, 0.75, 0.45, '#e2571c'],
  ])
    b.color(lin(c)).cyl(0, y0, 0, r0, r1, y1 - y0, 14);
  POL3.cone = im(b, 20);
  // one unit long piece of spike strip, stretched to fit
  b = new GB();
  b.color(lin('#1b1c1f')).box(0, 0.35, 0, 1, 0.7, 7);
  POL3.strip = im(b, 6);
  b = new GB();
  b.color(lin('#c9ced4'));
  for (const z of [-2, 0, 2]) b.cyl(0, 0.6, z, 0.34, 0.02, 2.1, 5);
  POL3.spike = im(b, 260);
  // searchlight beam: a cone with its tip at the helicopter
  const g = new THREE.CylinderGeometry(0.03, 1, 1, 28, 1, true);
  g.translate(0, -0.5, 0);
  POL3.beam = [0, 1].map(() => {
    const q = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uA: { value: 0 } },
        vertexShader:
          'varying float vH;varying vec3 vN,vV;void main(){vH=-position.y;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'varying float vH;varying vec3 vN,vV;uniform float uA;void main(){float e=pow(abs(dot(normalize(vN),normalize(vV))),1.6);gl_FragColor=vec4(vec3(.86,.93,1.)*uA*e*(1.-vH*.8),1.);}',
      }),
    );
    q.frustumCulled = false;
    q.visible = false;
    q.renderOrder = 4;
    SC.add(q);
    return q;
  });
  POL3.o = new THREE.Object3D();
  POL3.o.rotation.order = 'YXZ';
  POL3.v = new THREE.Vector3();
  POL3.up = new THREE.Vector3(0, 1, 0);
}
function policeFx(dt, night) {
  if (!POL3.bar) policeGeo();
  // the two closest light bars really light up walls, cars and people
  BARS3.sort((a, b) => a[0] - b[0]);
  W3.copLt.forEach((p, i) => {
    const q = BARS3[i];
    if (!q || q[0] > 900) return (p.intensity = 0);
    p.position.set(q[1], q[2], q[3]);
    p.color.setRGB(q[4] ? 1 : 0.05, q[4] ? 0.03 : 0.16, q[4] ? 0.05 : 1);
    p.intensity = q[5] * (0.7 + 1.5 * night) * (1 - smooth(600, 900, q[0]));
  });
  BARS3.length = 0;
  // searchlights
  let n = 0;
  for (const v of VEH) {
    if (!v.cop || !v.sl || v.dead || !VM[v.m].fly || n > 1) continue;
    const b = POL3.beam[n++],
      sx = v.sl.x,
      sy = v.sl.y,
      gh = groundH(clamp(sx, 1, W - 1), clamp(sy, 1, H - 1)),
      h = v.gy || 0;
    b.visible = true;
    b.position.set(v.x + Math.cos(v.a) * 14, h + 2, v.y + Math.sin(v.a) * 14);
    POL3.v.set(b.position.x - sx, b.position.y - gh, b.position.z - sy);
    const len = POL3.v.length();
    b.quaternion.setFromUnitVectors(POL3.up, POL3.v.normalize());
    b.scale.set(62, len, 62);
    b.material.uniforms.uA.value = 0.12 + 0.95 * night;
    poolAt(sx, sy, gh + 1.2, 190, 190, 0, 0.9, 0.95, 1, 0.1 + 0.16 * night);
    pxAdd(FXP.a, b.position.x, h + 1, b.position.z, 46, 0.9, 0.95, 1, 0.5 + 0.45 * night);
    const blink = Math.sin(G.t * 6) > 0.6 ? 1 : 0;
    pxAdd(FXP.a, v.x, h + 30, v.y, 20, 1, 0.1, 0.1, blink * 0.9);
  }
  for (; n < 2; n++) POL3.beam[n].visible = false;
  // roadblock props
  const o = POL3.o,
    put = (q, x, h, y, ry, rx = 0, sx = 1) => {
      if (q.count >= q.instanceMatrix.count) return;
      o.position.set(x, h, y);
      o.rotation.set(rx, ry, 0);
      o.scale.set(sx, 1, 1);
      o.updateMatrix();
      q.setMatrixAt(q.count++, o.matrix);
    };
  for (const k of ['bar', 'cone', 'strip', 'spike']) POL3[k].count = 0;
  for (const b of ROADBLOCKS) {
    if (dist(b.x, b.y, CAM.px, CAM.pz) > 2400) continue;
    const gh = (x, y) => (b.gy === undefined ? groundH(x, y) : b.gy);
    for (const q of b.items) {
      const h = gh(q.x, q.y);
      put(POL3[q.k], q.x, h + q.z + (q.down && !q.z ? 1.5 : 0), q.y, -q.a, q.r);
      if (q.k === 'bar' && !q.down && Math.floor(G.t * 1.6 + q.x) % 2)
        pxAdd(FXP.a, q.x, h + 16, q.y, 22, 1, 0.5, 0.06, 0.5 + 0.4 * night);
    }
    for (const s of b.spikes) {
      const h = gh(s.x, s.y) + 0.6,
        c = Math.cos(s.a),
        n2 = Math.sin(s.a);
      put(POL3.strip, s.x, h, s.y, -s.a, 0, s.w);
      for (let i = -s.w / 2 + 1; i < s.w / 2; i += 2.4) put(POL3.spike, s.x + c * i, h, s.y + n2 * i, -s.a);
      // flares at both ends, so you get a chance to see it coming
      for (const k of [-1, 1]) {
        const x = s.x + (c * k * s.w) / 2,
          y = s.y + (n2 * k * s.w) / 2,
          f = 0.75 + 0.25 * Math.sin(G.t * 31 + k);
        pxAdd(FXP.a, x, h + 2, y, 44, 1, 0.22, 0.1, 0.9 * f);
        poolAt(x, y, h + 0.5, 110, 110, 0, 1, 0.16, 0.08, 0.7 * f);
      }
    }
  }
  for (const k of ['bar', 'cone', 'strip', 'spike']) POL3[k].instanceMatrix.needsUpdate = true;
}
