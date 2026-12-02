import { useCallback, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Check, Eye, FileText, X } from 'lucide-react';
import Alert from '../components/Alert';
import { BadgeStatus } from '../components/Badge';
import Button from '../components/Button';
import CabecalhoPagina from '../components/CabecalhoPagina';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Select from '../components/Select';
import Table from '../components/Table';
import type { Coluna } from '../components/Table';
import TextArea from '../components/TextArea';
import { useRecurso } from '../hooks/useRecurso';
import type { Aluno } from '../models/Aluno';
import { STATUS_ATIVOS, encontrarConflitoMembros, encontrarConflitoSala, fimDaBanca, statusBancas } from '../models/Banca';
import type { Banca, StatusBanca } from '../models/Banca';
import type { MembroBanca } from '../models/MembroBanca';
import { dentroDaJanela } from '../models/PeriodoLetivo';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Professor } from '../models/Professor';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { alunoService } from '../services/alunoService';
import { bancaService } from '../services/bancaService';
import type { BancaDetalhada } from '../services/bancaService';
import { notificacaoService } from '../services/notificacaoService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { formatarData, formatarDataHora, formatarHora, formatarNota, formatarRotulo, paraInputDataHora } from '../utils/formatar';

interface DadosAgenda {
  bancas: BancaDetalhada[];
  tccs: Tcc[];
  alunos: Aluno[];
  salas: Sala[];
  professores: Professor[];
  periodos: PeriodoLetivo[];
}

type Acao = 'detalhes' | 'confirmar' | 'reagendar' | 'cancelar';

interface FormularioReagendamento {
  dataHora: string;
  duracaoMinutos: string;
  salaId: string;
  motivo: string;
}

type ErrosReagendamento = Partial<Record<keyof FormularioReagendamento | 'geral', string>>;

const dadosVazios: DadosAgenda = { bancas: [], tccs: [], alunos: [], salas: [], professores: [], periodos: [] };

async function buscarAgenda(): Promise<DadosAgenda> {
  const [bancas, tccs, alunos, salas, professores, periodos] = await Promise.all([
    bancaService.listarDetalhadas(),
    tccService.listar(),
    alunoService.listarComUsuario(),
    salaService.listar(),
    professorService.listarComUsuario(),
    periodoService.listar(),
  ]);
  return { bancas, tccs, alunos, salas, professores, periodos };
}

export default function AgendaBancas() {
  const { dados, carregando, erro, recarregar } = useRecurso(buscarAgenda, dadosVazios);
  const [filtro, setFiltro] = useState<StatusBanca | 'TODAS'>('TODAS');
  const [selecionada, setSelecionada] = useState<BancaDetalhada | null>(null);
  const [acao, setAcao] = useState<Acao | null>(null);
  const [form, setForm] = useState<FormularioReagendamento>({ dataHora: '', duracaoMinutos: '90', salaId: '', motivo: '' });
  const [erros, setErros] = useState<ErrosReagendamento>({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null);

  const { bancas, tccs, alunos, salas, professores, periodos } = dados;
  const tccDa = (b: Banca) => tccs.find((t) => t.id === b.tccId);
  const alunoDa = (b: Banca) => alunos.find((a) => a.id === tccDa(b)?.alunoId);
  const nomeProfessor = (id: number) => professores.find((p) => p.id === id)?.usuario?.nome ?? '—';
  const nomeSala = (id: number | null) => (id ? (salas.find((s) => s.id === id)?.nome ?? '—') : 'Remota');
  const visiveis = bancas.filter((b) => filtro === 'TODAS' || b.status === filtro);
  const contar = (status: StatusBanca) => bancas.filter((b) => b.status === status).length;

  const fecharDialogo = useCallback(() => {
    setAcao(null);
    setSelecionada(null);
  }, []);

  function abrir(banca: BancaDetalhada, novaAcao: Acao) {
    setSelecionada(banca);
    setAcao(novaAcao);
    setErros({});
    setForm({
      dataHora: paraInputDataHora(banca.dataHoraInicio),
      duracaoMinutos: String(banca.duracaoMinutos),
      salaId: banca.salaId ? String(banca.salaId) : '',
      motivo: '',
    });
  }

  function alterar(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setForm((anterior) => ({ ...anterior, [name]: value }));
    setErros((anterior) => ({ ...anterior, [name]: undefined, geral: undefined }));
  }

  async function avisarEnvolvidos(banca: BancaDetalhada, texto: string) {
    const aluno = alunoDa(banca);
    const usuarios = banca.membrosBanca
      .map((m) => professores.find((p) => p.id === m.professorId)?.usuarioId)
      .filter((id): id is number => id !== undefined);
    if (aluno) usuarios.push(aluno.usuarioId);
    await Promise.all(usuarios.map((id) => notificacaoService.notificar(id, 'AGENDAMENTO', texto, banca.id)));
  }

  async function executar(trabalho: () => Promise<void>, sucesso: string) {
    setSalvando(true);
    try {
      await trabalho();
      setMensagem({ tipo: 'success', texto: sucesso });
      fecharDialogo();
      recarregar();
    } catch (falha) {
      setMensagem({ tipo: 'danger', texto: falha instanceof Error ? falha.message : 'Não foi possível concluir a ação.' });
    } finally {
      setSalvando(false);
    }
  }

  function confirmar() {
    if (!selecionada) return;
    const banca = selecionada;
    void executar(async () => {
      await bancaService.atualizar(banca.id, { status: 'CONFIRMADA' });
      await tccService.atualizar(banca.tccId, { status: 'AGENDADO' });
      await avisarEnvolvidos(
        banca,
        `Banca de ${alunoDa(banca)?.usuario?.nome ?? 'TCC'} confirmada para ${formatarDataHora(banca.dataHoraInicio)} (${nomeSala(banca.salaId)}).`,
      );
    }, 'Banca confirmada. Aluno e professores foram avisados.');
  }

  function cancelar() {
    if (!selecionada) return;
    if (form.motivo.trim().length < 5) {
      setErros({ motivo: 'Informe o motivo do cancelamento.' });
      return;
    }
    const banca = selecionada;
    void executar(async () => {
      await bancaService.atualizar(banca.id, { status: 'CANCELADA' });
      await tccService.atualizar(banca.tccId, { status: 'APTO_BANCA' });
      await avisarEnvolvidos(
        banca,
        `A banca de ${formatarDataHora(banca.dataHoraInicio)} foi cancelada pela coordenação. Motivo: ${form.motivo.trim()}`,
      );
    }, 'Banca cancelada. O aluno poderá solicitar uma nova data.');
  }

  async function reagendar() {
    if (!selecionada) return;
    const banca = selecionada;
    const encontrados: ErrosReagendamento = {};
    const periodo = periodos.find((p) => p.id === tccDa(banca)?.periodoId);
    const precisaSala = banca.modalidade !== 'REMOTA';
    if (!form.dataHora) encontrados.dataHora = 'Informe a nova data e horário.';
    else if (new Date(form.dataHora) <= new Date()) encontrados.dataHora = 'Escolha uma data futura.';
    else if (periodo && !dentroDaJanela(periodo, form.dataHora))
      encontrados.dataHora = `Fora da janela do período (${formatarData(periodo.inicioAgendamento)} a ${formatarData(periodo.fimAgendamento)}).`;
    if (precisaSala && !form.salaId) encontrados.salaId = 'Selecione a sala.';
    if (Object.keys(encontrados).length === 0) {
      setSalvando(true);
      try {
        const atuais = await bancaService.listarDetalhadas();
        const horario = { id: banca.id, dataHoraInicio: form.dataHora, duracaoMinutos: Number(form.duracaoMinutos) };
        const conflitoSala = precisaSala ? encontrarConflitoSala({ ...horario, salaId: Number(form.salaId) }, atuais) : undefined;
        if (conflitoSala)
          encontrados.salaId = `Sala ocupada das ${formatarHora(conflitoSala.dataHoraInicio)} às ${formatarHora(fimDaBanca(conflitoSala))}.`;
        const conflitoMembro = encontrarConflitoMembros(
          banca.membrosBanca.map((m) => m.professorId),
          horario,
          atuais,
        );
        if (conflitoMembro) encontrados.geral = `${nomeProfessor(conflitoMembro.professorId)} tem outra banca nesse horário.`;
      } catch (falha) {
        encontrados.geral = falha instanceof Error ? falha.message : 'Erro ao verificar conflitos.';
      } finally {
        setSalvando(false);
      }
    }
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    const dataHoraInicio = `${form.dataHora}:00`;
    await executar(async () => {
      await bancaService.atualizar(banca.id, {
        dataHoraInicio,
        duracaoMinutos: Number(form.duracaoMinutos),
        salaId: precisaSala ? Number(form.salaId) : null,
        status: 'REAGENDADA',
      });
      await avisarEnvolvidos(banca, `A banca foi reagendada para ${formatarDataHora(dataHoraInicio)} (${precisaSala ? nomeSala(Number(form.salaId)) : 'remota'}).`);
    }, 'Banca reagendada. Confirme a nova data quando todos estiverem de acordo.');
  }

  const colunas: Coluna<BancaDetalhada>[] = [
    {
      titulo: 'Data',
      render: (b) => (
        <div>
          <strong>{formatarData(b.dataHoraInicio)}</strong>
          <div className="small text-muted">
            {formatarHora(b.dataHoraInicio)} às {formatarHora(fimDaBanca(b))}
          </div>
        </div>
      ),
    },
    {
      titulo: 'Aluno e trabalho',
      render: (b) => (
        <div>
          <strong>{alunoDa(b)?.usuario?.nome ?? '—'}</strong>
          <div className="small text-muted texto-limitado">{tccDa(b)?.titulo}</div>
        </div>
      ),
    },
    {
      titulo: 'Local',
      render: (b) => (
        <div>
          {nomeSala(b.salaId)}
          <div className="small text-muted">{formatarRotulo(b.modalidade)}</div>
        </div>
      ),
    },
    {
      titulo: 'Convites',
      render: (b) => {
        const aceitos = b.membrosBanca.filter((m) => m.statusConvite === 'ACEITO').length;
        return `${aceitos}/${b.membrosBanca.length} aceitos`;
      },
    },
    {
      titulo: 'Status',
      render: (b) => (
        <div>
          <BadgeStatus status={b.status} />
          {b.resultado && (
            <div className="small text-muted mt-1">
              {formatarRotulo(b.resultado)} · {formatarNota(b.notaFinal)}
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <CabecalhoPagina sobretitulo="COORDENAÇÃO" titulo="Agenda de bancas" descricao="Confirme, reagende ou cancele as defesas solicitadas pelos alunos." />
      {erro && <Alert variant="danger">{erro}</Alert>}
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}
      <div className="filter-tabs">
        <button type="button" className={filtro === 'TODAS' ? 'active' : ''} onClick={() => setFiltro('TODAS')}>
          Todas ({bancas.length})
        </button>
        {statusBancas.map((s) => (
          <button key={s} type="button" className={filtro === s ? 'active' : ''} onClick={() => setFiltro(s)}>
            {formatarRotulo(s)} ({contar(s)})
          </button>
        ))}
      </div>
      <Card title="Bancas" subtitulo={`${visiveis.length} banca(s) neste filtro`}>
        {carregando ? (
          <Carregando />
        ) : (
          <Table
            columns={colunas}
            data={visiveis}
            mensagemVazia="Nenhuma banca com esse status."
            renderActions={(b) => (
              <>
                <Button size="sm" variant="outline-secondary" onClick={() => abrir(b, 'detalhes')}>
                  <Eye size={14} /> Detalhes
                </Button>
                {b.status === 'REALIZADA' && (
                  <Link className="btn btn-sm btn-outline-primary" to={`/bancas/${b.id}/ata`}>
                    <FileText size={14} /> Ata
                  </Link>
                )}
                {(b.status === 'SOLICITADA' || b.status === 'REAGENDADA') && (
                  <Button size="sm" variant="success" onClick={() => abrir(b, 'confirmar')}>
                    <Check size={14} /> Confirmar
                  </Button>
                )}
                {STATUS_ATIVOS.includes(b.status) && (
                  <>
                    <Button size="sm" variant="outline-primary" onClick={() => abrir(b, 'reagendar')}>
                      <CalendarClock size={14} /> Reagendar
                    </Button>
                    <Button size="sm" variant="outline-danger" onClick={() => abrir(b, 'cancelar')}>
                      <X size={14} /> Cancelar
                    </Button>
                  </>
                )}
              </>
            )}
          />
        )}
      </Card>

      <Modal show={acao === 'detalhes' && selecionada !== null} title="Detalhes da banca" onClose={fecharDialogo} tamanho="lg">
        {selecionada && (
          <>
            <h3>{tccDa(selecionada)?.titulo}</h3>
            <p>{alunoDa(selecionada)?.usuario?.nome}</p>
            <dl className="info-lista mb-4">
              <div>
                <dt>Data</dt>
                <dd>
                  {formatarDataHora(selecionada.dataHoraInicio)} às {formatarHora(fimDaBanca(selecionada))}
                </dd>
              </div>
              <div>
                <dt>Local</dt>
                <dd>
                  {nomeSala(selecionada.salaId)} · {formatarRotulo(selecionada.modalidade)}
                </dd>
              </div>
              {selecionada.linkRemoto && (
                <div>
                  <dt>Link</dt>
                  <dd className="text-break">{selecionada.linkRemoto}</dd>
                </div>
              )}
              {selecionada.resultado && (
                <div>
                  <dt>Resultado</dt>
                  <dd>
                    {formatarRotulo(selecionada.resultado)} · nota {formatarNota(selecionada.notaFinal)}
                  </dd>
                </div>
              )}
            </dl>
            <Table<MembroBanca>
              columns={[
                { titulo: 'Professor', render: (m) => nomeProfessor(m.professorId) },
                { titulo: 'Papel', render: (m) => formatarRotulo(m.papel) },
                { titulo: 'Convite', render: (m) => <BadgeStatus status={m.statusConvite} /> },
              ]}
              data={selecionada.membrosBanca}
            />
          </>
        )}
      </Modal>

      <Modal
        show={acao === 'confirmar' && selecionada !== null}
        title="Confirmar banca"
        onClose={fecharDialogo}
        rodape={
          <>
            <Button variant="outline-secondary" onClick={fecharDialogo} disabled={salvando}>
              Voltar
            </Button>
            <Button variant="success" onClick={confirmar} carregando={salvando}>
              Confirmar banca
            </Button>
          </>
        }
      >
        {selecionada && (
          <>
            <p>
              Confirmar a banca de <strong>{alunoDa(selecionada)?.usuario?.nome}</strong> em{' '}
              <strong>{formatarDataHora(selecionada.dataHoraInicio)}</strong> ({nomeSala(selecionada.salaId)})?
            </p>
            {selecionada.membrosBanca.some((m) => m.statusConvite !== 'ACEITO') && (
              <Alert variant="warning">Ainda há professores que não aceitaram o convite. Eles serão avisados da confirmação.</Alert>
            )}
          </>
        )}
      </Modal>

      <Modal
        show={acao === 'reagendar' && selecionada !== null}
        title="Reagendar banca"
        onClose={fecharDialogo}
        rodape={
          <>
            <Button variant="outline-secondary" onClick={fecharDialogo} disabled={salvando}>
              Voltar
            </Button>
            <Button onClick={() => void reagendar()} carregando={salvando}>
              Salvar nova data
            </Button>
          </>
        }
      >
        {erros.geral && <Alert variant="danger">{erros.geral}</Alert>}
        <div className="row">
          <Input
            className="col-md-7"
            label="Nova data e horário"
            name="dataHora"
            type="datetime-local"
            value={form.dataHora}
            onChange={alterar}
            error={erros.dataHora}
          />
          <Select
            className="col-md-5"
            label="Duração"
            name="duracaoMinutos"
            value={form.duracaoMinutos}
            onChange={alterar}
            options={[60, 90, 120].map((m) => ({ value: m, label: `${m} minutos` }))}
          />
        </div>
        {selecionada?.modalidade !== 'REMOTA' && (
          <Select
            label="Sala"
            name="salaId"
            value={form.salaId}
            onChange={alterar}
            error={erros.salaId}
            placeholder="Selecione"
            options={salas.map((s) => ({ value: s.id, label: `${s.nome} · bloco ${s.bloco}` }))}
          />
        )}
      </Modal>

      <Modal
        show={acao === 'cancelar' && selecionada !== null}
        title="Cancelar banca"
        onClose={fecharDialogo}
        rodape={
          <>
            <Button variant="outline-secondary" onClick={fecharDialogo} disabled={salvando}>
              Voltar
            </Button>
            <Button variant="danger" onClick={cancelar} carregando={salvando}>
              Cancelar banca
            </Button>
          </>
        }
      >
        <p>
          A banca de <strong>{selecionada ? alunoDa(selecionada)?.usuario?.nome : ''}</strong> será cancelada e o TCC volta para "apto para
          banca".
        </p>
        <TextArea label="Motivo" name="motivo" rows={3} value={form.motivo} onChange={alterar} error={erros.motivo} />
      </Modal>
    </>
  );
}
