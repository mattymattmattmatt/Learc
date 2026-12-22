/* Tug of War in the arena: mash TAP to pull the vine. He pulls back harder
   as the levels rise. Keep it on your side until time runs out. */
import { clamp, buzz, S } from '../util.js';
import { duel, rig, GOLD } from './live.js';
import flat from './flat/tugofwar.js';

const build = rig({ id: 'tugofwar', set: 'land', foe: 3.5, hero: 2.0, time: true, low: '<div class="tow-taps">Taps: <b>0</b></div><div class="tow-track"><div class="tow-mid"></div><div class="tow-knot"></div></div><div class="tap-pad" role="button">TAP!</div>' }, G => {
  const { A, H, hero, foe } = G, LINE = -1.6, H0 = Math.min(.5, G.HZ), F0 = -4.4, TIME = 16, PULL = .05, rate = clamp(.17 + G.d * .045, 0, .4), vine = A.rope({ r: .085, c: 0x5d8f2a }), gem = A.prop('gem', { s: .36, tint: 0xff5a3a, glass: 1 }), pad = H.$('.tap-pad'), knot = H.$('.tow-knot');
  let pos = 0, seen = 0, left = TIME, taps = 0, sag = 0; const line = A.mark('lane', { x: 0, z: LINE, w: .5, len: Math.min(3.6, A.bounds(LINE)) * 2, rot: Math.PI / 2, c: GOLD, hold: true, a: .8 }); line.p = 0;
  G.view({ x: A.wide ? -2.6 : -1.2, y: -3.9, z: -1.6, ly: .2, lx: A.wide ? 0 : -.2 }, { x: -5.2, y: -6.6, z: -5.8, ly: .8 }); foe.lock = hero.lock = true; hero.crouch = foe.crouch = .3;
  function tap() { pos = clamp(pos + PULL, -1, 1); taps++; H.$('.tow-taps b').textContent = taps; pad.classList.remove('mash'); void pad.offsetWidth; pad.classList.add('mash'); G.after(.08, () => pad.classList.remove('mash')); sag = 0; if (Math.random() < .4) S.tug(); buzz(5); hero.thump(-3); foe.thump(2); A.dust(hero, 2, 2, .3); }
  return { over() { A.drop(gem); vine.visible = false; line.kill(); hero.crouch = foe.crouch = 0; }, s: () => ({ pos, taps, rate }),
    tick(dt, live) {
      if (live) { pos = clamp(pos - rate * dt, -1, 1); left -= dt; H.time(left / TIME); if (pos <= -1) { S.bossSlam(); return G.lose(); } if (left <= 0) return pos > 0 ? G.win(taps >= 100 ? 3 : taps > 60 ? 2 : 1) : G.lose(); if (Math.random() < dt * 7) A.dust(foe, 1, 2, .35); }
      if (G.over) return; sag = Math.min(1, sag + dt * 2.5); seen += (pos - seen) * (1 - Math.exp(-dt * 14)); knot.style.left = 50 + seen * 46 + '%';
      hero.z = H0 + (seen < 0 ? seen * (H0 - LINE - .4) : seen * .35); foe.z = F0 + (seen > 0 ? seen * (LINE - F0 - .6) : seen * .5); foe.rimK = 0; foe.rim(0x9a3cff, .7); hero.sway = seen < -.5 ? .06 : 0;
      const ay = hero.h * .55, by = foe.h * .40, a = { x: hero.x, z: hero.z - .3 }, b = { x: foe.x, z: foe.z + .4 }, f = p => ({ x: .05 * Math.sin(p * 9), y: ay + (by - ay) * p - Math.sin(Math.PI * p) * .26 * sag + .02 * Math.sin(p * 23 + A.time * 60), z: a.z + (b.z - a.z) * p }); vine.set(f);
      const gz = LINE + seen * 1.35; const p = clamp((a.z - gz) / (a.z - b.z), .08, .92), q = f(p); gem.position.set(q.x, q.y - .05, q.z); gem.rotation.y += dt * 2; A.dot({ k: 'glow', x: q.x, y: q.y, z: q.z + .3, s: .7, c: seen > 0 ? GOLD : 0xff5a3a, a: .6 });
    },
    input: { multi: true, down: tap, keys(k, on) { if (on && (k === ' ' || k === 'Enter')) tap(); } } };
});
export default duel({ id: 'tugofwar', build, flat });
