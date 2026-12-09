'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList, Clock3, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { RequestStats } from '@/lib/api';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<RequestStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await api.getStats();
        setStats(data);
      } catch {
        setError('Falha ao carregar estatísticas');
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <section className="admin-overview-page">
        <div className="admin-page-heading">
          <div>
            <div className="eyebrow"><span /> CENTRAL DE OPERAÇÃO</div>
            <h1>Visão geral</h1>
            <p>Resumo das solicitações do sistema.</p>
          </div>
        </div>
        <div className="admin-metrics">
          {[1, 2, 3, 4].map((i) => (
            <article key={i} className="skeleton-block">
              <div className="skeleton-label" style={{ height: '12px', width: '150px' }} />
              <div className="skeleton-title" style={{ height: '32px', width: '100px', marginTop: '8px' }} />
              <div className="skeleton-copy" style={{ height: '12px', width: '120px', marginTop: '4px' }} />
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (error || !stats) {
    return (
      <section className="admin-overview-page">
        <div className="admin-page-heading">
          <div>
            <div className="eyebrow"><span /> CENTRAL DE OPERAÇÃO</div>
            <h1>Visão geral</h1>
            <p>Resumo das solicitações do sistema.</p>
          </div>
        </div>
        <div className="form-alert" role="alert">{error || 'Não foi possível carregar os dados'}</div>
      </section>
    );
  }

  const pending = stats.PENDING;
  const inReview = stats.UNDER_REVIEW;
  const completed = stats.APPROVED + stats.CANCELLED;

  return (
    <section className="admin-overview-page">
      <div className="admin-page-heading">
        <div>
          <div className="eyebrow"><span /> CENTRAL DE OPERAÇÃO</div>
          <h1>Visão geral</h1>
          <p>Resumo das solicitações do sistema.</p>
        </div>
      </div>
      <div className="admin-metrics">
        <article>
          <span>Total de solicitações</span>
          <strong>{stats.total}</strong>
          <small>recebidas no sistema</small>
        </article>
        <article>
          <span>Aguardando</span>
          <strong>{pending}</strong>
          <small>análise necessária</small>
        </article>
        <article>
          <span>Em análise</span>
          <strong>{inReview}</strong>
          <small>em andamento</small>
        </article>
        <article>
          <span>Concluídas</span>
          <strong>{completed}</strong>
          <small>estados finais</small>
        </article>
      </div>
      <Link className="overview-link surface" href="/admin/requests">
        <span className="overview-link-icon">
          <ClipboardList size={19} />
        </span>
        <span>
          <strong>Abrir solicitações</strong>
          <small>Pesquise, filtre e acompanhe os pedidos recebidos.</small>
        </span>
        <ArrowRight size={17} />
      </Link>
      <div className="overview-note">
        <Clock3 size={16} />
        <span>Dados atualizados em tempo real.</span>
        <CheckCircle2 size={16} />
      </div>
    </section>
  );
}