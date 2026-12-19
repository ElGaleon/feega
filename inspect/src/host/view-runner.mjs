import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createJiti } from 'jiti';

const [root, file] = process.argv.slice(2);

const envFile = join(root, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const [key, ...rest] = line.split('=');
    if (key && !key.startsWith('#') && !(key.trim() in process.env)) {
      process.env[key.trim()] = rest.join('=').trim();
    }
  }
}

process.chdir(root);
const view = (await createJiti(import.meta.url).import(file)).default;
const rows = await view.query({ root, env: process.env });
process.stdout.write(JSON.stringify({ title: view.title, kind: view.kind, rows }));
