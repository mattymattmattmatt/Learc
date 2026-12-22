/* main.js — Battle of the Realm: screen flow & glue */
import {
  byId, el, playMusic, sfx, buzz, countdown,
  S, confetti, isMuted, toggleMute, shuffle, sparkle,
  narrate, stopNarration
} from './util.js';
import {
  loadPets, getPet, allPets, flavor, REGIONS, BATTLES,
  BOSSES, GLOB, getBoss, isVillain, bossIntroLines, bossDefeatLines,
  INTRO, GLOB_INTRO, GLOB_DEFEAT, star3Of
} from './data.js';
import {
  state, startAdventure, currentFoe, currentRegion, recordWin, recordLoss, recordRematch,
  hasSave, loadSave, savedHeroId, totalFoes, clearedCount, totalStars,
  isBossNext, isGlobNext, championCount,
  effDiff, getMode, setMode, livesFor, maxStars, finalScore, getName, setName
} from './state.js';
import { getGame } from './minigames/index.js';
import { submitScore, topScores } from './leaderboard.js';
import {
  BADGES, award, hasBadge, badgeCount, recordBestStars, bestStarsFor, recordGauntlet, gauntletBest,
  spinsLeft, addSpins, useSpin, grantModel, modelCount, ownedModelCount
} from './meta.js';
import { SPINS_BY_MODE, modelRoster, modelInfo, modelUrl } from './collection.js';
import { openModelViewer } from './viewer.js';
import { live, token, ic, installGlyphs } from './art.js';
import { mountLive, act } from './stage3d.js';
import { MAP_SPOTS } from './mapdata.js';

const APP = byId('app');
/* Every screen change funnels through here, so the transition sweep lives here
   too — quiet by design, and silent until whoosh.mp3 is generated.

   It also cuts any narration still speaking. Demonder's designed taunt runs
   thirteen seconds; without this it carries on over the fight that follows. */
let sceneN = 0;
const show = html => { APP.innerHTML = html; sceneN++; stopNarration(); S.whoosh(); mountLive(APP); };

/* ── shared pieces of screen furniture ─────────────────────────── */
/* the painted backdrop: title · land · sea · sky · king · captured · win */
const plate = (name, cls = '') => `<div class="plate p-${name} ${cls}"></div>`;
/* the bar across the top of a list screen */
const topbar = (title, extra = '') => `<header class="topbar">
    <button class="btn-link back" id="back" aria-label="Back"></button>
    <h1 class="topbar-t">${title}</h1>${extra}</header>`;
const starRow = n => `<span class="stars s${n}">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span>`;
const flames = n => `<span class="flames" aria-label="Difficulty ${n} of 5">${ic('fire').repeat(n)}${ic('fire', 'off').repeat(5 - n)}</span>`;
const MODE_NAME = { story: 'Story', normal: 'Normal', hard: 'Hard' };
const MODE_ICON = { story: 'feather', normal: 'swords', hard: 'fire' };
const modeTag = m => `${ic(MODE_ICON[m] || 'swords')}<span>${MODE_NAME[m] || 'Normal'}</span>`;

/* A line spoken after a beat — but only if we're still on the screen that asked
   for it, so tapping straight through doesn't start a voice on the next one. */
const narrateSoon = (id, ms) => { const n = sceneN; setTimeout(() => { if (sceneN === n) narrate(id); }, ms); };

/* ── battle music: one track per champion/henchman (id.mp3, underscores→hyphens
   to match the existing asset-naming convention) + one per region ── */
const charMusic = id => `${id.replace(/_/g, '-')}.mp3`;
const REGION_MUSIC = { land: 'region-land.mp3', sea: 'region-sea.mp3', sky: 'region-sky.mp3' };
function playBattleMusic(entry) {
  if (entry.kind === 'glob') return;                 // Glob's theme is already playing from his intro
  playMusic(charMusic(entry.id), 0.3);
}

/* the "how to earn 3 stars" line shown on every battle intro card */
const star3Line = gameId => `<div class="bi-star3"><span class="bi-s3stars">★★★</span><span>${getGame(gameId).star3 || star3Of(gameId)}</span></div>`;

/* the fight card shared by every duel: who, with what, and how to win */
const gameCard = (game, howto, proj, attack) => `
        <div class="bi-game"><span class="bi-icon">${game.icon}</span>
          <div class="bi-gtxt"><b>${game.name}</b><small>${howto}</small></div></div>
        ${attack && attack !== game.name ? `<div class="bi-attack">${proj || '⭐'}<span>${attack}</span></div>` : ''}`;
/* …and the screen it sits on */
const duelScreen = ({ scene, id, name, epithet, cls = '', style = '', over = '', taunt = '', card, buttons }) => `
    <div class="screen duel battle-intro ${cls} theme-${scene}" ${style ? `style="${style}"` : ''}>
      ${plate(scene)}
      <div class="duel-foe">${live('bi-foe', id, name, 'data-enter="arrive"')}</div>
      <div class="duel-side">
        <div class="bi-head">
          ${over ? `<div class="bi-vs">${over}</div>` : ''}
          <h2 class="bi-name">${name}</h2>
          <div class="bi-epithet">${epithet}</div>
        </div>
        <div class="bi-card panel">
          ${taunt ? `<p class="bi-taunt">“${taunt}”</p>` : ''}
          ${card}
        </div>
        <div class="bi-actions">${buttons}</div>
      </div>
    </div>`;
/* the live 3D duels fetch their models while the card is being read */
const warm = (entry, foe, heroId = state.heroId) => { const g = getGame(entry.game), hero = getPet(heroId); if (g.preload && hero) g.preload({ hero, foe }); };
/* the outcome of a duel */
const resultScreen = ({ scene, id, cls, title, enter, stars = false, line, sub = '', buttons }) => `
    <div class="screen result ${cls} theme-${scene}">
      ${plate(scene)}
      <div class="res-foe-w">${live(`res-foe ${cls.includes('lose') ? 'dim' : ''}`, id, '', `data-enter="${enter}"`)}</div>
      <div class="result-card">
        <h2 class="res-title">${title}</h2>
        ${stars ? `<div class="res-stars" id="stars">${'<span class="star-slot">☆</span>'.repeat(3)}</div>` : ''}
        <div class="res-box panel"><p class="res-line">${line}</p>${sub}</div>
        <div class="bi-actions">${buttons}</div>
      </div>
    </div>`;

boot();
async function boot() {
  installChrome();
  try {
    await loadPets();
    screenTitle();
  } catch (err) {
    // never leave the player staring at a blank screen
    show(`<div class="screen"><div class="menu-card panel">
      <h2 class="res-title" style="color:var(--bad)">Couldn't start the game</h2>
      <p class="res-line">${err && err.message ? err.message : err}</p>
      <button class="btn btn-go" onclick="location.reload()">Try again</button>
    </div></div>`);
    console.error('boot failed', err);
  }
}

/* persistent UI: mute toggle + click sounds */
function installChrome() {
  installGlyphs();
  const m = el('button', 'mute-btn', isMuted() ? '🔇' : '🔊');
  m.setAttribute('aria-label', 'Toggle sound');
  m.addEventListener('pointerdown', e => { e.preventDefault(); const muted = toggleMute(); m.textContent = muted ? '🔇' : '🔊'; if (!muted) S.toggle(); });
  document.body.appendChild(m);
  // soft click on navigation buttons — back/cancel gets its own softer tap
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('.btn, .btn-link');
    if (!b) return;
    if (b.classList.contains('btn-link')) S.uiBack();
    else if (b.classList.contains('btn-go')) S.start();   // the big forward action
    else S.ui();
  });
}

/* ════════ TITLE ════════ */
function screenTitle() {
  playMusic('title.mp3', 0.26);
  const cont = hasSave();
  const mode = getMode();
  const spins = spinsLeft();
  const cast = shuffle(allPets().map(p => p.id)).slice(0, 3);
  show(`
    <div class="screen home theme-land">
      ${plate('title')}
      <h1 class="logo"><img src="assets/art/ui/logo.webp" alt="Battle of the Realm" draggable="false"></h1>
      <div class="home-cast" id="drift">${live('cast', cast.join(','), 'Champions of Liitokala', 'data-enter="arrive"')}</div>
      <nav class="home-menu">
        ${cont ? '<button class="btn btn-go btn-xl" id="cont">Continue</button>' : ''}
        <button class="btn ${cont ? 'btn-2' : 'btn-go btn-xl'}" id="new">New Adventure</button>
        <div class="dock">
          <button class="btn dock-b" id="gauntlet">${ic('fire')}<span>Gauntlet</span></button>
          <button class="btn dock-b btn-collect" id="collect">${ic('chest')}<span>Collection</span>${spins > 0 ? `<b class="spin-pill" aria-label="${spins} spins">${spins}</b>` : ''}</button>
          <button class="btn dock-b" id="dex">${ic('book')}<span>Critterdex</span></button>
          <button class="btn dock-b" id="board">${ic('trophy')}<span>Scores</span></button>
        </div>
        <div class="mode-pick">
          <div class="seg" role="group" aria-label="Difficulty">
            ${['story', 'normal', 'hard'].map(m => `<button class="seg-btn ${mode === m ? 'on' : ''}" data-mode="${m}">${modeTag(m)}</button>`).join('')}
          </div>
          <span class="mode-hint" id="modeHint">${MODE_HINTS[mode]}</span>
        </div>
        <button class="btn-link foot-credits" id="credits">Made with love by Leila &amp; Archie</button>
      </nav>
    </div>`);
  castVoices(byId('drift'), cast);
  byId('new').onclick = () => screenIntro();
  if (cont) byId('cont').onclick = () => { if (loadSave()) routeFromSave(); };
  byId('gauntlet').onclick = () => screenGauntletSelect();
  byId('board').onclick = () => screenLeaderboard();
  byId('dex').onclick = () => screenDex();
  byId('collect').onclick = () => screenCollection();
  byId('credits').onclick = () => screenCredits();
  APP.querySelectorAll('.seg-btn').forEach(b => b.onclick = () => {
    const m = b.dataset.mode; setMode(m); S.ui();
    APP.querySelectorAll('.seg-btn').forEach(x => x.classList.toggle('on', x === b));
    byId('modeHint').textContent = MODE_HINTS[m];
  });
}
/* tap a champion in the courtyard to hear its roar (a little secret for the designers) */
function castVoices(box, ids) {
  box.addEventListener('pointerdown', e => {
    const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    const p = getPet(ids[x < .36 ? 1 : x > .64 ? 2 : 0] || ids[0]); if (!p) return;
    sfx(p.sfx, 0.7); buzz(12);
    sparkle(box, e.clientX - r.left, e.clientY - r.top, 6);
  });
}
const MODE_HINTS = {
  story: 'Gentler challenges — great for younger players. No lives: keep trying until you win.',
  normal: 'The full challenge. No lives: lose a duel and just try it again.',
  hard: 'Brutal minigames for experts. No lives — but no mercy either!'
};
function routeFromSave() {
  if (state.done) return screenEnding();
  if (state.region >= 3) return screenMap();
  screenMap();
}
function drift(box) {
  if (!box) return;
  const ps = allPets().sort(() => Math.random() - 0.5).slice(0, 6);
  box.innerHTML = ps.map((p, i) => {
    const left = 2 + i * 15 + Math.random() * 8, dur = 13 + Math.random() * 7, del = -Math.random() * 14, size = 76 + Math.random() * 48;
    return `<img src="${token(p.sprite)}" data-id="${p.id}" class="drifter" alt="" style="left:${left}%;width:${size}px;animation-duration:${dur}s;animation-delay:${del}s">`;
  }).join('');
  // tap a passing creature to hear its roar (a little secret for the designer)
  box.querySelectorAll('.drifter').forEach(img => img.addEventListener('pointerdown', e => {
    const p = getPet(img.dataset.id); if (!p) return;
    sfx(p.sfx, 0.7); buzz(12);
    img.classList.add('boing'); setTimeout(() => img.classList.remove('boing'), 420);
    const rect = box.getBoundingClientRect();
    sparkle(box, e.clientX - rect.left, e.clientY - rect.top, 6);
  }));
}

/* ════════ INTRO STORY ════════ */
function screenIntro() {
  playMusic('captured.mp3', 0.26);   // the adventure — and its music — begin here
  // the captured-realm splash appears once Glob throws his net (beats 3+)
  dialogue({ scene: 'title', scene2: 'captured', from: 2, name: 'The Tale of Liitokala', lines: INTRO, cls: 'intro', voice: 'intro', onDone: screenSelect });
}

/* ════════ CREDITS ════════ */
function screenCredits() {
  show(`
    <div class="screen credits theme-sky">
      ${plate('sky')}
      <div class="bg-drift" id="cdrift"></div>
      <div class="menu-card credits-card panel">
        <h1 class="title small">The Makers of the Realm</h1>
        <img class="cr-photo" src="assets/img/Extra_Images/Makers.png" alt="The family dreaming up the champions in Bali">
        <p class="cr-role">creature designers</p>
        <h2 class="cr-names">Leila &amp; Archie</h2>
        <p class="cr-role">with trusty sidekick</p>
        <h3 class="cr-uncle">Uncle Matty</h3>
        <p class="cr-story">All 24 champions of Liitokala were dreamed up together on a
          family adventure in <b>Bali</b>, mid 2025.</p>
        <p class="cr-hint">Psst: tap the creatures floating by.</p>
      </div>
      <div class="bi-actions"><button class="btn btn-go" id="back">Back</button></div>
    </div>`);
  drift(byId('cdrift'));
  confetti(document.querySelector('.screen'), 24);
  byId('back').onclick = () => screenTitle();
}

/* ════════ HERO SELECT ════════ */
/* the roster, and the champion you are looking at — shared by the adventure
   and the Gauntlet. `onPick(id)` fires on every tap. */
const rosterGrid = () => `<div class="sel-grid" id="grid">
        ${allPets().map(p => `
          <button class="sel-cell h-${p.habitat}" data-id="${p.id}" aria-label="${p.name}">
            <img src="${token(p.sprite)}" alt="" draggable="false">
            <span class="sel-name">${p.name}</span>
          </button>`).join('')}
      </div>`;
function wireRoster(onPick) {
  const grid = byId('grid'), info = byId('info'), begin = byId('begin'), stage = byId('selanim');
  const scr = APP.querySelector('.screen'), bg = scr.querySelector('.plate');
  grid.querySelectorAll('.sel-cell').forEach(c => {
    c.onclick = () => {
      S.select();
      grid.querySelectorAll('.sel-cell').forEach(x => x.classList.remove('on'));
      c.classList.add('on');
      const p = getPet(c.dataset.id); onPick(p.id);
      scr.className = scr.className.replace(/theme-\w+/, 'theme-' + p.habitat);
      bg.className = `plate p-${p.habitat}`;
      stage.innerHTML = live('sel-live', p.id, p.name, 'data-enter="arrive"');
      info.innerHTML = `<h2 class="sel-h">${p.name}</h2><div class="sel-e">${flavor(p.id).epithet}</div><p class="sel-p">${p.power}</p>`;
      begin.disabled = false;
      sfx(p.sfx, 0.6); mountLive(stage);
    };
  });
}
let chosen = null;
function screenSelect() {
  chosen = null;
  const cast = shuffle(allPets().map(p => p.id)).slice(0, 3);
  show(`
    <div class="screen select theme-land">
      ${plate('title')}
      <header class="topbar"><button class="btn-link back" id="selback" aria-label="Title"></button><h1 class="topbar-t">Choose your Hero</h1></header>
      <div class="sel-stage" id="selanim">${live('sel-live', cast.join(','), '')}</div>
      <div class="sel-side">
        <div class="sel-info" id="info"><p class="sel-p">Tap a creature to meet them.</p></div>
        ${rosterGrid()}
        <div class="bi-actions" id="bar"><button class="btn btn-go" id="begin" disabled>Begin Adventure</button></div>
      </div>
    </div>`);
  byId('selback').onclick = () => screenTitle();
  wireRoster(id => { chosen = id; });
  byId('begin').onclick = () => {
    if (!chosen) return;
    startAdventure(chosen);
    screenRegionIntro(0);
  };
}

/* ════════ REGION INTRO ════════ */
function screenRegionIntro(ri) {
  const r = REGIONS[ri];
  playMusic(REGION_MUSIC[r.theme], 0.24);
  narrateSoon(`region_${r.key}`, 500);
  show(`
    <div class="screen region-intro theme-${r.theme}">
      ${plate(r.theme, 'drift-in')}
      <div class="ri-card">
        <div class="ri-num">Region ${ri + 1} of 3</div>
        <h1 class="ri-name">${r.name}</h1>
        <p class="ri-blurb">${r.blurb}</p>
        <button class="btn btn-go" id="go">Enter</button>
      </div>
    </div>`);
  byId('go').onclick = () => screenMap();
}

/* ── display helpers for any foe entry (champion / henchman / Glob) ── */
function entryName(e) {
  if (!e) return '';
  if (e.kind === 'glob') return GLOB.name;
  if (e.kind === 'boss') return getBoss(e.id).name;
  return getPet(e.id).name;
}


/* ════════ MAP ════════ */
/* viewRi: pass a CLEARED region index to revisit it for friendly rematches;
   the journey strip is the navigation. Default = the live quest. */
function screenMap(viewRi = null) {
  const hero = getPet(state.heroId);
  const glob = isGlobNext();
  const canView = i => i < Math.min(state.region, 3);
  const viewing = viewRi != null && canView(viewRi);
  const r = viewing ? state.adventure.regions[viewRi] : (glob ? null : currentRegion());
  playMusic(glob && !viewing ? 'glob.mp3' : REGION_MUSIC[r.theme], 0.24);
  const bossNext = !viewing && !glob && isBossNext();

  const J = [['tree', 'Land'], ['wave', 'Sea'], ['mountain', 'Sky'], ['crown', 'Glob']];
  const journey = J.map((j, i) => {
    const st = i < state.region ? 'done' : i === state.region ? 'cur' : 'todo';
    const link = canView(i) || i === state.region;
    const here = viewing ? viewRi === i : i === state.region;
    return `<button class="jstep ${st} ${link ? 'link' : ''} ${here ? 'view' : ''}" data-ri="${i}" aria-label="${j[1]}">
      <span class="jicon">${ic(j[0])}</span><span class="jlbl">${j[1]}</span>${st === 'done' ? `<span class="jtick">${ic('check')}</span>` : ''}</button>`;
  }).join('<span class="jline"></span>');

  let nodes = '';
  if (r) {
    // the board has eight podiums, then the henchman's gate. The hero's own
    // region has only seven foes, so the hero takes the first podium there.
    const spots = MAP_SPOTS[r.theme], skip = Math.max(0, 8 - r.foes.length);
    const at = i => { const p = spots.p[i], l = spots.l[i];
      return `--px:${p.x}%;--py:${p.y}%;--pr:${p.r}%;--lx:${l.x}%;--ly:${l.y}%;--lr:${l.r}%;z-index:${Math.round(p.y)}`; };
    if (skip) nodes += `<div class="node home" style="${at(0)}"><img src="${token(hero.sprite)}" alt="${hero.name}"></div>`;
    nodes += r.foes.map((f, i) => {
      const done = viewing || i < state.idx, cur = !viewing && i === state.idx;
      const st = state.stars[f.id] || 0;
      return `<button class="node ${done ? 'done link' : cur ? 'cur link' : 'todo'}" data-i="${i}" style="${at(i + skip)}" ${done || cur ? `aria-label="${getPet(f.id).name}"` : 'disabled aria-label="Not reached yet"'}>
        <img src="${token(getPet(f.id).sprite)}" alt="" draggable="false">
        <span class="node-stars">${done ? starRow(st) : cur ? '<b>Next</b>' : ''}</span>
      </button>`;
    }).join('');
    // the henchman who guards this region (a boss gate at the end of the path)
    const bm = getBoss(r.boss.id);
    const bdone = viewing;               // once cleared you've beaten the henchman
    const bcur = bossNext;
    nodes += `<button class="node node-boss ${bdone ? 'done' : bcur ? 'cur boss-cur' : 'todo'}" data-boss="1" style="${at(8)}" aria-label="${bm.name}">
      <img src="${token(bm.id || r.boss.id)}" alt="" draggable="false">
      <span class="node-stars">${bdone ? ic('check') : bcur ? '<b>Boss</b>' : ic('lock')}</span></button>`;
  }

  const boss = r && getBoss(r.boss.id);
  const blurb = viewing
    ? 'Tap a freed champion for a friendly rematch and a better star rating.'
    : glob
      ? 'Every champion is awake and Glob’s henchmen are beaten. Only the King remains.'
      : bossNext
        ? `Every champion here is free! ${boss.name} ${boss.epithet} blocks the way.`
        : `${state.idx > 0 || state.region > 0 ? 'Tap a freed champion to rematch.' : 'Free every champion to reach the gate.'}`;

  show(`
    <div class="screen map ${glob && !viewing ? 'throne' : ''} theme-${glob && !viewing ? 'king' : r.theme}">
      ${glob && !viewing ? plate('king') : `<div class="board b-${r.theme}">${nodes}</div>`}
      <header class="map-top">
        <div class="hero-chip"><span class="token"><img src="${token(hero.sprite)}" alt=""></span>
          <span class="hc-txt"><b>${hero.name}</b><small class="mode-badge">${modeTag(state.mode)}</small></span></div>
        <div class="tally"><span>${ic('star')}<b>${totalStars()}</b><i>/${maxStars()}</i></span><span>${ic('heart')}<b>${clearedCount()}</b><i>/${championCount()}</i></span></div>
      </header>
      <div class="journey">${journey}</div>
      ${glob && !viewing ? live('king-throne', 'glob', GLOB.name) : ''}
      <footer class="map-foot">
        <h2 class="region-name">${glob && !viewing ? 'Glob’s Throne' : r.name}</h2>
        <p class="map-blurb">${blurb}</p>
        ${viewing
          ? `<button class="btn btn-2" id="ret">Back to the quest</button>`
          : glob
            ? `<button class="btn btn-king" id="fight">Challenge Glob</button>`
            : bossNext
              ? `<button class="btn btn-king" id="fight">Face ${boss.name}</button>`
              : `<button class="btn btn-go" id="fight">Battle ${entryName(currentFoe())}</button>`}
        <button class="btn-link" id="quit">Quit to title</button>
      </footer>
    </div>`);
  if (viewing) byId('ret').onclick = () => screenMap();
  else byId('fight').onclick = () => glob ? screenGlobIntro() : bossNext ? screenBossIntro() : screenBattleIntro();
  byId('quit').onclick = () => screenTitle();
  // journey strip = region navigation (revisit cleared regions to rematch)
  APP.querySelectorAll('.jstep.link').forEach(s => s.onclick = () => {
    const i = +s.dataset.ri; S.ui();
    canView(i) ? screenMap(i) : screenMap();
  });
  // boss gate node → start the henchman fight when it's current
  const bnode = APP.querySelector('.node-boss.cur');
  if (bnode) bnode.onclick = () => screenBossIntro();
  // champion nodes: NEXT starts the battle; freed champions offer a friendly rematch
  APP.querySelectorAll('.node.link').forEach(n => n.onclick = () => {
    const i = +n.dataset.i;
    if (!viewing && i === state.idx) return screenBattleIntro();
    screenRematchIntro(r.foes[i], viewing ? viewRi : state.region);
  });
}

/* the function that restarts the current live battle after a loss (no lives) */
let replay = null;

/* ════════ BATTLE INTRO ════════ */
function screenBattleIntro() {
  replay = screenBattleIntro;
  const entry = currentFoe();
  const foe = getPet(entry.id);
  const fl = flavor(foe.id);
  const game = getGame(entry.game);
  show(duelScreen({
    scene: foe.habitat, id: foe.id, name: foe.name, epithet: fl.epithet, taunt: fl.taunt,
    over: `Spellbound champion of ${currentRegion().name}`,
    card: `${gameCard(game, (entry.theme && entry.theme.howto) || game.howto, entry.theme && entry.theme.proj, entry.theme && entry.theme.act)}
        ${star3Line(entry.game)}
        <div class="bi-diff"><span>Difficulty</span>${flames(Math.min(5, Math.ceil(entry.difficulty / 2)))}</div>`,
    buttons: `<button class="btn btn-go" id="begin">Begin Battle</button>
        <button class="btn-link" id="back">Back to map</button>`
  }));
  warm(entry, foe);
  byId('begin').onclick = () => runBattle(entry, foe);
  byId('back').onclick = () => screenMap();
}

/* ════════ FRIENDLY REMATCH (improve your stars, zero risk) ════════ */
function screenRematchIntro(entry, ri) {
  const foe = getPet(entry.id);
  const fl = flavor(foe.id);
  const game = getGame(entry.game);
  const backRi = ri < Math.min(state.region, 3) ? ri : null;
  const best = state.stars[entry.id] | 0;
  show(duelScreen({
    scene: foe.habitat, id: foe.id, name: foe.name, epithet: fl.epithet, cls: 'rematch',
    over: 'Friendly rematch', taunt: 'Again, friend? With joy — show me what you’ve learned!',
    card: `${gameCard(game, (entry.theme && entry.theme.howto) || game.howto, entry.theme && entry.theme.proj, entry.theme && entry.theme.act)}
        ${star3Line(entry.game)}
        <div class="bi-best"><span>Your best</span>${starRow(best)}</div>`,
    buttons: `<button class="btn btn-go" id="begin">Rematch</button>
        <button class="btn-link" id="back">Back to map</button>`
  }));
  warm(entry, foe);
  byId('begin').onclick = () => runRematch(entry, backRi);
  byId('back').onclick = () => screenMap(backRi);
}

function runRematch(entry, backRi) {
  const foe = getPet(entry.id);
  const prev = state.stars[entry.id] | 0;
  runBattle(entry, foe, { onResult: res => {
    if (res.win) {
      const stars = res.stars || 1;
      recordRematch(entry.id, stars);
      recordBestStars(entry.id, stars);
      if (stars >= 3) award('flawless');
      buzz(40);
      show(resultScreen({
        scene: foe.habitat, id: foe.id, cls: 'win', title: 'Rematch Won!', enter: 'cheer', stars: true,
        line: stars > prev
          ? `New best! <b>${foe.name}</b>’s star rating goes up.`
          : 'A glorious duel! Your best record still stands.',
        buttons: '<button class="btn btn-go" id="next">Back to Map</button>'
      }));
      setTimeout(() => sfx(foe.sfx, 0.6), 50);
      S.win();
      confetti(document.querySelector('.screen'), 26);
      revealStars(stars);
    } else {
      buzz(30); S.bad();
      show(resultScreen({
        scene: foe.habitat, id: foe.id, cls: 'win', title: 'Good Duel!', enter: 'cheer',
        line: `<b>${foe.name}</b> takes this one, but friendly duels never cost hearts. Come back any time!`,
        buttons: '<button class="btn btn-go" id="next">Back to Map</button>'
      }));
    }
    byId('next').onclick = () => screenMap(backRi);
  }});
}

/* ════════ RUN A BATTLE (minigame) ════════ */
async function runBattle(entry, foeDisp, opts = {}) {
  const hero = getPet(opts.heroId || state.heroId);
  // battles take place IN their region — theme the backdrop to match the foe
  const scene = entry.kind === 'glob' ? 'king' : (foeDisp.habitat || foeDisp.region || '');
  show(`<div class="screen battle g-${entry.game}${scene ? ' theme-' + scene : ''}"><div class="arena" id="arena"></div></div>`);
  const arena = byId('arena');
  playBattleMusic(entry);
  sfx(foeDisp.sfx, 0.7);
  const game = getGame(entry.game);
  // practice picks an exact level, so it skips the story-mode scaling
  const difficulty = opts.rawDiff ? entry.difficulty : effDiff(entry.difficulty);
  const ctx = { difficulty, hero, foe: foeDisp, theme: entry.theme || {}, aspect: opts.aspect };
  if (game.prepare) await game.prepare(arena, ctx);      // the live duels build their arena first
  await countdown(arena, opts.goWord || 'FIGHT!');
  let res;
  try {
    res = await game.play(arena, ctx);
  } catch (e) {
    console.error('minigame error', e);
    res = { win: false, stars: 1 };
  }
  if (opts.onResult) return opts.onResult(res);   // rematch & gauntlet route themselves
  if (res.win) onBattleWon(entry, res, foeDisp, opts);
  else onBattleLost(entry, foeDisp, opts);
}

/* reveal earned stars one at a time, each with a little ding */
function revealStars(stars) {
  const slots = [...document.querySelectorAll('.star-slot')];
  slots.forEach((s, i) => {
    if (i < stars) setTimeout(() => { s.textContent = '★'; s.classList.add('lit'); S.starPop(); buzz(15); }, 350 + i * 320);
  });
}

/* ════════ WIN / LOSE ════════ */
function onBattleWon(entry, res, foeDisp, opts = {}) {
  buzz(40);
  if (entry.kind === 'glob') {       // the final victory
    S.win();
    playMusic('victory.mp3', 0.3);
    recordWin('glob', res.stars || 3);
    // Mystery Box spins — awarded HERE, the one unrepeatable moment of a run
    // (recordWin just set state.done, so this fight can't be re-entered; the
    // ending screen only ever *displays* the banked balance)
    spinsJustWon = SPINS_BY_MODE[state.mode] || SPINS_BY_MODE.normal;
    addSpins(spinsJustWon);
    award('crown');
    if (totalStars() >= maxStars()) award('star-master');
    if (state.continues === 0) award('unbroken');
    if (state.mode === 'hard') {
      award('hard-crown');
      if (state.continues === 0) award('hard-unbroken');
      if (totalStars() >= maxStars()) award('hard-master');
    }
    return screenGlobDefeat();
  }
  if (entry.kind === 'boss') return onBossWon(entry, res);   // a henchman falls

  // a captured champion snaps awake
  const fl = flavor(entry.id);
  const stars = res.stars || 1;
  recordBestStars(entry.id, stars);
  award('first-win');
  if (stars >= 3) { award('flawless'); if (state.mode === 'hard') award('hard-flawless'); }
  show(resultScreen({
    scene: foeDisp.habitat, id: entry.id, cls: 'win', title: 'Spell Broken!', enter: 'cheer', stars: true,
    line: `“${fl.freed}”`, buttons: '<button class="btn btn-go" id="next">Continue</button>'
  }));
  sfx('spell_break.wav', 0.8);                       // the spell shatters…
  setTimeout(() => sfx(foeDisp.sfx, 0.6), 360);      // …then the freed champion's happy roar
  S.win();
  confetti(document.querySelector('.screen'), 36);
  revealStars(stars);
  byId('next').onclick = () => {
    const route = recordWin(entry.id, stars);
    if (route === 'region-boss') award(currentRegion().key + '-free');  // all champions freed
    screenMap();
  };
}

/* a henchman is defeated → they grumble off, then the region is liberated */
function onBossWon(entry, res) {
  const bm = getBoss(entry.id);
  const stars = res.stars || 2;
  recordBestStars(entry.id, stars);
  if (stars >= 3) { award('flawless'); if (state.mode === 'hard') award('hard-flawless'); }
  S.win(); buzz(50);
  setTimeout(() => sfx(`${entry.id}_defeat.wav`, 0.85), 220);   // the henchman's beaten grumble
  dialogue({
    who: entry.id, scene: currentRegion().theme, enter: 'slump', name: bm.name,
    lines: bossDefeatLines(entry.id), cls: 'king-dlg boss-dlg', voice: `${entry.id}_defeat`,
    onDone: () => {
      const route = recordWin(entry.id, stars);
      screenRegionClear(route === 'glob');
    }
  });
}

/* no lives any more: a loss just lets you try the very same battle again */
function onBattleLost(entry, foeDisp, opts = {}) {
  buzz(70); S.lose();
  recordLoss();
  const boss = entry.kind === 'boss' || entry.kind === 'glob';
  show(resultScreen({
    scene: entry.kind === 'glob' ? 'king' : foeDisp.habitat || foeDisp.region || currentRegion().theme, id: entry.id, cls: 'lose',
    title: boss ? 'Knocked Down!' : 'So close!', enter: 'hop',
    line: `No lives to lose. Dust yourself off and try ${entryName(entry)} again. You stay right here.`,
    buttons: `<button class="btn btn-go" id="retry">Try Again</button>
        <button class="btn-link" id="map">Back to map</button>`
  }));
  byId('retry').onclick = () => (replay || screenMap)();
  byId('map').onclick = () => screenMap();
}

/* ════════ REGION CLEAR ════════ */
function screenRegionClear(toKing = false) {
  const ri = state.region - 1;
  const cleared = REGIONS[ri] || REGIONS[REGIONS.length - 1];
  const nextTxt = toKing ? 'The path to Glob’s Throne lies open.' : `Next: <b>${REGIONS[state.region].name}</b>`;
  const foes = (state.adventure.regions[ri] || { foes: [] }).foes;
  const roster = foes.slice(0, innerHeight > innerWidth ? 3 : 5).map(f => f.id).join(',');
  const cheerer = foes.length ? getPet(foes[foes.length - 1].id) : null;
  const cheer = cheerer ? `“We stand with you, friend.” — <b>${cheerer.name}</b>` : '';
  show(`
    <div class="screen region-clear theme-${cleared.theme}">
      ${plate(cleared.theme)}
      ${live('rc-roster', roster, 'The freed champions', 'data-enter="cheer"')}
      <div class="ri-card">
        <h1 class="ri-name">${cleared.name} is Free!</h1>
        <p class="rc-cheer">${cheer}</p>
        <p class="ri-blurb">Every champion here stands with you now. ${nextTxt}</p>
        <button class="btn btn-go" id="go">${toKing ? 'To the Throne' : 'Onward'}</button>
      </div>
    </div>`);
  S.regionClear();
  confetti(document.querySelector('.screen'), 50);
  byId('go').onclick = () => toKing ? screenMap() : screenRegionIntro(state.region);
}

/* ════════ HENCHMAN BOSS ════════ */
function screenBossIntro() {
  replay = screenBossIntro;
  const entry = currentFoe();        // the region's henchman
  const bm = getBoss(entry.id);
  const game = getGame(entry.game);
  show(duelScreen({
    scene: currentRegion().theme, id: entry.id, name: bm.name, epithet: bm.epithet, taunt: bm.taunt,
    cls: 'boss-intro', style: `--accent:${bm.color}`, over: 'Glob’s henchman',
    card: `${gameCard(game, game.howto)}
        ${star3Line(entry.game)}
        <div class="bi-diff"><span>Difficulty</span>${flames(entry.difficulty >= 8 ? 5 : 4)}</div>`,
    buttons: `<button class="btn btn-king" id="begin">Face ${bm.name}</button>
        <button class="btn-link" id="back">Back to map</button>`
  }));
  setTimeout(() => sfx(bm.sfx, 0.75), 60);   // the henchman's roar (like the champions)
  narrateSoon(`${entry.id}_taunt_0`, 1400);   // …then the taunt on the card
  byId('begin').onclick = () => startBossFight(entry, bm);
  byId('back').onclick = () => screenMap();
}
function startBossFight(entry, bm) {
  replay = () => startBossFight(entry, bm);
  runBattle(entry, bm, { goWord: bm.name.toUpperCase() + '!' });
}

/* ════════ EVIL KING GLOB (final) ════════ */
function screenGlobIntro() {
  warm(currentFoe(), GLOB);
  S.fanfare();                        // a regal sting announces the King
  setTimeout(() => playMusic('glob.mp3', 0.3), 200);
  setTimeout(() => sfx(GLOB.sfx, 0.8), 120);          // Glob's voice
  setTimeout(() => sfx('glob_laugh.wav', 0.85), 900); // …then his spoiled cackle
  dialogue({
    who: 'glob', scene: 'king', name: GLOB.name,
    lines: GLOB_INTRO, cls: 'king-dlg glob-dlg', voice: 'glob_intro', onDone: startGlobFight
  });
}
function startGlobFight() {
  replay = startGlobFight;
  const entry = currentFoe();        // glob entry
  runBattle(entry, GLOB, { goWord: 'FINAL BATTLE!' });
}
function screenGlobDefeat() {
  setTimeout(() => sfx('glob_defeat.wav', 0.85), 200);   // his whiny "NO FAIR!" wail
  dialogue({
    who: 'glob', scene: 'king', enter: 'slump', name: GLOB.name,
    lines: GLOB_DEFEAT, cls: 'king-dlg glob-dlg', voice: 'glob_defeat', onDone: screenEnding
  });
}

/* ════════ ENDING ════════ */
/* spins earned by the Glob win THIS session — display only (re-opening a
   finished save shows the banked balance instead, and never re-awards) */
let spinsJustWon = 0;

function screenEnding() {
  playMusic('ending.mp3', 0.38, 'victory.mp3');   // the long finale theme, or the short cue
  const hero = getPet(state.heroId);
  const score = finalScore(), max = maxStars();
  const clean = state.continues === 0;
  show(`
    <div class="screen ending theme-land">
      ${plate('win')}
      <div class="end-card">
        <h1 class="title">The Realm is Free!</h1>
        <div class="end-body panel">
          <p class="end-text">
            Glob’s crown goes dark, his spell shatters, and every creature wakes at once.
            Color and song flood back into Liitokala, and the freed champions raise
            <b>${hero.name}</b> high as the realm’s new guardian, the one heart that never knelt.
          </p>
          <div class="end-stars">${ic('star')}<b>${score}</b><i>/ ${max + 6}</i></div>
          <div class="end-sub">${MODE_NAME[state.mode] || 'Normal'} mode${clean ? ' · clean run bonus +6' : ` · ${state.continues} retr${state.continues > 1 ? 'ies' : 'y'}`}</div>
          <div class="end-credit">Creatures by <b>Leila &amp; Archie</b></div>
          <input class="name-input" id="name" maxlength="14" placeholder="Your name" value="${escapeHtml(getName())}">
        </div>
        <div class="bi-actions">
          ${spinsLeft() > 0 ? `<button class="btn btn-box" id="mbox">${ic('chest')} Mystery Box <span class="btn-n">${spinsJustWon > 0 ? '+' + spinsJustWon : spinsLeft()}</span></button>` : ''}
          <button class="btn btn-go" id="submit">Submit to Leaderboard</button>
          <div class="btn-row">
            <button class="btn btn-2" id="share">Share</button>
            <button class="btn btn-2" id="again">Play Again</button>
          </div>
        </div>
      </div>
    </div>`);
  const mb = byId('mbox'); if (mb) mb.onclick = () => { spinsJustWon = 0; screenMysteryBox(); };
  S.win();
  const scr = document.querySelector('.screen');
  confetti(scr, 70);
  setTimeout(() => confetti(scr, 50), 900);
  setTimeout(() => { S.win(); confetti(scr, 50); }, 1800);
  byId('submit').onclick = async () => {
    const name = (byId('name').value || 'Hero').trim() || 'Hero';
    setName(name);
    const btn = byId('submit'); btn.disabled = true; btn.textContent = 'Submitting…';
    const entry = { name, score, mode: state.mode, ms: Date.now() };
    await submitScore(entry);
    screenLeaderboard(entry);
  };
  byId('share').onclick = e => shareOrCopy(e.currentTarget,
    `⚔️ Battle of the Realm — ${hero.name} freed Liitokala! Final score ★ ${score} / ${max + 6}${clean ? ' (clean run!)' : ''}. Can you beat it?`);
  byId('again').onclick = () => screenTitle();
}

/* share via the native sheet when available, else copy to clipboard */
async function shareOrCopy(btn, text) {
  if (navigator.share) {
    try { await navigator.share({ text, url: location.href }); return; } catch {}
  }
  try {
    await navigator.clipboard.writeText(`${text} ${location.href}`);
    const old = btn.textContent; btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = old; }, 1400);
  } catch {}
}

/* ════════ LEADERBOARD ════════ */
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

async function renderBoard(listEl, highlight, board = 'adventure') {
  listEl.innerHTML = '<div class="lb-empty">Loading…</div>';
  let res; try { res = await topScores(12, board); } catch { res = { rows: [], source: 'local' }; }
  const rows = res.rows || [];
  if (!rows.length) {
    listEl.innerHTML = `<div class="lb-empty">${board === 'gauntlet'
      ? 'No gauntlet runs yet — be the first to brave it!'
      : 'No scores yet — be the first to free the realm!'}</div>`;
    return;
  }
  listEl.innerHTML = rows.map((r, i) => {
    const hot = highlight && r.name === highlight.name && r.score === highlight.score && Math.abs((r.ms || 0) - (highlight.ms || 0)) < 8000;
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`;
    const icon = ic(r.mode === 'gauntlet' ? 'fire' : MODE_ICON[r.mode] || 'swords');
    return `<div class="lb-row ${hot ? 'me' : ''}">
      <span class="lb-rank">${medal}</span>
      <span class="lb-name">${escapeHtml(r.name)}</span>
      <span class="lb-mode">${icon}</span>
      <span class="lb-score">★ ${r.score}</span></div>`;
  }).join('') + (res.source === 'local' ? '<div class="lb-note">Offline — showing scores saved on this device.</div>' : '');
}

function screenLeaderboard(highlight, tab) {
  tab = tab || (highlight && highlight.mode === 'gauntlet' ? 'gauntlet' : 'adventure');
  const sub = tab === 'gauntlet'
    ? 'Endless duels. Most stars before you fall wins.'
    : `Most stars wins. ${maxStars() + 6} is a perfect, clean run.`;
  show(`
    <div class="screen leaderboard list-screen theme-land">
      ${plate('title', 'soft')}
      ${topbar('Leaderboard')}
      <div class="seg lb-tabs">
        <button class="seg-btn ${tab === 'adventure' ? 'on' : ''}" data-t="adventure">${ic('map')}<span>Adventure</span></button>
        <button class="seg-btn ${tab === 'gauntlet' ? 'on' : ''}" data-t="gauntlet">${ic('fire')}<span>Gauntlet</span></button>
      </div>
      <p class="subtitle">${sub}</p>
      <div class="lb-card panel"><div class="lb-list" id="list"></div></div>
    </div>`);
  APP.querySelectorAll('.lb-tabs .seg-btn').forEach(b => b.onclick = () => {
    if (b.dataset.t !== tab) { S.ui(); screenLeaderboard(highlight, b.dataset.t); }
  });
  renderBoard(byId('list'), highlight, tab);
  byId('back').onclick = () => screenTitle();
}

/* (No more Game Over — the adventure has no lives. A lost battle simply
   lets you try that same battle again, so you never lose your progress.) */

/* ════════ GAUNTLET (endless survival) ════════
   Random champions in shuffled order, difficulty climbing every round.
   Score = total ★ earned. Lives follow the chosen difficulty mode.
   Friendly arcade rules: a fallen foe rejoins the queue, the run ends
   when hearts run out (or you retire and bank your score). */
let G = null;

function screenGauntletSelect() {
  playMusic('gauntlet.mp3', 0.26, 'title.mp3');
  const lives = livesFor(getMode());
  const best = gauntletBest();
  let pick = null;
  const cast = shuffle(allPets().map(p => p.id)).slice(0, 3);
  show(`
    <div class="screen select gauntlet theme-king">
      ${plate('king')}
      ${topbar('The Gauntlet')}
      <div class="sel-stage" id="selanim">${live('sel-live', cast.join(','), '')}</div>
      <div class="sel-side">
        <div class="sel-info" id="info"><p class="sel-p">Endless duels that grow ever stronger. You have ${lives} ❤. Earn ★ every round before you fall.${best ? ` Your best: <b>★ ${best}</b>` : ''}</p></div>
        ${rosterGrid()}
        <div class="bi-actions" id="bar"><button class="btn btn-go" id="begin" disabled>Enter the Gauntlet</button></div>
      </div>
    </div>`);
  wireRoster(id => { pick = id; });
  byId('begin').onclick = () => { if (pick) startGauntlet(pick); };
  byId('back').onclick = () => screenTitle();
}

function startGauntlet(heroId) {
  state.mode = getMode();                    // effDiff scales by mode (story = gentler)
  const lives = livesFor(state.mode);
  G = { heroId, lives, maxLives: lives, round: 0, score: 0, queue: [] };
  screenGauntletRound();
}

function nextGauntletFoe() {
  if (!G.queue.length) G.queue = shuffle(allPets().filter(p => p.id !== G.heroId).map(p => p.id));
  const id = G.queue.shift();
  const b = BATTLES[id] || {};
  return {
    id,
    difficulty: Math.min(10, 2 + Math.floor(G.round * 0.7)),
    game: b.game || 'quickdraw',
    theme: { proj: b.proj || '⭐', color: b.color || '#ffd23f', act: b.act || 'Champion’s Trial', howto: b.howto || null }
  };
}

function gauntletHud() {
  const hearts = '❤'.repeat(G.lives) + '🖤'.repeat(Math.max(0, G.maxLives - G.lives));
  return `<div class="ga-hud"><span>Round <b>${G.round + 1}</b></span><span>${hearts}</span><span>★ <b>${G.score}</b></span></div>`;
}

function screenGauntletRound() {
  G.cur = nextGauntletFoe();
  const foe = getPet(G.cur.id), fl = flavor(foe.id), game = getGame(G.cur.game);
  show(duelScreen({
    scene: foe.habitat, id: foe.id, name: foe.name, epithet: fl.epithet, cls: 'gauntlet', over: gauntletHud(),
    card: `${gameCard(game, G.cur.theme.howto || game.howto, G.cur.theme.proj, G.cur.theme.act)}
        ${star3Line(G.cur.game)}
        <div class="bi-diff"><span>Difficulty</span>${flames(Math.min(5, Math.ceil(G.cur.difficulty / 2)))}</div>`,
    buttons: `<button class="btn btn-go" id="begin">Fight</button>
        <button class="btn-link" id="bail">Retire and bank your score</button>`
  }));
  warm(G.cur, foe, G.heroId);
  byId('begin').onclick = () => runGauntletBattle();
  byId('bail').onclick = () => screenGauntletOver();
}

function runGauntletBattle() {
  const foe = getPet(G.cur.id);
  runBattle(G.cur, foe, { heroId: G.heroId, onResult: res => {
    if (res.win) {
      const stars = res.stars || 1;
      G.round++; G.score += stars;
      recordBestStars(G.cur.id, stars);
      award('first-win');
      if (stars >= 3) { award('flawless'); if (state.mode === 'hard') award('hard-flawless'); }
      if (G.round >= 5) award('gauntlet-5');
      if (G.round >= 12) award('gauntlet-12');
      screenGauntletWin(foe, stars);
    } else {
      G.lives--;
      buzz(70); S.lose();
      if (G.lives <= 0) return screenGauntletOver();
      G.queue.push(G.cur.id);          // they'll be waiting for you later…
      screenGauntletLose(foe);
    }
  }});
}

function screenGauntletWin(foe, stars) {
  buzz(40);
  show(resultScreen({
    scene: foe.habitat, id: foe.id, cls: 'win', title: `Round ${G.round} Cleared!`, enter: 'cheer', stars: true,
    line: `Score <b>★ ${G.score}</b> &nbsp; ${'❤'.repeat(G.lives)}`,
    buttons: `<button class="btn btn-go" id="next">Next Duel</button>
        <button class="btn-link" id="bail">Retire and bank your score</button>`
  }));
  setTimeout(() => sfx(foe.sfx, 0.6), 50);
  S.win();
  confetti(document.querySelector('.screen'), 26);
  revealStars(stars);
  byId('next').onclick = () => screenGauntletRound();
  byId('bail').onclick = () => screenGauntletOver();
}

function screenGauntletLose(foe) {
  const hearts = '❤'.repeat(G.lives) + '🖤'.repeat(Math.max(0, G.maxLives - G.lives));
  show(resultScreen({
    scene: foe.habitat, id: foe.id, cls: 'lose', title: 'Knocked Down', enter: 'hop',
    line: `<b>${foe.name}</b> takes the round. Hearts left: <b>${hearts}</b><br>A new challenger steps up!`,
    buttons: `<button class="btn btn-go" id="next">Keep Fighting</button>
        <button class="btn-link" id="bail">Retire and bank your score</button>`
  }));
  byId('next').onclick = () => screenGauntletRound();
  byId('bail').onclick = () => screenGauntletOver();
}

function screenGauntletOver() {
  const prevBest = gauntletBest();
  recordGauntlet(G.score);
  const newBest = G.score > 0 && G.score > prevBest;
  const hero = getPet(G.heroId);
  show(`
    <div class="screen ending gauntlet-over theme-king">
      ${plate('king')}
      ${live('end-hero', G.heroId, hero.name, 'data-enter="cheer"')}
      <div class="end-card">
        <h1 class="title">The Gauntlet Ends</h1>
        <div class="end-body panel">
          <div class="ga-round-big">${G.round}</div>
          <p class="end-text">round${G.round === 1 ? '' : 's'} conquered with <b>${hero.name}</b></p>
          <div class="end-stars">${ic('star')}<b>${G.score}</b></div>
          ${newBest
            ? '<div class="ga-best">New personal best!</div>'
            : prevBest > 0 ? `<div class="end-sub">Personal best: ★ ${Math.max(prevBest, G.score)}</div>` : ''}
          <input class="name-input" id="name" maxlength="14" placeholder="Your name" value="${escapeHtml(getName())}">
        </div>
        <div class="bi-actions">
          <button class="btn btn-go" id="submit" ${G.score > 0 ? '' : 'disabled'}>Submit to Leaderboard</button>
          <div class="btn-row">
            <button class="btn btn-2" id="share">Share</button>
            <button class="btn btn-2" id="again">Run Again</button>
          </div>
          <button class="btn-link" id="title">Quit to title</button>
        </div>
      </div>
    </div>`);
  if (newBest) { S.win(); confetti(document.querySelector('.screen'), 50); }
  const round = G.round, score = G.score;
  byId('submit').onclick = async () => {
    const name = (byId('name').value || 'Hero').trim() || 'Hero';
    setName(name);
    const btn = byId('submit'); btn.disabled = true; btn.textContent = 'Submitting…';
    const entry = { name, score, mode: 'gauntlet', ms: Date.now() };
    await submitScore(entry);
    screenLeaderboard(entry, 'gauntlet');
  };
  byId('share').onclick = e => shareOrCopy(e.currentTarget,
    `🔥 I survived ${round} round${round === 1 ? '' : 's'} of the Gauntlet (★ ${score}) in Battle of the Realm! Can you beat my run?`);
  byId('again').onclick = () => screenGauntletSelect();
  byId('title').onclick = () => screenTitle();
}

/* ════════ 🎁 COLLECTION (Mystery Box 3D models) ════════ */
function screenCollection() {
  playMusic('mysterybox.mp3', 0.34, 'title.mp3');
  const roster = modelRoster();
  const owned = ownedModelCount();
  const spins = spinsLeft();
  show(`
    <div class="screen collect list-screen theme-king">
      ${plate('king', 'soft')}
      ${topbar('Collection', `<span class="col-progress"><b>${owned}</b>/${roster.length}</span>`)}
      <div class="scroll">
        <div class="col-top panel">
          ${ic('chest', 'big')}
          <div><h2>Mystery Box</h2>
          <p>Free the realm to earn spins: 1 on Story, 3 on Normal, 10 on Hard. Tap an unlocked figure to inspect it in 3D.</p></div>
          <button class="btn btn-box col-open" id="open" ${spins > 0 ? '' : 'disabled'}>${spins > 0 ? `Open <span class="btn-n">${spins}</span>` : 'No spins left'}</button>
        </div>
        <div class="col-grid">
          ${roster.map(id => {
            const m = modelInfo(id), n = modelCount(id);
            return n > 0
              ? `<button class="col-cell owned ${m.villain ? 'villain' : ''}" data-id="${id}">
                   <img src="${token(id)}" alt="">
                   <span class="col-name">${m.name}</span>
                   ${n > 1 ? `<span class="col-dupe">×${n}</span>` : ''}
                 </button>`
              : `<div class="col-cell locked ${m.villain ? 'villain' : ''}">
                   <img src="${token(id)}" alt="Undiscovered">
                 </div>`;
          }).join('')}
        </div>
      </div>
    </div>`);
  byId('back').onclick = () => screenTitle();
  byId('open').onclick = () => { if (spinsLeft() > 0) screenMysteryBox(); };
  APP.querySelectorAll('.col-cell.owned').forEach(c => c.onclick = () => {
    S.select();
    const m = modelInfo(c.dataset.id);
    openModelViewer(m, modelUrl(c.dataset.id));
  });
}

/* ════════ 🎁 MYSTERY BOX (spend spins, win 3D models) ════════
   A slot-reel of silhouetted champions whirs above the gift box, slows,
   lands — the box bursts and the prize card flips up. Duplicates happen;
   collecting all ${roster.length} is meant to take many adventures. */
function screenMysteryBox(backFn = screenCollection) {
  const roster = modelRoster();
  const CH = 88;                                   // reel cell height (px)
  let spinning = false;

  const render = () => show(`
    <div class="screen mbox theme-king">
      ${plate('king')}
      ${topbar('Mystery Box')}
      <div class="mb-stage" id="stage">
        <div class="mb-reelwin"><div class="mb-reel" id="reel">
          ${Array.from({ length: 3 }, () => `<div class="mb-cell">${ic('mask')}</div>`).join('')}
        </div></div>
        <div class="mb-box" id="box"><i class="mb-shut"></i><i class="mb-open"></i></div>
      </div>
      <div class="bi-actions">
        <div class="mb-count" id="count">Spins left <b>${spinsLeft()}</b></div>
        <button class="btn btn-box" id="spin" ${spinsLeft() > 0 ? '' : 'disabled'}>Open the Box</button>
      </div>
    </div>`);
  render();
  byId('back').onclick = () => backFn();
  byId('spin').onclick = () => spin();

  function spin() {
    if (spinning || !useSpin()) return;            // spends the spin up front
    spinning = true;
    const prizeId = roster[(Math.random() * roster.length) | 0];
    const isNew = grantModel(prizeId);             // banked immediately — safe even if closed mid-spin
    const prize = modelInfo(prizeId);
    byId('count').innerHTML = `Spins left <b>${spinsLeft()}</b>`;
    const spinBtn = byId('spin'); spinBtn.disabled = true;

    // build the reel: a rush of random faces, the prize as the grand finale
    const reel = byId('reel'), box = byId('box');
    const cells = 26;
    const strip = Array.from({ length: cells - 1 }, () => modelInfo(roster[(Math.random() * roster.length) | 0]));
    strip.push(prize);
    reel.innerHTML = strip.map(m => `<div class="mb-cell"><img src="${token(m.id)}" alt=""></div>`).join('');
    box.classList.remove('burst'); box.classList.add('shake');

    // ease-out scroll with a tick as each face flies past
    const dist = (cells - 1) * CH;
    const T = 2600; let t0 = 0, lastIdx = -1;
    const step = now => {
      if (!t0) t0 = now;
      const p = Math.min(1, (now - t0) / T);
      const e = 1 - Math.pow(1 - p, 3);            // easeOutCubic
      const y = e * dist;
      reel.style.transform = `translateY(${-y}px)`;
      const idx = Math.round(y / CH);
      if (idx !== lastIdx) { lastIdx = idx; S.tick(); if (navigator.vibrate && idx % 3 === 0) buzz(4); }
      if (p < 1) requestAnimationFrame(step);
      else land();
    };
    requestAnimationFrame(step);

    function land() {
      box.classList.remove('shake'); box.classList.add('burst');
      S.boxOpen(); if (isNew) S.fanfare();
      sfx(prize.sfx, 0.85); buzz(isNew ? 70 : 35);
      const scr = document.querySelector('.screen');
      confetti(scr, isNew ? 60 : 24);
      const r = box.getBoundingClientRect(), sr = scr.getBoundingClientRect();
      sparkle(scr, r.left + r.width / 2 - sr.left, r.top - sr.top, 12, ['✨', '⭐', '💫']);
      setTimeout(() => reveal(), 650);
    }

    function reveal() {
      const pop = el('div', `mb-pop ${isNew ? 'new' : 'dupe'} ${prize.villain ? 'villain' : ''}`, `
        ${live('mb-art', prizeId, prize.name, 'data-enter="arrive"')}
        <div class="mb-card">
          <div class="mb-banner">${isNew ? 'New figure!' : `Duplicate ×${modelCount(prizeId)}`}${prize.villain ? ' <span class="mb-rare">Villain</span>' : ''}</div>
          <h2 class="bi-name">${prize.name}</h2>
          <div class="bi-epithet">${prize.epithet}</div>
          <div class="bi-actions">
            <button class="btn btn-go" id="view3d">Inspect in 3D</button>
            ${spinsLeft() > 0 ? `<button class="btn btn-box" id="respin">Open Another <span class="btn-n">${spinsLeft()}</span></button>` : ''}
            <button class="btn-link" id="done">${spinsLeft() > 0 ? 'Save the rest for later' : 'To the Collection'}</button>
          </div>
        </div>`);
      document.querySelector('.screen').appendChild(pop); mountLive(pop);
      pop.querySelector('#view3d').onclick = () => openModelViewer(prize, modelUrl(prizeId));
      const rs = pop.querySelector('#respin');
      if (rs) rs.onclick = () => { S.ui(); spinning = false; render(); byId('back').onclick = () => backFn(); byId('spin').onclick = () => spin(); spin(); };
      pop.querySelector('#done').onclick = () => screenCollection();
    }
  }
}

/* ════════ CRITTERDEX (collection + badges) ════════ */
function screenDex() {
  playMusic('gallery.mp3', 0.42, 'title.mp3');
  show(`
    <div class="screen dex list-screen theme-land">
      ${plate('title', 'soft')}
      ${topbar('Critterdex')}
      <div class="scroll">
        <p class="dex-sub">All ${allPets().length} champions of Liitokala. Tap one to meet them and practice their duel.</p>
        ${[['land', 'tree', 'Land'], ['sea', 'wave', 'Sea'], ['sky', 'mountain', 'Sky']].map(([h, i, n]) => `
        <h2 class="dex-h">${ic(i)}<span>${n}</span></h2>
        <div class="dex-grid">
          ${allPets().filter(p => p.habitat === h).map(p => `<button class="dex-cell h-${h}" data-id="${p.id}">
              <img src="${token(p.sprite)}" alt="">
              <span class="dex-name">${p.name}</span>
              <span class="dex-best">${starRow(bestStarsFor(p.id))}</span>
            </button>`).join('')}
        </div>`).join('')}
        <h2 class="dex-h dex-badges-title">${ic('medal')}<span>Badges</span><small>${badgeCount()} / ${BADGES.length}</small></h2>
        <div class="badge-grid">
          ${BADGES.map(b => `
            <div class="badge-item ${hasBadge(b.id) ? 'earned' : 'locked'}">
              <span class="bi2-icon">${b.icon}</span>
              <span><span class="bi2-name">${b.name}</span><span class="bi2-desc">${b.desc}</span></span>
            </div>`).join('')}
        </div>
      </div>
    </div>`);
  byId('back').onclick = () => screenTitle();
  APP.querySelectorAll('.dex-cell').forEach(c => c.onclick = () => { S.select(); dexDetail(c.dataset.id); });
}

function dexDetail(id) {
  const p = getPet(id); if (!p) return;
  const fl = flavor(id);
  const b = BATTLES[id] || {};
  const game = getGame(b.game);
  const best = bestStarsFor(id);
  const pop = el('div', `dex-pop theme-${p.habitat}`, `
    <div class="dex-card">
      ${plate(p.habitat)}
      <button class="dex-close" aria-label="Close">✕</button>
      ${live('dex-art', id, p.name, 'data-enter="arrive"')}
      <div class="dex-body">
        <h2 class="bi-name">${p.name}</h2>
        <div class="bi-epithet">${fl.epithet}</div>
        <div class="panel">
          <p class="dex-power">${p.power}</p>
          ${gameCard(game, b.howto || game.howto, b.proj, b.act || 'Champion’s Trial')}
          <div class="dex-stars">${best ? `<span>Your best</span>${starRow(best)}` : 'Not yet bested in battle'}</div>
        </div>
        <div class="dex-prac-label">Practice</div>
        <div class="dex-prac-row">
          <button class="prac-btn" data-d="2">Easy</button>
          <button class="prac-btn" data-d="5">Medium</button>
          <button class="prac-btn" data-d="8">Hard</button>
        </div>
      </div>
    </div>`);
  document.querySelector('.screen').appendChild(pop); mountLive(pop);
  sfx(p.sfx, 0.8);
  pop.querySelectorAll('.prac-btn').forEach(b => b.onclick = () => {
    S.ui(); pop.remove(); startPractice(id, +b.dataset.d);
  });
  pop.querySelector('.dex-close').onclick = () => pop.remove();
  pop.addEventListener('pointerdown', e => {
    if (e.target === pop || e.target.closest('.dex-close')) pop.remove();
  });
}

/* ════════ PRACTICE MODE (from the Critterdex) ════════
   Friendly training against any champion at a chosen level. Nothing is
   recorded — no stars, badges or hearts — it's pure rehearsal. */
const PRAC_LABEL = { 2: 'Easy', 5: 'Medium', 8: 'Hard' };
const PRAC_NEXT = { 2: 5, 5: 8 };

function startPractice(foeId, diff) {
  const foe = getPet(foeId); if (!foe) return screenDex();
  const b = BATTLES[foeId] || {};
  const entry = {
    id: foeId, difficulty: diff, game: b.game || 'quickdraw',
    theme: { proj: b.proj || '⭐', color: b.color || '#ffd23f', act: b.act || 'Champion’s Trial' }
  };
  // spar as your adventure hero when one is saved, else a random friend steps in
  const saved = savedHeroId();
  const heroId = (saved && saved !== foeId) ? saved
    : pickOther(foeId);
  runBattle(entry, foe, {
    heroId, rawDiff: true, goWord: 'PRACTICE!',
    onResult: res => screenPracticeResult(foeId, diff, res)
  });
}
function pickOther(foeId) {
  const others = allPets().filter(p => p.id !== foeId);
  return others[(Math.random() * others.length) | 0].id;
}

function screenPracticeResult(foeId, diff, res) {
  const foe = getPet(foeId);
  const stars = res.stars || 1;
  const next = PRAC_NEXT[diff];
  const mastered = res.win && !next;
  show(resultScreen({
    scene: foe.habitat, id: foe.id, cls: res.win ? 'win' : 'lose', title: res.win ? 'Practice Cleared!' : 'Good Practice!',
    enter: res.win ? 'cheer' : 'hop', stars: res.win,
    line: `<b>${foe.name}</b>, ${PRAC_LABEL[diff] || diff}<br>
          ${mastered ? 'Mastered! Now show the realm.' : res.win ? 'Nicely done. Fancy a tougher round?' : 'No harm done, practice never counts. Try again!'}`,
    sub: '<p class="end-sub">Just practice: no stars or records changed.</p>',
    buttons: `<button class="btn btn-go" id="again">${res.win ? 'Once More' : 'Try Again'}</button>
        ${res.win && next ? `<button class="btn btn-2" id="harder">Level Up: ${PRAC_LABEL[next]}</button>` : ''}
        <button class="btn-link" id="back">Back to Critterdex</button>`
  }));
  if (res.win) { buzz(40); S.win(); confetti(document.querySelector('.screen'), 26); revealStars(stars); }
  else S.bad();
  byId('again').onclick = () => startPractice(foeId, diff);
  const h = byId('harder'); if (h) h.onclick = () => startPractice(foeId, next);
  byId('back').onclick = () => { screenDex(); dexDetail(foeId); };
}

/* ════════ shared dialogue ════════
   scene: the backdrop · scene2/from: a second backdrop that fades in at beat
   `from` · who: the creature speaking, alive on stage */
function dialogue({ who, scene, scene2, from = 0, enter = 'arrive', name, lines, cls = '', voice = null, onDone }) {
  let i = 0;
  // `voice` names the recorded block; line n is <voice>_<n>. Silent if unrecorded.
  const say = idx => { if (voice) narrate(`${voice}_${idx}`); };
  show(`
    <div class="screen story ${cls} theme-${scene === 'title' ? 'land' : scene}">
      ${plate(scene, 'drift-in')}
      ${scene2 ? `<div class="plate p-${scene2} drift-in story-scene ${from <= 0 ? '' : 'hide'}" id="sscene"></div>` : ''}
      ${who ? live('story-portrait', who, name || '', `data-enter="${enter}"`) : ''}
      <div class="story-card panel">
        ${name ? `<div class="story-name">${name}</div>` : ''}
        <p class="story-text" id="stext">${lines[0]}</p>
        <div class="story-nav">
          ${lines.length > 1 ? '<button class="btn-link" id="skip">Skip</button>' : '<span></span>'}
          <span class="story-dots">${lines.length > 1 ? lines.map((_, k) => `<i class="${k ? '' : 'on'}"></i>`).join('') : ''}</span>
          <button class="btn btn-go" id="next">${lines.length > 1 ? 'Next' : 'Continue'}</button>
        </div>
      </div>
    </div>`);
  const dots = APP.querySelectorAll('.story-dots i'), foe = APP.querySelector('.story-portrait');
  byId('next').onclick = () => {
    i++;
    if (i < lines.length) {
      say(i);
      const t = byId('stext'); t.textContent = lines[i];
      t.classList.remove('in'); void t.offsetWidth; t.classList.add('in');
      dots.forEach((d, k) => d.classList.toggle('on', k <= i));
      byId('next').textContent = i < lines.length - 1 ? 'Next' : 'Continue';
      const sc = byId('sscene'); if (sc) sc.classList.toggle('hide', i < from);
      if (foe && enter !== 'slump') act(foe, i % 2 ? 'strike' : 'hop');
      if (i === lines.length - 1) { const sk = byId('skip'); if (sk) sk.style.visibility = 'hidden'; }
    } else { stopNarration(); onDone(); }
  };
  const sk = byId('skip');
  if (sk) sk.onclick = () => { stopNarration(); onDone(); };
  say(0);
}
