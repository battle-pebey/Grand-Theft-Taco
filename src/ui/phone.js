'use strict';
/* ---------- the phone (Up Arrow): a real 3D phone body with a live screen ---------- */
const PHONES = {
  pro: { f: 'models/phones/phone_expensive.glb', h: 560, cls: 'pro', cols: 3 },
  cheap: { f: 'models/phones/phone_cheap.glb', h: 590, cls: 'cheap', cols: 3 },
};
const phoneOf = (w) => PHONES[CH[w].phone || (w === 'brad' ? 'pro' : 'cheap')] || PHONES.cheap;
/* picture of the phone from the front, and where its display is, as fractions of the picture */
function phoneBody(k) {
  if (k.pic) return k.pic;
  const load = () =>
    new Promise((ok, no) => {
      if (!THREE.GLTFLoader) return no(new Error('no model loader'));
      new THREE.GLTFLoader().load(k.f, ok, undefined, no);
    });
  k.pic = load().then((m) => {
    const r = STU.init(),
      s = new THREE.Scene(),
      b = new THREE.Box3().setFromObject(m.scene),
      z = b.getSize(new THREE.Vector3()),
      c = b.getCenter(new THREE.Vector3()),
      pad = 1.02,
      hh = (z.y / 2) * pad,
      hw = (z.x / 2) * pad,
      cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, 0.001, 10);
    s.environment = STU.env();
    const l = new THREE.DirectionalLight(0xffffff, 1.4);
    l.position.set(-1, 1.5, 2);
    s.add(l, m.scene);
    cam.position.set(c.x, c.y, 2);
    cam.lookAt(c.x, c.y, 0);
    const scr = m.scene.getObjectByName('screen');
    scr.visible = false;
    const q = new THREE.Box3().setFromObject(scr),
      ph = 1120,
      pw = Math.round((ph * hw) / hh);
    r.setSize(pw, ph, false);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1;
    r.setClearColor(0, 0);
    r.render(s, cam);
    const cv2 = mk(pw, ph);
    cv2.getContext('2d').drawImage(r.domElement, 0, 0);
    return {
      cv: cv2,
      ar: pw / ph,
      x: (q.min.x - c.x + hw) / (2 * hw),
      w: (q.max.x - q.min.x) / (2 * hw),
      y: (c.y + hh - q.max.y) / (2 * hh),
      h: (q.max.y - q.min.y) / (2 * hh),
    };
  });
  k.pic.catch((e) => {
    console.warn('phone model: ' + e.message);
  });
  return k.pic;
}
const APPS = [
  { k: 'contacts', n: 'Contacts', i: 'contacts', c: '#35c759' },
  { k: 'msgs', n: 'Messages', i: 'msg', c: '#2f9bff' },
  { k: 'jobs', n: 'Jobs', i: 'jobs', c: '#f2a33c' },
  { k: 'taxi', n: 'Cab', i: 'taxi', c: '#f4c20d' },
  { k: 'map', n: 'Maps', i: 'map', c: '#e5533d' },
  { k: 'bank', n: 'Bank', i: 'bank', c: '#4b5bd7' },
];
/* people who never pick up, and what their voicemail says */
const VOICEMAIL = {
  chente: 'You have reached Don Chente. If this is about the avocados, hang up. If it is not about the avocados, also hang up.',
  morales: 'This is Comandante Morales. Anything you say after the beep is evidence.',
  beto: 'You have reached Don Beto! I am either in the ring or in the hospital. Leave a message!',
  abuela: 'I do not know how this machine works. Have you eaten?',
};
const cabFare = (x, y) => Math.max(8, Math.round(5 + (dist(P.x, P.y, x, y) / 14.4 / 1609) * 22));
function phoneMsg(from, text, c) {
  const l = SAVE.msgs || (SAVE.msgs = []);
  l.unshift({ f: from, t: text, c: c || '#888', n: 1 });
  l.length = Math.min(l.length, 20);
  toast(text, { from, pic: `<i class="av" style="background:${c || '#888'}">${esc(from[0])}</i>` });
  PHONE.beep('msg');
  if (PHONE.on) PHONE.show();
}
const PHONE = {
  on: false,
  stack: [],
  beep(k) {
    const n = { msg: 'message_received', end: 'hang_up', open: 'phone_open', close: 'phone_close' }[k] || 'key_press';
    if (k !== 'ring' && UISND.play(n, k === 'end' ? 0.3 : k ? 0.6 : 0.4)) return;
    if (k === 'msg') {
      tone(1046, 0, 0.09, { type: 'sine', v: 0.14 });
      tone(1568, 0.1, 0.22, { type: 'sine', v: 0.12 });
    } else if (k === 'ring')
      for (const f of [440, 480]) tone(f, 0, 1.1, { type: 'sine', v: 0.05, at: 0.02 });
    else if (k === 'end') for (const t of [0, 0.3]) tone(480, t, 0.18, { type: 'sine', v: 0.06 });
    else tone(1900, 0, 0.025, { type: 'sine', v: 0.05 });
  },
  open(page) {
    if (this.on || !canPlay()) return;
    this.on = true;
    const k = (this.kind = phoneOf(P.who)),
      e = $('#phone');
    e.className = k.cls;
    e.style.setProperty('--ph', k.h + 'px');
    e.innerHTML = '<div class="pbody"></div><div class="scr"></div>';
    this.stack = [{ p: 'home', i: 0 }];
    if (page) this.stack.push({ p: page, i: 0 });
    phoneBody(k).then(
      (b) => {
        if (!this.on || this.kind !== k) return;
        e.classList.add('real');
        e.style.setProperty('--ar', b.ar);
        $('.pbody', e).replaceChildren(b.cv);
        const s = $('.scr', e).style;
        s.left = b.x * 100 + '%';
        s.top = b.y * 100 + '%';
        s.width = b.w * 100 + '%';
        s.height = b.h * 100 + '%';
      },
      () => {},
    );
    this.beep('open');
    this.show();
  },
  close() {
    if (!this.on) return;
    this.hang();
    this.beep('close');
    this.on = false;
    const e = $('#phone');
    e.classList.add('down');
    setTimeout(() => this.on || (e.className = 'hide'), 260);
  },
  get top() {
    return this.stack[this.stack.length - 1];
  },
  go(p, a) {
    this.stack.push({ p, a, i: 0 });
    this.show();
  },
  back() {
    this.beep();
    if (this.call) {
      this.hang();
      return;
    }
    if (this.stack.length < 2) {
      this.close();
      return;
    }
    this.stack.pop();
    this.show();
  },
  /* each page gives its title and rows: n name, s small text, i icon, c colour, f what picking it does */
  page(p, a) {
    if (p === 'contacts')
      return {
        t: 'Contacts',
        l: [
          ...WHO.filter((w) => w !== P.who).map((w) => ({
            n: CH[w].s,
            s: this.kind === PHONES.pro ? 'Call to meet up' : '',
            av: CH[w].c,
            f: () => this.dial(w, CH[w].s),
          })),
          { n: 'Cab', s: '', i: 'taxi', c: '#f4c20d', f: () => this.go('taxi') },
          ...Object.keys(VOICEMAIL).map((w) => ({ n: VOX[w].n, s: '', av: VOX[w].c, f: () => this.dial(w, VOX[w].n) })),
        ],
      };
    if (p === 'msgs') {
      const l = SAVE.msgs || [];
      return {
        t: 'Messages',
        empty: 'No messages yet.',
        l: l.map((m) => ({ n: m.f, s: m.t, av: m.c, dot: m.n, f: () => ((m.n = 0), this.go('msg', m)) })),
      };
    }
    if (p === 'msg') return { t: a.f, text: a.t, l: [] };
    if (p === 'jobs') {
      const l = [];
      for (const q of mapMarks(true))
        if (q.k === 'job')
          l.push({
            n: q.n,
            s: q.m.side ? 'Stranger' : `For ${CH[q.who].s}`,
            l: q.l,
            c: q.c,
            f: () => {
              setGPS(q.x, q.y);
              toast(`GPS set: ${q.n}.`);
              this.close();
            },
          });
      return { t: 'Jobs', empty: M.a ? 'Finish the job you are on first.' : 'No jobs right now.', l };
    }
    if (p === 'taxi') {
      const l = [],
        add = (n, q, o) => {
          const f = cabFare(q.x, q.y);
          l.push({ n, s: `$${f}`, ...o, f: () => this.cab({ x: q.x, y: q.y, n, f }) });
        };
      if (G.way) add('My waypoint', G.way, { i: 'map', c: GPSCOL.way });
      const ms = mapMarks(true).filter((m) => dist(m.x, m.y, P.x, P.y) > 250);
      for (const m of ms) if (m.k === 'job') add(m.n, m, { l: m.l, c: m.c });
      for (const t of ['ferre', 'taco', 'cantina']) {
        const s = ms.filter((m) => m.s === t).sort((q, r) => dist(q.x, q.y, P.x, P.y) - dist(r.x, r.y, P.x, P.y))[0];
        if (s) add(s.n, s, { i: s.i, c: '#9aa0a6' });
      }
      for (const q of Object.values(PLACES))
        if (!q.sea && dist(q.x, q.y, P.x, P.y) > 250) add(q.name, q, { i: 'map', c: '#9aa0a6' });
      return { t: 'Cab', l };
    }
    if (p === 'bank') {
      const own = PROPS.filter((q) => SAVE.props[q.id]);
      return {
        t: 'Bank',
        big: '$' + fmt(SAVE.cash),
        l: own.map((q) => ({ n: q.t, s: `$${q.inc} a minute`, i: 'house', c: '#35c759' })),
        empty: 'Buy a business and its income shows up here.',
      };
    }
  },
  time() {
    const h = Math.floor(SAVE.time * 24),
      m = Math.floor(((SAVE.time * 24) % 1) * 60);
    return `${h % 12 || 12}:${String(m).padStart(2, '0')}`;
  },
  show() {
    if (!this.on) return;
    const s = $('#phone .scr'),
      q = this.top,
      bar = `<div class="sbar2"><b class="clk">${this.time()}</b><span>${ico('signal')}${this.kind === PHONES.pro ? ico('wifi') : ''}${ico('battery')}</span></div>`;
    if (this.call) {
      const c = this.call;
      s.innerHTML = `${bar}<div class="pcall"><i class="av" style="background:${c.c}">${esc(c.n[0])}</i><h3>${esc(c.n)}</h3><p>${c.line === undefined ? 'Calling…' : esc(c.line || 'No answer.')}</p><div class="end">${ico('hangup')}</div></div>`;
      return;
    }
    if (q.p === 'home') {
      this.rows = APPS.map((a) => ({ f: () => this.app(a.k) }));
      const un = (SAVE.msgs || []).filter((m) => m.n).length;
      s.innerHTML = `${bar}<div class="papps">${APPS.map((a, i) => `<div class="app${i === q.i ? ' on' : ''}"><i style="background:${a.c}">${ico(a.i)}${a.k === 'msgs' && un ? `<u>${un}</u>` : ''}</i><span>${a.n}</span></div>`).join('')}</div><div class="pname">${APPS[q.i].n}</div>`;
      return;
    }
    const g = this.page(q.p, q.a);
    this.rows = g.l;
    q.i = clamp(q.i, 0, Math.max(0, g.l.length - 1));
    s.innerHTML = `${bar}<h3 class="ptitle">${esc(g.t)}</h3>${g.big ? `<div class="pbig">${g.big}</div>` : ''}${g.text ? `<div class="pmsg">${esc(g.text)}</div>` : ''}<div class="plist">${g.l
      .map(
        (r, i) =>
          `<div class="pr${i === q.i ? ' on' : ''}">${r.av ? `<i class="av" style="background:${r.av}">${esc(r.n[0])}</i>` : `<i class="av${r.l ? ' let' : ''}" style="${r.l ? 'color' : 'background'}:${r.c}">${r.l ? esc(r.l) : ico(r.i)}</i>`}<div><b>${esc(r.n)}</b>${r.s ? `<span>${esc(r.s)}</span>` : ''}</div>${r.dot ? '<u></u>' : ''}</div>`,
      )
      .join('')}${!g.l.length && g.empty ? `<p>${esc(g.empty)}</p>` : ''}</div><div class="pfoot"><span>${g.l.length ? 'Enter' : ''}</span><span>Back</span></div>`;
    const on = $('.pr.on', s);
    if (on) on.scrollIntoView({ block: 'nearest' });
  },
  app(k) {
    if (k === 'map') {
      this.close();
      UI.pause(0);
    } else this.go(k);
  },
  move(d) {
    if (this.call || !this.rows || !this.rows.length) return;
    const q = this.top,
      n = this.rows.length;
    q.i = (((q.i + d) % n) + n) % n;
    this.beep();
    this.show();
  },
  pick() {
    if (this.call) return;
    const r = this.rows && this.rows[this.top.i];
    if (!r || !r.f) return;
    this.beep();
    r.f();
  },
  key(c) {
    const home = this.top.p === 'home' && !this.call;
    if (c === 'ArrowUp') this.move(home ? -3 : -1);
    else if (c === 'ArrowDown') this.move(home ? 3 : 1);
    else if (c === 'ArrowLeft') home && this.move(-1);
    else if (c === 'ArrowRight') home && this.move(1);
    else if (c === 'Enter' || c === 'NumpadEnter') this.pick();
    else if (c === 'Backspace' || c === 'Escape') this.back();
    else return false;
    return true;
  },
  dial(w, n) {
    const c = (this.call = { w, n, c: (CH[w] || VOX[w]).c, t: 0 });
    c.ring = 0;
    c.tone = UISND.play('ringback_loop', 0.5, true);
    this.show();
  },
  hang() {
    if (!this.call) return;
    if (this.call.tone) this.call.tone();
    this.call = null;
    this.beep('end');
    this.show();
  },
  upd(dt) {
    if (!this.on) return;
    if (!canPlay()) {
      this.close();
      return;
    }
    const t = this.time();
    if (this.clk !== t) {
      this.clk = t;
      const e = $('#phone .clk');
      if (e) e.textContent = t;
    }
    const c = this.call;
    if (!c) return;
    c.t += dt;
    if (c.line === undefined) {
      if (!c.tone && (c.ring -= dt) < 0) {
        c.ring = 1.7;
        this.beep('ring');
      }
      if (c.t < 2.6) return;
      if (c.tone) c.tone();
      let r = null;
      if (VOICEMAIL[c.w]) r = { line: VOICEMAIL[c.w] };
      else if (typeof callChar === 'function') r = callChar(c.w);
      c.line = (r && r.line) || '';
      if (c.line) {
        logLine(c.n, c.line, c.c);
        Voice.say(c.w, c.line);
      }
      c.end = c.t + (c.line ? 2.5 + c.line.length * 0.07 : 2);
      this.show();
    } else if (c.t > c.end) this.hang();
  },
  /* ride to a place for a fare, skipping the trip */
  cab(p) {
    const no = M.a
      ? 'No cabs while you are on a job.'
      : HEAT.lv
        ? 'No cab will pick you up while the police want you.'
        : SAVE.cash < p.f
          ? `That ride costs $${p.f}. You have $${fmt(SAVE.cash)}.`
          : '';
    if (no) {
      toast(no);
      SFX.bad();
      return;
    }
    SAVE.cash -= p.f;
    this.close();
    const t = $('#taxi');
    t.innerHTML = `<div>${ico('taxi')}<h2>${esc(p.n)}</h2><p>${esc(pick(['Your driver, Chucho, has opinions about your shoes.', 'You are sharing this ride with a goat.', "The meter is running. So is the driver's cousin.", 'The seat belt is decorative.', 'He is steering with his knees and eating a torta.']))}</p></div>`;
    t.classList.remove('hide');
    SFX.taxi();
    G.travel = true;
    setTimeout(() => {
      if (G.state === 'play') {
        cabArrive(p);
        toast(`You paid $${p.f} for the ride.`);
      }
      t.classList.add('hide');
      G.travel = false;
    }, 2400);
  },
};
function cabArrive(p) {
  if (P.veh) exitVeh(true);
  // dropped at the door, a few steps short of the marker
  const [x, y] = isWater(p.x, p.y) || solidAt(p.x, p.y + 60, 12) ? freeSpot(p.x, p.y, 120) : [p.x, p.y + 60];
  P.x = x;
  P.y = y;
  P.vx = P.vy = 0;
  P.gy = undefined;
  P.a = CAM.yaw = Math.atan2(p.y - y, p.x - x);
  CAM.x = P.x;
  CAM.y = P.y;
  SAVE.time = (SAVE.time + 0.02) % 1;
  clearGPS();
  for (const v of VEH) if (!v.keep) v.gone = 1;
  for (const q of PED) if (!q.keep) q.gone = 1;
  purge(VEH);
  purge(PED);
  for (let i = 0; i < 24; i++) populate();
}
