import assert from 'node:assert/strict';
import { test } from 'node:test';
import { headline, percentages } from '../public/js/words.js';

const say = (counts, open = true) =>
  headline({ options: ['Tea', 'Coffee', 'Water'], counts, total: counts.reduce((a, b) => a + b, 0), open });

test('the headline says who leads, who won, and when it is a tie', () => {
  assert.equal(say([0, 0, 0]), 'No votes yet');
  assert.equal(say([1, 0, 0]), '1 vote, Tea is ahead');
  assert.equal(say([1, 4, 2]), '7 votes, Coffee is ahead');
  assert.equal(say([2, 2, 1]), '5 votes, 2 answers are tied at 2 each');
  assert.equal(say([1, 4, 2], false), 'Voting closed: Coffee won with 4 of 7 votes');
  assert.equal(say([2, 2, 1], false), 'Voting closed: 2 answers are tied at 2 each');
  assert.equal(say([0, 0, 0], false), 'Voting closed with no votes');
});

test('the percentages always add up to 100', () => {
  assert.deepEqual(percentages([12, 8, 17, 3]), [30, 20, 43, 7]); // plain rounding: 101
  assert.deepEqual(percentages([1, 1, 1]), [34, 33, 33]); // plain rounding: 99
  assert.deepEqual(percentages([0, 0]), [0, 0]);
  for (let i = 0; i < 500; i++) {
    const counts = Array.from({ length: 2 + (i % 7) }, () => Math.floor(Math.random() * 50));
    counts[0]++;
    assert.equal(percentages(counts).reduce((a, b) => a + b), 100, String(counts));
  }
});
