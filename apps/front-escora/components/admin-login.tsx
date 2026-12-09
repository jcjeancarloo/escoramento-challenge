'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, LockKeyhole, LogIn } from 'lucide-react'
import Link from 'next/link'
import { useDemoStore } from '@/components/demo-store'

export function AdminLogin() {
  const router = useRouter()
  const { signIn } = useDemoStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    const accepted = signIn(email, password)
    if (accepted) {
      setError('')
      router.push('/admin/requests')
      return
    }
    setError('Não foi possível entrar. Confira as credenciais de demonstração.')
    setLoading(false)
  }

  return <div className="admin-login-wrap"><div className="login-eyebrow"><LockKeyhole size={15} /> ACESSO DE OPERADOR</div><h1>Entre na área<br />de operação.</h1><p className="login-description">Use o acesso demonstrativo para explorar o painel e o fluxo de solicitações.</p>
    <form className="admin-login-form" onSubmit={submit}>
      <label className="field"><span>E-mail</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" required placeholder="admin@escora.demo" /></label>
      <label className="field"><span>Senha</span><span className="password-wrap"><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required placeholder="Sua senha" /><button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>
      {error && <div className="form-alert" role="alert">{error}</div>}
      <div className="demo-credentials"><strong>Credenciais de demonstração</strong><span>admin@escora.demo</span><span>Senha: escora123</span></div>
      <button className="button button-primary login-submit" disabled={loading}>{loading ? 'Entrando…' : 'Entrar'} <LogIn size={16} /></button>
    </form>
    <div className="login-warning"><LockKeyhole size={15} /><span>Login apenas visual, sem autenticação real. Não use dados pessoais ou confidenciais.</span></div>
    <Link className="login-return" href="/">Voltar ao portal do cliente</Link>
  </div>
}
