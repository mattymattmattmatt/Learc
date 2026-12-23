/* Log Roll in the arena: you look down the length of a floating log. He runs
   on the far end and spins it left or right under your feet; TAP ◀ / ▶ to run
   back to the top, and stay on till time is up. Then it is his turn to swim. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/balance.js';

const build = rig({ id: 'balance', set: 'land', foe: 2.9, hero: 1.35, time: true, won: 'Splash! Spell broken!', low: '<div class="lr-pad"><div class="lr-half" role="button">◀ RUN</div><div class="lr-half" role="button">RUN ▶</div></div>' }, G => {
  const { A, H, hero, foe, d } = G, { THREE } = A, TIME = 14, IMP = .34, DAMP = 2, LEAN = .55, FORCE = Math.min(1.4, .5 + d * .10), HOLD = () => Math.max(.9, rand(1.5, 2.6) - d * .07), WARN = .5, R = .92, CY = .02, ARC = .98, ZN = 1.75, ZF = -5.3, HZ = .55, FZ = -4.2, pads = [...A.root.querySelectorAll('.lr-half')], b = G.box('log'), log = A.prop('log', { s: 1 });
  A.sheet('water'); log.scale.set((ZN - ZF) / b.w, 2 * R / b.h, 2 * R / b.h);
  /* brass studs, so the eye can see which way it turns */
  const geo = new THREE.SphereGeometry(.085, 10, 8), mat = new THREE.MeshStandardMaterial({ color: 0xf0b64a, metalness: .85, roughness: .3, emissive: 0x5a3408, emissiveIntensity: .6 }), rows = [1.35, .1, -1.15, -2.4, -3.2], studs = new THREE.InstancedMesh(geo, mat, rows.length * 7), m4 = new THREE.Matrix4(); studs.castShadow = true; studs.frustumCulled = false; A.scene.add(studs); (A.trash ||= []).push(geo, mat, studs); rows.forEach((z, i) => { for (let k = 0; k < 7; k++) { const a = (k + (i % 2) * .5) / 7 * 6.2832; studs.setMatrixAt(i * 7 + k, m4.makeTranslation(Math.sin(a) * R * .99, Math.cos(a) * R * .99, z)); } });
  const sign = A.prop('arrow', { s: .62, tint: 0x2fb7a8, rim: TEAL, rimK: .9, shadow: false });
  let p = 0, vel = 0, left = TIME, clean = true, spin = 0, want = 0, dir = Math.random() < .5 ? -1 : 1, hold = .5, warn = WARN, roll = 0, feet = 0, bob = 0, tip = 0, hot = false;
  G.set(hero, 0, HZ, CY + R); G.set(foe, 0, FZ, CY + R); hero.lock = foe.lock = true; hero.face = hero.turn = Math.PI; foe.face = foe.turn = 0; G.view({ y: -2.5, z: -1.3, ly: .2 }, { x: 4.4, y: -5.8, z: -4.8, ly: .8 }); H.tip('Run against the roll!');
  const splash = (x, z, n, k = 1) => { for (let i = 0; i < n; i++) A.emit({ k: 'glow', x: x + rand(-.4, .4) * k, y: .1, z: z + rand(-.4, .4) * k, vx: rand(-2.2, 2.2) * k, vy: rand(2, 5) * k, s: rand(.10, .24), life: rand(.4, .8), c: 0xd8fbff, g: -12, a: .9, add: .4 }); };
  const push = q => { vel += q * IMP; S.logRoll(); buzz(10); const e = pads[q < 0 ? 0 : 1]; e.classList.add('hit'); A.after(.09, () => e.classList.remove('hit')); hero.thump(-3); feet += 1.4; tip = q; splash(hero.x + q * .3, HZ, 2, .5); };
  /* stand a body on the log at angle a from the top */
  const stand = (a, q, z, hop = 0) => { a.x = Math.sin(q) * (R + hop); a.z = z; a.y = CY + bob + Math.cos(q) * R + hop; }, turnLog = () => { log.position.set(0, CY + bob, (ZN + ZF) / 2); log.rotation.set(roll, Math.PI / 2, 0, 'YXZ'); studs.position.set(0, CY + bob, 0); studs.rotation.z = -roll; };
  return { over() { sign.visible = false; }, s: () => ({ p, vel, slope: spin, dir, warn }),
    /* he loses his footing at last, goes under, and comes up himself again */
    async end() {
      foe.play('ouch', .7); let y0 = foe.y; hero.face = Math.PI * 2; hero.play('cheer'); const w = -dir; await A.tween(.75, q => { bob = .05 * Math.sin(A.time * 1.7); roll += .05 * (1 - q); turnLog(); stand(hero, p * ARC * (1 - q), HZ); foe.x = w * 2.2 * q; foe.y = y0 + Math.sin(q * 3.1416) * .9 - q * q * 3.4; foe.tilt = -w * 2.4 * q; });
      S.splash(); buzz(60); A.shake(.5); splash(foe.x, FZ, 30, 1.3); A.emit({ k: 'ring', x: foe.x, y: .1, z: FZ, s: .4, s1: 2.6, life: .7, c: 0xd8fbff }); foe.tilt = 0; await A.tween(.35, () => {}); const x = w * Math.min(2.5, A.bounds(-2.4) * .66); A.cam({ y: -3.2, z: -2.0, ly: .5 }, 2.4);
      await A.tween(.45, q => { foe.x = x; foe.z = -2.4; foe.y = -2.2 + 1.75 * (1 - (1 - q) * (1 - q)); }); splash(x, -2.0, 16); S.good(); foe.play('cheer'); foe.lookAt(0, 6); hero.play('cheer'); await A.tween(1.2, () => { foe.y = -.45 + .06 * Math.sin(A.time * 3); });
    },
    tick(dt, live) {
      if (G.over) { if (G.state === 'lost') { roll += spin * dt * 2; turnLog(); } return; } bob = .05 * Math.sin(A.time * 1.7);
      if (live) {
        left -= dt; H.time(left / TIME); hold -= dt;
        if (hold <= 0) { warn -= dt; want = 0; if (warn <= 0) { warn = WARN; hold = HOLD(); want = dir * rand(.7, 1); foe.thump(-6); S.logRoll(); splash(dir * R, FZ, 8); } else if (warn + dt >= WARN) { if (left < TIME - .6 && Math.random() < .75) dir = -dir; S.bad(); foe.play('hop', 1.3); } }
        spin += (want - spin) * Math.min(1, dt * 4); vel += (spin * FORCE + p * LEAN) * dt; vel *= 1 - DAMP * dt; p += vel * dt; roll += (spin * 3.2) * dt; feet += dt * (4 + Math.abs(spin) * 12); if (Math.abs(p) > .66) clean = false;
        if (Math.abs(p) >= 1) { const w = Math.sign(p); G.over = true; hero.play('fall', 1.4); const x0 = hero.x, y0 = hero.y; A.tween(.5, q => { hero.x = x0 + w * 1.0 * q; hero.y = y0 * (1 - q) - q * .9 + Math.sin(q * 3.14) * .6; hero.tilt = w * (ARC + q); if (q === 1) { S.splash(); buzz(120); splash(hero.x, HZ, 26); A.emit({ k: 'ring', x: hero.x, y: .1, z: HZ, s: .3, s1: 2, life: .6, c: 0xd8fbff }); hero.tilt = 0; G.over = false; G.lose(); } }); return; }
        if (left <= 0) return G.win(clean ? 3 : 2);
      }
      const run = Math.abs(spin), step = Math.abs(Math.sin(feet)); turnLog(); stand(hero, p * ARC, HZ, step * .07 * (.4 + run)); hero.tilt = p * ARC * .85 + .07 * Math.sin(feet) * run; tip *= Math.exp(-dt * 7); hero.face = Math.PI - tip * .7;
      const lean = -.22 * spin; stand(foe, lean, FZ, Math.abs(Math.sin(feet * .8)) * .12 * run); foe.tilt = -lean * .8 + .06 * Math.sin(feet * .8) * run; foe.face = .5 * spin;
      if (run > .25 && Math.random() < dt * 26 * run) { const s = Math.sign(spin); splash(s * R, rand(ZF + .6, ZN - .4), 1, .55); }
      const w = hold <= 0, s = dir; sign.visible = live && (w || run > .2); const pop = w ? 1 + .25 * Math.sin(warn * 30) : 1; sign.scale.setScalar(.62 * pop); sign.mat.color.set(w ? 0xff8a2a : 0x2fb7a8); sign.rotation.z = -s * (Math.PI / 2 + .35); sign.position.set(s * (.55 + .12 * Math.sin(A.time * 8)), CY + R + foe.h + .55, FZ + .4);
      if (!hot && Math.abs(p) > .66) buzz(20); hot = Math.abs(p) > .66; if (hot) { A.dot({ k: 'ring', x: hero.x + Math.sign(p) * .3, y: hero.y + .15, z: HZ + .5, s: .5 + .1 * Math.sin(A.time * 14), c: RED }); if (Math.random() < dt * 12) A.emit({ k: 'spark', x: hero.x, y: hero.y + 1.2, z: HZ, vy: 2.5, s: .22, life: .3, c: 0x9fe8ff }); }
    },
    input: { multi: true, down(e) { const r = A.root.getBoundingClientRect(); push(e.clientX < r.left + r.width / 2 ? -1 : 1); }, keys(k, on) { if (!on) return; if (k === 'ArrowLeft' || k === 'a') push(-1); if (k === 'ArrowRight' || k === 'd') push(1); } } };
});
export default duel({ id: 'balance', build, flat });
