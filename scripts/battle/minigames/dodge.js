/* Dodge in the arena: drag your creature clear of the fire for twelve
   seconds. It comes from every side, and it is aimed at you. */
import { clamp, rand, S } from '../util.js';
import { duel, rig } from './live.js';
import flat from './flat/dodge.js';

const build = rig({ id: 'dodge', set: 'land', foe: 4.2, hero: 1.6, hearts: 3, time: true }, G => {
  const { A, H, hero, foe, d } = G, F = G.floor(-5.4, G.HZ + .55), TIME = 12, every = clamp(.9 - d * .06, .2, .9), speed = 150 + d * 26, projs = []; let size = 56, px, py, left = TIME, acc = 0, safe = 0, roar = 1;
  const lay = () => { size = clamp(Math.min(F.W, F.H) * .17, 44, 76); }; lay(); px = F.W / 2; py = F.H * .74; const put = p => { px = clamp(p.x, size / 2, F.W - size / 2); py = clamp(p.y, size / 2, F.H - size / 2); }, inp = G.drag(F, put, () => ({ x: px, y: py }));
  G.set(foe, 0, -7.0); foe.lock = true; G.view({ y: .2, z: -.2 }, { x: -3.4, y: -5.6, z: -5, ly: 1 }); H.tip('Drag to dodge!');
  function spawn() { const e = Math.random() * 4 | 0; let x, y; if (e === 0) { x = rand(0, F.W); y = -20; } else if (e === 1) { x = F.W + 20; y = rand(0, F.H); } else if (e === 2) { x = rand(0, F.W); y = F.H + 20; } else { x = -20; y = rand(0, F.H); } const dx = px - x, dy = py - y, l = Math.hypot(dx, dy) || 1; projs.push({ x, y, vx: dx / l * speed * (1 + rand(-.25, .25) * .3), vy: dy / l * speed, s: Math.random() }); if (Math.random() < .4) S.shoot(); }
  return { resize: lay, input: inp, over() { for (const p of projs.splice(0)) A.burst(F.at(p.x, p.y, .5), { k: 'smoke', n: 3, v: 1.5, s: .3, s1: .7, life: .4, c: 0x5a4a40, a: .5, add: 1 }); }, s: () => ({ F, projs, me: { x: px, y: py }, size }),
    tick(dt, live) {
      if (!G.over) { const p = F.at(px, py); A.go(hero, p.x, p.z, dt); if (Math.hypot(hero.vx, hero.vz) > 1.5) hero.face = Math.atan2(hero.vx, hero.vz); else hero.lookAt(foe.x, foe.z); foe.lookAt(hero.x, hero.z); } if (!live) return;
      left -= dt; safe = Math.max(0, safe - dt); H.time(left / TIME); roar -= dt; if (roar <= 0) { roar = rand(1.4, 2.2); foe.play(Math.random() < .5 ? 'roar' : 'spit'); } acc += dt; if (acc >= every) { acc = 0; spawn(); if (d >= 6) spawn(); if (d >= 11) spawn(); }
      const hr = size * .46; for (let i = projs.length - 1; i >= 0; i--) {
        const p = projs[i]; p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < -40 || p.x > F.W + 40 || p.y < -40 || p.y > F.H + 40) { projs.splice(i, 1); continue; } const a = F.at(p.x, p.y, .55), v = F.k; A.dot({ k: 'glow', ...a, s: .62, c: 0xff7a1c }); A.dot({ k: 'glow', ...a, s: .30, c: 0xfff0b0 }); A.dot({ k: 'smoke', x: a.x, y: .05, z: a.z, s: .30, c: 0x1a0a04, a: .6, add: 1, r: 0 }); A.pool(a.x, 0, a.z, 1.3, 0xff6a20, .8);
        if (Math.random() < dt * 34) A.emit({ k: 'flame', x: a.x, y: a.y + .12, z: a.z, vx: p.vx * v * .25, vz: p.vy * v * .25, s: .46, s1: .12, life: .26, c: 0xff7a1c, a: .85, add: .6 }); if (Math.random() < dt * 10) A.emit({ k: 'smoke', ...a, vy: .6, s: .2, s1: .5, life: .45, c: 0x4a3a30, a: .4, add: 1 });
        if (safe <= 0 && Math.hypot(p.x - px, p.y - py) < hr + 11) { projs.splice(i, 1); safe = .9; S.dodgeHit(); A.burst(a, { k: 'glow', n: 8, v: 4, s: .7, life: .3, c: 0xff8a3a }); if (G.hurt()) return; }
      }
      if (left <= 0) G.win(G.hp >= 3 ? 3 : 2);
    } };
});
export default duel({ id: 'dodge', build, flat });
