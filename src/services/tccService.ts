import { crud } from './api';
import { alunoService } from './alunoService';
import type { Aluno } from '../models/Aluno';
import type { Tcc } from '../models/Tcc';

const tccCrud = crud<Tcc>('/tccs');

export const tccService = {
  ...tccCrud,

  // Aluno logado e o TCC dele (o aluno tem no máximo um TCC)
  buscarDoUsuario: async (usuarioId: number): Promise<{ aluno?: Aluno; tcc?: Tcc }> => {
    const alunos = await alunoService.listar(`?usuarioId=${usuarioId}`);
    if (alunos.length === 0) return {};
    const tccs = await tccCrud.listar(`?alunoId=${alunos[0].id}`);
    return { aluno: alunos[0], tcc: tccs[0] };
  },
};
