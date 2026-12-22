/* Windrider in the arena: TAP to flap, and thread the gaps between the
   pillars as they come down the wind. Three crashes and you are grounded. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, TEAL } from './live.js';
import flat from './flat/glider.js';

const build = rig({ id: 'glider', set: 'sky', foe: 2.8, hero: 1.2, hearts: 3, tally: true }, G => {
  const { A, H, hero, foe, d } = G, goal = 8 + Math.floor(d / 2), grav = 1500, flap = -440, speed = 150 + d * 16, every = clamp(1.5 - d * .06, .78, 1.5), Z = .3, walls = [], pb = G.box('pillar');
  G.view({ y: -3.5, z: -.8, ly: 1.1 }, { x: -3.4, y: -4.8, z: -4, ly: 1.6 }); const F = G.pane(Z, { ground: true, top: .10, wide: 1.8 }); let size, gapH, y, vy = 0, safe = 0, acc = 0, passed = 0, wing = 0; const lay = () => { size = clamp(Math.min(F.W, F.H) * .14, 38, 64); gapH = clamp(F.H * (.42 - d * .012), F.H * .21, F.H * .42); G.size(hero, size * F.k * 1.5); }; lay(); y = F.H * .4;
  const tally = () => H.tally(`🪁 <b>${passed}</b>/${goal}`); tally(); H.tip('Tap to flap!'); hero.lock = foe.lock = true; hero.face = hero.turn = Math.PI / 2 - .3; G.set(foe, 1, -4.6, 2.6);
  const raise = w => { for (const [g, a, b] of [[w.top, -90, w.gy - gapH / 2], [w.bot, w.gy + gapH / 2, F.H]]) { const h = (b - a) * F.k, s = 42 * F.k; g.scale.set(s / pb.w, h / pb.h, s / pb.d); g.userData.y = F.at(0, (a + b) / 2).y - pb.cy * h / pb.h; } };
  function spawn() { const w = { x: F.W, gy: rand(gapH * .6, F.H - gapH * .6), top: A.prop('pillar', { s: 1, rim: TEAL, rimK: .4 }), bot: A.prop('pillar', { s: 1, rim: TEAL, rimK: .4 }) }; raise(w); walls.push(w); foe.play('lunge', 1.4); }
  const tap = () => { vy = flap; wing = 1; S.flap(); hero.thump(5); const p = F.at(F.W * .26, y); A.burst({ x: p.x - .1, y: p.y - .3, z: Z }, { k: 'smoke', n: 4, v: 1.6, s: .2, s1: .5, life: .35, c: 0xffffff, a: .6, add: .8 }); }, hit = () => { if (safe > 0) return false; safe = 1; vy = flap * .6; return G.hurt(null, 1); };
  const drop = w => { A.drop(w.top); A.drop(w.bot); walls.splice(walls.indexOf(w), 1); };
  return { resize() { const h = y / F.H; lay(); walls.forEach(raise); }, over() { walls.slice().forEach(w => { A.debris(w.bot.position, 4, 5, 0xb8aea0, .4); drop(w); }); }, s: () => ({ F, y, vy, walls, gapH, size, speed, grav, flap }),
    tick(dt, live) {
      if (G.over) return; foe.x = 1 + Math.sin(A.time * .8) * .8; foe.y = 2.6 + .35 * Math.sin(A.time * 1.7); foe.lookAt(-2, 4); if (live) {
        safe = Math.max(0, safe - dt); vy += grav * dt; y += vy * dt; if (y < size / 2) { y = size / 2; vy = 0; } if (y > F.H - size / 2) { y = F.H - size / 2; vy = 0; if (hit()) return; } acc += dt; if (acc >= every) { acc = 0; spawn(); } const mx = F.W * .26, mr = size * .4;
        for (const w of walls.slice()) { w.x -= speed * dt; if (!w.done && w.x + 28 < mx) { w.done = true; passed++; tally(); S.cloudPass(); buzz(8); A.burst(hero.at, { k: 'spark', n: 9, v: 5, s: .25, life: .35, c: GOLD }); A.emit({ k: 'ring', ...hero.at, s: .3, s1: 1.2, life: .3, c: GOLD }); if (passed % 4 === 0) G.nudge(); if (passed >= goal) return G.win(G.hp >= 3 ? 3 : 2); } if (safe <= 0 && Math.abs(w.x + 14 - mx) < 14 + mr && (y - mr < w.gy - gapH / 2 || y + mr > w.gy + gapH / 2)) { A.debris(hero.at, 6, 5, 0xb8aea0, .4); if (hit()) return; } if (w.x < -60) drop(w); }
      } else y = F.H * .4 + Math.sin(A.time * 3) * 8;
      for (const w of walls) { const x = F.at(w.x + 14, 0).x; for (const g of [w.top, w.bot]) g.position.set(x, g.userData.y, Z); if (!w.done) for (const s of [-1, 1]) { const p = F.at(w.x + 14, w.gy + s * gapH / 2); A.dot({ k: 'glow', ...p, z: Z + .25, s: .34, c: TEAL, a: .7 }); if (Math.random() < dt * 9) A.emit({ k: 'smoke', x: p.x + rand(-.2, .2), y: p.y, z: Z + .2, s: .18, s1: .45, life: .6, c: 0xffffff, a: .5, add: .8 }); } }
      const p = F.at(F.W * .26, y); wing = Math.max(0, wing - dt * 5); hero.x = p.x; hero.z = Z; hero.y = p.y - hero.h / 2; hero.face = Math.PI / 2 - .3; hero.lx = 0; hero.tilt = clamp(vy * -.0009, -.55, .45); hero.crouch = wing * .6; if (Math.random() < dt * 22) A.emit({ k: 'spark', x: F.X + .5, y: rand(.3, F.H * F.k), z: Z - rand(.5, 2), vx: -speed * F.k * 1.6, s: .3, life: .9, c: 0xffffff, a: .35 });
    },
    input: { multi: true, down: tap, keys(k, on) { if (on && [' ', 'Enter', 'ArrowUp', 'w'].includes(k)) tap(); } } };
});
export default duel({ id: 'glider', build, flat });
