# ⚖️ Technical decisions

Claude made these decisions. The reasons are written down so that they can be questioned.

| Decision | The other way | Why | The price |
|---|---|---|---|
| **The server counts** | every page adds up the votes | a page that misses one message is wrong for good. [Measured: all 50 screens that lost their connection for a moment](EXPERIMENTS.md#who-should-count-the-votes) | every update carries all totals |
| **A vote is a row, not a +1** | a counter for each answer | a vote that arrives twice replaces itself, so repeating is safe | the server counts rows for every update |
| **The phone repeats until it hears "ok"** | send once and hope | a phone in a crowded room loses its connection | a vote can arrive late |
| **Updates in groups, 100 ms apart** | an update after every vote | [9,300 messages instead of 88,800](EXPERIMENTS.md#how-long-should-the-server-wait-between-two-updates) | a vote appears about 50 ms later |
| **SQLite inside Node.js** | PostgreSQL or Redis | nothing to install, one file to back up, votes survive a crash | one server process, and the module is still young |
| **Pages without a framework** | React or Vue | three small pages, no build step, every file can be read as it is | more code for drawing by hand |
| **A cookie, not a login** | accounts | nobody in a meeting wants to register | one vote for each browser, not for each person |
| **Results hidden until you vote** | show them to everybody | the crowd should not sway anybody | somebody can still look at the big screen |
| **Letters and colours together** | colours alone | not everybody can tell eight colours apart | a little more on the screen |

The rule for new decisions is in [CLAUDE.md](../CLAUDE.md): the simplest thing that solves the problem.
