import { io } from '/socket.io/socket.io.esm.min.js';

export const pollCode = location.pathname.split('/')[2].toUpperCase();

/**
 * Keeps this screen in step with the server. The page never adds up votes: it
 * draws whatever totals the server last sent. The server sends the full state
 * on every connect, so a phone that slept or lost signal catches up by itself.
 */
export function connect({ onState, onChoice }) {
  const banner = document.getElementById('connection');
  const say = (text) => {
    banner.textContent = text;
    banner.hidden = !text;
  };

  // A vote is retried until the server confirms it. That is safe because the
  // server keeps one vote per person, so a repeat can't be counted twice.
  const socket = io({ auth: { code: pollCode }, retries: 5, ackTimeout: 4000 });

  socket.on('welcome', ({ state, choice }) => {
    say('');
    onChoice(choice);
    onState(state);
  });
  socket.on('state', onState);
  socket.on('mine', onChoice);
  socket.on('disconnect', () => say('Reconnecting…'));
  socket.on('connect_error', (err) => {
    say(err.message === 'not_found' ? 'This poll no longer exists.' : 'Reconnecting…');
  });

  return {
    vote: (choice) =>
      new Promise((resolve) => {
        socket.emit('vote', choice, (err, reply) => {
          resolve(err ? { ok: false, message: "Your vote didn't reach the server. Try again." } : reply);
        });
      }),
  };
}
