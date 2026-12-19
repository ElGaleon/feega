import { execFile } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ViewKind, type ViewResult, type ViewRow } from '../views-model';

const VIEWS_DIR = '.feega/views';
const RUN_TIMEOUT_MS = 15_000;
const OUTPUT_CAP_BYTES = 5 * 1024 * 1024;
const ROW_CAP = 500;
const RUNNER = fileURLToPath(new URL('./view-runner.mjs', import.meta.url));

export async function viewIds(root: string): Promise<string[]> {
  const files = await readdir(join(root, VIEWS_DIR)).catch(() => []);
  return files.filter((f) => f.endsWith('.ts')).map((f) => basename(f, '.ts')).sort();
}

export function runView(root: string, id: string): Promise<ViewResult> {
  const file = join(root, VIEWS_DIR, `${id}.ts`);
  const failed = (error: string): ViewResult => ({ id, title: id, kind: ViewKind.Table, rows: [], at: Date.now(), error });

  return new Promise((resolve) => {
    execFile(process.execPath, [RUNNER, root, file], { cwd: root, timeout: RUN_TIMEOUT_MS, maxBuffer: OUTPUT_CAP_BYTES, env: { ...process.env, FEEGA_VIEW: '1' } }, (error, stdout, stderr) => {
      if (error) {
        resolve(failed((stderr.trim().split('\n').find((l) => /Error/.test(l)) ?? error.message).slice(0, 300)));
        return;
      }
      const out = JSON.parse(stdout) as { title: string; kind: ViewKind; rows: ViewRow[] | number };
      const rows = typeof out.rows === 'number' ? [{ value: out.rows }] : out.rows.slice(0, ROW_CAP);
      resolve({ id, title: out.title, kind: out.kind, rows, at: Date.now() });
    });
  });
}
