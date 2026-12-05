import { crud } from './api';
import type { ArquivoTcc } from '../models/ArquivoTcc';

export const arquivoService = crud<ArquivoTcc>('/arquivos');

// Hash SHA-256 do PDF calculado no navegador (o JSON Server só guarda os metadados)
export async function calcularHashSha256(arquivo: File): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', await arquivo.arrayBuffer());
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
}
