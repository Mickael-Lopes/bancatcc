interface CarregandoProps {
  texto?: string;
}

export default function Carregando({ texto = 'Carregando…' }: CarregandoProps) {
  return (
    <div className="carregando" role="status">
      <span className="spinner-border" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}
