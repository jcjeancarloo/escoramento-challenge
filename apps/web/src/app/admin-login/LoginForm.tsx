'use client';

import { useState, FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { Eye, EyeOff, LockKeyhole, LogIn } from 'lucide-react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';

export default function LoginForm() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') ?? '/admin/requests';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const _response = await api.adminLogin(email, password);
      // Token is stored in localStorage by api.adminLogin
      window.location.href = redirect;
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || 'Não foi possível entrar. Confira as credenciais.');
      } else {
        setError('Erro inesperado. Tente novamente.');
      }
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-wrap">
      <div className="login-eyebrow">
        <LockKeyhole size={15} /> ACESSO DE OPERADOR
      </div>
      <h1>Entre na área<br />de operação.</h1>
      <p className="login-description">Use suas credenciais para acessar o painel administrativo.</p>
      <form className="admin-login-form" onSubmit={submit}>
        <label className="field">
          <span>E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            required
            placeholder="admin@escoramento.local"
            disabled={loading}
          />
        </label>
        <label className="field">
          <span>Senha</span>
          <span className="password-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              placeholder="Sua senha"
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              disabled={loading}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </label>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <button className="button button-primary login-submit" type="submit" disabled={loading}>
          {loading ? 'Entrando…' : 'Entrar'}
          <LogIn size={16} />
        </button>
      </form>
      <Link className="login-return" href="/">Voltar ao portal do cliente</Link>
    </div>
  );
}