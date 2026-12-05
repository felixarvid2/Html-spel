// Spelar igenom Apex Drift via spelets egen logik: kontroller, drift/boost, checkpoints, varv, mål på alla banor och mobil-layout.
// Kör: node apex-drift/test/play.js   (THREE_DIR=<node_modules/three> för att köra utan internet,
//                                       SHOTS=1 för att spara skärmdumpar i apex-drift/test/out/)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const FILE = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = path.join(__dirname, 'out');
const log = [];
let failed = false;
const ok = (cond, what) => { log.push((cond ? 'ok   ' : 'FAIL ') + what); if (!cond) failed = true; };

async function open(browser, opts, query = '') {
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
  await page.goto(FILE + query);
  await page.waitForFunction(() => window.__apexBooted, null, { timeout: 90000 });
  await page.evaluate(() => window.__game.setLoop(false)); // testet stegar speltiden själv
  return { ctx, page, errors };
}
// Ställ spelarbilen 30 m före banans skarpaste högerkurva i 25 m/s
const toCurve = (page) => page.evaluate(() => {
  const g = window.__game, T = g.TRACK, P = g.PLAYER; let bi = 0;
  for (let i = 0; i < T.N; i++) if (T.KS[i] < T.KS[bi]) bi = i;
  P.place(bi * T.ds - 30, -3); P.dist = bi * T.ds - 30; P.speed = 25; return true;
});
const lum = (page) => page.evaluate(() => {
  const g = window.__game, c = document.createElement('canvas'); c.width = 32; c.height = 18; const x = c.getContext('2d');
  g.renderOnce(); x.drawImage(g.renderer.domElement, 0, 0, 32, 18);
  const d = x.getImageData(0, 0, 32, 18).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3;
});

(async () => {
  const browser = await chromium.launch({ args: ARGS });
  if (process.env.SHOTS) fs.mkdirSync(OUT, { recursive: true });

  /* ---------------- desktop ---------------- */
  {
    const { ctx, page, errors } = await open(browser, { viewport: { width: 1280, height: 720 } });
    const t0 = await page.evaluate(() => ({ state: window.__game.GAME.state, lang: document.documentElement.lang, start: document.getElementById('btn-start').textContent,
      title: !document.getElementById('screen-title').classList.contains('hidden'), cars: document.querySelectorAll('#car-list .card').length, tracks: document.querySelectorAll('#track-list .card').length }));
    ok(t0.state === 'title' && t0.title, 'startar på startskärmen');
    ok(t0.lang === 'en' && t0.start === 'RACE', 'engelska är standardspråket');
    ok(t0.cars === 3 && t0.tracks === 3, 'tre bilar och tre banor att välja');
    if (process.env.SHOTS) { await page.evaluate(() => { window.__game.step(20); window.__game.renderOnce(); }); await page.screenshot({ path: path.join(OUT, 'title-1280x720.png') }); }

    // språk
    const lang = await page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyL' }));
      const r = { lang: document.documentElement.lang, start: document.getElementById('btn-start').textContent, track: document.querySelector('#track-list .card b').textContent, saved: localStorage.getItem('apex-drift.lang') };
      window.__game.setLanguage('en'); return r;
    });
    ok(lang.lang === 'sv' && lang.start === 'KÖR' && lang.track === 'Solnedgångskusten' && lang.saved === 'sv', 'L byter till svenska och sparar valet');

    // nedräkning och start
    const cd = await page.evaluate(() => {
      const g = window.__game, G = g.GAME; G.selectTrack(0); G.selectCar(1); G.lapIdx = 1; G.start();
      const r = { st: G.state, hud: !document.getElementById('hud').classList.contains('hidden') }; g.step(45); r.msg = document.getElementById('hud-msg').textContent; r.still = g.PLAYER.speed;
      g.step(50); r.after = G.state; r.go = document.getElementById('hud-msg').textContent; return r;
    });
    ok(cd.st === 'countdown' && cd.hud, 'RACE startar en nedräkning med HUD');
    ok(cd.msg === '2' && cd.still === 0, `nedräkningen visar 3-2-1 och bilen står still (${cd.msg})`);
    ok(cd.after === 'race' && cd.go === 'GO!', 'GO! startar loppet');

    // tangentbord: gas, styrning, drift, boost
    await page.keyboard.down('KeyW');
    const acc = await page.evaluate(() => { const g = window.__game; g.step(90); return g.PLAYER.speed; });
    ok(acc > 25, `W accelererar (${(acc * 3.6).toFixed(0)} km/h efter 3 s)`);
    await toCurve(page);
    const phi0 = await page.evaluate(() => window.__game.PLAYER.phi);
    await page.keyboard.down('ArrowRight');
    const steer = await page.evaluate(() => { const g = window.__game; g.step(8); return g.PLAYER.phi; });
    ok(steer < phi0 - 0.05, 'pil höger styr åt höger');
    await page.keyboard.down('Space');
    const dr = await page.evaluate(() => { const g = window.__game, P = g.PLAYER, m0 = P.meter; g.step(55); return { drifting: P.drifting, slip: P.slip, lvl: P.driftLevel, gain: P.meter - m0 }; });
    ok(dr.drifting && dr.slip < -0.2, `Space i en kurva driftar med sladdvinkel (${dr.slip.toFixed(2)} rad)`);
    ok(dr.lvl >= 1 && dr.gain > 5, `driften laddar boostmätaren (+${dr.gain.toFixed(0)}, nivå ${dr.lvl})`);
    await page.keyboard.up('Space'); await page.keyboard.up('ArrowRight');
    const mini = await page.evaluate(() => { const g = window.__game; g.step(1); return { drifting: g.PLAYER.drifting, mini: g.PLAYER.mini }; });
    ok(!mini.drifting && mini.mini > 0.3, 'släppt Space ger en turbo');
    const boost = await page.evaluate(() => { const g = window.__game, P = g.PLAYER; P.meter = 80; P.place(P.s, 0); P.speed = 40; return true; });
    await page.keyboard.down('ShiftLeft');
    const bo = await page.evaluate(() => { const g = window.__game, P = g.PLAYER, m = P.meter; g.step(30); return { on: P.boosting, used: m - P.meter, fov: g.CAM.fov }; });
    await page.keyboard.up('ShiftLeft');
    ok(boost && bo.on && bo.used > 10, `Shift bränner boostmätaren (−${bo.used.toFixed(0)})`);
    ok(bo.fov > 70, `boost vidgar synfältet (FOV ${bo.fov.toFixed(0)})`);
    await page.keyboard.up('KeyW');

    // räcket håller kvar bilen, R återställer
    const wall = await page.evaluate(() => {
      const g = window.__game, P = g.PLAYER; P.place(P.s, 0); P.phi += 0.9; P.speed = 40;
      let maxLat = 0; for (let i = 0; i < 40; i++) { g.step(1); maxLat = Math.max(maxLat, Math.abs(P.lat)); }
      const sp = P.speed; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' }));
      return { maxLat, sp, latAfter: Math.abs(P.lat), spAfter: P.speed, dh: Math.abs(Math.sin(P.phi - g.TRACK.headingAt(P.s))) };
    });
    ok(wall.maxLat <= 9.46 && wall.sp < 38, `räcket stoppar bilen (max ${wall.maxLat.toFixed(2)} m från mitten, ${(wall.sp * 3.6).toFixed(0)} km/h kvar)`);
    ok(wall.latAfter < 3 && wall.spAfter === 0 && wall.dh < 0.05, 'R ställer bilen på vägen i färdriktningen');

    // paus
    await page.keyboard.press('Escape');
    const pz = await page.evaluate(() => { const g = window.__game, d = g.PLAYER.dist, t = g.GAME.raceTime; g.step(30); return { st: g.GAME.state, still: g.GAME.raceTime === t, vis: !document.getElementById('screen-pause').classList.contains('hidden') }; });
    ok(pz.st === 'paused' && pz.still && pz.vis, 'Esc pausar');
    await page.keyboard.press('Escape');
    ok(await page.evaluate(() => window.__game.GAME.state) === 'race', 'Esc fortsätter');

    // checkpoint ger tid, tiden kan ta slut
    const cp = await page.evaluate(() => {
      const g = window.__game, G = g.GAME, P = g.PLAYER, L = g.TRACK.L; G.start(); g.step(95);
      const t0 = G.cpTime, idx0 = G.cpIndex; P.place(L / 4 - 3, 0); P.dist = L / 4 - 3; P.speed = 30; g.INPUT.autopilot = true; g.step(15); g.INPUT.autopilot = false;
      const r = { gained: G.cpTime - t0, idx: G.cpIndex - idx0 };
      G.cpTime = 0.05; g.step(3); r.st = G.state; g.step(100); r.res = G.state; r.dnf = document.getElementById('r-place').textContent; return r;
    });
    ok(cp.idx >= 1 && cp.gained > 15, `checkpoint ger extra tid (+${cp.gained.toFixed(1)} s)`);
    ok(cp.st === 'timeup' && cp.res === 'results' && cp.dnf === 'DNF', 'när tiden tar slut bryts loppet');

    // helt lopp på varje bana (autopilot, riktiga kontroller): 3 varv, AI-bilarna kör och resultatskärmen visas
    for (let t = 0; t < 3; t++) {
      const r = await page.evaluate((t) => {
        const g = window.__game, G = g.GAME, P = g.PLAYER; localStorage.removeItem('apex-drift'); G.selectTrack(t); G.selectCar(t); G.lapIdx = 1; G.start(); g.INPUT.autopilot = true;
        let minCp = 99, drifts = 0, boosts = 0, wd = false, wb = false, aiMin = 99;
        for (let i = 0; i < 30 * 600 && G.state !== 'results' && G.state !== 'timeup'; i++) {
          g.step(1); if (G.state === 'race') minCp = Math.min(minCp, G.cpTime);
          if (P.drifting && !wd) drifts++; wd = P.drifting; if (P.boosting && !wb) boosts++; wb = P.boosting;
        }
        g.INPUT.autopilot = false;
        g.AI.list.forEach((a) => { aiMin = Math.min(aiMin, a.dist / g.TRACK.L); });
        return { st: G.state, fin: P.finished, time: P.finishTime, best: G.bestLap, rank: G.finalPlace, minCp, drifts, boosts, aiMin, rows: document.querySelectorAll('#r-table tr').length,
          vis: !document.getElementById('screen-results').classList.contains('hidden'), rec: (JSON.parse(localStorage.getItem('apex-drift') || '{}').best || {})[g.TRACK.def.id] };
      }, t);
      const name = ['Sunset Coast', 'Neon City', 'Frost Pass'][t];
      ok(r.fin && r.st === 'results' && r.vis && r.rows === 6, `${name}: 3 varv i mål, resultat med 6 förare (${r.time.toFixed(1)} s, plats ${r.rank})`);
      ok(r.minCp > 3, `${name}: checkpoint-tiden räcker (minst ${r.minCp.toFixed(1)} s kvar)`);
      ok(r.drifts > 3 && r.boosts > 0, `${name}: drift (${r.drifts}) och boost (${r.boosts}) används`);
      ok(r.aiMin > 2.3, `${name}: AI-bilarna håller tempot (sista på ${r.aiMin.toFixed(2)} varv)`);
      ok(Math.abs(r.rec - r.best) < 1e-6, `${name}: varvrekord sparas (${r.best.toFixed(2)} s)`);
      const l = await page.evaluate(() => { const g = window.__game; g.GAME.start(); g.step(95); g.INPUT.autopilot = true; g.step(400); g.INPUT.autopilot = false; return true; });
      const L = await lum(page);
      ok(l && L > 18, `${name}: bilden ritas (medelljus ${L.toFixed(0)})`);
      if (process.env.SHOTS) await page.screenshot({ path: path.join(OUT, `race-${t}-1280x720.png`) });
    }
    // ljud startar vid klick
    await page.evaluate(() => window.__game.GAME.toMenu());
    await page.click('#btn-start');
    const au = await page.evaluate(async () => { const g = window.__game; g.setLoop(true); await new Promise((r) => setTimeout(r, 1200)); g.setLoop(false); const c = g.AUDIO._ctx(); return { ready: g.AUDIO.ready, st: c && c.state }; });
    ok(au.ready && au.st === 'running', `ljudet startar vid klick på RACE (${au.st})`);
    ok(errors.length === 0, 'inga konsolfel (desktop)' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  /* ---------------- mobil ---------------- */
  for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 360, height: 780 }]) {
    const name = `${vp.width}x${vp.height}`;
    const { ctx, page, errors } = await open(browser, { viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    await page.evaluate(() => document.getElementById('btn-start').scrollIntoView({ block: 'center' }));
    const menu = await page.evaluate(() => { const b = document.getElementById('btn-start').getBoundingClientRect(); const el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { tap: el && el.id === 'btn-start', inside: b.bottom <= innerHeight && b.top >= 0 }; });
    ok(menu.tap, `${name}: RACE-knappen går att träffa`);
    if (process.env.SHOTS) { await page.evaluate(() => { window.__game.step(10); window.__game.renderOnce(); }); await page.screenshot({ path: path.join(OUT, `title-${name}.png`) }); }
    await page.evaluate(() => { const g = window.__game; g.GAME.start(); g.step(100); g.renderOnce(); });
    const lay = await page.evaluate(() => {
      const ids = ['tb-left', 'tb-right', 'tb-brake', 'tb-drift', 'tb-boost', 'btn-pause', 'btn-reset'];
      const res = { touch: document.body.classList.contains('touch'), sizes: {}, tap: {}, inside: true, overlaps: [] };
      for (const id of ids) {
        const r = document.getElementById(id).getBoundingClientRect(); res.sizes[id] = Math.round(Math.min(r.width, r.height));
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) res.inside = false;
        const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); res.tap[id] = !!el && el.id === id;
      }
      const els = ['#hud-tl', '#hud-tc', '#minimap', '#gauge', '#driftc', ...ids.map((i) => '#' + i)].map((s) => [s, document.querySelector(s).getBoundingClientRect()]);
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
        const [a, A] = els[i], [b, B] = els[j];
        if (A.left < B.right - 1 && B.left < A.right - 1 && A.top < B.bottom - 1 && B.top < A.bottom - 1) res.overlaps.push(a + '/' + b);
      }
      return res;
    });
    ok(lay.touch, `${name}: pekläge med kontroller`);
    ok(lay.inside, `${name}: kontrollerna ryms på skärmen`);
    ok(Object.values(lay.sizes).every((s) => s >= 44), `${name}: tryckytor ≥ 44 px ${JSON.stringify(lay.sizes)}`);
    ok(Object.values(lay.tap).every(Boolean), `${name}: kontrollerna går att träffa ${JSON.stringify(lay.tap)}`);
    ok(lay.overlaps.length === 0, `${name}: HUD överlappar inte ${lay.overlaps.join(', ')}`);
    // två fingrar: styr höger och håll DRIFT samtidigt (gasen är automatisk)
    const cdp = await ctx.newCDPSession(page);
    const c = (id) => page.evaluate((id) => { const r = document.getElementById(id).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
    const right = await c('tb-right'), drift = await c('tb-drift');
    const tp = (id, p) => ({ x: p.x, y: p.y, id, radiusX: 6, radiusY: 6, force: 1 });
    await page.evaluate(() => { const g = window.__game; g.step(30); }); await toCurve(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tp(1, right)] });
    await page.evaluate(() => window.__game.step(6));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tp(1, right), tp(2, drift)] });
    const both = await page.evaluate(() => { const g = window.__game; g.step(30); return { right: g.INPUT.touch.right, drift: g.INPUT.touch.drift, drifting: g.PLAYER.drifting, speed: g.PLAYER.speed }; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [tp(1, right)] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const rel = await page.evaluate(() => ({ r: window.__game.INPUT.touch.right, d: window.__game.INPUT.touch.drift }));
    ok(both.right && both.drift && both.drifting && both.speed > 14, `${name}: styr och driftar med två fingrar, automatisk gas (${(both.speed * 3.6).toFixed(0)} km/h)`);
    ok(!rel.r && !rel.d, `${name}: släppta fingrar nollställer kontrollerna`);
    const pb = await c('btn-pause'); await page.touchscreen.tap(pb.x, pb.y);
    ok(await page.evaluate(() => window.__game.GAME.state) === 'paused', `${name}: pausknappen pausar`);
    if (process.env.SHOTS) { await page.evaluate(() => { const g = window.__game; g.GAME.resume(); g.INPUT.autopilot = true; g.step(200); g.renderOnce(); }); await page.screenshot({ path: path.join(OUT, `race-${name}.png`) }); }
    ok(errors.length === 0, `${name}: inga konsolfel` + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  console.log(log.join('\n'));
  await browser.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log(log.join('\n')); console.log('FAIL ' + e.stack); process.exit(1); });
