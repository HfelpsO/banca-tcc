import { crud } from './api';
import type { Aluno } from '../models/Aluno';

// listar('?_expand=usuario') traz o nome e o e-mail junto
export const alunoService = crud<Aluno>('/alunos');
