# 🗳️ Live Poll

**Does every screen in the room show the same number?** Ask a question, put the QR code on the big screen,
and watch the chart move while people vote on their phones. Then crash the server and see what is lost.

[![CI](https://github.com/rubak714/live-poll/actions/workflows/ci.yml/badge.svg)](https://github.com/rubak714/live-poll/actions/workflows/ci.yml)
![Node.js 22 and 24](https://img.shields.io/badge/node.js-22%20%7C%2024-5FA04E?logo=nodedotjs&logoColor=white)
![Socket.IO](https://img.shields.io/badge/socket.io-4-010101?logo=socketdotio&logoColor=white)
![Express 5](https://img.shields.io/badge/express-5-6D28D9?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/sqlite-built%20in-0369A1?logo=sqlite&logoColor=white)
![Chart.js](https://img.shields.io/badge/chart.js-4-BE185D?logo=chartdotjs&logoColor=white)
![Docker](https://img.shields.io/badge/docker-ready-2496ED?logo=docker&logoColor=white)
![37 tests pass](https://img.shields.io/badge/tests-37%20passing-0aac23)
![Simulated voters](https://img.shields.io/badge/voters-simulated-D97706)
[![License: MIT](https://img.shields.io/badge/license-MIT-0F766E)](LICENSE)

![The big screen: a question, tiles with votes and screens, a coloured bar for each answer, and a QR code](docs/screenshots/big-screen.png)

> [!IMPORTANT]
> **All voters in the pictures and results are simulated.** An AI assistant wrote the code, and I say
> [exactly which parts are mine](docs/AI_ASSISTANCE.md).

⏱️ **In a hurry?** Look at the [drill](#-what-if-something-breaks), one
[defect report](docs/defects/01-one-lock-stops-the-server.md) and the [experiments](#-experiments).

| 🔎 Understand | 🛠️ Use | ✅ Check |
|---|---|---|
| [The problem](#-the-problem) | [Start it](#-start-it) | [What if something breaks](#-what-if-something-breaks) |
| [How it works](#-how-it-works) | [What you can do](#-what-you-can-do) | [Results](#-results) |
| [Decisions](#-decisions-and-their-price) | [Troubleshooting](docs/TROUBLESHOOTING.md) | [Tests](#-tests) |
| [Engineering Footprints](#-rubaiyas-engineering-footprints) | [Security](#-security) | [What went wrong](#-what-went-wrong-on-the-way) |
| [Who made this](#-who-made-this) | [Changelog](CHANGELOG.md) | [Limits](#-limits-and-next-steps) |

## 🧭 The problem

I picked this from a guide with weekend projects. The guide asks for one question with four buttons, and I
wanted a more advanced version. The chart is the easy part. The hard part is that a room full of phones is
a difficult place:

- A phone **loses its connection** exactly when somebody taps.
- The phone does not know whether the vote arrived, so it **sends it again**.
- Somebody **joins late** and needs all the numbers at once.
- A page that misses one message shows a **wrong number that looks right**.

**Goals:** every screen shows the same totals, no confirmed vote is lost, and no vote counts twice.

**Not a goal:** real elections. There is no login, so nobody can prove who voted.

## ✨ What you can do

| On the phone | On the big screen |
|---|---|
| <img src="docs/screenshots/phone-after.png" alt="A phone with four coloured answers, one chosen, and the results below" width="300"> | <img src="docs/screenshots/big-screen-dark.png" alt="The big screen in dark mode" width="520"><br><br><img src="docs/screenshots/home.png" alt="The start page with a form for a new poll" width="520"> |
| Tap to vote, tap again to change it | Anyone can make a poll with 2 to 8 answers |
| Results stay hidden until you vote, so the crowd does not sway you | Every poll has its own code and QR code |
| Colour **and** letter match the big screen | The host can close, reopen and clear the poll |
| Loses the signal? It catches up by itself | Results as a table or a CSV file, light or dark |

## 🧩 How it works

![Block diagram: phones and the big screen, the server with its three parts, SQLite, and the six steps of one vote](docs/diagrams/how-it-works.svg)

| Part | Job |
|---|---|
| Phones and big screen | draw the totals they get, and never count |
| Door | is the poll open, does the answer exist, is it not too fast? |
| One row per voter | a vote that arrives twice replaces itself |
| Announcer | sends **all** totals to every screen, at most ten times a second |
| SQLite | keeps polls and votes, also after a crash |

Messages, tables and the life of a poll: [architecture](docs/ARCHITECTURE.md)

## 🚀 Start it

You need [Node.js](https://nodejs.org) 22.13 or newer.

```bash
git clone https://github.com/rubak714/live-poll.git
cd live-poll
npm install
npm start
```

Open <http://localhost:3000>, make a poll, and scan the QR code with a phone in the same Wi-Fi.

| I want to | Command |
|---|---|
| see it without a room full of people | `npm run demo` (60 simulated voters) |
| use another port | `npm start -- 3001` |
| save the votes while it runs | `npm run backup` |
| run it in a container | `docker build -t live-poll .` and `docker run -p 3000:3000 -v polls:/data live-poll` |

The phone cannot open the page? [Troubleshooting tree](docs/TROUBLESHOOTING.md). In a container the app only
knows the network inside, so open it by the address of your computer, not by `localhost`.

<details>
<summary>⚙️ Settings and putting it online</summary>

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `3000` | port to listen on |
| `DB_PATH` | `data/polls.db` | where polls and votes are stored |
| `TRUST_PROXY` | `0` | number of proxies in front of the app. Most hosting services need `1`, so that the QR code shows the public address |

Online it needs a host that supports WebSockets and keeps files on disk. Polls are deleted after 30 days.

</details>

## 💥 What if something breaks

`npm run drill` causes trouble on purpose while 200 simulated people vote. Afterwards it compares every
confirmed vote with the totals on every screen.

<!-- drill:start -->
| What happens | Votes confirmed | Votes counted | Refused | Screens that agree | Until all is calm |
| --- | --- | --- | --- | --- | --- |
| The server crashes while everyone is voting | 200 | **200** | 0 | 200 of 200 | 4.7 s |
| The server is restarted for an update | 200 | **200** | 0 | 200 of 200 | 1.8 s |
| Every phone loses its signal right after tapping | 200 | **200** | 0 | 200 of 200 | 1.5 s |
| The database is locked for one second | 200 | **200** | 0 | 200 of 200 | 4.0 s |
| Everyone changes their mind five times | 200 | **200** | 0 | 200 of 200 | 0.2 s |
| The host closes voting in the middle of the rush | 109 | **109** | 91 | 200 of 200 | 0.2 s |
<!-- drill:end -->

"Refused" is correct here: those votes came after the host had closed the poll, and the phones said so.

## 📊 Results

`npm run loadtest` lets everybody vote at the same moment.

<!-- loadtest:start -->
| Voters at once | Vote confirmed (typical) | Slowest 5 % | All screens up to date | Screens with exact totals | Messages sent |
| --- | --- | --- | --- | --- | --- |
| 500 | 24 ms | over 34 ms | 110 ms | **500 of 500** | 1,000 instead of 250,000 |
| 1,000 | 33 ms | over 59 ms | 113 ms | **1,000 of 1,000** | 2,000 instead of 1,000,000 |
| 2,000 | 65 ms | over 117 ms | 148 ms | **2,000 of 2,000** | 4,000 instead of 4,000,000 |
<!-- loadtest:end -->

The scripts write both tables, nobody types them. **The small print:** Claude ran them, with the server and
all voters on one Linux computer with 4 cores. Real phones in real Wi-Fi will be slower. The exact totals are
the part that must not change.

## 🧪 Experiments

| Question | Answer |
|---|---|
| Can every page count the votes itself? | [No. Every screen that lost its connection for a moment stayed wrong, and none noticed](docs/EXPERIMENTS.md#who-should-count-the-votes) |
| How often should the server send new totals? | [Every 100 ms: 9,300 messages instead of 88,800, and a vote still appears after about 50 ms](docs/EXPERIMENTS.md#how-long-should-the-server-wait-between-two-updates) |

![Two bar charts: longer pauses need fewer messages, but a vote appears later](docs/diagrams/update-interval.svg)

## ✅ Tests

| Level | What it checks | Command |
|---|---|---|
| Server | votes, late joiners, two tabs, restart, host rights, bad input, links in the documents | `npm test` |
| Browser | the real pages in Chrome, hidden code, accessibility in light and dark | `npm run test:browser` |
| Whole system | six kinds of trouble, exact totals | `npm run drill` |
| Load | thousands of votes at once | `npm run loadtest` |

GitHub runs them on every push, the server tests also on Windows. What passed, and what nobody has tried yet:
[test results](docs/TEST_RESULTS.md)

## 👣 Rubaiya's Engineering Footprints

The way to this version, with its wrong turns. The [whole page](docs/FOOTPRINTS.md) takes three minutes.

| | |
|---|---|
| 🌱 **Curiosity before code** | Two questions that got an experiment instead of an opinion |
| 🏛️ **The failure museum** | Four real defects, all found while every test was green |
| 🌩️ **What if everything breaks?** | Why repeating a vote is safe |
| 💬 **My requests that changed the project** | From four buttons to a crash drill |

## 🐞 What went wrong on the way

These are real defects that were found and fixed in this project:

| Defect | How it was found | What changed |
|---|---|---|
| [One locked database stopped the server for everyone](docs/defects/01-one-lock-stops-the-server.md) | locking it on purpose | the vote waits, and the phone repeats it |
| [Every page was "not found" in a folder with a dot](docs/defects/02-the-folder-with-a-dot.md) | starting a copy in an odd place | only the project folder is checked |
| [The host could not close the poll](docs/defects/03-the-missing-close-button.md) | reading the code | the buttons no longer wait for the share link |
| [The chart added up to 101 %](docs/defects/04-one-hundred-and-one-percent.md) | adding up a screenshot | leftover points are shared out fairly |

## 🧠 Decisions and their price

| Decision | Why | The price |
|---|---|---|
| The server counts, the pages only draw | one missed message would leave a page wrong for good | every update carries all totals |
| A vote is a row, not a +1 | a repeated vote replaces itself | the rows are counted for every update |
| Updates in groups | far fewer messages | a vote appears about 50 ms later |
| A cookie instead of a login | nobody in a meeting wants to register | one vote for each browser, not for each person |

All nine, with the alternatives: [technical decisions](docs/TECHNICAL_DECISIONS.md)

## 🔒 Security

Text from a poll is never run as code, only the host can close or clear a poll, and there are limits for
floods of votes and polls. No passwords or keys are in the repository. What it does **not** protect against:
[security notes](SECURITY.md)

## 🚧 Limits and next steps

The most important limits: somebody who clears the cookies can vote again, everything runs in one server
process, and no real room has tried it yet. The [full list](docs/LIMITATIONS.md) also says what would help.

<details>
<summary>📁 Folders in this repository</summary>

```
src/            the server: votes, totals, share address, backup
public/         the three pages, without a framework
test/           tests for the server, the documents and the real pages
scripts/        load test, drill, demo, screenshots
experiments/    questions that were tested, with their results
docs/           architecture, decisions, defects, limits, pictures
```

</details>

<details>
<summary>📖 Sources</summary>

- [Socket.IO chat tutorial](https://socket.io/get-started/chat) and [delivery guarantees](https://socket.io/docs/v4/delivery-guarantees)
- [Chart.js](https://www.chartjs.org/docs/latest/) and [Express](https://expressjs.com/)
- [SQLite in Node.js](https://nodejs.org/api/sqlite.html) and [write-ahead logging](https://www.sqlite.org/wal.html)
- [axe-core](https://github.com/dequelabs/axe-core), the accessibility checker
- [andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills), the coding guidelines in [CLAUDE.md](CLAUDE.md)

</details>

[MIT License](LICENSE)

## 🙋 Who made this

I am Rubaiya, a Master's graduate in IT, based in Germany, and I like machine learning and IT
infrastructure. I chose the project and the coding guidelines, asked for more than the basic version, and
asked for this open record. **Claude, an AI assistant, designed and wrote the code, the tests and the first
version of the documents.** It also ran the tests and took the pictures.

What I have reviewed so far is in [AI assistance](docs/AI_ASSISTANCE.md). My own runs, with my own pictures,
belong in my [learning journal](docs/LEARNING_JOURNAL.md), and only I may fill it in.
