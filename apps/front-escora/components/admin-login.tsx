'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, LockKeyhole, LogIn } from 'lucide-react'
import Link from 'next/link'
import { useAdminSession } from '@/components/providers/admin-session-provider'

export function AdminLogin() {
  const router = useRouter()
  const { login } = useAdminSession()
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsPending(true)

    // Simulate a brief network delay for realism
    setTimeout(() => {
      const ok = login(email, password)
      setIsPending(false)
      if (ok) {
        router.push('/admin/requests')
      } else {
        setError('Credenciais inválidas. Use admin@escora.demo / escora123.')
      }
    }, 600)
  }

  return (
    <div className="admin-login-wrap max-w-[470px] mx-auto px-0 pt-[38px] pb-[24px] px-[27px] bg-card border border-border rounded-[8px] w-[min(470px,100%)]">
      <div className="login-eyebrow flex items-center gap-[8px] text-[var(--accent)] text-[var(--font-size-eyebrow)] font-[700] tracking-[var(--letter-spacing-wide)]"><LockKeyhole size={15} /> ACESSO DE OPERADOR</div>
      <h1 className="mt-[18px] mb-[10px] text-[41px] tracking-[-2.3px]">Entre na área<br />de operação.</h1>
      <p className="login-description text-[var(--muted-foreground)] text-[var(--font-size-label)] leading-[1.6]">Use o acesso demonstrativo para explorar o painel e o fluxo de solicitações.</p>
      <form className="admin-login-form mt-[20px] flex flex-col gap-[13px]" onSubmit={submit}>
        <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0">
          <span>E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            required
            placeholder="admin@escora.demo"
            className="w-full min-h-[41px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[11px] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
          />
        </label>
        <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0">
          <span>Senha</span>
          <span className="password-wrap relative flex">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              placeholder="Sua senha"
              className="w-full min-h-[41px] px-[10px] py-[10px] pr-[40px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[11px] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute top-0 right-0 w-[38px] h-[41px] grid place-items-center border-0 bg-transparent text-[var(--muted-foreground)]"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </label>
        {error && (
          <div className="form-alert mt-[14px] px-[10px] py-[10px] inline-flex items-center gap-[4px] border border-[color-mix(in_srgb,var(--danger)_38%,transparent)] rounded-[5px] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)] text-[13px] leading-[1.5] items-start gap-[8px]" role="alert">
            {error}
          </div>
        )}
        <div className="demo-credentials px-[11px] py-[12px] flex flex-col gap-[4px] border border-[var(--border)] dashed rounded-[5px] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">
          <strong className="text-[var(--foreground)] text-[var(--font-size-eyebrow)] mb-[2px]">Credenciais de demonstração</strong>
          <span>admin@escora.demo</span>
          <span>Senha: escora123</span>
        </div>
        <button
          className="button button-primary login-submit w-full min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[var(--font-size-label)] font-bold rounded-[5px] border-transparent bg-accent text-background hover:-translate-y-[1px] transition-transform duration-166 disabled:cursor-not-allowed disabled:opacity-45"
          disabled={isPending}
        >
          {isPending ? 'Entrando…' : 'Entrar'} <LogIn size={16} />
        </button>
      </form>
      <div className="login-warning mt-[15px] px-[10px] py-[10px] flex items-start gap-[8px] rounded-[5px] bg-[var(--surface-raised)] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)] leading-[1.55] items-center gap-[8px]"><LockKeyhole size={15} /><span>Login apenas visual, sem autenticação real. Não use dados pessoais ou confidenciais.</span></div>
      <Link className="login-return inline-block mt-[15px] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)] hover:text-[var(--foreground)]" href="/">
        Voltar ao portal do cliente
      </Link>
    </div>
  )
}
