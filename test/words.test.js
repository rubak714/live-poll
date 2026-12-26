import assert from 'node:assert/strict';
import { test } from 'node:test';
import { headline } from '../public/js/words.js';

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
