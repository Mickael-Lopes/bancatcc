import { criarServicoCrud, request } from './api';
import type { Banca, NovaBanca, StatusBanca } from '../models/Banca';
import type { MembroBanca, NovoMembroBanca } from '../models/MembroBanca';

const crud = criarServicoCrud<Banca, NovaBanca>('bancas');

export interface BancaDetalhada extends Banca {
  membrosBanca: MembroBanca[];
}

export const bancaService = {
  ...crud,
  listarDetalhadas: () => request<BancaDetalhada[]>('/bancas?_embed=membrosBanca&_sort=dataHoraInicio&_order=asc'),
  buscarDetalhada: (id: number) => request<BancaDetalhada>(`/bancas/${id}?_embed=membrosBanca`),
  listarPorStatus: (status: StatusBanca) => request<Banca[]>(`/bancas?status=${status}`),
  listarPorTcc: (tccId: number) => request<Banca[]>(`/bancas?tccId=${tccId}`),
  listarPorSala: (salaId: number) => request<Banca[]>(`/bancas?salaId=${salaId}`),
};

const crudMembros = criarServicoCrud<MembroBanca, NovoMembroBanca>('membrosBanca');

export const membroBancaService = {
  ...crudMembros,
  listarPorBanca: (bancaId: number) => request<MembroBanca[]>(`/membrosBanca?bancaId=${bancaId}`),
  listarPorProfessor: (professorId: number) => request<MembroBanca[]>(`/membrosBanca?professorId=${professorId}`),
};
