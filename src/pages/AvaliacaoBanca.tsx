import { useCallback, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check, ClipboardPen, FileText, X } from 'lucide-react';
import Alert from '../components/Alert';
import { BadgeStatus } from '../components/Badge';
import Button from '../components/Button';
import CabecalhoPagina from '../components/CabecalhoPagina';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import EstadoVazio from '../components/EstadoVazio';
import Input from '../components/Input';
import Modal from '../components/Modal';
import TextArea from '../components/TextArea';
import { useSessaoAtiva } from '../contexts/sessao';
import { useRecurso } from '../hooks/useRecurso';
import type { Aluno } from '../models/Aluno';
import { notaValida } from '../models/Avaliacao';
import type { Avaliacao } from '../models/Avaliacao';
import { STATUS_ATIVOS, fimDaBanca } from '../models/Banca';
import { ehTitular } from '../models/MembroBanca';
import type { MembroBanca, StatusConvite } from '../models/MembroBanca';
import type { Sala } from '../models/Sala';
import type { Tcc } from '../models/Tcc';
import { alunoService } from '../services/alunoService';
import { avaliacaoService } from '../services/avaliacaoService';
import { bancaService, membroBancaService } from '../services/bancaService';
import type { BancaDetalhada } from '../services/bancaService';
import { registrarAvaliacao } from '../services/resultadoService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';
import { formatarDataHora, formatarHora, formatarNota, formatarRotulo } from '../utils/formatar';

interface Participacao {
  membro: MembroBanca;
  banca: BancaDetalhada;
  tcc: Tcc | undefined;
  aluno: Aluno | undefined;
  sala: Sala | undefined;
  avaliacoes: Avaliacao[];
}

type Filtro = 'PROXIMAS' | 'REALIZADAS' | 'TODAS';

interface FormularioAvaliacao {
  nota: string;
  parecer: string;
  exigeCorrecoes: boolean;
}

type ErrosAvaliacao = Partial<Record<keyof FormularioAvaliacao, string>>;

function validar(form: FormularioAvaliacao): ErrosAvaliacao {
  const erros: ErrosAvaliacao = {};
  const nota = Number(form.nota.replace(',', '.'));
  if (!form.nota.trim()) erros.nota = 'Informe a nota.';
  else if (!notaValida(nota)) erros.nota = 'A nota deve estar entre 0 e 10.';
  if (form.parecer.trim().length < 20) erros.parecer = 'Escreva um parecer com pelo menos 20 caracteres.';
  return erros;
}

export default function AvaliacaoBanca() {
  const { professorId } = useSessaoAtiva();
  const buscar = useCallback(async (): Promise<Participacao[]> => {
    if (!professorId) return [];
    const [membros, bancas, tccs, alunos, salas] = await Promise.all([
      membroBancaService.listarPorProfessor(professorId),
      bancaService.listarDetalhadas(),
      tccService.listar(),
      alunoService.listarComUsuario(),
      salaService.listar(),
    ]);
    const participacoes = await Promise.all(
      membros.map(async (membro) => {
        const banca = bancas.find((b) => b.id === membro.bancaId);
        if (!banca) return null;
        const tcc = tccs.find((t) => t.id === banca.tccId);
        const avaliacoes = await avaliacaoService.listarPorMembros(banca.membrosBanca.map((m) => m.id));
        return {
          membro,
          banca,
          tcc,
          aluno: alunos.find((a) => a.id === tcc?.alunoId),
          sala: salas.find((s) => s.id === banca.salaId),
          avaliacoes,
        };
      }),
    );
    return participacoes
      .filter((p): p is Participacao => p !== null)
      .sort((a, b) => a.banca.dataHoraInicio.localeCompare(b.banca.dataHoraInicio));
  }, [professorId]);
  const { dados: participacoes, carregando, erro, recarregar } = useRecurso(buscar, []);
  const [filtro, setFiltro] = useState<Filtro>('PROXIMAS');
  const [avaliando, setAvaliando] = useState<Participacao | null>(null);
  const [form, setForm] = useState<FormularioAvaliacao>({ nota: '', parecer: '', exigeCorrecoes: false });
  const [erros, setErros] = useState<ErrosAvaliacao>({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'success' | 'danger' | 'info'; texto: string } | null>(null);

  const visiveis = participacoes.filter((p) => {
    if (filtro === 'PROXIMAS') return STATUS_ATIVOS.includes(p.banca.status);
    if (filtro === 'REALIZADAS') return p.banca.status === 'REALIZADA';
    return true;
  });

  const minhaAvaliacao = (p: Participacao) => p.avaliacoes.find((a) => a.membroBancaId === p.membro.id);

  async function responderConvite(p: Participacao, resposta: StatusConvite) {
    try {
      await membroBancaService.atualizar(p.membro.id, { statusConvite: resposta, respondidoEm: new Date().toISOString() });
      setMensagem({ tipo: 'success', texto: resposta === 'ACEITO' ? 'Convite aceito.' : 'Convite recusado. A coordenação verá a sua resposta.' });
      recarregar();
    } catch (falha) {
      setMensagem({ tipo: 'danger', texto: falha instanceof Error ? falha.message : 'Erro ao responder o convite.' });
    }
  }

  function abrirAvaliacao(p: Participacao) {
    const existente = minhaAvaliacao(p);
    setForm(
      existente
        ? { nota: String(existente.nota), parecer: existente.parecer, exigeCorrecoes: existente.exigeCorrecoes }
        : { nota: '', parecer: '', exigeCorrecoes: false },
    );
    setErros({});
    setAvaliando(p);
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!avaliando) return;
    const encontrados = validar(form);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    setSalvando(true);
    try {
      const resultado = await registrarAvaliacao(
        avaliando.membro,
        { nota: Number(form.nota.replace(',', '.')), parecer: form.parecer.trim(), exigeCorrecoes: form.exigeCorrecoes },
        minhaAvaliacao(avaliando),
      );
      setMensagem(
        resultado
          ? {
              tipo: 'success',
              texto: `Avaliação registrada. Todos os titulares avaliaram: nota final ${formatarNota(resultado.notaFinal)}, resultado "${formatarRotulo(resultado.resultado)}".`,
            }
          : { tipo: 'info', texto: 'Avaliação registrada. O resultado sai quando todos os membros titulares avaliarem.' },
      );
      setAvaliando(null);
      recarregar();
    } catch (falha) {
      setMensagem({ tipo: 'danger', texto: falha instanceof Error ? falha.message : 'Erro ao registrar a avaliação.' });
    } finally {
      setSalvando(false);
    }
  }

  if (!professorId) return <Alert variant="warning">Seu usuário não está vinculado a um cadastro de professor.</Alert>;

  function blocoAvaliacao(p: Participacao) {
    const { banca, membro } = p;
    const titulares = banca.membrosBanca.filter(ehTitular);
    const avaliadas = p.avaliacoes.filter((a) => titulares.some((t) => t.id === a.membroBancaId)).length;
    const minha = minhaAvaliacao(p);
    if (banca.status === 'REALIZADA')
      return (
        <div className="resultado-banca">
          <div>
            <span className="eyebrow">RESULTADO</span>
            <strong>{banca.resultado ? formatarRotulo(banca.resultado) : '—'}</strong>
          </div>
          <div>
            <span className="eyebrow">NOTA FINAL</span>
            <strong>{formatarNota(banca.notaFinal)}</strong>
          </div>
          <div>
            <span className="eyebrow">SUA NOTA</span>
            <strong>{minha ? formatarNota(minha.nota) : '—'}</strong>
          </div>
          <Link className="btn btn-sm btn-outline-primary align-self-center" to={`/bancas/${banca.id}/ata`}>
            <FileText size={14} /> Ver ata
          </Link>
        </div>
      );
    if (!ehTitular(membro)) return <p className="small mb-0">Como suplente, você só registra nota se substituir um titular.</p>;
    if (banca.status !== 'CONFIRMADA')
      return <p className="small mb-0">A avaliação fica disponível depois que a coordenação confirmar a banca.</p>;
    if (membro.statusConvite === 'RECUSADO') return <p className="small mb-0">Você recusou o convite para esta banca.</p>;
    return (
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <span className="small">
          {avaliadas} de {titulares.length} avaliações registradas
          {minha && ` · sua nota: ${formatarNota(minha.nota)}`}
        </span>
        <Button size="sm" onClick={() => abrirAvaliacao(p)}>
          <ClipboardPen size={14} /> {minha ? 'Editar avaliação' : 'Registrar avaliação'}
        </Button>
      </div>
    );
  }

  return (
    <>
      <CabecalhoPagina
        sobretitulo="AVALIAÇÃO"
        titulo="Minhas bancas"
        descricao="Bancas das quais você participa. Responda aos convites e registre a nota no dia da defesa."
      />
      {erro && <Alert variant="danger">{erro}</Alert>}
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}
      <div className="filter-tabs">
        {(
          [
            ['PROXIMAS', 'Próximas'],
            ['REALIZADAS', 'Realizadas'],
            ['TODAS', 'Todas'],
          ] as [Filtro, string][]
        ).map(([valor, rotulo]) => (
          <button key={valor} type="button" className={filtro === valor ? 'active' : ''} onClick={() => setFiltro(valor)}>
            {rotulo}
          </button>
        ))}
      </div>
      {carregando ? (
        <Carregando />
      ) : visiveis.length === 0 ? (
        <EstadoVazio titulo="Nenhuma banca neste filtro" />
      ) : (
        visiveis.map((p) => (
          <Card
            key={p.membro.id}
            title={p.tcc?.titulo ?? 'TCC'}
            subtitulo={`${p.aluno?.usuario?.nome ?? 'Aluno'} · você é ${formatarRotulo(p.membro.papel).toLowerCase()}`}
            acoes={<BadgeStatus status={p.banca.status} />}
          >
            <dl className="info-lista mb-3">
              <div>
                <dt>Data</dt>
                <dd>
                  {formatarDataHora(p.banca.dataHoraInicio)} às {formatarHora(fimDaBanca(p.banca))}
                </dd>
              </div>
              <div>
                <dt>Local</dt>
                <dd>
                  {p.sala?.nome ?? 'Remota'} · {formatarRotulo(p.banca.modalidade)}
                </dd>
              </div>
              <div>
                <dt>Convite</dt>
                <dd className="d-flex align-items-center gap-2 flex-wrap">
                  <BadgeStatus status={p.membro.statusConvite} />
                  {p.membro.statusConvite === 'PENDENTE' && STATUS_ATIVOS.includes(p.banca.status) && (
                    <>
                      <Button size="sm" variant="success" onClick={() => void responderConvite(p, 'ACEITO')}>
                        <Check size={13} /> Aceitar
                      </Button>
                      <Button size="sm" variant="outline-danger" onClick={() => void responderConvite(p, 'RECUSADO')}>
                        <X size={13} /> Recusar
                      </Button>
                    </>
                  )}
                </dd>
              </div>
            </dl>
            {blocoAvaliacao(p)}
          </Card>
        ))
      )}

      <Modal show={avaliando !== null} title="Avaliação da banca" onClose={() => setAvaliando(null)}>
        {avaliando && (
          <form onSubmit={salvar} noValidate>
            <p>
              <strong>{avaliando.tcc?.titulo}</strong>
              <br />
              {avaliando.aluno?.usuario?.nome}
            </p>
            <Input
              label="Nota (0 a 10)"
              name="nota"
              type="number"
              min={0}
              max={10}
              step={0.1}
              value={form.nota}
              onChange={(e) => {
                setForm({ ...form, nota: e.target.value });
                setErros({ ...erros, nota: undefined });
              }}
              error={erros.nota}
            />
            <TextArea
              label="Parecer"
              name="parecer"
              rows={5}
              value={form.parecer}
              onChange={(e) => {
                setForm({ ...form, parecer: e.target.value });
                setErros({ ...erros, parecer: undefined });
              }}
              error={erros.parecer}
            />
            <div className="form-check mb-3">
              <input
                className="form-check-input"
                type="checkbox"
                id="campo-correcoes"
                checked={form.exigeCorrecoes}
                onChange={(e) => setForm({ ...form, exigeCorrecoes: e.target.checked })}
              />
              <label className="form-check-label" htmlFor="campo-correcoes">
                O trabalho precisa de correções antes da versão final
              </label>
            </div>
            <p className="small">
              A nota final é a média dos membros titulares. Abaixo de 6,0 o trabalho é reprovado; se algum membro pedir correções, o resultado
              é aprovado com ressalvas.
            </p>
            <div className="d-flex justify-content-end gap-2">
              <Button variant="outline-secondary" onClick={() => setAvaliando(null)}>
                Cancelar
              </Button>
              <Button type="submit" carregando={salvando}>
                Salvar avaliação
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
