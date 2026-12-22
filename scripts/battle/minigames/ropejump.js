/* Rope-a-Demon in the arena: a burning rope swings under your feet. TAP to
   hop it each time it sweeps the ground. It gets faster every fourth pass. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED } from './live.js';
import flat from './flat/ropejump.js';

const FIRE = 0xff7a22, build = rig({ id: 'ropejump', set: 'sea', foe: 3.8, hero: 1.7, hearts: 3, tally: true, won: 'You outlast him!', low: '<div class="tap-pad" role="button">⬆ JUMP</div>' }, G => {
  const { A, H, hero, foe, d } = G, goal = 12 + Math.round(d * 1.1), HANG = .46, Z = -.5; let n = 0, period = clamp(1.45 - d * .05, .62, 1.45), phase = rand(.25, .4), air = 0; G.view({ y: -3.2, z: -1.5, ly: .4 }, { x: -4.2, y: -5.8, z: -5.4, ly: .8 }); const PX = Math.min(2.9, G.pane(Z).X * .86), R = 1.55, AY = R + .12, rope = A.rope({ r: .08, c: FIRE, glow: 1.4, n: 34 }), pad = H.$('.tap-pad'), posts = [-1, 1].map(s => { const p = A.prop('obelisk', { s: .62 }); p.position.set(s * PX, 0, Z); return p; });
  G.set(hero, 0, Z); G.set(foe, 0, -4.2); hero.lock = foe.lock = true; hero.lookAt(0, 9); hero.turn = hero.face; foe.lookAt(0, 9); const tally = () => H.tally(`<b>${n}</b>/${goal} jumps`); tally(); H.tip('Jump as the rope sweeps your feet!');
  function jump() { if (air > 0) return; air = HANG; S.ropeJump(); buzz(10); hero.thump(4); A.dust(hero, 5, 2.4, .4); pad.classList.add('mash'); G.after(.1, () => pad.classList.remove('mash')); }
  return { over() { rope.visible = false; hero.y = Math.max(0, hero.y); posts.forEach(p => A.tween(.4, q => { p.position.y = -2.4 * q; })); }, s: () => ({ phase, period, air, n, goal }),
    tick(dt, live) {
      if (live) {
        const was = air; if (air > 0) air = Math.max(0, air - dt); if (was > 0 && air === 0) hero.thump(-5); phase += dt / period; if (phase >= 1) { phase -= 1;
          if (air > 0) { n++; tally(); S.ropePass(); buzz(12); A.emit({ k: 'ring', x: 0, y: .3, z: Z + .3, s: .4, s1: 1.8, life: .3, c: GOLD }); foe.thump(4); if (n % 4 === 0) { period = Math.max(.5, period * .9); H.call('Faster!', 'gold'); foe.play('roar', 1.6); } if (n >= goal) return G.win(G.hp >= 3 ? 3 : 2); }
          else { S.hit(); for (let i = 0; i < 6; i++) A.flame(rand(-.6, .6), .1, Z + rand(-.2, .4), 1.1, FIRE); if (G.hurt('Tripped!')) return; } }
      }
      if (G.over) return; hero.y = air > 0 ? Math.sin(Math.PI * (1 - air / HANG)) * 1.25 : 0; const th = phase * Math.PI * 2, c = Math.cos(th), s = Math.sin(th); rope.set(p => { const b = Math.sin(Math.PI * p) ** .55, q = 1.45; return { x: -PX + 2 * PX * p, y: q + (AY - R * c - q) * b, z: Z + .02 - R * .85 * s * b }; });
      for (let i = 0; i < 5; i++) if (Math.random() < dt * 34) { const p = rand(.08, .92), b = Math.sin(Math.PI * p) ** .55; A.flame(-PX + 2 * PX * p, 1.45 + (AY - R * c - 1.45) * b - .15, Z - R * .85 * s * b, .7, FIRE); } A.pool(0, 0, Z - R * .85 * s, 3.4, FIRE, .5 + .7 * Math.max(0, c)); foe.sway = .08; foe.face = .2 * s; if (phase > .72 && live) A.dot({ k: 'ring', x: 0, y: .12, z: Z + .3, s: .5 + (1 - phase) * 2.2, c: phase > .86 ? GOLD : RED, a: .7 });
    },
    input: { multi: true, down: jump, keys(k, on) { if (on && [' ', 'Enter', 'ArrowUp', 'w'].includes(k)) jump(); } } };
});
export default duel({ id: 'ropejump', build, flat });
