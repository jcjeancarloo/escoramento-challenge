'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Clipboard, LockKeyhole } from 'lucide-react';
import Link from 'next/link';
import type { CreateRequestResponse } from '@escoramento/contracts';

export default function ConfirmationPage() {
  const router = useRouter();
  const [data, setData] = useState<CreateRequestResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const hasProcessedRef = useRef(false);

  useEffect(() => {
    if (hasProcessedRef.current) return;
    hasProcessedRef.current = true;

    const storedData = sessionStorage.getItem('confirmationData');
    if (storedData) {
      try {
        const parsed = JSON.parse(storedData) as CreateRequestResponse;
        setData(parsed);
      } catch {
        router.push('/customer/track');
      }
    } else {
      router.push('/customer/track');
    }
  }, [router]);

  async function copyCredentials() {
    if (!data) return;
    await navigator.clipboard.writeText(`Identificador: ${data.requestId}\nToken: ${data.consultationToken}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!data) {
    return (
      <section className="customer-page confirmation-page">
        <div className="confirmation-card surface">
          <span className="confirmation-icon">
            <LockKeyhole size={22} />
          </span>
          <div className="eyebrow"><span /> INFORMAÇÕES DO PEDIDO</div>
          <h1>Confirmação disponível apenas nesta aba.</h1>
          <p>Os dados não são persistidos. Crie uma nova solicitação para gerar novas credenciais.</p>
          <Link className="button button-primary" href="/customer/new">
            Criar solicitação <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="customer-page confirmation-page">
      <div className="confirmation-card surface">
        <span className="confirmation-icon success-icon">
          <Check size={24} />
        </span>
        <div className="eyebrow"><span /> PEDIDO RECEBIDO</div>
        <h1>Sua solicitação foi registrada com sucesso.</h1>
        <p>Guarde as credenciais abaixo para acompanhar o andamento do seu pedido.</p>
        <div className="credential-box">
          <div>
            <span>IDENTIFICADOR</span>
            <strong>{data.requestId}</strong>
          </div>
          <div>
            <span>TOKEN DE ACOMPANHAMENTO</span>
            <strong className="token-value">{data.consultationToken}</strong>
          </div>
          <button type="button" className="copy-button" onClick={copyCredentials}>
            <Clipboard size={15} /> {copied ? 'Copiado' : 'Copiar credenciais'}
          </button>
        </div>
        <div className="confirmation-caveat">
          <LockKeyhole size={15} />
          Guarde estas credenciais. Elas não serão exibidas novamente.
        </div>
        <div className="confirmation-actions">
          <Link className="button button-primary" href="/customer/track">
            Acompanhar pedido <ArrowRight size={16} />
          </Link>
          <Link className="text-action" href="/">Voltar ao início</Link>
        </div>
      </div>
    </section>
  );
}