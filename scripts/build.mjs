// Stages the static site into _site/ for GitHub Pages.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';

const out = '_site';
rmSync(out, { recursive: true, force: true });
mkdirSync(out);

cpSync('index.html', `${out}/index.html`);
for (const f of ['CNAME', 'favicon.ico', 'favicon.svg', 'robots.txt']) {
  if (existsSync(f)) cpSync(f, `${out}/${f}`);
}
for (const d of ['assets', 'images']) {
  if (existsSync(d)) cpSync(d, `${out}/${d}`, { recursive: true });
}
writeFileSync(`${out}/.nojekyll`, '');
console.log('Built site into', out);
