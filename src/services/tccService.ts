import { criarServicoCrud, request } from './api';
import type { NovoTcc, Tcc } from '../models/Tcc';

const crud = criarServicoCrud<Tcc, NovoTcc>('tccs');

export const tccService = {
  ...crud,
  listarPorAluno: (alunoId: number) => request<Tcc[]>(`/tccs?alunoId=${alunoId}`),
  async buscarDoAluno(alunoId: number): Promise<Tcc | undefined> {
    const encontrados = await request<Tcc[]>(`/tccs?alunoId=${alunoId}&_sort=criadoEm&_order=desc`);
    return encontrados[0];
  },
  listarPorOrientador: (professorId: number) => request<Tcc[]>(`/tccs?orientadorId=${professorId}`),
};
