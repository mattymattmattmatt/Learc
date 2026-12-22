/* Rhythm Rush in the arena: spirits roll down four lanes to four temple
   gongs. Strike each lane as its spirit lands and you play the tune. */
import { clamp, buzz, S } from '../util.js';
import { duel, rig } from './live.js';
import flat from './flat/rhythm.js';

const HUE = [0x7ee06a, 0xff5a44, 0xffc93f, 0x4fc3ff], NOTE = [523.25, 587.33, 659.25, 783.99];
const SONGS = [
  { name: 'Mary’s Lamb', notes: [[2,1],[1,1],[0,1],[1,1],[2,1],[2,1],[2,2],[1,1],[1,1],[1,2],[2,1],[3,1],[3,2],[2,1],[1,1],[0,1],[1,1],[2,1],[2,1],[2,1],[2,1],[1,1],[1,1],[2,1],[1,1],[0,2]] },
  { name: 'Skybound', notes: [[0,1],[2,1],[3,1],[2,1],[0,1],[2,1],[3,2],[3,1],[2,1],[1,1],[2,1],[3,1],[2,1],[1,2],[0,1],[1,1],[2,1],[3,1],[2,2]] },
  { name: 'Tideroll', notes: [[3,1],[2,1],[1,1],[0,1],[1,1],[2,1],[3,1],[2,1],[3,1],[3,1],[2,2],[1,1],[0,1],[1,1],[2,1],[1,1],[0,2]] }
];
const build = rig({ id: 'rhythm', set: 'sea', foe: 3.8, hero: 1.35, tally: true, low: '<div class="gh-song"></div>' }, G => {
  const { A, H, hero, foe, d } = G, song = SONGS[Math.random() * SONGS.length | 0], beat = clamp(.6 - d * .022, .34, .6), fall = clamp(1.7 - d * .05, 1.05, 1.7), NEED = .62, GOOD = .105 * fall, FINE = GOOD * .45, GZ = Math.min(1.3, G.HZ - .4), FZ = -4.6, gap = Math.min(1.55, A.bounds(GZ) * 2 / 3.3), gx = i => (i - 1.5) * gap, fx = i => (i - 1.5) * Math.min(gap, 1) * .8;
  const notes = []; { let t = fall + .6; for (const [l, b] of song.notes) { notes.push({ l, t, g: null, judged: false }); t += b * beat; } } const total = notes.length, gongs = [0, 1, 2, 3].map(i => { const g = A.prop('gong', { s: .92 * Math.min(1, gap / 1.35) }); g.position.set(gx(i), 0, GZ); return { g, hit: 0 }; }), lanes = gongs.map((_, i) => { const dx = gx(i) - fx(i), dz = GZ - FZ, m = A.mark('lane', { x: (gx(i) + fx(i)) / 2, z: (GZ + FZ) / 2 - .3, w: gap * .62, len: Math.hypot(dx, dz) - .6, rot: Math.atan2(dx, dz), c: HUE[i], hold: true, a: .55 }); m.p = 0; return m; });
  let time = 0, hits = 0, judged = 0, combo = 0, on = 1; G.set(foe, 0, -5.8); foe.lock = true; G.set(hero, gx(1), GZ, .72); hero.lock = true; hero.lookAt(0, -6); G.view({ y: -.6, z: -.6 }, { x: -3.6, y: -5.2, z: -5, ly: .8 }); const tally = () => H.tally(`🎵 <b>${hits}</b>/${total}`); tally(); H.$('.gh-song').textContent = '♪ ' + song.name;
  const say = () => { H.tip(combo >= 2 ? combo + ' in a row!' : 'Tap a gong as its spirit lands'); }; say();
  function strike(i) {
    gongs[i].hit = 1; if (on !== i) { on = i; G.leap(hero, gx(i), GZ, .1, .45, .72).then(() => { hero.lock = true; }); } else hero.thump(-6); let b = null, m = 9; for (const n of notes) { if (n.judged || !n.g || n.l !== i) continue; const q = Math.abs(n.t - time); if (q < m) { m = q; b = n; } } if (!b || m > GOOD) return;
    b.judged = true; judged++; hits++; combo++; const fine = m <= FINE; S.note(NOTE[i]); buzz(fine ? 18 : 10); tally(); say(); const p = { x: gx(i), y: .85, z: GZ }; A.emit({ k: 'ring', ...p, s: .4, s1: fine ? 1.9 : 1.2, life: .32, c: HUE[i] }); A.burst(p, { k: 'spark', n: fine ? 13 : 7, v: 6, s: .28, life: .35, c: HUE[i] }); A.text({ x: gx(i), y: 1.7, z: GZ }, fine ? 'PERFECT!' : 'Good', fine ? 'good' : '');
    const g = b.g, a = g.position.clone(); A.tween(.28, q => { const f = foe.at; g.position.set(a.x + (f.x - a.x) * q, a.y + (f.y - a.y) * q + Math.sin(Math.PI * q) * .9, a.z + (f.z + .8 - a.z) * q); g.rotation.y += .5; if (q === 1) { A.drop(g); if (!G.over) { foe.thump(-3); A.emit({ k: 'flare', ...f, z: f.z + .8, s: .7, s1: 1.2, life: .15, c: HUE[i] }); } } });
  }
  return { over() { notes.forEach(n => { if (n.g && !n.judged) A.drop(n.g); }); lanes.forEach(l => l.kill()); A.tween(.5, p => gongs.forEach(q => { q.g.position.y = -1.2 * p; })); }, s: () => ({ notes, time, hits, gx, GZ, fall }),
    tick(dt, live) {
      gongs.forEach((q, i) => { q.hit = Math.max(0, q.hit - dt * 5); if (!G.over) q.g.position.y = -.10 * q.hit; q.g.rotation.z = .03 * q.hit * Math.sin(A.time * 60); if (q.hit > 0) A.pool(gx(i), 0, GZ, 1.5, HUE[i], q.hit * 1.4); }); if (!live) return; time += dt; if (time / beat % 1 < .12) foe.thump(.9); hero.lookAt(0, -6);
      for (const n of notes) { if (n.judged) continue; const p = 1 - (n.t - time) / fall; if (p < 0) break; if (!n.g) { n.g = A.prop('gem', { s: .54, tint: HUE[n.l], glass: 1 }); foe.play('spit', 1.8); } n.g.position.set(fx(n.l) + (gx(n.l) - fx(n.l)) * p, .92 + Math.abs(Math.sin(p * Math.PI * 3)) * .25 * Math.max(0, 1 - p), FZ + (GZ - FZ) * p); n.g.rotation.y += dt * 4; const near = 1 - (n.t - time) / .5; if (near > 0) A.dot({ k: 'ring', x: gx(n.l), y: .80, z: GZ, s: .62 + Math.max(0, n.t - time) * 1.7, c: HUE[n.l], a: Math.min(1, near) });
        if (time > n.t + GOOD) { n.judged = true; judged++; combo = 0; say(); S.bad(); hero.play('ouch', 1.6); const g = n.g; A.burst(g.position, { k: 'smoke', n: 4, v: 2, s: .25, s1: .6, life: .4, c: 0x6a5a50, a: .7, add: 1 }); A.drop(g); } }
      if (judged >= total) { const a = hits / total; a >= NEED ? G.win(a >= .9 ? 3 : 2) : G.lose(); }
    },
    input: { multi: true, down(e) { const r = A.root.getBoundingClientRect(); let b = 0, m = 1e9; for (let i = 0; i < 4; i++) { const q = Math.abs(A.toScreen({ x: gx(i), y: .6, z: GZ }).x + r.left - e.clientX); if (q < m) { m = q; b = i; } } strike(b); }, keys(k, v) { if (!v) return; const i = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, s: 1, d: 2, f: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 }[k]; if (i != null) strike(i); } } };
});
export default duel({ id: 'rhythm', build, flat });
