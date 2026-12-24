const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const destination = path.join(root, 'dist');
fs.mkdirSync(destination, { recursive: true });
// Only the explicit public site directory is copied. Research and source records stay out.
fs.cpSync(path.join(root, 'site'), destination, { recursive: true });
let revision = process.env.VERCEL_GIT_COMMIT_SHA || 'local-preview';
if (revision === 'local-preview') {
  try { revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(); } catch {}
}
fs.writeFileSync(path.join(destination, 'build-meta.json'), JSON.stringify({ revision, kind: 'interactive-design-preview' }, null, 2));
console.log(`Public preview built: ${revision}`);
