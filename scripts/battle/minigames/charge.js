/* Charge Shot → "Sky Cannon". Skyjumper gallops overhead.
   HOLD to gather a bolt and DRAG to keep her in your sights; LET GO when
   the ring runs gold. Dead centre hits twice as hard. When she turns red
   she is coming down on you: that is your best shot, and your last. */
import { clamp, rand, sfx, S } from '../util.js';
import { powerRing } from '../arena3d.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/charge.js';

const build = rig({ id: 'charge', set: 'land', foe: 3.4, hero: 1.8, bar: (d, k) => 14 + Math.round(6 * k) }, G => {
  const { A, H, hero, foe } = G, Z = -3.4, ring = powerRing(A, { width: G.mix(.26, .16) }), aim = { x: 0, y: 3.4 }; let t = 0, hold = false, px = 0, py = 0, next = G.mix(8, 5.6), dive = null, P = null, busy = false, hot = false;
  foe.lock = true; foe.fly = .1; G.set(foe, 0, Z, 3); A.jump({ y: -6.4, z: -5, ly: 3 }); A.cam({ y: -4.4, z: -1.6, ly: 1.7 }, 1.6);
  const near = () => Math.hypot(aim.x - foe.x, aim.y - (foe.y + foe.h * .5)), R = () => .95 + (dive ? .5 : 0);
  const press = () => { if (busy || hold) return; hold = true; hot = false; ring.time = G.mix(1.05, .78); ring.show({ x: aim.x, y: aim.y, z: Z + 1.4 }, 1.9); ring.press(); };
  async function shoot() {
    if (!hold) return; hold = false; const g = ring.release(), hit = near() < R(), to = { x: aim.x, y: aim.y, z: Z + .8 }; busy = true; hero.play('spit', 1.8); hero.thump(-5); S.shoot(); const a = hero.at;
    await A.tween(.13, p => { for (let i = 0; i < 2; i++) { const q = p - i * .06; A.emit({ k: 'glow', x: a.x + (to.x - a.x) * q, y: a.y + (to.y - a.y) * q, z: a.z + (to.z - a.z) * q, s: g ? .7 : .3, s1: .1, life: .22, c: g ? GOLD : 0xb8a890 }); } }); busy = false; if (G.over) return;
    if (!g) { A.burst(to, { k: 'smoke', n: 5, v: 2, s: .4, s1: .9, life: .5, c: 0xb8a890, a: .5, add: 1 }); A.text(to, 'No spark', 'bad'); S.bad(); return; } S.blast(); if (!hit) { A.burst(to, { k: 'spark', n: 10, v: 6, s: .3, life: .4, c: GOLD }); A.text(to, 'Missed', 'bad'); return; }
    const was = dive; dive = null; if (was) { was.kill(); foe.rim(0x9a3cff, .8); foe.rimK = .8; next = t + G.mix(8, 5.6); } if (G.score((g === 2 ? 2 : 1) + (was ? 1 : 0), { at: to, text: was ? 'Shot her down!' : g === 2 ? 'Direct hit!' : 'Hit!', big: g === 2 || was ? 1.5 : 1 })) return;
  }
  async function swoop() {
    const m = dive = A.mark('circle', { x: hero.x, z: hero.z, r: 1.5, life: G.mix(2.7, 1.9), c: RED }); foe.rimK = 0; foe.rim(RED, 1.8); S.bossWarn(); H.call('She dives!', 'bad'); await G.pass(m.life); if (dive !== m) return; ring.hide(); hold = false; busy = true; sfx(G.ctx.foe.sfx, .4); const x = foe.x, y = foe.y; await G.leap(foe, hero.x, hero.z - 1, .22, 0, .2); S.diveSlam(); A.dust(foe, 14, 5); A.debris({ x: hero.x, y: 0, z: hero.z }, 8, 6); G.hurt(); await G.pass(.35); await G.leap(foe, x, Z, .5, 1, y); dive = null; busy = false; foe.rim(0x9a3cff, .8); foe.rimK = .8; next = t + G.mix(8, 5.6); P = null;
  }
  return { run() { G.state = 'fight'; H.tip('Hold and drag to aim'); A.after(6, () => { if (!G.over) H.tip('Let go on the gold'); }); A.after(11, () => H.tip('')); }, over() { ring.hide(); }, api: { press, shoot, aim }, s: () => ({ ring, aim, near: near(), R: R(), dive: !!dive, hold, busy }),
    tick(dt, raw, live) {
      t += dt; const w = G.mix(.75, 1.35), X = Math.min(3.6, A.pane(Z).w - 1); if (!busy || !dive) { if (!G.over && !(busy && foe.y < 1.4)) { const k = dive ? .12 : 1; P = P || { a: 0 }; P.a += dt * w * k; const tx = Math.sin(P.a) * X, ty = (A.wide ? 2.0 : 2.9) + Math.sin(P.a * 2.3 + 1) * (A.wide ? .6 : .9), e = 1 - Math.exp(-dt * 6); foe.vx = 0; const dx = (tx - foe.x) * e; foe.x += dx; foe.y += (ty - foe.y) * e; foe.z += (Z - foe.z) * e; foe.face = clamp(dx / Math.max(dt, .001) * .28, -1.1, 1.1); if (Math.random() < dt * 14) A.emit({ k: 'smoke', x: foe.x - Math.sign(dx) * .8, y: foe.y + .3, z: foe.z, vx: -Math.sign(dx), s: .3, s1: .8, life: .6, c: 0xffffff, a: .5, add: 1 }); } }
      if (live && !dive && t > next && !hold && !busy) swoop();
      const v = ring.update(dt, raw); if (v === 'over' && hold) { hold = false; ring.hide(); A.text(hero.at, 'Held too long', 'bad'); S.bad(); } const d = near(); if (hold && d < 1.7) { const e = 1 - Math.exp(-dt * 2.4); aim.x += (foe.x - aim.x) * e; aim.y += (foe.y + foe.h * .5 - aim.y) * e; }
      ring.at(aim.x, aim.y, Z + 1.4); hero.crouch = hold ? Math.min(1, ring.p) : hero.crouch * Math.exp(-dt * 12); if (hold) { A.pool(hero.x, 0, hero.z, 2.4, GOLD, ring.p * .6); if (ring.grade() && !hot) { hot = true; S.tick(); } }
      if (!G.over) { const c = d < R() ? TEAL : 0xfff0d0; A.dot({ k: 'ring', x: aim.x, y: aim.y, z: Z + 1.45, s: hold ? 1.75 : .62, c, a: d < R() ? 1 : .8 }); A.dot({ k: 'flare', x: aim.x, y: aim.y, z: Z + 1.45, s: .55, c, a: .8, r: 0 }); const a = hero.at; for (let i = 1; i < 9; i++) A.dot({ k: 'glow', x: a.x + (aim.x - a.x) * i / 9, y: a.y + (aim.y - a.y) * i / 9, z: a.z + (Z + 1.4 - a.z) * i / 9, s: .11, c: GOLD, a: .75 }); hero.face = Math.PI - aim.x * .22; }
      if (live) { const q = G.axis(); if (q.x || q.z) { aim.x += q.x * dt * 4.5; aim.y -= q.z * dt * 4.5; } } const pn = A.pane(Z + 1.4); aim.x = clamp(aim.x, -pn.w + .5, pn.w - .5); aim.y = clamp(aim.y, .8, pn.top);
    },
    input: { down(e) { px = e.clientX; py = e.clientY; press(); }, move(e) { const a = A.pick(px, py, Z + 1.4), b = A.pick(e.clientX, e.clientY, Z + 1.4); aim.x += (b.x - a.x) * 1.25; aim.y += (b.y - a.y) * 1.25; px = e.clientX; py = e.clientY; }, up: shoot, keys(k, on) { if (k === ' ' || k === 'Enter') on ? press() : shoot(); } } };
});
export default duel({ id: 'charge', name: 'Sky Cannon', icon: '🔋', more: true, howto: 'HOLD to charge and DRAG to aim. LET GO when the ring runs gold and she is in your sights!', star3: 'Never let her land on you', build, flat });
