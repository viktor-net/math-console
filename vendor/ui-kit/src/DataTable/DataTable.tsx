import { useImperativeHandle, useState, type ReactNode, type Ref } from 'react';
import buttons from '../Button/Button.module.css';
import { InlineAlertContext } from '../Dialog/DialogAlert';
import styles from './DataTable.module.css';
import { observeTableEdges } from './observeTableEdges';
import { TableBody, TableColumn, TableHead } from './TableParts';
import { useTablePagination } from './useTablePagination';

type DataTableProps = {
  label: string;
  children: ReactNode;
  footer?: ReactNode;
  footerClassName?: string;
  viewportRef?: Ref<HTMLDivElement>;
  expanded?: boolean;
  className?: string;
  viewportClassName?: string;
  variant?: 'embedded';
  minWidth?: number;
  rowCount?: number;
  busy?: boolean;
};

export function DataTable(props: DataTableProps) {
  return props.expanded === undefined ? <ExpandableTable {...props} /> : <TableSurface {...props} />;
}

function ExpandableTable({ footer, viewportRef, surface: Surface = TableSurface, ...props }:
  DataTableProps & { surface?: typeof TableSurface }) {
  const pagination = useTablePagination();
  useImperativeHandle(viewportRef, () => pagination.viewport.current!, [pagination.viewport]);
  return <Surface {...props} expanded={pagination.expanded} viewportRef={pagination.attachViewport}
    footer={pagination.hasHiddenRows || pagination.expanded ? <>{footer}<ExpandRowsButton pagination={pagination} /></> : footer} />;
}

function TableSurface({ label, children, footer, footerClassName, viewportRef, expanded, className, viewportClassName,
  variant, minWidth, rowCount, busy }: DataTableProps) {
  return (
    <div ref={observeTableEdges} className={variant === 'embedded' ? `${styles.surface} ${styles.embedded}` : styles.surface}>
      <div className={viewportClassName ? `${styles.viewport} ${viewportClassName}` : styles.viewport}
        ref={viewportRef} tabIndex={-1} data-expanded={expanded}>
        <table className={className ? `${styles.table} ${className}` : styles.table}
          role="table" aria-label={label} aria-busy={busy || undefined} aria-rowcount={rowCount}
          style={minWidth ? { minWidth } : undefined}>
          {children}
        </table>
      </div>
      {footer && <TableFooter className={footerClassName}>{footer}</TableFooter>}
    </div>
  );
}

type TableRegionProps = Pick<DataTableProps, 'label' | 'children' | 'expanded' | 'viewportRef' | 'footer'>;

export function TableRegion(props: TableRegionProps) {
  return props.expanded === undefined ? <ExpandableTable {...props} surface={RegionSurface} /> : <RegionSurface {...props} />;
}

function RegionSurface({ label, children, expanded, viewportRef, footer }: TableRegionProps) {
  return <div ref={observeTableEdges} className={styles.region}>
    <div className={styles.scrollArea} ref={viewportRef} data-expanded={expanded}
      tabIndex={0} role="region" aria-label={label}>{children}</div>
    {footer && <TableFooter>{footer}</TableFooter>}
  </div>;
}

function TableFooter({ children, className }: { children: ReactNode; className?: string }) {
  const [alerts, setAlerts] = useState<HTMLDivElement | null>(null);
  return <div className={className ? `${styles.footer} ${className}` : styles.footer} data-table-footer>
    <InlineAlertContext value={alerts}>{children}</InlineAlertContext>
    <div ref={setAlerts} className={styles.footerAlerts} />
  </div>;
}

function ExpandRowsButton({ pagination }: { pagination: ReturnType<typeof useTablePagination> }) {
  return <button type="button" className={buttons.ghostButton} aria-expanded={pagination.expanded}
    onClick={() => pagination.expanded ? pagination.collapse(true) : pagination.expand()}>
    {pagination.expanded ? 'Свернуть' : 'Показать ещё'}
  </button>;
}

DataTable.Head = TableHead;
DataTable.Column = TableColumn;
DataTable.Body = TableBody;
