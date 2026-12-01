export interface PeriodoLetivo {
  id: number;
  descricao: string;
  inicioAgendamento: string;
  fimAgendamento: string;
  prazoEnvioPreBanca: string;
  prazoEnvioVersaoFinal: string;
}

export type NovoPeriodoLetivo = Omit<PeriodoLetivo, 'id'>;

export function dentroDaJanela(periodo: PeriodoLetivo, data: string): boolean {
  const dia = data.slice(0, 10);
  return dia >= periodo.inicioAgendamento && dia <= periodo.fimAgendamento;
}
