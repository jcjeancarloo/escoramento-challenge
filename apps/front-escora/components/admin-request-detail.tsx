'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, FileText, Pencil, Save, ShieldCheck, X } from 'lucide-react'
import { AdminGuard } from '@/components/admin-guard'
import { useDemoStore, type RequestStatus } from '@/components/demo-store'

const statusLabels: Record<RequestStatus, string> = { PENDING: 'Aguardando análise', UNDER_REVIEW: 'Em análise', APPROVED: 'Aprovada', CANCELLED: 'Cancelada' }
function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value))
}

export function AdminRequestDetail({ id }: { id: string }) {
  const { getRequest, updateRequest, transitionRequest } = useDemoStore()
  const request = getRequest(id)
  const [editing, setEditing] = useState(false)
  const [confirmation, setConfirmation] = useState<RequestStatus | null>(null)
  const [saved, setSaved] = useState(false)
  const [values, setValues] = useState({ name: request?.name ?? '', email: request?.email ?? '', phone: request?.phone ?? '', description: request?.description ?? '' })
  const [errors, setErrors] = useState('')

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!request) return
    if (values.name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) || values.phone.replace(/\D/g, '').length < 10 || values.description.trim().length < 20) {
      setErrors('Revise nome, e-mail, telefone e descrição antes de salvar.')
      return
    }
    updateRequest(request.id, { ...values, name: values.name.trim(), email: values.email.trim(), phone: values.phone.trim(), description: values.description.trim() })
    setEditing(false)
    setErrors('')
    setSaved(true)
  }

  function changeStatus(status: RequestStatus) {
    if (!request) return
    const changed = transitionRequest(request.id, status)
    if (changed) setConfirmation(null)
  }

  return <AdminGuard>{!request ? <section className="not-found surface"><span className="gate-icon"><FileText size={19} /></span><h1>Pedido não encontrado</h1><p>Este registro não existe mais nesta sessão. Os dados desta sessão não sobrevivem a uma atualização.</p><Link className="button button-secondary" href="/admin/requests"><ArrowLeft size={15} /> Voltar à lista</Link></section> : <div className="detail-page">
    <Link className="back-link" href="/admin/requests"><ArrowLeft size={15} /> Voltar às solicitações</Link>
    <div className="detail-heading"><div><div className="eyebrow"><span /> DETALHE DO PEDIDO</div><h1>{request.id}</h1><p>Criada em {formatDate(request.createdAt)}</p></div><span className={`status-pill status-${request.status.toLowerCase()}`}>{statusLabels[request.status]}</span></div>
    <div className="detail-columns"><div className="detail-main-column">
      <section className="detail-card surface"><div className="detail-card-heading"><div><h2>Dados do solicitante</h2><p>Informações para contato.</p></div><button className="toolbar-button" onClick={() => { setValues({ name: request.name, email: request.email, phone: request.phone, description: request.description }); setEditing((current) => !current); setSaved(false) }}>{editing ? <X size={14} /> : <Pencil size={14} />}{editing ? 'Cancelar edição' : 'Editar dados'}</button></div>
        {editing ? <form className="edit-form" onSubmit={save}><label className="field"><span>Nome</span><input value={values.name} onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))} /></label><div className="field-grid"><label className="field"><span>E-mail</span><input type="email" value={values.email} onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))} /></label><label className="field"><span>Telefone</span><input type="tel" value={values.phone} onChange={(event) => setValues((current) => ({ ...current, phone: event.target.value }))} /></label></div><label className="field"><span>Descrição</span><textarea rows={4} value={values.description} onChange={(event) => setValues((current) => ({ ...current, description: event.target.value }))} /></label>{errors && <div className="form-alert" role="alert">{errors}</div>}<button className="button button-primary" type="submit"><Save size={15} /> Salvar alterações</button></form> : <div className="contact-grid"><div><span>NOME</span><strong>{request.name}</strong></div><div><span>E-MAIL</span><strong>{request.email}</strong></div><div><span>TELEFONE</span><strong>{request.phone}</strong></div></div>}
        {saved && <div className="success-inline" role="status"><Check size={14} /> Alterações atualizadas nesta sessão.</div>}
      </section>
      <section className="detail-card surface"><div className="detail-card-heading"><div><h2>Descrição da solicitação</h2><p>Necessidade informada pelo cliente.</p></div></div>{editing ? <p className="detail-edit-hint">A descrição pode ser editada na seção acima.</p> : <p className="request-description">{request.description}</p>}</section>
      <section className="detail-card surface"><div className="detail-card-heading"><div><h2>Documentos de referência</h2><p>{request.attachments.length} anexo(s) selecionado(s)</p></div></div>{request.attachments.length ? <ul className="detail-attachments">{request.attachments.map((attachment, index) => <li key={`${attachment.name}-${index}`}><FileText size={16} /><span><strong>{attachment.name}</strong><small>{attachment.type} · {(attachment.size / 1024 / 1024).toFixed(2)} MB</small></span><span className="metadata-only">Metadados demo</span></li>)}</ul> : <div className="detail-empty">Nenhum documento informado.</div>}<div className="attachment-caveat"><ShieldCheck size={14} /> Os arquivos não foram enviados nem armazenados; somente os nomes ficam nesta sessão.</div></section>
    </div><aside className="detail-side-column"><section className="detail-card status-card surface"><div className="detail-card-heading"><div><h2>Atualizar status</h2><p>Ações permitidas para o estado atual.</p></div></div>
      {request.status === 'PENDING' && <><button className="status-action" onClick={() => setConfirmation('UNDER_REVIEW')}><span className="status-action-dot review-dot" /> Iniciar análise <span>→</span></button><button className="status-action" onClick={() => setConfirmation('CANCELLED')}><span className="status-action-dot cancel-dot" /> Cancelar solicitação <span>→</span></button></>}
      {request.status === 'UNDER_REVIEW' && <><button className="status-action" onClick={() => setConfirmation('APPROVED')}><span className="status-action-dot approved-dot" /> Aprovar solicitação <span>→</span></button><button className="status-action" onClick={() => setConfirmation('CANCELLED')}><span className="status-action-dot cancel-dot" /> Cancelar solicitação <span>→</span></button></>}
      {(request.status === 'APPROVED' || request.status === 'CANCELLED') && <div className="terminal-state"><Check size={15} /> Estado final. Nenhuma transição disponível.</div>}
      {confirmation && <div className="confirm-change" role="alertdialog" aria-label="Confirmar mudança de status"><p>Alterar para <strong>{statusLabels[confirmation]}</strong>?</p><div><button onClick={() => changeStatus(confirmation)}>Confirmar</button><button onClick={() => setConfirmation(null)}>Voltar</button></div></div>}
    </section><section className="detail-card surface"><div className="detail-card-heading"><div><h2>Histórico</h2><p>Alterações registradas na sessão.</p></div></div><div className="timeline">{request.history.map((event, index) => <div className="timeline-event" key={`${event.at}-${index}`}><span className="timeline-mark"><Check size={12} /></span><div><strong>{event.note}</strong><span>{formatDate(event.at)}</span></div></div>)}</div></section></aside></div>
  </div>}</AdminGuard>
}
