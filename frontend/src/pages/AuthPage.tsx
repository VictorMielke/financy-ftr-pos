import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { request } from '../api';
import { useAuth } from '../auth';
import { Asset, ErrorMessage, Field, Loading } from '../ui';
import type { AuthPayload } from '../types';

export function AuthPage({ register = false }: { register?: boolean }) {
  const screen = register ? 'register' : 'login';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const { user, pending, signIn } = useAuth();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: () => request<Record<string, AuthPayload>>(register ? 'mutation($input:RegisterInput!){register(input:$input){token user{id name email}}}' : 'mutation($input:LoginInput!){login(input:$input){token user{id name email}}}', { input: { ...(register ? { name: name.trim() } : {}), email: email.trim(), password } }),
    onSuccess: data => { signIn(data[register ? 'register' : 'login'], remember); navigate('/', { replace: true }); },
  });
  function submit(event: FormEvent) { event.preventDefault(); mutation.mutate(); }
  if (pending) return <Loading />;
  if (user) return <Navigate to="/" replace />;
  return <main className="auth-page">
    <Asset screen={screen} name="imgLogo" alt="Financy" />
    <section className="auth-card panel">
      <header className="auth-header"><h1>{register ? 'Criar conta' : 'Fazer login'}</h1><p>{register ? 'Comece a controlar suas finanças ainda hoje' : 'Entre na sua conta para continuar'}</p></header>
      <form onSubmit={submit} className="auth-form">
        <fieldset className="form-fields" disabled={mutation.isPending}>
          {register && <Field label="Nome completo" placeholder="Seu nome completo" icon={<Asset screen={screen} name="imgIconUserRound" />} autoComplete="name" required minLength={2} maxLength={100} value={name} onChange={event => setName(event.target.value)} />}
          <Field label="E-mail" type="email" placeholder="mail@exemplo.com" icon={<Asset screen={screen} name="imgIconMail" />} autoComplete="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} />
          <Field label="Senha" type={showPassword ? 'text' : 'password'} placeholder="Digite sua senha" icon={<Asset screen={screen} name="imgIconLock" />} autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : 1} maxLength={72} value={password} onChange={event => setPassword(event.target.value)} hint={register ? 'A senha deve ter no mínimo 8 caracteres' : undefined}>
            <button className="text-icon" type="button" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}><Asset screen={screen} name="imgIconEyeClosed" /></button>
          </Field>
          {!register && <div className="auth-options"><label className="checkbox"><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} />Lembrar-me</label><button type="button" className="text-link" aria-expanded={recovery} onClick={() => setRecovery(value => !value)}>Recuperar senha</button></div>}
        </fieldset>
        {recovery && <p className="help-note" role="status">A recuperação de senha por e-mail ainda não está disponível nesta versão.</p>}
        <ErrorMessage error={mutation.error} />
        <button className="button primary full" type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Aguarde…' : register ? 'Cadastrar' : 'Entrar'}</button>
        <div className="divider"><span>ou</span></div>
        <div className="auth-alternative"><p>{register ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'}</p><Link className="button secondary full" to={register ? '/' : '/cadastro'}><Asset screen={screen} name={register ? 'imgIconLogIn' : 'imgIconUserRoundPlus'} />{register ? 'Fazer login' : 'Criar conta'}</Link></div>
      </form>
    </section>
  </main>;
}
