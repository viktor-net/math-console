import type { ComponentPropsWithRef } from 'react';
import s from './Button.module.css';
import login from './login.module.css';

export function Button({ className, variant = 'ghost', ...props }: ComponentPropsWithRef<'button'> & {
  variant?: 'ghost' | 'primary' | 'danger' | 'login';
}) {
  const appearance = variant === 'login' ? login.button : s[variant + 'Button'];
  return <button {...props} className={className ? appearance + ' ' + className : appearance} />;
}
