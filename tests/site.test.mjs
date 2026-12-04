import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');

test('has doctype, lang, title and mobile viewport', () => {
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<html[^>]*lang="en"/);
  assert.match(html, /<title>[^<]+<\/title>/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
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
  for (const a of blank) assert.match(a, /rel="noopener/, `missing rel in ${a.slice(0, 80)}`);
});

test('images have alt text and buttons have a label', () => {
  for (const m of html.matchAll(/<img\b[^>]*>/g)) assert.match(m[0], /\balt=/);
  for (const m of html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)) {
    const has = /aria-label=/.test(m[0]) || m[1].replace(/<[^>]+>/g, '').trim().length > 0;
    assert.ok(has, 'button without accessible name');
  }
});

test('inline script is valid JavaScript', () => {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.ok(scripts.length > 0);
  for (const code of scripts) assert.doesNotThrow(() => new Function(code));
});

test('respects reduced motion and has light and dark themes', () => {
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /:root\[data-theme="dark"\]/);
});

test('page stays under 1MB', () => {
  assert.ok(Buffer.byteLength(html) < 1_000_000);
});
