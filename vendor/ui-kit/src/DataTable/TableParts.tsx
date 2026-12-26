import type { ComponentPropsWithoutRef, ReactNode, Ref } from 'react';
import styles from './DataTable.module.css';
import { TableEmptyRow } from './TableEmptyRow';

export function TableHead({ children, rowIndex }: { children: ReactNode; rowIndex?: number }) {
  return (
    <thead role="rowgroup">
      <tr role="row" aria-rowindex={rowIndex}>{children}</tr>
    </thead>
  );
}

export function TableColumn({ children, align, action, className }: {
  children: ReactNode;
  align?: 'start';
  action?: ReactNode;
  className?: string;
}) {
  const cellClassName = [align === 'start' ? styles.alignStart : undefined, className].filter(Boolean).join(' ');
  return (
    <th scope="col" className={cellClassName || undefined}>
      {action ? <div className={styles.heading}><span>{children}</span>{action}</div> : children}
    </th>
  );
}

export function TableBody({ children, bodyRef, empty, emptyColumns, emptyTone, ...props }: ComponentPropsWithoutRef<'tbody'> & {
  bodyRef?: Ref<HTMLTableSectionElement>;
  empty?: ReactNode;
  emptyColumns?: number;
  emptyTone?: 'error';
}) {
  return (
    <tbody role="rowgroup" ref={bodyRef} {...props}>
      {children}
      {empty != null && emptyColumns ? <TableEmptyRow columns={emptyColumns} tone={emptyTone}>{empty}</TableEmptyRow> : null}
    </tbody>
  );
}
