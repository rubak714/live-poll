# 🧩 Architecture

![Block diagram: phones and the big screen, the server with its three parts, SQLite, and the six steps of one vote](diagrams/how-it-works.svg)

## The parts

| Part | Job | File |
|---|---|---|
| Pages | draw the totals they receive, send a vote until it is confirmed | [`public/js`](../public/js) |
| Server | checks votes, answers, sends totals to every screen of a poll | [`src/app.js`](../src/app.js) |
| Store | the only place where votes are saved and counted | [`src/store.js`](../src/store.js) |
| Announcer | groups many changes into one update | [`src/limits.js`](../src/limits.js) |
| Share address | finds an address that also works on a phone | [`src/network.js`](../src/network.js) |

## What the phone and the server say to each other

```mermaid
sequenceDiagram
    participant P as Phone
    participant S as Server
    participant D as SQLite
    participant E as Every screen
    P->>S: connect with the poll code
    S-->>P: welcome: all totals, and your own vote
    P->>S: vote 2
    S->>D: one row for this voter
    S-->>P: ok
    Note over P: only now the page says "Your vote is in"
    S->>D: count the rows
    S->>E: state: all totals
    rect rgb(254, 226, 226)
    Note over P,S: the connection breaks before "ok"
    P->>S: vote 2, again
    S->>D: replaces the same row
    S-->>P: ok
    end
```

| Message | From | Content |
|---|---|---|
| `welcome` | server, on every connect | all totals, and the vote of this browser |
| `state` | server, to every screen of the poll | question, answers, totals, open or closed, number of screens |
| `vote` | phone | the number of the answer. The server replies `ok`, or a reason to show |
| `mine` | server, to the other tabs of the same browser | the new choice, or nothing after the votes were cleared |

## The life of a poll

```mermaid
stateDiagram-v2
    [*] --> Open: somebody makes a poll
    Open --> Open: votes and changed votes
    Open --> Closed: the host closes voting
    Closed --> Open: the host reopens it
    Open --> Empty: the host clears all votes
    Empty --> Open: the next vote
    Open --> [*]: deleted after 30 days
    Closed --> [*]: deleted after 30 days
```

## What is stored

| Table | One row for | Columns |
|---|---|---|
| `polls` | every poll | code, question, answers, a hash of the host key, open or closed, date |
| `votes` | every voter in a poll | poll code, random voter number, answer |

There are no names, no addresses and no times of single votes.
