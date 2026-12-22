/* Hot Floor in the arena: sixteen stones over the boiling sea bed. TAP a
   cool one to hop; never be standing on one when it bursts into flame. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig } from './live.js';
import flat from './flat/hotfloor.js';

const build = rig({ id: 'hotfloor', set: 'sea', foe: 3.4, hero: 1.5, hearts: 3, time: true }, G => {
  const { A, H, hero, foe, d } = G, TIME = 16, N = 4, T = [], Y = .24, Z1 = Math.min(1.1, G.HZ - .4), sx = Math.min(1.5, (A.bounds(Z1) + .75) * 2 / N), sz = Math.min(1.45, sx * 1.02), every = clamp(1.05 - d * .055, .4, 1.05), tele = clamp(.95 - d * .05, .4, .95); let cr = N - 1, cc = 0, left = TIME, acc = 0, safe = 0, air = false;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const g = A.prop('tile', { s: 1, tint: 0xd8f2ec }); g.scale.set(sx / 1.9 * .97, .72, sz / 1.9 * .97); g.position.set((c - 1.5) * sx, Y - .06, Z1 - (N - 1 - r) * sz); g.mat.emissive.set(0xff5a14); g.mat.emissiveIntensity = 0; T.push({ g, r, c, x: g.position.x, z: g.position.z, state: 'cool', t: 0, heat: 0 }); }
  const at = (r, c) => T[r * N + c]; { const t = at(cr, cc); G.set(hero, t.x, t.z, Y); } hero.lock = foe.lock = true; G.set(foe, 0, -5.4); hero.lookAt(0, -5); G.view({ y: -.4, z: -1.0, ly: -.2 }, { x: -4, y: -5.4, z: -5, ly: .8 }); H.tip('Tap a cool tile to hop!');
  function hop(r, c) { if (air || Math.abs(r - cr) + Math.abs(c - cc) > 2 || (r === cr && c === cc)) return; const t = at(r, c); if (t.state === 'lava') return; cr = r; cc = c; S.tileHop(); buzz(8); hero.face = Math.atan2(t.x - hero.x, t.z - hero.z); air = true; G.leap(hero, t.x, t.z, .13, .7, Y).then(() => { air = false; hero.lock = true; A.dust(hero, 3, 1.5, .3); }); }
  function wave() { const k = Math.min(9, 3 + Math.floor(d / 2)), pool = T.filter(t => t.state === 'cool'); for (let i = 0; i < k && pool.length; i++) { const t = pool.splice(Math.random() * pool.length | 0, 1)[0]; t.state = 'warn'; t.t = tele; } foe.play('slam', 1.4); S.bossWarn(); }
  function burst(t) { t.state = 'lava'; t.t = .9; const p = { x: t.x, y: .3, z: t.z }; S.tileBurst(); A.burst(p, { k: 'smoke', n: 5, v: 2.4, s: .5, s1: 1.3, life: .8, c: 0xf4fffd, a: .7, add: .9, up: 5 }); for (let i = 0; i < 3; i++) A.flame(t.x + rand(-.4, .4), .2, t.z + rand(-.3, .3), 1.35, 0xff7a24); t.g.position.y = Y + .1; A.shake(.22); }
  return { over() { T.forEach(t => { t.state = 'cool'; t.g.mat.emissiveIntensity = 0; }); if (G.state === 'won') A.tween(.4, p => T.forEach(t => { t.g.position.y = Y - .06 - .6 * p; if (p === 1) t.g.visible = false; })); }, s: () => ({ T, cr, cc }),
    tick(dt, live) {
      if (G.over) return; hero.lookAt(foe.x, foe.z); if (live) { left -= dt; safe = Math.max(0, safe - dt); H.time(left / TIME); acc += dt; if (acc >= every) { acc = 0; wave(); } } let hot = 0;
      for (const t of T) {
        if (t.state === 'warn') { t.t -= dt; const p = 1 - t.t / tele; t.heat = .25 + .75 * p; if (Math.random() < dt * 9 * p) A.emit({ k: 'ring', x: t.x + rand(-.5, .5), y: .3, z: t.z + rand(-.5, .5), vy: rand(1, 2), s: rand(.04, .10), life: .8, c: 0xffe0c0, a: .9 }); if (t.t <= 0) { burst(t); if (live && safe <= 0 && t.r === cr && t.c === cc) { safe = .6; if (G.hurt('−1', .6)) return; } } }
        else if (t.state === 'lava') { t.t -= dt; t.heat = Math.max(.5, Math.min(1, t.t * 3)) * 1.5; if (Math.random() < dt * 15) A.flame(t.x + rand(-.5, .5), .2, t.z + rand(-.4, .4), .95, 0xff7a24); if (t.t <= 0) t.state = 'cool'; } else t.heat *= Math.exp(-dt * 8);
        t.g.mat.emissiveIntensity = t.heat ** 1.4 * (1 + (t.state === 'warn' ? .3 * Math.sin(A.time * 26) : 0)); t.g.position.y += (Y - .06 - t.g.position.y) * Math.min(1, dt * 9); if (t.heat > .8 && hot++ < 4) A.pool(t.x, 0, t.z, 1.5, 0xff6a20, .8);
      }
      if (live && left <= 0) G.win(G.hp >= 3 ? 3 : 2);
    },
    input: { down(e) { const r = A.root.getBoundingClientRect(); let b = null, m = 1e9; for (const t of T) { const q = A.toScreen({ x: t.x, y: .2, z: t.z }), l = Math.hypot(q.x + r.left - e.clientX, (q.y + r.top - e.clientY) * 1.25); if (l < m) { m = l; b = t; } } if (b && m < Math.min(A.W, A.H) * .17) hop(b.r, b.c); }, keys(k, on) { if (!on) return; const q = { ArrowLeft: [0, -1], a: [0, -1], ArrowRight: [0, 1], d: [0, 1], ArrowUp: [-1, 0], w: [-1, 0], ArrowDown: [1, 0], s: [1, 0] }[k]; if (q) hop(clamp(cr + q[0], 0, 3), clamp(cc + q[1], 0, 3)); } } };
});
export default duel({ id: 'hotfloor', build, flat });
