"use client";

import { HttpError } from "@/lib/api/http";
import { useCreateRequest } from "@/lib/queries/customer";
import { saveConfirmationCredentials } from "@/lib/confirmation-storage";
import {
  createRequestSchema,
  MAX_FILES,
  validateFileType,
  type CreateRequestFormData,
} from "@/lib/validations";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  LockKeyhole,
  Trash2,
  UploadCloud,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";

const ACCEPTED_TYPES = ["application/pdf", "image/png", "image/jpeg"];
const MAX_BYTES = 10 * 1024 * 1024;

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits.length ? `(${digits}` : "";
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function hasValidSignature(file: File, bytes: Uint8Array) {
  if (file.type === "application/pdf")
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    );
  if (file.type === "image/png")
    return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (file.type === "image/jpeg")
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return false;
}

export function CustomerRequestForm() {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [notice, setNotice] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
    watch,
  } = useForm<CreateRequestFormData>({
    resolver: zodResolver(createRequestSchema),
    mode: "onChange",
  });

  const createRequest = useCreateRequest();

  const description = watch("description");
  const phoneField = register("phone");

  const addFiles = useCallback(
    async (selected: File[]) => {
      setNotice("");
      if (files.length + selected.length > MAX_FILES) {
        setNotice("Você pode anexar até cinco arquivos.");
        return;
      }
      for (const file of selected) {
        const validation = validateFileType(file);
        if (!validation.valid) {
          setNotice(`${file.name}: ${validation.error}`);
          return;
        }
        const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
        if (!hasValidSignature(file, signature)) {
          setNotice(`${file.name} não corresponde ao formato informado.`);
          return;
        }
      }
      setFiles((current) => [...current, ...selected]);
    },
    [files.length],
  );

  const onSubmit = async (data: CreateRequestFormData) => {
    setNotice("");
    try {
      const formData = new FormData();
      formData.append("name", data.name);
      formData.append("email", data.email);
      formData.append("phone", data.phone);
      formData.append("description", data.description);
      files.forEach((file) => formData.append("files", file));

      const response = await createRequest.mutateAsync({ data, files });
      saveConfirmationCredentials({
        protocol: response.protocol,
        consultationToken: response.consultationToken,
      });
      router.push('/customer/confirmation');
    } catch (error: unknown) {
      if (error instanceof HttpError) {
        if (error.status === 400 && error.body && typeof error.body === "object") {
          const details = (error.body as Record<string, unknown>).details;
          if (details && typeof details === "object") {
            for (const [field, messages] of Object.entries(details)) {
              setError(field as keyof CreateRequestFormData, {
                message: Array.isArray(messages)
                  ? messages.join(", ")
                  : String(messages),
              });
            }
            return;
          }
        }
        setNotice(error.message);
      } else {
        setNotice("Erro ao criar solicitação. Tente novamente.");
      }
    }
  };

  return (
    <div className="customer-page request-page w-[min(1040px,calc(100%-52px))] mx-auto pb-[82px] pt-[32px]">
      <Link className="back-link inline-flex items-center gap-[8px] text-[var(--muted-foreground)] text-[11px] font-[600] hover:text-[var(--foreground)]" href="/">
        <ArrowLeft size={15} /> Voltar ao início
      </Link>
      <div className="page-intro mb-[32px] mt-[32px]">
        <div className="eyebrow flex items-center gap-[9px] text-[var(--muted-foreground)] text-[max(11px,1em)] font-[700] leading-[1.4] tracking-[1.25px]"><span /> NOVA SOLICITAÇÃO</div>
        <h1 className="mt-[15px] mb-[12px] text-[clamp(43px,6.2vw,64px)] tracking-[-3.6px]">Conte sobre<br />sua obra.</h1>
        <p className="max-w-[470px] text-[var(--muted-foreground)] text-[13px] leading-[1.65]">Preencha seus dados e descreva os equipamentos de escoramento que precisa.</p>
      </div>
      <div className="request-columns grid grid-cols-[minmax(0,1fr)_255px] items-start gap-[22px]">
        <form className="surface bg-card border border-border rounded-[9px] p-[25px]" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="section-heading flex items-start gap-[12px] pb-[16px] border-b border-border">
            <span className="section-step w-[25px] h-[25px] grid place-items-center rounded-[5px] bg-[var(--surface-raised)] text-[var(--accent)] font-mono text-[10px]">01</span>
            <div className="flex flex-col">
              <h2 className="text-[14px] tracking-[-0.2px]">Dados do solicitante</h2>
              <p className="mt-[4px] text-[var(--muted-foreground)] text-[10px]">Como podemos entrar em contato?</p>
            </div>
          </div>
          <div className="field-grid grid grid-cols-[repeat(2,minmax(0,1fr))] gap-[15px] pt-[18px]">
            <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0 grid-col-[1/-1]">
              <span>Nome completo <b className="text-[var(--accent)]">*</b></span>
              <input
                {...register("name")}
                autoComplete="name"
                aria-invalid={!!errors.name}
                placeholder="Ex.: Ana Oliveira"
                className="w-full min-h-[41px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[11px] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
              />
              {errors.name && (
                <small role="alert" className="inline-flex items-center gap-[4px] text-[var(--danger)] text-[12px] font-[500]">
                  <AlertCircle size={12} /> {errors.name.message}
                </small>
              )}
            </label>
            <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0 grid-col-[1/-1]">
              <span>E-mail <b className="text-[var(--accent)]">*</b></span>
              <input
                type="email"
                {...register("email")}
                autoComplete="email"
                aria-invalid={!!errors.email}
                placeholder="voce@empresa.com.br"
                className="w-full min-h-[41px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[11px] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
              />
              {errors.email && (
                <small role="alert" className="inline-flex items-center gap-[4px] text-[var(--danger)] text-[12px] font-[500]">
                  <AlertCircle size={12} /> {errors.email.message}
                </small>
              )}
            </label>
            <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0 grid-col-[1/-1]">
              <span>Telefone com DDD <b className="text-[var(--accent)]">*</b></span>
              <input
                type="tel"
                {...phoneField}
                onChange={(e) => {
                  const formatted = formatPhone(e.target.value);
                  clearErrors("phone");
                  e.target.value = formatted;
                  phoneField.onChange(e);
                }}
                onBlur={(e) => {
                  const formatted = formatPhone(e.target.value);
                  e.target.value = formatted;
                  phoneField.onBlur?.(e);
                }}
                autoComplete="tel"
                aria-invalid={!!errors.phone}
                placeholder="(11) 99999-9999"
                className="w-full min-h-[41px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[11px] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)]"
              />
              {errors.phone && (
                <small role="alert" className="inline-flex items-center gap-[4px] text-[var(--danger)] text-[12px] font-[500]">
                  <AlertCircle size={12} /> {errors.phone.message}
                </small>
              )}
            </label>
          </div>
          <div className="section-heading section-heading-spaced flex items-start gap-[12px] pb-[16px] border-b border-border mt-[28px]">
            <span className="section-step w-[25px] h-[25px] grid place-items-center rounded-[5px] bg-[var(--surface-raised)] text-[var(--accent)] font-mono text-[10px]">02</span>
            <div className="flex flex-col">
              <h2 className="text-[14px] tracking-[-0.2px]">Sobre a solicitação</h2>
              <p className="mt-[4px] text-[var(--muted-foreground)] text-[10px]">Detalhe a necessidade da sua obra.</p>
            </div>
          </div>
          <div className="field-stack flex flex-col gap-[17px] pt-[18px]">
            <label className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0">
              <span>Descrição <b className="text-[var(--accent)]">*</b></span>
              <textarea
                rows={5}
                {...register("description")}
                aria-invalid={!!errors.description}
                placeholder="Conte sobre a obra, o tipo de estrutura, o prazo e os equipamentos que procura..."
                className="w-full min-h-[112px] px-[10px] py-[10px] border border-border rounded-[5px] bg-background text-[var(--foreground)] text-[11px] outline-none focus:border-[var(--accent)] placeholder:[color:var(--muted-foreground)] [&[aria-invalid='true']]:border-[var(--danger)] resize-vertical leading-[1.6]"
              />
              {errors.description && (
                <small role="alert" className="inline-flex items-center gap-[4px] text-[var(--danger)] text-[12px] font-[500]">
                  <AlertCircle size={12} /> {errors.description.message}
                </small>
              )}
              <span className="field-hint text-[var(--muted-foreground)] text-[12px] font-[400]">Mínimo de 20 caracteres. Atual: {description && description.length || 0}</span>
            </label>
            <div className="field flex flex-col gap-8 text-[var(--foreground)] text-[12px] font-[650] min-w-0">
              <span>Documentos de referência <em className="ml-[5px] text-[var(--muted-foreground)] text-[11px] font-[500] tracking-[0.7px] italic=false">OPCIONAL</em></span>
              <label className="upload-zone min-h-[112px] flex flex-col items-center justify-center gap-[7px] border border-[var(--border)] dashed rounded-[6px] text-[var(--accent)] cursor-pointer text-center hover:border-[var(--accent)]">
                <input
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  onChange={(event) => {
                    const selection = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    addFiles(selection);
                  }}
                  className="absolute w-[1px] h-[1px] opacity-0 overflow-hidden"
                />
                <UploadCloud size={20} />
                <strong className="text-[var(--foreground)] text-[10px]">Selecionar arquivos</strong>
                <span className="text-[var(--muted-foreground)] text-[9px]">PDF, PNG ou JPEG · até 10 MB · máximo 5</span>
              </label>
              {files.length > 0 && (
                <ul className="attachment-list mt-[8px] flex flex-col gap-[6px] list-none p-0 m-0">
                  {files.map((file, index) => (
                    <li key={`${file.name}-${index}`} className="min-w-0 px-[9px] py-[10px] flex items-center gap-[9px] border border-border rounded-[5px] text-[var(--accent)]">
                      <FileText size={16} />
                      <span className="min-w-0 flex-1 overflow-anywhere text-[var(--foreground)] text-[10px]">
                        {file.name}
                        <small className="block mt-[2px] text-[var(--muted-foreground)] text-[9px]">{(file.size / 1024 / 1024).toFixed(2)} MB</small>
                      </span>
                      <button
                        type="button"
                        aria-label={`Remover ${file.name}`}
                        onClick={() =>
                          setFiles((current) =>
                            current.filter((_, i) => i !== index),
                          )
                        }
                        className="w-[30px] h-[30px] grid place-items-center border-0 rounded-[4px] bg-transparent text-[var(--muted-foreground)] hover:bg-[var(--surface-raised)] hover:text-[var(--foreground)]"
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          {notice && (
            <div className="form-alert mt-[14px] px-[10px] py-[10px] inline-flex items-center gap-[4px] border border-[color-mix(in_srgb,var(--danger)_38%,transparent)] rounded-[5px] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)] text-[13px] leading-[1.5] items-start gap-[8px]" role="alert">
              <AlertCircle size={14} /> {notice}
            </div>
          )}
          <div className="privacy-note mt-[17px] px-[10px] py-[10px] flex items-start gap-[8px] rounded-[5px] bg-[var(--surface-raised)] text-[var(--muted-foreground)] text-[12px] leading-[1.5] items-center gap-[8px]">
            <LockKeyhole size={14} />
            <span>Os arquivos são enviados com a solicitação.</span>
          </div>
          <div className="form-actions mt-[19px] pt-[16px] flex items-center justify-between gap-[16px] border-t border-border">
            <span className="text-[var(--muted-foreground)] text-[12px]"><b className="text-[var(--accent)]">*</b> Campos obrigatórios</span>
            <button
              className="button button-primary min-h-[42px] px-4 inline-flex items-center justify-center gap-[9px] text-[10px] font-bold rounded-[5px] border-transparent bg-accent text-background hover:-translate-y-[1px] transition-transform duration-166 disabled:cursor-not-allowed disabled:opacity-45"
              type="submit"
              disabled={createRequest.isPending}
            >
              {createRequest.isPending ? "Criando…" : "Criar solicitação "}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>
        <aside className="request-aside p-[5px] p-[4px]">
          <div className="aside-title pb-[12px] border-b border-border text-[var(--muted-foreground)] text-[9px] font-[700] tracking-[1px]">ETAPAS DA SOLICITAÇÃO</div>
          <div className="aside-item px-0 py-[16px] flex items-center gap-[11px] border-b border-border">
            <span className="w-[26px] pt-[1px] text-[var(--accent)] font-mono text-[12px] leading-[1.5] text-center shrink-0">01</span>
            <div className="flex flex-col">
              <strong className="text-[13px]">Recebida</strong>
              <p className="mt-[4px] text-[var(--muted-foreground)] text-[12px] leading-[1.6]">O pedido começa aguardando análise.</p>
            </div>
          </div>
          <div className="aside-item px-0 py-[16px] flex items-center gap-[11px] border-b border-border">
            <span className="w-[26px] pt-[1px] text-[var(--accent)] font-mono text-[12px] leading-[1.5] text-center shrink-0">02</span>
            <div className="flex flex-col">
              <strong className="text-[13px]">Em análise</strong>
              <p className="mt-[4px] text-[var(--muted-foreground)] text-[12px] leading-[1.6]">A equipe avalia os detalhes enviados.</p>
            </div>
          </div>
          <div className="aside-item px-0 py-[16px] flex items-center gap-[11px] border-b border-border">
            <span className="w-[26px] pt-[1px] text-[var(--accent)] font-mono text-[12px] leading-[1.5] text-center shrink-0">03</span>
            <div className="flex flex-col">
              <strong className="text-[13px]">Atualização</strong>
              <p className="mt-[4px] text-[var(--muted-foreground)] text-[12px] leading-[1.6]">Acompanhe com o identificador e token gerados.</p>
            </div>
          </div>
          <div className="aside-caveat mt-[17px] flex items-start gap-[8px] text-[var(--muted-foreground)] text-[9px] leading-[1.55] items-center gap-[8px]"><Check size={16} /> O recebimento não significa aprovação da locação.</div>
        </aside>
      </div>
    </div>
  );
}
