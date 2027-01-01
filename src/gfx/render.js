'use strict';
/* ---------- sky + light update ---------- */
let NIGHT = 0;
const shexC = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  },
  s2l = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
function skyUpd3() {
  const t = SAVE.time;
  let i = 1;
  while (i < SKC.length - 1 && SKC[i][0] < t) i++;
  const a = SKC[i - 1],
    b = SKC[i],
    u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  const mx = (k) => {
    const p = shexC(a[k]),
      q = shexC(b[k]);
    return p.map((v, j) => s2l(lerp(v, q[j], u)));
  };
  let top = mx(1),
    hor = mx(2),
    sun = mx(3),
    si = lerp(a[4], b[4], u),
    am = lerp(a[5], b[5], u);
  NIGHT = lerp(a[6], b[6], u);
  const w = WX.a;
  if (w > 0) {
    const g = lerp(0.32, 0.04, NIGHT);
    top = top.map((v) => lerp(v, g * 0.8, w * 0.8));
    hor = hor.map((v) => lerp(v, g * 1.15, w * 0.8));
    si *= 1 - w * 0.8;
    am *= 1 - w * 0.15;
  }
  const night = NIGHT,
    day = t > 0.235 && t < 0.81,
    ang = ((t - 0.25) / 0.54) * PI;
  let sx = Math.cos(ang),
    sy = Math.max(0.05, Math.sin(ang)),
    sz = 0.42;
  if (!day) {
    sx = 0.45;
    sy = 0.72;
    sz = 0.5;
  }
  const l = Math.hypot(sx, sy, sz);
  sx /= l;
  sy /= l;
  sz /= l;
  const S = W3.sun,
    fx = CAM.x + Math.cos(CAM.yaw) * 180,
    fz = CAM.y + Math.sin(CAM.yaw) * 180,
    fh = CAM.h || 0;
  const ext = G.state === 'title' ? 760 : P.veh ? (VM[P.veh.m].fly ? 1000 : 620) : 430;
  const c = S.shadow.camera;
  if (W3.ext !== ext) {
    W3.ext = ext;
    c.left = c.bottom = -ext;
    c.right = c.top = ext;
    c.updateProjectionMatrix();
  }
  const tx = (ext * 2) / Q().sm,
    qx = Math.round(fx / tx / 4) * tx * 4,
    qz = Math.round(fz / tx / 4) * tx * 4;
  S.target.position.set(qx, fh, qz);
  S.position.set(qx + sx * 1700, fh + sy * 1700, qz + sz * 1700);
  S.color.setRGB(...sun);
  S.intensity = si;
  W3.hemi.intensity = am * (0.9 + w * 0.2);
  W3.hemi.color.setRGB(...top.map((v, j) => lerp(v, hor[j], 0.5) * 1.25 + 0.06));
  W3.hemi.groundColor.setRGB(0.26 * (1 - night) + 0.03, 0.21 * (1 - night) + 0.03, 0.16 * (1 - night) + 0.05);
  const su = W3.su;
  su.uSun.value.set(sx, sy, sz);
  su.uTop.value.setRGB(...top);
  su.uHor.value.setRGB(...hor);
  su.uSunC.value.setRGB(...sun.map((v) => v * (day ? 1 : 0.5)));
  su.uN.value = night;
  su.uC.value = clamp(0.32 + w * 1.2, 0, 1.25);
  const wu = W3.wu;
  wu.uSun.value.set(sx, sy, sz);
  wu.uSunC.value.setRGB(...sun.map((v) => v * si * 0.3));
  wu.uSky.value.setRGB(...top);
  wu.uHor.value.setRGB(...hor);
  wu.uL.value = lerp(1, 0.12, night) * (1 - w * 0.3);
  const f = SC.fog;
  f.color.setRGB(...hor.map((v, j) => lerp(v, top[j], 0.12)));
  f.near = lerp(Q().far * 0.12, 300, w);
  f.far = lerp(Q().far, 4200, w);
  wu.uFog.value.copy(f.color);
  wu.uFd.value.set(f.near, f.far);
  W3.bm.emissiveIntensity = smooth(0.05, 0.55, night) * 1.25;
  W3.sm.emissiveIntensity = 0.12 + night * 1.5;
  W3.adm.emissiveIntensity = 0.06 + night * 0.7;
  const M2 = vmats();
  M2.lampF.emissiveIntensity = 0.12 + night * 3;
  M2.lampR.emissiveIntensity = 0.12 + night * 1.3;
  const bk = Math.floor(G.t * 7) % 2;
  M2.red.emissiveIntensity = bk ? 3 : 0.2;
  M2.blue.emissiveIntensity = bk ? 0.2 : 3;
  R3.toneMappingExposure = lerp(0.92, 1.25, night) * (G.state === 'title' ? 1.02 : 1);
  if (W3.env) {
    let e = W3.env[0][1],
      bd = 9;
    for (const [q, x] of W3.env) {
      const d = Math.abs(q - t);
      if (d < bd) {
        bd = d;
        e = x;
      }
    }
    if (t > 0.82 || t < 0.2) e = W3.env[0][1];
    if (SC.environment !== e) SC.environment = e;
  }
}
/* ---------- text pops ---------- */
const POPS = [];
function popsUpd() {
  const host = $('#pops');
  let i = 0;
  for (const p of PRT) {
    if (!p.txt) continue;
    const s = toScreen(
      p.x,
      (p.gh === undefined ? (p.gh = groundH(clamp(p.x, 1, W - 1), clamp(p.y, 1, H - 1))) : p.gh) + 26 + p.z * 0.35,
      p.y,
    );
    if (!s) continue;
    let d = POPS[i];
    if (!d) {
      d = document.createElement('div');
      host.appendChild(d);
      POPS.push(d);
    }
    i++;
    if (d.textContent !== p.txt) d.textContent = p.txt;
    d.style.cssText = `transform:translate(${s[0] | 0}px,${s[1] | 0}px) translate(-50%,-50%);color:${p.c};opacity:${clamp((1 - p.t / p.l) * 2, 0, 1)};display:block`;
  }
  for (; i < POPS.length; i++) POPS[i].style.display = 'none';
  const bars = [];
  if (G.state === 'play' && !DLG.cut && !G.paused) {
    for (const p of PED)
      if (p.kind === 'foe' && !p.dead && !p.boss && !p.nk && p.hp < p.mhp)
        bars.push([p.x, p.gy + 32, p.y, p.hp / p.mhp]);
    for (const v of VEH)
      if ((v.tgt || (v.foe && v.hp < VM[v.m].hp)) && !v.dead)
        bars.push([v.x, (v.gy || 0) + VM[v.m].top + 14, v.y, v.hp / (v.mhp || VM[v.m].hp), v.good]);
    for (const t of M.props)
      if (!t.dead && t.brk && t.hp < t.mhp) bars.push([t.x, (t.gy || 0) + 44, t.y, t.hp / t.mhp]);
  }
  let j = 0;
  for (const b of bars.slice(0, 14)) {
    if (dist(b[0], b[2], CAM.px, CAM.pz) > 1100) continue;
    const s = toScreen(b[0], b[1], b[2]);
    if (!s) continue;
    let d = BARS[j];
    if (!d) {
      d = document.createElement('b');
      d.innerHTML = '<i></i>';
      host.appendChild(d);
      BARS.push(d);
    }
    j++;
    d.style.cssText = `display:block;transform:translate(${s[0] | 0}px,${s[1] | 0}px) translate(-50%,-50%)`;
    d.firstChild.style.cssText = `width:${clamp(b[3], 0, 1) * 100}%;background:${b[4] ? '#2ecc71' : '#ff2a55'}`;
  }
  for (; j < BARS.length; j++) BARS[j].style.display = 'none';
}
const BARS = [];
let sv = null;
function toScreen(x, h, y) {
  sv = sv || new THREE.Vector3();
  sv.set(x, h, y).project(CAM3);
  if (sv.z > 1 || sv.z < -1) return null;
  return [(sv.x * 0.5 + 0.5) * innerWidth, (-sv.y * 0.5 + 0.5) * innerHeight];
}
/* ---------- frame ---------- */
function render() {
  if (!R3) return;
  G.fr = (G.fr || 0) + 1;
  poolC = poolC || new THREE.Color();
  const dt = Math.min(0.05, G.paused || G.modal ? 0 : G.dt || 0.016);
  W3.uT.value = G.rt;
  V.x0 = CAM.x - 900;
  V.x1 = CAM.x + 900;
  V.y0 = CAM.y - 900;
  V.y1 = CAM.y + 900;
  CAM3.position.set(CAM.px, CAM.py, CAM.pz);
  CAM3.rotation.set(-CAM.pitch, -CAM.yaw - PI / 2, 0);
  if (Math.abs(CAM3.fov - (CAM.fov || 60)) > 0.05) {
    CAM3.fov = CAM.fov || 60;
    CAM3.updateProjectionMatrix();
  }
  CAM3.updateMatrixWorld();
  skyUpd3();
  for (const q of [FXP.a, FXP.n]) q.n = 0;
  FXP.pool.count = 0;
  const hh = (innerHeight * R3.getPixelRatio()) / (2 * Math.tan((CAM3.fov * PI) / 360));
  FXP.a.m.uniforms.uH.value = FXP.n.m.uniforms.uH.value = hh;
  if (G.fr % (W3.warm ? 6 : 1) === 0 || NEAR.size < 1) {
    const more = nearUpdate();
    if (!more) W3.warm = 1;
  }
  plantsUpdate(W3.dirty);
  W3.dirty = 0;
  syncVeh(dt, NIGHT);
  syncPed(dt);
  syncThings(dt, NIGHT);
  syncFx(dt, NIGHT);
  cityFx(NIGHT);
  pxEnd(FXP.a);
  pxEnd(FXP.n);
  FXP.pool.instanceMatrix.needsUpdate = true;
  if (FXP.pool.instanceColor) FXP.pool.instanceColor.needsUpdate = true;
  W3.sky.position.copy(CAM3.position);
  R3.render(SC, CAM3);
  overlay();
  popsUpd();
}
let ovK = '';
function overlay() {
  const sp = P.special && G.state === 'play' ? 0.75 + 0.15 * Math.sin(G.rt * 8) : 0,
    a = $('#vig').style;
  a.opacity = Math.max(clamp(G.hurt || 0, 0, 1), 0);
  const b = $('#spv').style;
  b.opacity = sp;
  if (sp) b.setProperty('--c', CH[P.who].c);
  const f = $('#flash').style;
  f.opacity = REDUCE ? 0 : Math.max(0, G.flash || 0);
  if (G.flash > 0) f.background = G.flashCol;
  const k = G.trip > 0 ? 't' : '';
  if (k || ovK !== k) {
    cv.style.filter = G.trip > 0 ? `hue-rotate(${((G.rt * 90) % 360) | 0}deg) saturate(1.7) contrast(1.1)` : '';
    ovK = k;
  }
  const xh = $('#xh');
  const show = G.state === 'play' && !G.paused && !DLG.cut && !P.dead && !MINI.on && !(P.veh && CAM.view === 3);
  xh.style.display = show ? '' : 'none';
  document.body.classList.toggle('playing', canLock());
  xh.className = P.lock ? 'on' : '';
  const bl = $('#bloom');
  if (Q().bloom && !G.paused) {
    bl.style.display = '';
    const w = Math.ceil(innerWidth / 6),
      h = Math.ceil(innerHeight / 6);
    if (bl.width !== w || bl.height !== h) {
      bl.width = w;
      bl.height = h;
    }
    bl.getContext('2d').drawImage(cv, 0, 0, w, h);
  } else bl.style.display = 'none';
}
/* ---------- 3D portraits for menus, HUD and dialogue ---------- */
const PR = {};
function portrait(c, L, t, talk, bg) {
  try {
    if (!PR.r) {
      PR.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      PR.r.outputEncoding = THREE.sRGBEncoding;
      PR.r.toneMapping = THREE.ACESFilmicToneMapping;
      PR.r.toneMappingExposure = 1.05;
      PR.s = new THREE.Scene();
      PR.c = new THREE.PerspectiveCamera(24, 1, 1, 400);
      PR.s.add(new THREE.HemisphereLight(0xdfe8ff, 0x8a6a50, 0.75));
      const k = new THREE.DirectionalLight(0xfff0dc, 2.3);
      k.position.set(-30, 46, 60);
      PR.s.add(k);
      const f = new THREE.DirectionalLight(0xffb27a, 0.9);
      f.position.set(50, 10, 30);
      PR.s.add(f);
      const r = new THREE.DirectionalLight(0x9fd0ff, 1.6);
      r.position.set(20, 40, -60);
      PR.s.add(r);
      PR.ch = {};
    }
    const w = c.width,
      h = c.height;
    if (PR.w !== w || PR.h !== h) {
      PR.r.setPixelRatio(1);
      PR.r.setSize(w, h, false);
      PR.w = w;
      PR.h = h;
      PR.c.aspect = w / h;
      PR.c.updateProjectionMatrix();
    }
    const k = LOOKS[L] ? L : 'civ0';
    let q = PR.ch[k];
    if (!q) {
      q = PR.ch[k] = newChar(k);
      PR.s.add(q.g);
    }
    for (const n in PR.ch) PR.ch[n].g.visible = n === k;
    const dt = clamp(t - (q.lt || t - 0.03), 0, 0.2);
    q.lt = t;
    const wh = (LOOKS[k] || {}).wheel ? -0.44 * U : 0;
    q.pose({ st: 'idle', t, talk, ph: k.length }, Math.max(0.016, dt));
    q.g.rotation.y = 0.18 + Math.sin(t * 0.5) * 0.14;
    const ey = (k === 'cletus' ? 1.63 : (LOOKS[k] || {}).hat === 'sombrero' ? 1.7 : 1.66) * U * q.sc + wh,
      D2 = w / h < 1 ? 30 : 25;
    PR.c.position.set(0, ey - 0.2, D2);
    PR.c.lookAt(0, ey - 0.9, 0);
    PR.r.render(PR.s, PR.c);
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, bg || '#d8b98a');
    gr.addColorStop(1, shade(bg || '#d8b98a', -0.5));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.drawImage(PR.r.domElement, 0, 0, w, h);
  } catch (e) {
    if (!PR.err) {
      PR.err = 1;
      console.error(e);
    }
    portrait2D(c, L, t, talk, bg);
  }
}
