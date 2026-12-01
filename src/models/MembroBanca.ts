export type PapelMembro = 'PRESIDENTE' | 'AVALIADOR' | 'SUPLENTE';

export type StatusConvite = 'PENDENTE' | 'ACEITO' | 'RECUSADO';

export interface MembroBanca {
  id: number;
  bancaId: number;
  professorId: number;
  papel: PapelMembro;
  statusConvite: StatusConvite;
  respondidoEm: string | null;
}

export type NovoMembroBanca = Omit<MembroBanca, 'id'>;

export function ehTitular(membro: MembroBanca): boolean {
  return membro.papel !== 'SUPLENTE';
}
