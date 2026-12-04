// Fetches public GitHub data for the site and writes data/github.json.
// Run in CI with GITHUB_TOKEN (higher rate limit). If anything fails, the existing file is kept.
import { mkdirSync, writeFileSync } from 'node:fs';

const ORG = 'skryfon-org';
const PROJECTS = ['gostrata', 'bonesmith', 'employee-360'];
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'skryfonlabs-build' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function gh(path, allow404 = false) {
  const r = await fetch(`https://api.github.com${path}`, { headers });
  if (allow404 && r.status === 404) return null;
  if (!r.ok) throw new Error(`${path} -> HTTP ${r.status}`);
  return r.json();
}

try {
  const repos = await gh(`/orgs/${ORG}/repos?type=public&per_page=100`);
  const out = {
    generated: new Date().toISOString(),
    repoCount: repos.length,
    repos: Object.fromEntries(repos.map((r) => [r.name, { stars: r.stargazers_count, pushed: r.pushed_at }])),
    releases: {},
    contributors: [],
  };

  const people = new Map();
  for (const name of PROJECTS) {
    const rel = await gh(`/repos/${ORG}/${name}/releases/latest`, true);
    out.releases[name] = rel && rel.tag_name ? { tag: rel.tag_name, url: rel.html_url } : null;
    const list = (await gh(`/repos/${ORG}/${name}/contributors?per_page=100`, true)) || [];
    for (const u of list) {
      if (u.type !== 'User') continue;
      const p = people.get(u.login) || { login: u.login, url: u.html_url, avatar: u.avatar_url, n: 0 };
      p.n += u.contributions;
      people.set(u.login, p);
    }
  }
  out.contributors = [...people.values()].sort((a, b) => b.n - a.n);

  mkdirSync('data', { recursive: true });
  writeFileSync('data/github.json', JSON.stringify(out, null, 2) + '\n');
  console.log(`Wrote data/github.json: ${out.repoCount} repos, ${out.contributors.length} contributors`);
} catch (e) {
  console.warn('GitHub data fetch failed, keeping existing data/github.json:', e.message);
}
