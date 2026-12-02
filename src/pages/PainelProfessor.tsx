import { useCallback } from 'react';
import { CalendarCheck, CircleCheckBig, Hourglass } from 'lucide-react';
import Alert from '../components/Alert';
import BoasVindas from '../components/BoasVindas';
import Carregando from '../components/Carregando';
import Indicadores from '../components/Indicadores';
import ProximasAcoes from '../components/ProximasAcoes';
import type { Acao } from '../components/ProximasAcoes';
import ProximasBancas from '../components/ProximasBancas';
import { useSessaoAtiva } from '../contexts/sessao';
import { useRecurso } from '../hooks/useRecurso';
import type { Aluno } from '../models/Aluno';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { Avaliacao } from '../models/Avaliacao';
import { STATUS_ATIVOS, contarBancas, proximasBancas } from '../models/Banca';
import type { Disponibilidade } from '../models/Disponibilidade';
import type { MembroBanca } from '../models/MembroBanca';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { alunoService } from '../services/alunoService';
import { arquivoService } from '../services/arquivoService';
import { avaliacaoService } from '../services/avaliacaoService';
import { bancaService, membroBancaService } from '../services/bancaService';
import type { BancaDetalhada } from '../services/bancaService';
import { disponibilidadeService } from '../services/disponibilidadeService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { formatarData, formatarDataHora, formatarHora, formatarRotulo } from '../utils/formatar';

interface DadosPainelProfessor {
  membros: MembroBanca[];
  bancas: BancaDetalhada[];
  tccs: Tcc[];
  alunos: Aluno[];
  arquivos: ArquivoTcc[];
  avaliacoes: Avaliacao[];
  disponibilidades: Disponibilidade[];
  salas: Sala[];
}

const dadosVazios: DadosPainelProfessor = {
  membros: [],
  bancas: [],
  tccs: [],
  alunos: [],
  arquivos: [],
  avaliacoes: [],
  disponibilidades: [],
  salas: [],
};

export default function PainelProfessor() {
  const { usuario, professorId } = useSessaoAtiva();
  const buscar = useCallback(async (): Promise<DadosPainelProfessor> => {
    if (!professorId) return dadosVazios;
    const [membros, bancas, tccs, alunos, arquivos, disponibilidades, salas] = await Promise.all([
      membroBancaService.listarPorProfessor(professorId),
      bancaService.listarDetalhadas(),
      tccService.listar(),
      alunoService.listarComUsuario(),
      arquivoService.listar(),
      disponibilidadeService.listarPorProfessor(professorId),
      salaService.listar(),
    ]);
    const avaliacoes = await avaliacaoService.listarPorMembros(membros.map((m) => m.id));
    return { membros, bancas, tccs, alunos, arquivos, avaliacoes, disponibilidades, salas };
  }, [professorId]);
  const { dados, carregando, erro } = useRecurso(buscar, dadosVazios);
  const { membros, bancas, tccs, alunos, arquivos, avaliacoes, disponibilidades, salas } = dados;

  const minhasBancas = bancas.filter((b) => membros.some((m) => m.bancaId === b.id));
  const contagem = contarBancas(minhasBancas);
  const orientandos = tccs.filter((t) => t.orientadorId === professorId).map((t) => t.id);
  const pdfsPendentes = arquivos.filter((a) => orientandos.includes(a.tccId) && a.status === 'PENDENTE');
  const convitesPendentes = membros.filter((m) => {
    const banca = bancas.find((b) => b.id === m.bancaId);
    return m.statusConvite === 'PENDENTE' && banca && STATUS_ATIVOS.includes(banca.status);
  });
  const avaliacoesPendentes = membros.filter((m) => {
    const banca = bancas.find((b) => b.id === m.bancaId);
    return (
      banca?.status === 'CONFIRMADA' &&
      m.papel !== 'SUPLENTE' &&
      m.statusConvite !== 'RECUSADO' &&
      !avaliacoes.some((a) => a.membroBancaId === m.id)
    );
  });
  const temDisponibilidadeFutura = disponibilidades.some((d) => new Date(d.fim) > new Date());

  const nomeAluno = (tccId: number) => {
    const t = tccs.find((x) => x.id === tccId);
    return alunos.find((a) => a.id === t?.alunoId)?.usuario?.nome ?? '—';
  };

  const acoes: Acao[] = [];
  if (pdfsPendentes.length > 0)
    acoes.push({
      titulo: `${pdfsPendentes.length} PDF(s) aguardando sua aprovação`,
      descricao: pdfsPendentes.map((a) => nomeAluno(a.tccId)).join(', '),
      caminho: '/orientacoes',
      tom: 'pendente',
    });
  if (convitesPendentes.length > 0)
    acoes.push({
      titulo: `${convitesPendentes.length} convite(s) de banca sem resposta`,
      descricao: 'Aceite ou recuse para a coordenação organizar a agenda.',
      caminho: '/avaliacoes',
      tom: 'pendente',
    });
  for (const m of avaliacoesPendentes) {
    const banca = bancas.find((b) => b.id === m.bancaId);
    if (banca)
      acoes.push({
        titulo: `Registrar avaliação de ${nomeAluno(banca.tccId)}`,
        descricao: `Banca em ${formatarDataHora(banca.dataHoraInicio)} · você é ${formatarRotulo(m.papel).toLowerCase()}.`,
        caminho: '/avaliacoes',
        tom: 'info',
      });
  }
  if (!temDisponibilidadeFutura)
    acoes.push({
      titulo: 'Informe sua disponibilidade',
      descricao: 'Sem horários cadastrados, os alunos não conseguem ver quando você pode participar.',
      caminho: '/disponibilidade',
      tom: 'info',
    });

  return (
    <>
      <BoasVindas
        nome={usuario.nome}
        subtitulo="Seus orientandos e as bancas das quais você participa."
        chamada="Orientações e bancas em um só lugar."
        atalho={{ caminho: '/orientacoes', rotulo: 'Ver orientações' }}
      />
      {erro && <Alert variant="danger">{erro}</Alert>}
      {carregando ? (
        <Carregando />
      ) : (
        <>
          <Indicadores
            itens={[
              { rotulo: 'Suas bancas aguardando confirmação', valor: contagem.solicitadas, icone: Hourglass },
              { rotulo: 'Suas bancas confirmadas', valor: contagem.confirmadas, icone: CalendarCheck },
              { rotulo: 'Suas bancas realizadas', valor: contagem.realizadas, icone: CircleCheckBig },
            ]}
          />
          <div className="row">
            <div className="col-lg-7">
              <ProximasAcoes acoes={acoes} />
            </div>
            <div className="col-lg-5">
              <ProximasBancas
                titulo="Suas próximas bancas"
                itens={proximasBancas(minhasBancas).map((b) => ({
                  id: b.id,
                  dia: formatarData(b.dataHoraInicio).slice(0, 5),
                  hora: formatarHora(b.dataHoraInicio),
                  titulo: nomeAluno(b.tccId),
                  detalhe: `${formatarRotulo(membros.find((m) => m.bancaId === b.id)?.papel ?? '')} · ${
                    b.salaId ? (salas.find((s) => s.id === b.salaId)?.nome ?? '') : 'Remota'
                  }`,
                  status: b.status,
                }))}
              />
            </div>
          </div>
        </>
      )}
    </>
  );
}
