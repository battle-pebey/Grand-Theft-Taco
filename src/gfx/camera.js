'use strict';
/* =====================================================================
   14 VIEW: chase camera, aiming, entity sync, lights, particles, portraits
   ===================================================================== */
Object.assign(QUAL.low, { near: 0, gtex: 1024, dd: 900, grass: 0, sm: 1024, pr: 0.8, lamps: 2, drv: 0, far: 6000 });
Object.assign(QUAL.medium, {
  near: 1,
  gtex: 1024,
  dd: 1300,
  grass: 240,
  sm: 1536,
  pr: 1,
  lamps: 3,
  drv: 450,
  far: 9000,
});
Object.assign(QUAL.high, {
  near: 1,
  gtex: 2048,
  dd: 1800,
  grass: 420,
  sm: 2048,
  pr: 1.25,
  lamps: 5,
  drv: 700,
  far: 13000,
});
Object.assign(QUAL.ultra, {
  near: 1,
  gtex: 2048,
  dd: 2400,
  grass: 560,
  sm: 3072,
  pr: 1.6,
  lamps: 6,
  drv: 900,
  far: 16000,
});
const VIEWS = ['Close', 'Far', 'First person / hood', 'Cinematic'];
Object.assign(CAM, { yaw: -PI / 2, pitch: 0.16, view: 0, zoom: 1, idle: 0, px: 0, py: 60, pz: 0, k: 1, vh: 720, h: 0 });
const V = { x0: 0, y0: 0, x1: 0, y1: 0 };
const cv = $('#game');
/* ---------- heights for moving things ---------- */
const roofAt = (x, y) => {
  const b = solidAt(x, y, 6);
  return b ? (b.gy || 0) + (b.H || 60) : -1e9;
};
function vehAlt(v, dt) {
  const m = VM[v.m],
    g = groundH(v.x, v.y, v.gy);
  if (!Number.isFinite(v.gy)) restVeh(v);
  if (m.fly) {
    const up = v.z / 92,
      c = Math.cos(v.a),
      s = Math.sin(v.a);
    let t = g;
    for (const k of [0, 90, 200, 320])
      t = Math.max(
        t,
        roofAt(v.x + c * k * Math.sign(v.f || 1), v.y + s * k * Math.sign(v.f || 1)),
        fs(F.h, clamp(v.x + c * k, 1, W - 1), clamp(v.y + s * k, 1, H - 1)),
      );
    const base = v.m === 'biplane' ? 150 : v.m === 'heli' ? 125 : 80;
    const alt = lerp(
      Math.max(g, roofAt(v.x, v.y)),
      t + base + (v === P.veh && (KEY.Space || TOUCH.sprint) ? 170 : 0),
      clamp(up, 0, 1),
    );
    v.gy = lerp(v.gy, alt, 1 - Math.exp(-dt * (alt > v.gy ? 1.9 : 1.1)));
    return;
  }
  if ((m.boat && rawWater(v.x, v.y) && !roadAt(v.x, v.y, 0, v.gy)) || (m.boat && !m.amph)) {
    v.gy = lerp(v.gy, -4.4 + Math.sin(G.t * 1.7 + v.x * 0.01) * 0.9, 1 - Math.exp(-dt * 8));
    return;
  }
  if (m.rail) {
    v.gy = fs(F.h, v.x, v.y) + 3.2;
    return;
  }
  let tg = g;
  if (v.sink > 0) tg = Math.min(g, -4 - v.sink * 14);
  if (v.gy > tg + 1.2) {
    v.vh -= (SET.lowgrav ? 70 : 260) * dt;
    v.gy += v.vh * dt;
    v.air = (v.air || 0) + dt;
    if (v.gy <= tg) {
      v.gy = tg;
      if (v === P.veh && v.air > 0.55) {
        SFX.thud();
        shake(5);
        txtPop(v.x, v.y, v.air > 1.1 ? 'INSANE JUMP!' : 'Big air!', '#ffb800');
      }
      v.vh = 0;
      v.air = 0;
    }
  } else {
    const nv = dt > 0 ? (tg - v.gy) / dt : 0;
    v.vh = clamp(lerp(v.vh, nv, 0.5), -60, 230);
    v.gy = tg;
    v.air = 0;
  }
}
/* ---------- aiming ---------- */
const AIM = { x: 0, y: 0, h: 0, d: 300, o: null }; // o = the person or vehicle under the crosshair
function aimUpd() {
  if (TOUCH.on && !MOUSE.used) return;
  const cp = Math.cos(CAM.pitch),
    f = [Math.cos(CAM.yaw) * cp, -Math.sin(CAM.pitch), Math.sin(CAM.yaw) * cp],
    s0 = Math.max(0, (P.x - CAM.px) * f[0] + (P.y - CAM.pz) * f[2]) + 6, // start level with the player, not at the camera
    o = [CAM.px + f[0] * s0, CAM.py + f[1] * s0, CAM.pz + f[2] * s0];
  let far = 760;
  let on = null;
  const near = (d, q) => {
    if (d < far) {
      far = d;
      on = q;
    }
  };
  for (const p of PED) if (!p.dead && !p.hid) near(rayPed(o, f, p), p);
  for (const v of VEH)
    if (v !== P.veh && Math.abs(v.x - P.x) < 900 && Math.abs(v.y - P.y) < 900) near(rayVeh(o, f, v), v);
  let t = 0;
  while (t < far) {
    t = Math.min(far, t + 8);
    const x = o[0] + f[0] * t,
      h = o[1] + f[1] * t,
      y = o[2] + f[2] * t,
      b = solidAt(x, y);
    if (h < groundH(clamp(x, 1, W - 1), clamp(y, 1, H - 1)) || (b && h < (b.gy || 0) + (b.H || 60))) break;
  }
  AIM.o = t >= far ? on : null;
  AIM.x = o[0] + f[0] * t;
  AIM.h = o[1] + f[1] * t;
  AIM.y = o[2] + f[2] * t;
  AIM.d = dist(AIM.x, AIM.y, P.x, P.y);
  P.aim = AIM.d > 12 ? Math.atan2(AIM.y - P.y, AIM.x - P.x) : CAM.yaw;
}
function mouseWorld() {
  if (TOUCH.on && !MOUSE.used) return { x: P.x + Math.cos(P.fa || P.a) * 260, y: P.y + Math.sin(P.fa || P.a) * 260 };
  const d = Math.min(AIM.d, 430),
    a = P.aim;
  return { x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d };
}
/* ---------- camera ---------- */
function lookBy(dx, dy) {
  CAM.yaw += dx;
  CAM.pitch = clamp(CAM.pitch + dy, -0.75, 1.25);
  CAM.idle = 0;
}
addEventListener('mousemove', (e) => {
  if (G.state !== 'play' || G.paused || G.modal || MINI.on || DLG.cut) return;
  if (e.target.id !== 'game' && !document.pointerLockElement) return;
  const k = ((0.0026 * (SET.sens || 50)) / 50) * (CAM.scope ? CAM.fov / 80 : CAM.ads ? 0.6 : 1);
  lookBy((e.movementX || 0) * k, (e.movementY || 0) * k * (SET.invert ? -1 : 1));
});
addEventListener(
  'wheel',
  (e) => {
    if (G.state === 'play' && !G.paused && !DLG.cut && !MINI.on && !G.modal) cycleWeapon(e.deltaY > 0 ? 1 : -1);
  },
  { passive: true },
);
/* ---------- mouse capture ----------
   After Escape, Chromium refuses to capture the mouse again for about a second, and a key press like Escape does
   not count as permission. So grabMouse keeps asking until it works; in the desktop app the request goes through
   main.js, which may ask at any time. */
const canLock = () => !TOUCH.on && G.state === 'play' && !G.paused && !G.modal && !MINI.on && !DLG.cut && !UI.failOpen;
function lockMouse() {
  if (!canLock() || document.pointerLockElement) return;
  try {
    const p = cv.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
let grabT = 0;
function grabMouse() {
  clearInterval(grabT);
  let left = 40; // tries, not seconds, so a slow moment while a level loads does not use them up
  const go = () => {
    if (document.pointerLockElement || !canLock() || left-- < 0) return clearInterval(grabT);
    DESK && DESK.lockMouse ? DESK.lockMouse() : lockMouse();
  };
  grabT = setInterval(go, 150);
  setTimeout(go, 30);
}
function freeMouse() {
  clearInterval(grabT);
  try {
    if (document.pointerLockElement) {
      CAM.freed = performance.now();
      document.exitPointerLock();
    }
  } catch (e) {}
}
addEventListener('keydown', lockMouse);
cv.addEventListener('mousedown', lockMouse);
document.addEventListener('pointerlockchange', () => {
  const had = CAM.held;
  CAM.held = !!document.pointerLockElement;
  if (CAM.held) {
    // a request that was still on its way when a menu or scene opened: let go again
    if (!canLock()) freeMouse();
    return;
  }
  // The news that the mouse is free can arrive seconds late on a slow computer, when the menu is already closed again
  const ours = CAM.freed && performance.now() - CAM.freed < 5000;
  CAM.freed = 0;
  if (!had || !canLock() || P.dead) return; // Chromium sometimes reports the same release twice
  if (ours) grabMouse();
  else UI.pause(); // the player pressed Escape
});
function camBlock(ax, ah, ay, bx, bh, by) {
  let k = 1;
  const L = Math.hypot(bx - ax, bh - ah, by - ay),
    n = Math.max(4, Math.ceil(L / 6));
  for (let i = 1; i <= n; i++) {
    const u = i / n,
      x = lerp(ax, bx, u),
      h = lerp(ah, bh, u),
      y = lerp(ay, by, u);
    const b = solidAt(x, y, 4);
    if (b && h < (b.gy || 0) + (b.H || 60) + 5) {
      k = Math.max(0.12, (i - 1.3) / n);
      break;
    }
  }
  return k;
}
const CST = { t: 0, x: 0, y: 0, h: 0 };
function camUpd(dt) {
  const st = G.state;
  if (st === 'title') {
    const t = G.rt * 0.03;
    const x = 8900 - ((G.rt * 26) % 4600);
    CAM.px = x;
    CAM.pz = 10905 + Math.sin(t * 2) * 40;
    CAM.py = 52 + Math.sin(t * 3) * 10;
    CAM.yaw = PI + 0.16 + Math.sin(t * 1.4) * 0.16;
    CAM.pitch = 0.035;
    CAM.x = x - 300;
    CAM.y = 10780;
    CAM.fov = 54;
    return;
  }
  if (G.sw) {
    // flying from one character to another
    CAM.x = CAM.px = G.sw.cx;
    CAM.y = CAM.pz = G.sw.cy;
    CAM.py = G.sw.h;
    CAM.pitch = 1.5;
    CAM.fov = 55;
    return;
  }
  const v = P.veh,
    m = v && VM[v.m];
  // C looks behind for as long as it is held
  const bh = !!KEY.KeyC && !DLG.cut;
  if (bh !== !!CAM.bh) CAM.yaw += bh ? PI : -PI;
  CAM.bh = bh;
  CAM.idle += dt;
  CAM.x = P.x;
  CAM.y = P.y;
  const gy = (v ? v.gy : P.gy) || 0;
  if (!Number.isFinite(CAM.h)) CAM.h = gy;
  CAM.h = lerp(CAM.h, gy, 1 - Math.exp(-dt * (v ? 14 : 16)));
  if (Math.abs(CAM.h - gy) > 80) CAM.h = gy;
  let fov = 62,
    shx = rnd(-1, 1) * G.shake * 0.11,
    shy = rnd(-1, 1) * G.shake * 0.11;
  if (REDUCE) shx = shy = 0;
  if (DLG.cut) {
    cutCam(dt);
    return;
  }
  const sp = Math.hypot(P.vx, P.vy);
  CAM.ads = !v && (MOUSE.rdown || (P.fired > 0 && !WPN[P.wp].mel));
  const zoom = MOUSE.rdown && !v && !(P.rl > 0) && !P.dead && WPN[P.wp].zoom; // looking through a scope
  CAM.scope = !!zoom && CAM.adk > 0.8;
  if (v && (CAM.idle > 1.1 || (TOUCH.on && CAM.idle > 0.6)) && sp > 40) {
    const rev = ((v.f || 0) < -30 ? PI : 0) + (bh ? PI : 0);
    CAM.yaw += angDiff(CAM.yaw, v.a + rev) * (1 - Math.exp(-dt * 3.2));
    CAM.pitch = lerp(CAM.pitch, m.fly ? 0.3 : 0.17, 1 - Math.exp(-dt * 2));
  }
  if (TOUCH.on && !v && CAM.idle > 1.2 && P.moving) CAM.yaw += angDiff(CAM.yaw, P.a) * (1 - Math.exp(-dt * 1.1));
  let view = CAM.view;
  if (view === 2) {
    const c = Math.cos(CAM.yaw),
      s = Math.sin(CAM.yaw);
    if (v) {
      const L = m.l * 0.5,
        a = v.a;
      const on = m.bike || m.open || m.fly ? -2 : L * 0.22;
      CAM.px = v.x + Math.cos(a) * on;
      CAM.pz = v.y + Math.sin(a) * on;
      CAM.py =
        CAM.h +
        (m.bike
          ? 25
          : m.fly
            ? 30
            : m.k === 'tacotruck' || m.k === 'bus' || m.k === 'tank' || m.k === 'float'
              ? 46
              : m.k === 'bestia' || m.k === 'federal'
                ? 32
                : 21.5);
      if (CAM.idle > 0.8) {
        CAM.yaw += angDiff(CAM.yaw, a + (bh ? PI : 0)) * (1 - Math.exp(-dt * 9));
        CAM.pitch = lerp(CAM.pitch, 0.06, 1 - Math.exp(-dt * 4));
      }
    } else {
      CAM.px = P.x + c * 2.5;
      CAM.pz = P.y + s * 2.5;
      P.cr = lerp(P.cr || 0, P.crouch ? 1 : 0, 1 - Math.exp(-dt * 9));
      CAM.py = CAM.h + 24 - P.cr * 7 + (P.jz || 0) + (P.moving ? Math.sin(P.wk * PI) * 0.35 : 0);
    }
    fov = CAM.scope ? zoom : 72;
    CAM.adk = lerp(CAM.adk || 0, CAM.ads ? 1 : 0, 1 - Math.exp(-dt * 12));
  } else if (view === 3 && v) {
    CST.t -= dt;
    const d = dist(CST.x, CST.y, P.x, P.y);
    if (CST.t <= 0 || d > 620) {
      CST.t = rnd(4, 7);
      const a = Math.atan2(P.vy, P.vx) + rnd(-0.5, 0.5) * 1.3;
      let x = P.x + Math.cos(a) * rnd(220, 380),
        y = P.y + Math.sin(a) * rnd(220, 380);
      if (solidAt(x, y, 20)) {
        const e = nearestNode(x, y);
        x = e.x + 30;
        y = e.y + 30;
      }
      CST.x = x;
      CST.y = y;
      CST.h = Math.max(groundH(clamp(x, 1, W - 1), clamp(y, 1, H - 1)), gy - 30) + rnd(14, 110);
    }
    CAM.px = CST.x;
    CAM.pz = CST.y;
    CAM.py = CST.h;
    CAM.yaw = Math.atan2(P.y - CST.y, P.x - CST.x);
    const dd = dist(CST.x, CST.y, P.x, P.y);
    CAM.pitch = Math.atan2(CST.h - gy - 14, dd);
    fov = clamp((3200 / Math.max(60, dd)) * 2.2, 16, 60);
    CAM.fov = lerp(CAM.fov || 60, fov, 0.2);
    return;
  } else {
    const cp = Math.cos(CAM.pitch),
      c = Math.cos(CAM.yaw),
      s = Math.sin(CAM.yaw);
    let D2,
      ph,
      sh = 0;
    if (v) {
      D2 = (view === 1 ? m.l * 1.7 + 105 : m.l * 1.15 + 58) * CAM.zoom + clamp(sp / 900, 0, 1) * 22;
      ph = m.top * 0.62 + 14;
      if (m.fly) D2 += 30;
      fov = 60 + clamp(sp / 800, 0, 1) * 14 + (v.nitro > 0 ? 9 : 0);
    } else {
      const ads = CAM.ads ? 1 : 0;
      CAM.adk = lerp(CAM.adk || 0, ads, 1 - Math.exp(-dt * 12));
      D2 = lerp((view === 1 ? 92 : 54) * CAM.zoom, zoom ? 1 : 30, CAM.adk);
      P.cr = lerp(P.cr || 0, P.crouch ? 1 : 0, 1 - Math.exp(-dt * 9));
      ph = 23 + (P.jz || 0) * 0.8 - P.cr * 7;
      sh = lerp(6, zoom ? 1 : 10, CAM.adk);
      fov = CAM.scope ? zoom : lerp(62, 48, CAM.adk);
    }
    const px = P.x - s * sh,
      pz = P.y + c * sh,
      py = CAM.h + ph;
    const tx = px - c * cp * D2,
      ty = py + Math.sin(CAM.pitch) * D2,
      tz = pz - s * cp * D2;
    let k = v && m.fly ? 1 : camBlock(px, py, pz, tx, ty, tz);
    CAM.bk = k < (CAM.bk || 1) ? k : lerp(CAM.bk || 1, k, 1 - Math.exp(-dt * 5));
    k = CAM.bk;
    CAM.px = lerp(px, tx, k);
    CAM.pz = lerp(pz, tz, k);
    CAM.py = lerp(py, ty, k);
    const g = groundH(clamp(CAM.px, 1, W - 1), clamp(CAM.pz, 1, H - 1));
    CAM.py = Math.max(CAM.py, Math.max(g, -4) + 4);
  }
  CAM.px += shx;
  CAM.py += shy;
  CAM.fov = lerp(CAM.fov || 62, fov, 1 - Math.exp(-dt * 6));
}
function cutCam(dt) {
  const w = G.speaker,
    s = w === P.who ? P : PED.find((p) => p.cast === w || (p.kind === 'ally' && p.look === w)) || P;
  const key = (DLG.s ? DLG.s.t.length : 0) + w;
  if (CAM.ck !== key) {
    CAM.ck = key;
    CAM.cn = (CAM.cn || 0) + 1;
    const o = s === P ? PED.find((p) => p.cast) || P : P;
    const base = s === o ? -PI / 2 + PI : Math.atan2(o.y - s.y, o.x - s.x);
    if (s !== P) s.a = base;
    else if (o !== P && !P.veh) P.a = base;
    let ok = null;
    const big = P.veh && s === P;
    for (const da of CAM.cn % 2 ? [0.55, -0.55, 0.95, -0.95, 0.1, 1.5, -1.5] : [-0.5, 0.5, -0.9, 0.9, 0, -1.5, 1.5]) {
      const D2 = big ? 110 : w === 'narr' ? 120 : CAM.cn % 3 === 0 ? 46 : 33,
        x = s.x + Math.cos(base + da) * D2,
        y = s.y + Math.sin(base + da) * D2;
      if (!solidAt(x, y, 8) && losClear(s.x, s.y, x, y)) {
        ok = [x, y];
        break;
      }
    }
    ok = ok || [s.x + Math.cos(base) * 24, s.y + Math.sin(base) * 24];
    const g = s === P ? (P.veh ? P.veh.gy : P.gy || 0) : s.gy || 0;
    CAM.cs = {
      x: ok[0],
      y: ok[1],
      h: Math.max(g, groundH(ok[0], ok[1]) - 6) + (big ? 44 : w === 'narr' ? 52 : 23.5),
      tx: s.x,
      ty: s.y,
      th: g + (big ? 18 : 21.6),
    };
  }
  const q = CAM.cs,
    drift = (G.rt % 60) * 0.12;
  CAM.px = q.x;
  CAM.pz = q.y;
  CAM.py = q.h;
  CAM.yaw = Math.atan2(q.ty - q.y, q.tx - q.x) + Math.sin(drift * 3) * 0.012;
  CAM.pitch = Math.atan2(q.h - q.th, dist(q.x, q.y, q.tx, q.ty));
  CAM.fov = 40;
}
