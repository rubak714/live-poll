import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const project = fileURLToPath(new URL('..', import.meta.url));

test('works from a folder whose name starts with a dot', async () => {
  const dir = mkdtempSync(join(tmpdir(), '.live-poll-'));
  for (const part of ['src', 'public', 'package.json']) cpSync(join(project, part), join(dir, part), { recursive: true });
  symlinkSync(join(project, 'node_modules'), join(dir, 'node_modules'), 'junction');

  const { createApp } = await import(pathToFileURL(join(dir, 'src/app.js')));
  const { openStore } = await import(pathToFileURL(join(dir, 'src/store.js')));
  const store = openStore(':memory:');
  const app = createApp({ store });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  try {
    const url = `http://127.0.0.1:${app.server.address().port}`;
    for (const path of ['/', '/assets/css/style.css', '/vendor/chart.js/chart.umd.min.js']) {
      assert.equal((await fetch(url + path)).status, 200, path);
    }
  } finally {
    await app.stop();
    store.close();
    rmSync(dir, { recursive: true });
  }
});
