import { createYoga } from 'graphql-yoga';
import type { Database } from './db.js';
import type { Config } from './config.js';
import { createAuth } from './auth.js';
import { schema } from './schema.js';

export function createApp(db: Database, config: Config) {
  const auth = createAuth(config.JWT_SECRET, db);
  return createYoga({
    schema,
    graphqlEndpoint: '/graphql',
    graphiql: true,
    cors: { origin: config.origins, methods: ['POST', 'GET', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'], credentials: false },
    context: async ({ request }) => ({ db, auth, user: await auth.user(request) }),
    maskedErrors: { errorMessage: 'Não foi possível concluir a operação. Tente novamente.' },
  });
}
