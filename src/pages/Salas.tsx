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
import type { Sala, NovaSala } from '../models/Sala';
import { bancaService } from '../services/bancaService';
import { salaService } from '../services/salaService';
import { useRecurso } from '../hooks/useRecurso';

interface FormularioSala {
  nome: string;
  bloco: string;
  capacidade: string;
  possuiProjetor: boolean;
}

type ErrosSala = Partial<Record<keyof FormularioSala, string>>;

const formularioVazio: FormularioSala = { nome: '', bloco: '', capacidade: '', possuiProjetor: false };

function validar(form: FormularioSala, salas: Sala[], idEditando: number | null): ErrosSala {
  const erros: ErrosSala = {};
  const capacidade = Number(form.capacidade);
  if (!form.nome.trim()) erros.nome = 'Informe o nome da sala.';
  else if (
    salas.some(
      (s) =>
        s.id !== idEditando &&
        s.nome.trim().toLowerCase() === form.nome.trim().toLowerCase() &&
        s.bloco.trim().toLowerCase() === form.bloco.trim().toLowerCase(),
    )
  )
    erros.nome = 'Já existe uma sala com esse nome neste bloco.';
  if (!form.bloco.trim()) erros.bloco = 'Informe o bloco.';
  if (!form.capacidade) erros.capacidade = 'Informe a capacidade.';
  else if (!Number.isInteger(capacidade) || capacidade <= 0) erros.capacidade = 'A capacidade deve ser um número inteiro maior que zero.';
  return erros;
}

export default function Salas() {
  const { dados: salas, carregando, erro: erroCarga, recarregar } = useRecurso(salaService.listar, []);
  const [mensagem, setMensagem] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [idEditando, setIdEditando] = useState<number | null>(null);
  const [form, setForm] = useState<FormularioSala>(formularioVazio);
  const [erros, setErros] = useState<ErrosSala>({});
  const [salvando, setSalvando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<Sala | null>(null);

  function abrirNova() {
    setIdEditando(null);
    setForm(formularioVazio);
    setErros({});
    setModalAberto(true);
  }

  function abrirEdicao(sala: Sala) {
    setIdEditando(sala.id);
    setForm({ nome: sala.nome, bloco: sala.bloco, capacidade: String(sala.capacidade), possuiProjetor: sala.possuiProjetor });
    setErros({});
    setModalAberto(true);
  }

  function alterar(e: ChangeEvent<HTMLInputElement>) {
    const { name, value, type, checked } = e.target;
    setForm((anterior) => ({ ...anterior, [name]: type === 'checkbox' ? checked : value }));
    setErros((anterior) => ({ ...anterior, [name]: undefined }));
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const encontrados = validar(form, salas, idEditando);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    const dados: NovaSala = {
      nome: form.nome.trim(),
      bloco: form.bloco.trim(),
      capacidade: Number(form.capacidade),
      possuiProjetor: form.possuiProjetor,
    };
    setSalvando(true);
    try {
      if (idEditando) await salaService.atualizar(idEditando, dados);
      else await salaService.criar(dados);
      setModalAberto(false);
      setMensagem({ tipo: 'success', texto: idEditando ? 'Sala atualizada.' : 'Sala cadastrada.' });
      recarregar();
    } catch (erro) {
      setMensagem({ tipo: 'danger', texto: erro instanceof Error ? erro.message : 'Erro ao salvar a sala.' });
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!paraExcluir) return;
    setSalvando(true);
    try {
      const bancas = await bancaService.listarPorSala(paraExcluir.id);
      if (bancas.some((b) => b.status !== 'CANCELADA')) {
        setMensagem({ tipo: 'danger', texto: `A ${paraExcluir.nome} tem bancas marcadas e não pode ser excluída.` });
      } else {
        await salaService.excluir(paraExcluir.id);
        setMensagem({ tipo: 'success', texto: 'Sala excluída.' });
        recarregar();
      }
    } catch (erro) {
      setMensagem({ tipo: 'danger', texto: erro instanceof Error ? erro.message : 'Erro ao excluir a sala.' });
    } finally {
      setSalvando(false);
      setParaExcluir(null);
    }
  }

  const colunas: Coluna<Sala>[] = [
    { titulo: 'Sala', render: (s) => <strong>{s.nome}</strong> },
    { titulo: 'Bloco', campo: 'bloco' },
    { titulo: 'Capacidade', render: (s) => `${s.capacidade} pessoas` },
    {
      titulo: 'Projetor',
      render: (s) => (s.possuiProjetor ? <Badge variant="success">Sim</Badge> : <Badge>Não</Badge>),
    },
  ];

  return (
    <>
      <CabecalhoPagina
        sobretitulo="CADASTROS"
        titulo="Salas"
        descricao="Espaços disponíveis para as defesas presenciais e híbridas."
        acoes={
          <Button onClick={abrirNova}>
            <Plus size={16} /> Nova sala
          </Button>
        }
      />
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}
      <Card title="Salas cadastradas" subtitulo={`${salas.length} sala(s)`}>
        {carregando ? (
          <Carregando />
        ) : (
          <Table
            columns={colunas}
            data={salas}
            mensagemVazia="Nenhuma sala cadastrada."
            renderActions={(s) => (
              <>
                <Button size="sm" variant="outline-primary" onClick={() => abrirEdicao(s)}>
                  <Pencil size={14} /> Editar
                </Button>
                <Button size="sm" variant="outline-danger" onClick={() => setParaExcluir(s)}>
                  <Trash2 size={14} /> Excluir
                </Button>
              </>
            )}
          />
        )}
      </Card>

      <Modal show={modalAberto} title={idEditando ? 'Editar sala' : 'Nova sala'} onClose={() => setModalAberto(false)}>
        <form onSubmit={salvar} noValidate>
          <div className="row">
            <Input className="col-md-7" label="Nome" name="nome" value={form.nome} onChange={alterar} error={erros.nome} placeholder="Ex.: Sala 101" />
            <Input className="col-md-5" label="Bloco" name="bloco" value={form.bloco} onChange={alterar} error={erros.bloco} placeholder="Ex.: A" />
          </div>
          <Input
            label="Capacidade"
            name="capacidade"
            type="number"
            min={1}
            value={form.capacidade}
            onChange={alterar}
            error={erros.capacidade}
          />
          <div className="form-check mb-4">
            <input
              className="form-check-input"
              type="checkbox"
              id="campo-projetor"
              name="possuiProjetor"
              checked={form.possuiProjetor}
              onChange={alterar}
            />
            <label className="form-check-label" htmlFor="campo-projetor">
              Possui projetor
            </label>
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
        titulo="Excluir sala"
        processando={salvando}
        onConfirmar={excluir}
        onClose={() => setParaExcluir(null)}
      >
        Deseja excluir a <strong>{paraExcluir?.nome}</strong> do bloco {paraExcluir?.bloco}?
      </ModalConfirmacao>
    </>
  );
}
