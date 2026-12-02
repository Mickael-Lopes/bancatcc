import { Link } from 'react-router-dom';
import { ArrowRight, CircleAlert, CircleCheck, Info } from 'lucide-react';
import Card from './Card';

export interface Acao {
  titulo: string;
  descricao: string;
  caminho?: string;
  tom: 'pendente' | 'info' | 'ok';
}

interface ProximasAcoesProps {
  acoes: Acao[];
}

const icones = { pendente: CircleAlert, info: Info, ok: CircleCheck };

export default function ProximasAcoes({ acoes }: ProximasAcoesProps) {
  return (
    <Card title="Próximas ações" subtitulo="O que precisa da sua atenção agora.">
      {acoes.length === 0 ? (
        <p className="mb-0">Nada pendente por aqui.</p>
      ) : (
        <ul className="lista-acoes">
          {acoes.map((acao) => {
            const Icone = icones[acao.tom];
            const conteudo = (
              <>
                <span className={`acao-icone acao-${acao.tom}`}>
                  <Icone size={18} />
                </span>
                <div>
                  <strong>{acao.titulo}</strong>
                  <small>{acao.descricao}</small>
                </div>
                {acao.caminho && <ArrowRight size={17} className="ms-auto flex-shrink-0" />}
              </>
            );
            return (
              <li key={acao.titulo}>
                {acao.caminho ? (
                  <Link to={acao.caminho} className="acao">
                    {conteudo}
                  </Link>
                ) : (
                  <div className="acao">{conteudo}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
