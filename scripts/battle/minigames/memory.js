/* Memory Echo → "Storm Stones". Four standing stones, four spirits.
   Zappo's lightning walks from stone to stone. TAP them back in the same
   order and the storm turns on him. Each round the walk gets longer. */
import { rand, buzz, S } from '../util.js';
import { duel, rig, GOLD } from './live.js';
import flat from './flat/memory.js';

const HUE = [0xff5a34, 0x3fa8ff, 0x5fe07a, 0xffd23f], NAME = ['Fire', 'Tide', 'Leaf', 'Spark'];
const build = rig({ id: 'memory', set: 'sea', foe: 3.4, hero: 1.6, bar: d => d <= 5 ? 4 : 5 }, G => {
  const { A, H, hero, foe } = G, w = Math.min(2.1, A.bounds(.2) * .80), P = [[-w, -.1], [w, -.1], [-w * .82, -2.75], [w * .82, -2.75]], st = P.map(([x, z], i) => { const r = A.prop('rune', { s: .92 }), g = A.prop('gem', { s: .34, tint: HUE[i], glass: 1 }); r.position.set(x, 0, z); r.rotation.y = -x * .09; g.position.set(x, .95, z + .34); return { r, g, x, z, lit: 0 }; }); let seq = [], step = 0, tries = 0;
  G.set(foe, 0, -5.3); foe.lock = true; foe.y = .8; G.set(hero, 0, Math.min(G.HZ, 1.5)); hero.lookAt(0, -5); A.jump({ x: 3.8, y: -5.2, z: -5, ly: 1 }); A.cam({ y: -1.0, z: -.9, ly: .2 }, 1.5);
  const bolt = (a, b, c, s = 1) => { const n = 7; let q = { ...a }; for (let i = 1; i <= n; i++) { const p = i / n, r = i < n ? .35 : 0, v = { x: a.x + (b.x - a.x) * p + rand(-r, r), y: a.y + (b.y - a.y) * p + rand(-r, r), z: a.z + (b.z - a.z) * p }; const L = Math.hypot(v.x - q.x, v.y - q.y, v.z - q.z); A.emit({ k: 'bolt', x: (q.x + v.x) / 2, y: (q.y + v.y) / 2, z: (q.z + v.z) / 2, vx: v.x - q.x, vy: v.y - q.y, vz: v.z - q.z, s: L * .52 * s, life: .22, c }); q = v; } };
  const light = (i, k = 1) => { const t = st[i]; t.lit = k; S.rune(i); A.emit({ k: 'flare', x: t.x, y: .95, z: t.z + .5, s: 1.1, s1: 1.8, life: .35, c: HUE[i] }); A.emit({ k: 'ring', x: t.x, y: .95, z: t.z + .4, s: .3, s1: 1.4, life: .4, c: HUE[i] }); A.burst({ x: t.x, y: .95, z: t.z + .4 }, { k: 'spark', n: 9, v: 5, s: .25, life: .35, c: HUE[i] }); };
  async function show() { G.state = 'show'; step = 0; H.tip('Watch the storm'); await G.pass(.5); const T = Math.max(.30, G.mix(.74, .42) - seq.length * .012); for (const i of seq) { foe.thump(4); const a = foe.at; bolt(a, { x: st[i].x, y: 1.0, z: st[i].z + .3 }, HUE[i]); light(i); A.shake(.18); await G.pass(T); } H.call('Your turn', 'gold'); H.tip('Tap the stones in order'); G.state = 'play'; }
  function round() { const n = (G.d <= 3 ? 2 : 3) + Math.floor(G.d * .22) + (G.N - G.left); while (seq.length < n) { let i = rand(4) | 0; if (seq.length > 1 && i === seq.at(-1) && i === seq.at(-2)) i = (i + 1) % 4; seq.push(i); } show(); }
  async function touch(i) {
    if (G.state !== 'play') return; const t = st[i]; hero.face = Math.atan2(t.x - hero.x, t.z - hero.z); hero.play('spit', 2); bolt({ x: hero.x, y: 1, z: hero.z }, { x: t.x, y: 1, z: t.z + .3 }, HUE[i], .8); light(i); buzz(12);
    if (i !== seq[step]) { G.state = 'busy'; tries++; S.bad(); H.call('Broken!', 'bad'); bolt(foe.at, hero.at, 0xffffff, 1.4); const w = seq[step]; G.hurt('It was ' + NAME[w]); await G.pass(.9); if (tries > 1) { seq = seq.slice(0, Math.max(2, seq.length - 1)); } show(); return; }
    if (++step < seq.length) return; G.state = 'busy'; tries = 0; H.tip(''); S.combo(); await G.pass(.25); st.forEach((q, j) => { q.lit = 1.4; bolt({ x: q.x, y: 1.2, z: q.z }, foe.at, HUE[j], 1.3); }); S.blast(); if (G.score(1, { text: seq.length + ' in a row!', big: 1.5, c: GOLD })) return; await G.pass(.9); round();
  }
  return { run: round, over(won) { A.tween(.5, p => st.forEach(t => { t.r.position.y = -2.2 * p; t.g.scale.setScalar(.34 * (1 - p) + .001); })); }, api: { touch }, s: () => ({ seq, step, st }),
    tick(dt) { st.forEach((t, i) => { t.lit = Math.max(0, t.lit - dt * 2.6); t.g.mat.emissiveIntensity = .30 + t.lit * 2.4; if (!G.over) { t.g.scale.setScalar(.34 + t.lit * .16); t.g.position.y = .97 + .05 * Math.sin(A.time * 2 + i * 1.7); } t.g.rotation.y += dt * (1 + t.lit * 9); A.pool(t.x, 0, t.z + .6, 1.7, HUE[i], .25 + t.lit * 1.8); }); if (!G.over) { foe.y = .8 + .16 * Math.sin(A.time * 1.4); foe.x = Math.sin(A.time * .8) * .4; } if (Math.random() < dt * 2) { const a = foe.at; bolt({ x: a.x + rand(-1, 1), y: a.y + rand(0, 1), z: a.z }, { x: a.x + rand(-1.6, 1.6), y: a.y + rand(-1, 1), z: a.z }, 0xbfe8ff, .7); } },
    input: { down(e) { const r = A.root.getBoundingClientRect(); let b = 0, m = 1e9; st.forEach((t, i) => { const q = A.toScreen({ x: t.x, y: .8, z: t.z }), d = Math.hypot(q.x + r.left - e.clientX, (q.y + r.top - e.clientY) * .9); if (d < m) { m = d; b = i; } }); if (m < Math.min(A.W, A.H) * .3) touch(b); }, keys(k, on) { if (on && '1234'.includes(k)) touch(+k - 1); } } };
});
export default duel({ id: 'memory', name: 'Storm Stones', icon: '🧠', more: true, howto: 'Watch the lightning walk from stone to stone, then TAP them in the SAME order to turn it on him.', star3: 'Never miss a step', build, flat });
