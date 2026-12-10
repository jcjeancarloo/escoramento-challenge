'use client'

import Link from 'next/link'
import { ArrowRight, Check, Clipboard, LockKeyhole } from 'lucide-react'
import { useState } from 'react'

interface CustomerConfirmationProps {
  protocol: string | null
  token: string | null
}

export function CustomerConfirmation({ protocol, token }: CustomerConfirmationProps) {
  const [copied, setCopied] = useState(false)

  async function copyCredentials() {
    if (!protocol || !token) return
    await navigator.clipboard.writeText(`Protocolo: ${protocol}\nToken: ${token}`)
    setCopied(true)
  }

  if (!protocol || !token) {
    return (
      <section className="confirmation-page flex items-center justify-center min-h-[69vh] w-[min(1040px,calc(100%-52px))] mx-auto pb-[82px] pt-[32px]">
        <div className="confirmation-card bg-card border border-border rounded-[9px] p-[clamp(24px,5vw,42px)] w-[min(610px,100%)]">
          <span className="confirmation-icon w-[43px] h-[43px] grid place-items-center rounded-[8px] bg-[var(--surface-raised)] text-[var(--accent)] mb-[20px]"><LockKeyhole size={22} /></span>
          <div className="eyebrow flex items-center gap-[9px] text-[var(--muted-foreground)] text-[max(11px,1em)] font-[700] leading-[1.4] tracking-[1.25px]"><span /> INFORMAÇÕES DO PEDIDO</div>
          <h1 className="mt-[17px] mb-[12px] text-[clamp(36px,5.2vw,50px)] tracking-[-2.7px]">Confirmação disponível apenas nesta aba.</h1>
          <p className="text-[var(--muted-foreground)] text-[12px] leading-[1.7]">Os dados não foram recebidos do servidor. Crie uma nova solicitação para gerar credenciais.</p>
          <Link className="button button-primary min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[var(--font-size-label)] font-bold rounded-[5px] border-transparent bg-accent text-background hover:-translate-y-[1px] transition-transform duration-166" href="/customer/new">
            Criar solicitação <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="confirmation-page flex items-center justify-center min-h-[69vh] w-[min(1040px,calc(100%-52px))] mx-auto pb-[82px] pt-[32px]">
      <div className="confirmation-card bg-card border border-border rounded-[9px] p-[clamp(24px,5vw,42px)] w-[min(610px,100%)]">
        <span className="confirmation-icon success-icon w-[43px] h-[43px] grid place-items-center rounded-[8px] bg-[var(--surface-raised)] text-[var(--success)] mb-[20px]"><Check size={24} /></span>
        <div className="eyebrow flex items-center gap-[9px] text-[var(--muted-foreground)] text-[max(11px,1em)] font-[700] leading-[1.4] tracking-[1.25px]"><span /> PEDIDO RECEBIDO</div>
        <h1 className="mt-[17px] mb-[12px] text-[clamp(36px,5.2vw,50px)] tracking-[-2.7px]">Sua solicitação foi registrada no servidor.</h1>
        <p className="text-[var(--muted-foreground)] text-[12px] leading-[1.7]">Guarde as credenciais abaixo para acompanhar o andamento do pedido.</p>
        <div className="credential-box mt-[23px] px-[15px] flex flex-col gap-[15px] border border-border rounded-[6px] bg-background">
          <div className="flex flex-col gap-[5px]">
            <span className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)] font-[700] tracking-[0.9px]">NÚMERO DA SOLICITAÇÃO</span>
            <strong className="text-[12px] overflow-anywhere">{protocol}</strong>
          </div>
          <div className="flex flex-col gap-[5px]">
            <span className="text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)] font-[700] tracking-[0.9px]">TOKEN DE ACOMPANHAMENTO</span>
            <strong className="token-value font-mono text-[11px] overflow-anywhere">{token}</strong>
          </div>
          <button type="button" className="copy-button align-self-start py-[7px] inline-flex items-center gap-[7px] border-0 bg-transparent text-[var(--accent)] text-[var(--font-size-label)] font-bold" onClick={() => void copyCredentials()}>
            <Clipboard size={15} /> {copied ? 'Copiado' : 'Copiar credenciais'}
          </button>
        </div>
        <div className="confirmation-caveat mt-[15px] flex gap-[8px] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)] leading-[1.5] items-center gap-[8px]"><LockKeyhole size={15} /> O protocolo e o token são necessários para consultar o pedido.</div>
        <div className="confirmation-actions mt-[20px] flex items-center gap-[18px] flex-wrap">
          <Link className="button button-primary min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[var(--font-size-label)] font-bold rounded-[5px] border-transparent bg-accent text-background hover:-translate-y-[1px] transition-transform duration-166" href="/customer/track">
            Acompanhar pedido <ArrowRight size={16} />
          </Link>
          <Link className="text-action inline-flex items-center gap-[7px] text-[var(--foreground)] text-[var(--font-size-label)] font-bold" href="/">Voltar ao início</Link>
        </div>
      </div>
    </section>
  )
}
