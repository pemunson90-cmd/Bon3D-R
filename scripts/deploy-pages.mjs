// Publishes the built game (dist/) to the gh-pages branch with an ordinary commit and push.
// No force-push: the branch keeps its history. Usage: npm run deploy
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sh = (cmd, cwd) => execSync(cmd, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
const root = process.cwd();
if (!existsSync(join(root, 'dist', 'index.html'))) throw new Error('dist/ is missing: run "npm run build" first');
const remote = sh('git remote get-url origin', root);
const sha = sh('git rev-parse --short HEAD', root);
const name = sh('git config user.name', root), email = sh('git config user.email', root);
const work = mkdtempSync(join(tmpdir(), 'bon3dr-pages-'));
let hasBranch = true;
try { sh(`git clone --quiet --depth 1 --branch gh-pages --single-branch "${remote}" "${work}"`, root); }
catch { hasBranch = false; sh(`git init --quiet "${work}"`, root); sh('git checkout --quiet --orphan gh-pages', work); sh(`git remote add origin "${remote}"`, work); }
for (const f of readdirSync(work)) if (f !== '.git') rmSync(join(work, f), { recursive: true, force: true });
cpSync(join(root, 'dist'), work, { recursive: true });
writeFileSync(join(work, '.nojekyll'), '');
sh(`git config user.name "${name}"`, work); sh(`git config user.email "${email}"`, work);
sh('git add -A', work);
const changed = sh('git status --porcelain', work);
if (!changed) { console.log('gh-pages already matches dist/; nothing to publish.'); }
else {
  sh(`git commit --quiet -m "Publish build from ${sha}"`, work);
  sh(`git push --quiet origin gh-pages`, work);
  console.log(`Published ${sha} to gh-pages (${hasBranch ? 'updated' : 'created'} branch).`);
}
rmSync(work, { recursive: true, force: true });
