/* Swipe Strike in the arena: arrows flash up one at a time; swipe that way.
   Enough clean swipes win it. Three misses and he has you. */
import { clamp, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED } from './live.js';
import flat from './flat/swipe.js';

const DIR = { up: [0, 1, 0], right: [1, 0, 1], down: [0, -1, 2], left: [-1, 0, 3] }, KEYS = Object.keys(DIR), HUE = [0xffb01a, 0x35c46a, 0x2f9cff, 0xff4a30];
const build = rig({ id: 'swipe', set: 'sky', foe: 3.3, hero: 1.7, hearts: 3, tally: true, low: '<div class="sw-timebar"><div class="sw-tf"></div></div>' }, G => {
  const { A, H, hero, foe, d } = G, need = 9 + Math.min(d, 11), per = clamp(1600 - d * 120, 460, 1600) / 1000, Z = -.4, tf = H.$('.sw-tf'); let hits = 0, cur = null, t = 0, arrow = null, sx = 0, sy = 0, fired = true, misses = 0;
  G.set(foe, 0, -4.6, 2.9); hero.lock = foe.lock = true; G.view({ y: -3.7, z: -1.6, ly: .8 }, { x: 3.8, y: -5.8, z: -5, ly: 1.2 }); const Y = A.wide ? 1.7 : 2.0, tally = () => H.tally(`<b>${hits}</b>/${need}`); tally(); H.tip('Swipe the way it points');
  function next() { cur = KEYS[Math.random() * 4 | 0]; t = 0; const q = DIR[cur][2]; arrow = A.prop('arrow', { s: 1.9, tint: HUE[q], rim: HUE[q], rimK: 1.1 }); arrow.position.set(0, Y, Z); arrow.rotation.z = -q * Math.PI / 2; arrow.userData = { c: HUE[q], q }; foe.play('spit', 2); S.arrowShow(); }
  function judge(dir) {
    if (!cur) return; const ok = dir === cur, a = arrow, c = a.userData.c, from = a.position.clone(); cur = arrow = null;
    if (ok) { hits++; tally(); S.swipeOk(); buzz(14); const [dx, dy, q] = DIR[dir]; A.emit({ k: 'slash', x: dx * .7, y: Y + dy * .7, z: Z + .5, s: 1.7, s1: 1.4, life: .22, c: 0xfff0c0, r: [0, -Math.PI / 2, Math.PI, Math.PI / 2][q] }); A.hit(from, c, .9); hero.play('lunge', 2.4); A.tween(.2, p => { const f = foe.at; a.position.set(from.x + dx * Math.sin(p * 3.14) * .9 + (f.x - from.x) * p, from.y + dy * Math.sin(p * 3.14) * .6 + (f.y - from.y) * p, from.z + (f.z + .6 - from.z) * p); a.scale.setScalar(1.9 - 1.2 * p); if (p === 1) { A.drop(a); if (!G.over || hits >= need) G.jolt(.8, c); } }); if (hits >= need) return G.win(misses === 0 ? 3 : 2); }
    else { misses++; S.bad(); A.burst(from, { k: 'spark', n: 18, v: 8, s: .35, life: .45, c: RED }); A.emit({ k: 'flare', ...from, s: 1.4, s1: 2.6, life: .2, c: RED }); A.drop(a); hero.ghost = 0; if (G.hurt(dir ? 'Wrong way!' : 'Too slow!', .3)) return; }
    next();
  }
  const move = e => { if (fired) return; const x = e.clientX - sx, y = e.clientY - sy, ax = Math.abs(x), ay = Math.abs(y); if (Math.max(ax, ay) < 24) return; fired = true; judge(ax > ay ? x > 0 ? 'right' : 'left' : y > 0 ? 'down' : 'up'); };
  return { run() { G.after(.4, next); }, over() { if (arrow) A.drop(arrow); }, s: () => ({ cur, t, per, hits, need }),
    tick(dt, live) {
      if (!G.over) { foe.x = Math.sin(A.time * 1.1) * .8; foe.y = (A.wide ? 2.4 : 3.1) + .25 * Math.sin(A.time * 1.9); foe.lookAt(0, 4); } if (!live || !cur) return; t += dt; const r = clamp(1 - t / per, 0, 1); tf.style.width = r * 100 + '%'; const p = Math.min(1, t / .09), c = arrow.userData.c, q = DIR[cur]; arrow.scale.setScalar(1.9 * (.4 + .6 * p) * (1 + .25 * Math.sin(p * 3.14))); arrow.position.x = q[0] * .1 * Math.sin(t * 12); arrow.position.y = Y + q[1] * .1 * Math.sin(t * 12); arrow.rotation.y = .14 * Math.sin(A.time * 4);
      A.dot({ k: 'ring', x: 0, y: Y, z: Z + .2, s: 1.2 + r * .7, c: r < .35 ? RED : GOLD, a: .8 }); A.dot({ k: 'glow', x: 0, y: Y, z: Z - .3, s: 1.7, c, a: .35 }); A.pool(0, 0, Z, 3, c, .9); if (t >= per) judge(null);
    },
    input: { down(e) { fired = false; sx = e.clientX; sy = e.clientY; }, move, up(e, off) { if (!off) move(e); fired = true; }, keys(k, on) { if (!on) return; const q = { ArrowUp: 'up', w: 'up', ArrowRight: 'right', d: 'right', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left' }[k]; if (q) judge(q); } } };
});
export default duel({ id: 'swipe', build, flat });
