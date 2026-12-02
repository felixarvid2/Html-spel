// Spelar igenom FRACTURE via spelets egen logik och kontrollerar styrning, spelflöde och layout.
// Kör: node fracture/test/play.js   (THREE_DIR=<node_modules/three> för att köra utan internet,
//                                    SHOTS=1 för att spara skärmdumpar i fracture/test/out/)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const FILE = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = path.join(__dirname, 'out');
const log = [];
let failed = false;
const ok = (cond, what) => { log.push((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) failed = true; };

async function open(browser, opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (process.env.THREE_DIR) {
    await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => r.fulfill({
      status: 200, contentType: 'application/javascript',
      body: fs.readFileSync(path.join(process.env.THREE_DIR, r.request().url().split('three@0.160.0/')[1])),
    }));
  }
  await page.goto(FILE);
  await page.waitForFunction(() => window.__fractureBooted, null, { timeout: 60000 });
  // stop the real-time loop: the test steps game time itself and renders on demand
  await page.evaluate(() => window.__game.setLoop(false));
  return { ctx, page, errors };
}

(async () => {
  const browser = await chromium.launch({ args: ARGS });
  if (process.env.SHOTS) fs.mkdirSync(OUT, { recursive: true });

  /* ---------------- desktop: game flow ---------------- */
  {
    const { ctx, page, errors } = await open(browser, { viewport: { width: 1280, height: 720 } });
    const r = await page.evaluate(() => {
      const g = window.__game, { GAME, PLAYER: P, WORLD } = g, out = {};
      out.title = GAME.state;
      GAME.start();
      out.state = GAME.state; out.shields = P.shields;
      // shards ahead of the start are collected by running straight
      const s0 = GAME.shards; g.step(240); out.collected = GAME.shards - s0; out.score = GAME.score;
      // pause freezes the world
      GAME.pause(); const z = P.z; g.step(60); out.pausedState = GAME.state; out.pausedMoved = P.z !== z;
      GAME.resume(); g.step(5); out.resumed = GAME.state; out.resumedMoved = P.z !== z;
      // hazard hit costs one shield (spiked orb, placed right in front of the player)
      const L = WORLD.L, orb = L.hazards.find((h) => h.type === 0);
      const plat = orb.plat;
      Object.assign(P, { z: orb.z - 3, prevZ: orb.z - 3, ground: plat, lastSafe: plat, invuln: 0, dashT: 0 });
      let hit = false; const sh = P.shields;
      for (let i = 0; i < 90 && !hit; i++) { P.x = orb.x; P.y = plat.top + 0.45; P.vy = 0; g.step(1); hit = P.shields < sh; }
      out.hazardHit = hit;
      // dashing passes through hazards
      Object.assign(P, { z: orb.z - 2, prevZ: orb.z - 2, invuln: 0, energy: 100, dashT: 0, dashCd: 0 });
      g.INPUT.dashQ = true; const sh2 = P.shields;
      for (let i = 0; i < 12; i++) { P.x = orb.x; P.y = plat.top + 0.45; g.step(1); }
      out.dashSafe = P.shields === sh2;
      // falling off costs a shield and respawns on the last safe platform
      g.step(150);
      const sh3 = P.shields, f0 = P.falls; P.x += 40; P.invuln = 0;
      for (let i = 0; i < 200 && P.falls === f0; i++) g.step(1);
      out.fell = P.falls === f0 + 1; out.fallCost = sh3 - P.shields; out.respawnOnPlatform = !!WORLD.platUnder(P.x, P.z);
      return out;
    });
    ok(r.title === 'title', 'startar på titelskärmen');
    ok(r.state === 'play' && r.shields === 3, 'Spela startar en runda med 3 sköldar');
    ok(r.collected > 0 && r.score > 0, `skärvor samlas (${r.collected} st, ${r.score} poäng)`);
    ok(r.pausedState === 'paused' && !r.pausedMoved, 'paus stoppar världen');
    ok(r.resumed === 'play' && r.resumedMoved, 'fortsätt efter paus');
    ok(r.hazardHit, 'krock med fara tar en sköld');
    ok(r.dashSafe, 'rusning går igenom faror');
    ok(r.fell && r.fallCost === 1 && r.respawnOnPlatform, 'fall tar en sköld och återuppstår på plattform');

    // keyboard: steering + jump through real key events
    await page.evaluate(() => { const g = window.__game; g.GAME.start(); g.step(30); });
    const x0 = await page.evaluate(() => window.__game.PLAYER.x);
    await page.keyboard.down('ArrowRight');
    await page.evaluate(() => window.__game.step(20));
    const x1 = await page.evaluate(() => window.__game.PLAYER.x);
    await page.keyboard.down('Space');
    const jumped = await page.evaluate(() => { const g = window.__game; g.step(6); return g.PLAYER.vy > 0 && !g.PLAYER.ground; });
    await page.keyboard.up('Space'); await page.keyboard.up('ArrowRight');
    ok(x1 > x0 + 0.5, 'piltangent höger styr åt höger');
    ok(jumped, 'mellanslag hoppar (samtidigt som styrning)');
    await page.keyboard.press('Escape');
    ok(await page.evaluate(() => window.__game.GAME.state) === 'paused', 'Esc pausar');
    await page.keyboard.press('Escape');
    ok(await page.evaluate(() => window.__game.GAME.state) === 'play', 'Esc fortsätter');

    // language: English by default, L switches to Swedish and the choice is saved
    const lang = await page.evaluate(() => {
      const g = window.__game, txt = () => document.getElementById('btn-play').textContent;
      g.GAME.toTitle(); const en = { lang: document.documentElement.lang, play: txt() };
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyL' }));
      const sv = { lang: document.documentElement.lang, play: txt(), saved: localStorage.getItem('fracture.lang') };
      g.GAME.start(); const banner = document.getElementById('banner-t').textContent;
      g.GAME.setLanguage('en'); const hud = document.getElementById('section-name').textContent;
      return { en, sv, banner, hud };
    });
    ok(lang.en.lang === 'en' && lang.en.play === 'PLAY', 'engelska är standardspråket');
    ok(lang.sv.lang === 'sv' && lang.sv.play === 'SPELA' && lang.sv.saved === 'sv' && lang.banner === 'BROTTET', 'L byter till svenska och sparar valet');
    ok(lang.hud.startsWith('SECTOR 1/5'), `HUD följer språkbytet (${lang.hud})`);

    // full playthrough on autopilot (hazards off): every gap must be clearable without falling
    const run = await page.evaluate(() => {
      const g = window.__game, { GAME, PLAYER: P, WORLD } = g, res = [];
      GAME.start(); GAME.god = true; GAME.autopilot = true;
      let si = 0;
      for (let i = 0; i < 60 * 60 * 6 && GAME.state !== 'win'; i++) {
        g.step(1);
        if (WORLD.si !== si) { res.push(`sektor ${si + 1} klar, fall: ${P.falls}`); si = WORLD.si; }
      }
      return { res, state: GAME.state, falls: P.falls, score: GAME.score, shards: GAME.shards };
    });
    log.push(...run.res.map((s) => '     ' + s));
    ok(run.state === 'win', 'alla 5 sektorer klaras och vinstskärmen visas');
    ok(run.falls === 0, `inga fall på autopilot (${run.falls})`);
    ok(await page.evaluate(() => !document.getElementById('screen-win').classList.contains('hidden')), 'vinstskärmen syns');
    ok(await page.evaluate(() => window.__game.BEST.get()) === run.score, `rekord sparas (${run.score})`);

    // game over and restart
    const over = await page.evaluate(() => {
      const g = window.__game, { GAME, PLAYER: P } = g;
      GAME.start(); P.shields = 1; GAME.damage('hazard'); const dying = GAME.state; g.step(80);
      const st = GAME.state, vis = !document.getElementById('screen-over').classList.contains('hidden');
      GAME.start(); g.step(5);
      return { dying, st, vis, again: GAME.state, score: GAME.score, shields: P.shields };
    });
    ok(over.dying === 'dying' && over.st === 'over' && over.vis, 'sista skölden ger game over-skärm');
    ok(over.again === 'play' && over.shields === 3, 'Spela igen startar om');

    // render a frame and check it is not black
    await page.evaluate(() => { const g = window.__game; g.GAME.start(); g.step(90); g.renderOnce(); });
    const lum = await page.evaluate(() => {
      const c = document.createElement('canvas'); c.width = 32; c.height = 18; const x = c.getContext('2d');
      window.__game.renderOnce(); x.drawImage(window.__game.RENDER.renderer.domElement, 0, 0, 32, 18);
      const d = x.getImageData(0, 0, 32, 18).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3;
    });
    ok(lum > 20, `bilden ritas (medelljus ${lum.toFixed(0)})`);
    if (process.env.SHOTS) await page.screenshot({ path: path.join(OUT, 'desktop-1280x720.png') });
    // every quality tier must compile and render (shader defines differ per tier)
    const tiers = await page.evaluate(() => {
      const g = window.__game, gl = g.RENDER.renderer.getContext(), res = {};
      for (const q of ['low', 'med', 'high']) { g.RENDER.setQuality(q); g.renderOnce(); res[q] = gl.getError() === 0 && !!g.RENDER.renderer.info.programs.find((p) => p.diagnostics && !p.diagnostics.runnable) === false; }
      g.RENDER.setQuality('auto'); return res;
    });
    ok(tiers.low && tiers.med && tiers.high, 'shadern kompilerar på LÅG, MEDEL och HÖG ' + JSON.stringify(tiers));
    // audio starts on a real click and the music bus produces signal
    await page.evaluate(() => window.__game.GAME.toTitle());
    await page.click('#btn-play');
    const audio = await page.evaluate(async () => {
      const g = window.__game; g.setLoop(true); await new Promise((r) => setTimeout(r, 1500)); g.setLoop(false);
      const ctx = g.AUDIO._ctx(); return { ready: g.AUDIO.ready, state: ctx && ctx.state, state2: g.GAME.state };
    });
    ok(audio.ready && audio.state === 'running' && audio.state2 === 'play', `ljud startar vid klick på SPELA (${audio.state})`);
    ok(errors.length === 0, 'inga konsolfel (desktop)' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  /* ---------------- mobile: touch controls and layout ---------------- */
  for (const vp of [{ width: 844, height: 390 }, { width: 390, height: 844 }, { width: 667, height: 375 }]) {
    const name = `${vp.width}x${vp.height}`;
    const { ctx, page, errors } = await open(browser, { viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    await page.evaluate(() => { const g = window.__game; g.GAME.start(); g.step(30); g.renderOnce(); });
    const lay = await page.evaluate(() => {
      const ids = ['btn-jump', 'btn-dash', 'btn-pause', 'joy-base'];
      const rect = (id) => document.getElementById(id).getBoundingClientRect();
      const res = { visible: getComputedStyle(document.getElementById('touch')).display !== 'none', sizes: {}, tappable: {}, inside: true, overlaps: [] };
      for (const id of ids) {
        const r = rect(id); res.sizes[id] = Math.round(Math.min(r.width, r.height));
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) res.inside = false;
        const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        res.tappable[id] = !!el && (el.id === id || el.closest('#' + id) !== null || (id === 'joy-base' && el.closest('#joy-zone') !== null));
      }
      const hud = ['.hud-tl', '.hud-tc', '#btn-pause', '#btn-jump', '#btn-dash', '#joy-base'].map((s) => [s, document.querySelector(s).getBoundingClientRect()]);
      for (let i = 0; i < hud.length; i++) for (let j = i + 1; j < hud.length; j++) {
        const [a, A] = hud[i], [b, B] = hud[j];
        if (A.left < B.right && B.left < A.right && A.top < B.bottom && B.top < A.bottom) res.overlaps.push(a + '/' + b);
      }
      return res;
    });
    ok(lay.visible, `${name}: pekkontroller visas`);
    ok(lay.inside, `${name}: kontroller ryms på skärmen`);
    ok(Object.values(lay.sizes).every((s) => s >= 44), `${name}: tryckytor ≥ 44 px ${JSON.stringify(lay.sizes)}`);
    ok(Object.values(lay.tappable).every(Boolean), `${name}: kontroller går att träffa ${JSON.stringify(lay.tappable)}`);
    ok(lay.overlaps.length === 0, `${name}: HUD överlappar inte ${lay.overlaps.join(', ')}`);

    // two fingers at once through CDP: drag the joystick right while pressing HOPP
    const cdp = await ctx.newCDPSession(page);
    const zone = await page.evaluate(() => { const r = document.getElementById('joy-zone').getBoundingClientRect(); return { x: r.left + r.width * 0.35, y: r.bottom - r.height * 0.35 }; });
    const jump = await page.evaluate(() => { const r = document.getElementById('btn-jump').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const tp = (id, p) => ({ x: p.x, y: p.y, id, radiusX: 8, radiusY: 8, force: 1 });
    const x0 = await page.evaluate(() => window.__game.PLAYER.x);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tp(1, zone)] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [tp(1, { x: zone.x + 70, y: zone.y })] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tp(1, { x: zone.x + 70, y: zone.y }), tp(2, jump)] });
    const both = await page.evaluate(() => { const g = window.__game; const s = { joy: g.INPUT.joy.x, held: g.INPUT.jumpBtn, pressed: document.getElementById('btn-jump').classList.contains('down') }; g.step(10); s.vy = g.PLAYER.vy; s.air = !g.PLAYER.ground; return s; });
    const x1 = await page.evaluate(() => window.__game.PLAYER.x);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [tp(1, { x: zone.x + 70, y: zone.y })] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const released = await page.evaluate(() => ({ joy: window.__game.INPUT.joy.x, held: window.__game.INPUT.jumpBtn, id: window.__game.INPUT.joy.id }));
    ok(both.joy > 0.6 && both.held && both.pressed, `${name}: styrspak och HOPP samtidigt (spak ${both.joy.toFixed(2)})`);
    ok(both.air && x1 > x0 + 0.5, `${name}: spelaren hoppar medan den styr åt höger`);
    ok(released.joy === 0 && !released.held && released.id === null, `${name}: släppta fingrar nollställer kontrollerna`);
    // pause button by tap
    const pb = await page.evaluate(() => { const r = document.getElementById('btn-pause').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.touchscreen.tap(pb.x, pb.y);
    ok(await page.evaluate(() => window.__game.GAME.state) === 'paused', `${name}: pausknappen pausar`);
    await page.evaluate(() => window.__game.GAME.resume());
    if (process.env.SHOTS) { await page.evaluate(() => { const g = window.__game; g.step(150); g.renderOnce(); }); await page.screenshot({ path: path.join(OUT, `mobile-${name}.png`) }); }
    ok(errors.length === 0, `${name}: inga konsolfel` + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log(log.join('\n'));
  await browser.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(log.join('\n')); console.log('FAIL ' + e.stack); process.exit(1); });
