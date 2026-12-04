import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/style.css', 'utf8');
const js = readFileSync('js/main.js', 'utf8');

test('has doctype, lang, title and mobile viewport', () => {
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<html[^>]*lang="en"/);
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
});

test('linked local files exist', () => {
  for (const f of ['css/style.css', 'js/main.js', 'favicon.svg', 'og.png']) {
    assert.ok(existsSync(f), `${f} missing`);
  }
  assert.match(html, /<link rel="stylesheet" href="css\/style\.css">/);
  assert.match(html, /<script src="js\/main\.js" defer><\/script>/);
  assert.match(html, /<link rel="icon" href="favicon\.svg"/);
});

test('has share metadata (Open Graph and Twitter)', () => {
  for (const p of ['og:title', 'og:description', 'og:image', 'og:url']) {
    assert.match(html, new RegExp(`<meta property="${p}" content="[^"]+"`), p);
  }
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<meta name="description" content="[^"]{20,}"/);
});

test('every in-page anchor points to an existing id', () => {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const hrefs = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.ok(hrefs.length > 0);
  for (const h of hrefs) assert.ok(ids.has(h), `missing id for #${h}`);
});

test('ids are unique', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});

test('lists the three projects with repo and website links', () => {
  for (const p of ['gostrata', 'bonesmith', 'employee-360']) {
    assert.ok(html.includes(`https://github.com/skryfon-org/${p}`), `repo link for ${p}`);
  }
  for (const d of ['gostrata', 'bonesmith', 'employee360']) {
    assert.ok(html.includes(`https://${d}.skryfonlabs.com`), `website link for ${d}`);
  }
});

test('external links are https and open safely', () => {
  assert.doesNotMatch(html, /href="http:\/\//);
  const blank = [...html.matchAll(/<a [^>]*target="_blank"[^>]*>/g)].map((m) => m[0]);
  assert.ok(blank.length > 0);
  for (const a of blank) assert.match(a, /rel="noopener/, `missing rel in ${a.slice(0, 80)}`);
});

test('anchors are never nested', () => {
  assert.doesNotMatch(html, /<a\b[^>]*>(?:(?!<\/a>)[\s\S])*<a\b/);
});

test('images have alt text and buttons have a name', () => {
  for (const m of html.matchAll(/<img\b[^>]*>/g)) assert.match(m[0], /\balt=/);
  for (const m of html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)) {
    const has = /aria-label=/.test(m[0]) || m[1].replace(/<[^>]+>/g, '').trim().length > 0;
    assert.ok(has, 'button without accessible name');
  }
});

test('has skip link, main landmark and visible focus styles', () => {
  assert.match(html, /<a class="skip" href="#main">/);
  assert.match(html, /<main id="main"/);
  assert.match(css, /:focus-visible\s*\{/);
});

test('header nav styles are scoped so other <nav> elements are unaffected', () => {
  assert.doesNotMatch(css, /^nav\s*\{/m);
  assert.match(css, /^body>nav\s*\{/m);
});

test('main script is valid JavaScript', () => {
  assert.doesNotThrow(() => new Function(js));
});

test('respects reduced motion and has light and dark themes', () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /:root\[data-theme="dark"\]/);
});

test('project data is consistent (licenses)', () => {
  const row = (name) =>
    html.match(new RegExp(`<div class="row"[^>]*data-l="([^"]+)"(?:(?!<div class="row")[\\s\\S])*?>${name}</a>`))?.[1];
  assert.equal(row('GoStrata'), 'MIT');
  assert.equal(row('Bonesmith'), 'MIT');
  assert.equal(row('Employee 360'), 'AGPL-3.0');
  assert.doesNotMatch(html, /See repo/);
});

test('page stays small', () => {
  assert.ok(Buffer.byteLength(html) < 100_000);
  assert.ok(Buffer.byteLength(css) < 100_000);
  assert.ok(Buffer.byteLength(js) < 100_000);
});

test('data/github.json is well formed and lists only public project data', async () => {
  const d = JSON.parse(readFileSync('data/github.json', 'utf8'));
  assert.ok(Number.isInteger(d.repoCount) && d.repoCount > 0);
  for (const p of ['gostrata', 'bonesmith', 'employee-360']) assert.ok(d.repos[p], `repo ${p}`);
  assert.equal(Object.keys(d.repos).length, d.repoCount);
  assert.ok(Array.isArray(d.contributors));
  for (const u of d.contributors) {
    assert.match(u.url, /^https:\/\/github\.com\//);
    assert.match(u.avatar, /^https:\/\/avatars\.githubusercontent\.com\//);
  }
});
