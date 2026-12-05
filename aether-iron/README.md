# Aether & Iron (Eter & Järn)

![Blackford i skymningen: spelaren och Seraphine på torget vid kugghjulsmonumentet](docs/screenshot.jpg)

Ett isometriskt rollspel i 3D där ångteknik och magi krockar. Luftskeppet *Meridian* skjuts ner över heden
väster om Blackford. En döende professor ger dig Jämviktskärnan (the Equilibrium Core), en mässingssfär som
både Mekanikergillet och Eterkonklaven vill ha. Ta reda på vem som sköt ner skeppet, följ smuggelkristallen genom
understaden och gjuteriet upp till Arkitektens luftskepp *Sovereign* och bestäm vad som ska hända med kärnan.

Hela spelet ligger i en enda HTML-fil, `index.html` (ca 540 kB). Three.js r160 laddas från jsDelivr via en
importmap, så första laddningen kräver internet. Allt annat skapas i koden: figurer, byggnader och vrak byggs
av three.js-primitiver, texturer, porträtt, ikoner och världskartan ritas på canvas, och ljudeffekter,
stadsljud och generativ musik med ett eget tema för varje område syntetiseras med Web Audio. Spelet bygger på designdokumentet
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
| 1–6 | Snabbplatser: vapen, besvärjelser, salva, elixir, motgift, bomb, urverksspindel |
| P / I / C / J / M | Figur, packning, tillverkning, uppdragslogg och bestiarium, världskarta |
| R | Vila (8 timmar, inte nära fiender) |
| X | Smyg |
| F5 / F9 | Snabbspara / ladda den senaste sparningen |
| L | Byt språk |
| V | Ljud av/på |
| H | Kontroller och tips (finns också i menyn) |
| Klick på dialogtexten, Space | Visa hela repliken direkt |

Spelet sparar automatiskt när du byter område, efter strid och när ett uppdrag går framåt. *Continue* på
startskärmen och `F9` laddar den senaste sparningen.

### Sparade spel

*Save* och *Load* i menyn (`Esc`) öppnar sparplatserna: tre egna platser och en för snabb- och autosparning.
Varje rad visar en liten bild av spelet när du sparade, figurens namn och nivå, området, speltiden och datum.
Att skriva över eller radera en sparning frågar först.

![Sparplatserna med bilder, namn, nivå, område och speltid](docs/saves.jpg)

### Inställningar

*Settings* i menyn (`Esc`) har volym för allt, musik, effekter och miljöljud, grafikkvalitet (låg stänger av
skuggor, glöd och de flesta partiklar för långsamma enheter; mobiler börjar på mellan), skakande kamera,
skadesiffror, framskriven dialogtext, gränssnittets storlek (90, 100 eller 115 %), turbaserad strid som standard och tips för nya
spelare. Inställningarna sparas i webbläsaren.

Tipsen dyker upp en gång var när de behövs: hur du går, när den första striden börjar, när livet är lågt, vid ny
nivå, nära en utgång, när ett vapen hackar och när du möter en ny varelse.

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

## Packning

`I` visar utrustningen (vapen och rustning) och din kondition till vänster och föremålen i flikar efter sort
till höger: allt, vapen, rustning, förnödenheter, material, böcker och uppdragsföremål. Håll pekaren över ett föremål för
detaljer; gröna och röda siffror jämför med det du har på dig. Dubbelklicka för att utrusta, använda eller läsa.

## Strid

Strid sker i **realtid** som standard: klicka på en fiende så anfaller figuren tills den faller, och tiden
mellan slagen beror på vapnets kostnad. Med **Space** växlar du till **turbaserat** läge. Då går alla i
ordning efter DEX, och varje tur har handlingspoäng (5 + DEX/2): ett steg kostar 1, ett föremål 2, ett anfall
eller en besvärjelse det som står på vapnet. Orangea kulor visar vad handlingen under muspekaren kostar.

Verktygstipset över en fiende visar träffchans, och om mörkret, utfräsning eller hackande sänker den.

Träffar känns: figuren blinkar vitt, knuffas bakåt och trycks ihop, spelet pausar ett ögonblick, och kritiska
träffar ger större siffror och skakning. Närstrid lämnar en huggbåge i luften, fallna fiender lämnar en pöl
(olja för maskiner) och ett dammoln, och trasiga maskiner ryker. Ett rött utropstecken visar när en fiende får
syn på dig.

Figurerna anfaller olika beroende på vapen: skjutvapen höjs med båda händerna och studsar av rekylen,
besvärjelser och eterbågar lyfter armarna med glödande, gnistrande händer, och tunga vapen (yxor, hammare,
tvåhandsvapen) svingas över huvudet med kroppen i rörelsen.

**Tillstånd** visas som etiketter vid livmätaren och som färg och partiklar på figuren:

| Tillstånd | Gör | Källor |
|---|---|---|
| Gift | 2–3 skada per sekund (per tur i turläge) | Törnsvärdet, gyttjelärkor, slem, törnvargar, Törndrottningen |
| Brand | 3–5 skada per sekund, kortare | Eldkastaren, besvärjelsen Ember, bomber, ånggolemer, Grist, Arkitekten |
| Rotad | Kan inte gå, lättare att träffa (+10 %) | Besvärjelsen Vines, Törndrottningens rankor |
| Långsam | Färre steg | Lyktmalens damm |

Motgift botar gift och brand. Bomber kastas mot närmaste fiende inom 6 rutor och skadar alla runt nedslaget.
Skjutvapen träffar sämre i mörker, så gatlyktor och eld spelar roll. Fiender som inte kan nå gruppen tappar
intresset efter en stund.

## Områden och uppdrag

| Område | Innehåll |
|---|---|
| Wreck of the Meridian | Startplats på heden. Professor Wren, skrothandlare, örter och en eterskärva. |
| Blackford | Industristad med stadsport, kloak, smedja, apotek, gillets fabrik, konklavens torn och värdshus. Luckan vid kanalen leder ner i understaden. |
| Blackford Station | Bangård och depå med urverksråttor, stationsförestånderskan Ophelia och mekanikern Hilda. |
| The Sunken Aether Ruins | Mörka, översvämmade ruiner med irbloss, kultister, en automat och Eterkolossen. |
| The Undercity | Kloaker under Blackford med droppande vatten och ljusschakt från gatubrunnarna. Råttkungen Mott, lykttändaren Wick, slem, träskkrypare och en smugglarkammare. |
| Ashworks Foundry | Gjuteri i askregn med en flod av smält järn, ånggolemer, vakttorn, skrotgård och en fålla för arbetare under Verkmästare Grist. |
| The Whisperwood | Gammal skog med sporer, svamp och ett sjukt hjärtträd. Törnvargar, lyktmalar, häxan Bramble och Törndrottningen. |
| The Skydock | Brygga ovanför molnen. Luftdrönare, luftmarinsoldater och Arkitektens luftskepp *Sovereign* med hjärtmaskinen. |
| The Moor Road | Bakhåll när du reser över världskartan. Gå av kartans kant för att fortsätta. |

| | |
|---|---|
| ![Understaden: kloaker med ljusschakt, lyktor och Råttkungens hov](docs/undercity.jpg) | ![Askverkets gjuteri i skymningen med ånggolemer och glödande ugnar](docs/ashworks.jpg) |
| The Undercity | Ashworks Foundry |
| ![Viskskogen: hjärtträdet, Törndrottningen och lysande svampar](docs/whisperwood.jpg) | ![Luftdockan ovanför molnen med luftskeppet Sovereign](docs/skydock.jpg) |
| The Whisperwood | The Skydock |
| ![Vraket av Meridian: skrovets spant, höljet och motorgondolen](docs/wreck.jpg) | ![Dammen i Viskskogen med krusningar och skum, lyktmalar och törnvargar](docs/whisperwood-pond.jpg) |
| Vraket av *Meridian* | Vattenskuggaren i Viskskogen |

Varje område har eget ljus och väder: regn och åska över Blackford, askflagor i gjuteriet, sporer i skogen,
droppar i kloaken och vind på luftdockan. Gatlyktor kastar ljuspölar och ljuskäglor på natten. Vatten och slam
har en egen skuggare med krusningar, solglitter och skum mot stranden. Folk promenerar på Blackfords gator,
fåglar kretsar över de öppna områdena, råttor springer i kloakerna och eldflugor tänds i skymningen.

Vraket av *Meridian* är ett uppbrutet skrov av spant och plankor med relingen kvar, ett hopsjunket hölje med
blottat skelett, ett vält styrhus, en motorgondol vars propeller fortfarande snurrar och rep mellan delarna.

Musiken har ett tema per område: en vals på heden, en speldosa i Blackford, maskintakt på stationen, långsamma
klockor i ruinerna, mörk ton under staden, städslag i gjuteriet, harpa i skogen och luftiga ackord på
luftdockan. Under strid går tempot upp och trummor kommer in.

### Dialog

Repliker skrivs fram bokstav för bokstav med en röst per person: ett kort ljud var tredje bokstav, med samma
tonhöjd och klang varje gång du pratar med samma person. Klicka på texten eller tryck Space för att se allt
direkt, eller stäng av framskrivningen i inställningarna. En pratbubbla svävar över den som har något du inte
har hört än och försvinner när du har frågat om allt.

Uppdrag (Quest Log, `J`), de flesta med flera lösningar. Spårningen till höger under minikartan visar nästa steg.

1. **The Fall of the Meridian** (huvuduppdraget, två akter).
   - *Akt I*: ta dig in i Blackford (betala, övertala, rätt bakgrund, kloaken med dyrk eller styrka, eller strid),
     fråga gillet eller konklaven, hitta fraktloggen på stationen (råttorna, övertalning, muta eller dyrka upp
     liggaren) och stoppa sabotören Silas Crane i ruinerna (övertala, binda kolossen med magi, störa ut den med
     teknik, eller strid). Silas dagbok pekar på en beskyddare, Arkitekten.
   - *Akt II*: klättra ner i understaden och få Mott att berätta vart kristallen går (betala, övertala, STR 7,
     göra honom en tjänst eller strid). I gjuteriet ger Grist dig passet till luftdockan (övertala, visa dagboken,
     muta, laga hans maskin, befria arbetarna eller strid). Ta dig ombord på *Sovereign* (passet, övertala, smyg
     eller strid) och möt Cornelius Vane: övertala honom att ge upp, bryt hans eterskydd med magi, stäng av
     drönarna med teknik eller slåss.
   - *Slut* vid hjärtmaskinen: ge kärnan till gillet eller konklaven, ge skeppet till arbetarna (om du befriat
     dem), krossa kärnan eller behåll den själv.
2. **A Cold Kettle**: laga värdshusets ångpanna med Reparation, reservdelar eller smedens hjälp.
3. **The Smith's Debt**: driv in smedens skuld från Nell med övertalning, styrka, pengar eller våld.
4. **Vermin in the Depot**: stäng av urverksråttorna vid kontrollskåpet eller förstör dem.
5. **Herbal Remedy**: tre örter ger en formel för elixir.
6. **Hilda's Toolbox**: hämta verktygslådan i depån; Hilda går med och lär dig bygga en urverksspindel.
7. **The Singing Shard**: ge Seraphine eterskärvan eller övertala henne att gå med.
8. **Mother of Ooze**: döda slemmets moder i understadens cistern åt Mott. Hon delar sig när hon dör.
9. **Wick's Lantern**: hitta lykttändarens förlorade lykta; han lär dig göra bomber.
10. **The Ashworks Strike**: öppna skifteslåset (dyrk, Reparation, styrka eller nyckeln i kontorets kassaskåp)
    och befria arbetarna. Tamsin Hale ger dig eldkastarens ritning och kan gå med.
11. **The Blight**: hela hjärtträdet med magi och tre kristaller eller med Reparation 4 och två kugghjul, eller
    döda Törndrottningen. När skogen är fri förlorar Vane sitt eterskydd.

Högst två följeslagare (Hilda, Seraphine eller Tamsin) plus en urverksspindel.

Slutskärmen berättar vad som hände med följeslagarna och visar resan i siffror: nivå, uppdrag, besegrade fiender,
upptäckta varelser, pengar och hur många dagar resan tog.

### Fiender

Fliken *Bestiary* i uppdragsloggen (`J`) samlar de 26 varelser du har mött, med en kort berättelse om var och en.
Besegrar du en får du också veta dess liv, rustning, försvar, skada och fart.

![Bestiariet i uppdragsloggen: Törndrottningen](docs/bestiary.jpg)

| Fiende | Var | Särskilt |
|---|---|---|
| Skrothandlare, vakter, kultister | Heden, Blackford, ruinerna | Vanliga människor med vapen och besvärjelser |
| Urverksråtta, automat, Eterkolossen | Stationen, ruinerna | Mekaniska; kolossen kan bindas eller störas ut |
| Irbloss | Ruinerna | Svävande eterljus |
| Gyttjelärka, Råttkungen Mott | Understaden | Ficktjuvar med giftiga knivar; Mott kan bli vän eller fiende |
| Etersörja, sörjunge, Sörjans moder | Understaden | Giftiga, delar sig när de dör, tål gift; modern föder nya sörjor |
| Träskkrypare | Understaden, skogen, skrotgården | Snabba och bepansrade |
| Ånggolem, vakttorn | Gjuteriet | Golemen slår brännande hårt och tål eld; tornet står still men skjuter långt |
| Luftdrönare | Skrotgården, luftdockan | Svävande, kallas in av Vane |
| Lyktmal | Skogen | Damm som gör dig långsam |
| Törnvarg | Skogen | Jagar i flock, giftbett |
| Törndrottningen | Skogen | Boss: rotar fast gruppen och kallar på vargar |
| Verkmästare Grist | Gjuteriet | Boss: släpper ut skållhet ånga runt sig när han är skadad |
| Luftmarinsoldat | Luftdockan | Gevär och rock |
| Arkitekten | *Sovereign* | Slutboss: eterskydd, eterbågar, eldbesvärjelser och drönare |

## Tillverkning

`C` visar recepten från de ritningar och formler du har lärt dig (läs dem i packningen). Komponenter är kugghjul,
krut, rör, kristaller och örter. Recept: salva, patroner, flintlåspistol, ångyxa, urverksspindel, repetergevär,
elixir, motgift, bomb, eldkastare och bränsle. Vissa kräver en lägsta Reparation.

## Kartor

Områdena är rader av tecken i `CONFIG.zones`. Akt II:s kartor (understaden, gjuteriet, skogen och luftdockan)
skrevs med ett litet Python-skript som ritar rum, gångar och floder i ett rutnät och sedan klistrades in. Kistor, föremål, objekt, utgångar och fiender ligger i egna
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
| `k` `m` | Galler över smält metall, luftdockans plåtgolv |
| `^` `o` | Smält järn, giftigt slam (går inte att gå på) |
| `b` `h` | Buske, jättesvamp |
| `Y` `A` `N` | Skorsten, maskin, mast |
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

Testet kontrollerar språkbytet, att alla texter finns på båda språken och att allt på kartorna går att nå
(och att arbetarfållan och *Sovereign* är stängda tills du öppnar dem). Sedan skapar det en mekaniker och spelar
hela huvuduppdraget: pratar med Wren, slåss mot skrothandlare i realtid, tillverkar, talar sig förbi vakten,
löser ångpannan och skulden, sparar och laddar, slåss mot råttorna turbaserat, rekryterar Hilda och Seraphine,
överlever ett bakhåll och stör ut kolossen. I akt II klättrar det ner i understaden, testar gift och motgift,
dödar Sörjans moder (som delar sig), får Motts hjälp, befriar arbetarna i gjuteriet, helar hjärtträdet,
öppnar landgången, besegrar Arkitekten och väljer arbetarnas slut. Till sist provar det inställningarna,
packningen, stridskänslan (blink, knuff, paus), bestiariet, tipsen, vattnet, folket och fåglarna i Blackford,
musiken per område och slutskärmens statistik. Ett tredje varv testar pratbubblan och att den försvinner,
framskriven dialogtext (och direkt text med inställningen av), sparplatserna (bild, fyra rader, fråga innan
överskrivning, laddning), hjälpen med `H` och anfallsposerna. Till sist kontrolleras mobillayouten (även
inställningar, packning, bestiarium, sparplatser och hjälp) och att konsolen är fri från fel.

![Dialog med Professor Wren vid vraket](docs/dialogue.jpg)

| | |
|---|---|
| ![Turbaserad strid mot urverksråttor i depån](docs/combat.jpg) | <img src="docs/mobile.jpg" alt="Aether & Iron på en mobil" width="200"> |
| Turbaserad strid: handlingspoäng och turordning | På mobilen styrs spelet med tryck |
