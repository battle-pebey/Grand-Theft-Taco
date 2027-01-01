'use strict';
/* ---------- mission passed and failed ---------- */
const RES = { t: 0 };
const MEDC = ['', '#c98a55', '#cfd4da', '#f2c640'];
function missionPassed(m, md, rw, secs, goals) {
  const e = $('#passed'),
    time = `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`,
    row = (a, b, ok) =>
      `<div class="rr"><span>${esc(a)}</span><b>${b}</b>${ok === undefined ? '' : `<i class="${ok ? 'ok' : ''}">${ok ? ico('check') : ''}</i>`}</div>`;
  e.innerHTML = `<div class="band"><h1>mission passed</h1><p>${esc(m.t)}</p></div><div class="rows">${(goals || []).map((g) => row(g.t, '', g.ok)).join('')}${row('Time', time)}${row('Reward', '$' + fmt(rw))}<div class="medrow" style="--m:${MEDC[md]}">${ico('medal')}<span>${esc(MEDN[md])}</span></div></div>`;
  e.classList.remove('hide');
  RES.t = 9;
}
function resultsUpd(dt) {
  if (RES.t <= 0) return;
  RES.t -= dt;
  if (RES.t <= 0 || M.a || DLG.cut || G.state !== 'play') {
    RES.t = 0;
    $('#passed').classList.add('hide');
  }
}
/* everything in the interface that needs a step every frame, also while the game is stopped */
function uiUpd(dt) {
  if (WHEEL.on && !canPlay()) WHEEL.close(false);
  PHONE.upd(dt);
  resultsUpd(dt);
  const b = document.body.classList;
  b.toggle('stopped', !!(G.paused || UI.failOpen || (G.modal && !P.dead)));
  b.toggle('busy', !!(WHEEL.on || PHONE.on));
}
