# Signal Lost

![Skärmdump från Signal Lost](docs/screenshot.jpg)

| | |
|---|---|
| ![Varelsen står framför sändarmasten, skärmkanterna blir röda under jakten](docs/hunt.jpg) | ![Startskärmen med instruktioner och knappen Enter the forest](docs/title.jpg) |
| Jakt: varelsen i ficklampans sken | Startskärmen |

Ett spänt skräck- och spaningspussel i förstaperson. Det är natt i en dimmig granskog runt en övergiven
relästation. Du har en ficklampa och en handhållen signalmätare. Tre störsändare pulserar någonstans i mörkret,
och du ska hitta och stänga av dem. Samtidigt rör sig något skuggliknande mellan träden som dras till ljud och
starkt ljus.

Hela spelet är en enda HTML-fil, `index.html` (ca 80 kB). Three.js r160 laddas från jsDelivr via en importmap,
så spelet behöver internet första gången. Inga andra filer används: geometrin byggs av primitiver, texturerna
ritas på canvas (betong, rostig metall, skogsmark, stängselnät, oscilloskopet) och alla ljud syntetiseras med
Web Audio.

Designen bygger på ett designdokument och tre konceptbilder: sändarmast i rött fackverk, betonghus med lysrör,
stängsel, teal dimma och en signalmätare med grön oscilloskopkurva.

**Använd hörlurar.** Signalpipet panoreras åt det håll sändaren ligger.

Spelet är på engelska som standard. Svenska väljs med knappen **SV**, länken på startskärmen, tangenten `L` eller
`?lang=sv` i adressen. Valet sparas i webbläsaren.

## Starta

- Öppna `index.html` i Chrome, Edge eller Firefox.
- Eller via en lokal webbserver: `npx http-server signal-lost` och gå till `http://localhost:8080`.

## Så spelar du

1. Du börjar vid relästationen. Ta dig ut genom grinden i söder eller hålet i stängslet i norr.
2. Lyssna på signalmätaren. Pipet går snabbare och ljusare ju närmare du är och ju rakare du **tittar** mot
   närmaste aktiva sändare. Vrid dig runt tills det piper som snabbast och gå dit. Oscilloskopet och värdet
   `SIG` visar samma sak.
3. Vid sändaren ställer du dig framför reläskåpet och **håller E i två sekunder**. Släpper du börjar du om.
4. När strömmen bryts smäller det, och varelsen hör smällen. Gå därifrån.
5. När alla tre är avstängda har du vunnit. Sändarna får nya platser varje runda.

### Varelsen

- Den **hör** dina steg på upp till 15 m när du går, men bara 3 m när du smyger. Står du still hör den dig
  knappt. Att hålla E surrar och hörs på 8 m.
- Den **ser** din ficklampa på ungefär 13 m. Lyser du rakt på den i ungefär en sekund jagar den dig direkt.
- När den letar eller jagar mullrar det i basen, ficklampan flimrar och kanterna på skärmen blir röda.
- Om du blir jagad: släck lampan och smyg åt sidan. Efter drygt två sekunder utan spår går den till där den
  senast såg dig och letar där.
- Den kan bara ta dig när den jagar. Krockar du med den startar jakten med ett skrik, och du har knappt en
  sekund på dig att fly.
- För varje avstängd sändare blir den lite snabbare när den jagar.

## Styrning

| Indata | Gör |
|---|---|
| WASD | Gå |
| Mus (klicka i spelet för musstyrning) | Titta |
| Musdrag utan pointer lock | Titta |
| Piltangenter | Upp/ned går, vänster/höger vrider |
| Shift (håll) | Smyg: tystare, långsammare och lägre |
| F | Ficklampa av/på |
| E eller mellanslag (håll) | Stäng av en störsändare |
| M | Ljud av/på |
| L | Engelska/svenska |
| Esc | Paus |
| R | Börja om efter vinst eller förlust |

På pekskärm går du med vänster tumme och tittar med höger. Knapparna till höger är **HÅLL E**, **LAMPA** och
**SMYG** (smyg slås av och på).

## Kod

En `<script type="module">` delad i avsnitt:

| Avsnitt | Innehåll |
|---|---|
| CONFIG | Dimma, ficklampa, gång- och smyghastighet, antal sändare, avstånd, varelsens hörsel, syn och fart |
| AUDIO | Web Audio: vind (lågpassat brus med byar), radiostörning och sprak som följer signal och fara, riktat signalpip med stereopanorering, fotsteg för gång och smyg, sub-basmuller, elektriskt brum nära sändare, skrik, stön, avstängningssmäll och hjärtslag under jakt |
| ASSETS | Canvas-texturer (skogsmark, betong, rostig metall, mossig sten, stängselnät, glöd, dimma), material och geometrier (granar av staplade koner med taggiga kanter, stenar) |
| WORLD | Relästationen, tre sändare med fackverkstorn, reläskåp och lampor, skog och stenar på slumpade platser, kollision (cirklar och lådor i ett rutnät), dimslöjor och gnistor. Här finns också ficklampan (SpotLight med fördröjd riktning, skuggor och en ljuskägla i dimman) och signalmätaren (3D-modell i handen med ett oscilloskop som ritas på canvas varje bildruta). |
| PLAYER | Förstapersonsrörelse, kollision, kameragungning, fotsteg och skakning |
| THREAT | Varelsen: patrullerar, letar, jagar. Har en uppmärksamhetsmätare som fylls av ljud och ljus. |
| INPUT | Tangentbord, pointer lock, musdrag och pekskärm (joystick, titta, knappar) |
| TEXT | All text i spelet i en tabell `TEXT = { en, sv }` som läses med `T(nyckel)`. Statisk text i HTML har `data-t`. |
| UI | HUD, meddelanden, röd fara-vinjett, filmbrus, skärmar och språkbyte |
| GAME | Tillstånd (titel, spel, paus, dör, vunnen), signalstyrka, interaktion, avstängning, vinst och förlust |
| LOOP | `tick(dt)` med klampad delta-tid (max 1/20 s), spelets timers och rendering |

Signalstyrkan för en sändare är `närhet × (0,2 + 0,8 × sikte³)`, där `närhet = (1 − avstånd/75)^1,4` och
`sikte = (cos(vinkel) + 1)/2`. Mätaren visar den starkaste aktiva sändaren. Pipintervallet går från 1,5 s ned
till 0,1 s.

Felsöknings-API: `window.__game` med `GAME`, `WORLD`, `PLAYER`, `THREAT`, `FLASH` med flera, och
`step(n, dt)` som stegar simuleringen utan att vänta på realtid. `GAME.begin(seed)` startar en runda med givna
sändarpositioner.

## Tester

`test/play.js` spelar igenom spelet med Playwright via `window.__game`. Testet kontrollerar:

- att engelska är standard, att svenska går att välja med knappen och `L`, och att valet sparas;
- styrning, smyg och kollision;
- ficklampan;
- att signalen är riktad och att pipet blir snabbare nära;
- att det går att gå ut från stationen och stänga av alla tre sändare (släpper man E nollställs det);
- vinstskärmen (texten på båda språken) och att positionerna slumpas om;
- varelsen: smyger man i mörker märks man inte, fotsteg hörs, ljus på den ger jakt, i mörker tappar den spåret,
  och den kan ta en.

```
node signal-lost/test/play.js
```

Utan internet: installera `three@0.160.0` med npm och peka ut den med `THREE_DIR=.../node_modules/three`.
