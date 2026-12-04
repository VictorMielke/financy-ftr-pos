import { spawn, spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const backend = fileURLToPath(new URL('../backend/', import.meta.url));
const database = fileURLToPath(new URL('../backend/prisma/e2e.db', import.meta.url));
// Somente o banco reservado aos testes é recriado, nunca o banco de desenvolvimento.
for (const suffix of ['', '-journal', '-wal', '-shm']) rmSync(database + suffix, { force: true });
const env = { ...process.env, DATABASE_URL: `file:${database}`, JWT_SECRET: 'financy-e2e-only-local-test-secret-123456789', PORT: '4001', CORS_ORIGIN: 'http://127.0.0.1:5174' };
const migrate = spawnSync(process.execPath, [fileURLToPath(new URL('../node_modules/prisma/build/index.js', import.meta.url)), 'migrate', 'deploy'], { cwd: backend, env, stdio: 'inherit' });
if (migrate.status !== 0) process.exit(1);
const server = spawn(process.execPath, [fileURLToPath(new URL('../node_modules/tsx/dist/cli.mjs', import.meta.url)), 'src/server.ts'], { cwd: backend, env, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
server.on('exit', code => process.exit(code ?? 0));
