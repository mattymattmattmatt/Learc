/* Rope Jump → "Rope-a-Demon". Demonder whirls a burning rope round the
   court. When it runs LOW and orange, TAP to jump it. When it runs HIGH
   and blue, SWIPE DOWN to duck. It quickens as it goes. Clear the set and
   he staggers: TAP to knock him flying. */
import { clamp, rand, sfx, S } from '../util.js';
import { duel, rig, GOLD } from './live.js';
import flat from './flat/ropejump.js';

const LOW = 0xff7a22, HIGH = 0x46b8ff;
const build = rig({ id: 'ropejump', set: 'sea', foe: 3.6, hero: 1.9, bar: d => d <= 4 ? 3 : 4, won: 'Knockout!' }, G => {
  const { A, H, hero, foe } = G, FZ = -2.6, HZ = G.HZ - .3, R = HZ - FZ + 1.3, rope = A.rope({ r: .075, c: LOW, glow: 1.4, n: 30 }); let a = 2.2, w = 0, dir = 1, high = false, y = .25, n = 0, set = 0, duck = 0, hint = '', q0 = 0, sy = 0, sx = 0, used = false, taught = 0;
  G.set(foe, 0, FZ); foe.lock = true; G.set(hero, 0, HZ); hero.lock = true; G.face(); hero.turn = hero.face; A.jump({ x: -4.2, y: -5.8, z: -5.4, ly: .8 }); A.cam({ y: -2.4, z: -1.6, ly: .4 }, 1.6); const base = () => G.mix(2.5, 3.9);
  async function round() { set++; n = 4 + Math.round(3 * G.k) + (G.N - G.left); G.state = 'swing'; high = false; a = Math.PI; w = base(); dir = 1; rope.visible = true; H.tip('Tap to jump'); foe.lookAt(0, HZ); }
  async function stagger() { G.state = 'open'; w *= .2; foe.sway = .22; foe.rimK = 0; foe.rim(GOLD, 1.6); H.call('He staggers!', 'gold'); H.tip('Tap to strike!'); S.drawSignal(); const id = set; await G.pass(G.mix(2.0, 1.2)); if (G.state === 'open' && id === set) { H.call('Too slow', 'bad'); foe.sway = 0; foe.rim(0x9a3cff, .8); foe.rimK = .8; round(); } }
  async function strike() { G.state = 'busy'; H.tip(''); rope.visible = false; foe.sway = 0; S.swipe(); hero.play('lunge', 1.8); await G.leap(hero, 0, FZ + 1.8, .17, .9); foe.rim(0x9a3cff, .8); foe.rimK = .8; if (G.score(1, { text: 'Down he goes!', big: 1.6 })) return; foe.play('fall', 1.6); await G.pass(.4); await G.leap(hero, 0, HZ, .3, 1.1); hero.lock = true; foe.calmDown(); foe.play('roar'); sfx(G.ctx.foe.sfx, .35); await G.pass(.5); round(); }
  const jump = () => { if (G.state === 'open') return strike(); if (G.state === 'swing' && duck <= 0) G.jump(1.7, .54); }, crouch = () => { if (G.state === 'swing' && !G.airborne && duck <= 0) { duck = .56; S.whoosh(); hero.thump(-6); G.dust(hero); } };
  function pass() { const ok = high ? duck > .02 : hero.y > .42; if (!ok) { G.hurt(high ? 'Duck!' : 'Tripped!'); } else { S.ropePass(); n--; A.emit({ k: 'ring', x: 0, y: .6, z: HZ, s: .4, s1: 1.7, life: .3, c: high ? HIGH : LOW }); if (A.time - G.air < .22) A.text(hero.at, 'Just in time!', 'good'); w = Math.min(base() * 1.55, w * 1.045); } if (n <= 0 && !G.over) stagger(); }
  function back() { const p = set === 1 && taught < 1 ? (n < 3 ? 1 : 0) : .22 + .34 * G.k; high = Math.random() < p; if (high && taught < 2) { taught++; H.tip('Swipe down to duck'); } else if (!high) H.tip(''); S.ropeJump ? S.whoosh() : 0; foe.thump(3); if (G.d > 5 && set > 1 && Math.random() < .28) { dir = -dir; a = Math.PI - dir * .05; foe.play('hop'); } }
  return { run: round, over() { rope.visible = false; hero.crouch = 0; }, api: { jump, crouch }, s: () => ({ a, w: w * dir, high, n, air: G.airborne, duck }),
    tick(dt, raw, live) {
      if (live && G.state === 'swing') { const p = a; a += w * dir * dt; const wrap = v => Math.atan2(Math.sin(v), Math.cos(v)), u = wrap(p), v = wrap(a); if (Math.sign(u) !== Math.sign(v) && Math.abs(v) < 1) pass(); else if (Math.sign(u) !== Math.sign(v) && Math.abs(v) > 2) back(); } else if (G.state === 'open') a += w * dir * dt; duck = Math.max(0, duck - dt); hero.crouch += ((duck > 0 ? 1.9 : 0) - hero.crouch) * Math.min(1, dt * 22); y += ((high ? 1.42 : .24) - y) * Math.min(1, dt * 7); if (G.over) return;
      if (G.state === 'swing') { foe.face = foe.turn = a; } const c = high ? HIGH : LOW; rope.tint(c); rope.set(p => { const lag = a - dir * p * p * .32 * Math.min(1, w / 3), r = .5 + p * (R - .5); return { x: Math.sin(lag) * r, y: 1.3 + (y - 1.3) * Math.min(1, p * 1.9) + .05 * Math.sin(p * 14 - A.time * 30), z: FZ + Math.cos(lag) * r }; }); if (!rope.visible) return;
      for (let i = 0; i < 4; i++) { const p = rand(.3, 1), lag = a - dir * p * p * .32, r = .5 + p * (R - .5), X = Math.sin(lag) * r, Z = FZ + Math.cos(lag) * r; if (Math.random() < dt * 34) { if (high) A.emit({ k: 'glow', x: X, y: y + rand(-.1, .1), z: Z, vy: rand(.3, 1.2), s: .34, s1: .05, life: .35, c }); else A.flame(X, y - .1, Z, .75, c); } } const T = a - dir * .32; A.pool(Math.sin(T) * R * .8, 0, FZ + Math.cos(T) * R * .8, 2.4, c, 1); A.pool(Math.sin(a) * R * .4, 0, FZ + Math.cos(a) * R * .4, 1.8, c, .8);
    },
    input: { down(e) { sx = e.clientX; sy = e.clientY; used = false; if (G.state === 'open') { used = true; strike(); } }, move(e) { if (used) return; const y = e.clientY - sy; if (y > 26) { used = true; crouch(); } else if (y < -26) { used = true; jump(); } }, up() { if (!used) jump(); }, keys(k, on) { if (!on) return; if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'Enter') jump(); if (k === 'ArrowDown' || k === 's') crouch(); } } };
});
export default duel({ id: 'ropejump', name: 'Rope-a-Demon', icon: '🪢', more: true, howto: 'TAP to jump the LOW orange rope. SWIPE DOWN to duck the HIGH blue one. When he staggers, TAP to strike!', star3: 'Never touch the rope', build, flat });
