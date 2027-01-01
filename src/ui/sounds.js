'use strict';
/* ---------- recorded interface sounds (models/sounds/ui) ----------
   play() gives a function that stops the sound, or null when the file is not ready, so callers can fall back. */
const UISND = {
  buf: {},
  load(n) {
    if (this.buf[n] !== undefined || !AU.ok) return;
    this.buf[n] = null;
    const l = new THREE.FileLoader();
    l.setResponseType('arraybuffer');
    l.load(
      `models/sounds/ui/${n}.ogg`,
      (d) => AU.ctx.decodeAudioData(d.slice(0)).then((b) => (this.buf[n] = b), () => {}),
      undefined,
      () => {},
    );
  },
  play(n, v = 0.6, loop = false) {
    this.load(n);
    const b = this.buf[n];
    if (!AU.ok || !b) return null;
    const s = AU.ctx.createBufferSource(),
      g = AU.ctx.createGain();
    s.buffer = b;
    s.loop = loop;
    g.gain.value = v;
    s.connect(g);
    g.connect(AU.sfx);
    s.start();
    return () => {
      try {
        s.stop();
      } catch (e) {}
    };
  },
  /* which recording replaces which made-up sound, and how loud */
  swap: {
    hover: ['menu_move', 0.4],
    tick: ['menu_move', 0.4],
    select: ['menu_select', 0.55],
    back: ['menu_back', 0.55],
    bad: ['error', 0.5],
    coin: ['cash', 0.6],
    chord: ['mission_start', 0.6],
    pass: ['mission_passed', 0.8],
    fail: ['mission_failed', 0.8],
    heat: ['wanted_star', 0.6],
  },
  init() {
    for (const [k, [n, v]] of Object.entries(this.swap)) {
      const old = SFX[k];
      SFX[k] = (...a) => this.play(n, v) || old.apply(SFX, a);
    }
  },
  ready() {
    for (const [n] of Object.values(this.swap)) this.load(n);
    for (const n of ['ringback_loop', 'hang_up', 'message_received', 'key_press', 'phone_open', 'phone_close', 'pickup'])
      this.load(n);
  },
};
UISND.init();
// sound may only start after the first click or key, so fetch the files then
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => UISND.ready(), { passive: true, once: true });
