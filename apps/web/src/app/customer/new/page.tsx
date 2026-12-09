'use client';

import { useState, FormEvent, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, FileText, LockKeyhole, Trash2, UploadCloud } from 'lucide-react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import type { CreateRequestResponse } from '@escoramento/contracts';

const acceptedTypes = ['application/pdf', 'image/png', 'image/jpeg'];
const maxBytes = 10 * 1024 * 1024;
const maxFiles = 5;

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : '';
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

async function hasValidSignature(file: File): Promise<boolean> {
  const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (file.type === 'application/pdf') return signature[0] === 0x25 && signature[1] === 0x50 && signature[2] === 0x44 && signature[3] === 0x46;
  if (file.type === 'image/png') return Array.from(signature.slice(0, 8)).join(',') === '137,80,78,71,13,10,26,10';
  if (file.type === 'image/jpeg') return signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff;
  return false;
}

interface FileWithPreview extends File {
  preview?: string;
  id: string;
}

export default function NewRequestPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function addFiles(selected: File[]) {
    setNotice('');
    if (files.length + selected.length > maxFiles) return setNotice('Você pode anexar até cinco arquivos.');
    for (const file of selected) {
      if (file.size > maxBytes) return setNotice(`${file.name} ultrapassa o limite de 10 MB.`);
      if (!acceptedTypes.includes(file.type)) return setNotice(`${file.name}: envie um PDF, PNG ou JPEG.`);
      const valid = await hasValidSignature(file);
      if (!valid) return setNotice(`${file.name} não corresponde ao formato informado.`);
    }
    const newFiles: FileWithPreview[] = selected.map((file) => ({
      ...file,
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
    }));
    setFiles((current) => [...current, ...newFiles]);
  }

  function removeFile(id: string) {
    setFiles((current) => {
      const removed = current.find((f) => f.id === id);
      if (removed?.preview) URL.revokeObjectURL(removed.preview);
      return current.filter((f) => f.id !== id);
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors['name'] = 'Informe o nome do solicitante.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors['email'] = 'Informe um e-mail válido.';
    if (phone.replace(/\D/g, '').length < 10) nextErrors['phone'] = 'Informe um telefone com DDD.';
    if (description.trim().length < 20) nextErrors['description'] = 'Descreva a necessidade em pelo menos 20 caracteres.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('email', email.trim());
      formData.append('phone', phone.trim());
      formData.append('description', description.trim());

      files.forEach((file) => {
        formData.append('files', file);
      });

      const response: CreateRequestResponse = await api.createRequest(formData);

      // Store response in sessionStorage for confirmation page
      sessionStorage.setItem('confirmationData', JSON.stringify(response));
      router.push('/customer/confirmation');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 400 && error.data && typeof error.data === 'object' && 'issues' in error.data) {
          const issues = (error.data as { issues: Array<{ path: string[]; message: string }> }).issues;
          const fieldErrors: Record<string, string> = {};
          issues.forEach((issue) => {
            const field = issue.path[0];
            if (field && field !== 'files') {
              fieldErrors[field] = issue.message;
            }
          });
          setErrors(fieldErrors);
        } else {
          setNotice(error.message || 'Falha ao criar solicitação. Tente novamente.');
        }
      } else {
        setNotice('Erro inesperado. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function updateName(value: string) {
    setName(value);
    setErrors((current) => ({ ...current, name: '' }));
  }
  function updateEmail(value: string) {
    setEmail(value);
    setErrors((current) => ({ ...current, email: '' }));
  }
  function updatePhone(value: string) {
    setPhone(value);
    setErrors((current) => ({ ...current, phone: '' }));
  }
  function updateDescription(value: string) {
    setDescription(value);
    setErrors((current) => ({ ...current, description: '' }));
  }

  return (
    <div className="customer-page request-page">
      <Link className="back-link" href="/">
        <ArrowLeft size={15} /> Voltar ao início
      </Link>
      <div className="page-intro">
        <div className="eyebrow"><span /> NOVA SOLICITAÇÃO</div>
        <h1>Conte sobre<br />sua obra.</h1>
        <p>Preencha seus dados e descreva os equipamentos de escoramento que precisa.</p>
      </div>
      <div className="request-columns">
        <form className="surface request-form" onSubmit={submit} noValidate>
          <div className="section-heading">
            <span className="section-step">01</span>
            <div>
              <h2>Dados do solicitante</h2>
              <p>Como podemos entrar em contato?</p>
            </div>
          </div>
          <div className="field-grid">
            <label className="field">
              <span>Nome completo <b>*</b></span>
              <input
                value={name}
                onChange={(event) => updateName(event.target.value)}
                autoComplete="name"
                aria-invalid={!!errors['name']}
                placeholder="Ex.: Ana Oliveira"
                disabled={isSubmitting}
              />
              {errors['name'] && <small role="alert">{errors['name']}</small>}
            </label>
            <label className="field">
              <span>E-mail <b>*</b></span>
              <input
                type="email"
                value={email}
                onChange={(event) => updateEmail(event.target.value)}
                autoComplete="email"
                aria-invalid={!!errors['email']}
                placeholder="voce@empresa.com.br"
                disabled={isSubmitting}
              />
              {errors['email'] && <small role="alert">{errors['email']}</small>}
            </label>
            <label className="field">
              <span>Telefone com DDD <b>*</b></span>
              <input
                type="tel"
                value={phone}
                onChange={(event) => updatePhone(formatPhone(event.target.value))}
                autoComplete="tel"
                aria-invalid={!!errors['phone']}
                placeholder="(11) 99999-9999"
                disabled={isSubmitting}
              />
              {errors['phone'] && <small role="alert">{errors['phone']}</small>}
            </label>
          </div>
          <div className="section-heading section-heading-spaced">
            <span className="section-step">02</span>
            <div>
              <h2>Sobre a solicitação</h2>
              <p>Detalhe a necessidade da sua obra.</p>
            </div>
          </div>
          <div className="field-stack">
            <label className="field">
              <span>Descrição <b>*</b></span>
              <textarea
                rows={5}
                value={description}
                onChange={(event) => updateDescription(event.target.value)}
                aria-invalid={!!errors['description']}
                placeholder="Conte sobre a obra, o tipo de estrutura, o prazo e os equipamentos que procura..."
                disabled={isSubmitting}
              />
              {errors['description'] && <small role="alert">{errors['description']}</small>}
              <span className="field-hint">Mínimo de 20 caracteres.</span>
            </label>
            <div className="field">
              <span>Documentos de referência <em>OPCIONAL</em></span>
              <label className="upload-zone">
                <input
                  type="file"
                  ref={fileInputRef}
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  onChange={(event) => {
                    const selection = Array.from(event.target.files ?? []);
                    if (event.target) event.target.value = '';
                    void addFiles(selection);
                  }}
                  disabled={isSubmitting || files.length >= maxFiles}
                />
                <UploadCloud size={20} />
                <strong>Selecionar arquivos</strong>
                <span>PDF, PNG ou JPEG · até 10 MB · máximo 5</span>
              </label>
              {files.length > 0 && (
                <ul className="attachment-list">
                  {files.map((file) => (
                    <li key={file.id}>
                      <FileText size={16} />
                      <span>
                        {file.name}
                        <small>{(file.size / 1024 / 1024).toFixed(2)} MB</small>
                      </span>
                      <button
                        type="button"
                        aria-label={`Remover ${file.name}`}
                        onClick={() => removeFile(file.id)}
                        disabled={isSubmitting}
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          {notice && <div className="form-alert" role="alert">{notice}</div>}
          <div className="privacy-note">
            <LockKeyhole size={14} />
            <span>Os arquivos são enviados de forma segura para nosso armazenamento privado.</span>
          </div>
          <div className="form-actions">
            <span><b>*</b> Campos obrigatórios</span>
            <button className="button button-primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Enviando…' : 'Criar solicitação'}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
        <aside className="request-aside">
          <div className="aside-title">ETAPAS DA SOLICITAÇÃO</div>
          <div className="aside-item">
            <span>01</span>
            <div>
              <strong>Recebida</strong>
              <p>O pedido começa aguardando análise.</p>
            </div>
          </div>
          <div className="aside-item">
            <span>02</span>
            <div>
              <strong>Em análise</strong>
              <p>A equipe avalia os detalhes enviados.</p>
            </div>
          </div>
          <div className="aside-item">
            <span>03</span>
            <div>
              <strong>Atualização</strong>
              <p>Acompanhe com o identificador e token gerados.</p>
            </div>
          </div>
          <div className="aside-caveat">
            <Check size={16} />
            O recebimento não significa aprovação da locação.
          </div>
        </aside>
      </div>
    </div>
  );
}