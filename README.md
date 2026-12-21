# Html-spel

En samling webbläsarspel, där varje spel ryms i en enda HTML-fil. Grafik, texturer, ljud och musik skapas i
koden när spelet startar, så det finns inga bild- eller ljudfiler att ladda ner och inget att installera eller
bygga. Bibliotek som three.js hämtas från en CDN med fast version.

Spela genom att öppna spelets `index.html` i Chrome, Edge eller Firefox. Spelen fungerar med tangentbord, mus
och pekskärm. Texten i spelen är på engelska som standard, med svenska som val.

## Webbplatsen

**[felixarvid2.github.io/Html-spel](https://felixarvid2.github.io/Html-spel/)** samlar alla spel på en sida.
Startsidan är [`index.html`](index.html) i repots rot och publiceras med GitHub Pages direkt från grenen `main`.

![Startsidan: utvalt spel med bildspel och en rad med alla spel](docs/site.jpg)

| | |
|---|---|
| ![Spelkorten med genre, beskrivning och Spela-knapp](docs/site-games.jpg) | Ett bildspel visar spelen ett i taget, nyast först. Under det finns ett kort per spel med genre, kort beskrivning och teknik. Håll muspekaren över ett kort så bläddrar det mellan spelets skärmdumpar. Filtrera på genre, eller tryck **Random** för ett slumpat spel. Har du sparat ett spel eller satt ett rekord syns det på kortet (spelen och sidan delar `localStorage` på GitHub Pages). Engelska är standard; svenska väljs med **SV**, tangenten `L` eller `?lang=sv`, och spelen öppnas då på samma språk. |

Under spelen finns **Projects** med program som inte körs i webbläsaren. Där ligger
[Nätlabb](https://github.com/felixarvid2/natlabb), ett skrivbordsprogram för Linux där man ritar ett nät som
sedan byggs på riktigt i Linux-kärnan. Kortet länkar till senaste `.deb`-paketet och till källkoden. Fler
projekt läggs till i `CONFIG.projects` och `TEXT.*.projects` i `index.html`.

![Projects-sektionen med Nätlabb](docs/site-projects.jpg)

Uppbyggnaden är lånad från spelportaler som itch.io och Poki: ett stort utvalt spel överst, enhetliga kort med
bild, titel, en mening om spelet och en tydlig Spela-knapp, och några få genrefilter i stället för en stor
sidopanel, eftersom samlingen är liten.

**Slå på GitHub Pages en gång:** Settings → Pages → Build and deployment → Source: *Deploy from a branch*,
Branch: `main`, mapp `/ (root)`. Filen `.nojekyll` gör att filerna publiceras som de är.

## Spel

| Spel | Vad det är | Teknik |
|---|---|---|
| [Lyktbäraren](lyktbararen/) (Lanternbearer) | Isometriskt 3D-pussel. Bär en lykta över svävande ruiner, tänd runpelarna, flytta block och väck sovande broar. Tre banor. | three.js r160, Web Audio |
| [Signal Lost](signal-lost/) | Skräck och spaning i förstaperson. Hitta tre störsändare i en mörk, dimmig skog med ficklampa och signalmätare, utan att väcka det som lyssnar. Använd hörlurar. | three.js r160, Web Audio |
| [FRACTURE](fracture/) | Snabbt arkadspel i 3D. Styr en energikärna över svävande plattformar, samla skärvor, undvik faror och nå portalen. Fem sektorer, pekkontroller för mobil. | Ray marching av SDF i en GLSL-shader (three.js r160 för kontexten), Web Audio |
| [Cinder & Brass](cinder-brass/) (Glöd & Mässing) | Turordningsbaserad taktik i 3D. Fienderna visar sin nästa attack på golvet; knuffa dem ner i avgrunden, in i pelare, fällor och varandra. Fem rum. | three.js r160, Web Audio |
| [Bastion Protocol](bastion-protocol/) | Tower defense i 3D på en svävande basaltö. Bygg och uppgradera tre sorters torn längs energibanan och skydda kärnan mot tio vågor av geometriska drönare, sedan oändligt läge. EMP-puls, 2× hastighet. | three.js r160 med bloom, canvastexturer, Web Audio |
| [Ashen Crown](ashen-crown/) (Askkronan) | Isometriskt action-rollspel. Tre klasser med egna förmågor, två vapen med sällsynthet och slumpade egenskaper, ett läger med uppdragsgivare, smed och alkemist, tre zoner med fyra fiendetyper och tre bossar. Sparas i webbläsaren. | three.js r160 med bloom och skuggor, canvastexturer, Web Audio med generativ musik |
| [Aether & Iron](aether-iron/) (Eter & Järn) | Isometriskt rollspel där ångteknik och magi krockar. Skapa en figur, prata dig fram med färdighetsprov, strid i realtid eller turordning, tillverka prylar och bomber, värva följeslagare och välj ett av fem slut. Två akter, åtta områden (kloaker, gjuteri, skog, luftdocka ovanför molnen), elva uppdrag, 26 fiendetyper med gift, brand och rankor och ett bestiarium, minikarta och världskarta med bakhåll, inställningar för ljud, grafik och gränssnitt, tips för nya spelare, tre sparplatser med bilder, framskriven dialog med en röst per person och pratbubblor över den som har något nytt att säga. | three.js r160 med bloom, färggradering, ljuskäglor, vattenskuggare, väder och partiklar, canvastexturer och porträtt, Web Audio med musik per område |
| [Apex Drift](apex-drift/) | Arkadracing i 3D i skymningen. Drifta genom kurvorna för att ladda boost, kör om fem AI-förare och slå checkpoint-klockan. Tre bilar, tre banor (kustväg i solnedgång, neonstad, snöigt bergspass) med broar och tunnlar, pekkontroller för mobil. | three.js r160 med bloom, banor sveps längs en CatmullRomCurve3, canvastexturer, Web Audio med motorljud och synthwave |

### Lyktbäraren

![Lyktbäraren, bana 1: lyktbäraren vid en runpelare](lyktbararen/docs/screenshot.jpg)

| | |
|---|---|
| ![Alla tre pelare tända och portalen öppen](lyktbararen/docs/portal.jpg) | ![Bana 2: ett runblock på en tryckplatta har väckt bron](lyktbararen/docs/bana2.jpg) |
| Bana 1: alla pelare tända, portalen är öppen | Bana 2: ett block på plattan har väckt bron |
| ![Bana 3: en svävande sten bär spelaren mellan öarna](lyktbararen/docs/bana3.jpg) | <img src="lyktbararen/docs/mobil.jpg" alt="Lyktbäraren på en mobil" width="200"> |
| Bana 3: en svävande sten fraktar spelaren | I mobilen styrs spelet med tryck |

Styrning, banornas uppbyggnad och tester finns i [spelets README](lyktbararen/README.md).

### Signal Lost

![Signal Lost: en sändarmast i dimman, reläskåpet och signalmätaren i handen](signal-lost/docs/screenshot.jpg)

| | |
|---|---|
| ![Varelsen står framför sändarmasten under en jakt](signal-lost/docs/hunt.jpg) | ![Startskärmen](signal-lost/docs/title.jpg) |
| Jakt: skärmkanterna blir röda | Startskärmen |

Styrning, hur varelsen beter sig och tester finns i [spelets README](signal-lost/README.md).

### FRACTURE

![FRACTURE, sektor 5: tunnel av spruckna ringar, en guldring och ett taggklot](fracture/docs/screenshot.jpg)

Hela världen ritas av en fragment-shader som ray-marchar signed distance functions. Styrning, sektorer, rendering
och kollisioner beskrivs i [spelets README](fracture/README.md).

### Cinder & Brass

![Cinder & Brass, rum 5: bågspirorna siktar och glödande rutor visar vart granaterna faller](cinder-brass/docs/screenshot.jpg)

| | |
|---|---|
| ![Mässingskroken vald: vita pilar visar var murbräckan hamnar](cinder-brass/docs/preview.jpg) | ![Rum 3 med pansrade kuber, spikfällor och pelare](cinder-brass/docs/bellows.jpg) |
| Förhandsvisning: vita pilar visar var målet hamnar | Rum 3: pansrade kuber måste knuffas in i något |
| ![Startskärmen](cinder-brass/docs/title.jpg) | <img src="cinder-brass/docs/mobile.jpg" alt="Cinder & Brass på en mobil" width="200"> |
| Startskärmen | På mobilen styrs spelet med tryck |

Regler, förmågor, rumskartor och tester finns i [spelets README](cinder-brass/README.md).

### Bastion Protocol

![Bastion Protocol: torn längs den lysande energibanan, artilleritornets räckvidd och kristallkärnan](bastion-protocol/docs/screenshot.jpg)

Torn, fiender, vågor, styrning och kartans uppbyggnad beskrivs i [spelets README](bastion-protocol/README.md).

### Ashen Crown

![Ashen Crown: Väktaren slåss mot askskelett i De sjunkna ruinerna](ashen-crown/docs/screenshot.jpg)

| | |
|---|---|
| ![Lägret med Elder Maren, smeden och alkemisten](ashen-crown/docs/camp.jpg) | ![Malgrith, den ihålige kungen, i Askcitadellet](ashen-crown/docs/boss-malgrith.jpg) |
| Lägret Fristaden | Slutbossen Malgrith |

Klasser, vapen, fiender, bossar, styrning och kartor beskrivs i [spelets README](ashen-crown/README.md).

### Aether & Iron

![Aether & Iron: spelaren och Seraphine på torget i Blackford i skymningen](aether-iron/docs/screenshot.jpg)

| | |
|---|---|
| ![Dialog med Professor Wren vid det nedskjutna luftskeppet](aether-iron/docs/dialogue.jpg) | ![Turbaserad strid mot urverksråttor i depån](aether-iron/docs/combat.jpg) |
| Dialog med färdighetsprov | Turbaserad strid med handlingspoäng |
| ![Understaden: kloaker med ljusschakt och lyktor](aether-iron/docs/undercity.jpg) | ![Luftdockan ovanför molnen med luftskeppet Sovereign](aether-iron/docs/skydock.jpg) |
| Akt II: understaden under Blackford | Akt II: luftdockan och *Sovereign* |

Figurskapande, Magi/Teknik-mätaren, strid, uppdrag, kartornas uppbyggnad och tester finns i
[spelets README](aether-iron/README.md).

### Apex Drift

![Apex Drift: drift genom en kurva på Sunset Coast med glödande däckspår](apex-drift/docs/screenshot.jpg)

| | |
|---|---|
| ![Neon City om natten](apex-drift/docs/city.jpg) | ![Frost Pass i snön](apex-drift/docs/frost.jpg) |
| Neon City | Frost Pass |

Styrning, bilar, banornas uppbyggnad och tester finns i [spelets README](apex-drift/README.md).

## Hur ett spel är byggt

- En mapp per spel med `index.html`, en `README.md`, skärmdumpar i `docs/` och ett test i `test/play.js`.
- Koden i `index.html` är uppdelad i delarna CONFIG, AUDIO, ASSETS, WORLD, PLAYER, INPUT, LOOP och UI.
- Spellogiken går i `tick(dt)` med begränsat tidssteg, och varje spel har ett felsöknings-API med `step(n)` så
  att testerna kan spela igenom alla banor utan att vänta i realtid.

## Lägga till ett nytt spel

1. Kopiera [mallen](.claude/skills/single-file-html-game/template.html) till en ny mapp, till exempel
   `mitt-spel/index.html`.
2. Följ [skillen för spel i en fil](.claude/skills/single-file-html-game/SKILL.md).
3. Skriv `test/play.js` som spelar igenom alla banor, och lägg till spelet i tabellen ovan.
4. Lägg till spelet på startsidan: en post i `CONFIG.games` och texterna i `TEXT.en.games` och `TEXT.sv.games` i
   [`index.html`](index.html). `node test/site.js` fallerar om en spelmapp saknas där.

## Tester

Testerna använder Playwright och Chromium:

```bash
node lyktbararen/test/play.js
node signal-lost/test/play.js
node fracture/test/play.js
node cinder-brass/test/play.js
node bastion-protocol/test/play.js
node ashen-crown/test/play.js
node aether-iron/test/play.js
node apex-drift/test/play.js
node test/site.js          # startsidan
```

Om CDN:en inte går att nå, peka `THREE_DIR` på en lokal `node_modules/three`.

## Skills för Claude Code

[`.claude/skills/`](.claude/skills/) innehåller skills för den här sortens projekt: hur ett spel i en enda fil
byggs, ljud och musik med Web Audio, procedurella texturer, testning med Playwright, fällor i three.js och
publicering som Claude-artifakt. Där finns också skills hämtade från GitHub. Se
[översikten](.claude/skills/README.md) för källor och licenser.
