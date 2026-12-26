import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { createServer } from 'node:net';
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

test('a busy port gives advice instead of a stack trace', async () => {
  const other = createServer().listen(0);
  await once(other, 'listening');
  const { port } = other.address();
  const app = spawn(process.execPath, [join(project, 'src/index.js'), String(port)], { env: { ...process.env, DB_PATH: ':memory:' } });
  let output = '';
  app.stderr.on('data', (text) => (output += text));
  const [exitCode] = await once(app, 'close');
  other.close();
  assert.equal(exitCode, 1);
  assert.match(output, /in use\. Try: npm start -- 3001/);
  assert.doesNotMatch(output, /at .*index\.js/);
});
