/* live.js — a duel with two bodies: the 3D fight, and the flat one kept for
   phones that cannot run it. `prepare` builds the arena while the count-in
   plays over it; if the device cannot keep up the flat version takes over. */
import { clamp, rand, sfx, buzz, S } from '../util.js';
import { arenaReady, preload, openArena, hud } from '../arena3d.js';

export const GOLD = 0xffcf6a, RED = 0xff3d22, TEAL = 0x57e6d2, VIOLET = 0x9a3cff;

export function duel({ id, name, icon, howto, star3, cast, build, flat, more }) {
  let set = null;
  return {
    id, name, icon, flat,
    get howto() { return arenaReady() ? howto : flat.howto; },
    get star3() { return arenaReady() ? star3 : null; },
    preload(ctx) { preload([ctx.hero, ctx.foe, ...(cast ? cast(ctx) : [])].map(p => p.kind === 'glob' ? 'glob' : p.img || p.id || p), more); },
    async prepare(area, ctx) {
      set = null; if (!arenaReady()) return false;
      area.innerHTML = '<div class="a3-load">Entering the arena…</div>';
      try { set = await build(area, ctx); } catch (e) { console.warn('3D duel unavailable', e); area.querySelector('.a3')?.remove(); }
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

/* shared input: one finger, a mouse or the keyboard */
export function controls(arena, { down, move, up, keys, multi }) {
  const r = arena.root, held = new Set(); let id = null;
  const d = e => { if ((id != null && !multi) || (e.button || 0) > 0) return; id = e.pointerId; try { r.setPointerCapture(id); } catch {} down && down(e); e.preventDefault(); };
  const m = e => { if (multi || e.pointerId === id) { move && move(e); e.preventDefault(); } }, u = e => { if (multi || e.pointerId === id) { id = null; up && up(e); } };
  const kd = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault(); if (!held.has(k)) { held.add(k); keys && keys(k, true); } }, ku = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; held.delete(k); keys && keys(k, false); };
  r.addEventListener('pointerdown', d); r.addEventListener('pointermove', m); r.addEventListener('pointerup', u); r.addEventListener('pointercancel', u); addEventListener('keydown', kd); addEventListener('keyup', ku);
  return { get axis() { const h = k => held.has(k) ? 1 : 0; return { x: Math.min(1, h('ArrowRight') + h('d')) - Math.min(1, h('ArrowLeft') + h('a')), z: Math.min(1, h('ArrowDown') + h('s')) - Math.min(1, h('ArrowUp') + h('w')) }; },
    off() { r.removeEventListener('pointerdown', d); r.removeEventListener('pointermove', m); r.removeEventListener('pointerup', u); r.removeEventListener('pointercancel', u); removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
}

/* ── the rulebook every duel shares ──────────────────────────────
   Three hearts, a bar to empty, one way to be hurt, to land a blow, to win
   and to lose. `make(G)` returns { run, tick, input } and keeps to its game.
   Once a duel is over G.pass and G.tween never come back, so a game's own
   loop simply stops where it stands. */
export const rig = (o, make) => async (area, ctx) => {
  const d = ctx.difficulty, k = clamp((d - 1) / 11, 0, 1), N = typeof o.bar === 'function' ? o.bar(d, k) : o.bar;
  const A = await openArena(area, { set: o.set, hero: ctx.hero, foe: ctx.foe, foeSize: o.foe || 4.2, heroSize: o.hero || 1.8, extra: o.extra ? o.extra(ctx) : [], extraSize: o.foe || 2.6, more: true }); if (!A) return null;
  const { hero, foe } = A, H = hud(A, ctx, { hearts: 3, bar: N, action: o.action }); let finish, C = null, game = null, slips = 0, off = () => {};
  const G = { A, H, ctx, d, k, N, hero, foe, hp: 3, left: N, hits: 0, state: 'count', over: false, live: false, HZ: Math.min(1.9, A.zMax() - .5),
    mix: (a, b) => a + (b - a) * k,
    tween: (t, fn) => new Promise(r => A.tween(t, p => { if (!G.over) fn(p); }).then(() => { if (!G.over) r(); })), pass: t => G.tween(t, () => {}),
    set(a, x, z, y = 0) { Object.assign(a, { x, z, y, tx: x, tz: z, vx: 0, vz: 0 }); a.g.visible = true; return a; }, face() { hero.lookAt(foe.x, foe.z); foe.lookAt(hero.x, hero.z); },
    /* carry a body through the air to x, z */
    leap(a, x, z, t = .3, up = 1, y1 = 0) { const x0 = a.x, y0 = a.y, z0 = a.z, was = a.lock; a.lock = true; return A.tween(t, p => { a.x = x0 + (x - x0) * p; a.z = z0 + (z - z0) * p; a.y = y0 + (y1 - y0) * p + Math.sin(Math.PI * p) * up; if (p === 1) { Object.assign(a, { tx: x, tz: z, vx: 0, vz: 0, lock: was }); a.thump(-4); } }); },
    hurt(t) {
      if (G.over || hero.ghost > 0) return false; G.hp--; G.hits++; slips = 0; H.hearts(G.hp); hero.flash(0xffffff); hero.play('ouch', .9); hero.ghost = .9; S.dodgeHit(); buzz(80); A.hit(hero.at, 0xff7a4a, .8); A.shake(1); A.slow(.06, .12); if (t) A.text(hero.at, t, 'bad'); if (G.hp <= 0) lose(); return true;
    },
    /* small mistakes: the last of `n` costs a heart */
    slip(n, t = 'Miss') { if (G.over) return; slips++; S.bad(); A.text(hero.at, t, 'bad'); A.shake(.25); if (slips >= n) { slips = 0; hero.ghost = 0; G.hurt(); } }, steady() { slips = 0; }, get slips() { return slips; },
    /* a blow on the foe; returns true when it was the last */
    score(n = 1, { at = foe.at, text, big = 1, c = GOLD } = {}) {
      if (G.over) return true; n = Math.min(n, G.left); G.left -= n; H.bar(G.left); foe.calmDown(); foe.play('ouch', .8); foe.flash(0xffffff); foe.thump(-7 - 3 * big); S.strikeGreen(); big > 1.3 ? S.bullseye() : S.hit(); buzz(big > 1.3 ? 90 : 45); A.hit({ x: at.x, y: at.y, z: at.z + .4 }, c, big); A.shake(.5 * big); A.slow(.05, .05 * big); if (text) A.text({ x: foe.x, y: foe.y + foe.h * .9, z: foe.z }, text, 'good'); if (G.left <= 0) { win(); return true; } return false;
    },
    end: null
  };
  async function win() {
    G.over = true; G.state = 'won'; H.tip(''); A.slow(.18, .75); H.call(o.won || 'Spell broken!', 'gold'); foe.rim(VIOLET, 0); foe.rimK = 0; foe.sway = 0; foe.crouch = 0; S.crystalBurst(); A.burst(foe.at, { k: 'spark', n: 46, v: 13, s: .42, life: .8, c: 0xb46bff, drag: 2.4 }); A.burst(foe.at, { k: 'glow', n: 24, v: 6, s: .5, life: 1, c: GOLD, drag: 2 }); A.emit({ k: 'ring', ...foe.at, s: 1, s1: 7, life: .7, c: 0xd9a8ff });
    off(true); hero.lock = foe.lock = true; hero.crouch = 0; hero.ghost = 0; const h = { x: hero.x, y: hero.y, z: hero.z }, f = { x: foe.x, y: foe.y, z: foe.z }, fz = o.stay ? f.z : -3.6, hz = Math.min(.9, G.HZ), hx = Math.min(1.5, A.bounds(hz) * .46), fx = -hx * .35;
    await A.tween(.6, p => { const e = p * p * (3 - 2 * p), j = Math.sin(Math.PI * p); hero.x = h.x + (hx - h.x) * e; hero.z = h.z + (hz - h.z) * e; hero.y = h.y * (1 - e) + j * .9; foe.x = f.x + (fx - f.x) * e; foe.z = f.z + (fz - f.z) * e; foe.y = f.y * (1 - e) + j * .8; }); hero.y = foe.y = 0; for (const a of [hero, foe]) { a.lock = false; a.tx = a.x; a.tz = a.z; a.vx = a.vz = 0; a.calmDown(); a.thump(-7); A.dust(a, 8, 3); }
    foe.lookAt(0, 9); hero.lookAt(0, 9); A.cam({ y: -3.7, z: -2.6, ly: .8 }, 2.6); hero.play('cheer'); foe.play('cheer'); S.good(); await A.tween(1.5, () => {}); done(true);
  }
  async function lose() { G.over = true; G.state = 'lost'; H.tip(''); off(false); hero.lock = true; hero.ghost = 0; hero.y = Math.max(0, hero.y); hero.play('fall'); sfx(ctx.foe.sfx, .7); const y0 = hero.y; A.tween(.35, p => { hero.y = y0 * (1 - p); }); A.cam({ x: hero.x * .3, y: -3.4, z: -2.6, lx: hero.x * .7, zoom: 1.15 }, 3); foe.play('roar'); await A.tween(1.5, () => {}); done(false); }
  function done(w) { C && C.off(); game.off && game.off(); finish({ win: w, stars: w ? (G.hits ? 2 : 3) : 1 }); }
  G.lose = lose; G.win = win; G.dust = a => A.dust(a, 5, 2.4, .4);
  /* a hop on the spot */
  G.jump = (up = 1.6, t = .56) => { if (G.airborne) return false; G.airborne = true; G.air = A.time; S.hop(); hero.thump(4); G.dust(hero); A.tween(t, p => { hero.y = Math.sin(Math.PI * p) * up; if (p === 1) { G.airborne = false; hero.thump(-4); } }); return true; };
  G.set(hero, 0, G.HZ); G.set(foe, 0, -3.9); G.face(); hero.turn = hero.face; foe.turn = foe.face;
  game = make(G); if (game.over) off = game.over; const inp = game.input || {};
  const on = f => f && ((...a) => { if (G.live && !G.over) f(...a); }); if (!game.off) C = controls(A, { down: on(inp.down), move: on(inp.move), up: on(inp.up), keys: on(inp.keys), multi: inp.multi }); G.axis = () => C ? C.axis : { x: 0, z: 0 };
  if (H.act && game.act) H.act.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); if (G.live && !G.over) game.act(); });
  A.onUpdate((dt, raw) => { A.motes(dt); if (foe.rimK) foe.rim(VIOLET, .5 + .3 * Math.sin(A.time * 2.4)); game.tick && game.tick(dt, raw, G.live && !G.over); });
  try { window.__duel = { id: o.id, A, G, api: game.api || {}, get s() { return { hp: G.hp, left: G.left, hits: G.hits, state: G.state, hero, foe, ...(game.s ? game.s() : {}) }; } }; } catch {}
  return { arena: A, fight: () => new Promise(r => { finish = r; G.live = true; game.run && game.run(); }) };
};

/* free running: the hero is dragged from wherever the thumb lands, so the
   hand never covers the fight; a tap that does not travel is `onTap` */
export function runner(arena, hero, { zNear, zFar = -3.6, speed = 10, onTap }) {
  let g0 = null, h0 = null, t0 = 0, trav = 0, px = 0, py = 0; const R = { free: true, speed };
  const put = (x, z) => { z = Math.max(zFar, Math.min(zNear, z)); const b = arena.bounds(z); hero.tx = Math.max(-b, Math.min(b, x)); hero.tz = z; };
  const c = controls(arena, {
    down(e) { g0 = arena.toGround(e.clientX, e.clientY); h0 = { x: hero.x, z: hero.z }; t0 = performance.now(); trav = 0; px = e.clientX; py = e.clientY; },
    move(e) { trav += Math.hypot(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; if (!R.free || !g0) return; const g = arena.toGround(px, py); if (trav > 5) put(h0.x + (g.x - g0.x) * 1.2, h0.z + (g.z - g0.z) * 1.1); },
    up() { if (trav < 12 && performance.now() - t0 < 320) onTap && onTap(); g0 = null; },
    keys(k, on) { if (on && (k === ' ' || k === 'Enter')) onTap && onTap(); }
  });
  R.reset = () => { h0 = { x: hero.x, z: hero.z }; hero.tx = hero.x; hero.tz = hero.z; if (g0) g0 = arena.toGround(px, py); };
  R.put = put; R.off = () => c.off();
  R.update = () => { hero.speed = R.speed; const a = c.axis; if (R.free && (a.x || a.z)) { const n = Math.hypot(a.x, a.z); put(hero.x + a.x / n * 1.6, hero.z + a.z / n * 1.6); } };
  return R;
}
