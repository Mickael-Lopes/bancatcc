import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSessao } from '../contexts/sessao';
import type { PerfilUsuario } from '../models/Usuario';

interface RotaProtegidaProps {
  perfis?: PerfilUsuario[];
  children: ReactNode;
}

export default function RotaProtegida({ perfis, children }: RotaProtegidaProps) {
  const { sessao } = useSessao();
  const local = useLocation();
  if (!sessao) return <Navigate to="/login" replace state={{ de: local.pathname }} />;
  if (perfis && !perfis.includes(sessao.usuario.perfil)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
