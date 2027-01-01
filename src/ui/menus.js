'use strict';
/* ---------- modal helpers ---------- */
function modal(t, b, btns) {
  const m = $('#modal');
  m.innerHTML = `<div class="mbox" role="dialog" aria-label="${esc(t)}"><h2>${esc(t)}</h2><p>${b}</p><div class="mbtns"></div></div>`;
  const l = btns || [['OK', null]];
  for (const [n, f, c] of l) {
    const q = document.createElement('button');
    q.className = 'btn ' + (c || '');
    q.textContent = n;
    q.onclick = () => {
      SFX.select();
      closeModal();
      f && f();
    };
    m.querySelector('.mbtns').appendChild(q);
  }
  m.classList.remove('hide');
  G.modal = true;
  freeMouse();
  m.querySelector('button').focus();
  return m;
}
function closeModal() {
  setTimeout(lockMouse, 60);
  $('#modal').classList.add('hide');
  $('#modal').innerHTML = '';
  G.modal = false;
  MOUSE.down = false;
}
const MED = ['', '🥉', '🥈', '🥇'],
  MEDN = ['', 'Bronze Sombrero', 'Silver Taco', 'Gold Avocado'],
  MEDI = ['', '👒', '🌮', '🥑'];
const ACTN = { 1: 'Act I', 2: 'Act II', 3: 'Act III', 4: 'Act IV' };
const SETDEF = [
  [
    'Graphics',
    [
      [
        'quality',
        'Quality',
        'seg',
        [
          ['low', 'Low'],
          ['medium', 'Medium'],
          ['high', 'High'],
          ['ultra', 'Ultra'],
        ],
        'Ultra Nueva León adds bloom, denser plants and grass, longer views, fireflies and double explosions. Low turns off shadows and grass',
      ],
      ['dynamic', 'Weather and day/night cycle', 'tog'],
      ['shake', 'Screen shake', 'rng'],
      ['sens', 'Mouse sensitivity', 'rng'],
      ['invert', 'Invert look', 'tog'],
      ['showFps', 'FPS and frame-time counter', 'tog'],
      ['_fs', 'Fullscreen', 'btn', 'F11 / Toggle', null, toggleFullscreen],
    ],
  ],
  [
    'Gameplay',
    [
      [
        'difficulty',
        'Difficulty',
        'seg',
        [
          ['easy', 'Tourist'],
          ['normal', 'Hustler'],
          ['hard', 'Sicario'],
        ],
        'Tourist: gentler aim, softer chanclas, longer timers. Sicario: fast heat, fragile cars, more roadblocks',
      ],
      ['aim', 'Aim assist', 'tog'],
      ['subtitles', 'Subtitles', 'tog'],
      [
        'subSize',
        'Subtitle size',
        'seg',
        [
          ['small', 'S'],
          ['medium', 'M'],
          ['large', 'L'],
        ],
      ],
      [
        'minimap',
        'Minimap',
        'seg',
        [
          ['north', 'Fixed north'],
          ['rotate', 'Rotating'],
        ],
      ],
    ],
  ],
  [
    'Audio and voices',
    [
      ['master', 'Master', 'rng'],
      ['music', 'Radio and music', 'rng'],
      ['sfx', 'Sound effects', 'rng'],
      ['voice', 'Voices', 'rng'],
      [
        'voiceTier',
        'Voice engine',
        'seg',
        [
          [1, 'System'],
          [2, 'Neural'],
          [3, 'Retro'],
        ],
        'System uses the voices on this computer. Neural needs a local server you run. Any failure falls back automatically',
      ],
      [
        'neuralKind',
        'Neural server type',
        'seg',
        [
          ['openai', 'Kokoro'],
          ['piper', 'Piper'],
        ],
      ],
      ['neuralUrl', 'Neural server address', 'txt'],
    ],
  ],
  [
    'Cheats',
    [
      ['god', 'Gringo Tourist Immunity', 'tog', null, 'God mode'],
      ['ammo', 'Infinite ammo and chanclas', 'tog'],
      ['heat5', 'Instant five-chancla heat', 'tog'],
      ['lowgrav', 'Low-Gravity Tijuana Mode', 'tog'],
    ],
  ],
];
function settingsHTML(el, only) {
  el.innerHTML = '<div class="set"></div>';
  const w = el.firstChild;
  for (const [h, rows] of SETDEF) {
    if (only && !only.includes(h)) continue;
    w.insertAdjacentHTML('beforeend', `<h3>${h}</h3>`);
    for (const [k, n, ty, opt, help, fn] of rows) {
      const r = document.createElement('div');
      r.className = 'row';
      r.innerHTML = `<label>${n}${help ? `<small>${help}</small>` : ''}</label>`;
      let c;
      if (ty === 'tog') {
        c = document.createElement('button');
        c.className = 'tog' + (SET[k] ? ' on' : '');
        c.setAttribute('role', 'switch');
        c.setAttribute('aria-checked', !!SET[k]);
        c.setAttribute('aria-label', n);
        c.onclick = () => {
          SET[k] = !SET[k];
          c.classList.toggle('on', SET[k]);
          c.setAttribute('aria-checked', SET[k]);
          SFX.blip();
          applySet(k);
        };
      } else if (ty === 'rng') {
        c = document.createElement('input');
        c.type = 'range';
        c.min = 0;
        c.max = 100;
        c.value = SET[k];
        c.setAttribute('aria-label', n);
        c.oninput = () => {
          SET[k] = +c.value;
          applySet(k);
        };
        c.onchange = () => {
          SFX.blip();
          if (k === 'shake') shake(16);
        };
      } else if (ty === 'seg') {
        c = document.createElement('div');
        c.className = 'seg';
        for (const [v, l] of opt) {
          const b = document.createElement('button');
          b.textContent = l;
          b.className = SET[k] === v ? 'on' : '';
          b.onclick = () => {
            SET[k] = v;
            [...c.children].forEach((q) => q.classList.toggle('on', q === b));
            SFX.blip();
            applySet(k);
          };
          c.appendChild(b);
        }
      } else if (ty === 'txt') {
        c = document.createElement('input');
        c.type = 'text';
        c.value = SET[k];
        c.setAttribute('aria-label', n);
        c.onchange = () => {
          SET[k] = c.value.trim();
          applySet(k);
        };
      } else {
        c = document.createElement('button');
        c.className = 'btn alt sm';
        c.textContent = opt;
        c.onclick = fn;
      }
      r.appendChild(c);
      w.appendChild(r);
    }
  }
}
function applySet(k) {
  if (k === 'quality') {
    SET.auto = false;
  }
  saveSettings();
  applyVolumes();
  if (k === 'quality') resize();
  if (k === 'heat5' && !SET.heat5) HEAT.clear(true);
  if (k === 'dynamic' && !SET.dynamic) SAVE.time = 0.36;
  hudDirty = true;
}
/* ---------- screens ---------- */
const UI = {
  failOpen: false,
  tune: false,
  tab: 0,
  title() {
    G.state = 'title';
    G.paused = false;
    $('#title').classList.remove('hide');
    for (const q of ['#hud', '#pause', '#panel', '#dlg', '#touch']) $(q).classList.add('hide');
    drawLogo();
    Voice.load();
    const s = hasSave(),
      n = M.next();
    const it = [
      ['▶', 'PLAY STORY MODE', () => startGame(), s ? (n ? 'continue: mission ' + n.id : 'story complete') : ''],
      ['★', 'CHARACTER SELECT', () => UI.chars()],
      ['📋', 'MISSION REPLAY (65 MISSIONS)', () => UI.replay()],
      ['🎙️', 'VOICE & AUDIO TESTER', () => UI.voices()],
      ['⚙️', 'SETTINGS & GRAPHICS', () => UI.settings()],
      ['🎮', 'CONTROLS & GRINGO GUIDE', () => UI.guide()],
      ['✖', 'QUIT TO DESKTOP', quitDesktop],
    ];
    const m = $('#menu');
    m.innerHTML = '';
    for (const [i, t, f, sm] of it) {
      const b = document.createElement('button');
      b.innerHTML = `<span class="ic">${i}</span>${t}${sm ? `<small>${esc(sm)}</small>` : ''}`;
      b.onmouseenter = () => SFX.hover();
      b.onclick = () => {
        SFX.select();
        f();
      };
      m.appendChild(b);
    }
    $('#tfoot').textContent = 'An original comedy. Every gringo in it had it coming.';
  },
  panel(t, fill) {
    const p = $('#panel');
    p.innerHTML = `<div class="phead"><h2>${t}</h2><button class="btn alt" id="pback">← Back</button></div><div class="scroll"></div>`;
    p.classList.remove('hide');
    $('#pback').onclick = () => this.closePanel();
    fill(p.querySelector('.scroll'));
    $('#pback').focus();
  },
  closePanel() {
    $('#panel').classList.add('hide');
    SFX.back();
    clearInterval(this.pi);
    Voice.stop();
    if (G.state === 'title') this.title();
  },
  settings() {
    this.panel('Settings & Graphics', (el) => settingsHTML(el));
  },
  chars() {
    this.panel('Character Select', (el) => {
      el.innerHTML = '<div id="cs"></div>';
      const w = el.firstChild;
      for (const k of WHO) {
        const c = CH[k],
          d = document.createElement('button');
        d.className = 'ch' + (SAVE.char === k ? ' on' : '');
        d.style.setProperty('--c', c.c);
        d.innerHTML = `<canvas width="420" height="420"></canvas><h3>${esc(c.n)}</h3><p><b>${c.sp}.</b> ${c.spd}.</p>${Object.entries(
          c.stats,
        )
          .map(
            ([n, v]) =>
              `<div class="sbar"><span>${n}<b>${v}</b></span><div><i style="width:0;transition:width .7s"></i></div></div>`,
          )
          .join('')}`;
        w.appendChild(d);
        setTimeout(() => $$('.sbar i', d).forEach((b, i) => (b.style.width = Object.values(c.stats)[i] + '%')), 60);
        d.onclick = () => {
          SAVE.char = k;
          P.who = k;
          stowSafe();
          $$('.ch', w).forEach((q) => q.classList.toggle('on', q === d));
          SFX.tag();
          d.talk = G.rt + 3.4;
          Voice.say(k, pick(BARK[k].catch));
          if (hasSave()) saveGame(true);
        };
      }
      clearInterval(this.pi);
      this.pi = setInterval(() => {
        $$('.ch', w).forEach((d, i) =>
          portrait($('canvas', d), WHO[i], performance.now() / 1000, d.talk > G.rt, shade(CH[WHO[i]].c, 0.35)),
        );
      }, 50);
    });
  },
  missionList(el, launch) {
    let f = '1';
    const draw = () => {
      const L =
        f === 'h'
          ? MIS.filter((m) => m.h)
          : f === '4'
            ? [...MIS.filter((m) => m.act === 4), ...Object.values(ENDS)]
            : f === 's'
              ? SIDE
              : MIS.filter((m) => m.act == f);
      el.innerHTML =
        `<div class="filters">${[
          ['1', 'Act I'],
          ['2', 'Act II'],
          ['3', 'Act III'],
          ['4', 'Act IV / Endings'],
          ['h', 'Heists'],
          ['s', 'Strangers & Freaks'],
        ]
          .map(([k, n]) => `<button data-f="${k}" class="${k === f ? 'on' : ''}">${n}</button>`)
          .join('')}</div>` +
        L.map((m) => {
          const d = SAVE.done[m.id] || SAVE.side[m.id] || (SAVE.ending === m.id ? 1 : 0);
          return `<div class="mrow"><div class="no" style="background:${CH[m.who].c}">${m.id}</div><div><h4>${d ? '✔ ' : ''}${esc(m.t)}</h4><p>${esc(m.b)}</p></div><div class="medal" title="${MEDN[d] || ''}">${MEDI[d] || ''}</div><button class="btn sm" data-m="${m.id}">Launch</button></div>`;
        }).join('');
      $$('[data-f]', el).forEach(
        (b) =>
          (b.onclick = () => {
            f = b.dataset.f;
            SFX.blip();
            draw();
          }),
      );
      $$('[data-m]', el).forEach(
        (b) =>
          (b.onclick = () => {
            const id = b.dataset.m,
              m = ENDS[id] || SIDE.find((s) => s.id === id) || MIS[id - 1];
            SFX.select();
            launch(m);
          }),
      );
    };
    draw();
  },
  replay() {
    this.panel('Mission Replay', (el) =>
      this.missionList(el, (m) => {
        $('#panel').classList.add('hide');
        startGame(m);
      }),
    );
  },
  voices() {
    this.panel('Voice & Audio Tester', (el) => {
      el.innerHTML = `<p style="margin-bottom:12px">${esc(Voice.status)}</p><div id="vt"></div>`;
      const w = $('#vt', el);
      for (const k of ['brad', 'kyle', 'cletus', 'chente', 'morales', 'beto']) {
        const v = VOX[k],
          vo = Voice.pickV(k);
        w.insertAdjacentHTML(
          'beforeend',
          `<div class="mrow"><div class="no" style="background:${v.c}">${v.n[0]}</div><div><h4>${v.n}</h4><p>${vo ? esc(vo.name) : 'no system voice: retro blips'} · pitch ${v.p} · rate ${v.r}</p></div><button class="btn sm" data-v="${k}" data-t="1">System voice</button><button class="btn sm alt" data-v="${k}" data-t="3">Retro blips</button></div>`,
        );
      }
      w.insertAdjacentHTML(
        'beforeend',
        `<h3 style="margin:18px 0 8px;color:var(--gold);font-family:var(--slab)">Soundboard</h3><div class="mbtns">${[
          ['trumpets', 'pass'],
          ['chancla', 'slap'],
          ['explosion', 'boom'],
          ['gunshot', 'pistol'],
          ['guitarrón launcher', 'rocket'],
          ['heat alert', 'heat'],
          ['guitar chord', 'chord'],
          ['taxi horn', 'taxi'],
          ['taco jingle', 'jingle'],
        ]
          .map(([n, s]) => `<button class="btn alt sm" data-s="${s}">${n}</button>`)
          .join('')}</div><div id="vs" style="margin-top:12px"></div>`,
      );
      $$('[data-v]', el).forEach(
        (b) => (b.onclick = () => Voice.say(b.dataset.v, pick(BARK[b.dataset.v].catch), +b.dataset.t)),
      );
      $$('[data-s]', el).forEach((b) => (b.onclick = () => SFX[b.dataset.s]()));
      settingsHTML($('#vs', el), ['Audio and voices']);
    });
  },
  guideHTML() {
    const K = [
      ['W A S D / arrows', 'Move and drive'],
      ['Mouse', 'Look around and aim'],
      ['Left / right click', 'Fire / aim over the shoulder'],
      ['V', 'Camera: Close, Far, First person, Cinematic'],
      ['Scroll', 'Zoom the camera'],
      ['E', 'Enter or exit vehicles, start missions, shop, chat'],
      ['F', 'Special ability'],
      ['Shift', 'Sprint'],
      ['1  2  3', 'Tag in Brad, Kyle or Cletus'],
      ['Space', 'Jump on foot, handbrake in vehicles, climb when flying'],
      ['Z / X or Q', 'Change weapon'],
      ['C', 'Nitro or hydraulics'],
      ['T', 'Shout a Spanglish threat'],
      ['R', 'Next radio station'],
      ['H', 'Horn'],
      ['M', 'Map'],
      ['Esc or P', 'Pause'],
      ['F11', 'Fullscreen'],
    ];
    return `<div class="cols" style="height:auto"><div class="card"><h3>Controls</h3>${K.map(([k, t]) => `<div class="row"><kbd>${k}</kbd><span style="text-align:right;font-size:15px">${t}</span></div>`).join('')}</div><div><div class="card" style="margin-bottom:16px"><h3>The Spanish Meter</h3><p style="line-height:1.55;font-size:15px">Everyone starts at level 1, where shops charge gringos double. Chat with people on the street (<kbd>E</kbd>), pick the right meaning, and finish missions to level up. Each level lowers prices, adds a new line to shout with <kbd>T</kbd>, and makes it more likely to work.</p></div><div class="card"><h3>Five-Chancla Heat</h3>${[
      ['🩴', 'Vecinos', 'Abuelas with homing sandals, and one local patrol car'],
      ['🩴🩴', 'Policía Municipal', 'More patrol cars'],
      ['🩴🩴🩴', 'Policía Estatal', 'Roadblocks'],
      ['🩴🩴🩴🩴', 'Federales', 'Armored trucks and tactical squads'],
      ['🩴🩴🩴🩴🩴', 'Ejército Mexicano', 'Humvees, a tank and an attack helicopter'],
    ]
      .map(
        ([a, b, c]) =>
          `<div class="row"><span>${a}</span><span style="text-align:right;font-size:14.5px"><b>${b}.</b> ${c}</span></div>`,
      )
      .join(
        '',
      )}<p style="line-height:1.55;font-size:15px;margin-top:10px">Stay out of sight until the chanclas stop blinking. Chancla to the face? That one is on you.</p></div></div></div>`;
  },
  guide() {
    this.panel('Controls & Gringo Guide', (el) => {
      el.innerHTML = this.guideHTML();
    });
  },
  /* --- pause --- */
  pause(tab) {
    if (G.state !== 'play' || UI.failOpen) return;
    G.paused = true;
    this.tune = false;
    freeMouse();
    SFX.chord();
    Voice.stop();
    $('#pause').classList.remove('hide');
    if (tab !== undefined) this.tab = tab;
    document.documentElement.style.setProperty('--ac', CH[P.who].c);
    const r = regionAt(P.x, P.y);
    $('#pstat').innerHTML =
      `<div><b>$${fmt(SAVE.cash)} USD</b><br>${fmt(SAVE.cash * 18)} MXN<br>Spanish LVL ${SAVE.spanish} · ${r.name}</div><canvas width="120" height="120"></canvas><button class="btn sm" id="rsm">Resume</button>`;
    $('#rsm').onclick = () => this.resume();
    portrait($('#pstat canvas'), P.who, 1, 0, shade(CH[P.who].c, 0.4));
    const T = ['Map', 'Brief', 'Stats', 'Missions', 'Radio & Audio', 'Settings & Cheats'];
    $('#tabs').innerHTML = T.map((t, i) => `<button role="tab" data-i="${i}">${t}</button>`).join('');
    $$('#tabs button').forEach(
      (b) =>
        (b.onclick = () => {
          this.go(+b.dataset.i);
          SFX.pluck();
        }),
    );
    this.go(this.tab);
  },
  resume() {
    G.paused = false;
    setTimeout(lockMouse, 60);
    this.tune = false;
    $('#pause').classList.add('hide');
    SFX.back();
    cancelAnimationFrame(this.mr);
    for (const k in KEY) KEY[k] = false;
    MOUSE.down = false;
  },
  go(i) {
    this.tab = (i + 6) % 6;
    this.tune = false;
    $$('#tabs button').forEach((b, k) => b.classList.toggle('on', k === this.tab));
    const b = $('#pbody');
    b.innerHTML = '';
    [this.tMap, this.tBrief, this.tStats, this.tMis, this.tRadio, this.tSet][this.tab].call(this, b);
  },
  tMap(b) {
    b.innerHTML =
      '<div id="mapwrap"><canvas id="mapc"></canvas></div><div id="maphelp"><span>Click a landmark for a ride. Click anywhere else to set a waypoint.</span><span>Scroll to zoom, drag to pan.</span><span>🎴 mission 💀 heist 🌮 heal 🍺 save 🔧 weapons 🏠 for sale</span></div>';
    const c = $('#mapc'),
      w = $('#mapwrap');
    const fit = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      c.width = w.clientWidth * d;
      c.height = w.clientHeight * d;
    };
    fit();
    const V2 = { z: 1, x: P.x, y: P.y };
    const base = () => Math.min(w.clientWidth / W, w.clientHeight / H);
    const clampV = () => {
      const s = base() * V2.z,
        hw = w.clientWidth / 2 / s,
        hh = w.clientHeight / 2 / s;
      V2.x = hw >= W / 2 ? W / 2 : clamp(V2.x, hw, W - hw);
      V2.y = hh >= H / 2 ? H / 2 : clamp(V2.y, hh, H - hh);
    };
    const pts = () => [
      ...Object.values(PLACES)
        .filter((p) => !p.sea)
        .map((p) => ({ x: p.x, y: p.y, n: p.name, ic: p.key === 'arena' ? '🤼' : '◆', k: 'lm' })),
      ...SHOPLIST.map((s) => ({
        x: s.x,
        y: s.y + 26,
        n: s.name,
        ic: { taco: '🌮', cantina: '🍺', ferre: '🔧' }[s.t],
        k: 'shop',
      })),
      ...blips().map((q) => ({
        x: q.x,
        y: q.y,
        ic: q.ic,
        c: q.c,
        n: q.m ? q.m.t : q.pr ? q.pr.t : 'Objective',
        m: q.m,
        k: 'b',
      })),
    ];
    const S = (x, y) => {
      const s = base() * V2.z;
      return [(x - V2.x) * s + w.clientWidth / 2, (y - V2.y) * s + w.clientHeight / 2];
    };
    const draw = () => {
      if (!c.isConnected) return;
      const d = c.width / w.clientWidth,
        g = c.getContext('2d'),
        s = base() * V2.z;
      clampV();
      g.setTransform(d, 0, 0, d, 0, 0);
      g.fillStyle = '#3aa6c0';
      g.fillRect(0, 0, c.width, c.height);
      const [ox, oy] = S(0, 0);
      g.drawImage(MAPC, ox, oy, W * s, H * s);
      if (M.route) {
        g.strokeStyle = CH[P.who].c;
        g.lineWidth = 5;
        g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(...S(P.x, P.y));
        for (const n of M.route) g.lineTo(...S(n.x, n.y));
        g.stroke();
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const [t, x, y] of [
        ['SIERRA MADRE NORTE', 9600, 1500],
        ['LOS ALTOS & TIERRA ROJA', 2300, 5600],
        ['SAN CRISTÓBAL', 8000, 3000],
        ['LA SELVA & COSTA VERDE', 13200, 7700],
        ['PUERTO DORADO', 7600, 9250],
      ]) {
        const [a, b2] = S(x, y);
        g.font = `800 ${clamp(13 * V2.z, 12, 24)}px Rockwell,Georgia,serif`;
        g.lineWidth = 5;
        g.strokeStyle = 'rgba(255,246,223,.9)';
        g.strokeText(t, a, b2);
        g.fillStyle = INK;
        g.fillText(t, a, b2);
      }
      for (const p of pts()) {
        const [a, b2] = S(p.x, p.y);
        const r = p.k === 'b' ? 13 : p.k === 'shop' ? 10 : 6;
        if (p.k === 'shop' && V2.z < 1.3) continue;
        g.fillStyle = INK;
        circ(g, a, b2, r + 2);
        g.fill();
        g.fillStyle = p.c || (p.k === 'lm' ? '#ff2a85' : '#fff6df');
        circ(g, a, b2, r);
        g.fill();
        if (p.k !== 'lm' || p.ic !== '◆') {
          g.font = r * 1.25 + 'px serif';
          g.fillStyle = '#fff';
          g.fillText(p.ic, a, b2 + 1);
        }
        if (p.k === 'lm' && V2.z > 1.7) {
          g.font = '700 12.5px "Trebuchet MS",sans-serif';
          g.lineWidth = 4;
          g.strokeStyle = '#fff6df';
          g.strokeText(p.n, a, b2 - 16);
          g.fillStyle = INK;
          g.fillText(p.n, a, b2 - 16);
        }
      }
      if (G.way) {
        const [a, b2] = S(G.way.x, G.way.y);
        g.strokeStyle = '#ff2a85';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(a - 8, b2 - 8);
        g.lineTo(a + 8, b2 + 8);
        g.moveTo(a + 8, b2 - 8);
        g.lineTo(a - 8, b2 + 8);
        g.stroke();
      }
      const [a, b2] = S(P.x, P.y);
      g.save();
      g.translate(a, b2);
      g.rotate(P.a);
      g.fillStyle = CH[P.who].c;
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      poly(g, [14, 0, -9, -9, -4, 0, -9, 9]);
      g.fill();
      g.stroke();
      g.restore();
    };
    draw();
    addEventListener(
      'resize',
      () => {
        if (c.isConnected) {
          fit();
          draw();
        }
      },
      { once: true },
    );
    c.addEventListener(
      'wheel',
      (e) => {
        V2.z = clamp(V2.z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), 1, 7);
        pop(null);
        draw();
      },
      { passive: true },
    );
    let dr = null;
    c.onpointerdown = (e) => {
      dr = { x: e.clientX, y: e.clientY, vx: V2.x, vy: V2.y, m: 0 };
      c.setPointerCapture(e.pointerId);
    };
    c.onpointermove = (e) => {
      if (!dr) return;
      const dx = e.clientX - dr.x,
        dy = e.clientY - dr.y;
      if (Math.hypot(dx, dy) > 6) dr.m = 1;
      if (dr.m) {
        const s = base() * V2.z;
        V2.x = dr.vx - dx / s;
        V2.y = dr.vy - dy / s;
        pop(null);
        draw();
      }
    };
    const pop = (p, a, b2) => {
      const o = $('#mappop');
      if (o) o.remove();
      if (!p) return;
      const d = document.createElement('div');
      d.id = 'mappop';
      d.style.left = clamp(a - 125, 6, w.clientWidth - 256) + 'px';
      d.style.top = (b2 > w.clientHeight * 0.55 ? Math.max(6, b2 - 190) : b2 + 18) + 'px';
      d.innerHTML = `<h4>${esc(p.n)}</h4><p>${esc(p.m ? p.m.b : regionAt(p.x, p.y).name)}</p><button class="btn" id="ft">Fast travel: Ride Gringo ($50)</button><button class="btn alt" id="wp">Set waypoint</button>`;
      w.appendChild(d);
      $('#ft').onclick = () => {
        fastTravel(p);
      };
      $('#wp').onclick = () => {
        G.way = { x: p.x, y: p.y };
        M.routeT = 0;
        SFX.blip();
        pop(null);
        draw();
      };
    };
    c.onpointerup = (e) => {
      const was = dr;
      dr = null;
      if (!was || was.m) return;
      const r = c.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      let b3 = null,
        bd = 20;
      for (const p of pts()) {
        if (p.k === 'shop' && V2.z < 1.3) continue;
        const [a, q] = S(p.x, p.y),
          d = Math.hypot(a - x, q - y) - (p.k === 'b' ? 4 : 0);
        if (d < bd) {
          bd = d;
          b3 = p;
        }
      }
      SFX.tick();
      if (b3) {
        pop(b3, ...S(b3.x, b3.y));
      } else {
        pop(null);
        const s = base() * V2.z;
        const wx = (x - w.clientWidth / 2) / s + V2.x,
          wy = (y - w.clientHeight / 2) / s + V2.y;
        G.way = G.way && dist(G.way.x, G.way.y, wx, wy) < 300 ? null : { x: wx, y: wy };
        M.routeT = 0;
        draw();
      }
    };
  },
  tBrief(b) {
    const m = M.a || M.next();
    b.innerHTML = `<div class="cols"><div class="card"><h3>${m ? esc(m.t) : 'Story complete'}</h3><p style="line-height:1.5;margin-bottom:10px">${m ? esc(m.b) : 'Every mission is done. The other endings are in the Missions tab.'}</p><ul class="check">${M.a ? M.a.s.map((s, i) => `<li class="${i < M.i ? 'ok' : i === M.i ? 'now' : ''}">${esc(s.k === 'cut' ? 'Scene' : s.x)}${i === M.i && s.k !== 'cut' && ST[s.k].tag && M.st ? esc(ST[s.k].tag(M.st)) : ''}</li>`).join('') : m ? `<li class="now">Meet ${CH[m.who].s} at ${esc(pl(m.at).name)}</li>` : ''}</ul>${M.a ? '<button class="btn red sm" id="ab" style="margin-top:12px">Abandon mission</button>' : ''}</div><div class="card log"><h3>Dialogue and radio log</h3>${
      LOG.length
        ? [...LOG]
            .reverse()
            .map((l) => `<p><b style="color:${l.c || '#fff'}">${esc(l.w)}</b>${esc(l.t)}</p>`)
            .join('')
        : '<p>Nobody has said anything yet. Suspicious.</p>'
    }</div></div>`;
    const a = $('#ab');
    if (a)
      a.onclick = () => {
        M.abandon();
        this.resume();
        toast('Mission abandoned.');
      };
  },
  tStats(b) {
    const s = SAVE.stats,
      l = SAVE.spanish,
      nx = XPN[l] || XPN[9],
      pv = XPN[l - 1],
      done = MIS.filter((m) => SAVE.done[m.id]).length;
    const bar = (n, v, t) =>
      `<div class="sbar"><span>${n}<b>${t}</b></span><div><i style="width:${clamp(v, 0, 100)}%"></i></div></div>`;
    b.innerHTML = `<div class="cols"><div class="card"><h3>Spanish fluency</h3>${bar('Level ' + l + ' of 10', l * 10, l >= 10 ? 'Fluent-ish' : `${SAVE.xp - pv} / ${nx - pv} XP`)}${bar('To next level', l >= 10 ? 100 : ((SAVE.xp - pv) / (nx - pv)) * 100, l >= 10 ? 'max' : Math.round(((SAVE.xp - pv) / (nx - pv)) * 100) + '%')}<p style="margin:10px 0;font-size:15px">Shops charge you <b>${discount()}%</b> of list price.</p><h3>Threats you can shout</h3><ul class="check">${SPL.map((t, i) => `<li class="${i < l ? 'ok' : ''}">${i < l ? esc(t) : 'Unlocks at level ' + (i + 1)}</li>`).join('')}</ul></div><div class="card"><h3>Gringo progress</h3>${bar('Story', (done / 65) * 100, done + ' / 65')}${bar('Total pesos laundering', Math.min(100, (s.pesos / 2e6) * 100), fmt(s.pesos) + ' MXN')}<div class="grid2" style="margin-top:14px">${[
      ['Chanclas dodged', s.dodged],
      ['Birria tacos delivered', s.tacos],
      ['Goons eliminated', s.sicarios],
      ['Vehicles stolen', s.stolen],
      ['Explosions', s.boom],
      ['Street chats', s.chats],
      ['Times sunburned', s.burned],
      ['Miles driven', Math.round(s.km)],
    ]
      .map(([n, v]) => `<div class="num"><b>${fmt(v)}</b><span>${n}</span></div>`)
      .join('')}</div></div></div>`;
  },
  tMis(b) {
    b.innerHTML = '<div class="scroll"></div>';
    this.missionList(b.firstChild, (m) => {
      this.resume();
      M.a && M.abandon();
      M.start(m, true);
    });
  },
  tRadio(b) {
    this.tune = true;
    b.innerHTML = `<div class="scroll"><div class="card" style="margin-bottom:14px"><h3>Car radio</h3><div class="mbtns">${STN.filter(
      (s) => !s.hidden,
    )
      .map((s, i) => `<button class="btn ${SET.station === i ? '' : 'alt'}" data-st="${i}">${s.n}</button>`)
      .join('')}</div><p id="stl" style="margin-top:10px;font-size:15px"></p></div><div id="ra"></div></div>`;
    const sl = () => {
      const l = Radio.line();
      $('#stl').textContent = l ? `${l[0]}: “${l[1]}”` : STN[0].tag;
    };
    sl();
    $$('[data-st]', b).forEach(
      (q) =>
        (q.onclick = () => {
          SET.station = +q.dataset.st;
          saveSettings();
          $$('[data-st]', b).forEach((z) => z.classList.toggle('alt', z !== q));
          SFX.blip();
          sl();
        }),
    );
    settingsHTML($('#ra'), ['Audio and voices']);
  },
  tSet(b) {
    b.innerHTML =
      '<div class="scroll"><div id="ss"></div><div class="mbtns" style="margin:20px 0"><button class="btn" id="sv">Save game</button><button class="btn alt" id="gd">Controls & guide</button><button class="btn alt" id="rs">Reset progress</button><button class="btn alt" id="tt">Return to startup menu</button><button class="btn red" id="qq">Quit to desktop (.exe)</button></div></div>';
    settingsHTML($('#ss'), ['Graphics', 'Gameplay', 'Cheats']);
    $('#sv').onclick = () => {
      saveGame();
      SFX.good();
    };
    $('#gd').onclick = () => this.guide();
    $('#rs').onclick = () =>
      modal('Reset all progress?', 'This erases your missions, cash, properties and Spanish. It cannot be undone.', [
        ['Keep my progress', null],
        [
          'Erase it',
          () => {
            store.del(GKEY);
            SAVE = newSave();
            this.resume();
            toTitle(true);
          },
          'red',
        ],
      ]);
    $('#tt').onclick = () => {
      this.resume();
      toTitle();
    };
    $('#qq').onclick = quitDesktop;
  },
  /* --- mission results --- */
  passed(m, md, rw, t) {
    banner(
      '¡MISIÓN CUMPLIDA!',
      `${m.t}  ·  ${MEDI[md]} ${MEDN[md]}  ·  +$${fmt(rw)}  ·  ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`,
      CH[P.who].c,
      5.5,
    );
    const n = M.next();
    if (n && !m.side) setTimeout(() => toast(`Next up: ${n.t}, at ${pl(n.at).name}. It is on your map.`), 3000);
  },
  fail(t, why) {
    this.failOpen = true;
    const x = modal('Misión fallida', `<b>${esc(t)}</b><br>${esc(why || '')}`, [
      ['Retry from checkpoint', () => M.retry()],
      ['Give up', () => M.abandon(), 'alt'],
    ]);
  },
  choice(cb) {
    const m = $('#modal');
    G.modal = true;
    freeMouse();
    m.innerHTML = `<div class="mbox" style="width:min(860px,97vw)"><h2>Three phones. One Kyle.</h2><p>Pick how it ends. You can replay the other two from Missions.</p><div class="endo">${[
      ['A', '📝', 'Sign with Don Chente', 'Adiós, Cletus. Dental is included.'],
      ['B', '🌇', 'Testify for Morales', 'Sunset on the Pyramid. Bring a net.'],
      ['C', '🔔', "Ring Don Beto's bell", '¡Viva la Fiesta! Everybody in the ring.'],
    ]
      .map(
        ([k, i, t, d]) =>
          `<button class="opt" data-e="${k}"><span class="big">${i}</span><span>${t}<small>${d}</small></span></button>`,
      )
      .join('')}</div></div>`;
    m.classList.remove('hide');
    $$('[data-e]', m).forEach(
      (b) =>
        (b.onclick = () => {
          SFX.select();
          closeModal();
          cb(b.dataset.e);
        }),
    );
  },
  ending(e) {
    setTimeout(
      () =>
        modal(e.t, esc(e.fin) + '<br><br><b>Thank you for playing Chancla Heat.</b>', [
          ['Keep playing', null],
          ['Startup menu', () => toTitle(), 'alt'],
        ]),
      1500,
    );
  },
  quiz(q, o, a, cb) {
    const m = $('#modal');
    G.modal = true;
    freeMouse();
    m.innerHTML = `<div class="mbox"><h2>${esc(q)}</h2><p>What did they mean?</p>${o.map((t, i) => `<button class="opt" data-q="${i}"><span>${i + 1}. ${esc(t)}</span></button>`).join('')}</div>`;
    m.classList.remove('hide');
    Voice.say('extra', q);
    $$('[data-q]', m).forEach(
      (b) =>
        (b.onclick = () => {
          closeModal();
          cb(o[b.dataset.q] === a);
        }),
    );
  },
  shop(s) {
    const d = discount() / 100,
      m = $('#modal');
    G.modal = true;
    freeMouse();
    const pr = (n) => Math.round(n * d);
    let L = [];
    if (s.t === 'taco')
      L = [
        [
          'Three tacos al pastor',
          'Full health',
          pr(30),
          () => {
            P.hp = 100;
            SFX.heal();
            SAVE.stats.chats++;
          },
        ],
        [
          'Agua de jamaica',
          'Refills your special',
          pr(20),
          () => {
            P.sp = 100;
            SFX.heal();
          },
        ],
      ];
    else if (s.t === 'cantina')
      L = [
        [
          'Rest and save',
          'Full health, sleep six hours, save',
          pr(25),
          () => {
            P.hp = 100;
            SAVE.time = (SAVE.time + 0.25) % 1;
            HEAT.clear(true);
            saveGame();
            SFX.heal();
          },
        ],
      ];
    else
      L = [
        [
          'Body armor',
          'Dented, but yours',
          pr(250),
          () => {
            P.armor = 100;
            SFX.good();
          },
        ],
        ...Object.entries(WPN)
          .filter(([k, w]) => w.price)
          .map(([k, w]) => [
            w.ic + ' ' + w.n,
            `${w.qty} rounds · you have ${SAVE.ammo[k]}`,
            pr(w.price),
            () => {
              SAVE.own[k] = 1;
              SAVE.ammo[k] = Math.min(w.max, SAVE.ammo[k] + w.qty);
              P.wp = k;
              SFX.coin();
            },
          ]),
      ];
    const say =
      SAVE.spanish < 3
        ? '“Gringo price. Very special. Only double.”'
        : SAVE.spanish < 7
          ? '“Your accent hurts, but I admire it.”'
          : '“¡Pásale, vecino! Friend price.”';
    const draw = () => {
      m.innerHTML = `<div class="mbox"><h2>${esc(s.name)}</h2><p>${say} You have <b>$${fmt(SAVE.cash)}</b>.</p>${L.map((l, i) => `<button class="opt" data-b="${i}" ${SAVE.cash < l[2] ? 'disabled' : ''}><span>${l[0]}<small>${l[1]}</small></span><span>$${l[2]}</span></button>`).join('')}<div class="mbtns" style="margin-top:14px"><button class="btn" id="lv">Leave</button></div></div>`;
      $$('[data-b]', m).forEach(
        (b) =>
          (b.onclick = () => {
            const l = L[b.dataset.b];
            if (SAVE.cash < l[2]) return;
            SAVE.cash -= l[2];
            l[3]();
            draw();
          }),
      );
      $('#lv').onclick = closeModal;
    };
    draw();
    m.classList.remove('hide');
  },
};
function stowSafe() {
  const c = SAVE.chars[P.who];
  P.hp = c.hp;
  P.armor = c.armor;
  P.sp = c.sp;
}
