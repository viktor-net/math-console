import { Fragment, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { Button } from '../Button/Button';
import s from './TimePicker.module.css';

const divisions = Array.from({ length: 60 }, (_, i) => i);
const clockHours = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
const clockMinutes = divisions.filter(i => i % 5 === 0);
const outerRadius = 39;
const innerRadius = 26;
const digits = (value: number) => String(value).padStart(2, '0');

export function TimePicker({ time, onChange, onDone }: {
  time: string;
  onChange: (time: string) => void;
  onDone: () => void;
}) {
  const [part, setPart] = useState<'hour' | 'minute'>('hour');
  const [preview, setPreview] = useState<number | null>(null);
  const face = useRef<HTMLDivElement>(null);
  const activePointer = useRef<number | null>(null);
  const hourly = part === 'hour';
  const [hh, mm] = time.trim().split(':');
  const hour = /^(?:[01]\d|2[0-3])$/.test(hh) ? Number(hh) : null;
  const minute = /^[0-5]\d$/.test(mm) ? Number(mm) : null;
  const selected = preview ?? (hourly ? hour : minute);
  const inner = hourly && selected !== null && (selected === 0 || selected > 12);
  const angle = (selected ?? 0) * (hourly ? 30 : 6);

  useLayoutEffect(() => { face.current?.focus({ preventScroll: true }); }, [part]);

  function write(value: number) {
    onChange(hourly ? digits(value) + ':' + digits(minute ?? 0) : digits(hour ?? 0) + ':' + digits(value));
  }

  function pointValue(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    const distance = Math.hypot(x, y) * 100;
    if (distance < 9) return null;
    const turns = Math.atan2(x, -y) / (2 * Math.PI) + 1;
    if (!hourly) return Math.round(turns * 60) % 60;
    const index = Math.round(turns * 12) % 12;
    return clockHours[index + (distance < (outerRadius + innerRadius) / 2 ? 12 : 0)];
  }

  function cancelPreview(event: PointerEvent<HTMLDivElement>) {
    if (activePointer.current !== event.pointerId) return;
    activePointer.current = null;
    setPreview(null);
  }

  return <div className={s.panel}>
    <div className={s.readout}>
      {(['hour', 'minute'] as const).map(field => {
        const label = field === 'hour' ? 'Часы' : 'Минуты';
        const value = field === part ? selected : field === 'hour' ? hour : minute;
        return <Fragment key={field}>
          {field === 'minute' && <b aria-hidden="true">:</b>}
          <button type="button" className={s.part} aria-label={label}
            aria-pressed={field === part} onClick={() => setPart(field)}>
            <strong>{value === null ? '––' : digits(value)}</strong>
            <small>{label}</small>
          </button>
        </Fragment>;
      })}
    </div>
    <div ref={face} className={s.face} role="slider" tabIndex={0} aria-label={hourly ? 'Часы' : 'Минуты'}
      aria-valuemin={0} aria-valuemax={hourly ? 23 : 59} aria-valuenow={selected ?? 0}
      aria-valuetext={selected === null ? 'Не выбрано' : digits(selected)}
      onPointerDown={event => {
        if (event.button !== 0 || !event.isPrimary || activePointer.current !== null) return;
        activePointer.current = event.pointerId;
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        setPreview(pointValue(event));
      }} onPointerMove={event => {
        if (activePointer.current === event.pointerId) setPreview(pointValue(event));
      }} onPointerUp={event => {
        if (activePointer.current !== event.pointerId) return;
        activePointer.current = null;
        const value = pointValue(event);
        setPreview(null);
        if (value === null) return;
        write(value);
        if (hourly) setPart('minute');
      }} onLostPointerCapture={cancelPreview} onPointerCancel={cancelPreview}
      onKeyDown={event => {
        const max = hourly ? 23 : 59;
        const current = selected ?? 0;
        switch (event.key) {
          case 'ArrowUp': case 'ArrowRight': write((current + 1) % (max + 1)); break;
          case 'ArrowDown': case 'ArrowLeft': write((current + max) % (max + 1)); break;
          case 'Home': write(0); break;
          case 'End': write(max); break;
          case 'Enter': case ' ':
            write(current);
            if (hourly) setPart('minute');
            else onDone();
            break;
          default: return;
        }
        event.preventDefault();
      }}>
      {divisions.map(i => <i key={i} aria-hidden="true" className={s.tick} data-major={i % 5 === 0}
        style={{ transform: 'rotate(' + i * 6 + 'deg)' }} />)}
      {selected !== null && <span aria-hidden="true" className={s.hand} data-between={!hourly && selected % 5 !== 0}
        style={{ height: (inner ? innerRadius : outerRadius) + '%', transform: 'rotate(' + angle + 'deg)' }} />}
      {(hourly ? clockHours : clockMinutes).map((value, index) => {
        const inside = hourly && index >= 12;
        const radius = inside ? innerRadius : outerRadius;
        const radians = (index % 12) * Math.PI / 6;
        return <span key={value} aria-hidden="true" className={s.number}
          data-inner={inside} data-selected={value === selected} style={{
            left: (50 + radius * Math.sin(radians)) + '%',
            top: (50 - radius * Math.cos(radians)) + '%',
          }}>{hourly && value !== 0 ? value : digits(value)}</span>;
      })}
    </div>
    <div className={s.actions}>
      <Button type="button" className={s.clear} disabled={!time}
        onClick={() => { onChange(''); onDone(); }}>Без времени</Button>
      <Button type="button" className={s.done} onClick={onDone}>Готово</Button>
    </div>
  </div>;
}
