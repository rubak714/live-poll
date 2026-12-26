# 🔧 Troubleshooting

## The phone cannot open the page

```mermaid
flowchart TD
  A[The phone shows an error] --> B{Does localhost:3000 open on the computer?}
  B -- no --> B1[The server is not running: npm start]
  B -- yes --> C{Does the address under the QR code open on the computer?}
  C -- no --> C1[Wrong network card, for example a VPN. Switch it off and start again]
  C -- yes --> D{Same Wi-Fi on the phone?}
  D -- no --> D1[Mobile data cannot reach your computer. Join the Wi-Fi]
  D -- yes --> E{Firewall allows Node.js?}
  E -- no --> E1[Allow it for private networks]
  E -- yes --> F[Guest Wi-Fi often keeps devices apart. Use a hotspot]
  classDef ask fill:#DBEAFE,stroke:#1D4ED8,color:#111827
  classDef fix fill:#DCFCE7,stroke:#15803D,color:#111827
  class A,B,C,D,E ask
  class B1,C1,D1,E1,F fix
```

## Other messages

| What you see | What it means | What to do |
|---|---|---|
| `Port 3000 is in use` | another program, or an older Live Poll, is running | `npm start -- 3001` |
| `Unsupported engine` during `npm install` | Node.js is older than 22.13 | install the current version from [nodejs.org](https://nodejs.org) |
| "Reconnecting…" on every screen | the server has stopped | start it again. The votes are still there |
| "Allow cookies for this site to vote" | the browser blocks cookies | allow them, or leave the private window |
| "Too many changes" | more than 15 taps in 10 seconds | wait a few seconds |
| No "Close voting" button | this is not the browser that made the poll | use the browser that made it |
| `A vote could not be saved: database is locked` | another program is writing to the database | close it. The phones repeat their votes |
| The browser tests do not find Chrome | it is not in the usual folder | set `CHROME_PATH` |

## Is the server healthy?

`http://localhost:3000/healthz` answers `{"ok":true}` when the server can read its database.

## Save and restore the votes

```bash
npm run backup -- my-copy.db        # works while the poll is running
```

To restore, stop the server, delete `data/polls.db`, `data/polls.db-wal` and `data/polls.db-shm`, copy the
saved file to `data/polls.db`, and start again.
