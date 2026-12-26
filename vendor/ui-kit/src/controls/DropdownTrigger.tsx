import type { ComponentPropsWithRef } from 'react';
import s from './Dropdown.module.css';

export function DropdownTrigger({ className, ...props }: ComponentPropsWithRef<'button'>) {
  return <button type="button" {...props} className={className ? `${s.trigger} ${className}` : s.trigger} />;
}
