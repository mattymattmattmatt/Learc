/* Power Strike → "Iron Jaw". A close-quarters duel with Chomper.
   READ  – he marks where he will bite; swipe (or tap) aside, swipe up to
           clear the ground-shock. Leave it late and time bends for you.
   BREAK – the last bite of a chain sticks in the paving. HOLD to gather
           power, LET GO on the gold: one armour plate off, two for the
           bright line in the middle.
   Strip every plate to win; three bites and you are out. */
import { clamp, rand, sfx, buzz, S } from '../util.js';
import { openArena, hud, powerRing } from '../arena3d.js';
import { duel, controls } from './live.js';
import flat from './flat/powerstrike.js';

const GOLD = 0xffcf6a, RED = 0xff3d22, TEAL = 0x57e6d2;

async function build(area, ctx) {
  const A = await openArena(area, { set: 'land', hero: ctx.hero, foe: ctx.foe, foeSize: 4.3, heroSize: 1.8 }); if (!A) return null;
  const { hero, foe } = A, d = ctx.difficulty, k = clamp((d - 1) / 11, 0, 1), N = d <= 4 ? 4 : d <= 8 ? 5 : 6;
  const H = hud(A, ctx, { hearts: 3, bar: N }), ring = powerRing(A, { width: .23 - .10 * k });
  const HZ = Math.min(1.5, A.zMax() - .7), FZ = -3.7, step = Math.min(2.1, A.bounds(HZ) * .66), CAM = { y: -2.9, z: -2.3, ly: .5 };
  Object.assign(hero, { x: 0, tx: 0, z: HZ, tz: HZ, speed: 17 }); Object.assign(foe, { x: 0, tx: 0, z: FZ, tz: FZ, speed: 14 }); foe.lookAt(0, HZ); foe.turn = foe.face; hero.lookAt(0, FZ); hero.turn = hero.face;
  A.jump({ x: -4.4, y: -6.6, z: -6.8, ly: 1.2, lx: .6 }); A.cam(CAM, 1.6);
  let hp = 3, left = N, lane = 0, hits = 0, state = 'count', movedAt = -9, airAt = -9, round = 0, crisp = 0, threat = null, finish, taught = 0, orbit = 0, over = false; const plates = [];
  for (let i = 0; i < N; i++) plates.push(A.prop('plate', { s: .60, rim: 0x9a3cff, rimK: .5 }));
  const pass = t => A.tween(t, () => {});

  A.onUpdate((dt, raw) => {
    A.motes(dt); if (foe.rimK) foe.rim(0x9a3cff, .5 + .3 * Math.sin(A.time * 2.4)); hero.lookAt(foe.x * .5, FZ);
    orbit += dt * (state === 'open' ? .35 : .95); plates.forEach((p, i) => { const a = orbit + i * 6.283 / plates.length, R = foe.r + 1.0; p.position.set(foe.x + Math.sin(a) * R, foe.y + foe.h * .50 + .16 * Math.sin(A.time * 2 + i * 2), foe.z + Math.cos(a) * R * .82); p.rotation.set(1.45, Math.sin(a) * .75, 0, 'YXZ'); });
    const v = ring.update(dt, raw); if (v === 'over' && state === 'open') landed(-1);
    if (ring.on) { hero.crouch = Math.min(1, ring.p * 1.2); if (Math.random() < dt * 40) { const a = rand(6.283), q = rand(1.2, 1.9); A.emit({ k: 'spark', x: hero.x + Math.cos(a) * q, y: rand(.2, 1.7), z: hero.z + Math.sin(a) * q, vx: -Math.cos(a) * 5, vz: -Math.sin(a) * 5, s: .22, life: .3, c: GOLD }); } A.pool(hero.x, 0, hero.z, 2.4, GOLD, ring.p * .5); if (ring.grade() && !ring.hot) { ring.hot = true; S.tick(); buzz(8); } } else hero.crouch *= Math.exp(-dt * 12);
  });

  /* ── hands ── */
  let sx = 0, sy = 0, used = false;
  const go = n => { if (state !== 'read') return; const t = clamp(lane + n, -1, 1); if (t === lane) return; lane = t; hero.tx = lane * step; movedAt = A.time; S.whoosh(); hero.thump(2.5); A.dust(hero, 5, 2.4, .4); };
  const jump = () => { if (state !== 'read' || A.time - airAt < .62) return; airAt = A.time; S.hop(); hero.thump(4); A.dust(hero, 5, 2.4, .4); A.tween(.58, p => { hero.y = Math.sin(Math.PI * p) * 1.7; if (p === 1) hero.thump(-4); }); };
  const press = () => { if (state === 'open' && ring.open && !ring.on) { ring.hot = false; ring.press(); H.tip('Let go on the gold'); } }, letGo = () => { if (state === 'open' && ring.on) landed(ring.release()); };
  const C = controls(A, {
    down(e) { sx = e.clientX; sy = e.clientY; used = false; press(); },
    move(e) { if (used || state !== 'read') return; const x = e.clientX - sx, y = e.clientY - sy; if (y < -34 && -y > Math.abs(x)) { used = true; jump(); } else if (Math.abs(x) > 26) { used = true; go(Math.sign(x)); } },
    up(e) { if (state === 'open') return letGo(); if (!used && Math.hypot(e.clientX - sx, e.clientY - sy) < 14) { const q = A.toScreen(hero.at).x, w = e.clientX - q; if (Math.abs(w) > 24) go(Math.sign(w)); } },
    keys(key, on) { if (key === ' ' || key === 'Enter') { if (state === 'open') on ? press() : letGo(); else on && jump(); return; } if (!on) return; if (key === 'ArrowLeft' || key === 'a') go(-1); if (key === 'ArrowRight' || key === 'd') go(1); if (key === 'ArrowUp' || key === 'w') jump(); }
  });

  /* ── the chain of bites ── */
  async function chain() {
    state = 'read'; round++; A.cam(CAM, 4); const n = Math.min(5, 1 + Math.round(k * 2.2) + (round > 2 ? 1 : 0) + (left <= 2 ? 1 : 0)); if (round === 1) H.tip('Swipe or tap to sidestep');
    for (let i = 0; i < n; i++) { const shock = (round > 1 || d > 7) && i < n - 1 && Math.random() < .34 || (round === 2 && i === 0); await (shock ? quake() : bite(i === n - 1)); if (over) return; await pass(.16 - .10 * k); if (over) return; }
    await opening();
  }
  const tele = () => Math.max(.74, 1.34 - .50 * k - round * .014);
  async function bite(last) {
    const two = Math.random() < .22 + .5 * k; let set = two ? [lane, clamp(lane + (Math.random() < .5 ? -1 : 1), -1, 1)] : [lane]; if (two && set[0] === set[1]) set[1] = lane === 0 ? 1 : 0; const T = tele(), feint = d > 5 && Math.random() < .22 + .16 * k;
    const show = (ls, t) => { threat = { lanes: ls, at: A.time + t }; const m = ls.map(l => A.mark('lane', { x: l * step, z: (HZ + FZ) / 2 + .7, w: step * .94, len: HZ - FZ + 2.1, life: t, c: RED })); const mid = ls.reduce((a, b) => a + b, 0) / ls.length; foe.tx = mid * step * .7; foe.lookAt(mid * step * 1.3, HZ); return m; };
    let m = show(set, T); S.bossWarn(); foe.play('spit', .46 / T * .72); foe.crouch = .5;
    if (feint) { await pass(T * .42); if (over) return; m.forEach(x => x.kill()); const o = [-1, 0, 1].filter(l => !set.includes(l)); set = [o[Math.random() * o.length | 0]]; if (set[0] !== lane && Math.random() < .7) set = [lane]; const t2 = Math.max(.80, T * .85); foe.thump(4); S.tick(); m = show(set, t2); await pass(t2); } else await pass(T);
    if (over) return; foe.crouch = 0; const mid = set.reduce((a, b) => a + b, 0) / set.length, x0 = foe.x, z0 = foe.z, x1 = mid * step, z1 = HZ - foe.r - .35; foe.lock = true; foe.play('lunge', 1.5); sfx(ctx.foe.sfx, .35);
    await A.tween(.13, p => { foe.x = x0 + (x1 - x0) * p; foe.z = z0 + (z1 - z0) * p; });
    const hit = set.includes(lane) || (A.time - movedAt < .035 && set.includes(clamp(Math.round(hero.x / step), -1, 1)));
    for (const l of set) { const p = { x: l * step, y: .8, z: HZ }; A.emit({ k: 'slash', ...p, y: 1.5, s: 1.35, s1: 1.0, life: .2, c: 0xffb060, a: .45, add: .8, r: 0 }); A.emit({ k: 'slash', ...p, y: .5, s: 1.35, s1: 1.0, life: .2, c: 0xffb060, a: .45, add: .8, r: Math.PI }); A.dust({ x: p.x, y: 0, z: HZ }, 8, 4); A.debris({ x: p.x, y: 0, z: HZ - .3 }, 5, 5); }
    S.bossSlam(); A.shake(.5); threat = null;
    if (hit) hurt(); else if (A.time - movedAt < .42) { crisp++; A.slow(.25, .28); S.combo(); A.text(hero.at, 'Perfect!', 'good'); A.emit({ k: 'ring', x: hero.x, y: .7, z: hero.z, s: .5, s1: 2, life: .35, c: TEAL }); } else S.paddleBounce();
    if (over) return; if (last && !hit) { foe.z = z1; return; }             // jaws stuck fast
    await pass(.10); const x2 = foe.x, z2 = foe.z; await A.tween(.24, p => { foe.x = x2 + (0 - x2) * p * .4; foe.z = z2 + (FZ - z2) * p; }); foe.lock = false; foe.tx = 0; foe.tz = FZ; foe.lookAt(0, HZ);
  }
  async function quake() {
    const T = tele() * .9; if (taught < 2) { taught++; H.tip('Swipe up to jump'); } threat = { jump: true, at: A.time + T + .28 }; foe.lookAt(0, HZ); foe.play('slam', .7 / (T + .1) * .62); S.bossWarn(); A.mark('lane', { x: 0, z: HZ, w: step * 3.1, len: 1.7, life: T + .28, c: TEAL }); await pass(T); if (over) return;
    S.diveSlam(); A.shake(.8); foe.thump(-9); A.dust(foe, 16, 6); const w = A.mark('ring', { x: foe.x, z: FZ, r: 1, life: 3, hold: true, gap: 0, gapW: 0, c: TEAL });
    await A.tween(.28, p => { w.r = 1 + p * (HZ - FZ); }); threat = null; A.debris({ x: hero.x, y: 0, z: HZ }, 6, 5); A.tween(.2, p => { w.r = 1 + (HZ - FZ) + p * 3; if (p === 1) w.kill(); });
    if (hero.y < .42) hurt(); else { S.ropePass(); A.text(hero.at, 'Clear!', 'good'); }
  }
  function hurt() {
    hp--; hits++; crisp = 0; H.hearts(hp); hero.flash(0xffffff); hero.play('ouch', .9); hero.ghost = .9; S.dodgeHit(); buzz(80); A.hit({ x: hero.x, y: .9, z: hero.z }, 0xff7a4a, .8); A.shake(1); A.slow(.06, .12); if (hp <= 0) lose();
  }

  /* ── the opening ── */
  let settle = null;
  async function opening() {
    state = 'open'; foe.lock = true; foe.sway = .05; lane = 0; hero.tx = 0; const z0 = foe.z, zt = Math.min(foe.z, HZ - foe.r - 1.5), x0 = foe.x; await A.tween(.16, p => { foe.z = z0 + (zt - z0) * p; foe.x = x0 * (1 - p); }); foe.lookAt(0, HZ); foe.play('bow', 1.4); A.cam({ y: -4.0, z: -3.5, ly: .55, zoom: 1.05 }, 5);
    H.call('Now!', 'gold'); H.tip('Hold to gather power'); S.drawSignal(); ring.time = (1.30 - .42 * k) * (crisp ? 1.12 : 1); ring.w = (.23 - .10 * k) * (crisp ? 1.2 : 1); ring.show({ x: 0, y: foe.h * .52, z: foe.z + foe.r + .3 }, A.wide ? 2.9 : 2.5);
    const id = {}; settle = id; A.after(3.6 - 1.1 * k, function late() { if (settle !== id || over) return; if (ring.on) return; ring.hide(); H.call('Too slow', 'bad'); recover(); });
  }
  async function landed(g) {
    if (state !== 'open') return; state = 'hit'; settle = null; ring.hide(); H.tip(''); hero.lock = true; const z0 = hero.z, z1 = foe.z + foe.r + .55;
    S.swipe(); hero.play('lunge', 1.9); await A.tween(.17, p => { hero.z = z0 + (z1 - z0) * p * p; hero.y = Math.sin(Math.PI * Math.min(1, p)) * .9; A.emit({ k: 'glow', x: hero.x, y: hero.y + .7, z: hero.z, s: .55, s1: .1, life: .3, c: GOLD }); }); hero.y = .2;
    const at = { x: 0, y: foe.h * .46, z: foe.z + foe.r + .1 };
    if (g > 0) {
      const n = Math.min(left, g); left -= n; H.bar(left); foe.calmDown(); foe.play('ouch', .8); foe.flash(0xffffff); foe.thump(-9 - 3 * g); S.strikeGreen(); g === 2 ? S.bullseye() : S.hit(); buzz(g === 2 ? 90 : 50); A.hit(at, GOLD, g === 2 ? 1.6 : 1.15); A.shake(g === 2 ? 1.25 : .9); A.slow(.04, g === 2 ? .2 : .12); A.text({ x: 0, y: foe.h * .9, z: foe.z }, g === 2 ? 'Power strike!' : 'Solid hit', 'good');
      for (let i = 0; i < n; i++) fling(plates.pop());
      if (left <= 0) return win();
    } else { S.bad(); foe.thump(2); A.burst(at, { k: 'spark', n: 9, v: 6, s: .25, life: .3, c: 0xffe6b0 }); A.shake(.35); A.text(hero.at, g < 0 ? 'Held too long' : 'Clang!', 'bad'); }
    await pass(.2); const z2 = hero.z; await A.tween(.26, p => { hero.z = z2 + (HZ - z2) * p; hero.y = Math.sin(Math.PI * p) * .8; }); hero.y = 0; hero.lock = false; hero.tz = HZ; hero.vz = 0; A.dust(hero, 5, 2); recover();
  }
  function fling(p) { const x = p.position.x, y = p.position.y, z = p.position.z, a = rand(-1, 1), v = rand(5, 8); S.brickBreak(); A.debris({ x, y, z }, 4, 4, 0xd8a850, .35); A.tween(1.1, q => { p.position.set(x + a * v * q, Math.max(.2, y + 6.5 * q - 11 * q * q), z + (1.5 + Math.abs(a) * 2) * q); p.rotation.x += .32; p.rotation.y += .2; p.scale.setScalar(.60 * (1 - Math.max(0, q - .75) * 4)); if (q === 1) A.drop(p); }); }
  async function recover() {
    if (over) return; state = 'wait'; foe.sway = 0; crisp = 0; foe.calmDown(); foe.play('roar', 1.5); A.cam(CAM, 4); const z0 = foe.z; await A.tween(.3, p => { foe.z = z0 + (FZ - z0) * p; foe.y = Math.sin(Math.PI * p) * .7; }); foe.y = 0; foe.lock = false; foe.x = foe.tx = 0; foe.tz = FZ; foe.vz = 0; foe.thump(-6); A.dust(foe, 10, 4); A.shake(.35); if (!over) chain();
  }
  async function win() {
    over = true; state = 'won'; A.slow(.16, .8); H.call('Knockout!', 'gold'); foe.rim(0x9a3cff, 0); foe.rimK = 0; foe.sway = 0; S.crystalBurst(); A.burst(foe.at, { k: 'spark', n: 46, v: 13, s: .42, life: .8, c: 0xb46bff, drag: 2.4 }); A.burst(foe.at, { k: 'glow', n: 24, v: 6, s: .5, life: 1, c: GOLD, drag: 2 }); A.emit({ k: 'ring', ...foe.at, s: 1, s1: 7, life: .7, c: 0xd9a8ff });
    const z0 = foe.z, h0 = hero.z; await A.tween(.42, p => { foe.z = z0 - 2 * p; foe.y = Math.sin(Math.PI * p) * 1.1; hero.z = h0 + 1.1 * p; hero.x = 1.15 * p; hero.y = Math.sin(Math.PI * p) * 1.2; }); foe.y = hero.y = 0; foe.thump(-10); A.dust(foe, 16, 5); S.bossSlam(); A.shake(.5); hero.lock = false; hero.tx = hero.x; hero.tz = hero.z; await pass(.35);
    foe.calmDown(); foe.lookAt(0, 9); A.cam({ y: -3.9, z: -3.0, ly: .7 }, 2.4); hero.play('cheer'); foe.play('cheer'); S.good(); await pass(1.5); end(true);
  }
  async function lose() { over = true; state = 'lost'; ring.hide(); H.tip(''); hero.lock = true; hero.ghost = 0; hero.play('fall'); sfx(ctx.foe.sfx, .7); A.cam({ x: hero.x * .6, y: -4.8, z: -3.6, lx: hero.x * .8, zoom: 1.15 }, 3); await pass(.5); foe.play('roar'); await pass(1.1); end(false); }
  function end(w) { C.off(); finish({ win: w, stars: w ? (hits ? 2 : 3) : 1 }); }
  try { window.__duel = { id: 'powerstrike', A, get s() { return { hp, left, lane, state, threat, ring, step, hits, round, hero, foe }; }, go, jump, press, letGo }; } catch {}
  return { arena: A, fight: () => new Promise(r => { finish = r; chain(); }) };
}

export default duel({ id: 'powerstrike', name: 'Iron Jaw', icon: '🎯', howto: 'SWIPE clear of the bites. When his jaws stick, HOLD to gather power and LET GO on the gold!', star3: 'Win without being bitten', build, flat });
