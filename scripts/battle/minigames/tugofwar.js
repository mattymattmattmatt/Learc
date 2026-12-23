/* Tug of War in the arena: mash TAP to pull the vine. He pulls back harder
   as the levels rise. Keep it on your side until time runs out. */
import { clamp, buzz, S } from '../util.js';
import { duel, rig, GOLD } from './live.js';
import flat from './flat/tugofwar.js';

const build = rig({ id: 'tugofwar', set: 'land', foe: 2.4, hero: 1.7, time: true, low: '<div class="tow-taps">Taps: <b>0</b></div><div class="tow-track"><div class="tow-mid"></div><div class="tow-knot"></div></div><div class="tap-pad" role="button">TAP!</div>' }, G => {
  const { A, H, hero, foe } = G, Z = -1.5, WX = () => Math.min(2.9, A.bounds(Z) * .56), TIME = 16, PULL = .05, rate = clamp(.17 + G.d * .045, 0, .4), vine = A.rope({ r: .085, c: 0x5d8f2a }), gem = A.prop('gem', { s: .36, tint: 0xff5a3a, glass: 1 }), pad = H.$('.tap-pad'), knot = H.$('.tow-knot');
  let pos = 0, seen = 0, left = TIME, taps = 0, sag = 0; const line = A.mark('lane', { x: 0, z: Z, w: .42, len: 3.4, c: GOLD, hold: true, a: .8 }); line.p = 0;
  G.view({ y: -4.4, z: -1.3, ly: .5 }, { x: -5.2, y: -6.6, z: -5.8, ly: .8 }); G.set(hero, WX(), Z); G.set(foe, -WX(), Z - .1); hero.face = hero.turn = -1.25; foe.face = foe.turn = 1.1; foe.lock = hero.lock = true; hero.crouch = foe.crouch = .3;
  function tap() { pos = clamp(pos + PULL, -1, 1); taps++; H.$('.tow-taps b').textContent = taps; pad.classList.remove('mash'); void pad.offsetWidth; pad.classList.add('mash'); G.after(.08, () => pad.classList.remove('mash')); sag = 0; if (Math.random() < .4) S.tug(); buzz(5); hero.thump(-3); foe.thump(2); A.dust(hero, 2, 2, .3); }
  return { over() { A.drop(gem); vine.visible = false; line.kill(); hero.crouch = foe.crouch = 0; }, s: () => ({ pos, taps, rate }),
    tick(dt, live) {
      if (live) { pos = clamp(pos - rate * dt, -1, 1); left -= dt; H.time(left / TIME); if (pos <= -1) { S.bossSlam(); return G.lose(); } if (left <= 0) return pos > 0 ? G.win(taps >= 100 ? 3 : taps > 60 ? 2 : 1) : G.lose(); if (Math.random() < dt * 7) A.dust(foe, 1, 2, .35); }
      if (G.over) return; sag = Math.min(1, sag + dt * 2.5); seen += (pos - seen) * (1 - Math.exp(-dt * 14)); knot.style.left = 50 + seen * 46 + '%';
      /* he pulls left, you pull right: the same way the meter below runs */
      const w = WX(), dig = .05 * Math.sin(A.time * 11); hero.z = Z; foe.z = Z - .1; hero.x = w + seen * .85 + dig * .4; foe.x = -w + seen * .85 - dig * .5; hero.tilt = -.12 - .10 * Math.max(0, -seen) + dig * .5; foe.tilt = .10 + .12 * Math.max(0, seen); foe.rimK = 0; foe.rim(0x9a3cff, .7); hero.sway = seen < -.5 ? .06 : 0;
      const a = { x: hero.x - hero.r * .75, y: hero.h * .52 }, b = { x: foe.x + foe.r * .55, y: foe.h * .42 }, f = p => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p - Math.sin(Math.PI * p) * .22 * sag + .02 * Math.sin(p * 23 + A.time * 60), z: Z + .25 + .03 * Math.sin(p * 9) }); vine.set(f);
      const gx = seen * 1.05, p = clamp((a.x - gx) / (a.x - b.x), .08, .92), q = f(p); gem.position.set(q.x, q.y - .05, q.z + .05); gem.rotation.y += dt * 2; A.dot({ k: 'glow', x: q.x, y: q.y, z: q.z + .3, s: .7, c: seen > 0 ? GOLD : 0xff5a3a, a: .6 });
    },
    input: { multi: true, down: tap, keys(k, on) { if (on && (k === ' ' || k === 'Enter')) tap(); } } };
});
export default duel({ id: 'tugofwar', build, flat });
