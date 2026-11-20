#!/usr/bin/env node
// Fails when a CI pipeline uses a Playwright image whose version differs from @playwright/test in package.json.
// Browsers in the image must match the runner, so an upgrade changes both in the same change (npm run check runs this).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const pinned = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).devDependencies?.['@playwright/test'];
const files = ['azure-pipelines.yml', ...(existsSync(join(root, '.github', 'workflows')) ? readdirSync(join(root, '.github', 'workflows')).filter((f) => /\.ya?ml$/.test(f)).map((f) => join('.github', 'workflows', f)) : [])].filter((f) => existsSync(join(root, f)));
let bad = 0;
for (const f of files) {
  for (const m of readFileSync(join(root, f), 'utf8').matchAll(/mcr\.microsoft\.com\/playwright:v([0-9][^\s"'-]*)/g)) {
    if (m[1] !== pinned) { bad++; console.log(`check-ci: ${f} uses the Playwright image v${m[1]}, but package.json pins @playwright/test ${pinned}: update both together`); }
  }
}
console.log(`check-ci: ${files.length} pipeline file(s), ${bad ? `${bad} mismatch(es)` : 'images match @playwright/test'}`);
process.exit(bad ? 1 : 0);
