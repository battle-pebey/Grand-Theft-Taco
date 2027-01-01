'use strict';
/* ---------- mini-games ---------- */
const MINI = {
  on: false,
  open(k, title, cb, o = {}) {
    freeMouse();
    this.on = true;
    this.k = k;
    this.cb = cb;
    this.t = 0;
    this.o = o;
    this.s = MG[k].init(o);
    $('#mini').classList.remove('hide');
    $('#mini h2').textContent = title;
    $('#mhelp').textContent = MG[k].help;
    MOUSE.down = false;
    for (const q in KEY) KEY[q] = false;
    HITS.length = 0;
  },
  close() {
    this.on = false;
    setTimeout(lockMouse, 60);
    $('#mini').classList.add('hide');
  },
  finish(ok) {
    if (!this.on) return;
    this.close();
    ok ? SFX.good() : SFX.bad();
    const c = this.cb;
    this.cb = null;
    c && c(ok);
  },
  upd(dt) {
    if (!this.on) return;
    this.t += dt;
    const g = $('#mc').getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    const r = MG[this.k].upd(this.s, dt, g, this.t);
    if (r !== undefined && this.on) this.finish(r);
  },
};
const HITS = [];
const taken = () => HITS.shift();
let miniHold = false;
$('#mc').addEventListener('pointerdown', (e) => {
  const r = e.target.getBoundingClientRect();
  HITS.push({ x: ((e.clientX - r.left) / r.width) * 680, y: ((e.clientY - r.top) / r.height) * 380 });
  miniHold = { x: ((e.clientX - r.left) / r.width) * 680 };
});
addEventListener('pointerup', () => {
  miniHold = false;
});
const mbg = (g, a, b) => {
  const q = g.createLinearGradient(0, 0, 0, 380);
  q.addColorStop(0, a);
  q.addColorStop(1, b);
  g.fillStyle = q;
  g.fillRect(0, 0, 680, 380);
};
const mt = (g, t, x, y, s, c = '#fff', al = 'center') => {
  g.font = `800 ${s}px "Trebuchet MS",sans-serif`;
  g.textAlign = al;
  g.textBaseline = 'middle';
  g.lineWidth = 5;
  g.strokeStyle = INK;
  g.strokeText(t, x, y);
  g.fillStyle = c;
  g.fillText(t, x, y);
};
const mbar = (g, x, y, w, h, v, c) => {
  g.fillStyle = INK;
  rr(g, x - 3, y - 3, w + 6, h + 6, 7);
  g.fill();
  g.fillStyle = c;
  rr(g, x, y, Math.max(0.01, w * clamp(v, 0, 1)), h, 5);
  g.fill();
};
const MG = {
  mash: {
    help: 'Mash Space (or tap) before the burn takes over.',
    init: () => ({ v: 0.12, h: 0, n: 0 }),
    upd(s, dt, g, t) {
      while (taken()) {
        s.v += 0.047;
        s.n++;
        SFX.tick();
      }
      const e = SET.difficulty === 'easy' ? 0.7 : SET.difficulty === 'hard' ? 1.25 : 1;
      s.v -= dt * 0.19 * e * (1 + s.v * 0.7);
      s.h += (dt / 15) * e;
      s.v = Math.max(0, s.v);
      mbg(g, `hsl(${20 - s.h * 20},90%,${58 - s.h * 22}%)`, '#5a0f1a');
      const sh = s.h * 9;
      g.save();
      g.translate(340 + rnd(-sh, sh), 150 + rnd(-sh, sh));
      g.scale(1.05, 1.05);
      drawBust(g, P.who, t, 1);
      g.fillStyle = `rgba(255,20,20,${s.h * 0.55})`;
      circ(g, 0, 0, 58);
      g.fill();
      for (let i = 0; i < s.h * 14; i++) {
        g.fillStyle = '#8fe3ff';
        ell(g, -50 + ((i * 37) % 100), -30 + ((t * 90 + i * 40) % 90), 4, 7);
        g.fill();
      }
      g.restore();
      g.save();
      g.translate(150, 170 + Math.sin(t * 20) * 4);
      g.rotate(-0.4);
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(-26, -30);
      g.quadraticCurveTo(40, -40, 34, 20);
      g.quadraticCurveTo(28, 60, 0, 66);
      g.quadraticCurveTo(-36, 30, -26, -30);
      g.fillStyle = '#ff6a1a';
      g.fill();
      g.stroke();
      g.fillStyle = '#4f9a3a';
      rr(g, -8, -52, 12, 22, 4);
      g.fill();
      g.stroke();
      g.restore();
      mt(g, 'GRIT', 70, 318, 18, '#fff', 'left');
      mbar(g, 140, 308, 470, 20, s.v, '#7CFF6B');
      mt(g, 'BURN', 70, 350, 18, '#fff', 'left');
      mbar(g, 140, 340, 470, 20, s.h, '#ff2a55');
      if (s.h >= 1) return false;
      if (s.v >= 1) return true;
    },
  },
  hack: {
    help: 'Watch the cards light up, then tap them in the same order (or press 1–4).',
    init: () => ({
      q: [],
      r: 0,
      i: 0,
      st: 'show',
      t: 0.7,
      li: -1,
      mis: 0,
      n: SET.difficulty === 'easy' ? 3 : SET.difficulty === 'hard' ? 5 : 4,
    }),
    upd(s, dt, g) {
      const C = ['#ff2a85', '#00c2cb', '#ffb800', '#7bd34a'],
        I = ['🌵', '🦎', '🥑', '🎺'];
      mbg(g, '#12283a', '#0d0a14');
      s.t -= dt;
      if (!s.q.length) {
        for (let k = 0; k < s.n + 1; k++) s.q.push(rint(0, 3));
        s.r = 2;
      }
      if (s.st === 'show') {
        if (s.t < 0) {
          if (s.li >= 0 && !s.gap) {
            s.gap = 1;
            s.t = 0.16;
          } else {
            s.gap = 0;
            s.li++;
            if (s.li >= s.r) {
              s.st = 'in';
              s.li = -1;
              s.i = 0;
            } else {
              s.t = 0.42;
              tone(300 + s.q[s.li] * 120, 0, 0.25, { type: 'triangle', v: 0.2 });
            }
          }
        }
      } else {
        let h = taken(),
          k = -1;
        if (h) {
          if (h.key >= 1 && h.key <= 4) k = h.key - 1;
          else if (h.x !== undefined)
            for (let c = 0; c < 4; c++) if (h.x > 60 + c * 145 && h.x < 185 + c * 145 && h.y > 90 && h.y < 290) k = c;
          if (k >= 0) {
            s.fl = k;
            s.ft = 0.2;
            tone(300 + k * 120, 0, 0.2, { type: 'triangle', v: 0.2 });
            if (s.q[s.i] === k) {
              s.i++;
              if (s.i >= s.r) {
                s.r++;
                if (s.r > s.q.length) return true;
                s.st = 'show';
                s.li = -1;
                s.t = 0.6;
                SFX.good();
              }
            } else {
              s.mis++;
              SFX.bad();
              if (s.mis > 2) return false;
              s.st = 'show';
              s.li = -1;
              s.t = 0.8;
            }
          }
        }
      }
      HITS.length = 0;
      s.ft = (s.ft || 0) - dt;
      for (let c = 0; c < 4; c++) {
        const on =
            (s.st === 'show' && s.li === c - 0 && false) ||
            (s.st === 'show' && s.li >= 0 && !s.gap && s.q[s.li] === c) ||
            (s.ft > 0 && s.fl === c),
          x = 60 + c * 145;
        g.fillStyle = on ? C[c] : '#fff6df';
        g.strokeStyle = INK;
        g.lineWidth = 5;
        rr(g, x, on ? 82 : 90, 125, 200, 10);
        g.fill();
        g.stroke();
        g.strokeStyle = C[c];
        g.lineWidth = 4;
        rr(g, x + 9, (on ? 82 : 90) + 9, 107, 182, 6);
        g.stroke();
        g.font = '58px serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(I[c], x + 62, on ? 175 : 183);
        mt(g, c + 1, x + 62, on ? 260 : 268, 20, C[c]);
      }
      mt(g, s.st === 'show' ? 'WATCH…' : 'YOUR TURN', 340, 42, 26, '#7CFF6B');
      mt(g, `Chain ${Math.min(s.r, s.q.length)} of ${s.q.length}   ·   Mistakes ${s.mis}/3`, 340, 336, 18);
    },
  },
  drill: {
    help: 'Hold Space (or press and hold) to drill. Ease off before it overheats.',
    init: () => ({ p: 0, h: 0, j: 0 }),
    upd(s, dt, g, t) {
      HITS.length = 0;
      const d = (KEY.Space || miniHold) && s.j <= 0;
      s.j -= dt;
      if (d) {
        s.p += dt * 0.105;
        s.h += dt * (SET.difficulty === 'easy' ? 0.26 : 0.36);
        if (rnd() < 0.3) noise(0, 0.08, { f: 900 + s.h * 2000, v: 0.12 });
      } else s.h = Math.max(0, s.h - dt * 0.42);
      if (s.h >= 1) {
        s.j = 1.8;
        s.h = 0.65;
        s.p = Math.max(0, s.p - 0.1);
        SFX.crash();
      }
      mbg(g, '#3a4152', '#171322');
      g.fillStyle = '#8a94a6';
      rr(g, 360, 50, 250, 230, 12);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 6;
      g.stroke();
      for (let i = 0; i < 8; i++) {
        circ(g, 380 + (i % 4) * 70, 70 + (i > 3 ? 190 : 0), 6);
        g.fillStyle = '#4a5266';
        g.fill();
      }
      circ(g, 430, 165, 34);
      g.fillStyle = `hsl(${40 - s.h * 40},100%,${20 + s.h * 50}%)`;
      g.fill();
      g.stroke();
      const x = 390 + s.p * 50 + (d ? rnd(-3, 3) : 0),
        y = 165 + (d ? rnd(-3, 3) : 0);
      g.fillStyle = '#ffb800';
      rr(g, x - 300, y - 42, 190, 84, 16);
      g.fill();
      g.stroke();
      g.fillStyle = '#c0c7cf';
      poly(g, [x - 110, y - 24, x, y, x - 110, y + 24]);
      g.fill();
      g.stroke();
      g.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const q = (i * 22 + (d ? t * 160 : 0)) % 110;
        g.beginPath();
        g.moveTo(x - 110 + q, y - 24 + q * 0.2);
        g.lineTo(x - 96 + q, y + 22 - q * 0.2);
        g.stroke();
      }
      if (d)
        for (let i = 0; i < 9; i++) {
          g.fillStyle = pick(['#ffb800', '#fff', '#ff7a1a']);
          circ(g, x + rnd(-14, 44), y + rnd(-54, 54), rnd(2, 5));
          g.fill();
        }
      mt(g, 'DEPTH', 70, 316, 18, '#fff', 'left');
      mbar(g, 150, 306, 460, 20, s.p, '#00c2cb');
      mt(g, 'HEAT', 70, 350, 18, '#fff', 'left');
      mbar(g, 150, 340, 460, 20, s.h, s.h > 0.75 ? '#ff2a55' : '#ffb800');
      if (s.j > 0) mt(g, 'JAMMED!', 235, 60, 30, '#ff5a6e');
      if (s.p >= 1) return true;
      if (t > 50) return false;
    },
  },
  rhythm: {
    help: 'Hit the arrow keys (or tap the lanes) as notes reach the line.',
    init: () => {
      const n = [];
      let t = 1.6;
      for (let i = 0; i < 20; i++) {
        n.push({ t, l: rint(0, 3) });
        t += pick([0.42, 0.42, 0.56, 0.84]);
      }
      return { n, ok: 0, bad: 0, c: 0, end: t + 1 };
    },
    upd(s, dt, g, t) {
      mbg(g, '#4a1050', '#12081c');
      const C = ['#ff2a85', '#00c2cb', '#ffb800', '#7bd34a'],
        A = ['←', '↓', '↑', '→'];
      const K = { ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, KeyA: 0, KeyS: 1, KeyW: 2, KeyD: 3 };
      let h;
      const W2 = SET.difficulty === 'easy' ? 0.24 : 0.17;
      while ((h = taken())) {
        let l = h.code !== undefined ? K[h.code] : h.x !== undefined ? Math.floor((h.x - 140) / 100) : undefined;
        if (l === undefined || l < 0 || l > 3) continue;
        const n = s.n.find((q) => !q.d && q.l === l && Math.abs(q.t - t) < W2);
        if (n) {
          n.d = 1;
          s.ok++;
          s.c++;
          s.fx = { l, t };
          const m = [62, 65, 67, 69][l];
          brass(m, 0, 0.2, 0.16);
          brass(m + 4, 0, 0.2, 0.1);
        } else {
          s.bad += 0.5;
          s.c = 0;
          SFX.bad();
        }
      }
      for (let l = 0; l < 4; l++) {
        g.fillStyle = 'rgba(255,255,255,.07)';
        g.fillRect(144 + l * 100, 0, 92, 380);
        g.strokeStyle = C[l];
        g.lineWidth = 5;
        circ(g, 190 + l * 100, 310, 34);
        if (s.fx && s.fx.l === l && t - s.fx.t < 0.15) {
          g.fillStyle = C[l];
          g.fill();
        }
        g.stroke();
        mt(g, A[l], 190 + l * 100, 310, 28);
      }
      for (const n of s.n) {
        if (n.d) continue;
        const y = 310 - (n.t - t) * 230;
        if (n.t < t - W2 && !n.m) {
          n.m = 1;
          s.bad++;
          s.c = 0;
        }
        if (y > -40 && y < 420) {
          g.globalAlpha = n.m ? 0.3 : 1;
          circ(g, 190 + n.l * 100, y, 28);
          g.fillStyle = C[n.l];
          g.fill();
          g.strokeStyle = INK;
          g.lineWidth = 5;
          g.stroke();
          mt(g, A[n.l], 190 + n.l * 100, y, 24);
          g.globalAlpha = 1;
        }
      }
      mt(g, s.ok + ' hits', 70, 40, 22, '#7CFF6B');
      mt(g, s.c > 2 ? s.c + 'x!' : '', 610, 60, 34, '#ffb800');
      mt(g, 'Misses ' + Math.floor(s.bad) + '/8', 610, 350, 18);
      if (s.bad >= 8) return false;
      if (t > s.end) return true;
    },
  },
  balance: {
    help: 'Keep the pot level with A / D or the arrow keys (or press left / right).',
    init: () => ({ a: 0.05, v: 0, sp: 0 }),
    upd(s, dt, g, t) {
      HITS.length = 0;
      const L = KEY.KeyA || KEY.ArrowLeft || (miniHold && miniHold.x < 340),
        R = KEY.KeyD || KEY.ArrowRight || (miniHold && miniHold.x >= 340);
      const e = SET.difficulty === 'easy' ? 0.65 : SET.difficulty === 'hard' ? 1.25 : 1;
      s.v +=
        (s.a * 2.6 + Math.sin(t * 1.7) * 0.8 * e + Math.sin(t * 3.1 + 1) * 0.5 * e) * dt +
        ((R ? 1 : 0) - (L ? 1 : 0)) * 4 * dt;
      s.v *= Math.exp(-dt * 0.7);
      s.a += s.v * dt;
      if (Math.abs(s.a) > 0.42) {
        s.sp += dt * 0.55;
        if (rnd() < 0.2) SFX.splash();
      }
      s.a = clamp(s.a, -1, 1);
      if (Math.abs(s.a) >= 1) s.v = 0;
      mbg(g, '#f2a65a', '#7a2f3a');
      g.save();
      g.translate(340, 300);
      g.rotate(s.a * 0.8);
      g.fillStyle = '#7a4a2c';
      g.strokeStyle = INK;
      g.lineWidth = 6;
      rr(g, -120, -20, 240, 18, 8);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(-74, -120);
      g.quadraticCurveTo(-96, -22, -40, -22);
      g.lineTo(40, -22);
      g.quadraticCurveTo(96, -22, 74, -120);
      g.closePath();
      g.fillStyle = '#c65b3c';
      g.fill();
      g.stroke();
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? '#fff3d6' : '#2a7f7b';
        poly(g, [-66 + i * 24, -76, -54 + i * 24, -88, -42 + i * 24, -76, -54 + i * 24, -64]);
        g.fill();
      }
      ell(g, 0, -120, 76, 17);
      g.fillStyle = '#e4572e';
      g.fill();
      g.stroke();
      for (let i = 0; i < 7; i++) {
        g.fillStyle = '#fff3d6';
        circ(g, -48 + i * 16, -121 + Math.sin(t * 4 + i) * 3, 5);
        g.fill();
      }
      g.restore();
      if (Math.abs(s.a) > 0.42)
        for (let i = 0; i < 7; i++) {
          g.fillStyle = '#e4572e';
          circ(g, 340 + Math.sign(s.a) * (100 + rnd(60)), 180 + rnd(110), rnd(3, 8));
          g.fill();
        }
      mt(g, 'STEPS', 40, 30, 18, '#fff', 'left');
      mbar(g, 130, 20, 500, 18, t / 14, '#7CFF6B');
      mt(g, 'SPILL', 40, 62, 18, '#fff', 'left');
      mbar(g, 130, 52, 500, 18, s.sp, '#ff2a55');
      if (s.sp >= 1) return false;
      if (t >= 14) return true;
    },
  },
  timing: {
    help: 'Press Space (or tap) when the marker is in the green. Three good hits.',
    init: () => ({ x: 0, d: 1, n: 0, m: 0, z: 0.4 }),
    upd(s, dt, g, t) {
      const w = SET.difficulty === 'easy' ? 0.24 : SET.difficulty === 'hard' ? 0.12 : 0.17;
      s.x += s.d * dt * (0.85 + s.n * 0.35);
      if (s.x > 1) {
        s.x = 1;
        s.d = -1;
      }
      if (s.x < 0) {
        s.x = 0;
        s.d = 1;
      }
      if (taken()) {
        if (s.x > s.z && s.x < s.z + w) {
          s.n++;
          SFX.good();
          s.z = rnd(0.05, 0.95 - w);
          s.fx = t;
        } else {
          s.m++;
          SFX.bad();
        }
        HITS.length = 0;
      }
      mbg(g, '#0f5e63', '#0d1a24');
      g.save();
      g.translate(340, 130);
      const op = clamp((t - (s.fx || -9)) * 3, 0, 1);
      g.strokeStyle = INK;
      g.lineWidth = 6;
      for (const k of [-1, 1]) {
        g.save();
        g.translate(k * (8 + s.n * 16), 0);
        g.beginPath();
        g.ellipse(0, 0, 62, 84, 0, k < 0 ? PI / 2 : -PI / 2, k < 0 ? PI * 1.5 : PI / 2);
        g.closePath();
        g.fillStyle = '#2f5a2c';
        g.fill();
        g.stroke();
        g.beginPath();
        g.ellipse(0, 0, 50, 72, 0, k < 0 ? PI / 2 : -PI / 2, k < 0 ? PI * 1.5 : PI / 2);
        g.closePath();
        g.fillStyle = '#cfe68a';
        g.fill();
        g.restore();
      }
      circ(g, 0, 22, 27 * (1 + (1 - op) * 0.3));
      g.fillStyle = '#8a5230';
      g.fill();
      g.stroke();
      g.restore();
      g.fillStyle = INK;
      rr(g, 56, 262, 568, 46, 9);
      g.fill();
      g.fillStyle = '#5a2030';
      rr(g, 62, 268, 556, 34, 5);
      g.fill();
      g.fillStyle = '#7CFF6B';
      g.fillRect(62 + 556 * s.z, 268, 556 * w, 34);
      g.fillStyle = '#fff';
      g.strokeStyle = INK;
      g.lineWidth = 4;
      rr(g, 62 + 556 * s.x - 7, 256, 14, 58, 5);
      g.fill();
      g.stroke();
      mt(g, `Good ${s.n}/3    Misses ${s.m}/4`, 340, 346, 20);
      if (s.n >= 3) return true;
      if (s.m >= 4) return false;
    },
  },
};
