# ⚔️ Battle of the Realm

A heart-and-courage battle adventure starring **24 hand-designed creatures**.
**Evil King Glob** has marched into Liitokala, netted every creature, and put an
**Obedience Spell** on them — but the spell slid right off the one hero *you*
choose. Duel your way across three regions — **Land → Sea → Sky** — snapping each
spellbound champion awake, beat Glob's three henchmen (**Minyar**, **Demonder**,
**Clubbo**), then face **Evil King Glob** himself.

Inspired by the bite-sized minigames of *Pokémon mini* / WarioWare. **Mobile-first**
(pure touch, portrait or landscape), no backend — runs from static files.
Every creature and boss also has its own **animated clip** that plays on the
select screen and before each battle.

## Play

Serve the folder over HTTP and open it:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

(`file://` won't work — the game `fetch`es its creature data.)

## The adventure

1. **Choose your hero** from all 24 creatures — the one creature Glob's spell
   can't touch. (Watch their animation play when you tap them.)
2. Battle the other (spellbound) champions across **3 regions** (Land / Sea / Sky).
   Each champion is a different microgame; **winning breaks their spell** and frees
   them. Difficulty climbs the whole way.
3. At the end of each region, fight the henchman who guards it — **Minyar** (Land),
   **Demonder** (Sea), **Clubbo** (Sky) — each a bespoke **boss duel** with its own
   signature attacks.
4. Clear all three to **challenge Evil King Glob** — whose crown cycles the realm's
   stolen powers, the hardest fight in the game.
5. A heartfelt ending: the spell shatters, every creature wakes, and your hero is
   raised up as the realm's new guardian.

**No lives, no going back:** you play your chosen hero until you win. Lose a
battle and you simply **try that very same battle again** — your progress is never
lost. Win battles cleanly to earn up to ★★★, and finish without losing a single
duel for a clean-run bonus.

## A unique game for every creature

All **24 creatures have their own distinct microgame** (one each — no two share a
mechanic), plus the bespoke King boss. Below are the game *types*; each is themed
to the creature that uses it.

## The microgames

All are played live in one of four 3D arenas (jungle temple, sunken temple, sky temple, throne room), with the
same rules, timings and star goals as the flat versions in `minigames/flat/`. Those flat versions still run
where 3D is not available. When you change a rule, change it in both files.

| Game | Against | How it plays |
|------|---------|--------------|
| ⚡ **Quick Draw** | Fygar | wait for “STRIKE!”, then tap first |
| 🪢 **Tug of War** | Chunky | tap as fast as you can to keep the vine on your side |
| 🔋 **Charge Shot** | Skyjumper | hold to charge, release inside the golden band |
| 🧺 **Star Catch** | Cliggy | drag to catch the falling eggs, avoid the bombs |
| 🪵 **Log Roll** | Waterwolf | he spins the log under you: tap left and right to run back to the top |
| 🥌 **Ice Curling** | Fixie | a rink from left to right: drag back anywhere and let go to stop on the bullseye |
| 🎯 **Power Strike** | Chomper | stop the slider in the green zone |
| 🌀 **Dodge!** | Fertle | drag to dodge until the time runs out |
| 🔥 **Hot Floor** | Peeta Heater | hop to a cool tile before yours bursts into flame |
| 🎣 **Reel It In** | Snapper | hold to reel up, let go to sink; keep the fish in the grip |
| 🏓 **Fin Smash** | Swack | bounce the ball off your paddle and smash every brick |
| 🧠 **Memory Echo** | Zappo | watch the runes, then repeat them in order |
| 🎸 **Rhythm Rush** | Yelp | tap each lane as its note lands and play the tune |
| 🛑 **Freeze!** | Sixter | hold to creep forward, let go before the eye opens |
| 🌀 **Break Free** | Chocker | tap as the sweep meets each glowing link |
| 🐍 **Venom Trail** | Gus | steer to the orbs without crossing your own trail |
| 👆 **Swipe Strike** | Bo | swipe the way each arrow points |
| 🪃 **Slingshot** | Roger Dodger | bait out his dodges, then hit him |
| 🔊 **Sonic Screech** | Yellogen | burst the falling crystals before they land |
| 🪁 **Windrider** | Whipper | tap to flap through the gaps |
| ☄️ **Dive Dodge** | Diver | get out of the red zones before he lands |
| 💥 **Target Blitz** | Stinger | tap the glowing orbs, avoid the bombs |
| 🎯 **Sharpshooter** | Flick | shoot the flying targets and reload when empty |
| ✍️ **Break the Trance** | Creeper | drag through the glowing dots in order |
| 🚲 **Tantrum Trike Race** | Minyar (henchman) | hammer the pedals left, right, left, right |
| 🪢 **Rope-a-Demon** | Demonder (henchman) | jump the rope as it gets faster |
| 🪨 **Slab Squeeze** | Clubbo (henchman) | line up with the gap in each falling slab |
| 👑 **Boss Duel** | Evil King Glob | survive his stolen powers, then tap him when he reels |

## Score, stars & leaderboard

Every battle earns **1–3 stars** (the boss duels included). Your run total is shown on the map (`★ X / 81`)
and becomes your **final score** — collect three stars in all 24 battles for a
perfect run, plus a **+6 clean-run bonus** if you never lose a single battle. At the end
you enter a name and submit to a **🏆 leaderboard** (viewable from the title), so
players can compete for the most stars. The board uses the project's Firebase
(anonymous auth + a `scores` collection) and falls back to an on-device board when
offline, so it never blocks play. There's also a **📣 Share** button to send your
score to friends.

> Cloud scores need the Firestore rules in `firebase/firestore.rules` deployed
> (public read, validated create for signed-in users). If writes are denied,
> the local board still works.

## 🤝 Friendly rematches

Freed champions stay friendly! On the map, **tap any freed champion** (the 🤝
badge) to replay their microgame and improve your stars — rematches never cost
hearts. The **journey strip is navigation**: tap a cleared region (Land/Sea/Sky)
to revisit its champions, perfect your ★ total, then return to the live quest —
even right before facing Glob.

## 🔥 Endless Gauntlet

A second mode from the title screen: champions arrive in **random order with
ever-climbing difficulty**, you keep your hearts across rounds, and every win
banks its stars. Fall (or retire to bank your score) and submit to the
**separate Gauntlet leaderboard**. How deep can you go?

## 🎁 Mystery Box & the 3D Collection

Freeing the realm earns **Mystery Box spins** — **1** on Story, **3** on Normal,
**10** on Hard — banked across runs and awarded the moment Glob falls (so no,
re-opening a finished save won't mint more). Spend them in the **Mystery Box**:
a slot-reel of champions whirs, the gift box bursts, and a random one of the
**28 collectable 3D models** (every champion *and* all four villains) pops out.
Duplicates happen — completing the whole collection is a long-haul chase across
many adventures. The **🎁 Collection** on the title screen shows everything
you've unlocked; tap a model to hear its entrance roar and inspect it in a
full **3D viewer** (drag to spin, pinch to zoom) powered by a vendored
three.js — fully offline like the rest of the game. The `.glb` models ship
**meshopt-compressed with WebP textures** (~2 MB each, down from ~27 MB raw),
so a model appears in a second or two even on mobile data.

## 📖 Critterdex & 🏅 badges

The **Critterdex** (from the title) is a gallery of all 24 creatures — art,
epithet, power, signature attack, their microgame, and your **best-ever stars**
against them, kept *across runs*. Tap a creature to hear its roar — and use the
**🎯 Practice** chips (Easy / Medium / Hard) on its card to rehearse that
creature's minigame freely: no hearts, stars or records at stake, with a
"level up" shortcut when you clear a round. Below it
live **10 badges** (First Victory, Flawless, the three region liberations,
Crown Breaker, Unbroken, Star Master, and two Gauntlet feats) — earned badges
pop in with a golden toast mid-game and are remembered forever.

Every microgame scales with difficulty (faster, smaller targets, longer patterns,
denser attacks) so the journey ramps from gentle to brutal.

**Each creature fights as themselves.** Every one of the 23 champions is matched to
the microgame and themed attack that fits *their* power — Fertle hurls a 🔥 Fireball
Barrage (Dodge), Fixie a ❄️ Ice Shard Volley, Roger Dodger is an Untouchable flying
target you must lead with the Slingshot, Cliggy bombards you with explosive eggs
(Star Catch), Zappo makes you echo a ⚡ Shock Pattern (Memory), and so on. The
attack each creature uses is named on the pre-battle screen, so your niece's
designs drive the whole game.

**Evil King Glob** and his three henchmen are bespoke 1-on-1 boss duels (see below), not microgames.

## Polish

- **Procedural sound, upgradeable** — every SFX (taps, hits, stars, fanfares,
  countdown) is synthesized live with the WebAudio API, so the game is never silent
  and works fully offline with no audio downloads. Drop a generated sample into
  `assets/audio/sfx/` and that cue plays the sample instead — see
  [SOUND_DESIGN.md](SOUND_DESIGN.md) and `tools/generate-sfx.js`. Creatures still use
  their own recorded entrance roars.
- **Juice** — confetti on wins, stars that pop in one-by-one with a ding, screen
  shakes, sparkles and floating damage text, haptic buzz on mobile.
- **🔊 Mute toggle** (top-right, remembered between sessions).
- **Difficulty modes** — **Story** (gentler), **Normal** (the full challenge) or
  **Hard** (brutal), chosen on the title screen and remembered. The adventure has
  no lives in any mode; the Gauntlet keeps hearts (5 on Story, 3 otherwise).
- **Journey & story beats** — a Land → Sea → Sky → Glob progress strip on the map,
  and a freed-champions montage with a cheer line each time a region is liberated.
- **Installable & offline (PWA)** — a service worker precaches the game shell and
  caches art/audio as you play, so after the first visit it runs with no network
  and can be added to the home screen.
- **Little secrets** — tap the creatures drifting up the title screen to hear
  their roars; story scenes have a **Skip** for replayers; battle intros have a
  back button so you're never locked in.

## Code layout

| Path | What |
|------|------|
| `index.html` | **Battle of the Realm** (the main game) |
| `scripts/battle/main.js` | screen flow (title → story → select → map → battles → henchman bosses → Glob → ending), Gauntlet, Critterdex, rematches |
| `scripts/battle/data.js` | creatures, the bosses (Glob + Minyar/Demonder/Clubbo), region ladder, difficulty curve, story |
| `scripts/battle/state.js` | progress, boss/region progression, save (no lives) |
| `scripts/battle/meta.js` | cross-run progress: best stars, badges, gauntlet record, Mystery Box spins & models |
| `scripts/battle/collection.js` | the Mystery Box roster (28 collectable 3D models) |
| `scripts/battle/viewer.js` | the 3D model inspector (lazy-loads three.js) |
| `scripts/vendor/` | vendored three.js + GLTFLoader/OrbitControls (offline 3D) |
| `assets/3dModels/` | the collectable `.glb` models, one per character |
| `scripts/battle/minigames/` | one file per duel: 24 champions, three henchmen and `bossduel.js` (King Glob) |
| `scripts/battle/util.js` | audio, RNG, countdown, FX helpers |
| `scripts/battle/art.js` | where every picture lives; swaps emoji for the game's own icons |
| `scripts/battle/stage3d.js` | the live 3D creatures on menus, intros and results |
| `scripts/battle/arena3d.js` | the live 3D duel engine: projected set, actors, particles, warning marks, camera, quality steps |
| `scripts/battle/minigames/live.js` | `rig`, the rulebook the duels share, and `duel`, which pairs each with its flat version (used on data-saver, without WebGL or when a phone cannot keep up) |
| `scripts/battle/mapdata.js` | podium positions on the map boards (generated) |
| `styles/realm.css` | type, buttons, panels and every menu screen |
| `styles/games.css` | the duels |
| `assets/art/` | backdrops, icons, interface pieces, creature cut-outs and light 3D models |
| `tools/art/` | the Blender scripts that make them; see [its README](tools/art/README.md) |
| `scripts/data/pets.json` | the 24 creatures (name, sprite, sound, power, tags) |
| `assets/Char_Anim/` | the earlier animation clips, no longer used by the main game |
| `assets/img/Extra_Images/` | the earlier story art, and the makers' picture on the credits page |
| `tools/` | ElevenLabs audio generators (`generate-sfx.js`, `generate-music.js`, `trim-sfx.sh`) — see [SOUND_DESIGN.md](SOUND_DESIGN.md) |
| `service-worker.js` | offline cache (precached shell + cache-as-you-play assets) |
| `firebase/firestore.rules` | leaderboard security rules (deploy to enable cloud scores) |
| `crittercatch.html`, `kingsgold.html` | earlier games, still playable |

## Credits

All 24 creatures — names, designs, powers and personalities — were dreamed up by
**Leila & Archie** (with trusty sidekick **Uncle Matty**) on a family adventure
in Bali, mid 2025. This game was built to celebrate them. 💛
Art sources and fonts are listed in [CREDITS.md](CREDITS.md).
There's a credits page on the title screen, too — tap the creatures
floating past it to hear their roars.
