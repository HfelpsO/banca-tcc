import type { Sala } from './Sala';
import type { Tcc } from './Tcc';
import type { MembroBanca } from './MembroBanca';

export type ModalidadeBanca = 'PRESENCIAL' | 'REMOTA' | 'HIBRIDA';
export type StatusBanca = 'SOLICITADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'REAGENDADA';
export type ResultadoBanca = 'APROVADO' | 'APROVADO_COM_RESSALVAS' | 'REPROVADO';

export interface Banca {
  id: number;
  tccId: number;
  salaId: number | null; // nulo quando a banca é remota
  arquivoAvaliadoId: number; // PDF enviado para a banca
  dataHoraInicio: string; // ex.: "2026-11-25T10:00:00"
  duracaoMinutos: number;
  modalidade: ModalidadeBanca;
  linkRemoto?: string;
  status: StatusBanca;
  notaFinal?: number;
  resultado?: ResultadoBanca;
  prazoCorrecoes?: string;
  criadoEm: string;
  // preenchidos pelo JSON Server com _expand / _embed
  tcc?: Tcc;
  sala?: Sala;
  membrosBanca?: MembroBanca[];
}

// RF11: procura outra banca (não cancelada) na mesma sala com horário sobreposto
export function buscarConflitoDeSala(
  bancas: Banca[], salaId: number, inicio: string, duracaoMinutos: number, ignorarId?: number,
): Banca | undefined {
  const comeco = new Date(inicio).getTime();
  const fim = comeco + duracaoMinutos * 60000;
  return bancas.find((b) => {
    const comecoB = new Date(b.dataHoraInicio).getTime();
    const fimB = comecoB + b.duracaoMinutos * 60000;
    return b.id !== ignorarId && b.salaId === salaId && b.status !== 'CANCELADA' && comeco < fimB && comecoB < fim;
  });
}
