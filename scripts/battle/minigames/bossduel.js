/* Boss Duel → "The Obedience Crown". Glob's last stand, in three acts.
   Everything the realm has taught you comes back: run and weave as in Ember
   Dance, break as in Iron Jaw. His crown is studded with stolen gems, three
   to an act. Survive a wave of whichever power he is wearing; when his throne
   crashes, tap to leap in, HOLD to gather, LET GO on the gold.
     I   the throne   – cinders · stone
     II  the storm    – deluge  · tempest
     III the dark     – gale    · gloom, and everything at once
   Between acts a champion you freed charges in beside you. */
import { clamp, rand, sfx, buzz, S } from '../util.js';
import { allPets } from '../data.js';
import { openArena, hud, powerRing } from '../arena3d.js';
import { duel, runner } from './live.js';
import flat from './flat/bossduel.js';

const HOT = 0xff5a14, GOLD = 0xffcf6a, TEAL = 0x57e6d2, VIO = 0xa24bff, BOLT = 0x5f9dff, STONE = 0xe0b878;
const ACTS = [['cinders', 'stone'], ['deluge', 'tempest'], ['gale', 'gloom']];
const NAME = { cinders: 'Cinders', stone: 'Stone', deluge: 'The Deluge', tempest: 'The Tempest', gale: 'The Gale', gloom: 'The Gloom' };
const TINT = { cinders: 0xff5a14, stone: 0xe0a860, deluge: 0x35c8d8, tempest: 0x9ec4ff, gale: 0xa8e6c0, gloom: 0x9a3cff };
const FRIENDS = ['fertle', 'zappo', 'bo', 'chomper'];
const friendsFor = ctx => FRIENDS.filter(id => id !== ctx.hero.id).slice(0, 2).map(id => allPets().find(p => p.id === id)).filter(Boolean);

async function build(area, ctx) {
  const pals = friendsFor(ctx), A = await openArena(area, { set: 'king', hero: ctx.hero, foe: { kind: 'glob' }, foeSize: 5.4, heroSize: 1.8, extra: pals }); if (!A) return null;
  const { hero, foe, THREE } = A, d = ctx.difficulty, k = clamp((d - 6) / 9, 0, 1), base = d <= 8 ? 2 : 1, GEMS = 9;
  const H = hud(A, ctx, { hearts: 3, bar: GEMS }), ring = powerRing(A, { width: .23 - .09 * k }), zN = A.zMax(), FZ = -7.2, HOVER = 1.15, B = z => A.bounds(z);
  Object.assign(hero, { x: 0, tx: 0, z: zN - 1, tz: zN - 1 }); Object.assign(foe, { x: 0, z: FZ, y: HOVER, lock: true }); foe.lookAt(0, 6); foe.turn = foe.face; A.jump({ y: -5.4, z: -8.2, x: -2.4, ly: 1.6, lx: .4, zoom: 1.1 }); A.cam({}, 1.3);
  let hp = 3, gems = GEMS, act = 0, asp = 'cinders', hits = 0, state = 'count', safe = 0, over = false, waveT = 0, gap = 1, flip = 0, finish, close = 0, tide = null, wind = 0, gloom = 0, lastPat = null, mended = false; const blame = [];
  const crown = Array.from({ length: GEMS }, (_, i) => A.prop('gem', { s: .30, glass: true, tint: [0xe0182c, 0x18a86a, 0x3070ff][i / 3 | 0], rim: 0xffffff, rimK: .8 })), Hz = { shots: [], drops: [], bolts: [], waves: [], rings: [], fangs: [], twist: [], orbs: [], rocks: [] };
  const pass = t => A.tween(t, () => {}), fighting = () => state === 'wave';

  /* a wall of water with one way through */
  const waveG = (() => { const P = [], U = [], I = [], prof = [[1.1, 0], [.62, .32], [.36, .8], [.34, 1.25], [.56, 1.62], [.9, 1.66], [.62, 1.42], [.10, 1.2], [-.5, .5], [-1.2, 0]], X = 56; for (let i = 0; i <= X; i++) for (let j = 0; j < prof.length; j++) { P.push(-8 + 16 * i / X, prof[j][1], prof[j][0]); U.push(i / X, j / (prof.length - 1)); } const n = prof.length; for (let i = 0; i < X; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; })();
  const waveM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, toneMapped: false, uniforms: { uT: { value: 0 }, uG: { value: 0 }, uW: { value: 1.2 }, uH: { value: 1 } },
    vertexShader: 'uniform float uT, uG, uW, uH; varying vec3 p, n; varying vec2 v; void main(){ v = uv; p = position; float e = clamp((abs(position.x - uG) - uW) / 1.1, 0., 1.); e = e * e * (3. - 2. * e); p.y *= uH * e * (1. + .10 * sin(position.x * 2.3 + uT * 5.)); p.z = p.z * (.12 + .88 * e) + .16 * e * sin(position.x * 1.7 - uT * 4.); n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }',
    fragmentShader: `uniform float uT, uG, uW; varying vec3 p, n; varying vec2 v; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ if (abs(p.x - uG) < uW + .06) discard; float f = ns(vec2(p.x * 3., v.y * 9. - uT * 4.)) * .6 + ns(vec2(p.x * 9., v.y * 20. - uT * 7.)) * .4; float up = clamp(p.y / 1.6, 0., 1.); vec3 c = mix(vec3(.004,.05,.075), vec3(.02,.36,.40), up); c += vec3(.03,.22,.24) * pow(1. - abs(n.z), 2.); c = mix(c, vec3(.72,.95,.92), clamp((f - .62 + up * up * .42) * 4., 0., 1.) * .9);
        float e = clamp((uW + .5 - abs(p.x - uG)) * 2.5, 0., 1.); c = mix(c, vec3(.85,1.,.97), e * .8); gl_FragColor = vec4(c, .94);
        #include <colorspace_fragment>
      }` }); (A.trash ||= []).push(waveG, waveM);
  /* a whirlwind */
  const twG = new THREE.CylinderGeometry(1, .16, 3.4, 26, 12, true); twG.translate(0, 1.7, 0); const twM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, uniforms: { uT: { value: 0 } }, vertexShader: 'uniform float uT; varying vec2 v; void main(){ v = uv; vec3 p = position; p.x += .22 * sin(uv.y * 5. - uT * 6.) * uv.y; p.z += .18 * cos(uv.y * 4. - uT * 5.) * uv.y; p.xz *= .75 + .5 * uv.y * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }', fragmentShader: `uniform float uT; varying vec2 v; float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,14.),b=mod(i.x+1.,14.);return mix(mix(h(vec2(a,i.y)),h(vec2(b,i.y)),f.x),mix(h(vec2(a,i.y+1.)),h(vec2(b,i.y+1.)),f.x),f.y);}
      void main(){ float f = ns(vec2(v.x * 14. + v.y * 10. - uT * 16., v.y * 12.)); float a = clamp((f - .32) * 2.4, 0., 1.) * clamp(v.y * 8., 0., 1.) * clamp((1. - v.y) * 3., 0., 1.); gl_FragColor = vec4(mix(vec3(.10,.22,.17), vec3(.72,.92,.80), f), a * .78);
        #include <colorspace_fragment>
      }` }); A.trash.push(twG, twM);

  A.onUpdate((dt, raw) => {
    A.motes(dt); waveM.uniforms.uT.value = twM.uniforms.uT.value = A.time; safe = Math.max(0, safe - dt); if (state !== 'count') run.update(); if (!hero.lock) hero.lookAt(foe.x, FZ);
    const n = crown.length, inAct = gems - (2 - act) * 3; crown.forEach((g, i) => { const a = A.time * .9 + i * 6.283 / n, R = 2.0 + .1 * Math.sin(A.time + i); g.position.set(foe.x + Math.sin(a) * R, foe.y + foe.h + .15 + .14 * Math.sin(A.time * 2 + i * 1.7), foe.z + Math.cos(a) * R * .8 + .3); g.rotation.y = A.time * 2 + i; const live = i >= n - inAct; g.scale.setScalar(live ? .36 : .25); });
    foe.rim(TINT[asp], state === 'open' ? .25 : .55 + .2 * Math.sin(A.time * 3));
    if (fighting()) { foe.x = Math.sin(A.time * .8) * Math.min(1.7, B(FZ) * .4) * (act ? 1 : .6); foe.y = HOVER + .22 * Math.sin(A.time * 1.9); foe.lookAt(hero.x * .8, 6); for (const s of [-1, 1]) if (Math.random() < dt * 30) A.flame(foe.x + s * foe.r * .7, foe.y - .5, foe.z + .3, .7, TINT[asp]); A.pool(foe.x, 0, foe.z, 3.2, TINT[asp], .9);
      waveT -= dt; gap -= dt; if (gap <= 0 && waveT > .8) cast(); if (waveT <= 0) return void crash(); A.cam({ x: hero.x * .15, lx: hero.x * .1 }, 3); }
    // the light goes out of the hall, but for you
    gloom += ((asp === 'gloom' && fighting() ? 1 : 0) - gloom) * Math.min(1, dt * 2.4); A.setU.uGloom.value = gloom * .93; A.setU.uEye.value.set(hero.x, 0, hero.z); A.lights.key.intensity = 2.5 - 1.9 * gloom; A.scene.environmentIntensity = .42 - .28 * gloom;
    if (Math.abs(wind) > .01) { if (!hero.lock && fighting()) { const b = B(hero.z); hero.x = clamp(hero.x + wind * dt, -b, b); hero.tx = clamp(hero.tx + wind * dt * .8, -b, b); } if (Math.random() < dt * 34) A.emit({ k: 'spark', x: -Math.sign(wind) * 7, y: rand(.2, 4), z: rand(-6, 3), vx: wind * 6, s: .5, life: 1.1, c: 0xbfe8d0, a: .5 }); }
    hazards(dt); const v = ring.update(dt, raw); if (v === 'over' && state === 'open') land(-1);
    if (ring.on) { hero.crouch = Math.min(1, ring.p * 1.2); if (Math.random() < dt * 40) { const a = rand(6.283), q = rand(1.2, 1.9); A.emit({ k: 'spark', x: hero.x + Math.cos(a) * q, y: hero.y + rand(.2, 1.7), z: hero.z + Math.sin(a) * q, vx: -Math.cos(a) * 5, vz: -Math.sin(a) * 5, s: .22, life: .3, c: GOLD }); } A.pool(hero.x, 0, hero.z, 2.4, GOLD, ring.p * 1.2); if (ring.grade() && !ring.hot) { ring.hot = true; S.tick(); buzz(8); } } else hero.crouch *= Math.exp(-dt * 12);
  });

  const run = runner(A, hero, { zNear: zN, zFar: -3.4, speed: 10.5 });
  const press = () => { if (state === 'open' && ring.open && !ring.on) { ring.hot = false; ring.press(); H.tip('Let go on the gold'); } }, letGo = () => { if (state === 'open' && ring.on) land(ring.release()); };
  const pd = e => { if (!e.button) press(); }, pu = () => letGo(), kd = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press(); }, ku = e => { if (e.key === ' ' || e.key === 'Enter') letGo(); };
  A.root.addEventListener('pointerdown', pd); addEventListener('pointerup', pu); addEventListener('pointercancel', pu); addEventListener('keydown', kd); addEventListener('keyup', ku);

  /* ── the powers of the crown ── */
  const T = t => t * (1 - .30 * k), rage = () => 1 - .10 * act - (gems % 3 === 1 ? .10 : 0), from = () => ({ x: foe.x, y: foe.y + foe.h * .55, z: foe.z + foe.r }), seq = (n, e, f) => { for (let i = 0; i < n; i++) A.after(i * e + .01, () => fighting() && f(i)); };
  const spot = i => { const b = B(hero.z); return i % 3 ? { x: rand(-b, b), z: rand(-3.2, zN) } : { x: clamp(hero.x + hero.vx * .3, -b, b), z: clamp(hero.z + hero.vz * .2, -3.4, zN) }; };
  const look = { fire: { s: .34, rim: 0xff4a0c, rimK: 2.2, tint: 0x6a5550 }, dark: { s: .30, rim: VIO, rimK: 3.2, tint: 0x20102e }, volt: { s: .24, rim: BOLT, rimK: 3, tint: 0x8fb4ff } };
  function shot(a, sp, type = 'fire', home = 0) { const m = from(); Hz.shots.push({ g: A.prop('ember', look[type]), type, x: m.x, y: m.y, z: m.z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, home, t: 0 }); }
  const aim = l => Math.atan2(hero.x + hero.vx * l - foe.x, hero.z + hero.vz * l - foe.z);
  function meteors(type, n) { seq(n, .24, i => { const p = spot(i), t = T(1.35), rock = type === 'stone', r = rock ? 1.45 : 1.2; A.mark('circle', { ...p, r, life: t, c: rock ? STONE : HOT }); Hz.drops.push({ ...p, r, rock, t: 0, d: t, g: A.prop(rock ? 'boulder' : 'ember', rock ? { s: .85 } : { ...look.fire, s: .55 }) }); }); }
  function fangs(n) { seq(n, .42, () => { const x = hero.x, a = rand(-.5, .5), t = T(1.0) + .1; for (let i = 0; i < 6; i++) { const z = -4 + i * 1.35, px = x + (z - hero.z) * Math.tan(a) * .6; if (z > zN + 1) continue; A.mark('circle', { x: px, z, r: .82, life: t + i * .07, c: STONE }); Hz.fangs.push({ x: px, z, t: -(t + i * .07), g: null }); } S.bossWarn(); }); }
  const twoAt = (n, f) => seq(n, T(1.55), f);
  const CAST = {
    cinders: [['Ember rain', 2.4, () => meteors('fire', 6 + 3 * k | 0)], ['Fan', 1.7, () => { foe.play('spit'); S.blast(); A.after(.2, () => { const a = aim(0), n = d > 11 ? 7 : 5; for (let i = 0; i < n; i++) shot(a + (i - (n - 1) / 2) * .24, 5.8 + d * .2); }); }], ['Burst', 1.9, () => seq(3 + 2 * k | 0, .34, () => { foe.play('spit', 1.8); S.shoot(); shot(aim(.2), 7.2 + d * .2); })]],
    stone: [['Boulders', 2.5, () => meteors('stone', 5 + 3 * k | 0)], ['Fangs', 2.2, () => { foe.play('slam'); fangs(2 + (k > .5)); }], ['Rockslide', 2.6, () => { const w = B(-1) * 2 / 4, free = Math.random() * 4 | 0; S.logRoll(); for (let i = 0; i < 4; i++) if (i !== free) { const x = (i - 1.5) * w, t = T(1.0) + .15; A.mark('lane', { x, z: -1, w: w * .9, len: 10, life: t, c: STONE }); Hz.rocks.push({ x, z: -7.5, t: -t, w, g: A.prop('boulder', { s: Math.min(1, w * .46) }) }); } }]],
    deluge: [['Wave', 2.7, () => twoAt(2, wave)], ['Rain and wave', 2.8, () => { wave(); A.after(.8, () => fighting() && meteors('fire', 2)); }], ['Tide', 3.3, () => twoAt(k > .5 ? 3 : 2, wave)]],
    tempest: [['Bolts', 2.0, () => seq(4 + 3 * k | 0, .34, i => bolt(i % 2 ? spot(1) : spot(0)))], ['Grid', 2.3, () => { const n = 5, o = Math.random() * 2 | 0; for (let i = 0; i < n; i++) if (i % 2 === o) for (let j = 0; j < 3; j++) bolt({ x: (i - 2) / 2 * B(-1), z: -2.6 + j * 2.2 }, T(1.3)); }], ['Static', 1.8, () => { foe.play('spit'); S.blast(); for (const s of [-.5, -.17, .17, .5]) shot(aim(0) + s, 6.4 + d * .2, 'volt', .5); }]],
    gale: [['Twisters', 2.6, () => seq(2 + (k > .3), .5, twister)], ['Gust', 2.4, () => { const s = hero.x > 0 ? -1 : 1; wind = s * (3 + 1.2 * k); S.curlSlide(); H.call(s > 0 ? 'Wind! →' : '← Wind!'); A.after(1.9, () => { wind = 0; }); seq(4, .4, i => bolt(spot(i), T(1.25), STONE)); }], ['Debris', 2.1, () => { foe.play('slam'); ringOut(); }]],
    gloom: [['Orbs', 2.4, () => { S.bossWarn(); seq(3 + 2 * k | 0, .3, i => shot(aim(0) + (i % 2 ? .5 : -.5), 5.2 + d * .12, 'dark', 1.5)); }], ['Void ring', 2.3, () => { foe.play('slam'); ringOut(); if (k > .4) A.after(.8, () => fighting() && ringOut()); }], ['Shadow fall', 2.2, () => seq(5, .26, i => bolt(spot(i), T(1.2), VIO))]]
  };
  function cast() { const L = CAST[asp]; let p; do p = L[Math.random() * L.length | 0]; while (p === lastPat); lastPat = p; foe.play('roar', 1.6); p[2](); gap = p[1] * (1.06 - .28 * k) * rage(); }
  function wave() { const b = B(0), g = clamp(rand(-b, b), -b * .8, b * .8), w = 1.15 - .22 * k, m = new THREE.Mesh(waveG, waveM.clone()); m.material.uniforms.uG.value = g; m.material.uniforms.uW.value = w; m.position.z = -8.5; A.scene.add(m); Hz.waves.push({ m, g, w, z: -8.5, v: 5.2 + d * .13 }); S.splash(); const z = 1; A.mark('lane', { x: g, z: -1, w: w * 1.7, len: 10, life: 1.5, c: TEAL, a: .7 }); }
  function bolt(p, t = T(1.05), c = BOLT) { A.mark('circle', { ...p, r: 1.0, life: t, c }); Hz.bolts.push({ ...p, t, c }); }
  function twister() { const s = Math.random() < .5 ? 1 : -1, m = new THREE.Mesh(twG, twM); m.renderOrder = 10; A.scene.add(m); Hz.twist.push({ m, x: s * -7, z: rand(-2.5, zN - .6), s, t: 0, v: 3.2 + d * .12, w: rand(1.2, 2), z0: 0 }); S.whoosh(); }
  function ringOut() { S.bossSlam(); A.shake(.5); const ang = Math.PI * 1.5 + rand(-.7, .7), gw = .40 - .08 * k; Hz.rings.push({ m: A.mark('ring', { x: foe.x, z: foe.z, r: 1, life: 9, hold: true, gap: ang, gapW: gw, c: TINT[asp] }), x: foe.x, r: 1.4, ang, gw, v: 5 + d * .12 }); }

  function hurt(x, z, by) {
    if (safe > 0 || over || !fighting()) return; hp--; blame.push(by); hits++; safe = 1.6; hero.ghost = 1.5; H.hearts(hp); hero.flash(0xffffff); hero.play('ouch'); const a = Math.atan2(hero.x - x, hero.z - z); hero.vx += Math.sin(a) * 9; hero.vz += Math.cos(a) * 9; S.dodgeHit(); buzz(80); A.hit({ x: hero.x, y: .9, z: hero.z }, TINT[asp], .8); A.shake(.9); A.slow(.08, .11); if (hp <= 0) lose();
  }
  const near = (x, z) => Math.hypot(hero.x - x, hero.z - z);
  function hazards(dt) {
    let lx = 0, lz = 0, lk = 0;
    for (let i = Hz.shots.length - 1; i >= 0; i--) { const s = Hz.shots[i]; s.t += dt; if (s.home && s.t < 2.1) { const v = Math.hypot(s.vx, s.vz), a = Math.atan2(s.vx, s.vz), w = Math.atan2(hero.x - s.x, hero.z - s.z), q = a + clamp(Math.atan2(Math.sin(w - a), Math.cos(w - a)), -s.home * dt, s.home * dt); s.vx = Math.sin(q) * v; s.vz = Math.cos(q) * v; } s.x += s.vx * dt; s.z += s.vz * dt; s.y += (.62 - s.y) * Math.min(1, dt * 4); s.g.position.set(s.x, s.y, s.z); s.g.rotation.x += dt * 8; s.g.rotation.y += dt * 5; const c = s.type === 'fire' ? HOT : s.type === 'dark' ? VIO : BOLT; s.type === 'fire' ? A.flame(s.x - s.vx * .02, s.y - .25, s.z - s.vz * .02, .8, c) : A.emit({ k: 'glow', x: s.x, y: s.y, z: s.z, s: .5, s1: .1, life: .3, c, a: .8 }); A.pool(s.x, 0, s.z, 2.2, c, .9); lx = s.x; lz = s.z; lk = 14; if (near(s.x, s.z) < .60) { drop('shots', i); hurt(s.x, s.z, 'shot'); continue; } if (s.z > zN + 5 || Math.abs(s.x) > 9 || s.t > 5) drop('shots', i); }
    for (let i = Hz.drops.length - 1; i >= 0; i--) { const b = Hz.drops[i]; b.t += dt; const p = Math.min(1, b.t / b.d), h = (1 - p * p) * 13; b.g.position.set(b.x + (1 - p) * 1.6, h + .3, b.z - (1 - p) * 2); b.g.rotation.x += dt * 4; if (!b.rock) A.flame(b.g.position.x, h + .4, b.g.position.z, 1, HOT); if (p >= 1) { S.bomb(); A.shake(b.rock ? .5 : .32); const q = { x: b.x, y: .2, z: b.z }; A.dust(q, b.rock ? 11 : 6, 4.5); A.debris(q, b.rock ? 7 : 3, 5, b.rock ? 0xffffff : 0x70605a, b.rock ? .6 : .35); if (!b.rock) A.burst(q, { k: 'flame', n: 11, v: 3.4, s: .8, life: .5, c: HOT, a: .85, add: .6, flat: 1, up: 1.4 }); A.mark('scorch', { x: b.x, z: b.z, r: b.r, life: 1.6, out: 1.2, c: b.rock ? 0x2a1a12 : HOT, gap: rand(9) }); const hitIt = near(b.x, b.z) < b.r * .9 + .15; drop('drops', i); if (hitIt) hurt(b.x, b.z, 'drop'); } }
    for (let i = Hz.fangs.length - 1; i >= 0; i--) { const f = Hz.fangs[i], was = f.t; f.t += dt; if (was < 0 && f.t >= 0) { f.g = A.prop('fang', { s: .01, tint: 0xb09080 }); f.g.position.set(f.x, 0, f.z); f.g.rotation.y = rand(6); A.dust({ x: f.x, y: 0, z: f.z }, 5, 3); A.debris({ x: f.x, y: 0, z: f.z }, 2, 4); S.tileBurst(); A.shake(.28); if (near(f.x, f.z) < .95) hurt(f.x, f.z, 'fang'); } if (f.g) { const u = f.t < .1 ? f.t / .1 : f.t > .7 ? Math.max(0, 1 - (f.t - .7) / .3) : 1; f.g.scale.set(.85, .02 + .72 * u, .85); f.g.position.y = -.1 * (1 - u); if (f.t > 1) drop('fangs', i); } }
    for (let i = Hz.rocks.length - 1; i >= 0; i--) { const r = Hz.rocks[i]; r.t += dt; r.g.position.set(r.x, r.w * .4, r.z); if (r.t < 0) { r.g.position.y += Math.sin(-r.t * 30) * .03; continue; } const v = Math.min(17, 6 + r.t * 18); r.z += v * dt; r.g.rotation.x += v * dt * 1.4; if (Math.random() < dt * 26) A.dust({ x: r.x, y: 0, z: r.z - .5 }, 1, 2); if (Math.abs(r.z - hero.z) < r.w * .5 && Math.abs(r.x - hero.x) < r.w * .46 + .12) hurt(r.x, r.z, 'rock'); if (r.z > zN + 5) drop('rocks', i); }
    for (let i = Hz.waves.length - 1; i >= 0; i--) { const w = Hz.waves[i]; w.z += w.v * dt; w.m.position.z = w.z; w.m.material.uniforms.uT.value = A.time; w.m.material.uniforms.uH.value = Math.min(1, (w.z + 8.5) / 2.4); for (let j = 0; j < 2; j++) { const x = rand(-6, 6); if (Math.abs(x - w.g) > w.w + .3) A.emit({ k: 'smoke', x, y: rand(.8, 1.7), z: w.z + .8, vy: rand(1, 3), vz: w.v * .7, s: .16, s1: .42, life: .5, c: 0xd8fff8, a: .6, add: .8, g: -6 }); } if (Math.abs(w.z + .4 - hero.z) < .55 && Math.abs(hero.x - w.g) > w.w - .12) hurt(hero.x, hero.z - 1, 'wave'); if (w.z > zN + 5) drop('waves', i); }
    for (let i = Hz.bolts.length - 1; i >= 0; i--) { const b = Hz.bolts[i]; b.t -= dt; if (b.t > 0) continue; Hz.bolts.splice(i, 1); let x = b.x + rand(-1, 1), z = b.z; for (let y = 11; y > 0; y -= .55) { const nx = b.x + rand(-.5, .5) * (y / 11 + .3); A.emit({ k: 'bolt', x: (x + nx) / 2, y, z, vx: (nx - x) * 40, vy: -.55 * 40, s: .12, life: .24, c: b.c }); x = nx; } const q = { x: b.x, y: .3, z: b.z }; A.hit(q, b.c, .9); A.burst(q, { k: 'glow', n: 4, v: 2, s: .55, life: .25, c: b.c, a: .7 }); A.debris(q, 3, 4); A.shake(.35); S.blast(); lx = b.x; lz = b.z; lk = 70; A.mark('scorch', { x: b.x, z: b.z, r: .8, life: .9, out: .9, c: b.c, gap: rand(9) }); if (near(b.x, b.z) < 1.05) hurt(b.x, b.z, 'bolt'); }
    for (let i = Hz.twist.length - 1; i >= 0; i--) { const w = Hz.twist[i]; w.t += dt; w.x += w.s * w.v * dt; const z = w.z + Math.sin(w.t * 1.5) * w.w; w.m.position.set(w.x, 0, z); w.m.rotation.y -= dt * 7; if (Math.random() < dt * 34) A.emit({ k: 'smoke', x: w.x + rand(-.6, .6), y: .1, z: z + rand(-.5, .5), vx: rand(-3, 3), vy: rand(1, 3), vz: rand(-2, 2), s: .3, s1: .8, life: .6, c: 0x9fb8a4, a: .5, add: 1 }); const q = near(w.x, z); if (q < 2.8 && !hero.lock && fighting()) { hero.x += (w.x - hero.x) / q * dt * 1.6; hero.z += (z - hero.z) / q * dt * 1.2; } if (q < .85) hurt(w.x, z, 'twister'); if (Math.abs(w.x) > 8.5) drop('twist', i); }
    for (let i = Hz.rings.length - 1; i >= 0; i--) { const r = Hz.rings[i]; r.r += r.v * dt; r.m.r = r.r / .9; const c = TINT[asp]; for (let j = 0; j < 8; j++) { const a = rand(6.283), g = Math.abs(Math.atan2(Math.sin(a - r.ang), Math.cos(a - r.ang))), x = r.x + Math.cos(a) * r.r, z = FZ - Math.sin(a) * r.r; if (g > r.gw + .05 && z > -6.5 && z < zN + 2 && Math.abs(x) < 7) A.flame(x, 0, z, .85, c); } const dx = hero.x - r.x, dz = hero.z - FZ, q = Math.hypot(dx, dz); if (!r.hit && Math.abs(q - r.r) < .38) { const a = Math.atan2(-dz, dx); r.hit = true; if (Math.abs(Math.atan2(Math.sin(a - r.ang), Math.cos(a - r.ang))) > r.gw - .02) hurt(r.x, FZ, 'ring'); } if (r.r > 14) drop('rings', i); }
    A.lights.fire.color.set(TINT[asp]); A.lights.fire.intensity += (lk - A.lights.fire.intensity) * Math.min(1, dt * 12); if (lk) A.lights.fire.position.set(lx, 1.2, lz);
  }
  function drop(kind, i) { const o = Hz[kind].splice(i, 1)[0]; if (!o) return; if (o.g && o.g.isObject3D) A.drop(o.g); if (o.m) { if (o.m.kill) o.m.kill(); else { A.scene.remove(o.m); if (kind === 'waves') o.m.material.dispose(); } } }
  function clear() { for (const n in Hz) while (Hz[n].length) drop(n, 0); wind = 0; A.scene.children.forEach(o => { if (o.renderOrder === -7) o.visible = false; }); }

  /* ── a wave, the crash, the blow ── */
  function startWave() { if (over) return; asp = ACTS[act][flip++ % 2]; state = 'wave'; waveT = 7.4 + act * .5 + k * 1.2; gap = .8; lastPat = null; H.call(NAME[asp]); H.tip(flip === 1 && !act ? 'Drag to run' : ''); if (flip === 1 && !act) A.after(3, () => H.tip('')); S.bossWarn(); foe.lock = true; A.cam({}, 3); foe.play('roar'); A.burst(foe.at, { k: 'spark', n: 18, v: 9, s: .35, life: .5, c: TINT[asp], drag: 2 }); sfx('glob_entrance.wav', flip === 1 ? .6 : 0); }
  let settle = null;
  async function crash() {
    state = 'crash'; clear(); safe = 9; run.free = false; const y0 = foe.y, x0 = foe.x, x1 = clamp(x0, -1, 1), hx = hero.x, hz = hero.z, z1 = Math.min(zN - .4, FZ + 6.2); H.call('His guard drops!', 'gold');
    await A.tween(.36, p => { foe.y = y0 * (1 - p * p); foe.x = x0 + (x1 - x0) * p; }); foe.y = 0; foe.thump(-11); foe.sway = .05; foe.play('bow', 1.6); S.bossSlam(); A.shake(1); A.dust({ x: x1, y: 0, z: FZ + 1 }, 18, 6); A.debris({ x: x1, y: 0, z: FZ + 1.5 }, 10, 6); if (over) return;
    hero.lock = true; const px = x1; A.cam({ x: px * .7, y: -4.4, z: -4.6, lx: px * .8, ly: 1.1, zoom: 1.04 }, 4.5); await A.tween(.34, p => { hero.x = hx + (px - hx) * p; hero.z = hz + (z1 - 2 - hz) * p; hero.y = Math.sin(Math.PI * p) * .7; }); hero.y = 0; hero.lookAt(foe.x, foe.z);
    state = 'open'; H.tip('Hold to gather power'); S.drawSignal(); ring.time = 1.24 - .36 * k; ring.w = .23 - .09 * k; ring.show({ x: foe.x, y: foe.h * .56, z: foe.z + foe.r + .5 }, A.wide ? 3.3 : 3.0); const id = settle = {}; A.after(3.4 - 1.0 * k, () => { if (settle !== id || over || ring.on) return; ring.hide(); H.call('He recovers', 'bad'); back(); });
  }
  async function land(g) {
    if (state !== 'open') return; state = 'hit'; settle = null; ring.hide(); H.tip(''); const x0 = hero.x, z0 = hero.z, z1 = foe.z + foe.r + .7; S.swipe(); hero.play('lunge', 1.8);
    await A.tween(.24, p => { hero.x = x0 + (foe.x - x0) * p; hero.z = z0 + (z1 - z0) * p * p; hero.y = Math.sin(Math.PI * Math.min(1, p * .8)) * 2.4; A.emit({ k: 'glow', x: hero.x, y: hero.y + .7, z: hero.z, s: .6, s1: .1, life: .35, c: GOLD }); });
    const at = { x: foe.x, y: foe.h * .55, z: foe.z + foe.r };
    if (g > 0) {
      const floor = (2 - act) * 3, n = Math.min(gems - floor, base + g - 1); gems -= n; H.bar(gems); foe.calmDown(); foe.play('ouch', .8); foe.flash(0xffffff); foe.thump(-9 - 3 * g); S.strikeGreen(); g === 2 ? S.bullseye() : S.hit(); buzz(g === 2 ? 90 : 55); A.hit(at, GOLD, g === 2 ? 1.8 : 1.3); A.shake(g === 2 ? 1.3 : 1); A.slow(.04, g === 2 ? .22 : .14); A.text({ x: foe.x, y: foe.h, z: foe.z }, g === 2 ? 'Power strike!' : 'Solid hit', 'good');
      for (let i = 0; i < n; i++) { const c = crown.pop(), q = c.position; S.crystalBurst(); A.burst({ x: q.x, y: q.y, z: q.z }, { k: 'spark', n: 14, v: 8, s: .3, life: .6, c: c.mat.color.getHex(), g: -9 }); A.emit({ k: 'flare', x: q.x, y: q.y, z: q.z, s: 1, s1: 2, life: .25, c: c.mat.color.getHex() }); A.drop(c); }
      if (gems <= 0) return win(); if (gems <= floor) return nextAct();
    } else { S.bad(); foe.thump(2); A.burst(at, { k: 'spark', n: 9, v: 6, s: .25, life: .3, c: 0xffe6b0 }); A.text(hero.at, g < 0 ? 'Held too long' : 'Clang!', 'bad'); }
    await pass(.16); back();
  }
  async function home() { const x0 = hero.x, z0 = hero.z, y0 = hero.y; await A.tween(.4, p => { hero.x = x0 * (1 - p * .6); hero.z = z0 + (zN - 1 - z0) * p; hero.y = y0 * (1 - p) + Math.sin(Math.PI * p) * 1.4; }); hero.y = 0; hero.vx = hero.vz = 0; hero.lock = false; hero.thump(-4); A.dust(hero, 6, 2.4); run.reset(); }
  async function rise() { foe.sway = 0; foe.calmDown(); const y0 = foe.y, z0 = foe.z; S.fanfare(); await A.tween(.5, p => { foe.y = y0 + (HOVER - y0) * p; foe.z = z0 + (FZ - z0) * p; }); }
  async function back() { if (over) return; state = 'gap'; A.cam({}, 3.4); foe.play('roar', 1.3); await Promise.all([home(), rise()]); if (over) return; run.free = true; safe = .8; startWave(); }

  /* a freed friend joins the fight */
  async function nextAct() {
    state = 'cut'; const pal = A.extra[act], who = pals[act]; await pass(.25); act++; flip = 0; await home(); A.cam({ y: -3.6, z: -3.2, ly: .8 }, 3);
    if (pal) { const s = act === 1 ? -1 : 1; pal.g.visible = true; Object.assign(pal, { lock: true, x: s * 9, z: -1.5, y: 0 }); pal.tx = pal.x; H.call(`${who.name} joins you!`, 'gold'); sfx(who.sfx, .7); pal.lookAt(foe.x, foe.z); pal.turn = pal.face; await A.tween(.62, p => { const e = p * p; pal.x = s * 9 + (foe.x + s * 1.6 - s * 9) * e; pal.z = -1.5 + (FZ + foe.r + .6 + 1.5) * e; pal.y = Math.abs(Math.sin(p * 9.4)) * .8; A.emit({ k: 'smoke', x: pal.x, y: .2, z: pal.z, s: .4, s1: 1, life: .5, c: 0x8a6a5c, a: .5, add: 1 }); }); foe.play('ouch', .7); foe.flash(0xffffff); foe.thump(-13); S.bossSlam(); S.hit(); buzz(80); A.hit({ x: foe.x, y: 1.8, z: foe.z + foe.r }, TEAL, 1.7); A.shake(1.4); A.slow(.06, .2); A.debris({ x: foe.x, y: .5, z: foe.z + 1.5 }, 14, 8);
      if (hp < 3 && !mended) { mended = true; hp++; H.hearts(hp); S.heart(); A.text(hero.at, 'Heart restored', 'good'); }
      const x0 = pal.x, z0 = pal.z; pal.lookAt(0, 9); await A.tween(.6, p => { pal.x = x0 + (s * 2.6 - x0) * p; pal.z = z0 + (-1.6 - z0) * p; pal.y = Math.sin(Math.PI * p) * 2; }); pal.y = 0; pal.play('cheer', 1.3); await pass(.85); const x2 = pal.x; pal.lookAt(s * 20, pal.z); await A.tween(.6, p => { pal.x = x2 + s * 9 * p * p; pal.y = Math.abs(Math.sin(p * 9.4)) * .5; }); pal.g.visible = false; }
    if (over) return; H.call(act === 2 ? 'Glob is furious!' : 'The storm breaks!', 'bad'); foe.play('roar', .8); sfx('glob_entrance.wav', .7); A.shake(.9); asp = ACTS[act][0]; await rise(); await pass(.3); A.cam({}, 3); run.free = true; run.reset(); safe = 1; startWave();
  }
  async function win() {
    over = true; state = 'won'; H.tip(''); A.slow(.14, 1); foe.rim(0xffffff, 0); const cr = A.prop('crown', { s: .85, rim: GOLD, rimK: .6 }), x = foe.x, y = foe.h, z = foe.z + .6; S.crystalBurst(); A.emit({ k: 'ring', x, y, z, s: 1, s1: 9, life: .9, c: GOLD }); A.burst({ x, y, z }, { k: 'spark', n: 60, v: 14, s: .45, life: 1, c: GOLD, drag: 2 }); foe.play('fall', .7); foe.uncrown();
    A.cam({ x: x * .5, y: -4.2, z: -5.6, ly: 2.2, lx: x * .6, zoom: 1.12 }, 3); H.call('The crown shatters!', 'gold'); A.tween(.4, p => { hero.z += .05; hero.y *= 1 - p; });
    await A.tween(1.5, p => { cr.position.set(x, y + Math.sin(Math.PI * Math.min(1, p * .62)) * 2.1, z + p * 1.4); cr.rotation.set(p * 5, p * 9, p * 2); cr.u.rim.value.w = .6 + p * p * 6; });
    const q = cr.position; A.drop(cr); S.bossSlam(); S.win(); buzz(120); A.shake(1.4); A.slow(.2, .5); A.hit({ x: q.x, y: q.y, z: q.z }, GOLD, 2.4); for (const c of [0xe0182c, 0x18a86a, 0x3070ff, GOLD, VIO]) A.burst({ x: q.x, y: q.y, z: q.z }, { k: 'spark', n: 26, v: 13, s: .42, life: 1.3, c, g: -8 }); A.debris({ x: q.x, y: q.y, z: q.z }, 18, 7, 0xffc850, .4);
    hero.y = 0; hero.lock = false; hero.tx = hero.x; hero.tz = Math.min(zN - 1.4, 1); hero.vx = hero.vz = 0; await pass(.75); A.cam({ y: -3.6, z: -1.5, ly: .4 }, 2); const px = Math.min(2.6, B(-.6) * .72); hero.play('cheer'); A.extra.forEach((p, i) => { p.g.visible = true; p.x = p.tx = i ? px : -px; p.z = p.tz = -.6; p.y = 0; p.lock = false; p.face = p.turn = 0; p.play('cheer', .9 + i * .12); }); await pass(2.1); end(true);
  }
  async function lose() { over = true; state = 'lost'; A.after(0, clear); ring.hide(); run.free = false; hero.lock = true; hero.ghost = 0; hero.play('fall'); sfx('glob_entrance.wav', .8); A.cam({ x: hero.x * .3, y: -3.4, z: -2.6, lx: hero.x * .7, zoom: 1.15 }, 3); H.tip(''); foe.play('roar'); await pass(1.6); end(false); }
  function end(w) { run.off(); A.root.removeEventListener('pointerdown', pd); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu); removeEventListener('keydown', kd); removeEventListener('keyup', ku); finish({ win: w, stars: w ? (hits ? 2 : 3) : 1 }); }
  try { window.__duel = { id: 'bossduel', A, get s() { return { blame, hp, gems, act, asp, state, ring, Hz, zN, hits, hero, foe, wind }; }, put: (x, z) => run.free && run.put(x, z), press, letGo, debug(a, i) { act = a; flip = i; startWave(); } }; } catch {}
  return { arena: A, fight: () => new Promise(r => { finish = r; startWave(); }) };
}

export default duel({ id: 'bossduel', name: 'The Obedience Crown', icon: '👑', howto: 'DRAG to survive each power he steals. When his guard drops, HOLD to gather and LET GO on the gold!', star3: 'Defeat Glob without losing a heart', cast: friendsFor, build, flat });
