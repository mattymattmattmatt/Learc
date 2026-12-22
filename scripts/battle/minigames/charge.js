/* Charge Shot in the arena: HOLD to charge, RELEASE inside the golden band.
   Dead centre hits twice as hard; overcharge fizzles. */
import { clamp, rand, buzz, S, el } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/charge.js';

const HP = d => Math.min(13, 8 + Math.floor(d / 2));
const build = rig({ id: 'charge', set: 'land', foe: 3.6, hero: 1.9, hp: HP, low: '<div class="ps-swings"></div><div class="tap-pad" role="button">HOLD TO CHARGE</div>' }, G => {
  const { A, H, hero, foe, d } = G, rate = Math.min(1.3, .6 + d * .08), pad = H.$('.tap-pad'), tube = el('div', 'a3-tube big', '<div class="band"></div><div class="fill"></div>'), fill = tube.querySelector('.fill'), band = tube.querySelector('.band');
  let shots = HP(d) + 3, on = false, level = 0, w = .2, lo = .5, hi = .7, tick = 0; A.root.append(tube); const left = () => { H.$('.ps-swings').textContent = 'Shots left: ' + shots; }; left();
  const place = () => { w = clamp(.2 - d * .015, .08, .22) * rand(.8, 1.2); lo = rand(.28, .82 - w); hi = lo + w; band.style.bottom = lo * 100 + '%'; band.style.height = w * 100 + '%'; }; place();
  G.set(hero, -.5, .3); G.set(foe, -.2, -4.0, .5); hero.lock = foe.lock = true; G.face(); G.view({ x: A.wide ? 0 : .5, y: -3.6, z: -1.8, ly: .5 }, { x: -3.6, y: -6.2, z: -5, ly: 1.4 });
  const press = () => { if (on) return; on = true; level = 0; pad.textContent = 'RELEASE!'; pad.classList.add('charging'); };
  function release(fizzle) {
    if (!on) return; on = false; pad.textContent = 'HOLD TO CHARGE'; pad.classList.remove('charging'); const lv = level; fill.style.height = '0'; fill.classList.remove('over'); level = 0; let dmg = 0, txt = 'Fizzle!'; if (!fizzle && lv >= lo && lv <= hi) { const best = Math.abs(lv - (lo + w / 2)) < w * .3; dmg = best ? 2 : 1; txt = best ? 'PERFECT! −2' : 'Hit! −1'; } else if (lv > hi) txt = 'Overcharged!';
    S.blast(); hero.play('spit', 1.8); hero.thump(-6); shots--; left(); place(); const a = mouth(), last = dmg >= G.left, spent = shots <= 0;
    if (!dmg) { S.bad(); buzz(40); A.burst(a, { k: 'smoke', n: 9, v: 3, s: .4, s1: 1.1, life: .6, c: lv > hi ? 0x6a4a40 : 0xb8c8c8, a: .7, add: 1 }); A.text(hero.at, txt, 'bad'); if (spent) G.lose(); return; }
    buzz(20); A.tween(.13, p => { const f = foe.at; for (let i = 0; i < 2; i++) { const q = p - i * .06; A.emit({ k: 'glow', x: a.x + (f.x - a.x) * q, y: a.y + (f.y - a.y) * q, z: a.z + (f.z + .6 - a.z) * q, s: dmg > 1 ? 1 : .65, s1: .1, life: .25, c: dmg > 1 ? GOLD : TEAL }); } if (p === 1 && !G.over) { S.good(); if (G.hit(dmg, txt, dmg > 1 ? 1.6 : 1, dmg > 1 ? GOLD : TEAL)) G.win(shots >= 4 ? 3 : 2); else if (spent) G.lose(); } });
  }
  const mouth = () => ({ x: hero.x + .25, y: hero.h * .75, z: hero.z - .7 });
  return { over() { tube.remove(); }, s: () => ({ level, lo, hi, on, shots }),
    tick(dt, live) {
      if (!G.over) { foe.y = .5 + .22 * Math.sin(A.time * 2.1); foe.x = -.2 + .25 * Math.sin(A.time * 1.1); foe.lookAt(hero.x, hero.z); } hero.crouch = on ? Math.min(.9, level) : hero.crouch * Math.exp(-dt * 12); if (!on || !live) return;
      level += rate * dt; if (level >= 1.12) { level = 1.12; return release(true); } const hot = level > hi, gold = level >= lo && !hot, c = hot ? RED : gold ? GOLD : TEAL, m = mouth(); fill.style.height = Math.min(1, level) * 100 + '%'; fill.classList.toggle('over', hot); if ((tick -= dt) < 0) { tick = .035; S.charge(Math.min(1, level)); }
      A.dot({ k: 'glow', ...m, s: .3 + level * 1.0, c }); A.dot({ k: 'flare', ...m, z: m.z + .1, s: .3 + level * .9, c, r: A.time * 3 }); if (gold) A.dot({ k: 'ring', ...m, s: .5 + level * .8, c: GOLD }); A.pool(m.x, 0, m.z, 2.6, c, level); if (Math.random() < dt * 40) { const a = rand(6.28), r = 1.3; A.emit({ k: 'spark', x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r, z: m.z, vx: -Math.cos(a) * 5, vy: -Math.sin(a) * 5, s: .25, life: .24, c }); }
    },
    input: { down: press, up: () => release(false), keys(k, v) { if (k === ' ' || k === 'Enter') v ? press() : release(false); } } };
});
export default duel({ id: 'charge', build, flat });
