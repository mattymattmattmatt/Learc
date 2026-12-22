/* Target Blitz → "Sting Storm". Stinger jabs at the air all round you.
   Every sting has a ring closing on it: TAP the sting as the ring meets
   it to parry. Leave the bombs alone. When he winds up the big one, TAP
   it as fast as you can. */
import { rand, buzz, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/blitz.js';

const build = rig({ id: 'blitz', set: 'sky', foe: 3.0, hero: 1.6, bar: (d, k) => 16 + Math.round(8 * k) }, G => {
  const { A, H, hero, foe } = G, Z = -.9, pts = []; let combo = 0, n = 0; const T = G.mix(1.45, .92), W = G.mix(.30, .20), P = () => { const p = A.pane(Z); return { w: Math.min(3.8, p.w - .7), lo: 1.0, hi: Math.min(4.4, p.top - .3) }; };
  G.set(foe, 0, -4.4, 1.9); foe.lock = true; hero.lock = true; hero.lookAt(0, -5); A.jump({ x: 3.8, y: -5.6, z: -5, ly: 1.4 }); A.cam({ y: -3.9, z: -1.6, ly: 1.0 }, 1.6);
  function put(x, y, kind = 'sting', t = T) { const bomb = kind === 'bomb', g = bomb ? A.prop('bomb', { s: .85, rim: RED, rimK: 1.1 }) : A.prop('gem', { s: kind === 'big' ? .85 : .42, tint: kind === 'big' ? 0xff7a1c : 0xffc21c, glass: 1 }), f = foe.at; pts.push({ g, x, y, kind, t: 0, T: t, hp: kind === 'big' ? 5 + Math.round(3 * G.k) : 1, fx: f.x, fy: f.y }); foe.play('lunge', 2.2); S.shoot(); }
  const kill = p => { pts.splice(pts.indexOf(p), 1); A.drop(p.g); };
  async function waves() {
    H.tip('Tap when the ring meets the sting'); A.after(7, () => H.tip('')); let lx = 0, ly = 2; await G.pass(.4);
    while (!G.over) { n++; const p = P(), gap = G.mix(.62, .36), kind = n % 5 === 0 ? 'big' : ['line', 'arc', 'scatter'][rand(3) | 0];
      if (kind === 'big') { while (pts.length && !G.over) await G.pass(.1); H.call('Tap tap tap!', 'gold'); S.charge && S.charge(.5); put(0, (p.lo + p.hi) / 2, 'big', G.mix(2.7, 2.1)); while (pts.length && !G.over) await G.pass(.1); await G.pass(.3); continue; }
      const m = 3 + Math.round(2 * G.k * Math.random() + .3), a = rand(6.28), y0 = rand(p.lo + .5, p.hi - .5), s = Math.random() < .5 ? -1 : 1; for (let i = 0; i < m && !G.over; i++) { let x, y; const u = m > 1 ? i / (m - 1) : 0; if (kind === 'line') { x = s * (u * 2 - 1) * p.w * .85; y = y0 + Math.sin(u * 3) * .4; } else if (kind === 'arc') { x = Math.cos(a + u * 3.6) * p.w * .75; y = (p.lo + p.hi) / 2 + Math.sin(a + u * 3.6) * (p.hi - p.lo) * .42; } else { let j = 0; do { x = rand(-p.w, p.w); y = rand(p.lo, p.hi); } while ((Math.hypot(x - lx, y - ly) < 1.1 || pts.some(q => Math.hypot(q.x - x, q.y - y) < 1.2)) && j++ < 25); } lx = x; ly = y; put(x, y); if (n > 2 && Math.random() < .14 + .16 * G.k) { let bx, by, j = 0; do { bx = rand(-p.w, p.w); by = rand(p.lo, p.hi); } while (pts.some(q => Math.hypot(q.x - bx, q.y - by) < 1.35) && j++ < 30); if (j < 30) put(bx, by, 'bomb', T * 1.3); } await G.pass(gap); }
      await G.pass(gap * .9); }
  }
  function tap(x, y) {
    let b = null, m = 9; for (const p of pts) { const d = Math.hypot(p.x - x, p.y - y), r = p.kind === 'big' ? 1.3 : .85; if (d < r && d + p.t * -.2 < m) { m = d - p.t * .2; b = p; } } hero.face = Math.atan2(x - hero.x, -4); if (!b) { S.whoosh(); return; } const at = { x: b.x, y: b.y, z: Z };
    if (b.kind === 'bomb') { kill(b); S.bomb(); A.burst(at, { k: 'glow', n: 12, v: 5, s: .9, life: .35, c: 0xff7a2a }); A.burst(at, { k: 'smoke', n: 8, v: 3, s: .6, s1: 1.3, life: .7, c: 0x4a4038, a: .7, add: 1 }); combo = 0; hero.ghost = 0; return void G.hurt('Not that one!'); }
    hero.play('lunge', 2.6); if (b.kind === 'big') { b.hp--; buzz(10); S.tick(); A.hit(at, 0xff8a2a, .55); b.g.scale.setScalar(1.15); if (b.hp <= 0) { kill(b); S.blast(); send(at, 2, 'Shattered!', 0xff8a2a); } return; }
    const off = b.T - b.t; if (off > W) { if (off > W * 2.4) return; kill(b); combo = 0; A.burst(at, { k: 'spark', n: 5, v: 3, s: .2, life: .3, c: 0xb0a080 }); G.slip(3, 'Early'); return; } const fine = Math.abs(off) < W * .42; kill(b); combo++; if (combo % 5 === 0) G.steady(); buzz(12); A.hit(at, fine ? GOLD : TEAL, fine ? .9 : .6); if (fine) A.text(at, combo > 5 ? combo + ' in a row!' : 'Perfect!', 'good'); send(at, 1, '', GOLD);
  }
  function send(a, v, text, c) { S.swipeOk(); A.tween(.2, p => { const f = foe.at; A.emit({ k: 'glow', x: a.x + (f.x - a.x) * p, y: a.y + (f.y - a.y) * p, z: a.z + (f.z + .8 - a.z) * p, s: .55, s1: .1, life: .25, c }); if (p === 1 && !G.over) G.score(v, { c, text, big: v > 1 ? 1.5 : .8 }); }); }
  return { run() { G.state = 'fight'; waves(); }, over() { pts.splice(0).forEach(p => A.drop(p.g)); }, api: { tap }, s: () => ({ pts, W }),
    tick(dt, raw, live) {
      if (!G.over) { foe.x = Math.sin(A.time * 1.6) * 1.2; foe.y = 1.9 + .35 * Math.sin(A.time * 2.7); foe.lookAt(0, 4); } if (!live) return;
      for (const p of pts.slice()) { p.t += dt; const e = Math.min(1, p.t / .18), left = p.T - p.t, z = -4 + (Z + 4) * e; p.g.position.set(p.fx + (p.x - p.fx) * e, p.fy + (p.y - p.fy) * e, z); p.g.rotation.y += dt * 3; const at = { x: p.x, y: p.y, z: Z + .15 };
        if (p.kind === 'big') { p.g.scale.setScalar(Math.max(.85, p.g.scale.x - dt * 2) + .02 * Math.sin(A.time * 40)); A.dot({ k: 'ring', ...at, s: .85 + 1.3 * left / p.T, c: left < .7 ? RED : GOLD }); if (left <= 0) { kill(p); S.blast(); hero.ghost = 0; G.hurt('Stung!'); if (G.over) return; } continue; }
        if (p.kind === 'bomb') { if (e === 1) A.dot({ k: 'flare', x: p.x, y: p.y + .75, z: Z + .2, s: .5, c: 0xffb040 }); if (left <= 0) { kill(p); A.burst(at, { k: 'smoke', n: 4, v: 1, s: .4, s1: .8, life: .4, c: 0x9a9088, a: .5, add: .6 }); } continue; }
        const hot = left < W; if (e === 1) { A.dot({ k: 'ring', ...at, s: .56 + Math.max(0, left) * 1.35, c: hot ? 0x7dffb0 : 0xffffff, a: Math.min(1, p.t * 4) }); A.dot({ k: 'ring', ...at, s: .56, c: hot ? 0x7dffb0 : GOLD, a: .9 }); } if (left < -W * .75) { kill(p); combo = 0; A.burst(at, { k: 'spark', n: 9, v: 5, s: .3, life: .4, c: 0xffa030 }); G.slip(3, 'Missed'); if (G.over) return; } }
    },
    input: { multi: true, down(e) { const p = A.pick(e.clientX, e.clientY, Z); tap(p.x, p.y); } } };
});
export default duel({ id: 'blitz', name: 'Sting Storm', icon: '💥', more: true, howto: 'TAP each sting as its ring closes in. Never touch the bombs! When the big one comes, tap like mad.', star3: 'Never lose a heart', build, flat });
