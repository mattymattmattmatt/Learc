/* Quick Draw in the arena: a reaction duel, first to five.
   Wait for STRIKE!, then tap. Tap too early and you flinch. */
import { clamp, rand, S } from '../util.js';
import { duel, rig, GOLD, RED } from './live.js';
import flat from './flat/quickdraw.js';

const build = rig({ id: 'quickdraw', set: 'land', foe: 3.1, hero: 1.9, low: '<div class="qd-score"></div><div class="qd-record"></div>' }, G => {
  const { A, H, ctx, hero, foe } = G, WIN = 5, foeTime = clamp(640 - G.d * 40, 185, 720) / 1000, KEY = 'realm:rt', now = () => A.held ? A.time * 1000 : performance.now();
  const hx = 0, FZ = -3.6; G.set(hero, 0, A.wide ? .7 : .1); let mine = 0, his = 0, armed = false, open = false, t0 = 0, due = 0, rec = 0; try { rec = parseInt(localStorage.getItem(KEY) || '0', 10) || 0; } catch {}
  G.set(foe, 0, FZ); G.view({ x: A.wide ? 0 : 1.2, y: -3.7, z: -2.4, ly: .6, lx: A.wide ? 0 : -.2 }, { x: 4.2, y: -6.6, z: -5.8, ly: .8 }); hero.lock = foe.lock = true;
  const score = () => { H.$('.qd-score').innerHTML = `You <b>${mine}</b> — <b>${his}</b> ${ctx.foe.name}`; }, record = fresh => { const r = H.$('.qd-record'); r.innerHTML = `🏆 Fastest draw: <b>${rec ? rec + 'ms' : '—'}</b>`; if (fresh) { r.classList.remove('nr'); void r.offsetWidth; r.classList.add('nr'); } }; score(); record();
  function next() { open = true; armed = false; G.state = 'wait'; H.tip('Wait for it…'); hero.crouch = foe.crouch = .55; due = rand(1.1, 3.2); }
  async function round(won, txt) {
    if (!open) return; open = false; G.state = 'done'; H.tip(''); A.root.classList.remove('strikev'); hero.crouch = foe.crouch = 0; won ? mine++ : his++; score(); H.call(txt, won ? 'gold' : 'bad');
    const a = won ? hero : foe, b = won ? foe : hero, z0 = a.z, s = Math.sign(b.z - a.z); S.swipe(); a.play('lunge', 2); for (let i = 0; i < 5; i++) A.emit({ k: 'smoke', x: a.x + rand(-.3, .3), y: rand(.3, 1.4), z: a.z, s: .5, s1: 1.1, life: .35, c: 0xffd9a0, a: .5, add: .7 });
    await G.leap(a, hx, b.z - s * 1.5, .11, .3); A.emit({ k: 'slash', x: b.x, y: b.h * .5, z: b.z + .9, s: 1.8, s1: 1.4, life: .22, c: won ? 0xfff0c0 : 0xffa050, r: rand(-.8, .8) }); if (won) { G.jolt(1.2); S.good(); } else { hero.flash(0xffffff); hero.play('ouch'); A.hit(hero.at, 0xff7a4a, .9); A.shake(.8); S.bad(); }
    await G.pass(.3); await G.leap(a, 0, z0, .24, .8); a.lock = true; await G.pass(.18); if (mine >= WIN) return G.win(his <= 1 ? 3 : 2); if (his >= WIN) return G.lose(); next();
  }
  function tap() {
    if (!open) return; if (!armed) return round(false, 'Too early! You flinched'); const rt = Math.round(now() - t0), ok = rt < foeTime * 1000;
    if (!rec || rt < rec) { rec = rt; try { localStorage.setItem(KEY, String(rt)); } catch {} record(true); S.star(); return round(ok, `New record! ${rt}ms`); } round(ok, ok ? `${rt}ms — you win!` : `${rt}ms… too slow!`);
  }
  return { run() { G.after(.3, next); }, over() { A.root.classList.remove('strikev'); }, s: () => ({ armed, open, foeTime }),
    tick(dt, live) {
      if (!live || !open) return; due -= dt; if (!armed) { if (Math.random() < dt * 5) A.dust(Math.random() < .5 ? hero : foe, 1, 1, .3); if (due > 0) return; armed = true; t0 = now(); G.state = 'strike'; A.root.classList.add('strikev'); H.tip(''); H.call('STRIKE!', 'gold'); S.drawSignal(); foe.rimK = 0; foe.rim(RED, 1.6); foe.rimK = .8; A.emit({ k: 'flare', ...foe.at, z: foe.z + 1, s: 1.6, s1: 3, life: .3, c: GOLD, r: 0 }); due = foeTime; return; }
      A.pool(0, 0, -1, 5, GOLD, .7); if (due <= 0) round(false, `${ctx.foe.name} struck first!`);
    },
    input: { down: tap, keys(k, on) { if (on && (k === ' ' || k === 'Enter')) tap(); } } };
});
export default duel({ id: 'quickdraw', build, flat });
