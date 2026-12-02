import { Link } from 'react-router-dom';
import { ArrowUpRight, GraduationCap } from 'lucide-react';

interface BoasVindasProps {
  nome: string;
  subtitulo: string;
  chamada: string;
  atalho: { caminho: string; rotulo: string };
}

export default function BoasVindas({ nome, subtitulo, chamada, atalho }: BoasVindasProps) {
  return (
    <>
      <div className="welcome">
        <div>
          <span className="eyebrow">PAINEL INICIAL</span>
          <h1>Olá, {nome.split(' ')[0]}</h1>
          <p>{subtitulo}</p>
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
          <h2>{chamada}</h2>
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
