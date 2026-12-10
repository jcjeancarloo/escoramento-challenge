'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, LockKeyhole, LogIn } from 'lucide-react'
import Link from 'next/link'
import { useAdminLogin } from '@/lib/queries/admin'
import { adminLoginSchema } from '@/lib/validations'
import type { AdminLoginFormData } from '@/lib/validations'

export function AdminLogin() {
  const router = useRouter()
  const { mutateAsync: login, isPending, error } = useAdminLogin()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginFormData>({
    resolver: zodResolver(adminLoginSchema),
    mode: 'onChange',
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    handleSubmit(async (data) => {
      try {
        await login(data)
        router.push('/admin/requests')
      } catch {
        // login error surfaced via mutation `error`
      }
    })(event)
  }

  const rootError =
    error?.message ??
    (errors as unknown as { root?: { message?: string } }).root?.message

  return (
    <div className="admin-login-wrap max-w-[470px] mx-auto px-0 pt-[38px] pb-[24px] px-[27px] bg-card border border-border rounded-[8px] w-[min(470px,100%)]">
      <div className="login-eyebrow flex items-center gap-[8px] text-[var(--accent)] text-[8px] font-[700] tracking-[1px]"><LockKeyhole size={15} /> ACESSO DE OPERADOR</div>
      <h1 className="mt-[18px] mb-[10px] text-[41px] tracking-[-2.3px]">Entre na área<br />de operação.</h1>
      <p className="login-description text-[var(--muted-foreground)] text-[10px] leading-[1.6]">Use o acesso demonstrativo para explorar o painel e o fluxo de solicitações.</p>
      <form className="admin-login-form mt-[20px] flex flex-col gap-[13px]" onSubmit={submit}>
        <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0">
          <span>E-mail</span>
          <input
            type="email"
            {...register('email')}
            autoComplete="username"
            required
            placeholder="admin@escora.demo"
            className="w-full min-h-[41px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[11px] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
          />
          {errors.email && (
            <small role="alert" className="inline-flex items-center gap-[4px] text-[var(--danger)] text-[12px] font-[500]">
              {errors.email.message}
            </small>
          )}
        </label>
        <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0">
          <span>Senha</span>
          <span className="password-wrap relative flex">
            <input
              type={showPassword ? 'text' : 'password'}
              {...register('password')}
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
          {errors.password && (
            <small role="alert" className="inline-flex items-center gap-[4px] text-[var(--danger)] text-[12px] font-[500]">
              {errors.password.message}
            </small>
          )}
        </label>
        {rootError && (
          <div className="form-alert mt-[14px] px-[10px] py-[10px] inline-flex items-center gap-[4px] border border-[color-mix(in_srgb,var(--danger)_38%,transparent)] rounded-[5px] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)] text-[13px] leading-[1.5] items-start gap-[8px]" role="alert">
            {rootError}
          </div>
        )}
        <div className="demo-credentials px-[11px] py-[12px] flex flex-col gap-[4px] border border-[var(--border)] dashed rounded-[5px] text-[var(--muted-foreground)] text-[9px]">
          <strong className="text-[var(--foreground)] text-[9px] mb-[2px]">Credenciais de demonstração</strong>
          <span>admin@escora.demo</span>
          <span>Senha: escora123</span>
        </div>
        <button
          className="button button-primary login-submit w-full min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[10px] font-bold rounded-[5px] border-transparent bg-accent text-background hover:-translate-y-[1px] transition-transform duration-166 disabled:cursor-not-allowed disabled:opacity-45"
          disabled={isPending}
        >
          {isPending ? 'Entrando…' : 'Entrar'} <LogIn size={16} />
        </button>
      </form>
      <div className="login-warning mt-[15px] px-[10px] py-[10px] flex items-start gap-[8px] rounded-[5px] bg-[var(--surface-raised)] text-[var(--muted-foreground)] text-[9px] leading-[1.55] items-center gap-[8px]"><LockKeyhole size={15} /><span>Login apenas visual, sem autenticação real. Não use dados pessoais ou confidenciais.</span></div>
      <Link className="login-return inline-block mt-[15px] text-[var(--muted-foreground)] text-[9px] hover:text-[var(--foreground)]" href="/">
        Voltar ao portal do cliente
      </Link>
    </div>
  )
}
