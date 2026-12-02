import { criarServicoCrud, request } from './api';
import type { ArquivoTcc, NovoArquivoTcc } from '../models/ArquivoTcc';

const crud = criarServicoCrud<ArquivoTcc, NovoArquivoTcc>('arquivos');

export const arquivoService = {
  ...crud,
  listarPorTcc: (tccId: number) => request<ArquivoTcc[]>(`/arquivos?tccId=${tccId}&_sort=versao&_order=desc`),
};

export async function calcularHashSha256(arquivo: File): Promise<string> {
  const conteudo = await arquivo.arrayBuffer();
  const resumo = await crypto.subtle.digest('SHA-256', conteudo);
  return Array.from(new Uint8Array(resumo))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function lerComoBase64(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result));
    leitor.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
    leitor.readAsDataURL(arquivo);
  });
}
