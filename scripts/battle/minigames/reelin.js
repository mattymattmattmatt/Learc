/* Reel It In → "Hook, Line and Snapper". He IS the catch.
   TOUCH to reel him in; let go to rest the line. While you hold, slide
   your finger AGAINST the way he runs: he tires and the line stays easy.
   When he thrashes red, stop reeling or the line snaps. */
import { clamp, rand, sfx, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/reelin.js';

const build = rig({ id: 'reelin', set: 'sea', foe: 3.3, hero: 1.8, bar: d => d <= 4 ? 3 : 4 }, G => {
  const { A, H, hero, foe } = G, line = A.rope({ r: .032, c: 0xf2e6c8, glow: .25 }), hook = A.prop('hook', { s: .8 }), g = H.gauge('Line'), arrow = A.prop('arrow', { s: .7, tint: 0x57e6d2, rim: TEAL }); let D = .85, T = 0, hold = false, lean = 0, sx = 0, dir = 1, turn = 1.2, rage = 0, calm = 2.6, ratchet = 0;
  const zOf = d => -.3 - d * 5.6, X = () => Math.min(3, A.bounds(foe.z) * .7); foe.lock = hero.lock = true; const HZ = G.HZ - .45; G.set(hero, 0, HZ); hero.lock = true; G.set(foe, 0, zOf(D)); foe.lock = true; arrow.visible = false; A.jump({ x: 3.6, y: -5.6, z: -5, ly: .6 }); A.cam({ y: -2.4, z: -1.8, ly: .4 }, 1.6);
  async function land() { G.state = 'busy'; g.show(false); hold = false; arrow.visible = false; H.call('Got him!', 'gold'); S.reelLand(); hero.play('lunge', 1.8); await G.leap(hero, foe.x * .6, foe.z + 2, .18, .7); if (G.score(1, { text: 'Landed!', big: 1.5 })) return; await G.pass(.3); G.leap(hero, 0, HZ, .3, .8).then(() => { hero.lock = true; }); foe.play('roar'); sfx(G.ctx.foe.sfx, .35); await G.leap(foe, 0, zOf(.88), .6, 1.6); foe.lock = true; D = .88; T = 0; rage = 0; calm = rand(1.4, 2.4); G.state = 'fight'; g.show(true); }
  async function snap(t) { G.state = 'busy'; line.visible = hook.visible = false; arrow.visible = false; S.linkSnap ? S.linkSnap() : S.bad(); A.burst({ x: (hero.x + foe.x) / 2, y: 1.2, z: (hero.z + foe.z) / 2 }, { k: 'spark', n: 14, v: 6, s: .3, life: .5, c: 0xfff0c8 }); foe.play('lunge', 1.4); const x = foe.x, z = foe.z; await G.leap(foe, hero.x, hero.z - 1.9, .2, .5); G.hurt(t); await G.pass(.2); await G.leap(foe, x, Math.min(z, zOf(.6)), .35, 1); foe.lock = true; D = Math.max(.6, D); T = 0; rage = 0; calm = 2; if (G.over) return; line.visible = hook.visible = true; G.state = 'fight'; }
  return { run() { G.state = 'fight'; g.show(true); H.tip('Hold to reel him in'); A.after(4, () => { if (!G.over) H.tip('Slide against his run'); }); A.after(9, () => H.tip('')); }, over() { g.show(false); line.visible = false; hook.visible = arrow.visible = false; hero.tilt = 0; }, api: { hold(v) { hold = v; }, lean(v) { lean = v; } }, s: () => ({ D, T, dir, rage, hold, lean }),
    tick(dt, raw, live) {
      if (live && G.state === 'fight') {
        const L = clamp(lean + G.axis().x, -1, 1), good = L * dir < -.28, k = G.k; turn -= dt; if (turn <= 0) { turn = rand(1.3, 2.4) * G.mix(1, .72); dir = -dir; S.whoosh(); }
        if (rage > 0) { rage -= dt; if (rage <= 0) { calm = rand(2.2, 3.6) * G.mix(1, .7); foe.rim(0x9a3cff, .8); foe.rimK = .8; } } else { calm -= dt; if (calm <= 0) { rage = G.mix(.9, 1.4) + .45; foe.rimK = 0; foe.rim(RED, 1.9); foe.play('roar', 1.1); S.bossWarn(); H.call('Let go!', 'bad'); } }
        const wild = rage > 0 && rage < G.mix(.9, 1.4); if (hold) { T += dt * (wild ? 1.25 : good ? .06 : G.mix(.34, .52)); D -= dt * (wild ? 0 : good ? .30 : .12); ratchet -= dt; if (ratchet <= 0) { ratchet = good ? .11 : .2; S.reelTick(); } } else { T -= dt * .75; D += dt * G.mix(.05, .10); } T = Math.max(0, T); g.set(T, T > .62 || wild && hold); arrow.visible = hold && !good && !wild;
        if (T >= 1) snap('The line snaps!'); else if (D > 1.06) { D = 1; snap('He breaks loose!'); } else if (D <= 0) land(); hero.crouch = hold ? .5 : .1; hero.tilt += ((hold ? L * .35 : 0) - hero.tilt || 0) * Math.min(1, dt * 9); if (hold && Math.random() < dt * 12) A.dust(foe, 1, 2.4, .4);
        const e = 1 - Math.exp(-dt * 3.4); foe.x += (dir * X() - foe.x) * e * (hold && good ? .45 : .8); foe.z += (zOf(D) - foe.z) * Math.min(1, dt * 8); foe.lookAt(hero.x + dir * -1.5, hero.z); foe.tilt = Math.sin(A.time * (wild ? 34 : 9)) * (wild ? .12 : .035);
      }
      if (G.over) return; hero.lookAt(foe.x, foe.z); arrow.position.set(hero.x - dir * 1.15, 1.5 + .1 * Math.sin(A.time * 8), hero.z); arrow.rotation.z = dir * Math.PI / 2; const a = hero.at, b = foe.at; a.y += .45; b.y = foe.y + foe.h * .45; b.z += .9; const s = (1 - T) * (hold ? .35 : 1.1), v = T * .05; line.set(p => ({ x: a.x + (b.x - a.x) * p + v * Math.sin(p * 30 + A.time * 90), y: a.y + (b.y + .55 - a.y) * p - Math.sin(Math.PI * p) * s, z: a.z - .5 + (b.z - a.z + .5) * p })); line.tint(T > .62 ? 0xff7a50 : 0xf2e6c8); hook.position.set(b.x, b.y, b.z); hook.rotation.set(0, 0, Math.sin(A.time * 5) * .2);
    },
    input: { down(e) { hold = true; sx = e.clientX; lean = 0; }, move(e) { lean = clamp((e.clientX - sx) / (Math.min(A.W, A.H) * .16), -1, 1); if (Math.abs(e.clientX - sx) > A.W * .28) sx = e.clientX - Math.sign(e.clientX - sx) * A.W * .28; }, up() { hold = false; lean = 0; }, keys(k, on) { if (k === ' ' || k === 'Enter' || k === 'ArrowDown') hold = on; } } };
});
export default duel({ id: 'reelin', name: 'Hook, Line and Snapper', icon: '🎣', more: true, howto: 'HOLD to reel him in and slide AGAINST his run. When he thrashes red, let go or the line snaps!', star3: 'Never lose the line', build, flat });
