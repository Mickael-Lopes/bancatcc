import type { ReactNode } from 'react';

interface CabecalhoPaginaProps {
  sobretitulo: string;
  titulo: string;
  descricao?: string;
  acoes?: ReactNode;
}

export default function CabecalhoPagina({ sobretitulo, titulo, descricao, acoes }: CabecalhoPaginaProps) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{sobretitulo}</span>
        <h1>{titulo}</h1>
        {descricao && <p>{descricao}</p>}
      </div>
      {acoes && <div className="d-flex gap-2 flex-wrap">{acoes}</div>}
    </div>
  );
}
