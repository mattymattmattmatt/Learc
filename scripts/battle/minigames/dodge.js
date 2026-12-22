/* Dodge → "Ember Dance". A running battle in the temple court.
   Fertle's tongue is fire: spat, lobbed, swept and ringed. Every danger is
   marked on the paving first. Slip past one by a whisker and it feeds your
   SPIRIT; when the seal is full, tap to leap in and break one of the three
   bonds of Glob's spell. Break them all to win; three burns and you are out. */
import { clamp, rand, sfx, buzz, S } from '../util.js';
import { openArena, hud } from '../arena3d.js';
import { duel, runner } from './live.js';
import flat from './flat/dodge.js';

const HOT = 0xff5a14, GOLD = 0xffcf6a, SPIRIT = 0x7ff0dc;

async function build(area, ctx) {
  const A = await openArena(area, { set: 'land', hero: ctx.hero, foe: ctx.foe, foeSize: 4.6 }); if (!A) return null;
  const { hero, foe } = A, d = ctx.difficulty, BONDS = 3, k = clamp((d - 1) / 13, 0, 1);
  const H = hud(A, ctx, { hearts: 3, bar: BONDS, action: 'Strike' }); H.act.classList.add('wait');
  const zN = A.zMax(); hero.x = hero.tx = 0; hero.z = hero.tz = zN - 1; A.jump({ y: -4.2, z: -5.5, x: 2.2, ly: .8, zoom: 1.15 }); A.cam({}, 1.5); foe.lookAt(0, 4); foe.turn = foe.face;
  let hp = 3, bonds = BONDS, spirit = 0, safe = 0, state = 'count', gap = 1.1, close = 0, last = -1, hits = 0, streak = 0, finish; const blame = [], shots = [], bombs = [], lanes = [], rings = [], burns = [];
  const hurtR = .42, mul = 1 - .34 * k;                         // telegraph time shrinks with difficulty
  const mouth = () => ({ x: foe.x + Math.sin(foe.turn) * foe.r * .95, y: foe.h * .56, z: foe.z + Math.cos(foe.turn) * foe.r * .95 });

  A.onUpdate((dt, raw) => {
    A.motes(dt); if (foe.rimK) foe.rim(0x9a3cff, state === 'won' ? 0 : .55 + .3 * Math.sin(A.time * 2.4));
    if (state === 'count') return;
    run.update(); hero.lookAt(foe.x, foe.z); if (state === 'fight') foe.lookAt(hero.x, hero.z);
    A.cam({ x: hero.x * .16, lx: hero.x * .10, z: spirit >= 1 ? -.5 : 0 }, 3); safe = Math.max(0, safe - dt);
    if (state === 'fight') { gain(.04 * dt); gap -= dt; if (gap <= 0) attack(); }
    if (spirit >= 1 && Math.random() < dt * 26) A.emit({ k: 'glow', x: hero.x + rand(-.6, .6), y: rand(0, 1), z: hero.z + rand(-.6, .6), vy: rand(1.4, 3), s: .16, life: .6, c: SPIRIT });
    update(dt);
  });
  const run = runner(A, hero, { zNear: zN, zFar: -2.2, speed: 10.5, onTap: () => strike() }); H.act.addEventListener('pointerdown', e => { e.stopPropagation(); strike(); });

  /* ── Fertle's repertoire ── */
  const MOVES = [spit, lob, lanesOut, spitFan, ringOut];
  function attack() {
    const pool = bonds === 3 && d < 5 ? 3 : bonds === 3 ? 4 : 5; let i; do i = Math.random() * pool | 0; while (i === last); last = i; MOVES[i]();
    gap = [1.75, 2.0, 2.2, 1.6, 2.3][i] * (1.24 - .40 * k) * (bonds === 1 ? .84 : 1);
  }
  const seq = (n, every, f) => { for (let i = 0; i < n; i++) A.after(i * every + .01, () => state === 'fight' && f(i)); };
  function shot(a, sp) { const m = mouth(), g = A.prop('ember', { s: .34, rim: 0xff4a0c, rimK: 2.2, tint: 0x6a5550, shadow: true }); shots.push({ g, x: m.x, z: m.z, y: m.y, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, near: false, t: 0 }); S.shoot(); A.burst(m, { k: 'flame', n: 5, v: 2, s: .5, life: .3, c: HOT, a: .85, add: .6 }); }
  const aim = lead => { const m = mouth(), t = Math.hypot(hero.x - m.x, hero.z - m.z) / 9; return Math.atan2(hero.x + hero.vx * t * lead - m.x, hero.z + hero.vz * t * lead - m.z); };
  function spit() { const n = 2 + Math.round(k * 2) + (bonds < 3 ? 1 : 0), sp = 5.9 + d * .36; foe.play('spit', .8); seq(n, .42 - .1 * k, () => { foe.play('spit', 1.7); A.after(.22, () => state === 'fight' && shot(aim(d > 4 ? .5 : .1), sp)); }); }
  function spitFan() { foe.play('roar', 1.6); S.bossWarn(); A.after(.55 * mul + .1, () => { if (state !== 'fight') return; foe.play('spit', 1.4); const a = aim(0), n = d > 6 ? 7 : 5; for (let i = 0; i < n; i++) shot(a + (i - (n - 1) / 2) * .25, 5.4 + d * .32); A.shake(.25); }); }
  function lob() {
    const n = 3 + Math.round(k * 4); foe.play('spit', .9); S.blast();
    seq(n, .2, i => { const b = A.bounds(hero.z), x = clamp(i % 3 ? rand(-b, b) : hero.x + hero.vx * .3, -b, b), z = i % 3 ? rand(-3.4, zN) : hero.z, t = 1.25 * mul + .12, r = 1.25; const g = A.prop('ember', { s: .55, rim: 0xff4a0c, rimK: 2.2, tint: 0x6a5550 }), m = mouth(); A.mark('circle', { x, z, r, life: t, c: 0xff4a1e }); bombs.push({ g, x0: m.x, y0: m.y, z0: m.z, x, z, r, t: 0, d: t }); });
  }
  function lanesOut() {   // the tongue lashes down three of five lanes
    const keep = clamp(Math.round((hero.x / A.bounds(0)) * 1.6) + (Math.random() < .5 ? -1 : 1), -2, 2), n = d > 7 ? 1 : 2, free = new Set([keep]); while (free.size < n) free.add((Math.random() * 5 | 0) - 2); foe.play('roar', 1.2); S.bossWarn(); const w = A.bounds(0) * 2.1 / 5, t = 1.15 * mul + .2;
    for (let i = -2; i <= 2; i++) if (!free.has(i)) { const x = i * w; A.mark('lane', { x, z: -.4, w: w * .92, len: 9.5, life: t, c: 0xff4a1e }); lanes.push({ x, w: w * .46, t: -t }); }
  }
  function ringOut() { foe.play('slam', .9); A.after(.42, () => { if (state !== 'fight') return; S.bossSlam(); A.shake(.6); A.dust({ x: foe.x, y: 0, z: foe.z + 1 }, 14, 5); const n = bonds === 1 && d > 3 ? 2 : 1; seq(n, .75, () => { const g = rand(-.75, .75), gw = .42 - .1 * k, ang = Math.PI * 1.5 + g; rings.push({ m: A.mark('ring', { x: foe.x, z: foe.z, r: 1, life: 9, hold: true, gap: ang, gapW: gw, c: 0xff6a1e }), r: 1.4, ang, gw, v: 4.3 + d * .16 }); }); }); }

  /* ── what it does to you, and you to it ── */
  function gain(v) { if (state !== 'fight') return; const was = spirit; spirit = Math.min(1, spirit + v); H.meter(spirit); if (spirit >= 1 && was < 1) { S.wailLock(); H.act.classList.remove('wait'); H.call('Spirit full!', 'gold'); H.tip('Tap to strike'); A.burst(hero.at, { k: 'glow', n: 16, v: 4, s: .3, life: .5, c: SPIRIT }); buzz(20); } }
  function graze(p) { if (safe > 0 || state !== 'fight') return; streak++; gain(.18 - .03 * k); S.paddleBounce(); A.text(hero.at, streak > 2 ? `Close! ×${streak}` : 'Close!', 'good'); A.emit({ k: 'ring', x: hero.x, y: .5, z: hero.z, s: .5, s1: 1.7, life: .3, c: SPIRIT }); if (streak % 3 === 0) { A.slow(.35, .22); S.whoosh(); } }
  function burnt(x, z, by) {
    if (safe > 0 || state !== 'fight') return; hp--; blame.push(by); hits++; streak = 0; safe = 1.5; hero.ghost = 1.4; H.hearts(hp); hero.flash(0xffffff); hero.play('ouch'); const a = Math.atan2(hero.x - x, hero.z - z); hero.vx += Math.sin(a) * 9; hero.vz += Math.cos(a) * 9; S.dodgeHit(); buzz(70); A.shake(.7); A.slow(.12, .1); A.burst(hero.at, { k: 'flame', n: 12, v: 4, s: .6, life: .45, c: HOT, a: .85, add: .6 });
    if (hp <= 0) lose();
  }
  function clear() { for (const s of shots) { A.burst({ x: s.x, y: s.y, z: s.z }, { k: 'smoke', n: 3, v: 1, s: .3, s1: .7, life: .5, c: 0x8a7a66, add: 1, a: .5 }); A.drop(s.g); } for (const b of bombs) A.drop(b.g); for (const r of rings) r.m.kill(); for (const b of burns) b.m.kill(); A.scene && marksOff(); shots.length = bombs.length = lanes.length = rings.length = burns.length = 0; }
  const marksOff = () => { A.scene.children.filter(o => o.renderOrder === -7).forEach(o => { o.visible = false; }); };
  async function strike() {
    if (state !== 'fight' || spirit < 1) return; state = 'strike'; spirit = 0; H.meter(0); H.act.classList.add('wait'); H.tip(''); run.free = false; clear(); safe = 9; hero.lock = true; const x0 = hero.x, z0 = hero.z, tx = foe.x + (x0 > 0 ? .5 : -.5), tz = foe.z + foe.r + .5;
    S.hop(); hero.thump(5); A.cam({ x: tx * .5, y: -3.2, z: -5.4, ly: .9, zoom: 1.12 }, 7); A.slow(.6, .3);
    await A.tween(.46, p => { const e = p * p * (3 - 2 * p); hero.x = x0 + (tx - x0) * e; hero.z = z0 + (tz - z0) * e; hero.y = Math.sin(Math.PI * Math.min(1, p * .86 + .02)) * 3.1; A.emit({ k: 'glow', x: hero.x, y: hero.y + .8, z: hero.z, s: .5, s1: .1, life: .35, c: SPIRIT }); });
    bonds--; H.bar(bonds); const at = { x: (hero.x + foe.x) / 2, y: foe.h * .5, z: tz - .2 }; foe.flash(0xffffff); foe.play('ouch', .7); foe.thump(-8); S.strikeGreen(); S.hit(); buzz(60); A.hit(at, GOLD, 1.35); A.burst(at, { k: 'spark', n: 20, v: 9, s: .3, life: .5, c: 0xb46bff, drag: 2 }); A.shake(1); A.slow(.05, .12); A.debris({ x: foe.x, y: 0, z: tz }, 8, 5);
    if (bonds <= 0) return win(x0, z0);
    H.call(bonds === 1 ? 'One bond left!' : 'A bond breaks!', 'gold'); await A.tween(.16, () => {}); const x1 = hero.x, z1 = hero.z, y1 = hero.y;
    A.cam({}, 3); await A.tween(.5, p => { hero.x = x1 + (0 - x1) * p; hero.z = z1 + (zN - 1 - z1) * p; hero.y = y1 * (1 - p) + Math.sin(Math.PI * p) * 1.6; }); hero.y = 0; hero.lock = false; hero.vx = hero.vz = 0; hero.thump(-5); A.dust(hero, 8); run.reset(); run.free = true; safe = .9; state = 'fight'; gap = .7; foe.play('roar', 1.2); sfx(ctx.foe.sfx, .5);
  }
  async function win() {
    state = 'won'; A.slow(.22, .7); foe.rim(0x9a3cff, 0); foe.rimK = 0; foe.play('hop'); H.call('Spell broken!', 'gold'); S.crystalBurst(); A.burst(foe.at, { k: 'spark', n: 46, v: 13, s: .42, life: .8, c: 0xb46bff, drag: 2.4 }); A.burst(foe.at, { k: 'glow', n: 26, v: 6, s: .5, life: 1, c: GOLD, drag: 2 }); A.emit({ k: 'ring', ...foe.at, s: 1, s1: 7, life: .7, c: 0xd9a8ff });
    const y1 = hero.y, z1 = hero.z, x1 = hero.x; await A.tween(.5, p => { hero.y = y1 * (1 - p) + Math.sin(Math.PI * p) * 1.2; hero.z = z1 + 1.9 * p; hero.x = x1 + (x1 > foe.x ? 1.2 : -1.2) * p; }); hero.y = 0; hero.tx = hero.x; hero.tz = hero.z; hero.face = Math.PI * .02; hero.lookAt(0, 9); foe.lookAt(0, 9); A.cam({ y: -4.4, z: -6.2, ly: 1.0, zoom: 1.12 }, 2.4); hero.play('cheer'); foe.play('cheer'); S.good(); await A.tween(1.55, () => {}); done(true);
  }
  async function lose() { state = 'lost'; clear(); run.free = false; hero.lock = true; hero.ghost = 0; hero.play('fall'); sfx(ctx.foe.sfx, .7); A.cam({ x: hero.x * .3, y: -3.4, z: -2.6, lx: hero.x * .7, zoom: 1.2 }, 3); H.tip(''); foe.play('roar'); await A.tween(1.5, () => {}); done(false); }
  function done(w) { run.off(); finish({ win: w, stars: w ? (hits ? 2 : 3) : 1 }); }

  function update(dt) {
    let fx = 0, fz = 0, fk = 0;
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i]; s.t += dt; s.x += s.vx * dt; s.z += s.vz * dt; s.y += (.62 - s.y) * Math.min(1, dt * 5); s.g.position.set(s.x, s.y, s.z); s.g.rotation.x += dt * 9; s.g.rotation.y += dt * 5; A.flame(s.x - s.vx * .02, s.y - .25, s.z - s.vz * .02, .8, HOT); A.pool(s.x, 0, s.z, 2.4, HOT, .7); fx = s.x; fz = s.z; fk = 1;
      const q = Math.hypot(s.x - hero.x, s.z - hero.z);
      if (q < hurtR + .20) { A.drop(s.g); shots.splice(i, 1); burnt(s.x, s.z, 'shot'); if (state !== 'fight') return; continue; }
      if (!s.near && q < 1.45 && (s.x - hero.x) * s.vx + (s.z - hero.z) * s.vz > 0) { s.near = true; graze(); }
      if (s.z > zN + 5 || Math.abs(s.x) > 10 || s.z < -12) { A.drop(s.g); shots.splice(i, 1); }
    }
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i]; b.t += dt; const p = Math.min(1, b.t / b.d); b.g.position.set(b.x0 + (b.x - b.x0) * p, b.y0 * (1 - p) + Math.sin(Math.PI * p) * 5.4, b.z0 + (b.z - b.z0) * p); b.g.rotation.x += dt * 6; A.flame(b.g.position.x, b.g.position.y, b.g.position.z, .9, HOT);
      if (p >= 1) { A.drop(b.g); bombs.splice(i, 1); S.bomb(); A.shake(.35); A.hit({ x: b.x, y: .3, z: b.z }, 0xff8a3a, .8); A.burst({ x: b.x, y: .1, z: b.z }, { k: 'flame', n: 12, v: 3.4, s: .8, life: .5, c: HOT, a: .85, add: .6, flat: 1, up: 1.4 }); A.dust({ x: b.x, y: 0, z: b.z }, 7, 4); A.debris({ x: b.x, y: 0, z: b.z }, 4, 4);
        burns.push({ x: b.x, z: b.z, t: 1.5 + k, m: A.mark('scorch', { x: b.x, z: b.z, r: 1.25, life: 4.5, out: 1.5, c: 0xff5a14, gap: rand(9) }) }); const q = Math.hypot(b.x - hero.x, b.z - hero.z); if (q < b.r * .92 + .2) { burnt(b.x, b.z, 'bomb'); if (state !== 'fight') return; } else if (q < b.r + 1) graze(); }
    }
    for (let i = burns.length - 1; i >= 0; i--) { const b = burns[i]; b.t -= dt; if (b.t <= 0) { burns.splice(i, 1); continue; } if (Math.random() < dt * 16) A.flame(b.x + rand(-.7, .7), 0, b.z + rand(-.7, .7), .75, HOT); A.pool(b.x, 0, b.z, 2.2, HOT, .5); if (Math.hypot(b.x - hero.x, b.z - hero.z) < .85) { burnt(b.x, b.z, 'fire'); if (state !== 'fight') return; } }
    let roar = false;
    for (let i = lanes.length - 1; i >= 0; i--) { const l = lanes[i], was = l.t; l.t += dt; if (was < 0 && l.t >= 0) { roar = true; A.shake(.55); }
      if (l.t >= 0) { for (let j = 0; j < 3; j++) { const z = rand(-4.6, zN + .8); if (Math.random() < dt * 40) A.flame(l.x + rand(-l.w, l.w) * .7, 0, z, rand(1.1, 1.8), HOT); } A.pool(l.x, .3, clamp(l.t * 16 - 5, -4, 2), 3.2, HOT, .8); const dx = Math.abs(hero.x - l.x); if (l.t < .5 && dx < l.w + .12) { burnt(l.x, hero.z - .1, 'lane'); if (state !== 'fight') return; } else if (l.t < .5 && !l.near && dx < l.w + .9) { l.near = true; graze(); } if (l.t > .62) lanes.splice(i, 1); } }
    if (roar) { S.blast(); foe.play('spit'); }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.r += r.v * dt; r.m.r = r.r / .9; for (let j = 0; j < 9; j++) { const a = rand(0, 6.283), g = Math.abs(Math.atan2(Math.sin(a - r.ang), Math.cos(a - r.ang))); const x = foe.x + Math.cos(a) * r.r, z = foe.z - Math.sin(a) * r.r; if (g > r.gw + .05 && z > -6 && z < zN + 2 && Math.abs(x) < 7) A.flame(x, 0, z, .9, HOT); }
      const dx = hero.x - foe.x, dz = hero.z - foe.z, q = Math.hypot(dx, dz); if (!r.hit && Math.abs(q - r.r) < .38) { const a = Math.atan2(-dz, dx), g = Math.abs(Math.atan2(Math.sin(a - r.ang), Math.cos(a - r.ang))); r.hit = true; if (g > r.gw - .02) { burnt(foe.x, foe.z, 'ring'); if (state !== 'fight') return; } else graze(); } if (r.r > 13) { r.m.kill(); rings.splice(i, 1); } }
    A.lights.fire.intensity += ((fk ? 12 : lanes.some(l => l.t > 0) ? 34 : 0) - A.lights.fire.intensity) * Math.min(1, dt * 10); if (fk) A.lights.fire.position.set(fx, 1, fz);
  }
  H.tip('Drag to run'); foe.play('roar', .7);
  // read-only view for automated playtests
  try { window.__duel = { id: 'dodge', A, get s() { return { blame, hp, bonds, spirit, state, shots, bombs, lanes, rings, burns, zN, hero, foe, hits }; }, put: (x, z) => run.free && run.put(x, z), strike }; } catch {}
  return { arena: A, fight: () => new Promise(r => { finish = r; state = 'fight'; gap = .5; A.after(3.2, () => { if (state === 'fight' && spirit < 1) H.tip('Near misses fill your spirit'); }); A.after(7, () => spirit < 1 && H.tip('')); }) };
}

export default duel({ id: 'dodge', name: 'Ember Dance', icon: '🔥', howto: 'DRAG to run. Slip past the flames by a whisker to fill your spirit, then TAP to strike back!', star3: 'Don’t take a single hit', build, flat });
