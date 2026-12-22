# Art pipeline

Everything in `assets/art/` comes from the scripts here. The game itself needs
none of this: it ships the finished WebP and GLB files.

| Script | Runs in | Makes |
|---|---|---|
| `scenes.py -- <title\|land\|sea\|sky\|king\|captured\|win> <p\|l> [scale%] [samples]` | Blender | backdrops, portrait and landscape |
| `maps.py -- <land\|sea\|sky> <p\|l> [scale%] [samples]` | Blender | map boards, plus a JSON file of where each podium sits |
| `creatures.py` | Blender | creature and boss cut-outs |
| `icons.py -- <px> <name\|all:k/n>` | Blender | the 100 icons |
| `ui.py -- <name…\|all>` | Blender | logo, app icon, buttons, panels, frames |
| `lod.mjs` | Node | light GLB models for the live 3D creatures |
| `tex.mjs` | Node | tiling textures for the duels |
| `ship.mjs` | Node | converts renders to WebP and writes `scripts/battle/mapdata.js` |
| `precache.py` | Python | refreshes the offline file list in `service-worker.js` |

`kit.py` holds the temples, plants and props the scenes share; `lib.py` holds
the materials, lights and import helpers.

## Setup

- Blender 4.5 LTS: `blender -b --python tools/art/scenes.py -- title p 100 28`
- Node with `sharp`, `@gltf-transform/core`, `/extensions`, `/functions` and `meshoptimizer`
- `ART_CACHE`: folder with the source files, in `models/`, `tex/` and `hdri/`
  (Poly Haven), `amb/` (ambientCG), `glb/` (from `assets/3dModels`) and `fonts/`.
  The names are listed in [CREDITS.md](../../CREDITS.md).
- `ART_OUT`: where renders go. `REPO`: this repository's path.

The land scenes need about 4 GB of memory each. After changing any art, run
`ship.mjs`, then `python3 tools/art/precache.py`, and raise `CACHE` in
`service-worker.js` so players get the new files.

## 3D duel sets and props

- `scenes.py -- landcourt|kingcourt|seacourt|skycourt p|l` renders a set from the fighters' camera. `court_camera()` must match `VIEW` in
  `scripts/battle/arena3d.js`, which projects the plate back on to a floor and a back wall. Save as
  `assets/art/plates/court-<land|king|sea|sky>_<p|l>.webp`.
- `props.py` models the boulder, ember, stone fangs, armour plate, crown, gem and pillar and bakes them to one atlas;
  `props.mjs` compresses the result to `assets/art/models/props.glb`. Add `props2` to either command for the second set
  (egg, bomb, log, slab, curling stone, rune stone, disc, pearl, coil, arrow, hoop, tile, trike, gong, slingshot,
  obelisk, hook), which ships as `props2.glb`.
