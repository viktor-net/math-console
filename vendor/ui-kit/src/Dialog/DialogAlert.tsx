import { createContext, useContext, useState, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import s from './DialogAlert.module.css';

// undefined — обычная страница, null — скрытая вкладка или ещё не смонтированная область.
export const DialogAlertContext = createContext<HTMLElement | null | undefined>(undefined);
export const InlineAlertContext = createContext<HTMLElement | null>(null);

export function DialogAlertStack({ ref }: { ref: Ref<HTMLDivElement> }) {
  return <div ref={ref} className={s.stack} />;
}

export function DialogAlert({ children, className }: { children: ReactNode; className?: string }) {
  const target = useContext(DialogAlertContext);
  const inline = useContext(InlineAlertContext);
  const [collapsed, setCollapsed] = useState(false);
  if (target === undefined) {
    const message = <span className={className} role="alert">{children}</span>;
    return inline ? createPortal(message, inline) : message;
  }
  if (!target) return null;
  return createPortal(
    <div className={s.notice}>
      <div role="alert" hidden={collapsed}>{children}</div>
      <button type="button" className={s.toggle} aria-expanded={!collapsed}
        aria-label={collapsed ? 'Показать ошибку' : 'Свернуть ошибку'} onClick={() => setCollapsed(!collapsed)}>
        {collapsed ? 'Ошибка' : '−'}
      </button>
    </div>, target);
}
