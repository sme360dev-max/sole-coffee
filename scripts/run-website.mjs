import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const website = path.join(root, 'website');
// npm run dev reads website/.env.development (the local API at http://127.0.0.1:8000).

const run = (args) => {
  const result = spawnSync('npm', args, {
    cwd: website,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
};

if (!existsSync(path.join(website, 'node_modules'))) {
  run(['ci']);
}
run(['run', 'dev']);
