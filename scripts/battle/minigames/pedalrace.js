/* Pedal Race → "Tantrum Trike". Laps of the courtyard against Minyar.
   Tap LEFT, RIGHT, LEFT, RIGHT to run; the same side twice is a stumble.
   He throws his toys on the track: SWIPE UP to clear them. Finish your
   laps first. He cheats a little when you are winning. */
import { clamp, rand, sfx, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/pedalrace.js';

const build = rig({ id: 'pedalrace', set: 'land', foe: 2.1, hero: 1.7, bar: d => d <= 3 ? 3 : 4, won: 'You win!' }, G => {
  const { A, H, hero, foe } = G, LAP = 30, CZ = -1.55, RX = Math.min(4.6, A.bounds(CZ) * .86), RZ = Math.min(3.3, G.HZ - CZ - .15), trike = A.prop('trike', { s: 1.0 }), pads = H.pads('Left', 'Right'), toys = [];
  let s = 0, v = 0, b = 0, bv = 0, last = 0, drop = 2.6, ahead = true, lap = 0, blap = 0, told = false, stun = 0; const swipe = new Map(); const need = 2.2 + .36 * G.d;           // taps a second that match him
  const line = A.mark('lane', { x: 0, z: CZ + RZ, w: 1.7, len: .5, c: GOLD, hold: true, a: .9 }); line.p = 1; const at = (u, k = 1) => { const a = u / LAP * 6.2832; return { x: Math.sin(a) * RX * k, z: CZ + Math.cos(a) * RZ * k, f: Math.atan2(Math.cos(a) * RX, -Math.sin(a) * RZ) }; };
  hero.lock = foe.lock = true; const place = (a, u, k) => { const p = at(u, k); a.x = p.x; a.z = p.z; a.face = p.f; }; place(hero, 0, 1); place(foe, 1.2, .62); hero.turn = hero.face; foe.turn = foe.face; A.jump({ x: 2, y: -5, z: -4, ly: .5 }); A.cam({ y: .6, z: .2 }, 1.4);
  const pedal = side => { if (stun > 0) return; pads.tap(side < 0 ? 0 : 1); if (side === last) { v *= .72; S.bad(); hero.sway = .12; A.after(.25, () => { hero.sway = 0; }); return; } last = side; v += 1.32; S.pedal(); buzz(6); hero.thump(-2.4); A.dust(hero, 2, 2, .3); pads.on(side < 0 ? 0 : 1, false); pads.on(side < 0 ? 1 : 0, true); };
  const jump = () => { if (stun <= 0) G.jump(1.35, .60); };
  function toy() { const u = s + v * 1.25 + LAP * .10 + rand(0, 3); if (toys.some(t => Math.abs(t.u - u) < 7)) return; const p = at(u), q = A.prop('bomb', { s: .95, rim: RED, rimK: .9 }), a = foe.at; toys.push({ u, q, m: A.mark('circle', { x: p.x, z: p.z, r: .8, c: RED, hold: true }), t: 0, a, p }); foe.play('spit', 1.5); S.whoosh(); if (!told) { told = true; H.tip('Swipe up to jump his toys'); A.after(4, () => H.tip('')); } }
  const done = t => { t.m.kill(); A.drop(t.q); toys.splice(toys.indexOf(t), 1); };
  return { run() { G.state = 'race'; H.tip('Left, right, left, right!'); pads.on(0); v = 3; }, over(won) { pads.hide(); toys.slice().forEach(done); line.kill(); hero.sway = 0; if (won) { const y = foe.y; A.tween(.4, p => { trike.position.y = y - .62 + p * 2; trike.rotation.z = p * 3; trike.scale.setScalar(1 - p); }); } }, api: { pedal, jump }, s: () => ({ s, v, b, bv, last, toys, need, LAP, air: G.airborne }),
    tick(dt, raw, live) {
      if (live) {
        stun = Math.max(0, stun - dt); v *= Math.exp(-dt * 1.32); s += v * dt; const gap = s - b; let tv = need * clamp(1 + gap * .012, .86, 1.10); if (blap + 1 >= G.N && gap < 0) tv *= .97; bv += (tv - bv) * Math.min(1, dt * 1.6); b += bv * dt;
        if (s >= (lap + 1) * LAP) { lap++; A.emit({ k: 'ring', x: hero.x, y: .6, z: hero.z, s: .5, s1: 3, life: .5, c: GOLD }); const l = G.N - lap; if (G.score(1, { at: foe.at, big: .8 })) return; H.call(l === 1 ? 'Last lap!' : l + ' laps left', 'gold'); }
        if (b >= (blap + 1) * LAP) { blap++; if (blap >= G.N) { H.call('He wins!', 'bad'); return G.lose(); } }
        if ((gap > 0) !== ahead && Math.abs(gap) > .6) { ahead = gap > 0; if (A.time > 3) { A.text(hero.at, ahead ? 'You take the lead!' : 'He passes!', ahead ? 'good' : 'bad'); ahead ? S.combo() : sfx(G.ctx.foe.sfx, .3); } }
        drop -= dt; if (drop <= 0) { drop = G.mix(4.8, 1.9) * rand(.8, 1.25); toy(); }
        for (const t of toys.slice()) { if (t.t < 1) continue; if (Math.abs(t.u - s) < Math.min(.5, .12 + v * .07) && hero.y < .42) { done(t); const at = { x: hero.x, y: .4, z: hero.z }; S.bomb(); A.burst(at, { k: 'glow', n: 8, v: 4, s: .7, life: .3, c: 0xff8a3a }); A.debris(at, 5, 5); G.hurt(); v *= .25; stun = .35; } else if (s > t.u + 1.2) { S.ropePass(); A.text(hero.at, 'Clear!', 'good'); done(t); } }
      }
      if (G.over) return; place(hero, s, 1); place(foe, b, .62); hero.vx = 0; const run = Math.min(1, v / 5); hero.ph += dt * (6 + v * 1.6); if (!G.airborne) hero.y = Math.abs(Math.sin(hero.ph)) * .16 * run; foe.y = .64; foe.tilt = -.08; hero.tilt = -.10 * run; const sh = 1 + .02 * Math.sin(A.time * 40);
      trike.position.set(foe.x, .0 + .02 * Math.sin(A.time * 31), foe.z); trike.rotation.set(0, foe.turn, .05 * Math.sin(A.time * 6)); trike.scale.setScalar(sh); if (Math.random() < dt * 16) { A.dust(foe, 1, 1.6, .3); if (v > 4) A.dust(hero, 1, 1.6, .3); }
      for (const t of toys) { t.t = Math.min(1, t.t + dt * 1.7); const e = t.t; t.q.position.set(t.a.x + (t.p.x - t.a.x) * e, .5 + t.a.y * (1 - e) + Math.sin(Math.PI * e) * 2, t.a.z + (t.p.z - t.a.z) * e); t.q.rotation.y += dt * 3; if (e >= 1) A.dot({ k: 'flare', x: t.p.x + .2, y: 1.25, z: t.p.z, s: .45 + .1 * Math.sin(A.time * 30), c: 0xffb040 }); }
    },
    input: { multi: true, down(e) { swipe.set(e.pointerId, [e.clientX, e.clientY]); const r = A.root.getBoundingClientRect(); pedal(e.clientX < r.left + r.width / 2 ? -1 : 1); }, move(e) { const q = swipe.get(e.pointerId); if (q && q[1] - e.clientY > 34 && q[1] - e.clientY > Math.abs(e.clientX - q[0])) { swipe.delete(e.pointerId); jump(); } }, up(e) { swipe.delete(e.pointerId); }, keys(k, on) { if (!on) return; if (k === 'ArrowLeft' || k === 'a') pedal(-1); if (k === 'ArrowRight' || k === 'd') pedal(1); if (k === 'ArrowUp' || k === ' ' || k === 'w') jump(); } } };
});
export default duel({ id: 'pedalrace', name: 'Tantrum Trike', icon: '🚲', more: true, howto: 'Tap LEFT, RIGHT, LEFT, RIGHT to race. SWIPE UP to jump the toys he throws!', star3: 'Win without hitting a toy', build, flat });
