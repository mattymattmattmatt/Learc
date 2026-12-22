/* Ice Curling → "Frostbite Curling". Fixie has frozen the court.
   Drag back and let go to launch yourself down the ice on a curling stone;
   while you glide, slide a finger left or right to bend your line round
   the guards he throws in the way. Closer to the button, harder the blow. */
import { clamp, rand, S } from '../util.js';
import { duel, rig, GOLD, RED, TEAL } from './live.js';
import flat from './flat/iceslide.js';

const build = rig({ id: 'iceslide', set: 'land', foe: 3.2, hero: 1.6, bar: (d, k) => 7 + Math.round(6 * k) }, G => {
  const { A, H, hero, foe } = G, home = { x: 0, z: -2.9 }, R3 = 1.75, R2 = 1.12, R1 = .5, me = A.prop('curl', { s: 1.02, rim: TEAL, rimK: .3 }), guards = [], FR = 2.3; A.sheet('ice');
  const rings = [[R3, 0x2f7fd0], [R2, 0xf2f6f8], [R1, GOLD]].map(([r, c]) => { const m = A.mark('circle', { ...home, r, c, hold: true, a: .95 }); m.p = r === R1 ? .9 : .0; return m; }); let aim = null, vx = 0, vz = 0, bend = 0, sx = 0, sy = 0, turn = 0, spin = 0, blocked = false;
  G.set(foe, 0, -6.1); foe.lock = true; hero.lock = true; hero.y = .55; A.jump({ x: -3.6, y: -5.6, z: -5, ly: .4 }); A.cam({ y: -1.2, z: -1.2 }, 1.5);
  const inHouse = p => Math.hypot(p.x - home.x, p.z - home.z);
  async function setUp() {
    G.state = 'wait'; turn++; hero.lookAt(0, -6); const n = turn === 1 ? 0 : Math.min(3, Math.round(rand(.3, 1.2) + 1.6 * G.k)); foe.play('spit', 1.2); if (guards.length > n + 1 || guards.length > 4) guards.splice(0).forEach(g => { A.burst(g.p.position, { k: 'smoke', n: 5, v: 2, s: .3, s1: .7, life: .4, c: 0xe8fbff, a: .8, add: 1 }); A.drop(g.p); });
    for (let i = 0; i < n; i++) { const g = { p: A.prop('curl', { s: .86, tint: 0xff9a8a }), x: rand(-1.3, 1.3), z: rand(-1.6, -.2), vx: 0, vz: 0 }; if (guards.some(q => Math.hypot(q.x - g.x, q.z - g.z) < 1.4)) { A.drop(g.p); continue; } guards.push(g); const x = g.x, z = g.z; S.curlSlide(); A.tween(.5, p => { const e = 1 - (1 - p) * (1 - p); g.x = foe.x + (x - foe.x) * e; g.z = -5.2 + (z + 5.2) * e; }); await G.pass(.22); }
    await G.pass(.35); G.state = 'aim'; H.tip(turn < 3 ? 'Drag back, then let go' : '');
  }
  async function launch() {
    if (G.state !== 'aim' || !aim || aim.v < 1.2) { aim = null; return; } vx = aim.x * aim.v; vz = aim.z * aim.v; aim = null; bend = 0; blocked = false; G.state = 'slide'; if (turn < 4) H.tip('Slide a finger to bend your line'); S.sling_thwack ? 0 : S.swipe(); S.curlSlide(); hero.play('lunge', 2); A.cam({ y: -2.4, z: -3.2, ly: 0 }, 2);
  }
  async function settle() {
    G.state = 'busy'; H.tip(''); const d = inHouse(hero), n = d < R1 + .12 ? 3 : d < R2 + .15 ? 2 : d < R3 + .15 ? 1 : 0; await G.pass(.12);
    if (n) { const c = n === 3 ? GOLD : TEAL; A.emit({ k: 'ring', x: hero.x, y: .5, z: hero.z, s: .4, s1: 2.6, life: .5, c }); A.text(hero.at, n === 3 ? 'Bullseye!' : n === 2 ? 'Fine throw!' : 'On the house', 'good'); n === 3 ? S.bullseye() : S.good(); const x0 = hero.x, z0 = hero.z; hero.play('lunge', 1.8); await A.tween(.2, p => { A.emit({ k: 'glow', x: x0 + (foe.x - x0) * p, y: 1 + Math.sin(p * 3) * .6, z: z0 + (foe.z - z0) * p, s: .6, s1: .1, life: .3, c }); }); if (G.over || G.score(n, { text: n === 3 ? 'Crushing!' : '', big: .8 + n * .25 })) return; } else if (blocked) G.slip(2, 'Blocked!'); else if (d < R3 + .9) { S.bad(); A.text(hero.at, 'Just wide', 'bad'); } else { foe.play('cheer'); G.hurt('Off the mark'); }
    await G.pass(.6); A.cam({ y: -1.2, z: -1.2 }, 2.5); await G.leap(hero, 0, G.HZ, .4, 1.1, .55); hero.lock = true; if (G.d > 5) { const x = rand(-1, 1) * Math.min(1.2, .3 + G.k), z = rand(-3.3, -2.4), x0 = home.x, z0 = home.z; A.tween(.6, p => { const e = p * p * (3 - 2 * p); home.x = x0 + (x - x0) * e; home.z = z0 + (z - z0) * e; }); } if (!G.over) setUp();
  }
  const knock = (a, b, r) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1; if (d > r) return false; const nx = dx / d, nz = dz / d, rv = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rv <= 0) return false; const j = rv * .92; a.vx -= j * nx; a.vz -= j * nz; b.vx += j * nx; b.vz += j * nz; S.paddleBounce(); A.shake(.25); A.burst({ x: a.x + dx / 2, y: .4, z: a.z + dz / 2 }, { k: 'spark', n: 10, v: 5, s: .25, life: .35, c: 0xdff8ff }); return true; };
  const Rv = { get x() { return hero.x; }, get z() { return hero.z; }, get vx() { return vx; }, set vx(v) { vx = v; }, get vz() { return vz; }, set vz(v) { vz = v; } };
  return { run: setUp, over() { rings.forEach(r => r.kill()); guards.forEach(g => { g.p.visible = false; }); me.visible = false; }, api: { aim(x, z, v) { const n = Math.hypot(x, z); aim = { x: x / n, z: z / n, v }; }, launch, bend(v) { bend = v; } }, s: () => ({ home, guards, vx, vz, FR, me: Rv }),
    tick(dt, raw, live) {
      rings.forEach(r => r.mesh.position.set(home.x, r.mesh.position.y, home.z)); foe.lookAt(hero.x, hero.z);
      if (G.state === 'slide' && !G.over) {
        const n = 3; for (let i = 0; i < n; i++) { const h = dt / n, v = Math.hypot(vx, vz), dec = Math.min(v, FR * h); if (v > .01) { vx -= vx / v * dec; vz -= vz / v * dec; } const b = clamp(bend + G.axis().x, -1, 1); vx += b * 2.2 * h * Math.min(1, v / 2); hero.x += vx * h; hero.z += vz * h; for (const g of guards) { if (knock(Rv, g, 1.18)) blocked = true; }; } const B = Math.min(4.6, A.bounds(hero.z) + .35); if (Math.abs(hero.x) > B) { hero.x = B * Math.sign(hero.x); vx *= -.6; S.paddleBounce(); }
        spin += vx * dt * .6; hero.face = Math.atan2(vx, vz); if (Math.random() < dt * 40) A.emit({ k: 'smoke', x: hero.x + rand(-.4, .4), y: .1, z: hero.z + .4, vy: .5, s: .15, s1: .5, life: .4, c: 0xe8fbff, a: .7, add: 1 }); hero.tilt = clamp(vx * .08, -.3, .3); if (Math.hypot(vx, vz) < .06 || hero.z < -6.6) { vx = vz = 0; hero.tilt = 0; settle(); }
      }
      for (const g of guards) { const v = Math.hypot(g.vx, g.vz); if (v > .01) { const dec = Math.min(v, FR * dt); g.vx -= g.vx / v * dec; g.vz -= g.vz / v * dec; g.x += g.vx * dt; g.z += g.vz * dt; } g.p.position.set(g.x, .03, g.z); g.p.rotation.y += (g.vx + g.vz) * dt; for (const q of guards) if (q !== g) knock(g, q, 1.08); }
      if (!G.over) { me.position.set(hero.x, Math.max(.03, hero.y - .52), hero.z); me.rotation.y = spin; } if (live && G.state === 'aim') { const q = G.axis(); if (q.z > 0) { aim = aim || { x: 0, z: -1, v: 0 }; aim.v = Math.min(6.2, aim.v + dt * 3); } if (aim && q.x) { const a = Math.atan2(aim.x, -aim.z) + q.x * dt * .8; aim.x = Math.sin(a); aim.z = -Math.cos(a); } }
      if (aim && G.state === 'aim') { const D = aim.v * aim.v / (2 * FR), n = 16; for (let i = 1; i <= n; i++) A.dot({ k: 'glow', x: hero.x + aim.x * D * i / n, y: .25, z: hero.z + aim.z * D * i / n, s: .11 + .07 * (i === n), c: i === n ? TEAL : 0xffffff, a: .95 }); A.dot({ k: 'ring', x: hero.x + aim.x * D, y: .3, z: hero.z + aim.z * D, s: .42, c: TEAL }); hero.crouch = Math.min(1, aim.v / 6); hero.face = Math.atan2(aim.x, aim.z); } else hero.crouch *= Math.exp(-dt * 12);
    },
    input: { down(e) { sx = e.clientX; sy = e.clientY; }, move(e) { const L = Math.min(A.W, A.H), dx = e.clientX - sx, dy = e.clientY - sy; if (G.state === 'slide') { bend = clamp(dx / (L * .16), -1, 1); return; } if (G.state !== 'aim') return; const l = Math.hypot(dx, dy); if (l < 8 || dy < 0) { aim = null; return; } aim = { x: -dx / l * .8, z: -Math.max(.25, dy / l), v: Math.min(6.2, l / (L * .40) * 6.2) }; const n = Math.hypot(aim.x, aim.z); aim.x /= n; aim.z /= n; }, up() { if (G.state === 'slide') bend = 0; else launch(); }, keys(k, on) { if ((k === ' ' || k === 'Enter') && on) launch(); if (!on && (k === 'ArrowDown' || k === 's')) launch(); } } };
});
export default duel({ id: 'iceslide', name: 'Frostbite Curling', icon: '🥌', more: true, howto: 'DRAG BACK and let go to slide down the ice. Slide a finger to bend round the stones and stop on the gold!', star3: 'Never slide wide of the target', build, flat });
