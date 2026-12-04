import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCategories, useSummary, useTransactions } from '../api';
import { Asset, CategoryIcon, Empty, Loading, QueryError, Tag } from '../ui';
import { currentMonth, dateLabel, money } from '../format';
import { TransactionDialog } from '../dialogs';

export function Dashboard() {
  const summary = useSummary(currentMonth());
  const transactions = useTransactions({}, 1, 5);
  const categories = useCategories();
  const [open, setOpen] = useState(false);
  const failed = summary.error || transactions.error || categories.error;
  if (failed) return <QueryError error={failed} retry={() => { void summary.refetch(); void transactions.refetch(); void categories.refetch(); }} />;
  if (!summary.data || !transactions.data || !categories.data) return <Loading />;
  const popular = [...categories.data].sort((a, b) => b.transactionCount - a.transactionCount || a.title.localeCompare(b.title)).slice(0, 5);
  return <>
    <h1 className="sr-only">Dashboard</h1>
    <div className="summary-grid">{[{ label: 'Saldo total', icon: 'imgIconWallet', value: summary.data.balance }, { label: 'Receitas do mês', icon: 'imgIconCircleArrowUp', value: summary.data.income }, { label: 'Despesas do mês', icon: 'imgIconCircleArrowDown', value: summary.data.expense }].map(card => <section className="panel balance-card" key={card.label}><h2 className="eyebrow"><Asset screen="dashboard" name={card.icon} />{card.label}</h2><strong>{money(card.value)}</strong></section>)}</div>
    <div className="dashboard-grid">
      <section className="panel recent-panel"><header className="panel-header"><h2 className="eyebrow">Transações recentes</h2><Link to="/transacoes" className="text-link">Ver todas<Asset screen="dashboard" name="imgIconChevronRight" /></Link></header>
        {transactions.data.items.length ? <ul className="recent-list">{transactions.data.items.map(transaction => <li className="recent-row" key={transaction.id}><div className="transaction-description"><CategoryIcon category={transaction.category} screen="dashboard" /><div><strong>{transaction.description}</strong><span>{dateLabel(transaction.date)}</span></div></div><div className="recent-tag"><Tag category={transaction.category} /></div><div className="recent-amount"><strong>{transaction.type === 'INCOME' ? '+' : '-'} {money(transaction.amount)}</strong><Asset screen="dashboard" name={transaction.type === 'INCOME' ? 'imgIconCircleArrowUp1' : 'imgIconCircleArrowDown1'} /></div></li>)}</ul> : <Empty title="Nenhuma transação ainda">Registre sua primeira receita ou despesa.</Empty>}
        <button className="new-transaction" onClick={() => setOpen(true)}><Asset screen="dashboard" name="imgIconPlus" />Nova transação</button>
      </section>
      <section className="panel dashboard-categories"><header className="panel-header"><h2 className="eyebrow">Categorias</h2><Link to="/categorias" className="text-link">Gerenciar<Asset screen="dashboard" name="imgIconChevronRight" /></Link></header>
        {popular.length ? <ul className="category-summary-list">{popular.map(category => <li key={category.id}><Tag category={category} /><span>{category.transactionCount} {category.transactionCount === 1 ? 'item' : 'itens'}</span><strong>{money(category.totalAmount)}</strong></li>)}</ul> : <Empty title="Organize suas finanças">Crie suas categorias para começar.</Empty>}
      </section>
    </div>
    {open && <TransactionDialog categories={categories.data} onClose={() => setOpen(false)} />}
  </>;
}
