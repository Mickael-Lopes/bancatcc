import { useCallback, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { FileText, UploadCloud } from 'lucide-react';
import Alert from '../components/Alert';
import { BadgeStatus } from '../components/Badge';
import Button from '../components/Button';
import CabecalhoPagina from '../components/CabecalhoPagina';
import Card from '../components/Card';
import Carregando from '../components/Carregando';
import EstadoVazio from '../components/EstadoVazio';
import FileInput from '../components/FileInput';
import HistoricoVersoes from '../components/HistoricoVersoes';
import Select from '../components/Select';
import { useSessaoAtiva } from '../contexts/sessao';
import { useRecurso } from '../hooks/useRecurso';
import { formatarTamanho, proximaVersao, validarPdf } from '../models/ArquivoTcc';
import type { ArquivoTcc, NovoArquivoTcc, TipoArquivo } from '../models/ArquivoTcc';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';
import type { StatusTcc, Tcc } from '../models/Tcc';
import { arquivoService, calcularHashSha256, lerComoBase64 } from '../services/arquivoService';
import { notificacaoService } from '../services/notificacaoService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';
import { formatarData, formatarRotulo } from '../utils/formatar';

interface DadosEnvio {
  tcc: Tcc | undefined;
  arquivos: ArquivoTcc[];
  periodo: PeriodoLetivo | undefined;
}

const LIMITE_BASE64 = 5 * 1024 * 1024;

const tiposPorStatus: Record<StatusTcc, TipoArquivo[]> = {
  EM_ANDAMENTO: ['PRE_BANCA'],
  APTO_BANCA: [],
  AGENDADO: [],
  APROVADO: ['VERSAO_FINAL'],
  APROVADO_COM_RESSALVAS: ['VERSAO_CORRIGIDA', 'VERSAO_FINAL'],
  REPROVADO: ['PRE_BANCA'],
  CONCLUIDO: [],
};

const motivoSemEnvio: Partial<Record<StatusTcc, string>> = {
  APTO_BANCA: 'A versão pré-banca já foi aprovada pelo orientador. Agora é hora de solicitar a banca.',
  AGENDADO: 'A banca já está agendada. Novas versões só podem ser enviadas depois da defesa.',
  CONCLUIDO: 'O TCC está concluído. Não há mais envios pendentes.',
};

export default function EnvioPdf() {
  const { alunoId, usuario } = useSessaoAtiva();
  const buscar = useCallback(async (): Promise<DadosEnvio> => {
    const tcc = alunoId ? await tccService.buscarDoAluno(alunoId) : undefined;
    if (!tcc) return { tcc, arquivos: [], periodo: undefined };
    const [arquivos, periodo] = await Promise.all([arquivoService.listarPorTcc(tcc.id), periodoService.buscarPorId(tcc.periodoId)]);
    return { tcc, arquivos, periodo };
  }, [alunoId]);
  const { dados, carregando, erro, recarregar } = useRecurso<DadosEnvio>(buscar, { tcc: undefined, arquivos: [], periodo: undefined });
  const [tipo, setTipo] = useState<TipoArquivo | ''>('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [erroArquivo, setErroArquivo] = useState('');
  const [erroTipo, setErroTipo] = useState('');
  const [guardarCopia, setGuardarCopia] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [chaveCampo, setChaveCampo] = useState(0);
  const [mensagem, setMensagem] = useState<{ tipo: 'success' | 'danger'; texto: string } | null>(null);

  const { tcc, arquivos, periodo } = dados;
  const tiposPermitidos = tcc ? tiposPorStatus[tcc.status] : [];
  const pendente = arquivos.find((a) => a.status === 'PENDENTE');
  const hoje = new Date().toISOString().slice(0, 10);
  const prazo = tipo === 'VERSAO_FINAL' || tipo === 'VERSAO_CORRIGIDA' ? periodo?.prazoEnvioVersaoFinal : periodo?.prazoEnvioPreBanca;
  const foraDoPrazo = Boolean(prazo && hoje > prazo);
  const tipoSelecionado = tipo || (tiposPermitidos.length === 1 ? tiposPermitidos[0] : '');

  function escolherArquivo(selecionado: File | null) {
    setArquivo(selecionado);
    setErroArquivo(selecionado ? validarPdf(selecionado) : '');
    if (selecionado && selecionado.size > LIMITE_BASE64) setGuardarCopia(false);
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!tcc) return;
    const falhaArquivo = validarPdf(arquivo);
    const falhaTipo = tipoSelecionado ? '' : 'Selecione o tipo da versão.';
    setErroArquivo(falhaArquivo);
    setErroTipo(falhaTipo);
    if (falhaArquivo || falhaTipo || !arquivo || !tipoSelecionado) return;
    setEnviando(true);
    setMensagem(null);
    try {
      const versao = proximaVersao(arquivos);
      const novo: NovoArquivoTcc = {
        tccId: tcc.id,
        enviadoPor: usuario.id,
        tipo: tipoSelecionado,
        versao,
        nomeOriginal: arquivo.name,
        caminhoStorage: `uploads/tcc-${tcc.id}/v${versao}-${arquivo.name}`,
        mimeType: 'application/pdf',
        tamanhoBytes: arquivo.size,
        hashSha256: await calcularHashSha256(arquivo),
        enviadoEm: new Date().toISOString(),
        status: 'PENDENTE',
        observacao: '',
      };
      if (guardarCopia && arquivo.size <= LIMITE_BASE64) novo.conteudoBase64 = await lerComoBase64(arquivo);
      await arquivoService.criar(novo);
      const orientador = await professorService.buscarPorId(tcc.orientadorId);
      await notificacaoService.notificar(
        orientador.usuarioId,
        'ENVIO_ARQUIVO',
        `${usuario.nome} enviou a versão ${versao} (${formatarRotulo(tipoSelecionado).toLowerCase()}) do TCC para aprovação.`,
      );
      setMensagem({ tipo: 'success', texto: `Versão ${versao} enviada. O orientador já foi avisado.` });
      setArquivo(null);
      setTipo('');
      setGuardarCopia(false);
      setChaveCampo((c) => c + 1);
      recarregar();
    } catch (falha) {
      setMensagem({ tipo: 'danger', texto: falha instanceof Error ? falha.message : 'Erro ao enviar o arquivo.' });
    } finally {
      setEnviando(false);
    }
  }

  if (!alunoId) return <Alert variant="warning">Seu usuário não está vinculado a um cadastro de aluno. Procure a coordenação.</Alert>;

  function formularioOuAviso() {
    if (!tcc) return null;
    if (pendente)
      return (
        <Alert variant="info">
          A versão {pendente.versao} ainda está aguardando a avaliação do orientador. Você poderá enviar outra depois da resposta.
        </Alert>
      );
    if (tiposPermitidos.length === 0)
      return <Alert variant="info">{motivoSemEnvio[tcc.status] ?? 'No momento não há envios para fazer.'}</Alert>;
    return (
      <form onSubmit={enviar} noValidate>
        <div className="row">
          <Select
            className="col-md-4"
            label="Tipo da versão"
            name="tipo"
            value={tipoSelecionado}
            onChange={(e: ChangeEvent<HTMLSelectElement>) => {
              setTipo(e.target.value as TipoArquivo | '');
              setErroTipo('');
            }}
            error={erroTipo}
            placeholder={tiposPermitidos.length > 1 ? 'Selecione' : undefined}
            options={tiposPermitidos.map((t) => ({ value: t, label: formatarRotulo(t) }))}
          />
          <div className="col-md-8" key={chaveCampo}>
            <FileInput
              label="Arquivo PDF"
              accept="application/pdf"
              onChange={escolherArquivo}
              error={erroArquivo}
              ajuda="Somente PDF, com no máximo 20 MB."
              disabled={enviando}
            />
          </div>
        </div>
        {arquivo && !erroArquivo && (
          <div className="arquivo-selecionado">
            <FileText size={20} />
            <div>
              <strong>{arquivo.name}</strong>
              <small>
                {formatarTamanho(arquivo.size)} · versão {proximaVersao(arquivos)}
              </small>
            </div>
          </div>
        )}
        <div className="form-check mb-3">
          <input
            className="form-check-input"
            type="checkbox"
            id="campo-copia"
            checked={guardarCopia}
            disabled={Boolean(arquivo && arquivo.size > LIMITE_BASE64)}
            onChange={(e) => setGuardarCopia(e.target.checked)}
          />
          <label className="form-check-label" htmlFor="campo-copia">
            Guardar uma cópia do arquivo em Base64 para download (até 5 MB)
          </label>
        </div>
        {foraDoPrazo && prazo && (
          <Alert variant="warning">
            O prazo para este envio terminou em {formatarData(prazo)}. O arquivo será registrado, mas o orientador verá que chegou atrasado.
          </Alert>
        )}
        <div className="d-flex justify-content-end">
          <Button type="submit" carregando={enviando}>
            <UploadCloud size={16} /> Enviar versão
          </Button>
        </div>
      </form>
    );
  }

  return (
    <>
      <CabecalhoPagina
        sobretitulo="TRABALHO DE CONCLUSÃO"
        titulo="Envio do PDF"
        descricao="Cada envio gera uma nova versão, que precisa ser aprovada pelo orientador."
      />
      {erro && <Alert variant="danger">{erro}</Alert>}
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}
      {carregando ? (
        <Carregando />
      ) : !tcc ? (
        <EstadoVazio titulo="Cadastre o TCC primeiro" descricao="O envio do PDF fica liberado depois que os dados do trabalho forem cadastrados.">
          <Link className="btn btn-primary" to="/meu-tcc">
            Cadastrar TCC
          </Link>
        </EstadoVazio>
      ) : (
        <>
          <Card title="Nova versão" subtitulo={tcc.titulo} acoes={<BadgeStatus status={tcc.status} />}>
            {periodo && (
              <p className="small">
                Prazo da versão pré-banca: <strong>{formatarData(periodo.prazoEnvioPreBanca)}</strong> · Prazo da versão final:{' '}
                <strong>{formatarData(periodo.prazoEnvioVersaoFinal)}</strong>
              </p>
            )}
            {formularioOuAviso()}
          </Card>
          <Card title="Histórico de versões" subtitulo={`${arquivos.length} versão(ões) enviada(s)`}>
            <HistoricoVersoes arquivos={arquivos} />
          </Card>
        </>
      )}
    </>
  );
}
