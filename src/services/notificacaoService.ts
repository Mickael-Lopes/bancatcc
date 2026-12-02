import { criarServicoCrud, request } from './api';
import type { Notificacao, NovaNotificacao, TipoNotificacao } from '../models/Notificacao';

const crud = criarServicoCrud<Notificacao, NovaNotificacao>('notificacoes');

export const notificacaoService = {
  ...crud,
  listarPorUsuario: (usuarioId: number) =>
    request<Notificacao[]>(`/notificacoes?usuarioId=${usuarioId}&_sort=enviadaEm&_order=desc`),
  contarNaoLidas: async (usuarioId: number) =>
    (await request<Notificacao[]>(`/notificacoes?usuarioId=${usuarioId}&lida=false`)).length,
  marcarComoLida: (id: number) => crud.atualizar(id, { lida: true }),
  notificar: (usuarioId: number, tipo: TipoNotificacao, mensagem: string, bancaId: number | null = null) =>
    crud.criar({ usuarioId, tipo, mensagem, bancaId, lida: false, enviadaEm: new Date().toISOString() }),
};
