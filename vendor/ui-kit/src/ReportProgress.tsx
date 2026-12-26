import { useEffect, useRef } from 'react';
import { Button } from './Button/Button';
import { Icon } from './Icon';
import type { ReportFileProgress } from './exportReport';
import s from './ReportProgress.module.css';

const count = new Intl.NumberFormat('ru-RU');

export function ReportProgress({ label, formatLabel, text, done, total, percent, onStop, className }: ReportFileProgress & {
  label: string;
  formatLabel: string;
  onStop: () => void;
  className?: string;
}) {
  const known = done !== undefined && total !== undefined && total > 0 && done <= total;
  const value = known ? done : percent;
  const max = known ? total : 100;
  const filled = value === undefined ? undefined : value * 100 / max;
  const shine = useRef<HTMLSpanElement>(null);
  const previous = useRef({ text, value: 0 });
  useEffect(() => {
    const before = previous.current.text === text ? previous.current.value : 0;
    previous.current = { text, value: value ?? 0 };
    const band = shine.current;
    // Частые обновления не прерывают текущий блик и не накапливаются в очереди.
    if (!band || value === undefined || value <= before || band.getAnimations().length ||
      !matchMedia('(prefers-reduced-motion: no-preference) and (forced-colors: none)').matches) return;
    band.animate([
      { transform: 'translateX(-100%)' },
      { transform: 'translateX(100%)', offset: 0.7 },
      { transform: 'translateX(100%)' },
    ], 1100);
  }, [text, value]);
  return <div className={s.progress}>
    <div className={s.indicator}>
      <span className={s.icon}><Icon name="download" size={20} /></span>
      <div className={s.details}>
        <div className={s.caption} role="status">
          <span>{text}</span>
          {done !== undefined && <span className={s.count}>
            {count.format(done)}{known && ' из ' + count.format(total)}
          </span>}
        </div>
        <div className={s.bar}>
          <progress className={s.track} aria-label={label} value={value} max={value === undefined ? undefined : max} />
          {filled !== undefined && <span className={s.fill} aria-hidden="true" style={{ width: filled + '%' }}>
            <span className={s.shine} ref={shine} />
          </span>}
        </div>
      </div>
      {filled !== undefined && <strong className={s.percent} aria-hidden="true">{Math.floor(filled)}%</strong>}
    </div>
    <Button type="button" className={className} onClick={onStop}>Остановить выгрузку {formatLabel}</Button>
  </div>;
}
