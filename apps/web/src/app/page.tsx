'use client';

import Link from 'next/link';
import { ArrowRight, ClipboardList, HardHat, LockKeyhole, Search } from 'lucide-react';

export default function HomePage() {
  return (
    <section className="customer-home">
      <div className="home-kicker">
        <span className="brand-mark">
          <HardHat size={17} />
        </span>
        PORTAL DO CLIENTE
        <span className="home-kicker-rule" />
      </div>
      <h1>Solicitações de<br />escoramento.</h1>
      <p className="home-lead">Crie um pedido de locação ou consulte o andamento com as credenciais recebidas.</p>
      <div className="home-actions">
        <Link className="home-action primary-action" href="/customer/new">
          <span className="action-icon">
            <ClipboardList size={21} />
          </span>
          <span>
            <strong>Nova solicitação</strong>
            <small>Descreva sua obra e os equipamentos necessários.</small>
          </span>
          <ArrowRight size={18} />
        </Link>
        <Link className="home-action" href="/customer/track">
          <span className="action-icon">
            <Search size={21} />
          </span>
          <span>
            <strong>Acompanhar pedido</strong>
            <small>Consulte usando o identificador e o token.</small>
          </span>
          <ArrowRight size={18} />
        </Link>
      </div>
      <div className="home-footnote">
        <LockKeyhole size={14} />
        <span>Sem cadastro de cliente. Os dados ficam disponíveis somente enquanto esta aba estiver aberta.</span>
      </div>
      <div className="home-admin-link">
        <span>Equipe interna?</span>
        <Link href="/admin/login">Acessar área administrativa <ArrowRight size={14} /></Link>
      </div>
    </section>
  );
}