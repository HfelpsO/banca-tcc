import type { ChangeEvent } from 'react';

interface FileInputProps {
  label: string;
  accept: string;
  onChange: (arquivo: File | null) => void;
  error?: string;
}

export const FileInput = ({ label, accept, onChange, error }: FileInputProps) => {
  const aoSelecionar = (e: ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.files?.[0] ?? null);
  };

  return (
    <div className="mb-3">
      <label htmlFor="arquivo" className="form-label">{label}</label>
      <input id="arquivo" type="file" accept={accept} onChange={aoSelecionar}
        className={`form-control ${error ? 'is-invalid' : ''}`} />
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
};
