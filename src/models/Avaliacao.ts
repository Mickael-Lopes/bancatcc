export interface Avaliacao {
  id: number;
  membroBancaId: number;
  nota: number;
  parecer: string;
  exigeCorrecoes: boolean;
  registradaEm: string;
}

export type NovaAvaliacao = Omit<Avaliacao, 'id'>;

export function notaValida(nota: number): boolean {
  return !Number.isNaN(nota) && nota >= 0 && nota <= 10;
}
