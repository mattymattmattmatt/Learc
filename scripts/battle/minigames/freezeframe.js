/* Freeze! → "Don't Blink". Creep up on Sixter while his back is turned.
   HOLD to run; the longer you hold the faster you go, and the longer you
   slide when you stop. He shivers just before he spins round: LET GO.
   If anything of you is still moving, he spits. Reach him and pounce. */
import { rand, S } from '../util.js';
import { duel, rig, GOLD, RED } from './live.js';
import flat from './flat/freezeframe.js';

const build = rig({ id: 'freezeframe', set: 'sea', foe: 3.8, hero: 1.8, bar: d => d <= 5 ? 3 : 4 }, G => {
  const { A, H, hero, foe } = G, Z1 = -1.9, FZ = -4.2, X = Math.min(1.2, A.bounds(G.HZ) * .45); let hold = false, v = 0, look = 'away', fan = null, steps = 0, brave = 0; G.set(foe, 0, FZ); foe.lock = true; hero.lock = true; hero.lookAt(0, FZ);
  A.jump({ x: -4, y: -6, z: -5.4, ly: .8 }); A.cam({ y: -2.8, z: -1.8, ly: .4 }, 1.6); const away = () => { foe.face = Math.PI; }, toward = () => { foe.face = 0; };
  async function watch() {
    H.tip('Hold to creep up on him'); away(); let n = 0; while (!G.over) {
      n++; look = 'away'; G.state = 'go'; away(); await G.pass(n === 1 ? 1.5 : rand(.8, 2.1) * G.mix(1, .72)); if (Math.random() < .15 + .35 * G.k && n > 2) { foe.thump(5); S.tick(); await G.pass(rand(.3, .8)); }
      look = 'warn'; G.state = 'warn'; const W = G.mix(.72, .36); S.bossWarn(); foe.sway = .22; A.text({ x: 0, y: foe.h, z: FZ }, '…', 'bad'); if (n < 3) H.tip('Let go!'); await G.pass(W);
      foe.sway = 0; toward(); foe.rimK = 0; foe.rim(RED, 1.7); await G.pass(.13); look = 'look'; G.state = 'look'; fan = A.mark('lane', { x: 0, z: (FZ + G.HZ) / 2 + 1, w: Math.min(5, A.bounds(0) * 2.2), len: G.HZ - FZ + 1.2, c: RED, hold: true, a: .7 }); fan.p = 1; const p = foe.at; A.emit({ k: 'flare', x: p.x, y: p.y + .3, z: p.z + 1, s: 1.2, s1: 2, life: .4, c: RED }); S.drawSignal(); await G.pass(rand(.7, 1.3)); while (G.state === 'busy') await G.pass(.1);
      fan && fan.kill(); fan = null; foe.rim(0x9a3cff, .8); foe.rimK = .8; if (n === 3) H.tip('');
    }
  }
  async function caught() { G.state = 'busy'; hold = false; v = 0; foe.play('spit', 1.6); S.caught(); const a = foe.at, b = hero.at; await A.tween(.2, p => { for (let i = 0; i < 2; i++) A.emit({ k: 'glow', x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p + Math.sin(Math.PI * p) * .5, z: a.z + (b.z - a.z) * p, s: .5, s1: .15, life: .3, c: 0x9bff5a }); }); if (G.over) return; A.burst(hero.at, { k: 'smoke', n: 9, v: 3, s: .4, s1: 1, life: .7, c: 0x8fe04a, a: .7, add: .8 }); G.hurt('He saw you!'); if (G.over) return; await G.leap(hero, hero.x, Math.min(G.HZ, hero.z + 2.3), .35, .9); hero.lock = true; G.state = 'look'; }
  async function pounce() { const was = G.state; G.state = 'busy'; v = 0; hold = false; S.swipe(); hero.play('lunge', 1.8); await G.leap(hero, hero.x * .4, FZ + 1.7, .2, 1.1); if (G.score(1, { text: 'Boo!', big: 1.5 })) return; brave++; await G.pass(.35); H.call(G.left === 1 ? 'Once more!' : 'Back you go!', 'gold'); await G.leap(hero, (brave % 2 ? 1 : -1) * X, G.HZ, .5, 1.6); hero.lock = true; hero.lookAt(0, FZ); G.state = look === 'look' ? 'look' : was === 'warn' ? 'warn' : 'go'; }
  return { run: watch, over() { fan && fan.kill(); }, api: { hold(q) { hold = q; } }, s: () => ({ look, v, hold }),
    tick(dt, raw, live) {
      if (!live || G.state === 'busy') return; if (hold) v = Math.min(G.mix(2.7, 3.1), v + dt * 2.6); else v *= Math.exp(-dt * G.mix(13, 9)); if (!hold && v < .05) v = 0; hero.z -= v * dt; hero.x += (0 - hero.x) * v * dt * .22; const run = Math.min(1, v / 2); hero.ph += dt * v * 5; hero.y = Math.abs(Math.sin(hero.ph)) * .13 * run; hero.lx = run * .16; hero.crouch = hold ? .25 : .7; steps += v * dt; if (steps > .7) { steps = 0; S.tileHop(); A.dust(hero, 3, 1.6, .35); } if (!v) hero.y = 0;
      if (look === 'look') { if (v > .28) return void caught(); if (!hold && Math.random() < dt * 5) A.dot({ k: 'glow', x: hero.x, y: 1, z: hero.z, s: .1, c: GOLD }); } if (hero.z <= Z1) pounce(); A.pool(0, 0, FZ + 2.2, 3, look === 'look' ? RED : look === 'warn' ? 0xffa030 : 0x62e07a, look === 'away' ? .35 : .9);
    },
    input: { down() { hold = true; }, up() { hold = false; }, keys(k, on) { if (k === ' ' || k === 'Enter' || k === 'ArrowUp' || k === 'w') hold = on; } } };
});
export default duel({ id: 'freezeframe', name: 'Don’t Blink', icon: '🛑', more: true, howto: 'HOLD to creep up behind him. When he shivers, LET GO and stand still! Reach him and pounce.', star3: 'Never get caught', build, flat });
