import { criarServicoCrud } from './api';
import type { NovoPeriodoLetivo, PeriodoLetivo } from '../models/PeriodoLetivo';

export const periodoService = criarServicoCrud<PeriodoLetivo, NovoPeriodoLetivo>('periodos');
