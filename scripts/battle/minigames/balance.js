/* Log Roll → "Log Roll" on the flooded court. You and the Water Wolf share
   one log. He stamps to spin it: the arrow shows which way. HOLD the other
   side of the screen to walk it back and stay on top. When he loses his
   footing, TAP as fast as you can and spin him into the drink. */
import { clamp, rand, sfx, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/balance.js';

const build = rig({ id: 'balance', set: 'land', foe: 3.3, hero: 1.7, bar: (d, k) => 3 + Math.round(1.4 * k), won: 'Spell broken!' }, G => {
  const { A, H, hero, foe } = G, ZL = -1.55, TOP = .98, log = A.prop('log', { s: 1.16 }), arrow = A.prop('arrow', { s: .85, tint: 0xff5a3a, rim: RED, rimK: .8 }), pads = H.pads('Left', 'Right'); A.sheet('water');
  let th = 0, w = 0, push = 0, spin = 0, hand = 0, taps = 0, near = 0; arrow.visible = false; log.position.set(0, .34, ZL); log.rotation.set(0, Math.PI / 2, 0, 'YXZ');
  G.set(hero, 0, .55, TOP); G.set(foe, 0, -3.6, TOP); hero.lock = foe.lock = true; G.face(); hero.turn = hero.face; A.jump({ x: 4.4, y: -6.2, z: -5.2, ly: .8 }); A.cam({ y: -3.2, z: -2.6, ly: .5 }, 1.6);
  const side = () => { const a = G.axis().x; return hand || a; };
  async function rounds() {
    H.tip('Hold a side to lean that way'); await G.pass(.9);
    for (let r = 1; !G.over; r++) {
      const n = 2 + Math.round(rand(0, 1) + 3 * G.k); G.state = 'spin';
      for (let i = 0; i < n; i++) {
        const s = Math.random() < .5 ? -1 : 1, warn = G.mix(.85, .5), hard = G.mix(1.35, 2.5) * rand(.85, 1.15); arrow.visible = true; arrow.userData.s = s; arrow.userData.t = 0; S.bossWarn(); foe.play('slam', .7 / (warn + .2) * .62); foe.crouch = .4; await G.pass(warn);
        push = s * hard; foe.crouch = 0; S.logRoll(); foe.thump(-7); A.shake(.3); wash(foe.z, 8); await G.pass(G.mix(1.0, .8)); push = 0; arrow.visible = false; if (d2() && Math.random() < .5) push = -s * hard * .35; await G.pass(G.mix(.75, .3)); push = 0; while (G.state === 'wet') await G.pass(.1);
      }
      G.state = 'open'; taps = 0; near = 0; foe.sway = .28; foe.rimK = 0; foe.rim(GOLD, 1.5); H.call('He slips!', 'gold'); H.tip('Tap, tap, tap!'); S.drawSignal(); const need = 6 + Math.round(3 * G.k), T = 2.4; let t = 0; while (t < T && taps < need) { await G.pass(.05); t += .05; }
      foe.sway = 0; foe.rim(0x9a3cff, .8); foe.rimK = .8; H.tip(''); if (taps < need) { H.call('He holds on', 'bad'); G.state = 'spin'; await G.pass(.4); continue; }
      G.state = 'dunk'; const s = Math.random() < .5 ? -1 : 1, X = Math.min(2.2, A.bounds(-3.6) * .7) * s; S.swipe(); foe.play('fall', 1.4); await G.leap(foe, X, -3.4, .42, 1.6, -.9); S.splash(); wash(foe.z, 26, X); A.shake(.7); if (G.score(1, { at: { x: X, y: 1, z: -3.2 }, text: 'Dunked!', big: 1.4 })) return; await G.pass(.6); foe.calmDown(); await G.leap(foe, 0, -3.6, .5, 2.2, TOP); foe.play('roar'); sfx(G.ctx.foe.sfx, .35); foe.lock = true;
    }
  }
  const d2 = () => G.d > 5, wash = (z, n, x = 0) => { for (let i = 0; i < n; i++) { const s = Math.random() < .5 ? -1 : 1; A.emit({ k: 'glow', x: x + s * rand(.4, .9), y: .1, z: z + rand(-1, 1), vx: s * rand(.5, 2.5), vy: rand(2, 5.5), s: rand(.10, .26), life: rand(.4, .8), c: 0xd8fbff, g: -12, a: .9, add: .4 }); } };
  async function fall() { G.state = 'wet'; push = 0; const s = Math.sign(th); hero.play('fall', 1.6); await G.leap(hero, s * 1.7, .8, .32, .9, -.7); S.splash(); wash(.8, 22, s * 1.7); G.hurt('Splash!'); await G.pass(.45); hero.calmDown(); th = w = 0; await G.leap(hero, 0, .55, .34, 1.4, TOP); hero.lock = true; hero.tilt = 0; G.state = 'spin'; }
  const tap = () => { if (G.state !== 'open') return; taps++; S.logRoll(); buzz(8); spin += 1.4; near = 1; wash(foe.z, 3); foe.thump(4); hero.thump(-2); };
  return { run: rounds, over(won) { arrow.visible = false; pads.hide(); hero.tilt = foe.tilt = 0; if (won) { A.tween(.5, p => { log.position.y = .34 - 2 * p; }); } }, api: { hold(s) { hand = s; }, tap }, s: () => ({ th, w, push }),
    tick(dt, raw, live) {
      const h = live && G.state !== 'wet' ? side() : 0; pads.on(0, h < 0); pads.on(1, h > 0);
      if (live && G.state === 'spin') { w += (push + th * 1.7 + h * G.mix(3.9, 4.6) - w * 1.5) * dt; th += w * dt; if (Math.abs(th) > 1) fall(); } else if (G.state === 'open' || G.state === 'dunk') { th *= Math.exp(-dt * 5); w = 0; }
      if (G.over) { return; } spin += (w * 1.6 + push * .9) * dt * 2; log.rotation.x += (spin - log.rotation.x) * Math.min(1, dt * 10); const bob = Math.sin(A.time * 1.7) * .035; log.position.y = .34 + bob;
      if (G.state !== 'wet') { hero.x = Math.sin(th * .9) * .72; hero.y = TOP + bob - (1 - Math.cos(th * .9)) * .55; hero.tilt = th * .62; hero.z = .55; } if (G.state === 'spin' || G.state === 'open') { foe.y = TOP + bob; foe.x = Math.sin(A.time * 2.2) * .06; }
      if (Math.abs(w) > .5 && Math.random() < dt * 20) wash(rand(-4, 1), 1);
      if (arrow.visible) { const u = arrow.userData; u.t += dt; const e = Math.min(1, u.t * 7); arrow.position.set(u.s * (.35 + .25 * Math.sin(u.t * 9)), 2.55 + bob, -1.2); arrow.rotation.z = -u.s * Math.PI / 2; arrow.scale.setScalar(.85 * e); }
      if (Math.abs(th) > .55 && live && Math.random() < dt * 14) A.emit({ k: 'spark', x: hero.x + Math.sign(th) * .5, y: hero.y + 1.2, z: hero.z, vy: 2, s: .2, life: .3, c: TEAL });
    },
    input: { multi: true, down(e) { const r = A.root.getBoundingClientRect(); hand = e.clientX < r.left + r.width / 2 ? -1 : 1; pads.tap(hand < 0 ? 0 : 1); tap(); }, up() { hand = 0; }, keys(k, on) { if (on) tap(); } } };
});
export default duel({ id: 'balance', name: 'Log Roll', icon: '🪵', more: true, howto: 'HOLD left or right to lean against the spin. When he slips, TAP fast and dunk him!', star3: 'Never fall in', build, flat });
