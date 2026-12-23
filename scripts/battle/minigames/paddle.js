/* Fin Smash in the arena: slide the log to keep the pearl alive and shatter
   every brick of his wall. Three pearls, and no more. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, TEAL } from './live.js';
import flat from './flat/paddle.js';

const HUE = [0xe0523f, 0xf2b23c, 0x35a8ae, 0x86bf57];
const build = rig({ id: 'paddle', set: 'sea', foe: 3.4, hero: 1.0, tally: true }, G => {
  const { A, H, hero, foe, d } = G, F = G.floor(-5.5, G.HZ + .25, .6), M = 8, cols = 5, rows = clamp(2 + Math.floor(d / 4), 2, 4), pearl = A.prop('pearl', { s: .44, rim: TEAL, rimK: .8 }), log = A.prop('log', { s: 1, rim: GOLD, rimK: 1.1 }), bricks = []; let pw, ph = 14, br, spd, px, balls = 3, held = 0, aim = 0, hit = 0; const ball = { x: 0, y: 0, vx: 0, vy: 0 };
  const lay = () => { pw = clamp(F.W * .24, 70, 140); br = clamp(Math.min(F.W, F.H) * .028, 8, 13); spd = clamp(F.H * (.95 + d * .05), 480, 1200); px = clamp(px ?? F.W / 2 - pw / 2, 0, F.W - pw); log.scale.set(pw * F.k / 5.41, .50, .50); };
  function wall() { bricks.splice(0).forEach(b => A.drop(b.g)); const bw = (F.W - M * (cols + 1)) / cols, bh = clamp(F.H * .05, 16, 26); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = M + c * (bw + M), y = 50 + r * (bh + M), g = A.prop('tile', { s: 1, tint: HUE[r % 4], rim: HUE[r % 4], rimK: .5 }), p = F.at(x + bw / 2, y + bh / 2); g.scale.set(bw * F.k / 1.9, 1.15, bh * F.k / 1.9); g.position.set(p.x, .04, p.z); g.mat.emissive.set(HUE[r % 4]); g.mat.emissiveIntensity = .22; bricks.push({ g, x, y, w: bw, h: bh, c: HUE[r % 4] }); } tally(); }
  const tally = () => H.tally(`<span class="pearls">${'<i></i>'.repeat(balls)}${'<i class="off"></i>'.repeat(3 - balls)}</span> Bricks <b>${bricks.length}</b>`), serve = () => { ball.x = px + pw / 2; ball.y = F.H - 60; ball.vx = ball.vy = 0; aim = rand(-.6, .6) - Math.PI / 2; held = .5; };
  lay(); wall(); serve(); G.set(foe, 0, -7.0); foe.lock = true; G.view({ y: .2, z: -.3 }, { x: -3.6, y: -5.4, z: -5, ly: .6 }); const inp = G.drag(F, p => { px = clamp(p.x - pw / 2, 0, F.W - pw); }, () => ({ x: px + pw / 2, y: 0 })); H.tip('Drag to move the paddle!');
  const rail = [-1, 1].map(s => { const m = A.mark('lane', { x: s * (F.X + .1), z: -1.7, w: .2, len: 8.2, c: TEAL, hold: true, a: .7 }); m.p = 0; return m; });
  return { resize() { lay(); wall(); serve(); }, input: { ...inp, key: dt => inp.key(dt, 620) }, over() { bricks.splice(0).forEach(b => { A.debris(b.g.position, 2, 5, b.c, .3); A.drop(b.g); }); pearl.visible = log.visible = false; rail.forEach(r => r.kill()); }, s: () => ({ F, ball, bricks, px, pw, held }),
    tick(dt, live) {
      if (G.over) return; const p = F.at(px + pw / 2, F.H - 15); log.position.set(p.x, .30, p.z); A.pool(p.x, 0, p.z, 1.5, GOLD, .7); log.rotation.x -= (hero.vx || 0) * dt * .4; A.go(hero, p.x, p.z + .72, dt); hero.lookAt(ball.vy ? F.at(ball.x, 0).x * .4 : 0, -6); foe.x = Math.sin(A.time * .8) * .9; foe.lookAt(F.at(ball.x, 0).x, 0); hit = Math.max(0, hit - dt * 5);
      if (live) {
        if (held > 0) { held -= dt; ball.x = px + pw / 2; ball.y = F.H - 60; if (held <= 0) { ball.vx = Math.cos(aim) * spd; ball.vy = Math.sin(aim) * spd; S.paddleBounce(); } }
        else {
          const n = Math.ceil(spd * dt / 9); for (let q = 0; q < n; q++) {                     // small steps, so nothing is jumped over
            const h = dt / n; ball.x += ball.vx * h; ball.y += ball.vy * h; if (ball.x < br) { ball.x = br; ball.vx = Math.abs(ball.vx); } if (ball.x > F.W - br) { ball.x = F.W - br; ball.vx = -Math.abs(ball.vx); } if (ball.y < br) { ball.y = br; ball.vy = Math.abs(ball.vy); } const py = F.H - 22;
            if (ball.vy > 0 && ball.y + br > py && ball.y < py + ph && ball.x > px - br && ball.x < px + pw + br) { const a = clamp((ball.x - (px + pw / 2)) / (pw / 2), -1, 1) * 1.05; ball.vx = Math.sin(a) * spd; ball.vy = -Math.abs(Math.cos(a) * spd); ball.y = py - br - 1; S.paddleBounce(); buzz(8); hero.play('hop', 2); hero.thump(-3); A.burst(F.at(ball.x, ball.y, .3), { k: 'spark', n: 7, v: 5, s: .25, life: .3, c: TEAL }); }
            for (let i = bricks.length - 1; i >= 0; i--) { const b = bricks[i]; if (ball.x > b.x - br && ball.x < b.x + b.w + br && ball.y > b.y - br && ball.y < b.y + b.h + br) { bricks.splice(i, 1); const c = b.g.position.clone(); c.y = .4; A.drop(b.g); S.brickBreak(); buzz(12); tally(); A.debris(c, 5, 5, b.c, .35); A.hit(c, b.c, .5); A.burst(c, { k: 'spark', n: 8, v: 6, s: .28, life: .35, c: GOLD }); A.shake(.15); ball.vy = -ball.vy; if (!bricks.length) return G.win(balls >= 3 ? 3 : 2); break; } }
            if (ball.y > F.H + br * 2) { balls--; tally(); S.splash(); S.bad(); hero.play('ouch'); hero.flash(0xffffff); A.root.classList.remove('hurtv'); void A.root.offsetWidth; A.root.classList.add('hurtv'); A.shake(.7); buzz(60); if (balls <= 0) return G.lose(); serve(); break; }
          }
        }
      }
      const b = F.at(ball.x, ball.y, .30); pearl.position.set(b.x, b.y, b.z); pearl.rotation.x += ball.vy * dt * .06; pearl.rotation.z -= ball.vx * dt * .06; A.emit({ k: 'glow', ...b, s: .4, s1: .08, life: .24, c: TEAL, a: .8 }); A.dot({ k: 'glow', ...b, s: .55, c: TEAL, a: .55 }); A.pool(b.x, 0, b.z, 1.3, TEAL, .9);
    } };
});
export default duel({ id: 'paddle', build, flat });
