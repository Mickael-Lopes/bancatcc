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
import type { AtaBanca } from '../models/AtaBanca';
import { STATUS_ATIVOS, contarBancas, fimDaBanca, proximasBancas } from '../models/Banca';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { alunoService } from '../services/alunoService';
import { ataService } from '../services/ataService';
import { bancaService } from '../services/bancaService';
import type { BancaDetalhada } from '../services/bancaService';
import { periodoService } from '../services/periodoService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { formatarData, formatarHora, paraDataLocal } from '../utils/formatar';

interface DadosPainelCoordenador {
  bancas: BancaDetalhada[];
  tccs: Tcc[];
  alunos: Aluno[];
  periodos: PeriodoLetivo[];
  atas: AtaBanca[];
  salas: Sala[];
}

const dadosVazios: DadosPainelCoordenador = { bancas: [], tccs: [], alunos: [], periodos: [], atas: [], salas: [] };

const UM_DIA = 24 * 60 * 60 * 1000;

async function buscarPainel(): Promise<DadosPainelCoordenador> {
  const [bancas, tccs, alunos, periodos, atas, salas] = await Promise.all([
    bancaService.listarDetalhadas(),
    tccService.listar(),
    alunoService.listarComUsuario(),
    periodoService.listar(),
    ataService.listar(),
    salaService.listar(),
  ]);
  return { bancas, tccs, alunos, periodos, atas, salas };
}

export default function PainelCoordenador() {
  const { usuario } = useSessaoAtiva();
  const { dados, carregando, erro } = useRecurso(buscarPainel, dadosVazios);
  const { bancas, tccs, alunos, periodos, atas, salas } = dados;
  const agora = new Date();
  const hoje = paraDataLocal(agora);

  const contagem = contarBancas(bancas);
  const aguardando = bancas.filter((b) => b.status === 'SOLICITADA' || b.status === 'REAGENDADA');
  const semResultado = bancas.filter((b) => b.status === 'CONFIRMADA' && fimDaBanca(b) < agora);
  const comRecusa = bancas.filter((b) => STATUS_ATIVOS.includes(b.status) && b.membrosBanca.some((m) => m.statusConvite === 'RECUSADO'));
  const atasPendentes = bancas.filter((b) => {
    if (b.status !== 'REALIZADA') return false;
    const ata = atas.find((a) => a.bancaId === b.id);
    return !ata || !ata.assinada;
  });
  const aptosSemBanca = tccs.filter(
    (t) => t.status === 'APTO_BANCA' && !bancas.some((b) => b.tccId === t.id && STATUS_ATIVOS.includes(b.status)),
  );
  const periodoAberto = periodos.find((p) => hoje >= p.inicioAgendamento && hoje <= p.fimAgendamento);

  const nomeAluno = (tccId: number) => {
    const t = tccs.find((x) => x.id === tccId);
    return alunos.find((a) => a.id === t?.alunoId)?.usuario?.nome ?? '—';
  };

  const acoes: Acao[] = [];
  if (aguardando.length > 0)
    acoes.push({
      titulo: `${aguardando.length} banca(s) aguardando confirmação`,
      descricao: aguardando.map((b) => nomeAluno(b.tccId)).join(', '),
      caminho: '/agenda',
      tom: 'pendente',
    });
  if (comRecusa.length > 0)
    acoes.push({
      titulo: `${comRecusa.length} banca(s) com convite recusado`,
      descricao: 'Avalie se é preciso reagendar ou cancelar.',
      caminho: '/agenda',
      tom: 'pendente',
    });
  if (semResultado.length > 0)
    acoes.push({
      titulo: `${semResultado.length} banca(s) já aconteceram e ainda não têm todas as notas`,
      descricao: 'Lembre os membros de registrar a avaliação.',
      caminho: '/agenda',
      tom: 'info',
    });
  if (atasPendentes.length > 0)
    acoes.push({
      titulo: `${atasPendentes.length} ata(s) para gerar ou assinar`,
      descricao: atasPendentes.map((b) => nomeAluno(b.tccId)).join(', '),
      caminho: `/bancas/${atasPendentes[0].id}/ata`,
      tom: 'info',
    });
  if (aptosSemBanca.length > 0)
    acoes.push({
      titulo: `${aptosSemBanca.length} TCC(s) aptos ainda sem banca`,
      descricao: aptosSemBanca.map((t) => nomeAluno(t.id)).join(', '),
      tom: 'info',
    });
  if (periodoAberto) {
    const dias = Math.ceil((new Date(`${periodoAberto.fimAgendamento}T23:59:59`).getTime() - agora.getTime()) / UM_DIA);
    acoes.push({
      titulo: `Agendamento do período ${periodoAberto.descricao} aberto`,
      descricao: `Termina em ${formatarData(periodoAberto.fimAgendamento)} (${dias} dia(s)).`,
      caminho: '/periodos',
      tom: 'ok',
    });
  } else
    acoes.push({ titulo: 'Nenhum período com agendamento aberto', descricao: 'Cadastre ou ajuste um período letivo.', caminho: '/periodos', tom: 'pendente' });

  return (
    <>
      <BoasVindas
        nome={usuario.nome}
        subtitulo="Visão geral das bancas do curso."
        chamada="Toda a agenda de defesas em uma tela."
        atalho={{ caminho: '/agenda', rotulo: 'Agenda de bancas' }}
      />
      {erro && <Alert variant="danger">{erro}</Alert>}
      {carregando ? (
        <Carregando />
      ) : (
        <>
          <Indicadores
            itens={[
              { rotulo: 'Bancas solicitadas', valor: contagem.solicitadas, icone: Hourglass },
              { rotulo: 'Bancas confirmadas', valor: contagem.confirmadas, icone: CalendarCheck },
              { rotulo: 'Bancas realizadas', valor: contagem.realizadas, icone: CircleCheckBig },
            ]}
          />
          <div className="row">
            <div className="col-lg-7">
              <ProximasAcoes acoes={acoes} />
            </div>
            <div className="col-lg-5">
              <ProximasBancas
                itens={proximasBancas(bancas).map((b) => ({
                  id: b.id,
                  dia: formatarData(b.dataHoraInicio).slice(0, 5),
                  hora: formatarHora(b.dataHoraInicio),
                  titulo: nomeAluno(b.tccId),
                  detalhe: b.salaId ? (salas.find((s) => s.id === b.salaId)?.nome ?? '') : 'Remota',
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
