'use strict';
/* ---------- police sounds: sirens, radio, tyres ---------- */
/* Real police sirens are electronic: a harsh tone swept between about 600 and 1400 Hz. Three of them run at once,
   one for each of the nearest cars, with left and right, distance and the Doppler shift of a car passing by. */
const Sirens = {
  v: null,
  heli: null, // the recorded police helicopter, once it has loaded
  horn: null,
  hornT: 0,
  load(c, f, done) {
    fetch('models/sounds/' + f + '.ogg')
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((b) => c.decodeAudioData(b))
      .then(done)
      .catch(() => {}); // without the file the built-in sound stays
  },
  init(c) {
    this.load(c, 'police/airhorn', (b) => (this.horn = b));
    this.load(c, 'world/helicopter', (b) => {
      const s = c.createBufferSource(),
        g = c.createGain();
      s.buffer = b;
      s.loop = true;
      // the part where it holds steady
      s.loopStart = b.duration * 0.17;
      s.loopEnd = b.duration * 0.5;
      g.gain.value = 0;
      s.connect(g);
      g.connect(AU.sfx);
      s.start(0, s.loopStart);
      this.heli = { s, g };
    });
    const hard = new Float32Array(257);
    for (let i = 0; i < 257; i++) hard[i] = Math.tanh(((i - 128) / 128) * 3.2);
    this.v = [0, 1, 2].map((i) => {
      const o = c.createOscillator(),
        l = c.createOscillator(),
        lg = c.createGain(),
        sh = c.createWaveShaper(),
        bp = c.createBiquadFilter(),
        lp = c.createBiquadFilter(),
        g = c.createGain(),
        pan = c.createStereoPanner ? c.createStereoPanner() : null;
      o.type = 'sawtooth';
      o.frequency.value = 980;
      l.type = 'triangle';
      l.frequency.value = 0.2;
      lg.gain.value = 380;
      sh.curve = hard;
      bp.type = 'peaking'; // the horn speaker rings around 1.5 kHz
      bp.frequency.value = 1500;
      bp.Q.value = 0.9;
      bp.gain.value = 9;
      lp.type = 'lowpass';
      lp.frequency.value = 3000;
      g.gain.value = 0;
      l.connect(lg);
      lg.connect(o.frequency);
      o.connect(sh);
      sh.connect(bp);
      bp.connect(lp);
      lp.connect(g);
      if (pan) {
        g.connect(pan);
        pan.connect(AU.sfx);
      } else g.connect(AU.sfx);
      o.start();
      l.start(c.currentTime + i * 0.9);
      return { o, l, lg, lp, g, pan, car: null };
    });
  },
  upd(play) {
    if (!this.v) return;
    const t = AU.ctx.currentTime,
      S = (p, x, k = 0.08) => p.setTargetAtTime(x, t, k),
      near = play
        ? VEH.filter((q) => q.siren && !q.quiet && !q.dead && !(q.block && !q.d) && q !== P.veh)
            .map((q) => [dist(q.x, q.y, CAM.x, CAM.y), q])
            .filter((q) => q[0] < 1900)
            .sort((a, b) => a[0] - b[0])
            .slice(0, 3)
        : [];
    if (this.heli) {
      let d = 1700,
        h = null;
      if (play)
        for (const q of VEH)
          if (q.cop && q.m === 'heli' && !q.dead && dist(q.x, q.y, CAM.x, CAM.y) < d) {
            d = dist(q.x, q.y, CAM.x, CAM.y);
            h = q;
          }
      S(this.heli.g.gain, h ? 0.8 * (1 - d / 1700) ** 1.6 : 0, 0.2);
    }
    // a cruiser right behind you leans on the horn
    this.hornT -= G.rdt || 0.016;
    if (this.horn && near[0] && near[0][0] < 240 && P.veh && this.hornT < 0) {
      this.hornT = rnd(5, 11);
      const b = AU.ctx.createBufferSource(),
        g = AU.ctx.createGain();
      b.buffer = this.horn;
      g.gain.value = 0.35;
      b.connect(g);
      g.connect(AU.sfx);
      b.start();
    }
    // a car keeps its own siren for as long as it is among the nearest three
    for (const s of this.v) if (!near.some((q) => q[1] === s.car)) s.car = null;
    for (const [, q] of near)
      if (!this.v.some((s) => s.car === q)) {
        const s = this.v.find((k) => !k.car);
        if (s) s.car = q;
      }
    for (const s of this.v) {
      const q = s.car;
      if (!q) {
        S(s.g.gain, 0, 0.15);
        continue;
      }
      const d = dist(q.x, q.y, CAM.x, CAM.y),
        a = angDiff(CAM.yaw, Math.atan2(q.y - CAM.y, q.x - CAM.x)),
        u = 1 - d / 1900,
        // wail on the way, yelp when close, the fast phaser when it is right on you
        mode = d < 170 ? 2 : d < 560 ? 1 : 0,
        vr = ((q.vx - P.vx) * (CAM.x - q.x) + (q.vy - P.vy) * (CAM.y - q.y)) / Math.max(1, d),
        dop = clamp(1 + vr / (343 * 14.4), 0.85, 1.18);
      S(s.l.frequency, [0.21, 3.1, 11][mode] * (1 + ((q.ph || 0) - 0.5) * 0.12), 0.05);
      S(s.lg.gain, [390, 360, 300][mode] * dop);
      S(s.o.frequency, [990, 1020, 1100][mode] * dop);
      S(s.lp.frequency, 700 + 3600 * u * u); // far sirens sound dull
      S(s.g.gain, 0.085 * u * u);
      if (s.pan) S(s.pan.pan, clamp(Math.sin(a), -1, 1) * 0.8);
    }
  },
};
Object.assign(SFX, {
  /* push-to-talk: click, hiss, chirp */
  radio() {
    noise(0, 0.05, { ft: 'bandpass', f: 2400, v: 0.3, q: 2 });
    noise(0.05, 0.35, { ft: 'bandpass', f: 1700, v: 0.06, q: 1.5 });
    tone(1180, 0.06, 0.05, { type: 'square', v: 0.035, lp: 2600 });
    tone(1560, 0.13, 0.06, { type: 'square', v: 0.035, lp: 2600 });
  },
  /* seen: a low hit with a rising edge */
  spotted() {
    tone(70, 0, 0.7, { to: 38, v: 0.5 });
    tone(196, 0, 0.5, { type: 'sawtooth', to: 233, v: 0.1, lp: 1200 });
    noise(0, 0.3, { f: 500, fTo: 90, v: 0.3 });
  },
  tyre() {
    noise(0, 0.12, { f: 3000, fTo: 200, v: 0.8 });
    tone(140, 0, 0.16, { to: 45, v: 0.5 });
    noise(0.1, 0.9, { ft: 'highpass', f: 2600, fTo: 1400, v: 0.16 });
  },
});
VOX.dispatch = {
  n: 'Police radio',
  c: '#8fb4e8',
  p: 0.95,
  r: 1.18,
  l: 'en',
  f: 170,
  w: 'square',
  nv: 'af_sarah',
  want: /aria|jenny|zira|samantha|female/i,
};
