import type { ReactNode } from 'react';
import { InfoMarker } from '../InfoMarker/InfoMarker';
import styles from './InfoCallout.module.css';

export function InfoCallout({ as: Element = 'div', title, children }: {
  as?: 'div' | 'li';
  title: string;
  children: ReactNode;
}) {
  return (
    <Element className={styles.callout} role={Element === 'div' ? 'note' : undefined}>
      <InfoMarker />
      <div><strong>{title}</strong> {children}</div>
    </Element>
  );
}
