import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { SignJWT } from 'jose';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db.js';
import { readConfig } from '../src/config.js';

const directory = mkdtempSync(join(tmpdir(), 'financy-api-'));
const config = readConfig({ JWT_SECRET: 'test-secret-only-for-integration-tests-123456', DATABASE_URL: `file:${join(directory, 'test.db')}` });
const db = createDatabase(config.DATABASE_URL);
const app = createApp(db, config);
type Result = { data?: Record<string, any>; errors?: { message: string; extensions: { code: string } }[] };
async function graphql(query: string, variables: object = {}, token?: string): Promise<Result> {
  const response = await app.fetch(new Request('http://localhost/graphql', { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ query, variables }) }));
  return response.json() as Promise<Result>;
}
const categoryMutation = (operation = 'createCategory') => `mutation($input:CategoryInput!${operation === 'updateCategory' ? ',$id:ID!' : ''}){${operation}(${operation === 'updateCategory' ? 'id:$id,' : ''}input:$input){id title description color icon transactionCount totalAmount}}`;
const transactionMutation = (operation = 'createTransaction') => `mutation($input:TransactionInput!${operation === 'updateTransaction' ? ',$id:ID!' : ''}){${operation}(${operation === 'updateTransaction' ? 'id:$id,' : ''}input:$input){id description amount date type category{id title}}}`;
const category = { title: 'Mercado', description: 'Compras', icon: 'shopping-cart', color: 'orange' };
const transaction = { description: 'Compras da semana', amount: 12345, date: '2026-12-04', type: 'EXPENSE' };
let alice: { token: string; user: { id: string } };
let bob: typeof alice;
let categoryId: string;
let transactionId: string;

beforeAll(async () => {
  execFileSync(process.execPath, [resolve('../node_modules/prisma/build/index.js'), 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: config.DATABASE_URL }, stdio: 'pipe' });
  await db.$connect();
});
afterAll(async () => { await db.$disconnect(); rmSync(directory, { recursive: true, force: true }); });

describe.sequential('API GraphQL com Prisma e SQLite reais', () => {
  it('exige autenticação em todas as consultas privadas', async () => {
    for (const query of ['{me{id}}', '{categories{id}}', '{transactions{total}}', '{summary(month:"2026-12"){balance}}', '{transactionMonths}']) {
      const result = await graphql(query);
      expect(result.errors?.[0].extensions.code).toBe('UNAUTHENTICATED');
    }
  });
  it('exige autenticação em todas as mutações privadas', async () => {
    const operations = [
      'mutation{updateProfile(name:"Teste"){id}}',
      'mutation{createCategory(input:{title:"Teste",icon:"house",color:"blue"}){id}}',
      'mutation{updateCategory(id:"other",input:{title:"Teste",icon:"house",color:"blue"}){id}}',
      'mutation{deleteCategory(id:"other")}',
      'mutation{createTransaction(input:{description:"Teste",amount:100,date:"2026-12-04",type:EXPENSE}){id}}',
      'mutation{updateTransaction(id:"other",input:{description:"Teste",amount:100,date:"2026-12-04",type:EXPENSE}){id}}',
      'mutation{deleteTransaction(id:"other")}',
    ];
    for (const operation of operations) expect((await graphql(operation)).errors?.[0].extensions.code).toBe('UNAUTHENTICATED');
  });
  it('cadastra duas contas e guarda somente o hash da senha', async () => {
    const mutation = 'mutation($input:RegisterInput!){register(input:$input){token user{id name email}}}';
    alice = (await graphql(mutation, { input: { name: 'Alice Silva', email: 'ALICE@example.com', password: 'Senha123!' } })).data!.register;
    bob = (await graphql(mutation, { input: { name: 'Bob Souza', email: 'bob@example.com', password: 'Senha123!' } })).data!.register;
    expect(alice.token).toBeTruthy();
    const record = await db.user.findUniqueOrThrow({ where: { id: alice.user.id } });
    expect(record.email).toBe('alice@example.com');
    expect(record.passwordHash).not.toBe('Senha123!');
    expect(record.passwordHash).toMatch(/^\$2/);
    expect((await graphql('{me{passwordHash}}', {}, alice.token)).errors).toBeDefined();
  });
  it('valida cadastro, e-mail duplicado e senha incorreta', async () => {
    const query = 'mutation($input:RegisterInput!){register(input:$input){token}}';
    expect((await graphql(query, { input: { name: 'A', email: 'invalid', password: 'short' } })).errors?.[0].extensions.code).toBe('BAD_USER_INPUT');
    expect((await graphql(query, { input: { name: 'Alice', email: 'alice@example.com', password: 'Senha123!' } })).errors?.[0].extensions.code).toBe('CONFLICT');
    expect((await graphql('mutation{login(input:{email:"alice@example.com",password:"wrong"}){token}}')).errors?.[0].message).toBe('E-mail ou senha inválidos.');
    const result = await graphql('mutation{login(input:{email:"ALICE@example.com",password:"Senha123!"}){token user{id}}}');
    expect(result.data?.login.user.id).toBe(alice.user.id);
  });
  it('rejeita JWT adulterado e expirado', async () => {
    expect((await graphql('{me{id}}', {}, 'invalid-token')).errors?.[0].extensions.code).toBe('UNAUTHENTICATED');
    const expired = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(alice.user.id).setIssuer('financy-api').setAudience('financy-web').setExpirationTime('1s').setIssuedAt(1).setExpirationTime(2).sign(new TextEncoder().encode(config.JWT_SECRET));
    expect((await graphql('{me{id}}', {}, expired)).errors?.[0].extensions.code).toBe('UNAUTHENTICATED');
  });
  it('cria, lista e edita categorias somente da conta autenticada', async () => {
    const created = await graphql(categoryMutation(), { input: category }, alice.token);
    categoryId = created.data!.createCategory.id;
    expect(created.data!.createCategory.title).toBe('Mercado');
    expect((await graphql('{categories{id}}', {}, bob.token)).data?.categories).toEqual([]);
    const edited = await graphql(categoryMutation('updateCategory'), { id: categoryId, input: { ...category, title: 'Supermercado' } }, alice.token);
    expect(edited.data?.updateCategory.title).toBe('Supermercado');
    expect((await graphql(categoryMutation(), { input: { ...category, title: 'Supermercado' } }, alice.token)).errors?.[0].extensions.code).toBe('CONFLICT');
    expect((await graphql(categoryMutation(), { input: { ...category, title: 'Supermercado' } }, bob.token)).data?.createCategory).toBeTruthy();
  });
  it('impede editar e excluir categoria de outra pessoa', async () => {
    expect((await graphql(categoryMutation('updateCategory'), { id: categoryId, input: category }, bob.token)).errors?.[0].extensions.code).toBe('NOT_FOUND');
    expect((await graphql('mutation($id:ID!){deleteCategory(id:$id)}', { id: categoryId }, bob.token)).errors?.[0].extensions.code).toBe('NOT_FOUND');
  });
  it('cria, lista e edita transação com valor exato e data civil', async () => {
    const created = await graphql(transactionMutation(), { input: { ...transaction, categoryId } }, alice.token);
    expect(created.errors).toBeUndefined();
    transactionId = created.data!.createTransaction.id;
    expect(created.data!.createTransaction.amount).toBe(12345);
    expect(created.data!.createTransaction.date).toBe('2026-12-04');
    const edited = await graphql(transactionMutation('updateTransaction'), { id: transactionId, input: { ...transaction, amount: 9999, categoryId } }, alice.token);
    expect(edited.data?.updateTransaction.amount).toBe(9999);
    expect((await graphql('{transactions{total items{id}}}', {}, bob.token)).data?.transactions.total).toBe(0);
  });
  it('impede editar, excluir e associar registros de outra conta', async () => {
    expect((await graphql(transactionMutation('updateTransaction'), { id: transactionId, input: transaction }, bob.token)).errors?.[0].extensions.code).toBe('NOT_FOUND');
    expect((await graphql('mutation($id:ID!){deleteTransaction(id:$id)}', { id: transactionId }, bob.token)).errors?.[0].extensions.code).toBe('NOT_FOUND');
    expect((await graphql(transactionMutation(), { input: { ...transaction, categoryId } }, bob.token)).errors?.[0].extensions.code).toBe('NOT_FOUND');
    const bobsCategory = (await graphql('{categories{id}}', {}, bob.token)).data!.categories[0].id;
    expect((await graphql(transactionMutation('updateTransaction'), { id: transactionId, input: { ...transaction, categoryId: bobsCategory } }, alice.token)).errors?.[0].extensions.code).toBe('NOT_FOUND');
  });
  it('valida valores positivos, datas reais e metadados de categoria', async () => {
    for (const input of [{ ...transaction, amount: 0 }, { ...transaction, amount: -10 }, { ...transaction, date: '2026-02-30' }]) {
      expect((await graphql(transactionMutation(), { input }, alice.token)).errors?.[0].extensions.code).toBe('BAD_USER_INPUT');
    }
    expect((await graphql(categoryMutation(), { input: { ...category, icon: 'inexistente' } }, alice.token)).errors?.[0].extensions.code).toBe('BAD_USER_INPUT');
  });
  it('filtra e pagina todas as transações sem perder registros', async () => {
    for (let index = 0; index < 12; index++) await graphql(transactionMutation(), { input: { ...transaction, description: `Receita ${index}`, amount: 100, type: 'INCOME', date: '2026-11-01' } }, alice.token);
    const first = (await graphql('{transactions(page:1,pageSize:10){total totalPages items{id}}}', {}, alice.token)).data!.transactions;
    const second = (await graphql('{transactions(page:2,pageSize:10){total items{id}}}', {}, alice.token)).data!.transactions;
    expect(first.total).toBe(13); expect(first.totalPages).toBe(2);
    expect(new Set([...first.items, ...second.items].map(item => item.id)).size).toBe(13);
    const filtered = (await graphql('{transactions(filter:{search:"Receita",type:INCOME,month:"2026-11"}){total}}', {}, alice.token)).data!.transactions;
    expect(filtered.total).toBe(12);
    expect((await graphql('{transactions(page:0){total}}', {}, alice.token)).errors?.[0].extensions.code).toBe('BAD_USER_INPUT');
    expect((await graphql('{transactions(filter:{month:"2026-13"}){total}}', {}, alice.token)).errors?.[0].extensions.code).toBe('BAD_USER_INPUT');
  });
  it('calcula saldo, resumo mensal e estatísticas sem misturar usuários', async () => {
    const result = await graphql('{summary(month:"2026-12"){balance income expense transactionCount categoryCount} categories{transactionCount totalAmount} transactionMonths}', {}, alice.token);
    expect(result.data?.summary).toEqual({ balance: -8799, income: 0, expense: 9999, transactionCount: 13, categoryCount: 1 });
    expect(result.data?.categories[0]).toEqual({ transactionCount: 1, totalAmount: 9999 });
    expect(result.data?.transactionMonths).toEqual(['2026-12', '2026-11']);
    expect((await graphql('{summary(month:"2026-12"){balance transactionCount}}', {}, bob.token)).data?.summary).toEqual({ balance: 0, transactionCount: 0 });
  });
  it('preserva transações ao excluir categoria e permite excluir transação', async () => {
    expect((await graphql('mutation($id:ID!){deleteCategory(id:$id)}', { id: categoryId }, alice.token)).data?.deleteCategory).toBe(true);
    const orphan = (await graphql('{transactions(filter:{categoryId:"uncategorized",month:"2026-12"}){items{id category{id}}}}', {}, alice.token)).data!.transactions.items[0];
    expect(orphan.id).toBe(transactionId); expect(orphan.category).toBeNull();
    expect((await graphql('mutation($id:ID!){deleteTransaction(id:$id)}', { id: transactionId }, alice.token)).data?.deleteTransaction).toBe(true);
  });
  it('atualiza nome do perfil sem permitir alteração de e-mail', async () => {
    const result = await graphql('mutation{updateProfile(name:"Alice Atualizada"){name email}}', {}, alice.token);
    expect(result.data?.updateProfile).toEqual({ name: 'Alice Atualizada', email: 'alice@example.com' });
  });
  it('mantém os dados persistidos ao abrir outra conexão', async () => {
    const other = createDatabase(config.DATABASE_URL);
    try { expect(await other.transaction.count({ where: { userId: alice.user.id } })).toBe(12); }
    finally { await other.$disconnect(); }
  });
  it('responde preflight CORS para a origem configurada', async () => {
    const response = await app.fetch(new Request('http://localhost/graphql', { method: 'OPTIONS', headers: { origin: 'http://localhost:5173', 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization,content-type' } }));
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect(response.headers.get('access-control-allow-headers')?.toLowerCase()).toContain('authorization');
  });
});
