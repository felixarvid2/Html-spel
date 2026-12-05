// Spelar igenom huvuduppdraget via spelets egen logik: skapar en figur, pratar, strider (realtid och turbaserat),
// tillverkar, sparar/laddar, reser med bakhåll och når ett slut.
// Kör: node aether-iron/test/play.js   (THREE_DIR=<node_modules/three> för att köra utan internet)
// SHOTS=<mapp> sparar skärmdumpar (1280×720 och 390×844) under spelets gång.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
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
    await page.goto('file://' + path.resolve(__dirname, '../index.html'), { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForFunction(() => window.__aiBooted, null, { timeout: 60000 });
    await page.evaluate(() => localStorage.removeItem('aether-iron.save'));
    // testhjälpare i sidan
    await page.evaluate(() => {
      const G = window.__game, { GAME, WORLD, ACTORS, COMBAT, DIALOGUE, UI, CHAR } = G;
      const t = window.__t = { heals: 0 };
      // testets nödläkning gäller också när figuren går fram till någon mitt i en strid
      t.guard = () => { const P = GAME.player; if (P && !P.dead && P.hp < P.maxHp * 0.4) { COMBAT.setHp(P, P.maxHp); t.heals++; } };
      t.run = (cond, max = 3000) => { for (let i = 0; i < max; i++) { if (cond()) return true; t.guard(); G.step(1); } return cond(); };
      t.actor = (npc) => ACTORS.list.find((a) => a.npc === npc && !a.dead);
      t.talkTo = (npc) => { const a = t.actor(npc); if (!a) throw new Error('no npc ' + npc); GAME.click({ actor: a }); if (!t.run(() => DIALOGUE.open, 3000)) throw new Error('never reached ' + npc + ' at ' + ACTORS.tile(a) + ' from ' + ACTORS.tile(GAME.player) + ' ' + JSON.stringify({ combat: COMBAT.active, path: GAME.player.path, pend: GAME.player.pending && [GAME.player.pending.c, GAME.player.pending.r], state: GAME.state, mode: GAME.mode, hostile: t.hostiles().map((h) => h.ftype + '@' + ACTORS.tile(h)), party: GAME.party().map((p) => ACTORS.tile(p).join()) })); return DIALOGUE.st.id; };
      t.opts = () => DIALOGUE.st.opts.map((o) => o.t);
      t.pick = (key) => { const i = DIALOGUE.st.opts.findIndex((o) => o.t === key); if (i < 0) throw new Error(`option ${key} missing in ${DIALOGUE.st.id}.${DIALOGUE.st.node}: ${t.opts()}`); const b = document.querySelectorAll('#dlg-opts .opt')[i]; if (b && b.disabled) throw new Error(`option ${key} is disabled in ${DIALOGUE.st.id}.${DIALOGUE.st.node}`); DIALOGUE.choose(i); G.step(2); };
      t.say = (npc, ...keys) => { t.talkTo(npc); for (const k of keys) t.pick(k); if (DIALOGUE.open) DIALOGUE.close(); G.step(2); };
      t.useObject = (kind) => { const o = WORLD.objects.find((x) => x.def.kind === kind); const [c, r] = (o.def.tiles || [[o.def.c, o.def.r]])[0]; GAME.click({ tile: [c, r] }); if (!t.run(() => DIALOGUE.open, 3000)) throw new Error('never reached object ' + kind); };
      t.chest = (id) => { const s = WORLD.chests.find((x) => x.def.id === id); GAME.click({ tile: [s.def.c, s.def.r] }); return t.run(() => UI.panel === 'loot' || DIALOGUE.open || s.opened, 1500); };
      t.zone = (id, opts = { safe: true }) => { GAME.travel(id, opts); if (!t.run(() => WORLD.id === (opts.ambush ? 'road' : id) && GAME.player, 120)) throw new Error('travel failed to ' + id); G.step(3); };
      t.walk = (c, r) => { GAME.walkTo(c, r); t.run(() => !ACTORS.moving(GAME.player), 1500); return ACTORS.tile(GAME.player); };
      t.hostiles = () => ACTORS.list.filter((a) => a.hostile && !a.dead);
      t.nearest = () => t.hostiles().sort((a, b) => COMBAT.dist(a, GAME.player) - COMBAT.dist(b, GAME.player))[0];
      // strid tills inga fiender finns kvar; spelaren får fuskhelas om livet sjunker under 50 %
      t.fight = (max = 20000) => {
        const P = GAME.player; let tbTurns = 0, i = 0;
        for (; i < max; i++) {
          if (!t.hostiles().length && !COMBAT.active) break;
          if (P.hp < P.maxHp * 0.5) { COMBAT.setHp(P, P.maxHp); t.heals++; }
          for (const c of GAME.comps) if (c.hp < c.maxHp * 0.3 && !c.dead) COMBAT.setHp(c, c.maxHp);
          const tgt = t.nearest();
          if (COMBAT.active && GAME.mode === 'tb') {
            if (COMBAT.turn === P && !ACTORS.moving(P) && !P.order && (P.wait || 0) <= 0) {
              const ap = P.ap; if (tgt && ap > 0) GAME.order({ type: 'attack', target: tgt });
              if (P.ap === ap && !ACTORS.moving(P)) { COMBAT.endTurn(); tbTurns++; }
            }
          } else if (tgt && (!P.order || !P.order.target || P.order.target.dead)) GAME.order({ type: 'attack', target: tgt });
          G.step(1);
        }
        return { frames: i, tbTurns, left: t.hostiles().length, active: COMBAT.active };
      };
      t.exit = (to) => { t.from = WORLD.id; for (const it of WORLD.interact.values()) if (it.type === 'exit' && it.ref.to === to) { GAME.walkTo(it.c, it.r); return t.run(() => WORLD.id !== 'road' && WORLD.id !== t.from || UI.panel === 'map', 2500); } return false; };
    });
    return page;
  }
  let failed = false;
  const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
  const shot = async (page, name) => { if (SHOTS) { await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
  const ev = (page, fn, arg) => page.evaluate(fn, arg).catch((e) => { check(false, e.message.split('\n')[0]); return null; });

  const page = await open({ width: 1280, height: 720 });

  // ---------- språk ----------
  const lang = await page.evaluate(() => {
    const h1 = () => document.querySelector('#screen-title h1').textContent, out = { lang: document.documentElement.lang, h1: h1(), title: document.title, newGame: document.getElementById('btn-new').textContent };
    document.getElementById('btn-lang-start').click();
    out.svH1 = h1(); out.svNew = document.getElementById('btn-new').textContent; out.saved = localStorage.getItem('aether-iron.lang'); out.svLang = document.documentElement.lang;
    document.getElementById('btn-lang-start').click(); out.back = document.getElementById('btn-new').textContent;
    return out;
  });
  check(lang.lang === 'en' && lang.h1 === 'Aether & Iron' && lang.title === 'Aether & Iron' && lang.newGame === 'New Game' && lang.svH1 === 'Eter & Järn' &&
    lang.svNew === 'Nytt spel' && lang.saved === 'sv' && lang.svLang === 'sv' && lang.back === 'New Game', 'language: English by default, Swedish as an option ' + JSON.stringify(lang));

  // alla texter finns på båda språken, även varje dialognod och varje svarsalternativ
  const texts = await page.evaluate(() => {
    const { TEXT, CONFIG, DIALOGUE } = window.__game, miss = [];
    const need = (k) => { if (!(k in TEXT.en) || !(k in TEXT.sv) || !TEXT.sv[k]) miss.push(k); };
    for (const [id, d] of Object.entries(DIALOGUE.D)) for (const [node, n] of Object.entries(d.n)) {
      if (typeof n.t !== 'function') need(n.t || `d.${id}.${node}`);
      for (const o of n.o) if (o.t !== 'leave') need(o.t);
    }
    for (const z of Object.keys(CONFIG.zones)) need('zone_' + z), need('zsub_' + z);
    for (const [id, it] of Object.entries(CONFIG.items)) if (it.kind !== 'natural') need('i_' + id);
    for (const id of Object.keys(CONFIG.spells)) need('s_' + id), need('sd_' + id);
    for (const id of Object.keys(CONFIG.foes)) need('f_' + id);
    for (const q of window.__game.QUESTS.order) { need('q_' + q); for (let s = 0; s < window.__game.QUESTS.defs[q]; s++) need(`q_${q}_${s}`); }
    for (const k of ['main', 'boiler', 'debt', 'vermin']) need(`q_${k}_1`);
    return miss;
  });
  check(texts.length === 0, 'every dialogue line, option, item, zone and quest step exists in English and Swedish ' + texts.join(','));

  // ---------- kartor: allt som går att besöka nås från ingångarna ----------
  const maps = await page.evaluate(() => {
    const { WORLD, CONFIG, GAME } = window.__game, bad = [];
    for (const [id, def] of Object.entries(CONFIG.zones)) {
      GAME.flags = { gateOpen: 1, drainOpen: 1, depotOpen: 1, penOpen: 1, gangwayOpen: 1 };
      WORLD.build(id); WORLD.populate({ dead: [], opened: [], unlocked: [], taken: [] });
      const W = WORLD.W, H = WORLD.H, seen = new Uint8Array(W * H), q = [];
      for (const sp of Object.values(def.spawns)) { if (WORLD.blocked(sp[0], sp[1])) bad.push(`${id}: spawn ${sp} blocked`); else { seen[sp[1] * W + sp[0]] = 1; q.push(sp); } }
      while (q.length) { const [c, r] = q.pop(); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + dx, z = r + dz; if (x < 0 || z < 0 || x >= W || z >= H || seen[z * W + x] || WORLD.blocked(x, z)) continue; seen[z * W + x] = 1; q.push([x, z]); } }
      const near = (c, r) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([dx, dz]) => seen[(r + dz) * W + c + dx]);
      for (const [n, d] of Object.entries(CONFIG.npcs)) if (d.zone === id && !near(d.c, d.r)) bad.push(`${id}: npc ${n}`);
      for (const f of def.foes) if (!near(f.c, f.r)) bad.push(`${id}: foe ${f.id}`);
      for (const c of def.chests) if (!near(c.c, c.r)) bad.push(`${id}: chest ${c.id}`);
      for (const p of def.pickups) if (!seen[p.r * W + p.c]) bad.push(`${id}: pickup ${p.id}`);
      for (const o of def.objects) if (!(o.tiles || [[o.c, o.r]]).some(([c, r]) => near(c, r))) bad.push(`${id}: object ${o.kind}`);
      for (const e of def.exits) for (const [c, r] of e.tiles) if (!seen[r * W + c]) bad.push(`${id}: exit ${e.to} ${c},${r}`);
    }
    // stängd stadsport: utifrån nås bara vakten, porten och kloaken
    GAME.flags = {}; WORLD.build('blackford'); WORLD.populate({ dead: [], opened: [], unlocked: [], taken: [] });
    const p1 = WORLD.path(17, 31, 17, 20, null), p2 = WORLD.path(17, 31, 16, 26, null);
    if (p1) bad.push('blackford: city reachable with the gate shut');
    GAME.flags = { drainOpen: 1 }; WORLD.build('blackford'); WORLD.populate({ dead: [], opened: [], unlocked: [], taken: [] });
    if (!WORLD.path(17, 31, 17, 20, null)) bad.push('blackford: drain does not lead into the city');
    // låsta platser i akt II: arbetarfållan bakom skifteslåset, Sovereign bakom landgången
    GAME.flags = {}; WORLD.build('ashworks'); WORLD.populate({ dead: [], opened: [], unlocked: [], taken: [] });
    if (WORLD.path(17, 27, 30, 19, null)) bad.push('ashworks: the workers\' pen is open without the shift lock');
    WORLD.build('skydock'); WORLD.populate({ dead: [], opened: [], unlocked: [], taken: [] });
    if (WORLD.path(2, 11, 35, 11, null)) bad.push('skydock: the Sovereign is reachable with the gangway shut');
    GAME.flags = {};
    return bad;
  });
  check(maps.length === 0, 'maps: every NPC, foe, chest, object, pickup and exit is reachable; the gate and the drain gate the city ' + maps.join('; '));

  // ---------- figurskapande ----------
  await page.click('#btn-new');
  await page.click('[data-bg="mechanic"]');
  for (const k of ['a.str', 'a.str', 'a.dex', 'a.dex', 'a.con', 's.persuasion', 's.persuasion', 's.persuasion', 's.repair']) await page.click(`[data-c="${k}:1"]`);
  await page.fill('#create-name', 'Ada Quill');
  await shot(page, 'create');
  await page.click('#btn-begin');
  const start = await page.evaluate(() => { const { CHAR, GAME, WORLD } = window.__game; window.__game.step(30); return { name: CHAR.s.name, bg: CHAR.s.bg, str: CHAR.s.attrs.str, rep: CHAR.s.skills.repair, pers: CHAR.s.skills.persuasion, zone: WORLD.id, state: GAME.state, apt: CHAR.apt(), schem: CHAR.s.schem.length, hp: GAME.player.hp }; });
  check(start.name === 'Ada Quill' && start.bg === 'mechanic' && start.str === 7 && start.rep === 3 && start.pers === 3 && start.zone === 'crash' && start.state === 'play' && start.apt === -24 && start.hp > 0,
    'character creation: background, points and name carry into the game ' + JSON.stringify(start));

  // ---------- olycksplatsen ----------
  const crash = await ev(page, () => {
    const { GAME, CHAR, QUESTS, UI, WORLD, ACTORS } = window.__game, t = window.__t, out = {};
    t.talkTo('wren'); out.dlg = document.getElementById('dialogue').classList.contains('hidden') === false;
    out.svOpt = (() => { UI.toggleLanguage(); const s = document.querySelector('#dlg-opts .opt').textContent; UI.toggleLanguage(); return s; })();
    for (const k of ['o.wren.help', 'o.wren.sphere', 'o.wren.go', 'o.wren.promise']) t.pick(k);
    window.__game.DIALOGUE.close(); out.core = CHAR.count('core'); out.main = QUESTS.stage('main');
    // ta upp skärvan och örterna genom att gå dit
    for (const id of ['shard', 'h1', 'h2']) { const p = WORLD.pickups.find((x) => x.def.id === id); if (p) { GAME.click({ tile: [p.def.c, p.def.r] }); t.run(() => !WORLD.pickups.includes(p), 2500); } }
    out.shard = CHAR.count('shard'); out.herb = CHAR.count('herb');
    out.fight = t.fight(); out.kills = CHAR.s.kills;
    out.chest = t.chest('cargo'); out.locked = !WORLD.chests.find((x) => x.def.id === 'cargo').unlocked;
    return out;
  });
  if (crash) {
    check(crash.dlg && crash.core === 1 && crash.main === 1, 'crash site: walk to the professor, talk, receive the Equilibrium Core ' + JSON.stringify(crash));
    check(/^1\. /.test(crash.svOpt) && crash.svOpt !== '', 'dialogue options re-render when switching language mid-conversation: ' + crash.svOpt);
    check(crash.shard === 1 && crash.herb >= 3, 'walking onto glowing pickups collects them');
    check(crash.fight.left === 0 && crash.kills >= 2 && crash.locked, 'scavengers attack near the wreck and are beaten in real time; Stealth 0 cannot pick the cargo lock ' + JSON.stringify(crash.fight));
  }
  await shot(page, 'crash');

  // hantverk: salva av örter (mekanikern kan ritningen)
  const craft = await ev(page, () => { const { CRAFT, CHAR, UI } = window.__game; UI.openPanel('craft'); const btns = document.querySelectorAll('#panel-body [data-r]').length; const before = CHAR.count('salve'); const ok = CRAFT.craft('salve'); const fl = CRAFT.can('flintlock'); CRAFT.craft('flintlock'); UI.closePanel(); return { btns, ok, salve: CHAR.count('salve') - before, flint: CHAR.count('flintlock'), fl }; });
  if (craft) check(craft.btns >= 2 && craft.ok && craft.salve === 1 && craft.fl && craft.flint === 1, 'crafting: salve from herbs and a flintlock from parts ' + JSON.stringify(craft));

  // världskartan via utgången
  const mapOpen = await ev(page, () => { const t = window.__t, { WORLD, UI } = window.__game; t.from = WORLD.id; for (const it of WORLD.interact.values()) if (it.type === 'exit') { window.__game.GAME.walkTo(it.c, it.r); break; } t.run(() => UI.panel === 'map', 3000); return { panel: UI.panel, btns: [...document.querySelectorAll('[data-go]')].map((b) => b.dataset.go) }; });
  if (mapOpen) check(mapOpen.panel === 'map' && mapOpen.btns.includes('blackford') && !mapOpen.btns.includes('ruins'), 'walking onto the road opens the world map; Blackford is known, the ruins are not yet ' + JSON.stringify(mapOpen));
  await shot(page, 'map');

  // ---------- Blackford ----------
  const city = await ev(page, () => {
    const { GAME, CHAR, QUESTS, WORLD, COMBAT, DIALOGUE, ACTORS } = window.__game, t = window.__t, out = {};
    t.zone('blackford'); out.main2 = QUESTS.stage('main');
    t.talkTo('holloway'); out.gateOpts = t.opts(); t.pick('o.holloway.mech'); DIALOGUE.close();
    out.gate = !!GAME.flags.gateOpen; t.walk(17, 22); out.main3 = QUESTS.stage('main'); out.how = GAME.quests.main.how;
    // Seraphine går med för skärvan
    t.say('seraphine', 'o.seraphine.give'); out.sera = GAME.inParty('seraphine');
    // ångpannan: Molly ger uppdraget, Reparation 3 lagar den
    t.say('molly', 'o.molly.boiler'); t.useObject('boiler'); t.pick('o.boiler.fix'); DIALOGUE.close(); out.boiler = !!GAME.flags.boilerDone;
    t.say('molly', 'o.molly.done'); out.boilerDone = QUESTS.done('boiler');
    // Thorne: berätta om kärnan, fråga vem, svär trohet till gillet
    t.say('thorne', 'o.thorne.core', 'o.thorne.who'); out.main4 = QUESTS.stage('main');
    t.say('thorne', 'o.thorne.pledge'); out.ally = GAME.flags.ally;
    // skulden: Garrick ger uppdraget, Nells gäng tas i realtid
    t.say('garrick', 'o.garrick.debt', 'o.garrick.accept');
    t.talkTo('nell'); out.nellOpts = t.opts(); t.pick('o.any.attack'); DIALOGUE.close(); window.__game.step(5);
    out.rtFightStart = COMBAT.active; out.mode = GAME.mode;
    out.fight = t.fight(); out.debt1 = QUESTS.stage('debt'); out.debtHow = GAME.quests.debt?.how;
    t.say('garrick', 'o.garrick.debtdone'); out.debtDone = QUESTS.done('debt'); out.schemAxe = CHAR.count('sch_steamaxe');
    out.kills = CHAR.s.kills; out.level = CHAR.s.level;
    return out;
  });
  if (city) {
    check(city.main2 === 2 && city.gateOpts.includes('o.holloway.mech') && city.gate && city.main3 === 3, 'Blackford: the mechanic background talks the gate open, entering the city advances the main quest ' + JSON.stringify({ m2: city.main2, g: city.gate, m3: city.main3, how: city.how }));
    check(city.sera, 'Seraphine joins for the aether shard');
    check(city.boiler && city.boilerDone, 'boiler quest: Repair 3 fixes the boiler and Molly pays');
    check(city.main4 === 4 && city.ally === 'guild', 'Thorne learns of the Core and the player pledges to the Gearwright Guild');
    check(city.nellOpts.includes('o.nell.str') && city.rtFightStart && city.mode === 'rt' && city.fight.left === 0 && !city.fight.active && city.debt1 === 1 && city.debtHow === 'violent' && city.debtDone && city.schemAxe === 1,
      'real-time combat: Nell\'s gang is beaten, the debt quest resolves violently and Garrick pays ' + JSON.stringify(city.fight));
  }
  await shot(page, 'blackford');

  // sparning och laddning
  const sl = await ev(page, () => {
    const { GAME, CHAR, WORLD, ACTORS } = window.__game, t = window.__t;
    const saved = GAME.save(); const gold = CHAR.s.gold, tile = ACTORS.tile(GAME.player).join(), party = GAME.partyIds.join();
    CHAR.s.gold = 1; GAME.flags.gateOpen = 0; t.walk(20, 20);
    const loaded = GAME.load(); window.__game.step(5);
    return { saved, loaded, gold: CHAR.s.gold === gold, gate: GAME.flags.gateOpen, zone: WORLD.id, tile: ACTORS.tile(GAME.player).join() === tile, party: GAME.partyIds.join() === party && GAME.comps.length === 1 };
  });
  if (sl) check(sl.saved && sl.loaded && sl.gold && sl.gate === 1 && sl.zone === 'blackford' && sl.tile && sl.party, 'save and load restore gold, flags, zone, position and companions ' + JSON.stringify(sl));

  // ---------- stationen: turbaserad strid ----------
  const station = await ev(page, () => {
    const { GAME, CHAR, QUESTS, WORLD, COMBAT, DIALOGUE, ACTORS, UI } = window.__game, t = window.__t, out = {};
    out.walked = t.exit('station'); t.run(() => WORLD.id === 'station' && GAME.player, 200); window.__game.step(3); out.zone = WORLD.id;
    t.say('ophelia', 'o.ophelia.rats'); out.key = CHAR.count('depotkey');
    GAME.toggleMode(); out.mode = GAME.mode;
    // depågrinden öppnas med nyckeln; urverksråttorna där inne upptäcker gruppen
    out.fencedCalm = !COMBAT.active;
    t.useObject('depotgate'); t.pick('o.depotgate.key'); out.depot = !!GAME.flags.depotOpen;
    GAME.walkTo(20, 17); t.run(() => COMBAT.active, 600); window.__game.step(3);
    out.tbActive = COMBAT.active; out.orderLen = COMBAT.order.length; out.banner = !document.getElementById('turn-banner').classList.contains('hidden');
    out.orbs = document.querySelectorAll('#ap-orbs i').length;
    out.fight = t.fight(); out.vermin = QUESTS.stage('vermin');
    GAME.toggleMode();
    t.say('ophelia', 'o.ophelia.ratsdone', 'o.ophelia.log'); out.main5 = QUESTS.stage('main'); out.ruins = !!GAME.flags.ruinsKnown;
    // Hilda: lagret öppnas med nyckeln, verktygslådan hämtas
    t.say('hilda', 'o.hilda.join');
    t.chest('toolbox'); out.lootPanel = UI.panel; if (UI.panel === 'loot') GAME.lootAll(UI.lootRef); out.gotToolbox = CHAR.count('toolbox');
    t.say('hilda', 'o.hilda.give'); out.toolbox = CHAR.count('toolbox'); out.hilda = GAME.inParty('hilda'); out.party = GAME.comps.length;
    // läs ritningarna: tekniken drar mot Tech
    for (const id of ['sch_spider', 'sch_steamaxe', 'sch_repeater']) if (CHAR.count(id)) { UI.invSel = id; UI.invAction('read', id); }
    out.apt = CHAR.apt(); out.sera = GAME.inParty('seraphine');
    return out;
  });
  if (station) {
    check(station.zone === 'station' && station.key === 1, 'the east road leads to the station; Ophelia hands over the depot key');
    check(station.mode === 'tb' && station.fencedCalm && station.tbActive && station.orderLen >= 3 && station.banner && station.orbs > 0 && station.fight.left === 0 && station.fight.tbTurns > 0 && station.vermin === 1,
      'turn-based combat: initiative order, AP orbs, the clockwork rats are destroyed ' + JSON.stringify(station.fight));
    check(station.main5 === 5 && station.ruins, 'the freight log reveals the sunken ruins');
    check(station.depot && station.gotToolbox === 1 && station.toolbox === 0 && station.hilda && station.party === 2, 'Hilda joins once her toolbox is fetched from the depot ' + JSON.stringify({ d: station.depot, h: station.hilda, lp: station.lootPanel, got: station.gotToolbox, tb: station.toolbox, p: station.party }));
    check(station.apt <= -50 && station.sera, 'reading schematics pulls the aptitude towards Tech; Seraphine warns but stays ' + station.apt);
  }
  await shot(page, 'station');

  // ---------- bakhåll på vägen ----------
  const road = await ev(page, () => {
    const { GAME, WORLD, COMBAT, UI } = window.__game, t = window.__t, out = {};
    t.zone('ruins', { ambush: true }); out.zone = WORLD.id; window.__game.step(30); out.active = COMBAT.active; out.foes = t.hostiles().length;
    out.fight = t.fight(); out.dest = GAME.travelDest;
    t.from = 'road'; out.walked = t.exit('continue'); t.run(() => WORLD.id === 'ruins', 200); window.__game.step(3); out.after = WORLD.id;
    return out;
  });
  if (road) check(road.zone === 'road' && road.active && road.foes > 0 && road.fight.left === 0 && road.after === 'ruins', 'a forced ambush on the road: fight, then walk off the edge to continue to the ruins ' + JSON.stringify(road));

  // ---------- ruinerna: Silas och slutet ----------
  const ruins = await ev(page, () => {
    const { GAME, CHAR, QUESTS, WORLD, COMBAT, DIALOGUE, ACTORS } = window.__game, t = window.__t, out = {};
    out.main6 = QUESTS.stage('main'); out.dark = WORLD.def.dark;
    const errs = [];
    for (let k = 0; k < 8 && !DIALOGUE.open; k++) { try { t.talkTo('silas'); } catch (e) { errs.push(e.message); } if (!DIALOGUE.open) errs.push(JSON.stringify(t.fight())); }
    if (!DIALOGUE.open) throw new Error('Silas never reached: ' + errs.slice(-3).join(' | '));
    out.silasOpts = t.opts(); t.pick('o.silas.tech'); out.bound = !!GAME.flags.colossusBound; out.node = DIALOGUE.st.node; t.pick('o.any.attack'); out.closed = !DIALOGUE.open; window.__game.step(10);
    out.fight = t.fight(); out.main7 = QUESTS.stage('main'); out.how = GAME.quests.main.how;
    out.journal = CHAR.count('journal'); out.known = ['undercity', 'whisperwood'].every((z) => GAME.flags['disc_' + z]);
    t.useObject('altar'); out.altarNode = DIALOGUE.st.node; t.pick('leave'); out.notEnd = GAME.state === 'play';
    out.heals = t.heals; out.level = CHAR.s.level;
    return out;
  });
  if (ruins) {
    check(ruins.main6 === 6 && ruins.dark === 1, 'entering the sunken ruins advances the main quest');
    check(ruins.silasOpts.includes('o.silas.tech') && ruins.bound && ruins.fight.left === 0 && ruins.main7 === 7 && ruins.how === 'technical', 'a Tech-leaning character jams the Colossus and defeats Silas ' + JSON.stringify(ruins.fight));
    check(ruins.journal === 1 && ruins.known && ruins.altarNode === 'vision' && ruins.notEnd, 'Act II begins: Silas\'s journal points to the Undercity and the Whisperwood; the altar shows a vision instead of ending the game ' + JSON.stringify({ j: ruins.journal, k: ruins.known, n: ruins.altarNode, lvl: ruins.level }));
  }
  await shot(page, 'ruins');

  // ---------- akt II: Undercity ----------
  // hjälpare: prata med någon och slåss mot det som står i vägen tills samtalet öppnas
  await page.evaluate(() => { const t = window.__t, { DIALOGUE } = window.__game; t.talkFight = (npc) => { const errs = []; for (let k = 0; k < 8 && !DIALOGUE.open; k++) { try { t.talkTo(npc); } catch (e) { errs.push(e.message); } if (!DIALOGUE.open) errs.push(JSON.stringify(t.fight())); } if (!DIALOGUE.open) throw new Error(npc + ' never reached: ' + errs.slice(-3).join(' | ')); }; });
  const under = await ev(page, () => {
    const { GAME, CHAR, QUESTS, WORLD, COMBAT, DIALOGUE, ACTORS } = window.__game, t = window.__t, out = {};
    t.zone('blackford'); t.useObject('hatch'); t.pick('o.hatch.down'); t.run(() => WORLD.id === 'undercity' && GAME.player, 400); window.__game.step(5);
    out.zone = WORLD.id; out.mini = !document.getElementById('mini').classList.contains('hidden');
    // gift och motgift
    const P = GAME.player, hp0 = P.hp; window.__game.STATUS.apply(P, 'poison'); window.__game.step(90); out.poisonDmg = hp0 - P.hp; out.tag = !!document.querySelector('.st-tag');
    CHAR.add('antidote', 1); COMBAT.useItem(P, 'antidote'); out.cured = !P.status.poison;
    // Mott ger slemuppdraget; slemdrottningen delar sig när hon dör
    // ställ figuren bredvid Mott så att vägen dit inte går förbi cisternen (då kan slemdrottningen dö för tidigt)
    { const m = t.actor('mott'), [mc, mr] = ACTORS.tile(m); for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const c = mc + dc, r = mr + dr; if (!WORLD.blocked(c, r) && !ACTORS.at(c, r)) { P.path = null; P.pos.x = c; P.pos.z = r; break; } } window.__game.step(2); }
    t.talkFight('mott'); t.pick('o.mott.favor'); DIALOGUE.close(); out.slime0 = QUESTS.stage('slime');
    let splits = 0; const baseSummon = GAME.summon; GAME.summon = function (type, near) { if (type === 'slime' || type === 'slimelet') splits++; return baseSummon.call(this, type, near); };
    out.fight = t.fight(40000); GAME.summon = baseSummon; out.splits = splits; out.slime1 = QUESTS.stage('slime');
    t.talkFight('mott'); out.mottOpts = t.opts(); t.pick('o.mott.done'); DIALOGUE.close(); out.slimeDone = QUESTS.done('slime'); out.main8 = QUESTS.stage('main'); out.ash = !!GAME.flags.disc_ashworks;
    return out;
  });
  if (under) {
    check(under.zone === 'undercity' && under.mini, 'the hatch in Blackford leads down into the Undercity; the minimap is shown ' + JSON.stringify({ z: under.zone }));
    check(under.poisonDmg > 0 && under.tag && under.cured, 'poison hurts over time, shows a status tag and an antidote cures it ' + under.poisonDmg);
    check(under.slime0 === 0 && under.fight.left === 0 && under.splits >= 2 && under.slime1 === 1, 'the slime queen splits into slimes when she dies ' + JSON.stringify({ f: under.fight, s: under.splits }));
    check(under.slimeDone && under.main8 === 8 && under.ash, 'Mott pays for the slimes and tells where the Architect builds: the Ashworks ' + JSON.stringify({ o: under.mottOpts, m: under.main8 }));
  }
  await shot(page, 'undercity');

  // ---------- Ashworks ----------
  const ash = await ev(page, () => {
    const { GAME, CHAR, QUESTS, WORLD, DIALOGUE } = window.__game, t = window.__t, out = {};
    t.zone('ashworks'); out.zone = WORLD.id; out.calm = t.hostiles().filter((h) => h.group === 'foundry' && h.aggro).length === 0;
    t.useObject('shiftlock'); t.pick('o.shiftlock.wire'); window.__game.step(10); out.pen = !!GAME.flags.penOpen; out.strike = QUESTS.stage('strike');
    t.talkFight('tamsin'); out.tOpts = t.opts(); t.pick('o.tamsin.join'); out.tNode = DIALOGUE.st.node; DIALOGUE.close(); out.strikeDone = QUESTS.done('strike'); out.flamer = CHAR.s.schem.includes('sch_flamer') || CHAR.count('sch_flamer') > 0;
    t.talkFight('grist'); t.pick('o.grist.arch'); out.gOpts = t.opts(); t.pick('o.grist.free'); DIALOGUE.close();
    out.main9 = QUESTS.stage('main'); out.pass = CHAR.count('dockpass'); out.sky = !!GAME.flags.disc_skydock;
    return out;
  });
  if (ash) {
    check(ash.zone === 'ashworks' && ash.pen && ash.strike === 1, 'Repair 3 rewires the shift lock and frees the workers in the Ashworks');
    check(ash.strikeDone && ash.tNode === 'full' && ash.flamer, 'Tamsin thanks you with the flamer schematic; the party is full so she stays ' + JSON.stringify({ o: ash.tOpts, n: ash.tNode }));
    check(ash.gOpts.includes('o.grist.free') && ash.main9 === 9 && ash.pass === 1 && ash.sky, 'with the workers free, Foreman Grist hands over the dock pass to the Skydock ' + JSON.stringify(ash.gOpts));
  }
  await shot(page, 'ashworks');

  // ---------- Whisperwood ----------
  const wood = await ev(page, () => {
    const { GAME, CHAR, QUESTS, WORLD, DIALOGUE, ACTORS } = window.__game, t = window.__t, out = {};
    t.zone('whisperwood'); out.zone = WORLD.id;
    t.talkFight('bramble'); t.pick('o.bramble.help'); DIALOGUE.close(); out.blight0 = QUESTS.has('blight');
    // en nivåpoäng i Reparation och två kugghjul räcker för att laga hjärtträdets rötter
    out.spent = CHAR.spendSkill('repair'); if (CHAR.count('gear') < 2) CHAR.add('gear', 2);
    out.queen = !!ACTORS.list.find((a) => a.ftype === 'thornqueen' && !a.dead);
    for (let k = 0; k < 6 && !DIALOGUE.open; k++) { try { t.useObject('hearttree'); } catch (e) { t.fight(); } }
    out.treeOpts = DIALOGUE.open ? t.opts() : []; t.pick('o.hearttree.tech'); DIALOGUE.close();
    out.queenGone = !ACTORS.list.find((a) => a.ftype === 'thornqueen' && !a.dead) && !!GAME.flags.queenGone;
    t.talkFight('bramble'); t.pick('o.bramble.done'); DIALOGUE.close(); out.blightDone = QUESTS.done('blight') && !!GAME.flags.blightDone; out.tome = CHAR.count('tome_ember');
    return out;
  });
  if (wood) check(wood.zone === 'whisperwood' && wood.blight0 && wood.queen && wood.spent && wood.treeOpts.includes('o.hearttree.tech') && wood.queenGone && wood.blightDone && wood.tome === 1,
    'Whisperwood: Repair 4 and two gears heal the heart tree, the Thorn Queen fades and Bramble gives an ember tome ' + JSON.stringify(wood));
  await shot(page, 'whisperwood');

  // ---------- Skydock och slutet ----------
  const sky = await ev(page, () => {
    const { GAME, CHAR, QUESTS, WORLD, COMBAT, DIALOGUE, ACTORS } = window.__game, t = window.__t, out = {};
    t.zone('skydock'); out.zone = WORLD.id; out.main10 = QUESTS.stage('main');
    const v = t.actor('vane'); out.aegis = v ? v.aegis || 0 : -1;
    for (let k = 0; k < 6 && !DIALOGUE.open; k++) { try { t.useObject('gangway'); } catch (e) { t.fight(); } }
    t.pick('o.gangway.pass'); out.gangway = !!GAME.flags.gangwayOpen;
    t.talkFight('vane'); out.vOpts = t.opts(); out.apt = CHAR.apt();
    const tech = [...document.querySelectorAll('#dlg-opts .opt')][DIALOGUE.st.opts.findIndex((o) => o.t === 'o.vane.tech')];
    if (tech && !tech.disabled) { t.pick('o.vane.tech'); out.how = 'tech'; } else { t.pick('o.any.attack'); out.how = 'fight'; }
    DIALOGUE.close(); window.__game.step(10); out.drones = ACTORS.list.filter((a) => a.ftype === 'drone' && a.group === 'sovereign' && !a.dead).length;
    out.fight = t.fight(40000); out.main11 = QUESTS.stage('main'); out.vaneDead = !t.actor('vane');
    t.useObject('heart'); out.hOpts = t.opts(); t.pick('o.heart.people'); window.__game.step(80);
    out.state = GAME.state; out.end = !document.getElementById('screen-end').classList.contains('hidden'); out.endText = document.getElementById('end-box').textContent.slice(0, 90);
    out.done = QUESTS.order.filter((q) => QUESTS.done(q)); out.heals = t.heals; out.level = CHAR.s.level;
    return out;
  });
  if (sky) {
    check(sky.zone === 'skydock' && sky.main10 === 10 && sky.aegis === 0 && sky.gangway, 'the Skydock: the dock pass opens the gangway; with the blight lifted Vane has no aegis ' + JSON.stringify({ m: sky.main10, a: sky.aegis }));
    check(sky.fight.left === 0 && sky.main11 === 11 && sky.vaneDead && (sky.how !== 'tech' || sky.drones === 0), 'Architect Vane is defeated on the Sovereign (' + sky.how + ', aptitude ' + sky.apt + ') ' + JSON.stringify(sky.fight));
    check(sky.hOpts.includes('o.heart.guild') && sky.hOpts.includes('o.heart.people') && sky.state === 'end' && sky.end && sky.done.includes('main') && sky.done.length >= 9,
      'the heart engine offers the Guild and the people\'s ending; the end screen lists resolved quests ' + JSON.stringify({ o: sky.hOpts, done: sky.done, lvl: sky.level, heals: sky.heals, txt: sky.endText }));
  }
  await shot(page, 'end');

  // ---------- förbättringar: inställningar, packning, stridskänsla, vatten, liv, bestiarium, tips, musik ----------
  await page.close();
  const pi = await open({ width: 1280, height: 720 });
  await pi.evaluate(() => { localStorage.setItem('aether-iron.lang', 'en'); localStorage.removeItem('aether-iron.settings'); localStorage.removeItem('aether-iron.tips'); });
  await pi.click('#btn-new'); await pi.click('#btn-begin');
  const imp = await ev(pi, () => {
    const G = window.__game, { GAME, WORLD, ACTORS, COMBAT, UI, SETTINGS, AUDIO, CHAR } = G, t = window.__t, out = {};
    G.step(30);
    // inställningar: menyn har en knapp, låg kvalitet stänger av skuggor och glöd, allt sparas
    UI.openPanel('menu'); out.menuBtn = !!document.querySelector('[data-m="settings"]'); document.querySelector('[data-m="settings"]').click();
    out.setPanel = UI.panel; out.sliders = document.querySelectorAll('#panel-body [data-s]').length;
    document.querySelector('[data-q="low"]').click(); out.lowFx = G.SETTINGS.fx;
    document.querySelector('[data-u="115"]').click(); out.ui = getComputedStyle(document.documentElement).getPropertyValue('--ui').trim();
    out.saved = JSON.parse(localStorage.getItem('aether-iron.settings') || '{}');
    document.querySelector('[data-q="high"]').click(); document.querySelector('[data-u="100"]').click();
    UI.closePanel();
    // packningen: kategoriflikar, val visar jämförelse
    UI.openPanel('inv'); out.inv = { grid: !!document.querySelector('.inv2'), tabs: document.querySelectorAll('.inv-tabs [data-cat]').length, cards: document.querySelectorAll('.eq-card').length };
    const cell = document.querySelector('.inv2 [data-sel]'); if (cell) cell.click(); out.inv.detail = !!document.querySelector('.inv2 .detail');
    UI.closePanel();
    // stridskänsla: träffblink, knuff, träffpaus, blodpöl
    const f = ACTORS.list.find((a) => a.ftype === 'scav' && !a.dead), P = GAME.player; P.pos.x = f.pos.x - 1.2; P.pos.z = f.pos.z; G.step(2);
    const hp0 = f.hp; COMBAT.damage(f, 3, P, false); out.juice = { flash: f.flash > 0, kb: !!f.kb, stop: G.JUICE.stop > 0, hit: f.hp < hp0 };
    const ft = document.querySelectorAll('.ft').length; out.juice.float = ft > 0;
    t.fight(); G.step(40);
    let pools = 0; WORLD.group.traverse((o) => { if (o.material && o.material.map && o.material.depthWrite === false && o.geometry && o.geometry.type === 'PlaneGeometry' && o.position.y > 0.03 && o.position.y < 0.04) pools++; }); out.pools = pools;
    // bestiariet räknar besegrade fiender och journalen har en flik
    out.best = JSON.parse(JSON.stringify(GAME.flags.bestiary || {}));
    UI.journalTab = 'codex'; UI.openPanel('journal'); out.bestList = document.querySelectorAll('[data-best]').length; out.bestKnown = document.querySelectorAll('[data-best]:not([disabled])').length;
    const kb = document.querySelector('[data-best]:not([disabled])'); if (kb) kb.click(); out.bestArt = !!document.querySelector('#best-art') && !!document.querySelector('.lore');
    UI.closePanel(); UI.journalTab = 'active';
    // tips visas vid behov och kan stängas
    out.tipShown = !document.getElementById('tipbox').classList.contains('hidden'); out.tipText = document.getElementById('tipbox').textContent.slice(0, 60);
    // vatten: dammen i vrakzonen och ankdammen i skogen får vattenskuggaren
    const water = () => { let n = 0; WORLD.group.traverse((o) => { if (o.material && o.material.uniforms && o.material.uniforms.uMask) n++; }); return n; };
    out.water = { crash: water() };
    t.zone('whisperwood'); out.water.wood = water();
    // miljöliv: folk på gatorna i Blackford, fåglar över staden
    t.zone('blackford'); G.step(10); let folk = 0, birds = 0; WORLD.group.traverse((o) => { if (o.isGroup && o.children.length === 3 && o.children[0].material && o.children[0].material.side === 2) birds++; }); out.birds = birds;
    const fp0 = []; WORLD.group.children.forEach((o) => { if (o.isGroup && o.children[0] && o.children[0].isGroup && !ACTORS.list.some((a) => a.mesh === o)) { folk++; fp0.push(o.position.clone()); } });
    G.step(600); let movedFolk = 0, i = 0; WORLD.group.children.forEach((o) => { if (o.isGroup && o.children[0] && o.children[0].isGroup && !ACTORS.list.some((a) => a.mesh === o)) { if (fp0[i] && fp0[i].distanceTo(o.position) > 0.5) movedFolk++; i++; } });
    out.folk = folk; out.movedFolk = movedFolk;
    // musiken byter tema per zon
    AUDIO.setZone('ashworks'); out.music = { ash: AUDIO.theme().bpm, meter: AUDIO.theme().meter }; AUDIO.setZone('whisperwood'); out.music.wood = !!AUDIO.theme().arp; AUDIO.setZone('blackford');
    // slutskärmen visar statistik
    UI.showEnd('guild'); out.endStats = document.querySelectorAll('.end-stats b').length; UI.showScreen(null);
    return out;
  });
  if (imp) {
    check(imp.menuBtn && imp.setPanel === 'settings' && imp.sliders === 4 && imp.saved.quality === 'low' && imp.saved.ui === 115 && imp.ui === '1.15' && imp.lowFx < 0.5, 'settings: four volume sliders, quality and interface size apply and are saved ' + JSON.stringify({ q: imp.saved.quality, ui: imp.ui, fx: imp.lowFx }));
    check(imp.inv.grid && imp.inv.tabs >= 3 && imp.inv.cards >= 2 && imp.inv.detail, 'inventory: equipment, category tabs and item grid ' + JSON.stringify(imp.inv));
    check(imp.juice.flash && imp.juice.kb && imp.juice.stop && imp.juice.hit && imp.juice.float, 'combat feel: a hit flashes, knocks back, pauses briefly and floats a number ' + JSON.stringify(imp.juice));
    check(imp.best.scav && imp.best.scav.k >= 1 && imp.bestList === 26 && imp.bestKnown >= 1 && imp.bestArt, 'bestiary: defeated foes are counted and described in the journal ' + JSON.stringify({ best: imp.best, list: imp.bestList, known: imp.bestKnown }));
    check(imp.tipShown && imp.tipText.length > 10, 'a tutorial tip is shown: ' + imp.tipText);
    check(imp.water.crash === 1 && imp.water.wood >= 1, 'water surfaces get the animated water shader ' + JSON.stringify(imp.water));
    check(imp.folk === 5 && imp.movedFolk >= 2 && imp.birds >= 3, 'Blackford has townsfolk walking the streets and birds overhead ' + JSON.stringify({ folk: imp.folk, moved: imp.movedFolk, birds: imp.birds }));
    check(imp.music.ash === 100 && imp.music.meter === 4 && imp.music.wood, 'each zone has its own music theme ' + JSON.stringify(imp.music));
    check(imp.endStats === 6, 'the end screen lists journey statistics');
  }
  await pi.close();
  const ms = await open({ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await ms.evaluate(() => localStorage.setItem('aether-iron.lang', 'en'));
  await ms.click('#btn-new'); await ms.click('#btn-begin');
  const mset = await ev(ms, () => {
    const { UI } = window.__game, out = {}; window.__game.step(20);
    const fits = () => { const r = document.getElementById('panel').getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1; };
    UI.openPanel('settings'); out.settings = fits(); out.small = [...document.querySelectorAll('#panel-body button')].filter((b) => b.offsetHeight < 36).length;
    UI.openPanel('inv'); out.inv = fits(); UI.journalTab = 'codex'; UI.openPanel('journal'); out.codex = fits(); UI.journalTab = 'active';
    return out;
  });
  await shot(ms, 'mobile-codex');
  await ms.evaluate(() => window.__game.UI.openPanel('settings')); await shot(ms, 'mobile-settings');
  if (mset) check(mset.settings && mset.inv && mset.codex && mset.small === 0, 'mobile 390×844: settings, inventory and bestiary panels fit ' + JSON.stringify(mset));
  await ms.close();

  // ---------- dialog, sparplatser, hjälp, anfallsposer ----------
  const pr = await open({ width: 1280, height: 720 });
  await pr.evaluate(() => { localStorage.setItem('aether-iron.lang', 'en'); localStorage.removeItem('aether-iron.settings'); });
  await pr.click('#btn-new'); await pr.click('#btn-begin');
  const r3 = await ev(pr, () => {
    const G = window.__game, { GAME, ACTORS, COMBAT, UI, DIALOGUE, SETTINGS, CHAR, TYPER, TALK, SAVES, CONFIG } = G, t = window.__t, out = {};
    SETTINGS.set('tips', false); G.step(30);
    // pratbubblan över professorn, framskriven text och vad som redan är sagt
    const wren = t.actor('wren'); TALK.refresh(); out.mark = !!(wren && wren.talkMark && wren.talkMark.visible);
    t.talkTo('wren'); out.typing = TYPER.st.active; const len0 = document.getElementById('dlg-text').textContent.length;
    G.step(4); const len1 = document.getElementById('dlg-text').textContent.length;
    G.step(400); const len2 = document.getElementById('dlg-text').textContent.length;
    out.type = { len0, len1, len2, total: TYPER.st.total, done: !TYPER.st.active };
    const first = DIALOGUE.st.opts.findIndex((o) => !o.attack && !o.shop && !o.chk && o.t !== 'leave'); const key = DIALOGUE.st.opts[first] && DIALOGUE.st.opts[first].t;
    DIALOGUE.choose(first); G.step(2); out.heard = !!(GAME.flags.heard && GAME.flags.heard.wren && GAME.flags.heard.wren.includes(key));
    if (DIALOGUE.open) DIALOGUE.close(); G.step(2);
    // när allt är hört försvinner bubblan
    const d = DIALOGUE.D.wren, n = d.n[d.start()]; GAME.flags.heard.wren = n.o.map((o) => o.t); TALK.refresh(); out.markGone = !wren.talkMark.visible;
    // med inställningen av visas hela repliken direkt
    SETTINGS.set('typeText', false); t.talkTo('wren'); out.instant = !TYPER.st.active && document.getElementById('dlg-text').textContent.length > 20; DIALOGUE.close(); SETTINGS.set('typeText', true); G.step(2);
    // sparplatser: spara på plats 1 med bild, panelen visar fyra rader, laddning återställer
    const gold = CHAR.s.gold; out.saved = SAVES.saveTo(1); const sd = SAVES.read(SAVES.keys[1]);
    out.thumb = !!(sd && sd.thumb && sd.thumb.startsWith('data:image/jpeg')); out.latest = SAVES.latest() === SAVES.keys[1];
    UI.openPanel('menu'); document.querySelector('[data-m="save"]').click(); out.panel = UI.panel; out.rows = document.querySelectorAll('.sv-row').length; out.imgs = document.querySelectorAll('.sv-row img').length;
    out.title = document.getElementById('panel-title').textContent;
    document.querySelector('[data-save="1"]').click(); out.ask = !!document.querySelector('[data-yes]'); document.querySelector('[data-no]').click();
    UI.closePanel(); CHAR.s.gold = gold + 77; out.loaded = SAVES.loadFrom(1); G.step(5); out.goldBack = CHAR.s.gold === gold;
    out.key = CONFIG.saveKey === SAVES.keys[0];
    // hjälpen öppnas med H och från menyn
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' })); out.help = UI.panel === 'help' && document.querySelectorAll('.help tr').length >= 14 && document.querySelectorAll('.help kbd').length > 15;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' })); out.helpClosed = UI.panel !== 'help';
    UI.openPanel('menu'); out.helpBtn = !!document.querySelector('[data-m="help"]'); UI.closePanel();
    // anfallsposer: skjutvapen siktar, besvärjelser lyfter armarna, tunga vapen svingas över huvudet
    const P = GAME.player, B = P.body, pose = (kind) => { P.atkKind = kind; P.anim.atk = 0.6; ACTORS.update(0.016, GAME.time); return +B.armR.rotation.x.toFixed(2); };
    out.pose = { gun: pose('gun'), cast: pose('cast'), heavy: pose('heavy') };
    P.anim.atk = 0; ACTORS.update(0.016, GAME.time); out.pose.reset = P.atkKind === null && B.armR.rotation.z === 0;
    const f = ACTORS.list.find((a) => a.hostile && !a.dead); if (f) { P.pos.x = f.pos.x - 1; P.pos.z = f.pos.z; G.step(2); COMBAT.attack(P, f); out.pose.kind = P.atkKind; }
    return out;
  });
  if (r3) {
    check(r3.mark && r3.markGone && r3.heard, 'a speech bubble marks people with something new to say and goes away once it is heard ' + JSON.stringify({ m: r3.mark, h: r3.heard, g: r3.markGone }));
    check(r3.typing && r3.type.len0 < 8 && r3.type.len1 > r3.type.len0 && r3.type.len1 < r3.type.total && r3.type.done && r3.type.len2 >= r3.type.total && r3.instant, 'dialogue text is typed out with voice blips and can be shown at once ' + JSON.stringify(r3.type));
    check(r3.saved && r3.thumb && r3.latest && r3.panel === 'saves' && r3.rows === 4 && r3.imgs >= 1 && r3.title === 'Saved games' && r3.ask && r3.loaded && r3.goldBack && r3.key, 'save slots: three slots plus quicksave, with a picture; overwriting asks first; loading restores ' + JSON.stringify({ s: r3.saved, th: r3.thumb, l: r3.latest, p: r3.panel, rows: r3.rows, imgs: r3.imgs, t: r3.title, a: r3.ask, ld: r3.loaded, g: r3.goldBack, k: r3.key }));
    check(r3.help && r3.helpClosed && r3.helpBtn, 'the controls help opens with H and from the menu');
    check(r3.pose.gun < -1 && r3.pose.cast < -1.5 && r3.pose.heavy < -1 && r3.pose.reset && !!r3.pose.kind, 'attacks pose the arms: aiming, casting, overhead swings ' + JSON.stringify(r3.pose));
  }
  await pr.evaluate(() => { const U = window.__game.UI; U.savesMode = 'load'; U.openPanel('saves'); }); await shot(pr, 'saves-panel');
  await pr.close();
  const mh = await open({ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await mh.evaluate(() => { localStorage.setItem('aether-iron.lang', 'en'); });
  await mh.click('#btn-new'); await mh.click('#btn-begin');
  const mfit = await ev(mh, () => {
    const { UI, SAVES, SETTINGS } = window.__game, out = {}; SETTINGS.set('tips', false); window.__game.step(20); SAVES.saveTo(2);
    const fits = () => { const r = document.getElementById('panel').getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1; };
    const wide = () => [...document.querySelectorAll('#panel-body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length;
    UI.savesMode = 'save'; UI.openPanel('saves'); out.saves = fits(); out.savesWide = wide();
    UI.openPanel('help'); out.help = fits(); out.helpWide = wide();
    return out;
  });
  await shot(mh, 'mobile-help');
  if (mfit) check(mfit.saves && mfit.help && mfit.savesWide === 0 && mfit.helpWide === 0, 'mobile 390×844: the save slots and help panels fit ' + JSON.stringify(mfit));
  await mh.close();

  // ---------- skärmdumpar och mobil ----------
  if (SHOTS) {
    const p2 = await open({ width: 1280, height: 720 });
    await p2.evaluate(() => { localStorage.setItem('aether-iron.lang', 'en'); });
    await shot(p2, 'title'); await p2.close();
  }
  const mob = await open({ width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await mob.evaluate(() => localStorage.setItem('aether-iron.lang', 'en'));
  await shot(mob, 'mobile-title');
  await mob.click('#btn-new'); await shot(mob, 'mobile-create'); await mob.click('#btn-begin');
  const m = await mob.evaluate(() => {
    const { GAME } = window.__game, t = window.__t; window.__game.step(30);
    const r = (id) => document.getElementById(id).getBoundingClientRect(), hud = r('hud'), out = { hudFits: hud.left >= 0 && hud.right <= innerWidth + 1 && hud.bottom <= innerHeight + 1 };
    const small = [...document.querySelectorAll('#hud button:not(.hidden), #corner button')].filter((b) => b.offsetParent && (b.offsetWidth < 40 || b.offsetHeight < 40)).map((b) => b.id || b.className);
    out.small = small; t.talkTo('wren'); const d = r('dialogue'); out.dlgFits = d.left >= 0 && d.right <= innerWidth + 1 && d.bottom <= innerHeight + 1;
    return out;
  });
  await shot(mob, 'mobile-dialogue');
  const tap = await mob.evaluate(() => { window.__game.DIALOGUE.close(); const { GAME, ACTORS } = window.__game; return ACTORS.tile(GAME.player); });
  await mob.touchscreen.tap(195, 300); await mob.evaluate(() => window.__game.step(60));
  const moved = await mob.evaluate(() => window.__game.ACTORS.tile(window.__game.GAME.player));
  check(m.hudFits && m.dlgFits && m.small.length === 0, 'mobile 390×844: HUD and dialogue fit, buttons are at least 40 px ' + JSON.stringify(m));
  check(tap.join() !== moved.join(), 'tapping the ground walks there on touch ' + tap + ' → ' + moved);
  await shot(mob, 'mobile-play');

  check(errors.length === 0, 'no console errors ' + errors.slice(0, 5).join(' | '));
  await browser.close();
  console.log(failed ? 'FAILED' : 'ALL OK');
  process.exit(failed ? 1 : 0);
})();
