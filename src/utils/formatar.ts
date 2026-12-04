export function formatarData(valor: string | null | undefined): string {
  if (!valor) return '—';
  const data = valor.length === 10 ? new Date(`${valor}T00:00:00`) : new Date(valor);
  return data.toLocaleDateString('pt-BR');
}

export function formatarDataHora(valor: string | null | undefined): string {
  if (!valor) return '—';
  return new Date(valor).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatarHora(valor: string | Date): string {
  return new Date(valor).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function formatarNota(nota: number | null | undefined): string {
  if (nota === null || nota === undefined) return '—';
  return nota.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
}

const rotulosEspeciais: Record<string, string> = {
  PRE_BANCA: 'Pré-banca',
  VERSAO_CORRIGIDA: 'Versão corrigida',
  VERSAO_FINAL: 'Versão final',
  HIBRIDA: 'Híbrida',
  CONCLUIDO: 'Concluído',
  APTO_BANCA: 'Apto para banca',
  APROVADO_ORIENTADOR: 'Aprovado pelo orientador',
  NOTIFICACAO: 'Notificação',
};

export function formatarRotulo(valor: string): string {
  if (rotulosEspeciais[valor]) return rotulosEspeciais[valor];
  const texto = valor.toLowerCase().replaceAll('_', ' ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function iniciais(nome: string): string {
  return nome
    .split(' ')
    .filter(Boolean)
    .map((parte) => parte[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function paraInputDataHora(valor: string): string {
  return valor.slice(0, 16);
}

export function paraDataLocal(data: Date = new Date()): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}
