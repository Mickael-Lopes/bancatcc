import type { Avaliacao } from './Avaliacao';
import type { MembroBanca } from './MembroBanca';
import { ehTitular } from './MembroBanca';

export type ModalidadeBanca = 'PRESENCIAL' | 'REMOTA' | 'HIBRIDA';
export type StatusBanca = 'SOLICITADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'REAGENDADA';
export type ResultadoBanca = 'APROVADO' | 'APROVADO_COM_RESSALVAS' | 'REPROVADO';

export const statusBancas: StatusBanca[] = ['SOLICITADA', 'CONFIRMADA', 'REALIZADA', 'CANCELADA', 'REAGENDADA'];

export const STATUS_ATIVOS: StatusBanca[] = ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA'];

export const NOTA_MINIMA = 6;

export interface Banca {
  id: number;
  tccId: number;
  salaId: number | null;
  arquivoAvaliadoId: number;
  dataHoraInicio: string;
  duracaoMinutos: number;
  modalidade: ModalidadeBanca;
  linkRemoto?: string;
  status: StatusBanca;
  notaFinal?: number;
  resultado?: ResultadoBanca;
  prazoCorrecoes?: string;
  criadoEm: string;
}

export type NovaBanca = Omit<Banca, 'id' | 'notaFinal' | 'resultado'>;

type Horario = Pick<Banca, 'dataHoraInicio' | 'duracaoMinutos'>;

export function fimDaBanca(banca: Horario): Date {
  return new Date(new Date(banca.dataHoraInicio).getTime() + banca.duracaoMinutos * 60000);
}

export function horariosSobrepostos(a: Horario, b: Horario): boolean {
  const inicioA = new Date(a.dataHoraInicio).getTime();
  const inicioB = new Date(b.dataHoraInicio).getTime();
  return inicioA < fimDaBanca(b).getTime() && inicioB < fimDaBanca(a).getTime();
}

export function encontrarConflitoSala(
  nova: Horario & Pick<Banca, 'salaId'> & { id?: number },
  bancas: Banca[],
): Banca | undefined {
  if (nova.salaId === null) return undefined;
  return bancas.find(
    (b) =>
      b.id !== nova.id &&
      b.salaId === nova.salaId &&
      STATUS_ATIVOS.includes(b.status) &&
      horariosSobrepostos(nova, b),
  );
}

export function encontrarConflitoMembros(
  professores: number[],
  nova: Horario & { id?: number },
  bancas: (Banca & { membrosBanca: MembroBanca[] })[],
): { banca: Banca; professorId: number } | undefined {
  for (const banca of bancas) {
    if (banca.id === nova.id || !STATUS_ATIVOS.includes(banca.status) || !horariosSobrepostos(nova, banca)) continue;
    const ocupado = banca.membrosBanca.find((m) => professores.includes(m.professorId) && m.statusConvite !== 'RECUSADO');
    if (ocupado) return { banca, professorId: ocupado.professorId };
  }
  return undefined;
}

export function contarBancas(bancas: Banca[]): { solicitadas: number; confirmadas: number; realizadas: number } {
  return {
    solicitadas: bancas.filter((b) => b.status === 'SOLICITADA' || b.status === 'REAGENDADA').length,
    confirmadas: bancas.filter((b) => b.status === 'CONFIRMADA').length,
    realizadas: bancas.filter((b) => b.status === 'REALIZADA').length,
  };
}

export function proximasBancas<T extends Banca>(bancas: T[], limite = 5, agora: Date = new Date()): T[] {
  return bancas
    .filter((b) => STATUS_ATIVOS.includes(b.status) && fimDaBanca(b) >= agora)
    .sort((a, b) => a.dataHoraInicio.localeCompare(b.dataHoraInicio))
    .slice(0, limite);
}

export function calcularNotaFinal(membros: MembroBanca[], avaliacoes: Avaliacao[]): number | null {
  const titulares = membros.filter(ehTitular).map((m) => m.id);
  const notas = avaliacoes.filter((a) => titulares.includes(a.membroBancaId)).map((a) => a.nota);
  if (notas.length === 0) return null;
  const media = notas.reduce((soma, n) => soma + n, 0) / notas.length;
  return Math.round(media * 100) / 100;
}

export function definirResultado(media: number, avaliacoes: Avaliacao[]): ResultadoBanca {
  if (media < NOTA_MINIMA) return 'REPROVADO';
  if (avaliacoes.some((a) => a.exigeCorrecoes)) return 'APROVADO_COM_RESSALVAS';
  return 'APROVADO';
}

export function avaliacoesCompletas(membros: MembroBanca[], avaliacoes: Avaliacao[]): boolean {
  const titulares = membros.filter(ehTitular);
  return titulares.length > 0 && titulares.every((m) => avaliacoes.some((a) => a.membroBancaId === m.id));
}
