// The words and numbers of a result. No browser needed, so they can be tested alone.

export const plural = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;
/** A, B, C... so that nobody has to rely on the colour alone. */
export const letter = (i) => String.fromCharCode(65 + i);

/**
 * Whole percentages that always add up to 100. Plain rounding can end at 99 or
 * 101, so the points that are left over go to the largest fractions.
 */
export function percentages(counts) {
  const total = counts.reduce((a, b) => a + b, 0);
  if (!total) return counts.map(() => 0);
  const result = counts.map((n) => Math.floor((n * 100) / total));
  const missing = 100 - result.reduce((a, b) => a + b, 0);
  const byFraction = counts.map((n, i) => [(n * 100) % total, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of byFraction.slice(0, missing)) result[i]++;
  return result;
}

/** One sentence that says what the chart shows. */
export function headline({ options, counts, total, open }) {
  if (!total) return open ? 'No votes yet' : 'Voting closed with no votes';
  const top = Math.max(...counts);
  const leaders = options.filter((_, i) => counts[i] === top);
  const votes = plural(total, 'vote');
  if (leaders.length > 1) {
    const tie = `${leaders.length} answers are tied at ${top.toLocaleString()} each`;
    return open ? `${votes}, ${tie}` : `Voting closed: ${tie}`;
  }
  return open ? `${votes}, ${leaders[0]} is ahead` : `Voting closed: ${leaders[0]} won with ${top.toLocaleString()} of ${votes}`;
}
