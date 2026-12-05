import { crud } from './api';
import type { PeriodoLetivo } from '../models/PeriodoLetivo';

export const periodoService = crud<PeriodoLetivo>('/periodos');
