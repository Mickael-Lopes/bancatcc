import type { Avaliacao } from '../models/Avaliacao';
import { avaliacoesCompletas, calcularNotaFinal, definirResultado } from '../models/Banca';
import type { Banca, ResultadoBanca } from '../models/Banca';
import type { MembroBanca } from '../models/MembroBanca';
import { formatarNota, formatarRotulo, paraDataLocal } from '../utils/formatar';
import { alunoService } from './alunoService';
import { avaliacaoService } from './avaliacaoService';
import { bancaService, membroBancaService } from './bancaService';
import { notificacaoService } from './notificacaoService';
import { tccService } from './tccService';

export interface DadosAvaliacao {
  nota: number;
  parecer: string;
  exigeCorrecoes: boolean;
}

export interface ResultadoFinal {
  notaFinal: number;
  resultado: ResultadoBanca;
}

const DIAS_PARA_CORRECOES = 15;

function somarDias(dias: number): string {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return paraDataLocal(data);
}

export async function registrarAvaliacao(
  membro: MembroBanca,
  dados: DadosAvaliacao,
  existente?: Avaliacao,
): Promise<ResultadoFinal | null> {
  const registro = { ...dados, membroBancaId: membro.id, registradaEm: new Date().toISOString() };
  if (existente) await avaliacaoService.atualizar(existente.id, registro);
  else await avaliacaoService.criar(registro);
  return fecharBancaSeCompleta(membro.bancaId);
}

export async function fecharBancaSeCompleta(bancaId: number): Promise<ResultadoFinal | null> {
  const membros = await membroBancaService.listarPorBanca(bancaId);
  const avaliacoes = await avaliacaoService.listarPorMembros(membros.map((m) => m.id));
  if (!avaliacoesCompletas(membros, avaliacoes)) return null;
  const notaFinal = calcularNotaFinal(membros, avaliacoes);
  if (notaFinal === null) return null;
  const titulares = membros.filter((m) => m.papel !== 'SUPLENTE').map((m) => m.id);
  const resultado = definirResultado(notaFinal, avaliacoes.filter((a) => titulares.includes(a.membroBancaId)));
  const alteracoes: Partial<Banca> = { status: 'REALIZADA', notaFinal, resultado };
  if (resultado === 'APROVADO_COM_RESSALVAS') alteracoes.prazoCorrecoes = somarDias(DIAS_PARA_CORRECOES);
  const banca = await bancaService.atualizar(bancaId, alteracoes);
  const tcc = await tccService.atualizar(banca.tccId, { status: resultado });
  const aluno = await alunoService.buscarPorId(tcc.alunoId);
  const prazo = alteracoes.prazoCorrecoes ? ` Prazo para correções: ${alteracoes.prazoCorrecoes.split('-').reverse().join('/')}.` : '';
  await notificacaoService.notificar(
    aluno.usuarioId,
    'RESULTADO',
    `Resultado da banca: ${formatarRotulo(resultado).toLowerCase()} (nota ${formatarNota(notaFinal)}).${prazo}`,
    bancaId,
  );
  return { notaFinal, resultado };
}
