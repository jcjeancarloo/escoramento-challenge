'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, Clock3, LockKeyhole, Search, X } from 'lucide-react'
import { useTrackRequest } from '@/lib/queries/customer'
import type { TrackResponse } from '@escoramento/contracts'

const statusCopy: Record<TrackResponse['status'], { label: string; detail: string }> = {
  PENDING: { label: 'Aguardando análise', detail: 'Sua solicitação foi recebida e aguarda análise.' },
  UNDER_REVIEW: { label: 'Em análise', detail: 'A equipe está analisando sua solicitação.' },
  APPROVED: { label: 'Aprovada', detail: 'A solicitação foi aprovada.' },
  CANCELLED: { label: 'Cancelada', detail: 'A solicitação foi cancelada.' },
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function statusClasses(status: string) {
  const base = 'min-h-[24px] px-[8px] inline-flex items-center border rounded-full whitespace-nowrap text-[var(--font-size-eyebrow)] font-[650] border-border'
  switch (status) {
    case 'PENDING':
      return `${base} border-[color-mix(in_srgb,_var(--accent)_55%_transparent)] text-[var(--accent)]`
    case 'UNDER_REVIEW':
    case 'APPROVED':
      return `${base} border-[color-mix(in_srgb,_var(--success)_55%_transparent)] text-[var(--success)]`
    case 'CANCELLED':
      return `${base} text-[var(--muted-foreground)]`
    default:
      return `${base} text-[var(--muted-foreground)]`
  }
}

export function TrackingResult({ request }: { request: TrackResponse }) {
  return (
    <section
      className="tracking-result bg-card border border-border rounded-[9px] result-enter p-5"
      aria-live="polite"
      style={{ animation: 'none' }}
    >
      <div className="result-heading flex items-start justify-between gap-[10px]">
        <div className="flex flex-col">
          <span className="eyebrow flex items-center gap-[9px] text-[var(--muted-foreground)] text-[max(11px,1em)] font-[700] leading-[1.4] tracking-[1.25px]">RESULTADO DA CONSULTA</span>
          <h2 className="font-mono text-[15px]">{request.protocol}</h2>
        </div>
        <span className={statusClasses(request.status)}>{statusCopy[request.status].label}</span>
      </div>
      <p className="result-description mt-[17px] text-[var(--muted-foreground)] text-[11px] leading-[1.7]">{statusCopy[request.status].detail}</p>
      <div className="result-meta flex flex-col gap-[5px] py-[11px] border-t border-b border-border text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">
        <span>Criada em <strong className="text-[var(--foreground)] font-[600]">{formatDate(request.createdAt)}</strong></span>
        <span>Atualizada em <strong className="text-[var(--foreground)] font-[600]">{formatDate(request.updatedAt)}</strong></span>
      </div>
    </section>
  )
}

export function CustomerTracking() {
  const [id, setId] = useState('')
  const [token, setToken] = useState('')
  const [attempted, setAttempted] = useState(false)

  const trackRequest = useTrackRequest()

  const isLoading = trackRequest.isPending
  const error = trackRequest.error
  const request = trackRequest.data

  function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!id || !token) return
    setAttempted(true)
    trackRequest.mutate({ protocol: id, token: token })
  }

  return (
    <div className="customer-page track-page w-[min(1040px,calc(100%-52px))] mx-auto px-0 pb-[82px] pt-[32px]">
      <Link
        className="back-link inline-flex items-center gap-[8px] text-[var(--muted-foreground)] text-[11px] font-[600] hover:text-[var(--foreground)]"
        href="/"
      >
        <ArrowLeft size={15} /> Voltar ao início
      </Link>
      <div className="page-intro mb-[32px] mt-[32px]">
        <div className="eyebrow flex items-center gap-[9px] text-[var(--muted-foreground)] text-[max(11px,1em)] font-[700] leading-[1.4] tracking-[1.25px]"><span /> ACOMPANHAMENTO</div>
        <h1 className="mt-[15px] mb-[12px] text-[clamp(43px,6.2vw,64px)] tracking-[-3.6px]">Onde está<br />seu pedido?</h1>
        <p className="max-w-[470px] text-[var(--muted-foreground)] text-[13px] leading-[1.65]">Use o protocolo e o token apresentados na confirmação.</p>
      </div>
      <div className="tracking-grid grid grid-cols-[minmax(300px,390px)_minmax(0,1fr)] items-start gap-[18px]">
        <form className="tracking-form bg-card border border-border rounded-[9px] p-[22px]" onSubmit={lookup}>
          <div className="tracking-form-icon w-[36px] h-[36px]"><Search size={19} /></div>
          <h2 className="text-[16px]">Consultar solicitação</h2>
          <p className="mt-[5px] text-[var(--muted-foreground)] text-[var(--font-size-label)]">Não é necessário criar uma conta.</p>
          <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0 mt-[14px]">
            <span>Número da solicitação</span>
            <input
              required
              value={id}
              onChange={(event) => setId(event.target.value)}
              placeholder="Ex.: ESC-2026-8K4P2M"
              autoComplete="off"
              className="w-full min-h-[41px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[11px] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
            />
          </label>
          <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0 mt-[14px]">
            <span>Token de acompanhamento</span>
            <input
              required
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Cole o token recebido"
              autoComplete="off"
              className="w-full min-h-[41px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[11px] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
            />
          </label>
          {attempted && error && !request && (
            <div className="form-alert mt-[14px] px-[10px] py-[10px] inline-flex items-center gap-[4px] border border-[color-mix(in_srgb,var(--danger)_38%,transparent)] rounded-[5px] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)] text-[13px] leading-[1.5] flex items-start gap-[8px]" role="alert">
              <X size={15} /> Não foi possível localizar o pedido com essas credenciais.
            </div>
          )}
          {attempted && isLoading && !request && (
            <div className="form-alert mt-[14px] px-[10px] py-[10px] inline-flex items-center gap-[4px] border border-[color-mix(in_srgb,var(--danger)_38%,transparent)] rounded-[5px] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)] text-[13px] leading-[1.5]" role="alert">
              <ArrowRight size={14} /> Consultando pedido…
            </div>
          )}
          <button
            type="submit"
            className="button button-primary tracking-submit w-full mt-[17px] min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[var(--font-size-label)] font-bold rounded-[5px] border-transparent bg-accent text-background hover:-translate-y-[1px] transition-transform duration-166 disabled:cursor-not-allowed disabled:opacity-45"
            disabled={isLoading}
          >
            Consultar pedido <ArrowRight size={15} />
          </button>
          <div className="privacy-note mt-[17px] px-[10px] py-[10px] flex items-start gap-[8px] rounded-[5px] bg-[var(--surface-raised)] text-[var(--muted-foreground)] text-[12px] leading-[1.5] items-center gap-[8px]">
            <LockKeyhole size={14} /> O token fica disponível somente nesta aba.
          </div>
        </form>
        {attempted && request ? (
          <TrackingResult request={request} />
        ) : (
          <aside className="tracking-help p-[20px] p-[6px]">
            <span className="help-icon w-[34px] h-[34px] grid place-items-center rounded-[7px] bg-[var(--surface-raised)] text-[var(--accent)] mb-[13px]"><Clock3 size={18} /></span>
            <h3 className="text-[13px]">Credenciais do pedido</h3>
            <p className="max-w-[300px] mt-[8px] text-[var(--muted-foreground)] text-[var(--font-size-label)] leading-[1.65]">O protocolo e o token são exibidos uma única vez na confirmação. Sem eles, o pedido não pode ser consultado.</p>
            <Link className="text-action inline-flex items-center gap-[7px] text-[var(--foreground)] text-[var(--font-size-label)] font-bold" href="/customer/new">
              Criar solicitação <ArrowRight size={14} />
            </Link>
          </aside>
        )}
      </div>
    </div>
  )
}
