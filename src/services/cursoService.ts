import { criarServicoCrud } from './api';
import type { Curso } from '../models/Curso';

export const cursoService = criarServicoCrud<Curso>('cursos');
