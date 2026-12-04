import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryClient, readToken, request, setToken } from './api';
import type { AuthPayload, User } from './types';

type Auth = { user: User | null; pending: boolean; token: string | null; error: Error | null; signIn: (payload: AuthPayload, remember?: boolean) => void; signOut: () => void; retry: () => void };
const AuthContext = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, updateToken] = useState(readToken);
  const me = useQuery({ queryKey: ['me', token], queryFn: () => request<{ me: User }>('{me{id name email}}').then(data => data.me), enabled: !!token, retry: false });
  function signOut() { setToken(null); updateToken(null); queryClient.clear(); }
  function signIn(payload: AuthPayload, remember = false) {
    queryClient.clear(); setToken(payload.token, remember);
    queryClient.setQueryData(['me', payload.token], payload.user); updateToken(payload.token);
  }
  useEffect(() => {
    const storage = () => { updateToken(readToken()); queryClient.clear(); };
    window.addEventListener('financy:signout', signOut); window.addEventListener('storage', storage);
    return () => { window.removeEventListener('financy:signout', signOut); window.removeEventListener('storage', storage); };
  }, []);
  return <AuthContext.Provider value={{ token, user: me.data ?? null, pending: !!token && me.isPending, error: me.error, signIn, signOut, retry: () => { void me.refetch(); } }}>{children}</AuthContext.Provider>;
}
export function useAuth() { const auth = useContext(AuthContext); if (!auth) throw new Error('AuthProvider ausente.'); return auth; }
