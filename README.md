# 🗳️ Live Poll

**Live Poll lets a whole room vote by phone, and every screen shows the same result at the same moment.**

[![CI](https://github.com/rubak714/live-poll/actions/workflows/ci.yml/badge.svg)](https://github.com/rubak714/live-poll/actions/workflows/ci.yml)
![Node.js 22 and 24](docs/badges/node.svg)
![Live updates: Socket.IO](docs/badges/socketio.svg)
![Data: SQLite](docs/badges/sqlite.svg)
![Chart: Chart.js](docs/badges/chartjs.svg)
![Tested in Chrome, Firefox and WebKit](docs/badges/playwright.svg)
![Docker: ready](docs/badges/docker.svg)
![Voters: simulated](docs/badges/voters.svg)
[![License: MIT](docs/badges/license.svg)](LICENSE)

![The big screen: a question, tiles with votes and screens, a coloured bar for each answer, and a QR code](docs/screenshots/big-screen.png)

> [!IMPORTANT]
> **All voters in the pictures and results are simulated.** An AI assistant wrote the code, and I say
> [exactly which parts are mine](docs/AI_ASSISTANCE.md).

## 🌍 The real problem, and who it helps

You ask a group: "What do you think?" Three people answer, and the rest stay quiet. Raising hands does not help
much, because everybody looks at what the others do. And somebody has to count.

These people know the problem, and this is how the project could help them:

<table>
<tr><th width="280" align="left">Who</th><th width="560" align="left">What gets easier</th></tr>
<tr><td>Teachers and trainers</td><td>They see at once whether the whole class has understood, and not only the first row.</td></tr>
<tr><td>Team leads</td><td>Quiet people get the same vote as loud people. The result stays hidden on a phone until its owner has voted.</td></tr>
<tr><td>Event hosts</td><td>People scan a code and vote. There is no app to install and no account to create.</td></tr>
<tr><td>Companies that are careful with data</td><td>The votes stay in one file on their own computer. No names are stored.</td></tr>
</table>

**The business value:** a group decides faster, and everybody is heard. Known products such as Slido and Mentimeter
already do this well. My version is free, small, and runs on your own computer. I have not measured the value in a
real company. A fair first test is one team meeting: count how many people vote, and compare it with raised hands.

**It is not for elections.** There is no login, so a person with two browsers can vote twice.

## 🧒 How I would explain it to a 10-year-old

Your class wants to choose a game. The teacher asks: "Football or tag?" Everybody shouts. Nobody can count that.

So every child gets a card. You write your choice on it and put it in **one box**. The teacher opens the box, counts
the cards, and writes the number on the board. Everybody sees the same number.

My program is the box and the board. Your phone is the card.

**What if you change your mind?** You get your old card back and put in a new one. So you always have one card in the
box, never two.

**What if you are not sure that your card is in the box?** You just put it in again. The box throws away the old one.
So nothing is counted twice.

**Why does only the teacher count?** If every child counts alone, one child looks out of the window and misses a card.
Then that child has a wrong number and does not know it. When one person counts, everybody has the same number.

## 🎨 What it does

One person makes a poll. Everybody else scans the code and taps an answer:

<table>
<tr><th width="280" align="left">On the phone</th><th width="560" align="left">On the big screen</th></tr>
<tr><td><img src="docs/screenshots/phone-after.png" alt="A phone with four coloured answers, one chosen, and the results below" width="270"><br><b>Vote.</b> Tap an answer. Tap another one to change it.</td><td><img src="docs/screenshots/big-screen-dark.png" alt="The big screen in dark mode" width="550"><br><b>Watch.</b> The bars move while the votes come in.<br><br><img src="docs/screenshots/home.png" alt="The start page with a form for a new poll" width="550"><br><b>Ask.</b> Write a question and 2 to 8 answers.</td></tr>
</table>

The person who made the poll can also close it, open it again, clear the votes, and save the result as a file for
Excel. Every answer has a colour **and** a letter, for people who do not see colours well.

## 🧩 How it works

![Block diagram: phones and the big screen, the server with its three parts, SQLite, and the six steps of one vote](docs/diagrams/how-it-works.svg)

The same way in words, step by step:

<table>
<tr><th width="280" align="left">Step</th><th width="560" align="left">What happens</th></tr>
<tr><td>1. Tap</td><td>The phone sends the vote. It repeats it until the server says “got it”.</td></tr>
<tr><td>2. Check</td><td>Is the poll still open? Does this answer exist?</td></tr>
<tr><td>3. Save</td><td>Each voter has one line in the database. A new vote replaces the old one.</td></tr>
<tr><td>4. Count</td><td>The server counts the lines. The phones never count.</td></tr>
<tr><td>5. Tell everyone</td><td>All screens get all totals, at most ten times a second. If a phone misses one message, the next one repairs it.</td></tr>
</table>

More detail: [architecture](docs/ARCHITECTURE.md). Why it is built this way, and what each choice costs:
[decisions](docs/TECHNICAL_DECISIONS.md)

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
<table>
<tr><th width="400" align="left">What I break</th><th width="220" align="left">Votes counted</th><th width="220" align="left">All screens agree after</th></tr>
<tr><td>The server crashes while everyone is voting</td><td><b>200 of 200</b></td><td>4.7 s</td></tr>
<tr><td>The server is restarted for an update</td><td><b>200 of 200</b></td><td>1.8 s</td></tr>
<tr><td>Every phone loses its signal right after tapping</td><td><b>200 of 200</b></td><td>1.5 s</td></tr>
<tr><td>The database is locked for one second</td><td><b>200 of 200</b></td><td>4.0 s</td></tr>
<tr><td>Everyone changes their mind five times</td><td><b>200 of 200</b></td><td>0.2 s</td></tr>
<tr><td>The host closes voting in the middle of the rush</td><td><b>100 of 100</b></td><td>0.2 s</td></tr>
</table>
<!-- drill:end -->

"Refused" is correct here: those votes came after the host had closed the poll, and the phones said so.

## 📊 Results

`npm run loadtest` lets everybody vote at the same moment.

<!-- loadtest:start -->
<table>
<tr><th width="400" align="left">People who vote at the same moment</th><th width="220" align="left">Screens with the right total</th><th width="220" align="left">All screens ready after</th></tr>
<tr><td>500</td><td><b>500 of 500</b></td><td>109 ms</td></tr>
<tr><td>1,000</td><td><b>1,000 of 1,000</b></td><td>111 ms</td></tr>
<tr><td>2,000</td><td><b>2,000 of 2,000</b></td><td>141 ms</td></tr>
</table>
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
