import { criarServicoCrud, request } from './api';
import type { Disponibilidade, NovaDisponibilidade } from '../models/Disponibilidade';

const crud = criarServicoCrud<Disponibilidade, NovaDisponibilidade>('disponibilidades');

export const disponibilidadeService = {
  ...crud,
  listarPorProfessor: (professorId: number) =>
    request<Disponibilidade[]>(`/disponibilidades?professorId=${professorId}&_sort=inicio&_order=asc`),
};
