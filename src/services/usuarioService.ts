import { criarServicoCrud, montarQuery, request } from './api';
import type { NovoUsuario, PerfilUsuario, Usuario, UsuarioLogado } from '../models/Usuario';

const crud = criarServicoCrud<Usuario, NovoUsuario>('usuarios');

export const usuarioService = {
  ...crud,
  async login(email: string, senha: string): Promise<UsuarioLogado> {
    const encontrados = await request<Usuario[]>(`/usuarios${montarQuery({ email: email.trim().toLowerCase(), senha })}`);
    const usuario = encontrados[0];
    if (!usuario) throw new Error('E-mail ou senha inválidos.');
    if (!usuario.ativo) throw new Error('Este usuário está inativo. Procure a coordenação.');
    return {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
      ativo: usuario.ativo,
      criadoEm: usuario.criadoEm,
    };
  },
  listarPorPerfil: (perfil: PerfilUsuario) => request<Usuario[]>(`/usuarios?perfil=${perfil}&ativo=true`),
  async emailEmUso(email: string, ignorarId?: number): Promise<boolean> {
    const encontrados = await request<Usuario[]>(`/usuarios${montarQuery({ email: email.trim().toLowerCase() })}`);
    return encontrados.some((u) => u.id !== ignorarId);
  },
};
