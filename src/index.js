import { createApp } from './app.js';
import { lanAddress } from './network.js';
import { openStore } from './store.js';

const {
  PORT = '3000',
  DB_PATH = 'data/polls.db',
  PUBLIC_URL,
  TRUST_PROXY,
  RETENTION_DAYS = '30',
} = process.env;

const store = openStore(DB_PATH);
const purge = () => store.purgeOlderThan(Number(RETENTION_DAYS));
purge();
setInterval(purge, 6 * 3_600_000).unref();

// TRUST_PROXY is the number of proxies in front of the app (1 on most hosts).
const { server, stop } = createApp({ store, publicUrl: PUBLIC_URL, trustProxy: Number(TRUST_PROXY ?? 0) });

server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is in use. Try: PORT=3001 npm start` : err);
  process.exit(1);
});
server.listen(Number(PORT), () => {
  const lan = lanAddress();
  console.log(`Live Poll is running at http://localhost:${PORT}`);
  if (lan && !PUBLIC_URL) console.log(`Phones on the same Wi-Fi can use http://${lan}:${PORT}`);
});

let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    await stop();
    store.close();
    process.exit(0);
  });
}
