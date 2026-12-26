import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import s from './SegmentedControl.module.css';

export interface SegmentedOption<T extends string> {
  key: T;
  label: string;
  /** Элемент рядом с подписью сегмента, например кнопка справки вкладки. */
  aside?: ReactNode;
}

/** Переключатель видов в стиле radio-inputs: радиокнопки в общей подложке,
    активный сегмент — белая плашка, скользящая к выбранному сегменту. Стрелки
    клавиатуры переключают сегменты как в обычной группе радиокнопок. */
export function SegmentedControl<T extends string>({ options, value, onChange, ariaLabel }: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (key: T) => void;
  ariaLabel: string;
}) {
  const name = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [plate, setPlate] = useState<{ left: number; width: number } | null>(null);

  // Плашка измеряется по активному сегменту, поэтому анимация не зависит от
  // длины подписей; ResizeObserver держит её на месте при смене размеров.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const measure = () => {
      const checked = root.querySelector<HTMLInputElement>('input:checked');
      const label = checked?.nextElementSibling;
      if (!(label instanceof HTMLElement) || root.clientWidth === 0) {
        setPlate(null);
        return;
      }
      const rootBox = root.getBoundingClientRect();
      const labelBox = label.getBoundingClientRect();
      const left = labelBox.left - rootBox.left;
      const width = labelBox.width;
      setPlate(prev => (prev && prev.left === left && prev.width === width ? prev : { left, width }));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    for (const label of root.querySelectorAll<HTMLElement>(`.${s.name}`)) observer.observe(label);
    return () => observer.disconnect();
  }, [value, options]);

  return (
    <div ref={rootRef} className={s.radioInputs} role="radiogroup" aria-label={ariaLabel}>
      {plate ? (
        <span className={s.plate} aria-hidden="true"
          style={{ width: `${plate.width}px`, transform: `translateX(${plate.left}px)` }} />
      ) : null}
      {options.map(option => (
        <label key={option.key} className={s.radio}>
          <input type="radio" name={name} value={option.key} checked={value === option.key}
            aria-label={option.label} onChange={() => onChange(option.key)} />
          <span className={s.name}>
            {option.label}
            {option.aside}
          </span>
        </label>
      ))}
    </div>
  );
}
