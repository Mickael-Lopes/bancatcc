import { Link } from 'react-router-dom';
import { ArrowUpRight, GraduationCap } from 'lucide-react';
import { useSessaoAtiva } from '../contexts/sessao';
import { menusPorPerfil } from '../layouts/menus';

export default function Painel() {
  const { usuario } = useSessaoAtiva();
  const primeiroNome = usuario.nome.split(' ')[0];
  const atalho = menusPorPerfil[usuario.perfil][1];

  return (
    <>
      <div className="welcome">
        <div>
          <span className="eyebrow">PAINEL INICIAL</span>
          <h1>Olá, {primeiroNome}</h1>
          <p>Confira o andamento dos trabalhos e das bancas.</p>
        </div>
        <span className="date-label">
          {new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}
        </span>
      </div>
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-tag">
            <span /> BANCAS DE TCC
          </span>
          <h2>
            Uma etapa por vez.
            <br />
            Até a aprovação.
          </h2>
          <p>Cada envio, convite e nota fica registrado e visível para quem participa da banca.</p>
          <Link className="btn btn-light" to={atalho.caminho}>
            {atalho.rotulo} <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-ring" />
          <div className="hero-tile">
            <GraduationCap size={46} />
          </div>
          <div className="hero-leaf" />
        </div>
      </section>
    </>
  );
}
