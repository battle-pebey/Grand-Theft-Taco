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
  grabMouse();
  $('#modal').classList.add('hide');
  $('#modal').innerHTML = '';
  $('#modal').classList.remove('failed');
  G.modal = false;
  MOUSE.down = false;
}
const MEDN = ['', 'Bronze Sombrero', 'Silver Taco', 'Gold Avocado'];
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
        'radar',
        'Radar',
        'seg',
        [
          ['rotate', 'Turns with you'],
          ['north', 'North up'],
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
      ['ammo', 'Infinite ammo', 'tog'],
      ['heat5', 'Instant five-star wanted level', 'tog'],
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
    Voice.load();
    const s = hasSave(),
      n = M.next();
    const it = [
      [s ? 'Continue' : 'Story', () => startGame(), s ? (n ? 'Mission ' + n.id + ': ' + n.t : 'Story complete') : ''],
      ['Characters', () => UI.chars()],
      ['Missions', () => UI.replay()],
      ['Voices and sound', () => UI.voices()],
      ['Settings', () => UI.settings()],
      ['Controls', () => UI.guide()],
      ['Credits', () => UI.credits()],
      ['Quit', quitDesktop],
    ];
    const m = $('#menu');
    m.innerHTML = '';
    for (const [t, f, sm] of it) {
      const b = document.createElement('button');
      b.innerHTML = `${t}${sm ? `<small>${esc(sm)}</small>` : ''}`;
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
  /* finished missions can be replayed here; new ones start by travelling to their letter on the map */
  missionList(el, launch) {
    const live = new Map(M.a ? [] : blips().filter((b) => b.m).map((b) => [b.m, b]));
    let f = String((M.next() || { act: 1 }).act);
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
          const open = live.get(m);
          return `<div class="mrow"><div class="no" style="background:${CH[m.who].c}">${m.id}</div><div><h4>${esc(m.t)}</h4><p>${esc(m.b)}</p></div><div class="medal" style="color:${MEDC[d] || ''}" title="${MEDN[d] || ''}">${d ? ico('medal') : ''}</div>${
            d
              ? `<button class="btn sm" data-m="${m.id}">Replay</button>`
              : open && G.started
                ? `<button class="btn sm" data-gps="${m.id}">Set GPS</button>`
                : `<span class="lockd">${open ? 'On the map' : 'Locked'}</span>`
          }</div>`;
        }).join('');
      $$('[data-f]', el).forEach(
        (b) =>
          (b.onclick = () => {
            f = b.dataset.f;
            SFX.blip();
            draw();
          }),
      );
      $$('[data-gps]', el).forEach(
        (b) =>
          (b.onclick = () => {
            const q = [...live.values()].find((o) => String(o.m.id) === b.dataset.gps);
            SFX.select();
            setGPS(q.x, q.y);
            this.resume();
            toast(`GPS set: ${q.m.t}.`);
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
        `<div class="set"><h3>Soundboard</h3></div><div class="mbtns">${[
          ['trumpets', 'pass'],
          ['slap', 'slap'],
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
      ['W A S D', 'Move and drive'],
      ['Mouse', 'Look and aim'],
      ['Left / right click', 'Fire / aim'],
      ['Hold Tab', 'Weapon wheel. Scroll to change within a slot'],
      ['Hold Left Alt', 'Character wheel, with the number of jobs each one has'],
      ['F5  F6  F7', `Switch to ${WHO.map((w) => CH[w].s).join(', ')}`],
      ['Up arrow', 'Phone: calls, messages, jobs, cab, bank'],
      ['Z or Down arrow', 'Bigger radar'],
      ['F', 'Enter or leave a vehicle'],
      ['E', 'Talk, shop, horn'],
      ['Caps Lock', 'Special ability'],
      ['Shift', 'Sprint'],
      ['Space', 'Jump, handbrake'],
      ['R', 'Reload'],
      ['G', 'Throw'],
      ['Ctrl', 'Crouch'],
      ['C', 'Look behind'],
      ['H', 'Headlights'],
      ['V', 'Change the camera'],
      ['Q and .', 'Change the radio station'],
      ['Esc or P', 'Menu and map'],
      ['F11', 'Fullscreen'],
    ];
    return `<div class="cols" style="height:auto"><div class="card"><h3>Controls</h3>${K.map(([k, t]) => `<div class="row"><kbd>${k}</kbd><span class="rt">${t}</span></div>`).join('')}</div><div><div class="card" style="margin-bottom:16px"><h3>The Spanish Meter</h3><p style="line-height:1.55;font-size:15px">Everyone starts at level 1, where shops charge gringos double. Chat with people on the street (<kbd>E</kbd>), pick the right meaning, and finish missions to level up. Each level lowers prices, adds a new line to shout with <kbd>T</kbd>, and makes it more likely to work.</p></div><div class="card"><h3>Wanted level</h3>${[
      [1, 'Local patrol', 'One patrol car'],
      [2, 'City police', 'More patrol cars'],
      [3, 'State police', 'Roadblocks and a spotter helicopter'],
      [4, 'Federal agents', 'Armored trucks, spike strips and an armed helicopter'],
      [5, 'The army', 'Humvees, a tank and an attack helicopter'],
      [6, 'Manhunt', 'Everyone, everywhere. You cannot hide from this one'],
    ]
      .map(
        ([a, b, c]) =>
          `<div class="row"><span class="gst">${ico('star').repeat(a)}</span><span class="rt"><b>${b}.</b> ${c}</span></div>`,
      )
      .join(
        '',
      )}<p style="line-height:1.55;font-size:15px;margin-top:10px">Stay out of sight until the stars stop blinking.</p></div></div></div>`;
  },
  guide() {
    this.panel('Controls & Gringo Guide', (el) => {
      el.innerHTML = this.guideHTML();
    });
  },
  /* several licences require models/CREDITS.txt to be readable in the game */
  credits() {
    this.panel('Credits', (el) => {
      el.classList.add('credits');
      el.textContent = 'Loading…';
      new THREE.FileLoader().load(
        'models/CREDITS.txt',
        (t) => {
          el.innerHTML = `<p>${esc(t.replace('Show this text on a credits screen.\n', '').trim())
            .split(/\n{2,}/)
            .join('</p><p>')}</p><p>Fonts: Passion One by Fontstage and Hanken Grotesk by the Hanken Grotesk Project Authors (SIL Open Font License 1.1).
Icons: Material Design Icons by Pictogrammers (Apache License 2.0).
3D engine: Three.js (MIT).</p>`;
        },
        undefined,
        () => (el.textContent = 'The credits file is missing. It belongs at models/CREDITS.txt.'),
      );
    });
  },
  /* --- pause --- */
  pause(tab) {
    if (G.state !== 'play' || UI.failOpen) return;
    WHEEL.close(false);
    PHONE.close();
    G.paused = true;
    this.tune = false;
    freeMouse();
    SFX.select();
    Voice.stop();
    $('#pause').classList.remove('hide');
    if (tab !== undefined) this.tab = tab;
    document.documentElement.style.setProperty('--ac', CH[P.who].c);
    const r = regionAt(P.x, P.y);
    const h = Math.floor(SAVE.time * 24);
    $('#pstat').innerHTML =
      `<div><b>${esc(CH[P.who].s)}</b><span>${h % 12 || 12}:${String(Math.floor(((SAVE.time * 24) % 1) * 60)).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}, ${esc(r.name)}</span><em>$${fmt(SAVE.cash)}</em></div><canvas width="160" height="160"></canvas>`;
    portrait($('#pstat canvas'), P.who, 1, 0, shade(CH[P.who].c, -0.35));
    const T = ['Map', 'Brief', 'Stats', 'Missions', 'Audio', 'Settings'];
    $('#tabs').innerHTML = T.map((t, i) => `<button role="tab" data-i="${i}">${t}</button>`).join('');
    $$('#tabs button').forEach(
      (b) =>
        (b.onclick = () => {
          this.go(+b.dataset.i);
          SFX.hover();
        }),
    );
    this.go(this.tab);
  },
  resume() {
    G.paused = false;
    grabMouse();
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
    mapScreen(b);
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
      '<div class="scroll"><div id="ss"></div><div class="mbtns" style="margin:20px 0"><button class="btn" id="sv">Save game</button><button class="btn alt" id="gd">Controls & guide</button><button class="btn alt" id="cr">Credits</button><button class="btn alt" id="rs">Reset progress</button><button class="btn alt" id="tt">Return to startup menu</button><button class="btn red" id="qq">Quit to desktop (.exe)</button></div></div>';
    settingsHTML($('#ss'), ['Graphics', 'Gameplay', 'Cheats']);
    $('#sv').onclick = () => {
      saveGame();
      SFX.good();
    };
    $('#gd').onclick = () => this.guide();
    $('#cr').onclick = () => this.credits();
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
  passed(m, md, rw, t, goals) {
    missionPassed(m, md, rw, t, goals);
    const n = M.next();
    if (n && !m.side)
      setTimeout(
        () => G.state === 'play' && phoneMsg(CH[n.who].s, `New job: ${n.t}. Meet me at ${pl(n.at).name}.`, CH[n.who].c),
        10000,
      );
  },
  fail(t, why) {
    this.failOpen = true;
    WHEEL.close(false);
    PHONE.close();
    const x = modal('mission failed', `<b>${esc(t)}</b><br>${esc(why || '')}`, [
      ['Retry from checkpoint', () => M.retry()],
      ['Give up', () => M.abandon(), 'alt'],
    ]);
    x.classList.add('failed');
  },
  choice(cb) {
    const m = $('#modal');
    G.modal = true;
    freeMouse();
    m.innerHTML = `<div class="mbox" style="width:min(860px,97vw)"><h2>Three phones. One Kyle.</h2><p>Pick how it ends. You can replay the other two from Missions.</p><div class="endo">${[
      ['A', 'sign', 'Sign with Don Chente', 'Adiós, Cletus. Dental is included.'],
      ['B', 'sunset', 'Testify for Morales', 'Sunset on the Pyramid. Bring a net.'],
      ['C', 'bell', "Ring Don Beto's bell", '¡Viva la Fiesta! Everybody in the ring.'],
    ]
      .map(
        ([k, i, t, d]) =>
          `<button class="opt" data-e="${k}"><span class="big">${ico(i)}</span><span>${t}<small>${d}</small></span></button>`,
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
        modal(e.t, esc(e.fin) + '<br><br><b>Thank you for playing Grand Theft Taco.</b>', [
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
          .filter(([k, w]) => w.price && canUse(k) && !(w.mel && SAVE.own[k]))
          .map(([k, w]) => [
            w.n,
            (w.desc ? w.desc + ' ' : '') +
              (w.mel ? 'Never runs out.' : `${w.qty} ${w.thr ? 'pieces' : 'rounds'}. You have ${SAVE.ammo[k] || 0}.`),
            pr(w.price),
            () => {
              SAVE.own[k] = 1;
              if (!w.mel) SAVE.ammo[k] = Math.min(w.max, (SAVE.ammo[k] || 0) + w.qty);
              holdWeapon(k);
              SFX.coin();
            },
            k,
          ]),
      ];
    const say =
      SAVE.spanish < 3
        ? '“Gringo price. Very special. Only double.”'
        : SAVE.spanish < 7
          ? '“Your accent hurts, but I admire it.”'
          : '“¡Pásale, vecino! Friend price.”';
    let top = 0;
    const draw = () => {
      m.innerHTML = `<div class="mbox shop"><div class="shead"><h2>${esc(s.name)}</h2><b>$${fmt(SAVE.cash)}</b></div><p>${say}</p><div class="slist scroll">${L.map(
        (l, i) =>
          `<button class="opt" data-b="${i}" ${SAVE.cash < l[2] ? 'disabled' : ''}>${l[4] ? '<canvas width="220" height="84"></canvas>' : `<i>${ico(s.t === 'taco' ? 'food' : s.t === 'cantina' ? 'bar' : 'shield')}</i>`}<span>${esc(l[0])}<small>${esc(l[1])}</small></span><span class="price">$${fmt(l[2])}</span></button>`,
      ).join('')}</div><div class="mbtns"><button class="btn" id="lv">Leave</button></div></div>`;
      const sl = $('.slist', m);
      sl.scrollTop = top;
      sl.onscroll = () => (top = sl.scrollTop);
      $$('[data-b]', m).forEach((b) => {
        const l = L[b.dataset.b];
        if (l[4]) weaponPic($('canvas', b), l[4]);
        b.onclick = () => {
          if (SAVE.cash < l[2]) return;
          SAVE.cash -= l[2];
          l[3]();
          draw();
        };
      });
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
