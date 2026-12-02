# Html-spel

Webbläsarspel som var och ett ryms i en enda HTML-fil. Ingen installation behövs: öppna spelets `index.html`
i Chrome, Edge eller Firefox.

## Spel

| Spel | Vad det är | Kom igång |
|---|---|---|
| [Lyktbäraren](lyktbararen/) | Ett isometriskt 3D-pussel om att tända runpelare på svävande ruiner, med syntetiserat ljud och generativ musik. | Öppna `lyktbararen/index.html` i webbläsaren. |
| [FRACTURE](fracture/) | Ett snabbt arkadspel i 3D där hela världen ray-marchas med signed distance functions i en shader. Fem sektorer, pekkontroller för mobil. | Öppna `fracture/index.html` i webbläsaren. |

![Lyktbäraren](lyktbararen/docs/screenshot.jpg)

![FRACTURE](fracture/docs/screenshot.jpg)

## Skills för Claude Code

[`.claude/skills/`](.claude/skills/) innehåller skills för den här sortens projekt: hur ett spel i en enda fil
byggs (med en mall att utgå från), ljud och musik i Web Audio, procedurella texturer, testning med Playwright,
three.js-fällor och publicering som artifakt. Där finns också skills hämtade från GitHub. Se
[översikten](.claude/skills/README.md) för källor och licenser.
