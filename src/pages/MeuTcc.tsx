import { useCallback, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Pencil } from 'lucide-react';
import Alert from '../components/Alert';
import { BadgeStatus } from '../components/Badge';
import Button from '../components/Button';
import CabecalhoPagina from '../components/CabecalhoPagina';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Input from '../components/Input';
import Select from '../components/Select';
import TextArea from '../components/TextArea';
import { useSessaoAtiva } from '../contexts/sessao';
import { useRecurso } from '../hooks/useRecurso';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { Professor } from '../models/Professor';
import type { NovoTcc, Tcc } from '../models/Tcc';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { formatarData, formatarRotulo } from '../utils/formatar';

interface FormularioTcc {
  titulo: string;
  resumo: string;
  palavrasChave: string;
  orientadorId: string;
  coorientadorId: string;
  periodoId: string;
}

type ErrosTcc = Partial<Record<keyof FormularioTcc, string>>;

interface DadosMeuTcc {
  tcc: Tcc | undefined;
  professores: Professor[];
  periodos: PeriodoLetivo[];
}

const formularioVazio: FormularioTcc = {
  titulo: '',
  resumo: '',
  palavrasChave: '',
  orientadorId: '',
  coorientadorId: '',
  periodoId: '',
};

function validar(form: FormularioTcc): ErrosTcc {
  const erros: ErrosTcc = {};
  if (form.titulo.trim().length < 10) erros.titulo = 'O título deve ter pelo menos 10 caracteres.';
  if (form.resumo.trim().length < 50) erros.resumo = 'Escreva um resumo com pelo menos 50 caracteres.';
  const palavras = form.palavrasChave.split(',').map((p) => p.trim()).filter(Boolean);
  if (palavras.length < 3) erros.palavrasChave = 'Informe pelo menos 3 palavras-chave separadas por vírgula.';
  else if (palavras.length > 5) erros.palavrasChave = 'Use no máximo 5 palavras-chave.';
  if (!form.orientadorId) erros.orientadorId = 'Selecione o orientador.';
  if (form.coorientadorId && form.coorientadorId === form.orientadorId)
    erros.coorientadorId = 'O coorientador precisa ser diferente do orientador.';
  if (!form.periodoId) erros.periodoId = 'Selecione o período letivo.';
  return erros;
}

function paraFormulario(tcc: Tcc): FormularioTcc {
  return {
    titulo: tcc.titulo,
    resumo: tcc.resumo,
    palavrasChave: tcc.palavrasChave,
    orientadorId: String(tcc.orientadorId),
    coorientadorId: tcc.coorientadorId ? String(tcc.coorientadorId) : '',
    periodoId: String(tcc.periodoId),
  };
}

export default function MeuTcc() {
  const { alunoId } = useSessaoAtiva();
  const buscar = useCallback(async (): Promise<DadosMeuTcc> => {
    const [tcc, professores, periodos] = await Promise.all([
      alunoId ? tccService.buscarDoAluno(alunoId) : Promise.resolve(undefined),
      professorService.listarComUsuario(),
      periodoService.listar(),
    ]);
    return { tcc, professores, periodos };
  }, [alunoId]);
  const { dados, carregando, erro, recarregar } = useRecurso<DadosMeuTcc>(buscar, { tcc: undefined, professores: [], periodos: [] });
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState<FormularioTcc>(formularioVazio);
  const [erros, setErros] = useState<ErrosTcc>({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null);

  const { tcc, professores, periodos } = dados;
  const nomeProfessor = (id: number | null) => professores.find((p) => p.id === id)?.usuario?.nome ?? '—';
  const opcoesProfessores = professores.map((p) => ({
    value: p.id,
    label: `${p.usuario?.nome ?? ''} · ${formatarRotulo(p.titulacao)}${p.externo ? ` (${p.instituicaoOrigem})` : ''}`,
  }));
  const podeEditar = !tcc || tcc.status === 'EM_ANDAMENTO';
  const mostrarFormulario = !tcc || editando;

  function alterar(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setForm((anterior) => ({ ...anterior, [name]: value }));
    setErros((anterior) => ({ ...anterior, [name]: undefined }));
  }

  function iniciarEdicao() {
    if (tcc) setForm(paraFormulario(tcc));
    setErros({});
    setEditando(true);
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!alunoId) return;
    const encontrados = validar(form);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    const palavrasChave = form.palavrasChave.split(',').map((p) => p.trim()).filter(Boolean).join(', ');
    const dadosTcc = {
      titulo: form.titulo.trim(),
      resumo: form.resumo.trim(),
      palavrasChave,
      orientadorId: Number(form.orientadorId),
      coorientadorId: form.coorientadorId ? Number(form.coorientadorId) : null,
      periodoId: Number(form.periodoId),
    };
    setSalvando(true);
    try {
      if (tcc) {
        await tccService.atualizar(tcc.id, dadosTcc);
      } else {
        const novo: NovoTcc = { ...dadosTcc, alunoId, status: 'EM_ANDAMENTO', criadoEm: new Date().toISOString() };
        await tccService.criar(novo);
      }
      setMensagem({ tipo: 'success', texto: tcc ? 'Dados do TCC atualizados.' : 'TCC cadastrado. O próximo passo é enviar o PDF.' });
      setEditando(false);
      recarregar();
    } catch (falha) {
      setMensagem({ tipo: 'danger', texto: falha instanceof Error ? falha.message : 'Erro ao salvar o TCC.' });
    } finally {
      setSalvando(false);
    }
  }

  if (!alunoId) return <Alert variant="warning">Seu usuário não está vinculado a um cadastro de aluno. Procure a coordenação.</Alert>;

  return (
    <>
      <CabecalhoPagina
        sobretitulo="TRABALHO DE CONCLUSÃO"
        titulo="Meu TCC"
        descricao="Dados do trabalho, do orientador e do período em que a defesa vai acontecer."
        acoes={
          tcc && !editando ? (
            <>
              {podeEditar && (
                <Button variant="outline-primary" onClick={iniciarEdicao}>
                  <Pencil size={15} /> Editar dados
                </Button>
              )}
              <Link className="btn btn-primary" to="/envio-pdf">
                <FilePlus2 size={16} /> Enviar PDF
              </Link>
            </>
          ) : undefined
        }
      />
      {erro && <Alert variant="danger">{erro}</Alert>}
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}
      {carregando ? (
        <Carregando />
      ) : mostrarFormulario ? (
        <Card
          title={tcc ? 'Editar TCC' : 'Cadastrar TCC'}
          subtitulo={tcc ? undefined : 'Você ainda não cadastrou seu trabalho. Preencha os dados abaixo.'}
        >
          <form onSubmit={salvar} noValidate>
            <Input label="Título" name="titulo" value={form.titulo} onChange={alterar} error={erros.titulo} />
            <TextArea label="Resumo" name="resumo" rows={5} value={form.resumo} onChange={alterar} error={erros.resumo} />
            <Input
              label="Palavras-chave"
              name="palavrasChave"
              value={form.palavrasChave}
              onChange={alterar}
              error={erros.palavrasChave}
              ajuda="Separe por vírgula. De 3 a 5 palavras."
            />
            <div className="row">
              <Select
                className="col-md-4"
                label="Orientador"
                name="orientadorId"
                value={form.orientadorId}
                onChange={alterar}
                error={erros.orientadorId}
                placeholder="Selecione"
                options={opcoesProfessores}
              />
              <Select
                className="col-md-4"
                label="Coorientador (opcional)"
                name="coorientadorId"
                value={form.coorientadorId}
                onChange={alterar}
                error={erros.coorientadorId}
                placeholder="Sem coorientador"
                options={opcoesProfessores}
              />
              <Select
                className="col-md-4"
                label="Período letivo"
                name="periodoId"
                value={form.periodoId}
                onChange={alterar}
                error={erros.periodoId}
                placeholder="Selecione"
                options={periodos.map((p) => ({ value: p.id, label: p.descricao }))}
              />
            </div>
            <div className="d-flex justify-content-end gap-2">
              {tcc && (
                <Button variant="outline-secondary" onClick={() => setEditando(false)}>
                  Cancelar
                </Button>
              )}
              <Button type="submit" carregando={salvando}>
                {tcc ? 'Salvar alterações' : 'Cadastrar TCC'}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        tcc && (
          <Card title={tcc.titulo} acoes={<BadgeStatus status={tcc.status} />}>
            <p>{tcc.resumo}</p>
            <dl className="info-lista">
              <div>
                <dt>Orientador</dt>
                <dd>{nomeProfessor(tcc.orientadorId)}</dd>
              </div>
              <div>
                <dt>Coorientador</dt>
                <dd>{nomeProfessor(tcc.coorientadorId)}</dd>
              </div>
              <div>
                <dt>Período</dt>
                <dd>{periodos.find((p) => p.id === tcc.periodoId)?.descricao ?? '—'}</dd>
              </div>
              <div>
                <dt>Palavras-chave</dt>
                <dd>{tcc.palavrasChave}</dd>
              </div>
              <div>
                <dt>Cadastrado em</dt>
                <dd>{formatarData(tcc.criadoEm)}</dd>
              </div>
            </dl>
            {!podeEditar && (
              <p className="small mt-3 mb-0">Os dados não podem mais ser alterados porque o PDF já foi aprovado pelo orientador.</p>
            )}
          </Card>
        )
      )}
    </>
  );
}
