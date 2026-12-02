import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  subtitulo?: string;
  acoes?: ReactNode;
  children: ReactNode;
  className?: string;
}

export default function Card({ title, subtitulo, acoes, children, className = '' }: CardProps) {
  return (
    <section className={`card surface ${className}`.trim()}>
      <div className="card-body">
        {(title || acoes) && (
          <div className="card-topo">
            <div>
              {title && <h2 className="card-title">{title}</h2>}
              {subtitulo && <p className="card-subtitulo">{subtitulo}</p>}
            </div>
            {acoes && <div className="d-flex gap-2 flex-wrap">{acoes}</div>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
