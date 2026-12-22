/* Ice Curling in the arena: drag back and let go to slide up the ice, and
   stop on the bullseye. Five slides to reach the points. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, TEAL } from './live.js';
import flat from './flat/iceslide.js';

const build = rig({ id: 'iceslide', set: 'land', foe: 3.0, hero: 1.5, tally: true, low: '<div class="a3-line">Slides <b></b></div>' }, G => {
  const { A, H, hero, foe, d } = G, MAX = 5, goal = clamp(6 + Math.floor(d * .7), 6, 12), K = 7, LIFT = .5, F = G.floor(-5.9, G.HZ + .45, .7), me = A.prop('curl', { s: .95, rim: TEAL, rimK: .3 }); A.sheet('ice');
  let shots = MAX, score = 0, size, fric, tr, tx = 0, ty = 0, vel = null, wait = false, aim = null, spin = 0, held = false; const start = { x: 0, y: 0 }, pos = { x: 0, y: 0 }, rings = [[1, 0x2f7fd0], [.66, 0xf2f6f8], [.33, GOLD]].map(([k, c]) => { const m = A.mark('circle', { r: 1, c, hold: true, a: .95 }); m.p = k === .33 ? .9 : 0; m.f = k; return m; });
  const lay = () => { size = clamp(Math.min(F.W, F.H) * .13, 38, 60); fric = F.H * .66; tr = clamp(Math.min(F.W, F.H) * .2, 54, 100); start.x = F.W / 2; start.y = F.H * .87; };
  const say = () => { H.tally(`🥌 <b>${score}</b>/${goal}`); H.$('.a3-line b').textContent = shots; };
  function target() { const px = tx, py = ty, reach = (start.y - tr) * .55; for (let i = 0; i < 40; i++) { const nx = rand(tr + 6, F.W - tr - 6), ny = rand(F.H * .1, F.H * .46); if ((Math.hypot(nx - start.x, ny - start.y) >= reach && (px === 0 || Math.hypot(nx - px, ny - py) >= reach * .5)) || i === 39) { tx = nx; ty = ny; break; } } const p = F.at(tx, ty); rings.forEach(m => { m.mesh.position.x = p.x; m.mesh.position.z = p.z; m.r = tr * m.f * F.k; m.t = 0; }); }
  const U = () => { const need = Math.sqrt(2 * fric * (start.y - F.H * .08)) / K * 1.12, room = Math.max(24, A.H - A.toScreen(F.at(start.x, start.y, .3)).y - 8); return Math.max(366 / Math.min(A.W, A.H), need / room); }, limit = () => Math.min(F.W, F.H) * .4;                     // screen → board
  lay(); target(); Object.assign(pos, start); say(); G.set(foe, 0, -7.2); foe.lock = hero.lock = true; hero.y = LIFT; hero.lookAt(0, -6); G.view({ y: -.6, z: -.6 }, { x: -3.6, y: -5.6, z: -5, ly: .4 }); H.tip('Drag back & release to slide!');
  const pull = e => { const o = A.toScreen(F.at(start.x, start.y, .3)), r = A.root.getBoundingClientRect(); let x = (e.clientX - r.left - o.x) * U(), y = (e.clientY - r.top - o.y) * U(); const l = Math.hypot(x, y), m = limit(); if (l > m) { x = x / l * m; y = y / l * m; } aim = { x: -x, y: -y }; };
  function launch() { const a = aim; aim = null; if (!a || Math.hypot(a.x, a.y) < 16) return; vel = { x: a.x * K, y: a.y * K }; shots--; say(); S.curlSlide(); buzz(15); hero.play('lunge', 2); }
  function settle() {
    const r = Math.hypot(pos.x - tx, pos.y - ty); let n = 0, t = 'Missed!'; if (r < tr * .33) { n = 3; t = 'BULLSEYE! +3'; } else if (r < tr * .66) { n = 2; t = 'Nice! +2'; } else if (r < tr) { n = 1; t = '+1'; } wait = true;
    if (n) { score += n; say(); S.bullseye(); const c = n === 3 ? GOLD : TEAL; A.emit({ k: 'ring', x: hero.x, y: .5, z: hero.z, s: .4, s1: 1.4 + n * .6, life: .5, c }); A.burst(hero.at, { k: 'spark', n: 6 + n * 5, v: 4 + n * 2, s: .3, life: .45, c }); hero.play('hop'); G.nudge(c); } else { S.bad(); hero.play('ouch'); foe.play('hop'); } A.text(hero.at, t, n ? 'good' : 'bad');
    if (score >= goal) return G.after(.35, () => G.win(shots >= 2 ? 3 : 2)); if (shots <= 0) return G.after(.35, () => G.lose());
    G.after(.6, () => { target(); const p = F.at(start.x, start.y); G.leap(hero, p.x, p.z, .3, 1, LIFT).then(() => { Object.assign(pos, start); hero.lock = true; wait = false; hero.lookAt(0, -6); }); });
  }
  return { resize() { const w = F.W; lay(); target(); if (!vel && !wait) Object.assign(pos, start); }, over() { rings.forEach(r => r.kill()); me.visible = false; }, s: () => ({ vel, wait, start, tx, ty, tr, fric, K, F, U: U(), score, goal, shots }),
    tick(dt, live) {
      if (vel && live) {
        pos.x += vel.x * dt; pos.y += vel.y * dt; const sp = Math.hypot(vel.x, vel.y), ns = Math.max(0, sp - fric * dt); if (sp > 0) { vel.x *= ns / sp; vel.y *= ns / sp; } if (pos.x < size / 2) { pos.x = size / 2; vel.x *= -.5; S.paddleBounce(); } if (pos.x > F.W - size / 2) { pos.x = F.W - size / 2; vel.x *= -.5; S.paddleBounce(); } if (pos.y < size / 2) { pos.y = size / 2; vel.y *= -.4; S.paddleBounce(); }
        spin += dt * sp * .012; hero.face = Math.atan2(vel.x, vel.y); hero.tilt = clamp(vel.x * .0014, -.3, .3); if (Math.random() < dt * 50) A.emit({ k: 'smoke', x: hero.x + rand(-.4, .4), y: .1, z: hero.z + .3, vy: .5, s: .15, s1: .5, life: .4, c: 0xe8fbff, a: .7, add: 1 }); if (pos.y > F.H - size / 2 + 4 || ns < 6) { vel = null; hero.tilt = 0; settle(); }
      }
      if (G.over) return; if (!wait) { const p = F.at(pos.x, pos.y); hero.x = p.x; hero.z = p.z; } me.position.set(hero.x, Math.max(.02, hero.y - LIFT + .03), hero.z); me.rotation.y = spin; foe.lookAt(hero.x, hero.z);
      const q = G.axis(); if (live && !vel && !wait && (q.x || q.y)) { aim = aim || { x: 0, y: -20 }; let a = Math.atan2(aim.y, aim.x) + q.x * dt * 1.2, l = clamp(Math.hypot(aim.x, aim.y) + q.y * dt * 80, 1, limit()); aim = { x: Math.cos(a) * l, y: Math.sin(a) * l }; }
      if (aim) { const l = Math.hypot(aim.x, aim.y), n = 12; hero.face = Math.atan2(aim.x, aim.y); hero.crouch = l / limit(); for (let i = 1; i <= n; i++) { const g = F.at(start.x + aim.x * 1.6 * i / n, start.y + aim.y * 1.6 * i / n, .22); A.dot({ k: 'glow', ...g, s: .11 + .05 * i / n, c: l > 16 ? 0xffffff : 0x8aa0a8, a: .95 }); if (i === n) A.dot({ k: 'ring', ...g, s: .36, c: TEAL }); } } else hero.crouch *= Math.exp(-dt * 12);
    },
    input: { down(e) { if (vel || wait) return; held = true; pull(e); }, move(e) { if (held && aim) pull(e); }, up(e, off) { if (!held) return; held = false; if (off) aim = null; else launch(); }, keys(k, on) { if (on && (k === ' ' || k === 'Enter') && !vel && !wait) launch(); } } };
});
export default duel({ id: 'iceslide', build, flat });
