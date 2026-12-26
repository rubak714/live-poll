// Saves a copy of the database while the poll keeps running.
// Usage: npm run backup -- [file]
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

/** Copies the database, checks the copy, and returns how much is in it. */
export function backup(from, to) {
  if (!existsSync(from)) throw new Error(`There is no database at ${from}`);
  if (existsSync(to)) throw new Error(`${to} already exists`);
  mkdirSync(dirname(to), { recursive: true });
  const db = new DatabaseSync(from);
  db.prepare('VACUUM INTO ?').run(to); // unlike a plain file copy, never catches a half-written vote
  db.close();

  const copy = new DatabaseSync(to, { readOnly: true });
  const { integrity_check: health } = copy.prepare('PRAGMA integrity_check').get();
  const counts = copy.prepare('SELECT (SELECT COUNT(*) FROM polls) AS polls, (SELECT COUNT(*) FROM votes) AS votes').get();
  copy.close();
  if (health !== 'ok') throw new Error(`The copy is damaged: ${health}`);
  return { ...counts };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const stamp = new Date().toISOString().slice(0, 19).replaceAll(':', '-');
  const to = process.argv[2] ?? `data/backups/polls-${stamp}.db`;
  try {
    const { polls, votes } = backup(process.env.DB_PATH ?? 'data/polls.db', to);
    console.log(`Saved ${polls} polls and ${votes} votes to ${to}`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
