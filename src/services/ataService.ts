import { criarServicoCrud, request } from './api';
import type { AtaBanca, NovaAtaBanca } from '../models/AtaBanca';

const crud = criarServicoCrud<AtaBanca, NovaAtaBanca>('atas');

export const ataService = {
  ...crud,
  async buscarPorBanca(bancaId: number): Promise<AtaBanca | undefined> {
    const encontradas = await request<AtaBanca[]>(`/atas?bancaId=${bancaId}`);
    return encontradas[0];
  },
};
