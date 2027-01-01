'use strict';
/* ---------- a small 3D studio for weapon pictures and the phone body ---------- */
const STU = {
  init() {
    if (this.r) return this.r;
    const r = (this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }));
    r.outputEncoding = THREE.sRGBEncoding;
    r.setPixelRatio(1);
    return r;
  },
  /* soft boxes around the object, so metal and glass have something to reflect */
  env() {
    if (this.e) return this.e;
    const s = new THREE.Scene(),
      box = (c, x, y, z, a, b) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(a, b),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(c, c, c), side: THREE.DoubleSide }),
        );
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        s.add(m);
      };
    s.background = new THREE.Color(0.1, 0.11, 0.13);
    box(5, -6, 4, 3, 4, 7);
    box(3, 7, 2, 2, 2, 8);
    box(1.5, 0, 8, -2, 8, 3);
    const p = new THREE.PMREMGenerator(this.init());
    this.e = p.fromScene(s, 0.02).texture;
    return this.e;
  },
};
/* side view of a weapon as a white shape, cached. Returns false while its model is still loading. */
const WPIC = {};
function weaponPicMake(w) {
  if (WPN[w] && w === 'fists') return 'fist';
  let o = null;
  if (typeof weaponIconObj === 'function') {
    o = weaponIconObj(w);
    if (!o) return null;
  } else {
    o = new THREE.Group();
    const m = new THREE.Mesh(weaponGeo(w));
    m.rotation.x = -PI / 2; // the hand holds it along -Y
    o.add(m);
  }
  const r = STU.init(),
    s = new THREE.Scene(),
    W2 = 440,
    H2 = 168;
  s.overrideMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide });
  s.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, 0.95));
  const l = new THREE.DirectionalLight(0xffffff, 0.7);
  l.position.set(-3, 4, 1);
  s.add(l);
  s.add(o);
  s.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o),
    c = b.getCenter(new THREE.Vector3()),
    z = b.getSize(new THREE.Vector3()),
    k = Math.max(z.z / W2, z.y / H2) * 0.54,
    cam = new THREE.OrthographicCamera(-W2 * k, W2 * k, H2 * k, -H2 * k, 0.0001, 1e4);
  cam.position.set(c.x - z.x - 1, c.y, c.z);
  cam.lookAt(c);
  r.setSize(W2, H2, false);
  r.toneMapping = THREE.NoToneMapping;
  r.setClearColor(0, 0);
  r.render(s, cam);
  const q = mk(W2, H2);
  q.getContext('2d').drawImage(r.domElement, 0, 0);
  s.remove(o);
  return q;
}
function weaponPic(c, w) {
  const g = c.getContext('2d');
  let p = WPIC[w];
  if (!p) {
    try {
      p = weaponPicMake(w);
    } catch (e) {
      console.error(e);
      p = WPN[w] && WPN[w].mel ? 'knife' : 'pistol';
    }
    if (!p) {
      c.width = c.width; // still loading: show nothing rather than the last weapon
      return false;
    }
    WPIC[w] = p;
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  g.shadowColor = 'rgba(0,0,0,.7)';
  g.shadowBlur = 5;
  if (typeof p === 'string') drawIco(g, p, c.width / 2, c.height / 2, c.height * 0.82, '#fff');
  else {
    const k = Math.min(c.width / p.width, c.height / p.height);
    g.drawImage(p, (c.width - p.width * k) / 2, (c.height - p.height * k) / 2, p.width * k, p.height * k);
  }
  g.shadowBlur = 0;
  return true;
}
/* ---------- weapon wheel (hold Tab) and character wheel (hold Left Alt) ---------- */
const SLOTS = ['pistol', 'smg', 'rifle', 'sniper', 'melee', 'throw', 'heavy', 'shotgun'];
const slotOf = (w) => {
  const a = WPN[w];
  return a.cat || (a.mel ? 'melee' : w === 'rocket' ? 'heavy' : a.thr ? 'throw' : SLOTS.includes(w) ? w : 'pistol');
};
const jobsOf = (w) => {
  if (typeof jobsFor === 'function') return jobsFor(w);
  return blips()
    .filter((b) => b.m && b.m.who === w)
    .map((b) => b.m);
};
const canPlay = () =>
  G.state === 'play' && !G.paused && !G.modal && !DLG.cut && !MINI.on && !G.travel && !P.dead && !UI.failOpen;
const arc = (r, R, a, b) => {
  const p = (q, t) => `${(Math.cos(t) * q).toFixed(2)} ${(Math.sin(t) * q).toFixed(2)}`,
    f = b - a > PI ? 1 : 0;
  return `M${p(R, a)}A${R} ${R} 0 ${f} 1 ${p(R, b)}L${p(r, b)}A${r} ${r} 0 ${f} 0 ${p(r, a)}Z`;
};
const WHEEL = {
  on: null,
  prev: 'fists', // the weapon you held before, for a quick tap
  open(kind) {
    if (this.on || !canPlay()) return;
    this.on = kind;
    this.mx = this.my = 0;
    this.t0 = performance.now();
    this.moved = false;
    MOUSE.down = MOUSE.rdown = false;
    const e = $('#wheel');
    e.className = 'full ' + kind;
    if (kind === 'wpn') this.buildWpn(e);
    else this.buildChar(e);
    SFX.tick();
  },
  buildWpn(e) {
    const own = curList();
    this.slots = SLOTS.map((s) => own.filter((w) => slotOf(w) === s));
    this.cur = SLOTS.indexOf(slotOf(P.wp));
    this.idx = this.slots.map((l) => Math.max(0, l.indexOf(P.wp)));
    const n = SLOTS.length,
      st = TAU / n;
    e.innerHTML = `<div class="wbox"><svg viewBox="-200 -200 400 400"><circle r="101"/>${SLOTS.map((_, i) => `<path data-i="${i}" d="${arc(104, 196, i * st - PI / 2 - st / 2 + 0.012, i * st - PI / 2 + st / 2 - 0.012)}"/>`).join('')}</svg>${SLOTS.map(
      (_, i) => {
        const a = i * st - PI / 2;
        return `<div class="ws" style="left:${50 + Math.cos(a) * 37.5}%;top:${50 + Math.sin(a) * 37.5}%"><canvas width="220" height="84"></canvas><small></small></div>`;
      },
    ).join('')}<div class="wmid"><b></b><span></span><em></em></div></div>`;
    this.draw();
  },
  buildChar(e) {
    this.cur = WHO.indexOf(P.who);
    const st = TAU / 3;
    e.innerHTML = `<div class="wbox"><svg viewBox="-200 -200 400 400"><circle r="58"/>${WHO.map((w, i) => `<path data-i="${i}" style="--c:${CH[w].c}" d="${arc(62, 196, i * st - PI / 2 - st / 2 + 0.02, i * st - PI / 2 + st / 2 - 0.02)}"/>`).join('')}</svg>${WHO.map(
      (w, i) => {
        const a = i * st - PI / 2,
          n = jobsOf(w).length;
        return `<div class="cs" style="left:${50 + Math.cos(a) * 32}%;top:${50 + Math.sin(a) * 32}%;--c:${CH[w].c}"><canvas width="190" height="190"></canvas>${n ? `<i title="Jobs ready">${n}</i>` : ''}</div>`;
      },
    ).join('')}<div class="wmid"><b></b><span></span></div></div>`;
    $$('.cs canvas', e).forEach((c, i) => portrait(c, WHO[i], 1, 0, shade(CH[WHO[i]].c, -0.35)));
    this.draw();
  },
  no(w) {
    if (w === P.who) return '';
    if (typeof canSwitch === 'function') return canSwitch(w) || '';
    return M.a && M.a.solo ? 'Busy on this job' : '';
  },
  draw() {
    const e = $('#wheel');
    $$('path', e).forEach((p, i) => p.classList.toggle('on', i === this.cur));
    if (this.on === 'wpn') {
      $$('.ws', e).forEach((d, i) => {
        const l = this.slots[i],
          w = l[this.idx[i]];
        d.classList.toggle('none', !w);
        if (!w) return;
        if (d.dataset.w !== w && weaponPic($('canvas', d), w)) d.dataset.w = w;
        $('small', d).textContent = WPN[w].mel ? '' : SET.ammo ? '∞' : SAVE.ammo[w];
      });
      const l = this.slots[this.cur],
        w = l[this.idx[this.cur]];
      $('.wmid b', e).textContent = w ? WPN[w].n : 'Empty';
      $('.wmid span', e).textContent = w && !WPN[w].mel ? (SET.ammo ? 'Endless ammo' : `${SAVE.ammo[w]} rounds`) : '';
      $('.wmid em', e).textContent = l.length > 1 ? `${this.idx[this.cur] + 1} of ${l.length}. Scroll to change` : '';
    } else {
      const w = WHO[this.cur],
        n = jobsOf(w).length,
        no = this.no(w);
      $$('.cs', e).forEach((d, i) => d.classList.toggle('no', !!this.no(WHO[i])));
      $('.wmid b', e).textContent = CH[w].s;
      $('.wmid span', e).textContent =
        no || (w === P.who ? 'You are here' : n ? `${n} job${n > 1 ? 's' : ''} ready` : 'No jobs right now');
    }
  },
  aim(dx, dy) {
    this.mx += dx;
    this.my += dy;
    const l = Math.hypot(this.mx, this.my),
      n = this.on === 'wpn' ? SLOTS.length : 3;
    if (l > 90) {
      this.mx *= 90 / l;
      this.my *= 90 / l;
    }
    if (l < 26) return;
    const i = ((Math.round((Math.atan2(this.my, this.mx) + PI / 2) / (TAU / n)) % n) + n) % n;
    if (i !== this.cur) {
      this.cur = i;
      this.moved = true;
      SFX.tick();
      this.draw();
    }
  },
  turn(d) {
    this.moved = true;
    if (this.on === 'wpn') {
      const l = this.slots[this.cur];
      if (l.length < 2) return;
      this.idx[this.cur] = (this.idx[this.cur] + d + l.length) % l.length;
    } else this.cur = (this.cur + d + 3) % 3;
    SFX.tick();
    this.draw();
  },
  close(ok) {
    const k = this.on;
    if (!k) return;
    this.on = null;
    $('#wheel').className = 'full hide';
    MOUSE.down = false;
    if (!ok || !canPlay()) return;
    if (k === 'wpn') {
      let w = this.slots[this.cur][this.idx[this.cur]];
      if (!this.moved && performance.now() - this.t0 < 220) w = curList().includes(this.prev) ? this.prev : w;
      holdWeapon(w);
    } else {
      const w = WHO[this.cur],
        no = this.no(w);
      if (w === P.who) return;
      if (no) {
        toast(no);
        SFX.bad();
      } else switchChar(w);
    }
  },
};
function holdWeapon(w) {
  if (!w || w === P.wp) return;
  WHEEL.prev = P.wp;
  P.wp = w;
  SFX.tick();
  hudDirty = true;
  if (typeof onWeaponChange === 'function') onWeaponChange(w);
}
/* ---------- keys and mouse that belong to the interface; main.js asks here first ---------- */
const UIK = {
  key(e) {
    const c = e.code,
      ate = () => {
        // the arrows also move the player in some places; keep them for the menu that used them
        KEY[c] = false;
        HIT[c] = false;
        e.preventDefault();
        return true;
      };
    if (WHEEL.on) {
      if (c === 'Escape') WHEEL.close(false);
      else if (c === 'ArrowLeft' || c === 'ArrowUp') WHEEL.turn(-1);
      else if (c === 'ArrowRight' || c === 'ArrowDown') WHEEL.turn(1);
      else if (!/^(Alt|Tab|Digit)/.test(c)) return false;
      return ate();
    }
    if (c === 'AltLeft') {
      PHONE.close();
      WHEEL.open('chr');
      return ate();
    }
    if (c === 'Tab') {
      PHONE.close();
      WHEEL.open('wpn');
      return ate();
    }
    if (PHONE.on) return PHONE.key(c) ? ate() : false;
    if (c === 'ArrowUp') {
      PHONE.open();
      return ate();
    }
    if (c === 'KeyZ' || c === 'ArrowDown') {
      RAD.big = RAD.big > 0 ? 0 : 7;
      HUDC.pt = 7;
      OBJ.t = Math.max(OBJ.t, 7);
      return ate();
    }
    return false;
  },
};
addEventListener('keyup', (e) => {
  if (e.code === 'AltLeft') e.preventDefault(); // Windows would move the focus to the title bar
  if ((e.code === 'AltLeft' && WHEEL.on === 'chr') || (e.code === 'Tab' && WHEEL.on === 'wpn')) WHEEL.close(true);
});
addEventListener('blur', () => WHEEL.close(false));
// capture phase: while a wheel or the phone is up, the mouse works it instead of the camera and the gun
addEventListener(
  'mousemove',
  (e) => {
    if (!WHEEL.on) return;
    e.stopImmediatePropagation();
    if (document.pointerLockElement) WHEEL.aim(e.movementX || 0, e.movementY || 0);
    else {
      const r = $('#wheel .wbox').getBoundingClientRect();
      WHEEL.mx = WHEEL.my = 0;
      WHEEL.aim((e.clientX - r.left - r.width / 2) * 0.6, (e.clientY - r.top - r.height / 2) * 0.6);
    }
  },
  true,
);
addEventListener(
  'mousedown',
  (e) => {
    if (WHEEL.on) return e.stopImmediatePropagation();
    if (PHONE.on && canPlay() && document.pointerLockElement) {
      e.stopImmediatePropagation();
      if (e.button === 0) PHONE.pick();
      if (e.button === 2) PHONE.back();
    }
  },
  true,
);
addEventListener(
  'wheel',
  (e) => {
    const d = e.deltaY > 0 ? 1 : -1;
    if (WHEEL.on) WHEEL.turn(d);
    else if (PHONE.on && canPlay()) PHONE.move(d);
    else return;
    e.stopImmediatePropagation();
  },
  { capture: true, passive: true },
);
