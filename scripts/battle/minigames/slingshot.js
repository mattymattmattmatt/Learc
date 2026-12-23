/* Slingshot in the arena: Roger glides a steady sweep and slips any stone he
   sees while a gold bead still circles him. Bait the beads out, then land it. */
import { clamp, buzz, S } from '../util.js';
import { duel, rig, GOLD, TEAL } from './live.js';
import flat from './flat/slingshot.js';

const HP = d => 2 + Math.floor(d / 4);
const build = rig({ id: 'slingshot', set: 'sky', foe: 1.6, hero: 1.4, hp: HP, tally: true, low: '<div class="a3-line">Dodges <b></b></div>' }, G => {
  const { A, H, hero, foe, d } = G, MAX = clamp(1 + Math.floor(d / 4), 1, 3), every = clamp(3.6 - d * .18, 1.8, 3.6), sweep = clamp(3.4 - d * .15, 1.6, 3.4), N = HP(d) * 5, K = 6.2, Z = .2;
  G.view({ y: -3.5, z: -.9, ly: 1.1 }, { x: -4, y: -5.6, z: -5, ly: 1.6 }); const F = G.pane(Z, { ground: true, top: .11, wide: 1.6 }), an = { x: 0, y: 0 }, me = { x: 0, y: 0, r: 36, ox: 0, oy: 0, tx: 0, ty: 0, dash: 0 }; let grav, max, stones = N, dodges = MAX, rech = every, t = 0, pull = null, shot = null;
  const sling = A.prop('sling', { s: 1 }), stone = A.prop('shard', { s: .5, tint: 0xfff0d0, rim: TEAL, rimK: .9 }), bands = [-1, 1].map(() => A.rope({ r: .028, c: 0x6a2a14, n: 5 })), beads = Array.from({ length: MAX }, () => A.prop('pearl', { s: .24, tint: 0xffc23a, rim: GOLD, rimK: 1.4 }));
  const lay = () => { grav = F.H * 1.5; max = Math.min(F.W, F.H) * .36; an.x = F.W * .2; an.y = F.H * .78; me.r = clamp(Math.min(F.W, F.H) * .11, 30, 48); const p = F.at(an.x, an.y), s = p.y / 1.92; sling.scale.setScalar(s); sling.position.set(p.x, .82 * s, Z); G.size(foe, me.r * 3.1 * F.k); G.set(hero, p.x + 1.05, Z - .35); hero.lookAt(3, -2); };
  const path = u => { const w = Math.PI * 2 / sweep; return { x: F.W * .58 + Math.sin(u * w) * F.W * .26, y: F.H * .3 + Math.sin(u * w * 2) * F.H * .16 }; }, say = () => { H.tally(`🪨 <b>${stones}</b>`); H.$('.a3-line b').textContent = '◆'.repeat(dodges) || '–'; };
  hero.lock = foe.lock = true; lay(); say(); { const p = path(0); me.x = p.x; me.y = p.y; } H.tip('Bait out his ◆ dodges, then strike!');
  const aim = e => { const p = F.px(e); let x = p.x - an.x, y = p.y - an.y; const l = Math.hypot(x, y); if (l > max) { x = x / l * max; y = y / l * max; } pull = { x, y }; };
  function loose() { const p = pull; pull = null; if (!p || Math.hypot(p.x, p.y) < 14 || shot || stones <= 0) return; shot = { g: A.prop('shard', { s: .5, tint: 0xfff0d0, rim: TEAL, rimK: 1.1 }), x: an.x, y: an.y, vx: -p.x * K, vy: -p.y * K, seen: false }; stones--; say(); S.shoot(); buzz(20); hero.play('hop', 1.6); }
  const gone = () => { A.drop(shot.g); shot = null; };
  return { resize: lay, over() { sling.visible = stone.visible = false; [...bands, ...beads].forEach(b => { b.visible = false; }); if (shot) gone(); }, s: () => ({ F, an, me, path, t, shot, dodges, stones, K, grav, max }),
    tick(dt, live) {
      if (G.over) return; if (live) {
        t += dt; if (dodges < MAX) { rech -= dt; if (rech <= 0) { dodges++; rech = every; say(); S.tick(); } } const p = path(t); if (me.dash > 0) { me.dash -= dt; if (me.dash <= 0) me.tx = me.ty = 0; } const k = Math.min(1, dt * 14); me.ox += (me.tx - me.ox) * k; me.oy += (me.ty - me.oy) * k; me.x = clamp(p.x + me.ox, me.r * 1.3, F.W - me.r * 1.3); me.y = clamp(p.y + me.oy, me.r, F.H * .66);
        const q = G.axis(); if (!shot && (q.x || q.y)) { const v = pull || { x: -max * .6, y: max * .3 }; v.x -= q.x * dt * 90; v.y -= q.y * dt * 90; const l = Math.hypot(v.x, v.y); if (l > max) { v.x *= max / l; v.y *= max / l; } pull = v; }
        if (shot) {
          shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.vy += grav * dt; const w = F.at(shot.x, shot.y), D = Math.hypot(shot.x - me.x, shot.y - me.y); shot.g.position.set(w.x, w.y, w.z); shot.g.rotation.z -= dt * 12; A.emit({ k: 'glow', ...w, s: .3, s1: .05, life: .22, c: TEAL });
          if (!shot.seen && dodges > 0 && D < me.r * 2) { shot.seen = true; dodges--; say(); if (dodges < MAX) rech = every; const sv = Math.hypot(shot.vx, shot.vy) || 1; let px = -shot.vy / sv, py = shot.vx / sv; if ((me.x - shot.x) * px + (me.y - shot.y) * py < 0) { px = -px; py = -py; } me.tx = px * me.r * 2.6; me.ty = py * me.r * 2; me.dash = .3; for (let i = 0; i < 5; i++) A.emit({ k: 'smoke', ...foe.at, vx: i - 2, s: .4, s1: .9, life: .3, c: 0xffe49a, a: .5, add: .7 }); A.text({ x: foe.x, y: foe.y + foe.h, z: Z }, 'Dodged!', 'bad'); S.swipe(); buzz(12); if (!dodges) H.call('Now!', 'gold'); }
          if (D < me.r + 8) { A.debris(w, 5, 5); gone(); S.slingThwack(); buzz(40); if (G.hit(1, 'BONK!', 1.2)) return G.win(stones >= Math.ceil(N * .3) ? 3 : 2); if (stones <= 0) return G.lose(); } else if (shot.x < -30 || shot.x > F.W + 30 || shot.y > F.H + 30) { A.dust({ x: w.x, y: 0, z: Z }, 4, 2, .3); gone(); if (stones <= 0) return G.lose(); }
        }
      }
      const f = F.at(me.x, me.y); foe.x = f.x; foe.z = Z; foe.y = f.y - foe.h / 2; foe.tilt = clamp(-me.ox * .006, -.4, .4); foe.lookAt(foe.x - 1.2, Z + 3); beads.forEach((b, i) => { b.visible = i < dodges; const a = A.time * 2.6 + i * 6.283 / MAX, r = me.r * F.k * 1.35; b.position.set(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, Z + .3); }); A.dot({ k: 'ring', ...f, z: Z + .2, s: me.r * F.k * 1.25, c: dodges ? 0xffffff : GOLD, a: dodges ? .3 : .95 });
      const a = F.at(an.x, an.y), p = pull ? F.at(an.x + pull.x, an.y + pull.y, .25) : { x: a.x, y: a.y - .04, z: Z + .15 }, s = sling.scale.x; stone.visible = !shot && stones > 0; stone.position.set(p.x, p.y, p.z); bands.forEach((b, i) => { const e = { x: a.x + (i ? .5 : -.5) * s, y: a.y - .02, z: Z }; b.set(u => ({ x: e.x + (p.x - e.x) * u, y: e.y + (p.y - e.y) * u, z: e.z + (p.z - .08 - e.z) * u })); });
      if (pull && Math.hypot(pull.x, pull.y) >= 14) { let x = an.x, y = an.y, vx = -pull.x * K, vy = -pull.y * K; for (let i = 0; i < 22; i++) { const h = .045; x += vx * h; y += vy * h; vy += grav * h; if (x < -20 || x > F.W + 20 || y > F.H) break; if (i % 2 === 0) A.dot({ k: 'glow', ...F.at(x, y, .1), s: .15 - i * .003, c: 0xffffff, a: .95 }); } }
    },
    input: { down(e) { if (!shot && stones > 0) aim(e); }, move(e) { if (pull) aim(e); }, up(e, off) { if (off) pull = null; else loose(); }, keys(k, on) { if (on && (k === ' ' || k === 'Enter')) loose(); } } };
});
export default duel({ id: 'slingshot', build, flat });
