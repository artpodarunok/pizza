import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'dist');
const roots = ['index.html', 'styles.css', 'js', 'assets', 'fonts'];

for (const name of [...roots, 'js/app.js']) {
  if (!existsSync(join(root, name))) throw new Error(`Missing required file: ${name}`);
}

const refs = new Set();
for (const name of ['index.html', 'styles.css', 'js/app.js']) {
  const content = readFileSync(join(root, name), 'utf8');
  for (const ref of content.matchAll(/(?:assets|fonts|js)\/[A-Za-z0-9._-]+\.(?:png|jpg|jpeg|webp|svg|json|ttf|woff2?|js)\b/g)) {
    refs.add(ref[0]);
  }
}
for (const ref of refs) {
  if (!existsSync(join(root, ref))) throw new Error(`Missing referenced asset: ${ref}`);
}
execFileSync(process.execPath, ['--check', join(root, 'js/app.js')], { stdio: 'inherit' });

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const name of roots) cpSync(join(root, name), join(output, name), { recursive: true });

function filesIn(path) {
  return readdirSync(path).reduce((count, name) => {
    const file = join(path, name);
    return count + (statSync(file).isDirectory() ? filesIn(file) : 1);
  }, 0);
}
console.log(`Donmigos Pizza static build ok: ${filesIn(output)} files in dist/; ${refs.size} referenced paths checked.`);
