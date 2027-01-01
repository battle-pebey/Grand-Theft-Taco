'use strict';
/* ---------- HUD: radar, stars, money, ammo, objective, notices ---------- */
function toast(t, o = {}) {
  const b = $('#toasts'),
    d = document.createElement('div');
  d.innerHTML = o.from ? `${o.pic || ''}<div><b>${esc(o.from)}</b>${esc(t)}</div>` : `<div>${esc(t)}</div>`;
  if (o.from) d.className = 'msg';
  b.appendChild(d);
  while (b.children.length > 4) b.firstChild.remove();
  setTimeout(() => d.classList.add('out'), o.from ? 7200 : 4800);
  setTimeout(() => d.remove(), o.from ? 7600 : 5200);
}
let tickT = 0;
function ticker(n, t) {
  $('#tick').innerHTML = `<b>${esc(n)}</b>${esc(t)}`;
  $('#tick').style.opacity = 1;
  tickT = 5;
}
/* big centred message; mission names get their own quieter title card */
let banT = 0,
  titT = 0;
function banner(t, s, c, d = 2.2, k) {
  if (/^(MISSION|STRANGERS|FINALE)/.test(k || '')) {
    const e = $('#mtitle');
    e.classList.add('hide');
    void e.offsetWidth;
    e.style.setProperty('--bc', c || '#fff');
    e.innerHTML = `<h1>${esc(t)}</h1><p>${esc(s || '')}</p>`;
    e.classList.remove('hide');
    titT = d + 2;
    return;
  }
  const b = $('#ban'),
    dead = t === 'WASTED' || t === 'BUSTED';
  b.className = 'hide';
  void b.offsetWidth;
  b.innerHTML =
    (k && !dead ? `<small>${esc(k.toLowerCase())}</small>` : '') +
    `<h1>${esc(t.toLowerCase())}</h1>${s ? `<p>${esc(s)}</p>` : ''}`;
  b.style.setProperty('--bc', c || '#fff');
  b.className = dead ? 'dead' : '';
  banT = d;
}
const HUDC = {};
function setT(id, v) {
  if (HUDC[id] !== v) {
    HUDC[id] = v;
    $(id).textContent = v;
  }
}
const OBJ = { k: '', t: 0, again: 0 };
function objectiveUpd(dt) {
  const st = M.a && M.st;
  let x = '',
    tag = '';
  if (st && st.x && !DLG.cut) {
    x = st.x;
    const f = ST[st.k].tag;
    tag = (f ? f(st) : '').replace(/^\s*(—\s*)?/, '').replace(/^\((.*)\)$/, '$1');
  }
  const k = (M.a ? M.a.id + ':' + M.i : '') + x;
  if (k !== OBJ.k) {
    OBJ.k = k;
    OBJ.t = x ? 9 : 0;
    OBJ.again = 45;
    $('#obj').textContent = x ? x.replace(/([^.!?])$/, '$1.') : '';
  }
  // remind now and then, so nobody has to open the menu to find out what to do
  if (x && (OBJ.again -= dt) < 0) {
    OBJ.again = 45;
    OBJ.t = 6;
  }
  OBJ.t -= dt;
  $('#obj').classList.toggle('on', OBJ.t > 0);
  if (HUDC.tag !== tag) {
    HUDC.tag = tag;
    $('#otag').textContent = tag;
    $('#otag').classList.toggle('hide', !tag);
  }
}
function starsUpd() {
  const n = HEAT.stars !== undefined ? HEAT.stars : HEAT.lv,
    ph = heatPhase(),
    tags = (HEAT.tags || []).join(),
    k = n + '|' + ph;
  if (HUDC.h !== k) {
    HUDC.h = k;
    const e = $('#heat');
    e.innerHTML = n
      ? Array.from({ length: HEAT.max || 5 }, (_, i) => `<span class="${i < n ? 'on' : ''}">${ico('star')}</span>`)
          .reverse()
          .join('')
      : '';
    e.className = ph || '';
  }
  if (HUDC.tags !== tags) {
    HUDC.tags = tags;
    $('#htags').innerHTML = (HEAT.tags || []).map((t) => ico({ outfit: 'shirt', gun: 'pistol' }[t] || t)).join('');
  }
}
function cashUpd(dt) {
  const c = Math.floor(SAVE.cash);
  setT('#cash', '$' + fmt(c));
  if (HUDC.c0 === undefined) HUDC.c0 = c;
  if (HUDC.c0 !== c) {
    const d = c - HUDC.c0 + (HUDC.ct > 0 ? HUDC.cd || 0 : 0);
    HUDC.c0 = c;
    HUDC.cd = d;
    HUDC.ct = 3.5;
    const e = $('#cashd');
    e.textContent = (d < 0 ? '-$' : '+$') + fmt(Math.abs(d));
    e.className = d < 0 ? 'on neg' : 'on';
  }
  if (HUDC.ct > 0 && (HUDC.ct -= dt) <= 0) $('#cashd').className = '';
}
function weaponUpd() {
  const v = P.veh,
    guns = v && VM[v.m].mg && !v.nogun,
    w = P.wp,
    a = WPN[w] || WPN.fists;
  let t = '';
  if (guns) t = 'Mounted guns';
  else if (!a.mel) {
    const all = SAVE.ammo[w] || 0;
    t = SET.ammo ? '∞' : P.mag !== undefined && !a.thr ? `${Math.min(P.mag, all)}|${Math.max(0, all - P.mag)}` : String(all);
  }
  if (HUDC.am !== t) {
    HUDC.am = t;
    const q = t.split('|');
    $('#wam').innerHTML = q.length > 1 ? `<b>${q[0]}</b><span>${q[1]}</span>` : `<b>${t}</b>`;
  }
  const k = guns ? '' : w;
  if (HUDC.wp !== k && (k === '' || weaponPic($('#wpic'), k))) {
    HUDC.wp = k;
    $('#wpic').style.visibility = k ? '' : 'hidden';
  }
}
function placeUpd(dt) {
  const r = regionAt(P.x, P.y),
    v = P.veh ? VM[P.veh.m].n : '',
    k = r.id + v;
  if (HUDC.pl !== k) {
    HUDC.pl = k;
    HUDC.pt = 6;
    $('#place').innerHTML = (v ? `<b>${esc(v)}</b>` : '') + `<span>${esc(r.name)}</span>`;
  }
  HUDC.pt -= dt;
  $('#place').classList.toggle('on', HUDC.pt > 0);
}
function hudUpd(dt) {
  if (tickT > 0 && (tickT -= dt) <= 0) $('#tick').style.opacity = 0;
  if (banT > 0 && (banT -= dt) <= 0) $('#ban').className = 'hide';
  if (titT > 0 && (titT -= dt) <= 0) $('#mtitle').classList.add('hide');
  if (G.state !== 'play') return;
  if (RAD.big > 0) RAD.big -= dt;
  cashUpd(dt);
  objectiveUpd(dt);
  starsUpd();
  weaponUpd();
  placeUpd(dt);
  const tm = M.timer !== null;
  if (HUDC.tm !== tm) {
    HUDC.tm = tm;
    $('#timer').classList.toggle('hide', !tm);
  }
  if (tm) {
    const t = Math.max(0, M.timer);
    setT('#timer', Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'));
    $('#timer').classList.toggle('low', t < 15);
  }
  $('#hhp i').style.width = clamp(P.hp, 0, 100) + '%';
  $('#hhp').classList.toggle('low', P.hp < 25);
  $('#har i').style.width = clamp(P.armor, 0, 100) + '%';
  $('#hsp i').style.width = P.sp + '%';
  $('#hsp').classList.toggle('act', P.special);
  if (HUDC.who !== P.who) {
    HUDC.who = P.who;
    document.documentElement.style.setProperty('--ac', CH[P.who].c);
  }
  setT('#spd', P.veh ? Math.round(Math.hypot(P.veh.vx, P.veh.vy) * 0.14) + ' mph' : '');
  const pr = (!G.paused && !G.modal && G.prompt) || '';
  if (HUDC.pr !== pr) {
    HUDC.pr = pr;
    $('#prompt').innerHTML = pr;
    $('#prompt').classList.toggle('hide', !pr);
  }
  const b = M.bossHud;
  if (!!b !== !!HUDC.b) {
    HUDC.b = b;
    $('#boss').classList.toggle('hide', !b);
    if (b) $('#boss span').textContent = b.boss;
  }
  if (b) $('#boss i').style.width = clamp((b.hp / b.mhp) * 100, 0, 100) + '%';
  const big = RAD.big > 0;
  if (HUDC.big !== big) {
    HUDC.big = big;
    $('#hmap').classList.toggle('big', big);
  }
  const rw = TOUCH.on ? 150 : big ? 400 : 260;
  drawRadar($('#radar'), rw, Math.round(rw * 0.62));
  if (SET.showFps !== HUDC.f) {
    HUDC.f = SET.showFps;
    $('#fps').classList.toggle('hide', !SET.showFps);
  }
  if (SET.showFps && G.fr % 15 === 0)
    $('#fps').textContent = `${Math.round(1 / G.fa)} FPS  ${(G.fa * 1000).toFixed(1)} ms`;
}
