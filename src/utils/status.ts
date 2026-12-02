export type VarianteBadge = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark';

const coresPorStatus: Record<string, VarianteBadge> = {
  PENDENTE: 'warning',
  EM_ANDAMENTO: 'secondary',
  SOLICITADA: 'warning',
  APTO_BANCA: 'info',
  AGENDADO: 'primary',
  CONFIRMADA: 'primary',
  REAGENDADA: 'info',
  APROVADO_ORIENTADOR: 'success',
  APROVADO: 'success',
  REALIZADA: 'success',
  CONCLUIDO: 'success',
  PUBLICADO: 'success',
  ACEITO: 'success',
  APROVADO_COM_RESSALVAS: 'warning',
  REJEITADO: 'danger',
  REPROVADO: 'danger',
  CANCELADA: 'danger',
  RECUSADO: 'danger',
};

export function corDoStatus(status: string): VarianteBadge {
  return coresPorStatus[status] ?? 'secondary';
}
