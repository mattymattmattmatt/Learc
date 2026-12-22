/* Slab Squeeze in the arena: Clubbo drops whole walls of stone. DRAG left and
   right to stand under the gap. They fall faster, and the gaps shrink. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, TEAL } from './live.js';
import flat from './flat/slabgap.js';

const build = rig({ id: 'slabgap', set: 'sky', foe: 3.8, hero: 1.5, hearts: 3, tally: true }, G => {
  const { A, H, hero, foe, d } = G, goal = 10 + Math.round(d * .7), T = 26, Z = .5, bx = G.box('slab'), slabs = []; let size, heroY, px, passed = 0, acc = 0, safe = 0;
  G.view({ y: -3.5, z: -.8, ly: 1.1 }, { x: 3.8, y: -5.4, z: -5, ly: 1.4 }); const F = G.pane(Z, { ground: true, top: .08, wide: 1.5 }); const lay = () => { size = clamp(Math.min(F.W, F.H) * .15, 42, 68); heroY = F.H - size * 1.5; G.size(hero, size * F.k * 1.55); px = clamp(px ?? F.W / 2, size / 2, F.W - size / 2); }; lay();
  const inp = G.drag(F, p => { px = clamp(p.x, size / 2, F.W - size / 2); }, () => ({ x: px, y: 0 })), tally = () => H.tally(`🪨 <b>${passed}</b>/${goal}`), low = () => size * .5 * F.k; tally(); G.set(hero, 0, Z); G.set(foe, 0, -4.2); foe.lock = true; H.tip('Slide into the gap before the slab drops!');
  const fall = () => 100 + d * 15 + passed * 9, every = () => clamp(1.6 - d * .06 - passed * .03, .62, 1.6), hole = () => clamp(F.W * (.36 - d * .012) - passed * 4, F.W * .17, F.W * .4);
  function spawn() { const hw = hole(), hx = rand(8, Math.max(8, F.W - hw - 8)), s = { y: -T, hx, hw, g: [], hit: false }, edge = 26; for (const [a, b] of [[-edge, hx], [hx + hw, F.W + edge]]) { const n = Math.max(1, Math.round((b - a) / 105)), w = (b - a) / n; for (let i = 0; i < n; i++) { const g = A.prop('slab', { s: 1, rim: TEAL, rimK: .25 }); g.rotation.z = Math.PI / 2; g.scale.set(T * 1.45 * F.k / bx.w, w * F.k * .985 / bx.h, .72 / bx.d); s.g.push({ g, x: a + w * (i + .5), o: bx.cy * w * F.k / bx.h }); } } slabs.push(s); foe.play('slam', 1.8); S.logRoll(); A.shake(.25); }
  const drop = s => { slabs.splice(slabs.indexOf(s), 1); s.g.forEach(q => A.drop(q.g)); }, smash = (s, n = 4) => { s.g.forEach(q => A.debris(q.g.position, n, 5, 0xb8aea0, .5)); drop(s); };
  return { resize: lay, input: inp, over() { slabs.slice().forEach(s => smash(s, 2)); }, s: () => ({ F, slabs, px, size, heroY }),
    tick(dt, live) {
      if (G.over) return; const p = F.at(px, 0); A.go(hero, p.x, Z, dt); hero.lookAt(hero.x + hero.vx * .2, Z + 4); foe.lookAt(hero.x, 6); if (!live) return; safe = Math.max(0, safe - dt); acc += dt; if (acc >= every()) { acc = 0; spawn(); } const v = fall();
      for (const s of slabs.slice()) {
        s.y += v * dt; const y = F.at(0, s.y + T / 2).y - low(); for (const q of s.g) q.g.position.set(F.at(q.x, 0).x + q.o, y, Z); const c = F.at(s.hx + s.hw / 2, 0).x, near = clamp(s.y / heroY, 0, 1); if (!s.hit && s === slabs.find(q => !q.hit)) { A.pool(c, 0, Z, 1.2, TEAL, 1.2 * near); A.dot({ k: 'ring', x: c, y: .08, z: Z + .3, s: s.hw * F.k * .42, c: TEAL, a: .5 + .5 * near }); } for (const e of [s.hx, s.hx + s.hw]) A.dot({ k: 'glow', x: F.at(e, 0).x, y, z: Z + .4, s: .30, c: TEAL, a: .8 });
        if (!s.hit && s.y + T >= heroY && s.y <= heroY + size) {
          if (px > s.hx + size * .3 && px < s.hx + s.hw - size * .3) { s.hit = true; passed++; tally(); S.slabThread(); buzz(10); if (passed % 4 === 0) A.text(hero.at, 'Nice!', 'good'); A.emit({ k: 'ring', ...hero.at, s: .4, s1: 1.5, life: .3, c: GOLD }); if (passed % 3 === 0) G.nudge(); if (passed >= goal) return G.win(G.hp >= 3 ? 3 : 2); }
          else if (safe <= 0) { s.hit = true; safe = .9; smash(s); S.tileBurst(); if (G.hurt()) return; continue; }
        }
        if (y < T * F.k * .5) { S.brickBreak(); A.shake(.25); for (const q of s.g) A.dust({ x: q.g.position.x, y: 0, z: Z }, 5, 3.5, .4); smash(s, 3); }
      }
    } };
});
export default duel({ id: 'slabgap', build, flat });
