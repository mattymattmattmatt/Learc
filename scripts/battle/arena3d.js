/* arena3d.js — the duel arena: one engine for every live 3D fight.
   ----------------------------------------------------------------
   · The set is a Blender plate projected back on to simple geometry from the
     camera it was rendered with (VIEW), so the camera can truck, push in and
     shake with real parallax, and firelight can fall across the paving.
   · Actors are the creatures' own models with weight: they run, lean, squash,
     lunge and reel. The spell shows as a rim of light round the body.
   · One instanced quad system draws every flame, spark and puff of dust.
   · Quality steps itself down on slow phones; if that is not enough
     `openArena` gives up and the duel falls back to its flat version.
   Rules live in minigames/*.js. Nothing here knows about hearts or winning. */
import { el, clamp, rand, floatText, petImg } from './util.js';
import { artName } from './art.js';
import { revived, core, held, canLive } from './stage3d.js';

/* must match court_camera() in tools/art/scenes.py */
const VIEW = {
  p: { pos: [0, 9.4, 10.5], at: [0, 1.4, -6.5], tan: 12 / 19, asp: 9 / 16 },
  l: { pos: [0, 7.0, 11.5], at: [0, 1.0, -6.0], tan: 12 / 27, asp: 16 / 9 }
};
const LOOK = {
  land: { key: [0xffe3b4, 3.0, [-5.5, 6.2, 3.4]], rim: 0xffd089, env: .55, shade: .46, mote: [1, .92, .6] },
  sea:  { key: [0xb8f4ff, 2.7, [-1.5, 8, 2.6]], rim: 0x7fe8ff, env: .55, shade: .42, mote: [.7, 1, 1] },
  sky:  { key: [0xffe0b8, 3.1, [5.0, 6.4, -1.2]], rim: 0xffe2ae, env: .60, shade: .44, mote: [1, .95, .8] },
  king: { key: [0xffc49a, 2.5, [-2.4, 7.5, 5]], rim: 0xff5a2c, env: .42, shade: .55, mote: [1, .38, .10] }
};
let tooSlow = false;                          // measured on this device, this visit
export const arenaReady = () => canLive() && !tooSlow;

/* fetch a duel's models while the player is still reading the card */
export function preload(ids, more) {
  if (!arenaReady()) return;
  core().then(c => Promise.all([...ids, 'props', ...(more ? ['props2'] : [])].map(c.load))).catch(() => {});
}

/* smoothstep that may run backwards: the built-in is undefined for that on some phones */
const SST = 'float sst(float a, float b, float x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }\n';
const NOISE = `float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}`;

let open = null;
export async function openArena(area, { set = 'land', hero, foe, foeSize = 4.4, heroSize = 1.75, extra = [], extraSize = 2.6, more = false }) {
  if (!arenaReady()) return null;
  const c = await core(), { THREE, renderer } = c, V3 = THREE.Vector3;
  const gone3d = () => renderer.getContext().isContextLost(); if (gone3d()) return null;
  const look = LOOK[set] || LOOK.land, ids = [hero, foe, ...extra].map(p => p.kind === 'glob' ? 'glob' : p.img || p.id || p);
  const kits = more ? ['props', 'props2'] : ['props'], names = [...ids, ...kits].map(artName); names.forEach(n => held.add(n));
  const texL = new THREE.TextureLoader();
  const plateOf = async k => { const t = await texL.loadAsync(`assets/art/plates/court-${set}_${k}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  const kind = () => area.clientWidth > area.clientHeight ? 'l' : 'p';
  let vk = kind(), roots, plates = {};
  try { [plates[vk], ...roots] = await Promise.all([plateOf(vk), ...[...ids, ...kits].map(c.load)]); } catch (e) { names.forEach(n => held.delete(n)); console.warn('arena unavailable', e && e.message); return null; }
  const kit = {}; roots.splice(ids.length).forEach(q => q.traverse(o => { if (o.isMesh) kit[o.name] = o; }));

  /* ── stage ── */
  open && open.close();                     // one canvas serves every arena: the last one must let go of it first
  const root = el('div', 'a3'); const cv = renderer.domElement; cv.className = 'a3-cv'; root.append(cv); area.append(root);
  const scene = new THREE.Scene(); scene.environment = c.env; scene.environmentIntensity = look.env;
  const cam = new THREE.PerspectiveCamera(45, 1, .5, 90), base = new THREE.PerspectiveCamera(45, 1, .5, 90), plateCam = new THREE.PerspectiveCamera(45, 1, .5, 90);
  const key = new THREE.DirectionalLight(look.key[0], look.key[1]); key.position.set(...look.key[2]).multiplyScalar(2);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 }); key.shadow.bias = -.002; key.shadow.radius = 4;
  const rim1 = new THREE.DirectionalLight(look.rim, 2.4), rim2 = new THREE.DirectionalLight(look.rim, 1.4); rim1.position.set(4, 4, -7); rim2.position.set(-6, 3, -5);
  const fill = new THREE.DirectionalLight(0xfff0dc, .9); fill.position.set(3, 5, 9);
  const fire = new THREE.PointLight(0xff7a2a, 0, 16, 1.6); scene.add(key, key.target, rim1, rim2, fill, fire); key.target.position.set(0, 0, -2);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.setScissorTest(false);

  /* the set: plate projected on to floor and back wall, with pools of live light */
  const N = 6, pools = Array.from({ length: N }, () => ({ p: new THREE.Vector4(0, 0, 0, 1), c: new V3() })); let poolN = 0;
  const setU = { uMap: { value: plates[vk] }, uVP: { value: new THREE.Matrix4() }, uP: { value: pools.map(q => q.p) }, uC: { value: pools.map(q => q.c) }, uDim: { value: 1 }, uTint: { value: new V3(1, 1, 1) }, uEye: { value: new V3() }, uGloom: { value: 0 } };
  const setM = new THREE.ShaderMaterial({ uniforms: setU, toneMapped: false, depthWrite: false,      // so the paving never slices a flame in half
    vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: SST + `uniform sampler2D uMap; uniform mat4 uVP; uniform vec4 uP[${N}]; uniform vec3 uC[${N}]; uniform float uDim, uGloom; uniform vec3 uTint, uEye; varying vec3 w;
      void main(){ vec4 c = uVP * vec4(w,1.); vec2 q = c.xy / c.w * .5 + .5; q = 1. - abs(1. - abs(q)); vec3 k = texture2D(uMap, clamp(q, .001, .999)).rgb; vec3 l = uTint * uDim;
        for (int i = 0; i < ${N}; i++) { float d = distance(w, uP[i].xyz) / uP[i].w; l += uC[i] / (1. + d * d * 6.) * sst(1.6, .2, d); }
        l *= mix(1., .035 + 1.15 * sst(4.6, .8, distance(w, uEye)), uGloom);
        gl_FragColor = vec4(k * l, 1.);
#include <colorspace_fragment>
      }` });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 40), setM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 7);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), setM); wall.position.set(0, 30, -13); floor.renderOrder = wall.renderOrder = -10;
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.ShadowMaterial({ opacity: look.shade, color: 0x0a0503, depthWrite: false })); catcher.rotation.x = -Math.PI / 2; catcher.position.set(0, .012, -3); catcher.receiveShadow = true; catcher.renderOrder = -9;
  scene.add(floor, wall, catcher); cam.layers.enable(1); floor.layers.set(1); catcher.layers.set(1);      // layer 1: what lies on the ground, which a mirror leaves out

  /* ── particles: one draw call for every flame, spark, ring and puff ── */
  const MAX = 640, P = []; const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
  const attr = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * k), k); a.setUsage(THREE.DynamicDrawUsage); quad.setAttribute(n, a); return a; };
  const aP = attr('iP', 4), aC = attr('iC', 4), aD = attr('iD', 4), aV = attr('iV', 3);
  const KIND = { glow: 0, smoke: 1, spark: 2, ring: 3, flare: 4, flame: 5, slash: 6, leaf: 7, bolt: 8 };
  const pM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 iP, iC, iD; attribute vec3 iV; varying vec2 q; varying vec4 vC, vD;
      void main(){ q = position.xy; vC = iC; vD = iD; vec4 m = viewMatrix * vec4(iP.xyz,1.); vec2 o = position.xy * iP.w; float a = iD.y;
        bool bolt = iD.x > 7.5; if (bolt || (iD.x > 1.5 && iD.x < 2.5)) { vec2 v = (viewMatrix * vec4(iV,0.)).xy; float L = length(v); a = atan(v.y, v.x); o.y *= bolt ? .55 : .13; o.x *= 1. + min(L * .16, 3.); }
        if (iD.x > 4.5 && iD.x < 5.5) a = 0.;
        m.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * o; gl_Position = projectionMatrix * m; }`,
    fragmentShader: SST + `varying vec2 q; varying vec4 vC, vD; ${NOISE}
      void main(){ float r = length(q), t = vD.z, a = 0.; vec3 c = vC.rgb; int k = int(vD.x + .5);
        if (k == 0) a = pow(max(0., 1. - r), 2.2);
        else if (k == 1) { a = sst(1., .25, r + .55 * (fb(q * 1.7 + vD.y * 9.) - .5)) * .8; c *= .75 + .5 * fb(q * 2. + vD.y * 5. + .4) + .18 * q.y; }
        else if (k == 2) { a = (1. - abs(q.y)) * sst(1., .1, abs(q.x)); c = mix(c, vec3(1.), .55 * a); }
        else if (k == 3) a = sst(.72, .93, r) * sst(1., .94, r) + .07 * sst(.3, .9, r) * sst(1., .9, r);
        else if (k == 4) { vec2 z = abs(q); a = pow(max(0., 1. - r), 3.) + .9 * max(0., 1. - z.x * 9. - z.y) + .9 * max(0., 1. - z.y * 9. - z.x); c = mix(c, vec3(1.), .5); }
        else if (k == 5) { vec2 z = q; z.y = z.y * .5 + .5; float n = fb(vec2(z.x * 2.1 + vD.y * 7., z.y * 1.7 - t * 2.6 + vD.y * 13.)); float w = (1. - z.y) * (.35 + .8 * sst(0., .35, z.y)); float f = sst(0., .5, w - abs(z.x) * .9 + (n - .55) * .75);
          a = f * sst(0., .1, z.y); c = mix(c * vec3(.8,.22,.12), c, sst(.1, .6, f)); c = mix(c, vec3(1.,.80,.36), sst(.70, 1., f) * .8); }
        else if (k == 6) { vec2 z = q - vec2(0., -.42); float d = length(z); a = sst(.93, .86, d) * sst(.66, .86, d + .1 * abs(z.x)) * sst(-.05, .5, z.y) * sst(1., .3, abs(z.x)); c = mix(c, vec3(1.), .6 * a); }
        else if (k == 8) { float y = abs(q.y); a = sst(1., .82, abs(q.x)) * (sst(.34, .12, y) + .45 * pow(1. - y, 2.)); c = mix(c, vec3(1.), sst(.34, .1, y) * .85); }
        else { a = sst(.1, .0, abs(q.y) - .36 * (1. - q.x * q.x)); c *= .8 + .4 * step(0., q.y); }
        a *= vC.a; if (a < .004) discard; gl_FragColor = vec4(min(c, 1.), 1.);
#include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * vD.w);
      }` });
  const pMesh = new THREE.Mesh(quad, pM); pMesh.frustumCulled = false; pMesh.renderOrder = 20; scene.add(pMesh);
  const srgb = h => { const k = new THREE.Color(h); return [k.r, k.g, k.b]; };
  const cols = new Map(), colOf = h => Array.isArray(h) ? h : cols.get(h) || (cols.set(h, srgb(h)), cols.get(h));
  let level = 0;                              // quality step: 0 best
  /* emit one: k kind · at xyz · v velocity · s size→s1 · life · c colour · a alpha · add 0 = additive, 1 = solid · g gravity · drag */
  function emit(o) { if (P.length >= MAX) { if (o.k !== 'ring' && o.k !== 'flare') return; P.shift(); } P.push({ k: KIND[o.k] ?? 0, x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, s: o.s ?? .3, s1: o.s1 ?? o.s ?? .3, t: 0, life: o.life ?? .5, c: colOf(o.c ?? 0xffffff), a: o.a ?? 1, w: o.add ?? 0, g: o.g || 0, d: o.drag || 0, r: o.r ?? rand(6.28), sp: o.spin || 0, seed: Math.random(), still: o.still || o.k === 'bolt' }); }
  /* the same, for this frame only: aiming dots, targets, anything that is redrawn as it moves */
  function dot(o) { emit({ life: 1, still: 1, ...o }); const q = P[P.length - 1]; if (q) q.once = 1; }
  function burst(at, o) { const n = Math.ceil((o.n || 10) * (level > 2 ? .55 : 1)); for (let i = 0; i < n; i++) { const a = rand(6.283), u = rand(o.flat ? -.05 : -.35, 1), h = Math.sqrt(Math.max(0, 1 - u * u)), v = (o.v || 5) * rand(.35, 1); emit({ ...o, x: at.x + rand(-1, 1) * (o.r0 || 0), y: at.y + rand(0, 1) * (o.r0 || 0), z: at.z + rand(-1, 1) * (o.r0 || 0), vx: Math.cos(a) * h * v, vy: (o.flat ? .12 : u) * v + (o.up || 0), vz: Math.sin(a) * h * v, s: o.s * rand(.6, 1.2), life: (o.life || .5) * rand(.6, 1.15) }); } }
  function flame(x, y, z, s = 1, c = 0xff7a1c) { emit({ k: 'flame', x: x + rand(-.12, .12) * s, y: y + .42 * s, z: z + rand(-.1, .1) * s, vy: rand(.8, 1.8) * s, s: .62 * s, s1: .22 * s, life: rand(.28, .46), c, a: .86, add: .62 }); }
  function pool(x, y, z, r, c, k = 1) { if (poolN >= N) return; const q = pools[poolN++], h = colOf(c); q.p.set(x, y, z, r); q.c.set(h[0] * k, h[1] * k, h[2] * k); }

  /* ── marks on the ground: every danger is drawn before it lands ── */
  const marks = [], markG = new THREE.PlaneGeometry(1, 1);
  const MARK = SST + `uniform float uP, uA, uT, uGap, uGapW, uAsp; uniform vec3 uC; varying vec2 q; ${NOISE}
    void main(){ vec2 z = q * 2. - 1.; float r = length(z), a = 0., e; vec3 c = uC; float an = atan(z.y, z.x);
      #if KIND == 0
        e = sst(1., .97, r); float rim = sst(.90, .93, r) * e, inn = sst(.79, .81, r) * sst(.85, .83, r);
        float pet = abs(fract(an / 6.28318 * 12. + uT * .08) - .5) * 2.; float leaf = sst(.05, .0, abs(r - .70 - .09 * pet) - .018);
        float fill = sst(uP * .9 + .02, uP * .9 - .03, r); a = max(max(rim, inn * .8), leaf * .7) + fill * .42 + .16 * e; c = mix(c, vec3(1.,.9,.7), rim * .65 + step(.9, uP) * .22 * fill);
      #elif KIND == 1
        float s = min(q.x, 1. - q.x) * uAsp, y = q.y; float rim2 = sst(.10, .05, s); float ch = fract(y * 5. - uT * .9 + abs(z.x) * .28); float arr = sst(.0, .06, ch) * sst(.42, .36, ch) * sst(.12, .2, s);
        a = (rim2 * .75 + arr * .34 + .20 + step(1. - uP, y) * .30) * sst(0., .04, y) * sst(1., .93, y); c = mix(c, vec3(1.,.9,.7), rim2 * .5);
      #elif KIND == 2
        float d = abs(r - .90); float g = abs(atan(sin(an - uGap), cos(an - uGap))); float on = sst(uGapW, uGapW + .10, g); on *= sst(.30, -.05, z.y); a = on * (sst(.09, .0, d) + .35 * sst(.22, .0, d) * step(r, .9)); c = mix(c, vec3(1.,.95,.75), sst(.04, .0, d));
      #elif KIND == 4
        float n = fb(z * 1.5 + uGap); float R = r + (n - .5) * .55; a = sst(.95, .72, R) * .92; float ed = sst(.60, .80, R); c = mix(uC * (.42 + .5 * n), uC * 1.25, ed * .8); c += sst(.62, .8, fb(z * 2.4 + vec2(uGap, uT * .35))) * .35;
      #else
        float n = fb(z * 2.6 + uGap); a = sst(1., .35, r + (n - .5) * .9) * .85; c = mix(vec3(.03,.02,.018), uC, sst(.62, .8, n) * uP * sst(.9, .2, r));
      #endif
      a *= uA; if (a < .004) discard; gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, min(1., a * ALPHA));
    }`;
  const protoM = {}; const markK = { circle: 0, lane: 1, ring: 2, scorch: 3, slick: 4 };
  function mark(kindN, o) {
    const pm = protoM[kindN] || (protoM[kindN] = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, defines: { KIND: markK[kindN], ALPHA: kindN === 'scorch' || kindN === 'slick' ? '1.' : kindN === 'ring' ? '.35' : '.8' }, uniforms: { uP: { value: 0 }, uA: { value: 1 }, uT: { value: 0 }, uGap: { value: 0 }, uGapW: { value: 0 }, uAsp: { value: 1 }, uC: { value: new V3() } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: MARK }));
    const m = pm.clone(), h = colOf(o.c ?? 0xff4a24); m.uniforms.uC.value.set(...h); if (o.gap != null) { m.uniforms.uGap.value = o.gap; m.uniforms.uGapW.value = o.gapW; }
    const mesh = new THREE.Mesh(markG, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(o.x || 0, .03 + marks.length % 7 * .003, o.z || 0); mesh.renderOrder = kindN === 'scorch' || kindN === 'slick' ? -8 : -7;
    if (kindN === 'lane') { mesh.scale.set(o.w, o.len, 1); mesh.rotation.z = o.rot || 0; m.uniforms.uAsp.value = o.w; } else mesh.scale.setScalar((o.r || 1) * 2);
    mesh.layers.set(1); scene.add(mesh); const k = { mesh, u: m.uniforms, t: 0, life: o.life ?? 1, in: o.in ?? .12, out: o.out ?? .15, a: o.a ?? 1, hold: o.hold, set r(v) { mesh.scale.setScalar(v * 2); }, kill() { k.dead = true; } };
    marks.push(k); return k;
  }

  /* ── props and rubble ── */
  function rimmed(m, u) { m.onBeforeCompile = s => { patchRim(s, u); }; m.customProgramCacheKey = () => 'realm-rim'; return m; }
  function patchRim(s, u) { s.uniforms.uRim = u.rim; s.uniforms.uFlash = u.flash; s.fragmentShader = 'uniform vec4 uRim, uFlash;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.4); outgoingLight += uRim.rgb * uRim.a * (fr * 1.5 + .02); outgoingLight = mix(outgoingLight, uFlash.rgb, uFlash.a);\n#include <opaque_fragment>'); }
  const V4 = () => ({ value: new THREE.Vector4(0, 0, 0, 0) }), mats = [];
  function prop(name, o = {}) { const u = { rim: V4(), flash: V4() }, m = rimmed(kit[name].material.clone(), u); mats.push(m); if (o.tint) m.color.set(o.tint); if (o.rim) u.rim.value.set(...colOf(o.rim), o.rimK ?? 1.6); if (o.glass) { m.map = null; m.metalnessMap = m.roughnessMap = null; m.roughness = .06; m.metalness = .1; m.emissive.set(o.tint); m.emissiveIntensity = .45; }
    const q = new THREE.Mesh(kit[name].geometry, m); q.castShadow = o.shadow !== false; q.quaternion.copy(kit[name].quaternion); const g = new THREE.Group(); const k = kit[name].scale; q.scale.copy(k); q.position.copy(kit[name].position); g.add(q); g.scale.setScalar(o.s || 1); g.u = u; g.mat = m; scene.add(g); return g; }
  /* the scene seen again from under the surface, at half size: what ice and water shine back */
  const mir = { rt: null, cam: new THREE.PerspectiveCamera(), tex: { value: null }, vp: { value: new THREE.Matrix4() }, on: { value: 0 } }, mP = new THREE.Plane(), mC = new THREE.Vector4(), mQ = new THREE.Vector4(), mU = new V3(), mL = new V3();
  function reflect() {
    if (!mir.rt || (key.castShadow && !key.shadow.map)) return; if (level > 2) { mir.on.value = 0; return; }
    const w = Math.max(8, cv.width >> 1), h = Math.max(8, cv.height >> 1); if (mir.rt.width !== w || mir.rt.height !== h) mir.rt.setSize(w, h);
    const m = mir.cam; cam.updateMatrixWorld(); cam.getWorldDirection(mL); mU.set(0, 1, 0).applyQuaternion(cam.quaternion); m.position.set(cam.position.x, -cam.position.y, cam.position.z); m.up.set(mU.x, -mU.y, mU.z); m.lookAt(m.position.x + mL.x, m.position.y - mL.y, m.position.z + mL.z); m.updateMatrixWorld(); m.projectionMatrix.copy(cam.projectionMatrix);
    mir.vp.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    // nothing below the surface may show: tilt the near plane on to it
    mP.set(mL.set(0, 1, 0), 0).applyMatrix4(m.matrixWorldInverse); mC.set(mP.normal.x, mP.normal.y, mP.normal.z, mP.constant); const e = m.projectionMatrix.elements; mQ.set((Math.sign(mC.x) + e[8]) / e[0], (Math.sign(mC.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); mC.multiplyScalar(2 / mC.dot(mQ)); e[2] = mC.x; e[6] = mC.y; e[10] = mC.z + 1; e[14] = mC.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(mir.rt); renderer.clear(); renderer.render(scene, m); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto; mir.on.value = 1;
  }
  /* the court under water or under ice */
  const sheets = [];
  function sheet(kind, o = {}) {
    const u = { uT: { value: 0 }, uA: { value: 0 }, uC: { value: new V3(...colOf(o.c ?? 0xffffff)) }, uM: mir.tex, uMV: mir.vp, uOn: mir.on }; if (!mir.rt) { mir.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }); mir.tex.value = mir.rt.texture; (arena.trash ||= []).push(mir.rt); }
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: u, defines: { ICE: kind === 'ice' ? 1 : kind === 'gloss' ? 2 : 0 },
      vertexShader: 'uniform mat4 uMV; varying vec3 w; varying vec4 vM; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; vM = uMV * p; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: SST + `uniform float uT, uA, uOn; uniform vec3 uC; uniform sampler2D uM; varying vec3 w; varying vec4 vM; ${NOISE}
        vec3 back(vec2 o, float b){ vec2 q = vM.xy / vM.w + o; vec3 k = texture2D(uM, q).rgb * 2. + texture2D(uM, q + vec2(b, b * .6)).rgb + texture2D(uM, q + vec2(-b, b * .9)).rgb + texture2D(uM, q + vec2(b * .7, -b)).rgb + texture2D(uM, q - vec2(b * .8, b * .5)).rgb; k = min(k / 6., vec3(2.)); return k / (1. + .22 * k); }
        vec2 cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y); vec2 o = vec2(h1(i + g), h1(i + g + 17.)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(a, b); }
        void main(){ vec2 p = w.xz; float r = length(p - vec2(0., -1.6)); vec3 v = normalize(cameraPosition - w); vec3 c; float a;
          c = vec3(0.); a = 0.;
          #if ICE == 1
            vec2 k = cell(p * .55 + fb(p * .8) * .5); float cr = sst(.045, .0, k.y - k.x); float sc = sst(.62, .8, fb(vec2(p.x * 7., p.y * 1.2)));
            c = mix(vec3(.20,.44,.58), vec3(.62,.84,.93), fb(p * .7)) + cr * .28 + sc * .10; float sp = pow(max(0., 1. - abs(p.x * .32 + .55 + (fb(p * 1.4) - .5) * .5)), 6.) * .38; a = .80 + cr * .1;
            float fs = pow(1. - max(0., v.y), 2.); vec2 wob = (vec2(fb(p * 2.3), fb(p * 2.3 + 7.)) - .5) * .016; vec3 rf = back(wob, .0022 + .003 * sc) * vec3(.90,.98,1.04); float gl = uOn * (.44 + .34 * fs) * (1. - .55 * cr) * (1. - .35 * sc); c = mix(c, rf * vec3(.86,1.,1.08) + vec3(.03,.07,.10), gl); a = mix(a, .96, uOn); c += sp * mix(1., .5, uOn) * vec3(1.,.96,.86) + cr * uOn * vec3(.10,.14,.16);
          #else
            float n = fb(p * .55 + vec2(uT * .16, uT * .22)), m = fb(p * 1.3 - vec2(uT * .25, uT * .12)); float f = pow(1. - abs(n - m) * 1.6, 14.);
            c = mix(vec3(.010,.090,.105), vec3(.05,.34,.36), n * .8 + m * .3); c += f * vec3(.30,.55,.52) * .55; float g = fb(vec2(p.x * 1.1, p.y * 5. + uT * .9)); vec3 rf = back(vec2((n - .5) * .05 + (g - .5) * .012, (m - .5) * .07), .002); c = mix(c, rf * vec3(.72,.95,.95), uOn * (.34 + .30 * pow(1. - max(0., v.y), 2.))); c += sst(.66, .86, g) * vec3(1.,.93,.75) * mix(.55, .32, uOn); a = .92;
          #endif
          #if ICE == 2
            /* polished stone: nothing but the shine, broken up where feet have worn it */
            float wr = fb(p * 1.6); vec3 g2 = back((vec2(fb(p * 3.), fb(p * 3. + 5.)) - .5) * .02, .004); a = uOn * uA * (.16 + .42 * pow(1. - max(0., v.y), 1.6)) * sst(.25, .62, wr) * sst(7.6, 5.6, r); if (a < .004) discard; gl_FragColor = vec4(min(g2 * uC, 1.), a);
#include <colorspace_fragment>
            return;
          #endif
          float e = sst(7.0, 6.75, r + (fb(p * 2. + uT * .1) - .5) * .25); c = mix(c, vec3(.80,.93,.92), sst(6.2, 6.85, r) * .55); c *= uC; a *= e * uA; if (a < .004) discard; gl_FragColor = vec4(min(c, 1.), a);
#include <colorspace_fragment>
        }` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), m); q.rotation.x = -Math.PI / 2; q.position.set(0, o.y ?? .02, -1.6); q.renderOrder = -9.5; q.layers.set(1); scene.add(q); mats.push(m); (arena.trash ||= []).push(q.geometry); sheets.push(u); return q;
  }
  /* a rope, vine or line: call `set` with a function of 0..1 every frame */
  function rope({ r = .07, c = 0x8a5a2a, n = 26, glow = 0, rough = .75 } = {}) {
    const S = 7, pos = new Float32Array((n + 1) * S * 3), nor = new Float32Array((n + 1) * S * 3), ix = []; for (let i = 0; i < n; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix);
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, emissive: c, emissiveIntensity: glow }); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.castShadow = true; q.receiveShadow = false; scene.add(q); mats.push(m); (arena.trash ||= []).push(g);
    const A = new V3(), B = new V3(), T = new V3(), U = new V3(), W = new V3();
    q.set = f => { for (let i = 0; i <= n; i++) { const p = f(i / n), a = f(Math.max(0, i / n - .01)), b = f(Math.min(1, i / n + .01)); T.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); U.set(0, 1, 0); if (Math.abs(T.y) > .95) U.set(1, 0, 0); W.crossVectors(T, U).normalize(); U.crossVectors(W, T); const R = r * (1 + .12 * Math.sin(i * 2.4)); for (let j = 0; j < S; j++) { const h = j / S * 6.2832, x = Math.cos(h), y = Math.sin(h), o = (i * S + j) * 3; A.set(W.x * x + U.x * y, W.y * x + U.y * y, W.z * x + U.z * y); nor[o] = A.x; nor[o + 1] = A.y; nor[o + 2] = A.z; pos[o] = p.x + A.x * R; pos[o + 1] = p.y + A.y * R; pos[o + 2] = p.z + A.z * R; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
    q.tint = h => { m.color.set(h); m.emissive.set(h); }; return q;
  }
  /* a painted cut-out that always faces the camera: the little fish */
  const pics = {}; function sprite(file, size = 1) { let t = pics[file]; if (!t) { t = pics[file] = texL.load(`assets/art/icons/${file}.webp`); t.colorSpace = THREE.SRGBColorSpace; (arena.trash ||= []).push(t); } const m = new THREE.SpriteMaterial({ map: t, toneMapped: false }), q = new THREE.Sprite(m); q.scale.setScalar(size); scene.add(q); mats.push(m); q.mat = m; return q; }
  const drop = g => { scene.remove(g); if (g.mat) { g.mat.dispose(); mats.splice(mats.indexOf(g.mat), 1); } };
  const RUB = 36, rubble = new THREE.InstancedMesh(kit.shard.geometry, kit.shard.material.clone(), RUB), bits = Array.from({ length: RUB }, () => ({ t: 0 })); let bitI = 0; rubble.frustumCulled = false; rubble.castShadow = true; scene.add(rubble); const kS = kit.shard.scale.x, m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), hide = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < RUB; i++) rubble.setMatrixAt(i, hide);
  rubble.setColorAt(0, new THREE.Color(1, 1, 1));
  function debris(at, n = 8, v = 6, c = 0xffffff, s = .5) { const col = new THREE.Color(c); for (let i = 0; i < n; i++) { const j = bitI++ % RUB, a = rand(6.283), b = bits[j]; Object.assign(b, { t: rand(.9, 1.5), x: at.x, y: at.y + .1, z: at.z, vx: Math.cos(a) * rand(.3, 1) * v, vz: Math.sin(a) * rand(.3, 1) * v, vy: rand(.5, 1.2) * v, rx: rand(6), ry: rand(6), w: rand(-9, 9), s: rand(.4, 1) * s }); rubble.setColorAt(j, col); } if (rubble.instanceColor) rubble.instanceColor.needsUpdate = true; }

  /* ── actors ── */
  const actors = [];
  const ACT = {                                // p 0..1 → offsets in the body's own space (z is forward)
    hop:    [.5, p => { const a = Math.sin(Math.PI * p); return { y: a * .3, s: a * .08 }; }],
    lunge:  [.52, p => { const w = p < .34 ? -Math.sin(p / .34 * 1.57) : Math.sin((p - .34) / .66 * Math.PI) * 2.4 - (1 - (p - .34) / .66); return { z: w * .3, rx: p < .34 ? -.28 * p / .34 : .5 * Math.sin((p - .34) / .66 * Math.PI), s: p < .34 ? -.12 * p / .34 : .14 * Math.sin((p - .34) / .66 * Math.PI) }; }],
    spit:   [.46, p => p < .45 ? { rx: -.34 * Math.sin(p / .45 * 1.57), s: .10 * p / .45, z: -.08 * p / .45 } : { rx: .34 * Math.sin((p - .45) / .55 * Math.PI), s: -.10 * (1 - p), z: .16 * Math.sin((p - .45) / .55 * Math.PI) }],
    roar:   [1.1, p => ({ rx: -.30 * Math.sin(Math.PI * Math.min(1, p * 1.2)), s: .10 * Math.sin(Math.PI * p) + .02 * Math.sin(p * 90) * Math.sin(Math.PI * p), rz: .03 * Math.sin(p * 70) * Math.sin(Math.PI * p) })],
    slam:   [.7, p => p < .5 ? { y: .75 * Math.sin(p / .5 * 1.57), rx: -.2 * p / .5, s: .10 } : p < .62 ? { y: .75 * (1 - (p - .5) / .12), s: .05 } : { s: -.2 * (1 - (p - .62) / .38) }],
    ouch:   [.42, p => { const e = Math.sin(Math.PI * p); return { z: -.24 * e, rx: -.34 * e, rz: .12 * Math.sin(p * 26) * (1 - p) }; }],
    cheer:  [1.4, p => { const a = Math.abs(Math.sin(p * 2 * Math.PI)); return { y: a * .42, s: a * .07, ry: p > .5 ? (p - .5) * 2 * 6.283 : 0 }; }],
    fall:   [.8, p => { const e = 1 - Math.pow(1 - p, 3); return { rx: -.5 * e, rz: .35 * e, y: .3 * Math.sin(Math.PI * p), hold: 1 }; }],
    bow:    [.7, p => ({ rx: .20 * p, s: -.07 * p, hold: 1 })]
  };
  function actor(i, size, x, z) {
    const name = names[i], u = { t: { value: rand(9) }, move: { value: c.MOVE[name] || 0 }, amp: { value: 1 }, rim: V4(), flash: V4() }, m = roots[i].clone(true);
    m.traverse(o => { if (!o.isMesh) return; o.material = o.material.clone(); c.animate(o.material, o.geometry, u); const f = o.material.onBeforeCompile; o.material.onBeforeCompile = s => { f(s); patchRim(s, u); }; o.material.customProgramCacheKey = () => 'realm-arena'; o.material.emissiveIntensity = .75; o.frustumCulled = false; o.castShadow = true; mats.push(o.material); });
    const b = new THREE.Box3().setFromObject(m), q = b.getCenter(new V3()), d = b.getSize(new V3()), k = size / Math.max(d.x, d.y, d.z); m.position.set(-q.x, -b.min.y, -q.z);
    const body = new THREE.Group(), g = new THREE.Group(); body.add(m); g.add(body); scene.add(g);
    const A = { g, body, u, name, size, k, h: d.y * k, r: Math.max(d.x, d.z) * k * .36, x, z, y: 0, vx: 0, vz: 0, face: 0, turn: 0, tx: x, tz: z, speed: 9, sq: 0, sv: 0, ph: 0, crouch: 0, sway: 0, tilt: 0, fly: u.move.value === 1 || u.move.value === 2 ? .22 * size / 2 : 0, act: null, ghost: 0, lock: false,
      play(n, rate = 1) { A.act = { f: ACT[n], t: 0, rate }; }, calmDown() { A.act = null; }, thump(v) { A.sv += v; },
      flash(h, v = .72) { u.flash.value.set(...colOf(h), v); }, rim(h, v = 1) { u.rim.value.set(...colOf(h), v); A.rimK = v; },
      get at() { return new V3(A.x, A.y + A.h * .5, A.z); },
      lookAt(X, Z) { A.face = Math.atan2(X - A.x, Z - A.z); } };
    if (name === 'kingglob') { const cut = { value: 0 }; A.uncrown = () => { cut.value = 1; }; m.traverse(o => { if (o.isMesh) { const f = o.material.onBeforeCompile; o.material.customProgramCacheKey = () => 'realm-glob'; o.material.onBeforeCompile = s => { f(s); s.uniforms.uCut = cut; s.vertexShader = 'varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vQ = (position - uLo) / uSz;\n#include <begin_vertex>');
      // once broken, the crown comes off: everything above the brow, in front of the throne
      s.fragmentShader = 'varying vec3 vQ; uniform float uCut;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (uCut > .5 && vQ.z > .265 && vQ.y > .888 + .10 * (vQ.x - .37) + .10 * max(0., .5 - vQ.z)) discard;'); }; } }); }
    A.turn = A.face; actors.push(A); return A;
  }
  function moveActor(a, dt, raw) {
    if (!a.lock && !a.pin) { const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), v = Math.min(a.speed, d * 14); const X = d > .001 ? dx / d * v : 0, Z = d > .001 ? dz / d * v : 0, e = 1 - Math.exp(-dt * 18); a.vx += (X - a.vx) * e; a.vz += (Z - a.vz) * e; a.x += a.vx * dt; a.z += a.vz * dt; }
    const sp = Math.hypot(a.vx, a.vz), run = a.lock ? 0 : Math.min(1, sp / 5); a.ph += dt * (7 + sp * 1.3);
    const df = Math.atan2(Math.sin(a.face - a.turn), Math.cos(a.face - a.turn)); a.turn += df * (1 - Math.exp(-dt * 12));
    a.sv += (-a.sq * 260 - a.sv * 17) * dt; a.sq = clamp(a.sq + a.sv * dt, -.38, .38);
    let o = {}; if (a.act) { a.act.t += dt * a.act.rate; const p = a.act.t / a.act.f[0]; o = a.act.f[1](Math.min(1, p)); if (p >= 1 && !o.hold) a.act = null; }
    const hop = a.fly ? 0 : Math.abs(Math.sin(a.ph)) * .16 * a.size * run, bob = a.fly ? a.fly + .06 * a.size * Math.sin(a.u.t.value * 2.2) : 0, L = a.size;
    a.g.position.set(a.x, a.y + bob + hop, a.z); a.g.rotation.y = a.turn;
    // lean into the run, in the body's own frame
    const s = Math.sin(a.turn), q = Math.cos(a.turn), fw = a.vx * s + a.vz * q, sd = a.vx * q - a.vz * s;
    a.lx = (a.lx || 0) + ((a.lock ? 0 : clamp(fw * .035, -.3, .3)) - (a.lx || 0)) * Math.min(1, dt * 14); a.lz = (a.lz || 0) + ((a.lock ? 0 : clamp(-sd * .045, -.42, .42)) - (a.lz || 0)) * Math.min(1, dt * 14);
    a.body.position.set((o.x || 0) * L * .5, (o.y || 0) * L * .5, (o.z || 0) * L * .5); a.body.rotation.set((o.rx || 0) + a.lx + a.crouch * .16, o.ry || 0, (o.rz || 0) + a.lz + (a.tilt || 0) + a.sway * Math.sin(a.u.t.value * 3.1) + (a.fly ? 0 : .05 * run * Math.sin(a.ph)));
    const y = 1 + (o.s || 0) + a.sq - a.crouch * .24 + .05 * run * Math.sin(a.ph * 2), w = 1 / Math.sqrt(Math.max(.4, y)); a.body.scale.set(a.k * w, a.k * y, a.k * w); a.body.children[0].visible = true;
    a.u.t.value += dt * (1 + run); const fl = a.u.flash.value; fl.w = Math.max(0, fl.w - raw * 5); a.g.visible = !(a.ghost > 0 && (a.ghost * 14 | 0) % 2); a.ghost = Math.max(0, a.ghost - dt);
  }

  /* ── camera ── */
  const cur = { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, zoom: 1 }, want = { ...cur }; let camK = 4, shake = 0, W = 0, H = 0, V = VIEW[vk], half = 1;
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new V3(0, 1, 0), 0), v3 = new V3();
  function layout() {
    const w = area.clientWidth, h = area.clientHeight; if (!w || !h) return; W = w; H = h; const k = kind();
    if (k !== vk || !plates[k]) { vk = k; if (plates[k]) setU.uMap.value = plates[k]; else plateOf(k).then(t => { plates[k] = t; if (vk === k) { setU.uMap.value = t; aimPlate(); } }).catch(() => {}); }
    V = VIEW[vk]; const asp = w / h; half = Math.min(V.tan, V.tan * V.asp / asp) * .955;
    base.fov = cam.fov = Math.atan(half) * 360 / Math.PI; base.aspect = cam.aspect = asp; base.position.set(...V.pos); base.lookAt(...V.at); base.updateProjectionMatrix(); base.updateMatrixWorld(); aimPlate(); size();
  }
  function aimPlate() { const k = setU.uMap.value === plates.l ? 'l' : 'p', q = VIEW[k]; plateCam.fov = Math.atan(q.tan) * 360 / Math.PI; plateCam.aspect = q.asp; plateCam.position.set(...q.pos); plateCam.lookAt(...q.at); plateCam.updateProjectionMatrix(); plateCam.updateMatrixWorld(); setU.uVP.value.multiplyMatrices(plateCam.projectionMatrix, plateCam.matrixWorldInverse); }
  const DPR = [2, 1.6, 1.25, 1, .8, .65];
  function size() { const k = Math.min(DPR[level], (devicePixelRatio || 1) * (level > 3 ? DPR[level] : 1)); renderer.setSize(Math.round(W * k), Math.round(H * k), false); renderer.setViewport(0, 0, Math.round(W * k), Math.round(H * k)); key.castShadow = level < 5; }
  /* where on the ground a touch falls */
  const toGround = (px, py) => { const r = cv.getBoundingClientRect(); ray.setFromCamera({ x: (px - r.left) / r.width * 2 - 1, y: 1 - (py - r.top) / r.height * 2 }, base); return ray.ray.intersectPlane(ground, v3) ? { x: v3.x, z: clamp(v3.z, -30, 12) } : { x: 0, z: -30 }; };
  /* where a touch meets an upright pane at depth z: for things in the air */
  const pick = (px, py, z) => { const q = cv.getBoundingClientRect(); ray.setFromCamera({ x: (px - q.left) / q.width * 2 - 1, y: 1 - (py - q.top) / q.height * 2 }, cam); const o = ray.ray.origin, d = ray.ray.direction, k = (z - o.z) / d.z; return { x: o.x + d.x * k, y: o.y + d.y * k, z }; };
  /* half the width of that pane, and its lowest and highest visible points */
  const pane = z => { const r = cv.getBoundingClientRect(), a = pick(r.left, r.top + H * .5, z), b = pick(r.right, r.top + H * .5, z), t = pick(r.left + W / 2, r.top + H * .17, z), l = pick(r.left + W / 2, r.bottom - H * .08, z); return { w: Math.abs(b.x - a.x) / 2, top: t.y, low: Math.max(.35, l.y) }; };
  const toScreen = p => { v3.set(p.x, p.y, p.z).project(cam); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H }; };
  /* how far the hero may roam and still be on screen */
  function bounds(z) { base.getWorldDirection(v3); const d = -base.position.y * v3.y + (z - base.position.z) * v3.z; return Math.max(1, Math.min(5.6, d * half * base.aspect - .95)); }
  function zMax() { for (let z = 6; z > -1; z -= .1) { v3.set(0, 0, z).project(base); if (v3.y > -.70) return z; } return 0; }

  /* ── clock ── */
  let raf = 0, last = 0, closed = false, scale = 1, slowT = 0, upd = null, frames = 0, ms = 16, warm = 0; const jobs = [], words = [];
  const arena = {
    THREE, scene, root, set, emit, dot, sheet, rope, sprite, pick, pane, kit, burst, flame, pool, mark, prop, drop, debris, actor, actors, toGround, toScreen, bounds, zMax, P, held: false, time: 0,
    get W() { return W; }, get H() { return H; }, get wide() { return vk === 'l'; }, get calm() { return c.calm; }, pools, setU, lights: { key, rim1, rim2, fill, fire },
    shake(v) { if (!c.calm) shake = Math.max(shake, v); }, slow(k, t) { if (!c.calm || k > .3) { scale = k; slowT = t; } },
    cam(o, k = 4) { Object.assign(want, { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, zoom: 1 }, o); camK = k; }, jump(o) { Object.assign(want, o); Object.assign(cur, want); },
    /* what would be seen from another camera position: measure there, then come back */
    measure(o, fn) { const c0 = { ...cur }, s0 = shake; Object.assign(cur, { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0, zoom: 1 }, o); shake = 0; aimCam(); const v = fn(); Object.assign(cur, c0); shake = s0; aimCam(); return v; },
    /* a body steered from outside: placed exactly, but it still runs and leans */
    go(a, x, z, dt) { const e = 1 - Math.exp(-dt * 16), k = 1 / Math.max(dt, .001); a.pin = true; a.vx += (clamp((x - a.x) * k, -14, 14) - a.vx) * e; a.vz += (clamp((z - a.z) * k, -14, 14) - a.vz) * e; a.x = a.tx = x; a.z = a.tz = z; },
    /* run fn(p) over t seconds of arena time */
    tween: (t, fn) => new Promise(ok => jobs.push({ t: 0, d: t, fn, ok })), after: (t, fn) => { jobs.push({ t: 0, d: t, ok: fn }); }, clearJobs() { jobs.length = 0; },
    /* a word over something in the scene: kept on screen, and stacked above any word already there */
    text(p, s, cls) { const q = toScreen(p), half = Math.min(W / 2 - 8, s.length * 7.5 + 8), x = clamp(q.x, half, W - half), now = arena.time; let y = clamp(q.y, 84, H - 40); while (words.length && now - words[0].t > .55) words.shift(); for (let i = 0; i < 4 && words.some(o => Math.abs(o.y - y) < 27 && Math.abs(o.x - x) < o.h + half); i++) y -= 29; if (y < 70) return; words.push({ x, y, h: half, t: now }); floatText(root, x, y, s, cls); },
    onUpdate(f) { upd = f; }, step, render, close,
    hit(p, c1 = 0xffd27a, big = 1) { emit({ k: 'flare', ...p, s: 1.3 * big, s1: 2.3 * big, life: .16, c: c1, a: .6, add: .3, r: rand(1) }); emit({ k: 'ring', ...p, s: .4 * big, s1: 2.6 * big, life: .3, c: c1, a: .7, add: .3 }); emit({ k: 'slash', ...p, s: 1.6 * big, s1: 2.0 * big, life: .2, c: 0xffe0a8, a: .8, add: .4, r: rand(-.9, .9) }); burst(p, { k: 'spark', n: 16 * big, v: 10 * big, s: .34, life: .36, c: c1, g: -14, drag: 2 }); },
    dust(p, n = 10, v = 3.2, s = .55) { burst(p, { k: 'smoke', n, v, s, s1: s * 2.2, life: .7, c: { king: 0x6b4a40, sea: 0x8fc4b6, sky: 0xd9d2cc }[set] || 0xcdb88f, a: .55, add: 1, flat: 1, drag: 3, up: .4 }); }
  };
  const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k));
  function step(raw) {
    if (slowT > 0) { slowT -= raw; if (slowT <= 0) scale = 1; } const dt = raw * scale; arena.time += dt; poolN = 0;
    for (let i = jobs.length - 1; i >= 0; i--) { const j = jobs[i]; if (!j) continue; j.t += dt; if (j.fn) j.fn(Math.min(1, j.t / j.d)); if (j.t >= j.d) { const n = jobs.indexOf(j); if (n >= 0) jobs.splice(n, 1); j.ok && j.ok(); } }
    if (upd) upd(dt, raw);
    for (const a of actors) moveActor(a, dt, raw);
    for (const u of sheets) { u.uT.value += dt; u.uA.value = Math.min(1, u.uA.value + raw * 2.5); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if (p.once) { if (p.once++ > 1) P.splice(i, 1); continue; } p.t += dt; if (p.t >= p.life) { P.splice(i, 1); continue; } if (p.still) continue; const e = Math.max(0, 1 - p.d * dt); p.vx *= e; p.vz *= e; p.vy = p.vy * e + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.sp * dt; if (p.y < .03 && p.g < 0) { p.y = .03; p.vy *= -.35; } }
    for (let i = marks.length - 1; i >= 0; i--) { const m = marks[i]; m.t += dt; const p = m.t / m.life; if (m.dead || (p >= 1 && !m.hold)) { m.fade = (m.fade ?? 1) - dt / m.out; if (m.fade <= 0) { scene.remove(m.mesh); m.mesh.material.dispose(); marks.splice(i, 1); continue; } } m.u.uP.value = m.p ?? Math.min(1, p); m.u.uT.value = arena.time; m.u.uA.value = m.a * Math.min(1, m.t / m.in) * (m.fade ?? 1); }
    for (let i = 0; i < RUB; i++) { const b = bits[i]; if (b.t <= 0) continue; b.t -= dt; b.vy -= 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.w * dt; b.ry += b.w * .7 * dt; if (b.y < .1) { b.y = .1; b.vy *= -.35; b.vx *= .6; b.vz *= .6; b.w *= .5; } if (b.t <= 0) rubble.setMatrixAt(i, hide); else { const s = b.s * kS * Math.min(1, b.t * 4); rubble.setMatrixAt(i, m4.compose(v3.set(b.x, b.y, b.z), qt.setFromEuler(eu.set(b.rx, b.ry, 0)), new V3(s, s, s))); } }
    rubble.instanceMatrix.needsUpdate = true;
    aimCam(); for (const k in cur) cur[k] = ease(cur[k], want[k], camK, raw); shake = Math.max(0, shake - raw * 1.9);
  }
  function aimCam() {
    const f = vk === 'l' ? .62 : 1, g = vk === 'l' ? .5 : 1;            // the wide plate has less to spare above and below
    const s = shake * shake * .55, t = performance.now() / 1000; cam.position.set(V.pos[0] + cur.x * f + s * Math.sin(t * 71), V.pos[1] + cur.y * f + s * Math.sin(t * 83 + 1), V.pos[2] + cur.z);
    cam.lookAt(V.at[0] + cur.lx + s * Math.sin(t * 61), V.at[1] + cur.ly * g + s * Math.cos(t * 67), V.at[2] + cur.lz); cam.fov = Math.atan(half / cur.zoom) * 360 / Math.PI; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  function render() {
    for (let i = poolN; i < N; i++) pools[i].c.set(0, 0, 0);
    const n = P.length; for (let i = 0; i < n; i++) { const p = P[i], q = p.t / p.life, e = 1 - (1 - q) * (1 - q), f = p.k === 1 || p.k === 7 ? Math.min(1, q * 6) * (1 - q) : p.k === 5 ? Math.min(1, q * 8) * (1 - q * q) : 1 - q * q; aP.setXYZW(i, p.x, p.y, p.z, p.s + (p.s1 - p.s) * e); aC.setXYZW(i, p.c[0], p.c[1], p.c[2], p.a * f); aD.setXYZW(i, p.k, p.r, p.k === 5 ? p.t + p.seed * 9 : q, p.w); aV.setXYZ(i, p.vx, p.vy, p.vz); }
    quad.instanceCount = n; for (const a of [aP, aC, aD, aV]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    aimCam(); reflect();
    renderer.render(scene, cam);
  }
  function tick(now) {
    raf = 0; if (closed) return; if (!root.isConnected) return close();
    raf = requestAnimationFrame(tick); if (document.hidden || arena.held) { last = now; return; }
    // graphics taken away: stand still until they return, or give the fight to the flat game
    if (gone3d()) { away += Math.min(.25, (now - last) / 1000); last = now; if (away > 4) { tooSlow = true; dead(null); } return; } away = 0;
    if (area.clientWidth !== W || area.clientHeight !== H) layout();
    const gone = now - last; last = now; step(Math.min(.045, gone / 1000)); render();
    // step quality down when frames run long
    if (gone < 400 && ++frames > 6) { ms += (gone - ms) * .08; warm++; if (frames > 34 && ms > 25 && level < DPR.length - 1) { level++; size(); frames = 0; ms = 20; } }
  }
  let away = 0, dead; arena.dead = new Promise(r => { dead = r; }); const revive = e => { scene.environment = e; }; revived.add(revive);
  /* true when even the lowest quality cannot keep up */
  arena.struggling = () => window.__arena3d !== 'force' && level >= DPR.length - 1 && ms > 42;
  arena.giveUp = () => { tooSlow = true; close(); root.remove(); };
  function close() {
    if (closed) return; closed = true; if (open === arena) open = null; revived.delete(revive); cancelAnimationFrame(raf); ro.disconnect();
    if (root.isConnected) { try { render(); const k = el('canvas', 'a3-cv'); k.style.animation = 'none'; k.width = cv.width; k.height = cv.height; k.getContext('2d').drawImage(cv, 0, 0); cv.replaceWith(k); } catch { cv.remove(); } } else cv.remove();
    cv.className = ''; renderer.shadowMap.enabled = false; names.forEach(n => held.delete(n)); jobs.length = 0;
    key.shadow.map && key.shadow.map.dispose(); mats.forEach(m => m.dispose()); marks.forEach(m => m.mesh.material.dispose()); Object.values(protoM).forEach(m => m.dispose()); Object.values(plates).forEach(t => t.dispose());
    [quad, markG, floor.geometry, wall.geometry, catcher.geometry].forEach(g => g.dispose()); pM.dispose(); setM.dispose(); catcher.material.dispose(); rubble.material.dispose(); rubble.dispose(); (arena.trash || []).forEach(x => x.dispose()); renderer.setSize(8, 8, false);
  }
  const ro = new ResizeObserver(() => layout()); ro.observe(area); layout();
  const zM = zMax(); arena.hero = actor(0, heroSize, 0, Math.min(2.4, zM - .4)); arena.foe = actor(1, foeSize * (W / H > 1.9 ? .84 : 1), 0, -6); arena.extra = extra.map((_, i) => { const a = actor(2 + i, extraSize, 30, 0); a.g.visible = false; return a; });
  arena.hero.lookAt(0, -6); arena.hero.turn = arena.hero.face; arena.foe.rim(0x9a3cff, .9);
  arena.motes = dt => { if (level < 4 && Math.random() < dt * (set === 'king' ? 9 : 4)) { const x = rand(-6, 6), z = rand(-9, 3); if (set === 'king') emit({ k: 'glow', x, y: 0, z, vx: rand(-.3, .3), vy: rand(.6, 1.6), s: .09, life: rand(2, 4), c: look.mote, a: .9 }); else if (set === 'sea') emit({ k: 'ring', x, y: rand(0, 1), z, vx: rand(-.2, .2), vy: rand(.7, 1.7), s: rand(.04, .11), life: rand(2, 4), c: look.mote, a: .8, add: .2 }); else if (set === 'sky') emit({ k: 'spark', x: x - 4, y: rand(.6, 6), z, vx: rand(7, 12), vy: rand(-.4, .4), s: .22, life: rand(.5, .9), c: look.mote, a: .22 }); else emit({ k: 'leaf', x: x - 3, y: rand(3, 6), z, vx: rand(.6, 1.5), vy: rand(-.9, -.5), s: .11, life: rand(3, 5), c: [.42, .5, .12], a: .9, add: 1, spin: rand(-3, 3) }); } };
  for (const m of [setM, pM]) m.needsUpdate = true;
  try { renderer.compile(scene, cam); } catch {}
  open = arena; last = performance.now(); raf = requestAnimationFrame(tick); try { window.__a3 = arena; } catch {}
  return arena;
}

/* ── the plate the player reads: hearts, tally, the foe's bar or the time left, call-outs,
   and at the bottom whatever the game is worked with ── */
export function hud(arena, ctx, { hearts = 0, bar = 0, time = false, tally = '', low = '' }) {
  const r = arena.root; r.insertAdjacentHTML('beforeend', `
    <div class="a3-top"><div class="a3-me"><img src="${petImg(ctx.hero)}" alt=""><div>${hearts ? '<span class="a3-hearts"></span>' : ''}${tally ? '<span class="a3-tally"></span>' : ''}</div></div>
      <div class="a3-foe"><b>${ctx.foe.name}</b>${bar ? `<div class="a3-bar">${'<i></i>'.repeat(bar)}</div>` : ''}${time ? '<div class="a3-time"><i></i></div>' : ''}</div></div>
    <div class="a3-call"></div><div class="a3-low">${low}<div class="a3-tip"></div></div>`);
  const $ = s => r.querySelector(s), hs = $('.a3-hearts'), pips = [...r.querySelectorAll('.a3-bar i')], call = $('.a3-call'), tip = $('.a3-tip'), tl = $('.a3-time i'), ta = $('.a3-tally'), lowEl = $('.a3-low');
  const h = { $, low: lowEl, hearts(n) { if (!hs) return; const t = '❤'.repeat(Math.max(0, n)) + '🖤'.repeat(Math.max(0, hearts - n)); if (h._h !== t) { h._h = t; hs.textContent = t; if (h._n > n) { hs.classList.remove('hit'); void hs.offsetWidth; hs.classList.add('hit'); r.classList.remove('hurtv'); void r.offsetWidth; r.classList.add('hurtv'); } h._n = n; } },
    bar(n) { pips.forEach((p, i) => p.classList.toggle('off', i >= n)); }, time(p) { if (tl) { tl.style.transform = `scaleX(${clamp(p, 0, 1).toFixed(3)})`; tl.parentNode.classList.toggle('late', p < .25); } },
    tally(t) { if (ta && h._ta !== t) { h._ta = t; ta.innerHTML = t; } },
    call(t, cls = '') { call.className = 'a3-call'; void call.offsetWidth; call.textContent = t; call.className = 'a3-call show ' + cls; },
    tip(t) { if (h._t !== t) { h._t = t; if (t) tip.textContent = t; tip.classList.toggle('on', !!t); } } };
  h.hearts(hearts); h.bar(bar); h.time(1); return h;
}
