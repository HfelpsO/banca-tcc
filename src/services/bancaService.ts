import { crud } from './api';
import type { Banca } from '../models/Banca';

// listar('?_expand=tcc&_expand=sala&_embed=membrosBanca') traz o TCC, a sala e os membros junto
export const bancaService = crud<Banca>('/bancas');
