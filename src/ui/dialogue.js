'use strict';
/* ---------- dialogue ---------- */
const DLG = {
  cut: false,
  lock: false,
  q: [],
  cur: null,
  lines: [],
  clear() {
    this.q.length = 0;
    this.cur = null;
    this.cut = this.lock = false;
    $('#subs').textContent = '';
    $('#dlg').classList.add('hide');
    Voice.stop();
  },
  say(l) {
    for (const s of l) this.q.push(s);
    if (!this.cur && !this.cut) this.next();
  },
  next() {
    const s = this.q.shift();
    if (!s) {
      this.cur = null;
      $('#subs').textContent = '';
      return;
    }
    const i = s.indexOf('|'),
      w = s.slice(0, i),
      t = s.slice(i + 1),
      v = VOX[w] || VOX.extra;
    this.cur = { w, t, l: Math.max(2, t.length * 0.062 + 0.9) };
    if (SET.subtitles) $('#subs').innerHTML = `<span style="color:${v.c}">${esc(v.n)}:</span> ${esc(t)}`;
    $('#subs').className = SET.subSize;
    logLine(v.n, t, v.c);
    Voice.say(w, t);
  },
  scene(l, done) {
    freeMouse();
    this.q.length = 0;
    this.cur = null;
    $('#subs').textContent = '';
    this.lines = l.slice();
    this.done = done;
    this.cut = true;
    this.lock = true;
    MOUSE.down = false;
    P.inv = Math.max(P.inv, 1);
    $('#dlg').classList.remove('hide');
    $('#hud').classList.add('hide');
    this.adv();
  },
  adv() {
    while (this.lines.length && this.lines[0][0] === '!') this.fx(this.lines.shift().slice(1));
    const s = this.lines.shift();
    if (!s) {
      this.end();
      return;
    }
    const i = s.indexOf('|'),
      w = s.slice(0, i),
      t = s.slice(i + 1),
      v = VOX[w] || VOX.extra;
    this.s = { w, t, n: 0, v };
    G.speaker = w;
    $('#dname').textContent = v.n;
    $('#dname').style.display = v.n ? '' : 'none';
    $('#dname').style.setProperty('--dc', v.c);
    $('#dport').style.display = w === 'narr' ? 'none' : '';
    $('#dtext').textContent = '';
    logLine(v.n || 'Narrator', t, v.c);
    Voice.say(w, t);
    if (w === 'chente' || w === 'morales') SFX.pluck();
  },
  tap() {
    if (!this.cut || !this.s) return;
    if (this.s.n < this.s.t.length) {
      this.s.n = this.s.t.length;
      $('#dtext').textContent = this.s.t;
    } else this.adv();
  },
  skip() {
    while (this.lines.length) {
      const s = this.lines.shift();
      if (s[0] === '!') this.fx(s.slice(1));
    }
    this.end();
  },
  end() {
    this.cut = this.lock = false;
    setTimeout(lockMouse, 60);
    this.s = null;
    G.speaker = null;
    Voice.stop();
    $('#dlg').classList.add('hide');
    if (G.state === 'play') $('#hud').classList.remove('hide');
    for (const p of PED)
      if (p.cast) {
        p.still = 0;
        p.gone = 1;
      }
    P.inv = Math.max(P.inv, 1.5);
    const d = this.done;
    this.done = null;
    d && d();
  },
  fx(k) {
    const x = P.x,
      y = P.y;
    if (k === 'flare') {
      SFX.rocket();
      burst(x + 60, y - 40, 40, { s: 300, up: 300, r: 6, c: ['#ff7a1a', '#ffb800', '#ff2a55'], l: 1.4, glow: 1 });
      G.flash = 0.6;
      G.flashCol = '#ff7a1a';
      shake(8);
    }
    if (k === 'van') {
      const [a, b] = freeSpot(x + 190, y + 30, 40);
      const v = mkVeh('tacotruck', a, b, 0.2, { col: '#6b21a8', own: 1 });
      v.dead = true;
      v.dt = -20;
      FIRES.push({ x: a, y: b, t: 30, own: 'x', r: 50 });
      SFX.boom();
      shake(12);
    }
    if (k === 'fire') {
      for (let i = 0; i < 5; i++) {
        const a = rnd(TAU);
        FIRES.push({ x: x + Math.cos(a) * 260, y: y + Math.sin(a) * 190, t: 14, own: 'x', r: 40 });
      }
      SFX.fire();
    }
    if (k === 'plane') {
      if (P.veh) {
        P.veh.gone = 1;
        P.veh.dead = 1;
        P.veh = null;
      }
      P.x = PLACES.villa.x;
      P.y = PLACES.villa.y;
      CAM.x = P.x;
      CAM.y = P.y;
      const v = mkVeh('biplane', POOL.x, POOL.y, 0.6, { own: 1 });
      v.dead = true;
      v.dt = -30;
      burst(POOL.x, POOL.y, 70, { s: 380, up: 420, r: 7, c: ['#6fe3ea', '#fff', '#2fc4d6'], l: 1.8, g: 360 });
      SFX.splash();
      SFX.crash();
      shake(22);
      G.flash = 0.7;
      G.flashCol = '#6fe3ea';
      for (const w of ['brad', 'kyle'])
        mkPed(w, P.x + (w === 'brad' ? -70 : 66), P.y - 14, {
          keep: 1,
          cast: w,
          still: 1,
          keepSafe: 1,
          inv: 1,
          a: -PI / 2,
        });
    }
    if (k === 'confetti' || k === 'pinata') {
      burst(x, y - 30, 110, { s: 460, up: 460, r: 5, c: CONF, l: 2.6, g: 200 });
      SFX.boom();
      G.flash = 0.6;
      G.flashCol = '#ff2a85';
      shake(14);
      if (k === 'pinata') part(x, y, { txt: '🪅', l: 2.4, vz: 420, z: 30, g: 60, vx: 120 });
    }
  },
  upd(dt) {
    if (this.cut && this.s) {
      const s = this.s;
      if (s.n < s.t.length) {
        s.n = Math.min(s.t.length, s.n + dt * 46);
        $('#dtext').textContent = s.t.slice(0, Math.ceil(s.n));
      }
      if (s.w !== 'narr')
        portrait(
          $('#dport'),
          LOOKS[s.w] ? s.w : LOOKOF[s.w] || 'civ5',
          G.rt,
          s.n < s.t.length || this.voiceOn(),
          shade(s.v.c, 0.35),
        );
      for (const p of PED) if (p.cast) p.shown = 1;
    } else if (this.cur) {
      this.cur.l -= dt;
      if (this.cur.l <= 0) this.next();
    }
  },
  voiceOn() {
    try {
      return speechSynthesis.speaking;
    } catch (e) {
      return false;
    }
  },
};
function bark(w, t) {
  if (!DLG.cur && !DLG.cut) DLG.say([w + '|' + t]);
}
