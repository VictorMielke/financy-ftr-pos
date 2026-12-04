import { createSchema } from 'graphql-yoga';
import { createGraphQLError } from 'graphql-yoga';
import bcrypt from 'bcryptjs';
import { Prisma } from './generated/prisma/client.js';
import type { User, Category, Transaction } from './generated/prisma/client.js';
import type { Database } from './db.js';
import { createAuth, requireUser } from './auth.js';
import { parse, registerInput, loginInput, categoryInput, transactionInput, filterInput, profileInput, notFound } from './validation.js';

export type Context = { db: Database; user: User | null; auth: ReturnType<typeof createAuth> };
const typeDefs = /* GraphQL */ `
  enum TransactionType { INCOME EXPENSE }
  type User { id: ID!, name: String!, email: String! }
  type AuthPayload { token: String!, user: User! }
  type Category { id: ID!, title: String!, description: String!, icon: String!, color: String!, transactionCount: Int!, totalAmount: Float! }
  "Valores monetários em centavos inteiros. Datas no formato YYYY-MM-DD."
  type Transaction { id: ID!, description: String!, amount: Int!, date: String!, type: TransactionType!, category: Category }
  type TransactionPage { items: [Transaction!]!, total: Int!, page: Int!, pageSize: Int!, totalPages: Int! }
  type Summary { balance: Float!, income: Float!, expense: Float!, transactionCount: Int!, categoryCount: Int! }
  input RegisterInput { name: String!, email: String!, password: String! }
  input LoginInput { email: String!, password: String! }
  input CategoryInput { title: String!, description: String, icon: String!, color: String! }
  input TransactionInput { description: String!, amount: Int!, date: String!, type: TransactionType!, categoryId: ID }
  input TransactionFilter { search: String, type: TransactionType, categoryId: ID, month: String }
  type Query {
    me: User!
    categories: [Category!]!
    transactions(filter: TransactionFilter, page: Int, pageSize: Int): TransactionPage!
    summary(month: String!): Summary!
    transactionMonths: [String!]!
  }
  type Mutation {
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    updateProfile(name: String!): User!
    createCategory(input: CategoryInput!): Category!
    updateCategory(id: ID!, input: CategoryInput!): Category!
    deleteCategory(id: ID!): Boolean!
    createTransaction(input: TransactionInput!): Transaction!
    updateTransaction(id: ID!, input: TransactionInput!): Transaction!
    deleteTransaction(id: ID!): Boolean!
  }
`;

async function categoryData(ctx: Context, input: unknown) {
  const user = requireUser(ctx.user);
  const data = parse(transactionInput, input);
  if (data.categoryId && !await ctx.db.category.findFirst({ where: { id: data.categoryId, userId: user.id } })) notFound('Categoria');
  return { ...data, categoryId: data.categoryId ?? null };
}

async function unique<T>(action: () => Promise<T>, message: string): Promise<T> {
  try { return await action(); }
  catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw createGraphQLError(message, { extensions: { code: 'CONFLICT' } });
    }
    throw error;
  }
}

export const schema = createSchema<Context>({
  typeDefs,
  resolvers: {
    Query: {
      me: (_parent, _args, ctx) => requireUser(ctx.user),
      categories: (_parent, _args, ctx) => {
        const user = requireUser(ctx.user);
        return ctx.db.category.findMany({ where: { userId: user.id }, orderBy: { title: 'asc' } });
      },
      transactions: async (_parent, args: { filter?: unknown; page?: number; pageSize?: number }, ctx) => {
        const user = requireUser(ctx.user);
        const filter = parse(filterInput, args.filter ?? {});
        const page = args.page ?? 1;
        const pageSize = args.pageSize ?? 10;
        if (!Number.isInteger(page) || page < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
          throw createGraphQLError('Paginação inválida.', { extensions: { code: 'BAD_USER_INPUT' } });
        }
        const where: Prisma.TransactionWhereInput = {
          userId: user.id,
          ...(filter.search ? { description: { contains: filter.search } } : {}),
          ...(filter.type ? { type: filter.type } : {}),
          ...(filter.categoryId ? { categoryId: filter.categoryId === 'uncategorized' ? null : filter.categoryId } : {}),
          ...(filter.month ? { date: { startsWith: filter.month } } : {}),
        };
        const [total, items] = await ctx.db.$transaction([
          ctx.db.transaction.count({ where }),
          ctx.db.transaction.findMany({ where, include: { category: true }, orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
        ]);
        return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
      },
      summary: async (_parent, { month }: { month: string }, ctx) => {
        const user = requireUser(ctx.user);
        parse(filterInput, { month });
        const [groups, monthly, categoryCount, transactionCount] = await ctx.db.$transaction([
          ctx.db.transaction.groupBy({ by: ['type'], orderBy: { type: 'asc' }, where: { userId: user.id }, _sum: { amount: true } }),
          ctx.db.transaction.groupBy({ by: ['type'], orderBy: { type: 'asc' }, where: { userId: user.id, date: { startsWith: month } }, _sum: { amount: true } }),
          ctx.db.category.count({ where: { userId: user.id } }),
          ctx.db.transaction.count({ where: { userId: user.id } }),
        ]);
        const balance = groups.reduce((sum, g) => sum + (g.type === 'INCOME' ? 1 : -1) * (g._sum?.amount ?? 0), 0);
        return { balance, income: monthly.find(g => g.type === 'INCOME')?._sum?.amount ?? 0, expense: monthly.find(g => g.type === 'EXPENSE')?._sum?.amount ?? 0, categoryCount, transactionCount };
      },
      transactionMonths: async (_parent, _args, ctx) => {
        const user = requireUser(ctx.user);
        const dates = await ctx.db.transaction.findMany({ where: { userId: user.id }, select: { date: true }, distinct: ['date'], orderBy: { date: 'desc' } });
        return [...new Set(dates.map(({ date }) => date.slice(0, 7)))];
      },
    },
    Mutation: {
      register: async (_parent, { input }: { input: unknown }, ctx) => {
        const data = parse(registerInput, input);
        const passwordHash = await bcrypt.hash(data.password, 12);
        const user = await unique(() => ctx.db.user.create({ data: { name: data.name, email: data.email, passwordHash } }), 'Já existe uma conta com esse e-mail.');
        return { token: await ctx.auth.token(user.id), user };
      },
      login: async (_parent, { input }: { input: unknown }, ctx) => {
        const data = parse(loginInput, input);
        const user = await ctx.db.user.findUnique({ where: { email: data.email } });
        if (!user || !await bcrypt.compare(data.password, user.passwordHash)) {
          throw createGraphQLError('E-mail ou senha inválidos.', { extensions: { code: 'UNAUTHENTICATED' } });
        }
        return { token: await ctx.auth.token(user.id), user };
      },
      updateProfile: async (_parent, args: { name: string }, ctx) => {
        const user = requireUser(ctx.user);
        const data = parse(profileInput, args);
        return ctx.db.user.update({ where: { id: user.id }, data });
      },
      createCategory: async (_parent, { input }: { input: unknown }, ctx) => {
        const user = requireUser(ctx.user);
        const data = parse(categoryInput, input);
        return unique(() => ctx.db.category.create({ data: { ...data, userId: user.id } }), 'Você já tem uma categoria com esse título.');
      },
      updateCategory: async (_parent, { id, input }: { id: string; input: unknown }, ctx) => {
        const user = requireUser(ctx.user);
        const data = parse(categoryInput, input);
        if (!await ctx.db.category.findFirst({ where: { id, userId: user.id } })) notFound('Categoria');
        return unique(() => ctx.db.category.update({ where: { id, userId: user.id }, data }), 'Você já tem uma categoria com esse título.');
      },
      deleteCategory: async (_parent, { id }: { id: string }, ctx) => {
        const user = requireUser(ctx.user);
        const result = await ctx.db.category.deleteMany({ where: { id, userId: user.id } });
        if (result.count === 0) notFound('Categoria');
        return true;
      },
      createTransaction: async (_parent, { input }: { input: unknown }, ctx) => {
        const user = requireUser(ctx.user);
        const data = await categoryData(ctx, input);
        return ctx.db.transaction.create({ data: { ...data, userId: user.id }, include: { category: true } });
      },
      updateTransaction: async (_parent, { id, input }: { id: string; input: unknown }, ctx) => {
        const user = requireUser(ctx.user);
        if (!await ctx.db.transaction.findFirst({ where: { id, userId: user.id } })) notFound('Transação');
        const data = await categoryData(ctx, input);
        return ctx.db.transaction.update({ where: { id, userId: user.id }, data, include: { category: true } });
      },
      deleteTransaction: async (_parent, { id }: { id: string }, ctx) => {
        const user = requireUser(ctx.user);
        const result = await ctx.db.transaction.deleteMany({ where: { id, userId: user.id } });
        if (result.count === 0) notFound('Transação');
        return true;
      },
    },
    Category: {
      transactionCount: (category: Category, _args, ctx) => ctx.db.transaction.count({ where: { userId: requireUser(ctx.user).id, categoryId: category.id } }),
      totalAmount: async (category: Category, _args, ctx) => (await ctx.db.transaction.aggregate({ where: { userId: requireUser(ctx.user).id, categoryId: category.id }, _sum: { amount: true } }))._sum.amount ?? 0,
    },
    Transaction: {
      category: async (transaction: Transaction & { category?: Category | null }, _args, ctx) => {
        const user = requireUser(ctx.user);
        if (transaction.category !== undefined) return transaction.category?.userId === user.id ? transaction.category : null;
        return transaction.categoryId ? ctx.db.category.findFirst({ where: { id: transaction.categoryId, userId: user.id } }) : null;
      },
    },
  },
});
