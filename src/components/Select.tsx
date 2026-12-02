import type { SelectHTMLAttributes } from 'react';

export interface Opcao {
  value: string | number;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  name: string;
  options: Opcao[];
  error?: string;
  placeholder?: string;
}

export default function Select({ label, name, options, error, placeholder, className = '', ...props }: SelectProps) {
  const id = props.id ?? `campo-${name}`;
  return (
    <div className={`mb-3 ${className}`.trim()}>
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <select id={id} name={name} className={`form-select ${error ? 'is-invalid' : ''}`} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((opcao) => (
          <option key={opcao.value} value={opcao.value}>
            {opcao.label}
          </option>
        ))}
      </select>
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}
