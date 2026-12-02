import { useCallback, useEffect, useState } from 'react';

export interface Recurso<T> {
  dados: T;
  carregando: boolean;
  erro: string;
  recarregar: () => void;
}

export function useRecurso<T>(buscar: () => Promise<T>, inicial: T): Recurso<T> {
  const [dados, setDados] = useState<T>(inicial);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let ativo = true;
    buscar()
      .then((resultado) => {
        if (!ativo) return;
        setDados(resultado);
        setErro('');
      })
      .catch((e: unknown) => {
        if (ativo) setErro(e instanceof Error ? e.message : 'Erro ao carregar os dados.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [buscar, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  return { dados, carregando, erro, recarregar };
}
