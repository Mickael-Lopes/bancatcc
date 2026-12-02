import { useCallback, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import CabecalhoPagina from '../components/CabecalhoPagina';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import Input from '../components/Input';
import Table from '../components/Table';
import { useSessaoAtiva } from '../contexts/sessao';
import { useRecurso } from '../hooks/useRecurso';
import { disponibilidadesSobrepostas } from '../models/Disponibilidade';
import type { Disponibilidade as Intervalo } from '../models/Disponibilidade';
import { disponibilidadeService } from '../services/disponibilidadeService';
import { formatarData, formatarHora } from '../utils/formatar';

interface FormularioDisponibilidade {
  inicio: string;
  fim: string;
}

type ErrosDisponibilidade = Partial<Record<keyof FormularioDisponibilidade, string>>;

function validar(form: FormularioDisponibilidade, existentes: Intervalo[]): ErrosDisponibilidade {
  const erros: ErrosDisponibilidade = {};
  if (!form.inicio) erros.inicio = 'Informe o início.';
  else if (new Date(form.inicio) <= new Date()) erros.inicio = 'Cadastre apenas horários futuros.';
  if (!form.fim) erros.fim = 'Informe o fim.';
  else if (form.inicio && form.fim <= form.inicio) erros.fim = 'O fim precisa ser depois do início.';
  else if (form.inicio && form.inicio.slice(0, 10) !== form.fim.slice(0, 10)) erros.fim = 'O intervalo precisa começar e terminar no mesmo dia.';
  if (!erros.inicio && !erros.fim && existentes.some((d) => disponibilidadesSobrepostas(d, form)))
    erros.inicio = 'Esse intervalo se sobrepõe a outro que você já cadastrou.';
  return erros;
}

export default function Disponibilidade() {
  const { professorId } = useSessaoAtiva();
  const buscar = useCallback(
    () => (professorId ? disponibilidadeService.listarPorProfessor(professorId) : Promise.resolve([])),
    [professorId],
  );
  const { dados: intervalos, carregando, erro, recarregar } = useRecurso<Intervalo[]>(buscar, []);
  const [form, setForm] = useState<FormularioDisponibilidade>({ inicio: '', fim: '' });
  const [erros, setErros] = useState<ErrosDisponibilidade>({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null);

  const futuros = intervalos.filter((d) => new Date(d.fim) > new Date());

  function alterar(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((anterior) => ({ ...anterior, [name]: value }));
    setErros((anterior) => ({ ...anterior, [name]: undefined }));
  }

  async function adicionar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!professorId) return;
    const encontrados = validar(form, intervalos);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    setSalvando(true);
    try {
      await disponibilidadeService.criar({ professorId, inicio: `${form.inicio}:00`, fim: `${form.fim}:00` });
      setMensagem({ tipo: 'success', texto: 'Horário adicionado.' });
      setForm({ inicio: '', fim: '' });
      recarregar();
    } catch (falha) {
      setMensagem({ tipo: 'danger', texto: falha instanceof Error ? falha.message : 'Erro ao salvar o horário.' });
    } finally {
      setSalvando(false);
    }
  }

  async function remover(id: number) {
    try {
      await disponibilidadeService.excluir(id);
      setMensagem({ tipo: 'success', texto: 'Horário removido.' });
      recarregar();
    } catch (falha) {
      setMensagem({ tipo: 'danger', texto: falha instanceof Error ? falha.message : 'Erro ao remover o horário.' });
    }
  }

  if (!professorId) return <Alert variant="warning">Seu usuário não está vinculado a um cadastro de professor.</Alert>;

  return (
    <>
      <CabecalhoPagina
        sobretitulo="AGENDA"
        titulo="Disponibilidade"
        descricao="Informe quando você pode participar de bancas. Os alunos só veem os horários livres em comum entre os membros escolhidos."
      />
      {erro && <Alert variant="danger">{erro}</Alert>}
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}
      <div className="row">
        <div className="col-lg-4">
          <Card title="Novo intervalo">
            <form onSubmit={adicionar} noValidate>
              <Input label="Início" name="inicio" type="datetime-local" value={form.inicio} onChange={alterar} error={erros.inicio} />
              <Input label="Fim" name="fim" type="datetime-local" value={form.fim} onChange={alterar} error={erros.fim} />
              <Button type="submit" className="w-100" carregando={salvando}>
                <Plus size={16} /> Adicionar
              </Button>
            </form>
          </Card>
        </div>
        <div className="col-lg-8">
          <Card title="Seus horários" subtitulo={`${futuros.length} intervalo(s) futuro(s)`}>
            {carregando ? (
              <Carregando />
            ) : (
              <Table<Intervalo>
                columns={[
                  { titulo: 'Dia', render: (d) => <strong>{formatarData(d.inicio)}</strong> },
                  { titulo: 'Horário', render: (d) => `${formatarHora(d.inicio)} às ${formatarHora(d.fim)}` },
                ]}
                data={futuros}
                mensagemVazia="Você ainda não informou nenhum horário."
                renderActions={(d) => (
                  <Button size="sm" variant="outline-danger" onClick={() => void remover(d.id)}>
                    <Trash2 size={14} /> Remover
                  </Button>
                )}
              />
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
