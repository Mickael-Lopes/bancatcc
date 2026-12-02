import { criarServicoCrud, request } from './api';
import type { Avaliacao, NovaAvaliacao } from '../models/Avaliacao';

const crud = criarServicoCrud<Avaliacao, NovaAvaliacao>('avaliacoes');

export const avaliacaoService = {
  ...crud,
  async listarPorMembros(idsMembros: number[]): Promise<Avaliacao[]> {
    if (idsMembros.length === 0) return [];
    const filtro = idsMembros.map((id) => `membroBancaId=${id}`).join('&');
    return request<Avaliacao[]>(`/avaliacoes?${filtro}`);
  },
};
