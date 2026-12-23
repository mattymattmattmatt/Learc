/* Ice Curling in the arena: a rink that runs from left to right. Drag back
   anywhere and let go; the line shows the way. Stop on the bullseye. Five
   slides to reach the points. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, TEAL } from './live.js';
import flat from './flat/iceslide.js';

const build = rig({ id: 'iceslide', set: 'land', foe: 2.5, hero: .92, tally: true, low: '<div class="a3-line">Slides <b></b></div>' }, G => {
  const { A, H, hero, foe, d } = G, { THREE } = A, MAX = 5, goal = clamp(5 + Math.floor(d * .6), 5, 11), SHOW = clamp(1.12 - d * .06, .55, 1), LIFT = .27, TILT = 1.35, Z0 = -4.4, Z1 = 1.5, F = G.floor(Z0, Z1, .72), me = A.prop('curl', { s: .56, rim: TEAL, rimK: .3 }); A.sheet('ice');
  let shots = MAX, score = 0, size, fric, tr, far, tx = 0, ty = 0, vel = null, wait = false, aim = null, spin = 0, from = null, trail = 0; const start = { x: 0, y: 0 }, pos = { x: 0, y: 0 }, rings = [[1, 0x2f7fd0], [.70, 0xf2f6f8], [.40, GOLD]].map(([k, c]) => { const m = A.mark('circle', { r: 1, c, hold: true, a: .95 }); m.p = k === .40 ? .9 : 0; m.f = k; return m; });
  const lay = () => { size = 34; fric = F.W * .9; tr = clamp(Math.min(F.W, F.H) * .15, 44, 58); far = F.W * 1.08; start.x = 44; start.y = F.H * .54; };
  /* a low bank of packed snow round the rink, and the line the stones start from */
  const bank = [0, 1, 2, 3].map(() => A.rope({ r: .085, c: 0xeaf6fb, glow: .12, n: 18, rough: .5 })), line = A.mark('lane', { x: 0, z: 0, w: .16, len: F.H * F.k, c: 0xd8483a, hold: true, a: .7 }); line.p = 0;
  const rink = () => { const a = F.at(0, 0), b = F.at(F.W, F.H), P = [[a.x, a.z], [b.x, a.z], [b.x, b.z], [a.x, b.z]]; bank.forEach((r, i) => { const p = P[i], q = P[(i + 1) % 4]; r.set(u => ({ x: p[0] + (q[0] - p[0]) * u, y: .06 + .012 * Math.sin(u * 40 + i), z: p[1] + (q[1] - p[1]) * u })); }); const l = F.at(start.x + 30, F.H / 2); line.mesh.position.x = l.x; line.mesh.position.z = l.z; };
  const say = () => { H.tally(`🥌 <b>${score}</b>/${goal}`); H.$('.a3-line b').textContent = shots; };
  function target() { const px = tx, py = ty; for (let i = 0; i < 40; i++) { tx = rand(F.W * .48, F.W - tr - 8); ty = rand(tr + 8, F.H - tr - 8); if (!px || Math.hypot(tx - px, ty - py) > F.W * .2) break; } place(); }
  function place() { const p = F.at(tx, ty); rings.forEach(m => { m.mesh.position.x = p.x; m.mesh.position.z = p.z; m.r = tr * m.f * F.k; m.t = 0; }); }
  const U = () => far / Math.max(150, Math.min(A.W, A.H) * .46);      // a finger's travel on the glass → how far the stone will run
  lay(); rink(); target(); Object.assign(pos, start); say(); G.set(foe, 1.1, Z0 - 1.5); foe.lock = hero.lock = true; hero.y = LIFT; hero.lookAt(9, -1.6); hero.turn = hero.face; G.view({ y: -.8, z: -.3, ly: .1 }, { x: -3.6, y: -5.6, z: -5, ly: .4 }); H.tip('Drag back anywhere, then let go!');
  const pull = e => { let x = from.x - e.clientX, y = (from.y - e.clientY) * TILT; const u = U(); x = Math.max(0, x) * u; y *= u; const l = Math.hypot(x, y); if (l > far) { x *= far / l; y *= far / l; } aim = { x, y }; };      // where it would come to rest, from the start
  function launch() { const a = aim; aim = null; if (!a) return; const D = Math.hypot(a.x, a.y); if (D < 40) return; const v = Math.sqrt(2 * fric * D); vel = { x: a.x / D * v, y: a.y / D * v }; shots--; say(); S.curlSlide(); buzz(15); hero.thump(-4); hero.play('lunge', 2); H.tip(''); }
  function settle() {
    const r = Math.hypot(pos.x - tx, pos.y - ty); let n = 0, t = 'Missed!'; if (r < tr * .40) { n = 3; t = 'BULLSEYE! +3'; } else if (r < tr * .70) { n = 2; t = 'Nice! +2'; } else if (r < tr + 5) { n = 1; t = '+1'; } wait = true;
    if (n) { score += n; say(); S.bullseye(); const c = n === 3 ? GOLD : TEAL; A.emit({ k: 'ring', x: hero.x, y: .3, z: hero.z, s: .3, s1: 1 + n * .5, life: .5, c }); A.burst(hero.at, { k: 'spark', n: 6 + n * 5, v: 4 + n * 2, s: .26, life: .45, c }); hero.play('hop'); G.nudge(c); } else { S.bad(); hero.play('ouch'); foe.play('hop'); } A.text({ x: hero.x, y: hero.y + hero.h * 1.3, z: hero.z }, t, n ? 'good' : 'bad');
    if (score >= goal) return G.after(.35, () => G.win(shots >= 2 ? 3 : 2)); if (shots <= 0) return G.after(.35, () => G.lose());
    G.after(.7, () => { target(); const p = F.at(start.x, start.y); G.leap(hero, p.x, p.z, .4, 1.1, LIFT).then(() => { Object.assign(pos, start); hero.lock = true; wait = false; hero.tilt = 0; hero.lookAt(9, -1.6); }); });
  }
  return { resize() { const w = F.W, h = F.H; lay(); rink(); for (const [o, k] of [[pos, 1]]) { o.x *= F.W / w * k; } tx = clamp(tx, F.W * .48, F.W - tr - 8); ty = clamp(ty, tr + 8, h - tr - 8); place(); if (!vel && !wait) Object.assign(pos, start); }, over() { rings.forEach(r => r.kill()); line.kill(); bank.forEach(b => { b.visible = false; }); me.visible = false; }, s: () => ({ vel, wait, start, tx, ty, tr, fric, far, F, U: U(), TILT, score, goal, shots }),
    tick(dt, live) {
      if (vel && live) {
        pos.x += vel.x * dt; pos.y += vel.y * dt; const sp = Math.hypot(vel.x, vel.y), ns = Math.max(0, sp - fric * dt), e = size / 2; if (sp > 0) { vel.x *= ns / sp; vel.y *= ns / sp; }
        const bump = () => { S.paddleBounce(); buzz(8); hero.thump(-5); A.burst({ x: hero.x, y: .2, z: hero.z }, { k: 'smoke', n: 6, v: 2.5, s: .15, s1: .5, life: .4, c: 0xf2fbff, a: .8, add: 1 }); }; if (pos.x > F.W - e) { pos.x = F.W - e; vel.x *= -.45; bump(); } if (pos.x < e) { pos.x = e; vel.x *= -.45; } if (pos.y < e) { pos.y = e; vel.y *= -.6; bump(); } if (pos.y > F.H - e) { pos.y = F.H - e; vel.y *= -.6; bump(); }
        spin += dt * sp * .014; hero.face = Math.atan2(vel.x, vel.y); hero.tilt = .1 * Math.sin(A.time * 9) * Math.min(1, sp / 200); if ((trail -= dt * sp) < 0) { trail = 9; A.emit({ k: 'smoke', x: hero.x - .15, y: .06, z: hero.z + rand(-.12, .12), vy: .3, s: .09, s1: .3, life: .5, c: 0xf2fbff, a: .7, add: 1 }); } if (ns < 6) { vel = null; hero.tilt = 0; settle(); }
      }
      if (G.over) return; if (!wait) { const p = F.at(pos.x, pos.y); hero.x = p.x; hero.z = p.z; } me.position.set(hero.x, Math.max(.02, hero.y - LIFT + .02), hero.z); me.rotation.y = spin; foe.lookAt(hero.x, hero.z + 1); A.pool(F.at(tx, ty).x, 0, F.at(tx, ty).z, 1.4, GOLD, .35);
      const q = G.axis(); if (live && !vel && !wait && (q.x || q.y)) { aim = aim || { x: F.W * .5, y: 0 }; const a = clamp(Math.atan2(aim.y, aim.x) + q.y * dt * 1.0, -1.3, 1.3), l = clamp(Math.hypot(aim.x, aim.y) + q.x * dt * 190, 41, far); aim = { x: Math.cos(a) * l, y: Math.sin(a) * l }; }
      if (aim) {
        const D = Math.hypot(aim.x, aim.y), ok = D >= 40, L = D * SHOW, n = Math.ceil(L / 17), c = ok ? 0xd8301e : 0x6a808a, box = size / 2; hero.face = Math.atan2(aim.x, aim.y); hero.crouch = D / far; let e = null;
        for (let i = 1; i <= n; i++) { const u = Math.min(1, i * 17 / L) * SHOW, x = start.x + aim.x * u, y = start.y + aim.y * u; if (x > F.W - box || y < box || y > F.H - box) break; e = F.at(x, y, .08); A.dot({ k: 'glow', ...e, s: .17, c: 0xffffff, a: 1, add: 1 }); A.dot({ k: 'glow', ...e, s: .15, c, a: 1, add: 1 }); A.dot({ k: 'glow', ...e, s: .10, c, a: 1, add: 1 }); }
        if (e && ok) { A.dot({ k: 'ring', ...e, s: SHOW === 1 ? .36 : .24, c: 0xd8301e, add: 1 }); A.dot({ k: 'glow', ...e, s: .16, c: 0xd8301e, add: 1 }); }
      } else hero.crouch *= Math.exp(-dt * 12);
    },
    input: { down(e) { if (vel || wait) return; from = { x: e.clientX, y: e.clientY }; aim = null; }, move(e) { if (from && !vel && !wait) pull(e); }, up(e, off) { if (!from) return; from = null; if (off) aim = null; else launch(); }, keys(k, on) { if (on && (k === ' ' || k === 'Enter') && !vel && !wait) launch(); } } };
});
export default duel({ id: 'iceslide', build, flat });
