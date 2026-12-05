import { crud } from './api';
import type { Avaliacao } from '../models/Avaliacao';

export const avaliacaoService = crud<Avaliacao>('/avaliacoes');
