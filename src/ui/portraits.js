'use strict';
/* =====================================================================
   08 UI: portraits, dialogue, mini-games, HUD, menus, loading, title
   ===================================================================== */
let hudDirty = true;
const LOG = [];
function logLine(w, t, c) {
  LOG.push({ w, t, c });
  if (LOG.length > 140) LOG.shift();
}
/* ---------- portraits (head centred at 0,0, radius ~60) ---------- */
function drawBust(g, L, t = 0, talk = 0, o = {}) {
  const q = LOOKS[L] || LOOKS.civ3;
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = INK;
  g.lineWidth = 5;
  const F = (c) => {
    g.fillStyle = c;
    g.fill();
    g.stroke();
  };
  const br = Math.sin(t * 2) * 1.5;
  g.translate(0, br);
  if (q.cape) {
    g.beginPath();
    g.moveTo(-56, 60);
    g.quadraticCurveTo(-120, 110, -126, 210);
    g.lineTo(126, 210);
    g.quadraticCurveTo(120, 110, 56, 60);
    F(q.cape);
  }
  if (q.hs === 'long' || q.hs === 'mullet') {
    g.beginPath();
    g.moveTo(-60, -20);
    g.quadraticCurveTo(-80, 60, -62, 110);
    g.lineTo(62, 110);
    g.quadraticCurveTo(80, 60, 60, -20);
    F(q.hair);
  }
  // shoulders
  const top = q.tank || q.jacket || q.dress || q.shirt;
  if (q.tank) {
    g.beginPath();
    g.moveTo(-40, 72);
    g.quadraticCurveTo(-104, 82, -112, 210);
    g.lineTo(112, 210);
    g.quadraticCurveTo(104, 82, 40, 72);
    F(q.skin);
    g.beginPath();
    g.moveTo(-50, 76);
    g.lineTo(-66, 210);
    g.lineTo(66, 210);
    g.lineTo(50, 76);
    g.quadraticCurveTo(0, 140, -50, 76);
    F(q.tank);
  } else {
    g.beginPath();
    g.moveTo(-40, 72);
    g.quadraticCurveTo(-104, 82, -114, 210);
    g.lineTo(114, 210);
    g.quadraticCurveTo(104, 82, 40, 72);
    g.closePath();
    F(top);
  }
  if (q.pat === 'hawaii') {
    g.save();
    g.clip();
    for (let i = 0; i < 13; i++) {
      const x = -100 + ((i * 53) % 205),
        y = 92 + ((i * 37) % 110);
      g.fillStyle = i % 2 ? '#ffef5c' : '#ff2a85';
      for (let k = 0; k < 5; k++) {
        const a = (k * TAU) / 5 + i;
        circ(g, x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5.4);
        g.fill();
      }
      g.fillStyle = '#fff';
      circ(g, x, y, 4);
      g.fill();
    }
    g.restore();
  }
  if (q.vest) {
    rr(g, -62, 96, 124, 120, 14);
    F(q.vest);
  }
  // neck
  rr(g, -21, 44, 42, 46, 12);
  F(q.skull ? '#fffaf0' : q.skin);
  if (q.jacket) {
    poly(g, [-26, 76, 0, 128, -46, 150, -52, 80]);
    F('#fff');
    poly(g, [26, 76, 0, 128, 46, 150, 52, 80]);
    F('#fff');
    poly(g, [-9, 92, 9, 92, 12, 170, 0, 186, -12, 170]);
    F('#e4572e');
  } else if (q.tie) {
    poly(g, [0, 98, -34, 78, -34, 120]);
    F(q.tie);
    poly(g, [0, 98, 34, 78, 34, 120]);
    F(q.tie);
    circ(g, 0, 98, 8);
    F('#ffd166');
  } else if (q.apron) {
    rr(g, -44, 120, 88, 100, 10);
    F(q.apron);
  } else if (!q.tank && !q.cape && !q.vest) {
    poly(g, [-22, 74, 0, 108, -34, 112]);
    F(shade(top, 0.2));
    poly(g, [22, 74, 0, 108, 34, 112]);
    F(shade(top, 0.2));
  }
  if (q.bag) {
    g.strokeStyle = q.bag;
    g.lineWidth = 15;
    g.beginPath();
    g.moveTo(-56, 82);
    g.lineTo(-62, 210);
    g.moveTo(56, 82);
    g.lineTo(62, 210);
    g.stroke();
    g.strokeStyle = INK;
    g.lineWidth = 5;
  }
  // ears + head
  const sk = q.mask || (q.skull ? '#fffaf0' : q.skin);
  if (!q.mask)
    for (const s of [-1, 1]) {
      ell(g, s * 57, 6, 11, 15);
      F(sk);
    }
  g.beginPath();
  g.moveTo(-56, -14);
  g.quadraticCurveTo(-58, -64, 0, -64);
  g.quadraticCurveTo(58, -64, 56, -14);
  g.quadraticCurveTo(56, 40, 24, 62);
  g.quadraticCurveTo(0, 74, -24, 62);
  g.quadraticCurveTo(-56, 40, -56, -14);
  g.closePath();
  F(sk);
  g.save();
  g.clip();
  g.fillStyle = 'rgba(60,10,50,.13)';
  g.beginPath();
  g.moveTo(20, -70);
  g.quadraticCurveTo(34, 10, -10, 80);
  g.lineTo(80, 80);
  g.lineTo(80, -70);
  g.fill();
  if (q.burn) {
    g.fillStyle = 'rgba(226,54,44,.42)';
    ell(g, -28, 16, 19, 12);
    g.fill();
    ell(g, 28, 16, 19, 12);
    g.fill();
    ell(g, 0, 10, 10, 14);
    g.fill();
  }
  g.restore();
  const bl = t % 3.7 < 0.13,
    mo = talk ? 0.35 + 0.65 * Math.abs(Math.sin(t * 17)) : 0;
  if (q.mask) {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 6, -8);
      g.quadraticCurveTo(s * 26, -38, s * 50, -20);
      g.quadraticCurveTo(s * 44, 14, s * 12, 8);
      g.closePath();
      F(q.mask2);
      ell(g, s * 27, -8, 14, bl ? 1.5 : 9);
      F('#fff');
      if (!bl) {
        g.fillStyle = INK;
        circ(g, s * 25, -7, 5);
        g.fill();
      }
    }
    poly(g, [0, -62, 11, -34, 0, -22, -11, -34]);
    F(q.mask2);
    ell(g, 0, 36, 20, 10 + mo * 7);
    F(q.skin);
    ell(g, 0, 37, 11, 2 + mo * 8);
    g.fillStyle = '#5a1420';
    g.fill();
    g.fillStyle = '#8a5230';
    rr(g, -15, 23, 30, 5, 2);
    g.fill();
  } else if (q.skull) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        g.fillStyle = i % 2 ? '#ff2a85' : '#ffb800';
        circ(g, s * 24 + Math.cos(a) * 17, -6 + Math.sin(a) * 17, 6);
        g.fill();
      }
      circ(g, s * 24, -6, 15);
      g.fillStyle = INK;
      g.fill();
      g.fillStyle = '#fff';
      circ(g, s * 22, -8, 4);
      g.fill();
    }
    poly(g, [0, 10, 7, 24, -7, 24]);
    g.fillStyle = INK;
    g.fill();
    g.beginPath();
    g.moveTo(-26, 40);
    g.quadraticCurveTo(0, 52 + mo * 6, 26, 40);
    g.stroke();
    for (let i = -3; i < 4; i++) {
      g.beginPath();
      g.moveTo(i * 7, 38);
      g.lineTo(i * 7, 50 + mo * 5);
      g.stroke();
    }
  } else {
    const brow = q.stache || q.burn ? -3 : 0;
    for (const s of [-1, 1]) {
      ell(g, s * 23, -8, 12, bl ? 1.6 : 11);
      g.fillStyle = '#fff';
      g.fill();
      g.lineWidth = 3.5;
      g.stroke();
      if (!bl) {
        g.fillStyle = INK;
        circ(g, s * 22 + Math.sin(t * 0.8) * 2, -7, 5.4);
        g.fill();
        g.fillStyle = '#fff';
        circ(g, s * 22 + 2, -9, 1.8);
        g.fill();
      }
      g.strokeStyle = q.hs === 'bun' ? '#8f8f9c' : shade(q.hair || '#241a1c', -0.3);
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(s * 11, -26 + brow + (talk ? Math.sin(t * 9) * 2 : 0));
      g.lineTo(s * 36, -29 - brow);
      g.stroke();
      g.strokeStyle = INK;
      g.lineWidth = 5;
    }
    if (q.shades) {
      for (const s of [-1, 1]) {
        rr(g, s > 0 ? 4 : -44, -22, 40, 27, 9);
        F('#241726');
        g.fillStyle = 'rgba(255,140,90,.55)';
        poly(g, s > 0 ? [10, -18, 30, -18, 16, 0, 8, 0] : [-38, -18, -18, -18, -32, 0, -40, 0]);
        g.fill();
      }
      g.beginPath();
      g.moveTo(-5, -14);
      g.lineTo(5, -14);
      g.stroke();
    }
    if (q.hs === 'bun') {
      g.lineWidth = 3.5;
      for (const s of [-1, 1]) {
        circ(g, s * 23, -7, 18);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(-5, -8);
      g.lineTo(5, -8);
      g.stroke();
      g.lineWidth = 5;
    }
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-2, 0);
    g.quadraticCurveTo(12, 18, -3, 20);
    g.stroke();
    if (q.beard) {
      g.beginPath();
      g.moveTo(-54, 6);
      g.quadraticCurveTo(-34, 30, -20, 28);
      g.quadraticCurveTo(0, 20, 20, 28);
      g.quadraticCurveTo(34, 30, 54, 6);
      g.quadraticCurveTo(58, 70, 0, 92);
      g.quadraticCurveTo(-58, 70, -54, 6);
      F(q.beard);
    }
    ell(g, 0, 41, 16 + mo * 2, 3 + mo * 11);
    g.fillStyle = '#5a1420';
    g.fill();
    g.lineWidth = 3.5;
    g.stroke();
    if (mo > 0.3) {
      g.fillStyle = '#fff';
      rr(g, -10, 33 - mo * 3, 20, 5, 2);
      g.fill();
    } else if (L === 'cletus') {
      g.fillStyle = '#ffd166';
      g.fillRect(-4, 37, 6, 6);
    }
    g.lineWidth = 5;
    if (q.stache) {
      g.beginPath();
      g.moveTo(0, 25);
      g.quadraticCurveTo(-24, 17, -38, 37);
      g.quadraticCurveTo(-18, 39, 0, 33);
      g.quadraticCurveTo(18, 39, 38, 37);
      g.quadraticCurveTo(24, 17, 0, 25);
      F(q.stache);
    }
    const H = q.hair;
    if (q.hs === 'slick') {
      g.beginPath();
      g.moveTo(-58, -12);
      g.quadraticCurveTo(-68, -76, -6, -82);
      g.quadraticCurveTo(66, -86, 59, -14);
      g.quadraticCurveTo(50, -44, 26, -48);
      g.quadraticCurveTo(-24, -42, -46, -46);
      g.quadraticCurveTo(-54, -32, -58, -12);
      F(H);
    }
    if (q.hs === 'short' || q.hs === 'mullet' || q.hs === 'pony') {
      g.beginPath();
      g.moveTo(-59, -10);
      g.quadraticCurveTo(-68, -80, 0, -80);
      g.quadraticCurveTo(68, -80, 59, -10);
      g.quadraticCurveTo(48, -42, 0, -44);
      g.quadraticCurveTo(-48, -42, -59, -10);
      F(H);
    }
    if (q.hs === 'mop') {
      g.beginPath();
      g.moveTo(-62, -4);
      for (let i = 0; i < 9; i++) {
        const a = PI + (i / 8) * PI;
        g.quadraticCurveTo(
          Math.cos(a - 0.12) * 84,
          -26 + Math.sin(a - 0.12) * 66,
          Math.cos(a) * 68,
          -22 + Math.sin(a) * 56,
        );
      }
      g.quadraticCurveTo(40, -20, 22, -40);
      g.quadraticCurveTo(6, -18, -14, -40);
      g.quadraticCurveTo(-32, -18, -62, -4);
      F(H);
    }
    if (q.hs === 'bun') {
      circ(g, 0, -86, 24);
      F(H);
      g.beginPath();
      g.moveTo(-59, -8);
      g.quadraticCurveTo(-64, -78, 0, -78);
      g.quadraticCurveTo(64, -78, 59, -8);
      g.quadraticCurveTo(40, -48, 0, -52);
      g.quadraticCurveTo(-40, -48, -59, -8);
      F(H);
    }
    if (q.hs === 'long') {
      g.beginPath();
      g.moveTo(-61, 0);
      g.quadraticCurveTo(-68, -80, 0, -80);
      g.quadraticCurveTo(68, -80, 61, 0);
      g.quadraticCurveTo(48, -44, 8, -54);
      g.quadraticCurveTo(-46, -40, -61, 0);
      F(H);
    }
  }
  if (q.cap) {
    g.beginPath();
    g.moveTo(-61, -28);
    g.quadraticCurveTo(-62, -90, 0, -90);
    g.quadraticCurveTo(62, -90, 61, -28);
    g.closePath();
    F(q.cap);
    g.beginPath();
    g.moveTo(-66, -26);
    g.quadraticCurveTo(0, -54, 66, -26);
    g.quadraticCurveTo(0, -12, -66, -26);
    F(shade(q.cap, -0.25));
    g.font = '800 24px sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.fillText('¡A!', 0, -56);
  }
  const hc = q.hatc || '#f7eed8';
  if (q.hat === 'panama' || q.hat === 'cowboy' || q.hat === 'sombrero') {
    const w = q.hat === 'sombrero' ? 126 : 96;
    g.beginPath();
    g.moveTo(-w, -40);
    g.quadraticCurveTo(0, -74, w, -40);
    g.quadraticCurveTo(0, -20, -w, -40);
    F(hc);
    g.beginPath();
    g.moveTo(-50, -50);
    g.quadraticCurveTo(-52, -118, -14, -114);
    g.quadraticCurveTo(0, -104, 14, -114);
    g.quadraticCurveTo(52, -118, 50, -50);
    g.quadraticCurveTo(0, -62, -50, -50);
    F(hc);
    g.beginPath();
    g.moveTo(-50, -52);
    g.quadraticCurveTo(0, -64, 50, -52);
    g.lineTo(50, -66);
    g.quadraticCurveTo(0, -78, -50, -66);
    g.closePath();
    F(q.hat === 'sombrero' ? '#ffd166' : '#3a2a30');
  }
  if (q.hat === 'cop') {
    g.beginPath();
    g.moveTo(-66, -46);
    g.quadraticCurveTo(-78, -96, 0, -98);
    g.quadraticCurveTo(78, -96, 66, -46);
    g.closePath();
    F('#2c3a55');
    g.beginPath();
    g.moveTo(-60, -48);
    g.quadraticCurveTo(0, -34, 60, -48);
    g.quadraticCurveTo(0, -14, -60, -48);
    F('#0f131e');
    poly(g, [0, -86, 6, -74, 18, -74, 9, -65, 12, -53, 0, -60, -12, -53, -9, -65, -18, -74, -6, -74]);
    F('#ffd166');
  }
  if (q.hat === 'helmet') {
    g.beginPath();
    g.moveTo(-64, -20);
    g.quadraticCurveTo(-66, -92, 0, -92);
    g.quadraticCurveTo(66, -92, 64, -20);
    g.quadraticCurveTo(0, -40, -64, -20);
    F(hc);
  }
  if (q.flowers)
    for (let i = 0; i < 5; i++) {
      for (let k = 0; k < 5; k++) {
        const a = (k * TAU) / 5;
        circ(g, -48 + i * 24 + Math.cos(a) * 8, -64 - (i % 2) * 10 + Math.sin(a) * 8, 8);
        g.fillStyle = ['#ff2a85', '#ffb800', '#e4002b'][i % 3];
        g.fill();
      }
      circ(g, -48 + i * 24, -64 - (i % 2) * 10, 5);
      g.fillStyle = '#fff';
      g.fill();
    }
  if (q.iguana) {
    g.translate(74, 72 + Math.sin(t * 1.4) * 2);
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-50, 18);
    g.quadraticCurveTo(-20, -14, 20, -6);
    g.quadraticCurveTo(44, -22, 58, -6);
    g.quadraticCurveTo(60, 8, 36, 12);
    g.quadraticCurveTo(0, 34, -50, 18);
    F('#fdf6e3');
    for (let i = 0; i < 6; i++) {
      poly(g, [-30 + i * 10, -2 - i, -24 + i * 10, -16 - i, -18 + i * 10, -4 - i]);
      F('#ffb3c1');
    }
    circ(g, 44, -7, 4.5);
    F('#e4002b');
    if (t % 5 < 0.3) {
      g.strokeStyle = '#ff2a85';
      g.beginPath();
      g.moveTo(58, 0);
      g.lineTo(74, 4);
      g.stroke();
    }
  }
  g.restore();
}
function portrait2D(c, L, t, talk, bg) {
  const g = c.getContext('2d'),
    w = c.width,
    h = c.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = bg || '#ffd98a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.28)';
  for (let i = 0; i < 16; i += 2) {
    g.beginPath();
    g.moveTo(w / 2, h * 0.5);
    g.arc(w / 2, h * 0.5, w * 1.3, (i * TAU) / 16 + t * 0.1, ((i + 1) * TAU) / 16 + t * 0.1);
    g.fill();
  }
  const s = Math.min(w / 250, h / 250);
  g.translate(w / 2, h * 0.5);
  g.scale(s, s);
  drawBust(g, L, t, talk);
}
