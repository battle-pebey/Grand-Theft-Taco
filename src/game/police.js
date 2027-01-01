'use strict';
/* ---------- heat ---------- */
const HTH = [0, 12, 48, 105, 180, 275],
  HNAME = ['', 'Vecinos', 'Policía Municipal', 'Policía Estatal', 'Federales', 'Ejército Mexicano'];
const HEAT = {
  lv: 0,
  seen: 0,
  t: 0,
  cost: 0,
  set(n) {
    this.lv = n;
    G.crime = n ? HTH[n] + 1 : 0;
    this.seen = 0;
    hudDirty = true;
    if (n) SFX.heat();
  },
  recalc() {
    let l = 0;
    for (let i = 1; i <= 5; i++) if ((G.crime || 0) >= HTH[i]) l = i;
    const ls = M.a && M.st && (M.st.lv || M.st.lose);
    if (ls && l > ls) l = Math.max(this.lv, ls);
    else if (M.a && !ls && l > 2) l = Math.max(this.lv, 2);
    if (l > this.lv) {
      this.lv = l;
      SFX.heat();
      toast(`${l} chancla${l > 1 ? 's' : ''} of heat: ${HNAME[l]}`);
      hudDirty = true;
    }
    this.seen = 0;
  },
  clear(q) {
    if (this.lv && !q) {
      SFX.clear();
      toast('Heat lost. The neighborhood forgives, but does not forget.');
    }
    this.lv = 0;
    G.crime = 0;
    for (const p of PED) if (p.cop && !p.keep) p.leave = true;
    for (const v of VEH)
      if (v.cop && v.d && !v.keep) {
        v.d = { t: 'traffic' };
        v.siren = false;
        v.cop = false;
        v.tmp = 1;
      }
    hudDirty = true;
  },
  upd(dt) {
    if (SET.heat5 && this.lv < 5 && G.state === 'play') this.set(5);
    if (!this.lv) return;
    this.seen += dt;
    for (const o of PED)
      if (
        o.cop &&
        !o.dead &&
        dist(o.x, o.y, P.x, P.y) < 440 &&
        (P.veh && VM[P.veh.m].fly ? this.lv > 3 : 1) &&
        losClear(o.x, o.y, P.x, P.y)
      ) {
        this.seen = 0;
        break;
      }
    if (this.seen)
      for (const o of VEH)
        if (
          o.cop &&
          !o.dead &&
          o.d &&
          dist(o.x, o.y, P.x, P.y) < 520 &&
          (VM[o.m].fly || dist(o.x, o.y, P.x, P.y) < 110 || losClear(o.x, o.y, P.x, P.y))
        ) {
          this.seen = 0;
          break;
        }
    const need = (5 + this.lv * 2) * (SET.difficulty === 'hard' ? 1.5 : 1);
    this.need = need;
    if (this.seen > need && !SET.heat5) {
      this.clear();
      return;
    }
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.7;
    const L = this.lv;
    let cars = 0,
      foot = 0,
      heli = 0,
      tank = 0;
    for (const v of VEH)
      if (v.cop && v.d && !v.dead) {
        if (v.m === 'heli') heli++;
        else if (v.m === 'tank') tank++;
        else cars++;
      }
    for (const p of PED) if (p.cop && !p.dead && !p.keep) foot++;
    const onW = P.veh && VM[P.veh.m].boat && rawWater(P.x, P.y),
      air = P.veh && VM[P.veh.m].fly;
    const want = [0, 1, 2, 3, 4, 4][L];
    if (L === 1 && foot < 4 && this.seen < 2.5 && !onW && !air && regionAt(P.x, P.y).id !== 'sm') {
      const [x, y] = freeSpot(P.x, P.y, 520);
      if (dist(x, y, P.x, P.y) > 260) {
        mkFoe('abuela', x, y);
        SFX.abuela();
      }
    }
    if (cars < want && this.seen < 2.5 && !air) {
      const m = L < 4 ? 'police' : L < 5 ? 'federal' : 'humvee';
      if (onW) {
        const [x, y] = freeSpot(P.x, P.y, 900, 1);
        if (rawWater(x, y) && dist(x, y, P.x, P.y) > 500) {
          const v = mkVeh('speedboat', x, y, 0, { cop: true, siren: true, d: { t: 'chase' }, col: '#1d3557', crew: 2 });
        }
      } else {
        const n = spawnNode(700, 1300);
        if (n) {
          const v = mkVeh(m, n.x, n.y, Math.atan2(P.y - n.y, P.x - n.x), {
            cop: true,
            siren: true,
            d: { t: 'chase' },
            crew: L > 3 ? 4 : 2,
          });
        }
      }
    }
    if (L >= 5 && !tank && !onW && !air && rnd() < 0.4) {
      const n = spawnNode(800, 1300);
      if (n) mkVeh('tank', n.x, n.y, 0, { cop: true, d: { t: 'chase' } });
    }
    if ((L >= 5 || (L >= 3 && (onW || air))) && !heli) {
      const a = rnd(TAU);
      mkVeh('heli', P.x + Math.cos(a) * 1100, P.y + Math.sin(a) * 900, 0, {
        cop: true,
        d: { t: 'air' },
        col: '#5f6137',
      });
    }
    if ((L === 3 || (L >= 3 && SET.difficulty === 'hard')) && P.veh && !onW && !air && rnd() < 0.16) {
      const v = P.veh,
        a = Math.atan2(v.vy, v.vx),
        n = nearestNode(P.x + Math.cos(a) * 1000, P.y + Math.sin(a) * 1000, true);
      if (
        n &&
        dist(n.x, n.y, P.x, P.y) > 650 &&
        dist(n.x, n.y, P.x, P.y) < 1500 &&
        !VEH.some((q) => dist(q.x, q.y, n.x, n.y) < 120)
      ) {
        for (const s of [-1, 1])
          mkVeh(
            L > 3 ? 'federal' : 'police',
            n.x + Math.cos(a + PI / 2) * s * 42,
            n.y + Math.sin(a + PI / 2) * s * 42,
            a + PI / 2 + 0.3,
            { cop: true, siren: true, block: 1 },
          );
        for (const s of [-1, 1])
          mkFoe(L > 3 ? 'cop2' : 'cop1', n.x + Math.cos(a) * 40 + s * 20, n.y + Math.sin(a) * 40);
      }
    }
  },
};
