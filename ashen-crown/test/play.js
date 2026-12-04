// Spelar Ashen Crown i en riktig webbläsare: språk, klassval, mus och tangenter, dialoger, smedja,
// alkemist, väskan (jämför, utrusta, skrota), död och återuppståndelse, sparning och fortsätt,
// och sedan hela spelet (tre zoner och tre bossar) med en bot för varje klass.
// Kör: node ashen-crown/test/play.js   (THREE_DIR=<node_modules/three> för att köra utan internet)
// SHOTS=<mapp> sparar skärmdumpar i 1280×720 och 390×844 (ONLY=shots tar bara dem). CLASSES=vanguard,arcanist väljer klasser för boten (none hoppar över).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const SEED = 7;

async function open(browser, viewport, mobile, errors, query = '', context = null) {
  const page = context ? await context.newPage() : await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (process.env.THREE_DIR) {
    await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => r.fulfill({
      status: 200, contentType: 'application/javascript',
      body: fs.readFileSync(path.join(process.env.THREE_DIR, r.request().url().split('three@0.160.0/')[1])),
    }));
  }
  await page.goto('file://' + path.resolve(__dirname, '../index.html') + query);
  await page.waitForFunction(() => window.__acBooted, null, { timeout: 60000 });
  return page;
}

// Boten spelar genom spelets egna kommandon: pratar med de äldste, handlar, slåss, dricker, tar portaler.
function bot(maxSteps) {
  const G = window.__game, { GAME, PLAYER: P, ENEMIES, WORLD, LOOT, QUESTS, DIALOG, CONFIG } = G;
  const log = [];
  let deaths = 0, steps = 0, lastZone = WORLD.zone, zoneSteps = 0;
  function talkElder() {
    const n = G.NPCS.list.find((x) => x.who === 'elder'); P.pos.set(n.x + 1.5, 0, n.z + 1.5); DIALOG.open('elder');
    for (let i = 0; i < 200 && GAME.modal === 'dlg'; i++) { DIALOG.finish(); DIALOG.choose(0); }
  }
  function shop() {
    if (P.potions < CONFIG.potion.max && P.gold >= CONFIG.potion.price) { G.SHOP.kind = 'alch'; GAME.refill(); }
    for (const it of P.slots) while (it && GAME.upgrade(it)) { /* uppgradera så långt pengarna räcker */ }
    for (const it of P.bag.slice()) for (let s = 0; s < 2; s++) {
      const cur = P.slots[s], a = G.ITEMS.stats(it), b = cur && G.ITEMS.stats(cur);
      if (cur && a.dps > b.dps * 1.05 && a.kind === b.kind && P.bag.includes(it)) GAME.equip(it, s);
    }
    for (const it of P.bag.slice()) GAME.salvage(it);
    for (const it of P.slots) while (it && GAME.upgrade(it)) { /* igen efter skrotningen */ }
    GAME.modal = null;
  }
  const bosses = [];
  for (; steps < maxSteps; steps++) {
    if (GAME.state === 'won') break;
    if (GAME.state === 'dead') { deaths++; log.push(`död i zon ${lastZone} nivå ${P.lvl}`); GAME.respawn(); continue; }
    if (GAME.state === 'dying') { G.step(1); continue; }
    if (GAME.modal) GAME.modal = null;
    const z = WORLD.zone;
    if (z !== lastZone) { lastZone = z; zoneSteps = 0; }
    zoneSteps++;
    if (z === 0) {
      const c = QUESTS.cur(); if (c < 0) { G.step(1); continue; }
      if (QUESTS.main[c] === 'none' || QUESTS.main[c] === 'ready') { talkElder(); G.step(1); continue; }
      shop();
      const portal = WORLD.interact.find((o) => o.kind === 'portal' && o.dest === c + 1);
      if (P.target !== portal) P.setTarget(portal);
      G.step(1); if (zoneSteps > 3000) { log.push('fast i lägret'); break; } continue;
    }
    const zi = z - 1;
    if (P.hp < P.S.maxHp * 0.45) P.drink();
    const shard = LOOT.list.find((l) => l.kind === 'shard');
    const items = LOOT.list.filter((l) => l.kind === 'item' && P.bag.length < P.bagMax);
    const alive = ENEMIES.list.filter((e) => !e.dead && !(e.boss && e.state === 'dormant'));
    const F = WORLD.flow, dist = (e) => { const v = F[WORLD.cellOf(e.pos.z) * WORLD.W + WORLD.cellOf(e.pos.x)]; return v < 0 ? 999 : v; };
    const boss = ENEMIES.list.find((e) => e.boss);
    if (boss && !boss.dead && boss.state !== 'dormant' && !bosses.includes(boss.key)) bosses.push(boss.key);
    let tgt = null;
    if (alive.length) tgt = alive.sort((a, b) => dist(a) - dist(b))[0];
    if (tgt && dist(tgt) < 9) {
      if (P.target !== tgt) P.setTarget(tgt);
      const d = tgt.pos.distanceTo(P.pos), k = steps % 3;
      if (d < 6) { P.useSkill(0); if (k === 1) P.useSkill(2); }
      if (P.hp < P.S.maxHp * 0.6) P.useSkill(1);
      if (P.cls === 'arcanist' && d < 3) P.useSkill(1);
      if (tgt.state === 'windup' && d < 4 && steps % 4 === 0) P.useSkill(3);
    } else if (shard) { if (P.target !== shard) P.setTarget(shard); }
    else if (items.length && (items[0].tries = (items[0].tries || 0) + 1) < 600) { if (P.target !== items[0]) P.setTarget(items[0]); }
    else if (QUESTS.main[zi] !== 'active' && QUESTS.main[zi] !== 'none') {
      const exit = WORLD.exit || WORLD.interact.find((o) => o.kind === 'portal'); if (P.target !== exit) P.setTarget(exit);
    } else {
      const any = ENEMIES.list.filter((e) => !e.dead).sort((a, b) => dist(a) - dist(b))[0];
      if (any && (!P.path || steps % 30 === 0)) { if (any.boss && any.state === 'dormant') P.goTo(any.pos.x - 2, any.pos.z - 2); else P.setTarget(any); }
    }
    G.step(1);
    if (zoneSteps > 30000) { log.push('fast i zon ' + z); break; }
  }
  return { state: GAME.state, deaths, log, bosses, lvl: P.lvl, quests: QUESTS.main.join(','), kills: P.kills, time: Math.round(GAME.playTime),
    slots: P.slots.map((s) => s.type + ['C', 'R', 'E'][s.rarity] + '+' + s.upg) };
}

// Skärmposition för en punkt i världen
const screenOf = (page, x, y, z) => page.evaluate(([x, y, z]) => {
  const p = new window.__game.camera.position.constructor(x, y, z); p.project(window.__game.camera);
  return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight };
}, [x, y, z]);
const visible = (page, id) => page.evaluate((id) => !document.getElementById(id).classList.contains('hidden'), id);

(async () => {
  const browser = await chromium.launch({ args: ARGS });
  const errors = [], log = [];
  const fail = (m) => { throw new Error(m); };
  try {
    if (process.env.ONLY === 'shots') { await shots(browser, errors, log, fail); throw new Error('ONLY=shots: bara skärmdumpar'); }
    // ---------- språk ----------
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    let page = await open(browser, null, false, errors, '?seed=' + SEED, ctx);
    const txt = () => page.evaluate(() => ({ lang: document.documentElement.lang, nw: document.getElementById('btn-new').textContent, title: document.querySelector('#screen-title h1').textContent }));
    let lang = await txt();
    if (lang.lang !== 'en' || lang.nw !== 'New Game' || lang.title !== 'Ashen Crown') fail('default language is not English ' + JSON.stringify(lang));
    await page.keyboard.press('KeyL'); lang = await txt();
    if (lang.lang !== 'sv' || lang.nw !== 'Nytt spel' || lang.title !== 'Askkronan') fail('L did not switch to Swedish ' + JSON.stringify(lang));
    await page.click('#btn-lang-title'); lang = await txt();
    if (lang.lang !== 'en' || lang.nw !== 'New Game') fail('language link did not switch back ' + JSON.stringify(lang));
    const sv = await open(browser, { width: 640, height: 360 }, false, errors, '?lang=sv');
    if (await sv.evaluate(() => document.getElementById('btn-new').textContent) !== 'Nytt spel') fail('?lang=sv did not give Swedish');
    await sv.close();
    // varje engelsk text har en svensk motsvarighet och tvärtom
    const missing = await page.evaluate(() => {
      const { TEXT } = window.__game, out = [];
      const walk = (a, b, p) => { for (const k of Object.keys(a)) { if (!(k in b)) out.push(p + k); else if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) walk(a[k], b[k], p + k + '.'); } };
      walk(TEXT.en, TEXT.sv, 'sv missing '); walk(TEXT.sv, TEXT.en, 'en missing '); return out;
    });
    if (missing.length) fail('TEXT tables differ: ' + missing.join(', '));
    log.push('engelska som standard, svenska med L, länken och ?lang=sv; TEXT en/sv har samma nycklar');

    // ---------- klassval ----------
    if (await visible(page, 'btn-continue')) fail('continue button shown without a save');
    await page.click('#btn-new');
    if (!await visible(page, 'screen-class')) fail('class screen did not open');
    const cards = await page.locator('.card').count();
    if (cards !== 3) fail('expected 3 class cards, got ' + cards);
    await page.click('.card[data-cls="nightblade"]');
    await page.click('#btn-begin');
    await page.click('#btn-intro');
    let st = await page.evaluate(() => { const G = window.__game; return { s: G.GAME.state, cls: G.PLAYER.cls, zone: G.WORLD.zone, hud: !document.getElementById('hud').classList.contains('hidden') }; });
    if (st.s !== 'play' || st.cls !== 'nightblade' || st.zone !== 0 || !st.hud) fail('class select did not start the game ' + JSON.stringify(st));
    log.push('klassval: tre kort, Nightblade startar i lägret');

    // ---------- mus: klicka på marken för att gå ----------
    const walk = await page.evaluate(() => {
      const G = window.__game, P = G.PLAYER, n = G.NPCS.list.find((x) => x.who === 'elder');
      const dx = n.x - P.pos.x, dz = n.z - P.pos.z, d = Math.hypot(dx, dz);
      return { x: P.pos.x + dx / d * 3.5, z: P.pos.z + dz / d * 3.5, px: P.pos.x, pz: P.pos.z };
    });
    let s = await screenOf(page, walk.x, 0, walk.z);
    await page.mouse.click(s.x, s.y);
    await page.evaluate(() => window.__game.step(45));
    const moved = await page.evaluate(([x, z]) => Math.hypot(window.__game.PLAYER.pos.x - x, window.__game.PLAYER.pos.z - z), [walk.x, walk.z]);
    if (moved > 0.8) fail('click to move did not reach the point, off by ' + moved.toFixed(2));
    // klick på den äldste går dit och öppnar dialogen
    const elder = await page.evaluate(() => { const n = window.__game.NPCS.list.find((x) => x.who === 'elder'); return { x: n.x, z: n.z }; });
    s = await screenOf(page, elder.x, 1.1, elder.z);
    await page.mouse.click(s.x, s.y);
    await page.evaluate(() => { const G = window.__game; for (let i = 0; i < 200 && G.GAME.modal !== 'dlg'; i++) G.step(1); G.step(90); });
    if (!await visible(page, 'dlg')) fail('clicking the elder did not open the dialogue');
    const name = await page.textContent('#dlg-name');
    await page.keyboard.press('Digit1');
    st = await page.evaluate(() => ({ q: window.__game.QUESTS.main[0], m: window.__game.GAME.modal }));
    if (st.q !== 'active' || st.m) fail('accepting the quest failed ' + JSON.stringify(st));
    log.push(`klick för att gå, klick på ${name} öppnar dialogen, 1 accepterar uppdraget`);

    // ---------- WASD ----------
    const before = await page.evaluate(() => ({ x: window.__game.PLAYER.pos.x, z: window.__game.PLAYER.pos.z }));
    await page.keyboard.down('KeyS'); await page.evaluate(() => window.__game.step(20)); await page.keyboard.up('KeyS');
    const after = await page.evaluate(() => ({ x: window.__game.PLAYER.pos.x, z: window.__game.PLAYER.pos.z }));
    if (Math.hypot(after.x - before.x, after.z - before.z) < 1.5) fail('WASD did not move the hero');
    log.push('WASD flyttar hjälten');

    // ---------- Q, H, förmågor ----------
    st = await page.evaluate(() => { const P = window.__game.PLAYER; P.hp = Math.round(P.S.maxHp * 0.4); return { a: P.active, pot: P.potions, hp: P.hp }; });
    await page.keyboard.press('KeyQ'); await page.keyboard.press('KeyH');
    let st2 = await page.evaluate(() => { const P = window.__game.PLAYER; return { a: P.active, pot: P.potions, hp: P.hp, w: P.weapon().type }; });
    if (st2.a === st.a || st2.w !== 'bow') fail('Q did not swap to the bow ' + JSON.stringify(st2));
    if (st2.pot !== st.pot - 1 || st2.hp <= st.hp) fail('H did not drink a potion ' + JSON.stringify([st, st2]));
    await page.keyboard.press('KeyQ');
    st = await page.evaluate(() => { const P = window.__game.PLAYER; P.res = P.S.maxRes; return { res: P.res }; });
    await page.keyboard.press('Digit2');
    st2 = await page.evaluate(() => { const P = window.__game.PLAYER; return { res: P.res, cd: P.cds.fan > 0 }; });
    if (!(st2.res < st.res) || !st2.cd) fail('skill 2 did not fire ' + JSON.stringify(st2));
    log.push('Q byter vapen, H dricker en dryck, 2 kastar en knivsolfjäder');

    // ---------- väskan: jämför, utrusta, skrota ----------
    await page.evaluate(() => { const G = window.__game; G.PLAYER.bag.push(G.ITEMS.make('daggers', 2, 2), G.ITEMS.make('axe', 1, 1)); G.PLAYER.cds = {}; });
    await page.keyboard.press('KeyI');
    if (!await visible(page, 'win-inv')) fail('I did not open the inventory');
    await page.click('#inv-bag .item >> nth=0');
    const cmp = await page.textContent('#inv-cmp');
    if (!/Compared with slot 1/i.test(cmp)) fail('compare box missing: ' + cmp);
    await page.click('#inv-acts .btn >> nth=0');
    st = await page.evaluate(() => { const P = window.__game.PLAYER; return { w: P.slots[0].rarity, bag: P.bag.length }; });
    if (st.w !== 2 || st.bag !== 2) fail('equip failed ' + JSON.stringify(st));
    const scrap0 = await page.evaluate(() => window.__game.PLAYER.scrap);
    await page.click('#inv-bag .item >> nth=0'); await page.click('#inv-acts .btn >> nth=2');
    st = await page.evaluate(() => ({ s: window.__game.PLAYER.scrap, bag: window.__game.PLAYER.bag.length }));
    if (st.s <= scrap0 || st.bag !== 1) fail('salvage failed ' + JSON.stringify(st));
    await page.keyboard.press('Escape');
    if (await visible(page, 'win-inv')) fail('Escape did not close the inventory');
    log.push('väskan: jämförelse, utrusta episk dolk, skrota ger skrot');

    // ---------- smedjan och alkemisten ----------
    await page.evaluate(() => { const G = window.__game; G.PLAYER.gold = 500; G.PLAYER.scrap = 20; G.PLAYER.potions = 0; G.DIALOG.open('smith'); G.DIALOG.finish(); });
    await page.click('#dlg-choices .choice >> nth=0');
    if (!await visible(page, 'win-shop')) fail('smith upgrade did not open the forge');
    await page.click('#shop-body .btn >> nth=0');
    st = await page.evaluate(() => ({ u: window.__game.PLAYER.slots[0].upg, g: window.__game.PLAYER.gold }));
    if (st.u !== 1 || st.g >= 500) fail('upgrade failed ' + JSON.stringify(st));
    await page.evaluate(() => { const G = window.__game; G.UI.closePanels(); G.DIALOG.open('alch'); G.DIALOG.finish(); });
    await page.click('#dlg-choices .choice >> nth=0');
    await page.click('#shop-body .btn >> nth=0');
    st = await page.evaluate(() => ({ p: window.__game.PLAYER.potions, m: window.__game.CONFIG.potion.max }));
    if (st.p !== st.m) fail('alchemist refill failed ' + JSON.stringify(st));
    await page.click('#shop-body .btn >> nth=1');
    if (!await page.evaluate(() => window.__game.PLAYER.buffs.fury > 0)) fail('fury elixir did not apply');
    await page.evaluate(() => window.__game.UI.closePanels());
    log.push('smedjan uppgraderar +1, alkemisten fyller på drycker och säljer elixir');

    // ---------- portal, fiender, död och återuppståndelse ----------
    st = await page.evaluate(() => {
      const G = window.__game, { GAME, WORLD, PLAYER: P, ENEMIES } = G;
      const portal = WORLD.interact.find((o) => o.kind === 'portal' && o.dest === 1); P.setTarget(portal);
      for (let i = 0; i < 900 && WORLD.zone === 0; i++) G.step(1);
      const zone = WORLD.zone, enemies = ENEMIES.list.length, types = [...new Set(ENEMIES.list.filter((e) => !e.boss).map((e) => e.type))].sort().join(',');
      const boss = ENEMIES.list.find((e) => e.boss);
      P.hp = 1; const e = ENEMIES.list.find((x) => !x.boss); P.hurt(50, e);
      for (let i = 0; i < 200 && GAME.state !== 'dead'; i++) G.step(1);
      return { zone, enemies, types, boss: boss && boss.key, state: GAME.state, gold: P.gold };
    });
    if (st.zone !== 1 || st.enemies < 10 || st.boss !== 'veyl') fail('portal to the forest failed ' + JSON.stringify(st));
    if (st.state !== 'dead') fail('hero did not die ' + JSON.stringify(st));
    await page.waitForSelector('#screen-dead:not(.hidden)');
    await page.click('#btn-respawn');
    st2 = await page.evaluate(() => { const P = window.__game.PLAYER; return { s: window.__game.GAME.state, z: window.__game.WORLD.zone, full: P.hp === P.S.maxHp }; });
    if (st2.s !== 'play' || st2.z !== 0 || !st2.full) fail('respawn failed ' + JSON.stringify(st2));
    log.push(`portalen leder till skogen (${st.enemies} fiender: ${st.types}, boss ${st.boss}); död och återuppståndelse i lägret`);

    // ---------- paus ----------
    await page.keyboard.press('Escape');
    if (!await visible(page, 'screen-pause')) fail('Escape did not pause');
    const t0 = await page.evaluate(() => { window.__game.step(30); return window.__game.GAME.playTime; });
    const t1 = await page.evaluate(() => { window.__game.step(30); return window.__game.GAME.playTime; });
    if (t1 !== t0) fail('time runs while paused');
    await page.click('#btn-resume');
    log.push('paus fryser spelet');

    // ---------- spara och fortsätt ----------
    const saved = await page.evaluate(() => { const G = window.__game; G.GAME.save(); return { cls: G.PLAYER.cls, upg: G.PLAYER.slots[0].upg, r: G.PLAYER.slots[0].rarity, q: G.QUESTS.main.join() }; });
    await page.reload(); await page.waitForFunction(() => window.__acBooted, null, { timeout: 60000 });
    if (!await visible(page, 'btn-continue')) fail('continue button missing after reload');
    const cont = await page.textContent('#btn-continue');
    await page.click('#btn-continue');
    const loaded = await page.evaluate(() => { const G = window.__game; return { cls: G.PLAYER.cls, upg: G.PLAYER.slots[0].upg, r: G.PLAYER.slots[0].rarity, q: G.QUESTS.main.join(), s: G.GAME.state }; });
    if (loaded.s !== 'play' || loaded.cls !== saved.cls || loaded.upg !== saved.upg || loaded.r !== saved.r || loaded.q !== saved.q) fail('continue lost state ' + JSON.stringify([saved, loaded]));
    log.push(`sparning: "${cont}" återställer klass, vapen och uppdrag`);
    await ctx.close();

    // ---------- hela spelet med varje klass ----------
    const classes = (process.env.CLASSES || 'vanguard,nightblade,arcanist').split(',').filter((c) => c && c !== 'none');
    for (const cls of classes) {
      const p = await open(browser, { width: 1280, height: 720 }, false, errors, '?seed=' + SEED);
      await p.addScriptTag({ content: 'window.__bot = ' + bot.toString() });
      const res = await p.evaluate((cls) => { window.__game.GAME.newGame(cls); return window.__bot(90000); }, cls);
      log.push(`${cls}: ` + JSON.stringify(res));
      if (res.state !== 'won') fail(cls + ' did not win');
      if (res.bosses.join() !== 'veyl,orynfall,malgrith') fail(cls + ' did not fight all three bosses: ' + res.bosses.join());
      if (res.quests !== 'done,done,done') fail(cls + ' quests not done: ' + res.quests);
      await p.waitForSelector('#screen-win:not(.hidden)', { timeout: 30000 });
      const won = await p.textContent('#win-stats');
      if (!/Level \d+/.test(won)) fail('victory screen stats missing: ' + won);
      await p.close();
    }
    if (classes.length) log.push('alla tre zoner och bossar klarade med ' + classes.join(', '));

    if (process.env.SHOTS) await shots(browser, errors, log, fail);
  } catch (e) {
    log.push('FAIL ' + e.message);
  }
  console.log(log.join('\n'));
  if (errors.length) console.log(errors.join('\n'));
  await browser.close();
  process.exit(log.some((l) => l.startsWith('FAIL')) || errors.length ? 1 : 0);
})();

// Skärmdumpar till README och för att granska layouten
async function shots(browser, errors, log, fail) {
  const dir = process.env.SHOTS; fs.mkdirSync(dir, { recursive: true });
  // zonnamnet och meddelanden ("Not ready") döljs så att bilderna visar spelvärlden
  const shot = async (p, name) => { await p.evaluate(() => ['toast', 'msg'].forEach((id) => { const el = document.getElementById(id); if (el) el.style.visibility = 'hidden'; }));
    await p.waitForTimeout(500); await p.screenshot({ path: path.join(dir, name) });
    await p.evaluate(() => ['toast', 'msg'].forEach((id) => { const el = document.getElementById(id); if (el) el.style.visibility = ''; })); };
  // ställ upp en scen: klass, zon, uppdrag och var hjälten står
  const scene = (p, o) => p.evaluate((o) => {
    const G = window.__game, { GAME, WORLD, PLAYER: P, ENEMIES, QUESTS } = G; GAME.god = true;
    GAME.newGame(o.cls); for (let i = 0; i < 3; i++) QUESTS.main[i] = i < o.zone - 1 ? 'done' : 'active';
    P.lvl = 2 + o.zone * 2; P.slots[0] = G.ITEMS.make(P.slots[0].type, Math.min(2, o.zone), Math.max(1, o.zone)); P.refresh(); P.equipVisual(); P.hp = P.S.maxHp * 0.8; P.potions = 3; P.gold = 140 * o.zone;
    GAME.enterZone(o.zone);
    if (o.boss) { const b = WORLD.bossPos; P.pos.set(b.x - 7, 0, b.z - 7); G.CAM.target.copy(P.pos); G.step(4); const e = ENEMIES.list.find((x) => x.boss); e.state = 'chase';
      G.UI.bossShow(e); e.hp = e.maxHp * 0.62; }
    else if (o.zone) { const e = ENEMIES.list.filter((x) => !x.boss).sort((a, b) => a.pos.distanceTo(WORLD.spawn) - b.pos.distanceTo(WORLD.spawn))[2];
      P.pos.set(e.pos.x - 3, 0, e.pos.z - 3); G.CAM.target.copy(P.pos); }
    P.setTarget(null);
    for (let i = 0; i < (o.steps || 40); i++) { const t = G.ENEMIES.list.find((x) => !x.dead && !(x.boss && x.state === 'dormant') && x.pos.distanceTo(P.pos) < 9);
      if (t && o.fight) { P.setTarget(t); if (i % 9 === 0) P.useSkill(i % 18 ? 0 : 2); } G.step(1); }
    G.UI.last = {};
  }, o);
  const d = await open(browser, { width: 1280, height: 720 }, false, errors, '?seed=3');
  await shot(d, 'title.png');
  await d.click('#btn-new'); await shot(d, 'class.png');
  await scene(d, { cls: 'vanguard', zone: 0, steps: 20 });
  await d.evaluate(() => { const G = window.__game; G.DIALOG.open('elder'); G.DIALOG.finish(); }); await shot(d, 'camp-dialogue.png');
  await d.evaluate(() => window.__game.UI.closePanels()); await shot(d, 'camp.png');
  await scene(d, { cls: 'nightblade', zone: 1, fight: true, steps: 70 }); await shot(d, 'forest.png');
  await d.evaluate(() => { const G = window.__game; G.PLAYER.bag.push(G.ITEMS.make('bow', 2, 2), G.ITEMS.make('axe', 1, 2)); G.UI.openInv(); G.UI.invSel = G.PLAYER.bag[0]; G.UI.renderInv(); });
  await shot(d, 'inventory.png'); await d.evaluate(() => window.__game.UI.closePanels());
  await scene(d, { cls: 'vanguard', zone: 2, fight: true, steps: 60 }); await shot(d, 'ruins.png');
  await scene(d, { cls: 'arcanist', zone: 2, boss: true, fight: true, steps: 50 }); await shot(d, 'boss-orynfall.png');
  await scene(d, { cls: 'nightblade', zone: 3, boss: true, fight: true, steps: 60 }); await shot(d, 'boss-malgrith.png');
  await scene(d, { cls: 'vanguard', zone: 1, boss: true, fight: true, steps: 60 }); await shot(d, 'boss-veyl.png');
  await d.close();

  const m = await open(browser, { width: 390, height: 844 }, true, errors, '?seed=3');
  await shot(m, 'mobile-title.png');
  await m.tap('#btn-new'); await shot(m, 'mobile-class.png');
  await scene(m, { cls: 'nightblade', zone: 1, fight: true, steps: 70 }); await shot(m, 'mobile.png');
  // knappar är minst 40 px och går att trycka på, HUD-delar överlappar inte varandra
  const bad = await m.evaluate(() => {
    const out = [], els = [...document.querySelectorAll('#hud button, #hud .slot')].filter((b) => b.offsetParent && getComputedStyle(b).visibility !== 'hidden');
    for (const b of els) { const r = b.getBoundingClientRect(), el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      if (r.width < 40 || r.height < 40 || !(el === b || b.contains(el))) out.push({ id: b.id || b.className, w: r.width, h: r.height, on: el && (el.id || el.className) }); }
    const boxes = ['topleft', 'topright', 'bottom', 'b-attack'].map((id) => [id, document.getElementById(id)]).filter(([, e]) => e && e.offsetParent).map(([id, e]) => [id, e.getBoundingClientRect()]);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const [a, A] = boxes[i], [b, B] = boxes[j];
      if (A.left < B.right - 1 && B.left < A.right - 1 && A.top < B.bottom - 1 && B.top < A.bottom - 1) out.push({ overlap: a + '/' + b }); }
    return out;
  });
  if (bad.length) fail('mobile HUD problems: ' + JSON.stringify(bad));
  await m.evaluate(() => window.__game.UI.openInv()); await shot(m, 'mobile-inventory.png');
  await m.close();
  log.push('skärmdumpar sparade i ' + dir + ', mobil-HUD utan överlapp');
}
