# 🧪 Experiments

Two questions that sound like a matter of opinion. The scripts measure them and write the tables here, so
nobody types a result by hand.

## Who should count the votes?

The easy way is to tell every page "+1" and let it add up the votes. It works perfectly on one computer.
So this experiment does what phones do: half of the 100 screens lose their connection for a moment while
500 votes come in.

<!-- counting:start -->
|  | Every page counts for itself | The server counts |
| --- | --- | --- |
| Screens with a wrong total | **50 of 100** | **0 of 100** |
| Votes missing on the worst screen | 141 | 0 |
| Does it repair itself? | no, not before a reload | yes, with the next update |
<!-- counting:end -->

All 50 screens that lost their connection stayed wrong. A page that counts for itself never notices what it missed. It keeps showing a number that looks fine.
That is why the server counts here, and why every update carries all totals and not only the change.

Repeat it: `npm run experiment:counting`

## How long should the server wait between two updates?

Every update goes to every phone. Sending one after each vote is fast, but 300 votes on 300 phones are
90,000 messages. Waiting saves messages, and makes the chart feel slow.

![Two bar charts: longer pauses need fewer messages, but a vote appears later](diagrams/update-interval.svg)

<!-- interval:start -->
| Pause between updates | A vote appears after (typical) | Slowest | Messages for 300 votes |
| --- | --- | --- | --- |
| no pause | 2 ms | 5 ms | 88,800 |
| 20 ms | 12 ms | 21 ms | 42,000 |
| 50 ms | 26 ms | 50 ms | 18,300 |
| **100 ms** | **51 ms** | **101 ms** | **9,300** |
| 250 ms | 134 ms | 251 ms | 3,900 |
| 1000 ms | 550 ms | 995 ms | 1,200 |
<!-- interval:end -->

100 ms is a compromise: nobody in a room notices a tenth of a second, and the number of messages no longer
grows with every single vote. The first vote after a quiet moment is sent at once.

Repeat it: `npm run experiment:interval`
