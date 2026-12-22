/* live.js — a duel with two bodies: the 3D fight, and the flat one kept for
   phones that cannot run it. `prepare` builds the arena while the count-in
   plays over it; if the device cannot keep up the flat version takes over. */
import { arenaReady, preload } from '../arena3d.js';

export function duel({ id, name, icon, howto, star3, cast, build, flat }) {
  let set = null;
  return {
    id, name, icon, flat,
    get howto() { return arenaReady() ? howto : flat.howto; },
    get star3() { return arenaReady() ? star3 : null; },
    preload(ctx) { preload([ctx.hero, ctx.foe, ...(cast ? cast(ctx) : [])].map(p => p.kind === 'glob' ? 'glob' : p.img || p.id || p)); },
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
      const res = await g.fight(); g.arena.close(); return res;
    }
  };
}

/* shared input: one finger, a mouse or the keyboard */
export function controls(arena, { down, move, up, keys }) {
  const r = arena.root, held = new Set(); let id = null;
  const d = e => { if (id != null || (e.button || 0) > 0) return; id = e.pointerId; try { r.setPointerCapture(id); } catch {} down && down(e); e.preventDefault(); };
  const m = e => { if (e.pointerId === id) { move && move(e); e.preventDefault(); } }, u = e => { if (e.pointerId === id) { id = null; up && up(e); } };
  const kd = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault(); if (!held.has(k)) { held.add(k); keys && keys(k, true); } }, ku = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; held.delete(k); keys && keys(k, false); };
  r.addEventListener('pointerdown', d); r.addEventListener('pointermove', m); r.addEventListener('pointerup', u); r.addEventListener('pointercancel', u); addEventListener('keydown', kd); addEventListener('keyup', ku);
  return { get axis() { const h = k => held.has(k) ? 1 : 0; return { x: Math.min(1, h('ArrowRight') + h('d')) - Math.min(1, h('ArrowLeft') + h('a')), z: Math.min(1, h('ArrowDown') + h('s')) - Math.min(1, h('ArrowUp') + h('w')) }; },
    off() { r.removeEventListener('pointerdown', d); r.removeEventListener('pointermove', m); r.removeEventListener('pointerup', u); r.removeEventListener('pointercancel', u); removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
}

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
