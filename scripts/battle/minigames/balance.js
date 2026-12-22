/* Log Roll in the arena: ride the floating log. It tips, and he shoves it;
   TAP ◀ / ▶ to roll back to the middle, and stay on till time is up. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, RED } from './live.js';
import flat from './flat/balance.js';

const build = rig({ id: 'balance', set: 'land', foe: 3.4, hero: 1.6, time: true, low: '<div class="lr-pad"><div class="lr-half" role="button">◀ ROLL</div><div class="lr-half" role="button">ROLL ▶</div></div>' }, G => {
  const { A, H, hero, foe, d } = G, TIME = 14, IMP = .34, DAMP = 2.0, drift = .46 + d * .07, shoveBase = .5 + d * .10, Z = .3, log = A.prop('log', { s: 1 }), pads = [...A.root.querySelectorAll('.lr-half')], box = new A.THREE.Box3().setFromObject(log), len = box.max.x - box.min.x, R0 = (box.max.y - box.min.y) / 2; A.sheet('water');
  G.view({ y: -3.6, z: -1.9, ly: .5 }, { x: 4.2, y: -6.2, z: -5.2, ly: .8 }); const half = Math.min(2.9, G.pane(Z).X * .84), s = half * 2.2 / len, R = .40; log.scale.set(s, R / R0, R / R0); let p = 0, vel = 0, left = TIME, clean = true, slope = 0, shove = rand(.6, 1.1), tip = 0, wob = 0, roll = 0, base = .22; G.set(foe, 0, -3.3, -.35); hero.lock = foe.lock = true; hero.lookAt(0, 9); hero.turn = hero.face; foe.lookAt(0, 6);
  const splash = (x, z, n) => { for (let i = 0; i < n; i++) A.emit({ k: 'glow', x: x + rand(-.5, .5), y: .1, z: z + rand(-.4, .4), vx: rand(-2.5, 2.5), vy: rand(2, 5.5), s: rand(.10, .26), life: rand(.4, .8), c: 0xd8fbff, g: -12, a: .9, add: .4 }); };
  const push = dir => { vel += dir * IMP; S.logRoll(); buzz(10); const b = pads[dir < 0 ? 0 : 1]; b.classList.add('hit'); A.after(.09, () => b.classList.remove('hit')); hero.thump(-2); splash(hero.x, Z + .5, 2); };
  return { over(won) { if (won) A.tween(.5, q => { log.position.y = .2 - 1.6 * q; }); }, s: () => ({ p, vel, slope }),
    tick(dt, live) {
      if (live) {
        left -= dt; H.time(left / TIME); slope = clamp(slope + rand(-1, 1) * dt * drift, -1, 1); shove -= dt;
        if (shove <= 0) { shove = Math.max(.35, rand(.6, 1.2) - d * .05); const w = Math.random() < .5 ? -1 : 1; vel += w * shoveBase; S.bad(); foe.play('slam', 2.4); foe.thump(-6); wob = 1; A.shake(.3); splash(-w * half * .9, Z, 8); splash(foe.x, foe.z + .8, 5); }
        vel += slope * dt * .95; vel *= 1 - DAMP * dt; p += vel * dt; roll += vel * dt * 6; if (Math.abs(p) > .66) clean = false;
        if (Math.abs(p) >= 1) { const w = Math.sign(p); G.over = true; hero.play('fall', 1.4); A.tween(.5, q => { hero.x = w * (half + 1.0 * q); hero.y = top() * (1 - q) - q * .9 + Math.sin(q * 3.14) * .7; if (q === 1) { S.splash(); buzz(120); splash(hero.x, Z, 24); G.over = false; G.lose(); } }); return; }
        if (left <= 0) return G.win(clean ? 3 : 2);
      }
      if (G.over) return; tip += (p * .19 - tip) * Math.min(1, dt * 14); wob *= Math.exp(-dt * 4); const bob = .05 * Math.sin(A.time * 1.7) + .08 * wob * Math.sin(A.time * 26); log.position.set(0, .22 + bob, Z); log.rotation.set(roll, 0, -tip, 'ZYX'); base = .22 + bob;
      hero.x = p * half * Math.cos(tip); hero.z = Z; hero.y = top(); hero.tilt = -vel * .22 - tip; foe.y = -.35 + .06 * Math.sin(A.time * 2); const hot = Math.abs(p) > .66; if (hot) { A.dot({ k: 'ring', x: Math.sign(p) * half, y: hero.y + .1, z: Z + .4, s: .5 + .1 * Math.sin(A.time * 14), c: RED }); if (Math.random() < dt * 12) A.emit({ k: 'spark', x: hero.x + Math.sign(p) * .4, y: hero.y + 1.4, z: Z, vy: 2.5, s: .22, life: .3, c: 0x9fe8ff }); } if (Math.random() < dt * 5) splash(rand(-half, half), Z + .4, 1);
    },
    input: { multi: true, down(e) { const r = A.root.getBoundingClientRect(); push(e.clientX < r.left + r.width / 2 ? -1 : 1); }, keys(k, on) { if (!on) return; if (k === 'ArrowLeft' || k === 'a') push(-1); if (k === 'ArrowRight' || k === 'd') push(1); } } };
  function top() { return base + R - p * half * Math.sin(tip); }
});
export default duel({ id: 'balance', build, flat });
