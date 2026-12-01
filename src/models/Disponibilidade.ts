export interface Disponibilidade {
  id: number;
  professorId: number;
  inicio: string;
  fim: string;
}

export type NovaDisponibilidade = Omit<Disponibilidade, 'id'>;
