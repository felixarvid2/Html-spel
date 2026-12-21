// Spelar igenom Signal Lost via spelets egen logik: styrning, signalmätare, avstängning av alla tre
// störsändare, varelsens hörsel och syn, att bli tagen, och vinst.
// Kör: node signal-lost/test/play.js   (THREE_DIR=<node_modules/three> för att köra utan internet)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (process.env.THREE_DIR) {
    await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (r) => r.fulfill({
      status: 200, contentType: 'application/javascript',
      body: fs.readFileSync(path.join(process.env.THREE_DIR, r.request().url().split('three@0.160.0/')[1])),
    }));
  }
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  await page.waitForFunction(() => window.__signalBooted, null, { timeout: 60000 });

  // Språk: engelska som standard, svenska går att välja (knapp och L) och sparas
  const lang = await page.evaluate(() => {
    const txt = (sel) => document.querySelector(sel).textContent;
    const out = { lang: document.documentElement.lang, start: txt('#btn-start'), jam: txt('#tx span') };
    document.getElementById('btn-lang-start').click();
    out.svStart = txt('#btn-start'); out.svLang = document.documentElement.lang; out.saved = localStorage.getItem('signal-lost.lang');
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyL' }));
    out.enAgain = txt('#btn-start'); out.btn = txt('#btn-lang');
    return out;
  });
  const langOk = lang.lang === 'en' && lang.start === 'Enter the forest' && lang.jam === 'JAMMERS' && lang.svStart === 'Gå in i skogen' &&
    lang.svLang === 'sv' && lang.saved === 'sv' && lang.enAgain === 'Enter the forest' && lang.btn === 'SV';
  if (!langOk) console.error('språk fel:', JSON.stringify(lang));
  else console.log('språk ok: engelska som standard, svenska som val');

  const result = await page.evaluate(() => {
    const L = window.__game, { GAME, WORLD, PLAYER, THREAT, FLASH, INPUT, CONFIG } = L;
    const log = [];
    const fail = (m) => { throw new Error(`${m} (pos ${PLAYER.pos.x.toFixed(1)},${PLAYER.pos.z.toFixed(1)}, state ${GAME.state}, threat ${THREAT.state})`); };
    const until = (cond, max, what) => { for (let i = 0; i < max; i++) { if (cond()) return i; L.step(1); } fail('timeout: ' + what); };
    const hold = (code, n) => { INPUT.keys.add(code); L.step(n); INPUT.keys.delete(code); };
    const face = (x, z) => { PLAYER.yaw = Math.atan2(-(x - PLAYER.pos.x), -(z - PLAYER.pos.z)); };
    const park = () => { THREAT.frozen = true; THREAT.pos.set(500, 0, 500); THREAT.state = 'patrol'; THREAT.awareness = 0; THREAT.exposure = 0; };
    // Går mot en punkt med W; om man fastnar kliver man åt sidan en stund
    const walkTo = (x, z, reach = 1.2, max = 3000) => {
      let stuck = 0, side = 1, last = PLAYER.pos.clone();
      for (let i = 0; i < max; i++) {
        if (Math.hypot(x - PLAYER.pos.x, z - PLAYER.pos.z) < reach) { INPUT.keys.clear(); return; }
        face(x, z); INPUT.keys.add('KeyW'); L.step(1);
        if (i % 15 === 14) {
          if (PLAYER.pos.distanceTo(last) < 0.4) { stuck++; INPUT.keys.add(side > 0 ? 'KeyD' : 'KeyA'); L.step(25); INPUT.keys.delete('KeyD'); INPUT.keys.delete('KeyA'); if (stuck % 3 === 0) side = -side; }
          last.copy(PLAYER.pos);
        }
      }
      INPUT.keys.clear(); fail(`could not walk to ${x.toFixed(1)},${z.toFixed(1)}`);
    };
    const shut = (t) => {
      walkTo(t.cab.x + t.front.x * 1.5, t.cab.z + t.front.z * 1.5, 0.6);
      face(t.cab.x, t.cab.z); L.step(2);
      if (GAME.focus !== t) fail('cabinet not in focus');
      hold('KeyE', 30); if (!(GAME.progress > 0.4 && t.active)) fail('hold E did not progress');
      L.step(20); if (GAME.progress > 0.01) fail('progress did not reset when E released');
      hold('KeyE', 66); if (t.active) fail('transmitter still active after 2 s');
    };

    // --- Styrning ---
    GAME.begin(4242); park();
    if (GAME.state !== 'play') fail('not playing');
    PLAYER.pos.set(0, 0, 13); let p0 = PLAYER.pos.clone(); PLAYER.yaw = Math.PI; hold('KeyW', 30);
    const walked = PLAYER.pos.z - p0.z;
    if (!(walked > 2.5)) fail('W did not move forward (yaw π = +z): ' + walked);
    p0 = PLAYER.pos.clone(); INPUT.keys.add('ShiftLeft'); hold('KeyW', 30); INPUT.keys.delete('ShiftLeft');
    const sneaked = PLAYER.pos.z - p0.z;
    if (!(sneaked > 0.5 && sneaked < walked * 0.6)) fail('sneaking is not slower: ' + sneaked);
    PLAYER.pos.set(0, 0, 3); PLAYER.yaw = 0; hold('KeyW', 90);
    if (PLAYER.pos.z < 0.5 + CONFIG.player.radius - 0.01) fail('walked into the hut');
    const yaw0 = PLAYER.yaw; hold('ArrowLeft', 10); if (!(PLAYER.yaw > yaw0)) fail('arrow left does not turn');
    log.push('styrning ok');

    // --- Ficklampa ---
    INPUT.keys.add('KeyF'); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); INPUT.keys.delete('KeyF');
    L.step(10); if (FLASH.on || FLASH.spot.intensity > 0.5) fail('F did not turn the light off');
    GAME.toggleLight(); L.step(10); if (!FLASH.on || FLASH.spot.intensity < 1) fail('light did not come back');
    log.push('ficklampa ok');

    // --- Signalmätaren: rakt mot sändaren > bort, nära > långt ---
    const t0 = WORLD.txs[0];
    PLAYER.pos.set(t0.x * 0.5, 0, t0.z * 0.5); face(t0.x, t0.z); L.step(2); const sFace = GAME.signal;
    PLAYER.yaw += Math.PI; L.step(2); const sAway = GAME.signal;
    PLAYER.pos.set(t0.x * 0.85, 0, t0.z * 0.85); face(t0.x, t0.z); L.step(2); const sNear = GAME.signal;
    if (!(sFace > sAway * 2 && sNear > sFace)) fail(`signal not directional: face ${sFace} away ${sAway} near ${sNear}`);
    const b0 = GAME.beeps; L.step(90); const nearBeeps = GAME.beeps - b0;
    PLAYER.pos.set(0, 0, 3); PLAYER.yaw = Math.atan2(t0.x, t0.z); L.step(2); const b1 = GAME.beeps; L.step(90);
    if (!(nearBeeps > (GAME.beeps - b1) * 2)) fail(`beeps not faster near: ${nearBeeps} vs ${GAME.beeps - b1}`);
    log.push(`signalmätare ok (rakt ${sFace.toFixed(2)}, bort ${sAway.toFixed(2)}, nära ${sNear.toFixed(2)})`);

    // --- Gå ut genom grinden och stäng av alla tre sändare ---
    GAME.begin(4242); park();
    // Runt stationen längs en ring, så att man inte går in i stängslet
    const ring = (to) => { let a = Math.atan2(PLAYER.pos.x, PLAYER.pos.z); const b = Math.atan2(to.x, to.z); let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; const k = Math.ceil(Math.abs(d) / 0.5); for (let i = 1; i <= k; i++) { a += d / k; walkTo(Math.sin(a) * 14, Math.cos(a) * 14, 1.2); } };
    walkTo(0, 14, 1);
    for (const t of WORLD.txs) { if (Math.hypot(PLAYER.pos.x, PLAYER.pos.z) < 16) ring(t); shut(t); log.push(`sändare ${GAME.cut}/3 avstängd`); }
    if (GAME.state !== 'won') fail('not won after three');
    until(() => GAME.state === 'win', 150, 'win screen');
    if (document.getElementById('screen-win').classList.contains('hidden')) fail('win screen hidden');
    if (document.getElementById('win-title').textContent !== 'SILENCE' || !/^Time \d+:\d\d · hunted 0 times/.test(document.getElementById('win-stats').textContent)) fail('win text not English: ' + document.getElementById('win-stats').textContent);
    GAME.setLanguage('sv'); const sv = document.getElementById('win-stats').textContent; GAME.setLanguage('en');
    if (!/^Tid \d+:\d\d · jagad 0 gånger/.test(sv)) fail('win stats not translated: ' + sv);
    log.push('vinst ok');

    // --- Nya positioner varje runda ---
    const before = WORLD.txs.map((t) => t.x.toFixed(1)).join();
    GAME.begin(777); if (WORLD.txs.map((t) => t.x.toFixed(1)).join() === before) fail('transmitters did not move');
    if (WORLD.txs.some((t, i) => WORLD.txs.some((u, j) => i < j && Math.hypot(t.x - u.x, t.z - u.z) < 25))) fail('transmitters too close');
    log.push('slumpade positioner ok');

    // --- Varelsen: smyga i mörkret bakom den märks inte ---
    const reset = () => { GAME.begin(99); L.step(Math.ceil(CONFIG.threat.grace * 30) + 5); THREAT.frozen = true; PLAYER.pos.set(0, 0, 22); WORLD.collide(PLAYER.pos, 0.35); PLAYER.yaw = Math.PI; THREAT.state = 'patrol'; THREAT.awareness = 0; THREAT.exposure = 0; };
    reset(); GAME.toggleLight(); THREAT.pos.set(PLAYER.pos.x, 0, PLAYER.pos.z - 5);
    INPUT.keys.add('ShiftLeft'); for (let i = 0; i < 150; i++) { PLAYER.pos.z = 22; PLAYER.vel.set(0, 0, 0); L.step(1); } INPUT.keys.clear();
    if (THREAT.state === 'hunt' || THREAT.awareness > 0.2) fail('noticed a still player in the dark: ' + THREAT.awareness.toFixed(2));
    log.push('smyg i mörker ok');

    // --- Gå (inte smyga) nära den: den hör och börjar leta, sedan jaga ---
    reset(); GAME.toggleLight(); THREAT.pos.set(PLAYER.pos.x, 0, PLAYER.pos.z - 6);
    let heard = false;
    for (let i = 0; i < 300 && THREAT.state !== 'hunt'; i++) { PLAYER.yaw = (i % 60 < 30) ? Math.PI : 0; INPUT.keys.add('KeyW'); L.step(1); if (THREAT.state === 'investigate') heard = true; }
    INPUT.keys.clear();
    if (!heard || THREAT.state !== 'hunt') fail('walking nearby was not heard');
    log.push('fotsteg hörs ok');

    // --- Lysa rakt på den: jakt inom en sekund ---
    reset(); THREAT.pos.set(PLAYER.pos.x, 0, PLAYER.pos.z + 12); PLAYER.yaw = Math.PI; PLAYER.pitch = 0.1; FLASH.snap();
    const n = until(() => THREAT.state === 'hunt', 60, 'hunt when lit');
    log.push(`lyser på den ok (jakt efter ${(n / 30).toFixed(2)} s)`);

    // --- Släcka och stå still: den tappar spåret ---
    GAME.toggleLight(); THREAT.pos.set(PLAYER.pos.x, 0, PLAYER.pos.z + 9); THREAT.frozen = true;
    until(() => THREAT.state !== 'hunt', 120, 'lose track in the dark');
    log.push('tappar spåret ok');

    // --- Bli tagen ---
    reset(); THREAT.frozen = false; THREAT.startHunt(); THREAT.pos.set(PLAYER.pos.x, 0, PLAYER.pos.z + 6);
    until(() => GAME.state === 'dying', 120, 'caught');
    until(() => GAME.state === 'over', 120, 'game over screen');
    if (document.getElementById('screen-over').classList.contains('hidden')) fail('game over screen hidden');
    if (document.getElementById('over-title').textContent !== 'THE SIGNAL WENT SILENT') fail('game over text not English');
    log.push('fångad ok');
    GAME.begin(1); if (GAME.state !== 'play' || THREAT.frozen) fail('restart failed');
    return log;
  }).catch((e) => ['FAIL ' + e.message]);

  console.log(result.join('\n'));
  if (errors.length) console.log(errors.join('\n'));
  await browser.close();
  process.exit(result.some((l) => l.startsWith('FAIL')) || errors.length || !langOk ? 1 : 0);
})();
