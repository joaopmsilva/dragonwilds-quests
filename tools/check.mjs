// Has the wiki changed since the last build? One query for the latest revision of every
// page the site was built from (revisions.json, written by the build). Prints
// changed=true or changed=false, for GitHub Actions; what changed goes to stderr.
//
//   node tools/check.mjs
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const API = 'https://dragonwilds.runescape.wiki/api.php';
const UA = 'dragonwilds-quests-builder/1.0 (+https://github.com/joaopmsilva/dragonwilds-quests)';

const file = path.join(ROOT, 'revisions.json');
const built = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const titles = Object.keys(built);
let changed = titles.length === 0;
if (changed) console.error('No revisions.json yet');

for (let i = 0; i < titles.length; i += 50) {
  const batch = titles.slice(i, i + 50);
  const res = await fetch(`${API}?action=query&format=json&formatversion=2&prop=revisions&rvprop=ids&titles=${encodeURIComponent(batch.join('|'))}`, { headers: { 'user-agent': UA } });
  if (!res.ok) throw new Error(`The wiki answered ${res.status}`);
  const { query } = await res.json();
  const asked = new Map((query.normalized || []).map(n => [n.to, n.from]));
  for (const p of query.pages) {
    const title = asked.get(p.title) || p.title;
    const now = p.revisions?.[0]?.revid ?? null;
    if (now !== built[title]) { console.error(`${title}: revision ${built[title]} → ${now ?? 'gone'}`); changed = true; }
  }
}
console.log(`changed=${changed}`);
