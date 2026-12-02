---
name: single-file-html-game
description: How browser games are built in this repository - one self-contained HTML file per game, three.js (or canvas 2D) from a pinned CDN importmap, procedural assets and synthesized audio, code split into CONFIG/AUDIO/ASSETS/WORLD/PLAYER/INPUT/LOOP/UI, clamped delta time, a debug API for stepped tests. Use when starting a new game here, adding a level or mechanic to one, turning a design doc or concept art into a playable page, or reviewing a game for structure and feel.
---

# Single-file HTML games

Every game lives in its own folder (`<game>/index.html`, `README.md`, `docs/screenshot.jpg`, `test/play.js`).
`template.html` next to this file is a working starting point with all the sections below.
Lyktbäraren (`lyktbararen/`) is the reference implementation.

## Hard rules

- One file: HTML, CSS and JS inline. No `.glb`, `.png`, `.mp3`. Geometry from primitives, textures on
  `<canvas>` (see `procedural-canvas-assets`), sound from Web Audio (see `webaudio-game-audio`).
- Libraries only from a CDN, pinned to an exact version, as an ES-module importmap:
  ```html
  <script type="importmap">{"imports":{
    "three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
    "three/addons/":"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"}}</script>
  ```
  three r160+ has no UMD build (`three.min.js` is gone), so addons like `UnrealBloomPass` need the importmap.
  Show a readable message if the module has not booted after ~12 s (offline).
- Text in the UI is English by default, with Swedish as an option: all strings in a `TEXT = { en, sv }` table read
  through `T(key)`, the language from `?lang=` or localStorage, a language button and the `L` key. See the
  `TEXT` section in `lyktbararen/index.html`. Code comments may be Swedish or English.

## Code layout inside `<script type="module">`

`CONFIG` (constants, palette, level data as string maps) → `AUDIO` → `ASSETS` (textures, shared materials and
geometries) → `WORLD` (level builder + world update) → `PLAYER` → `INPUT` → `UI` → `GAME` (state machine,
interaction, level flow) → `LOOP`. Keep each a plain object or IIFE; avoid classes unless batching.

- Levels as arrays of strings with a legend (`.` void, `#` floor, `R` pillar, ...) plus extra fields for
  things that do not fit a cell (moving platforms `{a:[c,r], b:[c,r], speed, wait}`). Document the legend in the
  README so new levels are easy.
- `tick(dt)` holds all game logic; `loop()` calls `tick(Math.min(clock.getDelta(), 1/20))` and then renders.
  Never put logic in `loop` itself.
- Timers on game time: `GAME.after(sec, fn)` checked in `tick`, cleared on level load. `setTimeout` keeps
  firing after a restart and does not run in stepped tests.
- `window.__game = { GAME, WORLD, PLAYER, ..., step(n, dt = 1/30) }` so tests and debugging can drive it.
- Save progress (current level) in `localStorage` inside `try/catch`.

## Feel ("juice") checklist

- Smooth camera follow with `lerp(target, 1 - Math.exp(-dt * k))` (frame-rate independent), short camera pans
  to show what an action caused (bridge rising, portal opening).
- Idle bob and walk cycle on the character, a spring on dangling props (lantern), facing that turns smoothly.
- Feedback near interactables: pulsing ground ring, emissive glow, a floating prompt button (also tappable on
  touch). Particle burst + sound + toast on every success.
- Click/tap to walk with BFS on the grid; clicking an object walks next to it and performs the action.
  Keyboard input cancels the path. Give up a path that makes no progress for 0.4 s.
- Keyboard in isometric view maps screen directions: `W = (-1,0,-1)`, `D = (1,0,-1)` (normalized) for a
  camera at `(+1,+1,+1)`. A single diagonal key must still push a block: while pressing into a block, hold the
  player on the block's line instead of letting them slide off.
- R restarts the level, M mutes, N toggles music; buttons for these at 44 px for touch.
- Start screen (also unlocks audio), win screen with stats and "Nästa bana", HUD counter of the goal.

## Three.js specifics that bit us

- Orthographic camera: distant things do not shrink. Backdrop islands must be built small and lower; only fog
  and size sell distance. `FogExp2` uses view depth, so set the camera ~40 units out and tune density for
  ~20 % fog on the play area.
- Keep the number of lights constant across levels (create pillar lights at intensity 0) or every material
  recompiles on level load. Only the hero light casts shadows (`PointLight` shadow, 512 map).
- Bloom (`UnrealBloomPass`, threshold ~0.6) makes emissive plants/runes glow; then cap emissive intensities
  (~1.2 for lit runes) or surfaces blow out to white. Use `OutputPass` for tone mapping and colour space.
- `PlaneGeometry` vertices bent with `sqrt(t)` need `Math.max(0, t)`: a tiny negative gives NaN bounding spheres.
- Instanced meshes (`InstancedMesh` + `setColorAt`) for tiles, rocks, plants; set `frustumCulled = false`.
- Background as a canvas texture: crop it like CSS `cover` with `texture.repeat/offset` on resize so circles
  (moons) stay round.

## Done means

Playthrough test passes (`node <game>/test/play.js`), screenshots checked at 1280×720 and 390×844 with no
console errors, README updated (controls, legend, screenshot). See `playwright-webgl-testing`.
