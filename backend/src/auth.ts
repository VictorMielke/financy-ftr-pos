import { SignJWT, jwtVerify } from 'jose';
import { createGraphQLError } from 'graphql-yoga';
import type { Database } from './db.js';
import type { User } from './generated/prisma/client.js';

const issuer = 'financy-api';
const audience = 'financy-web';

export function createAuth(secret: string, db: Database) {
  const key = new TextEncoder().encode(secret);
  return {
    async token(userId: string) {
      return new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(userId)
        .setIssuer(issuer).setAudience(audience).setIssuedAt().setExpirationTime('7d').sign(key);
    },
    async user(request: Request) {
      const authorization = request.headers.get('authorization');
      if (!authorization?.startsWith('Bearer ')) return null;
      try {
        const { payload } = await jwtVerify(authorization.slice(7), key, { issuer, audience, algorithms: ['HS256'] });
        if (!payload.sub) return null;
        return db.user.findUnique({ where: { id: payload.sub } });
      } catch { return null; }
    },
  };
}

export function requireUser(user: User | null) {
  if (!user) throw createGraphQLError('Sua sessão expirou. Entre novamente.', { extensions: { code: 'UNAUTHENTICATED' } });
  return user;
}
