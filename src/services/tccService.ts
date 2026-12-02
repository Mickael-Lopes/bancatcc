import { criarServicoCrud, request } from './api';
import type { NovoTcc, Tcc } from '../models/Tcc';

const crud = criarServicoCrud<Tcc, NovoTcc>('tccs');

export const tccService = {
  ...crud,
  listarPorAluno: (alunoId: number) => request<Tcc[]>(`/tccs?alunoId=${alunoId}`),
  listarPorOrientador: (professorId: number) => request<Tcc[]>(`/tccs?orientadorId=${professorId}`),
};
