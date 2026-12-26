import type { ReactNode } from 'react';
import styles from './ShimmerHint.module.css';

export function ShimmerHint({ children, align = 'end', role }: {
  children: ReactNode;
  align?: 'start' | 'end';
  role?: 'status';
}) {
  return (
    <p className={styles.hint} data-align={align} role={role}>{children}</p>
  );
}
