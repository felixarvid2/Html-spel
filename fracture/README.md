# FRACTURE

![Skärmdump från FRACTURE](docs/screenshot.jpg)

Ett snabbt 3D-arkadspel där hela världen ritas matematiskt: en fragment-shader **ray-marchar** signed distance
functions (SDF). Det finns inga meshar för banan, faror, ringar, portaler eller bakgrund. Allt är mjuk, glänsande
SDF-geometri med neonkanter, dimma och glöd.

Du styr en energikärna över svävande plattformar i en sprucken dimension. Du samlar energiskärvor, flyger genom
guldringar, undviker magentafärgade faror och når portalen i slutet av varje sektor. Det finns fem sektorer, och
varje ny är snabbare och svårare.

Spelet är på engelska som standard. Svenska väljs med länken på startskärmen, under Inställningar, med tangenten
**L** eller med `?lang=sv`. Valet sparas i webbläsaren. All text ligger i tabellen `TEXT` (`en` och `sv`).

Hela spelet är en enda HTML-fil, `index.html` (ca 115 kB). Three.js r160 hämtas från jsDelivr via en importmap och
används bara för WebGL 2-kontexten, render targets och helskärms-quaden. Ljuden syntetiseras med Web Audio. Inga
andra filer laddas.

## Starta

- **Enklast:** öppna `index.html` i Chrome, Edge, Firefox eller Safari (WebGL 2 krävs).
- **Lokal server** (krävs för att testa från en mobil i samma nätverk): `npx http-server fracture` och öppna
  `http://<datorns-ip>:8080`.

Första gången behövs internet för three.js.

## Så spelar du

Kärnan rör sig framåt av sig själv. Du styr i sidled, ändrar farten, hoppar över glapp och rusar genom faror.

| Sak | Utseende | Effekt |
|---|---|---|
| Energiskärva | Cyan kristall | 100 poäng × kedja (upp till ×5 om du tar dem tätt) och +9 energi |
| Guldring | Gyllene ring över ett glapp | +300 poäng och +30 energi om du hoppar genom den |
| Fara | Magenta/orange och taggig | Tar en sköld |
| Glapp | Tomrum mellan plattformar | Ett fall tar en sköld och du börjar om på senaste plattformen |
| Portal | Stor violett virvel | Sektorn är klar: +1000 och +250 per sköld, en sköld tillbaka |

Faror:

- **Taggklot**: glider i sidled. Gå runt dem eller hoppa över dem.
- **Svepbalk**: roterar från en stolpe vid kanten. Hoppa över balken.
- **Krossare**: slår ned i en fil i taget. Välj den andra filen eller mitten. De glöder orange strax innan de slår.
- **Väktare**: en oktaeder som följer dig i sidled, men långsammare än du. Styr undan eller rusa igenom.

Du har tre sköldar. När den sista går förlorad är rundan slut. Rekordet sparas i webbläsaren (`localStorage`).

## Styrning

| Tangentbord | Pekskärm | Gör |
|---|---|---|
| A / D, ← / → | Styrspak åt vänster/höger | Styr |
| W / ↑ | Styrspak uppåt | Öka farten (+30 %) |
| S / ↓ | Styrspak nedåt | Bromsa (−25 %) |
| Mellanslag | HOPP | Hoppa. Håll in för högre hopp. |
| Shift / E | RUSA | Rusning: kort fartökning som svävar och går igenom faror. Kostar 34 energi. |
| Esc / P | Pausknappen uppe till höger | Paus |
| M | – | Ljud av/på |
| L | – | Byt språk (engelska/svenska) |
| Enter | – | Starta från titelskärmen |

Mus och penna fungerar på pekkontrollerna, eftersom allt bygger på Pointer Events.

### Mobil

- **Styrspaken** dyker upp där tummen landar i vänstra delen av skärmen och följer med om fingret glider utanför
  zonen (pointer capture). Den har en dödzon på 12 %. Lodrät axel styr farten först efter 35 % utslag, så att
  sidostyrning inte bromsar av misstag.
- **HOPP** och **RUSA** sitter till höger. Varje kontroll följer sitt eget `pointerId`, så du kan styra, hoppa och
  rusa samtidigt. Knapparna har tydlig nedtryckt-feedback och en kort vibration där det stöds.
- Inga sidrullningar, nyp-zoom, textmarkering eller långtrycksmenyer (`touch-action: none`, `preventDefault` på
  `touchmove` och `gesturestart`).
- Kontrollerna placeras innanför safe areas (`env(safe-area-inset-*)`) och skalas med `vmin`.
- **Liggande läge** rekommenderas. **Stående läge** fungerar också: kameran lyfts, synfältet hålls brett nog i
  sidled, HUD:en flyttas till högerkolumnen och knapparna staplas.
- **Styrkänsligheten** ställs in under Inställningar.
- Spelet pausas när fliken döljs eller fönstret tappar fokus. Alla nedtryckta kontroller släpps då.

### Inställningar

Ljudeffekter, musik, grafikkvalitet (Auto/Låg/Medel/Hög), styrkänslighet, skärmskak och språk. De sparas i
`localStorage`.

## Sektorer

Banorna byggs deterministiskt i `LEVEL.build()` av en ordnad lista med bitar per sektor (`CONFIG.sections`). Samma
sektor ser därför alltid likadan ut och går att lära sig.

| Sektor (sv / en) | Fart | Nytt |
|---|---|---|
| 1 Brottet / The Break | 11 | Skärvor, glapp, taggklot, trappsteg, första ringen |
| 2 Ringarna / The Rings | 12,5 | Tunnel av spruckna ringar, svepbalkar, fler ringar |
| 3 Krossverket / The Crushworks | 13,5 | Krossare och rörliga plattformar |
| 4 Vridtunneln / The Twist | 14,5 | Vriden tunnel, väktare, smala plattformar, vägval |
| 5 Kärnan / The Core | 15,5 | Allt blandat |

Bitar (nycklar i `chunks`):

| Bit | Innehåll |
|---|---|
| `run` | Lång plattform med skärvor i slingrande linje |
| `gap` | Glapp (ibland med höjdskillnad) och skärvor längs hoppbågen |
| `steps` | Tre korta plattformar som stiger 0,8 per steg |
| `gateGap` | Längre glapp med en guldring vid hoppets topp |
| `orbs1`, `orbs2` | Plattform med 2 eller 3 glidande taggklot |
| `sweep` | Plattform med svepbalk |
| `crush`, `crush2` | 2 eller 3 krossare i växlande filer |
| `mover` | Rörlig plattform mellan två fasta |
| `sentinel`, `sentinel2` | En eller två väktare |
| `narrow` | Tre smala plattformar i sicksack |
| `split` | Två parallella spår, det ena med fara och det andra med skärvor |

Rättvisa: varje glapp räknas fram ur hoppfysiken (`gap(k) = k · fart · lufttid`, högst 0,46). Det går alltså att
klara även när man bromsar. Varje fara lämnar en fri fil eller går att hoppa över, och väktare och klot rör sig
långsammare i sidled än spelaren. Testet kör alla fem sektorerna på autopilot utan ett enda fall.

## Teknik

### Rendering

```
uniforms (från JS) ─► fs-scene: ray march + ljus ─► rtScene (adaptiv upplösning, alfa = glödmask)
                                                    ├─► fs-bright ─► fs-blur ×4 (1/4 upplösning) ─► bloom
                                                    └─► fs-composite: bloom, vinjett, skadeblixt, fartlinjer, vit övertoning ─► skärm
```

- **`fs-sdflib`**: återanvändbara SDF-funktioner utan kunskap om scenen. Primitiver: `sdSphere`, `sdBox`,
  `sdRoundBox`, `sdTorus`/`sdTorusZ`, `sdCylinder`, `sdCapsule`, `sdPlane`, `sdBoundedPlane`, `sdOctahedron`.
  Operatorer: `opUnion`, `opSubtract`, `opIntersect` och mjuka varianter (`opSmooth*`). Domänoperatorer:
  `opRep`, `opRep1`, `opRepLim`, `opPolarRep`, `opTwistY`, `opTwistZ`, `opBendX`, `dispWaves`. Dessutom brus och
  stråltester (`rayBox`, `raySphere`).
- **`fs-scene`**: scenens sammansättning, med en funktion per objektfamilj (`sdShard`, `sdHazard`, `sdGate`,
  `sdPortal`, `sdCore`/`sdRing` för spelaren, `sdTunnel`, `sdSpires`). `map()` slår ihop dem och returnerar
  (avstånd, material). En ny objekttyp kräver en ny `sd*`-funktion, en rad i `map()` och en gren i `shade()`.
  Ray marchern behöver inte ändras.
- **Ray marchern** (`main`): en kamerastråle per pixel, sphere tracing med `STEPS` steg och avståndsberoende
  träffgräns. Den stoppar vid `MAX_DIST`. Normaler tas fram med fyra-punkts tetraederdifferenser. Missar ger en
  procedurell himmel med nebulosa, stjärnor och en avlägsen stjärna med ring.
- **Culling per pixel**: innan marchen testas strålen mot varje objekts AABB eller omslutande sfär, och resultatet
  blir bitmasker. `map()` hoppar över objekt som strålen inte kan träffa, så de flesta pixlar utvärderar bara ett
  par objekt. Skuggstrålar bygger egna masker.
- **Ljus och material**: diffust ljus (nyckel- och fyllnadsljus samt halvklotsambient), Blinn-Phong-glans, AO med
  3–5 sampel, mjuka skuggor (på Hög), fresnel-kantljus och billig reflektion av himlen. Plattformar har
  neonkanter, fältlinjer och färgvariation per platta och position. Dessutom finns emissiva material, glöd som
  ackumuleras under marchen runt skärvor, faror och ringar, kvadratisk avståndsdimma med himlens färg och
  magentadis i avgrunden. Analytiska blob-skuggor under spelare och faror gör hoppen lätta att läsa.
- **Genomskinliga effekter** ritas analytiskt efter marchen: portalens virvel, ringarnas hinna och partiklar (ett
  avstånd från strålen till varje punkt).
- **Tonmappning**: ACES-kurva och gamma i scenshadern. Alfakanalen bär en emissiv mask som bloompasset använder,
  så bara självlysande saker glöder.

### Kvalitetsnivåer

| Nivå | Steg | AO | Skuggor | Bloom | Upplösning (× skärmens px) | DPR-tak |
|---|---|---|---|---|---|---|
| Låg | 56 | – | blob | – | 0,32–0,6 | 1 |
| Medel | 80 | 3 sampel | blob | ja | 0,42–0,8 | 1,5 |
| Hög | 110 | 5 sampel | mjuka | ja | 0,5–1,0 | 2 |

Auto väljer Medel på pekenheter och små skärmar, annars Hög. Inom nivån justeras upplösningen var 1,5 sekund mot
cirka 60 fps (`RENDER.adapt`). Nivåbyte kompilerar om shadern med andra `#define`. Om grafikkontexten förloras
pausas spelet och en knapp för omladdning visas.

### Spellogik och kollisioner

Spellogiken i JS är den enda källan till sanning. `LEVEL.build()` skapar plattformar, skärvor, faror, ringar och
portal som vanliga objekt. `WORLD.update()` animerar dem från sektorns speltid: rörliga plattformar, klotens och
krossarnas cykler, svepbalkens vinkel och väktarnas jakt. Varje bildruta kopierar `uploadWorld()` de objekt som
ligger inom ritavståndet till uniform-arrayer (`uPlatA/B`, `uShard`, `uHazA/B`, `uGate`, `uPortal`, `uPlayer`,
`uSpark`). Shadern animerar aldrig spelobjekt själv. Den ritar exakt de positioner som kollisionerna använder.
Samma koordinatsystem gäller överallt: +X höger, +Y upp, +Z framåt längs banan.

Kollisionerna är analytiska i JS och läser aldrig pixlar från GPU:n:

| Objekt | Synlig form | Kollisionsform |
|---|---|---|
| Plattform | Rundad låda (radie 0,28) | Låda, med landning ovanifrån och 0,55 steghjälp. Framsidor studsar tillbaka, sidor knuffar ut. |
| Spelare | Klot och ring | Sfär, r = 0,45 (0,38 mot faror för att vara förlåtande) |
| Taggklot | Klot med 14 taggar | Sfär med klotets radie. Taggspetsarna är bara visuella. |
| Svepbalk | Stolpe, balk och tung ände | Kapsel, sfär och lodrät stolpe |
| Krossare | Räfflad rundad låda | Låda mot sfär |
| Väktare | Oktaeder och ring | Sfär (0,8 × storlek) |
| Skärva | Oktaeder som guppar 0,12 | Sfär, r = 0,7. Guppet ignoreras. |
| Ring och portal | Torus | Passage genom planet inom radien. Ringen själv är inte solid. |

Spelkänslan kommer från coyote time (0,11 s), hoppbuffert (0,14 s), variabel hopphöjd, hit-stop vid träff,
trauma-baserat skärmskak (kan stängas av), squash och stretch, FOV som vidgas med farten och vid rusning, kamerarull
vid styrning och kromatisk aberration vid skada.

### Kodens delar

En `<script type="module">` delad i `CONFIG`, `TEXT`, `SETTINGS`, `AUDIO`, `LEVEL`, `WORLD`, `PLAYER`, `FX`, `CAM`,
`INPUT`/`TOUCH`/`AUTO`, `RENDER`, `uploadWorld`, `UI`, `GAME` och `LOOP`. Shaderkoden ligger i
`<script type="x-shader/...">`-taggar. All logik körs i `tick(dt)` med dt begränsad till 1/20 s. Timers räknar
speltid. Titel- och vinstskärmen visar en tyst demo som spelas av autopiloten.

Felsöknings-API: `window.__game` med `step(n, dt)`, `setLoop(on)`, `renderOnce()` och alla moduler.

## Tester

```
node fracture/test/play.js
```

Testet spelar med Playwright och SwiftShader och kontrollerar:

- titel, start, insamling, paus och fortsättning, skada från fara, rusning genom fara, fall och återuppståndelse;
- piltangenter, mellanslag och Esc, och att engelska är standard och L byter till svenska;
- en full genomspelning av alla fem sektorerna på autopilot utan fall, med vinstskärm och sparat rekord;
- game over och omstart, att bilden faktiskt ritas, att shadern kompilerar på alla tre nivåerna och att ljudet
  startar vid klick;
- för 844×390, 390×844 och 667×375 med touch: att kontrollerna syns, ryms och går att träffa, att tryckytorna är
  minst 44 px och att HUD:en inte överlappar;
- två samtidiga fingrar via CDP (styrspak åt höger och HOPP), att kontrollerna nollställs när fingrarna släpper
  och att pausknappen fungerar;
- att det inte finns några konsolfel.

`SHOTS=1` sparar skärmdumpar i `fracture/test/out/`. Utan internet: installera `three@0.160.0` med npm och kör med
`THREE_DIR=.../node_modules/three`.

## Kända begränsningar

- Prestandan är bara mätt i SwiftShader (mjukvarurendering i molnmiljön). Där går det långsamt, så den adaptiva
  upplösningen är inte provad på riktiga mobiler. Börja med **Låg** på svaga telefoner.
- Kollisionsformerna är enklare än de synliga formerna. Taggspetsar, rundade plattformskanter och skärvornas
  gupp räknas inte med (se tabellen).
- Högst 12 plattformar, 16 skärvor, 8 faror och 3 ringar skickas till shadern åt gången. Objekt längre bort
  dyker upp i dimman när de kommer inom gränsen.
