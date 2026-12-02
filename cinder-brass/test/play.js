// Spelar igenom alla rum via spelets egen logik och kontrollerar reglerna.
// Kör: node cinder-brass/test/play.js   (THREE_DIR=<node_modules/three> för att köra utan internet)
// SHOTS=<mapp> sparar skärmdumpar (1280×720 och 390×844) under spelets gång.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  async function open(viewport, extra = {}) {
    const page = await browser.newPage({ viewport, ...extra });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    if (process.env.THREE_DIR) {
      await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => r.fulfill({
        status: 200, contentType: 'application/javascript',
        body: fs.readFileSync(path.join(process.env.THREE_DIR, r.request().url().split('three@0.160.0/')[1])),
      }));
    }
    await page.goto('file://' + path.resolve(__dirname, '../index.html'));
    await page.waitForFunction(() => window.__cbBooted, null, { timeout: 60000 });
    return page;
  }
  const page = await open({ width: 1280, height: 720 });
  let failed = false;
  const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };

  // Språk: engelska som standard, svenska går att välja och sparas
  const lang = await page.evaluate(() => {
    const h1 = () => document.querySelector('#screen-start h1').textContent;
    const out = { lang: document.documentElement.lang, h1: h1(), title: document.title };
    document.getElementById('btn-lang-start').click();
    out.svH1 = h1(); out.svStart = document.getElementById('btn-start').textContent; out.saved = localStorage.getItem('cinder-brass.lang');
    window.__game.GAME.setLanguage('en'); out.enStart = document.getElementById('btn-start').textContent;
    return out;
  });
  check(lang.lang === 'en' && lang.h1 === 'Cinder & Brass' && lang.title === 'Cinder & Brass' && lang.svH1 === 'Glöd & Mässing' &&
    lang.svStart === 'Ny nedstigning' && lang.saved === 'sv' && lang.enStart === 'New descent', 'language: English by default, Swedish as an option ' + JSON.stringify(lang));

  // Regler: knuff i avgrunden, krock med pelare/fiende avbryter attacken, pansar, krok över avgrund, ångra
  const rules = await page.evaluate(() => {
    const { GRID, CONFIG } = window.__game, out = {};
    const make = (map) => { CONFIG.rooms.push({ par: 1, map }); const S = GRID.create(CONFIG.rooms.length - 1); CONFIG.rooms.pop(); return S; };
    let S = make(['#####', '#Sr#.', '#####']), r;
    r = S.units[1]; GRID.act(S, 'bash', r.c, r.r); out.bashIntoChasm = !r.alive && S.ev.some((e) => e.t === 'fall');
    S = make(['#P###', '#r###', '#S###', '#####']);
    r = S.units[1]; r.intent = { d: 2 }; GRID.act(S, 'bash', r.c, r.r); out.pillarHit = r.hp === 0 || (r.hp === 0 && !r.alive);
    S = make(['#####', '#b###', '#b###', '#S###']);
    const [b1, b2] = [S.units[1], S.units[2]]; b1.intent = { d: 2 }; b2.intent = { d: 2 };
    GRID.act(S, 'bash', b2.c, b2.r);
    out.armored = S.ev.some((e) => e.t === 'block') && b1.hp === 1 && b2.hp === 1 && !b1.intent && !b2.intent;
    S = make(['#####', '#S..r', '#####']);
    r = S.units[1]; GRID.act(S, 'hook', r.c, r.r); out.hookOverChasm = !r.alive && S.ev.some((e) => e.t === 'fall');
    S = make(['#####', '#S###', '#####', '###r#']);
    const P = S.units[0]; GRID.move(S, 3, 1); GRID.undo(S); out.undo = P.c === 1 && P.r === 1 && !S.moved && S.undoUsed && !GRID.undo(S);
    S = make(['#####', '#S###', '#####', '#r###']);
    GRID.initIntents(S); out.ramIntent = !!S.units[1].intent && S.units[1].intent.d === 0;
    GRID.move(S, 3, 1); GRID.enemyExecute(S); out.dodged = S.units[0].hp === CONFIG.playerHp;
    S = make(['#####', '#a###', '#####', '##S.#', '#####']);   // granat på (1,3) knuffar spelaren österut mot avgrunden
    S.units[1].intent = { at: { c: 1, r: 3 } }; GRID.enemyExecute(S);
    out.ledge = S.units[0].alive && S.units[0].hp === CONFIG.playerHp - 2 && S.units[0].c === 2 && S.units[0].r === 3;
    return out;
  });
  check(rules.ledge, 'the knight pushed toward the abyss catches the ledge: 2 damage, stays put');
  check(rules.bashIntoChasm, 'Shield Bash into the abyss destroys the construct');
  check(rules.pillarHit, 'knocked into a pillar: 1 collision damage');
  check(rules.armored, 'Bulwark blocks strikes; enemy-on-enemy collision damages both and cancels both attacks');
  check(rules.hookOverChasm, 'Brass Hook pulls a construct over the abyss and it falls');
  check(rules.undo, 'undo move works once per turn');
  check(rules.ramIntent && rules.dodged, 'ram telegraphs a charge and the player can dodge it');

  // Spelar alla rum med en enkel planerare: prövar alla förflyttningar och handlingar (i båda ordningarna),
  // simulerar fiendernas svar med spelets egen logik och väljer det bästa draget.
  const result = await page.evaluate(async () => {
    const G = window.__game, { GAME, GRID, CONFIG, ANIM } = G, log = [];
    const settle = (max = 4000) => { for (let i = 0; i < max; i++) { if (!ANIM.busy() && (GAME.screen !== 'play' || GAME.phase === 'PLAYER_TURN')) { G.step(2); if (!ANIM.busy()) return; } G.step(1); } throw new Error('never settled'); };
    // avstånd till utgången längs golvet (inte fågelvägen)
    const exitDist = (t, P) => {
      const seen = new Map(), q = [];
      for (let r = 0; r < t.H; r++) for (let c = 0; c < t.W; c++) if (t.tiles[r][c] === 'E') { seen.set(c + ',' + r, 0); q.push([c, r]); }
      while (q.length) { const [c, r] = q.shift(), d = seen.get(c + ',' + r); if (c === P.c && r === P.r) return d; for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const k = (c + dx) + ',' + (r + dy), tt = GRID.tile(t, c + dx, r + dy); if (!seen.has(k) && GRID.standable(tt)) { seen.set(k, d + 1); q.push([c + dx, r + dy]); } } }
      return 99;
    };
    const score = (s) => {
      const t = GRID.clone(s);
      if (t.won) return 1e7;
      GRID.enemyExecute(t); if (t.lost) return -1e7;
      GRID.enemyIntent(t); if (t.lost) return -1e7;
      const P = t.units[0]; let sc = -80 * t.dmg + 120 * t.kills + (t.exitOpen ? 400 : 0);
      for (const u of GRID.enemies(t)) sc -= 15 * u.hp + 0.6 * GRID.manh(u, P);
      if (t.exitOpen) sc -= 10 * exitDist(t, P);
      for (const u of GRID.enemies(t)) if (GRID.intentCells(t, u).some((cl) => cl.c === P.c && cl.r === P.r && cl.k === 'hit')) sc -= 25;
      return sc;
    };
    const actions = (s) => { const out = [null]; for (const ab of ['bash', 'hook', 'slam']) for (const tg of GRID.targets(s, ab)) out.push({ ab, c: tg.c, r: tg.r }); return out; };
    const plan = (S) => {
      let best = { sc: -Infinity };
      const P = S.units[0], dests = [null, ...[...GRID.reach(S, P, CONFIG.moveRange).values()].filter((d) => d.path.length)];
      for (const d of dests) {
        const s1 = GRID.clone(S); if (d) GRID.move(s1, d.c, d.r);
        for (const a of actions(s1)) { const s2 = GRID.clone(s1); if (a) GRID.act(s2, a.ab, a.c, a.r); const sc = score(s2); if (sc > best.sc) best = { sc, move: d, act: a, first: 'move' }; }
      }
      for (const a of actions(S)) {
        if (!a) continue; const s1 = GRID.clone(S); GRID.act(s1, a.ab, a.c, a.r);
        for (const d of [...GRID.reach(s1, s1.units[0], CONFIG.moveRange).values()].filter((x) => x.path.length)) { const s2 = GRID.clone(s1); GRID.move(s2, d.c, d.r); const sc = score(s2); if (sc > best.sc) best = { sc, move: d, act: a, first: 'act' }; }
      }
      return best;
    };
    GAME.newRun(); settle();
    for (let room = 0; room < CONFIG.rooms.length; room++) {
      if (GAME.S.room !== room) throw new Error('expected room ' + (room + 1) + ', got ' + (GAME.S.room + 1));
      let turns = 0;
      while (GAME.screen === 'play') {
        if (++turns > 40) throw new Error('room ' + (room + 1) + ' not cleared in 40 turns');
        const b = plan(GAME.S);
        const doMove = () => { if (b.move && !GAME.moveTo(b.move.c, b.move.r)) throw new Error('move refused'); settle(); };
        const doAct = () => { if (b.act) { if (!GAME.select(b.act.ab)) throw new Error('select refused ' + b.act.ab); if (!GAME.useAbility(b.act.ab, b.act.c, b.act.r)) throw new Error('ability refused'); } settle(); };
        if (b.first === 'act') { doAct(); doMove(); } else { doMove(); doAct(); }
        if (GAME.screen !== 'play') break;
        if (!GAME.S.won) { GAME.endTurn(); settle(); }
      }
      if (GAME.screen === 'lose') throw new Error('lost in room ' + (room + 1) + ' on turn ' + turns);
      log.push(`room ${room + 1} cleared in ${GAME.S.turn} turns (par ${CONFIG.rooms[room].par}), damage ${GAME.S.dmg}, hp left ${GAME.S.units[0].hp}`);
      if (GAME.screen === 'clear') { document.getElementById('btn-next').click(); settle(); }
    }
    if (GAME.screen !== 'win') throw new Error('no win screen');
    return log;
  }).catch((e) => ['FAIL ' + e.message]);
  result.forEach((l) => console.log((l.startsWith('FAIL') ? '' : 'ok   ') + l));
  if (result.some((l) => l.startsWith('FAIL'))) failed = true;
  const win = await page.evaluate(() => ({ screen: window.__game.GAME.screen, title: document.getElementById('win-title').textContent, shown: !document.getElementById('screen-win').classList.contains('hidden') }));
  check(win.screen === 'win' && win.shown && win.title === 'The furnace falls silent', 'win screen shown: ' + JSON.stringify(win));

  // Gränssnitt: tangentbord, knappar och tryckytor på dator och mobil
  await page.evaluate(() => { window.__game.GAME.newRun(); window.__game.step(40); });
  const ui = await page.evaluate(() => {
    const { GAME } = window.__game, out = {};
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit3' }));
    out.noTargetDenied = GAME.selected === null && document.getElementById('hint').textContent.length > 0;
    const P = GAME.S.units[0]; GAME.moveTo(P.c, P.r - 1); window.__game.step(30);
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ' })); window.__game.step(10);
    out.undoKey = GAME.S.units[0].r === P.r && !GAME.S.moved;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); out.spaceEnds = GAME.phase !== 'PLAYER_TURN';
    for (let i = 0; i < 400 && GAME.phase !== 'PLAYER_TURN'; i++) window.__game.step(1);
    out.backToPlayer = GAME.phase === 'PLAYER_TURN' && GAME.S.turn === 2;
    return out;
  });
  check(ui.noTargetDenied, 'key 3 with no target is refused with a hint');
  check(ui.undoKey, 'Z undoes the move');
  check(ui.spaceEnds && ui.backToPlayer, 'Space ends the turn and the enemies hand it back');

  const shots = process.env.SHOTS;
  if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.waitForTimeout(600); await page.screenshot({ path: path.join(shots, 'desktop.png') }); }

  const mob = await open({ width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  await mob.evaluate(() => { document.getElementById('btn-start').click(); window.__game.step(40); });
  await mob.waitForTimeout(500);
  const lay = await mob.evaluate(() => {
    const ids = ['ab-bash', 'ab-hook', 'ab-slam', 'btn-undo', 'btn-end', 'btn-restart', 'btn-mute', 'btn-music', 'btn-lang'];
    const rects = ids.map((id) => [id, document.getElementById(id).getBoundingClientRect()]);
    const out = { small: [], offscreen: [], blocked: [], overlap: [] };
    for (const [id, r] of rects) {
      if (r.width < 44 || r.height < 44) out.small.push(id);
      if (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight) out.offscreen.push(id);
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!el || !document.getElementById(id).contains(el)) out.blocked.push(id);
    }
    const boxes = ['tl', 'tr', 'bottom'].map((id) => [id, document.getElementById(id).getBoundingClientRect()]);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i][1], b = boxes[j][1]; if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) out.overlap.push(boxes[i][0] + '/' + boxes[j][0]); }
    return out;
  });
  check(!lay.small.length && !lay.offscreen.length && !lay.blocked.length && !lay.overlap.length, 'mobile 390×844 layout: ' + JSON.stringify(lay));
  // tryck för att gå: tryck på en cyan ruta
  const tap = await mob.evaluate(() => {
    const { GAME, VIEW, camera, THREE } = window.__game;
    const cell = [...GAME.reach.values()].find((d) => d.path.length === 2);
    const v = new THREE.Vector3(VIEW.wx(cell.c), 0, VIEW.wz(cell.r)).project(camera);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, c: cell.c, r: cell.r };
  });
  await mob.touchscreen.tap(tap.x, tap.y);
  await mob.evaluate(() => window.__game.step(40));
  const moved = await mob.evaluate(() => { const P = window.__game.GAME.S.units[0]; return [P.c, P.r]; });
  check(moved[0] === tap.c && moved[1] === tap.r, 'tap on a cyan tile moves the knight');
  if (shots) await mob.screenshot({ path: path.join(shots, 'mobile.png') });

  if (errors.length) { console.log('console errors:\n' + errors.join('\n')); failed = true; }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
