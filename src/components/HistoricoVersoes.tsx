import type { ReactNode } from 'react';
import { Download } from 'lucide-react';
import { BadgeStatus } from './Badge';
import Table from './Table';
import type { Coluna } from './Table';
import { formatarTamanho } from '../models/ArquivoTcc';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import { formatarDataHora, formatarRotulo } from '../utils/formatar';

interface HistoricoVersoesProps {
  arquivos: ArquivoTcc[];
  renderActions?: (arquivo: ArquivoTcc) => ReactNode;
}

const colunas: Coluna<ArquivoTcc>[] = [
  { titulo: 'Versão', render: (a) => <strong>v{a.versao}</strong> },
  { titulo: 'Tipo', render: (a) => formatarRotulo(a.tipo) },
  {
    titulo: 'Arquivo',
    render: (a) => (
      <div>
        {a.conteudoBase64 ? (
          <a className="link-arquivo" href={a.conteudoBase64} download={a.nomeOriginal}>
            {a.nomeOriginal} <Download size={13} />
          </a>
        ) : (
          <span>{a.nomeOriginal}</span>
        )}
        <div className="small text-muted">{formatarTamanho(a.tamanhoBytes)}</div>
      </div>
    ),
  },
  { titulo: 'Enviado em', render: (a) => formatarDataHora(a.enviadoEm) },
  { titulo: 'Status', render: (a) => <BadgeStatus status={a.status} /> },
  { titulo: 'Observação do orientador', render: (a) => a.observacao || <span className="text-muted">—</span> },
];

export default function HistoricoVersoes({ arquivos, renderActions }: HistoricoVersoesProps) {
  const ordenados = [...arquivos].sort((a, b) => b.versao - a.versao);
  return (
    <Table
      columns={colunas}
      data={ordenados}
      renderActions={renderActions}
      mensagemVazia="Nenhuma versão enviada até agora."
    />
  );
}
