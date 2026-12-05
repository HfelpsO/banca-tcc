type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

// Cor de cada status do sistema (o que não estiver aqui fica cinza)
const CORES: Record<string, Variant> = {
  APTO_BANCA: 'info',
  AGENDADO: 'primary',
  APROVADO: 'success',
  APROVADO_COM_RESSALVAS: 'warning',
  REPROVADO: 'danger',
  CONCLUIDO: 'success',
  PENDENTE: 'warning',
  APROVADO_ORIENTADOR: 'success',
  REJEITADO: 'danger',
  SOLICITADA: 'warning',
  CONFIRMADA: 'primary',
  REALIZADA: 'success',
  CANCELADA: 'danger',
  REAGENDADA: 'info',
};

interface BadgeProps {
  children: string;
  variant?: Variant;
}

export const Badge = ({ children, variant }: BadgeProps) => {
  return <span className={`badge text-bg-${variant || CORES[children] || 'secondary'}`}>{children}</span>;
};
