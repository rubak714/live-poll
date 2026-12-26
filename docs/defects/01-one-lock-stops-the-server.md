# 🔐 Defect 1: one locked database stops the poll for everyone

| | |
|---|---|
| Found | 26 December 2026, by testing a suspicion from a code review |
| Handled by | Claude |
| Affected | every open screen of every poll |

## Expected and observed

Expected: when another program holds the database for a moment, one vote is late.

Observed: a second program locked the database for 1.5 seconds, and one phone voted. The whole server
stopped. The phone had no answer after 12 seconds, and the start page did not open any more.

```
  code: 'ERR_SQLITE_ERROR',
  errcode: 5,
  errstr: 'database is locked'
```

## Root cause

Nothing caught the error of a failed save. In Node.js, an error that nobody catches ends the program. A
backup tool or a database viewer would have been enough.

## Action

- A vote that cannot be saved gets no answer, on purpose. The phone then repeats it by itself after a few
  seconds.
- A vote now waits up to half a second for the lock, so short locks are not even noticed.

**Also considered:** telling the phone "failed". Then a person would have to tap again, although the page
can do it alone.

## How do I know that it is fixed?

A test locks the database and votes. It failed before the fix. The drill does the same with 200 voters, and
all 200 votes are counted.

## Lesson

A small file database has no server that could crash, so it is easy to forget that it can still say no.
