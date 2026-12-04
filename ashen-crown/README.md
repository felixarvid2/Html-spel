# Ashen Crown

![Ashen Crown: Väktaren slåss mot askskelett i De sjunkna ruinerna](docs/screenshot.jpg)

Ett isometriskt action-rollspel i 3D, i en mörk fantasyvärld. Askkronan, som höll mörkret borta, har krossats i tre
skärvor. Varje skärva vaktas av en förvriden väktare. Från lägret Fristaden vandrar du genom Skogsvägen, De sjunkna
ruinerna och Askcitadellet, besegrar de tre bossarna och för hem skärvorna.

Hela spelet ligger i en enda HTML-fil, `index.html` (ca 250 kB). Three.js r160 laddas från jsDelivr via en importmap,
så första laddningen kräver internet. Inga andra filer används. Modellerna byggs av three.js-primitiver, och
texturerna (mossa, bark, sten, basalt med glödande sprickor, vatten, lava, portalvirvlar) ritas på canvas. Allt ljud
syntetiseras med Web Audio: slag, magi, steg, röster, vind och en generativ musik som blir intensivare i strid.

Spelet bygger på designdokumentet *Ashen Crown – isometriskt 3D action-RPG* och dess två konceptbilder.

Texten i spelet är på engelska som standard. Du byter till svenska med knappen **SV**, länken *Spela på svenska* på
startskärmen, tangenten `L` eller `?lang=sv` i adressen. Valet sparas i webbläsaren.

## Starta

- Öppna `index.html` i Chrome, Edge eller Firefox.
- Du kan också köra en lokal webbserver: `npx http-server ashen-crown` och gå till `http://localhost:8080`.

Spelet sparas automatiskt i webbläsaren (localStorage) vid zonbyten, köp, nivåer och uppdrag. På startskärmen kan
du sedan fortsätta med samma hjälte.

## Så spelar du

1. Välj en klass och tala med **Elder Maren** vid lägerelden. Hon ger dig första uppdraget, och portalen till
   Skogsvägen öppnas.
2. Slåss dig fram genom zonen, öppna kistor och plocka upp vapen. I slutet väntar zonens boss.
3. Bossen tappar en kronskärva. Bär den tillbaka till Elder Maren, så får du guld och nästa portal öppnas.
4. När alla tre skärvor är tillbaka förenas kronan i lägerelden, och du har vunnit.

Du får erfarenhet av varje besegrad fiende. Varje ny nivå höjer hälsa, kraft och resurs, och fyller på båda.
Dör du bär glöden dig tillbaka till lägret och du förlorar 15 % av ditt guld.

### Klasser

| Klass | Spelstil | 1 | 2 | 3 | Mellanslag |
|---|---|---|---|---|---|
| **Vanguard** (Väktare), 170 HP, uthållighet | Tung närstrid och försvar. Svärd och armborst. | *Cleave*: svep som slår tillbaka alla framför dig | *Iron Bulwark*: sköld, 70 % mindre skada i 4 s och reflekterar skada | *Seismic Slam*: hopp och markslag som bedövar | *Shield Bash*: rusning som bedövar |
| **Nightblade** (Skuggjägare), 125 HP, energi | Snabb hybrid med kritiska träffar. Dolkar och långbåge. | *Shadow Strike*: blixtsnabbt bakom målet, säker kritisk träff | *Fan of Blades*: fem dolkar i en solfjäder som saktar ner | *Smoke Veil*: osynlig i 3 s, snabbare, nästa anfall förgiftar | *Roll*: rullning, går inte att träffa |
| **Arcanist** (Arkanist), 115 HP, mana | Distansmagi och områdeskontroll. Stav och svärd. | *Ember Lance*: genomborrande eldlans som sätter eld | *Frost Nova*: fryser fiender runt dig i 3 s | *Astral Meteor*: en meteor slår ner där du siktar | *Blink*: teleportera en kort bit |

### Vapen

Du bär två vapen och byter mellan dem med `Q`. Vapentyperna är svärd, stridsyxa, dubbla dolkar, långbåge, armborst
och arkanisk stav. Svärd, yxa och dolkar är närstridsvapen, bågar och stav skjuter. Staven har målsökande klot.

| Sällsynthet | Skada | Egenskaper |
|---|---|---|
| Vanlig (vit) | ×1 | inga |
| Sällsynt (blå) | ×1,18 | en slumpad: kritisk chans, eldskada, attackhastighet, livsstöld eller skada |
| Episk (guld) | ×1,38 | två slumpade |

I väskan (`I`) väljer du ett föremål och ser hur det står sig mot det du bär (DPS och räckvidd). Där kan du utrusta
det på plats 1 eller 2, eller skrota det för skrot.

### Lägret

| Person | Gör |
|---|---|
| **Elder Maren** | Ger och tar emot de tre huvuduppdragen. |
| **Brann the Smith** (smeden) | Uppgraderar vapen upp till +5 (+10 % skada per steg) för guld och skrot, säljer vapen och har ett sidouppdrag: krossa tre järngolemer och få hans bästa yxa. |
| **Ysolde the Alchemist** (alkemisten) | Fyller på hälsodrycker (högst 5, `H` dricker en, 42 % hälsa) och säljer elixir: +25 % skada, +14 rustning eller +20 % fart i 150 s. |

### Fiender och bossar

Fienderna patrullerar tills du kommer nära. Före varje attack visar de en röd varningsyta på marken, och ur den
kan du undvika anfallet med mellanslag.

| Fiende | Gör |
|---|---|
| Askskelett | Närstrid, snabbt och svagt. |
| Förvriden bågskytt | Håller avstånd och skjuter pilar. |
| Järngolem | Långsam, tålig. Slår i marken med en stor cirkel. |
| Skuggvålnad | Snabb, och teleporterar sig nära dig. |

| Boss | Zon | Attacker |
|---|---|---|
| **Thornwarden · Veyl** | Skogsvägen | Törnsvep i en bred kon, och rotutbrott i fem cirklar runt dig. |
| **Stoneguard · Orynfall** | De sjunkna ruinerna | Krossrusning längs en linje, och kristallpuls runt sig med kristallskärvor. |
| **Malgrith · the Hollow King** | Askcitadellet | Eldregn över arenan, och ett språng som slår ner där du står. |

Vid halv hälsa går bossen in i fas två. Den blir snabbare och kallar in hjälp. Om en boss eller ett träd står
mellan kameran och hjälten syns hjälten som en ljus siluett.

## Styrning

| Indata | Gör |
|---|---|
| `WASD` / piltangenter | Gå (siktet följer musen) |
| Vänsterklick | Gå dit, anfalla fiende, prata, öppna kista, ta portal; håll inne för att fortsätta gå |
| Högerklick / `Shift`+klick | Anfall dit du siktar |
| `1` `2` `3` | Klassens förmågor |
| `Mellanslag` | Undanmanöver |
| `Q` | Byt vapen |
| `H` | Hälsodryck |
| `E` | Interagera med det som är närmast |
| `I` | Väskan |
| Scrollhjul | Zooma |
| `M` / `N` | Ljud / musik av och på |
| `L` | Byt språk |
| `Esc` / `P` | Paus |

På en pekskärm trycker du där du vill gå eller på det du vill anfalla. Den runda knappen ⚔ anfaller närmaste
fiende framför dig. Förmågorna har egna knappar i raden längst ner.

## Kartorna

Zonerna ritas som textkartor i `MAPS` (en ruta är 2 × 2 meter). Teckenförklaring:

| Tecken | Betyder |
|---|---|
| `.` | avgrund (tom luft) |
| `#` `,` | stenväg, gräs |
| `T` `R` `W` | träd, sten, låg mur |
| `~` `=` | vatten eller lava, bro |
| `S` `E` | ingång (portal till lägret), utgångsportal efter bossen |
| `X` | bossens plats |
| `C` `P` `B` `Y` | kista, pelare, fyrfat, kristall |
| `k` `a` `g` `w` | askskelett, bågskytt, järngolem, skuggvålnad |
| `F` `1` `2` `3` | lägereld, Elder Maren, smeden, alkemisten (lägret) |
| `D` `U` `t` `4` `5` `6` | städ, kittel, tält, portaler till zon 1–3 (lägret) |

Varje zon har egen dimma, egna ljusfärger och egna partiklar. Skogen har eldflugor, ruinerna svävande stoft och
citadellet aska.

| | |
|---|---|
| ![Lägret med Elder Maren, smeden och alkemisten](docs/camp.jpg) | ![Skogsvägen](docs/forest.jpg) |
| Lägret Fristaden | Skogsvägen |
| ![Stoneguard Orynfall](docs/boss-orynfall.jpg) | ![Malgrith, den ihålige kungen](docs/boss-malgrith.jpg) |
| Orynfall i ruinerna (hjälten syns som siluett bakom bossen) | Malgrith i Askcitadellet |
| ![Väskan med jämförelse](docs/inventory.jpg) | <img src="docs/mobile.jpg" alt="Ashen Crown på en mobil" width="200"> |
| Väskan jämför ett episkt föremål med det du bär | På mobilen |

## Kodens delar

`index.html` är uppdelad i CONFIG (klasser, vapen, fiender, bossar, balans), TEXT (engelska och svenska), AUDIO,
ASSETS (canvastexturer, material, modeller), WORLD (kartor, ljus, vägsökning), ITEMS, PLAYER, COMBAT, SKILLS, PROJ,
LOOT, ENEMIES, BOSS, NPCS, QUESTS, INPUT, UI, DIALOG, SHOP, GAME och LOOP. Spellogiken körs i `tick(dt)` med ett
begränsat tidssteg. `window.__game` är ett felsöknings-API med `step(n)`, så att testet kan spela utan att vänta i
realtid. `?seed=N` ger samma slumpföljd varje gång.

## Test

```bash
node ashen-crown/test/play.js
SHOTS=/tmp/shots node ashen-crown/test/play.js       # sparar skärmdumpar i 1280×720 och 390×844
CLASSES=nightblade node ashen-crown/test/play.js     # boten spelar bara en klass
```

Testet öppnar spelet i Chromium (Playwright) och kontrollerar följande:

- att engelska är standard och att svenska går att välja
- klassvalet
- riktiga musklick som får hjälten att gå och öppnar dialogen med Elder Maren
- WASD, `Q`, `H` och en förmåga
- väskan: jämföra, utrusta och skrota
- smedjan och alkemisten
- portalen till skogen
- död och återuppståndelse
- paus
- sparning och *Continue* efter omladdning

Sedan spelar en bot hela spelet, alla tre zoner och bossar, med var och en av de tre klasserna. Med `SHOTS` kollas
också att mobil-HUD:ens knappar går att trycka på och inte överlappar. Testet misslyckas vid konsolfel. Om CDN:en
inte går att nå, peka `THREE_DIR` på en lokal `node_modules/three`.
