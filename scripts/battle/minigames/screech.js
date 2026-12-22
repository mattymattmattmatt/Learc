/* Sonic Screech in the arena: crystals rain down. TAP just above one and a
   screech flies up there and bursts, breaking everything it catches. */
import { clamp, rand, sfx, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/screech.js';

const HUE = [0xff5a6a, 0x3fb4ff, 0x9a5aff, 0x35d08a], MV = 1020;
const build = rig({ id: 'screech', set: 'sky', foe: 2.6, hero: 1.5, hearts: 3, tally: true }, G => {
  const { A, H, hero, foe, d } = G, dp = Math.min(d, 9), goal = 17 + Math.round(d), fall = 84 + dp * 13, gap = () => clamp(.9 - dp * .05, .4, .9), pair = clamp(.2 + dp * .04, .2, .56), blastF = clamp(.17 - dp * .003, .14, .17), Z = -.2, gems = [], fly = [], booms = [];
  G.view({ y: -3.6, z: -.8, ly: 1.1 }, { x: 3.6, y: -5.4, z: -4.6, ly: 2 }); const F = G.pane(Z, { ground: true, top: .09, wide: 1.8 }), FY = A.wide ? 2.6 : 3.4; let R, GY, next = .3, got = 0; const lay = () => { R = clamp(Math.min(F.W, F.H) * .085, 26, 46); GY = F.H * .85; const p = F.at(F.W / 2, GY); line.set(u => ({ x: (u * 2 - 1) * (F.X + .3), y: p.y - .05 * Math.sin(Math.PI * u), z: Z - .1 })); };
  const line = A.rope({ r: .035, c: RED, glow: .9, n: 20 }), posts = [-1, 1].map(() => A.prop('pillar', { s: 1 })), pb = G.box('pillar'), tally = () => H.tally(`💎 <b>${got}</b>/${goal}`); lay(); tally(); const plant = () => posts.forEach((q, i) => { const h = F.at(0, GY).y + .12; q.scale.set(.3 / pb.w, h / pb.h, .3 / pb.d); q.position.set((i ? 1 : -1) * (F.X + .3), h / 2 - pb.cy * h / pb.h, Z - .1); }); plant();
  G.set(foe, 0, -4.4, FY); G.set(hero, 0, Z + .2); hero.lock = foe.lock = true; hero.lookAt(0, -5); H.tip('Tap just above the crystals to blast them!'); const from = () => ({ x: F.W / 2, y: F.H - R * 1.85 });
  function spawn(x0) { const lo = R * .55, hi = R * 1.12, size = rand(lo, hi), x = x0 == null ? rand(F.W * .1, F.W * .9) : x0 < F.W * .5 ? rand(F.W * .55, F.W * .9) : rand(F.W * .1, F.W * .45), c = HUE[Math.random() * 4 | 0]; gems.push({ g: A.prop('gem', { s: size * F.k * 1.35, tint: c, glass: 1 }), c, x, y: -size, vx: rand(-16, 16) * dp / 9, vy: fall * (.7 + (size - lo) / (hi - lo) * .9), v: rand(-1.5, 1.5), size }); foe.thump(4); return x; }
  function shout(x, y) { const o = from(), q = Math.hypot(x - o.x, y - o.y) || 1; fly.push({ o, x, y, t: 0, T: q / MV }); hero.play('spit', 2.4); S.screechLaunch(); buzz(6); }
  const kill = g => { gems.splice(gems.indexOf(g), 1); A.drop(g.g); };
  function smash(g) { const p = F.at(g.x, g.y); kill(g); got++; tally(); sfx('shatter.wav', .3); A.burst(p, { k: 'spark', n: 12, v: 7, s: .32, life: .45, c: g.c, g: -8 }); A.burst(p, { k: 'glow', n: 5, v: 3, s: .4, life: .3, c: g.c }); A.debris(p, 4, 5, g.c, .3); if (got % 5 === 0) G.nudge(g.c); if (got >= goal) G.win(clamp(G.hp, 1, 3)); }
  return { resize() { lay(); plant(); }, over() { gems.slice().forEach(kill); line.visible = false; posts.forEach(p => { p.visible = false; }); }, s: () => ({ F, gems, GY, from, MV, got, goal, R }),
    tick(dt, live) {
      if (!G.over) { foe.x = Math.sin(A.time * .9) * Math.min(2, A.bounds(-4) * .6); foe.y = FY + .25 * Math.sin(A.time * 2.1); foe.lookAt(0, 4); } if (!live) return;
      next -= dt; if (next <= 0) { const x = spawn(); if (Math.random() < pair) spawn(x); next = gap() * rand(.82, 1.2); }
      for (const g of gems) { g.y += g.vy * dt; g.x += g.vx * dt; const p = F.at(g.x, g.y); g.g.position.set(p.x, p.y, p.z); g.g.rotation.y += dt * 3; g.g.rotation.z += g.v * dt * .5; if (Math.random() < dt * 14) A.emit({ k: 'glow', x: p.x, y: p.y + .2, z: p.z, s: .2, s1: .04, life: .45, c: g.c }); A.pool(p.x, 0, p.z, 1.3, g.c, .5); if (g.y > GY * .7) A.dot({ k: 'ring', ...p, s: g.size * F.k * 1.7, c: RED, a: .8 }); }
      for (const f of fly.slice()) { f.t += dt; const u = Math.min(1, f.t / f.T); for (let i = 0; i < 3; i++) { const v = Math.max(0, u - i * .12); A.dot({ k: 'ring', ...F.at(f.o.x + (f.x - f.o.x) * v, f.o.y + (f.y - f.o.y) * v), s: .22 - i * .04, c: TEAL, a: 1 - i * .3 }); } if (u >= 1) { fly.splice(fly.indexOf(f), 1); booms.push({ x: f.x, y: f.y, r: R * .3, max: Math.min(F.W, F.H) * blastF }); S.crystalBurst(); A.emit({ k: 'flare', ...F.at(f.x, f.y), s: .8, s1: 1.4, life: .15, c: GOLD }); } }
      for (const b of booms.slice()) { b.r += (b.max - R * .3) / .28 * dt; const p = F.at(b.x, b.y, .1), a = clamp(1 - b.r / b.max, 0, 1); A.dot({ k: 'ring', ...p, s: b.r * F.k * 1.1, c: GOLD, a: .35 + .65 * a }); A.dot({ k: 'ring', ...p, s: b.r * F.k * .7, c: 0xffffff, a: .2 + .6 * a }); A.dot({ k: 'glow', ...p, s: b.r * F.k * 1.2, c: GOLD, a: .5 * a }); for (const g of gems.slice()) if (Math.hypot(g.x - b.x, g.y - b.y) <= b.r + g.size * .35) { smash(g); if (G.over) return; } if (b.r >= b.max) booms.splice(booms.indexOf(b), 1); }
      for (const g of gems.slice()) if (g.y + g.size * .4 >= GY) { const p = F.at(g.x, g.y); kill(g); S.bad(); A.burst(p, { k: 'spark', n: 14, v: 8, s: .35, life: .5, c: g.c }); A.debris(p, 5, 5, g.c, .35); if (G.hurt()) return; }
    },
    input: { multi: true, down(e) { const p = F.px(e); shout(p.x, p.y); } } };
});
export default duel({ id: 'screech', build, flat });
