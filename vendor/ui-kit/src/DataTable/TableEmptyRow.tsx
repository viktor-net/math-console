import type { ReactNode } from 'react';
import table from './DataTable.module.css';

export function TableEmptyRow({ columns, tone, children }: { columns: number; tone?: 'error'; children: ReactNode }) {
  return (
    <tr role="row" data-table-empty-row className={tone === 'error' ? `${table.emptyRow} ${table.emptyRowError}` : table.emptyRow}>
      <td colSpan={columns}>{children}</td>
    </tr>
  );
}
