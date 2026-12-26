import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Chevron } from './Chevron';
import s from './Disclosure.module.css';

type DisclosureProps = ComponentPropsWithRef<'details'> & {
  summary: ReactNode;
  summaryProps?: Omit<ComponentPropsWithRef<'summary'>, 'children'>;
  leading?: ReactNode;
  chevron?: 'right' | 'down' | false;
  chevronSize?: number;
  chevronClassName?: string;
};

export function Disclosure({
  summary, summaryProps, leading, chevron = 'right', chevronSize = 14, chevronClassName, children, ...details
}: DisclosureProps) {
  const { className, ...heading } = summaryProps ?? {};
  return (
    <details {...details}>
      <summary {...heading} className={[s.summary, className].filter(Boolean).join(' ')}>
        {leading}
        {chevron && <Chevron direction={chevron} size={chevronSize}
          className={[s[chevron], chevronClassName].filter(Boolean).join(' ')} />}
        {summary}
      </summary>
      {children}
    </details>
  );
}
