import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

interface EstadoVazioProps {
  titulo: string;
  descricao?: string;
  children?: ReactNode;
}

export default function EstadoVazio({ titulo, descricao, children }: EstadoVazioProps) {
  return (
    <div className="empty-state">
      <Inbox size={38} />
      <h3>{titulo}</h3>
      {descricao && <p>{descricao}</p>}
      {children}
    </div>
  );
}
