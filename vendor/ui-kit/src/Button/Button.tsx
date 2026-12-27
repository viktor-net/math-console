import type { ComponentPropsWithRef } from 'react';
import s from './Button.module.css';
import login from './login.module.css';

type ButtonProps = (ComponentPropsWithRef<'button'> | (ComponentPropsWithRef<'a'> & { href: string })) & {
  variant?: 'ghost' | 'primary' | 'danger' | 'login' | 'toolbar';
};

export function Button({ className, variant = 'ghost', ...props }: ButtonProps) {
  const appearance = variant === 'login' ? login.button : s[variant + 'Button'];
  const classes = className ? appearance + ' ' + className : appearance;
  return 'href' in props
    ? <a {...props} className={classes} />
    : <button {...props} className={classes} />;
}
