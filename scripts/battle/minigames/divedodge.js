/* Dive Dodge → "Dive Bomb". Diver hunts you from above. His shadow
   follows you, locks, and down he comes. DRAG to run. Lure him on to a
   standing stone and it breaks over his head; or make him miss, and run
   into him while his beak is stuck in the floor. */
import { rand, sfx, S } from '../util.js';
import { duel, rig, runner, GOLD, RED, TEAL } from './live.js';
import flat from './flat/divedodge.js';

const build = rig({ id: 'divedodge', set: 'sky', foe: 3.1, hero: 1.6, bar: (d, k) => 8 + Math.round(5 * k) }, G => {
  const { A, H, hero, foe } = G, zF = -3.2, stones = [], UP = A.wide ? 2.7 : 4.4; let mk = null, stuck = 0, n = 0, chain = 0;
  G.set(foe, 0, -4.4, UP); foe.lock = true; hero.speed = 10; A.jump({ x: -3.8, y: -5.4, z: -5, ly: 1.4 }); A.cam({ y: -.8, z: -.4, ly: .5 }, 1.5); const run = runner(A, hero, { zNear: G.HZ, zFar: zF, speed: 10 });
  const spots = () => { const a = A.bounds(-2.4) * .82, b = A.bounds(.4) * .86; return A.wide ? [[-a, -2.3], [a, -2.3], [-b * .62, .3], [b * .62, .3], [0, -1.2]] : [[-a, -2.3], [a, -2.0], [-b, .35], [b * .2, -.7]]; };
  function raise() { for (const [x, z] of spots()) { if (stones.some(s => s.x === x && s.z === z) || Math.hypot(hero.x - x, hero.z - z) < 1.2) continue; const g = A.prop('obelisk', { s: .72, rim: TEAL, rimK: .5 }), s = { g, x, z, up: 0 }; g.position.set(x, -2.6, z); stones.push(s); A.dust({ x, z, y: 0 }, 6, 3, .5); } S.logRoll(); }
  function shatter(s) { stones.splice(stones.indexOf(s), 1); A.drop(s.g); A.debris({ x: s.x, y: 1, z: s.z }, 14, 7, 0xb8aea0, .7); A.burst({ x: s.x, y: .8, z: s.z }, { k: 'smoke', n: 10, v: 4, s: .6, s1: 1.5, life: .8, c: 0xe8dcc8, a: .7, add: .5 }); S.brickBreak(); }
  async function hunt() {
    H.tip('Lure him on to a standing stone'); raise(); await G.pass(.9);
    while (!G.over) {
      n++; const T = G.mix(1.7, 1.05) * (chain ? .6 : 1), L = G.mix(.62, .36), R = 1.25; let x = foe.x, z = Math.max(zF, foe.z); foe.play('roar', 1.4); if (!chain) sfx(G.ctx.foe.sfx, .3);
      mk = A.mark('circle', { x: hero.x, z: hero.z, r: R, c: 0xffa030, hold: true }); await G.tween(T, p => { x += (hero.x - x) * .22; z += (hero.z - z) * .22; mk.at ? mk.at(x, z) : mk.mesh && mk.mesh.position.set(x, .04, z); mk.p = p * .6; foe.x += (x - foe.x) * .12; foe.z += (z - 1.0 - foe.z) * .12; foe.y = UP + .2 * Math.sin(A.time * 5); });
      mk.kill(); mk = A.mark('circle', { x, z, r: R, life: L, c: RED }); G.aim = { x, z, R }; S.bossWarn(); foe.crouch = .5; await G.pass(L); mk = null; foe.crouch = 0; S.diveSlam(); await G.leap(foe, x, z, .17, 0, 0); if (G.over) return; foe.lock = true;
      A.shake(.8); A.dust(foe, 12, 5, .7); A.debris({ x, y: 0, z }, 9, 6); A.mark('scorch', { x, z, r: 1.2, life: 2.5, out: 1 }); G.aim = null; if (Math.hypot(hero.x - x, hero.z - z) < R + .12) G.hurt('Flattened!'); if (G.over) return;
      const hit = stones.filter(s => Math.hypot(s.x - x, s.z - z) < R + .55); if (hit.length) { hit.forEach(shatter); if (G.score(2, { text: 'Right on the head!', big: 1.6 })) return; }
      if (G.k > .3 && !hit.length && chain < (G.k > .7 ? 2 : 1) && Math.random() < .5) { chain++; await G.leap(foe, x, z, .3, .4, UP * .7); foe.lock = true; continue; } chain = 0;
      stuck = G.mix(1.7, 1.05) + (hit.length ? .3 : 0); G.state = 'stuck'; foe.sway = .2; foe.rimK = 0; foe.rim(GOLD, 1.5); if (n < 5) H.tip('He is stuck: run into him!'); while (stuck > 0 && !G.over) await G.pass(.05); if (G.over) return; H.tip(''); G.state = 'hunt'; foe.sway = 0; foe.rim(0x9a3cff, .8); foe.rimK = .8; S.flap(); await G.leap(foe, foe.x * .6, -3.8, .45, .3, UP); foe.lock = true; if (stones.length < 2) raise();
    }
  }
  return { off: run.off, run() { G.state = 'hunt'; hunt(); }, over() { run.free = false; mk && mk.kill(); stones.slice().forEach(s => { A.tween(.4, p => { s.g.position.y = -2.8 * p; if (p === 1) A.drop(s.g); }); }); stones.length = 0; }, api: { put: run.put }, s: () => ({ stones, aim: G.aim, stuck, zF }),
    tick(dt, raw, live) {
      run.update(); stones.forEach(s => { s.up = Math.min(1, s.up + dt * 2); s.g.position.y = -2.6 * (1 - s.up) ** 2; }); if (!live) return; if (stuck > 0) { stuck -= dt; if (Math.hypot(hero.x - foe.x, hero.z - foe.z) < 1.5) { stuck = 0; const x = foe.x, z = foe.z, a = Math.atan2(hero.x - x, hero.z - z); hero.play('lunge', 2); S.swipe(); G.score(1, { text: 'Bonk!', big: 1.2 }); if (!G.over) { run.put(x + Math.sin(a) * 2.2, z + Math.cos(a) * 2.2); run.reset && 0; } } }
      foe.lookAt(hero.x, hero.z + (foe.y > 1 ? 1 : 0)); hero.lookAt(foe.x, foe.z); for (const s of stones) { const d = Math.hypot(hero.x - s.x, hero.z - s.z); if (d < .75 && d > .01) { hero.x = s.x + (hero.x - s.x) / d * .75; hero.z = s.z + (hero.z - s.z) / d * .75; } }
    } };
});
export default duel({ id: 'divedodge', name: 'Dive Bomb', icon: '☄️', more: true, howto: 'DRAG to run. Lure his dive on to a standing stone to smash it over him, or run into him while he is stuck!', star3: 'Never get flattened', build, flat });
