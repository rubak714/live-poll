export const LIMITS = { question: 140, option: 60, minOptions: 2, maxOptions: 8 };

const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

/** Returns { poll } or { error } with a message fit to show the person. */
export function parsePoll(body) {
  const question = clean(body?.question);
  const options = (Array.isArray(body?.options) ? body.options : []).map(clean).filter(Boolean);

  if (!question) return { error: 'Write a question first.' };
  if (question.length > LIMITS.question) return { error: `Keep the question under ${LIMITS.question} characters.` };
  if (options.length < LIMITS.minOptions) return { error: `Add at least ${LIMITS.minOptions} answers.` };
  if (options.length > LIMITS.maxOptions) return { error: `Use at most ${LIMITS.maxOptions} answers.` };
  if (options.some((o) => o.length > LIMITS.option)) return { error: `Keep each answer under ${LIMITS.option} characters.` };
  if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) {
    return { error: 'Two answers are the same. Change one of them.' };
  }
  return { poll: { question, options } };
}

export const normalizeCode = (value) => String(value ?? '').trim().toUpperCase();
