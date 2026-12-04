import { createServer } from 'node:http';
import { readConfig } from './config.js';
import { createDatabase } from './db.js';
import { createApp } from './app.js';

const config = readConfig();
const db = createDatabase(config.DATABASE_URL);
await db.$connect();
const app = createApp(db, config);
const server = createServer(app);
server.listen(config.PORT, '127.0.0.1', () => console.log(`Financy API: http://localhost:${config.PORT}/graphql`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => { void db.$disconnect().finally(() => process.exit(0)); });
  });
}
