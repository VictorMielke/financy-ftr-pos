import 'dotenv/config';
import { resolve } from 'node:path';
import { z } from 'zod';

export function readConfig(env: NodeJS.ProcessEnv = process.env) {
  const parsed = z.object({
    JWT_SECRET: z.string().min(32, 'JWT_SECRET deve ter ao menos 32 caracteres.'),
    DATABASE_URL: z.string().startsWith('file:'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    CORS_ORIGIN: z.string().default('http://localhost:5173,http://127.0.0.1:5173'),
  }).parse(env);
  return {
    ...parsed,
    DATABASE_URL: `file:${resolve(parsed.DATABASE_URL.slice(5))}`,
    origins: parsed.CORS_ORIGIN.split(',').map(value => value.trim()).filter(Boolean),
  };
}

export type Config = ReturnType<typeof readConfig>;
