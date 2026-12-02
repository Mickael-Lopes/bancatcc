const BASE_URL = 'http://localhost:3001';

export async function request<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`${BASE_URL}${caminho}`, {
      headers: { 'Content-Type': 'application/json' },
      ...opcoes,
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Verifique se o comando "npm run api" está rodando.');
  }
  if (!resposta.ok) throw new Error(`Erro ${resposta.status} em ${caminho}`);
  if (resposta.status === 204) return undefined as T;
  return resposta.json() as Promise<T>;
}

export function montarQuery(filtros: Record<string, string | number | boolean | undefined>): string {
  const partes = Object.entries(filtros)
    .filter(([, valor]) => valor !== undefined && valor !== '')
    .map(([chave, valor]) => `${encodeURIComponent(chave)}=${encodeURIComponent(String(valor))}`);
  return partes.length ? `?${partes.join('&')}` : '';
}

export interface ServicoCrud<T, N> {
  listar: () => Promise<T[]>;
  buscarPorId: (id: number) => Promise<T>;
  criar: (dados: N) => Promise<T>;
  atualizar: (id: number, dados: Partial<T>) => Promise<T>;
  excluir: (id: number) => Promise<void>;
}

export function criarServicoCrud<T extends { id: number }, N = Omit<T, 'id'>>(recurso: string): ServicoCrud<T, N> {
  return {
    listar: () => request<T[]>(`/${recurso}`),
    buscarPorId: (id) => request<T>(`/${recurso}/${id}`),
    criar: (dados) => request<T>(`/${recurso}`, { method: 'POST', body: JSON.stringify(dados) }),
    atualizar: (id, dados) => request<T>(`/${recurso}/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
    excluir: (id) => request<void>(`/${recurso}/${id}`, { method: 'DELETE' }),
  };
}
