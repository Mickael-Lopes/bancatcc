import { useOutletContext } from 'react-router-dom';

export interface ContextoLayout {
  atualizarNaoLidas: () => void;
}

export function useContextoLayout(): ContextoLayout {
  return useOutletContext<ContextoLayout>();
}
