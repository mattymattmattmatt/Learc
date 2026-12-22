/* Star Catch in the arena: drag along the ground to catch the falling eggs,
   and let the bombs go by. Reach the quota before time runs out. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/catch.js';

const build = rig({ id: 'catch', set: 'land', foe: 3.2, hero: 1.7, hearts: 3, time: true, tally: true }, G => {
  const { A, H, hero, foe, d } = G, goal = 8 + Math.min(d, 10), TIME = 16, Z = G.HZ - .4, items = [], fall = 150 + d * 24, bombs = clamp((d - 2) * .05, 0, .35), every = clamp(.8 - d * .04, .3, .8);
  G.view({ y: -3.6, z: -.8, ly: 1.0 }, { x: 3, y: -5.8, z: -5, ly: 1.8 }); const F = G.pane(Z, { ground: true, top: .10, wide: 1.5 }); let size = 60, mx = F.W / 2, left = TIME, caught = 0, acc = 0, fx = 0;
  const lay = () => { size = clamp(F.W * .17, 44, 78); }; lay(); G.set(hero, 0, Z); G.set(foe, 0, -4.4, 2.6); foe.lock = true; const tally = () => H.tally(`🥚 <b>${caught}</b>/${goal}`); tally(); H.tip('Drag to catch!');
  const inp = G.drag(F, p => { mx = clamp(p.x, size / 2, F.W - size / 2); }, () => ({ x: mx, y: 0 }));
  function spawn() { const bomb = Math.random() < bombs, x = rand(10, Math.max(12, F.W - 40)) + 14, g = A.prop(bomb ? 'bomb' : 'egg', { s: bomb ? .78 : .62, rim: bomb ? RED : 0, rimK: .9 }); items.push({ g, x, y: -30, bomb, v: rand(-4, 4), r: rand(-.5, .5) }); fx = (x / F.W - .5) * Math.min(2.2, A.bounds(-4.4)) * 2; foe.thump(4); if (Math.random() < .4) S.flap(); }
  const drop = i => { A.drop(items[i].g); items.splice(i, 1); };
  return { resize: lay, over() { items.splice(0).forEach(i => A.drop(i.g)); }, s: () => ({ items, F, mx, caught, goal, size }),
    tick(dt, live) {
      if (!G.over) { foe.x += (fx - foe.x) * (1 - Math.exp(-dt * 5)); foe.y = 2.6 + .25 * Math.sin(A.time * 3); foe.lookAt(foe.x * .5, 6); const p = F.at(mx, 0); A.go(hero, p.x, Z, dt); hero.lookAt(hero.x + hero.vx * .22, Z - 3); } if (!live) return;
      left -= dt; H.time(left / TIME); acc += dt; if (acc >= every) { acc = 0; spawn(); } const cy = F.H - size;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]; it.y += fall * dt; const p = F.at(it.x, it.y); it.g.position.set(p.x, p.y, Z); it.g.rotation.x += it.v * dt; it.g.rotation.z = it.r; A.dot({ k: 'ring', x: p.x, y: .06, z: Z + .1, s: .28 + .4 * clamp(it.y / F.H, 0, 1), c: it.bomb ? RED : TEAL, a: .7 }); if (it.bomb) A.dot({ k: 'flare', x: p.x + .1, y: p.y + .62, z: Z + .2, s: .45 + .1 * Math.sin(A.time * 30), c: 0xffb040 });
        if (it.y > cy - 14 && it.y < F.H && Math.abs(it.x - mx) < size * .6) {
          drop(i); if (it.bomb) { S.bomb(); S.hit(); A.burst(p, { k: 'glow', n: 9, v: 4, s: .9, life: .35, c: 0xff8a3a }); A.burst(p, { k: 'smoke', n: 9, v: 4, s: .6, s1: 1.4, life: .8, c: 0x4a4038, a: .7, add: 1 }); if (G.hurt()) return; }
          else { caught++; tally(); S.starCatch(); buzz(12); hero.thump(-5); A.burst(p, { k: 'spark', n: 9, v: 5, s: .28, life: .35, c: GOLD }); if (caught >= goal) return G.win(G.hp >= 3 ? 3 : 2); }
        } else if (it.y > F.H) { const at = { x: p.x, y: .1, z: Z }; if (it.bomb) A.burst(at, { k: 'smoke', n: 4, v: 2, s: .3, s1: .8, life: .5, c: 0x4a4038, a: .6, add: 1, flat: 1 }); else { S.orbPop(); A.burst(at, { k: 'smoke', n: 6, v: 3, s: .25, s1: .6, life: .5, c: 0xffd76a, a: .8, add: 1, flat: 1 }); } drop(i); }
      }
      if (left <= 0) caught >= goal ? G.win(G.hp >= 3 ? 3 : 2) : G.lose();
    }, input: inp };
});
export default duel({ id: 'catch', build, flat });
