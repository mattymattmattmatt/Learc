/* Ice Curling — slide your creature across the ice, left to right, and stop it
   on the target. Drag back anywhere and release: the line shows the way and the
   power. Closer to the bullseye scores more. Beat the points goal. */
import { el, clamp, loop, rand, sfx, buzz, sparkle, floatText, petImg, S } from '../../util.js';

export default {
  id: 'iceslide', name: 'Ice Curling', icon: '🥌',
  howto: 'Drag back anywhere and let go to slide across the ice. The dotted line shows your way: stop on the bullseye!',

  play(area, ctx) {
    return new Promise(resolve => {
      const shotsMax = 5;
      const goal = clamp(5 + Math.floor(ctx.difficulty * 0.6), 5, 11), show = clamp(1.12 - ctx.difficulty * 0.06, 0.55, 1);   // always reachable in 5 slides (max 15)
      let shots = shotsMax, score = 0, done = false;

      area.innerHTML = `
        <div class="ic-hud"><span>🥌 <b id="sc">0</b>/${goal}</span><span>Slides <b id="sh">${shots}</b></span></div>
        <div class="ic-field" id="field">
          <div class="ic-target" id="target"><div class="ic-r3"></div><div class="ic-r2"></div><div class="ic-r1"></div></div>
          <div class="ic-aim" id="aim" hidden></div>
          <div class="ic-me" id="me"><img src="${petImg(ctx.hero)}"></div>
        </div>
        <div class="dg-hint">Drag back anywhere, then let go!</div>`;
      const field = area.querySelector('#field'), me = area.querySelector('#me');
      const target = area.querySelector('#target'), aim = area.querySelector('#aim');
      const scEl = area.querySelector('#sc'), shEl = area.querySelector('#sh');

      let W = 0, H = 0, size = 34, far = 0, fric = 0, tx = 0, ty = 0, tr = 60;
      const start = { x: 0, y: 0 };
      const measure = () => {
        const r = field.getBoundingClientRect(); W = r.width; H = r.height;
        size = clamp(Math.min(W, H) * 0.1, 34, 46); me.style.width = me.style.height = size + 'px';
        fric = W * 0.9; far = W * 1.08;
        tr = clamp(Math.min(W, H) * 0.15, 44, 64);
        start.x = 44; start.y = H * 0.54;
        placeTarget();
      };
      // relocate the target somewhere new — always a decent slide from the launch
      // spot and never landing too close to where it just was.
      function placeTarget() {
        const px = tx, py = ty;
        for (let i = 0; i < 40; i++) {
          tx = rand(W * 0.48, W - tr - 8); ty = rand(tr + 8, H - tr - 8);
          if (!px || Math.hypot(tx - px, ty - py) > W * 0.2) break;
        }
        target.style.left = tx + 'px'; target.style.top = ty + 'px';
        target.style.width = target.style.height = tr * 2 + 'px';
      }
      measure(); window.addEventListener('resize', measure);

      let pos = { x: start.x, y: start.y }, vel = null, aiming = false, from = null, go = null;
      const place = () => { me.style.left = (pos.x - size / 2) + 'px'; me.style.top = (pos.y - size / 2) + 'px'; };
      place();

      const down = e => { if (done || vel || pos.x !== start.x) return; aiming = true; from = { x: e.clientX, y: e.clientY }; go = null; e.preventDefault(); };
      const move = e => { if (aiming) { updateAim(e); e.preventDefault(); } };
      const up = () => {
        if (!aiming) return; aiming = false; aim.hidden = true;
        const D = go ? Math.hypot(go.x, go.y) : 0; if (D < 40) return;
        const v = Math.sqrt(2 * fric * D); vel = { x: go.x / D * v, y: go.y / D * v };
        shots--; shEl.textContent = shots; S.curlSlide(); buzz(15);
      };
      function updateAim(e) {
        const u = far / Math.max(150, Math.min(innerWidth, innerHeight) * 0.46);
        let x = Math.max(0, from.x - e.clientX) * u, y = (from.y - e.clientY) * u; const l = Math.hypot(x, y);
        if (l > far) { x *= far / l; y *= far / l; }
        go = { x, y };                                  // where it would come to rest
        aim.hidden = false; aim.style.left = start.x + 'px'; aim.style.top = start.y + 'px';
        aim.style.width = Math.hypot(x, y) * show + 'px'; aim.style.transform = `translateY(-50%) rotate(${Math.atan2(y, x)}rad)`;
      }
      const cancelAim = () => { if (!aiming) return; aiming = false; aim.hidden = true; };   // lost pointer ≠ a slide
      field.addEventListener('pointerdown', down);
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', cancelAim);

      const stop = loop((dt) => {
        if (done) return false;
        if (vel) {
          pos.x += vel.x * dt; pos.y += vel.y * dt;
          const sp = Math.hypot(vel.x, vel.y), ns = Math.max(0, sp - fric * dt);
          if (sp > 0) { vel.x *= ns / sp; vel.y *= ns / sp; }
          // walls
          if (pos.x < size / 2) { pos.x = size / 2; vel.x *= -0.5; }
          if (pos.x > W - size / 2) { pos.x = W - size / 2; vel.x *= -0.45; }
          if (pos.y < size / 2) { pos.y = size / 2; vel.y *= -0.6; }
          if (pos.y > H - size / 2) { pos.y = H - size / 2; vel.y *= -0.6; }
          place();
          if (ns < 6) { vel = null; resolveShot(); }
        }
      });

      function resolveShot() {
        const d = Math.hypot(pos.x - tx, pos.y - ty);
        let pts = 0, txt = 'Missed!';
        if (d < tr * 0.4) { pts = 3; txt = 'BULLSEYE! +3'; }
        else if (d < tr * 0.7) { pts = 2; txt = 'Nice! +2'; }
        else if (d < tr + 5) { pts = 1; txt = '+1'; }
        if (pts) { score += pts; scEl.textContent = score; sparkle(field, pos.x, pos.y, 7); S.bullseye(); }
        else S.bad();
        floatText(area, pos.x, pos.y - 10, txt, pts ? 'good' : 'bad');
        if (score >= goal) return finish(true);
        if (shots <= 0) return finish(score >= goal);
        setTimeout(() => { if (done) return; placeTarget(); pos = { x: start.x, y: start.y }; place(); }, 600);
      }
      function finish(win) {
        if (done) return false; done = true; stop();
        field.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancelAim);
        window.removeEventListener('resize', measure);
        if (!win) sfx(ctx.foe.sfx, 0.7);
        resolve({ win, stars: win ? (shots >= 2 ? 3 : 2) : 1 });   // 3★ = reached the goal with slides to spare
        return false;
      }
    });
  }
};
