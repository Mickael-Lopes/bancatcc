import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variante =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'light'
  | 'outline-primary'
  | 'outline-secondary'
  | 'outline-danger'
  | 'outline-success';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: Variante;
  size?: 'sm' | 'lg';
  carregando?: boolean;
}

export default function Button({
  children,
  variant = 'primary',
  size,
  type = 'button',
  carregando = false,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  const classeTamanho = size ? `btn-${size}` : '';
  return (
    <button
      type={type}
      className={`btn btn-${variant} ${classeTamanho} ${className}`.trim()}
      disabled={disabled || carregando}
      {...props}
    >
      {carregando && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
      {children}
    </button>
  );
}
