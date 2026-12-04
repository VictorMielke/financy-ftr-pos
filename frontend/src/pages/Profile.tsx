import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { queryClient, request } from '../api';
import { useAuth } from '../auth';
import { initials } from '../format';
import { Asset, ErrorMessage, Field, useToast } from '../ui';
import type { User } from '../types';

export function Profile() {
  const { user, token, signOut } = useAuth();
  const [name, setName] = useState(user!.name);
  const toast = useToast();
  const mutation = useMutation({ mutationFn: () => request<{ updateProfile: User }>('mutation($name:String!){updateProfile(name:$name){id name email}}', { name: name.trim() }), onSuccess: data => { queryClient.setQueryData(['me', token], data.updateProfile); setName(data.updateProfile.name); toast('Perfil atualizado.'); } });
  function submit(event: FormEvent) { event.preventDefault(); mutation.mutate(); }
  return <section className="panel profile-card"><header className="profile-header"><span className="avatar big">{initials(user!.name)}</span><div><h1>{user!.name}</h1><p>{user!.email}</p></div></header><hr /><form onSubmit={submit} className="profile-form"><fieldset className="form-fields" disabled={mutation.isPending}><Field label="Nome completo" icon={<Asset screen="profile" name="imgIconUserRound" />} value={name} onChange={event => setName(event.target.value)} autoComplete="name" required minLength={2} maxLength={100} /><Field label="E-mail" icon={<Asset screen="profile" name="imgIconMail" />} value={user!.email} disabled hint="O e-mail não pode ser alterado" /></fieldset><ErrorMessage error={mutation.error} /><div className="profile-actions"><button type="submit" className="button primary full" disabled={mutation.isPending}>{mutation.isPending ? 'Salvando…' : 'Salvar alterações'}</button><button type="button" className="button secondary full" onClick={signOut} disabled={mutation.isPending}><Asset screen="profile" name="imgIconLogOut" />Sair da conta</button></div></form></section>;
}
