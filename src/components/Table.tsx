import type { ReactNode } from 'react';

export interface Coluna<T> {
  titulo: string;
  campo?: keyof T;
  render?: (item: T) => ReactNode;
}

interface TableProps<T extends { id: number }> {
  columns: Coluna<T>[];
  data: T[];
  renderActions?: (item: T) => ReactNode;
  mensagemVazia?: string;
}

export default function Table<T extends { id: number }>({
  columns,
  data,
  renderActions,
  mensagemVazia = 'Nenhum registro encontrado.',
}: TableProps<T>) {
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead>
          <tr>
            {columns.map((coluna) => (
              <th key={coluna.titulo}>{coluna.titulo}</th>
            ))}
            {renderActions && <th className="text-end">Ações</th>}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length + (renderActions ? 1 : 0)} className="text-center text-muted py-4">
                {mensagemVazia}
              </td>
            </tr>
          )}
          {data.map((item) => (
            <tr key={item.id}>
              {columns.map((coluna) => (
                <td key={coluna.titulo}>
                  {coluna.render ? coluna.render(item) : coluna.campo ? String(item[coluna.campo] ?? '—') : null}
                </td>
              ))}
              {renderActions && (
                <td className="text-end">
                  <div className="acoes-tabela">{renderActions(item)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
