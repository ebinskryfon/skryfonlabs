// Browser checks on the BUILT site (_site). Run: npm run build:pages && node tests/e2e/responsive.mjs
// Needs the `playwright` package and a Chromium (set PW_CHROMIUM to use a system browser).
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';

const ROOT = '_site';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  try {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    const file = join(ROOT, path.endsWith('/') ? path + 'index.html' : path);
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
});
await new Promise((r) => server.listen(0, r));
const url = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--no-sandbox'] });
let failed = 0;
const check = async (name, fn) => {
  try { await fn(); console.log('ok   ', name); } catch (e) { failed++; console.log('FAIL ', name, '\n     ', e.message); }
};

async function open(width, height = 800, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 800, ...opts });
  // Keep tests offline and deterministic: no web fonts, no GitHub API.
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|api\.github\.com|avatars\.githubusercontent|gc\.zgo\.at/, (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}

for (const w of [320, 360, 375, 414, 768, 1280]) {
  await check(`${w}px: no horizontal overflow and no script errors`, async () => {
    const { ctx, page, errors } = await open(w);
    // scroll through the page so reveal animations run
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 500) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(60); }
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    assert.ok(m.sw <= m.cw, `scrollWidth ${m.sw} > clientWidth ${m.cw}`);
    assert.deepEqual(errors, []);
    await ctx.close();
  });

  await check(`${w}px: header is pinned to the top and footer nav is not`, async () => {
    const { ctx, page } = await open(w);
    await page.evaluate(() => scrollTo(0, 1500));
    const r = await page.evaluate(() => {
      const top = document.querySelector('body > nav').getBoundingClientRect();
      const pos = [...document.querySelectorAll('footer nav')].map((n) => getComputedStyle(n).position);
      return { top: top.top, h: top.height, pos };
    });
    assert.equal(Math.round(r.top), 0);
    assert.ok(r.h >= 60 && r.h <= 80, `header height ${r.h}`);
    assert.ok(r.pos.length > 0 && r.pos.every((p) => p !== 'fixed'), `footer nav positions: ${r.pos}`);
    await ctx.close();
  });
}

await check('phone: tap targets are at least 30px', async () => {
  const { ctx, page } = await open(375);
  const small = await page.evaluate(() => [...document.querySelectorAll('a,button,summary')].filter((e) => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    return r.width && cs.display !== 'none' && cs.visibility !== 'hidden' && (r.height < 30 || r.width < 30) && !e.classList.contains('stretch');
  }).map((e) => `${e.className || e.tagName} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
  assert.deepEqual(small, []);
  await ctx.close();
});

await check('theme toggle switches and persists', async () => {
  const { ctx, page } = await open(1280);
  assert.notEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await page.click('#tgl');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await page.reload();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await ctx.close();
});

await check('spec tabs switch and keep aria-selected in sync', async () => {
  const { ctx, page } = await open(375);
  await page.locator('#specs').scrollIntoViewIfNeeded();
  await page.click('.tab[data-t="e3"]');
  assert.ok(await page.locator('#e3').isVisible());
  assert.ok(!(await page.locator('#gs').isVisible()));
  assert.equal(await page.getAttribute('.tab[data-t="e3"]', 'aria-selected'), 'true');
  await ctx.close();
});

await check('skip link is the first focus stop and moves focus to main', async () => {
  const { ctx, page } = await open(1280);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.className), 'skip');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => location.hash), '#main');
  await ctx.close();
});

await check('project row links to its website and has a separate GitHub link', async () => {
  const { ctx, page } = await open(1280);
  const hrefs = await page.$$eval('.row', (rows) => rows.map((r) => [r.querySelector('.stretch').href, r.querySelector('.repo').href]));
  assert.deepEqual(hrefs.map((h) => h[0]), ['https://gostrata.skryfonlabs.com/', 'https://bonesmith.skryfonlabs.com/', 'https://employee360.skryfonlabs.com/']);
  assert.ok(hrefs.every((h) => h[1].startsWith('https://github.com/skryfon-org/')));
  await ctx.close();
});

await check('GitHub data renders from data/github.json (contributors, stars, release)', async () => {
  const { ctx, page } = await open(1280);
  await page.waitForSelector('#contribs a', { timeout: 5000 });
  assert.ok((await page.locator('#contribs a').count()) >= 1);
  assert.ok(!(await page.locator('#contribs').innerText()).includes('Loading'));
  assert.match(await page.locator('[data-live="gostrata"]').innerText(), /^★ \d+ · updated /);
  assert.ok(Number(await page.locator('#repoCount').getAttribute('data-n')) > 0);
  await ctx.close();
});

await browser.close();
server.close();
if (failed) { console.log(`\n${failed} check(s) failed`); process.exit(1); }
console.log('\nall browser checks passed');
