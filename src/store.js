import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

// No vowels (so codes never spell words) and no characters that look alike.
const CODE_ALPHABET = 'BCDFGHJKMNPQRSTVWXZ23456789';
const CODE_LENGTH = 5;

const hash = (token) => createHash('sha256').update(token).digest();

function newCode() {
  return Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
}

/**
 * The only place votes are counted. Totals are always derived from the votes
 * table, so they cannot drift from what people actually chose.
 */
export function openStore(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 500;
    CREATE TABLE IF NOT EXISTS polls (
      code       TEXT PRIMARY KEY,
      question   TEXT NOT NULL,
      options    TEXT NOT NULL,
      host_hash  BLOB NOT NULL,
      is_open    INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS votes (
      poll_code TEXT NOT NULL REFERENCES polls(code) ON DELETE CASCADE,
      voter_id  TEXT NOT NULL,
      choice    INTEGER NOT NULL,
      PRIMARY KEY (poll_code, voter_id)
    ) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS votes_by_choice ON votes (poll_code, choice);
  `);

  const sql = {
    insertPoll: db.prepare('INSERT OR IGNORE INTO polls (code, question, options, host_hash, created_at) VALUES (?, ?, ?, ?, ?)'),
    poll: db.prepare('SELECT * FROM polls WHERE code = ?'),
    setOpen: db.prepare('UPDATE polls SET is_open = ? WHERE code = ?'),
    upsertVote: db.prepare(`
      INSERT INTO votes (poll_code, voter_id, choice) VALUES (?, ?, ?)
      ON CONFLICT (poll_code, voter_id) DO UPDATE SET choice = excluded.choice`),
    choice: db.prepare('SELECT choice FROM votes WHERE poll_code = ? AND voter_id = ?'),
    counts: db.prepare('SELECT choice, COUNT(*) AS n FROM votes WHERE poll_code = ? GROUP BY choice'),
    clearVotes: db.prepare('DELETE FROM votes WHERE poll_code = ?'),
    purge: db.prepare('DELETE FROM polls WHERE created_at < ?'),
  };

  return {
    createPoll({ question, options }) {
      const hostToken = randomBytes(24).toString('base64url');
      for (;;) {
        const code = newCode();
        const { changes } = sql.insertPoll.run(code, question, JSON.stringify(options), hash(hostToken), Date.now());
        if (changes) return { code, hostToken };
      }
    },

    ping: () => void sql.poll.get(''),

    hasPoll: (code) => Boolean(sql.poll.get(code)),

    /** Everything a screen needs to draw the poll. */
    getState(code) {
      const poll = sql.poll.get(code);
      if (!poll) return null;
      const options = JSON.parse(poll.options);
      const counts = options.map(() => 0);
      for (const { choice, n } of sql.counts.all(code)) counts[choice] = n;
      return {
        code,
        question: poll.question,
        options,
        counts,
        total: counts.reduce((a, b) => a + b, 0),
        open: poll.is_open === 1,
      };
    },

    isHost(code, token) {
      const poll = sql.poll.get(code);
      return Boolean(poll && token) && timingSafeEqual(hash(token), Buffer.from(poll.host_hash));
    },

    getChoice: (code, voterId) => sql.choice.get(code, voterId)?.choice ?? null,

    /**
     * Records or changes a vote. One row per voter, so sending the same vote
     * twice (a retry after a dropped connection) never counts twice.
     * Returns null on success, or the reason it was refused.
     */
    vote(code, voterId, choice) {
      const poll = sql.poll.get(code);
      if (!poll) return 'not_found';
      if (!poll.is_open) return 'closed';
      if (!Number.isInteger(choice) || choice < 0 || choice >= JSON.parse(poll.options).length) return 'bad_choice';
      sql.upsertVote.run(code, voterId, choice);
      return null;
    },

    setOpen: (code, open) => void sql.setOpen.run(open ? 1 : 0, code),
    reset: (code) => void sql.clearVotes.run(code),
    purgeOlderThan: (days) => Number(sql.purge.run(Date.now() - days * 86_400_000).changes),
    close: () => db.close(),
  };
}
