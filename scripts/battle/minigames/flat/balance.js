/* Log Roll — you stand on a floating log, seen from its end. The foe spins it
   left or right under your feet; TAP ◀ / ▶ to run back to the top. Slip too far
   round and you splash in. Stay on till time's up. */
import { clamp, loop, rand, sfx, buzz, petImg, S } from '../../util.js';

export default {
  id: 'balance', name: 'Log Roll', icon: '🪵',
  howto: 'Waterwolf spins the log under your feet! TAP ◀ / ▶ to run back to the top, and stay on till time’s up.',

  play(area, ctx) {
    return new Promise(resolve => {
      const TIME = 14;
      let p = 0, vel = 0, left = TIME, done = false, cleanRun = true, roll = 0;
      const impulse = 0.34;                             // small nudge per tap — fine control
      const damp = 2.0;                                 // velocity bleeds fast so taps feel responsive
      const force = Math.min(1.4, 0.5 + ctx.difficulty * 0.10), lean = 0.55;   // how hard the turning log carries you
      const holdFor = () => Math.max(0.9, rand(1.5, 2.6) - ctx.difficulty * 0.07), WARN = 0.5;
      let spin = 0, want = 0, dir = Math.random() < 0.5 ? -1 : 1, hold = 0.5, warn = WARN;

      area.innerHTML = `
        <div class="lr-time"><div class="lr-fill" id="tf"></div></div>
        <div class="lr-arena" id="arena">
          <div class="lr-water"><span class="lr-croc a">🐊</span><span class="lr-croc b">🐊</span><span class="lr-croc c">🐊</span></div>
          <div class="lr-log"><div class="lr-end" id="beam"></div><b id="way"></b><div class="lr-ball" id="ball"><img src="${petImg(ctx.hero)}" draggable="false"></div></div>
        </div>
        <div class="lr-pad">
          <button class="lr-half" id="L">◀ RUN</button>
          <button class="lr-half" id="R">RUN ▶</button>
        </div>`;
      const tf = area.querySelector('#tf'), beam = area.querySelector('#beam'), way = area.querySelector('#way'), ball = area.querySelector('#ball'), arena = area.querySelector('#arena');
      const Lb = area.querySelector('#L'), Rb = area.querySelector('#R');

      const push = dir => { if (done) return; vel += dir * impulse; S.logRoll(); buzz(10); };
      const onL = e => { e.preventDefault(); push(-1); };
      const onR = e => { e.preventDefault(); push(1); };
      Lb.addEventListener('pointerdown', onL); Rb.addEventListener('pointerdown', onR);

      const render = () => {
        const a = p * 0.98, r = beam.offsetWidth / 2;                         // stand on the rim, at this angle from the top
        beam.style.transform = `rotate(${roll}rad)`;
        ball.style.transform = `translate(-50%,0) translate(${Math.sin(a) * r}px,${(1 - Math.cos(a)) * r}px) rotate(${a}rad)`;
        way.textContent = dir < 0 ? '◀' : '▶'; way.className = hold <= 0 ? 'warn' : '';
        const danger = Math.abs(p) > 0.66;
        ball.classList.toggle('danger', danger);
        arena.classList.toggle('danger', danger);
      };
      render();

      const stop = loop(dt => {
        if (done) return false;
        left -= dt; tf.style.width = clamp(left / TIME * 100, 0, 100) + '%';
        hold -= dt;
        if (hold <= 0) {                                // a warning, then the log turns the other way
          if (warn === WARN) { if (left < TIME - 0.6 && Math.random() < 0.75) dir = -dir; S.bad(); }
          warn -= dt; want = 0;
          if (warn <= 0) { warn = WARN; hold = holdFor(); want = dir * rand(0.7, 1); S.logRoll(); }
        }
        spin += (want - spin) * Math.min(1, dt * 4);
        vel += (spin * force + p * lean) * dt;
        vel *= (1 - damp * dt);
        p += vel * dt; roll += spin * 3.2 * dt;
        if (Math.abs(p) > 0.66) cleanRun = false;
        render();
        if (Math.abs(p) >= 1) return fall();
        if (left <= 0) return end(true);
      });

      function fall() {
        if (done) return false; done = true; stop(); cleanup();
        const dir = p > 0 ? 1 : -1;
        ball.style.transition = 'transform .5s cubic-bezier(.5,0,.9,.6)';
        ball.style.transform = `translate(-50%,0) translate(${dir * 170}px,190px) rotate(${dir * 5}rad)`;
        S.splash(); buzz(120); setTimeout(() => finish(false), 520);
        return false;
      }
      function end(win) { if (done) return false; done = true; stop(); cleanup(); finish(win); return false; }
      function cleanup() { Lb.removeEventListener('pointerdown', onL); Rb.removeEventListener('pointerdown', onR); }
      function finish(win) { if (!win) sfx(ctx.foe.sfx, 0.7); buzz(win ? 30 : 80); resolve({ win, stars: win ? (cleanRun ? 3 : 2) : 1 }); }
    });
  }
};
