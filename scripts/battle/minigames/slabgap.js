/* Slab Gap → "Slab Squeeze". Clubbo clubs whole walls across the court.
   DRAG to be where the gap is when each one arrives. After a set he has
   swung himself dizzy: TAP, TAP, TAP before he gets his breath back. */
import { clamp, rand, S } from '../util.js';
import { duel, rig, GOLD, TEAL } from './live.js';
import flat from './flat/slabgap.js';

const build = rig({ id: 'slabgap', set: 'sky', foe: 3.6, hero: 1.5, bar: (d, k) => 8 + Math.round(5 * k) }, G => {
  const { A, H, hero, foe } = G, HZ = G.HZ - .2, X = A.bounds(HZ) + .55, C = A.wide ? 7 : 4, sp = X * 2 / C, rows = [], FZ = -5.0; let sx = 0, hx = 0, set = 0, last = C / 2 | 0, open = 0, hits = 0; G.set(foe, 0, FZ); foe.lock = true; hero.speed = 15; hero.lookAt(0, -6); A.jump({ x: 3.8, y: -5.4, z: -5, ly: 1 }); A.cam({ y: .1, z: -.4 }, 1.5);
  const cx = c => -X + sp * (c + .5);
  function row() { let c, j = 0; const far = G.k < .3 ? 2 : C; do c = rand(C) | 0; while ((c === last || Math.abs(c - last) > far) && j++ < 20); last = c; const o = { z: -3.9, c, gx: cx(c), s: [], move: G.d > 4 && Math.random() < .25 + .3 * G.k ? (c > C / 2 ? -1 : 1) : 0, up: 0, v: G.mix(3.5, 5.6) * (1 + .03 * set) }; for (let i = -1; i <= C; i++) if (i !== c) { const g = A.prop('slab', { s: 1 }); g.scale.set(sp / 1.62 * .98, .52, .62); s0(g, cx(i), o.z); o.s.push({ g, dx: cx(i) - o.gx }); } rows.push(o); foe.play('slam', 1.5); S.bossSlam(); A.shake(.3); A.dust({ x: o.gx, z: o.z, y: 0 }, 8, 4, .6); }
  const s0 = (g, x, z) => g.position.set(x, -1.5, z), smash = o => { o.s.forEach(s => { const p = s.g.position; A.debris({ x: p.x, y: .6, z: p.z }, 3, 5, 0xb8aea0, .5); A.drop(s.g); }); rows.splice(rows.indexOf(o), 1); };
  async function fight() {
    H.tip('Drag to line up with the gap'); await G.pass(.5); while (!G.over) {
      set++; G.state = 'walls'; const n = 3 + Math.min(3, set - 1) + Math.round(G.k); for (let i = 0; i < n && !G.over; i++) { row(); await G.pass(G.mix(1.45, .86) * (set === 1 && i < 2 ? 1.25 : 1)); } while (rows.length && !G.over) await G.pass(.08); if (G.over) return;
      G.state = 'open'; H.tip(''); H.call('He is dizzy!', 'gold'); S.drawSignal(); foe.sway = .24; foe.rimK = 0; foe.rim(GOLD, 1.6); open = G.mix(2.4, 1.7); hits = 0; if (set < 3) H.tip('Tap, tap, tap!'); const x = hero.x; await G.leap(hero, 0, FZ + 2.4, .22, .9); if (G.over) return; while (open > 0 && hits < 4 && !G.over) await G.pass(.05); if (G.over) return; G.state = 'busy'; H.tip(''); foe.sway = 0; foe.rim(0x9a3cff, .8); foe.rimK = .8; foe.play('roar'); await G.leap(hero, clamp(x, -X + .6, X - .6), HZ, .32, 1.1); hero.tz = HZ; await G.pass(.25);
    }
  }
  const tap = () => { if (G.state !== 'open' || open <= 0 || hits >= 4 || A.time - (G.lt || 0) < .16) return; G.lt = A.time; hits++; hero.play('lunge', 2.6); S.swipe(); G.score(1, { big: .8 + hits * .2, text: hits === 4 ? 'Four!' : '' }); }, put = x => { hero.tx = clamp(x, -X + .5, X - .5); };
  return { run: fight, over() { rows.slice().forEach(smash); }, api: { put, tap }, s: () => ({ rows, X, HZ, sp, open }),
    tick(dt, raw, live) {
      if (!live) return; if (G.state === 'open') { open -= dt; hero.lookAt(foe.x, foe.z); } else { hero.lookAt(hero.x * .5, -6); const a = G.axis().x; if (a) put(hero.x + a * 1.6); } foe.lookAt(hero.x, HZ);
      for (const o of rows.slice()) { o.up = Math.min(1, o.up + dt * 5); const z0 = o.z; if (o.up === 1) o.z += o.v * dt; const sway = o.move * sp * clamp((o.z + 3.4) / (HZ + 2.2), 0, 1), gx = o.gx + sway; o.x = o.gx + o.move * sp; for (const s of o.s) s.g.position.set(gx + s.dx, -1.5 * (1 - o.up), o.z); if (o === rows[0]) { A.pool(gx, 0, o.z, 1.5, TEAL, 1.4); A.dot({ k: 'ring', x: gx, y: .08, z: o.z, s: .5, c: TEAL, a: .8 }); } if (Math.random() < dt * 26) A.emit({ k: 'smoke', x: rand(-X, X), y: .1, z: o.z - .3, vy: .4, s: .25, s1: .8, life: .6, c: 0xe6dac6, a: .4, add: .4 });
        if (z0 < HZ - .45 && o.z >= HZ - .45) { const d = Math.abs(hero.x - gx); if (d > sp * .5 + .02) { smash(o); S.brickBreak(); hero.ghost = 0; G.hurt('Squashed!'); if (G.over) return; } else { S.slabThread(); G.steady(); if (d > sp * .34) A.text(hero.at, 'Phew!', 'good'); } } if (o.z > HZ + 3.2) { o.s.forEach(s => A.drop(s.g)); rows.splice(rows.indexOf(o), 1); } }
    },
    input: { down(e) { sx = e.clientX; hx = hero.x; tap(); }, move(e) { if (G.state === 'open') return; const p = A.toGround(sx, A.H * .8), q = A.toGround(e.clientX, A.H * .8); if (Math.abs(e.clientX - sx) > 4) put(hx + (q.x - p.x) * 1.25); }, keys(k, on) { if (on && (k === ' ' || k === 'Enter')) tap(); } } };
});
export default duel({ id: 'slabgap', name: 'Slab Squeeze', icon: '🪨', more: true, howto: 'DRAG to the gap before each wall reaches you. When he goes dizzy, TAP as fast as you can!', star3: 'Never get squashed', build, flat });
