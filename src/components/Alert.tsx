import type { ReactNode } from 'react';

interface AlertProps {
  variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';
  children: ReactNode;
  onClose?: () => void;
}

export default function Alert({ variant, children, onClose }: AlertProps) {
  return (
    <div className={`alert alert-${variant} ${onClose ? 'alert-dismissible' : ''}`} role={variant === 'danger' ? 'alert' : 'status'}>
      {children}
      {onClose && <button type="button" className="btn-close" aria-label="Fechar" onClick={onClose} />}
    </div>
  );
}
