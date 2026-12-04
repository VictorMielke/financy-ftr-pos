import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import assets from './assets.json';
import type { Category, Color } from './types';

type AssetData = { src: string; width: number; height: number };
const assetMap = assets as Record<string, Record<string, AssetData>>;
export function Asset({ screen, name, alt = '', className = '' }: { screen: string; name: string; alt?: string; className?: string }) {
  const asset = assetMap[screen]?.[name];
  if (!asset) throw new Error(`Asset ausente: ${screen}/${name}`);
  return <img src={asset.src} width={asset.width} height={asset.height} alt={alt} className={`asset ${className}`} draggable={false} />;
}
export const iconOptions = [
  ['briefcase-business', 'BriefcaseBusiness', 'Trabalho'], ['car-front', 'CarFront', 'Transporte'], ['heart-pulse', 'HeartPulse', 'Saúde'], ['piggy-bank', 'PiggyBank', 'Investimento'],
  ['shopping-cart', 'ShoppingCart', 'Mercado'], ['ticket', 'Ticket', 'Entretenimento'], ['tool-case', 'ToolCase', 'Utilidades'], ['utensils', 'Utensils', 'Alimentação'],
  ['paw-print', 'PawPrint', 'Animais'], ['house', 'House', 'Casa'], ['gift', 'Gift', 'Presentes'], ['dumbbell', 'Dumbbell', 'Academia'],
  ['book-open', 'BookOpen', 'Educação'], ['baggage-claim', 'BaggageClaim', 'Viagem'], ['mailbox', 'Mailbox', 'Correspondência'], ['receipt-text', 'ReceiptText', 'Contas'],
] as const;
export const colorOptions: { value: Color; label: string }[] = [
  { value: 'green', label: 'Verde' }, { value: 'blue', label: 'Azul' }, { value: 'purple', label: 'Roxo' }, { value: 'pink', label: 'Rosa' }, { value: 'red', label: 'Vermelho' }, { value: 'orange', label: 'Laranja' }, { value: 'yellow', label: 'Amarelo' },
];
const originalColors: Record<string, Color> = { 'briefcase-business': 'green', 'car-front': 'purple', 'heart-pulse': 'red', 'piggy-bank': 'green', 'shopping-cart': 'orange', ticket: 'pink', 'tool-case': 'yellow', utensils: 'blue' };
export function CategoryIcon({ category, screen = 'categories', large = false }: { category: Pick<Category, 'icon' | 'color'> | null; screen?: string; large?: boolean }) {
  const icon = iconOptions.find(option => option[0] === category?.icon) ?? iconOptions[15];
  const name = `imgIcon${icon[1]}${screen === 'categories' && category?.icon === 'utensils' && !large ? '1' : ''}`;
  const original = assetMap[screen]?.[name];
  const useOriginal = original && category && category.color === originalColors[category.icon] && original.width === (large ? 24 : 16);
  const dynamicSource = assetMap['category-dialog'][`imgIcon${icon[1]}`];
  return <span className={`category-icon tone-${category?.color ?? 'neutral'} ${large ? 'large' : ''}`}>
    {useOriginal ? <Asset screen={screen} name={name} /> : <span className="dynamic-icon" style={{ maskImage: `url(${dynamicSource.src})`, WebkitMaskImage: `url(${dynamicSource.src})` } as CSSProperties} />}
  </span>;
}
export function Tag({ category }: { category: Pick<Category, 'title' | 'color'> | null }) { return <span className={`tag tone-${category?.color ?? 'neutral'}`}>{category?.title ?? 'Sem categoria'}</span>; }

export function Field({ label, icon, hint, children, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; icon?: ReactNode; hint?: string; children?: ReactNode; className?: string }) {
  const id = useId();
  return <div className={`field ${className}`}><label htmlFor={id}>{label}</label><div className={`input-wrap ${props.disabled ? 'disabled' : ''}`}>{icon}<input id={id} data-autofocus={props.autoFocus || undefined} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />{children}</div>{hint && <small id={`${id}-hint`}>{hint}</small>}</div>;
}
export function Select({ label, children, screen = 'transactions', ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; children: ReactNode; screen?: string }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label><div className="select-wrap"><select id={id} {...props}>{children}</select><Asset screen={screen} name="imgIconChevronDown" /></div></div>;
}
export function ErrorMessage({ error }: { error: unknown }) { return error ? <div className="error-message" role="alert">{error instanceof Error ? error.message : String(error)}</div> : null; }
export function Loading() { return <div className="loading" role="status"><span className="spinner" />Carregando…</div>; }
export function Empty({ title, children }: { title: string; children?: ReactNode }) { return <div className="empty"><strong>{title}</strong>{children && <p>{children}</p>}</div>; }
export function QueryError({ error, retry }: { error: Error; retry: () => void }) { return <div className="query-error"><ErrorMessage error={error} /><button className="button secondary" onClick={retry}>Tentar novamente</button></div>; }
export function Dialog({ title, description, screen, children, onClose, busy = false }: { title: string; description: string; screen: string; children: ReactNode; onClose: () => void; busy?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef(document.activeElement as HTMLElement | null);
  const id = useId();
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => { element.close(); opener.current?.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={dialog} className="dialog" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }} onClick={event => { if (!busy && event.target === event.currentTarget) { const box = event.currentTarget.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose(); } }}>
    <header className="dialog-header"><div><h2 id={`${id}-title`}>{title}</h2><p id={`${id}-description`}>{description}</p></div><button className="icon-button" aria-label="Fechar" onClick={onClose} disabled={busy}><Asset screen={screen} name="imgIconX" /></button></header>{children}
  </dialog>;
}

const ToastContext = createContext<(message: string) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  useEffect(() => { if (!message) return; const timer = window.setTimeout(() => setMessage(''), 4000); return () => window.clearTimeout(timer); }, [message]);
  return <ToastContext.Provider value={setMessage}>{children}<div className={`toast ${message ? 'visible' : ''}`} role="status" aria-live="polite">{message}</div></ToastContext.Provider>;
}
export const useToast = () => useContext(ToastContext);
