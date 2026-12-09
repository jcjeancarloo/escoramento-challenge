'use client';

import { useState, useEffect, useCallback, FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Check, FileText, Pencil, Save, ShieldCheck, X, Trash2, Download } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { RequestResponse, RequestStatus, UpdateRequestInput, Attachment } from '@/lib/api';
import { getValidTransitions } from '@/lib/validation';

const statusLabels: Record<RequestStatus, string> = {
  PENDING: 'Aguardando análise',
  UNDER_REVIEW: 'Em análise',
  APPROVED: 'Aprovada',
  CANCELLED: 'Cancelada',
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value));
}

interface FileWithPreview extends File {
  preview?: string;
  id: string;
}

export default function RequestDetailPage() {
  const params = useParams();
  const router = useRouter();
  const requestId = params['id'] as string;

  const [request, setRequest] = useState<RequestResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit modal state
  const [editing, setEditing] = useState(false);
  const [confirmation, setConfirmation] = useState<RequestStatus | null>(null);
  const [saved, setSaved] = useState(false);
  const [values, setValues] = useState<UpdateRequestInput>({});
  const [errors, setErrors] = useState<string>('');

  // Attachment state
  const [uploadFiles, setUploadFiles] = useState<FileWithPreview[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Delete attachment confirmation
  const [_deleteAttachmentId, setDeleteAttachmentId] = useState<string | null>(null);

  const fetchRequest = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.getRequest(requestId);
      setRequest(data);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404) {
          setError('Pedido não encontrado');
          router.push('/admin/requests');
          return;
        }
        setError(err.message || 'Falha ao carregar pedido');
      } else {
        setError('Erro inesperado');
      }
    } finally {
      setIsLoading(false);
    }
  }, [requestId, router]);

  useEffect(() => {
    fetchRequest();
  }, [fetchRequest]);

  // Edit handlers
  function startEditing() {
    if (!request) return;
    setValues({
      name: request.customer.name,
      email: request.customer.email,
      phone: request.customer.phone,
      description: request.description,
    });
    setEditing(true);
    setSaved(false);
    setErrors('');
  }

  function cancelEditing() {
    setEditing(false);
    setValues({});
    setErrors('');
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!request) return;

    const name = values.name?.trim() ?? '';
    const email = values.email?.trim() ?? '';
    const phone = values.phone?.trim() ?? '';
    const description = values.description?.trim() ?? '';

    if (
      name.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      phone.replace(/\D/g, '').length < 10 ||
      description.length < 20
    ) {
      setErrors('Revise nome, e-mail, telefone e descrição antes de salvar.');
      return;
    }

    try {
      const updated = await api.updateRequest(requestId, {
        name,
        email,
        phone,
        description,
      });
      setRequest(updated);
      setEditing(false);
      setSaved(true);
      setErrors('');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.message || 'Falha ao salvar alterações');
      } else {
        setErrors('Erro inesperado ao salvar');
      }
    }
  }

  // Status change handlers
  function confirmStatusChange(status: RequestStatus) {
    setConfirmation(status);
  }

  async function executeStatusChange() {
    if (!confirmation || !request) return;

    try {
      const updated = await api.changeStatus(requestId, confirmation);
      setRequest(updated);
      setConfirmation(null);
    } catch (err) {
      if (err instanceof ApiError) {
        alert(err.message || 'Falha ao alterar status');
      } else {
        alert('Erro inesperado ao alterar status');
      }
    }
  }

  async function handleUpload() {
    if (uploadFiles.length === 0 || !request) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      for (const file of uploadFiles) {
        await api.uploadAttachment(requestId, file);
      }
      setUploadFiles([]);
      fetchRequest(); // Refresh to get updated attachments
    } catch (err) {
      if (err instanceof ApiError) {
        setUploadError(err.message || 'Falha ao enviar arquivos');
      } else {
        setUploadError('Erro inesperado ao enviar arquivos');
      }
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDownloadAttachment(attachment: Attachment) {
    try {
      const { url } = await api.getSignedUrl(requestId, attachment.fileId);
      window.open(url, '_blank');
    } catch (err) {
      if (err instanceof ApiError) {
        alert(err.message || 'Falha ao obter link de download');
      } else {
        alert('Erro inesperado ao obter link de download');
      }
    }
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  if (isLoading) {
    return (
      <div className="detail-page">
        <div className="panel-heading">
          <div>
            <h2>Carregando…</h2>
            <p>Buscando detalhes da solicitação</p>
          </div>
        </div>
        <div className="table-empty">
          <span className="empty-glyph">
            <svg className="animate-spin" width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle className="opacity-25" cx="12" cy="12" r="10" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </span>
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <section className="not-found surface">
        <span className="gate-icon">
          <FileText size={19} />
        </span>
        <h1>Pedido não encontrado</h1>
        <p>{error || 'Este registro não existe ou foi removido.'}</p>
        <Link className="button button-secondary" href="/admin/requests">
          <ArrowLeft size={15} /> Voltar à lista
        </Link>
      </section>
    );
  }

  const validTransitions = getValidTransitions(request.status);

  return (
    <div className="detail-page">
      <Link className="back-link" href="/admin/requests">
        <ArrowLeft size={15} /> Voltar às solicitações
      </Link>
      <div className="detail-heading">
        <div>
          <div className="eyebrow"><span /> DETALHE DO PEDIDO</div>
          <h1>{request.requestId}</h1>
          <p>Criada em {formatDate(request.createdAt)}</p>
        </div>
        <span className={`status-pill status-${request.status.toLowerCase()}`}>
          {statusLabels[request.status]}
        </span>
      </div>
      <div className="detail-columns">
        <div className="detail-main-column">
          <section className="detail-card surface">
            <div className="detail-card-heading">
              <div>
                <h2>Dados do solicitante</h2>
                <p>Informações para contato.</p>
              </div>
              <button
                className="toolbar-button"
                onClick={editing ? cancelEditing : startEditing}
              >
                {editing ? (
                  <>
                    <X size={14} /> Cancelar edição
                  </>
                ) : (
                  <>
                    <Pencil size={14} /> Editar dados
                  </>
                )}
              </button>
            </div>
            {editing ? (
              <form className="edit-form" onSubmit={handleSave}>
                <label className="field">
                  <span>Nome</span>
                  <input
                    value={values.name}
                    onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
                  />
                </label>
                <div className="field-grid">
                  <label className="field">
                    <span>E-mail</span>
                    <input
                      type="email"
                      value={values.email}
                      onChange={(event) => setValues((current) => ({ ...current, email: event.target.value }))}
                    />
                  </label>
                  <label className="field">
                    <span>Telefone</span>
                    <input
                      type="tel"
                      value={values.phone}
                      onChange={(event) => setValues((current) => ({ ...current, phone: event.target.value }))}
                    />
                  </label>
                </div>
                <label className="field">
                  <span>Descrição</span>
                  <textarea
                    rows={4}
                    value={values.description}
                    onChange={(event) => setValues((current) => ({ ...current, description: event.target.value }))}
                  />
                </label>
                {errors && <div className="form-alert" role="alert">{errors}</div>}
                <button className="button button-primary" type="submit">
                  <Save size={15} /> Salvar alterações
                </button>
              </form>
            ) : (
              <div className="contact-grid">
                <div>
                  <span>NOME</span>
                  <strong>{request.customer.name}</strong>
                </div>
                <div>
                  <span>E-MAIL</span>
                  <strong>{request.customer.email}</strong>
                </div>
                <div>
                  <span>TELEFONE</span>
                  <strong>{request.customer.phone}</strong>
                </div>
              </div>
            )}
            {saved && (
              <div className="success-inline" role="status">
                <Check size={14} /> Alterações salvas com sucesso.
              </div>
            )}
          </section>
          <section className="detail-card surface">
            <div className="detail-card-heading">
              <div>
                <h2>Descrição da solicitação</h2>
                <p>Necessidade informada pelo cliente.</p>
              </div>
            </div>
            {editing ? (
              <p className="detail-edit-hint">A descrição pode ser editada na seção acima.</p>
            ) : (
              <p className="request-description">{request.description}</p>
            )}
          </section>
          <section className="detail-card surface">
            <div className="detail-card-heading">
              <div>
                <h2>Documentos de referência</h2>
                <p>{request.attachments.length} anexo(s)</p>
              </div>
            </div>
            {request.attachments.length ? (
              <ul className="detail-attachments">
                {request.attachments.map((attachment, index) => (
                  <li key={`${attachment.fileId}-${index}`}>
                    <FileText size={16} />
                    <span>
                      <strong>{attachment.originalName}</strong>
                      <small>{attachment.mimeType} · {formatFileSize(attachment.size)}</small>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        className="icon-button"
                        onClick={() => handleDownloadAttachment(attachment)}
                        aria-label={`Baixar ${attachment.originalName}`}
                      >
                        <Download size={16} />
                      </button>
                      <button
                        className="icon-button"
                        onClick={() => setDeleteAttachmentId(attachment.fileId)}
                        aria-label={`Excluir ${attachment.originalName}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="detail-empty">Nenhum documento informado.</div>
            )}
            {uploadFiles.length > 0 && (
              <div className="upload-preview">
                <p className="field-hint">Arquivos prontos para envio:</p>
                <ul className="attachment-list">
                  {uploadFiles.map((file) => (
                    <li key={file.id}>
                      <FileText size={16} />
                      <span>
                        {file.name}
                        <small>{formatFileSize(file.size)}</small>
                      </span>
                    </li>
                  ))}
                </ul>
                <button className="button button-primary" onClick={handleUpload} disabled={isUploading}>
                  {isUploading ? 'Enviando…' : `Enviar ${uploadFiles.length} arquivo(s)`}
                </button>
              </div>
            )}
            {uploadError && <div className="form-alert" role="alert">{uploadError}</div>}
            <div className="attachment-caveat">
              <ShieldCheck size={14} />
              Arquivos armazenados de forma segura no S3/MinIO com acesso controlado.
            </div>
          </section>
        </div>
        <aside className="detail-side-column">
          <section className="detail-card status-card surface">
            <div className="detail-card-heading">
              <div>
                <h2>Atualizar status</h2>
                <p>Ações permitidas para o estado atual.</p>
              </div>
            </div>
            {validTransitions.length > 0 ? (
              <>
                {validTransitions.map((status) => (
                  <button
                    key={status}
                    className="status-action"
                    onClick={() => confirmStatusChange(status)}
                  >
                    <span className="status-action-dot" style={{ backgroundColor: status === 'CANCELLED' ? 'var(--color-danger)' : 'var(--color-success)' }} />
                    {status === 'UNDER_REVIEW' && 'Iniciar análise'}
                    {status === 'APPROVED' && 'Aprovar solicitação'}
                    {status === 'CANCELLED' && 'Cancelar solicitação'}
                    <span>→</span>
                  </button>
                ))}
                {confirmation && (
                  <div className="confirm-change" role="alertdialog" aria-label="Confirmar mudança de status">
                    <p>Alterar para <strong>{statusLabels[confirmation]}</strong>?</p>
                    <div>
                      <button className="button button-primary" onClick={executeStatusChange}>
                        Confirmar
                      </button>
                      <button className="button button-secondary" onClick={() => setConfirmation(null)}>
                        Voltar
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="terminal-state">
                <Check size={15} /> Estado final. Nenhuma transição disponível.
              </div>
            )}
          </section>
          <section className="detail-card surface">
            <div className="detail-card-heading">
              <div>
                <h2>Histórico</h2>
                <p>Alterações registradas.</p>
              </div>
            </div>
            <div className="timeline">
              {request.statusHistory.map((event, index) => (
                <div className="timeline-event" key={`${event.at}-${index}`}>
                  <span className="timeline-mark">
                    <Check size={12} />
                  </span>
                  <div>
                    <strong>{event.by === 'admin' ? 'Equipe' : 'Cliente'} - {statusLabels[event.to] || event.to}</strong>
                    <span>{formatDate(event.at)}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}