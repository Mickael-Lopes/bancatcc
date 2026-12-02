import type { ReactNode } from 'react';
import { formatarRotulo } from '../utils/formatar';
import { corDoStatus } from '../utils/status';
import type { VarianteBadge } from '../utils/status';

interface BadgeProps {
  children: ReactNode;
  variant?: VarianteBadge;
}

export default function Badge({ children, variant = 'secondary' }: BadgeProps) {
  return <span className={`badge text-bg-${variant}`}>{children}</span>;
}

export function BadgeStatus({ status }: { status: string }) {
  return <Badge variant={corDoStatus(status)}>{formatarRotulo(status)}</Badge>;
}
