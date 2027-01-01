'use strict';
/* ---------- papel picado + logo ---------- */
function picado(g, w, t, o = {}) {
  const C = ['#FF2A85', '#00F0FF', '#FFB800'],
    n = Math.max(7, Math.round(w / 118)),
    s = w / n,
    sag = 20;
  g.lineWidth = 2.4;
  g.strokeStyle = 'rgba(255,246,223,.8)';
  for (const row of o.rows || [0]) {
    const y0 = row * 34 - 8;
    g.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (w / 3) * k;
      g.moveTo(a, y0 + 8);
      g.quadraticCurveTo(a + w / 6, y0 + 8 + sag * 2, a + w / 3, y0 + 8);
    }
    g.stroke();
    for (let i = 0; i < n; i++) {
      const u = (((i + 0.5) * 3) / n) % 1,
        x = (i + 0.5) * s,
        y = y0 + 8 + sag * 4 * u * (1 - u),
        sw = Math.sin(t * 1.7 + i * 0.8 + row) * 0.07;
      g.save();
      g.translate(x, y);
      g.transform(1, 0, sw, 1, 0, 0);
      const fw = s * 0.84,
        fh = 68,
        col = C[(i + row) % 3];
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(-fw / 2, 0);
      g.lineTo(fw / 2, 0);
      g.lineTo(fw / 2, fh * 0.8);
      const m = 6;
      for (let k = 0; k < m; k++) {
        const x1 = fw / 2 - ((k + 0.5) * fw) / m,
          x2 = fw / 2 - ((k + 1) * fw) / m;
        g.lineTo(x1, fh);
        g.lineTo(x2, fh * 0.8);
      }
      g.closePath();
      const H = (f) => f();
      const hole = (p) => {
        g.moveTo(p[0], p[1]);
        for (let q = p.length - 2; q >= 0; q -= 2) g.lineTo(p[q], p[q + 1]);
        g.closePath();
      };
      for (let k = -2; k <= 2; k++)
        hole([k * fw * 0.17 - 4, 9, k * fw * 0.17, 4, k * fw * 0.17 + 4, 9, k * fw * 0.17, 14]);
      if ((i + row) % 2) {
        g.moveTo(14, 35);
        g.arc(0, 35, 14, 0, TAU, true);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * TAU;
          hole([
            Math.cos(a) * 18,
            35 + Math.sin(a) * 18,
            Math.cos(a + 0.18) * 25,
            35 + Math.sin(a + 0.18) * 21,
            Math.cos(a - 0.18) * 25,
            35 + Math.sin(a - 0.18) * 21,
          ]);
        }
      } else {
        for (const q of [-1, 1]) {
          hole([q * 8, 34, q * 26, 22, q * 30, 34, q * 26, 46]);
        }
        hole([-6, 20, 6, 20, 5, 50, -5, 50]);
      }
      g.globalAlpha = 0.94;
      g.fill('evenodd');
      g.restore();
    }
  }
}
const GLY = {
  C: [[0, 1, 1, 0, 5, 0, 6, 1, 6, 3, 4, 3, 4, 2, 2, 2, 2, 7, 4, 7, 4, 6, 6, 6, 6, 8, 5, 9, 1, 9, 0, 8]],
  H: [[0, 0, 2, 0, 2, 3.6, 4, 3.6, 4, 0, 6, 0, 6, 9, 4, 9, 4, 5.6, 2, 5.6, 2, 9, 0, 9]],
  A: [
    [0, 9, 0, 2, 2, 0, 4, 0, 6, 2, 6, 9, 4, 9, 4, 6.6, 2, 6.6, 2, 9],
    [2, 4.8, 4, 4.8, 4, 2.6, 3.4, 2, 2.6, 2, 2, 2.6],
  ],
  N: [[0, 0, 2, 0, 4, 4.4, 4, 0, 6, 0, 6, 9, 4, 9, 2, 4.6, 2, 9, 0, 9]],
  L: [[0, 0, 2, 0, 2, 7, 6, 7, 6, 9, 0, 9]],
  E: [[0, 0, 6, 0, 6, 2, 2, 2, 2, 3.6, 5, 3.6, 5, 5.4, 2, 5.4, 2, 7, 6, 7, 6, 9, 0, 9]],
  T: [[0, 0, 6, 0, 6, 2, 4, 2, 4, 9, 2, 9, 2, 2, 0, 2]],
};
function drawLogo() {
  const c = $('#logo'),
    g = c.getContext('2d');
  g.clearRect(0, 0, 1000, 560);
  const word = (t, x, y, s, cols, tilt) => {
    [...t].forEach((ch, i) => {
      const px = x + i * s * 7.35,
        w = s * 7,
        h = s * 10.6;
      g.save();
      g.translate(px + w / 2, y + h / 2 + (i % 2 ? 4 : -4));
      g.rotate((i % 2 ? 1 : -1) * tilt);
      g.translate(-w / 2, -h / 2);
      g.fillStyle = '#120816';
      rr(g, -3, 6, w + 6, h + 6, 9);
      g.fill();
      g.fillStyle = '#fff6df';
      rr(g, 0, 0, w, h, 8);
      g.fill();
      const col = cols[i % cols.length];
      g.save();
      rr(g, 5, 5, w - 10, h - 10, 5);
      g.clip();
      g.fillStyle = col;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.17)';
      for (let k = 0; k < 16; k += 2) {
        g.beginPath();
        g.moveTo(w / 2, h / 2);
        g.arc(w / 2, h / 2, h, (k * TAU) / 16, ((k + 1) * TAU) / 16);
        g.fill();
      }
      g.fillStyle = 'rgba(255,246,223,.9)';
      for (const [a, b] of [
        [5, 5],
        [w - 5, 5],
        [5, h - 5],
        [w - 5, h - 5],
      ]) {
        circ(g, a, b, s * 1.25);
        g.fill();
      }
      g.fillStyle = shade(col, -0.35);
      for (const [a, b] of [
        [5, 5],
        [w - 5, 5],
        [5, h - 5],
        [w - 5, h - 5],
      ]) {
        circ(g, a, b, s * 0.7);
        g.fill();
      }
      g.restore();
      const k = s * 0.82,
        ox = (w - 6 * k) / 2,
        oy = (h - 9 * k) / 2;
      const path = () => {
        g.beginPath();
        for (const p of GLY[ch]) {
          for (let q = 0; q < p.length; q += 2)
            q ? g.lineTo(ox + p[q] * k, oy + p[q + 1] * k) : g.moveTo(ox + p[q] * k, oy + p[q + 1] * k);
          g.closePath();
        }
      };
      g.lineJoin = 'round';
      path();
      g.save();
      g.translate(0, s * 0.55);
      g.fillStyle = INK;
      g.strokeStyle = INK;
      g.lineWidth = s * 1.15;
      g.fill('evenodd');
      g.stroke();
      g.restore();
      path();
      g.strokeStyle = INK;
      g.lineWidth = s * 1.15;
      g.stroke();
      g.fillStyle = '#fff6df';
      g.fill('evenodd');
      g.restore();
    });
  };
  word('CHANCLA', 14, 20, 18.4, ['#e4002b', '#0a8f8f', '#e07a00', '#6b21a8'], 0.025);
  word('HEAT', 14, 238, 18.4, ['#0a8f8f', '#d4006a', '#6b21a8', '#e07a00'], 0.025);
  // flaming sandal emblem
  g.save();
  g.translate(780, 330);
  g.rotate(-0.5);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = ['#ff7a1a', '#ffb800', '#ff2a55'][i % 3];
    g.beginPath();
    g.moveTo(-60 - i * 13, -54 + i * 13);
    g.quadraticCurveTo(-150 - (i % 3) * 34, -50 + i * 12, -176 - (i % 4) * 22, -62 + i * 16);
    g.quadraticCurveTo(-120, -30 + i * 11, -54 - i * 3, -30 + i * 10);
    g.fill();
  }
  g.strokeStyle = '#120816';
  g.lineWidth = 11;
  ell(g, 14, 8, 122, 56);
  g.fillStyle = '#b5005a';
  g.fill();
  g.stroke();
  ell(g, 14, -6, 122, 54);
  g.fillStyle = '#ff2a85';
  g.fill();
  g.stroke();
  g.lineWidth = 6;
  ell(g, 14, -6, 100, 38);
  g.strokeStyle = '#ffd1e6';
  g.stroke();
  g.lineWidth = 26;
  g.strokeStyle = '#120816';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-6, -52);
  g.quadraticCurveTo(62, -30, 88, -6);
  g.quadraticCurveTo(62, 20, -6, 40);
  g.stroke();
  g.lineWidth = 14;
  g.strokeStyle = '#ffb800';
  g.stroke();
  g.restore();
  g.save();
  g.translate(30, 500);
  g.rotate(-0.045);
  g.font = '700 74px "Segoe Script","Brush Script MT","Snell Roundhand",Georgia,cursive';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 20;
  g.strokeStyle = '#120816';
  g.strokeText('El Sueño Mexicano', 4, 6);
  g.lineWidth = 9;
  g.strokeStyle = '#b26b00';
  g.strokeText('El Sueño Mexicano', 2, 5);
  const gr = g.createLinearGradient(0, -30, 0, 34);
  gr.addColorStop(0, '#fff3b0');
  gr.addColorStop(0.55, '#ffb800');
  gr.addColorStop(1, '#ff7a1a');
  g.fillStyle = gr;
  g.fillText('El Sueño Mexicano', 0, 0);
  g.restore();
}
/* ---------- loading sequence ---------- */
const TIPS = [
  'TIP: Abuelas have 99% homing accuracy with La Chancla within 15 meters.',
  'TIP: "Ahorita" can mean now, later, or never. Plan your getaway accordingly.',
  'TIP: Sunscreen is not armor. Brad has tested this.',
  'TIP: Press T to threaten people in Spanish. They may correct your grammar.',
  'TIP: If a shop charges double, that is not a bug. That is your accent.',
  'TIP: Princess the iguana is not a weapon. Legally, she is a passenger.',
  'TIP: You can tag in another hero at any time with 1, 2 and 3. Lucha rules apply.',
  "TIP: Elote grenades blind everyone nearby. Yes, that includes the elote vendor's feelings.",
];
const CARDS = [
  { no: 1, n: 'EL GRINGO', a: '#FF5E62', b: '#FF9966', who: 'brad' },
  { no: 2, n: 'EL REPARTIDOR', a: '#1A2980', b: '#26D0CE', who: 'kyle' },
  { no: 3, n: 'EL FLORIDIANO', a: '#134E5E', b: '#71B280', who: 'cletus' },
  { no: 4, n: 'EL AGUACATERO', a: '#870000', b: '#190A05', who: 'chente' },
];
const LOAD = { t: 0, p: 0, done: false, ready: false };
function flame(g, x, y, s, t) {
  for (let i = 0; i < 7; i++) {
    g.fillStyle = ['#ff2a2a', '#ff7a1a', '#ffb800', '#fff3b0'][i % 4];
    const h = s * (1 - i * 0.11) * (1 + 0.2 * Math.sin(t * 9 + i * 2));
    g.beginPath();
    g.moveTo(x - s * 0.4 + i * s * 0.05, y);
    g.quadraticCurveTo(x - s * 0.5 + i * s * 0.09, y - h * 0.6, x + Math.sin(t * 6 + i) * s * 0.16, y - h * 1.35);
    g.quadraticCurveTo(x + s * 0.5 - i * s * 0.09, y - h * 0.6, x + s * 0.4 - i * s * 0.05, y);
    g.fill();
  }
}
function bigVeh(g, k, col, x, y, a, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const m = VM[k];
  for (let z = 0; z <= m.top; z += 0.5)
    for (const p of m.parts)
      if (z >= p[0] && z < p[1]) {
        g.save();
        g.translate(0, -z);
        g.scale(1, 0.62);
        g.rotate(a);
        p[2](g, Math.floor(z), col);
        g.restore();
      }
  g.restore();
}
const SCN = {
  brad(g, w, h, t, k) {
    const u = h / 800;
    g.fillStyle = '#ffe08a';
    circ(g, w * 0.3 - k * 20, h * 0.4, h * 0.17);
    g.fill();
    for (let i = 0; i < 9; i++) {
      g.fillStyle = `rgba(190,40,90,${0.1 + i * 0.03})`;
      g.fillRect(0, h * 0.52 + i * h * 0.022, w, h * 0.012);
    }
    g.fillStyle = '#b9315f';
    g.fillRect(0, h * 0.56, w, h * 0.14);
    g.fillStyle = '#ffd9a0';
    g.beginPath();
    g.moveTo(0, h * 0.68);
    g.quadraticCurveTo(w * 0.5, h * 0.62, w, h * 0.7);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    for (const [x, s] of [
      [0.08, 1.2],
      [0.93, 1.45],
      [0.82, 0.9],
    ]) {
      g.save();
      g.translate(w * x - k * 34 * s, h * 0.76);
      g.scale(3.4 * u * s, 3.4 * u * s);
      g.drawImage(decorSprite('palm', 1), -55, -130, 110, 140);
      g.restore();
    }
    bigVeh(g, 'tacotruck', '#6b21a8', w * 0.33 - k * 46, h * 0.76, 0.25, 4.6 * u);
    flame(g, w * 0.31 - k * 46, h * 0.66, 130 * u, t);
    flame(g, w * 0.38 - k * 46, h * 0.69, 90 * u, t + 2);
    g.font = `${62 * u}px serif`;
    g.fillText('🎺', w * 0.47 - k * 50, h * 0.8);
    g.fillText('🎻', w * 0.2 - k * 50, h * 0.82);
    g.save();
    g.translate(w * 0.66 - k * 80, h * 0.52);
    g.scale(2.35 * u, 2.35 * u);
    drawBust(g, 'brad', t, 0);
    g.lineWidth = 5;
    g.strokeStyle = INK;
    g.fillStyle = '#f39a7c';
    rr(g, -128, 86, 44, 40, 14);
    g.fill();
    g.stroke();
    g.save();
    g.translate(-108, 64);
    g.fillStyle = '#fff';
    poly(g, [-20, -44, 20, -44, 15, 38, -15, 38]);
    g.fill();
    g.stroke();
    g.fillStyle = '#c98a5a';
    poly(g, [-17, -28, 17, -28, 14, 34, -14, 34]);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)';
    for (const [a, b] of [
      [-8, -18],
      [4, -8],
      [-4, 6],
    ]) {
      rr(g, a, b, 11, 11, 2);
      g.fill();
    }
    g.beginPath();
    g.moveTo(6, -44);
    g.lineTo(18, -80);
    g.stroke();
    g.restore();
    rr(g, 88, 70, 44, 42, 14);
    g.fillStyle = '#f39a7c';
    g.fill();
    g.stroke();
    g.save();
    g.translate(112, 56);
    g.rotate(-0.5);
    g.fillStyle = '#ff7a1a';
    rr(g, -12, -12, 78, 26, 7);
    g.fill();
    g.stroke();
    rr(g, -10, 8, 22, 44, 6);
    g.fill();
    g.stroke();
    g.restore();
    flame(g, 178, 18, 24, t);
    g.restore();
  },
  kyle(g, w, h, t, k) {
    const u = h / 800;
    for (let i = 0; i < 14; i++) {
      const x = ((i * w) / 12 - k * (20 + (i % 3) * 16)) % (w * 1.1),
        hh = h * (0.24 + h2(i, 3) * 0.3);
      g.fillStyle = i % 2 ? '#16205e' : '#101848';
      g.fillRect(x - 20, h * 0.7 - hh, w * 0.09, hh);
      for (let q = 0; q < 18; q++) {
        if (h2(i, q) > 0.5) continue;
        g.fillStyle = ['#ffb800', '#ff2a85', '#00f0ff'][q % 3];
        g.globalAlpha = 0.75;
        g.fillRect(x - 8 + (q % 3) * w * 0.024, h * 0.7 - hh + 18 + Math.floor(q / 3) * 32 * u, w * 0.011, 13 * u);
        g.globalAlpha = 1;
      }
    }
    g.fillStyle = '#0b1030';
    g.fillRect(0, h * 0.7, w, h * 0.3);
    g.strokeStyle = '#ffd166';
    g.lineWidth = 9 * u;
    g.setLineDash([70 * u, 60 * u]);
    g.lineDashOffset = t * 340;
    g.beginPath();
    g.moveTo(0, h * 0.88);
    g.lineTo(w, h * 0.88);
    g.stroke();
    g.setLineDash([]);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = 'rgba(0,240,255,.3)';
      g.fillRect((((i * 173 - t * 900) % w) + w) % w, h * (0.34 + (i % 6) * 0.08), 130 * u, 3);
    }
    g.save();
    g.translate(w * 0.6 - k * 70, h * 0.82);
    g.scale(u, u);
    g.rotate(-0.42 + Math.sin(t * 3) * 0.03);
    g.strokeStyle = INK;
    g.lineWidth = 9;
    for (const x of [-130, 150]) {
      g.fillStyle = '#1c1820';
      circ(g, x, -10, 56);
      g.fill();
      g.fillStyle = '#c0c7cf';
      circ(g, x, -10, 28);
      g.fill();
      g.stroke();
      for (let i = 0; i < 5; i++) {
        const a = t * 14 + (i * TAU) / 5;
        g.beginPath();
        g.moveTo(x, -10);
        g.lineTo(x + Math.cos(a) * 28, -10 + Math.sin(a) * 28);
        g.lineWidth = 5;
        g.stroke();
      }
      g.lineWidth = 9;
    }
    g.fillStyle = '#2ecc71';
    g.beginPath();
    g.moveTo(-170, -70);
    g.quadraticCurveTo(-100, -130, 0, -110);
    g.lineTo(20, -50);
    g.lineTo(80, -50);
    g.quadraticCurveTo(110, -150, 132, -190);
    g.lineTo(160, -176);
    g.quadraticCurveTo(150, -60, 130, -30);
    g.lineTo(-90, -20);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#ff7a1a';
    rr(g, -230, -250, 130, 130, 12);
    g.fill();
    g.stroke();
    g.font = '76px serif';
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('🌮', -165, -184);
    g.lineWidth = 30;
    g.strokeStyle = INK;
    g.beginPath();
    g.moveTo(-20, -240);
    g.lineTo(136, -196);
    g.stroke();
    g.lineWidth = 20;
    g.strokeStyle = '#2ecc71';
    g.stroke();
    g.save();
    g.translate(-24, -330);
    g.scale(1.45, 1.45);
    drawBust(g, 'kyle', t, 1);
    g.restore();
    g.restore();
    g.save();
    const q = (t * 0.32) % 1;
    g.translate(lerp(w * 1.05, w * 0.2, q), h * 0.24 + Math.sin(q * PI) * -50 * u);
    g.rotate(-t * 9);
    g.scale(3.6 * u, 3.6 * u);
    g.strokeStyle = INK;
    g.lineWidth = 3;
    ell(g, 0, 0, 26, 12);
    g.fillStyle = '#ff2a85';
    g.fill();
    g.stroke();
    g.strokeStyle = '#ffe14d';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-6, -10);
    g.lineTo(12, 0);
    g.lineTo(-6, 10);
    g.stroke();
    g.restore();
  },
  cletus(g, w, h, t, k) {
    const u = h / 800;
    g.fillStyle = '#d9f59a';
    g.globalAlpha = 0.5;
    circ(g, w * 0.72, h * 0.24, h * 0.11);
    g.fill();
    g.globalAlpha = 1;
    for (let i = 0; i < 10; i++) {
      g.save();
      g.translate((i * w) / 8.5 - k * (22 + (i % 3) * 18), h * 0.64);
      g.scale(3 * u, 3 * u);
      g.globalAlpha = 0.8;
      g.drawImage(decorSprite(i % 2 ? 'mangrove' : 'jungle', i % 4), -55, -120, 110, i % 2 ? 90 : 130);
      g.globalAlpha = 1;
      g.restore();
    }
    g.fillStyle = '#1f5a50';
    g.fillRect(0, h * 0.62, w, h * 0.4);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = 'rgba(200,255,200,.35)';
      g.lineWidth = 4 * u;
      g.beginPath();
      const x = (((i * 211 - t * 260) % w) + w) % w,
        y = h * (0.66 + (i % 9) * 0.036);
      g.moveTo(x, y);
      g.lineTo(x + 90 * u, y);
      g.stroke();
    }
    bigVeh(g, 'airboat', '#ff6fb5', w * 0.42 - k * 50, h * 0.9 + Math.sin(t * 3) * 6, 0.22, 7 * u);
    g.save();
    g.translate(w * 0.64 - k * 78, h * 0.47);
    g.scale(2.3 * u, 2.3 * u);
    drawBust(g, 'cletus', t, 1);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.fillStyle = '#e58f66';
    rr(g, -138, 62, 44, 42, 14);
    g.fill();
    g.stroke();
    g.save();
    g.translate(-118, 36);
    g.rotate(-0.24);
    g.fillStyle = '#e8c04a';
    rr(g, -21, -36, 42, 88, 9);
    g.fill();
    g.stroke();
    rr(g, -9, -72, 18, 38, 4);
    g.fill();
    g.stroke();
    g.fillStyle = '#fff6df';
    rr(g, -17, -14, 34, 38, 3);
    g.fill();
    g.strokeStyle = '#7a4a2c';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-9, 10);
    g.quadraticCurveTo(-2, -6, 4, 6);
    g.quadraticCurveTo(9, 14, 11, 0);
    g.stroke();
    g.restore();
    g.restore();
  },
  chente(g, w, h, t, k) {
    const u = h / 800;
    g.fillStyle = '#3a0705';
    g.fillRect(0, h * 0.66, w, h * 0.34);
    for (let i = 0; i < 5; i++) {
      const x = w * (0.06 + i * 0.23) - k * 26;
      g.fillStyle = '#5c100b';
      rr(g, x, h * 0.18, w * 0.15, h * 0.5, w * 0.075);
      g.fill();
      g.fillStyle = '#e2572e';
      g.globalAlpha = 0.3;
      rr(g, x + 12, h * 0.2, w * 0.15 - 24, h * 0.48, w * 0.07);
      g.fill();
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 9; i++) {
      g.fillStyle = '#ffb800';
      g.globalAlpha = 0.55 + 0.4 * Math.sin(t * 5 + i * 2);
      circ(g, w * (0.06 + i * 0.115) - k * 30, h * 0.13 + (i % 2) * 18, 7 * u);
      g.fill();
    }
    g.globalAlpha = 1;
    g.save();
    g.translate(w * 0.6 - k * 70, h * 0.42);
    g.scale(2.35 * u, 2.35 * u);
    drawBust(g, 'chente', t, 0);
    g.restore();
    g.fillStyle = '#6b3a1e';
    g.fillRect(0, h * 0.8, w, h * 0.2);
    g.fillStyle = '#8a4f2a';
    g.fillRect(0, h * 0.8, w, h * 0.02);
    const cx = w * 0.42 - k * 88,
      cy = h * 0.79;
    g.strokeStyle = INK;
    g.lineWidth = 7 * u;
    const sl = (Math.sin(t * 1.6) + 1) / 2;
    for (const s of [-1, 1]) {
      g.save();
      g.translate(cx + s * (38 + sl * 16) * u, cy);
      g.rotate(s * 0.2);
      ell(g, 0, 0, 48 * u, 62 * u);
      g.fillStyle = '#2f5a2c';
      g.fill();
      g.stroke();
      ell(g, 0, 0, 38 * u, 51 * u);
      g.fillStyle = '#cfe68a';
      g.fill();
      if (s > 0) {
        circ(g, 0, 10 * u, 20 * u);
        g.fillStyle = '#8a5230';
        g.fill();
        g.stroke();
      } else {
        circ(g, 0, 10 * u, 18 * u);
        g.fillStyle = '#a9c46a';
        g.fill();
      }
      g.restore();
    }
    g.save();
    g.translate(cx, cy - (40 + (1 - sl) * 110) * u);
    g.rotate(-0.12);
    g.fillStyle = '#ffd24a';
    g.beginPath();
    g.moveTo(-190 * u, -22 * u);
    g.lineTo(150 * u, -22 * u);
    g.lineTo(150 * u, 18 * u);
    g.lineTo(-150 * u, 30 * u);
    g.quadraticCurveTo(-196 * u, 14 * u, -190 * u, -22 * u);
    g.fill();
    g.stroke();
    g.fillStyle = '#fff3b0';
    g.fillRect(-160 * u, -14 * u, 290 * u, 7 * u);
    g.fillStyle = '#4a2414';
    rr(g, 150 * u, -20 * u, 96 * u, 36 * u, 9);
    g.fill();
    g.stroke();
    g.restore();
  },
};
function loadDraw(dt) {
  LOAD.t += dt;
  const c = $('#loadc'),
    d = Math.min(1.5, devicePixelRatio || 1),
    w = innerWidth,
    h = innerHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) {
    c.width = Math.round(w * d);
    c.height = Math.round(h * d);
  }
  const g = c.getContext('2d'),
    T = 4.6,
    i = Math.floor(LOAD.t / T) % 4,
    u = (LOAD.t % T) / T,
    K = CARDS[i];
  g.setTransform(d, 0, 0, d, 0, 0);
  g.fillStyle = '#0D0A14';
  g.fillRect(0, 0, w, h);
  const m = Math.min(w, h) * 0.045,
    X = m,
    Y = Math.max(m, 64),
    Ww = w - m * 2,
    Hh = h - Y - Math.max(m, 104);
  g.save();
  g.globalAlpha = smooth(0, 0.12, u) * (1 - smooth(0.92, 1, u));
  g.fillStyle = '#fff6df';
  rr(g, X, Y, Ww, Hh, 18);
  g.fill();
  rr(g, X + 11, Y + 11, Ww - 22, Hh - 22, 10);
  g.save();
  g.clip();
  const gr = g.createLinearGradient(0, Y, 0, Y + Hh);
  gr.addColorStop(0, K.a);
  gr.addColorStop(1, K.b);
  g.fillStyle = gr;
  g.fillRect(X, Y, Ww, Hh);
  const z = 1.02 + u * 0.1;
  g.translate(X + Ww / 2, Y + Hh / 2);
  g.scale(z, z);
  g.translate(-Ww / 2, -Hh / 2);
  SCN[K.who](g, Ww, Hh, LOAD.t, u);
  g.restore();
  g.lineWidth = 5;
  g.strokeStyle = INK;
  rr(g, X + 11, Y + 11, Ww - 22, Hh - 22, 10);
  g.stroke();
  // lotería furniture: number + name plate
  g.fillStyle = '#fff6df';
  rr(g, X + 11, Y + 11, 72, 72, 0);
  g.fill();
  g.fillStyle = INK;
  g.font = '800 44px Rockwell,Georgia,serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(K.no, X + 45, Y + 48);
  const fs2 = clamp(w * 0.03, 20, 40);
  g.font = `900 ${fs2}px Rockwell,"Rockwell Nova",Georgia,serif`;
  const tw = g.measureText(K.n).width + fs2 * 1.3;
  g.fillStyle = INK;
  g.fillRect(X + 83, Y + 11, tw, 72);
  g.fillStyle = '#fff6df';
  g.fillText(K.n, X + 83 + tw / 2, Y + 49);
  g.restore();
  picado(g, w, LOAD.t);
  const hc = $('#hatc').getContext('2d');
  hc.setTransform(1, 0, 0, 1, 0, 0);
  hc.clearRect(0, 0, 128, 128);
  hc.translate(64, 64);
  hc.rotate(LOAD.t * 3.4);
  hc.strokeStyle = '#7a4a00';
  hc.lineWidth = 4;
  circ(hc, 0, 0, 56);
  hc.fillStyle = '#FFB800';
  hc.fill();
  hc.stroke();
  for (let q = 0; q < 12; q++) {
    hc.fillStyle = q % 2 ? '#FF2A85' : '#00c2cb';
    const a = (q / 12) * TAU;
    poly(hc, [
      Math.cos(a) * 50,
      Math.sin(a) * 50,
      Math.cos(a + 0.16) * 38,
      Math.sin(a + 0.16) * 38,
      Math.cos(a - 0.16) * 38,
      Math.sin(a - 0.16) * 38,
    ]);
    hc.fill();
  }
  circ(hc, 0, 0, 27);
  hc.fillStyle = '#ffd45a';
  hc.fill();
  hc.stroke();
  ell(hc, -5, -5, 12, 9);
  hc.fillStyle = '#fff0b8';
  hc.fill();
  const tip = TIPS[Math.floor(LOAD.t / 4) % TIPS.length];
  if (LOAD.tip !== tip) {
    LOAD.tip = tip;
    $('#tip').textContent = tip;
  }
  LOAD.p = lerp(LOAD.p, LOAD.ready ? Math.min(1, LOAD.t / (T * 4)) : Math.min(0.6, LOAD.t / 18), 0.08);
  $('#loadbar .bar i').style.width = LOAD.p * 100 + '%';
  if (LOAD.ready && (LOAD.t > T * 4 || LOAD.skip)) {
    $('#load').classList.add('hide');
    UI.title();
  }
}
