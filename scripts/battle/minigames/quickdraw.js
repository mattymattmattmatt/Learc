/* Quick Draw → "Blur Duel". Fygar is too quick to be in one place.
   He splits into three and they trade places in a blur. RED eyes are a
   feint: keep still. The one that flashes GOLD is him: tap it at once.
   A lightning-fast tap lands twice; a rash one is punished. */
import { rand, sfx, S } from '../util.js';
import { duel, rig, GOLD, RED } from './live.js';
import flat from './flat/quickdraw.js';

const build = rig({ id: 'quickdraw', set: 'land', foe: 2.7, hero: 1.8, bar: (d, k) => 6 + Math.round(3 * k), extra: c => [c.foe, c.foe] }, G => {
  const { A, H, hero, foe } = G, trio = [foe, ...A.extra], Z = -2.7, X = Math.min(2.7, A.bounds(Z) * .60), at = [0, 1, 2]; let gold = null, t0 = 0, T = 1, round = 0;
  trio.forEach((a, i) => { G.set(a, 0, Z); a.lock = true; a.lookAt(0, G.HZ); a.turn = a.face; a.rim(0x9a3cff, .7); if (i) a.g.visible = false; }); A.jump({ x: 3.4, y: -6.4, z: -5.6, ly: .8 }); A.cam({ y: -3.6, z: -2.2, ly: .6 }, 1.6);
  const spot = i => (at[i] - 1) * X, ghosts = (a, n = 3) => { for (let i = 0; i < n; i++) A.emit({ k: 'smoke', x: a.x + rand(-.4, .4), y: rand(.3, 1.6), z: a.z, vx: rand(-1, 1), s: .5, s1: 1.1, life: .35, c: 0xffb469, a: .5, add: .7 }); };
  const eye = (a, c, s = 1.3) => { const p = a.at; A.emit({ k: 'flare', x: p.x, y: p.y + .45, z: p.z + .9, s, s1: s * 1.9, life: .42, c, a: 1, add: .3, r: 0 }); };
  function show(v) { trio.forEach(a => { a.g.visible = v || a === foe; a.ghost = 0; }); }
  async function split() { H.tip(''); S.whoosh(); show(true); trio.forEach((a, i) => { a.x = foe.x; a.z = Z; G.leap(a, spot(i), Z, .22, .5); ghosts(a); }); await G.pass(.3); }
  async function shuffle() { const n = 2 + Math.round(rand(0, 1.4 + 2.4 * G.k)); for (let i = 0; i < n; i++) { const a = rand(3) | 0, b = (a + 1 + (rand(2) | 0)) % 3;[at[a], at[b]] = [at[b], at[a]]; const t = G.mix(.24, .13); S.whoosh(); trio.forEach((q, j) => { if (j === a || j === b) { ghosts(q); G.leap(q, spot(j), Z, t, .35); } }); await G.pass(t + .05); } }
  async function rounds() {
    while (!G.over) {
      round++; G.state = 'wait'; await split(); await shuffle(); if (round === 1) H.tip('Wait for the gold flash'); await G.pass(rand(.35, 1.3));
      let f = round < 3 ? (round === 2 ? 1 : 0) : Math.random() < .35 + .3 * G.k ? 1 + (Math.random() < G.k * .7) : 0; while (f--) { const a = trio[rand(3) | 0]; eye(a, RED, 1.1); a.thump(5); S.tick(); if (round === 2) H.tip('Red is a trick: hold still'); await G.pass(rand(.45, 1)); }
      gold = trio[rand(3) | 0]; T = G.mix(1.32, .56); t0 = A.time; G.state = 'strike'; eye(gold, GOLD, 1.9); gold.flash(0xffe08a, .6); gold.thump(6); A.emit({ k: 'ring', ...gold.at, s: .6, s1: 2.6, life: .5, c: GOLD }); S.drawSignal(); H.tip('Tap him!');
      const mine = gold; await G.pass(T); if (G.state === 'strike' && gold === mine) await punish('Too slow'); while (G.state === 'busy') await G.pass(.05); await G.pass(G.mix(.4, .2));
    }
  }
  async function punish(t) { G.state = 'busy'; const a = gold || trio[rand(3) | 0]; sfx(G.ctx.foe.sfx, .35); a.play('lunge', 1.4); const x = a.x; await G.leap(a, hero.x + .2, hero.z - 1.5, .16, .4); A.emit({ k: 'slash', x: hero.x, y: 1, z: hero.z + .3, s: 1.5, s1: 1.2, life: .22, c: 0xffa050, r: rand(-.6, .6) }); G.hurt(t); await G.pass(.16); await G.leap(a, x, Z, .26, .8); gold = null; G.state = 'wait2'; }
  async function answer(i) {
    if (G.state === 'wait') { if (hero.ghost > 0) return; await punish('Too soon'); return; } if (G.state !== 'strike') return; const a = trio[i]; if (a !== gold) return punish('Not him!');
    G.state = 'busy'; H.tip(''); const q = (A.time - t0) / T, crit = q < .5; trio.forEach(b => { if (b !== a) { ghosts(b, 6); b.g.visible = false; } }); S.swipe(); hero.play('lunge', 2); await G.leap(hero, a.x * .9, a.z + 1.7, .12, .5); if (a !== foe) { foe.x = a.x; foe.g.visible = true; a.g.visible = false; const s = at[trio.indexOf(a)]; at[trio.indexOf(a)] = at[0]; at[0] = s; }
    A.emit({ k: 'slash', x: foe.x, y: 1.2, z: foe.z + 1, s: 1.8, s1: 1.4, life: .22, c: 0xfff0c0, r: rand(-.8, .8) }); if (G.score(crit ? 2 : 1, { text: crit ? 'Lightning!' : 'Hit!', big: crit ? 1.5 : 1.05 })) return; if (crit) S.combo(); await G.pass(.18); await G.leap(hero, 0, G.HZ, .24, .9); gold = null; G.state = 'done';
  }
  return { run: rounds, over() { A.extra.forEach(a => { a.g.visible = false; }); }, api: { answer }, s: () => ({ gold: gold ? trio.indexOf(gold) : -1, since: A.time - t0, T, trio }),
    input: { down(e) { const x = e.clientX; let b = 0, m = 1e9; trio.forEach((a, i) => { const q = Math.abs(A.toScreen(a.at).x + A.root.getBoundingClientRect().left - x); if (q < m) { m = q; b = i; } }); answer(b); },
      keys(k, on) { if (!on) return; const n = { ArrowLeft: 0, a: 0, ArrowUp: 1, ' ': 1, w: 1, ArrowDown: 1, ArrowRight: 2, d: 2 }[k]; if (n != null) answer(at.indexOf(n)); } } };
});
export default duel({ id: 'quickdraw', name: 'Blur Duel', icon: '⚡', more: true, howto: 'He splits into three! Ignore RED flashes. TAP the one that flashes GOLD, fast.', star3: 'Win without being struck', cast: null, build, flat });
