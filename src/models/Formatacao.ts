// Funções simples de data usadas em várias telas

// Data e hora de agora no formato "2026-11-25T10:00:00" (horário local)
export function agoraIso(): string {
  const agora = new Date();
  agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
  return agora.toISOString().substring(0, 19);
}

// "2026-11-25" -> "25/11/2026"
export function formatarData(valor: string): string {
  if (!valor) return '';
  const [ano, mes, dia] = valor.substring(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

// "2026-11-25T10:00:00" -> "25/11/2026 10:00"
export function formatarDataHora(valor: string): string {
  if (!valor) return '';
  return `${formatarData(valor)} ${valor.substring(11, 16)}`;
}
