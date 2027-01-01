'use strict';
/* =====================================================================
   11 PEOPLE: skinned, procedurally sculpted characters + animation
   Modelled in metres facing +Z, 1.8 m tall, then scaled by U.
   ===================================================================== */
const BN = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'jaw',
  'armL',
  'foreL',
  'handL',
  'armR',
  'foreR',
  'handR',
  'thighL',
  'shinL',
  'footL',
  'thighR',
  'shinR',
  'footR',
];
const BI = {};
BN.forEach((b, i) => (BI[b] = i));
const BP = {
  hips: [0, 0.96, 0],
  spine: [0, 1.08, 0],
  chest: [0, 1.27, 0],
  neck: [0, 1.5, -0.01],
  head: [0, 1.58, 0],
  jaw: [0, 1.625, 0.01],
  armL: [0.185, 1.43, -0.01],
  foreL: [0.225, 1.155, -0.01],
  handL: [0.245, 0.9, 0.01],
  armR: [-0.185, 1.43, -0.01],
  foreR: [-0.225, 1.155, -0.01],
  handR: [-0.245, 0.9, 0.01],
  thighL: [0.092, 0.93, 0],
  shinL: [0.1, 0.5, 0.005],
  footL: [0.102, 0.085, -0.01],
  thighR: [-0.092, 0.93, 0],
  shinR: [-0.1, 0.5, 0.005],
  footR: [-0.102, 0.085, -0.01],
};
const BPAR = {
  spine: 'hips',
  chest: 'spine',
  neck: 'chest',
  head: 'neck',
  jaw: 'head',
  armL: 'chest',
  foreL: 'armL',
  handL: 'foreL',
  armR: 'chest',
  foreR: 'armR',
  handR: 'foreR',
  thighL: 'hips',
  shinL: 'thighL',
  footL: 'shinL',
  thighR: 'hips',
  shinR: 'thighR',
  footR: 'shinR',
};
const W1 = (...a) => {
  const o = [];
  for (let i = 0; i < a.length; i += 2) o.push([BI[a[i]], a[i + 1]]);
  return o;
};
/* sculpted head surface: t = angle from front (+Z) toward character left, f = height 0..1 */
const gs = (d, s) => Math.exp((-d * d) / (2 * s * s));
function headPt(t, y, o, k = 1) {
  // y in metres relative to head centre (-.125 chin .. +.125 crown)
  const q = clamp(y / 0.124, -1, 1),
    up = q > 0;
  let r = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(q), up ? 2.3 : 2.7)));
  const fr = Math.cos(t),
    sd = Math.sin(t);
  let hx = 0.0765 * r,
    hz = (fr > 0 ? 0.092 : 0.1) * r;
  if (q < -0.05) {
    const j = smooth(-0.05, -1, q);
    hx *= 1 - 0.2 * j * (o.jaw || 1);
    if (fr > 0) hz *= 1 + 0.05 * j;
    else hz *= 1 - 0.42 * j;
  }
  if (q > 0.2 && fr < 0) hz *= 1.05;
  let x = sd * hx,
    z = fr * hz;
  if (fr > 0.1) {
    const w = smooth(0.1, 0.75, fr),
      ax = Math.abs(x);
    let d = 0;
    d += 0.0075 * gs(y - 0.036, 0.011) * gs(ax - 0.026, 0.024) * (o.brow || 1);
    d -= 0.0135 * gs(y - 0.012, 0.0125) * gs(ax - 0.0315, 0.0165);
    d -= 0.004 * gs(y - 0.02, 0.02) * gs(ax, 0.008);
    d += 0.0068 * gs(y + 0.022, 0.017) * gs(ax - 0.043, 0.016) * (o.cheek || 1);
    d -= 0.004 * gs(y + 0.05, 0.018) * gs(ax - 0.042, 0.013);
    d += 0.0105 * gs(y + 0.099, 0.017) * gs(ax, 0.021) * (o.chin || 1);
    d -= 0.0045 * gs(y + 0.081, 0.0065) * gs(ax, 0.024);
    d += 0.0062 * gs(y + 0.0605, 0.0052) * gs(ax, 0.019) * (o.lip || 1);
    d += 0.0068 * gs(y + 0.0705, 0.0055) * gs(ax, 0.017) * (o.lip || 1);
    d -= 0.0035 * gs(y + 0.0655, 0.0028) * gs(ax, 0.022);
    d -= 0.0025 * gs(y + 0.05, 0.007) * gs(ax, 0.005);
    z += d * w;
  }
  return [x * k, y * k, z * k];
}
function noseRows(o) {
  const L = o.nose || 1,
    rows = [];
  const pf = [
    [0.031, 0.0895, 0.0052],
    [0.02, 0.093, 0.0062],
    [0.006, 0.0995, 0.0068],
    [-0.008, 0.107, 0.0078],
    [-0.019, 0.1145, 0.0108],
    [-0.0265, 0.115, 0.0142],
    [-0.032, 0.108, 0.0138],
    [-0.0355, 0.096, 0.0105],
  ];
  for (const [y, z, w] of pf) {
    const row = [];
    for (let i = 0; i <= 8; i++) {
      const u = (i / 8) * 2 - 1,
        b = Math.cos((u * PI) / 2);
      row.push([
        u * w * L * 1.35,
        y,
        lerp(0.083, z * 1 + (L - 1) * 0.012 * (z > 0.1 ? 1 : 0), Math.pow(b, 0.8)),
        0.5,
        0.5,
      ]);
    }
    rows.push(row);
  }
  return rows;
}
/* per-look atlas: head | torso | legs | plain cloth | skin | hair */
const AR = {
  head: [0, 0.5, 0.5, 0.5],
  torso: [0.5, 0.5, 0.5, 0.5],
  legs: [0, 0.25, 0.5, 0.25],
  cloth: [0.5, 0.25, 0.25, 0.25],
  skin: [0.75, 0.25, 0.25, 0.25],
  hair: [0, 0, 0.5, 0.25],
  sleeve: [0.5, 0, 0.5, 0.25],
};
function lookAtlas(q, L) {
  const S = 1024,
    c = mk(S, S),
    g = c.getContext('2d');
  let sd = 0;
  for (const k of L) sd = (sd * 31 + k.charCodeAt(0)) | 0;
  const r = mulberry(sd);
  const TX = (t, x, y) => {
    g.save();
    g.translate(x, y);
    g.scale(-1, 1);
    g.fillText(t, 0, 0);
    g.restore();
  };
  const reg = (n, f) => {
    const a = AR[n],
      x = a[0] * S,
      y = (1 - a[1] - a[3]) * S,
      w = a[2] * S,
      h = a[3] * S;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    f(w, h);
    g.restore();
  };
  const sk = q.skull ? '#efe9dc' : shade(q.skin || '#b8764a', -0.05),
    old = q.hs === 'bun' || L === 'chente';
  // HEAD: u = angle/(2pi)+.5 (front in the middle), v = height
  reg('head', (w, h) => {
    g.fillStyle = q.mask || sk;
    g.fillRect(0, 0, w, h);
    const X = (xm) => w / 2 + (Math.atan2(xm, 0.09) / TAU) * w,
      Y = (y) => h * (1 - (y + 0.125) / 0.25),
      M = w / TAU / 0.09;
    if (!q.mask) {
      blotch(g, 0, 0, w, h, 16, 'rgba(150,50,30,.04)', r);
      blotch(g, 0, 0, w, h, 12, 'rgba(60,30,20,.03)', r);
    }
    const soft = (x, y, rx, ry, col) => {
      g.save();
      g.translate(X(x), Y(y));
      g.scale(rx * M, (ry * h) / 0.25);
      const k = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      k.addColorStop(0, col);
      k.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = k;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    };
    if (!q.mask) {
      for (const s of [-1, 1]) {
        soft(s * 0.045, -0.022, 0.03, 0.022, q.burn ? 'rgba(205,45,30,.55)' : 'rgba(190,70,50,.24)');
        soft(s * 0.031, 0.012, 0.026, 0.017, 'rgba(60,25,20,.34)');
        soft(s * 0.031, -0.004, 0.02, 0.008, 'rgba(70,35,45,.2)');
      }
      soft(0, -0.022, 0.018, 0.016, q.burn ? 'rgba(210,45,30,.6)' : 'rgba(190,70,50,.22)');
      if (q.burn) {
        soft(0, 0.07, 0.09, 0.035, 'rgba(210,50,35,.5)');
      }
      soft(0, -0.12, 0.09, 0.03, 'rgba(40,15,15,.35)');
    }
    if (q.skull) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * TAU;
          g.fillStyle = i % 2 ? '#d11d6b' : '#e8a21d';
          ell(g, X(s * 0.0315) + Math.cos(a) * 0.021 * M, Y(0.012) + (Math.sin(a) * 0.0205 * h) / 0.25, 7, 7);
          g.fill();
        }
        g.fillStyle = '#15101a';
        ell(g, X(s * 0.0315), Y(0.012), 0.0185 * M, (0.017 * h) / 0.25);
        g.fill();
      }
      g.fillStyle = '#15101a';
      poly(g, [X(0), Y(-0.012), X(0.01), Y(-0.036), X(-0.01), Y(-0.036)]);
      g.fill();
      g.strokeStyle = '#15101a';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(X(-0.045), Y(-0.062));
      g.lineTo(X(0.045), Y(-0.062));
      g.stroke();
      g.lineWidth = 2.4;
      for (let i = -6; i < 7; i++) {
        g.beginPath();
        g.moveTo(X(i * 0.0065), Y(-0.053));
        g.lineTo(X(i * 0.0065), Y(-0.073));
        g.stroke();
      }
      g.fillStyle = '#17807c';
      for (let i = -2; i < 3; i++) {
        circ(g, X(i * 0.016), Y(0.082 - Math.abs(i) * 0.006), 6);
        g.fill();
      }
    } else if (q.mask) {
      g.fillStyle = q.mask2;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(X(s * 0.006), Y(0.016));
        g.quadraticCurveTo(X(s * 0.035), Y(0.052), X(s * 0.068), Y(0.034));
        g.quadraticCurveTo(X(s * 0.058), Y(-0.012), X(s * 0.012), Y(-0.006));
        g.fill();
        g.fillStyle = q.skin;
        ell(g, X(s * 0.0315), Y(0.012), 0.0175 * M, (0.0125 * h) / 0.25);
        g.fill();
        g.fillStyle = q.mask2;
      }
      poly(g, [X(0), Y(0.12), X(0.02), Y(0.07), X(0), Y(0.035), X(-0.02), Y(0.07)]);
      g.fill();
      g.fillStyle = q.skin;
      ell(g, X(0), Y(-0.066), 0.03 * M, (0.02 * h) / 0.25);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,.75)';
      g.lineWidth = 3;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(X(s * 0.068), Y(0.1));
        g.lineTo(X(s * 0.075), Y(-0.1));
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,.35)';
      for (let i = 0; i < 9; i++) g.fillRect(4, h * (i / 9), w * 0.02, 8);
    }
    if (!q.skull) {
      // lids, lashes, lips
      for (const s of [-1, 1]) {
        g.strokeStyle = 'rgba(30,12,10,.85)';
        g.lineWidth = old ? 2.4 : 3.4;
        g.beginPath();
        g.moveTo(X(s * 0.0175), Y(0.0105));
        g.quadraticCurveTo(X(s * 0.031), Y(0.0245), X(s * 0.0465), Y(0.0115));
        g.stroke();
        g.strokeStyle = 'rgba(50,20,15,.4)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(X(s * 0.018), Y(0.017));
        g.quadraticCurveTo(X(s * 0.031), Y(0.031), X(s * 0.048), Y(0.018));
        g.stroke();
        if (old) {
          for (let i = 0; i < 4; i++) {
            g.strokeStyle = 'rgba(60,25,15,.3)';
            g.beginPath();
            g.moveTo(X(s * 0.05), Y(0.012 - i * 0.003));
            g.lineTo(X(s * 0.066), Y(0.026 - i * 0.014));
            g.stroke();
          }
          g.beginPath();
          g.moveTo(X(s * 0.02), Y(-0.03));
          g.quadraticCurveTo(X(s * 0.04), Y(-0.045), X(s * 0.036), Y(-0.068));
          g.lineWidth = 2.6;
          g.stroke();
        }
        if (!q.mask) {
          const B = q.hs === 'bun' ? '#8f8a88' : shade(q.stache || q.hair || '#241a1c', -0.35);
          g.strokeStyle = B;
          g.lineCap = 'round';
          for (let i = 0; i < 34; i++) {
            const u = i / 33,
              x = lerp(0.013, 0.055, u),
              y = 0.036 + Math.sin(u * PI) * 0.006 - (u > 0.7 ? (u - 0.7) * 0.022 : 0);
            g.lineWidth = 1.9;
            g.globalAlpha = 0.85;
            g.beginPath();
            g.moveTo(X(s * x), Y(y - 0.0035));
            g.lineTo(X(s * (x + 0.0045)), Y(y + 0.0035));
            g.stroke();
          }
          g.globalAlpha = 1;
        }
      }
      const lip = q.dress ? 'rgba(170,40,50,.8)' : 'rgba(150,62,52,.58)';
      g.fillStyle = lip;
      g.beginPath();
      g.moveTo(X(-0.0255), Y(-0.0655));
      g.quadraticCurveTo(X(-0.01), Y(-0.055), X(0), Y(-0.0585));
      g.quadraticCurveTo(X(0.01), Y(-0.055), X(0.0255), Y(-0.0655));
      g.quadraticCurveTo(X(0), Y(-0.0815), X(-0.0255), Y(-0.0655));
      g.fill();
      g.strokeStyle = 'rgba(50,10,12,.85)';
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(X(-0.0265), Y(-0.0655));
      g.quadraticCurveTo(X(0), Y(-0.068), X(0.0265), Y(-0.0655));
      g.stroke();
      if (!q.mask && !q.dress && !old) {
        const den = q.beard ? 0.5 : q.stache ? 0.32 : L === 'brad' ? 0.1 : 0.22;
        for (let i = 0; i < 5200; i++) {
          const x = (r() - 0.5) * 0.17,
            y = -0.125 + r() * 0.085;
          const m = gs(y + 0.066, 0.012) * gs(x, 0.02);
          if (Math.abs(x) < 0.045 && y > -0.045) continue;
          if (r() < m * 1.4) continue;
          g.fillStyle = `rgba(${q.hair === '#e8c36a' ? '120,85,40' : '30,20,20'},${den * r()})`;
          g.fillRect(X(x), Y(y), 1.6, 2.4);
        }
      }
    }
    speckle(g, 0, 0, w, h, 5200, 0.07, 0.06, r);
  });
  // TORSO: u wraps (0/1 = left side ... front centre at u=.25), v up
  reg('torso', (w, h) => {
    const cl = q.tank || q.jacket || q.dress || q.shirt || '#888';
    g.fillStyle = cl;
    g.fillRect(0, 0, w, h);
    const F = 0.25 * w,
      B = 0.75 * w;
    if (q.pat === 'hawaii') {
      const fl = L === 'brad' ? ['#fff3c4', '#ff6f7f', '#ffd24a'] : ['#ff7a3c', '#1f9fa8', '#fff'];
      for (let i = 0; i < 46; i++) {
        const x = r() * w,
          y = r() * h,
          R = 10 + r() * 13;
        if (i % 2) {
          g.save();
          g.translate(x, y);
          g.rotate(r() * TAU);
          g.fillStyle = shade('#1f7a4d', (r() - 0.5) * 0.4);
          for (let k = -3; k < 4; k++) {
            g.beginPath();
            g.moveTo(0, 0);
            g.quadraticCurveTo(k * 6, -R * 0.9, k * 11, -R * 1.9 + Math.abs(k) * 5);
            g.quadraticCurveTo(k * 5, -R * 0.7, 0, 0);
            g.fill();
          }
          g.restore();
        } else {
          const col = pick(fl);
          for (let k = 0; k < 5; k++) {
            const a = (k * TAU) / 5 + i;
            g.fillStyle = shade(col, (r() - 0.5) * 0.2);
            ell(g, x + Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.62, R * 0.56, R * 0.4, a);
            g.fill();
          }
          g.fillStyle = '#d8452b';
          circ(g, x, y, R * 0.2);
          g.fill();
        }
      }
    } else if (L === 'kyle') {
      g.fillStyle = '#fff';
      g.font = '800 40px "Trebuchet MS",sans-serif';
      g.textAlign = 'center';
      TX('¡Ándale!', F, h * 0.36);
      g.fillStyle = 'rgba(255,255,255,.9)';
      g.fillRect(0, h * 0.86, w, 9);
    } else if (q.bones) {
      g.strokeStyle = q.bones;
      g.lineWidth = 9;
      g.lineCap = 'round';
      for (let i = 0; i < 5; i++)
        for (const C of [F, B]) {
          g.beginPath();
          g.moveTo(C - 62, h * (0.24 + i * 0.1) + 10);
          g.quadraticCurveTo(C, h * (0.2 + i * 0.1), C + 62, h * (0.24 + i * 0.1) + 10);
          g.stroke();
        }
      g.lineWidth = 13;
      for (const C of [F, B]) {
        g.beginPath();
        g.moveTo(C, h * 0.14);
        g.lineTo(C, h * 0.94);
        g.stroke();
      }
    } else if (L.startsWith('civ') && !q.dress) {
      const k = r();
      if (k < 0.35) {
        g.fillStyle = 'rgba(255,255,255,.35)';
        for (let y = 20; y < h; y += 46) g.fillRect(0, y, w, 16);
      } else if (k < 0.6) {
        for (let x = 0; x < w; x += 34) {
          g.fillStyle = 'rgba(20,20,40,.22)';
          g.fillRect(x, 0, 12, h);
        }
        for (let y = 0; y < h; y += 34) {
          g.fillStyle = 'rgba(20,20,40,.22)';
          g.fillRect(0, y, w, 12);
        }
      }
    } else if (q.dress && !q.apron && !q.skull) {
      for (let i = 0; i < 70; i++) {
        g.fillStyle = pick(['rgba(255,255,255,.7)', 'rgba(255,220,90,.7)', 'rgba(20,40,90,.4)']);
        circ(g, r() * w, r() * h, 4 + r() * 5);
        g.fill();
      }
    }
    if (q.tank) {
      g.fillStyle = q.skin;
      for (const C of [0, 0.5, 1]) {
        ell(g, C * w, h * 0.12, w * 0.085, h * 0.2);
        g.fill();
      }
      ell(g, F, h * 0.02, w * 0.075, h * 0.14);
      g.fill();
      ell(g, B, h * 0.02, w * 0.06, h * 0.1);
      g.fill();
      blotch(g, 0, 0, w, h, 8, 'rgba(120,90,40,.25)', r);
    }
    if (q.jacket) {
      g.fillStyle = '#f3f3f0';
      poly(g, [F - 34, 0, F + 34, 0, F + 6, h * 0.55, F - 6, h * 0.55]);
      g.fill();
      g.fillStyle = '#b8322a';
      poly(g, [F - 9, h * 0.06, F + 9, h * 0.06, F + 13, h * 0.4, F, h * 0.5, F - 13, h * 0.4]);
      g.fill();
      g.strokeStyle = 'rgba(60,50,40,.55)';
      g.lineWidth = 4;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(F + s * 34, 0);
        g.lineTo(F + s * 62, h * 0.16);
        g.lineTo(F + s * 44, h * 0.21);
        g.lineTo(F + s * 6, h * 0.55);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(F, h * 0.55);
      g.lineTo(F, h);
      g.stroke();
      for (const y of [0.6, 0.72]) {
        g.fillStyle = '#5a4a3a';
        circ(g, F + 8, h * y, 5);
        g.fill();
      }
      g.fillStyle = '#c23b2f';
      poly(g, [F + 58, h * 0.26, F + 80, h * 0.24, F + 76, h * 0.2, F + 66, h * 0.23, F + 60, h * 0.19]);
      g.fill();
    } else if (
      (!q.tank && !q.dress && !q.pat && L !== 'kyle' && !q.bones && !(L === 'beto' || L === 'luchador')) ||
      q.pat === 'hawaii'
    ) {
      g.strokeStyle = 'rgba(0,0,0,.32)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(F, 0);
      g.lineTo(F, h);
      g.stroke();
      for (let y = 0.12; y < 0.95; y += 0.135) {
        g.fillStyle = 'rgba(245,240,225,.95)';
        circ(g, F + 5, h * y, 4.4);
        g.fill();
      }
      for (const s of [-1, 1]) {
        g.strokeStyle = 'rgba(0,0,0,.2)';
        g.strokeRect(F + s * 44 - 20, h * 0.28, 40, 44);
      }
    }
    if (q.tie) {
      g.fillStyle = '#e8c766';
      for (let i = 0; i < 6; i++)
        for (const s of [-1, 1]) {
          circ(g, F + s * 30, h * (0.2 + i * 0.11), 6);
          g.fill();
          g.fillRect(F + s * 30 - (s > 0 ? 0 : 18), h * (0.2 + i * 0.11) - 2, 18, 4);
        }
      g.fillStyle = '#fff';
      poly(g, [F - 24, 0, F + 24, 0, F + 12, h * 0.7, F - 12, h * 0.7]);
      g.fill();
    }
    if (L.startsWith('cop') || L === 'morales') {
      g.fillStyle = '#e8c766';
      poly(g, [F + 40, h * 0.24, F + 56, h * 0.24, F + 54, h * 0.34, F + 48, h * 0.38, F + 42, h * 0.34]);
      g.fill();
      g.fillStyle = '#fff';
      g.font = '800 34px "Trebuchet MS",sans-serif';
      g.textAlign = 'center';
      TX(L === 'cop1' ? 'POLICÍA' : L === 'cop3' ? 'EJÉRCITO' : 'FEDERAL', B, h * 0.32);
    }
    if (L === 'beto') {
      g.fillStyle = '#ffd60a';
      g.font = '900 120px Georgia,serif';
      g.textAlign = 'center';
      TX('B', F, h * 0.5);
    }
    // fabric folds
    for (let i = 0; i < 26; i++) {
      const x = r() * w,
        y = h * (0.3 + r() * 0.7),
        l = 60 + r() * 120;
      const k = g.createLinearGradient(x - 9, 0, x + 9, 0);
      k.addColorStop(0, 'rgba(0,0,0,0)');
      k.addColorStop(0.4, 'rgba(0,0,0,.16)');
      k.addColorStop(0.6, 'rgba(255,255,255,.12)');
      k.addColorStop(1, 'rgba(0,0,0,0)');
      g.save();
      g.translate(x, y);
      g.rotate((r() - 0.5) * 0.8);
      g.fillStyle = k;
      g.translate(-x, -y);
      g.fillRect(x - 9, y - l / 2, 18, l);
      g.restore();
    }
    const k = g.createLinearGradient(0, 0, 0, h);
    k.addColorStop(0, 'rgba(0,0,0,0)');
    k.addColorStop(1, 'rgba(0,0,0,.22)');
    g.fillStyle = k;
    g.fillRect(0, 0, w, h);
    speckle(g, 0, 0, w, h, 4600, 0.07, 0.06, r);
  });
  const weave = (n, col, denim) =>
    reg(n, (w, h) => {
      g.fillStyle = col;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < (denim ? 34 : 18); i++) {
        const x = r() * w,
          y = r() * h;
        g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.09)';
        ell(g, x, y, 10 + r() * 40, 4 + r() * 14, r() * 3);
        g.fill();
      }
      if (denim) {
        g.strokeStyle = 'rgba(220,180,110,.5)';
        g.lineWidth = 2;
        for (const x of [0.02, 0.52]) {
          g.beginPath();
          g.moveTo(w * x, 0);
          g.lineTo(w * x, h);
          g.stroke();
        }
      }
      speckle(g, 0, 0, w, h, 3200, 0.12, 0.1, r);
    });
  weave('legs', q.pants || '#333', 1);
  weave('cloth', '#ffffff');
  weave('sleeve', q.jacket || q.dress || q.shirt || '#888');
  if (q.pat === 'hawaii')
    reg('sleeve', (w, h) => {
      for (let i = 0; i < 30; i++) {
        const x = r() * w,
          y = r() * h;
        g.fillStyle = pick(['#fff3c4', '#ff6f7f', '#ffd24a', '#1f7a4d']);
        for (let k = 0; k < 5; k++) {
          const a = (k * TAU) / 5 + i;
          ell(g, x + Math.cos(a) * 9, y + Math.sin(a) * 9, 8, 5, a);
          g.fill();
        }
      }
    });
  reg('skin', (w, h) => {
    g.fillStyle = L === 'skeleton' || q.skull ? '#e0d8c8' : shade(q.skin || '#b8764a', -0.1);
    g.fillRect(0, 0, w, h);
    blotch(g, 0, 0, w, h, 12, q.burn ? 'rgba(200,50,35,.28)' : 'rgba(140,50,30,.1)', r);
    if (L === 'cletus') {
      g.strokeStyle = 'rgba(30,60,80,.65)';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(w * 0.2, h * 0.3);
      g.bezierCurveTo(w * 0.4, h * 0.1, w * 0.5, h * 0.6, w * 0.8, h * 0.3);
      g.stroke();
      g.font = '800 34px Georgia';
      g.fillStyle = 'rgba(30,60,80,.7)';
      TX('GATOR', w * 0.72, h * 0.62);
    }
    speckle(g, 0, 0, w, h, 2200, 0.07, 0.05, r);
  });
  reg('hair', (w, h) => {
    const H = q.hair || '#241a1c';
    g.fillStyle = H;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      const x = r() * w,
        l = h * (0.3 + r() * 0.7);
      g.strokeStyle = shade(H, (r() - 0.55) * 0.7);
      g.globalAlpha = 0.55;
      g.lineWidth = 0.8 + r() * 1.8;
      g.beginPath();
      const y = r() * h;
      g.moveTo(x, y);
      g.quadraticCurveTo(x + r() * 10 - 5, y + l / 2, x + r() * 14 - 7, y + l);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  return c;
}
function personGeo(q, L) {
  const b = new GB();
  b.skin(W1('hips', 1));
  const R = (k) => {
      b.uvr = AR[k];
      b.color(WHITE);
    },
    big = q.big ? 1.14 : 1,
    fem = !!q.dress || ['long', 'bun', 'pony'].includes(q.hs),
    old = q.hs === 'bun';
  const bt =
    (L === 'brad'
      ? 1.06
      : L === 'chente'
        ? 1.12
        : L === 'morales'
          ? 1.14
          : L === 'abuela'
            ? 1.12
            : L === 'cletus'
              ? 1.02
              : 1) * big;
  const sg = 28;
  // --- legs: skin or trousers
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R',
      th = 'thigh' + S,
      sh = 'shin' + S,
      ft = 'foot' + S,
      x = 0.092 * s;
    const w = [
      W1('hips', 0.55, th, 0.45),
      W1(th, 0.85, 'hips', 0.15),
      W1(th, 1),
      W1(th, 0.75, sh, 0.25),
      W1(th, 0.5, sh, 0.5),
      W1(sh, 0.8, th, 0.2),
      W1(sh, 1),
      W1(sh, 1),
      W1(sh, 0.7, ft, 0.3),
    ];
    const mkLeg = (k, add, y1, o = {}) => {
      R(k);
      const Y = [0.955, 0.84, 0.7, 0.56, 0.5, 0.44, 0.32, 0.19, 0.09],
        rr2 = [0.06, 0.083, 0.075, 0.06, 0.0565, 0.055, 0.0575, 0.045, 0.037];
      const rings = [];
      for (let i = 0; i < 9; i++) {
        if (Y[i] < y1 - 0.001) break;
        const f = 1 - i / 9;
        rings.push({
          c: [x + s * 0.012 * (i / 8) - (i < 2 ? s * 0.012 : 0), Y[i], i > 5 && i < 8 ? -0.008 : 0],
          rx: rr2[i] * big * (fem ? 0.94 : 1) + add * (o.fl ? 1 + i * 0.06 : 1),
          rz: rr2[i] * 1.06 * big + add,
          w: w[i],
        });
      }
      if (y1 > 0.1 && rings[rings.length - 1].c[1] > y1) {
        const l = rings[rings.length - 1];
        rings.push({
          c: [x + s * 0.008, y1, 0],
          rx: l.rx + (o.open ? 0.012 : 0),
          rz: l.rz + (o.open ? 0.012 : 0),
          w: y1 > 0.55 ? W1(th, 1) : l.w,
        });
      }
      b.loft(rings, 22, { w: 1 });
    };
    if (q.dress) {
      mkLeg('skin', 0, 0.09);
    } else if (q.shorts) {
      mkLeg('skin', 0, 0.09);
      mkLeg('legs', 0.022, 0.52, { open: 1 });
    } else mkLeg('legs', 0.014, 0.09, { fl: 1 });
    // shoes
    b.uvr = AR.cloth;
    const sc = q.shorts
      ? L === 'cletus'
        ? '#5a4632'
        : '#c9b48a'
      : L.startsWith('cop') || L === 'heavy' || L === 'morales'
        ? '#1b1a1c'
        : L === 'kyle'
          ? '#e9e9e6'
          : q.jacket
            ? '#f1ece0'
            : q.dress
              ? '#4a2f2f'
              : '#3b2a22';
    b.color(sc);
    b.skin(W1(ft, 1));
    const fx = 0.106 * s;
    if (q.shorts && L !== 'kyle') {
      b.rbox(fx, 0.012, 0.045, 0.092, 0.024, 0.27, 0.5, 7);
      R('skin');
      b.loft(
        [
          { c: [fx, 0.1, -0.02], rx: 0.036, rz: 0.042, w: W1(ft, 1) },
          { c: [fx, 0.06, 0], rx: 0.04, rz: 0.07, w: W1(ft, 1) },
          { c: [fx, 0.03, 0.045], rx: 0.042, rz: 0.118, w: W1(ft, 1) },
        ],
        12,
        { w: 1, cap: 1 },
      );
      b.uvr = AR.cloth;
      b.color('#8a5a3a');
      b.tube(
        [
          [fx - 0.044, 0.03, 0.06],
          [fx, 0.072, 0.075],
          [fx + 0.044, 0.03, 0.06],
        ],
        0.011,
        6,
      );
    } else {
      b.loft(
        [
          { c: [fx, 0.12, -0.015], rx: 0.046, rz: 0.052, w: W1(sh, 0.4, ft, 0.6) },
          { c: [fx, 0.075, -0.005], rx: 0.047, rz: 0.072, w: W1(ft, 1) },
          { c: [fx, 0.048, 0.04], rx: 0.05, rz: 0.125, w: W1(ft, 1) },
          { c: [fx, 0.022, 0.045], rx: 0.052, rz: 0.135, w: W1(ft, 1) },
        ],
        14,
        { w: 1, cap: 1 },
      );
      b.color(L === 'kyle' ? '#2ecc71' : '#15120f');
      b.rbox(fx, 0.012, 0.045, 0.106, 0.026, 0.275, 0.45, 7);
    }
  }
  // --- pelvis
  if (!q.dress) {
    R('legs');
    b.loft(
      [
        { c: [0, 0.85, 0], rx: 0.09 * big, rz: 0.09 * big, w: W1('hips', 1) },
        { c: [0, 0.9, 0], rx: 0.158 * bt, rz: 0.122 * bt, e: 0.9, w: W1('hips', 0.8, 'thighL', 0.1, 'thighR', 0.1) },
        { c: [0, 0.98, 0], rx: 0.162 * bt, rz: 0.118 * bt, e: 0.9, w: W1('hips', 1) },
        { c: [0, 1.05, 0], rx: 0.153 * bt, rz: 0.112 * bt, w: W1('hips', 0.6, 'spine', 0.4) },
      ],
      sg,
      { w: 1 },
    );
    b.uvr = AR.cloth;
    b.color(L === 'cletus' ? '#4a3018' : '#241c18');
    b.skin(W1('hips', 0.8, 'spine', 0.2));
    b.loft(
      [
        { c: [0, 1.022, 0], rx: 0.164 * bt, rz: 0.12 * bt },
        { c: [0, 1.055, 0], rx: 0.163 * bt, rz: 0.119 * bt },
      ],
      sg,
    );
    b.color('#c9a24a');
    b.box(0, 1.038, 0.121 * bt, 0.044, 0.034, 0.01);
  }
  // --- torso
  const belly = L === 'chente' || L === 'morales' ? 0.03 : L === 'cletus' ? 0.016 : L === 'abuela' ? 0.03 : 0,
    un = q.pat === 'hawaii' || q.jacket || L === 'kyle' || (!q.tank && !L.startsWith('cop') && !q.vest && !q.mask);
  const y0 = un ? 0.9 : 1.0;
  R(q.mask && L === 'luchador' ? 'skin' : 'torso');
  const tr = [
    {
      c: [0, y0, 0],
      rx: 0.168 * bt + (un ? 0.012 : 0),
      rz: 0.128 * bt + (un ? 0.012 : 0) + belly * 0.7,
      e: 0.92,
      w: W1('hips', 0.9, 'spine', 0.1),
    },
    {
      c: [0, 1.03, 0.003],
      rx: 0.16 * bt + (un ? 0.008 : 0),
      rz: 0.122 * bt + belly,
      e: 0.92,
      w: W1('hips', 0.45, 'spine', 0.55),
    },
    {
      c: [0, 1.12, 0.004],
      rx: (fem ? 0.137 : 0.153) * bt,
      rz: 0.114 * bt + belly,
      e: 0.92,
      w: W1('spine', 0.75, 'hips', 0.25),
    },
    {
      c: [0, 1.21, 0.004],
      rx: (fem ? 0.148 : 0.165) * bt,
      rz: 0.12 * bt + belly * 0.5,
      e: 0.92,
      w: W1('spine', 0.5, 'chest', 0.5),
    },
    {
      c: [0, 1.3, 0.006],
      rx: (fem ? 0.16 : 0.182) * bt,
      rz: 0.128 * bt + (fem ? 0.018 : 0),
      rb: 0.115 * bt,
      e: 0.92,
      w: W1('chest', 0.9, 'spine', 0.1),
    },
    { c: [0, 1.375, 0.002], rx: (fem ? 0.165 : 0.19) * bt, rz: 0.12 * bt, rb: 0.114 * bt, e: 0.9, w: W1('chest', 1) },
    { c: [0, 1.435, -0.006], rx: (fem ? 0.15 : 0.17) * bt, rz: 0.096 * bt, rb: 0.1 * bt, e: 0.95, w: W1('chest', 1) },
    { c: [0, 1.478, -0.01], rx: 0.112 * bt, rz: 0.076, rb: 0.082, w: W1('chest', 0.8, 'neck', 0.2) },
    { c: [0, 1.503, -0.01], rx: 0.066, rz: 0.062, w: W1('chest', 0.5, 'neck', 0.5) },
  ];
  b.loft(tr, 24, { w: 1 });
  if (q.vest) {
    b.uvr = AR.cloth;
    b.color(q.vest);
    b.loft(
      tr
        .slice(2, 7)
        .map((r, i) => ({ ...r, rx: r.rx + 0.02 - (i > 3 ? 0.03 : 0), rz: r.rz + 0.026, rb: (r.rb || r.rz) + 0.024 })),
      22,
      { w: 1, cap: 1 },
    );
    b.skin(W1('chest', 1));
    b.color(shade(q.vest, -0.35));
    for (const x of [-0.085, 0, 0.085]) b.rbox(x * bt, 1.17, 0.155 * bt, 0.07, 0.09, 0.035, 0.4, 5);
  }
  if (q.dress) {
    R('torso');
    b.loft(
      [
        { c: [0, 1.06, 0], rx: 0.158 * bt, rz: 0.122 * bt + belly, w: W1('hips', 0.8, 'spine', 0.2) },
        { c: [0, 0.94, 0], rx: 0.19 * bt, rz: 0.155 * bt, w: W1('hips', 1) },
        { c: [0, 0.78, 0], rx: 0.215 * bt, rz: 0.185 * bt, w: W1('hips', 0.6, 'thighL', 0.2, 'thighR', 0.2) },
        {
          c: [0, old ? 0.42 : 0.52, 0],
          rx: 0.24 * bt,
          rz: 0.215 * bt,
          w: W1('hips', 0.3, 'thighL', 0.35, 'thighR', 0.35),
        },
      ],
      24,
      { w: 1 },
    );
  }
  if (q.apron) {
    b.uvr = AR.cloth;
    b.color('#f4ead6');
    for (const flip of [0, 1])
      b.grid(
        [1.36, 1.2, 1.05, 0.9, 0.7, 0.52].map((y, j) =>
          [-1, -0.5, 0, 0.5, 1].map((u) => [
            u * (j < 2 ? 0.085 : 0.155),
            y,
            (j < 2 ? 0.152 : 0.168 + j * 0.017) * bt + 0.022 - Math.abs(u) * (j < 2 ? 0.02 : 0.045),
          ]),
        ),
        {
          flip,
          wf: (j) => (j < 2 ? W1('chest', 1) : j < 4 ? W1('hips', 1) : W1('hips', 0.5, 'thighL', 0.25, 'thighR', 0.25)),
        },
      );
  }
  // collar / neck
  R('skin');
  b.loft(
    [
      { c: [0, 1.45, -0.008], rx: 0.064 * big, rz: 0.062 * big, w: W1('chest', 0.7, 'neck', 0.3) },
      { c: [0, 1.52, -0.004], rx: 0.055 * big, rz: 0.057 * big, w: W1('neck', 0.9, 'head', 0.1) },
      { c: [0, 1.59, 0.004], rx: 0.054 * big, rz: 0.058 * big, w: W1('neck', 0.4, 'head', 0.6) },
    ],
    14,
    { w: 1 },
  );
  if (!q.tank && !q.mask && !q.bones) {
    b.uvr = AR.cloth;
    b.color(q.jacket ? '#f7f3ea' : L === 'kyle' ? '#1f9d57' : shade(q.dress || q.shirt || '#888888', 0.12));
    b.skin(W1('chest', 0.6, 'neck', 0.4));
    b.loft(
      [
        { c: [0, 1.483, -0.006], rx: 0.082, rz: 0.078 },
        { c: [0, 1.52, -0.012], rx: 0.066, rz: 0.068 },
        { c: [0, 1.488, -0.006], rx: 0.088, rz: 0.086 },
      ],
      16,
    );
  }
  // --- arms
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R',
      A = 'arm' + S,
      Fo = 'fore' + S,
      Ha = 'hand' + S;
    const p = (t) => {
      const a = BP[A],
        e = BP[Fo],
        h = BP[Ha];
      return t < 1
        ? [lerp(a[0], e[0], t), lerp(a[1], e[1], t), lerp(a[2], e[2], t)]
        : [lerp(e[0], h[0], t - 1), lerp(e[1], h[1], t - 1), lerp(e[2], h[2], t - 1)];
    };
    const mkArm = (k, add, t1, o = {}) => {
      R(k);
      const T = [-0.3, -0.16, 0, 0.25, 0.6, 0.9, 1, 1.12, 1.35, 1.75, 2],
        rr2 = [0.018, 0.052, 0.066, 0.06, 0.051, 0.044, 0.043, 0.044, 0.045, 0.034, 0.029];
      const w = [
        W1('chest', 0.8, A, 0.2),
        W1('chest', 0.6, A, 0.4),
        W1('chest', 0.3, A, 0.7),
        W1(A, 1),
        W1(A, 1),
        W1(A, 0.65, Fo, 0.35),
        W1(A, 0.5, Fo, 0.5),
        W1(A, 0.25, Fo, 0.75),
        W1(Fo, 1),
        W1(Fo, 1),
        W1(Fo, 0.6, Ha, 0.4),
      ];
      const rings = [];
      for (let i = 0; i < T.length; i++) {
        if (T[i] > t1 + 0.001) break;
        const c = p(Math.max(0, T[i]));
        if (T[i] < 0) {
          c[0] -= s * (T[i] < -0.2 ? 0.07 : 0.035);
          c[1] += T[i] < -0.2 ? 0.052 : 0.036;
        }
        const kf = (fem ? 0.88 : 1) * big * (L === 'cletus' ? 1.08 : 1);
        rings.push({ c, rx: rr2[i] * kf + add, rz: rr2[i] * kf * 1.05 + add, w: w[i], tx: i < 3 ? -s * 0.3 : 0 });
      }
      if (o.open) {
        const l = rings[rings.length - 1];
        l.rx += 0.012;
        l.rz += 0.012;
      }
      b.loft(rings, 12, { w: 1 });
    };
    const short = q.pat || L === 'kyle' || q.apron || (L.startsWith('civ') && !!(L.charCodeAt(L.length - 1) % 2));
    if (q.tank || L === 'luchador') mkArm('skin', 0, 2);
    else if (short || q.dress) {
      mkArm('skin', 0, 2);
      mkArm('sleeve', 0.013, 0.6, { open: 1 });
    } else mkArm('sleeve', 0.012, 2);
    // hand: palm, fingers, thumb
    const h = BP[Ha];
    b.skin(W1(Ha, 1));
    if (L === 'skeleton' || q.skull) (R('cloth'), b.color('#efe9dc'));
    else if (q.vest && L !== 'investor') (R('cloth'), b.color('#1d1c1f'));
    else R('skin');
    b.rbox(h[0] + s * 0.004, h[1] - 0.045, h[2] + 0.004, 0.034, 0.095, 0.08, 0.55, 6);
    for (let i = 0; i < 4; i++) {
      const z = h[2] - 0.025 + i * 0.0195;
      b.tube(
        [
          [h[0] + s * 0.004, h[1] - 0.084, z],
          [h[0] - s * 0.002, h[1] - 0.116 + Math.abs(i - 1.5) * 0.004, z + 0.002],
          [h[0] - s * 0.016, h[1] - 0.14 + Math.abs(i - 1.5) * 0.006, z + 0.002],
        ],
        (t) => 0.0098 - 0.002 * t,
        6,
      );
    }
    b.tube(
      [
        [h[0], h[1] - 0.03, h[2] + 0.034],
        [h[0] - s * 0.012, h[1] - 0.058, h[2] + 0.056],
        [h[0] - s * 0.018, h[1] - 0.086, h[2] + 0.056],
      ],
      (t) => 0.012 - 0.003 * t,
      6,
    );
  }
  // --- head
  const HC = [0, 1.68, 0.012],
    hk = fem ? 0.965 : 1,
    hv =
      q.jacket || L === 'morales'
        ? { jaw: 0.55, brow: 1.25, chin: 1.15, nose: 1.18 }
        : L === 'brad'
          ? { jaw: 0.6, chin: 1.35, brow: 1.1, nose: 0.95 }
          : L === 'kyle'
            ? { jaw: 1.15, cheek: 0.8, nose: 1.0, chin: 0.9 }
            : L === 'cletus'
              ? { jaw: 0.8, brow: 1.4, cheek: 1.4, nose: 1.25 }
              : old
                ? { jaw: 0.7, cheek: 1.4, nose: 1.15, brow: 0.6 }
                : fem
                  ? { jaw: 1.3, brow: 0.35, lip: 1.35, nose: 0.82, cheek: 1.15 }
                  : { jaw: 0.85, nose: 1 + (L.charCodeAt(L.length - 1) % 5) * 0.06 - 0.1, brow: 1.05 };
  b.with(M4.t(...HC), () => {
    const ang = [];
    const nA = 52;
    for (let i = 0; i <= nA; i++) {
      const u = (i / nA) * 2 - 1;
      ang.push(Math.sign(u) * Math.pow(Math.abs(u), 1.45) * PI);
    }
    const ys = [];
    for (let j = 0; j <= 44; j++) {
      const u = j / 44;
      ys.push(-0.124 + 0.248 * (u < 0.75 ? u * 0.92 : 0.69 + (u - 0.75) * 1.24));
    }
    b.uvr = AR.head;
    b.color(WHITE);
    const wj = (y, z) => {
      const j = smooth(-0.05, -0.068, y) * smooth(0.02, 0.075, z);
      return j > 0.02 ? W1('head', 1 - j, 'jaw', j) : W1('head', 1);
    };
    b.grid(
      ys.map((y) =>
        ang.map((t) => {
          const p = headPt(t, y, hv, hk);
          return [...p, t / TAU + 0.5, (y + 0.125) / 0.25];
        }),
      ),
      { wrap: 1, wf: (j, i, q2) => wj(q2[1], q2[2]) },
    );
    b.skin(W1('head', 1));
    if (q.skull) {
    } else {
      R(q.mask ? 'cloth' : 'skin');
      if (q.mask) b.color(q.mask);
      b.grid(
        noseRows(hv).map((r) => r.map((p) => [p[0] * hk, p[1], p[2] * hk, p[3], p[4]])),
        { flip: 1 },
      );
      b.color(q.mask ? q.mask : '#4a2018');
      for (const s of [-1, 1]) b.sph(s * 0.0068, -0.0345, 0.104 * hk, 0.0032, 0.0022, 0.004, 6, 4);
    }
    if (!q.mask) {
      R('skin');
      for (const s of [-1, 1])
        b.with(M4.mul(M4.t(s * 0.0775 * hk, 0.002, -0.008), M4.ry(s * 0.35)), () => {
          b.sph(0, 0, 0, 0.009, 0.031, 0.019, 10, 8, 0.9);
          b.color('#c98a72');
          b.sph(s * 0.006, 0.002, 0.004, 0.005, 0.019, 0.01, 8, 6);
          b.color(WHITE);
        });
    }
    // eyes
    b.uvr = AR.cloth;
    for (const s of [-1, 1]) {
      const ex = s * 0.0315 * hk,
        ey = 0.0118,
        ez = 0.0752 * hk;
      if (q.skull) {
        b.color('#0d0a10');
        b.sph(ex, ey, ez, 0.0145, 0.0135, 0.011, 10, 8);
        continue;
      }
      b.color('#cfc6bb');
      b.sph(ex, ey, ez, 0.0135, 0.0125, 0.0125, 12, 8);
      b.color(['#5a3a20', '#3f6f8a', '#4a6a3a'][L === 'brad' ? 1 : L === 'kyle' ? 2 : 0]);
      b.sph(ex, ey, ez + 0.0075, 0.0064, 0.0064, 0.0056, 10, 6);
      b.color('#0a0808');
      b.sph(ex, ey, ez + 0.0106, 0.0031, 0.0031, 0.003, 8, 6);
      b.color('#ffffff');
      b.sph(ex + 0.002, ey + 0.0024, ez + 0.0128, 0.0011, 0.0011, 0.0009, 5, 4);
      R(q.mask ? 'cloth' : 'skin');
      b.color(q.mask ? q.mask2 : '#e9d0c2');
      const lid = (y0, y1, k) =>
        b.grid(
          [0, 0.5, 1].map((v) =>
            [-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => {
              const a = u * 1.15,
                r = 0.0151,
                yy = ey + lerp(y0, y1, v) * (1 - u * u * 0.55);
              const zz = Math.sqrt(Math.max(0, r * r - (yy - ey) ** 2));
              return [ex + Math.sin(a) * zz * 1.02, yy, ez + Math.cos(a) * zz - 0.001];
            }),
          ),
          { flip: 1 },
        );
      lid(0.0145, old || L === 'morales' ? 0.0022 : 0.004);
      lid(-0.0052, -0.0145);
      b.uvr = AR.cloth;
    }
    // teeth
    b.skin(W1('head', 1));
    b.color('#2a0c0e');
    b.sph(0, -0.066, 0.071, 0.019, 0.0075, 0.012, 10, 6);
    b.color('#efe8d8');
    b.box(0, -0.0615, 0.0855, 0.026, 0.005, 0.004);
    if (L === 'cletus') {
      b.color('#e0b040');
      b.box(0.007, -0.0615, 0.0865, 0.005, 0.0052, 0.004);
    }
    // --- hair
    const H = q.hair;
    if (H && !q.mask && !q.skull) {
      b.uvr = AR.hair;
      b.color(WHITE);
      const shell = (line, th, o = {}) => {
        const rows = [];
        for (let j = 0; j <= 16; j++) {
          const row = [];
          for (let i = 0; i <= 40; i++) {
            const t = ((i / 40) * 2 - 1) * PI,
              y0 = line(t) + (vn((i % 40) * 0.9, 3, L.length) - 0.5) * 0.011,
              y = lerp(y0, 0.1238, Math.pow(j / 16, 0.8)),
              p = headPt(t, y, hv, hk),
              k =
                q.cap && (j > 5 || Math.cos(t) > 0.45)
                  ? -0.006
                  : (j === 0 ? 0.0008 : th(t, j / 16) * (0.4 + 0.6 * smooth(0, 0.42, j / 16))) *
                    (q.hat ? 1 - 0.8 * smooth(0.3, 0.62, j / 16) : 1),
              n = Math.hypot(p[0], p[1] * 0.8, p[2]) || 1;
            row.push([
              p[0] * (1 + k / n),
              p[1] * (1 + (k * 0.9) / n) + (o.up || 0) * (j / 16),
              p[2] * (1 + k / n),
              i / 40,
              j / 16,
            ]);
          }
          rows.push(row);
        }
        b.grid(rows, { wrap: 1 });
      };
      const fr = (t) => Math.cos(t),
        hl = (f, s2, bk) => (t) => {
          const c = Math.cos(t);
          return c > 0.35 ? lerp(s2, f, smooth(0.35, 0.75, c)) : c > -0.25 ? lerp(bk, s2, smooth(-0.25, 0.35, c)) : bk;
        };
      if (q.hs === 'slick')
        shell(
          hl(L === 'chente' ? 0.08 : 0.076, 0.012, -0.06),
          (t, j) => 0.009 + 0.009 * j + 0.014 * smooth(0.2, 1, fr(t)) * Math.sin(j * PI),
          { up: 0.004 },
        );
      else if (q.hs === 'short' || q.hs === 'pony')
        shell(
          hl(0.068, q.hs === 'pony' ? -0.005 : 0.0, -0.07),
          (t, j) => 0.01 + 0.008 * j + 0.004 * vn(t * 9 + 9, j * 9, 3),
        );
      else if (q.hs === 'mullet')
        shell(hl(0.072, -0.01, -0.1), (t, j) => 0.013 + 0.01 * j + 0.006 * vn(t * 8 + 9, j * 7, 3));
      else if (q.hs === 'mop')
        shell(
          (t) => hl(0.05, -0.02, -0.085)(t) + 0.012 * Math.sin(t * 11),
          (t, j) => 0.02 + 0.016 * Math.sin(j * PI) + 0.018 * vn(t * 7 + 9, j * 8, 5),
        );
      else if (q.hs === 'bald')
        shell(
          (t) => 0.115,
          () => 0.0005,
        );
      else shell(hl(0.07, -0.012, -0.095), (t, j) => 0.013 + 0.008 * j);
      if (q.hs === 'bun') {
        b.sph(0, 0.095, -0.085, 0.042, 0.038, 0.038, 14, 10);
        b.color('#a63d6a');
        b.lathe(
          [
            [0.034, 0.0],
            [0.038, 0.006],
            [0.034, 0.012],
          ],
          12,
          0,
          0.07,
          -0.068,
        );
        b.color(WHITE);
      }
      if (q.hs === 'pony')
        b.tube(
          [
            [0, 0.05, -0.1],
            [0, 0.055, -0.14],
            [0, -0.02, -0.165],
            [0, -0.12, -0.15],
          ],
          (t) => 0.024 * (1 - t * 0.6) + 0.004,
          8,
        );
      if (q.hs === 'long' || q.hs === 'mullet') {
        const l = q.hs === 'long' ? -0.26 : -0.2;
        const rows = [];
        for (let j = 0; j <= 6; j++) {
          const v = j / 6,
            row = [];
          for (let i = 0; i <= 14; i++) {
            const a = lerp(q.hs === 'long' ? -2.35 : -1.95, q.hs === 'long' ? 2.35 : 1.95, i / 14);
            row.push([
              Math.sin(a) * (0.082 + 0.012 * v),
              lerp(0.03, l, v) + 0.01 * Math.sin(i * 2.3),
              -Math.cos(a) * (0.108 - 0.012 * v) - 0.004,
              i / 14,
              1 - v,
            ]);
          }
          rows.push(row);
        }
        b.grid(rows, { wf: (j) => (j > 3 ? W1('head', 0.4, 'neck', 0.4, 'chest', 0.2) : W1('head', 1)) });
        b.grid(
          rows.map((r) => r.map((p) => [p[0] * 0.93, p[1], p[2] * 0.93, p[3], p[4]])),
          { flip: 1, wf: (j) => (j > 3 ? W1('head', 0.4, 'neck', 0.4, 'chest', 0.2) : W1('head', 1)) },
        );
        b.skin(W1('head', 1));
      }
      if (q.beard) {
        const rows = [];
        for (let j = 0; j <= 10; j++) {
          const row = [];
          for (let i = 0; i <= 26; i++) {
            const t = ((i / 26) * 2 - 1) * 1.45,
              yt = lerp(-0.012, -0.05, smooth(1.2, 0.45, Math.abs(t))),
              y = lerp(-0.1235, yt, j / 10),
              p = headPt(t, Math.max(-0.123, y), hv, hk),
              d = (0.006 + 0.02 * (1 - j / 10) * Math.cos(t * 0.9)) * Math.min(1, (1 - j / 10) * 4 + 0.06);
            const m = Math.abs(p[0]) < 0.026 && y > -0.077 ? 0 : 1;
            row.push([
              p[0] * (1 + d * 2),
              p[1] - (1 - j / 10) * 0.034 * Math.cos(t),
              p[2] + (m ? d : -0.004),
              i / 26,
              j / 10,
            ]);
          }
          rows.push(row);
        }
        b.grid(rows, { wf: () => W1('head', 0.45, 'jaw', 0.55) });
      }
      if (q.stache) {
        for (const s of [-1, 1])
          b.tube(
            [
              [0, -0.047, 0.0985],
              [s * 0.014, -0.0475, 0.0985],
              [s * 0.028, -0.0535, 0.089],
              [s * (L === 'chente' ? 0.046 : 0.037), L === 'chente' ? -0.045 : -0.066, 0.076],
            ],
            (t) => 0.0074 * (1 - t * 0.75) + 0.0012,
            7,
          );
      }
    }
    b.uvr = AR.cloth;
    if (q.shades || old) {
      b.color(old ? '#c9b27a' : '#101014');
      for (const s of [-1, 1]) {
        const x = s * 0.033;
        if (old) {
          const pts = [];
          for (let i = 0; i <= 16; i++) {
            const a = (i / 16) * TAU;
            pts.push([x + Math.cos(a) * 0.022, 0.01 + Math.sin(a) * 0.019, 0.101 - Math.abs(Math.cos(a)) * 0.004]);
          }
          b.tube(pts, 0.0016, 5, 0);
        } else {
          b.rbox(x, 0.0115, 0.1005, 0.053, 0.037, 0.01, 0.45, 7);
          b.color('#3a4250');
          b.rbox(x, 0.0115, 0.1035, 0.045, 0.03, 0.008, 0.45, 7);
          b.color('#101014');
        }
        b.tube(
          [
            [s * 0.056, 0.016, 0.094],
            [s * 0.078, 0.016, 0.05],
            [s * 0.083, 0.008, -0.012],
          ],
          0.0022,
          5,
        );
      }
      b.tube(
        [
          [-0.01, 0.016, 0.105],
          [0, 0.018, 0.108],
          [0.01, 0.016, 0.105],
        ],
        0.0022,
        5,
      );
    }
    // --- hats
    const hc = q.hatc || (q.hat === 'panama' ? '#efe6cf' : '#e8d9b5');
    if (q.hat === 'panama' || q.hat === 'cowboy' || q.hat === 'sombrero') {
      const so = q.hat === 'sombrero',
        co = q.hat === 'cowboy',
        r1 = so ? 0.31 : co ? 0.185 : 0.165;
      b.color(hc);
      const rows = [];
      for (const [r, y] of [
        [0.0, 0.158],
        [0.05, 0.158],
        [0.078, 0.15],
        [0.088, 0.12],
        [0.093, 0.075],
        [0.098, 0.066],
        [r1 * 0.7, 0.06],
        [r1, 0.068],
        [r1 * 1.005, 0.064],
        [r1 * 0.7, 0.054],
        [0.09, 0.056],
      ]) {
        const row = [];
        for (let i = 0; i <= 32; i++) {
          const a = (i / 32) * TAU,
            brim = r > 0.1;
          let yy = y;
          if (brim)
            yy += so
              ? smooth(0.12, 0.31, r) * 0.055
              : co
                ? Math.pow(Math.abs(Math.cos(a)), 2) * smooth(0.1, r1, r) * 0.055 -
                  0.012 * Math.pow(Math.abs(Math.sin(a)), 2)
                : -0.012 * Math.max(0, Math.sin(a)) * smooth(0.1, r1, r);
          if (r < 0.08 && !so) yy -= 0.022 * gs(Math.cos(a) * r, 0.02) * (r < 0.079 ? 1 : 0);
          row.push([Math.cos(a) * r, yy, Math.sin(a) * r * 1.1 - 0.004]);
        }
        rows.push(row);
      }
      b.grid(rows, { wrap: 1 });
      b.color(so ? '#d9b04a' : L === 'chente' ? '#1d1a1a' : '#4a3020');
      b.lathe(
        [
          [0.0955, 0.068],
          [0.0945, 0.092],
        ],
        24,
        0,
        0,
        -0.004,
      );
      if (so) {
        b.color('#d9b04a');
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * TAU;
          b.sph(Math.cos(a) * 0.27, 0.1, Math.sin(a) * 0.297, 0.008, 0.006, 0.008, 6, 4);
        }
      }
    }
    if (q.hat === 'cop') {
      b.color('#161d2e');
      b.grid(
        [
          [0.088, 0.06],
          [0.09, 0.085],
          [0.112, 0.115],
          [0.108, 0.128],
          [0.0, 0.134],
        ].map(([r, y]) => {
          const row = [];
          for (let i = 0; i <= 24; i++) {
            const a = (i / 24) * TAU;
            row.push([Math.cos(a) * r, y + (r > 0.1 ? 0.014 * Math.sin(a) : 0), Math.sin(a) * r * 1.1]);
          }
          return row;
        }),
        { wrap: 1, flip: 1 },
      );
      b.color('#0b0d13');
      b.grid(
        [
          [0.088, 0.064],
          [0.135, 0.05],
        ].map(([r, y]) =>
          [...Array(11)].map((_, i) => {
            const a = PI * 0.12 + (i / 10) * PI * 0.76;
            return [Math.cos(a) * r * 0.95, y, Math.sin(a) * r * 1.1];
          }),
        ),
        { flip: 1 },
      );
      b.grid(
        [
          [0.088, 0.06],
          [0.135, 0.046],
        ].map(([r, y]) =>
          [...Array(11)].map((_, i) => {
            const a = PI * 0.12 + (i / 10) * PI * 0.76;
            return [Math.cos(a) * r * 0.95, y, Math.sin(a) * r * 1.1];
          }),
        ),
      );
      b.color('#d9b04a');
      b.sph(0, 0.098, 0.108, 0.013, 0.015, 0.006, 8, 6);
    }
    if (q.hat === 'helmet') {
      b.color(hc);
      b.sph(0, 0.03, -0.006, 0.102, 0.118, 0.122, 22, 12, 1, { v1: 0.56 });
      b.color('#22242a');
      b.tube(
        [
          [-0.086, 0.0, 0.01],
          [-0.07, -0.09, 0.05],
          [0, -0.125, 0.08],
          [0.07, -0.09, 0.05],
          [0.086, 0.0, 0.01],
        ],
        0.005,
        6,
      );
      b.color(shade(hc, -0.3));
      b.rbox(0, 0.075, 0.114, 0.12, 0.036, 0.03, 0.4, 6);
    }
    if (q.cap) {
      b.color(q.cap);
      b.sph(0, 0.03, -0.004, 0.097, 0.106, 0.114, 22, 10, 1, { v1: 0.5 });
      b.color(shade(q.cap, -0.3));
      const br = [
        [0.093, 0.034],
        [0.158, 0.018],
      ];
      b.grid(
        br.map(([r, y]) =>
          [...Array(11)].map((_, i) => {
            const a = PI * 0.14 + (i / 10) * PI * 0.72;
            return [Math.cos(a) * r * 0.86, y, Math.sin(a) * r * 1.16];
          }),
        ),
        { flip: 1 },
      );
      b.grid(
        br.map(([r, y]) =>
          [...Array(11)].map((_, i) => {
            const a = PI * 0.14 + (i / 10) * PI * 0.72;
            return [Math.cos(a) * r * 0.86, y - 0.004, Math.sin(a) * r * 1.16];
          }),
        ),
      );
    }
    if (q.flowers) {
      for (let i = 0; i < 7; i++) {
        const a = PI * (0.12 + i * 0.127),
          x = Math.cos(a) * 0.088,
          y = 0.052 + Math.sin(a) * 0.056;
        b.color(['#d11d6b', '#e8a21d', '#b3202a'][i % 3]);
        for (let k = 0; k < 6; k++) {
          const w = (k / 6) * TAU;
          b.sph(x + Math.cos(w) * 0.013, y + Math.sin(w) * 0.013, 0.05, 0.0115, 0.0115, 0.008, 6, 4);
        }
        b.color('#ffe9a0');
        b.sph(x, y, 0.058, 0.007, 0.007, 0.006, 6, 4);
      }
    }
  });
  // --- extras
  b.uvr = AR.cloth;
  if (q.cape) {
    b.color(q.cape);
    const rows = [1.47, 1.35, 1.15, 0.9, 0.62, 0.4].map((y, j) =>
      [...Array(11)].map((_, i) => {
        const u = i / 5 - 1;
        return [u * (0.16 + j * 0.028), y, -0.12 - j * 0.018 - (1 - u * u) * 0.03 + Math.sin(i * 2.1) * 0.008 * j];
      }),
    );
    const wf = (j) => (j < 3 ? W1('chest', 1) : W1('chest', 0.4, 'hips', 0.6));
    b.grid(rows, { wf });
    b.grid(rows, { wf, flip: 1 });
  }
  if (q.bag) {
    b.skin(W1('chest', 1));
    b.color(q.bag);
    b.rbox(0, 1.27, -0.27, 0.38, 0.42, 0.29, 0.22, 8);
    b.color('#f6f2e8');
    b.box(0, 1.33, -0.414, 0.24, 0.07, 0.006);
    b.color('#1f9d57');
    b.box(0, 1.23, -0.414, 0.24, 0.02, 0.006);
    b.color('#2b2320');
    for (const s of [-1, 1]) {
      const K = [
          [0.09, 1.45, -0.15],
          [0.1, 1.505, -0.03],
          [0.1, 1.45, 0.095],
          [0.104, 1.33, 0.15],
          [0.125, 1.22, 0.142],
          [0.172, 1.15, 0.05],
          [0.15, 1.1, -0.13],
        ],
        q2 = [];
      for (let i = 0; i < K.length - 1; i++)
        for (let k = 0; k < 5; k++) {
          const u = k / 5,
            a = K[Math.max(0, i - 1)],
            c = K[i],
            d = K[i + 1],
            e = K[Math.min(K.length - 1, i + 2)];
          q2.push(
            [0, 1, 2].map(
              (j) =>
                0.5 *
                (2 * c[j] +
                  (d[j] - a[j]) * u +
                  (2 * a[j] - 5 * c[j] + 4 * d[j] - e[j]) * u * u +
                  (3 * c[j] - a[j] - 3 * d[j] + e[j]) * u * u * u) *
                (j ? 1 : s),
            ),
          );
        }
      b.tube(q2, 0.013, 6);
    }
  }
  if (q.iguana) {
    b.skin(W1('chest', 1));
    b.with(M4.mul(M4.t(-0.17, 1.5, 0.0), M4.ry(0.25)), () => {
      b.color('#efe6cd');
      b.loft(
        [
          { c: [0, 0.02, -0.16], rx: 0.012, rz: 0.012 },
          { c: [0, 0.022, -0.08], rx: 0.032, rz: 0.028 },
          { c: [0, 0.028, 0.0], rx: 0.038, rz: 0.034 },
          { c: [0, 0.036, 0.07], rx: 0.028, rz: 0.027 },
          { c: [0, 0.052, 0.11], rx: 0.023, rz: 0.022 },
          { c: [0, 0.056, 0.15], rx: 0.018, rz: 0.015 },
          { c: [0, 0.05, 0.185], rx: 0.008, rz: 0.007 },
        ],
        12,
        { ax: 'z', cap: 1 },
      );
      b.tube(
        [
          [0, 0.02, -0.15],
          [0.01, -0.01, -0.24],
          [0.03, -0.09, -0.27],
          [0.02, -0.17, -0.24],
        ],
        (t) => 0.013 * (1 - t) + 0.002,
        7,
      );
      b.color('#e2a0a8');
      for (let i = 0; i < 11; i++) {
        const z = 0.08 - i * 0.02;
        b.cyl(0, 0.05 + (i < 2 ? 0.012 : 0), z, 0.005, 0.0005, 0.02 + Math.sin((i / 10) * PI) * 0.012, 5);
      }
      b.color('#b3202a');
      for (const s of [-1, 1]) b.sph(s * 0.019, 0.062, 0.135, 0.005, 0.005, 0.005, 8, 6);
      b.color('#e6d8b6');
      for (const s of [-1, 1])
        for (const z of [0.05, -0.05])
          b.tube(
            [
              [s * 0.03, 0.02, z],
              [s * 0.055, 0.0, z + 0.01],
              [s * 0.05, -0.03, z + 0.02],
            ],
            0.007,
            6,
          );
      b.color('#d98a90');
      b.sph(0, 0.022, 0.12, 0.013, 0.018, 0.012, 8, 6);
    });
  }
  const g = b;
  for (let i = 0; i < g.p.length; i++) g.p[i] *= U;
  return g.geo();
}
const PGEO = {},
  PMAT = {};
function lookAssets(L) {
  if (!PGEO[L]) {
    const q = LOOKS[L] || LOOKS.civ0;
    PGEO[L] = personGeo(q, L);
    const m = new THREE.MeshStandardMaterial({
      map: ctex(lookAtlas(q, L)),
      vertexColors: true,
      roughness: 0.78,
      metalness: 0,
      envMapIntensity: 0.5,
    });
    m.skinning = true;
    PMAT[L] = m;
  }
  return [PGEO[L], PMAT[L]];
}
class Char3 {
  constructor(L) {
    const [g, m] = lookAssets(L);
    this.L = L;
    this.m = new THREE.SkinnedMesh(g, m);
    this.b = {};
    const bones = BN.map((n) => {
      const b = new THREE.Bone();
      b.name = n;
      const p = BP[n],
        q = BPAR[n] ? BP[BPAR[n]] : [0, 0, 0];
      b.position.set((p[0] - q[0]) * U, (p[1] - q[1]) * U, (p[2] - q[2]) * U);
      b.rotation.order = 'YXZ';
      this.b[n] = b;
      return b;
    });
    for (const n of BN) if (BPAR[n]) this.b[BPAR[n]].add(this.b[n]);
    this.m.add(this.b.hips);
    this.m.updateMatrixWorld(true);
    this.m.bind(new THREE.Skeleton(bones));
    this.m.castShadow = true;
    this.m.receiveShadow = true;
    this.m.frustumCulled = false;
    this.g = new THREE.Group();
    this.g.add(this.m);
    if ((LOOKS[L] || {}).wheel) this.g.add(wheelchair());
    this.c = {};
    for (const n of BN) this.c[n] = [0, 0, 0];
    this.hy = 0;
    this.wp = null;
    this.by = 0;
    const sc = L === 'heavy' || (LOOKS[L] || {}).big ? 1.06 : L === 'abuela' ? 0.88 : (LOOKS[L] || {}).dress ? 0.94 : 1;
    this.m.scale.setScalar(sc);
    this.sc = sc;
  }
  weapon(w) {
    if (this.wp === w) return;
    this.wp = w;
    if (this.wm) {
      this.b.handR.remove(this.wm);
      this.wm = null;
    }
    if (w && w !== 'fists') {
      this.wm = weaponMesh(w);
      this.wm.rotation.x = PI / 2;
      this.wm.position.set(0, -0.075 * U, 0.02 * U);
      this.b.handR.add(this.wm);
    }
  }
  pose(s, dt) {
    // s:{st,wk,sp,talk,aim,t}
    const T = {};
    for (const n of BN) T[n] = [0, 0, 0];
    const t = s.t,
      wk = s.wk || 0,
      run = clamp((s.sp || 0) / 200, 0, 1);
    let hy = 0;
    const br = Math.sin(t * 1.9 + (s.ph || 0));
    T.chest[0] = 0.02 * br;
    T.armL[2] = 0.09;
    T.armR[2] = -0.09;
    T.foreL[0] = -0.18;
    T.foreR[0] = -0.18;
    T.head[1] = 0.12 * Math.sin(t * 0.6 + (s.ph || 0));
    T.spine[0] = 0.02;
    if (s.st === 'walk' || s.st === 'panic') {
      const a = (wk * PI) / 2,
        S = Math.sin(a),
        C = Math.cos(a),
        k = lerp(0.5, 0.95, run);
      T.thighL[0] = -S * k;
      T.thighR[0] = S * k;
      T.shinL[0] = Math.max(0.08, (C > 0 ? C : 0) * k * 1.35 + run * 0.25);
      T.shinR[0] = Math.max(0.08, (C < 0 ? -C : 0) * k * 1.35 + run * 0.25);
      T.footL[0] = S * 0.25;
      T.footR[0] = -S * 0.25;
      T.armL[0] = S * k * 0.85;
      T.armR[0] = -S * k * 0.85;
      T.foreL[0] = T.foreR[0] = -lerp(0.3, 1.5, run);
      T.hips[1] = S * 0.12;
      T.chest[1] = -S * 0.2;
      T.spine[0] = lerp(0.03, 0.2, run);
      T.head[0] = -lerp(0, 0.12, run);
      hy = -Math.abs(S) * lerp(0.018, 0.05, run) - 0.01;
    }
    if (s.st === 'panic') {
      T.armL = [-2.7 + Math.sin(t * 14) * 0.2, 0, 0.3];
      T.armR = [-2.7 - Math.sin(t * 14) * 0.2, 0, -0.3];
      T.foreL[0] = T.foreR[0] = -0.5;
    }
    if (s.aim) {
      const p = s.pitch || 0;
      T.armR = [-1.42 - p, 0.12, 0];
      T.foreR = [-0.14, 0, 0];
      T.armL = [-1.32 - p, -0.72, 0];
      T.foreL = [-0.55, 0, 0];
      T.chest[1] = 0.1;
      T.head = [-p * 0.5, 0, 0];
      T.handR = [-0.0, 0, 0];
      if (s.aim === 'one') {
        T.armL = [0.1, 0, 0.12];
        T.foreL = [-0.3, 0, 0];
      }
    }
    if (s.guard) {
      // fists up, side on
      T.armR = [-1.1, 0.35, 0];
      T.foreR = [-1.9, 0, 0];
      T.armL = [-1.2, -0.25, 0];
      T.foreL = [-1.6, 0, 0];
      T.chest[1] = 0.25;
      T.spine[0] = 0.1;
    }
    if (s.st === 'melee') {
      const k = s.k;
      T.armR = [lerp(-2.4, -0.6, k), lerp(-0.5, 0.7, k), 0];
      T.foreR = [lerp(-1.3, -0.1, k), 0, 0];
      T.chest[1] = lerp(-0.5, 0.6, k);
      T.armL = [-0.9, -0.4, 0];
      T.foreL = [-1.7, 0, 0];
      T.thighL[0] = -0.35;
      T.thighR[0] = 0.3;
      T.shinR[0] = 0.35;
    }
    if (s.st === 'throw') {
      const k = s.k;
      T.armR = [lerp(-3, -0.9, k), 0, -0.2];
      T.foreR = [lerp(-1.2, -0.05, k), 0, 0];
      T.chest[1] = lerp(-0.5, 0.45, k);
      T.thighL[0] = -0.4;
    }
    if (s.st === 'sit') {
      hy = -0.47;
      for (const q of ['L', 'R']) {
        T['thigh' + q] = [-1.45, q === 'L' ? 0.12 : -0.12, 0];
        T['shin' + q] = [1.2, 0, 0];
      }
      T.armL = [-0.95, -0.12, 0];
      T.armR = [-0.95, 0.12, 0];
      T.foreL = [-0.65, 0, 0];
      T.foreR = [-0.65, 0, 0];
      T.spine[0] = -0.08;
    }
    if (s.st === 'bike') {
      hy = -0.2;
      for (const q of ['L', 'R']) {
        T['thigh' + q] = [-1.2, q === 'L' ? 0.28 : -0.28, 0];
        T['shin' + q] = [1.45, 0, 0];
        T['foot' + q] = [-0.2, 0, 0];
      }
      T.armL = [-1.05, -0.08, 0.12];
      T.armR = [-1.05, 0.08, -0.12];
      T.foreL = [-0.35, 0, 0];
      T.foreR = [-0.35, 0, 0];
      T.spine[0] = 0.24;
      T.head[0] = -0.2;
    }
    if (s.st === 'air') {
      T.thighL = [-0.7, 0, 0];
      T.shinL = [0.9, 0, 0];
      T.thighR = [0.15, 0, 0];
      T.shinR = [0.6, 0, 0];
      T.armL = [-0.7, 0, 0.7];
      T.armR = [-0.7, 0, -0.7];
    }
    if (s.st === 'swim') {
      const a = t * 5;
      hy = -0.75;
      T.spine[0] = 0.5;
      T.head[0] = -0.6;
      T.armL = [-1.8 + Math.sin(a) * 1.1, 0, 0.4];
      T.armR = [-1.8 - Math.sin(a) * 1.1, 0, -0.4];
      T.thighL[0] = 0.4 + Math.sin(a * 2) * 0.3;
      T.thighR[0] = 0.4 - Math.sin(a * 2) * 0.3;
    }
    if (s.st === 'dance') {
      const a = t * 6 + (s.ph || 0);
      T.hips = [0, Math.sin(a * 0.5) * 0.3, Math.sin(a) * 0.1];
      T.armL = [-1.2 - Math.sin(a) * 0.7, 0, 0.5];
      T.armR = [-1.2 + Math.sin(a) * 0.7, 0, -0.5];
      T.foreL[0] = T.foreR[0] = -1.2;
      hy = -Math.abs(Math.sin(a)) * 0.04;
      T.thighL = [-0.25 - Math.sin(a) * 0.2, 0, 0.08];
      T.thighR = [-0.25 + Math.sin(a) * 0.2, 0, -0.08];
      T.shinL[0] = T.shinR[0] = 0.45;
    }
    if (s.st === 'tactical') T.spine[0] = 0.12;
    if (s.st === 'down') {
      T.armL = [-0.4, 0, 1.2];
      T.armR = [-0.2, 0, -1.0];
      T.thighL = [-0.3, 0, 0.15];
      T.shinL = [0.6, 0, 0];
      T.foreL = [-0.6, 0, 0];
    }
    if (s.gest) {
      const a = t * 2.6;
      T.armR = [-0.5 - 0.3 * Math.sin(a), 0.2, -0.25];
      T.foreR = [-1.35 - 0.3 * Math.sin(a * 1.7), 0, 0];
      T.armL = [-0.25 + 0.2 * Math.sin(a * 0.8), 0, 0.2];
      T.foreL = [-0.9 + 0.3 * Math.sin(a * 1.3), 0, 0];
      T.head = [0.07 * Math.sin(a * 1.9), 0.14 * Math.sin(a * 0.7), 0.05 * Math.sin(a)];
    }
    if (s.talk) T.jaw[0] = 0.05 + 0.16 * Math.abs(Math.sin(t * 13)) * (0.6 + 0.4 * Math.sin(t * 5.3));
    if (s.look !== undefined) T.head[1] += clamp(s.look, -0.9, 0.9);
    if ((LOOKS[this.L] || {}).wheel && s.st !== 'down') {
      hy = -0.44;
      for (const q of ['L', 'R']) {
        T['thigh' + q] = [-1.45, 0, 0];
        T['shin' + q] = [1.35, 0, 0];
      }
    }
    const k = 1 - Math.exp(-dt * (s.st === 'melee' || s.st === 'throw' ? 26 : 14));
    for (const n of BN) {
      const c = this.c[n],
        r = T[n];
      for (let i = 0; i < 3; i++) c[i] = lerp(c[i], r[i], k);
      this.b[n].rotation.set(c[0], c[1], c[2]);
    }
    this.hy = lerp(this.hy, hy, k);
    this.b.hips.position.y = (BP.hips[1] + this.hy) * U;
    this.by = lerp(this.by, s.st === 'down' ? 1 : 0, 1 - Math.exp(-dt * 7));
    this.m.rotation.x = (-this.by * PI) / 2;
    this.m.position.y = this.by * 2.2;
    this.m.position.z = this.by * 10;
  }
}
function wheelchair() {
  const b = new GB(),
    g = M4.s(U);
  b.at(g);
  b.color('#c9a24a');
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * TAU;
      pts.push([s * 0.3, 0.31 + Math.cos(a) * 0.3, -0.05 + Math.sin(a) * 0.3]);
    }
    b.color('#1a1a1c').tube(pts, 0.022, 7, 0);
    b.color('#d9b04a');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      b.tube(
        [
          [s * 0.3, 0.31, -0.05],
          [s * 0.3, 0.31 + Math.cos(a) * 0.28, -0.05 + Math.sin(a) * 0.28],
        ],
        0.005,
        5,
        0,
      );
    }
    b.color('#c81d3a').rbox(s * 0.27, 0.62, 0.02, 0.05, 0.05, 0.36, 0.4, 5);
    b.color('#1a1a1c').sph(s * 0.2, 0.07, 0.34, 0.03, 0.07, 0.07, 8, 6);
  }
  b.color('#c81d3a').rbox(0, 0.47, 0.0, 0.46, 0.09, 0.46, 0.35, 7);
  b.rbox(0, 0.78, -0.24, 0.46, 0.56, 0.09, 0.3, 7);
  const m = new THREE.Mesh(
    b.geo(),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.45 }),
  );
  m.castShadow = true;
  return m;
}
