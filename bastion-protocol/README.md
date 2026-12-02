# Bastion Protocol

![Skärmdump från Bastion Protocol](docs/screenshot.jpg)

Ett taktiskt tower defense-spel i 3D. Spelet utspelar sig på en svävande ö av basalt och kristall i ett dimmigt, mörkblått landskap. Vågor av glödande geometriska fiender (drönare, stridsspetsar, tunga kuber och Monoliter) följer en upphöjd energibana mot kärnan. Du bygger och uppgraderar torn på byggplattorna längs vägen.

Hela spelet ligger i en enda HTML-fil, `index.html` (ca 100 kB). Three.js r160 laddas från ett CDN (jsDelivr) via en importmap, så första laddningen kräver internet. Inga andra externa filer används: geometrin byggs av three.js-primitiver, texturerna ritas på canvas (basalt, hexmönstrad energibana, rutnät på plattorna, moln och himmel) och alla ljud syntetiseras med Web Audio.

Spelet bygger på designdokumentet *Bastion Protocol* och dess konceptbild.

Texten i spelet är på engelska som standard. Svenska väljer du med knappen **SV**, länken *Spela på svenska* på startskärmen, tangenten `L` eller `?lang=sv` i adressen. Valet sparas i webbläsaren.

## Starta

- **Enklast:** öppna `index.html` i Chrome, Edge eller Firefox.
- **Eller via en lokal webbserver:** kör `npx http-server bastion-protocol` och gå till `http://localhost:8080`.

## Så spelar du

Håll kärnan vid liv genom tio vågor. Varje besegrad fiende ger energi, och varje ny våg ger en vågbonus. När en våg har kommit ut börjar en nedräkning till nästa. Startar du nästa våg i förtid får du bonusenergi för sekunderna som var kvar. Efter våg 10 kan du fortsätta i **oändligt läge**, där vågorna fortsätter att växa och rustningen ökar.

| Torn | Kostnad | Gör |
|---|---|---|
| **Pulstorn** / Pulse Tower (cyan) | 50 | Skjuter snabba energiprojektiler mot ett mål. Svagt mot rustning. |
| **Bågtorn** / Arc Tower (violett) | 80 | Skickar en kedjeblixt som hoppar mellan 3 fiender (4 på nivå 3) och saktar ner dem. |
| **Artilleri** / Artillery (bärnsten) | 110 | Skjuter en plasmagranat i en båge. Nedslaget ger en chockvåg med områdesskada. |

Varje torn kan uppgraderas två gånger. Uppgraderingen höjer skada, räckvidd och eldhastighet, och tornet får en ny geometrisk detalj (ring, fenor, dubbelpipa, kristall). Säljer du ett torn får du tillbaka 70 % av det du har betalat. Tornet siktar som standard på fienden som har kommit längst, men du kan byta till den närmaste eller den starkaste.

**EMP-puls:** lamslår alla fiender i 2,5 sekunder och gör lite skada på dem. Den laddas om på 40 sekunder.

| Fiende | Egenskap |
|---|---|
| Drönare | Medelsnabb och svävar. |
| Stridsspets | Snabb men skör. |
| Tung kub | Långsam och har rustning (varje träff minskas med 4). |
| Monolit | Boss med mycket hälsa och tung rustning. Tar 8 av kärnans 20 hälsa om den når fram. |

Spelet sparar ditt bästa resultat (våg) i webbläsaren (localStorage).

## Styrning

| Indata | Gör |
|---|---|
| Klicka/tryck på en platta, sedan på ett torn i byggmenyn | Bygg |
| `1` `2` `3`, sedan klick på en platta | Bygg pulstorn / bågtorn / artilleri |
| Klicka på ett torn | Välj tornet och visa uppgraderingspanelen |
| `U` / `X` / `T` | Uppgradera / sälj / byt mål för valt torn |
| `Mellanslag` | Starta nästa våg (i förtid ger det bonus) |
| `E` | EMP-puls |
| `F` | 1× / 2× spelhastighet |
| `P` eller `Esc` | Paus (`Esc` avmarkerar först) |
| `M` | Ljud av/på |
| `L` | Byt språk (engelska/svenska) |
| `WASD` / piltangenter, högerdrag eller vänsterdrag | Panorera |
| Scrollhjul, `+` / `-`, nyp med två fingrar | Zooma |
| `H` | Återställ kameran |

På en pekskärm drar du med ett finger för att panorera och nyper för att zooma. I stående läge vrids kameran så att banan går uppåt mot kärnan.

## Kod

En `<script type="module">` uppdelad i avsnitt:

| Avsnitt | Innehåll |
|---|---|
| TEXT | All text i spelet, `en` och `sv`, läses med `T(key)` |
| CONFIG | Balans: startenergi, kärnans hälsa, torn per nivå, fiender, hälsokurva, vågor och kartan |
| AUDIO | Syntljud för laser, elchock, utskjutning, explosion, mynt, varning, bygga/uppgradera/sälja, EMP och en låg ambiens |
| ASSETS | Canvastexturer, delade material (metall, glöd, kristall) och geometrier |
| MAP | Banan spåras från `S` till `N`, får rundade hörn och samplas jämnt. Här byggs ön, klipporna, energibanan, plattorna, kärnan, startporten och molnen. |
| TOWERS | Tornmodeller med delar per nivå, målval, vridning, rekyl och skott |
| ENEMIES | Fiendemodeller, rörelse längs banan med sidoförskjutning, inbromsning, lamslagning, hälsomätare och död |
| FX | Partiklar (Points med ringbuffert), splitter (InstancedMesh), projektiler, granater, blixtar, chockvågor och ljusblixtar |
| CAMERA | Vinklad perspektivkamera med panorering, zoom och skärmskak (trauma) |
| INPUT | Raycasting mot plattorna, mus, pekskärm och tangenter |
| UI | HUD, byggmeny, tornpanel, vågknapp, räckviddsring och flytande text |
| GAME / LOOP | Vågor, ekonomi, vinst/förlust, `tick(dt)` med klampad dt, paus och 2× |

### Kartan

Kartan ligger i `CONFIG.map` som en lista med strängar:

| Tecken | Betydelse |
|---|---|
| ` ` | Tomrum (ön tar slut) |
| `.` | Basalt |
| `=` | Energibana |
| `S` | Banans start (fienderna kommer från tomrummet utanför) |
| `N` | Kärnan (banans slut) |
| `B` | Byggplatta |
| `r` | Klippblock med kristaller |

Banan måste vara en obruten kedja av `=` från `S` till `N`. Vågorna anges som `[typ, antal, sekunder mellan, start]` i `CONFIG.waves`.

## Tester

`test/play.js` kör spelet i Playwright. Testet kontrollerar följande:

- att raycasting träffar alla plattor;
- att engelska är standard och att svenska går att välja med `L`, länken och `?lang=sv`;
- att det går att bygga med riktiga musklick, med byggkorten och med tangenterna;
- att uppgradering och försäljning fungerar via panelen;
- att en byggstrategi klarar alla tio vågor (med tidig vågstart);
- att oändligt läge startar;
- att kärnan faller om man inte bygger några torn;
- att paus, 2× och EMP fungerar.

Testet använder felsöknings-API:t `window.__game`, där `step(n)` stegar simuleringen utan att vänta på realtid. Med `SHOTS=<mapp>` sparar testet skärmdumpar i 1280×720 och 390×844 och kontrollerar att mobilknapparna är minst 44 px.

```
node bastion-protocol/test/play.js
```

Utan internet: installera `three@0.160.0` med npm och peka ut den med `THREE_DIR=.../node_modules/three`.
