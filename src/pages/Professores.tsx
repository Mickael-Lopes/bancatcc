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
import Select from '../components/Select';
import Table from '../components/Table';
import type { Coluna } from '../components/Table';
import { titulacoes } from '../models/Professor';
import type { Professor, Titulacao } from '../models/Professor';
import { membroBancaService } from '../services/bancaService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { usuarioService } from '../services/usuarioService';
import { formatarRotulo } from '../utils/formatar';
import { useRecurso } from '../hooks/useRecurso';

interface FormularioProfessor {
  nome: string;
  email: string;
  siape: string;
  titulacao: Titulacao | '';
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem: string;
}

type ErrosProfessor = Partial<Record<keyof FormularioProfessor, string>>;

type Filtro = 'TODOS' | 'INTERNOS' | 'EXTERNOS';

const formularioVazio: FormularioProfessor = {
  nome: '',
  email: '',
  siape: '',
  titulacao: '',
  areaAtuacao: '',
  externo: false,
  instituicaoOrigem: '',
};

const SENHA_INICIAL = '123';

async function validar(form: FormularioProfessor, editando: Professor | null): Promise<ErrosProfessor> {
  const erros: ErrosProfessor = {};
  if (form.nome.trim().length < 3) erros.nome = 'Informe o nome completo.';
  if (!form.email.trim()) erros.email = 'Informe o e-mail.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) erros.email = 'Digite um e-mail válido.';
  else if (await usuarioService.emailEmUso(form.email, editando?.usuarioId)) erros.email = 'Esse e-mail já pertence a outro usuário.';
  if (!form.siape.trim()) erros.siape = 'Informe o SIAPE.';
  else if (!/^\d{7}$/.test(form.siape.trim())) erros.siape = 'O SIAPE tem 7 dígitos.';
  else if (await professorService.siapeEmUso(form.siape, editando?.id)) erros.siape = 'Esse SIAPE já está cadastrado.';
  if (!form.titulacao) erros.titulacao = 'Selecione a titulação.';
  if (!form.areaAtuacao.trim()) erros.areaAtuacao = 'Informe a área de atuação.';
  if (form.externo && !form.instituicaoOrigem.trim()) erros.instituicaoOrigem = 'Informe a instituição de origem do membro externo.';
  return erros;
}

async function buscarProfessores(): Promise<Professor[]> {
  const lista = await professorService.listarComUsuario();
  return lista.sort((a, b) => (a.usuario?.nome ?? '').localeCompare(b.usuario?.nome ?? ''));
}

export default function Professores() {
  const { dados: professores, carregando, erro: erroCarga, recarregar } = useRecurso(buscarProfessores, []);
  const [filtro, setFiltro] = useState<Filtro>('TODOS');
  const [mensagem, setMensagem] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<Professor | null>(null);
  const [form, setForm] = useState<FormularioProfessor>(formularioVazio);
  const [erros, setErros] = useState<ErrosProfessor>({});
  const [salvando, setSalvando] = useState(false);
  const [paraExcluir, setParaExcluir] = useState<Professor | null>(null);

  function abrirNovo() {
    setEditando(null);
    setForm(formularioVazio);
    setErros({});
    setModalAberto(true);
  }

  function abrirEdicao(professor: Professor) {
    setEditando(professor);
    setForm({
      nome: professor.usuario?.nome ?? '',
      email: professor.usuario?.email ?? '',
      siape: professor.siape,
      titulacao: professor.titulacao,
      areaAtuacao: professor.areaAtuacao,
      externo: professor.externo,
      instituicaoOrigem: professor.instituicaoOrigem,
    });
    setErros({});
    setModalAberto(true);
  }

  function alterar(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    const valor = e.target instanceof HTMLInputElement && e.target.type === 'checkbox' ? e.target.checked : value;
    setForm((anterior) => ({ ...anterior, [name]: valor }));
    setErros((anterior) => ({ ...anterior, [name]: undefined }));
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSalvando(true);
    try {
      const encontrados = await validar(form, editando);
      setErros(encontrados);
      if (Object.keys(encontrados).length > 0 || !form.titulacao) return;
      const dadosUsuario = { nome: form.nome.trim(), email: form.email.trim().toLowerCase() };
      const dadosProfessor = {
        siape: form.siape.trim(),
        titulacao: form.titulacao,
        areaAtuacao: form.areaAtuacao.trim(),
        externo: form.externo,
        instituicaoOrigem: form.externo ? form.instituicaoOrigem.trim() : '',
      };
      if (editando) {
        await usuarioService.atualizar(editando.usuarioId, dadosUsuario);
        await professorService.atualizar(editando.id, dadosProfessor);
      } else {
        const usuario = await usuarioService.criar({
          ...dadosUsuario,
          senha: SENHA_INICIAL,
          perfil: 'PROFESSOR',
          ativo: true,
          criadoEm: new Date().toISOString(),
        });
        await professorService.criar({ ...dadosProfessor, usuarioId: usuario.id });
      }
      setModalAberto(false);
      setMensagem({
        tipo: 'success',
        texto: editando ? 'Professor atualizado.' : `Professor cadastrado. A senha inicial de acesso é ${SENHA_INICIAL}.`,
      });
      recarregar();
    } catch (erro) {
      setMensagem({ tipo: 'danger', texto: erro instanceof Error ? erro.message : 'Erro ao salvar o professor.' });
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!paraExcluir) return;
    setSalvando(true);
    try {
      const [tccs, participacoes] = await Promise.all([
        tccService.listar(),
        membroBancaService.listarPorProfessor(paraExcluir.id),
      ]);
      const orienta = tccs.some((t) => t.orientadorId === paraExcluir.id || t.coorientadorId === paraExcluir.id);
      if (orienta || participacoes.length > 0) {
        setMensagem({
          tipo: 'danger',
          texto: `${paraExcluir.usuario?.nome ?? 'O professor'} orienta TCCs ou participa de bancas e não pode ser excluído.`,
        });
      } else {
        await professorService.excluir(paraExcluir.id);
        await usuarioService.excluir(paraExcluir.usuarioId);
        setMensagem({ tipo: 'success', texto: 'Professor excluído.' });
        recarregar();
      }
    } catch (erro) {
      setMensagem({ tipo: 'danger', texto: erro instanceof Error ? erro.message : 'Erro ao excluir o professor.' });
    } finally {
      setSalvando(false);
      setParaExcluir(null);
    }
  }

  const filtrados = professores.filter((p) => filtro === 'TODOS' || (filtro === 'EXTERNOS' ? p.externo : !p.externo));

  const colunas: Coluna<Professor>[] = [
    {
      titulo: 'Professor',
      render: (p) => (
        <div>
          <strong>{p.usuario?.nome}</strong>
          <div className="small text-muted">{p.usuario?.email}</div>
        </div>
      ),
    },
    { titulo: 'SIAPE', campo: 'siape' },
    { titulo: 'Titulação', render: (p) => formatarRotulo(p.titulacao) },
    { titulo: 'Área de atuação', campo: 'areaAtuacao' },
    {
      titulo: 'Vínculo',
      render: (p) => (p.externo ? <Badge variant="warning">Externo · {p.instituicaoOrigem}</Badge> : <Badge variant="success">Interno</Badge>),
    },
  ];

  return (
    <>
      <CabecalhoPagina
        sobretitulo="CADASTROS"
        titulo="Professores"
        descricao="Orientadores e avaliadores, incluindo membros externos à instituição."
        acoes={
          <Button onClick={abrirNovo}>
            <Plus size={16} /> Novo professor
          </Button>
        }
      />
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}
      <div className="filter-tabs">
        {(['TODOS', 'INTERNOS', 'EXTERNOS'] as Filtro[]).map((opcao) => (
          <button key={opcao} type="button" className={filtro === opcao ? 'active' : ''} onClick={() => setFiltro(opcao)}>
            {formatarRotulo(opcao)}
          </button>
        ))}
      </div>
      <Card title="Professores cadastrados" subtitulo={`${filtrados.length} professor(es)`}>
        {carregando ? (
          <Carregando />
        ) : (
          <Table
            columns={colunas}
            data={filtrados}
            mensagemVazia="Nenhum professor encontrado."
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

      <Modal show={modalAberto} title={editando ? 'Editar professor' : 'Novo professor'} onClose={() => setModalAberto(false)} tamanho="lg">
        <form onSubmit={salvar} noValidate>
          <div className="row">
            <Input className="col-md-6" label="Nome completo" name="nome" value={form.nome} onChange={alterar} error={erros.nome} />
            <Input className="col-md-6" label="E-mail" name="email" type="email" value={form.email} onChange={alterar} error={erros.email} />
            <Input className="col-md-4" label="SIAPE" name="siape" value={form.siape} onChange={alterar} error={erros.siape} maxLength={7} />
            <Select
              className="col-md-4"
              label="Titulação"
              name="titulacao"
              value={form.titulacao}
              onChange={alterar}
              error={erros.titulacao}
              placeholder="Selecione"
              options={titulacoes.map((t) => ({ value: t, label: formatarRotulo(t) }))}
            />
            <Input className="col-md-4" label="Área de atuação" name="areaAtuacao" value={form.areaAtuacao} onChange={alterar} error={erros.areaAtuacao} />
          </div>
          <div className="form-check mb-3">
            <input className="form-check-input" type="checkbox" id="campo-externo" name="externo" checked={form.externo} onChange={alterar} />
            <label className="form-check-label" htmlFor="campo-externo">
              Membro externo à instituição
            </label>
          </div>
          {form.externo && (
            <Input
              label="Instituição de origem"
              name="instituicaoOrigem"
              value={form.instituicaoOrigem}
              onChange={alterar}
              error={erros.instituicaoOrigem}
              placeholder="Ex.: UFSC"
            />
          )}
          {!editando && <p className="small">O professor poderá entrar no sistema com o e-mail informado e a senha inicial {SENHA_INICIAL}.</p>}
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
        titulo="Excluir professor"
        processando={salvando}
        onConfirmar={excluir}
        onClose={() => setParaExcluir(null)}
      >
        Deseja excluir <strong>{paraExcluir?.usuario?.nome}</strong>? O acesso dele ao sistema também será removido.
      </ModalConfirmacao>
    </>
  );
}
