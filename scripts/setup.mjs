import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

for (const folder of ['backend', 'frontend']) {
  const target = fileURLToPath(new URL(`../${folder}/.env`, import.meta.url));
  if (existsSync(target)) continue;
  let template = readFileSync(new URL(`../${folder}/.env.example`, import.meta.url), 'utf8');
  if (folder === 'backend') template = template.replace(/^JWT_SECRET=$/m, `JWT_SECRET=${randomBytes(48).toString('hex')}`);
  writeFileSync(target, template, { mode: 0o600 });
  console.log(`${folder}/.env criado.`);
}
