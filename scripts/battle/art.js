/* art.js — where every picture in the game comes from.
   ----------------------------------------------------------------
   · CREATURES  sprite filename → rendered cut-out (640px) and token (224px)
   · GLYPHS     the emoji the game data & minigames are written with → the
                modelled icon that stands in for it
   · installGlyphs()  swaps those glyphs for art as they reach the page, so a
                minigame can still say `textContent = '❤'.repeat(n)`
   Everything here is rendered by tools/art (Blender). */

const ART = 'assets/art/';

/* ── creatures ─────────────────────────────────────────────────── */
/* art files are named after the 3D model; a few differ from the pet id */
const MODEL = {
  peeta_heater: 'peetaheater', 'char_peeta-heater.webp': 'peetaheater',
  roger_dodger: 'rodgerdodger', 'char_roger-dodger.webp': 'rodgerdodger',
  glob: 'kingglob', 'Evil King Glob.png': 'kingglob',
  'Minyar.png': 'minyar', 'Demonder.png': 'demonder', 'Clubbo.png': 'clubbo'
};
/* pet id or sprite filename → art name */
export const artName = k => MODEL[k] || String(k).replace(/^char_/, '').replace(/\.(webp|png)$/, '');
export const cutout = k => `${ART}creatures/${artName(k)}.webp`;
export const token = k => `${ART}creatures/s/${artName(k)}.webp`;
export const stageModel = k => `${ART}models/${artName(k)}.glb`;
export const icon = n => `${ART}icons/${n}.webp`;

/* a creature that comes to life: the cut-out shows at once, and stage3d.js
   swaps in the moving 3D model when it is ready (or never, without WebGL) */
export const live = (cls, id, alt = '', extra = '') =>
  `<div class="live ${cls}" data-live="${id}" ${extra}>${String(id).split(',').map((k, i) =>
    `<img src="${cutout(k)}" alt="${i ? '' : alt}" draggable="false">`).join('')}</div>`;

/* ── glyphs ────────────────────────────────────────────────────── */
const GLYPH = {
  '❤': 'heart', '💗': 'heart', '💖': 'heart', '🖤': 'heart-empty',
  '★': 'star', '⭐': 'star', '🌟': 'star', '☆': 'star-empty',
  '✨': 'sparkle', '✦': 'sparkle', '🎉': 'sparkle', '🎆': 'sparkle',
  '👑': 'crown', '♛': 'crown', '⚔': 'swords', '🗡': 'dagger', '🛡': 'shield', '🔱': 'trident',
  '🔥': 'fire', '🏆': 'trophy', '📖': 'book', '🎁': 'chest', '📦': 'chest', '🗺': 'map',
  '😊': 'feather', '🪶': 'feather', '🤝': 'handshake', '🔒': 'lock', '🔊': 'sound', '🔇': 'mute',
  '🎯': 'target', '🏅': 'medal', '🥇': 'medal-gold', '🥈': 'medal-silver', '🥉': 'medal-bronze',
  '🔍': 'search', '📣': 'share', '🎟': 'ticket', '💥': 'boom', '💫': 'dizzy', '😵': 'dizzy', '💢': 'anger',
  '✓': 'check', '✅': 'check', '✕': 'cross', '❌': 'cross', '⚠': 'warn', '😈': 'mask', '💎': 'gem',
  '🌴': 'beachpalm', '🌳': 'tree', '🌊': 'wave', '⛰': 'mountain', '⚡': 'bolt', '💨': 'wind', '🌬': 'wind',
  '🍃': 'vine', '🌿': 'vine', '🦷': 'fang', '❄': 'snow', '🥚': 'egg', '💣': 'bomb', '♨': 'steam', '🎣': 'rod',
  '🏓': 'paddle', '☠': 'skull', '🪢': 'knot', '👁': 'eye', '👀': 'eye', '😐': 'eye', '😌': 'eye-shut', '🌈': 'rainbow',
  '☄': 'comet', '📍': 'sting', '🥢': 'stick', '🌀': 'swirl', '🌪': 'twister', '🌑': 'moon',
  '🪵': 'log', '🐊': 'croc', '🥊': 'glove', '🧸': 'teddy', '🪀': 'yoyo', '🧱': 'brick', '🔔': 'bell',
  '🪨': 'rock', '💧': 'drop', '💦': 'drop', '🟣': 'orb', '⬤': 'orb', '🧺': 'basket', '🔋': 'power', '🪁': 'kite',
  '🥌': 'puck', '🛑': 'stop', '🏁': 'finish', '🚲': 'trike', '🧠': 'brain', '🐟': 'fish1', '🐠': 'fish2', '🐡': 'fish3',
  '🥾': 'boot', '🦀': 'crab', '🕹': 'claw', '🎸': 'lute', '🎵': 'note', '🎶': 'note', '♪': 'note', '🎤': 'sound',
  '🐍': 'snake', '🪃': 'slingshot', '🟡': 'dot', '●': 'dot', '◆': 'pip', '✛': 'crosshair', '🏃': 'wind',
  '😡': 'anger', '😤': 'anger',
  '⬆': 'arrow-up', '➡': 'arrow-up r', '⬇': 'arrow-up d', '⬅': 'arrow-up l',
  '▲': 'arrow-up', '▶': 'arrow-up r', '◀': 'arrow-up l'
};
const KEYS = Object.keys(GLYPH);
const RX = new RegExp(`(${KEYS.join('|')})\\uFE0F?`, 'gu');
const HAS = new RegExp(KEYS.join('|'), 'u');

/* one icon as markup / as a node */
export function ic(name, cls = '') {
  const [file, turn] = name.split(' ');
  return `<i class="g g-${file}${turn ? ' g-' + turn : ''} ${cls}" style="background-image:url(${icon(file)})"></i>`;
}
export const glyphName = ch => GLYPH[String(ch).replace(/\uFE0F/g, '')] || null;

function node(name, ch) {
  const [file, turn] = name.split(' ');
  const i = document.createElement('i');
  i.className = `g g-${file}${turn ? ' g-' + turn : ''}`;
  i.style.backgroundImage = `url(${icon(file)})`;
  i.setAttribute('role', 'img'); i.setAttribute('aria-label', file.replace(/-/g, ' '));
  i.dataset.ch = ch;
  return i;
}
function swapText(t) {
  const s = t.nodeValue;
  if (!s || !HAS.test(s) || !t.parentNode || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(t.parentNode.nodeName)) return;
  const f = document.createDocumentFragment(); let last = 0;
  s.replace(RX, (m, ch, at) => {
    if (at > last) f.append(s.slice(last, at));
    f.append(node(GLYPH[ch], ch)); last = at + m.length;
  });
  if (last < s.length) f.append(s.slice(last));
  t.replaceWith(f);
}
function swapTree(n) {
  if (n.nodeType === 3) return swapText(n);
  if (n.nodeType !== 1 || !HAS.test(n.textContent)) return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), all = [];
  while (w.nextNode()) all.push(w.currentNode);
  all.forEach(swapText);
}
/* a MutationObserver runs before the next paint, so the emoji never shows */
export function installGlyphs(root = document.body) {
  swapTree(root);
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') swapText(m.target);
      else m.addedNodes.forEach(swapTree);
    }
  }).observe(root, { childList: true, characterData: true, subtree: true });
}

/* ── canvas games: draw an icon at (x, y), `size` px across ──────── */
const cache = new Map();
export function img(url) {
  let i = cache.get(url);
  if (!i) { i = new Image(); i.src = url; cache.set(url, i); }
  return i;
}
export function drawIcon(ctx, name, x, y, size, rot = 0) {
  const i = img(icon(name)); if (!i.complete || !i.naturalWidth) return false;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  ctx.drawImage(i, -size / 2, -size / 2, size, size); ctx.restore(); return true;
}

/* warm the cache for the art the player is about to need */
export const preload = urls => urls.forEach(u => img(u));
