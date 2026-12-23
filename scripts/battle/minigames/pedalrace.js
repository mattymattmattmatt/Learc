/* Tantrum Trike Race in the arena: hammer LEFT, RIGHT, LEFT, RIGHT and beat
   Minyar's trike to the flag. The same pedal twice is a stumble. */
import { clamp, buzz, S } from '../util.js';
import { duel, rig, GOLD } from './live.js';
import flat from './flat/pedalrace.js';

const build = rig({ id: 'pedalrace', set: 'land', foe: 1.9, hero: 1.25, tally: true, won: 'First to the flag!', low: '<div class="pr-speedwrap"><span>SPEED</span><div class="pr-speed"><div class="pr-speed-fill"></div></div></div><div class="pr-pedals"><div class="pr-pedal" role="button"><span>◀</span>PEDAL</div><div class="pr-pedal" role="button">PEDAL<span>▶</span></div></div>' }, G => {
  const { A, H, hero, foe, d } = G, D = 160, STEP = 2, cpu = clamp(3.4 + d * 1.14, 3.4, 20), HZ = .15, FZ = -2.9, trike = A.prop('trike', { s: .92 }), mine = A.prop('trike', { s: .92, tint: 0x9fe6da, rim: GOLD, rimK: .35 }), pads = [...A.root.querySelectorAll('.pr-pedal')], bar = H.$('.pr-speed-fill'), flags = [], marks = [];
  G.view({ y: -2.9, z: -.6, ly: .2 }, { x: -3.6, y: -5.6, z: -4.6, ly: .6 }); let me = 0, him = 0, sh = 0, sf = 0, disp = 0, last = 0, taps = 0, time = 0, stumble = 0;
  const X = z => Math.min(4.6, G.pane(z).X - .75), LX = { [HZ]: X(HZ), [FZ]: X(FZ) }, at = (u, z) => -LX[z] + clamp(u / D, 0, 1) * LX[z] * 2;
  for (const [z, c] of [[HZ, GOLD], [FZ, 0xff7a4a]]) { const m = A.mark('lane', { x: 0, z, w: 1.35, len: LX[z] * 2 + .8, rot: -Math.PI / 2, c, hold: true, a: .55 }); marks.push(m); const h = A.prop('hoop', { s: .74, rim: c, rimK: .4 }); h.position.set(LX[z], 0, z); h.rotation.y = Math.PI / 2 - .35; flags.push(h); }
  hero.lock = foe.lock = true; hero.face = foe.face = hero.turn = foe.turn = Math.PI / 2 - .25; const tally = () => H.tally(`⚡ <b>${taps}</b>`); tally(); H.tip('Left, right, left, right!');
  function press(p) {
    const b = pads[p < 0 ? 0 : 1]; b.classList.add('hit'); A.after(.09, () => b.classList.remove('hit')); if (p === last) { me = Math.max(0, me - STEP * .8); disp *= .5; stumble = .35; S.bad(); buzz(10); A.text(hero.at, 'Stumble!', 'bad'); return; }
    last = p; taps++; tally(); me += STEP; disp = clamp(disp + .16, 0, 1); S.pedal(); buzz(8); hero.thump(-3); A.dust(hero, 2, 2, .3);
  }
  return { over() { marks.forEach(m => m.kill()); hero.sway = 0; }, s: () => ({ me, him, cpu, D }),
    tick(dt, live) {
      if (live) { time += dt; disp = Math.max(0, disp - 1.1 * dt); bar.style.width = disp * 100 + '%'; let v = cpu; if (me > him + 18) v *= 1.12; else if (him > me + 18) v *= .94; him += v * dt; if (me >= D) { const f = flags[0].position; A.burst({ x: f.x, y: 1.4, z: f.z }, { k: 'spark', n: 24, v: 8, s: .35, life: .6, c: GOLD }); return G.win(him <= D * .7 ? 3 : 2); } if (him >= D) { H.call('He wins the race!', 'bad'); return G.lose(); } if (time >= 60) return me >= him ? G.win(2) : G.lose(); }
      if (G.over) { trike.position.set(foe.x, foe.y - .56, foe.z); trike.rotation.y = foe.turn; if (G.state === 'won') trike.visible = mine.visible = false; else mine.position.set(hero.x, 0, hero.z); return; } stumble = Math.max(0, stumble - dt); sh += (me - sh) * (1 - Math.exp(-dt * 14)); sf = him; const go = clamp(disp * 2, 0, 1); hero.x = at(sh, HZ); hero.z = HZ; hero.ph += dt * (6 + 16 * go); hero.y = .52 + Math.abs(Math.sin(hero.ph)) * .07 * go; mine.position.set(hero.x, .02 * Math.sin(A.time * 29 + 1) * go, HZ); mine.rotation.set(0, hero.turn, hero.sway * .4 * Math.sin(A.time * 20) + .06 * go * Math.sin(hero.ph)); hero.sway = stumble > 0 ? .3 : 0; hero.crouch = -.0; foe.x = at(sf, FZ); foe.z = FZ; foe.y = .56;
      trike.position.set(foe.x, .02 * Math.sin(A.time * 31), FZ); trike.rotation.set(0, foe.turn, live ? .06 * Math.sin(A.time * 8) : 0); if (live && Math.random() < dt * 14) A.dust(foe, 1, 1.6, .3); for (const [i, f] of flags.entries()) A.dot({ k: 'glow', x: f.position.x, y: 1.1, z: f.position.z, s: .9 + .1 * Math.sin(A.time * 5 + i), c: i ? 0xff7a4a : GOLD, a: .5 });
    },
    input: { multi: true, down(e) { const r = A.root.getBoundingClientRect(); press(e.clientX < r.left + r.width / 2 ? -1 : 1); }, keys(k, on) { if (!on) return; if (k === 'ArrowLeft' || k === 'a') press(-1); if (k === 'ArrowRight' || k === 'd') press(1); } } };
});
export default duel({ id: 'pedalrace', build, flat });
