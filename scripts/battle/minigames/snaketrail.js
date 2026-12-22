/* Venom Trail in the arena: you leave poison behind you wherever you go.
   DRAG to steer, eat the orbs to grow, and never cross your own trail. */
import { clamp, rand, buzz, S } from '../util.js';
import { duel, rig, GOLD } from './live.js';
import flat from './flat/snaketrail.js';

const VENOM = 0x86f03a, ORB = 0xb46bff;
const build = rig({ id: 'snaketrail', set: 'sea', foe: 3.8, hero: 1.25, tally: true, won: 'What a feast!' }, G => {
  const { A, H, hero, foe, d } = G, { THREE } = A, F = G.floor(-5.3, G.HZ + .5), goal = 6 + Math.floor(d * .6), speed = Math.min(276, 120 + d * 12), TURN = 4.5, trail = [], MAX = 14 + goal * 6 + 2, orb = A.prop('gem', { s: .46, tint: ORB, glass: 1 }); let hr, eaten = 0, acc = 0, a = -Math.PI / 2, want = a, ptr = null; const pos = { x: F.W / 2, y: F.H / 2 }, o = { x: 0, y: 0 };
  const geo = new THREE.SphereGeometry(1, 14, 8), mat = new THREE.MeshStandardMaterial({ color: 0x5fc41e, emissive: 0x3f9a10, emissiveIntensity: .55, roughness: .12, metalness: .05 }), blobs = new THREE.InstancedMesh(geo, mat, MAX), m4 = new THREE.Matrix4(); blobs.frustumCulled = false; blobs.count = 0; blobs.castShadow = true; A.scene.add(blobs); (A.trash ||= []).push(geo, mat, blobs);
  const lay = () => { hr = clamp(Math.min(F.W, F.H) * .03, 9, 16); }, put = () => { o.x = rand(F.W * .12, F.W * .88); o.y = rand(F.H * .12, F.H * .88); orb.scale.setScalar(.01); }, tally = () => H.tally(`<b>${eaten}</b>/${goal}`); lay(); put(); tally(); H.tip('Drag anywhere to steer!'); G.set(foe, 0, -6.9); foe.lock = true; G.view({ y: .5, z: -.2 }, { x: 3.8, y: -5.4, z: -5, ly: .8 });
  const aim = e => { ptr = F.px(e); };
  /* turned phone: carry the runner, the orb and the trail over to the new court */
  let W0 = F.W, H0 = F.H; const turn = () => { const u = F.W / W0, v = F.H / H0; W0 = F.W; H0 = F.H; for (const q of [pos, o, ...trail]) { q.x *= u; q.y *= v; } ptr = null; lay(); };
  return { resize: turn, over(won) { orb.visible = false; if (won) blobs.visible = false; }, s: () => ({ F, pos, o, trail, a, speed, TURN, hr }),
    tick(dt, live) {
      if (live) {
        const q = G.axis(); if (ptr) want = Math.atan2(ptr.y - pos.y, ptr.x - pos.x); else if (q.x || q.y) want = Math.atan2(q.y, q.x); const df = Math.atan2(Math.sin(want - a), Math.cos(want - a)); a += clamp(df, -TURN * dt, TURN * dt); hero.tilt = clamp(-df * .3, -.3, .3); pos.x += Math.cos(a) * speed * dt; pos.y += Math.sin(a) * speed * dt; if (pos.x < 0) pos.x += F.W; if (pos.x > F.W) pos.x -= F.W; if (pos.y < 0) pos.y += F.H; if (pos.y > F.H) pos.y -= F.H;
        acc += speed * dt; if (acc >= hr * 1.1) { acc = 0; trail.push({ x: pos.x, y: pos.y, s: rand(.85, 1.1) }); while (trail.length > 14 + eaten * 6) trail.shift(); }
        if (Math.hypot(pos.x - o.x, pos.y - o.y) < hr * 2.4) { eaten++; tally(); S.orbEat(); buzz(15); hero.thump(5); const p = F.at(o.x, o.y, .6); A.burst(p, { k: 'spark', n: 12, v: 6, s: .3, life: .4, c: ORB }); A.emit({ k: 'ring', ...p, s: .3, s1: 1.6, life: .35, c: ORB }); G.nudge(ORB); if (eaten >= goal) return G.win(3); put(); }
        for (let i = 0; i < trail.length - 6; i++) if (Math.hypot(pos.x - trail[i].x, pos.y - trail[i].y) < hr * 1.3) { A.text(hero.at, 'POISONED!', 'bad'); A.burst(hero.at, { k: 'smoke', n: 14, v: 3, s: .5, s1: 1.2, life: .8, c: VENOM, a: .7, add: .8 }); return G.lose(); }
      }
      if (!G.over) { const p = F.at(pos.x, pos.y); hero.x = hero.tx = p.x; hero.z = hero.tz = p.z; hero.vx = hero.vz = 0; hero.face = Math.atan2(Math.cos(a), Math.sin(a)); if (Math.hypot(hero.x - (hero.ox ?? hero.x), hero.z - (hero.oz ?? hero.z)) > 2) hero.turn = hero.face; hero.ox = hero.x; hero.oz = hero.z; hero.ph += dt * 11; hero.y = .16 + Math.abs(Math.sin(hero.ph)) * .13; }
      blobs.count = Math.min(MAX, trail.length); const r = hr * .85 * F.k; trail.forEach((t, i) => { if (i >= MAX) return; const p = F.at(t.x, t.y), e = Math.min(1, (i + 1) / 5) * t.s * r * (1.12 + .10 * Math.sin(A.time * 5 + i * .7)); m4.makeScale(e, e * .62, e); m4.setPosition(p.x, e * .28, p.z); blobs.setMatrixAt(i, m4); }); blobs.instanceMatrix.needsUpdate = true; if (trail.length && Math.random() < dt * 14) { const t = trail[Math.random() * trail.length | 0], p = F.at(t.x, t.y, .2); A.emit({ k: 'ring', ...p, vy: .8, s: .07, life: .7, c: 0xd8ff9a }); }
      if (orb.visible) { const e = orb.scale.x; orb.scale.setScalar(e + (.46 - e) * Math.min(1, dt * 9)); const p = F.at(o.x, o.y, .55 + .08 * Math.sin(A.time * 4)); orb.position.set(p.x, p.y, p.z); orb.rotation.y += dt * 3; A.dot({ k: 'ring', ...p, s: .6 + .06 * Math.sin(A.time * 5), c: ORB, a: .8 }); A.pool(p.x, 0, p.z, 1.3, ORB, 1); } foe.lookAt(hero.x, hero.z);
    },
    input: { down: aim, move: aim, up() { ptr = null; } } };
});
export default duel({ id: 'snaketrail', build, flat });
