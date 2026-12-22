/* Sharpshooter in the arena: TAP the clay discs as they arc across the sky.
   Six shots to a clip, and it snaps straight back. Not the bombs! */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/sharpshooter.js';

const build = rig({ id: 'sharpshooter', set: 'sky', foe: 3.4, hero: 1.6, time: true, tally: true, low: `<div class="ss-ammo">${'<i></i>'.repeat(6)}</div>` }, G => {
  const { A, H, hero, foe, d } = G, goal = 9 + Math.min(d, 10), TIME = 20, CLIP = 6, Z = -.9, v0 = 140 + d * 20, bombs = clamp((d - 3) * .05, 0, .32), every = clamp(1.1 - d * .06, .42, 1.1), air = [], pips = [...A.root.querySelectorAll('.ss-ammo i')]; let score = 0, ammo = CLIP, left = TIME, acc = 0, n = 0, sight = null;
  G.view({ y: -4.0, z: -1.6, ly: 1.1 }, { x: -3.8, y: -5.6, z: -5, ly: 1.4 }); const F = G.pane(Z, { top: .12, low: .10, side: .02 }), clip = () => pips.forEach((p, i) => p.classList.toggle('off', i >= ammo)), tally = () => H.tally(`🎯 <b>${score}</b>/${goal}`); tally(); clip(); G.set(foe, 0, -4.6, .2); hero.lock = foe.lock = true; hero.lookAt(0, -5); H.tip('Tap to shoot!');
  function spawn() { n++; const bomb = Math.random() < bombs, L = Math.random() < .5, r = clamp(Math.min(F.W, F.H) * (bomb ? .085 : .075), 22, 40); air.push({ g: A.prop(bomb ? 'bomb' : 'disc', { s: r * F.k * (bomb ? 1.6 : 1.75), tint: bomb ? 0 : [0xffffff, 0xffd0a0, 0xa8fff0][n % 3], rim: bomb ? RED : 0, rimK: bomb ? 1 : 0 }), x: L ? -r : F.W + r, y: rand(F.H * .25, F.H * .7), vx: (L ? 1 : -1) * v0 * rand(.85, 1.15), vy: -rand(40, 120), r, bomb }); foe.play('lunge', 1.8); foe.face = L ? -.5 : .5; }
  const kill = t => { air.splice(air.indexOf(t), 1); A.drop(t.g); };
  function fire(e) {
    const c = F.px(e), to = F.at(c.x, c.y), a = hero.at; a.y += .4; ammo--; S.shoot(); buzz(18); hero.face = Math.atan2(to.x - hero.x, -4); hero.play('spit', 2.6); sight = { ...to, t: 1 }; for (let i = 0; i < 10; i++) { const p = i / 10; A.emit({ k: 'glow', x: a.x + (to.x - a.x) * p, y: a.y + (to.y - a.y) * p, z: a.z + (to.z - a.z) * p, s: .24, s1: .04, life: .08 + .12 * p, c: TEAL }); }
    const t = air.find(o => Math.hypot(o.x - c.x, o.y - c.y) < o.r + 6); if (t) { const p = F.at(t.x, t.y); kill(t); if (t.bomb) { score = Math.max(0, score - 2); S.bomb(); buzz(70); A.shake(.7); A.text(p, '−2', 'bad'); A.burst(p, { k: 'glow', n: 12, v: 5, s: 1, life: .35, c: 0xff7a2a }); A.burst(p, { k: 'smoke', n: 8, v: 3, s: .6, s1: 1.3, life: .7, c: 0x4a4038, a: .7, add: 1 }); } else { score++; S.star(); A.debris(p, 9, 6, 0xe0935a, .4); A.hit(p, GOLD, .7); A.text(p, 'HIT!', 'good'); G.nudge(); } tally(); if (score >= goal) return G.win(left > TIME * .25 ? 3 : 2); } else A.burst(to, { k: 'spark', n: 4, v: 2, s: .15, life: .25, c: TEAL });
    if (ammo <= 0) { ammo = CLIP; S.reload(); hero.thump(4); } clip();
  }
  return { over() { air.slice().forEach(kill); }, s: () => ({ F, air, ammo, score, goal }),
    tick(dt, live) {
      if (!G.over) foe.face *= Math.exp(-dt * 2); if (!live) return; left -= dt; H.time(left / TIME); acc += dt; if (acc >= every) { acc = 0; spawn(); if (d >= 7) spawn(); } if (sight) { sight.t -= dt * 4; if (sight.t <= 0) sight = null; else { A.dot({ k: 'ring', x: sight.x, y: sight.y, z: sight.z + .2, s: .3 + .2 * (1 - sight.t), c: TEAL, a: sight.t }); A.dot({ k: 'flare', x: sight.x, y: sight.y, z: sight.z + .2, s: .5, c: 0xffffff, a: sight.t, r: 0 }); } }
      for (const t of air.slice()) { t.x += t.vx * dt; t.y += t.vy * dt; t.vy += F.H * .5 * dt; if (t.x < -60 || t.x > F.W + 60 || t.y > F.H + 60) { kill(t); continue; } const p = F.at(t.x, t.y); t.g.position.set(p.x, p.y, Z); if (t.bomb) { t.g.rotation.z += dt * 2; A.dot({ k: 'flare', x: p.x, y: p.y + t.r * F.k, z: Z + .1, s: .42, c: 0xffb040 }); A.dot({ k: 'ring', ...p, z: Z + .1, s: t.r * F.k * 1.15, c: RED, a: .7 }); } else { t.g.rotation.set(.75, t.g.rotation.y + dt * 9, 0, 'XYZ'); A.emit({ k: 'smoke', ...p, s: .10, s1: .3, life: .35, c: 0xffe8c8, a: .4, add: .6 }); } }
      if (left <= 0) score >= goal ? G.win(2) : G.lose();
    },
    input: { multi: true, down: fire } };
});
export default duel({ id: 'sharpshooter', build, flat });
