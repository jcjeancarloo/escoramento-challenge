'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, Clock3, LockKeyhole, Search, X } from 'lucide-react'
import { useDemoStore, type DemoRequest, type RequestStatus } from '@/components/demo-store'

const statusCopy: Record<RequestStatus, { label: string; detail: string }> = {
  PENDING: { label: 'Aguardando análise', detail: 'Sua solicitação foi recebida e aguarda análise.' },
  UNDER_REVIEW: { label: 'Em análise', detail: 'A equipe está analisando sua solicitação.' },
  APPROVED: { label: 'Aprovada', detail: 'A solicitação foi aprovada.' },
  CANCELLED: { label: 'Cancelada', detail: 'A solicitação foi cancelada.' },
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function TrackingResult({ request }: { request: DemoRequest }) {
  return <section className="tracking-result surface result-enter" aria-live="polite">
    <div className="result-heading"><div><span className="eyebrow">RESULTADO DA CONSULTA</span><h2>{request.id}</h2></div><span className={`status-pill status-${request.status.toLowerCase()}`}>{statusCopy[request.status].label}</span></div>
    <p className="result-description">{request.description}</p>
    <div className="result-meta"><span>Criada em <strong>{formatDate(request.createdAt)}</strong></span><span>Atualizada em <strong>{formatDate(request.updatedAt)}</strong></span></div>
    <div className="timeline"><h3>Histórico do pedido</h3>{request.history.map((event, index) => <div className="timeline-event" key={`${event.at}-${index}`}><span className="timeline-mark"><Check size={13} /></span><div><strong>{event.note}</strong><span>{formatDate(event.at)}</span></div></div>)}</div>
  </section>
}

export function CustomerTracking() {
  const { verifyRequest } = useDemoStore()
  const [id, setId] = useState('')
  const [token, setToken] = useState('')
  const [result, setResult] = useState<DemoRequest | null>(null)
  const [attempted, setAttempted] = useState(false)

  function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAttempted(true)
    const found = verifyRequest(id, token)
    setResult(found ?? null)
  }

  return <div className="customer-page track-page">
    <Link className="back-link" href="/"><ArrowLeft size={15} /> Voltar ao início</Link>
    <div className="page-intro"><div className="eyebrow"><span /> ACOMPANHAMENTO</div><h1>Onde está<br />seu pedido?</h1><p>Use o identificador e o token apresentados na confirmação.</p></div>
    <div className="tracking-grid">
      <form className="tracking-form surface" onSubmit={lookup}><div className="tracking-form-icon"><Search size={19} /></div><h2>Consultar solicitação</h2><p>Não é necessário criar uma conta.</p>
        <label className="field"><span>Identificador</span><input required value={id} onChange={(event) => setId(event.target.value)} placeholder="ESC-2026-XXXXXXXX" autoComplete="off" /></label>
        <label className="field"><span>Token de acompanhamento</span><input required value={token} onChange={(event) => setToken(event.target.value)} placeholder="Cole o token recebido" autoComplete="off" /></label>
        {attempted && !result && <div className="form-alert" role="alert"><X size={15} /> Não foi possível localizar o pedido com essas credenciais.</div>}
        <button type="submit" className="button button-primary tracking-submit">Consultar pedido <ArrowRight size={15} /></button>
        <div className="privacy-note"><LockKeyhole size={14} /> O token fica disponível somente nesta aba.</div>
      </form>
      {result ? <TrackingResult request={result} /> : <aside className="tracking-help"><span className="help-icon"><Clock3 size={18} /></span><h3>Credenciais do pedido</h3><p>O identificador e o token são exibidos uma única vez na confirmação. Sem eles, o pedido não pode ser consultado.</p><Link className="text-action" href="/customer/new">Criar solicitação <ArrowRight size={14} /></Link></aside>}
    </div>
  </div>
}
