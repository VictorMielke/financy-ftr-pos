import { createGraphQLError } from 'graphql-yoga';
import { z } from 'zod';

export const icons = ['briefcase-business', 'car-front', 'heart-pulse', 'piggy-bank', 'shopping-cart', 'ticket', 'tool-case', 'utensils', 'paw-print', 'house', 'gift', 'dumbbell', 'book-open', 'baggage-claim', 'mailbox', 'receipt-text'] as const;
export const colors = ['green', 'blue', 'purple', 'pink', 'red', 'orange', 'yellow'] as const;
const name = z.string().trim().min(2, 'Informe ao menos 2 caracteres.').max(100);
export const registerInput = z.object({
  name,
  email: z.email('Informe um e-mail válido.').trim().toLowerCase().max(254),
  password: z.string().min(8, 'A senha deve ter no mínimo 8 caracteres.').refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'A senha deve ter no máximo 72 bytes.'),
});
export const loginInput = z.object({ email: z.string().trim().toLowerCase().max(254), password: z.string().min(1).max(256) });
export const profileInput = z.object({ name });
export const categoryInput = z.object({ title: name, description: z.string().trim().max(300).default(''), icon: z.enum(icons), color: z.enum(colors) });
export const civilDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe uma data válida.').refine(value => {
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && value >= '1900-01-01' && value <= '9999-12-31';
}, 'Informe uma data válida.');
export const transactionInput = z.object({
  description: z.string().trim().min(2, 'Informe uma descrição.').max(200),
  amount: z.number().int('Informe o valor em centavos inteiros.').positive('O valor deve ser maior que zero.').max(2_000_000_000),
  date: civilDate,
  type: z.enum(['INCOME', 'EXPENSE']),
  categoryId: z.string().min(1).nullable().optional(),
});
export const filterInput = z.object({
  search: z.string().trim().max(200).optional().nullable(),
  type: z.enum(['INCOME', 'EXPENSE']).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional().nullable(),
});

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw createGraphQLError(result.error.issues[0]?.message ?? 'Dados inválidos.', { extensions: { code: 'BAD_USER_INPUT' } });
  return result.data;
}

export function notFound(entity: string): never {
  throw createGraphQLError(`${entity} não encontrada.`, { extensions: { code: 'NOT_FOUND' } });
}
