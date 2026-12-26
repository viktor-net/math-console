import type { ReactNode } from 'react';
import s from './ProfileIdentity.module.css';

type Props = {
  avatar: ReactNode;
  name: ReactNode;
  login: ReactNode;
  children?: ReactNode;
  className?: string;
  textClassName?: string;
  loginClassName?: string;
};

/** Шапка карточки. Под логином остаётся место для идентификатора или поля пароля. */
export function ProfileIdentity({ avatar, name, login, children, className, textClassName, loginClassName }: Props) {
  return <header>
    <div className={className ? s.identity + ' ' + className : s.identity}>
      <span className={s.avatar} aria-hidden="true">{avatar}</span>
      <div className={textClassName ? s.identityText + ' ' + textClassName : s.identityText}>
        {name}
        <div className={loginClassName ? s.loginLine + ' ' + loginClassName : s.loginLine}>{login}</div>
      </div>
      {children}
    </div>
  </header>;
}
