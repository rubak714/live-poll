import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import express from 'express';
import QRCode from 'qrcode';
import { Server } from 'socket.io';
import { createCoalescer, createRateLimiter } from './limits.js';
import { shareOrigin } from './network.js';
import { normalizeCode, parsePoll } from './validate.js';

const root = fileURLToPath(new URL('..', import.meta.url));
// `root` matters: with a full path, Express refuses folders that start with a dot.
const sendPage = (res, name) => res.sendFile(`${name}.html`, { root: `${root}public` });

const VOTER_COOKIE = 'voter';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const REFUSALS = {
  not_found: 'This poll no longer exists.',
  closed: 'Voting is closed.',
  bad_choice: 'That answer is not part of this poll.',
  no_cookie: 'Allow cookies for this site to vote.',
  too_fast: 'Too many changes. Wait a few seconds and try again.',
};

function voterIdFrom(cookieHeader = '') {
  for (const part of cookieHeader.split(';')) {
    const [name, value] = part.trim().split('=');
    if (name === VOTER_COOKIE && UUID.test(value ?? '')) return value;
  }
  return null;
}

// A cell that starts with one of these runs as a formula in Excel and Sheets.
const csvCell = (value) => {
  const text = String(value);
  return `"${(/^[=+\-@\t]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
};

export function createApp({
  store,
  trustProxy = false,
  broadcastMs = 100,
  createLimit = { max: 20, windowMs: 10 * 60_000 },
  voteLimit = { max: 15, windowMs: 10_000 },
}) {
  const app = express();
  const server = createServer(app);
  const io = new Server(server, { maxHttpBufferSize: 4096 });

  const creates = createRateLimiter(createLimit);
  const voteChanges = createRateLimiter(voteLimit);

  // ---- Live updates -------------------------------------------------------

  const snapshot = (code) => {
    const state = store.getState(code);
    return state && { ...state, screens: io.sockets.adapter.rooms.get(code)?.size ?? 0 };
  };
  const broadcasts = createCoalescer((code) => {
    const state = snapshot(code);
    if (state) io.to(code).emit('state', state);
  }, broadcastMs);

  io.use((socket, next) => {
    const code = normalizeCode(socket.handshake.auth?.code);
    if (!store.hasPoll(code)) return next(new Error('not_found'));
    socket.data.code = code;
    socket.data.voterId = voterIdFrom(socket.handshake.headers.cookie);
    next();
  });

  io.on('connection', (socket) => {
    const { code, voterId } = socket.data;
    const ownTabs = `${code}:${voterId}`;
    socket.join(voterId ? [code, ownTabs] : code);

    // Late joiners and reconnecting phones get the full picture straight away.
    socket.emit('welcome', { state: snapshot(code), choice: voterId && store.getChoice(code, voterId) });
    broadcasts.request(code);

    socket.on('vote', (choice, ack) => {
      if (typeof ack !== 'function') return;
      let refusal = null;
      if (!voterId) refusal = 'no_cookie';
      else if (!voteChanges.allow(ownTabs)) refusal = 'too_fast';
      else {
        try {
          refusal = store.vote(code, voterId, choice);
        } catch (err) {
          // No answer on purpose: the page sends an unconfirmed vote again.
          console.error('A vote could not be saved:', err.message);
          return;
        }
      }

      if (refusal) return ack({ ok: false, message: REFUSALS[refusal] });
      ack({ ok: true, choice });
      socket.to(ownTabs).emit('mine', choice);
      broadcasts.request(code);
    });

    socket.on('disconnect', () => broadcasts.request(code));
  });

  // ---- HTTP ---------------------------------------------------------------

  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy':
        "default-src 'self'; connect-src 'self' ws: wss:; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    });
    next();
  });

  app.use('/vendor/chart.js', express.static(`${root}node_modules/chart.js/dist`));
  app.use('/vendor/font', express.static(`${root}node_modules/@fontsource-variable/bricolage-grotesque`));
  app.use('/assets', express.static(`${root}public`, { index: false }));

  app.get('/healthz', (req, res) => {
    store.ping(); // throws, and answers 500, when the database is gone
    res.json({ ok: true });
  });
  app.get('/', (req, res) => sendPage(res, 'home'));

  const showPoll = (name) => (req, res) => {
    const code = normalizeCode(req.params.code);
    if (!store.hasPoll(code)) return sendPage(res.status(404), 'missing');
    if (!voterIdFrom(req.headers.cookie)) {
      res.cookie(VOTER_COOKIE, randomUUID(), {
        httpOnly: true,
        sameSite: 'lax',
        secure: req.secure,
        maxAge: 365 * 86_400_000,
      });
    }
    // no-store: a cached page would skip the cookie above.
    sendPage(res.set('Cache-Control', 'no-store'), name);
  };
  app.get('/p/:code', showPoll('vote'));
  app.get('/p/:code/live', showPoll('live'));

  app.post('/api/polls', express.json({ limit: '8kb' }), (req, res) => {
    const { poll, error } = parsePoll(req.body);
    if (error) return res.status(400).json({ error });
    if (!creates.allow(req.ip)) {
      return res.status(429).json({ error: 'You have made a lot of polls. Try again in a few minutes.' });
    }
    res.status(201).json(store.createPoll(poll));
  });

  const api = express.Router({ mergeParams: true });
  app.use('/api/polls/:code', api);
  api.use((req, res, next) => {
    req.code = normalizeCode(req.params.code);
    if (!store.hasPoll(req.code)) return res.status(404).json({ error: REFUSALS.not_found });
    res.set('Cache-Control', 'no-store');
    next();
  });

  const shareUrl = (req) =>
    `${shareOrigin({ protocol: req.protocol, host: req.host })}/p/${req.code}`;

  api.get('/', (req, res) => res.json(snapshot(req.code)));
  api.get('/share', (req, res) => res.json({ url: shareUrl(req) }));
  api.get('/qr.svg', async (req, res) => {
    res.type('svg').send(await QRCode.toString(shareUrl(req), { type: 'svg', margin: 2 }));
  });
  // The first character tells Excel that this is UTF-8, so umlauts stay umlauts.
  api.get('/results.csv', (req, res) => {
    const { options, counts, total } = store.getState(req.code);
    const rows = options.map((o, i) => [csvCell(o), counts[i], total ? ((counts[i] / total) * 100).toFixed(1) : '0.0']);
    res.attachment(`poll-${req.code}.csv`).send(['\uFEFFanswer,votes,percent', ...rows.map((r) => r.join(','))].join('\n') + '\n');
  });

  const hostActions = {
    close: (code) => store.setOpen(code, false),
    open: (code) => store.setOpen(code, true),
    reset: (code) => {
      store.reset(code);
      io.to(code).emit('mine', null);
    },
  };
  api.post('/:action', (req, res, next) => {
    if (!Object.hasOwn(hostActions, req.params.action)) return next();
    const token = req.get('authorization')?.replace(/^Bearer /, '');
    if (!store.isHost(req.code, token)) {
      return res.status(403).json({ error: 'Only the person who made this poll can do that.' });
    }
    hostActions[req.params.action](req.code);
    broadcasts.request(req.code);
    res.json({ ok: true });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use((req, res) => sendPage(res.status(404), 'missing'));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status ?? 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status < 500 ? 'That request could not be read.' : 'Something went wrong on the server.' });
  });

  return {
    server,
    io,
    async stop() {
      await io.close();
      broadcasts.stop(); // after the sockets, whose disconnects ask for one more
    },
  };
}
