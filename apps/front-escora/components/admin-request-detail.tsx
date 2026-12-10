'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, FileText, Loader, Pencil, Save, ShieldCheck, X, Download, Trash2 } from 'lucide-react'
import {
  useAdminRequest,
  useUpdateRequest,
  useChangeStatus,
  useUploadAttachment,
  useDownloadAttachment,
  useDeleteAttachment,
  adminKeys,
} from '@/lib/queries/admin'
import type { RequestResponse } from '@escoramento/contracts'
import { AdminGuard } from '@/components/admin-guard'

const statusLabels: Record<string, string> = {
  PENDING: 'Aguardando análise',
  UNDER_REVIEW: 'Em análise',
  APPROVED: 'Aprovada',
  CANCELLED: 'Cancelada',
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value))
}

function statusClasses(status: string) {
  const base = 'min-h-[24px] px-[8px] inline-flex items-center border rounded-full whitespace-nowrap text-[11px] font-[700] border-border'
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

export function AdminRequestDetail({ id }: { id: string }) {
  const { data: request, isLoading, error } = useAdminRequest(id)
  const updateRequest = useUpdateRequest()
  const changeStatus = useChangeStatus()
  const uploadAttachment = useUploadAttachment()
  const downloadAttachment = useDownloadAttachment()
  const deleteAttachment = useDeleteAttachment()
  const queryClient = useQueryClient()

  const [editing, setEditing] = useState(false)
  const [confirmation, setConfirmation] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [values, setValues] = useState({
    name: request?.customer.name ?? '',
    email: request?.customer.email ?? '',
    phone: request?.customer.phone ?? '',
    description: request?.description ?? '',
  })
  const [errors, setErrors] = useState('')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadNotice, setUploadNotice] = useState('')

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!request) return
    if (
      values.name.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) ||
      values.phone.replace(/\D/g, '').length < 10 ||
      values.description.trim().length < 20
    ) {
      setErrors('Revise nome, e-mail, telefone e descrição antes de salvar.')
      return
    }
    updateRequest.mutate(
      {
        id: request.requestId,
        data: {
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          description: values.description.trim(),
        },
      },
      {
        onSuccess: (_data) => {
          setEditing(false)
          setErrors('')
          setSaved(true)
          // Sincroniza o estado local do formulário com os dados persistidos,
          // para que a interface reflita os valores atualizados sem reload.
          setValues({
            name: _data.customer.name,
            email: _data.customer.email,
            phone: _data.customer.phone,
            description: _data.description,
          })
          // Invalida a mesma query consumida pelo componente (chave baseada no
          // identificador da URL, que pode ser protocolo ou requestId).
          queryClient.invalidateQueries({ queryKey: adminKeys.request(id) })
        },
        onError: () => {
          setErrors('Não foi possível salvar as alterações. Tente novamente.')
        },
      },
    )
  }

  function handleChangeStatus(status: string) {
    if (!request) return
    setConfirmation(status)
  }

  function confirmChangeStatus() {
    if (!request || !confirmation) return
    changeStatus.mutate(
      { id: request.requestId, status: confirmation },
      {
        onSuccess: () => {
          setConfirmation(null)
          queryClient.invalidateQueries({ queryKey: adminKeys.request(id) })
        },
        onError: () => {
          setErrors('Não foi possível alterar o status. Tente novamente.')
        },
      },
    )
  }

  function handleDownload(blob: Blob, originalName: string) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = originalName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  function handleDeleteAttachment(fileId: string) {
    if (!request) return
    if (!window.confirm('Remover este anexo?')) return
    deleteAttachment.mutate(
      { id: request.requestId, fileId },
      {
        onSuccess: () => {
          // Atualização imediata do cache: remove apenas o anexo excluído da
          // query consumida pelo componente (chave baseada no identificador da URL).
          queryClient.setQueryData<RequestResponse>(
            adminKeys.request(id),
            (old) => {
              if (!old) return old
              return {
                ...old,
                attachments: old.attachments.filter((a) => a.fileId !== fileId),
              }
            },
          )
          // Refetch em background para garantir consistência com o servidor.
          queryClient.invalidateQueries({ queryKey: adminKeys.request(id) })
        },
        onError: () => {
          setErrors('Não foi possível remover o anexo. Tente novamente.')
        },
      },
    )
  }

  return (
    <AdminGuard>
      {isLoading ? (
        <section className="not-found bg-card border border-border rounded-[9px] max-w-[520px] mx-auto px-[26px] pt-[55px] pb-[55px] text-center" aria-busy="true">
          <span className="gate-icon w-[43px] h-[43px] grid place-items-center rounded-[8px] bg-[var(--surface-raised)] text-[var(--accent)] mb-[15px]"><FileText size={19} /></span>
          <h1 className="mt-[0] mb-[8px] text-[21px] tracking-[-0.7px]">Carregando pedido…</h1>
        </section>
      ) : error || !request ? (
        <section className="not-found bg-card border border-border rounded-[9px] max-w-[520px] mx-auto px-[26px] pt-[55px] pb-[55px] text-center">
          <span className="gate-icon w-[43px] h-[43px] grid place-items-center rounded-[8px] bg-[var(--surface-raised)] text-[var(--accent)] mb-[15px]"><FileText size={19} /></span>
          <h1 className="mt-[0] mb-[8px] text-[21px] tracking-[-0.7px]">Pedido não encontrado</h1>
          <p className="mt-[0] mb-[19px] text-[var(--muted-foreground)] text-[var(--font-size-label)] leading-[1.65]">Este registro não existe ou não pôde ser carregado.</p>
          <Link className="button button-secondary min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[var(--font-size-label)] font-bold rounded-[5px] border-[var(--border)] bg-[var(--surface-raised)] text-[var(--foreground)] hover:border-[var(--accent)] transition-transform duration-166" href="/admin/requests">
            <ArrowLeft size={15} /> Voltar à lista
          </Link>
        </section>
      ) : (
        <div className="detail-page">
          <Link className="back-link inline-flex items-center gap-[8px] text-[var(--muted-foreground)] text-[11px] font-[600] hover:text-[var(--foreground)] mb-[22px]" href="/admin/requests">
            <ArrowLeft size={15} /> Voltar às solicitações
          </Link>
          <div className="detail-heading mb-[17px] flex items-end justify-between gap-[12px]">
            <div className="flex flex-col">
              <div className="eyebrow flex items-center gap-[9px] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)] font-[700] tracking-[var(--letter-spacing-wide)]"><span /> DETALHE DO PEDIDO</div>
              <h1 className="mt-[9px] mb-[5px] font-mono text-[24px] tracking-[-1px]">{request.protocol}</h1>
              <p className="text-[var(--muted-foreground)] text-[var(--font-size-label)]">Criada em {formatDate(request.createdAt)}</p>
            </div>
            <span className={statusClasses(request.status)}>{statusLabels[request.status]}</span>
          </div>
          <div className="detail-columns grid grid-cols-[minmax(0,1.45fr)_minmax(230px,0.75fr)] items-start gap-[13px]">
            <div className="detail-main-column min-w-0 flex flex-col gap-[12px]">
              <section className="detail-card bg-card border border-border rounded-[9px] p-[15px]">
                <div className="detail-card-heading flex items-start justify-between gap-[12px] mb-[14px]">
                  <div className="flex flex-col">
                    <h2 className="text-[13px] font-[650]">Dados do solicitante</h2>
                    <p className="mt-[4px] text-[var(--muted-foreground)] text-[11px]">Informações para contato.</p>
                  </div>
                  <button
                    className="toolbar-button min-h-[31px] px-[9px] inline-flex items-center gap-[7px] border border-border rounded-[4px] bg-transparent text-[var(--muted-foreground)] text-[var(--font-size-label)] font-[600] whitespace-nowrap hover:border-[var(--accent)] hover:text-[var(--foreground)] transition-transform duration-166"
                    onClick={() => {
                      setValues({
                        name: request.customer.name,
                        email: request.customer.email,
                        phone: request.customer.phone,
                        description: request.description,
                      })
                      setEditing((current) => !current)
                      setSaved(false)
                      setErrors('')
                    }}
                  >
                    {editing ? <X size={14} /> : <Pencil size={14} />}
                    {editing ? 'Cancelar edição' : 'Editar dados'}
                  </button>
                </div>
                {editing ? (
                  <form className="edit-form flex flex-col gap-[13px]" onSubmit={handleSave}>
                    <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0">
                      <span>Nome</span>
                      <input
                        value={values.name}
                        onChange={(event) =>
                          setValues((current) => ({ ...current, name: event.target.value }))
                        }
                        className="w-full min-h-[41px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[var(--font-size-body)] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
                      />
                    </label>
                    <div className="field-grid grid grid-cols-[repeat(2,minmax(0,1fr))] gap-[14px] pt-0">
                      <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0 grid-col-auto">
                        <span>E-mail</span>
                        <input
                          type="email"
                          value={values.email}
                          onChange={(event) =>
                            setValues((current) => ({ ...current, email: event.target.value }))
                          }
                          className="w-full min-h-[41px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[var(--font-size-body)] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
                        />
                      </label>
                      <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0 grid-col-auto">
                        <span>Telefone</span>
                        <input
                          type="tel"
                          value={values.phone}
                          onChange={(event) =>
                            setValues((current) => ({ ...current, phone: event.target.value }))
                          }
                          className="w-full min-h-[41px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[var(--font-size-body)] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
                        />
                      </label>
                    </div>
                    <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0">
                      <span>Descrição</span>
                      <textarea
                        rows={4}
                        value={values.description}
                        onChange={(event) =>
                          setValues((current) => ({ ...current, description: event.target.value }))
                        }
                        className="w-full min-h-[112px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[var(--font-size-body)] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)] resize-vertical leading-[1.6]"
                      />
                    </label>
                    {errors && (
                      <div className="form-alert mt-[14px] px-[10px] py-[10px] inline-flex items-center gap-[4px] border border-[color-mix(in_srgb,var(--danger)_38%,transparent)] rounded-[5px] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)] text-[13px] leading-[1.5] items-start gap-[8px]" role="alert">
                        {errors}
                      </div>
                    )}
                    {updateRequest.isPending ? (
                      <button className="button button-primary align-self-start min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[var(--font-size-label)] font-bold rounded-[5px] border-transparent bg-accent text-background hover:-translate-y-[1px] transition-transform duration-166 disabled:cursor-not-allowed disabled:opacity-45" type="submit" disabled>
                        Salvando…
                      </button>
                    ) : (
                      <button className="button button-primary align-self-start min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[var(--font-size-label)] font-bold rounded-[5px] border-transparent bg-accent text-background hover:-translate-y-[1px] transition-transform duration-166 disabled:cursor-not-allowed disabled:opacity-45" type="submit">
                        <Save size={15} /> Salvar alterações
                      </button>
                    )}
                  </form>
                ) : (
                  <div className="contact-grid grid grid-cols-[repeat(2,minmax(0,1fr))] gap-[14px]">
                    <div className="min-w-0 flex flex-col gap-[5px]">
                      <span className="text-[var(--muted-foreground)] text-[var(--font-size-label)] tracking-[0.8px] font-[700]">NOME</span>
                      <strong className="text-[var(--foreground)] text-[var(--font-size-label)] font-[550] overflow-anywhere">{request.customer.name}</strong>
                    </div>
                    <div className="min-w-0 flex flex-col gap-[5px]">
                      <span className="text-[var(--muted-foreground)] text-[var(--font-size-label)] tracking-[0.8px] font-[700]">E-MAIL</span>
                      <strong className="text-[var(--foreground)] text-[var(--font-size-label)] font-[550] overflow-anywhere">{request.customer.email}</strong>
                    </div>
                    <div className="min-w-0 flex flex-col gap-[5px]">
                      <span className="text-[var(--muted-foreground)] text-[var(--font-size-label)] tracking-[0.8px] font-[700]">TELEFONE</span>
                      <strong className="text-[var(--foreground)] text-[var(--font-size-label)] font-[550] overflow-anywhere">{request.customer.phone}</strong>
                    </div>
                  </div>
                )}
                {saved && (
                  <div className="success-inline mt-[12px] flex items-center gap-[7px] text-[var(--success)] text-[var(--font-size-eyebrow)] role-status" role="status">
                    <Check size={14} /> Alterações atualizadas.
                  </div>
                )}
              </section>
              <section className="detail-card bg-card border border-border rounded-[9px] p-[15px]">
                <div className="detail-card-heading flex items-start justify-between gap-[12px] mb-[14px]">
                  <div className="flex flex-col">
                    <h2 className="text-[13px] font-[650]">Descrição da solicitação</h2>
                    <p className="mt-[4px] text-[var(--muted-foreground)] text-[11px]">Necessidade informada pelo cliente.</p>
                  </div>
                </div>
                <p className="request-description text-[var(--muted-foreground)] text-[var(--font-size-label)] leading-[1.7] whitespace-pre-wrap">{request.description}</p>
              </section>
              <section className="detail-card bg-card border border-border rounded-[9px] p-[15px]">
                <div className="detail-card-heading flex items-start justify-between gap-[12px] mb-[14px]">
                  <div className="flex flex-col">
                    <h2 className="text-[13px] font-[650]">Documentos de referência</h2>
                    <p className="mt-[4px] text-[var(--muted-foreground)] text-[11px]">{request.attachments.length} anexo(s)</p>
                  </div>
                </div>
                {request.attachments.length ? (
                  <ul className="detail-attachments mt-[8px] flex flex-col gap-[6px] list-none p-0 m-0">
                    {request.attachments.map((attachment) => (
                      <li key={attachment.fileId} className="min-w-0 px-[8px] py-[8px] flex items-center gap-[9px] border border-border rounded-[5px] text-[var(--accent)]">
                        <FileText size={16} />
                        <span className="min-w-0 flex-1 overflow-anywhere text-[var(--foreground)] text-[var(--font-size-label)]">
                          <strong className="text-[var(--font-size-label)]">{attachment.originalName}</strong>
                          <small className="block mt-[2px] text-[var(--muted-foreground)] text-[var(--font-size-label)]">{attachment.mimeType} · {(attachment.size / 1024 / 1024).toFixed(2)} MB</small>
                        </span>
                        <button
                          className="icon-button w-[30px] h-[30px] flex-none grid place-items-center border border-transparent rounded-[5px] bg-transparent text-[var(--muted-foreground)] hover:border-[var(--border)] hover:text-[var(--foreground)] transition-transform duration-166"
                          aria-label={`Remover ${attachment.originalName}`}
                          onClick={() => handleDeleteAttachment(attachment.fileId)}
                          disabled={deleteAttachment.isPending}
                        >
                          <Trash2 size={15} />
                        </button>
                        <button
                          className="icon-button download-button w-[30px] h-[30px] flex-none grid place-items-center border border-transparent rounded-[5px] bg-transparent text-[var(--muted-foreground)] hover:border-[var(--border)] hover:text-[var(--foreground)] transition-transform duration-166"
                          aria-label={`Baixar ${attachment.originalName}`}
                          onClick={() => {
                            downloadAttachment.mutate(
                              { id: request.requestId, fileId: attachment.fileId },
                              {
                                onSuccess: (blob) =>
                                  handleDownload(blob, attachment.originalName),
                                onError: () => {
                                  setErrors('Não foi possível gerar o link de download.')
                                },
                              },
                            )
                          }}
                          disabled={downloadAttachment.isPending}
                        >
                          <Download size={15} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="detail-empty text-[var(--muted-foreground)] text-[11px]">Nenhum documento informado.</div>
                )}
                <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0 upload-zone min-h-[112px] flex flex-col items-center justify-center gap-[7px] border border-[var(--border)] dashed rounded-[6px] text-[var(--accent)] cursor-pointer text-center hover:border-[var(--accent)]">
                  <span>Anexar documento</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null
                      setUploadFile(file)
                      setUploadNotice('')
                      event.target.value = ''
                    }}
                    className="absolute w-[1px] h-[1px] opacity-0 overflow-hidden"
                  />
                  {uploadFile && (
                    <div className="mt-[8px] flex items-center gap-[8px]">
                      <FileText size={14} />
                      <strong className="text-[var(--foreground)] text-[var(--font-size-label)]">{uploadFile.name}</strong>
                      <button
                        type="button"
                        onClick={() => {
                          if (!uploadFile || !request) return
                          uploadAttachment.mutate(
                            { id: request.requestId, file: uploadFile },
                            {
                              onSuccess: () => {
                                setUploadFile(null)
                                setUploadNotice('Anexo enviado com sucesso.')
                                queryClient.invalidateQueries({ queryKey: adminKeys.request(id) })
                              },
                              onError: () => {
                                setUploadNotice('Não foi possível enviar o anexo.')
                              },
                            },
                          )
                        }}
                        disabled={uploadAttachment.isPending}
                        className="button button-primary min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[var(--font-size-label)] font-bold rounded-[5px] border-transparent bg-accent text-background hover:-translate-y-[1px] transition-transform duration-166 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {uploadAttachment.isPending ? (
                          <>
                            Enviando… <Loader size={14} />
                          </>
                        ) : (
                          'Enviar'
                        )}
                      </button>
                    </div>
                  )}
                  {uploadNotice && (
                    <div className="form-alert mt-[8px] px-[10px] py-[10px] inline-flex items-center gap-[4px] border border-[color-mix(in_srgb,var(--danger)_38%,transparent)] rounded-[5px] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)] text-[13px] leading-[1.5] items-start gap-[8px]" role="alert">
                      {uploadNotice}
                    </div>
                  )}
                </label>
                <div className="attachment-caveat mt-[11px] flex items-start gap-[7px] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)] leading-[1.5] items-center gap-[7px]"><ShieldCheck size={14} /><span>Envio de arquivos via servidor.</span></div>
              </section>
            </div>
            <aside className="detail-side-column min-w-0 flex flex-col gap-[12px]">
              <section className="detail-card status-card bg-card border border-border rounded-[9px] p-[15px]">
                <div className="detail-card-heading flex items-start justify-between gap-[12px] mb-[14px]">
                  <div className="flex flex-col">
                    <h2 className="text-[13px] font-[650]">Atualizar status</h2>
                    <p className="mt-[4px] text-[var(--muted-foreground)] text-[11px]">Ações permitidas para o estado atual.</p>
                  </div>
                </div>
                {request.status === 'PENDING' && (
                  <>
                    <button
                      className="status-action w-full min-h-[37px] px-[8px] flex items-center gap-[8px] border-0 border-t border-border bg-transparent text-[var(--foreground)] text-left text-[var(--font-size-label)] hover:text-[var(--accent)] transition-transform duration-166"
                      onClick={() => handleChangeStatus('UNDER_REVIEW')}
                      disabled={changeStatus.isPending}
                    >
                      <span className="status-action-dot review-dot w-[7px] h-[7px] rounded-full bg-[var(--success)]" />
                      Iniciar análise <span>→</span>
                    </button>
                    <button
                      className="status-action w-full min-h-[37px] px-[8px] flex items-center gap-[8px] border-0 border-t border-border bg-transparent text-[var(--foreground)] text-left text-[var(--font-size-label)] hover:text-[var(--accent)] transition-transform duration-166"
                      onClick={() => handleChangeStatus('CANCELLED')}
                      disabled={changeStatus.isPending}
                    >
                      <span className="status-action-dot cancel-dot w-[7px] h-[7px] rounded-full bg-[var(--accent)]" />
                      Cancelar solicitação <span>→</span>
                    </button>
                  </>
                )}
                {request.status === 'UNDER_REVIEW' && (
                  <>
                    <button
                      className="status-action w-full min-h-[37px] px-[8px] flex items-center gap-[8px] border-0 border-t border-border bg-transparent text-[var(--foreground)] text-left text-[var(--font-size-label)] hover:text-[var(--accent)] transition-transform duration-166"
                      onClick={() => handleChangeStatus('APPROVED')}
                      disabled={changeStatus.isPending}
                    >
                      <span className="status-action-dot approved-dot w-[7px] h-[7px] rounded-full bg-[var(--success)]" />
                      Aprovar solicitação <span>→</span>
                    </button>
                    <button
                      className="status-action w-full min-h-[37px] px-[8px] flex items-center gap-[8px] border-0 border-t border-border bg-transparent text-[var(--foreground)] text-left text-[var(--font-size-label)] hover:text-[var(--accent)] transition-transform duration-166"
                      onClick={() => handleChangeStatus('CANCELLED')}
                      disabled={changeStatus.isPending}
                    >
                      <span className="status-action-dot cancel-dot w-[7px] h-[7px] rounded-full bg-[var(--accent)]" />
                      Cancelar solicitação <span>→</span>
                    </button>
                  </>
                )}
                {(request.status === 'APPROVED' || request.status === 'CANCELLED') && (
                  <div className="terminal-state pt-[12px] pb-[3px] flex items-start gap-[8px] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)] leading-[1.5] items-center gap-[8px]"><Check size={15} /> Estado final. Nenhuma transição disponível.</div>
                )}
                {confirmation && (
                  <div className="confirm-change mt-[12px] px-[10px] py-[10px] border border-border rounded-[5px] bg-[var(--surface-raised)]" role="alertdialog" aria-label="Confirmar mudança de status">
                    <p className="mt-[0] mb-[9px] text-[var(--muted-foreground)] text-[var(--font-size-eyebrow)]">Alterar para <strong className="text-[var(--foreground)]">{statusLabels[confirmation]}</strong>?</p>
                    <div className="flex gap-[7px]">
                      <button onClick={confirmChangeStatus} className="min-h-[27px] px-[9px] border border-[var(--accent)] rounded-[4px] bg-transparent text-[var(--accent)] text-[var(--font-size-eyebrow)]">Confirmar</button>
                      <button type="button" onClick={() => setConfirmation(null)} className="min-h-[27px] px-[9px] border border-border rounded-[4px] bg-transparent text-[var(--foreground)] text-[var(--font-size-eyebrow)]">Voltar</button>
                    </div>
                  </div>
                )}
                {changeStatus.isPending && (
                  <div className="form-alert mt-[14px] px-[10px] py-[10px] inline-flex items-center gap-[4px] border border-[color-mix(in_srgb,var(--danger)_38%,transparent)] rounded-[5px] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)] text-[13px] leading-[1.5] items-start gap-[8px]" role="status">
                    Atualizando status…
                  </div>
                )}
              </section>
              <section className="detail-card bg-card border border-border rounded-[9px] p-[15px]">
                <div className="detail-card-heading flex items-start justify-between gap-[12px] mb-[14px]">
                  <div className="flex flex-col">
                    <h2 className="text-[13px] font-[650]">Histórico</h2>
                    <p className="mt-[4px] text-[var(--muted-foreground)] text-[11px]">Alterações registradas no servidor.</p>
                  </div>
                </div>
                <div className="timeline mt-[17px]">
                  {request.statusHistory.map((event, index) => (
                    <div className="timeline-event relative flex gap-[10px] pb-[15px]" key={`${event.at}-${index}`}>
                      <span className="timeline-mark z-[1] w-[15px] h-[15px] flex-none grid place-items-center border border-[var(--success)] rounded-full text-[var(--success)] bg-[var(--surface)]"><Check size={12} /></span>
                      <div className="flex flex-col gap-[3px]">
                        <strong className="text-[var(--font-size-label)]">
                          {event.to === 'UNDER_REVIEW'
                            ? 'Análise iniciada'
                            : event.to === 'APPROVED'
                              ? 'Solicitação aprovada'
                              : event.to === 'CANCELLED'
                                ? 'Solicitação cancelada'
                                : `Status alterado para ${event.to}`}
                        </strong>
                        <span className="text-[var(--muted-foreground)] text-[var(--font-size-label)]">{formatDate(event.at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        </div>
      )}
    </AdminGuard>
  )
}
