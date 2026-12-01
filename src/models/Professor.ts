import type { Usuario } from './Usuario';

export type Titulacao = 'ESPECIALISTA' | 'MESTRE' | 'DOUTOR';

export const titulacoes: Titulacao[] = ['ESPECIALISTA', 'MESTRE', 'DOUTOR'];

export interface Professor {
  id: number;
  usuarioId: number;
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem: string;
  usuario?: Usuario;
}

export type NovoProfessor = Omit<Professor, 'id' | 'usuario'>;
