# ✅ Test results

Run by Claude on 27 December 2026, version 1.2.0, on Linux in a cloud computer. GitHub repeats them on
every push to `main`.

| Level | What it checks | Result | Where |
|---|---|---|---|
| Server and rules | votes, late joiners, two tabs, 200 people at once, restart, host rights, bad input, links in the documents | 31 of 31 pass | Linux and Windows, Node.js 22 and 24 |
| Real browser | making a poll, voting, reloading, hidden code, host controls, accessibility | 7 of 7 pass in each | Chrome, Firefox and WebKit (the engine of Safari) on Linux |
| Drill | six kinds of trouble while 200 people vote | 6 of 6 pass | Linux |
| Load | 500, 1,000 and 2,000 votes at once | exact totals on every screen | Linux |
| Container | builds, does not run as root, keeps its polls after a restart | pass | GitHub only |
| Packages | known security problems (`npm audit`) | none on this date | GitHub |

## The drill in numbers

"Refused" is correct here: those votes came after the host had closed the poll, and the phones said so.

<!-- drill:start -->
| What happens | Votes confirmed | Votes counted | Refused | Screens that agree | Until all is calm |
| --- | --- | --- | --- | --- | --- |
| The server crashes while everyone is voting | 200 | **200** | 0 | 200 of 200 | 4.7 s |
| The server is restarted for an update | 200 | **200** | 0 | 200 of 200 | 1.8 s |
| Every phone loses its signal right after tapping | 200 | **200** | 0 | 200 of 200 | 1.5 s |
| The database is locked for one second | 200 | **200** | 0 | 200 of 200 | 4.0 s |
| Everyone changes their mind five times | 200 | **200** | 0 | 200 of 200 | 0.2 s |
| The host closes voting in the middle of the rush | 100 | **100** | 100 | 200 of 200 | 0.2 s |
<!-- drill:end -->

## The load test in numbers

One update after every vote would need far more messages. The last column compares both.

<!-- loadtest:start -->
| Voters at once | Vote confirmed (typical) | Slowest 5 % | All screens up to date | Screens with exact totals | Messages sent |
| --- | --- | --- | --- | --- | --- |
| 500 | 30 ms | over 46 ms | 109 ms | **500 of 500** | 1,000 instead of 250,000 |
| 1,000 | 31 ms | over 57 ms | 111 ms | **1,000 of 1,000** | 2,000 instead of 1,000,000 |
| 2,000 | 66 ms | over 114 ms | 141 ms | **2,000 of 2,000** | 4,000 instead of 4,000,000 |
<!-- loadtest:end -->

## Tests that failed first

These tests were written for a defect, and they failed until it was fixed:

| Test | Report |
|---|---|
| a locked database delays a vote but does not stop the server | [defect 1](defects/01-one-lock-stops-the-server.md) |
| works from a folder whose name starts with a dot | [defect 2](defects/02-the-folder-with-a-dot.md) |
| the host controls appear even when the share link fails to load | [defect 3](defects/03-the-missing-close-button.md) |
| the CSV file begins with the mark for UTF-8 | small one, no report |

## Not tested

- Real phones, real Wi-Fi, a real room full of people
- Safari itself on an iPhone. Only its engine was tested
- Several days without a restart
- The CSV file in Excel itself

More: [known limits](LIMITATIONS.md)
