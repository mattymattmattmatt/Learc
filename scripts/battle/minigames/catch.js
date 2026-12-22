/* Star Catch → "Egg Storm". Cliggy's painted eggs rain on the court.
   Run under the teal rings and catch them on your back; stay out of the
   red ones, those are bombs. With three or more aboard, TAP to hurl the
   lot back. A bomb costs a heart and every egg you carry. */
import { clamp, rand, sfx, S } from '../util.js';
import { duel, rig, runner, GOLD, RED, TEAL } from './live.js';
import flat from './flat/catch.js';

const build = rig({ id: 'catch', set: 'land', foe: 3.4, hero: 1.8, bar: (d, k) => 12 + Math.round(6 * k), action: 'Throw' }, G => {
  const { A, H, hero, foe } = G, air = [], pack = []; let next = .3, wx = 0, told = 0, thrown = 0; G.set(foe, 0, -4.7); hero.speed = 11; A.jump({ x: 3, y: -5.4, z: -5, ly: 1.4 }); A.cam({}, 1.5);
  const run = runner(A, hero, { zNear: G.HZ, zFar: -2.6, speed: 11, onTap: () => { if (G.live && !G.over && pack.length > 2) hurl(); } });
  function toss(bomb, x, z) { const T = G.mix(1.95, 1.3), m = A.mark('circle', { x, z, r: bomb ? 1.15 : .8, life: T, c: bomb ? RED : TEAL }), p = A.prop(bomb ? 'bomb' : 'egg', { s: bomb ? .85 : .72, rim: bomb ? RED : 0, rimK: bomb ? .9 : 0 }); air.push({ bomb, x, z, x0: foe.x, y0: foe.h * .8, z0: foe.z + .8, t: 0, T, p, m, v: rand(3, 7), up: rand(2.6, 3.8) }); }
  function volley() {
    const zF = -2.2, spot = () => { const z = rand(zF, G.HZ - .1), b = A.bounds(z) - .3; return [rand(-b, b), z]; }; foe.play('spit', 1.4); S.flap(); const n = 1 + (Math.random() < .35 + .4 * G.k ? 1 : 0); for (let i = 0; i < n; i++) toss(false, ...spot());
    if (told > 1 && Math.random() < .42 + .4 * G.k) { const a = Math.random() < .5 ? [clamp(hero.x + rand(-.5, .5), -2.4, 2.4), hero.z] : spot(); toss(true, ...a); if (Math.random() < G.k * .8) toss(true, ...spot()); } told++;
  }
  async function hurl() {
    const n = pack.length; if (n < 3) return; const eggs = pack.splice(0); thrown++; H.tip(''); hero.play('lunge', 1.7); S.swipe();
    for (const [i, e] of eggs.entries()) { const a = e.position.clone(); A.after(i * .09, () => { if (G.over) return A.drop(e); A.tween(.3, p => { const b = foe.at; e.position.set(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p + Math.sin(Math.PI * p) * 1.6, a.z + (b.z + .6 - a.z) * p); e.rotation.x += .5; if (p === 1) { A.burst(e.position, { k: 'smoke', n: 5, v: 3, s: .3, s1: .7, life: .4, c: 0xffe39a, a: .8, add: 1 }); A.drop(e); if (!G.over) G.score(1, { big: i === eggs.length - 1 ? 1.4 : .7, text: i === eggs.length - 1 ? (n > 4 ? 'Full basket!' : 'Splat!') : '' }); } }); }); }
  }
  return { off: run.off, act: hurl, run() { G.state = 'fight'; H.tip('Drag to run under the eggs'); }, over() { run.free = false; air.splice(0).forEach(e => { A.drop(e.p); e.m.kill(); }); pack.splice(0).forEach(e => A.drop(e)); }, api: { put: run.put, hurl }, s: () => ({ air, pack: pack.length }),
    tick(dt, raw, live) {
      run.update(); if (!live) return; wx += dt * .9; foe.tx = Math.sin(wx) * Math.min(2.4, A.bounds(-4.7) - 1.2); foe.tz = -4.7; foe.speed = 3; foe.face = Math.sin(wx * 2) * .25; hero.lookAt(foe.x, foe.z);
      next -= dt; if (next <= 0) { next = G.mix(1.25, .72) * rand(.8, 1.2); volley(); }
      for (let i = air.length - 1; i >= 0; i--) {
        const e = air[i]; e.t += dt; const p = Math.min(1, e.t / e.T), y = e.y0 * (1 - p) + 4 * e.up * p * (1 - p); e.p.position.set(e.x0 + (e.x - e.x0) * p, y + .4, e.z0 + (e.z - e.z0) * p); e.p.rotation.x += dt * e.v; e.p.rotation.z += dt * 2; if (e.bomb) A.dot({ k: 'flare', x: e.p.position.x, y: e.p.position.y + .7, z: e.p.position.z, s: .5, c: 0xffb040 });
        const d = Math.hypot(hero.x - e.x, hero.z - e.z); if (!e.bomb && p > .86 && d < 1.0 && y < hero.h + 1.2) { e.m.kill(); air.splice(i, 1); if (pack.length >= 6) { A.drop(e.p); continue; } pack.push(e.p); e.p.rotation.set(0, 0, 0); S.starCatch(); hero.thump(-4); A.burst(hero.at, { k: 'spark', n: 7, v: 4, s: .25, life: .35, c: TEAL }); if (pack.length === 3 && thrown < 2) H.tip('Tap to throw them back!'); continue; }
        if (p >= 1) { air.splice(i, 1); A.drop(e.p); const at = { x: e.x, y: .1, z: e.z }; if (e.bomb) { S.bomb(); A.burst(at, { k: 'glow', n: 9, v: 4, s: .9, life: .35, c: 0xff8a3a }); A.burst(at, { k: 'smoke', n: 9, v: 4, s: .6, s1: 1.4, life: .8, c: 0x4a4038, a: .7, add: 1, flat: 1 }); for (let j = 0; j < 4; j++) A.flame(e.x + rand(-.6, .6), .1, e.z + rand(-.4, .4), 1.2); A.debris(at, 7, 6); A.shake(.5); A.mark('scorch', { x: e.x, z: e.z, r: 1, life: 2.4, out: 1 }); if (d < 1.2) { if (G.hurt()) pack.splice(0).forEach(q => A.drop(q)); if (G.over) return; } } else { S.orbPop(); A.burst(at, { k: 'smoke', n: 6, v: 3, s: .25, s1: .6, life: .5, c: 0xffd76a, a: .8, add: 1, flat: 1 }); } }
      }
      pack.forEach((e, i) => { const w = Math.sin(A.time * 5 + i) * .03 * i - hero.vx * .012 * i; e.position.set(hero.x + w * 1.6, hero.y + hero.h * .86 + .42 + i * .60, hero.z - hero.vz * .01 * i); e.rotation.set(0, i, w); e.scale.setScalar(.62); }); H.meter(pack.length / 3);
    } };
});
export default duel({ id: 'catch', name: 'Egg Storm', icon: '🧺', more: true, howto: 'DRAG to run under the eggs and dodge the bombs. Carry three or more, then TAP to throw them back!', star3: 'Never get caught in a blast', build, flat });
