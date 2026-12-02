import { criarServicoCrud, request } from './api';
import type { NovoProfessor, Professor } from '../models/Professor';

const crud = criarServicoCrud<Professor, NovoProfessor>('professores');

export const professorService = {
  ...crud,
  listarComUsuario: () => request<Professor[]>('/professores?_expand=usuario'),
  async buscarPorUsuario(usuarioId: number): Promise<Professor | undefined> {
    const encontrados = await request<Professor[]>(`/professores?usuarioId=${usuarioId}&_expand=usuario`);
    return encontrados[0];
  },
  async siapeEmUso(siape: string, ignorarId?: number): Promise<boolean> {
    const encontrados = await request<Professor[]>(`/professores?siape=${encodeURIComponent(siape.trim())}`);
    return encontrados.some((p) => p.id !== ignorarId);
  },
};
