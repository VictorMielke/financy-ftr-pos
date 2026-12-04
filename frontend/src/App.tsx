import { Link, NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import { Asset, Loading, QueryError } from './ui';
import { initials } from './format';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';
import { Transactions } from './pages/Transactions';
import { Categories } from './pages/Categories';
import { Profile } from './pages/Profile';

function Layout() {
  const { user, pending, token, error, retry } = useAuth();
  const location = useLocation();
  if (pending) return <Loading />;
  if (!token) return location.pathname === '/' ? <AuthPage /> : <Navigate to="/" replace />;
  if (error) return <QueryError error={error} retry={retry} />;
  if (!user) return <Loading />;
  const screen = location.pathname === '/categorias' ? 'categories' : location.pathname === '/transacoes' ? 'transactions' : location.pathname === '/perfil' ? 'profile' : 'dashboard';
  return <><a className="skip-link" href="#main">Pular para o conteúdo</a><header className="navbar"><div className="navbar-inner"><Link to="/" aria-label="Financy, início"><Asset screen={screen} name="imgLogo" alt="Financy" /></Link><nav aria-label="Navegação principal"><NavLink to="/" end>Dashboard</NavLink><NavLink to="/transacoes">Transações</NavLink><NavLink to="/categorias">Categorias</NavLink></nav><Link className="avatar" to="/perfil" aria-label="Meu perfil" aria-current={screen === 'profile' ? 'page' : undefined}>{initials(user.name)}</Link></div></header><main id="main" className={`app-main ${screen}`}><Outlet /></main></>;
}
export function App() {
  return <Routes><Route path="/cadastro" element={<AuthPage register />} /><Route element={<Layout />}><Route index element={<Dashboard />} /><Route path="transacoes" element={<Transactions />} /><Route path="categorias" element={<Categories />} /><Route path="perfil" element={<Profile />} /></Route><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
}
