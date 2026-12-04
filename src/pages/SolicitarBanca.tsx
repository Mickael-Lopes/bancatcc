import { useCallback, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Send } from 'lucide-react';
import Alert from '../components/Alert';
import { BadgeStatus } from '../components/Badge';
import Button from '../components/Button';
import CabecalhoPagina from '../components/CabecalhoPagina';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import EstadoVazio from '../components/EstadoVazio';
import Input from '../components/Input';
import Select from '../components/Select';
import Table from '../components/Table';
import { useSessaoAtiva } from '../contexts/sessao';
import { useRecurso } from '../hooks/useRecurso';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import { STATUS_ATIVOS, encontrarConflitoMembros, encontrarConflitoSala, fimDaBanca } from '../models/Banca';
import type { ModalidadeBanca, NovaBanca } from '../models/Banca';
import type { MembroBanca, PapelMembro } from '../models/MembroBanca';
import { calcularHorariosLivres } from '../models/Disponibilidade';
import type { Disponibilidade } from '../models/Disponibilidade';
import { dentroDaJanela } from '../models/PeriodoLetivo';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Professor } from '../models/Professor';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { arquivoService } from '../services/arquivoService';
import { bancaService, membroBancaService } from '../services/bancaService';
import { disponibilidadeService } from '../services/disponibilidadeService';
import type { BancaDetalhada } from '../services/bancaService';
import { notificacaoService } from '../services/notificacaoService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { usuarioService } from '../services/usuarioService';
import { formatarData, formatarDataHora, formatarHora, formatarNota, formatarRotulo } from '../utils/formatar';

interface DadosSolicitacao {
  tcc: Tcc | undefined;
  arquivoAprovado: ArquivoTcc | undefined;
  periodo: PeriodoLetivo | undefined;
  professores: Professor[];
  salas: Sala[];
  bancas: BancaDetalhada[];
  disponibilidades: Disponibilidade[];
}

interface FormularioBanca {
  presidenteId: string;
  avaliador1Id: string;
  avaliador2Id: string;
  suplenteId: string;
  dataHora: string;
  duracaoMinutos: string;
  modalidade: ModalidadeBanca | '';
  salaId: string;
  linkRemoto: string;
}

type ErrosBanca = Partial<Record<keyof FormularioBanca | 'geral', string>>;

const formularioVazio: FormularioBanca = {
  presidenteId: '',
  avaliador1Id: '',
  avaliador2Id: '',
  suplenteId: '',
  dataHora: '',
  duracaoMinutos: '90',
  modalidade: '',
  salaId: '',
  linkRemoto: '',
};

const dadosVazios: DadosSolicitacao = {
  tcc: undefined,
  arquivoAprovado: undefined,
  periodo: undefined,
  professores: [],
  salas: [],
  bancas: [],
  disponibilidades: [],
};

const modalidades: ModalidadeBanca[] = ['PRESENCIAL', 'REMOTA', 'HIBRIDA'];

function precisaSala(modalidade: ModalidadeBanca | '') {
  return modalidade === 'PRESENCIAL' || modalidade === 'HIBRIDA';
}

function precisaLink(modalidade: ModalidadeBanca | '') {
  return modalidade === 'REMOTA' || modalidade === 'HIBRIDA';
}

function validar(form: FormularioBanca, presidenteId: string, dados: DadosSolicitacao): ErrosBanca {
  const erros: ErrosBanca = {};
  const { tcc, periodo, salas, bancas, professores } = dados;
  if (!tcc) return erros;
  if (!presidenteId) erros.presidenteId = 'Selecione o presidente da banca.';
  if (!form.avaliador1Id) erros.avaliador1Id = 'Selecione o primeiro avaliador.';
  if (!form.avaliador2Id) erros.avaliador2Id = 'Selecione o segundo avaliador.';
  if (!form.suplenteId) erros.suplenteId = 'Selecione o suplente.';
  const escolhidos = [presidenteId, form.avaliador1Id, form.avaliador2Id, form.suplenteId].filter(Boolean);
  if (new Set(escolhidos).size !== escolhidos.length) erros.geral = 'Um professor não pode ocupar dois lugares na mesma banca.';
  const orientadores = [String(tcc.orientadorId), String(tcc.coorientadorId ?? '')];
  if (orientadores.includes(form.avaliador1Id)) erros.avaliador1Id = 'Orientador e coorientador não podem ser avaliadores.';
  if (orientadores.includes(form.avaliador2Id)) erros.avaliador2Id = 'Orientador e coorientador não podem ser avaliadores.';

  if (!form.dataHora) erros.dataHora = 'Informe a data e o horário.';
  else if (new Date(form.dataHora) <= new Date()) erros.dataHora = 'Escolha uma data futura.';
  else if (periodo && !dentroDaJanela(periodo, form.dataHora))
    erros.dataHora = `As bancas deste período vão de ${formatarData(periodo.inicioAgendamento)} a ${formatarData(periodo.fimAgendamento)}.`;

  if (!form.modalidade) erros.modalidade = 'Selecione a modalidade.';
  if (precisaSala(form.modalidade) && !form.salaId) erros.salaId = 'Selecione a sala.';
  if (precisaLink(form.modalidade)) {
    if (!form.linkRemoto.trim()) erros.linkRemoto = 'Informe o link da sala virtual.';
    else if (!/^https:\/\/\S+\.\S+/.test(form.linkRemoto.trim())) erros.linkRemoto = 'O link precisa começar com https://';
  }

  if (form.dataHora && !erros.dataHora) {
    const horario = { dataHoraInicio: form.dataHora, duracaoMinutos: Number(form.duracaoMinutos) };
    if (precisaSala(form.modalidade) && form.salaId) {
      const conflito = encontrarConflitoSala({ ...horario, salaId: Number(form.salaId) }, bancas);
      if (conflito) {
        const sala = salas.find((s) => s.id === conflito.salaId);
        erros.salaId = `A ${sala?.nome ?? 'sala'} já está reservada das ${formatarHora(conflito.dataHoraInicio)} às ${formatarHora(fimDaBanca(conflito))} para outra banca.`;
      }
    }
    const conflitoMembro = encontrarConflitoMembros(escolhidos.map(Number), horario, bancas);
    if (conflitoMembro) {
      const nome = professores.find((p) => p.id === conflitoMembro.professorId)?.usuario?.nome ?? 'Um dos professores';
      erros.geral = `${nome} já participa de outra banca entre ${formatarHora(conflitoMembro.banca.dataHoraInicio)} e ${formatarHora(fimDaBanca(conflitoMembro.banca))} desse dia.`;
    }
  }
  return erros;
}

export default function SolicitarBanca() {
  const { alunoId, usuario } = useSessaoAtiva();
  const buscar = useCallback(async (): Promise<DadosSolicitacao> => {
    const tcc = alunoId ? await tccService.buscarDoAluno(alunoId) : undefined;
    if (!tcc) return dadosVazios;
    const [arquivos, periodo, professores, salas, bancas, disponibilidades] = await Promise.all([
      arquivoService.listarPorTcc(tcc.id),
      periodoService.buscarPorId(tcc.periodoId),
      professorService.listarComUsuario(),
      salaService.listar(),
      bancaService.listarDetalhadas(),
      disponibilidadeService.listar(),
    ]);
    const arquivoAprovado = arquivos
      .filter((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR')
      .sort((a, b) => b.versao - a.versao)[0];
    return { tcc, arquivoAprovado, periodo, professores, salas, bancas, disponibilidades };
  }, [alunoId]);
  const { dados, carregando, erro, recarregar } = useRecurso(buscar, dadosVazios);
  const [form, setForm] = useState<FormularioBanca>(formularioVazio);
  const [erros, setErros] = useState<ErrosBanca>({});
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null);

  const { tcc, arquivoAprovado, periodo, professores, salas, bancas, disponibilidades } = dados;
  const bancaAtual = tcc
    ? bancas.filter((b) => b.tccId === tcc.id).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0]
    : undefined;
  const temBancaAtiva = Boolean(bancaAtual && STATUS_ATIVOS.includes(bancaAtual.status));
  const presidenteId = form.presidenteId || (tcc ? String(tcc.orientadorId) : '');
  const nomeProfessor = (id: number) => professores.find((p) => p.id === id)?.usuario?.nome ?? '—';
  const opcoesProfessores = professores.map((p) => ({
    value: p.id,
    label: `${p.usuario?.nome ?? ''} · ${formatarRotulo(p.titulacao)}${p.externo ? ` · externo (${p.instituicaoOrigem})` : ''}`,
  }));
  const opcoesSalas = salas.map((s) => {
    const ocupada =
      form.dataHora &&
      encontrarConflitoSala({ salaId: s.id, dataHoraInicio: form.dataHora, duracaoMinutos: Number(form.duracaoMinutos) }, bancas);
    return {
      value: s.id,
      label: `${s.nome} · bloco ${s.bloco} · ${s.capacidade} lugares${s.possuiProjetor ? ' · projetor' : ''}${ocupada ? ' (ocupada neste horário)' : ''}`,
    };
  });

  const titularesEscolhidos = [presidenteId, form.avaliador1Id, form.avaliador2Id].filter(Boolean).map(Number);
  const todosTitulares = titularesEscolhidos.length === 3 && new Set(titularesEscolhidos).size === 3;
  const horariosLivres = todosTitulares
    ? calcularHorariosLivres(titularesEscolhidos, disponibilidades, bancas, Number(form.duracaoMinutos)).filter(
        (h) => !periodo || dentroDaJanela(periodo, h),
      )
    : [];

  function alterar(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    setForm((anterior) => ({ ...anterior, [name]: value }));
    setErros((anterior) => ({ ...anterior, [name]: undefined, geral: undefined }));
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!tcc || !arquivoAprovado || !form.modalidade) {
      setErros(validar(form, presidenteId, dados));
      return;
    }
    setEnviando(true);
    setMensagem(null);
    try {
      const bancasAtualizadas = await bancaService.listarDetalhadas();
      const encontrados = validar(form, presidenteId, { ...dados, bancas: bancasAtualizadas });
      setErros(encontrados);
      if (Object.keys(encontrados).length > 0) return;
      const nova: NovaBanca = {
        tccId: tcc.id,
        salaId: precisaSala(form.modalidade) ? Number(form.salaId) : undefined,
        arquivoAvaliadoId: arquivoAprovado.id,
        dataHoraInicio: `${form.dataHora}:00`,
        duracaoMinutos: Number(form.duracaoMinutos),
        modalidade: form.modalidade,
        linkRemoto: precisaLink(form.modalidade) ? form.linkRemoto.trim() : '',
        status: 'SOLICITADA',
        criadoEm: new Date().toISOString(),
      };
      const banca = await bancaService.criar(nova);
      const membros: [string, PapelMembro][] = [
        [presidenteId, 'PRESIDENTE'],
        [form.avaliador1Id, 'AVALIADOR'],
        [form.avaliador2Id, 'AVALIADOR'],
        [form.suplenteId, 'SUPLENTE'],
      ];
      await Promise.all(
        membros.map(([id, papel]) =>
          membroBancaService.criar({ bancaId: banca.id, professorId: Number(id), papel, statusConvite: 'PENDENTE', respondidoEm: null }),
        ),
      );
      const quando = formatarDataHora(nova.dataHoraInicio);
      const coordenadores = await usuarioService.listarPorPerfil('COORDENADOR');
      await Promise.all([
        ...membros.map(([id, papel]) => {
          const professor = professores.find((p) => p.id === Number(id));
          return professor
            ? notificacaoService.notificar(
                professor.usuarioId,
                'CONVITE',
                `Você foi convidado como ${formatarRotulo(papel).toLowerCase()} da banca de ${usuario.nome} em ${quando}.`,
                banca.id,
              )
            : Promise.resolve(undefined);
        }),
        ...coordenadores.map((c) =>
          notificacaoService.notificar(c.id, 'AGENDAMENTO', `${usuario.nome} solicitou banca para ${quando}. Aguardando confirmação.`, banca.id),
        ),
      ]);
      setMensagem({ tipo: 'success', texto: 'Banca solicitada. Agora é só aguardar a confirmação da coordenação.' });
      setForm(formularioVazio);
      recarregar();
    } catch (falha) {
      setMensagem({ tipo: 'danger', texto: falha instanceof Error ? falha.message : 'Erro ao solicitar a banca.' });
    } finally {
      setEnviando(false);
    }
  }

  if (!alunoId) return <Alert variant="warning">Seu usuário não está vinculado a um cadastro de aluno. Procure a coordenação.</Alert>;

  function conteudo() {
    if (!tcc)
      return (
        <EstadoVazio titulo="Cadastre o TCC primeiro" descricao="A banca só pode ser solicitada para um trabalho cadastrado.">
          <Link className="btn btn-primary" to="/meu-tcc">
            Cadastrar TCC
          </Link>
        </EstadoVazio>
      );
    if (bancaAtual && (temBancaAtiva || tcc.status !== 'APTO_BANCA'))
      return (
        <Card
          title="Sua banca"
          subtitulo={`Solicitada em ${formatarDataHora(bancaAtual.criadoEm)}`}
          acoes={<BadgeStatus status={bancaAtual.status} />}
        >
          <dl className="info-lista mb-4">
            <div>
              <dt>Data e horário</dt>
              <dd>
                {formatarDataHora(bancaAtual.dataHoraInicio)} às {formatarHora(fimDaBanca(bancaAtual))}
              </dd>
            </div>
            <div>
              <dt>Modalidade</dt>
              <dd>{formatarRotulo(bancaAtual.modalidade)}</dd>
            </div>
            <div>
              <dt>Local</dt>
              <dd>
                {bancaAtual.salaId ? salas.find((s) => s.id === bancaAtual.salaId)?.nome : 'Remota'}
                {bancaAtual.linkRemoto && (
                  <>
                    {' · '}
                    <a href={bancaAtual.linkRemoto} target="_blank" rel="noreferrer" className="link-arquivo">
                      link da sala virtual
                    </a>
                  </>
                )}
              </dd>
            </div>
          </dl>
          <Table<MembroBanca>
            columns={[
              { titulo: 'Professor', render: (m) => nomeProfessor(m.professorId) },
              { titulo: 'Papel', render: (m) => formatarRotulo(m.papel) },
              { titulo: 'Convite', render: (m) => <BadgeStatus status={m.statusConvite} /> },
            ]}
            data={bancaAtual.membrosBanca}
          />
          {bancaAtual.status === 'REALIZADA' && bancaAtual.resultado && (
            <div className="resultado-banca mt-3">
              <div>
                <span className="eyebrow">RESULTADO</span>
                <strong>{formatarRotulo(bancaAtual.resultado)}</strong>
              </div>
              <div>
                <span className="eyebrow">NOTA FINAL</span>
                <strong>{formatarNota(bancaAtual.notaFinal)}</strong>
              </div>
              <div>
                <span className="eyebrow">PRAZO PARA CORREÇÕES</span>
                <strong>{bancaAtual.prazoCorrecoes ? formatarData(bancaAtual.prazoCorrecoes) : '—'}</strong>
              </div>
              <Link className="btn btn-sm btn-outline-primary align-self-center" to={`/bancas/${bancaAtual.id}/ata`}>
                <FileText size={14} /> Ver ata
              </Link>
            </div>
          )}
        </Card>
      );
    if (tcc.status !== 'APTO_BANCA' || !arquivoAprovado)
      return (
        <Alert variant="info">
          A banca só pode ser solicitada quando o TCC estiver <strong>apto para banca</strong>, ou seja, depois que o orientador aprovar a
          versão pré-banca do PDF. Situação atual: <BadgeStatus status={tcc.status} />
        </Alert>
      );
    return (
      <Card title="Dados da banca" subtitulo={`${tcc.titulo} · PDF avaliado: ${arquivoAprovado.nomeOriginal} (v${arquivoAprovado.versao})`}>
        {erros.geral && <Alert variant="danger">{erros.geral}</Alert>}
        <form onSubmit={enviar} noValidate>
          <h3 className="mb-3">Membros</h3>
          <div className="row">
            <Select
              className="col-md-6"
              label="Presidente"
              name="presidenteId"
              value={presidenteId}
              onChange={alterar}
              error={erros.presidenteId}
              options={opcoesProfessores}
            />
            <Select
              className="col-md-6"
              label="Suplente"
              name="suplenteId"
              value={form.suplenteId}
              onChange={alterar}
              error={erros.suplenteId}
              placeholder="Selecione"
              options={opcoesProfessores}
            />
            <Select
              className="col-md-6"
              label="Avaliador 1"
              name="avaliador1Id"
              value={form.avaliador1Id}
              onChange={alterar}
              error={erros.avaliador1Id}
              placeholder="Selecione"
              options={opcoesProfessores}
            />
            <Select
              className="col-md-6"
              label="Avaliador 2"
              name="avaliador2Id"
              value={form.avaliador2Id}
              onChange={alterar}
              error={erros.avaliador2Id}
              placeholder="Selecione"
              options={opcoesProfessores}
            />
          </div>
          <h3 className="mb-3 mt-2">Data e local</h3>
          {periodo && (
            <p className="small">
              Janela de agendamento do período {periodo.descricao}: {formatarData(periodo.inicioAgendamento)} a{' '}
              {formatarData(periodo.fimAgendamento)}.
            </p>
          )}
          <div className="horarios-livres">
            <span className="form-label d-block">Horários livres em comum</span>
            {!todosTitulares ? (
              <p className="small mb-0">Escolha o presidente e os dois avaliadores para ver os horários em que todos estão disponíveis.</p>
            ) : horariosLivres.length === 0 ? (
              <p className="small mb-0">
                Os professores escolhidos não têm horários livres em comum para {form.duracaoMinutos} minutos. Troque algum membro ou combine
                uma data diretamente com eles.
              </p>
            ) : (
              <div className="d-flex flex-wrap gap-2">
                {horariosLivres.map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={`horario ${form.dataHora === h ? 'active' : ''}`}
                    onClick={() => {
                      setForm((anterior) => ({ ...anterior, dataHora: h }));
                      setErros((anterior) => ({ ...anterior, dataHora: undefined, geral: undefined }));
                    }}
                  >
                    {formatarData(h)} · {formatarHora(h)}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="row">
            <Input
              className="col-md-4"
              label="Data e horário de início"
              name="dataHora"
              type="datetime-local"
              value={form.dataHora}
              onChange={alterar}
              error={erros.dataHora}
            />
            <Select
              className="col-md-4"
              label="Duração"
              name="duracaoMinutos"
              value={form.duracaoMinutos}
              onChange={alterar}
              options={[60, 90, 120].map((m) => ({ value: m, label: `${m} minutos` }))}
            />
            <Select
              className="col-md-4"
              label="Modalidade"
              name="modalidade"
              value={form.modalidade}
              onChange={alterar}
              error={erros.modalidade}
              placeholder="Selecione"
              options={modalidades.map((m) => ({ value: m, label: formatarRotulo(m) }))}
            />
            {precisaSala(form.modalidade) && (
              <Select
                className="col-md-6"
                label="Sala"
                name="salaId"
                value={form.salaId}
                onChange={alterar}
                error={erros.salaId}
                placeholder="Selecione"
                options={opcoesSalas}
              />
            )}
            {precisaLink(form.modalidade) && (
              <Input
                className="col-md-6"
                label="Link da sala virtual"
                name="linkRemoto"
                type="url"
                placeholder="https://meet.google.com/..."
                value={form.linkRemoto}
                onChange={alterar}
                error={erros.linkRemoto}
              />
            )}
          </div>
          <div className="d-flex justify-content-end">
            <Button type="submit" carregando={enviando}>
              <Send size={15} /> Solicitar banca
            </Button>
          </div>
        </form>
      </Card>
    );
  }

  return (
    <>
      <CabecalhoPagina
        sobretitulo="DEFESA"
        titulo="Solicitar banca"
        descricao="Escolha os professores, a data e o local. A coordenação confirma o agendamento."
      />
      {erro && <Alert variant="danger">{erro}</Alert>}
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}
      {carregando ? <Carregando /> : conteudo()}
    </>
  );
}
