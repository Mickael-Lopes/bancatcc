import type { LucideIcon } from 'lucide-react';

export interface Indicador {
  rotulo: string;
  valor: number | string;
  icone: LucideIcon;
}

interface IndicadoresProps {
  itens: Indicador[];
}

export default function Indicadores({ itens }: IndicadoresProps) {
  return (
    <div className="stats-row">
      {itens.map(({ rotulo, valor, icone: Icone }, i) => (
        <div className="stat" key={rotulo}>
          <span className={`stat-icon stat-${i % 3}`}>
            <Icone size={21} />
          </span>
          <div>
            <strong>{valor}</strong>
            <span>{rotulo}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
