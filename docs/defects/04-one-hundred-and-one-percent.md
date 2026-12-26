# ➗ Defect 4: the chart adds up to 101 %

| | |
|---|---|
| Found | 26 December 2026, by adding up the numbers on a screenshot |
| Handled by | Claude |
| Affected | everybody who can add |

## Expected and observed

Expected: 40 votes are 100 %.

Observed: 30 % + 20 % + 43 % + 8 % = 101 %.

## Root cause

Every number was rounded alone. 42.5 became 43, and 7.5 became 8.

## Action

All numbers are rounded down first. The points that are missing until 100 go to the answers that lost the
most by rounding. If two lost the same, the first one gets it: 30 + 20 + 43 + 7.

**The price:** two answers with the same number of votes can differ by one point, for example 34, 33 and 33.
That is why the number of votes always stands beside the percentage.

## How do I know that it is fixed?

A test calculates 500 random polls, and every one adds up to 100.

## Lesson

Look at the picture, not only at the test results. All tests were green.
