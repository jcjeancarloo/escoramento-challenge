'use client'

import Link from 'next/link'
import { ArrowRight, Check, Clipboard, LockKeyhole } from 'lucide-react'
import { useState } from 'react'
import { useDemoStore } from '@/components/demo-store'

export function CustomerConfirmation() {
  const { lastCreatedId, getRequest } = useDemoStore()
  const [copied, setCopied] = useState(false)
  const request = lastCreatedId ? getRequest(lastCreatedId) : undefined

  async function copyCredentials() {
    if (!request) return
    await navigator.clipboard.writeText(`Identificador: ${request.id}\nToken: ${request.token}`)
    setCopied(true)
  }

  if (!request) return <section className="customer-page confirmation-page"><div className="confirmation-card surface"><span className="confirmation-icon"><LockKeyhole size={22} /></span><div className="eyebrow"><span /> INFORMAÇÕES DO PEDIDO</div><h1>Confirmação disponível apenas nesta aba.</h1><p>Os dados não são persistidos. Crie uma nova solicitação para gerar novas credenciais.</p><Link className="button button-primary" href="/customer/new">Criar solicitação <ArrowRight size={16} /></Link></div></section>

  return <section className="customer-page confirmation-page"><div className="confirmation-card surface">
    <span className="confirmation-icon success-icon"><Check size={24} /></span>
    <div className="eyebrow"><span /> PEDIDO RECEBIDO</div>
    <h1>Sua solicitação está registrada nesta sessão.</h1>
    <p>Este protótipo não enviou os dados a um servidor. Guarde as credenciais abaixo para experimentar o acompanhamento nesta aba.</p>
    <div className="credential-box"><div><span>IDENTIFICADOR</span><strong>{request.id}</strong></div><div><span>TOKEN DE ACOMPANHAMENTO</span><strong className="token-value">{request.token}</strong></div><button type="button" className="copy-button" onClick={() => void copyCredentials()}><Clipboard size={15} /> {copied ? 'Copiado' : 'Copiar credenciais'}</button></div>
    <div className="confirmation-caveat"><LockKeyhole size={15} /> A solicitação e o token se perdem ao atualizar ou fechar esta aba.</div>
    <div className="confirmation-actions"><Link className="button button-primary" href="/customer/track">Acompanhar pedido <ArrowRight size={16} /></Link><Link className="text-action" href="/">Voltar ao início</Link></div>
  </div></section>
}
