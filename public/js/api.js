/** Sends a POST and returns the JSON reply, or throws an Error fit to show. */
export async function post(path, { body, token } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  const reply = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(reply.error ?? 'Something went wrong. Try again.');
  return reply;
}

export const hostKey = (code) => `live-poll:host:${code}`;
