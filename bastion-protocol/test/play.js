// Spelar Bastion Protocol genom spelets egen logik: klick på plattor, bygga, uppgradera, sälja,
// tidig vågstart, EMP, alla tio vågor, förlust utan torn och oändligt läge.
// Kör: node bastion-protocol/test/play.js   (THREE_DIR=<node_modules/three> för att köra utan internet)
// SHOTS=<mapp> sparar skärmdumpar i 1280×720 och 390×844.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

async function open(browser, viewport, mobile, errors, query = '') {
  const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (process.env.THREE_DIR) {
    await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => r.fulfill({
      status: 200, contentType: 'application/javascript',
      body: fs.readFileSync(path.join(process.env.THREE_DIR, r.request().url().split('three@0.160.0/')[1])),
    }));
  }
  await page.goto('file://' + path.resolve(__dirname, '../index.html') + query);
  await page.waitForFunction(() => window.__bastionBooted, null, { timeout: 60000 });
  return page;
}

// Skärmposition för en byggplattas mitt
const padScreen = (page, i) => page.evaluate((i) => {
  const G = window.__game, p = G.MAP.pads[i].pos.clone(); p.y = 0.1; p.project(G.camera);
  return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight };
}, i);

(async () => {
  const browser = await chromium.launch({ args: ARGS });
  const errors = [], log = [];
  const fail = (m) => { throw new Error(m); };
  try {
    const page = await open(browser, { width: 1280, height: 720 }, false, errors);
    // Språk: engelska som standard, L byter till svenska och tillbaka
    const txt = () => page.evaluate(() => ({ lang: document.documentElement.lang, start: document.getElementById('btn-start').textContent, wave: document.getElementById('wave-main').textContent }));
    let lang = await txt();
    if (lang.lang !== 'en' || lang.start !== 'Start' || lang.wave !== 'Start wave 1') fail('default language is not English ' + JSON.stringify(lang));
    await page.keyboard.press('KeyL'); await page.evaluate(() => window.__game.step(1)); lang = await txt();
    if (lang.lang !== 'sv' || lang.start !== 'Starta' || lang.wave !== 'Starta våg 1') fail('L did not switch to Swedish ' + JSON.stringify(lang));
    await page.click('#btn-lang-start'); lang = await txt();
    if (lang.lang !== 'en' || lang.start !== 'Start') fail('language link did not switch back ' + JSON.stringify(lang));
    const sv = await open(browser, { width: 640, height: 360 }, false, errors, '?lang=sv');
    if (await sv.evaluate(() => document.getElementById('btn-start').textContent) !== 'Starta') fail('?lang=sv did not give Swedish');
    await sv.close();
    log.push('engelska som standard, svenska med L, länken och ?lang=sv');
    await page.click('#btn-start');
    if (await page.evaluate(() => window.__game.GAME.state) !== 'play') fail('start button did not start the game');

    // Raycasting: varje platta träffas där den syns på skärmen
    const picks = await page.evaluate(() => {
      const G = window.__game; G.GAME.deselect(); G.CAM.place();
      return G.MAP.pads.map((pad, i) => { const p = pad.pos.clone(); p.y = 0.1; p.project(G.camera);
        const hit = G.INPUT.pick((p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight); return hit === pad ? -1 : i; }).filter((i) => i >= 0);
    });
    if (picks.length) fail('raycast missed pads ' + picks.join(','));
    log.push('raycasting träffar alla 13 plattor');

    // Riktig mus: klicka på en platta och sedan på kortet "Pulstorn"
    let s = await padScreen(page, 8);
    await page.mouse.click(s.x, s.y);
    if (await page.evaluate(() => window.__game.GAME.selPad !== window.__game.MAP.pads[8])) fail('click did not select pad 8');
    // korten gungar (hint-animation) när en platta är vald, så klicka mitt på rutan
    const card = await page.locator('.card[data-type="pulse"]').boundingBox();
    await page.mouse.click(card.x + card.width / 2, card.y + card.height / 2);
    let st = await page.evaluate(() => ({ t: window.__game.MAP.pads[8].tower && window.__game.MAP.pads[8].tower.type, e: window.__game.GAME.energy }));
    if (st.t !== 'pulse' || st.e !== 110) fail('building via click failed ' + JSON.stringify(st));
    // tangent 2 och sedan klick på en platta bygger ett bågtorn
    await page.mouse.click(5, 360); // tomt: avmarkera
    await page.keyboard.press('Digit2');
    s = await padScreen(page, 5); await page.mouse.click(s.x, s.y);
    st = await page.evaluate(() => ({ t: window.__game.MAP.pads[5].tower && window.__game.MAP.pads[5].tower.type, e: window.__game.GAME.energy }));
    if (st.t !== 'tesla' || st.e !== 30) fail('key 2 + click did not build tesla ' + JSON.stringify(st));
    // för lite energi: inget byggs
    await page.keyboard.press('Digit3'); s = await padScreen(page, 9); await page.mouse.click(s.x, s.y);
    if (await page.evaluate(() => !!window.__game.MAP.pads[9].tower)) fail('built without enough energy');
    log.push('bygga med klick, kort och tangenter fungerar');

    // Panelen: uppgradera och sälj via knapparna
    await page.evaluate(() => { const G = window.__game.GAME; G.energy += 200; G.deselect(); });
    s = await padScreen(page, 8); await page.mouse.click(s.x, s.y);
    await page.waitForSelector('#panel:not(.hidden)');
    await page.click('#panel [data-act="up"]');
    st = await page.evaluate(() => ({ lvl: window.__game.MAP.pads[8].tower.lvl, spent: window.__game.MAP.pads[8].tower.spent }));
    if (st.lvl !== 1 || st.spent !== 95) fail('upgrade failed ' + JSON.stringify(st));
    const before = await page.evaluate(() => window.__game.GAME.energy);
    await page.click('#panel [data-act="sell"]');
    const after = await page.evaluate(() => window.__game.GAME.energy);
    if (after - before !== Math.round(95 * 0.7)) fail(`sell refund ${after - before}`);
    if (await page.evaluate(() => !!window.__game.MAP.pads[8].tower)) fail('tower not removed after sell');
    log.push('uppgradering och försäljning via panelen fungerar');

    // Hela spelet med en enkel byggstrategi
    const res = await page.evaluate(() => {
      const G = window.__game, { GAME, MAP, TOWERS, ENEMIES } = G;
      GAME.begin();
      const plan = [[8, 'pulse'], [4, 'pulse'], [5, 'tesla'], [9, 'artillery'], ['up', 8], ['up', 4], [6, 'pulse'], [1, 'artillery'], [11, 'tesla'],
        ['up', 5], ['up', 9], [7, 'pulse'], [3, 'pulse'], [10, 'tesla'], ['up', 6], ['up', 1], ['up', 8], ['up', 4], ['up', 11], [0, 'pulse'],
        [2, 'tesla'], [12, 'artillery'], ['up', 9], ['up', 5], ['up', 1], ['up', 7], ['up', 3], ['up', 6], ['up', 10], ['up', 11], ['up', 12], ['up', 0], ['up', 2], ['up', 12], ['up', 10], ['up', 7], ['up', 3], ['up', 0], ['up', 2]];
      let k = 0, early = 0, empUsed = 0;
      const out = [], hpAt = [];
      const act = () => {
        while (k < plan.length) {
          const [a, b] = plan[k];
          if (a === 'up') { const t = MAP.pads[b].tower; if (!t || t.lvl >= 2) { k++; continue; } if (GAME.energy < TOWERS.stats(t, t.lvl + 1).cost) return; GAME.upgrade(t); }
          else { if (GAME.energy < CONFIG().towers[b].levels[0].cost) return; if (!GAME.build(MAP.pads[a], b)) throw new Error('build failed ' + a); }
          k++;
        }
      };
      const CONFIG = () => G.CONFIG;
      GAME.speed = 2;
      act(); GAME.callWave();
      for (let i = 0; i < 40000 && GAME.state === 'play'; i++) {
        G.step(1); act();
        // EMP när en Monolit är nära kärnan
        if (GAME.empCd <= 0 && ENEMIES.list.some((e) => e.alive && e.type === 'boss' && e.dist > MAP.length * 0.45)) { if (GAME.emp()) empUsed++; }
        // starta tidigt när vi har råd med allt i planen fram till nu
        if (GAME.countdown !== null && GAME.countdown < CONFIG().countdown - 4 && ENEMIES.alive() < 3 && GAME.wave < 4) {
          const e0 = GAME.energy; GAME.callWave(); if (GAME.energy > e0 + CONFIG().waveBonus(GAME.wave)) early++;
        }
        if (hpAt.length < GAME.wave) hpAt.push(GAME.hp);
      }
      return { state: GAME.state, wave: GAME.wave, hp: GAME.hp, kills: GAME.stats.kills, towers: TOWERS.list.length, early, empUsed, hpAt, plan: k + '/' + plan.length, time: Math.round(GAME.time) };
    });
    log.push('strategi: ' + JSON.stringify(res));
    if (res.state !== 'won') fail('did not win: ' + JSON.stringify(res));
    if (res.early < 1) fail('early wave call never gave a bonus');
    await page.waitForFunction(() => !document.getElementById('screen-won').classList.contains('hidden'), null, { timeout: 30000 });
    log.push(`alla tio vågor klarade, kärnan ${res.hp}/20`);

    // Oändligt läge fortsätter med våg 11
    await page.click('#btn-endless');
    const endless = await page.evaluate(() => { const G = window.__game; G.GAME.speed = 2; for (let i = 0; i < 1200 && G.GAME.wave < 11; i++) G.step(1); return { w: G.GAME.wave, s: G.GAME.state, q: G.GAME.queue.length }; });
    if (endless.w !== 11 || endless.s !== 'play') fail('endless mode did not start wave 11 ' + JSON.stringify(endless));
    log.push('oändligt läge startar våg 11');

    // Utan torn faller kärnan
    const lose = await page.evaluate(() => {
      const G = window.__game, { GAME } = G; GAME.begin(); GAME.speed = 2; GAME.callWave();
      for (let i = 0; i < 30000 && GAME.state === 'play'; i++) G.step(1);
      return { state: GAME.state, wave: GAME.wave, hp: GAME.hp };
    });
    if (lose.state !== 'over' || lose.hp !== 0) fail('no-tower game did not end in a loss ' + JSON.stringify(lose));
    await page.waitForFunction(() => !document.getElementById('screen-over').classList.contains('hidden'), null, { timeout: 30000 });
    log.push(`utan torn faller kärnan på våg ${lose.wave}`);

    // Paus fryser spelet, 2× går dubbelt så fort
    const timing = await page.evaluate(() => {
      const G = window.__game, { GAME } = G; GAME.begin(); GAME.callWave();
      const t0 = GAME.time; G.step(30); const t1 = GAME.time; GAME.toggleSpeed(); G.step(30); const t2 = GAME.time;
      GAME.togglePause(); G.step(30); const t3 = GAME.time; GAME.togglePause();
      const n = G.ENEMIES.alive(), emp = GAME.emp(), stunned = G.ENEMIES.list.every((e) => !e.alive || e.stunT > 0), again = GAME.emp();
      return { a: t1 - t0, b: t2 - t1, c: t3 - t2, n, emp, stunned, again };
    });
    if (Math.abs(timing.b - 2 * timing.a) > 1e-6 || timing.c !== 0) fail('speed/pause wrong ' + JSON.stringify(timing));
    log.push('paus och 2× fungerar');
    if (!timing.n || !timing.emp || !timing.stunned || timing.again) fail('EMP wrong ' + JSON.stringify(timing));
    log.push(`EMP lamslog ${timing.n} fiender och laddas sedan om`);

    if (process.env.SHOTS) {
      const shot = async (p, name) => { await p.waitForTimeout(400); await p.screenshot({ path: path.join(process.env.SHOTS, name) }); };
      const setup = () => {
        const G = window.__game, { GAME, MAP } = G; GAME.begin(); GAME.energy = 5000;
        [[8, 'pulse', 1], [4, 'pulse', 2], [5, 'tesla', 1], [9, 'artillery', 0], [6, 'pulse', 0], [1, 'artillery', 2], [11, 'tesla', 0], [7, 'pulse', 1], [3, 'tesla', 2], [10, 'artillery', 1]]
          .forEach(([i, t, u]) => { const tw = GAME.build(MAP.pads[i], t); for (let k = 0; k < u; k++) GAME.upgrade(tw); });
        GAME.energy = 245; GAME.deselect(); GAME.callWave(); G.step(30); GAME.countdown = 0.01; G.step(260);
        GAME.wave = 6; GAME.countdown = 0.01; G.step(150);
        GAME.selected = MAP.pads[9].tower; G.step(8);
      };
      await page.evaluate(setup); await shot(page, 'desktop.png');
      await page.evaluate(() => window.__game.GAME.deselect()); await shot(page, 'desktop-clean.png');
      const m = await open(browser, { width: 390, height: 844 }, true, errors);
      await m.screenshot({ path: path.join(process.env.SHOTS, 'mobile-title.png') });
      await m.evaluate(setup); await shot(m, 'mobile.png');
      // knappar är minst 44 px och går att trycka på
      const taps = await m.evaluate(() => [...document.querySelectorAll('#hud button')].filter((b) => b.offsetParent).map((b) => {
        const r = b.getBoundingClientRect(), el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { id: b.id || b.className, ok: r.width >= 44 && r.height >= 44 && (el === b || b.contains(el)) };
      }).filter((x) => !x.ok));
      if (taps.length) fail('mobile buttons too small or covered: ' + JSON.stringify(taps));
      log.push('skärmdumpar sparade, mobilknappar ≥ 44 px');
    }
  } catch (e) {
    log.push('FAIL ' + e.message);
  }
  console.log(log.join('\n'));
  if (errors.length) console.log(errors.join('\n'));
  await browser.close();
  process.exit(log.some((l) => l.startsWith('FAIL')) || errors.length ? 1 : 0);
})();
