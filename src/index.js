import { createApp } from './app.js';
import { lanAddress } from './network.js';
import { openStore } from './store.js';

const { DB_PATH = 'data/polls.db', TRUST_PROXY = '0' } = process.env;
const PORT = process.argv[2] ?? process.env.PORT ?? '3000';
const RETENTION_DAYS = 30;

const store = openStore(DB_PATH);
const purge = () => store.purgeOlderThan(RETENTION_DAYS);
purge();
setInterval(purge, 6 * 3_600_000).unref();

// TRUST_PROXY is the number of proxies in front of the app (1 on most hosts).
const { server, stop } = createApp({ store, trustProxy: Number(TRUST_PROXY) });

server.on('error', (err) => {
  console.error(err.code === 'EADDRINUSE' ? `Port ${PORT} is in use. Try: npm start -- 3001` : err);
  process.exit(1);
});
server.listen(Number(PORT), () => {
  const lan = lanAddress();
  console.log(`Live Poll is running at http://localhost:${PORT}`);
  if (lan) console.log(`Phones on the same Wi-Fi can use http://${lan}:${PORT}`);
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
