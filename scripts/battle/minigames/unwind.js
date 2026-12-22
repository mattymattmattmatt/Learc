/* Break Free in the arena: a sweep turns inside Chocker's coil. TAP as it
   lines up with a glowing link to snap it. Every second he squeezes, and a
   mistimed tap lets him squeeze harder. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/unwind.js';

const PI2 = Math.PI * 2, gapOf = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const build = rig({ id: 'unwind', set: 'sea', foe: 4.4, hero: 1.7, tally: true, won: 'You break free!', low: '<div class="a3-line">Squeeze</div><div class="bf-sqbar"><div class="bf-sqfill"></div></div>' }, G => {
  const { A, H, hero, foe, d } = G, N = Math.min(9, 5 + Math.floor(d / 3)), spin = Math.min(4.4, 2 + d * .2), tol = clamp(.36 - d * .022, .12, .36), rate = .062 + Math.min(d, 12) * .0085, SLIP = .09, fill = H.$('.bf-sqfill');
  G.view({ y: -4.0, z: -2.0, ly: .9 }, { x: 3.4, y: -5.6, z: -5, ly: 1.4 }); const Z = -.4, P = G.pane(Z), R = Math.min(1.75, P.X * .74), C = { x: 0, y: Math.max(R + .35, 2.05) }, coils = [0, 1].map(i => { const c = A.prop('coil', { s: 1 }); c.rotation.order = 'YXZ'; c.rotation.x = Math.PI / 2 - .12; c.position.set(0, C.y, Z - .25 * i); return c; }), hand = A.rope({ r: .05, c: GOLD, glow: 1.2, n: 4 }), links = []; let ang = 0, sq = 0, n = 0, bad = 0, pop = 0;
  { const b = Math.random() * PI2; for (let i = 0; i < N; i++) links.push({ a: (b + i * PI2 / N + rand(-.22, .22)) % PI2, g: A.prop('gem', { s: .42, tint: 0xffb01a, glass: 1 }) }); } const k = () => 1 - sq * .16, at = a => ({ x: C.x + Math.cos(a) * R * k(), y: C.y - Math.sin(a) * R * k(), z: Z + .42 });
  G.set(hero, 0, Z, C.y - .75); hero.lock = foe.lock = true; hero.lookAt(0, 9); hero.turn = hero.face; G.set(foe, 0, -4.4); const tally = () => H.tally(`Snap <b>${n}</b>/${N}`); tally(); H.tip('Tap when the sweep hits a glowing link!');
  function tap() {
    let b = null, m = 9; for (const l of links) { if (l.off) continue; const q = gapOf(ang, l.a); if (q < m) { m = q; b = l; } } hero.thump(5);
    if (b && m <= tol) { b.off = true; n++; tally(); S.linkSnap(); buzz(20); pop = 1; const p = at(b.a); A.drop(b.g); A.hit(p, GOLD, .75); A.debris(p, 5, 5, 0x3a78e0, .3); if (n >= N) { S.crystalBurst(); for (let i = 0; i < 14; i++) A.debris(at(i * .45), 2, 6, 0x2f63d0, .45); return G.win(sq < .45 ? 3 : 2); } }
    else { sq = clamp(sq + SLIP, 0, 1); S.bad(); buzz(50); bad = 1; A.shake(.4); A.text(hero.at, 'Slipped!', 'bad'); foe.thump(4); }
  }
  return { over(won) { links.forEach(l => { if (!l.off) A.drop(l.g); }); hand.visible = false; if (won) coils.forEach(c => { c.visible = false; }); else A.tween(.4, p => coils.forEach(c => { c.position.y = C.y * (1 - p) + .3 * p; c.rotation.x = (Math.PI / 2 - .12) * (1 - p); })); }, s: () => ({ ang, spin, tol, links, sq }),
    tick(dt, live) {
      if (live) { ang = (ang + spin * dt) % PI2; sq = clamp(sq + rate * dt, 0, 1); fill.style.width = sq * 100 + '%'; if (sq >= 1) { S.bossSlam(); return G.lose(); } } if (G.over) return; bad = Math.max(0, bad - dt * 4); pop = Math.max(0, pop - dt * 5);
      const s = k() * (1 + .012 * Math.sin(A.time * 5)) * (1 + .06 * pop), w = R / 1.06; coils.forEach((c, i) => { c.scale.set(w * s * (1 + .10 * i), 1.15, w * s * (1 + .10 * i)); c.rotation.z = (i ? -1 : 1) * A.time * .14; c.u.rim.value.set(...(sq > .7 ? [1, .15, .05] : [.3, .6, 1]), .3 + (sq > .7 ? .5 + .4 * Math.sin(A.time * 12) : 0)); });
      hero.y = C.y - .75; hero.sway = .04 + sq * .08; hero.g.scale.set(1 - .14 * sq, 1 + .06 * sq, 1 - .14 * sq); const near = links.some(l => !l.off && gapOf(ang, l.a) < tol), p = at(ang), c = bad ? RED : near ? TEAL : GOLD; hand.tint(c); hand.set(u => ({ x: C.x + (p.x - C.x) * (.28 + .72 * u), y: C.y + (p.y - C.y) * (.28 + .72 * u), z: Z + .75 - .2 * u })); A.dot({ k: 'flare', ...p, z: p.z + .2, s: near ? 1.05 : .7, c, r: 0 }); A.dot({ k: 'glow', ...p, z: p.z + .15, s: near ? .8 : .5, c }); A.emit({ k: 'glow', ...p, s: .26, s1: .05, life: .25, c });
      for (const l of links) { if (l.off) continue; const q = at(l.a); l.g.position.set(q.x, q.y, q.z); l.g.rotation.y += dt * 3; l.g.scale.setScalar(.42 + .04 * Math.sin(A.time * 8)); A.dot({ k: 'ring', ...q, z: q.z + .15, s: .46, c: GOLD, a: .9 }); }
    },
    input: { multi: true, down: tap, keys(k, on) { if (on && (k === ' ' || k === 'Enter')) tap(); } } };
});
export default duel({ id: 'unwind', build, flat });
