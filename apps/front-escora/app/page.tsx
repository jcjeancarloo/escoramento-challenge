import Link from 'next/link'
import { ArrowRight, ClipboardList, HardHat, LockKeyhole, Search } from 'lucide-react'
import { CustomerShell } from '@/components/app-shells'

export default function HomePage() {
  return (
    <CustomerShell>
      <section className="customer-home w-[min(760px,calc(100%-44px))] mx-auto px-0 pt-[clamp(65px,10vh,118px)] pb-[74px]">
        <div className="home-kicker flex items-center gap-[9px] text-[var(--muted-foreground)] text-[max(11px,1em)] font-[700] leading-[1.4] tracking-[1.25px]">
          <span className="brand-mark w-[27px] h-[27px] grid place-items-center rounded-[6px] bg-[var(--border)]"><HardHat size={17} /></span>
          PORTAL DO CLIENTE
          <span className="home-kicker-rule w-[28px] h-[1px] ml-[4px] bg-[var(--border)]" />
        </div>
        <h1 className="mt-[26px] mb-[18px] max-w-[700px] text-[clamp(48px,7.2vw,78px)] leading-[0.99] tracking-[-4.5px] font-[650] text-wrap-balance text-[var(--foreground)]">Solicitações de<br />escoramento.</h1>
        <p className="home-lead max-w-[470px] text-[var(--muted-foreground)] text-[15px] leading-[1.7]">Crie um pedido de locação ou consulte o andamento com as credenciais recebidas.</p>
        <div className="home-actions mt-[39px] flex flex-col gap-[10px]">
          <Link className="home-action primary-action min-h-[85px] px-[16px] py-[16px] flex items-center gap-[15px] border border-border rounded-[8px] bg-[var(--surface)] hover:border-[var(--accent)] hover:-translate-y-[1px] transition-all duration-166" href="/customer/new">
            <span className="action-icon w-[41px] h-[41px] grid place-items-center rounded-[7px] bg-[var(--surface-raised)] text-[var(--accent)] flex-none"><ClipboardList size={21} /></span>
            <span className="flex-1 flex flex-col gap-[5px]">
              <strong className="text-[13px]">Nova solicitação</strong>
              <small className="text-[var(--muted-foreground)] text-[11px] leading-[1.45]">Descreva sua obra e os equipamentos necessários.</small>
            </span>
            <ArrowRight size={18} />
          </Link>
          <Link className="home-action min-h-[85px] px-[16px] py-[16px] flex items-center gap-[15px] border border-border rounded-[8px] bg-[var(--surface)] hover:border-[var(--accent)] hover:-translate-y-[1px] transition-all duration-166" href="/customer/track">
            <span className="action-icon w-[41px] h-[41px] grid place-items-center rounded-[7px] bg-[var(--surface-raised)] text-[var(--accent)] flex-none"><Search size={21} /></span>
            <span className="flex-1 flex flex-col gap-[5px]">
              <strong className="text-[13px]">Acompanhar pedido</strong>
              <small className="text-[var(--muted-foreground)] text-[11px] leading-[1.45]">Consulte usando o identificador e o token.</small>
            </span>
            <ArrowRight size={18} />
          </Link>
        </div>
        <div className="home-footnote mt-[21px] flex items-start gap-[9px] text-[var(--muted-foreground)] text-[var(--font-size-label)] leading-[1.55] items-center gap-[9px]"><LockKeyhole size={14} className="text-[var(--accent)] flex-none" /><span>Sem cadastro de cliente. Os dados ficam disponíveis somente enquanto esta aba estiver aberta.</span></div>
        <div className="home-admin-link mt-[65px] pt-[18px] flex items-center gap-[10px] border-t border-border text-[var(--muted-foreground)] text-[var(--font-size-label)] items-center gap-[10px]"><span>Equipe interna?</span><Link href="/admin/login" className="text-action inline-flex items-center gap-[7px] text-[var(--foreground)] text-[var(--font-size-label)] font-bold">Acessar área administrativa <ArrowRight size={14} /></Link></div>
      </section>
    </CustomerShell>
  )
}
