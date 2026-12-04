# Aether & Iron (Eter & Järn)

![Blackford i skymningen: spelaren och Seraphine på torget vid kugghjulsmonumentet](docs/screenshot.jpg)

Ett isometriskt rollspel i 3D där ångteknik och magi krockar. Luftskeppet *Meridian* skjuts ner över heden
väster om Blackford. En döende professor ger dig Jämviktskärnan (the Equilibrium Core), en mässingssfär som
både Mekanikergillet och Eterkonklaven vill ha. Ta reda på vem som sköt ner skeppet, välj sida och bestäm
vad som ska hända med kärnan.

Hela spelet ligger i en enda HTML-fil, `index.html` (ca 310 kB). Three.js r160 laddas från jsDelivr via en
importmap, så första laddningen kräver internet. Allt annat skapas i koden: figurer, byggnader och vrak byggs
av three.js-primitiver, texturer, porträtt, ikoner och världskartan ritas på canvas, och ljudeffekter,
stadsljud och en generativ vals i 3/4-takt syntetiseras med Web Audio. Spelet bygger på designdokumentet
*Aether & Iron* och dess konceptbild. Berättelse, figurer, platser och grafik är egna.

Texten i spelet är på engelska som standard. Svenska väljer du med knappen **SV**, länken *Spela på svenska*
på startskärmen, tangenten `L` eller `?lang=sv` i adressen. Valet sparas i webbläsaren.

## Starta

- Öppna `index.html` i Chrome, Edge eller Firefox.
- Eller kör `npx http-server aether-iron` och gå till `http://localhost:8080`.

## Styrning

| Tangent / gest | Gör |
|---|---|
| Klick / tryck | Gå, prata, öppna kistor, plocka upp, anfalla fiender |
| Högerklick, Esc | Avbryt vald besvärjelse, stäng panel eller dialog |
| W A S D, piltangenter | Gå direkt (inte i turbaserad strid) |
| Mushjul, `+` `-`, nyp | Zooma |
| Space | Växla realtid / turbaserat |
| Enter, E | Avsluta din tur |
| 1–6 | Snabbplatser: vapen, besvärjelser, salva, elixir, urverksspindel |
| P / I / C / J / M | Figur, packning, tillverkning, uppdragslogg, världskarta |
| R | Vila (8 timmar, inte nära fiender) |
| X | Smyg |
| F5 / F9 | Spara / ladda |
| L | Byt språk |
| V | Ljud av/på |

Spelet sparar automatiskt när du byter område, efter strid och när ett uppdrag går framåt. *Continue* på
startskärmen laddar senaste sparningen.

## Figuren

Du väljer en av fyra bakgrunder och fördelar 5 egenskapspoäng och 4 färdighetspoäng.

| Bakgrund | Bonus | Börjar med |
|---|---|---|
| Wounded Sharpshooter | +1 DEX, +2 Skjutvapen, −6 HP | Revolver och patroner |
| Aether Apprentice | +1 WIL, −1 STR | Besvärjelsen Aether Bolt, lutar mot Magi |
| Blackford Mechanic | +1 INT, −1 CHA, +2 Reparation | Ritningar för salva och flintlåspistol, en påse delar |
| Disgraced Aristocrat | +2 CHA, −1 CON, +1 Övertalning | Värja och 150 shilling |

Egenskaper: **STR** närstridsskada, **DEX** träffchans och handlingspoäng, **CON** liv, **INT** tillverkning,
**WIL** besvärjelser och uthållighet, **CHA** priser. Färdigheter: Närstrid, Skjutvapen, Smyga & lås,
Övertalning och Reparation. Varje ny nivå ger 2 poäng.

### Magi eller Teknik

Mätaren längst upp till höger i panelen går från Tech (−100) till Magick (+100). Varje besvärjelse du lär dig
drar mot Magi, varje ritning mot Teknik. Läget påverkar allt:

- Besvärjelser kan **fräsa ut** (fizzle) för en teknisk figur, även fiendernas besvärjelser mot dig.
- Tekniska vapen kan **hacka** (jam) för en magisk figur, och ångyxan kan slå tillbaka.
- Magiska drycker verkar sämre på en teknisk figur; eterskadan blir större för en magisk.
- Hilda lämnar gruppen om du blir för magisk, Seraphine om du blir för teknisk. Båda varnar först.
- Vissa dialogval kräver ett visst läge, till exempel att störa ut kolossen med teknik eller binda den med magi.

## Strid

Strid sker i **realtid** som standard: klicka på en fiende så anfaller figuren tills den faller, och tiden
mellan slagen beror på vapnets kostnad. Med **Space** växlar du till **turbaserat** läge. Då går alla i
ordning efter DEX, och varje tur har handlingspoäng (5 + DEX/2): ett steg kostar 1, ett föremål 2, ett anfall
eller en besvärjelse det som står på vapnet. Orangea kulor visar vad handlingen under muspekaren kostar.

Verktygstipset över en fiende visar träffchans, och om mörkret, utfräsning eller hackande sänker den.
Skjutvapen träffar sämre i mörker, så gatlyktor och eld spelar roll. Fiender som inte kan nå gruppen tappar
intresset efter en stund.

## Områden och uppdrag

| Område | Innehåll |
|---|---|
| Wreck of the Meridian | Startplats på heden. Professor Wren, skrothandlare, örter och en eterskärva. |
| Blackford | Industristad med stadsport, kloak, smedja, apotek, gillets fabrik, konklavens torn och värdshus. |
| Blackford Station | Bangård och depå med urverksråttor, stationsförestånderskan Ophelia och mekanikern Hilda. |
| The Sunken Aether Ruins | Mörka, översvämmade ruiner med irrbloss, kultister, en automat och Eterkolossen. |
| The Moor Road | Bakhåll när du reser över världskartan. Gå av kartans kant för att fortsätta. |

Uppdrag (Quest Log, `J`), de flesta med flera lösningar:

1. **The Fall of the Meridian** (huvuduppdraget): ta dig in i Blackford (betala, övertala, rätt bakgrund,
   kloaken med dyrk eller styrka, eller strid), fråga gillet eller konklaven, hitta fraktloggen på stationen
   (uppdraget med råttorna, övertalning, muta eller dyrka upp liggaren), stoppa sabotören Silas Crane i
   ruinerna (övertala, binda kolossen med magi, störa ut den med teknik, eller strid) och välj ett av fyra
   slut vid altaret.
2. **A Cold Kettle**: laga värdshusets ångpanna med Reparation, reservdelar eller smedens hjälp.
3. **The Smith's Debt**: driv in smedens skuld från Nell med övertalning, styrka, pengar eller våld.
4. **Vermin in the Depot**: stäng av urverksråttorna vid kontrollskåpet eller förstör dem.
5. **Herbal Remedy**: tre örter ger en formel för elixir.
6. **Hilda's Toolbox**: hämta verktygslådan i depån; Hilda går med och lär dig bygga en urverksspindel.
7. **The Singing Shard**: ge Seraphine eterskärvan eller övertala henne att gå med.

Högst två följeslagare (Hilda och Seraphine) plus en urverksspindel.

## Tillverkning

`C` visar recepten från de ritningar och formler du har lärt dig (läs dem i packningen). Komponenter är kugghjul,
krut, rör, kristaller och örter. Recept: salva, patroner, flintlåspistol, ångyxa, urverksspindel, repetergevär
och elixir. Vissa kräver en lägsta Reparation.

## Kartor

Områdena är rader av tecken i `CONFIG.zones`. Kistor, föremål, objekt, utgångar och fiender ligger i egna
listor med koordinater (`c` kolumn, `r` rad).

| Tecken | Betyder |
|---|---|
| `.` `:` `,` `_` `=` `u` | Gräs, jord, kullersten, plankor, räls, ruingolv |
| `~` `0` | Vatten, tomrum (går inte att gå på) |
| `#` `%` | Mur, staket |
| `T` `L` `F` `x` | Träd, gatlykta, eld, låda |
| `W` | Vrak (luftskeppet, loket på stationen) |
| `P` `R` `g` `S` | Ångrör/panna, pelare, kristall, kugghjulsmonument |
| `r` | Stenar (går att gå på) |
| `B` | Husets yta (husen själva står i `buildings`) |
| `G` `D` `K` | Stadsport, kloakgaller, depågrind (styrs av objekt) |
| `E` | Utgång |

## Kod

Allt ligger i `<script type="module">` i `index.html`, i den här ordningen: CONFIG (regler, föremål, fiender,
figurer, kartor), TEXT (alla texter på engelska och svenska), AUDIO, ASSETS (texturer, material, figurer,
porträtt, ikoner), WORLD (bygger områdena, A*, siktlinjer, ljus, genomskinliga hus), CHAR, ACTORS, COMBAT,
QUESTS, CRAFT, DIALOGUE, GAME, INPUT, UI och LOOP. Spellogiken körs i `tick(dt)` och timers räknas i speltid.
`window.__game.step(n)` kör spelet n bildrutor framåt utan att vänta.

## Test

```bash
node aether-iron/test/play.js
SHOTS=/tmp/shots node aether-iron/test/play.js   # sparar skärmdumpar i 1280×720 och 390×844
```

Testet kontrollerar språkbytet, att alla texter finns på båda språken och att allt på kartorna går att nå.
Sedan skapar det en mekaniker och spelar huvuduppdraget: pratar med Wren, slåss mot skrothandlare i realtid,
tillverkar, talar sig förbi vakten, löser ångpannan och skulden, sparar och laddar, slåss mot råttorna
turbaserat, rekryterar Hilda och Seraphine, överlever ett bakhåll, stör ut kolossen och når slutet. Det
kontrollerar också mobillayouten och att konsolen är fri från fel.

![Dialog med Professor Wren vid vraket](docs/dialogue.jpg)

| | |
|---|---|
| ![Turbaserad strid mot urverksråttor i depån](docs/combat.jpg) | <img src="docs/mobile.jpg" alt="Aether & Iron på en mobil" width="200"> |
| Turbaserad strid: handlingspoäng och turordning | På mobilen styrs spelet med tryck |
