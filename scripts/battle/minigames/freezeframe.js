/* Freeze! in the arena: HOLD to creep towards the gate while he isn't
   looking. Let go the instant his eye opens, or be shoved back. */
import { clamp, rand, S } from '../util.js';
import { duel, rig, GOLD, RED } from './live.js';
import flat from './flat/freezeframe.js';

const build = rig({ id: 'freezeframe', set: 'sea', foe: 3.8, hero: 1.7, hearts: 3, low: '<div class="a3-sign">GO!</div><div class="tap-pad" role="button">HOLD TO MOVE</div>' }, G => {
  const { A, H, hero, foe, d } = G, Z0 = .5, Z1 = -3.0, FZ = -5.0, SPEED = .33, sign = H.$('.a3-sign'), pad = H.$('.tap-pad'), gate = A.prop('hoop', { s: .82, rim: GOLD, rimK: .5 }); let prog = 0, seen = 0, hold = false, cool = 0, phase = '', timer = 0, fan = null, step = 0;
  gate.position.set(0, 0, Z1); const line = A.mark('lane', { x: 0, z: (Z0 + Z1) / 2, w: 1.7, len: Z0 - Z1 + 1, rot: Math.PI, c: GOLD, hold: true, a: .5 }); G.set(foe, 0, FZ); G.set(hero, 0, Z0); hero.lock = foe.lock = true; G.view({ x: A.wide ? 0 : .8, y: -2.6, z: -1.7, ly: .2 }, { x: -4, y: -6, z: -5.4, ly: .8 });
  function go(p) {
    phase = p; sign.className = 'a3-sign ' + (p === 'green' ? '' : p); fan && fan.kill(); fan = null;
    if (p === 'green') { sign.textContent = 'GO!'; foe.face = Math.PI; foe.sway = 0; foe.rim(0x9a3cff, .8); foe.rimK = .8; timer = Math.max(.5, rand(1.15, 2.15) - d * .06); }
    else if (p === 'warn') { sign.textContent = '…'; foe.sway = .22; foe.thump(5); foe.face = 1.7; S.tick(); timer = clamp(.55 - d * .035, .18, .55); }
    else { sign.textContent = 'FREEZE!'; foe.sway = 0; foe.face = 0; foe.turn = foe.turn * .25; foe.rimK = 0; foe.rim(RED, 1.8); S.bad(); timer = rand(.9, 1.8); const q = foe.at; A.emit({ k: 'flare', x: q.x, y: q.y + .4, z: q.z + 1, s: 1.4, s1: 2.4, life: .4, c: RED, r: 0 }); fan = A.mark('lane', { x: 0, z: (FZ + G.HZ) / 2 + 1, w: Math.min(5, A.bounds(0) * 2.2), len: G.HZ - FZ + 1.2, c: RED, hold: true, a: .6, in: .05 }); fan.p = 1; }
  }
  go('green');
  return { over() { fan && fan.kill(); line.kill(); gate.visible = false; hero.crouch = 0; }, s: () => ({ prog, phase, hold }),
    tick(dt, live) {
      if (live) {
        cool = Math.max(0, cool - dt); timer -= dt; if (timer <= 0) go(phase === 'green' ? 'warn' : phase === 'warn' ? 'red' : 'green');
        if (hold && phase === 'green') { prog += SPEED * dt; if (prog >= 1) { S.good(); return G.win(G.hp >= 3 ? 3 : 2); } } else if (hold && phase === 'red' && cool <= 0) { cool = .8; prog = clamp(prog - .2, 0, 1); foe.play('spit', 1.8); S.caught(); const a = foe.at, b = hero.at; for (let i = 1; i < 9; i++) A.emit({ k: 'glow', x: a.x + (b.x - a.x) * i / 9, y: a.y + (b.y - a.y) * i / 9, z: a.z + (b.z - a.z) * i / 9, s: .5, s1: .1, life: .3, c: 0x9bff5a }); if (G.hurt('CAUGHT!', .8)) return; }
      }
      if (G.over) return; const go1 = live && hold && phase === 'green', was = seen; seen += (prog - seen) * (1 - Math.exp(-dt * (seen > prog ? 9 : 30))); hero.x = 0; hero.z = Z0 + (Z1 - Z0) * seen; hero.lookAt(0, FZ); hero.crouch += ((hold ? .25 : .6) - hero.crouch) * Math.min(1, dt * 12); if (go1) { hero.ph += dt * 13; hero.y = Math.abs(Math.sin(hero.ph)) * .13; if ((step -= dt) < 0) { step = .22; S.tileHop(); A.dust(hero, 3, 1.6, .35); } } else hero.y = was > seen + .001 ? .3 : 0; pad.classList.toggle('charging', hold);
      A.pool(0, 0, FZ + 2, 3, phase === 'red' ? RED : phase === 'warn' ? 0xffa030 : 0x62e07a, phase === 'green' ? .5 : 1); A.dot({ k: 'glow', x: 0, y: 1.3, z: Z1, s: 1.3 + .1 * Math.sin(A.time * 4), c: GOLD, a: .35 });
    },
    input: { down() { hold = true; }, up() { hold = false; }, keys(k, on) { if (k === ' ' || k === 'Enter' || k === 'ArrowUp' || k === 'w') hold = on; } } };
});
export default duel({ id: 'freezeframe', build, flat });
