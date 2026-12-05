import type { ResultadoBanca } from './Banca';

export interface Avaliacao {
  id: number;
  membroBancaId: number;
  nota: number; // 0 a 10
  parecer: string;
  exigeCorrecoes: boolean; // o membro exige correções? (usado no RF14)
  registradaEm: string;
}

// RF14: média das notas dos membros titulares, com duas casas
export function calcularNotaFinal(avaliacoes: Avaliacao[]): number {
  if (avaliacoes.length === 0) return 0;
  const soma = avaliacoes.reduce((total, a) => total + a.nota, 0);
  return Math.round((soma / avaliacoes.length) * 100) / 100;
}

// RF14: REPROVADO se a média < 6; APROVADO_COM_RESSALVAS se alguém exigiu correções; senão APROVADO
export function calcularResultado(avaliacoes: Avaliacao[]): ResultadoBanca {
  if (calcularNotaFinal(avaliacoes) < 6) return 'REPROVADO';
  if (avaliacoes.some((a) => a.exigeCorrecoes)) return 'APROVADO_COM_RESSALVAS';
  return 'APROVADO';
}
