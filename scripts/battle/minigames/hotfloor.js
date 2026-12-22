/* Hot Floor → "Boiling Point". Peeta Heater boils the sea bed under you.
   TAP a paving stone (or swipe) to hop to it. Stones that glow are about
   to blow. A cold pearl waits on one of them: reach it and it flies back
   at him. The hotter he gets, the more of the floor goes. */
import { clamp, rand, shuffle, S } from '../util.js';
import { duel, rig, TEAL } from './live.js';
import flat from './flat/hotfloor.js';

const build = rig({ id: 'hotfloor', set: 'sea', foe: 3.7, hero: 1.55, bar: (d, k) => 6 + Math.round(4 * k) }, G => {
  const { A, H, hero, foe } = G, C = A.wide ? 5 : 3, R = 4, Z0 = G.HZ - .2, sx = Math.min(1.62, A.bounds(Z0) * 2 / C * 1.02), sz = Math.min(1.45, (Z0 + 2.9) / (R - 1)), T = [], Y = .24; let me = 0, pearl = null, wave = 0, px = 0, py = 0;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const g = A.prop('tile', { s: Math.min(sx, sz) / 1.9 * .97, tint: 0xd8f2ec }); g.scale.x = sx / 1.9 * .97; g.scale.z = sz / 1.9 * .97; g.position.set((c - (C - 1) / 2) * sx, Y - .06, Z0 - r * sz); g.mat.emissive.set(0xff5a14); g.mat.emissiveIntensity = 0; T.push({ g, r, c, x: g.position.x, z: g.position.z, heat: 0, st: 0 }); }
  me = (C / 2 | 0); G.set(hero, T[me].x, T[me].z, Y); hero.lock = true; G.set(foe, 0, -4.9); A.jump({ x: -4, y: -5.4, z: -5, ly: .8 }); A.cam({ y: .3, z: -.6 }, 1.5); hero.lookAt(0, -5);
  const ball = A.prop('pearl', { s: .62, rim: TEAL, rimK: 1.6, tint: 0xc8fff4 }); ball.visible = false;
  function lay() { const far = T.filter((t, i) => i !== me && !t.st && Math.max(Math.abs(t.r - T[me].r), Math.abs(t.c - T[me].c)) > 1), o = (far.length ? far : T.filter((t, i) => i !== me)); pearl = o[Math.random() * o.length | 0]; ball.visible = true; }
  function hop(i) { if (i === me || G.airborne || G.state === 'busy') return; const a = T[me], b = T[i]; G.airborne = true; me = i; S.tileHop(); hero.face = Math.atan2(b.x - a.x, b.z - a.z); G.leap(hero, b.x, b.z, .17, .75, Y).then(() => { G.airborne = false; hero.lock = true; if (!G.over && pearl === T[me]) take(); }); }
  /* one hop towards wherever was touched */
  const go = (dc, dr) => { const t = T[me], c = clamp(t.c + dc, 0, C - 1), r = clamp(t.r + dr, 0, R - 1); hop(r * C + c); };
  function take() { pearl = null; const a = ball.position.clone(); S.starCatch(); hero.play('lunge', 1.8); A.tween(.26, p => { const b = foe.at; ball.position.set(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p + Math.sin(Math.PI * p) * 1.2, a.z + (b.z + .8 - a.z) * p); A.emit({ k: 'glow', ...ball.position, s: .5, s1: .1, life: .3, c: TEAL }); if (p === 1) { ball.visible = false; if (!G.over && !G.score(1, { c: TEAL, text: 'Chilled!', big: 1.1 })) A.after(.55, () => { if (!G.over) lay(); }); } }); }
  function pick() {
    const n = T.length, k = Math.min(n - 3, Math.round(G.mix(3, C * R * .55) + Math.min(3, wave * .18))), m = Math.random(); let s;
    if (wave > 2 && m < .22) { const r = T[me].r; s = T.filter(t => t.r === r || t.r === (r + 2) % R); } else if (wave > 2 && m < .42) { const c = T[me].c; s = T.filter(t => t.c === c || (G.k > .4 && t.c === (c + 2) % C)); } else if (wave > 4 && m < .62) s = T.filter(t => (t.r + t.c) % 2 === (T[me].r + T[me].c) % 2); else s = [T[me], ...shuffle(T.filter(t => t !== T[me]))].slice(0, k); return s.filter(t => !t.st);
  }
  async function waves() {
    H.tip('Tap a stone to hop'); await G.pass(.7); lay(); A.after(4, () => { if (!G.over) H.tip('Fetch the cold pearl'); }); A.after(8, () => H.tip(''));
    while (!G.over) { wave++; const s = pick(), W = G.mix(1.45, .84); foe.play('slam', .7 / (W * .8) * .62); S.bossWarn(); s.forEach(t => { t.st = 1; t.t = 0; t.T = W; }); await G.pass(W * G.mix(1.15, .82)); }
  }
  function blow(t) { t.st = 2; t.t = 0; const at = { x: t.x, y: .3, z: t.z }; A.burst(at, { k: 'smoke', n: 6, v: 2.4, s: .5, s1: 1.3, life: .8, c: 0xf4fffd, a: .75, add: .9, up: 5 }); for (let i = 0; i < 3; i++) A.flame(t.x + rand(-.4, .4), .2, t.z + rand(-.3, .3), 1.35, 0xff7a24); A.burst(at, { k: 'ring', n: 5, v: 2, s: .12, life: .9, c: 0xd8fff8, up: 4 }); t.g.position.y = Y + .12; }
  return { run: waves, over() { pearl = null; ball.visible = false; T.forEach(t => { t.st = 0; }); hero.y = 0; A.tween(.4, p => T.forEach(t => { t.g.position.y = Y - .06 - .5 * p; if (p === 1) t.g.visible = false; })); }, api: { hop, go }, s: () => ({ T, me, C, R, pearl: pearl ? T.indexOf(pearl) : -1, air: G.airborne }),
    tick(dt, raw, live) {
      let boom = 0; for (const t of T) { if (t.st === 1) { t.t += dt; const p = t.t / t.T; t.heat = p; if (Math.random() < dt * 9 * p) A.emit({ k: 'ring', x: t.x + rand(-.5, .5), y: .3, z: t.z + rand(-.5, .5), vy: rand(1, 2), s: rand(.04, .10), life: .8, c: 0xffe0c0, a: .9 }); if (p >= 1) { blow(t); boom++; if (live && T[me] === t && !(G.airborne && hero.y > .9)) G.hurt('Scalded!'); } } else if (t.st === 2) { t.t += dt; t.heat = 1 - t.t / .55; if (Math.random() < dt * 14) A.flame(t.x + rand(-.5, .5), .2, t.z + rand(-.4, .4), .9, 0xff7a24); if (t.t > .28 && t.t < .4 && live && T[me] === t && !G.airborne) G.hurt('Scalded!'); if (t.t > .55) { t.st = 0; t.heat = 0; } } t.g.mat.emissiveIntensity = Math.max(0, t.heat) ** 1.5 * (t.st === 2 ? 1.5 : 1.05 + .25 * Math.sin(A.time * 24) * t.heat); if (!G.over) t.g.position.y += (Y - .06 - t.g.position.y) * Math.min(1, dt * 9); }
      if (boom) { S.tileBurst(); A.shake(.3 + .05 * boom); } if (pearl) { ball.position.set(pearl.x, .95 + .1 * Math.sin(A.time * 3), pearl.z); ball.rotation.y += dt * 2; A.dot({ k: 'ring', x: pearl.x, y: .95, z: pearl.z, s: .62 + .08 * Math.sin(A.time * 5), c: TEAL, a: .9 }); A.pool(pearl.x, 0, pearl.z, 1.3, TEAL, .9); } const h = T.filter(t => t.heat > .5).slice(0, 4); h.forEach(t => A.pool(t.x, 0, t.z, 1.6, 0xff6a20, t.heat * .8)); if (live) hero.lookAt(foe.x, foe.z);
    },
    input: { down(e) { px = e.clientX; py = e.clientY; const g = A.toGround(px, py); let b = 0, m = 1e9; T.forEach((t, i) => { const d = Math.hypot(t.x - g.x, t.z - g.z); if (d < m) { m = d; b = i; } }); if (m > 1.6 || b === me) return; const q = T[b], t = T[me]; go(clamp(q.c - t.c, -1, 1), clamp(q.r - t.r, -1, 1)); px = 1e9; }, move(e) { if (px > 1e8) return; const x = e.clientX - px, y = e.clientY - py; if (Math.hypot(x, y) < 30) return; px = 1e9; const a = Math.abs(x), b = Math.abs(y); go(a > b * .5 ? Math.sign(x) : 0, b > a * .5 ? -Math.sign(y) : 0); },
      keys(k, on) { if (!on) return; const q = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, 1], w: [0, 1], ArrowDown: [0, -1], s: [0, -1] }[k]; if (q) go(...q); } } };
});
export default duel({ id: 'hotfloor', name: 'Boiling Point', icon: '🔥', more: true, howto: 'TAP a stone to hop to it. Leave the glowing ones before they blow, and grab the cold pearl to hit back!', star3: 'Never get scalded', build, flat });
