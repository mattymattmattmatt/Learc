/* Dive Dodge in the arena: red zones show where he is about to slam. DRAG
   clear of them before he lands. Hold out for fifteen seconds. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, RED } from './live.js';
import flat from './flat/divedodge.js';

const build = rig({ id: 'divedodge', set: 'sky', foe: 2.6, hero: 1.6, hearts: 3, time: true }, G => {
  const { A, H, hero, foe, d } = G, F = G.floor(-5.4, G.HZ + .55), TIME = 15, tele = clamp(1.05 - d * .055, .42, 1.05), every = clamp(1.1 - d * .07, .38, 1.1), UP = A.wide ? 2.4 : 3.6, zones = []; let size, px, py, left = TIME, acc = 0, safe = 0, dive = null, down = 0; const lay = () => { size = clamp(Math.min(F.W, F.H) * .15, 42, 70); }; lay(); px = F.W / 2; py = F.H * .6;
  const inp = G.drag(F, p => { px = clamp(p.x, size / 2, F.W - size / 2); py = clamp(p.y, size / 2, F.H - size / 2); }, () => ({ x: px, y: py })); G.set(foe, 0, -4, UP); foe.lock = true; G.view({ y: -.2, z: -.4, ly: .2 }, { x: -3.8, y: -5.4, z: -5, ly: 1.2 }); H.tip('Drag out of the red zones!');
  function wave() { const k = 1 + Math.floor(Math.min(d, 12) / 3) + (Math.random() < .5 ? 1 : 0), r = clamp(Math.min(F.W, F.H) * (.17 + d * .007), 50, 135); for (let i = 0; i < k; i++) { const x = rand(r, F.W - r), y = rand(r, F.H - r), p = F.at(x, y); zones.push({ x, y, r, p, t: tele, lead: i === 0, m: A.mark('circle', { x: p.x, z: p.z, r: r * F.k, life: tele, c: RED }) }); } dive = zones.at(-k); foe.play('roar', 1.8); }
  return { resize: lay, input: inp, over() { zones.splice(0).forEach(z => z.m.kill()); }, s: () => ({ F, zones, me: { x: px, y: py }, size }),
    tick(dt, live) {
      if (G.over) return; { const p = F.at(px, py); A.go(hero, p.x, p.z, dt); if (Math.hypot(hero.vx, hero.vz) > 1.5) hero.face = Math.atan2(hero.vx, hero.vz); else hero.lookAt(foe.x, foe.z); }
      down = Math.max(0, down - dt); if (dive) { const e = 1 - Math.exp(-dt * 9), u = clamp(dive.t / .16, 0, 1); foe.x += (dive.p.x - foe.x) * e; foe.z += (dive.p.z - .2 - foe.z) * e; if (u < 1) { foe.y = UP * u; foe.x += (dive.p.x - foe.x) * (1 - u); foe.z += (dive.p.z - foe.z) * (1 - u); } else foe.y += (UP - foe.y) * Math.min(1, dt * 9); } else if (down <= 0) { foe.y += (UP - foe.y) * Math.min(1, dt * 8); foe.z += (-3 - foe.z) * dt * 2; } foe.lookAt(hero.x, hero.z + (foe.y > 1 ? 1 : 0)); if (!live) return;
      left -= dt; safe = Math.max(0, safe - dt); H.time(left / TIME); acc += dt; if (acc >= every) { acc = 0; wave(); }
      for (const z of zones.slice()) {
        z.t -= dt; const p = z.p; if (!z.lead && z.t < .32) { const h = z.t * 26; A.dot({ k: 'glow', x: p.x + h * .12, y: h + .4, z: p.z - h * .2, s: .7, c: 0xffb35a }); A.dot({ k: 'glow', x: p.x + h * .12, y: h + .4, z: p.z - h * .2, s: .35, c: 0xffffff }); A.emit({ k: 'flame', x: p.x + h * .12, y: h + .6, z: p.z - h * .2, s: .6, s1: .2, life: .25, c: 0xff8a2a, a: .8, add: .6 }); } if (z.t > 0) continue;
        zones.splice(zones.indexOf(z), 1); S.diveSlam(); buzz(20); const q = { x: p.x, y: .1, z: p.z }; A.shake(z.lead ? .5 : .25); A.dust(q, z.lead ? 10 : 6, 4.5, .55); A.debris(q, z.lead ? 5 : 3, 5); A.emit({ k: 'flare', ...q, y: .4, s: .8, s1: z.r * F.k * 1.6, life: .16, c: z.lead ? 0xffe0b0 : 0xff9a3a, r: 0 }); A.mark('scorch', { x: p.x, z: p.z, r: z.r * F.k * .85, life: .9, out: .8 }); if (z === dive) { dive = null; down = .14; foe.y = 0; foe.thump(-8); }
        if (safe <= 0 && Math.hypot(z.x - px, z.y - py) < z.r + size * .2) { safe = .8; if (G.hurt('−1', .8)) return; }
      }
      if (left <= 0) G.win(G.hp >= 3 ? 3 : 2);
    } };
});
export default duel({ id: 'divedodge', build, flat });
