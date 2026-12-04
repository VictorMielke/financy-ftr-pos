import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { categoryFields, request, refreshFinance, transactionFields } from './api';
import { Asset, colorOptions, Dialog, ErrorMessage, Field, iconOptions, Select, useToast } from './ui';
import { parseMoney } from './format';
import type { Category, Color, Transaction } from './types';

export function CategoryDialog({ category, onClose }: { category?: Category; onClose: () => void }) {
  const [title, setTitle] = useState(category?.title ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const [icon, setIcon] = useState(category?.icon ?? 'briefcase-business');
  const [color, setColor] = useState<Color>(category?.color ?? 'green');
  const toast = useToast();
  const mutation = useMutation({
    mutationFn: () => request(category ? `mutation($id:ID!,$input:CategoryInput!){updateCategory(id:$id,input:$input){${categoryFields}}}` : `mutation($input:CategoryInput!){createCategory(input:$input){${categoryFields}}}`, { ...(category ? { id: category.id } : {}), input: { title: title.trim(), description: description.trim(), icon, color } }),
    onSuccess: async () => { await refreshFinance(); toast(category ? 'Categoria atualizada.' : 'Categoria criada.'); onClose(); },
  });
  function submit(event: FormEvent) { event.preventDefault(); mutation.mutate(); }
  return <Dialog title={category ? 'Editar categoria' : 'Nova categoria'} description="Organize suas transações com categorias" screen="category-dialog" onClose={onClose} busy={mutation.isPending}>
    <form onSubmit={submit} className="dialog-form">
      <fieldset disabled={mutation.isPending} className="form-fields">
        <Field label="Título" placeholder="Ex. Alimentação" value={title} onChange={event => setTitle(event.target.value)} required minLength={2} maxLength={100} autoFocus />
        <Field label="Descrição" placeholder="Descrição da categoria" value={description} onChange={event => setDescription(event.target.value)} maxLength={300} hint="Opcional" />
        <fieldset className="option-field"><legend>Ícone</legend><div className="icon-options">{iconOptions.map(([value, asset, label]) => <button key={value} type="button" className={`icon-option ${icon === value ? 'selected' : ''}`} aria-label={`Ícone: ${label}`} aria-pressed={icon === value} onClick={() => setIcon(value)}><Asset screen="category-dialog" name={`imgIcon${asset}`} /></button>)}</div></fieldset>
        <fieldset className="option-field"><legend>Cor</legend><div className="color-options">{colorOptions.map(option => <button key={option.value} type="button" className={`color-option tone-${option.value} ${color === option.value ? 'selected' : ''}`} aria-label={`Cor: ${option.label}`} aria-pressed={color === option.value} onClick={() => setColor(option.value)}><span /></button>)}</div></fieldset>
      </fieldset>
      <ErrorMessage error={mutation.error} />
      <button className="button primary full" disabled={mutation.isPending} type="submit">{mutation.isPending ? 'Salvando…' : 'Salvar'}</button>
    </form>
  </Dialog>;
}

export function TransactionDialog({ transaction, categories, onClose }: { transaction?: Transaction; categories: Category[]; onClose: () => void }) {
  const [description, setDescription] = useState(transaction?.description ?? '');
  const [date, setDate] = useState(transaction?.date ?? '');
  const [amount, setAmount] = useState(transaction ? (transaction.amount / 100).toFixed(2).replace('.', ',') : '');
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>(transaction?.type ?? 'EXPENSE');
  const [categoryId, setCategoryId] = useState(transaction?.category?.id ?? '');
  const [validation, setValidation] = useState('');
  const toast = useToast();
  const mutation = useMutation({
    mutationFn: (cents: number) => request(transaction ? `mutation($id:ID!,$input:TransactionInput!){updateTransaction(id:$id,input:$input){${transactionFields}}}` : `mutation($input:TransactionInput!){createTransaction(input:$input){${transactionFields}}}`, { ...(transaction ? { id: transaction.id } : {}), input: { description: description.trim(), date, amount: cents, type, categoryId: categoryId || null } }),
    onSuccess: async () => { await refreshFinance(); toast(transaction ? 'Transação atualizada.' : 'Transação criada.'); onClose(); },
  });
  function submit(event: FormEvent) {
    event.preventDefault(); setValidation('');
    const cents = parseMoney(amount);
    if (cents === null) { setValidation('Informe um valor maior que zero, com até duas casas decimais.'); return; }
    mutation.mutate(cents);
  }
  return <Dialog title={transaction ? 'Editar transação' : 'Nova transação'} description="Registre sua despesa ou receita" screen="transaction-dialog" onClose={onClose} busy={mutation.isPending}>
    <form onSubmit={submit} className="dialog-form transaction-form">
      <fieldset disabled={mutation.isPending} className="form-fields">
        <div className="transaction-type" role="group" aria-label="Tipo de transação">{(['EXPENSE', 'INCOME'] as const).map(value => <button key={value} type="button" aria-pressed={type === value} className={`${type === value ? 'selected' : ''} ${value === 'INCOME' ? 'income' : 'expense'}`} onClick={() => setType(value)}><Asset screen={value === 'INCOME' && type === value ? 'transactions' : 'transaction-dialog'} name={value === 'INCOME' ? 'imgIconCircleArrowUp' : 'imgIconCircleArrowDown'} />{value === 'EXPENSE' ? 'Despesa' : 'Receita'}</button>)}</div>
        <Field label="Descrição" placeholder="Ex. Almoço no restaurante" value={description} onChange={event => setDescription(event.target.value)} required minLength={2} maxLength={200} autoFocus />
        <div className="form-row"><Field label="Data" type="date" value={date} onChange={event => setDate(event.target.value)} required min="1900-01-01" max="9999-12-31" /><Field label="Valor" inputMode="decimal" placeholder="0,00" icon={<Asset screen="transaction-dialog" name="imgCurrency" />} value={amount} onChange={event => setAmount(event.target.value)} required maxLength={18} /></div>
        <Select label="Categoria" screen="transaction-dialog" value={categoryId} onChange={event => setCategoryId(event.target.value)}><option value="">{categories.length ? 'Sem categoria' : 'Sem categoria — crie uma em Categorias'}</option>{categories.map(category => <option key={category.id} value={category.id}>{category.title}</option>)}</Select>
      </fieldset>
      <ErrorMessage error={validation || mutation.error} />
      <button className="button primary full" disabled={mutation.isPending} type="submit">{mutation.isPending ? 'Salvando…' : 'Salvar'}</button>
    </form>
  </Dialog>;
}
