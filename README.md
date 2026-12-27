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

**The business value:** a group could decide faster, and quiet people are heard too. Known products such as Slido and Mentimeter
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

## 📊 Results

**Does it lose votes when something breaks?** I wanted proof and not a promise. So a program breaks the poll on
purpose while 200 simulated people vote:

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

No confirmed vote was lost, and none was counted twice. In the last row, the other votes came too late, and those
phones were told so.

**Can it handle a full hall?** Here everybody votes at the same moment:

<!-- loadtest:start -->
<table>
<tr><th width="400" align="left">People who vote at the same moment</th><th width="220" align="left">Screens with the right total</th><th width="220" align="left">All screens ready after</th></tr>
<tr><td>500</td><td><b>500 of 500</b></td><td>109 ms</td></tr>
<tr><td>1,000</td><td><b>1,000 of 1,000</b></td><td>111 ms</td></tr>
<tr><td>2,000</td><td><b>2,000 of 2,000</b></td><td>141 ms</td></tr>
</table>
<!-- loadtest:end -->

One second is 1,000 ms, so even 2,000 people see the result in much less than a second.

**How often should the server send news?** Very often is fast, but it means a lot of messages. I chose the bold line:

![Two bar charts: longer pauses need fewer messages, but a vote appears later](docs/diagrams/update-interval.svg)

**Be careful with these numbers.** The server and all voters were on one computer. Real phones in real Wi-Fi are
slower. All tables: [test results](docs/TEST_RESULTS.md) and [experiments](docs/EXPERIMENTS.md)

### 🐞 What went wrong on the way

Four real mistakes were in the code while every test was green. Each has a short report:

<table>
<tr><th width="280" align="left">Mistake</th><th width="560" align="left">What changed</th></tr>
<tr><td><a href="docs/defects/01-one-lock-stops-the-server.md">One locked file stopped the poll for everyone</a></td><td>The vote waits, and the phone sends it again.</td></tr>
<tr><td><a href="docs/defects/02-the-folder-with-a-dot.md">Every page was “not found” in some folders</a></td><td>The program now looks only at its own folder.</td></tr>
<tr><td><a href="docs/defects/03-the-missing-close-button.md">The host could not close the poll</a></td><td>The buttons no longer wait for the share link.</td></tr>
<tr><td><a href="docs/defects/04-one-hundred-and-one-percent.md">The chart added up to 101 %</a></td><td>The numbers are now rounded together, so they always make 100.</td></tr>
</table>

The whole story: [Rubaiya's Engineering Footprints](docs/FOOTPRINTS.md)

## 🛠️ Tools I used, and why

Each tool has one clear job:

<table>
<tr><th width="280" align="left">Tool</th><th width="560" align="left">Why this one</th></tr>
<tr><td>Node.js and Express</td><td>They run the server and send the pages to the phones.</td></tr>
<tr><td>Socket.IO</td><td>It keeps a line open between server and phone, so news arrives without reloading. It also reconnects by itself.</td></tr>
<tr><td>SQLite</td><td>All votes are in one file. Nothing extra to install, and the votes are still there after a crash.</td></tr>
<tr><td>Chart.js</td><td>It draws the bars and moves them smoothly.</td></tr>
<tr><td>Playwright and axe</td><td>They open the real pages in Chrome, Firefox and Safari's engine, and check that people with weak eyes can read them.</td></tr>
<tr><td>Docker</td><td>It packs everything into one box that runs the same on every computer.</td></tr>
<tr><td>GitHub Actions</td><td>Every change is tested before anybody trusts it, on Linux and on Windows.</td></tr>
</table>

## 🚀 Try it yourself

You need [Node.js](https://nodejs.org) 22.13 or newer.

```bash
git clone https://github.com/rubak714/live-poll.git
cd live-poll
npm install
npm start
```

Open <http://localhost:3000>, make a poll, and scan the QR code with a phone in the same Wi-Fi. No people around?
`npm run demo` brings 60 simulated voters.

The phone cannot open the page? Follow the [troubleshooting tree](docs/TROUBLESHOOTING.md).

<details>
<summary>⚙️ More commands, Docker and putting it online</summary>

```bash
npm start -- 3001        # use another port
npm run backup           # save all votes while the poll runs
npm test                 # test the server
npm run test:browser     # test the pages in Chrome
npm run drill            # break it on purpose
npm run loadtest         # 500, 1,000 and 2,000 voters at once
```

With Docker. Open it by the address of your computer, not by `localhost`, so that the QR code works:

```bash
docker build -t live-poll .
docker run -p 3000:3000 -v polls:/data live-poll
```

Online it needs a host that supports WebSockets and keeps files on disk. Behind one proxy, as on most hosting
services, set `TRUST_PROXY=1`, so that the QR code shows the public address. `DB_PATH` changes where the votes are
saved. Read the [security notes](SECURITY.md) first.

</details>

## 🌱 What I learned, and my proof

This part has to come from me. It stays open until I have really done it:

<table>
<tr><th width="280" align="left">My part</th><th width="560" align="left">Status</th></tr>
<tr><td>Start it and vote with my own phone</td><td>open</td></tr>
<tr><td>Break it and load it on my own computer</td><td>open</td></tr>
<tr><td>Use it with real people</td><td>open</td></tr>
<tr><td>Change something in the code myself</td><td>open</td></tr>
<tr><td>Explain in my own words what I learned</td><td>open</td></tr>
</table>

The steps are ready in my [learning journal](docs/LEARNING_JOURNAL.md). Only I may fill it in.

## 🚧 What is left

- **My parts** in the table above. They come first.
- **A real room:** no real group has used it yet, only simulated voters.
- **One vote for each person:** today it is one vote for each browser.
- **The host's browser:** only the browser that made the poll can close it.
- **Very large events:** everything runs in one server program. More than 2,000 people were not tested.

What would help with each one: [known limits](docs/LIMITATIONS.md). What is new: [changelog](CHANGELOG.md)

<details>
<summary>📖 Sources</summary>

- [Socket.IO chat tutorial](https://socket.io/get-started/chat) and [delivery guarantees](https://socket.io/docs/v4/delivery-guarantees)
- [Chart.js](https://www.chartjs.org/docs/latest/) and [Express](https://expressjs.com/)
- [SQLite in Node.js](https://nodejs.org/api/sqlite.html) and [write-ahead logging](https://www.sqlite.org/wal.html)
- [axe-core](https://github.com/dequelabs/axe-core), the accessibility checker
- [andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills), the coding rules in [CLAUDE.md](CLAUDE.md), MIT licensed

</details>

## 🙋 Who did what

I am Rubaiya, a Master's graduate in IT, based in Germany, with a passion for machine learning. I own this repository.

<table>
<tr><th width="280" align="left">Who</th><th width="560" align="left">What</th></tr>
<tr><td>Rubaiya</td><td>Chose the project and the coding rules. Asked for more than the basic version, for proof, and for this open record. Does the open parts above.</td></tr>
<tr><td>Claude, an AI assistant</td><td>Designed and wrote the code, the tests and the first version of the documents. Ran the tests and took the pictures.</td></tr>
</table>

Thank you, Claude. The full list, with what I have reviewed so far: [AI assistance](docs/AI_ASSISTANCE.md)
