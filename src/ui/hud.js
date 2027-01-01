'use strict';
/* ---------- HUD bits ---------- */
function toast(t) {
  const b = $('#toasts');
  const d = document.createElement('div');
  d.textContent = t;
  b.appendChild(d);
  while (b.children.length > 4) b.firstChild.remove();
  setTimeout(() => d.remove(), 4800);
}
let tickT = 0;
function ticker(n, t) {
  $('#tick').innerHTML = `<b>${esc(n)}</b>${esc(t)}`;
  $('#tick').style.opacity = 1;
  tickT = 7;
}
let banT = 0;
function banner(t, s, c, d = 2.2, k) {
  const b = $('#ban');
  b.classList.add('hide');
  void b.offsetWidth;
  b.innerHTML = (k ? `<small>${esc(k)}</small>` : '') + `<h1>${esc(t)}</h1><p>${esc(s || '')}</p>`;
  b.style.setProperty('--bc', c || '#ff2a85');
  b.classList.remove('hide');
  banT = d;
}
const HUDC = {};
function setT(id, v) {
  if (HUDC[id] !== v) {
    HUDC[id] = v;
    $(id).textContent = v;
  }
}
function hudUpd(dt) {
  if (tickT > 0) {
    tickT -= dt;
    if (tickT <= 0) $('#tick').style.opacity = 0;
  }
  if (banT > 0) {
    banT -= dt;
    if (banT <= 0) $('#ban').classList.add('hide');
  }
  if (G.state !== 'play') return;
  setT('#cash', '$' + fmt(SAVE.cash));
  setT('#pes', fmt(SAVE.cash * 18) + ' MXN  ·  Spanish LVL ' + SAVE.spanish);
  const o = M.a ? M.objective() : M.next() ? `Next: ${M.next().t}` : 'Story complete. Go enjoy the beach.';
  if (HUDC.o !== o) {
    HUDC.o = o;
    $('#obj').classList.toggle('hide', !o);
    $('#otx').textContent = o;
  }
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
  const hk = HEAT.lv + '|' + (HEAT.seen > 1);
  if (HUDC.h !== hk) {
    HUDC.h = hk;
    $('#heat').innerHTML = HEAT.lv
      ? [1, 2, 3, 4, 5].map((i) => `<span class="${i <= HEAT.lv ? 'on' : ''}">🩴</span>`).join('')
      : '';
    $('#heat').classList.toggle('hid', HEAT.seen > 1);
    $('#hname').textContent = HEAT.lv ? HNAME[HEAT.lv] + (HEAT.seen > 1 ? ' — searching' : '') : '';
  }
  const r = regionAt(P.x, P.y);
  if (HUDC.r !== r.id) {
    HUDC.r = r.id;
    $('#where').textContent = r.name;
    $('#where').style.color = shade(r.c, 0.3);
    if (G.regT) ticker(r.name, r.tag);
    G.regT = 1;
  }
  const h = SAVE.time * 24;
  setT(
    '#clock',
    String(Math.floor(h)).padStart(2, '0') +
      ':' +
      String(Math.floor((h % 1) * 6) * 10).padStart(2, '0') +
      (WX.a > 0.4 ? '  ·  rain' : h < 6 || h > 20 ? '  ·  fiesta hours' : ''),
  );
  $('#hhp i').style.width = clamp(P.hp, 0, 100) + '%';
  $('#har i').style.width = clamp(P.armor, 0, 100) + '%';
  $('#har').style.visibility = P.armor > 0 ? '' : 'hidden';
  $('#hsp i').style.width = P.sp + '%';
  $('#hsp').classList.toggle('act', P.special);
  if (HUDC.who !== P.who) {
    HUDC.who = P.who;
    document.documentElement.style.setProperty('--ac', CH[P.who].c);
    $('#cname').textContent = CH[P.who].s;
  }
  if (G.fr % 8 === 0 || (HUDC.pw !== P.who && (HUDC.pw = P.who)))
    portrait($('#pcard'), P.who, G.rt, DLG.cur && DLG.cur.w === P.who, shade(CH[P.who].c, 0.45));
  const v = P.veh,
    w = v && VM[v.m].mg && !v.nogun ? null : P.wp;
  setT('#wic', v && !w ? '⚙️' : WPN[P.wp].ic);
  setT('#wnm', v && !w ? 'Mounted guns' : P.lockname || WPN[P.wp].n);
  setT('#wam', (v && !w) || WPN[P.wp].mel || SET.ammo ? '∞' : String(SAVE.ammo[P.wp]));
  setT('#spd', v ? Math.round(Math.hypot(v.vx, v.vy) * 0.14) + ' mph' : '');
  const pr = G.prompt || '';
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
  drawRadar($('#radar'), TOUCH.on ? 118 : 190);
  if (SET.showFps !== HUDC.f) {
    HUDC.f = SET.showFps;
    $('#fps').classList.toggle('hide', !SET.showFps);
  }
  if (SET.showFps && G.fr % 15 === 0)
    $('#fps').textContent = `${Math.round(1 / G.fa)} FPS  ${(G.fa * 1000).toFixed(1)} ms`;
}
