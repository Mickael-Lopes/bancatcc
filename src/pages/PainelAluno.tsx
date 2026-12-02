import { useCallback } from 'react';
import { CalendarCheck, CircleCheckBig, Hourglass } from 'lucide-react';
import Alert from '../components/Alert';
import BoasVindas from '../components/BoasVindas';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Indicadores from '../components/Indicadores';
import ProximasAcoes from '../components/ProximasAcoes';
import type { Acao } from '../components/ProximasAcoes';
import ProximasBancas from '../components/ProximasBancas';
import { useSessaoAtiva } from '../contexts/sessao';
import { useRecurso } from '../hooks/useRecurso';
import type { Aluno } from '../models/Aluno';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import { STATUS_ATIVOS, contarBancas, proximasBancas } from '../models/Banca';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { alunoService } from '../services/alunoService';
import { arquivoService } from '../services/arquivoService';
import { bancaService } from '../services/bancaService';
import type { BancaDetalhada } from '../services/bancaService';
import { periodoService } from '../services/periodoService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { formatarData, formatarDataHora, formatarHora, formatarNota, formatarRotulo } from '../utils/formatar';

interface DadosPainelAluno {
  tcc: Tcc | undefined;
  arquivos: ArquivoTcc[];
  bancas: BancaDetalhada[];
  tccs: Tcc[];
  alunos: Aluno[];
  salas: Sala[];
  periodo: PeriodoLetivo | undefined;
}

const etapas = ['TCC cadastrado', 'PDF aprovado', 'Banca solicitada', 'Banca confirmada', 'Resultado'];

const dadosVazios: DadosPainelAluno = { tcc: undefined, arquivos: [], bancas: [], tccs: [], alunos: [], salas: [], periodo: undefined };

export default function PainelAluno() {
  const { usuario, alunoId } = useSessaoAtiva();
  const buscar = useCallback(async (): Promise<DadosPainelAluno> => {
    const [tcc, bancas, tccs, alunos, salas] = await Promise.all([
      alunoId ? tccService.buscarDoAluno(alunoId) : Promise.resolve(undefined),
      bancaService.listarDetalhadas(),
      tccService.listar(),
      alunoService.listarComUsuario(),
      salaService.listar(),
    ]);
    const [arquivos, periodo] = tcc
      ? await Promise.all([arquivoService.listarPorTcc(tcc.id), periodoService.buscarPorId(tcc.periodoId)])
      : [[], undefined];
    return { tcc, arquivos, bancas, tccs, alunos, salas, periodo };
  }, [alunoId]);
  const { dados, carregando, erro } = useRecurso(buscar, dadosVazios);
  const { tcc, arquivos, bancas, tccs, alunos, salas, periodo } = dados;

  const minhaBanca = tcc ? bancas.filter((b) => b.tccId === tcc.id).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0] : undefined;
  const contagem = contarBancas(bancas);

  let etapaAtual = 0;
  if (tcc) etapaAtual = 1;
  if (tcc && tcc.status !== 'EM_ANDAMENTO') etapaAtual = 2;
  if (minhaBanca && STATUS_ATIVOS.includes(minhaBanca.status)) etapaAtual = 3;
  if (minhaBanca?.status === 'CONFIRMADA') etapaAtual = 4;
  if (minhaBanca?.status === 'REALIZADA') etapaAtual = 5;

  const acoes: Acao[] = [];
  const ultima = [...arquivos].sort((a, b) => b.versao - a.versao)[0];
  if (!tcc) acoes.push({ titulo: 'Cadastre seu TCC', descricao: 'Informe título, resumo, orientador e período.', caminho: '/meu-tcc', tom: 'pendente' });
  else if (tcc.status === 'EM_ANDAMENTO' || tcc.status === 'REPROVADO') {
    if (!ultima)
      acoes.push({
        titulo: 'Envie o PDF pré-banca',
        descricao: periodo ? `Prazo: ${formatarData(periodo.prazoEnvioPreBanca)}.` : 'Envie a primeira versão do trabalho.',
        caminho: '/envio-pdf',
        tom: 'pendente',
      });
    else if (ultima.status === 'PENDENTE')
      acoes.push({ titulo: 'Aguardando o orientador', descricao: `A versão ${ultima.versao} está em análise.`, caminho: '/envio-pdf', tom: 'info' });
    else if (ultima.status === 'REJEITADO')
      acoes.push({
        titulo: 'Envie uma nova versão',
        descricao: ultima.observacao || 'A última versão foi rejeitada pelo orientador.',
        caminho: '/envio-pdf',
        tom: 'pendente',
      });
  } else if (tcc.status === 'APTO_BANCA' && !(minhaBanca && STATUS_ATIVOS.includes(minhaBanca.status)))
    acoes.push({ titulo: 'Solicite a banca', descricao: 'Seu PDF foi aprovado. Escolha os membros, a data e o local.', caminho: '/solicitar-banca', tom: 'pendente' });
  if (minhaBanca?.status === 'SOLICITADA' || minhaBanca?.status === 'REAGENDADA')
    acoes.push({ titulo: 'Banca aguardando confirmação', descricao: 'A coordenação ainda vai confirmar a data.', caminho: '/solicitar-banca', tom: 'info' });
  if (minhaBanca?.status === 'CONFIRMADA')
    acoes.push({
      titulo: `Sua defesa é em ${formatarDataHora(minhaBanca.dataHoraInicio)}`,
      descricao: minhaBanca.salaId ? (salas.find((s) => s.id === minhaBanca.salaId)?.nome ?? '') : 'Banca remota',
      caminho: '/solicitar-banca',
      tom: 'ok',
    });
  if (minhaBanca?.status === 'REALIZADA' && minhaBanca.resultado) {
    acoes.push({
      titulo: `Resultado: ${formatarRotulo(minhaBanca.resultado)}`,
      descricao: `Nota final ${formatarNota(minhaBanca.notaFinal)}.`,
      caminho: `/bancas/${minhaBanca.id}/ata`,
      tom: minhaBanca.resultado === 'REPROVADO' ? 'pendente' : 'ok',
    });
    if (minhaBanca.resultado === 'APROVADO_COM_RESSALVAS' && tcc?.status === 'APROVADO_COM_RESSALVAS')
      acoes.push({
        titulo: 'Envie a versão corrigida',
        descricao: minhaBanca.prazoCorrecoes ? `Prazo: ${formatarData(minhaBanca.prazoCorrecoes)}.` : 'Faça as correções pedidas pela banca.',
        caminho: '/envio-pdf',
        tom: 'pendente',
      });
    if (minhaBanca.resultado === 'APROVADO' && tcc?.status === 'APROVADO')
      acoes.push({ titulo: 'Envie a versão final', descricao: 'Última etapa antes da conclusão.', caminho: '/envio-pdf', tom: 'pendente' });
  }

  const nomeAluno = (b: BancaDetalhada) => {
    const t = tccs.find((x) => x.id === b.tccId);
    return alunos.find((a) => a.id === t?.alunoId)?.usuario?.nome ?? '—';
  };

  return (
    <>
      <BoasVindas
        nome={usuario.nome}
        subtitulo="Acompanhe cada etapa do seu trabalho até a defesa."
        chamada="Do primeiro PDF ao dia da defesa."
        atalho={tcc ? { caminho: '/envio-pdf', rotulo: 'Envio do PDF' } : { caminho: '/meu-tcc', rotulo: 'Cadastrar TCC' }}
      />
      {erro && <Alert variant="danger">{erro}</Alert>}
      {carregando ? (
        <Carregando />
      ) : (
        <>
          <Indicadores
            itens={[
              { rotulo: 'Bancas aguardando confirmação no curso', valor: contagem.solicitadas, icone: Hourglass },
              { rotulo: 'Bancas confirmadas', valor: contagem.confirmadas, icone: CalendarCheck },
              { rotulo: 'Bancas realizadas', valor: contagem.realizadas, icone: CircleCheckBig },
            ]}
          />
          <Card title="Situação do meu TCC" subtitulo={tcc?.titulo ?? 'Nenhum trabalho cadastrado'}>
            <ol className="etapas">
              {etapas.map((etapa, i) => (
                <li key={etapa} className={i < etapaAtual ? 'feita' : i === etapaAtual ? 'atual' : ''}>
                  <span>{i + 1}</span>
                  {etapa}
                </li>
              ))}
            </ol>
          </Card>
          <div className="row">
            <div className="col-lg-7">
              <ProximasAcoes acoes={acoes} />
            </div>
            <div className="col-lg-5">
              <ProximasBancas
                titulo="Próximas defesas do curso"
                itens={proximasBancas(bancas).map((b) => ({
                  id: b.id,
                  dia: formatarData(b.dataHoraInicio).slice(0, 5),
                  hora: formatarHora(b.dataHoraInicio),
                  titulo: nomeAluno(b),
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
