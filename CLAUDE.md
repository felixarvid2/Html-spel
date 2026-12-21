# Working in this repository

Browser games, one folder per game, each game a single self-contained HTML file.

**Language: English is the default language in every game.** Swedish is offered as an option the player can
switch to (a language button, the `L` key and `?lang=sv`, saved in localStorage). Keep all UI text in one `TEXT`
table with `en` and `sv` entries, as in `lyktbararen/index.html`; never hard-code UI strings elsewhere. Code
comments and the repository's READMEs may stay Swedish.

| Game | Folder |
|---|---|
| Lyktbäraren (isometric lantern puzzle, three.js) | `lyktbararen/` |
| Signal Lost (first-person horror/scouting, three.js, Web Audio) | `signal-lost/` |
| FRACTURE (ray-marched SDF runner, GLSL via three.js, touch controls) | `fracture/` |
| Cinder & Brass (turn-based tactics, push enemies into the abyss, three.js) | `cinder-brass/` |
| Bastion Protocol (3D tower defense, three.js) | `bastion-protocol/` |
| Ashen Crown (isometric action RPG, classes, loot, three bosses, three.js) | `ashen-crown/` |
| Aether & Iron (isometric steampunk/magick CRPG, three.js) | `aether-iron/` |
| Apex Drift (3D arcade racing, drift and boost, AI rivals, three tracks, three.js) | `apex-drift/` |

The root `index.html` is the website (GitHub Pages from `main`, https://felixarvid2.github.io/Html-spel/) that
links to every game. It follows the same language rules and is tested with `node test/site.js`. Programs that
do not run in the browser (Nätlabb, https://github.com/felixarvid2/natlabb) are listed under Projects:
`CONFIG.projects` and `TEXT.en.projects` / `TEXT.sv.projects`, with a download and a source link instead of Play.

Lyktbäraren moved here from https://github.com/felixarvid2/test with its history.

## How to work

- Read `.claude/skills/README.md` for the skills and when each applies. Start new games from
  `.claude/skills/single-file-html-game/template.html` and follow that skill's rules: no external asset files,
  libraries pinned on a CDN importmap, logic in `tick(dt)` with clamped dt, game-time timers, a debug API with
  `step(n)`.
- Every game has `test/play.js` (Playwright, plays through all levels). Run it after each change:
  `node <game>/test/play.js` (`THREE_DIR=<node_modules/three>` when the CDN is unreachable). Also check
  screenshots at 1280×720 and 390×844 and fail on console errors.
- Keep each game's README (controls, level legend, screenshot) up to date.
- List every new game in the table in the root `README.md`, with a screenshot, and on the website: an entry in
  `CONFIG.games` and its texts in `TEXT.en.games` / `TEXT.sv.games` in the root `index.html`. Run
  `node test/site.js` (it fails when a game folder is missing from the site; `DOCS=1` refreshes `docs/site*.jpg`).
- Standing approval from the user: merge every pull request you open here into `main` (merge commit) without
  asking first, once its tests pass.
- Skills copied from GitHub keep their LICENSE file and are listed with source and licence in
  `.claude/skills/README.md`; only copy skills with an open licence, and read them before adding.
