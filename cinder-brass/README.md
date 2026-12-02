# Cinder & Brass (Glöd & Mässing)

![Rum 5: bågspirorna siktar på riddaren, glödande rutor visar vart granaterna faller](docs/screenshot.jpg)

Ett turordningsbaserat taktikspel i 3D, sett snett ovanifrån. Du styr en mässingsriddare genom fem svävande rum
av sten och mässing ovanför en glödande avgrund. Varje konstruktion visar på golvet vad den tänker göra innan du
agerar. Ditt verktyg är att knuffa: in i pelare, fällor, varandra och ner i avgrunden.

Hela spelet är en enda HTML-fil, `index.html` (ca 140 kB). three.js r160 laddas från jsDelivr via en importmap,
så spelet behöver internet första gången. Inga andra externa filer används: geometrin byggs av three.js-primitiver,
texturerna (sten, berg, borstad mässing, rost, obsidian, varningsränder, runor) ritas på canvas och alla ljud
syntetiseras med Web Audio.

Spelet är på engelska som standard. Svenska väljs med knappen **SV** i spelet, länken *Spela på svenska* på
startskärmen, tangenten **L** eller adressen `index.html?lang=sv`. Valet sparas i webbläsaren.

Designen bygger på designdokumentet *Cinder & Brass* och två konceptbilder (skifferblå stenplattor, mässingsstolpar,
rostiga konstruktioner och glödande varningsrutor).

## Starta

Öppna `index.html` i Chrome, Edge eller Firefox, eller kör `npx http-server cinder-brass` och gå till
`http://localhost:8080`.

## Så spelar du

Varje drag har du **en förflyttning** (upp till 3 rutor) och **en handling**, i valfri ordning. Sedan agerar
konstruktionerna i den ordning som siffrorna över dem visar, och därefter ställer de sig och visar sin nästa attack.

- **Röda rutor** visar var en attack slår ner, **orange pilar** visar en murbräckas rusning och åt vilket håll en
  granat knuffar, och **orange prickar** visar granatens bana.
- **Cyan rutor** visar vart du kan gå. Håll muspekaren över en ruta för att se vägen.
- När du har valt en förmåga visar **vita rutor och pilar** var målen hamnar, och en **dödskalle** visar vad som
  förstörs. Verktygstipset sammanfattar skadan.
- Rummet är klart när alla konstruktioner är förstörda (även förstärkningsvågor). Då öppnas utgångstrappan och
  du går dit.

Knuffregler:

| Knuffas in i | Följd |
|---|---|
| Avgrunden | Konstruktionen förstörs. Riddaren hakar fast i kanten och tar 2 skada. |
| Obsidianpelare eller bakvägg | 1 skada, och attacken avbryts |
| En annan figur | 1 skada på båda, och båda attackerna avbryts |
| Spikfälla | 1 skada, figuren stannar på fällan, och attacken avbryts |

En knuff utan krock flyttar bara konstruktionen, och dess attack följer med i samma riktning.

### Förmågor

| Tangent | Förmåga | Effekt |
|---|---|---|
| 1 | Shield Bash / Sköldstöt | 1 skada på en intilliggande konstruktion, knuffar den 2 rutor bort |
| 2 | Brass Hook / Mässingskrok | Drar den första konstruktionen i rak linje (2–5 rutor bort) 2 rutor mot dig. Kroken går över avgrunden. |
| 3 | Ember Slam / Glödslag | 1 skada på alla intilliggande konstruktioner och knuffar var och en 1 ruta bort. Laddas i 2 drag. |

### Konstruktioner

| Fiende | Beteende |
|---|---|
| Bulwark Cube / Bålverkskub | Går 2 rutor och slår på rutan bredvid (2 skada). Pansrad: direkta slag biter inte, bara krockar, fällor och avgrunden. |
| Battering Ram / Murbräcka | Går upp till 3 rutor för att hamna i linje med dig och rusar tills den träffar något (2 skada och knuff 1). |
| Arc Spire / Bågspira | Står still och beskjuter din ruta (1 skada) och knuffar de fyra rutorna runt nedslaget utåt. Kan inte skjuta om du står precis bredvid den. |

Konstruktionerna skadar också varandra, så en granat eller en rusning kan riktas om mot en annan fiende.

### Rummen

1. **The Gate Hall.** Två murbräckor och ett hål i golvet.
2. **Spire Gallery.** Två bågspiror mot bakväggen och en murbräcka.
3. **The Bellows.** Pansrade kuber, spikfällor och pelare.
4. **Gearworks.** En förstärkningsvåg landar på de bärnstensgula ringarna när den första vågen fallit.
5. **The Cinder Throne.** Två förstärkningsvågor.

Skrovet (HP) följer med mellan rummen och lagas 1 steg för varje klarat rum. Varje rum har ett par-värde för antal
drag. Framsteg sparas i webbläsaren, och startskärmen har knappen **Continue**. Faller riddaren börjar rummet om.

| | |
|---|---|
| ![Mässingskroken vald: vita pilar visar var murbräckan hamnar](docs/preview.jpg) | ![Rum 3 med pansrade kuber, fällor och pelare](docs/bellows.jpg) |
| Förhandsvisning av mässingskroken | Rum 3: pansrade kuber och spikfällor |
| ![Startskärmen](docs/title.jpg) | <img src="docs/mobile.jpg" alt="Spelet på en mobil" width="200"> |
| Startskärmen | På mobilen styrs allt med tryck |

## Styrning

| Indata | Gör |
|---|---|
| Klick / tryck på en cyan ruta | Gå dit |
| 1, 2, 3 eller knapparna | Välj förmåga (samma tangent igen avbryter) |
| Klick på ett markerat mål | Använd förmågan. På pekskärm: tryck en gång för förhandsvisning och en gång till för att bekräfta. |
| Hovra / tryck på en figur eller ruta | Verktygstips med HP, egenskaper och nästa attack |
| Mellanslag eller Enter | Avsluta draget (eller stig ner om du står på den öppna trappan) |
| Z | Ångra förflyttningen (en gång per drag, innan du har handlat) |
| Esc / högerklick | Avbryt vald förmåga |
| R | Börja om rummet |
| M / N | Ljud av/på, musik av/på |
| L | Byt språk (engelska/svenska) |

## Kod

En `<script type="module">` delad i avsnitt:

| Avsnitt | Innehåll |
|---|---|
| CONFIG | Konstanter, fiendetyper och rummen som strängkartor |
| TEXT | All text på engelska och svenska |
| AUDIO | Syntetiserade effekter (steg, metallklang med oharmoniska delton, avgrundsrumlande, krok, explosioner), ambiens och urverksmusik |
| ASSETS | Canvas-texturer och delade material och geometrier |
| GRID | All spellogik på rutnätet: förflyttning, förmågor, knuffkedjor, skada, fiendernas AI och avsikter. Deterministisk och utan grafik. Varje ändring läggs som en händelse i `S.ev`. |
| ENTITIES / VIEW | Riddaren och konstruktionerna byggda av primitiver, rummet (plattor, pelare, fällor, utgång, väggar, avgrund) |
| TELEGRAPH | Markeringarna på golvet: avsikter, rörelse, mål och förhandsvisning |
| FX / ANIM | Spelar upp händelserna: hopp, knuffar, krockar, fall i slow motion, granater, skärmskak och hit-stop |
| INPUT | Raycasting mot figurer och golv, tangentbord |
| UI | HUD, verktygstips, banderoller och skärmar |
| GAME / LOOP | Tillståndsmaskinen `PLAYER_TURN → ENEMY_EXECUTE → CHECK → ENEMY_INTENT` och `tick(dt)` med begränsat tidssteg |

Logiken körs färdigt innan animationen börjar, och efteråt synkas figurerna mot logiken. Förhandsvisningen kör
samma logik på en kopia av tillståndet.

### Rumskartor

Rummen ligger i `CONFIG.rooms`:

| Tecken | Betydelse |
|---|---|
| `.` | Avgrund |
| `#` | Stengolv |
| `P` | Obsidianpelare |
| `T` | Spikfälla |
| `E` | Utgångstrappa |
| `S` | Riddarens start |
| `b` | Bulwark Cube |
| `r` | Battering Ram |
| `a` | Arc Spire |

Rad 0 och kolumn 0 ligger mot bakväggen, så där krockar en knuff. Främre kanterna vetter mot avgrunden.
Förstärkningar anges per rum som vågor av `[tecken, kolumn, rad]`:

```js
{ par: 11, map: [...], waves: [[['r', 7, 4], ['r', 0, 1], ['b', 3, 1]]] }
```

## Tester

`test/play.js` kontrollerar knuffreglerna (avgrund, pelare, krock mellan fiender, pansar, kroken över avgrunden,
kanten, ångra), spelar sedan igenom alla fem rummen med en enkel planerare som prövar alla drag mot spelets egen
logik, och kontrollerar tangentbordet, mobillayouten (tryckytor på minst 44 px, inga överlapp) och tryck för att gå.
Testet använder felsöknings-API:t `window.__game`, där `step(n)` stegar simuleringen utan att vänta på realtid.

```
node cinder-brass/test/play.js
```

Utan internet: installera `three@0.160.0` med npm och peka ut den med `THREE_DIR=.../node_modules/three`.
Med `SHOTS=<mapp>` sparas skärmdumpar från datorn och mobilen.
