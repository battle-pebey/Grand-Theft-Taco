'use strict';
/* ---------- loading screen: slow-moving stills taken in the game itself ---------- */
const TIPS = [
  '"Ahorita" can mean now, later, or never. Plan your getaway accordingly.',
  'Sunscreen is not armor. Brad has tested this.',
  'You start with your fists. Gun stores sell everything else.',
  'Press T to threaten people in Spanish. They may correct your grammar.',
  'If a shop charges double, that is not a bug. That is your accent.',
  'Princess the iguana is not a weapon. Legally, she is a passenger.',
  'You can switch characters at any time with 1, 2 and 3.',
  'Lose the police by breaking their line of sight and staying out of it.',
  'You can swim. Your car cannot.',
];
const SHOTS = ['coast', 'street', 'jungle', 'night'];
const LOAD = { t: 0, p: 0, real: 0, ready: false, skip: false, dead: false, shot: -1, tip: -1 };
const loadAt = (p, what) => {
  LOAD.real = p;
  if (what) $('#lwhat').textContent = what;
};
function loadDraw(dt) {
  LOAD.t += dt;
  const s = Math.floor(LOAD.t / 5) % SHOTS.length;
  if (s !== LOAD.shot) {
    LOAD.shot = s;
    $$('#shots img').forEach((q, i) => {
      if (i === s) {
        // restart the slow zoom each time a picture comes back
        q.style.animation = 'none';
        void q.offsetWidth;
        q.style.animation = '';
      }
      q.classList.toggle('on', i === s);
    });
  }
  const t = Math.floor(LOAD.t / 6) % TIPS.length;
  if (t !== LOAD.tip && !LOAD.dead) {
    LOAD.tip = t;
    $('#tip').textContent = TIPS[t];
  }
  LOAD.p = Math.max(LOAD.p, lerp(LOAD.p, LOAD.real, 1 - Math.exp(-dt * 6)));
  $('#loadbar .bar i').style.transform = `scaleX(${LOAD.p})`;
  if (LOAD.ready && !LOAD.dead && (LOAD.p > 0.995 || LOAD.skip)) {
    $('#load').classList.add('gone');
    setTimeout(() => $('#load').classList.add('hide'), 900);
    UI.title();
  }
}
