import { crud, request } from './api';
import type { Usuario } from '../models/Usuario';

const CHAVE = 'bancatcc_usuario';

export const usuarioService = {
  ...crud<Usuario>('/usuarios'),

  // RF01: login simulado — busca o usuário em /usuarios pelo e-mail e senha
  entrar: async (email: string, senha: string): Promise<Usuario | null> => {
    const lista = await request<Usuario[]>(
      `/usuarios?email=${encodeURIComponent(email)}&senha=${encodeURIComponent(senha)}&ativo=true`,
    );
    if (lista.length === 0) return null;
    localStorage.setItem(CHAVE, JSON.stringify(lista[0]));
    return lista[0];
  },

  usuarioLogado: (): Usuario | null => {
    const texto = localStorage.getItem(CHAVE);
    return texto ? (JSON.parse(texto) as Usuario) : null;
  },

  sair: () => localStorage.removeItem(CHAVE),
};
