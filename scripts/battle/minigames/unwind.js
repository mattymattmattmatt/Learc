/* Break Free → "Coil Breaker". Chocker has you in his coils.
   A spark races round the bright one. TAP as it crosses a jewel to crack
   it; crack them all and that coil bursts. Every slip, and every second,
   he squeezes. Break them faster than he can wind them. */
import { clamp, rand, buzz, sfx, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/unwind.js';

const build = rig({ id: 'unwind', set: 'sea', foe: 4.6, hero: 2.1, bar: (d, k) => 4 + Math.round(2.4 * k), won: 'You break free!' }, G => {
  const { A, H, hero, foe } = G, CZ = -.6, R = Math.min(1.42, A.bounds(CZ) * .62), YS = [.24, .74, 1.24], g = H.gauge('Squeeze'); let coils = [], cur = null, a = 0, dir = 1, q = 0, n = 0, busy = false; const tol = G.mix(.40, .25), spin = G.mix(2.3, 3.9);
  G.set(hero, 0, CZ, .1); hero.lock = true; hero.face = hero.turn = 0; G.set(foe, 0, -3.5); foe.lock = true; A.jump({ x: 3.4, y: -4.6, z: -4, ly: 1 }); A.cam({ y: -1.7, z: -3.4, ly: .8, lz: 1.6 }, 1.5);
  const coil = i => { const c = A.prop('coil', { s: R }), o = { c, i, y: YS[i], links: [], tilt: rand(-.12, .12), tz: rand(-.10, .10), in: 0 }; c.scale.set(R, R * .85, R * .82); coils.push(o); return o; };
  const at = (o, an) => ({ x: Math.sin(an) * R * 1.1 * k1(), y: o.y + .30 + Math.sin(an) * -o.tz * R + Math.cos(an) * o.tilt * -R * .8, z: CZ + Math.cos(an) * R * .92 * k1() }), k1 = () => 1 - .13 * q;
  function wind() { YS.forEach((_, i) => { if (!coils.some(c => c.i === i)) { coil(i); } }); S.unwind ? S.unwind() : S.whoosh(); next(); }
  function next() { cur = coils.at(-1); if (!cur) return; n++; const L = clamp(2 + Math.round(rand(-.2, .8) + 2 * G.k), 2, 4); const base = rand(-.5, .5); for (let i = 0; i < L; i++) { const an = base + (i - (L - 1) / 2) * (4.4 / L), m = A.prop('gem', { s: .36, tint: 0xffb01a, glass: 1 }); cur.links.push({ an, m }); } a = Math.PI; dir = Math.random() < .5 ? 1 : -1; cur.c.u.rim.value.set(.3, .9, .8, .45); }
  async function tap() {
    if (busy || !cur) return; let b = null, m = 9; for (const l of cur.links) { const d = Math.abs(Math.atan2(Math.sin(l.an - a), Math.cos(l.an - a))); if (d < m) { m = d; b = l; } } hero.thump(5); if (m > tol) { q += G.mix(.07, .11); S.bad(); buzz(40); A.shake(.35); A.text(hero.at, 'Slipped', 'bad'); foe.thump(4); return; }
    const p = at(cur, b.an); cur.links.splice(cur.links.indexOf(b), 1); A.drop(b.m); S.linkSnap ? S.linkSnap() : S.brickBreak(); buzz(15); A.hit(p, GOLD, .75); A.debris(p, 3, 4, 0x3a78e0, .25); if (m < tol * .4) { q = Math.max(0, q - .05); A.text(p, 'Clean!', 'good'); } dir = -dir; if (cur.links.length) return;
    busy = true; const o = cur; cur = null; coils.splice(coils.indexOf(o), 1); S.crystalBurst(); for (let i = 0; i < 12; i++) { const an = i * .5236, z = at(o, an); A.debris(z, 1, 5, 0x2f63d0, .45); A.emit({ k: 'smoke', ...z, vx: Math.sin(an) * 3, vz: Math.cos(an) * 3, s: .3, s1: .8, life: .5, c: 0x7fb0ff, a: .6, add: .8 }); } A.drop(o.c); q = Math.max(0, q - .30); hero.play('hop', 1.3); A.emit({ k: 'ring', x: 0, y: o.y, z: CZ, s: 1, s1: 4, life: .4, c: TEAL }); if (G.score(1, { text: 'Coil broken!', big: 1.3 })) return; await G.pass(.45); if (coils.length) next(); else { hero.lock = true; foe.play('roar'); sfx(G.ctx.foe.sfx, .35); H.call('Again!', 'bad'); await G.pass(.5); wind(); } busy = false;
  }
  return { run() { G.state = 'fight'; g.show(true); H.tip('Tap as the spark crosses a jewel'); A.after(7, () => H.tip('')); wind(); }, over(won) { g.show(false); coils.forEach(o => { o.links.forEach(l => A.drop(l.m)); if (won) A.drop(o.c); }); if (won) coils = []; else coils.forEach(o => { o.links = []; }); cur = null; A.cam({}, 2); }, api: { tap }, s: () => ({ a, dir, spin, tol, links: cur ? cur.links : [], q, busy }),
    tick(dt, raw, live) {
      const s = k1(); for (const o of coils) { o.in = Math.min(1, o.in + dt * 3.2); const e = 1 - (1 - o.in) ** 3, y = o.y + (1 - e) * 4; o.c.position.set(0, y, CZ); o.c.rotation.set(o.tilt, A.time * .12 * (o.i % 2 ? 1 : -1), o.tz, 'XZY'); const w = s * (1 + .012 * Math.sin(A.time * 5 + o.i)); o.c.scale.set(R * w, R * .85, R * .82 * w); if (o !== cur) o.c.u.rim.value.w = .15; o.links.forEach(l => { const p = at(o, l.an); l.m.position.set(p.x, p.y, p.z); l.m.scale.setScalar(.36 + .04 * Math.sin(A.time * 8)); l.m.rotation.y += dt * 3; A.dot({ k: 'ring', ...p, z: p.z + .1, s: .50, c: GOLD, a: .9 }); }); }
      if (live) { q += dt * G.mix(.050, .092); g.set(q, q > .65); hero.g.scale.set(1 - .12 * q, 1 + .08 * q, 1 - .12 * q); if (q >= 1) { q = .4; foe.play('slam'); S.bossSlam(); hero.ghost = 0; G.hurt('Squeezed!'); } if (cur) { const near = cur.links.some(l => Math.abs(Math.atan2(Math.sin(l.an - a), Math.cos(l.an - a))) < tol); a += dir * spin * dt; const p = at(cur, a), c = near ? TEAL : 0xfff2d0; A.dot({ k: 'flare', ...p, s: near ? 1.1 : .75, c, r: 0 }); A.dot({ k: 'glow', ...p, s: near ? .8 : .5, c }); A.emit({ k: 'glow', ...p, s: .26, s1: .05, life: .28, c }); A.pool(p.x, p.y, p.z, 1.4, c, .8); } } else if (G.over) hero.g.scale.setScalar(1);
      foe.sway = .05; if (!G.over) hero.face = Math.sin(A.time * 1.3) * .25;
    },
    input: { down: tap, keys(k, on) { if (on && (k === ' ' || k === 'Enter')) tap(); } } };
});
export default duel({ id: 'unwind', name: 'Coil Breaker', icon: '🌀', more: true, howto: 'TAP as the spark crosses each jewel. Crack them all to burst the coil before he crushes you!', star3: 'Never let him squeeze you out', build, flat });
