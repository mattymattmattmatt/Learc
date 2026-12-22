/* Memory Echo in the arena: the storm lights the standing stones one after
   another; tap them back in the same order. One wrong stone and it's over. */
import { rand, buzz, S } from '../util.js';
import { duel, rig, GOLD } from './live.js';
import flat from './flat/memory.js';

const HUE = [0xff5a34, 0x3fa8ff, 0x5fe07a, 0xffd23f];
const build = rig({ id: 'memory', set: 'sea', foe: 3.4, hero: 1.6, low: '<div class="mem-status"></div>' }, G => {
  const { A, H, hero, foe, d } = G, len = Math.min(10, 2 + Math.floor(d * .8)), show = Math.max(240, 620 - d * 34) / 1000, seq = Array.from({ length: len }, () => Math.random() * 4 | 0), w = Math.min(2.1, A.bounds(.2) * .80), st = [[-w * .86, -2.9], [w * .86, -2.9], [-w, -.25], [w, -.25]].map(([x, z], i) => { const r = A.prop('rune', { s: .95 }), g = A.prop('gem', { s: .36, tint: HUE[i], glass: 1 }); r.position.set(x, 0, z); r.rotation.y = -x * .09; g.position.set(x, .97, z + .34); return { r, g, x, z, lit: 0 }; }); let pos = 0, open = false;
  G.set(foe, 0, -5.4, .8); foe.lock = true; G.set(hero, 0, Math.min(G.HZ, 1.3)); hero.lookAt(0, -5); G.view({ y: -1.0, z: -.9, ly: .2 }, { x: 3.8, y: -5.2, z: -5, ly: 1 }); const say = t => { H.$('.mem-status').textContent = t; }; say(`Watch carefully: ${len} runes`);
  const bolt = (a, b, c, s = 1) => { const n = 7; let q = { ...a }; for (let i = 1; i <= n; i++) { const p = i / n, r = i < n ? .35 : 0, v = { x: a.x + (b.x - a.x) * p + rand(-r, r), y: a.y + (b.y - a.y) * p + rand(-r, r), z: a.z + (b.z - a.z) * p }, L = Math.hypot(v.x - q.x, v.y - q.y, v.z - q.z); A.emit({ k: 'bolt', x: (q.x + v.x) / 2, y: (q.y + v.y) / 2, z: (q.z + v.z) / 2, vx: v.x - q.x, vy: v.y - q.y, vz: v.z - q.z, s: L * .52 * s, life: .22, c }); q = v; } }, spot = i => ({ x: st[i].x, y: 1, z: st[i].z + .4 });
  const light = i => { st[i].lit = 1; S.rune(i); const p = spot(i); A.emit({ k: 'flare', ...p, s: 1.1, s1: 1.8, life: .35, c: HUE[i] }); A.emit({ k: 'ring', ...p, s: .3, s1: 1.4, life: .4, c: HUE[i] }); A.burst(p, { k: 'spark', n: 9, v: 5, s: .25, life: .35, c: HUE[i] }); };
  async function run() { await G.pass(.5); for (const i of seq) { foe.thump(4); bolt(foe.at, spot(i), HUE[i]); light(i); A.shake(.15); await G.pass(show); } say('Your turn! Repeat the pattern.'); H.call('Your turn', 'gold'); open = true; }
  function touch(i) {
    if (!open) return; const t = st[i]; hero.face = Math.atan2(t.x - hero.x, t.z - hero.z); hero.play('spit', 2); bolt({ x: hero.x, y: 1, z: hero.z }, spot(i), HUE[i], .8); light(i); buzz(12);
    if (i !== seq[pos]) { open = false; say('Wrong rune!'); S.bad(); bolt(foe.at, hero.at, 0xffffff, 1.4); G.hurt(null); G.after(.6, () => G.lose()); return; }
    pos++; if (pos < seq.length) return say(`${pos} / ${seq.length}: keep going!`); open = false; say('Perfect echo!'); S.combo(); G.after(.35, () => { st.forEach((q, j) => { q.lit = 1.4; bolt(spot(j), foe.at, HUE[j], 1.3); }); S.blast(); G.jolt(1.5, GOLD); G.after(.3, () => G.win(3)); });
  }
  return { run, over() { A.tween(.5, p => st.forEach(t => { t.r.position.y = -2.2 * p; t.g.scale.setScalar(.36 * (1 - p) + .001); })); }, s: () => ({ seq, pos, st, open }),
    tick(dt) { st.forEach((t, i) => { t.lit = Math.max(0, t.lit - dt * 2.6); t.g.mat.emissiveIntensity = .30 + t.lit * 2.4; if (!G.over) { t.g.scale.setScalar(.36 + t.lit * .16); t.g.position.y = .97 + .05 * Math.sin(A.time * 2 + i * 1.7); } t.g.rotation.y += dt * (1 + t.lit * 9); A.pool(t.x, 0, t.z + .6, 1.7, HUE[i], .25 + t.lit * 1.8); }); if (!G.over) { foe.y = .8 + .16 * Math.sin(A.time * 1.4); foe.x = Math.sin(A.time * .8) * .4; } if (Math.random() < dt * 2) { const a = foe.at; bolt({ x: a.x + rand(-1, 1), y: a.y + rand(0, 1), z: a.z }, { x: a.x + rand(-1.6, 1.6), y: a.y + rand(-1, 1), z: a.z }, 0xbfe8ff, .7); } },
    input: { down(e) { const r = A.root.getBoundingClientRect(); let b = 0, m = 1e9; st.forEach((t, i) => { const q = A.toScreen({ x: t.x, y: .8, z: t.z }), l = Math.hypot(q.x + r.left - e.clientX, (q.y + r.top - e.clientY) * .9); if (l < m) { m = l; b = i; } }); if (m < Math.min(A.W, A.H) * .24) touch(b); }, keys(k, on) { if (on && '1234'.includes(k)) touch(+k - 1); } } };
});
export default duel({ id: 'memory', build, flat });
