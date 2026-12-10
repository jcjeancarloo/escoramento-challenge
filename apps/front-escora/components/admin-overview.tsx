'use client'

import Link from 'next/link'
import { ArrowRight, ClipboardList, Clock3, CheckCircle2 } from 'lucide-react'
import { useAdminStats } from '@/lib/queries/admin'
import { AdminGuard } from '@/components/admin-guard'

const emptyStats = { total: 0, PENDING: 0, UNDER_REVIEW: 0, APPROVED: 0, CANCELLED: 0 }

export function AdminOverview() {
  const { data: stats, isLoading, error } = useAdminStats()

  const summary = stats ?? emptyStats

  return (
    <AdminGuard>
      <section className="admin-overview-page">
        <div className="admin-page-heading flex items-end justify-between gap-[15px] mb-[18px]">
          <div className="flex flex-col">
            <div className="eyebrow flex items-center gap-[9px] text-[var(--muted-foreground)] text-[max(11px,1em)] font-[700] leading-[1.4] tracking-[1.25px]"><span /> CENTRAL DE OPERAÇÃO</div>
            <h1 className="mt-[9px] mb-[5px] text-[31px] leading-[1.1] tracking-[-1.6px] font-sans text-wrap-balance">Visão geral</h1>
            <p className="text-[var(--muted-foreground)] text-[var(--font-size-label)]">Resumo das solicitações recebidas.</p>
          </div>
        </div>
        <div className="admin-metrics grid grid-cols-[repeat(4,minmax(0,1fr))] gap-[9px] mb-[18px]">
          <article className="min-h-[87px] px-[12px] py-[12px] flex flex-col gap-[3px] border border-border rounded-[6px] bg-[var(--surface)]">
            <span className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">Total de solicitações</span>
            <strong className="font-mono text-[21px]">{isLoading ? '–' : summary.total}</strong>
            <small className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">recebidas</small>
          </article>
          <article className="min-h-[87px] px-[12px] py-[12px] flex flex-col gap-[3px] border border-border rounded-[6px] bg-[var(--surface)]">
            <span className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">Aguardando</span>
            <strong className="font-mono text-[21px]">{isLoading ? '–' : summary.PENDING}</strong>
            <small className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">análise necessária</small>
          </article>
          <article className="min-h-[87px] px-[12px] py-[12px] flex flex-col gap-[3px] border border-border rounded-[6px] bg-[var(--surface)]">
            <span className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">Em análise</span>
            <strong className="font-mono text-[21px]">{isLoading ? '–' : summary.UNDER_REVIEW}</strong>
            <small className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">em andamento</small>
          </article>
          <article className="min-h-[87px] px-[12px] py-[12px] flex flex-col gap-[3px] border border-border rounded-[6px] bg-[var(--surface)]">
            <span className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">Concluídas</span>
            <strong className="font-mono text-[21px]">{isLoading ? '–' : summary.APPROVED + summary.CANCELLED}</strong>
            <small className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">estados finais</small>
          </article>
        </div>
        {error && (
          <div className="form-alert mt-[14px] px-[10px] py-[10px] inline-flex items-center gap-[4px] border border-[color-mix(in_srgb,var(--danger)_38%,transparent)] rounded-[5px] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)] text-[13px] leading-[1.5] items-start gap-[8px]" role="alert">
            Não foi possível carregar o resumo. Tente novamente.
          </div>
        )}
        <Link className="overview-link surface min-h-[82px] px-[16px] flex items-center gap-[13px] bg-[var(--surface)] border border-border rounded-[9px] hover:border-[var(--accent)] transition-transform duration-166" href="/admin/requests">
          <span className="overview-link-icon w-[42px] h-[42px] flex-none grid place-items-center rounded-[7px] bg-[var(--surface-raised)] text-[var(--accent)]"><ClipboardList size={19} /></span>
          <span className="flex-1 flex flex-col gap-[4px]">
            <strong className="text-[14px]">Abrir solicitações</strong>
            <small className="text-[var(--muted-foreground)] text-[12px]">Pesquise, filtre e acompanhe os pedidos recebidos.</small>
          </span>
          <ArrowRight size={17} className="text-[var(--muted-foreground)]" />
        </Link>
        <div className="overview-note mt-[16px] flex items-center gap-[9px] text-[var(--muted-foreground)] text-[12px] items-center gap-[9px]"><Clock3 size={16} className="text-[var(--accent)]" /><span>Os dados administrativos vêm do servidor e exigem sessão ativa.</span><CheckCircle2 size={16} className="ml-auto text-[var(--success)]" /></div>
      </section>
    </AdminGuard>
  )
}
