# Apex Drift

Arkadracing i 3D i skymningen, i en enda HTML-fil. Kör en retrofuturistisk sportbil längs kurviga vägar, drifta
genom kurvorna för att ladda boost, kör om fem AI-förare och passera checkpoints innan tiden tar slut.

![Apex Drift: drift genom en kurva på Sunset Coast med glödande däckspår](docs/screenshot.jpg)

| | |
|---|---|
| ![Neon City om natten](docs/city.jpg) | ![Frost Pass i snön](docs/frost.jpg) |
| Neon City: skarpa hörn, viadukt och neon | Frost Pass: serpentiner och en bro över ravinen |
| ![Startskärmen med bil-, ban- och varvval](docs/title.jpg) | |
| Startskärmen | |

Öppna `index.html` i Chrome, Edge eller Firefox. Spelet är på engelska som standard; byt till svenska med
länken på startskärmen, `L` eller `?lang=sv`.

## Styrning

| Tangent | Gör |
|---|---|
| `W` / `↑` | Gas |
| `S` / `↓` | Broms, back |
| `A` `D` / `←` `→` | Styr |
| `Space` | Håll i en kurva för att drifta. Släpp för en turbo (längre drift ger större turbo: x1, x2, x3) |
| `Shift` | Boost: bränner boostmätaren som driften laddar |
| `R` | Tillbaka mitt på vägen |
| `C` | Byt kamera (bakom bilen / motorhuv) |
| `Esc` / `P` | Paus |
| `M` / `N` / `L` | Ljud / musik / språk |

På mobil och surfplatta sköts gasen automatiskt. Knapparna ◀ ▶ styr, DRIFT, BOOST och BROMS ligger till höger,
⟲ ställer tillbaka bilen på vägen.

Gasar du under den sista halvsekunden före GO! får du en perfekt start med turbo.

## Lopp

- Sex bilar: du startar sist. AI-förarna (MIRAGE, RAZOR, NOVA, KESTREL, VOLT) följer en racinglinje med en
  hastighetsprofil, kör om varandra och dig, och har ett lätt gummiband så att loppet hålls ihop.
- Varje varv har mållinjen och tre checkpoint-bågar. Varje båge ger mer tid på checkpoint-klockan. Når den noll
  bryts loppet.
- 1, 3 eller 5 varv. Bästa varvtid per bana sparas i webbläsaren.

## Bilar

| Bil | Kännetecken |
|---|---|
| Grip | Högst grepp, snabbast genom svepande kurvor, laddar boost långsammast |
| Balanced | Allround |
| Drift King | Högst toppfart, lägst grepp, störst sladdvinkel och snabbast boostladdning |

Värdena finns i `CONFIG.cars` (acceleration, toppfart, grepp, sidoacceleration i drift, sladdvinkel, laddning, boost).

## Banor

Varje bana är en lista kontrollpunkter `[x, z, höjd]` i `CONFIG.tracks` som blir en sluten `CatmullRomCurve3`.
`bridges` och `tunnels` anger delar av varvet (0–1) som blir bro respektive tunnel. Temat (himmel, sol, dimma,
mark, räckenas neonfärg, kantstenar, lyktor, rekvisita, grepp) ligger i samma post.

| Bana | Längd | Tema |
|---|---|---|
| Sunset Coast | 2,9 km | Kustväg i solnedgång: tallar, klippblock, havsbro, tunnel genom berget |
| Neon City | 3,0 km | Neonstad om natten: rätvinkliga hörn, viadukt, underfart, skyskrapor med upplysta fönster |
| Frost Pass | 3,1 km | Snöigt bergspass: serpentiner, bro över en ravin, tunnel, snöfall, lite lägre grepp |

En ny bana: lägg till en post i `CONFIG.tracks` och en rad i `TEXT.en.tracks` och `TEXT.sv.tracks`. Håll
kontrollpunkterna så att vägen aldrig kommer närmare sig själv än ~90 m och kurvradien är minst ~22 m.

## Hur det är byggt

- three.js r160 från jsDelivr (importmap), bloom med `UnrealBloomPass`. Inga bild- eller ljudfiler.
- Koden är uppdelad i CONFIG, TEXT, AUDIO, ASSETS, TRACK, CAR MODEL, CAR_PHYSICS, AI_RACERS, FX, INPUT, UI,
  GAME, CAMERA och LOOP.
- **TRACK** samplar kurvan var ~2 m: position, riktning, kurvatur, lutning, bro-/tunnelvikt, racinglinje och
  AI-hastighetsprofil. Vägbana, kantstenar, vägren, slänter, räcken med neonlist, brodäck och tunnlar sveps längs
  samplen. Marken följer vägens höjd nära vägen och blir kullar, sjöar och hav längre bort.
- **CAR_PHYSICS**: bilen rör sig fritt i XZ-planet med färdriktning och sladdvinkel; höjd, vägkant och räcken fås
  genom projektion mot banans spline. Grepp-läge begränsar sidoaccelerationen, drift-läge ställer upp en
  sladdvinkel och svänger snävare.
- Bilarna är byggda av primitiver: extruderad sidoprofil, kupé, spoiler, hjul som rullar och svänger,
  strålkastare, bromsljus, neonlist, underglöd och avgasflammor.
- **ASSETS**: canvastexturer för asfalt (linjer, slitage, sprickor), kantstenar, rutig mållinje, banderoll,
  reklamskyltar med påhittade märken och fönster.
- **AUDIO**: Web Audio. Motor (sågtand, fyrkant och triangel genom distorsion och lågpassfilter, tonhöjd efter
  varvtal och växel), däckskrik (bandpassat brus), skrap, vind, turbo och dumpventil, nedräkningspip,
  checkpoint-plipp och en synthwave-loop.
- Spellogiken går i `tick(dt)` med `dt` begränsat till 1/20 s. Timers räknas i speltid.
  `window.__game.step(n)` stegar spelet utan att vänta i realtid.

## Test

```bash
node apex-drift/test/play.js            # THREE_DIR=<node_modules/three> om CDN:en inte nås, SHOTS=1 för skärmdumpar
```

Testet kontrollerar startskärm och språk, nedräkning, gas, styrning, drift med turbo, boost, räcken, återställning,
paus, checkpoint-tid och tidsslut. Det kör sedan ett helt lopp på 3 varv på varje bana med autopilot genom
spelets riktiga kontroller och kontrollerar mål, resultat, AI-tempo och sparat varvrekord. Till sist provas
pekkontrollerna och HUD-layouten i 390×844, 844×390 och 360×780, och testet failar på konsolfel.
