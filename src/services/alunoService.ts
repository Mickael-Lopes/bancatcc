import { criarServicoCrud, request } from './api';
import type { Aluno } from '../models/Aluno';

const crud = criarServicoCrud<Aluno>('alunos');

export const alunoService = {
  ...crud,
  listarComUsuario: () => request<Aluno[]>('/alunos?_expand=usuario'),
  async buscarPorUsuario(usuarioId: number): Promise<Aluno | undefined> {
    const encontrados = await request<Aluno[]>(`/alunos?usuarioId=${usuarioId}&_expand=usuario`);
    return encontrados[0];
  },
};
