import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { refreshFinance, request, useCategories, useSummary } from '../api';
import { Asset, CategoryIcon, Empty, ErrorMessage, Loading, QueryError, Tag, useToast } from '../ui';
import { currentMonth } from '../format';
import { CategoryDialog } from '../dialogs';
import type { Category } from '../types';

export function Categories() {
  const categories = useCategories();
  const summary = useSummary(currentMonth());
  const [editing, setEditing] = useState<Category | null | undefined>(undefined);
  const toast = useToast();
  const remove = useMutation({ mutationFn: (id: string) => request('mutation($id:ID!){deleteCategory(id:$id)}', { id }), onSuccess: async () => { await refreshFinance(); toast('Categoria excluída.'); } });
  function deleteCategory(category: Category) {
    if (window.confirm(`Excluir a categoria “${category.title}”? As transações serão preservadas como “Sem categoria”.`)) remove.mutate(category.id);
  }
  const error = categories.error || summary.error;
  const popular = categories.data ? [...categories.data].sort((a, b) => b.transactionCount - a.transactionCount)[0] : undefined;
  return <>
    <header className="page-heading"><div><h1>Categorias</h1><p>Organize suas transações por categorias</p></div><button className="button primary compact" onClick={() => setEditing(null)}><Asset screen="categories" name="imgIconPlus" />Nova categoria</button></header>
    {error ? <QueryError error={error} retry={() => { void categories.refetch(); void summary.refetch(); }} /> : !categories.data || !summary.data ? <Loading /> : <>
      <div className="summary-grid category-stats">
        <section className="panel statistic-card"><Asset screen="categories" name="imgIconTag" /><div><strong>{summary.data.categoryCount}</strong><h2 className="eyebrow">Total de categorias</h2></div></section>
        <section className="panel statistic-card"><Asset screen="categories" name="imgIconArrowUpDown" /><div><strong>{summary.data.transactionCount}</strong><h2 className="eyebrow">Total de transações</h2></div></section>
        <section className="panel statistic-card">{popular && popular.transactionCount > 0 ? <CategoryIcon category={popular} large /> : <Asset screen="categories" name="imgIconUtensils" />}<div><strong className="popular-title">{popular && popular.transactionCount > 0 ? popular.title : '—'}</strong><h2 className="eyebrow">Categoria mais utilizada</h2></div></section>
      </div>
      <ErrorMessage error={remove.error} />
      {categories.data.length ? <div className="category-grid">{categories.data.map(category => <article className="panel category-card" key={category.id}><header><CategoryIcon category={category} /><div className="row-actions"><button className="icon-button" aria-label={`Excluir categoria ${category.title}`} onClick={() => deleteCategory(category)} disabled={remove.isPending}><Asset screen="categories" name="imgIconTrash" /></button><button className="icon-button" aria-label={`Editar categoria ${category.title}`} onClick={() => setEditing(category)} disabled={remove.isPending}><Asset screen="categories" name="imgIconSquarePen" /></button></div></header><div className="category-card-text"><h2>{category.title}</h2><p>{category.description || 'Sem descrição'}</p></div><footer><Tag category={category} /><span>{category.transactionCount} {category.transactionCount === 1 ? 'item' : 'itens'}</span></footer></article>)}</div> : <section className="panel"><Empty title="Nenhuma categoria criada">Clique em Nova categoria para organizar suas transações.</Empty></section>}
    </>}
    {editing !== undefined && <CategoryDialog category={editing ?? undefined} onClose={() => setEditing(undefined)} />}
  </>;
}
