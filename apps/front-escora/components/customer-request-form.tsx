'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Check, FileText, LockKeyhole, Trash2, UploadCloud } from 'lucide-react'
import Link from 'next/link'
import { useDemoStore, type RequestAttachment } from '@/components/demo-store'

const acceptedTypes = ['application/pdf', 'image/png', 'image/jpeg']
const maxBytes = 10 * 1024 * 1024

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 2) return digits.length ? `(${digits}` : ''
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

function hasValidSignature(file: File, bytes: Uint8Array) {
  if (file.type === 'application/pdf') return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46
  if (file.type === 'image/png') return bytes.slice(0, 8).join(',') === '137,80,78,71,13,10,26,10'
  if (file.type === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  return false
}

export function CustomerRequestForm() {
  const router = useRouter()
  const { createRequest } = useDemoStore()
  const [form, setForm] = useState({ name: '', email: '', phone: '', description: '' })
  const [files, setFiles] = useState<File[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')

  async function addFiles(selected: File[]) {
    setNotice('')
    if (files.length + selected.length > 5) return setNotice('Você pode anexar até cinco arquivos.')
    for (const file of selected) {
      if (file.size > maxBytes) return setNotice(`${file.name} ultrapassa o limite de 10 MB.`)
      if (!acceptedTypes.includes(file.type)) return setNotice(`${file.name}: envie um PDF, PNG ou JPEG.`)
      const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer())
      if (!hasValidSignature(file, signature)) return setNotice(`${file.name} não corresponde ao formato informado.`)
    }
    setFiles((current) => [...current, ...selected])
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (form.name.trim().length < 2) nextErrors.name = 'Informe o nome do solicitante.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = 'Informe um e-mail válido.'
    if (form.phone.replace(/\D/g, '').length < 10) nextErrors.phone = 'Informe um telefone com DDD.'
    if (form.description.trim().length < 20) nextErrors.description = 'Descreva a necessidade em pelo menos 20 caracteres.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    const attachments: RequestAttachment[] = files.map(({ name, size, type }) => ({ name, size, type }))
    createRequest({ ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), description: form.description.trim(), attachments })
    router.push('/customer/confirmation')
  }

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: '' }))
  }

  return <div className="customer-page request-page">
    <Link className="back-link" href="/"><ArrowLeft size={15} /> Voltar ao início</Link>
    <div className="page-intro"><div className="eyebrow"><span /> NOVA SOLICITAÇÃO</div><h1>Conte sobre<br />sua obra.</h1><p>Preencha seus dados e descreva os equipamentos de escoramento que precisa.</p></div>
    <div className="request-columns">
      <form className="surface request-form" onSubmit={submit} noValidate>
        <div className="section-heading"><span className="section-step">01</span><div><h2>Dados do solicitante</h2><p>Como podemos entrar em contato?</p></div></div>
        <div className="field-grid">
          <label className="field"><span>Nome completo <b>*</b></span><input value={form.name} onChange={(event) => update('name', event.target.value)} autoComplete="name" aria-invalid={!!errors.name} placeholder="Ex.: Ana Oliveira" />{errors.name && <small role="alert">{errors.name}</small>}</label>
          <label className="field"><span>E-mail <b>*</b></span><input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} autoComplete="email" aria-invalid={!!errors.email} placeholder="voce@empresa.com.br" />{errors.email && <small role="alert">{errors.email}</small>}</label>
          <label className="field"><span>Telefone com DDD <b>*</b></span><input type="tel" value={form.phone} onChange={(event) => update('phone', formatPhone(event.target.value))} autoComplete="tel" aria-invalid={!!errors.phone} placeholder="(11) 99999-9999" />{errors.phone && <small role="alert">{errors.phone}</small>}</label>
        </div>
        <div className="section-heading section-heading-spaced"><span className="section-step">02</span><div><h2>Sobre a solicitação</h2><p>Detalhe a necessidade da sua obra.</p></div></div>
        <div className="field-stack">
          <label className="field"><span>Descrição <b>*</b></span><textarea rows={5} value={form.description} onChange={(event) => update('description', event.target.value)} aria-invalid={!!errors.description} placeholder="Conte sobre a obra, o tipo de estrutura, o prazo e os equipamentos que procura..." />{errors.description && <small role="alert">{errors.description}</small>}<span className="field-hint">Mínimo de 20 caracteres.</span></label>
          <div className="field"><span>Documentos de referência <em>OPCIONAL</em></span><label className="upload-zone"><input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={(event) => { const selection = Array.from(event.target.files ?? []); event.target.value = ''; void addFiles(selection) }} /><UploadCloud size={20} /><strong>Selecionar arquivos</strong><span>PDF, PNG ou JPEG · até 10 MB · máximo 5</span></label>
            {files.length > 0 && <ul className="attachment-list">{files.map((file, index) => <li key={`${file.name}-${index}`}><FileText size={16} /><span>{file.name}<small>{(file.size / 1024 / 1024).toFixed(2)} MB</small></span><button type="button" aria-label={`Remover ${file.name}`} onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}><Trash2 size={15} /></button></li>)}</ul>}
          </div>
        </div>
        {notice && <div className="form-alert" role="alert">{notice}</div>}
        <div className="privacy-note"><LockKeyhole size={14} /><span>Os arquivos ficam nesta aba e não são enviados.</span></div>
        <div className="form-actions"><span><b>*</b> Campos obrigatórios</span><button className="button button-primary" type="submit">Criar solicitação <ArrowRight size={16} /></button></div>
      </form>
      <aside className="request-aside"><div className="aside-title">ETAPAS DA SOLICITAÇÃO</div><div className="aside-item"><span>01</span><div><strong>Recebida</strong><p>O pedido começa aguardando análise.</p></div></div><div className="aside-item"><span>02</span><div><strong>Em análise</strong><p>A equipe avalia os detalhes enviados.</p></div></div><div className="aside-item"><span>03</span><div><strong>Atualização</strong><p>Acompanhe com o identificador e token gerados.</p></div></div><div className="aside-caveat"><Check size={16} />O recebimento não significa aprovação da locação.</div></aside>
    </div>
  </div>
}
