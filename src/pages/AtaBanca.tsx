import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Signature } from 'lucide-react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Carregando from '../components/Carregando';
import { useSessaoAtiva } from '../contexts/sessao';
import { useRecurso } from '../hooks/useRecurso';
import type { Aluno } from '../models/Aluno';
import type { AtaBanca as Ata } from '../models/AtaBanca';
import type { Avaliacao } from '../models/Avaliacao';
import { fimDaBanca } from '../models/Banca';
import type { Curso } from '../models/Curso';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Professor } from '../models/Professor';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { alunoService } from '../services/alunoService';
import { ataService } from '../services/ataService';
import { avaliacaoService } from '../services/avaliacaoService';
import { bancaService } from '../services/bancaService';
import type { BancaDetalhada } from '../services/bancaService';
import { cursoService } from '../services/cursoService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { formatarData, formatarDataHora, formatarHora, formatarNota, formatarRotulo } from '../utils/formatar';

interface DadosAta {
  banca: BancaDetalhada;
  tcc: Tcc;
  aluno: Aluno | undefined;
  curso: Curso | undefined;
  periodo: PeriodoLetivo | undefined;
  sala: Sala | undefined;
  professores: Professor[];
  avaliacoes: Avaliacao[];
  ata: Ata | undefined;
}

const ordemPapeis = { PRESIDENTE: 0, AVALIADOR: 1, SUPLENTE: 2 };

export default function AtaBanca() {
  const { id } = useParams();
  const sessao = useSessaoAtiva();
  const bancaId = Number(id);
  const buscar = useCallback(async (): Promise<DadosAta | null> => {
    if (!bancaId) return null;
    const banca = await bancaService.buscarDetalhada(bancaId);
    const tcc = await tccService.buscarPorId(banca.tccId);
    const [alunos, cursos, periodo, salas, professores, avaliacoes, ata] = await Promise.all([
      alunoService.listarComUsuario(),
      cursoService.listar(),
      periodoService.buscarPorId(tcc.periodoId),
      salaService.listar(),
      professorService.listarComUsuario(),
      avaliacaoService.listarPorMembros(banca.membrosBanca.map((m) => m.id)),
      ataService.buscarPorBanca(bancaId),
    ]);
    const aluno = alunos.find((a) => a.id === tcc.alunoId);
    return {
      banca,
      tcc,
      aluno,
      curso: cursos.find((c) => c.id === aluno?.cursoId),
      periodo,
      sala: salas.find((s) => s.id === banca.salaId),
      professores,
      avaliacoes,
      ata,
    };
  }, [bancaId]);
  const { dados, carregando, erro, recarregar } = useRecurso<DadosAta | null>(buscar, null);
  const [processando, setProcessando] = useState(false);
  const [falha, setFalha] = useState('');

  if (carregando) return <Carregando texto="Montando a ata…" />;
  if (erro || !dados) return <Alert variant="danger">{erro || 'Banca não encontrada.'}</Alert>;

  const { banca, tcc, aluno, curso, periodo, sala, professores, avaliacoes, ata } = dados;
  const participa =
    sessao.usuario.perfil === 'COORDENADOR' ||
    sessao.alunoId === tcc.alunoId ||
    banca.membrosBanca.some((m) => m.professorId === sessao.professorId);
  if (!participa) return <Alert variant="warning">Você não tem acesso à ata desta banca.</Alert>;
  if (banca.status !== 'REALIZADA' || !banca.resultado)
    return <Alert variant="info">A ata fica disponível depois que todos os membros titulares registrarem a avaliação.</Alert>;

  const professor = (pid: number) => professores.find((p) => p.id === pid);
  const membros = [...banca.membrosBanca].sort((a, b) => ordemPapeis[a.papel] - ordemPapeis[b.papel]);
  const voltar = sessao.usuario.perfil === 'COORDENADOR' ? '/agenda' : sessao.usuario.perfil === 'PROFESSOR' ? '/avaliacoes' : '/solicitar-banca';

  async function imprimir() {
    setProcessando(true);
    setFalha('');
    try {
      if (!ata)
        await ataService.criar({
          bancaId: banca.id,
          caminhoPdf: `atas/banca-${banca.id}.pdf`,
          geradaEm: new Date().toISOString(),
          assinada: false,
        });
      recarregar();
      window.print();
    } catch (e) {
      setFalha(e instanceof Error ? e.message : 'Erro ao registrar a ata.');
    } finally {
      setProcessando(false);
    }
  }

  async function marcarAssinada() {
    if (!ata) return;
    setProcessando(true);
    try {
      await ataService.atualizar(ata.id, { assinada: true });
      recarregar();
    } catch (e) {
      setFalha(e instanceof Error ? e.message : 'Erro ao atualizar a ata.');
    } finally {
      setProcessando(false);
    }
  }

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4 d-print-none">
        <Link to={voltar} className="btn btn-outline-secondary">
          <ArrowLeft size={15} /> Voltar
        </Link>
        <div className="d-flex gap-2 flex-wrap align-items-center">
          {ata && (
            <span className="small text-muted">
              Ata registrada em {formatarDataHora(ata.geradaEm)} · {ata.assinada ? 'assinada' : 'aguardando assinaturas'}
            </span>
          )}
          {ata && !ata.assinada && sessao.usuario.perfil === 'COORDENADOR' && (
            <Button variant="outline-primary" onClick={() => void marcarAssinada()} carregando={processando}>
              <Signature size={15} /> Marcar como assinada
            </Button>
          )}
          <Button onClick={() => void imprimir()} carregando={processando}>
            <Printer size={15} /> {ata ? 'Imprimir' : 'Gerar e imprimir'}
          </Button>
        </div>
      </div>
      {falha && <Alert variant="danger">{falha}</Alert>}
      <article className="ata">
        <header>
          <span className="eyebrow">{curso ? `CURSO DE ${curso.nome.toUpperCase()}` : 'TRABALHO DE CONCLUSÃO DE CURSO'}</span>
          <h1>Ata de defesa de Trabalho de Conclusão de Curso</h1>
          <p>Período letivo {periodo?.descricao ?? '—'}</p>
        </header>
        <p className="ata-texto">
          Aos {formatarData(banca.dataHoraInicio)}, das {formatarHora(banca.dataHoraInicio)} às {formatarHora(fimDaBanca(banca))}, em sessão{' '}
          {formatarRotulo(banca.modalidade).toLowerCase()}
          {sala ? `, em ${sala.nome} (bloco ${sala.bloco})` : ''}
          {banca.linkRemoto ? `, com transmissão em ${banca.linkRemoto}` : ''}, reuniu-se a banca examinadora para avaliar o trabalho{' '}
          <strong>“{tcc.titulo}”</strong>, apresentado por <strong>{aluno?.usuario?.nome ?? '—'}</strong>, matrícula {aluno?.matricula ?? '—'}.
        </p>
        <table className="table">
          <thead>
            <tr>
              <th>Membro</th>
              <th>Papel</th>
              <th>Nota</th>
              <th>Parecer</th>
            </tr>
          </thead>
          <tbody>
            {membros.map((m) => {
              const p = professor(m.professorId);
              const avaliacao = avaliacoes.find((a) => a.membroBancaId === m.id);
              return (
                <tr key={m.id}>
                  <td>
                    <strong>{p?.usuario?.nome ?? '—'}</strong>
                    <div className="small text-muted">
                      {p ? formatarRotulo(p.titulacao) : ''}
                      {p?.externo ? ` · ${p.instituicaoOrigem}` : ''}
                    </div>
                  </td>
                  <td>{formatarRotulo(m.papel)}</td>
                  <td>{avaliacao ? formatarNota(avaliacao.nota) : '—'}</td>
                  <td>
                    {avaliacao?.parecer ?? (m.papel === 'SUPLENTE' ? 'Não avaliou (suplente).' : '—')}
                    {avaliacao?.exigeCorrecoes && <div className="small text-muted">Solicitou correções.</div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="ata-resultado">
          <div>
            <span className="eyebrow">NOTA FINAL</span>
            <strong>{formatarNota(banca.notaFinal)}</strong>
          </div>
          <div>
            <span className="eyebrow">RESULTADO</span>
            <strong>{formatarRotulo(banca.resultado)}</strong>
          </div>
          {banca.prazoCorrecoes && (
            <div>
              <span className="eyebrow">PRAZO PARA CORREÇÕES</span>
              <strong>{formatarData(banca.prazoCorrecoes)}</strong>
            </div>
          )}
        </div>
        <p className="ata-texto">
          Nada mais havendo a tratar, a sessão foi encerrada e eu, presidente da banca, lavrei a presente ata, que vai assinada por mim e
          pelos demais membros.
        </p>
        <div className="assinaturas">
          {membros
            .filter((m) => m.papel !== 'SUPLENTE')
            .map((m) => (
              <div key={m.id}>
                <span />
                {professor(m.professorId)?.usuario?.nome}
                <small>{formatarRotulo(m.papel)}</small>
              </div>
            ))}
        </div>
      </article>
    </>
  );
}
