/* Tug of War → "Vine Yank". One vine, two sets of heels.
   While the vine is green, TAP to haul. When Chunky rears back it burns
   red: HOLD to dig in, or be dragged off your feet. Hold him well and he
   tires, and every pull counts double. Drag him over the gold line. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED } from './live.js';
import flat from './flat/tugofwar.js';

const GREEN = 0x5d8f2a;
const build = rig({ id: 'tugofwar', set: 'land', foe: 3.5, hero: 2.0, bar: d => d <= 4 ? 3 : 4, won: 'Spell broken!' }, G => {
  const { A, H, hero, foe } = G, LINE = -1.0, H0 = G.HZ, F0 = -3.9, vine = A.rope({ r: .085, c: GREEN }), knot = A.prop('gem', { s: .34, tint: 0xff5a3a, glass: 1 });
  let pos = 0, bout = 0, down = false, slack = 0, phase = 'rest', stam = 1, sag = 0, wide = Math.min(3.6, A.bounds(LINE)); const line = A.mark('lane', { x: 0, z: LINE, w: .5, len: wide * 2, rot: Math.PI / 2, c: GOLD, hold: true, a: .8 }); line.p = 0;
  A.jump({ x: -5.2, y: -6.6, z: -5.8, ly: .8 }); A.cam({ x: A.wide ? -2.6 : -1.3, y: -4.1, z: -2.4, ly: .5, lx: A.wide ? 0 : -.25 }, 1.6); foe.lock = hero.lock = true;
  const pull = () => { if (phase === 'heave' || phase === 'warn') return; pos += (slack > 0 ? .115 : .062) * (1 - .22 * G.k) * (1 + bout * .012); sag = 0; S.tug ? S.tug() : S.tick(); buzz(6); hero.thump(-3); foe.thump(2); A.dust(hero, 2, 2, .3); if (slack > 0) A.emit({ k: 'spark', x: 0, y: 1, z: -1, vy: 4, s: .3, life: .3, c: GOLD }); };
  async function rounds() {
    let first = true; while (!G.over) {
      G.state = 'pull'; phase = 'pull'; vine.tint(GREEN); H.tip('Tap, tap, tap to haul!'); await G.pass(rand(1.7, 2.6) - .5 * G.k); if (pos >= 1 || G.state === 'busy') { await settle(); continue; }
      phase = 'warn'; G.state = 'warn'; vine.tint(0xff7a2a); foe.rim(RED, 1.8); foe.rimK = 0; foe.play('roar', 1.2); S.bossWarn(); H.tip('HOLD to dig in!'); if (first) H.call('Hold on!', 'bad'); first = false; await G.pass(G.mix(1.0, .62)); if (G.state === 'busy') { await settle(); continue; }
      phase = 'heave'; G.state = 'heave'; vine.tint(RED); const T = G.mix(1.0, 1.5); let t = 0, slipped = 0; foe.play('slam', .8); while (t < T) { await G.pass(.05); t += .05; if (!down) { slipped += .05; pos -= .055 + .03 * G.k; hero.thump(1); } else { pos -= .004; hero.crouch = .8; if (Math.random() < .4) A.dust(hero, 2, 2.4, .35); } if (pos <= -1) break; }
      foe.rim(0x9a3cff, .8); foe.rimK = .8; hero.crouch = 0; if (pos <= -1) { await settle(); continue; }
      if (slipped < .16) { A.text(hero.at, 'Held firm!', 'good'); S.good(); slack = 1.7; phase = 'pull'; G.state = 'pull'; vine.tint(0xffcf6a); foe.sway = .10; H.call('He tires!', 'gold'); await G.pass(1.7); foe.sway = 0; }
    }
  }
  async function settle() {
    if (pos >= 1) { S.splash(); foe.play('fall', 1.4); await G.leap(foe, 0, LINE + .9, .26, .9); A.dust(foe, 14, 5); S.bossSlam(); if (G.score(1, { text: 'Dragged him over!', big: 1.4 })) return; } else { hero.play('fall', 1.4); await G.leap(hero, 0, LINE - .4, .24, .8); G.hurt('Pulled over!'); }
    await G.pass(.55); foe.calmDown(); hero.calmDown(); vine.visible = knot.visible = false; await Promise.all([G.leap(foe, 0, F0, .36, 1.2), G.leap(hero, 0, H0, .36, 1.0)]); vine.visible = knot.visible = true; pos = 0; slack = 0; bout = 0; down = false; foe.play('roar'); G.state = 'pull'; await G.pass(.4);
  }
  return { run: rounds, over() { A.drop(knot); vine.visible = false; line.kill(); }, api: { tap: pull, hold(v) { down = v; } }, s: () => ({ phase, pos, down, slack }),
    tick(dt, raw, live) {
      slack = Math.max(0, slack - dt); sag = Math.min(1, sag + dt * 2.5); if (live && phase === 'pull') { bout += dt; pos -= dt * (slack > 0 ? .02 : G.mix(.10, .27) * Math.max(0, 1 - bout / 26)); }          // he tires, so no bout can last for ever if (live && Math.abs(pos) >= 1 && G.state !== 'busy') { pos = Math.sign(pos); G.state = 'busy'; phase = 'rest'; }
      if (!G.over && G.state !== 'busy') { const e = 1 - Math.exp(-dt * 12), hz = H0 + (pos < 0 ? pos * (H0 - LINE - .5) : pos * .35), fz = F0 + (pos > 0 ? pos * (LINE - F0 + .1) : pos * .5); hero.z += (hz - hero.z) * e; foe.z += (fz - foe.z) * e; hero.tilt = foe.tilt = 0; hero.crouch = Math.max(hero.crouch, .25); }
      const a = hero.at, b = foe.at, tension = phase === 'pull' ? .12 * sag : .02, sh = phase === 'heave' ? .05 : 0; a.y = hero.y + hero.h * .55; b.y = foe.y + foe.h * .62; const f = p => ({ x: a.x + (b.x - a.x) * p + sh * Math.sin(p * 19 + A.time * 60) + .05 * Math.sin(p * 9), y: a.y + (b.y - a.y) * p - Math.sin(Math.PI * p) * tension * 2.2 + sh * Math.cos(p * 23 + A.time * 71), z: a.z - .3 + (b.z - a.z + .7) * p }); vine.set(f); const m = f(clamp((a.z - LINE) / Math.max(.1, a.z - b.z) , .1, .9)); knot.position.set(m.x, m.y - .1, m.z); knot.rotation.y += dt * 2;
    },
    input: { down() { down = true; pull(); }, up() { down = false; }, keys(k, on) { if (k !== ' ' && k !== 'Enter') return; down = on; if (on) pull(); } } };
});
export default duel({ id: 'tugofwar', name: 'Vine Yank', icon: '🪢', more: true, howto: 'TAP fast to haul the vine. When it burns RED, HOLD to dig in, then drag him over the line!', star3: 'Never be pulled over', build, flat });
