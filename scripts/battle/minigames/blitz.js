/* Target Blitz in the arena: TAP the glowing orbs before they fade, and leave
   the bombs alone. Reach the goal before the time runs out. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED } from './live.js';
import flat from './flat/blitz.js';

const build = rig({ id: 'blitz', set: 'sky', foe: 3.0, hero: 1.6, time: true, tally: true }, G => {
  const { A, H, hero, foe, d } = G, goal = 10 + Math.min(d, 12), TIME = 16, Z = -.8, life = clamp(1.25 - d * .07, .5, 1.25), size = clamp(74 - d * 2.4, 40, 74), bombs = clamp((d - 3) * .05, 0, .32), every = clamp(.62 - d * .03, .24, .62), orbs = []; let score = 0, left = TIME, acc = 0;
  G.view({ y: -3.9, z: -1.6, ly: 1.0 }, { x: 3.8, y: -5.6, z: -5, ly: 1.4 }); const F = G.pane(Z, { top: .13, low: .12, side: .05 }), tally = () => H.tally(`🎯 <b>${score}</b>/${goal}`); tally(); G.set(foe, 0, -4.4, 1.7); hero.lock = foe.lock = true; hero.lookAt(0, -5); H.tip('Tap the glowing orbs!');
  function spawn() { const bomb = Math.random() < bombs, s = size * (bomb ? 1 : rand(.85, 1.1)), x = rand(0, Math.max(0, F.W - s)) + s / 2, y = rand(0, Math.max(0, F.H - s)) + s / 2, f = foe.at; orbs.push({ g: bomb ? A.prop('bomb', { s: s * F.k * .78, rim: RED, rimK: 1.1 }) : A.prop('gem', { s: s * F.k * .72, tint: 0xffc21c, glass: 1 }), x, y, s, bomb, t: 0, fx: f.x, fy: f.y }); foe.thump(4); if (bomb) foe.play('lunge', 2); }
  const kill = o => { orbs.splice(orbs.indexOf(o), 1); A.drop(o.g); };
  function tap(e) {
    const p = F.px(e); let b = null, m = 9e9; for (const o of orbs) { const q = Math.hypot(o.x - p.x, o.y - p.y); if (q < o.s * .56 && q < m) { m = q; b = o; } } const w = F.at(p.x, p.y); hero.face = Math.atan2(w.x - hero.x, -4); if (!b) return; const at = F.at(b.x, b.y); kill(b);
    if (b.bomb) { score = Math.max(0, score - 2); tally(); buzz(70); S.bomb(); A.shake(.7); A.text(at, '−2', 'bad'); A.burst(at, { k: 'glow', n: 12, v: 5, s: .9, life: .35, c: 0xff7a2a }); A.burst(at, { k: 'smoke', n: 8, v: 3, s: .6, s1: 1.3, life: .7, c: 0x4a4038, a: .7, add: 1 }); hero.play('ouch'); hero.flash(0xffffff); return; }
    score++; tally(); buzz(15); S.orbPop(); hero.play('lunge', 2.6); A.hit(at, GOLD, .6); A.burst(at, { k: 'spark', n: 9, v: 6, s: .28, life: .35, c: GOLD }); A.tween(.18, u => { const f = foe.at; A.emit({ k: 'glow', x: at.x + (f.x - at.x) * u, y: at.y + (f.y - at.y) * u, z: at.z + (f.z + .8 - at.z) * u, s: .5, s1: .1, life: .22, c: GOLD }); if (u === 1 && !G.over) G.nudge(); }); if (score >= goal) G.win(left > TIME * .3 ? 3 : 2);
  }
  return { over() { orbs.slice().forEach(kill); }, s: () => ({ F, orbs, score, goal }),
    tick(dt, live) {
      if (!G.over) { foe.x = Math.sin(A.time * 1.6) * 1.1; foe.y = 1.7 + .35 * Math.sin(A.time * 2.7); foe.lookAt(0, 4); } if (!live) return; left -= dt; H.time(left / TIME); acc += dt; if (acc >= every) { acc = 0; spawn(); }
      for (const o of orbs.slice()) { o.t += dt; if (o.t >= life) { const p = F.at(o.x, o.y); A.emit({ k: 'smoke', ...p, s: .25, s1: .6, life: .3, c: 0xffffff, a: .4, add: .8 }); kill(o); continue; } const e = Math.min(1, o.t / .10), p = F.at(o.x, o.y), r = o.s * F.k / 2, u = 1 - o.t / life; o.g.position.set(o.fx + (p.x - o.fx) * e, o.fy + (p.y - o.fy) * e, -4 + (Z + 4) * e); o.g.rotation.y += dt * 3; if (e < 1) continue; if (o.bomb) A.dot({ k: 'flare', x: p.x, y: p.y + r * 1.0, z: Z + .2, s: .45, c: 0xffb040 }); else A.dot({ k: 'glow', ...p, z: Z - .1, s: r * 1.9, c: GOLD, a: .6 }); A.dot({ k: 'ring', ...p, z: Z + .15, s: r * (.9 + .5 * u), c: o.bomb ? RED : 0xffffff, a: .4 + .5 * u }); }
      if (left <= 0) score >= goal ? G.win(2) : G.lose();
    },
    input: { multi: true, down: tap } };
});
export default duel({ id: 'blitz', build, flat });
