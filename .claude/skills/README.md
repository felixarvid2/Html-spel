# Skills för HTML-spel

Skills som Claude Code läser in när man arbetar i det här repot. Varje mapp har en `SKILL.md` med en
beskrivning som avgör när den används.

## Egna (skrivna för det här repot)

| Skill | Används när |
|---|---|
| [single-file-html-game](single-file-html-game/) | Ett nytt spel byggs, eller en bana eller mekanik läggs till. Struktur, regler, spelkänsla och three.js-fällor. Har en fungerande `template.html`. |
| [webaudio-game-audio](webaudio-game-audio/) | Ljudeffekter, ambiens och generativ musik med Web Audio, mixning och mätning av nivåer. |
| [procedural-canvas-assets](procedural-canvas-assets/) | Texturer, himmel och sprites ritade på canvas, och hur man matchar en concept art-bild. |
| [html-game-artifact](html-game-artifact/) | Ett spel ska publiceras eller uppdateras som Claude-artifakt. |
| [playwright-webgl-testing](playwright-webgl-testing/) | Spelet ska testas, skärmdumpas eller felsökas i en headless webbläsare. Har mallen `scripts/playthrough.js`. |
| [threejs-web-game-pitfalls](threejs-web-game-pitfalls/) | Svarta blinkningar, sprites som klipps, rester i UI:t mellan lägen, shader-patchning. |

`playwright-webgl-testing` och `threejs-web-game-pitfalls` kommer från repot felixarvid2/test, där de skrevs
för Krabba-passet och Ashfall.

## Hämtade från GitHub

Bara skills med en öppen licens är kopierade hit, oförändrade och med sin licensfil bredvid.

| Skill | Källa | Licens | Kommentar |
|---|---|---|---|
| [openai-develop-web-game](openai-develop-web-game/) | [trailofbits/skills-curated](https://github.com/trailofbits/skills-curated/tree/main/plugins/openai-develop-web-game), ursprungligen OpenAI:s skill-katalog | Apache-2.0 | En utvecklingsloop med Playwright och krokarna `render_game_to_text` och `advanceTime`. Ändring: `scripts/package.json` är tillagd så att skriptet körs som ES-modul. Skriptet är inte provkört här. |
| [threejs-fundamentals](threejs-fundamentals/), [-performance](threejs-performance/), [-shaders](threejs-shaders/), [-interaction](threejs-interaction/), [-postprocessing](threejs-postprocessing/), [-lighting](threejs-lighting/) | [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | MIT | Skrivna för three.js r186. Våra spel använder r160, så kontrollera API:t mot den versionen. |
| [game-feel](game-feel/) | [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | Apache-2.0 | Skärmskak, hit-stop, easing, squash och stretch. Exemplen är skrivna i Godot och Unity, men principerna gäller även JS. |

## Fler att titta på (bara länkade)

- [playableintelligence/game-creator: game-audio](https://github.com/playableintelligence/game-creator/tree/main/skills/game-audio):
  procedurell musik och ljudeffekter. Är kopplad till Phaser, och repot saknar LICENSE-fil (anger bara MIT i
  README). Delarna som använder Strudel kräver AGPL-3.0. Därför inte kopierad.
- [github/awesome-copilot: game-engine](https://github.com/github/awesome-copilot/tree/main/skills/game-engine):
  bred introduktion till spelloopar i canvas och WebGL, kollision och ljud (MIT).
- [gamedev-skills: game-ui-ux, audio-design, prototype-fast, itch-publish](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills):
  mobilanpassat UI, ljuddesign, snabba prototyper och publicering på itch.io (Apache-2.0).
- [anthropics/skills: webapp-testing, algorithmic-art, web-artifacts-builder](https://github.com/anthropics/skills):
  allmän Playwright-testning, p5.js-konst och React-artifakter (Apache-2.0).
- [sickn33/antigravity-awesome-skills: web-games](https://github.com/sickn33/antigravity-awesome-skills):
  råd om val av ramverk (MIT).
