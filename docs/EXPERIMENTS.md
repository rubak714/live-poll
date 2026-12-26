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

A page that counts for itself never notices what it missed. It keeps showing a number that looks fine.
That is why the server counts here, and why every update carries all totals and not only the change.

Repeat it: `npm run experiment:counting`
