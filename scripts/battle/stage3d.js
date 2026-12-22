/* stage3d.js — the creatures, alive.
   ----------------------------------------------------------------
   Any `<div data-live="fygar">` on a screen gets a real-time 3D model in
   place of its still. The sculpts carry no skeleton, so all motion is done in
   the vertex shader: breathing, swaying, wing-beats, tail-waves, plus hops,
   strikes and flinches on the whole body. One renderer is shared by every
   slot and stopped when nothing is on show. Without WebGL (or on a
   data-saver connection) the still simply stays. */
import { artName, stageModel } from './art.js';

/* the turn each still was rendered at, so the swap to 3D lines up */
const TURN = { fygar: .62, chomper: .7, rodgerdodger: .55, skyjumper: .75, stinger: .35, flick: .15, whipper: .2, gus: .45, clubbo: .2,
  kingglob: .12, minyar: .3, demonder: .3, zappo: .15, sixter: .12, snapper: .12, fixie: .2, yellogen: .75, chunky: .1, waterwolf: .35, creeper: .2 };
/* how each body moves: 0 stand · 1 wings · 2 swim · 3 sit still (the throne) */
const MOVE = { bo: 1, cliggy: 0, creeper: 1, diver: 1, flick: 1, yellogen: 1, whipper: 1, skyjumper: 1, stinger: 1, rodgerdodger: 1,
  peetaheater: 2, swack: 2, zappo: 2, yelp: 2, chocker: 2, gus: 2, kingglob: 3 };
const RIM = { land: 0xffd089, sea: 0x6fd8ff, sky: 0xbccbff, king: 0xff6a3c };

let T = null, renderer = null, env = null, raf = 0, dead = false, clock = 0, last = 0;
const slots = new Set(), models = new Map();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const thrifty = navigator.connection && navigator.connection.saveData;

async function boot() {
  if (T) return T;
  const [THREE, { GLTFLoader }, { RoomEnvironment }, { MeshoptDecoder }] = await Promise.all([
    import('three'), import('../vendor/loaders/GLTFLoader.js'),
    import('../vendor/environments/RoomEnvironment.js'), import('../vendor/libs/meshopt_decoder.module.js')]);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.setClearColor(0, 0);
  const bake = () => { const pm = new THREE.PMREMGenerator(renderer); env = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); };
  bake();
  /* a phone may take the graphics away for a moment (another app, low memory):
     three.js rebuilds everything it was given except the baked surroundings */
  renderer.domElement.addEventListener('webglcontextrestored', () => { bake(); slots.forEach(s => { if (s.scene) s.scene.environment = env; }); revived.forEach(f => f(env)); });
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  T = { THREE, loader };
  return T;
}

/* the duel arena (arena3d.js) borrows the renderer, the models and the breathing */
export const revived = new Set();           // told when lost graphics come back
export const held = new Set();              // models a duel is using: never evicted
export const canLive = () => !dead && !thrifty;
export async function core() { const t = await boot(); return { ...t, renderer, env, load, animate, MOVE, calm, shadowTex }; }

function animate(mat, geo, u) {
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: u.t, uMove: u.move, uAmp: u.amp, uLo: { value: b.min }, uSz: { value: b.getSize(new T.THREE.Vector3()) } });
    s.vertexShader = 'uniform float uT, uMove, uAmp; uniform vec3 uLo, uSz;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 q = (transformed - uLo) / uSz; vec2 c = q.xz - .5; float side = abs(c.x) * 2.;
      float br = 1. + .014 * uAmp * sin(uT * 2.1) * smoothstep(.05, .5, q.y);
      transformed.xz = uLo.xz + (c * br + .5) * uSz.xz;
      if (uMove < .5) {                       // stands and breathes, weight shifting through the hips
        transformed.x += uSz.x * .016 * uAmp * sin(uT * 1.25) * q.y * q.y;
        transformed.z += uSz.z * .02 * uAmp * sin(uT * 1.05 + 1.) * q.y * q.y;
        transformed.y += uSz.y * .008 * uAmp * sin(uT * 2.1) * q.y;
      } else if (uMove < 1.5) {               // beats its wings
        float w = smoothstep(.34, 1., side); transformed.y += uSz.y * .11 * uAmp * w * sin(uT * 6.4 - side * 1.3);
        transformed.z -= uSz.z * .06 * uAmp * w * cos(uT * 6.4 - side * 1.3);
      } else if (uMove < 2.5) {               // a wave runs down the body to the tail
        float d = 1. - q.y; transformed.x += uSz.x * .034 * uAmp * d * sin(uT * 2.5 - d * 3.4);
        transformed.z += uSz.z * .05 * uAmp * d * cos(uT * 2.1 - d * 3.);
      }`);
  };
  mat.customProgramCacheKey = () => 'realm-live';
}

function load(id) {
  const name = artName(id);
  if (!models.has(name)) {
    models.set(name, new Promise((ok, no) => T.loader.load(stageModel(id), g => ok(g.scene), undefined, no))
      .catch(e => { models.delete(name); throw e; }));
    if (models.size > 7) {                    // keep only the last few in memory
      const [old, p] = [...models].find(([n]) => !held.has(n)) || [...models][0]; models.delete(old);
      if (!held.has(old) && ![...slots].some(s => s.names.includes(old))) p.then(free).catch(() => {});
    }
  }
  return models.get(name);
}
function free(root) {
  root.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const k in o.material) if (o.material[k] && o.material[k].isTexture) o.material[k].dispose(); o.material.dispose(); });
}

/* a soft contact shadow painted once and shared */
let shade = null;
function shadowTex() {
  if (shade) return shade;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(8,10,10,.62)'); g.addColorStop(.55, 'rgba(8,10,10,.28)'); g.addColorStop(1, 'rgba(8,10,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (shade = new T.THREE.CanvasTexture(c));
}

/* how wide a box looks once it is turned */
const spanOf = (z, a) => Math.abs(z.x * Math.cos(a)) + .7 * Math.abs(z.z * Math.sin(a));

async function build(slot) {
  const { THREE } = await boot();
  const roots = await Promise.all(slot.ids.map(load));
  if (!slots.has(slot)) return;
  const scene = slot.scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = .62;
  const key = new THREE.DirectionalLight(0xfff0d8, 2.3); key.position.set(-2.2, 3, 3.4);
  const rim = RIM[slot.theme] || RIM.land, r1 = new THREE.DirectionalLight(rim, 2.6), r2 = new THREE.DirectionalLight(rim, 1.5);
  r1.position.set(2.4, 2.2, -2.8); r2.position.set(-3, 1.6, -2.4); scene.add(key, r1, r2);
  slot.actors = roots.map((root, i) => {
    const name = slot.names[i], u = { t: { value: 0 }, move: { value: MOVE[name] || 0 }, amp: { value: calm ? .35 : 1 } };
    const m = root.clone(true), g = new THREE.Group();
    m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); animate(o.material, o.geometry, u); o.material.emissiveIntensity = .9; o.frustumCulled = false; } });
    const box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3()), k = 2 / Math.max(z.x, z.y, z.z);
    m.position.set(-c.x, -box.min.y, -c.z); const s = new THREE.Group(); s.add(m); s.scale.setScalar(k); g.add(s);
    const turnOf = x => (TURN[name] ?? .4) * (x > 0 ? -.6 : 1);
    const place = slot.ids.length === 1 ? [0, 0, 1] : [[0, .35, 1], [-1.62, -.55, .92], [1.62, -.55, .92], [-2.9, -1.2, .8], [2.9, -1.2, .8]][i];
    const turn = turnOf(place[0]); g.position.set(place[0], 0, place[1]); g.scale.setScalar(place[2]);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = .004; sh.scale.set(z.x * k * 1.25, Math.max(z.z * k, .9) * 1.35, 1); g.add(sh); scene.add(g);
    return { g, s, sh, u, name, w: spanOf(z, turn) * k, h: z.y * k, turn, ph: i * 1.7, act: null };
  });
  slot.cam = new THREE.PerspectiveCamera(20, 1, .1, 60);
  const cv = slot.cv = document.createElement('canvas'); cv.className = 'live-cv'; slot.x = cv.getContext('2d'); slot.el.append(cv);
  // drag to look round
  slot.yaw = 0; slot.vel = 0; let px = null;
  cv.addEventListener('pointerdown', e => { px = e.clientX; cv.setPointerCapture(e.pointerId); play(slot, 'hop'); });
  cv.addEventListener('pointermove', e => { if (px == null) return; const d = (e.clientX - px) * .012; slot.yaw += d; slot.vel = d; px = e.clientX; });
  const up = () => { px = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  if (slot.enter) play(slot, slot.enter);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}

/* whole-body acting: name → fn(p 0..1) → {y, x, z, rx, rz, sx, sy} */
const ACTS = {
  hop:    [.62, p => { const a = Math.sin(Math.PI * Math.min(1, Math.max(0, (p - .16) / .64))), q = p < .16 ? p / .16 : p > .82 ? (1 - p) / .18 : 0; return { y: a * .38, sy: 1 - q * .12 + a * .05, sx: 1 + q * .08 - a * .03 }; }],
  cheer:  [1.5, p => { const c = (p * 2) % 1, a = Math.sin(Math.PI * c); return { y: a * .34, sy: 1 + a * .05, ry: p < .5 ? 0 : Math.sin((p - .5) * Math.PI) * 6.283 * ((p - .5) * 2) }; }],
  arrive: [.9, p => { const e = 1 - Math.pow(1 - p, 3), b = p > .62 ? Math.sin((p - .62) / .38 * Math.PI) : 0; return { y: (1 - e) * 1.1, sy: 1 - b * .10, sx: 1 + b * .07, ry: (1 - e) * -1.4 }; }],
  strike: [.7, p => { const w = p < .3 ? -p / .3 * .2 : Math.sin((p - .3) / .7 * Math.PI) * .9; return { z: w, rx: p < .3 ? -.12 : Math.sin((p - .3) / .7 * Math.PI) * .3 }; }],
  slump:  [1.0, p => { const e = 1 - Math.pow(1 - p, 2); return { sy: 1 - .06 * e, rx: .20 * e, hold: 1 }; }]
};
function play(slot, name) { if (slot.actors) slot.actors.forEach((a, i) => { a.act = { fn: ACTS[name], t: -i * .14 }; }); }

function tick(now) {
  raf = 0; if (!slots.size || dead) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
  if (!document.hidden) for (const s of slots) if (s.actors) draw(s, dt);
  raf = requestAnimationFrame(tick);
}
function draw(s, dt) {
  if (!s.el.isConnected) return drop(s);
  const w = s.el.clientWidth, h = s.el.clientHeight; if (!w || !h) return;
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
  if (s.cv.width !== W || s.cv.height !== H) { s.cv.width = W; s.cv.height = H; frame(s, W / H); }
  s.vel *= .93; if (Math.abs(s.vel) > .0005) s.yaw += s.vel; else s.yaw *= .985;
  for (const a of s.actors) {
    a.u.t.value = clock + a.ph;
    let o = {}; if (a.act) { a.act.t += dt; const p = Math.max(0, a.act.t) / a.act.fn[0]; o = a.act.fn[1](Math.min(1, p)); if (p >= 1 && !o.hold) a.act = null; }
    const fly = a.u.move.value === 1 ? .10 + .05 * Math.sin(clock * 1.9 + a.ph) : a.u.move.value === 2 ? .06 + .05 * Math.sin(clock * 1.4 + a.ph) : 0;
    a.s.position.set(o.x || 0, fly + (o.y || 0), o.z || 0);
    a.g.rotation.y = a.turn + s.yaw + (o.ry || 0) + (calm ? 0 : .07 * Math.sin(clock * .6 + a.ph));
    a.s.rotation.x = o.rx || 0; const k = a.k || (a.k = a.s.scale.x); a.s.scale.set(k * (o.sx || 1), k * (o.sy || 1), k * (o.sx || 1));
    const lift = fly + (o.y || 0); a.sh.material.opacity = Math.max(.15, 1 - lift * .9);
  }
  // one renderer, many slots: draw at this slot's size and copy across
  if (renderer.domElement.width < W || renderer.domElement.height < H) renderer.setSize(Math.max(W, renderer.domElement.width), Math.max(H, renderer.domElement.height), false);
  const RH = renderer.domElement.height;
  renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.setScissorTest(true); renderer.clear(); renderer.render(s.scene, s.cam);
  s.x.clearRect(0, 0, W, H); s.x.drawImage(renderer.domElement, 0, RH - H, W, H, 0, 0, W, H);
  if (!s.on) { s.on = true; s.el.classList.add('is-live'); }
}
function frame(s, asp) {
  const pad = s.ids.length > 1 ? 1.06 : 1.16, wide = s.ids.length === 1 ? Math.max(s.actors[0].w, 1.2) : s.ids.length === 3 ? 5.0 : 7.6, tall = Math.max(...s.actors.map(a => a.h)) + .24;
  const f = Math.tan(s.cam.fov * Math.PI / 360), d = Math.max(tall * pad / 2 / f, wide * pad / 2 / f / asp) + 1;
  s.cam.aspect = asp; const cy = (tall - .1) / 2; s.cam.position.set(0, cy + d * .11, d); s.cam.lookAt(0, cy, 0); s.cam.updateProjectionMatrix();
}
function drop(s) {
  slots.delete(s);
  if (s.actors) s.actors.forEach(a => { a.sh.geometry.dispose(); a.sh.material.dispose(); a.s.traverse(o => { if (o.isMesh) o.material.dispose(); }); });
}

/* scan a freshly shown screen for live slots */
export function mountLive(root = document) {
  for (const s of [...slots]) if (!s.el.isConnected) drop(s);
  if (dead || thrifty) return;
  root.querySelectorAll('[data-live]').forEach(el => {
    if (el._live) return;
    const ids = el.dataset.live.split(',').filter(Boolean); if (!ids.length) return;
    const theme = (el.closest('[class*="theme-"]')?.className.match(/theme-(\w+)/) || [])[1] || 'land';
    const slot = el._live = { el, ids, names: ids.map(artName), theme, enter: el.dataset.enter || '' };
    slots.add(slot);
    build(slot).catch(e => { slots.delete(slot); if (!T) { dead = true; } console.warn('live model unavailable', e && e.message); });
  });
}
/* make whoever is on a slot act: hop · cheer · strike · slump */
export function act(el, name) { if (el && el._live) play(el._live, name); }
