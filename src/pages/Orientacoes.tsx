import { useCallback, useState } from 'react';
import { Check, X } from 'lucide-react';
import Alert from '../components/Alert';
import { BadgeStatus } from '../components/Badge';
import Button from '../components/Button';
import CabecalhoPagina from '../components/CabecalhoPagina';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import EstadoVazio from '../components/EstadoVazio';
import HistoricoVersoes from '../components/HistoricoVersoes';
import Modal from '../components/Modal';
import TextArea from '../components/TextArea';
import { useSessaoAtiva } from '../contexts/sessao';
import { useRecurso } from '../hooks/useRecurso';
import type { Aluno } from '../models/Aluno';
import type { ArquivoTcc, StatusArquivo } from '../models/ArquivoTcc';
import type { StatusTcc, Tcc } from '../models/Tcc';
import { alunoService } from '../services/alunoService';
import { arquivoService } from '../services/arquivoService';
import { notificacaoService } from '../services/notificacaoService';
import { tccService } from '../services/tccService';
import { formatarRotulo } from '../utils/formatar';

interface Orientacao {
  tcc: Tcc;
  aluno: Aluno | undefined;
  arquivos: ArquivoTcc[];
  papel: 'Orientador' | 'Coorientador';
}

interface Decisao {
  orientacao: Orientacao;
  arquivo: ArquivoTcc;
  aprovar: boolean;
}

type Filtro = 'PENDENTES' | 'TODOS';

const novoStatusDoTcc: Partial<Record<ArquivoTcc['tipo'], StatusTcc>> = {
  PRE_BANCA: 'APTO_BANCA',
  VERSAO_FINAL: 'CONCLUIDO',
};

export default function Orientacoes() {
  const { professorId } = useSessaoAtiva();
  const buscar = useCallback(async (): Promise<Orientacao[]> => {
    if (!professorId) return [];
    const [tccs, alunos] = await Promise.all([tccService.listar(), alunoService.listarComUsuario()]);
    const meus = tccs.filter((t) => t.orientadorId === professorId || t.coorientadorId === professorId);
    const arquivos = await Promise.all(meus.map((t) => arquivoService.listarPorTcc(t.id)));
    return meus.map((tcc, i) => ({
      tcc,
      aluno: alunos.find((a) => a.id === tcc.alunoId),
      arquivos: arquivos[i],
      papel: tcc.orientadorId === professorId ? 'Orientador' : 'Coorientador',
    }));
  }, [professorId]);
  const { dados: orientacoes, carregando, erro, recarregar } = useRecurso(buscar, []);
  const [filtro, setFiltro] = useState<Filtro>('PENDENTES');
  const [decisao, setDecisao] = useState<Decisao | null>(null);
  const [observacao, setObservacao] = useState('');
  const [erroObservacao, setErroObservacao] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null);

  const visiveis = orientacoes.filter((o) => filtro === 'TODOS' || o.arquivos.some((a) => a.status === 'PENDENTE'));
  const totalPendentes = orientacoes.reduce((soma, o) => soma + o.arquivos.filter((a) => a.status === 'PENDENTE').length, 0);

  function abrirDecisao(orientacao: Orientacao, arquivo: ArquivoTcc, aprovar: boolean) {
    setDecisao({ orientacao, arquivo, aprovar });
    setObservacao('');
    setErroObservacao('');
  }

  async function confirmar() {
    if (!decisao) return;
    const { orientacao, arquivo, aprovar } = decisao;
    if (!aprovar && observacao.trim().length < 10) {
      setErroObservacao('Explique ao aluno o que precisa ser corrigido (mínimo de 10 caracteres).');
      return;
    }
    const status: StatusArquivo = aprovar ? 'APROVADO_ORIENTADOR' : 'REJEITADO';
    setSalvando(true);
    try {
      await arquivoService.atualizar(arquivo.id, { status, observacao: observacao.trim() });
      const statusTcc = aprovar ? novoStatusDoTcc[arquivo.tipo] : undefined;
      if (statusTcc) await tccService.atualizar(orientacao.tcc.id, { status: statusTcc });
      if (orientacao.aluno) {
        const texto = aprovar
          ? `A versão ${arquivo.versao} do seu PDF foi aprovada pelo orientador.${statusTcc === 'APTO_BANCA' ? ' Você já pode solicitar a banca.' : ''}`
          : `A versão ${arquivo.versao} do seu PDF foi rejeitada. Motivo: ${observacao.trim()}`;
        await notificacaoService.notificar(orientacao.aluno.usuarioId, 'ENVIO_ARQUIVO', texto);
      }
      setMensagem({
        tipo: 'success',
        texto: aprovar
          ? `Versão ${arquivo.versao} aprovada.${statusTcc ? ` O TCC passou para "${formatarRotulo(statusTcc)}".` : ''}`
          : `Versão ${arquivo.versao} rejeitada. O aluno foi avisado.`,
      });
      setDecisao(null);
      recarregar();
    } catch (falha) {
      setMensagem({ tipo: 'danger', texto: falha instanceof Error ? falha.message : 'Erro ao registrar a decisão.' });
    } finally {
      setSalvando(false);
    }
  }

  if (!professorId) return <Alert variant="warning">Seu usuário não está vinculado a um cadastro de professor.</Alert>;

  return (
    <>
      <CabecalhoPagina
        sobretitulo="ORIENTAÇÃO"
        titulo="Orientações"
        descricao="Trabalhos que você orienta e as versões do PDF que aguardam sua aprovação."
      />
      {erro && <Alert variant="danger">{erro}</Alert>}
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}
      <div className="filter-tabs">
        <button type="button" className={filtro === 'PENDENTES' ? 'active' : ''} onClick={() => setFiltro('PENDENTES')}>
          Aguardando aprovação ({totalPendentes})
        </button>
        <button type="button" className={filtro === 'TODOS' ? 'active' : ''} onClick={() => setFiltro('TODOS')}>
          Todos os trabalhos ({orientacoes.length})
        </button>
      </div>
      {carregando ? (
        <Carregando />
      ) : visiveis.length === 0 ? (
        <EstadoVazio
          titulo={filtro === 'PENDENTES' ? 'Nenhum PDF aguardando aprovação' : 'Nenhum trabalho sob sua orientação'}
          descricao={filtro === 'PENDENTES' ? 'Quando um orientando enviar uma nova versão, ela aparece aqui.' : undefined}
        />
      ) : (
        visiveis.map((o) => (
          <Card
            key={o.tcc.id}
            title={o.tcc.titulo}
            subtitulo={`${o.aluno?.usuario?.nome ?? 'Aluno'} · matrícula ${o.aluno?.matricula ?? '—'} · você é ${o.papel.toLowerCase()}`}
            acoes={<BadgeStatus status={o.tcc.status} />}
          >
            <HistoricoVersoes
              arquivos={o.arquivos}
              renderActions={
                o.papel === 'Orientador'
                  ? (a) =>
                      a.status === 'PENDENTE' ? (
                        <>
                          <Button size="sm" variant="success" onClick={() => abrirDecisao(o, a, true)}>
                            <Check size={14} /> Aprovar
                          </Button>
                          <Button size="sm" variant="outline-danger" onClick={() => abrirDecisao(o, a, false)}>
                            <X size={14} /> Rejeitar
                          </Button>
                        </>
                      ) : null
                  : undefined
              }
            />
          </Card>
        ))
      )}

      <Modal
        show={decisao !== null}
        title={decisao?.aprovar ? 'Aprovar versão' : 'Rejeitar versão'}
        onClose={() => setDecisao(null)}
        rodape={
          <>
            <Button variant="outline-secondary" onClick={() => setDecisao(null)} disabled={salvando}>
              Voltar
            </Button>
            <Button variant={decisao?.aprovar ? 'success' : 'danger'} onClick={confirmar} carregando={salvando}>
              {decisao?.aprovar ? 'Confirmar aprovação' : 'Confirmar rejeição'}
            </Button>
          </>
        }
      >
        {decisao && (
          <>
            <p>
              <strong>{decisao.arquivo.nomeOriginal}</strong> · versão {decisao.arquivo.versao} ·{' '}
              {formatarRotulo(decisao.arquivo.tipo)}
            </p>
            {decisao.aprovar && decisao.arquivo.tipo === 'PRE_BANCA' && (
              <Alert variant="info">Ao aprovar esta versão, o TCC fica apto para banca e o aluno pode solicitar o agendamento.</Alert>
            )}
            <TextArea
              label={decisao.aprovar ? 'Observação (opcional)' : 'Motivo da rejeição'}
              name="observacao"
              rows={4}
              value={observacao}
              onChange={(e) => {
                setObservacao(e.target.value);
                setErroObservacao('');
              }}
              error={erroObservacao}
            />
          </>
        )}
      </Modal>
    </>
  );
}
