import { criarServicoCrud } from './api';
import type { NovaSala, Sala } from '../models/Sala';

export const salaService = criarServicoCrud<Sala, NovaSala>('salas');
