// The words and numbers of a result. No browser needed, so they can be tested alone.

export const plural = (n, word) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;
/** A, B, C... so that nobody has to rely on the colour alone. */
export const letter = (i) => String.fromCharCode(65 + i);
export const share = (n, total) => (total ? Math.round((n / total) * 100) : 0);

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
