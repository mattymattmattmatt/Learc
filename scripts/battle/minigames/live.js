/* live.js — every minigame has two bodies: the 3D one, and the flat one kept
   for phones that cannot run it. They play by the same rules; only the look
   differs. `prepare` builds the arena while the count-in plays over it; if
   the device cannot keep up the flat version takes over. */
import { clamp, sfx, buzz, S } from '../util.js';
import { arenaReady, preload, openArena, hud } from '../arena3d.js';

export const GOLD = 0xffcf6a, RED = 0xff3d22, TEAL = 0x57e6d2, VIOLET = 0x9a3cff, GREEN = 0x7dff8a;

export function duel({ id, build, flat, more = true }) {
  let set = null;
  return {
    id, name: flat.name, icon: flat.icon, howto: flat.howto, flat,
    preload(ctx) { preload([ctx.hero, ctx.foe].map(p => p.kind === 'glob' ? 'glob' : p.img || p.id || p), more); },
    async prepare(area, ctx) {
      set = null; if (!arenaReady()) return false;
      area.innerHTML = '<div class="a3-load">Entering the arena…</div>';
      try { set = await build(area, ctx); } catch (e) { console.warn('3D game unavailable', e); area.querySelector('.a3')?.remove(); }
      area.querySelector('.a3-load')?.remove();
      return !!set;
    },
    async play(area, ctx) {
      if (!set && !(await this.prepare(area, ctx))) return flat.play(area, ctx);
      const g = set; set = null;
      if (g.arena.struggling()) { g.arena.giveUp(); area.innerHTML = ''; return flat.play(area, ctx); }
      const res = await Promise.race([g.fight(), g.arena.dead]); if (!res) { g.arena.giveUp(); area.innerHTML = ''; return flat.play(area, ctx); }
      g.arena.close(); return res;
    }
  };
}

/* shared input: fingers, a mouse or the keyboard */
function controls(arena, { down, move, up, keys, multi }) {
  const r = arena.root, held = new Set(); let id = null;
  const d = e => { if ((id != null && !multi) || (e.button || 0) > 0) return; id = e.pointerId; try { r.setPointerCapture(id); } catch {} down && down(e); e.preventDefault(); };
  const m = e => { if (multi || e.pointerId === id) { move && move(e); e.preventDefault(); } }, u = e => { if (multi || e.pointerId === id) { id = null; up && up(e, e.type === 'pointercancel'); } };
  const kd = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault(); if (!held.has(k)) { held.add(k); keys && keys(k, true); } }, ku = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; held.delete(k); keys && keys(k, false); };
  r.addEventListener('pointerdown', d); r.addEventListener('pointermove', m); r.addEventListener('pointerup', u); r.addEventListener('pointercancel', u); addEventListener('keydown', kd); addEventListener('keyup', ku);
  return { get axis() { const h = k => held.has(k) ? 1 : 0; return { x: Math.min(1, h('ArrowRight') + h('d')) - Math.min(1, h('ArrowLeft') + h('a')), y: Math.min(1, h('ArrowDown') + h('s')) - Math.min(1, h('ArrowUp') + h('w')) }; },
    off() { r.removeEventListener('pointerdown', d); r.removeEventListener('pointermove', m); r.removeEventListener('pointerup', u); r.removeEventListener('pointercancel', u); removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
}

/* ── the stage every game is played on ───────────────────────────
   The rules are written in the pixels of a phone-sized board, as they always
   were. A board is laid into the scene either flat on the ground (`floor`) or
   upright in the air (`pane`); `at` turns board pixels into a place in the
   world and `px` turns a touch into board pixels.
   `make(G)` returns { run, tick, input, over, resize, s }. Once a game is over
   G.pass and G.tween never come back, so its own loop stops where it stands. */
export const rig = (o, make) => async (area, ctx) => {
  const d = ctx.difficulty, val = v => typeof v === 'function' ? v(d, ctx) : v, N = val(o.hp) || 0, hearts = val(o.hearts) || 0;
  const A = await openArena(area, { set: val(o.set), hero: ctx.hero, foe: ctx.foe, foeSize: val(o.foe) || 3.6, heroSize: o.hero || 1.7, more: true }); if (!A) return null;
  const { hero, foe } = A, H = hud(A, ctx, { hearts, bar: N, time: o.time, tally: o.tally, low: val(o.low) }); let finish, C = null, game = null, off = () => {}, view = {}, fits = [], boxes = {}, w0 = 0, h0 = 0, refit = 0;
  /* a tall panel of buttons would hide the hero: look lower, so the court rides up above it */
  let base = {}; const clear = v => { const over = A.wide ? 0 : clamp(H.low.offsetHeight / A.H - .15, 0, .2); return over ? { ...v, ly: (v.ly || 0) - over * 9 } : v; };
  const G = { A, H, ctx, d, hero, foe, hp: hearts, left: N, state: 'count', over: false, live: false, HZ: Math.min(1.9, A.zMax() - .5),
    tween: (t, fn) => new Promise(r => A.tween(t, p => { if (!G.over) fn(p); }).then(() => { if (!G.over) r(); })), pass: t => G.tween(t, () => {}),
    after: (t, fn) => A.after(t, () => { if (!G.over) fn(); }),
    set(a, x, z, y = 0) { Object.assign(a, { x, z, y, tx: x, tz: z, vx: 0, vz: 0 }); a.g.visible = true; return a; }, face() { hero.lookAt(foe.x, foe.z); foe.lookAt(hero.x, hero.z); },
    /* how big a prop is at scale 1 */
    box(name) { return boxes[name] ||= (() => { const g = A.prop(name, { s: 1 }), b = new A.THREE.Box3().setFromObject(g), r = { w: b.max.x - b.min.x, h: b.max.y - b.min.y, d: b.max.z - b.min.z, cy: (b.max.y + b.min.y) / 2 }; A.drop(g); return r; })(); },
    size(a, s) { const k = s / a.size; a.size = s; a.k *= k; a.h *= k; a.r *= k; },
    /* carry a body through the air to x, z */
    leap(a, x, z, t = .3, up = 1, y1 = 0) { const x0 = a.x, y0 = a.y, z0 = a.z, was = a.lock; a.lock = true; return A.tween(t, p => { a.x = x0 + (x - x0) * p; a.z = z0 + (z - z0) * p; a.y = y0 + (y1 - y0) * p + Math.sin(Math.PI * p) * up; if (p === 1) { Object.assign(a, { tx: x, tz: z, vx: 0, vz: 0, lock: was }); a.thump(-4); } }); },
    /* the camera: open on one view, settle on another */
    view(to, from) { base = to; view = clear(to); to = view; if (from) A.jump({ x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, zoom: 1, ...from }); A.cam(to, 1.6); },
    floor(z0 = -5.6, z1 = G.HZ + .55, more = .5) {
      const F = { k: 1 / 60, h: 0, fit() { F.X = A.bounds(z1 - .5) + more; F.W = F.X * 2 / F.k; F.H = (z1 - z0) / F.k; }, at: (x, y, h = 0) => ({ x: x * F.k - F.X, y: h, z: z0 + y * F.k }), px: e => { const g = A.toGround(e.clientX, e.clientY); return { x: (g.x + F.X) / F.k, y: (g.z - z0) / F.k }; } }; F.fit(); fits.push(F); return F;
    },
    /* top and low are shares of the screen; `ground` stands the board on the floor; `span` is its short side in pixels */
    pane(z, { top = .15, low = .07, side = .04, ground = false, span = 366, wide } = {}) {
      const F = { z, fit() { A.measure(view, () => { const r = A.root.getBoundingClientRect(), W = r.width, L = Math.max(low * r.height, H.low.offsetHeight + 14), q = (u, v) => A.pick(r.left + W * u, r.top + v, z), t = q(.5, r.height * top), b = q(.5, r.height - L), l0 = q(side, r.height * top), l1 = q(side, r.height - L); F.x0 = t.x; F.y1 = t.y; const y0 = ground ? 0 : Math.max(.15, b.y); let X = Math.min(t.x - l0.x, t.x - l1.x); if (wide) X = Math.min(X, wide * (F.y1 - y0)); F.X = X; F.k = Math.min(X * 2, F.y1 - y0) / span; F.W = X * 2 / F.k; F.H = (F.y1 - y0) / F.k; }); },
        at: (x, y, dz = 0) => ({ x: F.x0 + x * F.k - F.X, y: F.y1 - y * F.k, z: z + dz }), px: e => { const p = A.pick(e.clientX, e.clientY, z); return { x: (p.x - F.x0 + F.X) / F.k, y: (F.y1 - p.y) / F.k }; } }; F.fit(); fits.push(F); return F;
    },
    /* the finger, or the arrow keys, carry something about */
    drag(F, put, pos) { return { down: e => put(F.px(e)), move: e => put(F.px(e)), key(dt, v = 430) { const a = C ? C.axis : {}; if (a.x || a.y) { const p = pos(); put({ x: p.x + a.x * v * dt, y: p.y + a.y * v * dt }); } } }; },
    hurt(t = '−1', ghost = .9) {
      if (G.over) return true; G.hp--; H.hearts(G.hp); hero.flash(0xffffff); hero.play('ouch', .9); hero.ghost = ghost; buzz(70); A.hit(hero.at, 0xff7a4a, .8); A.shake(.9); A.slow(.1, .08); if (t) A.text(hero.at, t, 'bad'); if (hearts && G.hp <= 0) { G.lose(); return true; } return false;
    },
    /* a blow on the foe; true when it was the last */
    hit(n, text, big = 1, c = GOLD) {
      G.left = Math.max(0, G.left - n); H.bar(G.left); G.jolt(big, c); if (text) A.text({ x: foe.x, y: foe.y + foe.h * .9, z: foe.z }, text, 'good'); if (N && G.left <= 0) return true; return false;
    },
    jolt(big = 1, c = GOLD) { foe.calmDown(); foe.play('ouch', .8); foe.flash(0xffffff); foe.thump(-7 - 3 * big); const p = foe.at; A.hit({ x: p.x, y: p.y, z: p.z + .4 }, c, big); A.shake(.45 * big); A.slow(.08, .05 * big); },
    /* a small answer from the foe, for things that hurt nobody */
    nudge(c = GOLD) { foe.thump(-5); foe.flash(c, .4); },
    win: s => win(s), lose: () => lose(), end: null
  };
  async function win(stars) {
    if (G.over) return; G.over = true; G.state = 'won'; H.tip(''); H.low.classList.add('gone'); A.slow(.18, .6); H.call(o.won || 'Spell broken!', 'gold'); foe.rim(VIOLET, 0); foe.rimK = 0; foe.sway = 0; foe.crouch = 0; S.crystalBurst(); buzz(40); A.burst(foe.at, { k: 'spark', n: 46, v: 13, s: .42, life: .8, c: 0xb46bff, drag: 2.4 }); A.burst(foe.at, { k: 'glow', n: 24, v: 6, s: .5, life: 1, c: GOLD, drag: 2 }); A.emit({ k: 'ring', ...foe.at, s: 1, s1: 7, life: .7, c: 0xd9a8ff });
    off(true); hero.lock = foe.lock = true; hero.pin = foe.pin = false; hero.tilt = foe.tilt = hero.crouch = 0; hero.ghost = 0; const h = { x: hero.x, y: hero.y, z: hero.z }, f = { x: foe.x, y: foe.y, z: foe.z }, hs = hero.size, fs = foe.size, fz = -3.4, hz = Math.min(.9, G.HZ), hx = Math.min(1.5, A.bounds(hz) * .46), fx = -hx * .35;
    if (game.end) { await game.end(); return done(true, stars); }
    await A.tween(.6, p => { const e = p * p * (3 - 2 * p), j = Math.sin(Math.PI * p); hero.x = h.x + (hx - h.x) * e; hero.z = h.z + (hz - h.z) * e; hero.y = h.y * (1 - e) + j * .9; foe.x = f.x + (fx - f.x) * e; foe.z = f.z + (fz - f.z) * e; foe.y = f.y * (1 - e) + j * .8; G.size(hero, hs + (Math.max(hs, 1.7) - hs) * e); G.size(foe, fs + (Math.max(fs, 3.2) - fs) * e); }); hero.y = foe.y = 0; for (const a of [hero, foe]) { a.lock = false; a.tx = a.x; a.tz = a.z; a.vx = a.vz = 0; a.calmDown(); a.thump(-7); A.dust(a, 8, 3); }
    foe.lookAt(0, 9); hero.lookAt(0, 9); A.cam({ y: -3.7, z: -2.6, ly: .8 }, 2.6); hero.play('cheer'); foe.play('cheer'); S.good(); await A.tween(1.4, () => {}); done(true, stars);
  }
  async function lose() { if (G.over) return; G.over = true; G.state = 'lost'; H.tip(''); H.low.classList.add('gone'); off(false); hero.lock = true; hero.pin = false; hero.ghost = 0; hero.y = Math.max(0, hero.y); hero.play('fall'); sfx(ctx.foe.sfx, .7); buzz(60); const y0 = hero.y; A.tween(.35, p => { hero.y = y0 * (1 - p); }); A.cam({ x: hero.x * .3, y: -3.4, z: -2.6, lx: hero.x * .7, zoom: 1.15 }, 3); foe.play('roar'); await A.tween(1.3, () => {}); done(false, 1); }
  function done(w, stars) { C && C.off(); finish({ win: w, stars: w ? stars : 1 }); }
  G.dust = a => A.dust(a, 5, 2.4, .4);
  G.set(hero, 0, G.HZ); G.set(foe, 0, -3.9); G.face(); hero.turn = hero.face; foe.turn = foe.face;
  game = make(G); if (game.over) off = game.over; const inp = game.input || {};
  const on = f => f && ((...a) => { if (G.live && !G.over) f(...a); }); C = controls(A, { down: on(inp.down), move: on(inp.move), up: on(inp.up), keys: on(inp.keys), multi: inp.multi }); G.axis = () => C.axis;
  A.onUpdate((dt, raw) => {
    // turned, or resized: lay the boards out again
    if (A.W !== w0 || A.H !== h0) { if (w0) refit = .05; w0 = A.W; h0 = A.H; } if (refit > 0) { refit -= raw; if (refit <= 0) { G.HZ = Math.min(1.9, A.zMax() - .5); if (!G.over) { view = clear(base); A.cam(view, 3); } fits.forEach(f => f.fit()); game.resize && game.resize(); } }
    A.motes(dt); if (foe.rimK) foe.rim(VIOLET, .5 + .3 * Math.sin(A.time * 2.4)); if (inp.key && G.live && !G.over) inp.key(dt); game.tick && game.tick(dt, G.live && !G.over);
  });
  try { window.__duel = { id: o.id, A, G, H, get s() { return { hp: G.hp, left: G.left, state: G.state, hero, foe, ...(game.s ? game.s() : {}) }; } }; } catch {}
  return { arena: A, fight: () => new Promise(r => { finish = r; G.live = true; G.state = 'play'; game.run && game.run(); }) };
};
