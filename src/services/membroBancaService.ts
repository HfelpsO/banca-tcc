import { crud } from './api';
import type { MembroBanca } from '../models/MembroBanca';

export const membroBancaService = crud<MembroBanca>('/membrosBanca');
