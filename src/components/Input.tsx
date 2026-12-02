import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  error?: string;
  ajuda?: string;
}

export default function Input({ label, name, type = 'text', error, ajuda, className = '', ...props }: InputProps) {
  const id = props.id ?? `campo-${name}`;
  return (
    <div className={`mb-3 ${className}`.trim()}>
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        className={`form-control ${error ? 'is-invalid' : ''}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {error ? <div className="invalid-feedback">{error}</div> : ajuda && <div className="form-text">{ajuda}</div>}
    </div>
  );
}
