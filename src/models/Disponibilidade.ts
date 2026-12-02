import type { Banca } from './Banca';
import { encontrarConflitoMembros } from './Banca';
import type { MembroBanca } from './MembroBanca';

export interface Disponibilidade {
  id: number;
  professorId: number;
  inicio: string;
  fim: string;
}

export type NovaDisponibilidade = Omit<Disponibilidade, 'id'>;

interface Intervalo {
  inicio: number;
  fim: number;
}

const PASSO_MINUTOS = 30;

function paraIntervalos(lista: Disponibilidade[]): Intervalo[] {
  return lista.map((d) => ({ inicio: new Date(d.inicio).getTime(), fim: new Date(d.fim).getTime() }));
}

function interseccao(a: Intervalo[], b: Intervalo[]): Intervalo[] {
  const comuns: Intervalo[] = [];
  for (const x of a) {
    for (const y of b) {
      const inicio = Math.max(x.inicio, y.inicio);
      const fim = Math.min(x.fim, y.fim);
      if (inicio < fim) comuns.push({ inicio, fim });
    }
  }
  return comuns;
}

export function paraDataHoraLocal(instante: number | Date): string {
  const data = new Date(instante);
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}T${dois(data.getHours())}:${dois(data.getMinutes())}`;
}

export function disponibilidadesSobrepostas(a: Pick<Disponibilidade, 'inicio' | 'fim'>, b: Pick<Disponibilidade, 'inicio' | 'fim'>): boolean {
  return new Date(a.inicio).getTime() < new Date(b.fim).getTime() && new Date(b.inicio).getTime() < new Date(a.fim).getTime();
}

export function calcularHorariosLivres(
  professores: number[],
  disponibilidades: Disponibilidade[],
  bancas: (Banca & { membrosBanca: MembroBanca[] })[],
  duracaoMinutos: number,
  agora: Date = new Date(),
): string[] {
  if (professores.length === 0) return [];
  let comuns = paraIntervalos(disponibilidades.filter((d) => d.professorId === professores[0]));
  for (const id of professores.slice(1)) {
    comuns = interseccao(comuns, paraIntervalos(disponibilidades.filter((d) => d.professorId === id)));
  }
  const duracao = duracaoMinutos * 60000;
  const horarios: string[] = [];
  for (const intervalo of comuns.sort((a, b) => a.inicio - b.inicio)) {
    for (let inicio = intervalo.inicio; inicio + duracao <= intervalo.fim; inicio += PASSO_MINUTOS * 60000) {
      if (inicio <= agora.getTime()) continue;
      const dataHoraInicio = paraDataHoraLocal(inicio);
      if (!encontrarConflitoMembros(professores, { dataHoraInicio, duracaoMinutos }, bancas)) horarios.push(dataHoraInicio);
    }
  }
  return [...new Set(horarios)];
}
