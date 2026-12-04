import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { resolve } from 'node:path';

const url = process.env.DATABASE_URL;
if (!url?.startsWith('file:')) throw new Error('DATABASE_URL deve ser uma URL SQLite file:.');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: `file:${resolve(url.slice(5))}` },
});
