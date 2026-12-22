/* Break the Trance in the arena: DRAG through the lights in order to draw each
   rune in the air. Finish them all before the time runs out. */
import { clamp, shuffle, buzz, S } from '../util.js';
import { duel, rig, GOLD, TEAL } from './live.js';
import flat from './flat/trace.js';

const SHAPES = [
  [[.5, .06], [.69, .66], [.16, .28], [.84, .28], [.31, .66], [.5, .06]], [[.2, .2], [.8, .2], [.8, .8], [.2, .8], [.2, .2]], [[.15, .2], [.85, .2], [.15, .8], [.85, .8]],
  [[.12, .8], [.32, .2], [.5, .7], [.68, .2], [.88, .8]], [[.2, .85], [.2, .42], [.5, .15], [.8, .42], [.8, .85], [.2, .85]], [[.5, .12], [.85, .5], [.5, .88], [.15, .5], [.5, .12]],
  [[.6, .1], [.36, .52], [.56, .52], [.34, .9]], [[.15, .5], [.35, .16], [.55, .5], [.75, .84], [.9, .5]], [[.2, .8], [.5, .16], [.8, .8], [.3, .4], [.7, .4], [.2, .8]]];
const build = rig({ id: 'trace', set: 'sky', foe: 3.7, hero: 1.5, time: true, tally: true }, G => {
  const { A, H, hero, foe, d } = G, need = Math.min(6, 3 + Math.floor(d / 3)), TIME = clamp(21 - d * .4, 14.5, 21), Z = -.6, path = A.rope({ r: .020, c: 0xfff0c8, glow: .6, n: 60 }), line = A.rope({ r: .062, c: TEAL, glow: 1.3, n: 60 }), flier = A.rope({ r: .062, c: TEAL, glow: 1.5, n: 40 }); let queue = shuffle(SHAPES.map((_, i) => i)), last = -1, shape = null, pts = [], dots = [], cur = 0, n = 0, left = TIME, pen = null; line.visible = flier.visible = false;
  G.view({ y: -3.9, z: -1.7, ly: 1.0 }, { x: 3.6, y: -5.4, z: -5, ly: 1.4 }); const F = G.pane(Z, { top: .13, low: .13, side: .02 }); G.set(foe, 0, -4.3, .5); hero.lock = foe.lock = true; hero.lookAt(0, -5); const tally = () => H.tally(`🌀 <b>${n}</b>/${need}`); tally(); H.tip('Hold & drag through the dots in order!');
  const poly = (P, p) => { let sum = 0; const L = P.slice(1).map((q, j) => { const l = Math.hypot(q.x - P[j].x, q.y - P[j].y); sum += l; return l; }); let s = p * sum; for (let j = 0; j < L.length; j++) { if (s <= L[j] || j === L.length - 1) { const u = L[j] ? Math.min(1, s / L[j]) : 0; return { x: P[j].x + (P[j + 1].x - P[j].x) * u, y: P[j].y + (P[j + 1].y - P[j].y) * u, z: Z }; } s -= L[j]; } return P[0]; };
  const lay = () => { const pad = Math.min(F.W, F.H) * .15; pts = shape.map(([x, y]) => ({ x: pad + x * (F.W - 2 * pad), y: pad + y * (F.H - 2 * pad) })); };
  function load() { dots.splice(0).forEach(q => A.drop(q.g)); if (!queue.length) { queue = shuffle(SHAPES.map((_, i) => i)); if (queue[0] === last) queue.push(queue.shift()); } last = queue.shift(); shape = SHAPES[last]; cur = 0; lay(); dots = pts.map(() => ({ g: A.prop('pearl', { s: .01, rim: GOLD, rimK: 1 }), s: .01 })); } load();
  function cast() { const P = pts.map(p => F.at(p.x, p.y)), cy = P.reduce((s, p) => s + p.y, 0) / P.length; flier.visible = true; hero.play('spit', 1.5); A.tween(.32, p => { const e = p * p, f = foe.at; flier.set(u => { const a = poly(P, u), k = 1 - .6 * e; return { x: a.x * k + f.x * e, y: cy + (a.y - cy) * k + (f.y - cy) * e, z: Z + (f.z + 1 - Z) * e }; }); if (p === 1) { flier.visible = false; if (G.state !== 'lost') { S.blast(); G.jolt(1.2, TEAL); } } }); }
  function touch(x, y) {
    const a = pen || { x, y }, R = clamp(Math.min(F.W, F.H) * .072, 24, 46), m = Math.ceil(Math.hypot(x - a.x, y - a.y) / 14) || 1; pen = { x, y };
    for (let j = 1; j <= m; j++) { const X = a.x + (x - a.x) * j / m, Y = a.y + (y - a.y) * j / m, q = pts[cur]; if (Math.hypot(X - q.x, Y - q.y) >= R) continue; const w = F.at(q.x, q.y); S.traceDot(cur); buzz(8); dots[cur].on = true; dots[cur].g.u.rim.value.set(.2, 1, .85, 2); A.emit({ k: 'ring', ...w, s: .2, s1: 1, life: .3, c: TEAL }); A.burst(w, { k: 'spark', n: 7, v: 4, s: .22, life: .3, c: TEAL }); cur++; if (cur >= pts.length) { n++; tally(); S.runeDone(); buzz(20); cast(); if (n >= need) return G.win(left > TIME * .25 ? 3 : 2); load(); return; } }
  }
  const go = e => { const p = F.px(e); touch(p.x, p.y); };
  return { resize: () => lay(), over() { path.visible = line.visible = false; dots.splice(0).forEach(q => A.drop(q.g)); hero.sway = 0; }, s: () => ({ F, pts, cur, n, need }),
    tick(dt, live) {
      if (G.over) return; foe.y = .5 + .2 * Math.sin(A.time * 1.3); foe.x = Math.sin(A.time * .7) * .5; foe.lookAt(0, 4); const q = 1 - left / TIME; hero.sway = q * .2; if (live) { left -= dt; H.time(left / TIME); if (left <= 0) return G.lose(); } if (Math.random() < dt * (3 + 8 * q)) A.emit({ k: 'ring', x: foe.x, y: foe.y + foe.h * .72, z: foe.z + 1, s: .2, s1: 2 + 2 * q, life: 1.1, c: 0xb58aff, a: .25 + .4 * q }); A.pool(foe.x, 0, foe.z + 1, 3, 0xa06aff, .5 + q);
      const P = pts.map(p => F.at(p.x, p.y)); path.set(u => poly(P, u)); dots.forEach((o, i) => { const nx = i === cur, a = P[i]; o.s += ((o.on ? .28 : nx ? .46 : .32) - o.s) * Math.min(1, dt * 10); o.g.scale.setScalar(o.s); o.g.position.set(a.x, a.y, a.z); if (nx) { A.dot({ k: 'ring', ...a, z: Z + .1, s: .50 + .09 * Math.sin(A.time * 8), c: GOLD }); A.dot({ k: 'flare', ...a, z: Z + .2, s: .6, c: GOLD, r: 0 }); } });
      const L = P.slice(0, cur); if (cur && pen) L.push(F.at(pen.x, pen.y)); line.visible = L.length > 1; if (line.visible) line.set(u => poly(L, u)); if (pen) A.emit({ k: 'glow', ...F.at(pen.x, pen.y, .1), s: .4, s1: .08, life: .3, c: TEAL });
    },
    input: { down(e) { pen = null; go(e); }, move(e) { if (pen) go(e); }, up() { pen = null; } } };
});
export default duel({ id: 'trace', build, flat });
