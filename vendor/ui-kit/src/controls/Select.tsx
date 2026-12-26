import { useImperativeHandle, useLayoutEffect, useRef, type ComponentPropsWithRef } from 'react';
import { observeDropdownPosition } from './observeDropdownPosition';
import s from './Dropdown.module.css';

type SelectProps = Omit<ComponentPropsWithRef<'select'>, 'multiple' | 'size'>;

export function Select({ className, ref, ...props }: SelectProps) {
  const field = useRef<HTMLSelectElement>(null);
  useImperativeHandle(ref, () => field.current!, []);

  useLayoutEffect(() => {
    const select = field.current;
    if (!select || !CSS.supports('appearance: base-select') || !CSS.supports('selector(::picker(select))')) return;
    const option = select.querySelector('option:not([hidden])');
    if (!option) return;

    // У закрытого ::picker(select) пункты не занимают места. При раскрытии
    // размер появляется даже у недоступных пунктов, которые не получают фокус.
    let stop: (() => void) | undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.height) stop ??= observeDropdownPosition(select);
      else {
        stop?.();
        stop = undefined;
      }
    });
    observer.observe(option);
    return () => {
      observer.disconnect();
      stop?.();
    };
  }, [props.children]);

  return <select {...props} ref={field} className={className ? `${s.select} ${className}` : s.select} />;
}
