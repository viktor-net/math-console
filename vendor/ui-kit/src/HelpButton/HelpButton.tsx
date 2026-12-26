import type { ButtonHTMLAttributes } from 'react';
import { InfoMarker } from '../InfoMarker/InfoMarker';
import s from './HelpButton.module.css';

type HelpButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  /** Синий — для глав и окон, серый — для полей и строк. */
  tone?: 'blue' | 'gray';
  size?: 'section' | 'dialog' | 'field';
  /** Значение поля не соответствует требованиям. */
  invalid?: boolean;
  /** Справка ожидает бэкенда. */
  pending?: boolean;
};

export function HelpButton({ tone = 'gray', size = 'field', invalid = false, pending = false,
  className: extraClassName, ...rest }: HelpButtonProps) {
  const className = [
    s.helpButton,
    tone === 'blue' ? s.toneBlue : s.toneGray,
    size === 'section' ? s.sizeSection : size === 'dialog' ? s.sizeDialog : s.sizeField,
    invalid ? s.invalid : undefined,
    pending ? s.pending : undefined,
    extraClassName,
  ].filter(Boolean).join(' ');
  return <button type="button" className={className} {...rest}><InfoMarker /></button>;
}
