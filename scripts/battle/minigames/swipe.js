/* Swipe Strike → "Rainbow Riposte". Bo flings signs of light at you.
   SWIPE the way each arrow points as it reaches you and it goes straight
   back at him. Late in the fight some turn violet: those lie, so swipe
   the OPPOSITE way. */
import { rand, S } from '../util.js';
import { duel, rig, GOLD } from './live.js';
import flat from './flat/swipe.js';

const HUE = [0xffb01a, 0x35c46a, 0x2f9cff, 0xff4a30], DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];     // up right down left
const build = rig({ id: 'swipe', set: 'sky', foe: 3.4, hero: 1.8, bar: (d, k) => 10 + Math.round(6 * k) }, G => {
  const { A, H, hero, foe } = G, shots = [], ZH = G.HZ - .9; let next = .5, sx = 0, sy = 0, used = false, streak = 0, told = 0, n = 0; G.set(foe, 0, -4.8, 1.2); foe.lock = true; hero.lock = true; A.jump({ x: 3.8, y: -5.6, z: -5, ly: 1.2 }); A.cam({ y: -3.4, z: -1.8, ly: .7 }, 1.6);
  function fire() { n++; const lie = G.d > 4 && n > 5 && Math.random() < .16 + .2 * G.k, dir = rand(4) | 0, want = lie ? (dir + 2) % 4 : dir, T = G.mix(1.75, 1.0) * (n < 4 ? 1.2 : 1), a = foe.at, c = lie ? 0x9a48ff : HUE[dir], p = A.prop('arrow', { s: .1, tint: c, rim: c, rimK: 1 }); p.rotation.z = -dir * Math.PI / 2; foe.play('spit', 1.6); S.shoot(); shots.push({ p, dir, want, lie, c, t: 0, T, a: { x: a.x, y: a.y, z: a.z + .9 }, b: { x: rand(-.25, .25), y: 1.45, z: ZH } }); if (lie && told < 2) { told++; H.tip('Violet lies: swipe the other way'); } }
  function swipe(dir) {
    const s = shots[0]; hero.thump(3); const [dx, dy] = DIR[dir]; A.emit({ k: 'slash', x: dx * .6, y: 1.4 + dy * .5, z: ZH + .3, s: 1.3, s1: 1.1, life: .2, c: 0xfff0c0, r: [0, -Math.PI / 2, Math.PI, Math.PI / 2][dir] }); hero.x = 0; A.tween(.18, p => { hero.x = Math.sin(Math.PI * p) * dx * .45; hero.y = Math.max(0, Math.sin(Math.PI * p) * dy * .5); }); if (!s || s.t / s.T < .30) { S.whoosh(); return; }
    shots.shift(); if (dir !== s.want) { streak = 0; pop(s, true); return; } streak++; S.swipeOk ? S.swipeOk() : S.good(); const q = s.p.position.clone(), late = s.t / s.T > .82; A.hit(q, s.c, .8); if (late) A.text(hero.at, 'Perfect!', 'good'); A.tween(.26, p => { const f = foe.at; s.p.position.set(q.x + (f.x - q.x) * p, q.y + (f.y - q.y) * p, q.z + (f.z + .7 - q.z) * p); s.p.rotation.y += .5; A.emit({ k: 'glow', ...s.p.position, s: .5, s1: .1, life: .3, c: s.c }); if (p === 1) { A.drop(s.p); if (!G.over) G.score(1, { c: s.c, big: late ? 1.3 : .9, text: streak > 4 ? streak + ' in a row!' : '' }); } });
  }
  function pop(s, wrong) { const q = s.p.position; A.burst(q, { k: 'spark', n: 16, v: 8, s: .35, life: .45, c: s.c }); A.emit({ k: 'flare', ...q, s: 1.2, s1: 2.2, life: .2, c: s.c }); A.drop(s.p); hero.ghost = 0; G.hurt(wrong ? 'Wrong way!' : 'Too slow'); next = Math.max(next, .7); }
  return { run() { G.state = 'fight'; H.tip('Swipe the way it points'); A.after(6, () => H.tip('')); }, over() { shots.splice(0).forEach(s => A.drop(s.p)); }, api: { swipe }, s: () => ({ shots }),
    tick(dt, raw, live) {
      if (!G.over) { foe.x = Math.sin(A.time * 1.1) * 1.1; foe.y = 1.2 + .3 * Math.sin(A.time * 1.9); foe.lookAt(0, 3); hero.lookAt(foe.x, foe.z); } if (!live) return; next -= dt; if (next <= 0 && shots.length < (G.k > .45 ? 3 : 2)) { fire(); next = G.mix(1.35, .62) * rand(.85, 1.2); }
      for (let i = 0; i < shots.length; i++) { const s = shots[i]; s.t += dt; const p = s.t / s.T, e = p * p * .45 + p * .55; s.p.position.set(s.a.x + (s.b.x - s.a.x) * e, s.a.y + (s.b.y - s.a.y) * e + Math.sin(Math.PI * p) * .7, s.a.z + (s.b.z - s.a.z) * e); s.p.scale.setScalar(.25 + .75 * Math.min(1, p * 2.4)); s.p.rotation.y = Math.sin(A.time * 5 + i) * .16; if (s.lie) s.p.position.x += Math.sin(A.time * 40) * .03; const q = s.p.position; A.emit({ k: 'glow', x: q.x, y: q.y, z: q.z - .2, s: .6, s1: .1, life: .3, c: s.c, a: .7 }); if (i === 0 && p > .3) A.dot({ k: 'ring', x: q.x, y: q.y, z: q.z + .1, s: 1.05 + (1 - p) * 1.1, c: p > .72 ? GOLD : 0xffffff, a: .9 }); A.pool(q.x, 0, q.z, 1.7, s.c, .8); if (p >= 1) { shots.splice(i--, 1); streak = 0; pop(s); if (G.over) return; } }
    },
    input: { down(e) { sx = e.clientX; sy = e.clientY; used = false; }, move(e) { if (used) return; const x = e.clientX - sx, y = e.clientY - sy; if (Math.hypot(x, y) < 28) return; used = true; swipe(Math.abs(x) > Math.abs(y) ? x > 0 ? 1 : 3 : y > 0 ? 2 : 0); }, keys(k, on) { if (!on) return; const i = { ArrowUp: 0, w: 0, ArrowRight: 1, d: 1, ArrowDown: 2, s: 2, ArrowLeft: 3, a: 3 }[k]; if (i != null) swipe(i); } } };
});
export default duel({ id: 'swipe', name: 'Rainbow Riposte', icon: '🌟', more: true, howto: 'SWIPE the way each arrow points to bat it back. VIOLET arrows lie: swipe the opposite way!', star3: 'Never let one hit you', build, flat });
