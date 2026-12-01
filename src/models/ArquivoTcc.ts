export type TipoArquivo = 'PRE_BANCA' | 'VERSAO_CORRIGIDA' | 'VERSAO_FINAL';

export type StatusArquivo = 'PENDENTE' | 'APROVADO_ORIENTADOR' | 'REJEITADO' | 'PUBLICADO';

export const tiposArquivo: TipoArquivo[] = ['PRE_BANCA', 'VERSAO_CORRIGIDA', 'VERSAO_FINAL'];

export const TAMANHO_MAXIMO_PDF = 20 * 1024 * 1024;

export interface ArquivoTcc {
  id: number;
  tccId: number;
  enviadoPor: number;
  tipo: TipoArquivo;
  versao: number;
  nomeOriginal: string;
  caminhoStorage: string;
  mimeType: string;
  tamanhoBytes: number;
  hashSha256: string;
  enviadoEm: string;
  status: StatusArquivo;
  observacao: string;
  conteudoBase64?: string;
}

export type NovoArquivoTcc = Omit<ArquivoTcc, 'id'>;

export function validarPdf(arquivo: File | null): string {
  if (!arquivo) return 'Selecione um arquivo PDF.';
  const ehPdf = arquivo.type === 'application/pdf' && arquivo.name.toLowerCase().endsWith('.pdf');
  if (!ehPdf) return 'O arquivo precisa estar no formato PDF.';
  if (arquivo.size === 0) return 'O arquivo está vazio.';
  if (arquivo.size > TAMANHO_MAXIMO_PDF) return 'O PDF ultrapassa o limite de 20 MB.';
  return '';
}

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function proximaVersao(arquivos: ArquivoTcc[]): number {
  return arquivos.reduce((maior, a) => Math.max(maior, a.versao), 0) + 1;
}
