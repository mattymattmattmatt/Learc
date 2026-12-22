/* Rhythm Rush → "Tide Drums". Yelp's roar rolls in as coloured spirits.
   Four temple gongs, four lanes. TAP a gong the moment a spirit lands on
   it and it rings back at him; you play the tune as you fight. */
import { buzz, S } from '../util.js';
import { duel, rig, GOLD } from './live.js';
import flat from './flat/rhythm.js';

const HUE = [0x7ee06a, 0xff5a44, 0xffc93f, 0x4fc3ff], NOTE = [523.25, 587.33, 659.25, 783.99];
const SONGS = [[[2,1],[1,1],[0,1],[1,1],[2,1],[2,1],[2,2],[1,1],[1,1],[1,2],[2,1],[3,1],[3,2],[2,1],[1,1],[0,1],[1,1],[2,1],[2,1],[2,1],[2,1],[1,1],[1,1],[2,1],[1,1],[0,2]],
  [[0,1],[2,1],[3,1],[2,1],[0,1],[2,1],[3,2],[3,1],[2,1],[1,1],[2,1],[3,1],[2,1],[1,2],[0,1],[1,1],[2,1],[3,1],[2,2]], [[3,1],[2,1],[1,1],[0,1],[1,1],[2,1],[3,1],[2,1],[3,1],[3,1],[2,2],[1,1],[0,1],[1,1],[2,1],[1,1],[0,2]]];
const build = rig({ id: 'rhythm', set: 'sea', foe: 3.9, hero: 1.35, bar: 8 }, G => {
  const { A, H, hero, foe } = G, GZ = G.HZ - .35, gap = Math.min(1.55, A.bounds(GZ) * 2 / 3.45), gx = i => (i - 1.5) * gap, fx = i => (i - 1.5) * Math.min(gap, 1.0) * .8, FZ = -4.6, fall = G.mix(2.0, 1.25), beat = G.mix(.60, .37), need = 24 + Math.round(12 * G.k), gongs = [0, 1, 2, 3].map(i => { const g = A.prop('gong', { s: .92 * Math.min(1, gap / 1.35) }); g.position.set(gx(i), 0, GZ); return { g, hit: 0 }; });
  const lanes = gongs.map((_, i) => { const dx = gx(i) - fx(i), dz = GZ - FZ, m = A.mark('lane', { x: (gx(i) + fx(i)) / 2, z: (GZ + FZ) / 2 - .3, w: gap * .62, len: Math.hypot(dx, dz) - .6, rot: Math.atan2(dx, dz), c: HUE[i], hold: true, a: .55 }); m.p = 0; return m; }); let notes = [], time = 0, end = 1.6, got = 0, combo = 0, song = Math.random() * 3 | 0, on = 1;
  G.set(foe, 0, -5.8); foe.lock = true; G.set(hero, gx(1), GZ, .72); hero.lock = true; hero.lookAt(0, -6); A.jump({ x: -3.6, y: -5.2, z: -5, ly: .8 }); A.cam({ y: -.6, z: -.6 }, 1.5);
  const more = () => { let t = end; for (const [l, b] of SONGS[song]) { notes.push({ l, t, g: null }); t += b * beat; } end = t + beat * 2; song = (song + 1) % 3; };
  function strike(i) {
    gongs[i].hit = 1; if (on !== i) { on = i; G.leap(hero, gx(i), GZ, .11, .45, .72).then(() => { hero.lock = true; }); } else hero.thump(-6); let b = null, m = 9; for (const n of notes) if (n.l === i && n.g) { const d = Math.abs(n.t - time); if (d < m) { m = d; b = n; } } const W = G.mix(.20, .145);
    if (!b || m > W) { S.paddleBounce(); if (b && m < W * 2.2) { combo = 0; A.text({ x: gx(i), y: 1.6, z: GZ }, b.t > time ? 'Early' : 'Late', 'bad'); } return; } const fine = m < W * .42; notes.splice(notes.indexOf(b), 1); S.note(NOTE[i]); buzz(fine ? 18 : 10); combo++; if (combo % 6 === 0) G.steady(); A.emit({ k: 'ring', x: gx(i), y: .8, z: GZ, s: .4, s1: fine ? 1.9 : 1.2, life: .32, c: HUE[i] }); A.burst({ x: gx(i), y: .9, z: GZ }, { k: 'spark', n: fine ? 12 : 6, v: 6, s: .28, life: .35, c: HUE[i] }); if (fine) A.text({ x: gx(i), y: 1.7, z: GZ }, combo > 7 ? combo + ' in a row!' : 'Perfect!', 'good');
    const g = b.g, a = g.position.clone(); A.tween(.3, p => { const q = foe.at; g.position.set(a.x + (q.x - a.x) * p, a.y + (q.y - a.y) * p + Math.sin(Math.PI * p) * .9, a.z + (q.z + .8 - a.z) * p); g.rotation.y += .5; if (p === 1) { A.drop(g); if (G.over) return; got += fine ? 1.15 : 1; const want = G.N - Math.floor(got / need * G.N); if (want < G.left) G.score(1, { c: HUE[i], big: 1 }); else { foe.thump(-2); A.emit({ k: 'flare', ...q, z: q.z + .8, s: .6, s1: 1.1, life: .15, c: HUE[i] }); } } });
  }
  return { run() { G.state = 'play'; H.tip('Tap a gong as the spirit lands'); A.after(6, () => H.tip('')); more(); }, over() { notes.forEach(n => n.g && A.drop(n.g)); notes = []; lanes.forEach(l => l.kill()); A.tween(.5, p => gongs.forEach(q => { q.g.position.y = -1.2 * p; })); }, api: { strike }, s: () => ({ notes, time, got, combo, gx, GZ }),
    tick(dt, raw, live) {
      gongs.forEach((q, i) => { q.hit = Math.max(0, q.hit - dt * 4); if (!G.over) { q.g.position.y = -.10 * q.hit; } q.g.rotation.z = .03 * q.hit * Math.sin(A.time * 60); if (i < 4 && q.hit > 0) A.pool(gx(i), 0, GZ, 1.5, HUE[i], q.hit * 1.4); }); if (!live) return; time += dt; if (end - time < fall + 1.5) more(); const b = time / beat % 1; if (b < .12) foe.thump(.9);
      for (const n of notes.slice()) { const p = 1 - (n.t - time) / fall; if (p < 0) continue; if (!n.g) { n.g = A.prop('gem', { s: .52, tint: HUE[n.l], glass: 1 }); foe.play('spit', 1.8); } const x = fx(n.l) + (gx(n.l) - fx(n.l)) * p, z = FZ + (GZ - FZ) * p; n.g.position.set(x, .92 + Math.abs(Math.sin(p * Math.PI * 3)) * .28 * (1 - p), z); n.g.rotation.y += dt * 4; const near = Math.max(0, 1 - (n.t - time) / .5); if (near > 0) A.dot({ k: 'ring', x: gx(n.l), y: .80, z: GZ, s: .62 + (n.t - time) * 1.7, c: HUE[n.l], a: near });
        if (time > n.t + G.mix(.20, .15)) { notes.splice(notes.indexOf(n), 1); const g = n.g; combo = 0; A.tween(.2, q => { g.position.z += .12; g.position.y -= .05; if (q === 1) A.drop(g); }); G.slip(4, 'Missed'); } } hero.lookAt(0, -6);
    },
    input: { multi: true, down(e) { const r = A.root.getBoundingClientRect(); let b = 0, m = 1e9; for (let i = 0; i < 4; i++) { const d = Math.abs(A.toScreen({ x: gx(i), y: .6, z: GZ }).x + r.left - e.clientX); if (d < m) { m = d; b = i; } } strike(b); }, keys(k, d) { if (!d) return; const i = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, s: 1, d: 2, f: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }[k]; if (i != null) strike(i); } } };
});
export default duel({ id: 'rhythm', name: 'Tide Drums', icon: '🎸', more: true, howto: 'TAP each gong the moment its spirit lands. Play the tune and drive the roar back at him!', star3: 'Never lose a heart', build, flat });
