import type { ChangeEvent } from 'react';

interface FileInputProps {
  label: string;
  name?: string;
  accept?: string;
  onChange: (arquivo: File | null, evento: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  ajuda?: string;
  disabled?: boolean;
}

export default function FileInput({ label, name = 'arquivo', accept, onChange, error, ajuda, disabled }: FileInputProps) {
  const id = `campo-${name}`;
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type="file"
        accept={accept}
        disabled={disabled}
        className={`form-control ${error ? 'is-invalid' : ''}`}
        onChange={(e) => onChange(e.target.files?.[0] ?? null, e)}
      />
      {error ? <div className="invalid-feedback">{error}</div> : ajuda && <div className="form-text">{ajuda}</div>}
    </div>
  );
}
