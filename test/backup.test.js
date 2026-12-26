import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { backup } from '../src/backup.js';
import { openStore } from '../src/store.js';

test('a backup taken while the app runs can be opened and has every vote', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'live-poll-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const live = join(dir, 'polls.db');
  const copy = join(dir, 'backups', 'copy.db');

  const store = openStore(live);
  const { code, hostToken } = store.createPoll({ question: 'q', options: ['a', 'b'] });
  for (let i = 0; i < 100; i++) store.vote(code, `voter-${i}`, i % 2);
  assert.deepEqual(backup(live, copy), { polls: 1, votes: 100 });
  store.vote(code, 'too late for the copy', 0);
  store.close();

  const restored = openStore(copy);
  assert.deepEqual(restored.getState(code).counts, [50, 50]);
  assert.equal(restored.isHost(code, hostToken), true);
  restored.close();

  assert.throws(() => backup(live, copy), /already exists/);
  assert.throws(() => backup(join(dir, 'nothing.db'), join(dir, 'x.db')), /no database/);
});
