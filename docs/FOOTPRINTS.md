# 👣 Rubaiya's Engineering Footprints

A finished project shows the answer. This page shows the way there: the questions, the wrong turns and the
defects. Every claim links to a test, a report or an experiment.

> [!NOTE]
> Where it says "I", it was my decision or my request. Claude, an AI assistant, ran the experiments and
> wrote this page from the records of the project. My own runs belong in the
> [learning journal](LEARNING_JOURNAL.md).

## 🌱 Curiosity before code

| Question | Tempting answer | What the experiment said |
|---|---|---|
| Can every page count the votes itself? | yes, adding one is easy | [every screen that lost its connection for a moment stayed wrong, and none noticed](EXPERIMENTS.md#who-should-count-the-votes) |
| Should the server send every vote at once? | faster is always better | [88,800 messages for 300 votes. A pause of 100 ms needs 9,300](EXPERIMENTS.md#how-long-should-the-server-wait-between-two-updates) |

## 🏛️ The failure museum

| Exhibit | What it looked like | What it really was |
|---|---|---|
| 🔐 [**The locked drawer**](defects/01-one-lock-stops-the-server.md) | a poll that worked perfectly | one locked file could stop the server for everyone |
| 📁 [**The invisible folder**](defects/02-the-folder-with-a-dot.md) | a wrong address | a dot in the name of a folder |
| 🔘 [**The missing button**](defects/03-the-missing-close-button.md) | a complete page | a script that had stopped halfway |
| ➗ [**The generous chart**](defects/04-one-hundred-and-one-percent.md) | 40 votes, four bars | 101 percent |

They have one thing in common: before each discovery, **all tests were green**.

## 🌩️ What if everything breaks?

The [drill](../README.md#-what-if-something-breaks) crashes the server, cuts every connection and locks the
database while 200 people vote. This is why no vote is lost:

```mermaid
flowchart LR
  A[Phone sends the vote] --> B{Did it hear ok?}
  B -- no --> A
  B -- yes --> C[Your vote is in]
  A --> D[(One row per voter)]
  D --> E[Count the rows]
  E --> F[All totals to everyone]
  classDef phone fill:#DBEAFE,stroke:#1D4ED8,color:#111827
  classDef server fill:#EDE9FE,stroke:#6D28D9,color:#111827
  classDef good fill:#DCFCE7,stroke:#15803D,color:#111827
  class A,B phone
  class D,E server
  class C,F good
```

Repeating is only safe because of the row. With a counter, every repeated vote would count twice.

## 💬 My requests that changed the project

| What was there | What I asked for | What changed |
|---|---|---|
| an idea from a guide: one question, four buttons | a more advanced version | own polls, QR codes, votes that survive a restart |
| code that worked | apply strict [coding guidelines](../CLAUDE.md) | two settings and one option that nobody needed were removed |
| a README about the software | an honest page about who did what | [AI assistance](AI_ASSISTANCE.md) |
| a finished first version | screenshots, diagrams, proof, and small improvements one by one | colours and letters, the drill, two experiments, and the four defects above |

## 🎒 What this project had to find out the hard way

1. **Green tests are not the end.** Four defects were waiting behind them.
2. **"Sent" is not "saved".** Wait for the answer.
3. **Send the whole truth, not the change.** Then a missed message repairs itself.
4. **Look at the picture.** No test had added up the percentages.
5. **Break it on purpose.** The server could not survive a locked file until somebody locked one.
