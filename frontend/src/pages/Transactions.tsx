import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { refreshFinance, request, useCategories, useMonths, useTransactions } from '../api';
import { Asset, CategoryIcon, Empty, ErrorMessage, Field, Loading, QueryError, Select, Tag, useToast } from '../ui';
import { currentMonth, dateLabel, money, monthLabel } from '../format';
import { TransactionDialog } from '../dialogs';
import type { Transaction } from '../types';

export function Transactions() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [type, setType] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [month, setMonth] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Transaction | null | undefined>(undefined);
  const categories = useCategories();
  const months = useMonths();
  const transactions = useTransactions({ search: debouncedSearch || null, type: type || null, categoryId: categoryId || null, month: month || null }, page);
  const toast = useToast();
  const remove = useMutation({ mutationFn: (id: string) => request('mutation($id:ID!){deleteTransaction(id:$id)}', { id }), onSuccess: async () => { await refreshFinance(); toast('Transação excluída.'); } });
  useEffect(() => { const timer = window.setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 300); return () => window.clearTimeout(timer); }, [search]);
  useEffect(() => { if (transactions.data && page > transactions.data.totalPages) setPage(transactions.data.totalPages); }, [transactions.data, page]);
  function changeFilter(setter: (value: string) => void, value: string) { setter(value); setPage(1); }
  function deleteTransaction(transaction: Transaction) { if (window.confirm(`Excluir a transação “${transaction.description}”?`)) remove.mutate(transaction.id); }
  const periods = [...new Set([currentMonth(), ...(months.data ?? [])])].sort().reverse();
  const result = transactions.data;
  const totalPages = result?.totalPages ?? 1;
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, index) => start + index);
  return <>
    <header className="page-heading"><div><h1>Transações</h1><p>Gerencie todas as suas transações financeiras</p></div><button className="button primary compact" onClick={() => setEditing(null)} disabled={!categories.data}><Asset screen="transactions" name="imgIconPlus" />Nova transação</button></header>
    <section className="panel filters" aria-label="Filtros de transações">
      <Field label="Buscar" placeholder="Buscar por descrição" icon={<Asset screen="transactions" name="imgIconSearch" />} value={search} onChange={event => setSearch(event.target.value)} maxLength={200} />
      <Select label="Tipo" value={type} onChange={event => changeFilter(setType, event.target.value)}><option value="">Todos</option><option value="INCOME">Entrada</option><option value="EXPENSE">Saída</option></Select>
      <Select label="Categoria" value={categoryId} onChange={event => changeFilter(setCategoryId, event.target.value)}><option value="">Todas</option><option value="uncategorized">Sem categoria</option>{categories.data?.map(category => <option value={category.id} key={category.id}>{category.title}</option>)}</Select>
      <Select label="Período" value={month} onChange={event => changeFilter(setMonth, event.target.value)}><option value="">Todos os períodos</option>{periods.map(period => <option value={period} key={period}>{monthLabel(period)}</option>)}</Select>
    </section>
    <ErrorMessage error={remove.error} />
    {transactions.error || categories.error || months.error ? <QueryError error={(transactions.error || categories.error || months.error)!} retry={() => { void transactions.refetch(); void categories.refetch(); void months.refetch(); }} /> : !result ? <Loading /> : <section className="panel transaction-table-panel" aria-label="Lista de transações">
      <div className="table-scroll"><table><thead><tr><th>Descrição</th><th>Data</th><th>Categoria</th><th>Tipo</th><th className="align-right">Valor</th><th>Ações</th></tr></thead><tbody>{result.items.map(transaction => <tr key={transaction.id}>
        <td><div className="transaction-description"><CategoryIcon category={transaction.category} screen="transactions" /><strong>{transaction.description}</strong></div></td>
        <td className="date-cell">{dateLabel(transaction.date)}</td><td><Tag category={transaction.category} /></td>
        <td><span className={`type-label ${transaction.type === 'INCOME' ? 'income' : 'expense'}`}><Asset screen="transactions" name={transaction.type === 'INCOME' ? 'imgIconCircleArrowUp' : 'imgIconCircleArrowDown'} />{transaction.type === 'INCOME' ? 'Entrada' : 'Saída'}</span></td>
        <td className="align-right amount-cell">{transaction.type === 'INCOME' ? '+' : '-'} {money(transaction.amount)}</td>
        <td><div className="row-actions"><button className="icon-button" aria-label={`Excluir transação ${transaction.description}`} onClick={() => deleteTransaction(transaction)} disabled={remove.isPending}><Asset screen="transactions" name="imgIconTrash" /></button><button className="icon-button" aria-label={`Editar transação ${transaction.description}`} onClick={() => setEditing(transaction)} disabled={remove.isPending}><Asset screen="transactions" name="imgIconSquarePen" /></button></div></td>
      </tr>)}</tbody></table></div>
      {result.items.length === 0 && <Empty title={search || type || categoryId || month ? 'Nenhuma transação encontrada' : 'Nenhuma transação ainda'}>{search || type || categoryId || month ? 'Ajuste os filtros para ver outros resultados.' : 'Crie sua primeira transação para acompanhar suas finanças.'}</Empty>}
      <footer className="pagination"><span>{result.total ? `${(page - 1) * result.pageSize + 1} a ${Math.min(page * result.pageSize, result.total)} | ${result.total} resultados` : '0 resultados'}</span><nav aria-label="Paginação"><button className="icon-button" disabled={page === 1} aria-label="Página anterior" onClick={() => setPage(value => value - 1)}><Asset screen="transactions" name="imgIconChevronLeft" /></button>{pages.map(value => <button key={value} className={`page-button ${value === page ? 'active' : ''}`} aria-current={value === page ? 'page' : undefined} aria-label={`Página ${value}`} onClick={() => setPage(value)}>{value}</button>)}<button className="icon-button" disabled={page >= totalPages} aria-label="Próxima página" onClick={() => setPage(value => value + 1)}><Asset screen="transactions" name="imgIconChevronRight" /></button></nav></footer>
    </section>}
    {editing !== undefined && categories.data && <TransactionDialog transaction={editing ?? undefined} categories={categories.data} onClose={() => setEditing(undefined)} />}
  </>;
}
