import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { SessaoContext } from './sessao';
import type { Sessao } from './sessao';
import { usuarioService } from '../services/usuarioService';
import { alunoService } from '../services/alunoService';
import { professorService } from '../services/professorService';

const CHAVE_SESSAO = 'bancatcc:sessao';

function lerSessaoSalva(): Sessao | null {
  try {
    const salvo = localStorage.getItem(CHAVE_SESSAO);
    return salvo ? (JSON.parse(salvo) as Sessao) : null;
  } catch {
    return null;
  }
}

function gravarSessao(sessao: Sessao | null): boolean {
  try {
    if (sessao) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    else localStorage.removeItem(CHAVE_SESSAO);
    return true;
  } catch {
    return false;
  }
}

export default function SessaoProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(lerSessaoSalva);

  const entrar = useCallback(async (email: string, senha: string) => {
    const usuario = await usuarioService.login(email, senha);
    let alunoId: number | null = null;
    let professorId: number | null = null;
    if (usuario.perfil === 'ALUNO') alunoId = (await alunoService.buscarPorUsuario(usuario.id))?.id ?? null;
    if (usuario.perfil === 'PROFESSOR') professorId = (await professorService.buscarPorUsuario(usuario.id))?.id ?? null;
    const nova: Sessao = { usuario, alunoId, professorId };
    gravarSessao(nova);
    setSessao(nova);
    return nova;
  }, []);

  const sair = useCallback(() => {
    gravarSessao(null);
    setSessao(null);
  }, []);

  const valor = useMemo(() => ({ sessao, entrar, sair }), [sessao, entrar, sair]);

  return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>;
}
