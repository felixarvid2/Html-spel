// Testar startsidan (index.html i repots rot), den som visas på GitHub Pages.
// Kör: node test/site.js        Skärmdumpar hamnar i test/out/. Med DOCS=1 sparas även docs/site.jpg.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.js': 'application/javascript', '.md': 'text/plain' };
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

// En liten statisk server, så att sökvägarna fungerar som på GitHub Pages (/Html-spel/...)
function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/Html-spel/, '');
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('404'); }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, () => resolve(srv));
  });
}

let failures = 0;
const check = (ok, msg, extra) => {
  if (ok) console.log('ok   ' + msg);
  else { failures++; console.error('FEL  ' + msg + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); }
};

(async () => {
  const srv = await serve();
  const base = `http://localhost:${srv.address().port}/Html-spel/`;
  const browser = await chromium.launch();
  const errors = [];
  const watch = (page) => {
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  };

  // ---------- Skrivbord 1280×720 ----------
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  watch(page);
  await page.goto(base, { waitUntil: 'networkidle' });

  // Alla spelmappar med index.html finns med på sidan
  const folders = fs.readdirSync(ROOT).filter((d) => !d.startsWith('.') && d !== 'test' && fs.existsSync(path.join(ROOT, d, 'index.html')));
  const slugs = await page.evaluate(() => window.__hub.CONFIG.games.map((g) => g.slug));
  check(folders.length === slugs.length && folders.every((f) => slugs.includes(f)), `alla ${folders.length} spel finns på sidan`, { folders, slugs });

  // Text och språk: engelska som standard
  const en = await page.evaluate(() => ({
    lang: document.documentElement.lang, title: document.title, cards: document.querySelectorAll('.card').length,
    h1: document.querySelector('#feat h1').textContent, nav: document.querySelector('[data-t="navGames"]').textContent,
    hrefs: [...document.querySelectorAll('.card a.btn-play')].map((a) => a.getAttribute('href')),
    readme: [...document.querySelectorAll('.card a.more')].map((a) => a.getAttribute('href')),
    images: [...document.querySelectorAll('img')].map((i) => i.getAttribute('src') || i.dataset.src),
    empty: [...document.querySelectorAll('[data-t]')].filter((e) => !e.textContent.trim()).map((e) => e.dataset.t)
  }));
  check(en.lang === 'en' && en.title.includes('Browser games') && en.nav === 'Games', 'engelska som standard', en.title);
  check(en.cards === slugs.length, `${en.cards} spelkort`);
  check(en.h1 === 'Signal Lost', 'nyaste spelet är utvalt först', en.h1);
  const intro = await page.$eval('[data-t="heroIntro"]', (e) => e.textContent);
  const statN = await page.$eval('.stat b', (e) => e.textContent);
  check(intro.startsWith('Eight 3D games') && statN === String(slugs.length), 'antalet spel räknas från listan', { intro, statN });
  check(en.empty.length === 0, 'ingen tom text', en.empty);
  check(en.hrefs.every((h, i) => h === `${slugs[i]}/?lang=en` && fs.existsSync(path.join(ROOT, slugs[i], 'index.html'))), 'spellänkarna pekar på spelens index.html', en.hrefs);
  check(en.readme.every((h, i) => h === `https://github.com/felixarvid2/Html-spel/tree/main/${slugs[i]}`), 'README-länkarna stämmer');
  // Fler projekt: Nätlabb är ett Linux-program, så kortet länkar till nedladdning och källkod i stället för Spela
  const proj = await page.evaluate(() => {
    const c = document.getElementById('project-natlabb');
    return c && { name: c.querySelector('h3').textContent, dl: c.querySelector('a.btn-play').getAttribute('href'),
      src: c.querySelector('a.more').getAttribute('href'), btn: c.querySelector('.primary').textContent,
      nav: document.querySelector('a[href="#projects"]').textContent };
  });
  check(proj && proj.name === 'Nätlabb' && proj.dl === 'https://github.com/felixarvid2/natlabb/releases/latest' &&
    proj.src === 'https://github.com/felixarvid2/natlabb' && proj.btn === 'Download .deb' && proj.nav === 'Projects', 'Nätlabb finns under Projects med nedladdning och källkod', proj);
  const missing = en.images.filter((s) => !fs.existsSync(path.join(ROOT, s)));
  check(missing.length === 0, `alla ${en.images.length} bilder finns`, missing);

  // Spellänken öppnar spelet (sidan svarar 200 och har rätt titel)
  const resp = await page.request.get(base + en.hrefs[0]);
  check(resp.status() === 200 && (await resp.text()).includes('<title>Signal Lost</title>'), 'första spellänken går att öppna');

  // Bildspelet: väljaren byter utvalt spel
  await page.click(`.pick[data-i="${slugs.length - 1}"]`);
  const picked = await page.evaluate(() => ({ h1: document.querySelector('#feat h1').textContent, on: document.querySelectorAll('.hero-slide.on').length,
    href: document.querySelector('#feat .btn-play').getAttribute('href') }));
  check(picked.h1 === 'Lanternbearer' && picked.on === 1 && picked.href === 'lyktbararen/?lang=en', 'väljaren byter utvalt spel', picked);
  await page.evaluate(() => window.__hub.HERO.show(0));

  // Filter
  await page.click('.filter[data-f="rpg"]');
  const rpg = await page.$$eval('.card:not(.hidden)', (c) => c.map((x) => x.dataset.slug));
  check(rpg.length === 2 && rpg.includes('aether-iron') && rpg.includes('ashen-crown'), 'filtret Rollspel visar två spel', rpg);
  await page.click('.filter[data-f="horror"]');
  const horror = await page.$$eval('.card:not(.hidden)', (c) => c.map((x) => x.dataset.slug));
  check(horror.length === 1 && horror[0] === 'signal-lost', 'filtret Horror visar Signal Lost', horror);
  await page.click('.filter[data-f="all"]');
  check((await page.$$('.card:not(.hidden)')).length === slugs.length, 'filtret Alla visar alla spel');

  // Knappen "Details" rullar till spelets kort
  await page.click('#feat a[data-goto]');
  await page.waitForTimeout(900);
  const inView = await page.$eval('#game-signal-lost', (c) => { const r = c.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
  check(inView, 'knappen Details visar spelets kort');

  // Byt till svenska med knappen, sedan tillbaka med L
  await page.click('#btn-lang');
  const sv = await page.evaluate(() => ({
    lang: document.documentElement.lang, title: document.title, saved: localStorage.getItem('html-spel.lang'),
    btn: document.getElementById('btn-lang').textContent, nav: document.querySelector('[data-t="navGames"]').textContent,
    lykt: document.querySelector('#game-lyktbararen .title').textContent,
    href: document.querySelector('#game-lyktbararen a.btn-play').getAttribute('href'),
    filter: document.querySelector('.filter[data-f="puzzle"]').textContent,
    proj: document.querySelector('#project-natlabb .primary').textContent
  }));
  check(sv.lang === 'sv' && sv.saved === 'sv' && sv.btn === 'EN' && sv.nav === 'Spel' && sv.lykt === 'Lyktbäraren' &&
    sv.href === 'lyktbararen/?lang=sv' && sv.filter.startsWith('Pussel') && sv.proj === 'Ladda ner .deb', 'svenska med knappen, sparas, spelen öppnas på svenska', sv);
  await page.keyboard.press('l');
  check(await page.evaluate(() => document.documentElement.lang === 'en' && localStorage.getItem('html-spel.lang') === 'en'), 'tangenten L byter tillbaka till engelska');

  // ?lang=sv i adressen
  await page.goto(base + '?lang=sv', { waitUntil: 'networkidle' });
  check(await page.evaluate(() => document.documentElement.lang === 'sv' && document.title.includes('Webbläsarspel')), '?lang=sv ger svenska');
  await page.evaluate(() => window.__hub.setLanguage('en'));

  // Sparade spel och rekord från spelen visas (samma ursprung på GitHub Pages)
  await page.evaluate(() => { localStorage.setItem('fracture.best', '18450'); localStorage.setItem('cinder-brass.save', '{"room":2}'); localStorage.setItem('bastion-protocol.best', '7'); localStorage.setItem('signal-lost.best', '263.4'); });
  await page.goto(base, { waitUntil: 'networkidle' });
  const saves = await page.evaluate(() => ({
    fr: document.querySelector('#game-fracture .badges').textContent,
    cb: document.querySelector('#game-cinder-brass .badges').textContent,
    cbBtn: document.querySelector('#game-cinder-brass .play-label').textContent,
    bp: document.querySelector('#game-bastion-protocol .badges').textContent,
    lyk: document.querySelector('#game-lyktbararen .badges').textContent,
    sl: document.querySelector('#game-signal-lost .badges').textContent
  }));
  check(saves.fr === 'Best: 18,450' && saves.cb === 'Saved game' && saves.cbBtn === 'Continue' && saves.bp === 'Best: wave 7' && saves.lyk === '' && saves.sl === 'NewBest: 4:23',
    'sparade spel och rekord visas på korten', saves);

  // Muspekaren över ett kort bläddrar mellan skärmdumparna
  await page.locator('#game-aether-iron').scrollIntoViewIfNeeded();
  await page.hover('#game-aether-iron .shot');
  await page.waitForTimeout(1700);
  const hov = await page.evaluate(() => [...document.querySelectorAll('#game-aether-iron .shot img')].findIndex((i) => i.classList.contains('on')));
  check(hov > 0, 'skärmdumparna bläddras när muspekaren är över kortet', hov);
  await page.mouse.move(5, 5);

  // Alla bilder laddas när man rullar igenom sidan
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
  await page.waitForLoadState('networkidle');
  const broken = await page.$$eval('img[src]', (imgs) => imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
  check(broken.length === 0, 'inga trasiga bilder', broken);

  await page.evaluate(() => { localStorage.clear(); scrollTo(0, 0); });
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT, 'desktop.png') });
  if (process.env.DOCS) await page.screenshot({ path: path.join(ROOT, 'docs', 'site.jpg'), type: 'jpeg', quality: 86 });
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')));
  await page.screenshot({ path: path.join(OUT, 'desktop-full.png'), fullPage: true });
  await page.locator('#games').scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'desktop-games.png') });
  if (process.env.DOCS) await page.screenshot({ path: path.join(ROOT, 'docs', 'site-games.jpg'), type: 'jpeg', quality: 86 });
  await page.locator('#projects').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -80));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'desktop-projects.png') });
  if (process.env.DOCS) await page.screenshot({ path: path.join(ROOT, 'docs', 'site-projects.jpg'), type: 'jpeg', quality: 86 });
  await ctx.close();

  // ---------- Mobil 390×844 ----------
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const m = await mctx.newPage();
  watch(m);
  await m.goto(base, { waitUntil: 'networkidle' });
  await m.waitForTimeout(1000);
  const mob = await m.evaluate(() => {
    const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const small = [...document.querySelectorAll('a, button')].filter(vis).filter((el) => {
      const r = el.getBoundingClientRect(); return r.height < 40 && !el.closest('.card h3') && !el.closest('footer');
    }).map((el) => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().height));
    return { overflow: document.documentElement.scrollWidth - innerWidth, small,
      h1: document.querySelector('#feat h1').getBoundingClientRect().right <= innerWidth + 1 };
  });
  check(mob.overflow <= 0, 'ingen vågrät rullning på mobilen', mob.overflow);
  check(mob.small.length === 0, 'knappar och länkar är minst 40 px höga på mobilen', mob.small);
  check(mob.h1, 'rubriken får plats på mobilen');
  await m.screenshot({ path: path.join(OUT, 'mobile.png') });
  await m.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')));
  await m.locator('#games').scrollIntoViewIfNeeded();
  await m.waitForTimeout(400);
  await m.screenshot({ path: path.join(OUT, 'mobile-games.png') });
  await m.locator('#project-natlabb').scrollIntoViewIfNeeded();
  await m.waitForTimeout(400);
  await m.screenshot({ path: path.join(OUT, 'mobile-projects.png') });
  await mctx.close();

  check(errors.length === 0, 'inga konsolfel eller misslyckade anrop', errors);
  await browser.close();
  srv.close();
  console.log(failures ? `\n${failures} fel` : '\nAlla tester gick igenom');
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
