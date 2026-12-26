import { useId, useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon';
import { Chevron } from '../controls/Chevron';
import { Dialog } from '../Dialog/Dialog';
import { TimePicker } from './TimePicker';
import s from './DateTimeRange.module.css';

export type DateTimeRange = { from: string; to: string; fromTime?: string; toTime?: string };
export type DateTimeRangeDialogFrameProps = {
  size?: { width: string };
  title: string;
  children: ReactNode;
  footer: ReactNode;
  onClose: () => void;
  hasUnsavedChanges: boolean;
};

type Boundary = 'from' | 'to';
const emptyDraft = { from: '', to: '', fromTime: '', toTime: '' };

const boundaries = [{ key: 'from', label: 'Начало периода' }, { key: 'to', label: 'Конец периода' }] as const;
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const monthLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' });
const dayLabel = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long' });
const dayOffsets: Record<string, number | undefined> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

function dateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${String(date.getFullYear()).padStart(4, '0')}-${month}-${day}`;
}

function localDate(day: string, time?: string) {
  return new Date(`${day}T${time || '00:00'}:00`);
}

function inputDate(day: string) {
  return day.split('-').reverse().join('.');
}

function formatDigits(input: HTMLInputElement, separator: '.' | ':') {
  const format = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, separator === '.' ? 8 : 4);
    return digits.replace(/^(\d{2})(\d{2})?(\d*)$/, (_, first, second, rest) =>
      [first, second, rest].filter(Boolean).join(separator));
  };
  const caret = input.selectionStart ?? input.value.length;
  const position = format(input.value.slice(0, caret)).length;
  input.value = format(input.value);
  input.setSelectionRange(position, position);
  return input.value;
}

function parseDate(input: string) {
  const match = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(input.trim());
  if (!match || match[3] === '0000') return '';
  const [, day, month, year] = match;
  const key = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return dateKey(localDate(key)) === key ? key : '';
}

export function dateTimeRangeBounds(range: DateTimeRange) {
  const bounds: { from?: string; to?: string } = {};
  if (range.from) bounds.from = localDate(range.from, range.fromTime).toISOString();
  if (range.to) {
    const end = localDate(range.to, range.toTime);
    if (range.toTime) {
      end.setTime(end.getTime() + 60_000);
    } else {
      end.setDate(end.getDate() + 1);
      end.setHours(0, 0, 0, 0);
    }
    // Верхняя граница включительна, PostgreSQL хранит время с точностью до микросекунды.
    const lastMillisecond = new Date(end.getTime() - 1);
    bounds.to = lastMillisecond.toISOString().replace(/Z$/, '999Z');
  }
  return bounds;
}

function boundaryLabel(day: string, time?: string) {
  const date = inputDate(day);
  return time ? `${date} ${time}` : date;
}

export function dateTimeRangeLabel({ from, to, fromTime, toTime }: DateTimeRange) {
  if (from && to && from === to && !fromTime && !toTime) return boundaryLabel(from);
  if (from && to) return `${boundaryLabel(from, fromTime)} — ${boundaryLabel(to, toTime)}`;
  if (from) return `С ${boundaryLabel(from, fromTime)}`;
  if (to) return `По ${boundaryLabel(to, toTime)}`;
  return 'Период';
}

function shiftMonth(date: Date, offset: number) {
  const month = new Date(date);
  month.setDate(1);
  month.setMonth(month.getMonth() + offset);
  return month;
}

function CalendarMonth({ month, today, range, preview, tabDay, onDayFocus, onMove, onPick, onPreview }: {
  month: Date;
  today: string;
  range: DateTimeRange;
  preview: DateTimeRange | null;
  tabDay: string;
  onDayFocus: (day: string) => void;
  onMove: (day: string, offset: number) => void;
  onPick: (day: string) => void;
  onPreview: (day: string) => void;
}) {
  const firstColumn = (month.getDay() + 6) % 7 + 1;
  const lastDay = shiftMonth(month, 1);
  lastDay.setDate(0);
  const { from, to } = preview ?? range;

  return (
    <section className={s.month} aria-label={monthLabel.format(month)}>
      <h3><span>{monthLabel.format(month)}</span></h3>
      <div className={s.days} onMouseLeave={() => onPreview('')}>
        {weekdays.map((day) => <span key={day} aria-hidden="true">{day}</span>)}
        {Array.from({ length: lastDay.getDate() }, (_, index) => {
          const number = index + 1;
          const date = new Date(month);
          date.setDate(number);
          const day = dateKey(date);
          const inRange = Boolean(from || to) && (!from || day >= from) && (!to || day <= to);
          const edge = day === from && day === to ? 'single' : day === from ? 'start' : day === to ? 'end' : undefined;

          return (
            <div className={s.dayCell} key={day} data-edge={edge} data-in-range={inRange}
              style={index === 0 ? { gridColumnStart: firstColumn } : undefined}>
              <button type="button" className={s.day} aria-label={dayLabel.format(date)}
                aria-current={day === today ? 'date' : undefined}
                aria-pressed={day === range.from || day === range.to}
                tabIndex={day === tabDay ? 0 : -1} data-date={day} onFocus={() => onDayFocus(day)}
                onKeyDown={(event) => {
                  const offset = dayOffsets[event.key];
                  if (offset === undefined) return;
                  event.preventDefault();
                  onMove(day, offset);
                }}
                onMouseEnter={() => onPreview(day)} onClick={() => onPick(day)}>{number}</button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function DateTimeRangeDialog({ value, onApply, onClose, title = 'Период', dialogComponent: Frame = Dialog }: {
  value: DateTimeRange;
  onApply: (range: DateTimeRange) => void;
  onClose: () => void;
  title?: string;
  dialogComponent?: ComponentType<DateTimeRangeDialogFrameProps>;
}) {
  const [initialDraft] = useState(() => ({
    from: inputDate(value.from), to: inputDate(value.to), fromTime: value.fromTime ?? '', toTime: value.toTime ?? '',
  }));
  const [draft, setDraft] = useState(initialDraft);
  const [boundary, setBoundary] = useState<Boundary>(value.from && !value.to ? 'to' : 'from');
  const [timePicker, setTimePicker] = useState<Boundary | null>(null);
  const pickerPanels = useRef<Partial<Record<Boundary, HTMLDivElement | null>>>({});
  const [editing, setEditing] = useState<keyof typeof emptyDraft | null>(null);
  const [today] = useState(() => dateKey(new Date()));
  const [month, setMonth] = useState(() => shiftMonth(localDate(value.from || value.to || today), !value.from && value.to ? -1 : 0));
  const [hovered, setHovered] = useState('');
  const [focusedDay, setFocusedDay] = useState(value.from || value.to || today);
  const calendar = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<string>(null);
  const inputRefs = useRef<Partial<Record<Boundary, HTMLInputElement | null>>>({});
  const errorId = useId();
  const formId = useId();
  const range = {
    from: parseDate(draft.from), to: parseDate(draft.to), fromTime: draft.fromTime.trim(), toTime: draft.toTime.trim(),
  };
  const invalidDate = (key: Boundary) => Boolean(draft[key].trim() && !range[key]);
  function timeError(key: Boundary) {
    const time = range[`${key}Time`];
    if (!time) return '';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return 'Введите время в формате ЧЧ:ММ.';
    if (!draft[key].trim()) return 'Укажите дату для введённого времени.';
    if (range[key] && localDate(range[key], time).toTimeString().slice(0, 5) !== time) {
      return 'Указанное время недоступно для этой даты.';
    }
    return '';
  }
  const timeErrors = { from: timeError('from'), to: timeError('to') };
  const invalidOrder = Boolean(range.from && range.to && (range.from > range.to ||
    (range.from === range.to && !timeErrors.from && !timeErrors.to &&
      (range.fromTime || '00:00') > (range.toTime || '23:59'))));
  const invalidRange = invalidOrder || boundaries.some(({ key }) => invalidDate(key) || timeErrors[key]);
  const showDateError = boundaries.some(({ key }) => invalidDate(key) && (editing !== key || draft[key].length >= 10));
  const timeIssue = boundaries.find(({ key }) => timeErrors[key] && (editing !== `${key}Time` || draft[`${key}Time`].length >= 5));
  const errorMessage = showDateError
    ? 'Введите дату в формате ДД.ММ.ГГГГ.'
    : timeIssue ? timeErrors[timeIssue.key] : invalidOrder ? 'Начало периода должно быть не позже конца.' : '';
  const firstVisible = dateKey(month);
  const afterVisible = dateKey(shiftMonth(month, 2));
  const tabDay = focusedDay >= firstVisible && focusedDay < afterVisible ? focusedDay : firstVisible;

  function closeTimePicker(key: Boundary) {
    const popup = pickerPanels.current[key];
    popup?.hidePopover();
    popup?.parentElement?.querySelector<HTMLButtonElement>('[popovertarget]')?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    calendar.current?.querySelector<HTMLButtonElement>(`[data-date="${pendingFocus.current}"]`)?.focus();
    pendingFocus.current = null;
  }, [focusedDay, month]);

  function moveDay(day: string, offset: number) {
    const next = localDate(day);
    next.setDate(next.getDate() + offset);
    const key = dateKey(next);
    if (key < firstVisible) setMonth(shiftMonth(next, 0));
    if (key >= afterVisible) setMonth(shiftMonth(next, -1));
    pendingFocus.current = key;
    setFocusedDay(key);
    setHovered(key);
  }

  function updateInput(key: Boundary, text: string, clearTime = false) {
    setDraft(current => ({ ...current, [key]: text, [`${key}Time`]: clearTime ? '' : current[`${key}Time`] }));
    setHovered('');
    const day = parseDate(text);
    if (key === 'from' && !text.trim() && range.to) {
      setMonth(shiftMonth(localDate(range.to), -1));
    } else if (key === 'to' && day && !draft.from.trim()) {
      setMonth(shiftMonth(localDate(day), -1));
    } else if (day && (day < firstVisible || day >= afterVisible)) {
      setMonth(shiftMonth(localDate(day), 0));
    }
    if (day) setFocusedDay(day);
  }

  function pickDay(day: string) {
    const next = { ...range, [boundary]: day };
    if (next.from && next.to && next.from > next.to) {
      setDraft(current => ({ ...current, from: inputDate(next.to), to: inputDate(next.from) }));
      setHovered('');
    } else {
      updateInput(boundary, inputDate(day));
    }
    if (boundary === 'from') setBoundary('to');
  }

  function updateTime(key: Boundary, time: string) {
    setDraft(current => ({ ...current, [`${key}Time`]: time }));
  }

  function navigate(offset: number) {
    setMonth(current => shiftMonth(current, offset));
    setHovered('');
  }

  const canPreview = boundary === 'from' ? range.to && hovered <= range.to : range.from && hovered >= range.from;
  const preview = hovered && !draft[boundary].trim() && canPreview ? { ...range, [boundary]: hovered } : null;

  return (
    <Frame title={title} onClose={onClose} size={{ width: '720px' }}
      hasUnsavedChanges={boundaries.some(({ key }) => draft[key] !== initialDraft[key] ||
        draft[`${key}Time`] !== initialDraft[`${key}Time`])}
      footer={<div className={s.actions}>
        <Button type="button" disabled={!Object.values(draft).some(Boolean)} onClick={() => {
          if (timePicker) pickerPanels.current[timePicker]?.hidePopover();
          setDraft(emptyDraft);
          setBoundary('from');
          setHovered('');
        }}>Сбросить</Button>
        <Button variant="primary" type="submit" form={formId} disabled={invalidRange}>Применить</Button>
      </div>}>
      <form id={formId} className={s.form} onSubmit={event => {
          event.preventDefault();
          if (!invalidRange) onApply(range);
        }}>
        <div className={s.boundaries} role="group" aria-label="Границы периода">
          {boundaries.map(({ key, label }) => {
            const timeKey = `${key}Time` as const;
            const pickerId = `${formId}-${timeKey}`;
            const dateId = `${formId}-${key}`;
            const expanded = timePicker === key;
            const dateLabel = key === 'from' ? 'С — начало периода' : 'По — конец периода';
            const timeLabel = key === 'from' ? 'Время начала периода' : 'Время конца периода';
            const pickerLabel = key === 'from' ? 'Выбрать время начала периода' : 'Выбрать время конца периода';

            return (
              <div className={s.boundary} key={key} data-active={boundary === key}>
                <div className={s.boundaryHeading}>
                  <span>{label}</span>
                  {draft[key] || draft[timeKey] ? <Button type="button" className={s.clearBoundary}
                    aria-label={key === 'from' ? 'Убрать начало периода' : 'Убрать конец периода'}
                    onClick={() => {
                      inputRefs.current[key]?.focus();
                      pickerPanels.current[key]?.hidePopover();
                      updateInput(key, '', true);
                    }}><Icon name="close" /></Button> : null}
                </div>
                <div className={s.boundaryFields}>
                  <div className={s.dateField}>
                    <Icon name="calendar" />
                    <input id={dateId} aria-label={label} type="text" inputMode="numeric" placeholder="дд.мм.гггг" value={draft[key]} data-draft-initial={initialDraft[key]}
                      ref={input => { inputRefs.current[key] = input; }}
                      data-draft-field={dateLabel}
                      aria-invalid={invalidOrder || invalidDate(key)}
                      aria-describedby={errorMessage ? errorId : undefined}
                      onFocus={() => {
                        setBoundary(key);
                        setEditing(key);
                      }} onBlur={() => setEditing(null)}
                      onChange={event => updateInput(key, formatDigits(event.currentTarget, '.'))} />
                  </div>
                  <div className={s.timeField}>
                    <input type="text" inputMode="numeric" placeholder="чч:мм" value={draft[timeKey]}
                      data-draft-initial={initialDraft[timeKey]}
                      aria-label={timeLabel}
                      aria-invalid={invalidOrder || Boolean(timeErrors[key])}
                      aria-describedby={errorMessage ? errorId : undefined}
                      onFocus={() => {
                        setBoundary(key);
                        setEditing(timeKey);
                      }} onBlur={() => setEditing(null)}
                      onChange={event => updateTime(key, formatDigits(event.currentTarget, ':'))} />
                    <Button type="button" className={s.timePickerButton} title={pickerLabel} aria-label={pickerLabel}
                      aria-expanded={expanded} aria-controls={pickerId} popoverTarget={pickerId}><Icon name="clock" /></Button>
                    <div id={pickerId} className={s.timePopover} role="group" aria-label={timeLabel} popover="auto"
                      ref={popup => { pickerPanels.current[key] = popup; }}
                      onToggle={event => {
                        if (event.newState === 'open') {
                          setBoundary(key);
                          setTimePicker(key);
                        } else {
                          setTimePicker(current => current === key ? null : current);
                        }
                      }}>
                      {expanded && <TimePicker time={draft[timeKey]} onChange={time => updateTime(key, time)}
                        onDone={() => closeTimePicker(key)} />}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {errorMessage ? <p className={s.periodError} id={errorId} role="status">{errorMessage}</p> : null}
        <div className={s.calendar}>
          <div className={s.calendarNav} role="group" aria-label="Переключение месяца и года">
            <div>
              <button type="button" aria-label="Предыдущий год" title="Предыдущий год" onClick={() => navigate(-12)}>
                <Chevron direction="left" double />
              </button>
              <button type="button" aria-label="Предыдущий месяц" title="Предыдущий месяц" onClick={() => navigate(-1)}>
                <Chevron direction="left" />
              </button>
            </div>
            <div>
              <button type="button" aria-label="Следующий месяц" title="Следующий месяц" onClick={() => navigate(1)}>
                <Chevron />
              </button>
              <button type="button" aria-label="Следующий год" title="Следующий год" onClick={() => navigate(12)}>
                <Chevron double />
              </button>
            </div>
          </div>
          <div className={s.months} ref={calendar} onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setHovered('');
          }}>
            {[month, shiftMonth(month, 1)].map((current) => (
              <CalendarMonth key={dateKey(current)} month={current} today={today} range={range}
                preview={preview} tabDay={tabDay} onDayFocus={setFocusedDay} onMove={moveDay}
                onPreview={setHovered} onPick={pickDay} />
            ))}
          </div>
        </div>
      </form>
    </Frame>
  );
}
