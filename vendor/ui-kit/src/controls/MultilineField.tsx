import type { ComponentPropsWithRef } from 'react';
import s from './MultilineField.module.css';

type MultilineFieldProps = ComponentPropsWithRef<'textarea'> & (
  | { label: string }
  | { label?: never; 'aria-label': string }
);

export function MultilineField({ label, rows = 3, className, onKeyDown, ...props }: MultilineFieldProps) {
  const Field = label === undefined ? 'div' : 'label';
  return (
    <Field className={s.field}>
      {label !== undefined && <span className={s.caption}>{label}</span>}
      <textarea {...props} rows={rows} className={className ? `${s.input} ${className}` : s.input}
        onKeyDown={event => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== 'Escape' || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.blur();
        }} />
    </Field>
  );
}
