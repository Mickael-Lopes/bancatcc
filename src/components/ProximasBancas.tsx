import { BadgeStatus } from './Badge';
import Card from './Card';

export interface ItemBanca {
  id: number;
  dia: string;
  hora: string;
  titulo: string;
  detalhe: string;
  status: string;
}

interface ProximasBancasProps {
  itens: ItemBanca[];
  titulo?: string;
}

export default function ProximasBancas({ itens, titulo = 'Próximas bancas' }: ProximasBancasProps) {
  return (
    <Card title={titulo}>
      {itens.length === 0 ? (
        <p className="mb-0">Nenhuma banca marcada.</p>
      ) : (
        <ul className="lista-bancas">
          {itens.map((item) => (
            <li key={item.id}>
              <div className="data-banca">
                <strong>{item.dia}</strong>
                <small>{item.hora}</small>
              </div>
              <div className="flex-grow-1 overflow-hidden">
                <strong className="d-block texto-limitado">{item.titulo}</strong>
                <small className="text-muted">{item.detalhe}</small>
              </div>
              <BadgeStatus status={item.status} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
