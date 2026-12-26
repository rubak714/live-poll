# ✅ Test results

Run by Claude on 26 December 2026, version 1.1.0, on Linux in a cloud computer. GitHub repeats them on
every push to `main`.

| Level | What it checks | Result | Where |
|---|---|---|---|
| Server and rules | votes, late joiners, two tabs, 200 people at once, restart, host rights, bad input, links in the documents | 30 of 30 pass | Linux and Windows, Node.js 22 and 24 |
| Real browser | making a poll, voting, reloading, hidden code, host controls, accessibility | 7 of 7 pass | Chrome on Linux |
| Drill | six kinds of trouble while 200 people vote | 6 of 6 pass | Linux |
| Load | 500, 1,000 and 2,000 votes at once | exact totals on every screen | Linux |
| Container | builds, does not run as root, keeps its polls after a restart | pass | GitHub only |
| Packages | known security problems (`npm audit`) | none on this date | GitHub |

The numbers of the drill and the load test are in the [README](../README.md#-results).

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
- Safari and Firefox
- Several days without a restart
- The CSV file in Excel itself

More: [known limits](LIMITATIONS.md)
