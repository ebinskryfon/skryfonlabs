// Stages the static site into _site/ for GitHub Pages.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';

const out = '_site';
rmSync(out, { recursive: true, force: true });
mkdirSync(out);

for (const f of ['index.html', 'favicon.svg', 'og.png', 'robots.txt', 'CNAME', 'favicon.ico']) {
  if (existsSync(f)) cpSync(f, `${out}/${f}`);
}
for (const d of ['css', 'js', 'data', 'assets', 'images']) {
  if (existsSync(d)) cpSync(d, `${out}/${d}`, { recursive: true });
}
writeFileSync(`${out}/.nojekyll`, '');
console.log('Built site into', out);
