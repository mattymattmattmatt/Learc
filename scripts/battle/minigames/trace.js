/* Break the Trance → you draw the counter-spell in the air.
   DRAG through the lights in order. Creeper's gaze deepens all the while:
   finish the rune and it flies in his face and clears your head. Take too
   long and you go under. */
import { clamp, shuffle, buzz, S } from '../util.js';
import { duel, rig, GOLD, TEAL } from './live.js';
import flat from './flat/trace.js';

const SHAPES = [
  [[.2, .2], [.8, .2], [.8, .8], [.2, .8], [.2, .2]], [[.15, .2], [.85, .2], [.15, .8], [.85, .8]], [[.12, .8], [.32, .2], [.5, .7], [.68, .2], [.88, .8]],
  [[.5, .12], [.85, .5], [.5, .88], [.15, .5], [.5, .12]], [[.6, .1], [.32, .52], [.68, .52], [.4, .92]], [[.2, .85], [.2, .42], [.5, .12], [.8, .42], [.8, .85], [.2, .85]],
  [[.5, .06], [.72, .74], [.14, .30], [.86, .30], [.28, .74], [.5, .06]], [[.15, .5], [.35, .16], [.55, .5], [.72, .84], [.9, .5]], [[.2, .8], [.5, .14], [.8, .8], [.2, .4], [.8, .4], [.2, .8]]];
const build = rig({ id: 'trace', set: 'sky', foe: 3.7, hero: 1.6, bar: (d, k) => 5 + Math.round(3 * k) }, G => {
  const { A, H, hero, foe } = G, Z = -.6, g = H.gauge('Trance'), line = A.rope({ r: .06, c: TEAL, glow: 1.3, n: 48 }), ghost = A.rope({ r: .018, c: 0xfff0c8, glow: .5, n: 48 }), dots = []; let q = 0, i = 0, pen = null, order = [], done = 0, wob = 0; line.visible = ghost.visible = false;
  G.set(foe, 0, -4.3, .5); foe.lock = true; G.set(hero, 0, G.HZ - .8); hero.lock = true; hero.lookAt(0, -5); A.jump({ x: 3.6, y: -5.4, z: -5, ly: 1.4 }); A.cam({ y: -3.9, z: -1.7, ly: 1.0 }, 1.6);
  const at = d => ({ x: d.x + (G.d > 6 ? Math.sin(A.time * 1.1 + d.k) * .16 : 0), y: d.y + (G.d > 6 ? Math.cos(A.time * .9 + d.k) * .12 : 0), z: Z }), poly = (P, p) => { const n = P.length - 1; if (n < 1) return P[0]; let L = [], sum = 0; for (let j = 0; j < n; j++) { const l = Math.hypot(P[j + 1].x - P[j].x, P[j + 1].y - P[j].y); L.push(l); sum += l; } let s = p * sum; for (let j = 0; j < n; j++) { if (s <= L[j] || j === n - 1) { const u = L[j] ? Math.min(1, s / L[j]) : 0; return { x: P[j].x + (P[j + 1].x - P[j].x) * u, y: P[j].y + (P[j + 1].y - P[j].y) * u, z: Z }; } s -= L[j]; } };
  function rune() { if (!order.length) { const n = G.d <= 4 ? 5 : SHAPES.length; order = shuffle(SHAPES.slice(0, n).map((_, j) => j)); } let s = SHAPES[order.pop()]; if (Math.random() < .5) s = s.map(([x, y]) => [1 - x, y]); if (G.d > 3 && Math.random() < .5) s = s.slice().reverse(); const p = A.pane(Z), w = Math.min(1.9, p.w - .55), y1 = Math.min(4.2, p.top - .4), y0 = Math.max(1.2, y1 - w * 2.05); s.forEach(([x, y], j) => { const m = A.prop('pearl', { s: .01, rim: GOLD, rimK: 1 }); dots.push({ m, x: (x * 2 - 1) * w, y: y1 - y * (y1 - y0), k: j * 1.7, on: false, s: 0 }); }); i = 0; G.state = 'draw'; line.visible = false; ghost.visible = true; S.runeDone ? S.arrowShow && S.arrowShow() : 0; }
  function touch(x, y) {
    if (G.state !== 'draw') return; const from = pen || { x, y }; pen = { x, y }; const n = Math.ceil(Math.hypot(x - from.x, y - from.y) / .2) || 1; for (let j = 1; j <= n; j++) { const u = j / n, X = from.x + (x - from.x) * u, Y = from.y + (y - from.y) * u, d = dots[i]; if (!d) break; const a = at(d); if (Math.hypot(a.x - X, a.y - Y) < .46) { d.on = true; i++; S.traceDot(i); buzz(10); d.m.u.rim.value.set(.2, 1, .85, 2); A.emit({ k: 'ring', ...a, s: .2, s1: 1, life: .3, c: TEAL }); A.burst(a, { k: 'spark', n: 7, v: 4, s: .22, life: .3, c: TEAL }); if (i >= dots.length) { cast(); break; } } }
  }
  async function cast() {
    G.state = 'busy'; const P = dots.map(at), was = q; pen = null; ghost.visible = false; done++; S.runeDone(); hero.play('spit', 1.5); q = Math.max(0, q - .55); if (done === 1) H.tip(''); const f = foe.at, cy = P.reduce((s, p) => s + p.y, 0) / P.length, ms = dots.splice(0); await G.tween(.32, p => { const e = p * p; line.set(u => { const a = poly(P, u); return { x: a.x * (1 - .55 * e) + f.x * e, y: cy + (a.y - cy) * (1 - .55 * e) + (f.y - cy) * e, z: Z + (f.z + 1 - Z) * e }; }); ms.forEach(d => d.m.scale.setScalar(.2 * (1 - p) + .01)); }); ms.forEach(d => A.drop(d.m)); line.visible = false; S.blast(); if (G.score(1, { text: was < .3 ? 'Quick hands!' : 'Snap out of it!', big: 1.5, c: TEAL })) return; await G.pass(.35); rune();
  }
  return { run() { g.show(true); H.tip('Drag through the lights in order'); rune(); }, over() { g.show(false); line.visible = ghost.visible = false; dots.splice(0).forEach(d => A.drop(d.m)); A.cam({}, 2); hero.sway = 0; }, api: { touch, lift() { pen = null; } }, s: () => ({ dots, i, q, at }),
    tick(dt, raw, live) {
      if (G.over) return; foe.y = .5 + .2 * Math.sin(A.time * 1.3); foe.x = Math.sin(A.time * .7) * .5; foe.lookAt(0, 4); hero.sway = q * .22; if (live) { q += dt * G.mix(.105, .185) * (G.state === 'draw' ? 1 : 0); g.set(q, q > .65); if (q >= 1) { q = .35; foe.play('roar'); S.wailLock && S.wailLock(); hero.ghost = 0; G.hurt('Under his spell!'); } }
      wob += dt * (1 + q * 3); if (Math.random() < dt * (3 + 9 * q)) A.emit({ k: 'ring', x: foe.x, y: foe.y + foe.h * .72, z: foe.z + 1, s: .2, s1: 2 + 2 * q, life: 1.1, c: 0xb58aff, a: .25 + .45 * q }); A.pool(foe.x, 0, foe.z + 1, 3, 0xa06aff, .5 + q);
      dots.forEach((d, j) => { const a = at(d), nx = j === i; d.s += ((d.on ? .30 : nx ? .46 : .32) - d.s) * Math.min(1, dt * 9); d.m.scale.setScalar(d.s); d.m.position.set(a.x, a.y, a.z); if (nx) { A.dot({ k: 'ring', ...a, z: Z + .1, s: .52 + .09 * Math.sin(A.time * 8), c: GOLD }); A.dot({ k: 'flare', ...a, z: Z + .2, s: .6, c: GOLD, r: 0 }); } else if (j === i + 1) A.dot({ k: 'ring', ...a, z: Z + .1, s: .36, c: 0xfff0c8, a: .5 }); }); if (dots.length > 1) { const P = dots.map(at); ghost.set(u => poly(P, u)); const L = P.slice(0, i); if (i && pen) L.push({ ...pen, z: Z }); if (L.length > 1) { line.visible = true; line.set(u => poly(L, u)); } else line.visible = false; } if (pen) A.emit({ k: 'glow', x: pen.x, y: pen.y, z: Z + .1, s: .4, s1: .08, life: .3, c: TEAL });
    },
    input: { down(e) { pen = null; const p = A.pick(e.clientX, e.clientY, Z); touch(p.x, p.y); }, move(e) { const p = A.pick(e.clientX, e.clientY, Z); touch(p.x, p.y); }, up() { pen = null; } } };
});
export default duel({ id: 'trace', name: 'Break the Trance', icon: '🌀', more: true, howto: 'DRAG through the lights in order to draw the counter-spell. Finish before his gaze takes hold!', star3: 'Never fall under his spell', build, flat });
