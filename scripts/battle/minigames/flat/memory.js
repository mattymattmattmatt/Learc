/* Memory Echo — the foe flashes a pattern of elemental runes; repeat it
   back. One mistake and you lose. The pattern grows with difficulty. */
import { ic } from '../../art.js';
import { el, wait, sfx, buzz, S } from '../../util.js';
import { stageHTML, hitFlash } from '../stage.js';

const PADS = [
  { c: 'pad-fire' },
  { c: 'pad-water' },
  { c: 'pad-leaf' },
  { c: 'pad-bolt' }
];

export default {
  id: 'memory', name: 'Memory Echo', icon: '🧠',
  howto: 'Watch the runes light up, then tap them back in the SAME order.',

  play(area, ctx) {
    return new Promise(resolve => {
      const len = Math.min(10, 2 + Math.floor(ctx.difficulty * 0.8));  // 6 on Normal
      const showMs = Math.max(240, 620 - ctx.difficulty * 34);
      const seq = Array.from({ length: len }, () => (Math.random() * 4) | 0);

      area.innerHTML = `
        ${stageHTML(ctx, 'mem')}
        <div class="mem-status" id="st">Watch carefully: ${len} runes</div>
        <div class="mem-grid">
          ${PADS.map((p, i) => `<button class="mem-pad ${p.c}" data-i="${i}" disabled aria-label="${p.c.slice(4)} rune">${ic('rune-' + p.c.slice(4))}</button>`).join('')}
        </div>`;
      const st = area.querySelector('#st');
      const pads = [...area.querySelectorAll('.mem-pad')];
      const foeEl = area.querySelector('.foe'), heroEl = area.querySelector('.hero');

      const light = i => { pads[i].classList.add('lit'); S.rune(i); setTimeout(() => pads[i].classList.remove('lit'), showMs * 0.6); };

      async function playSeq() {
        await wait(500);
        for (const i of seq) { light(i); await wait(showMs); }
        st.textContent = 'Your turn! Repeat the pattern.';
        pads.forEach(p => p.disabled = false);
        listen();
      }

      let pos = 0;
      function listen() {
        pads.forEach(p => p.onclick = () => {
          const i = +p.dataset.i;
          p.classList.add('lit'); setTimeout(() => p.classList.remove('lit'), 160);
          if (i === seq[pos]) {
            pos++; buzz(12); S.rune(i);
            if (pos >= seq.length) finish(true);
            else st.textContent = `${pos} / ${seq.length}: keep going!`;
          } else {
            hitFlash(heroEl); S.bad(); finish(false);
          }
        });
      }

      function finish(win) {
        pads.forEach(p => { p.disabled = true; p.onclick = null; });
        st.textContent = win ? 'Perfect echo!' : 'Wrong rune!';
        if (!win) sfx(ctx.foe.sfx, 0.7);
        if (win) hitFlash(foeEl);
        buzz(win ? 30 : 60);
        setTimeout(() => resolve({ win, stars: win ? 3 : 1 }), 700);
      }

      playSeq();
    });
  }
};
