/* Battle of the Realm — offline-capable service worker.
   App shell (HTML/JS/CSS/data) is NETWORK-FIRST so new versions apply on
   the next load, falling back to cache offline. Heavy media (creature art,
   audio) is cache-first with a background refresh. Bump CACHE on breaking
   changes to flush old caches. */

const CACHE = 'botr-v26';

const CORE = [
  './',
  'index.html',
  'styles/realm.css',
  'styles/games.css',
  'manifest.webmanifest',
  'assets/img/icons/favicon.png',
  'assets/img/icons/icon-192.png',
  'assets/img/icons/apple-touch-icon.png',
  'scripts/data/pets.json',
  'assets/audio/sfx/manifest.json',
  'assets/audio/voice/manifest.json',
  'scripts/battle/main.js',
  'scripts/battle/data.js',
  'scripts/battle/state.js',
  'scripts/battle/util.js',
  'scripts/battle/leaderboard.js',
  'scripts/battle/meta.js',
  'scripts/battle/collection.js',
  'scripts/battle/viewer.js',
  'scripts/battle/art.js',
  'scripts/battle/stage3d.js',
  'scripts/battle/arena3d.js',
  'scripts/battle/mapdata.js',
  'scripts/vendor/three.module.min.js',
  'scripts/vendor/three.core.min.js',
  'scripts/vendor/loaders/GLTFLoader.js',
  'scripts/vendor/utils/BufferGeometryUtils.js',
  'scripts/vendor/utils/SkeletonUtils.js',
  'scripts/vendor/controls/OrbitControls.js',
  'scripts/vendor/environments/RoomEnvironment.js',
  'scripts/vendor/libs/meshopt_decoder.module.js',
  'scripts/battle/minigames/index.js',
  'scripts/battle/minigames/stage.js',
  'scripts/battle/minigames/live.js',
  'scripts/battle/minigames/flat/dodge.js',
  'scripts/battle/minigames/flat/powerstrike.js',
  'scripts/battle/minigames/flat/bossduel.js',
  'scripts/battle/minigames/flat/balance.js',
  'scripts/battle/minigames/flat/blitz.js',
  'scripts/battle/minigames/flat/catch.js',
  'scripts/battle/minigames/flat/charge.js',
  'scripts/battle/minigames/flat/divedodge.js',
  'scripts/battle/minigames/flat/freezeframe.js',
  'scripts/battle/minigames/flat/glider.js',
  'scripts/battle/minigames/flat/hotfloor.js',
  'scripts/battle/minigames/flat/iceslide.js',
  'scripts/battle/minigames/flat/memory.js',
  'scripts/battle/minigames/flat/paddle.js',
  'scripts/battle/minigames/flat/pedalrace.js',
  'scripts/battle/minigames/flat/quickdraw.js',
  'scripts/battle/minigames/flat/reelin.js',
  'scripts/battle/minigames/flat/rhythm.js',
  'scripts/battle/minigames/flat/ropejump.js',
  'scripts/battle/minigames/flat/screech.js',
  'scripts/battle/minigames/flat/sharpshooter.js',
  'scripts/battle/minigames/flat/slabgap.js',
  'scripts/battle/minigames/flat/slingshot.js',
  'scripts/battle/minigames/flat/snaketrail.js',
  'scripts/battle/minigames/flat/swipe.js',
  'scripts/battle/minigames/flat/trace.js',
  'scripts/battle/minigames/flat/tugofwar.js',
  'scripts/battle/minigames/flat/unwind.js',
  'scripts/battle/minigames/quickdraw.js',
  'scripts/battle/minigames/tugofwar.js',
  'scripts/battle/minigames/powerstrike.js',
  'scripts/battle/minigames/memory.js',
  'scripts/battle/minigames/dodge.js',
  'scripts/battle/minigames/blitz.js',
  'scripts/battle/minigames/rhythm.js',
  'scripts/battle/minigames/catch.js',
  'scripts/battle/minigames/swipe.js',
  'scripts/battle/minigames/charge.js',
  'scripts/battle/minigames/balance.js',
  'scripts/battle/minigames/slingshot.js',
  'scripts/battle/minigames/sharpshooter.js',
  'scripts/battle/minigames/freezeframe.js',
  'scripts/battle/minigames/glider.js',
  'scripts/battle/minigames/iceslide.js',
  'scripts/battle/minigames/paddle.js',
  'scripts/battle/minigames/sonicring.js',
  'scripts/battle/minigames/divedodge.js',
  'scripts/battle/minigames/clawdrop.js',
  'scripts/battle/minigames/hotfloor.js',
  'scripts/battle/minigames/snaketrail.js',
  'scripts/battle/minigames/unwind.js',
  'scripts/battle/minigames/trace.js',
  'scripts/battle/minigames/kingfight.js',
  'scripts/battle/minigames/boss.js',
  'scripts/battle/minigames/bossduel.js',
  'scripts/battle/minigames/pedalrace.js',
  'scripts/battle/minigames/ropejump.js',
  'scripts/battle/minigames/slabgap.js',
  'scripts/battle/minigames/pitchwail.js',
  'scripts/battle/minigames/cloudrun.js',
  'scripts/battle/minigames/screech.js',
  'scripts/battle/minigames/reelin.js',
  // the look: fonts, interface kit, icons, creature tokens, game textures.
  // Backdrops and 3D models are cached as they are first seen.
  'assets/art/creatures/s/bo.webp',
  'assets/art/creatures/s/chocker.webp',
  'assets/art/creatures/s/chomper.webp',
  'assets/art/creatures/s/chunky.webp',
  'assets/art/creatures/s/cliggy.webp',
  'assets/art/creatures/s/clubbo.webp',
  'assets/art/creatures/s/creeper.webp',
  'assets/art/creatures/s/demonder.webp',
  'assets/art/creatures/s/diver.webp',
  'assets/art/creatures/s/fertle.webp',
  'assets/art/creatures/s/fixie.webp',
  'assets/art/creatures/s/flick.webp',
  'assets/art/creatures/s/fygar.webp',
  'assets/art/creatures/s/gus.webp',
  'assets/art/creatures/s/kingglob.webp',
  'assets/art/creatures/s/minyar.webp',
  'assets/art/creatures/s/peetaheater.webp',
  'assets/art/creatures/s/rodgerdodger.webp',
  'assets/art/creatures/s/sixter.webp',
  'assets/art/creatures/s/skyjumper.webp',
  'assets/art/creatures/s/snapper.webp',
  'assets/art/creatures/s/stinger.webp',
  'assets/art/creatures/s/swack.webp',
  'assets/art/creatures/s/waterwolf.webp',
  'assets/art/creatures/s/whipper.webp',
  'assets/art/creatures/s/yellogen.webp',
  'assets/art/creatures/s/yelp.webp',
  'assets/art/creatures/s/zappo.webp',
  'assets/art/icons/anger.webp',
  'assets/art/icons/arrow-up.webp',
  'assets/art/icons/basket.webp',
  'assets/art/icons/beachpalm.webp',
  'assets/art/icons/bell.webp',
  'assets/art/icons/bolt.webp',
  'assets/art/icons/bomb.webp',
  'assets/art/icons/book.webp',
  'assets/art/icons/boom.webp',
  'assets/art/icons/boot.webp',
  'assets/art/icons/brain.webp',
  'assets/art/icons/brick.webp',
  'assets/art/icons/check.webp',
  'assets/art/icons/chest-open.webp',
  'assets/art/icons/chest.webp',
  'assets/art/icons/claw.webp',
  'assets/art/icons/comet.webp',
  'assets/art/icons/crab.webp',
  'assets/art/icons/croc.webp',
  'assets/art/icons/cross.webp',
  'assets/art/icons/crosshair.webp',
  'assets/art/icons/crown.webp',
  'assets/art/icons/dagger.webp',
  'assets/art/icons/dizzy.webp',
  'assets/art/icons/dot.webp',
  'assets/art/icons/drop.webp',
  'assets/art/icons/egg.webp',
  'assets/art/icons/eye-shut.webp',
  'assets/art/icons/eye.webp',
  'assets/art/icons/fang.webp',
  'assets/art/icons/feather.webp',
  'assets/art/icons/finish.webp',
  'assets/art/icons/fire.webp',
  'assets/art/icons/fish1.webp',
  'assets/art/icons/fish2.webp',
  'assets/art/icons/fish3.webp',
  'assets/art/icons/gem.webp',
  'assets/art/icons/glove.webp',
  'assets/art/icons/handshake.webp',
  'assets/art/icons/heart-empty.webp',
  'assets/art/icons/heart.webp',
  'assets/art/icons/kite.webp',
  'assets/art/icons/knot.webp',
  'assets/art/icons/lock.webp',
  'assets/art/icons/log.webp',
  'assets/art/icons/lute.webp',
  'assets/art/icons/map.webp',
  'assets/art/icons/mask.webp',
  'assets/art/icons/medal-bronze.webp',
  'assets/art/icons/medal-gold.webp',
  'assets/art/icons/medal-silver.webp',
  'assets/art/icons/medal.webp',
  'assets/art/icons/moon.webp',
  'assets/art/icons/mountain.webp',
  'assets/art/icons/mute.webp',
  'assets/art/icons/note.webp',
  'assets/art/icons/orb.webp',
  'assets/art/icons/paddle.webp',
  'assets/art/icons/pip-empty.webp',
  'assets/art/icons/pip.webp',
  'assets/art/icons/power.webp',
  'assets/art/icons/puck.webp',
  'assets/art/icons/rainbow.webp',
  'assets/art/icons/rock.webp',
  'assets/art/icons/rod.webp',
  'assets/art/icons/rune-bolt.webp',
  'assets/art/icons/rune-fire.webp',
  'assets/art/icons/rune-leaf.webp',
  'assets/art/icons/rune-water.webp',
  'assets/art/icons/search.webp',
  'assets/art/icons/share.webp',
  'assets/art/icons/shield.webp',
  'assets/art/icons/skull.webp',
  'assets/art/icons/slab.webp',
  'assets/art/icons/slingshot.webp',
  'assets/art/icons/snake.webp',
  'assets/art/icons/snow.webp',
  'assets/art/icons/sound.webp',
  'assets/art/icons/sparkle.webp',
  'assets/art/icons/star-empty.webp',
  'assets/art/icons/star.webp',
  'assets/art/icons/steam.webp',
  'assets/art/icons/stick.webp',
  'assets/art/icons/sting.webp',
  'assets/art/icons/stop.webp',
  'assets/art/icons/swirl.webp',
  'assets/art/icons/swords.webp',
  'assets/art/icons/target.webp',
  'assets/art/icons/teddy.webp',
  'assets/art/icons/ticket.webp',
  'assets/art/icons/tree.webp',
  'assets/art/icons/trident.webp',
  'assets/art/icons/trike.webp',
  'assets/art/icons/trophy.webp',
  'assets/art/icons/twister.webp',
  'assets/art/icons/vine.webp',
  'assets/art/icons/warn.webp',
  'assets/art/icons/wave.webp',
  'assets/art/icons/wind.webp',
  'assets/art/icons/yoyo.webp',
  'assets/art/tex/bark.webp',
  'assets/art/tex/block.webp',
  'assets/art/tex/grass.webp',
  'assets/art/tex/ice.webp',
  'assets/art/tex/lava.webp',
  'assets/art/tex/sand.webp',
  'assets/art/tex/stone.webp',
  'assets/art/tex/teak.webp',
  'assets/art/tex/water.webp',
  'assets/art/ui/bar.webp',
  'assets/art/ui/btn-gold-down.webp',
  'assets/art/ui/btn-gold.webp',
  'assets/art/ui/btn-red-down.webp',
  'assets/art/ui/btn-red.webp',
  'assets/art/ui/btn-round.webp',
  'assets/art/ui/btn-teal-down.webp',
  'assets/art/ui/btn-teal.webp',
  'assets/art/ui/card-on.webp',
  'assets/art/ui/card-paper.webp',
  'assets/art/ui/card.webp',
  'assets/art/ui/divider.webp',
  'assets/art/ui/logo.webp',
  'assets/art/ui/panel-dark.webp',
  'assets/art/ui/panel-paper.webp',
  'assets/art/ui/ribbon.webp',
  'assets/art/ui/ring-gold.webp',
  'assets/art/ui/ring-iron.webp',
  'assets/art/ui/ring-king.webp',
  'assets/fonts/AlegreyaSans-Bold.woff2',
  'assets/fonts/AlegreyaSans-ExtraBold.woff2',
  'assets/fonts/AlegreyaSans-Medium.woff2',
  'assets/fonts/AlegreyaSansSC-ExtraBold.woff2',
  'assets/fonts/Rakkas-Regular.woff2'
];

/* the app shell: anything that defines game logic or layout */
const isShell = url =>
  url.pathname.endsWith('/') ||
  /\.(html|js|css|json|webmanifest)$/.test(url.pathname);

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;   // Firebase & co → straight to network

  e.respondWith(caches.open(CACHE).then(async c => {
    if (isShell(url)) {
      // network-first: always current when online, cached when offline
      try {
        const res = await fetch(req);
        if (res && res.ok) c.put(req, res.clone());
        return res;
      } catch {
        const hit = await c.match(req);
        if (hit) return hit;
        if (req.mode === 'navigate') {
          const shell = await c.match('index.html');
          if (shell) return shell;
        }
        return Response.error();
      }
    }
    // media: cache-first with a silent background refresh
    const hit = await c.match(req);
    const net = fetch(req)
      .then(res => { if (res && res.ok) c.put(req, res.clone()); return res; })
      .catch(() => null);
    return hit || (await net) || Response.error();
  }));
});
