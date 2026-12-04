import { QueryClient, useQuery } from '@tanstack/react-query';
import type { Category, Summary, TransactionPage } from './types';

export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15_000, refetchOnWindowFocus: true } } });
const storageKey = 'financy.session';
export const readToken = () => sessionStorage.getItem(storageKey) || localStorage.getItem(storageKey);
export function setToken(token: string | null, remember = false) {
  sessionStorage.removeItem(storageKey); localStorage.removeItem(storageKey);
  if (token) (remember ? localStorage : sessionStorage).setItem(storageKey, token);
}

export class ApiError extends Error {
  constructor(message: string, public code: string) { super(message); }
}

export async function request<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const token = readToken();
  let response: Response;
  try {
    response = await fetch(import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000/graphql', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ query, variables }),
    });
  } catch { throw new ApiError('Não foi possível conectar. Verifique sua conexão e tente novamente.', 'NETWORK_ERROR'); }
  const result = await response.json().catch(() => null);
  if (result?.errors?.length) {
    const error = result.errors[0];
    if (error.extensions?.code === 'UNAUTHENTICATED' && token) {
      setToken(null); window.dispatchEvent(new Event('financy:signout'));
    }
    throw new ApiError(error.message, error.extensions?.code || 'UNKNOWN');
  }
  if (!response.ok || !result?.data) throw new ApiError('O servidor não conseguiu concluir a operação.', 'SERVER_ERROR');
  return result.data as T;
}

export const categoryFields = 'id title description icon color transactionCount totalAmount';
export const transactionFields = `id description amount date type category{${categoryFields}}`;
export function useCategories() { return useQuery({ queryKey: ['categories'], queryFn: () => request<{ categories: Category[] }>(`{categories{${categoryFields}}}`).then(data => data.categories) }); }
export function useSummary(month: string) { return useQuery({ queryKey: ['summary', month], queryFn: () => request<{ summary: Summary }>('query($month:String!){summary(month:$month){balance income expense transactionCount categoryCount}}', { month }).then(data => data.summary) }); }
export function useTransactions(filter: Record<string, unknown> = {}, page = 1, pageSize = 10) {
  return useQuery({ queryKey: ['transactions', filter, page, pageSize], queryFn: () => request<{ transactions: TransactionPage }>(`query($filter:TransactionFilter,$page:Int,$pageSize:Int){transactions(filter:$filter,page:$page,pageSize:$pageSize){items{${transactionFields}} total page pageSize totalPages}}`, { filter, page, pageSize }).then(data => data.transactions) });
}
export function useMonths() { return useQuery({ queryKey: ['transactionMonths'], queryFn: () => request<{ transactionMonths: string[] }>('{transactionMonths}').then(data => data.transactionMonths) }); }
export async function refreshFinance() {
  await Promise.all(['categories', 'transactions', 'summary', 'transactionMonths'].map(key => queryClient.invalidateQueries({ queryKey: [key] })));
}
