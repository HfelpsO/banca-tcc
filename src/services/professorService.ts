import { crud } from './api';
import type { Professor } from '../models/Professor';

// listar('?_expand=usuario') traz o nome e o e-mail junto
export const professorService = crud<Professor>('/professores');
