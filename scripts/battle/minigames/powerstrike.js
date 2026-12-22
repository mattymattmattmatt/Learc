/* Power Strike in the arena: stop the slider in the green. The gold in the
   middle hits twice as hard. The target jumps after every swing. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED, GREEN } from './live.js';
import flat from './flat/powerstrike.js';

const HP = d => Math.min(9, 5 + Math.floor(d / 2));
const build = rig({ id: 'powerstrike', set: 'land', foe: 4.0, hero: 1.9, hp: HP, low: '<div class="ps-swings"></div><div class="ps-bar"><div class="ps-zone"></div><div class="ps-bull"></div><div class="ps-cursor"></div></div><div class="tap-pad" role="button">STRIKE!</div>' }, G => {
  const { A, H, hero, foe, d } = G, speed = Math.min(2.45, .95 + d * .18), W = clamp(.28 - d * .024, .085, .28), B = W * .34, HZ = -1.0, FZ = -4.6, $ = H.$, pad = $('.tap-pad'); let swings = HP(d) + 3, zc = .5, t = 0, x = 0, busy = 0;
  const place = () => { zc = rand(W / 2 + .04, 1 - W / 2 - .04); for (const [q, w] of [['.ps-zone', W], ['.ps-bull', B]]) { $(q).style.left = (zc - w / 2) * 100 + '%'; $(q).style.width = w * 100 + '%'; } }, left = () => { $('.ps-swings').textContent = 'Swings left: ' + swings; }; place(); left();
  G.set(hero, .2, HZ); G.set(foe, 0, FZ); hero.lock = foe.lock = true; G.face(); G.view({ x: A.wide ? 0 : .7, y: -3.5, z: -1.8, ly: .4 }, { x: 4, y: -6.2, z: -5.4, ly: .9 });
  function strike() {
    const dz = Math.abs(x - zc), dmg = dz <= B / 2 ? 2 : dz <= W / 2 ? 1 : 0, won = dmg >= G.left; swings--; left(); place(); pad.classList.add('mash'); G.after(.1, () => pad.classList.remove('mash')); const spent = swings <= 0; hero.calmDown(); hero.play('lunge', 2.2); S.swipe(); const n = ++busy;
    G.leap(hero, .1, FZ + 2.1, .12, .5).then(() => {
      if (G.over) return; if (dmg) { A.emit({ k: 'slash', x: foe.x, y: foe.h * .45, z: foe.z + 1.3, s: 2, s1: 1.6, life: .22, c: dmg > 1 ? 0xffe9a0 : 0xd8ffc0, r: rand(-.8, .8) }); S.strikeGreen(); if (dmg > 1) S.bullseye(); buzz(20); if (G.hit(dmg, dmg > 1 ? 'BULLSEYE! −2' : 'Hit! −1', dmg > 1 ? 1.6 : 1, dmg > 1 ? GOLD : GREEN)) return G.win(swings >= 3 ? 3 : 2); }
      else { S.bad(); buzz(40); A.text(hero.at, 'Miss!', 'bad'); foe.play('lunge', 1.8); hero.flash(0xffffff); hero.play('ouch', 1.2); A.hit(hero.at, RED, .6); A.shake(.4); }
      if (spent) return G.lose(); G.leap(hero, .2, HZ, .2, .7).then(() => { hero.lock = true; });
    });
  }
  return { s: () => ({ x, zc, W, B, dir: Math.floor(t) % 2 ? -1 : 1, swings }), tick(dt, live) { if (!live) return; t += dt * speed; const p = t % 1; x = Math.floor(t) % 2 ? 1 - p : p; $('.ps-cursor').style.left = x * 100 + '%'; foe.crouch = .12 + .08 * Math.sin(A.time * 3); foe.lookAt(hero.x, hero.z); }, input: { multi: true, down: strike, keys(k, on) { if (on && (k === ' ' || k === 'Enter')) strike(); } } };
});
export default duel({ id: 'powerstrike', build, flat });
