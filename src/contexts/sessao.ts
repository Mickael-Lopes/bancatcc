import { createContext, useContext } from 'react';
import type { PerfilUsuario, UsuarioLogado } from '../models/Usuario';

export interface Sessao {
  usuario: UsuarioLogado;
  alunoId: number | null;
  professorId: number | null;
}

export interface ValorSessao {
  sessao: Sessao | null;
  entrar: (email: string, senha: string) => Promise<Sessao>;
  sair: () => void;
}

export const SessaoContext = createContext<ValorSessao | null>(null);

export function useSessao(): ValorSessao {
  const valor = useContext(SessaoContext);
  if (!valor) throw new Error('useSessao precisa estar dentro de SessaoProvider');
  return valor;
}

export function useSessaoAtiva(): Sessao {
  const { sessao } = useSessao();
  if (!sessao) throw new Error('Nenhum usuário logado');
  return sessao;
}

export const rotuloPerfil: Record<PerfilUsuario, string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Professor',
  COORDENADOR: 'Coordenador',
};
