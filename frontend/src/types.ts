export type User = { id: string; name: string; email: string };
export type Color = 'green' | 'blue' | 'purple' | 'pink' | 'red' | 'orange' | 'yellow';
export type Category = { id: string; title: string; description: string; icon: string; color: Color; transactionCount: number; totalAmount: number };
export type Transaction = { id: string; description: string; amount: number; date: string; type: 'INCOME' | 'EXPENSE'; category: Category | null };
export type TransactionPage = { items: Transaction[]; total: number; page: number; pageSize: number; totalPages: number };
export type Summary = { balance: number; income: number; expense: number; transactionCount: number; categoryCount: number };
export type AuthPayload = { token: string; user: User };
