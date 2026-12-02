import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import CabecalhoPagina from '../components/CabecalhoPagina';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Input from '../components/Input';
import Modal from '../components/Modal';
import ModalConfirmacao from '../components/ModalConfirmacao';
import Table from '../components/Table';
import type { Coluna } from '../components/Table';
import type { NovoPeriodoLetivo, PeriodoLetivo } from '../models/PeriodoLetivo';
import { periodoService } from '../services/periodoService';
import { tccService } from '../services/tccService';
import { formatarData } from '../utils/formatar';
import { useRecurso } from '../hooks/useRecurso';

type ErrosPeriodo = Partial<Record<keyof NovoPeriodoLetivo, string>>;

const formularioVazio: NovoPeriodoLetivo = {
  descricao: '',
  inicioAgendamento: '',
  fimAgendamento: '',
  prazoEnvioPreBanca: '',
  prazoEnvioVersaoFinal: '',
};

function validar(form: NovoPeriodoLetivo, periodos: PeriodoLetivo[], idEditando: number | null): ErrosPeriodo {
  const erros: ErrosPeriodo = {};
  if (!form.descricao.trim()) erros.descricao = 'Informe a descrição do período.';
  else if (!/^\d{4}-[12]$/.test(form.descricao.trim())) erros.descricao = 'Use o formato ano-semestre, por exemplo 2026-2.';
  else if (periodos.some((p) => p.id !== idEditando && p.descricao === form.descricao.trim()))
    erros.descricao = 'Esse período já está cadastrado.';
  if (!form.inicioAgendamento) erros.inicioAgendamento = 'Informe o início do agendamento.';
  if (!form.fimAgendamento) erros.fimAgendamento = 'Informe o fim do agendamento.';
  else if (form.inicioAgendamento && form.fimAgendamento < form.inicioAgendamento)
    erros.fimAgendamento = 'O fim precisa ser depois do início.';
  if (!form.prazoEnvioPreBanca) erros.prazoEnvioPreBanca = 'Informe o prazo de envio da versão pré-banca.';
  else if (form.fimAgendamento && form.prazoEnvioPreBanca > form.fimAgendamento)
    erros.prazoEnvioPreBanca = 'O envio pré-banca deve terminar antes do fim do agendamento.';
  if (!form.prazoEnvioVersaoFinal) erros.prazoEnvioVersaoFinal = 'Informe o prazo da versão final.';
  else if (form.fimAgendamento && form.prazoEnvioVersaoFinal < form.fimAgendamento)
    erros.prazoEnvioVersaoFinal = 'A versão final deve ser entregue depois das bancas.';
  return erros;
}

function situacao(periodo: PeriodoLetivo) {
  const hoje = new Date().toISOString().slice(0, 10);
  if (hoje < periodo.inicioAgendamento) return <Badge variant="info">Agendamento não iniciado</Badge>;
  if (hoje <= periodo.fimAgendamento) return <Badge variant="success">Agendamento aberto</Badge>;
  return <Badge>Agendamento encerrado</Badge>;
}

async function buscarPeriodos(): Promise<PeriodoLetivo[]> {
  const lista = await periodoService.listar();
  return lista.sort((a, b) => b.descricao.localeCompare(a.descricao));
}

export default function Periodos() {
  const { dados: periodos, carregando, erro: erroCarga, recarregar } = useRecurso(buscarPeriodos, []);
  const [mensagem, setMensagem] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [idEditando, setIdEditando] = useState<number | null>(null);
  const [form, setForm] = useState<NovoPeriodoLetivo>(formularioVazio);
  const [erros, setErros] = useState<ErrosPeriodo>({});
  const [salvando, setSalvando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<PeriodoLetivo | null>(null);


  function abrirNovo() {
    setIdEditando(null);
    setForm(formularioVazio);
    setErros({});
    setModalAberto(true);
  }

  function abrirEdicao(periodo: PeriodoLetivo) {
    const { id, ...dados } = periodo;
    setIdEditando(id);
    setForm(dados);
    setErros({});
    setModalAberto(true);
  }

  function alterar(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((anterior) => ({ ...anterior, [name]: value }));
    setErros((anterior) => ({ ...anterior, [name]: undefined }));
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const encontrados = validar(form, periodos, idEditando);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    setSalvando(true);
    try {
      const dados = { ...form, descricao: form.descricao.trim() };
      if (idEditando) await periodoService.atualizar(idEditando, dados);
      else await periodoService.criar(dados);
      setModalAberto(false);
      setMensagem({ tipo: 'success', texto: idEditando ? 'Período atualizado.' : 'Período cadastrado.' });
      recarregar();
    } catch (erro) {
      setMensagem({ tipo: 'danger', texto: erro instanceof Error ? erro.message : 'Erro ao salvar o período.' });
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!paraExcluir) return;
    setSalvando(true);
    try {
      const tccs = await tccService.listar();
      if (tccs.some((t) => t.periodoId === paraExcluir.id)) {
        setMensagem({ tipo: 'danger', texto: `O período ${paraExcluir.descricao} tem TCCs vinculados e não pode ser excluído.` });
      } else {
        await periodoService.excluir(paraExcluir.id);
        setMensagem({ tipo: 'success', texto: 'Período excluído.' });
        recarregar();
      }
    } catch (erro) {
      setMensagem({ tipo: 'danger', texto: erro instanceof Error ? erro.message : 'Erro ao excluir o período.' });
    } finally {
      setSalvando(false);
      setParaExcluir(null);
    }
  }

  const colunas: Coluna<PeriodoLetivo>[] = [
    { titulo: 'Período', render: (p) => <strong>{p.descricao}</strong> },
    { titulo: 'Janela de agendamento', render: (p) => `${formatarData(p.inicioAgendamento)} a ${formatarData(p.fimAgendamento)}` },
    { titulo: 'Prazo pré-banca', render: (p) => formatarData(p.prazoEnvioPreBanca) },
    { titulo: 'Prazo versão final', render: (p) => formatarData(p.prazoEnvioVersaoFinal) },
    { titulo: 'Situação', render: situacao },
  ];

  return (
    <>
      <CabecalhoPagina
        sobretitulo="CADASTROS"
        titulo="Períodos letivos"
        descricao="Janela em que as bancas podem ser marcadas e prazos para envio do PDF."
        acoes={
          <Button onClick={abrirNovo}>
            <Plus size={16} /> Novo período
          </Button>
        }
      />
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}
      <Card title="Períodos cadastrados">
        {carregando ? (
          <Carregando />
        ) : (
          <Table
            columns={colunas}
            data={periodos}
            mensagemVazia="Nenhum período cadastrado."
            renderActions={(p) => (
              <>
                <Button size="sm" variant="outline-primary" onClick={() => abrirEdicao(p)}>
                  <Pencil size={14} /> Editar
                </Button>
                <Button size="sm" variant="outline-danger" onClick={() => setParaExcluir(p)}>
                  <Trash2 size={14} /> Excluir
                </Button>
              </>
            )}
          />
        )}
      </Card>

      <Modal show={modalAberto} title={idEditando ? 'Editar período' : 'Novo período'} onClose={() => setModalAberto(false)}>
        <form onSubmit={salvar} noValidate>
          <Input label="Descrição" name="descricao" value={form.descricao} onChange={alterar} error={erros.descricao} placeholder="2026-2" />
          <div className="row">
            <Input
              className="col-md-6"
              label="Início do agendamento"
              name="inicioAgendamento"
              type="date"
              value={form.inicioAgendamento}
              onChange={alterar}
              error={erros.inicioAgendamento}
            />
            <Input
              className="col-md-6"
              label="Fim do agendamento"
              name="fimAgendamento"
              type="date"
              value={form.fimAgendamento}
              onChange={alterar}
              error={erros.fimAgendamento}
            />
            <Input
              className="col-md-6"
              label="Prazo de envio pré-banca"
              name="prazoEnvioPreBanca"
              type="date"
              value={form.prazoEnvioPreBanca}
              onChange={alterar}
              error={erros.prazoEnvioPreBanca}
            />
            <Input
              className="col-md-6"
              label="Prazo da versão final"
              name="prazoEnvioVersaoFinal"
              type="date"
              value={form.prazoEnvioVersaoFinal}
              onChange={alterar}
              error={erros.prazoEnvioVersaoFinal}
            />
          </div>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="outline-secondary" onClick={() => setModalAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" carregando={salvando}>
              Salvar
            </Button>
          </div>
        </form>
      </Modal>

      <ModalConfirmacao
        show={paraExcluir !== null}
        titulo="Excluir período"
        processando={salvando}
        onConfirmar={excluir}
        onClose={() => setParaExcluir(null)}
      >
        Deseja excluir o período <strong>{paraExcluir?.descricao}</strong>?
      </ModalConfirmacao>
    </>
  );
}
