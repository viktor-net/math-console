import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './Button/Button';
import { SegmentedControl } from './controls/SegmentedControl';
import { Select } from './controls/Select';
import { Dialog } from './Dialog/Dialog';
import { Icon } from './Icon';
import { Chevron } from './controls/Chevron';
import { fullSelection, selectionError, type ReportSection, type ReportSelection } from './reportSelection';
import s from './ReportSettings.module.css';

type Scope = {
  sections: readonly ReportSection[];
  rowCount?: number;
  rangeLabel?: string | false;
};

type SettingsProps = Scope & {
  selection: ReportSelection;
  onChange: (selection: ReportSelection) => void;
};

const ranges = [{ key: 'all', label: 'Все' }, { key: 'range', label: 'Диапазон' }] as const;

function CheckAll({ label, count, total, onChange }: {
  label: string;
  count: number;
  total: number;
  onChange: (checked: boolean) => void;
}) {
  return <label className={s.check}>
    <input type="checkbox" checked={count === total} aria-label={label}
      ref={node => { if (node) node.indeterminate = count > 0 && count < total; }}
      onChange={event => onChange(event.target.checked)} />
    {label}
  </label>;
}

function Section({ section, columns, onChange, single }: {
  section: ReportSection;
  columns?: readonly number[];
  onChange: (columns?: readonly number[]) => void;
  single: boolean;
}) {
  const { name, description } = section;
  const [expanded, setExpanded] = useState(single);
  const fieldsId = useId();
  const label = 'Столбцы раздела «' + name + '»';
  const open = expanded && !!columns;
  const checked = new Set(columns);
  const all = () => section.columns.map((_, i) => i);

  return <div className={s.section}>
    <div className={s.row}>
      {single ? <strong>{name}</strong> : <label className={s.check}>
        <input type="checkbox" aria-label={name} checked={!!columns}
          onChange={event => onChange(event.target.checked ? all() : undefined)} />
        {name}
      </label>}
      <Button type="button" className={s.expand} aria-label={label} aria-expanded={open} aria-controls={fieldsId}
        disabled={!columns} onClick={() => setExpanded(!expanded)}>
        Столбцы {checked.size}/{section.columns.length}
        <Chevron expanded={open} />
      </Button>
    </div>
    {description && <div className={s.hint}>{description}</div>}
    {open && <div className={s.fields} id={fieldsId} role="group" aria-label={label}>
      <CheckAll label="Все столбцы" count={checked.size} total={section.columns.length}
        onChange={include => onChange(include ? all() : [])} />
      {section.columns.map((title, index) => <label key={index} className={s.check}>
        <input type="checkbox" checked={checked.has(index)} onChange={event => {
          const include = event.target.checked;
          onChange(all().filter(i => i === index ? include : checked.has(i)));
        }} />
        {title || 'Столбец ' + (index + 1)}
      </label>)}
    </div>}
  </div>;
}

export function ReportSettings({ sections, selection, onChange, rowCount, rangeLabel }: SettingsProps) {
  const { first, last } = selection;
  const limited = first !== undefined || last !== undefined;
  const error = selectionError(selection, rowCount, sections);
  const multiple = sections.length > 1;
  const range = rangeLabel ?? (multiple ? 'Строки каждого раздела' : 'Строки');
  const previous = useRef(new Map<string, readonly number[]>());

  function setSections(selected: ReportSelection['sections']) {
    for (const { name, columns } of selection.sections) previous.current.set(name, columns);
    onChange({ ...selection, sections: selected.map(item => ({
      name: item.name, columns: previous.current.get(item.name) ?? item.columns,
    })) });
  }

  function update(name: string, columns?: readonly number[]) {
    const next = selection.sections.filter(item => item.name !== name);
    if (columns) next.push({ name, columns });
    if (next.length !== selection.sections.length) setSections(next);
    else onChange({ ...selection, sections: next });
  }

  return <div className={s.settings}>
    {range !== false && (limited || rowCount === undefined || rowCount > 1) && <>
      <div className={s.row}>
        <strong>{range}{rowCount !== undefined && <span className={s.count}> · {rowCount}</span>}</strong>
        <SegmentedControl ariaLabel={range} options={ranges} value={limited ? 'range' : 'all'}
          onChange={key => onChange(key === 'all' ? { sections: selection.sections }
            : { ...selection, first: 1, last: rowCount })} />
      </div>
      {limited && <div className={s.interval}>
        <label>С<input type="number" aria-label="Первая строка" min={1} max={rowCount}
          value={Number.isNaN(first) ? '' : first ?? ''}
          onChange={event => onChange({ ...selection, first: event.target.valueAsNumber })} /></label>
        <label>По<input type="number" aria-label="Последняя строка" min={1} max={rowCount}
          value={Number.isNaN(last) ? '' : last ?? ''} placeholder="до конца"
          onChange={event => onChange({ ...selection, last: event.target.value || event.target.validity.badInput
            ? event.target.valueAsNumber : undefined })} /></label>
        <div className={s.hint}>Нумерация с 1, без строки заголовков. Обе границы входят в выгрузку.</div>
      </div>}
    </>}
    {multiple && <div className={s.row}>
      <CheckAll label="Все разделы" count={selection.sections.length} total={sections.length}
        onChange={include => setSections(include ? fullSelection(sections).sections : [])} />
      <span className={s.count}>Выбрано {selection.sections.length} из {sections.length}</span>
    </div>}
    <div className={s.list}>
      {sections.map(section => {
        const selected = selection.sections.find(item => item.name === section.name);
        return <Section key={section.name} section={section} single={!multiple} columns={selected?.columns}
          onChange={columns => update(section.name, columns)} />;
      })}
    </div>
    {error && <div className={s.error} role="alert">{error}</div>}
  </div>;
}

type ButtonProps<T extends string> = Scope & {
  label: string;
  fileName: string;
  options: readonly { value: T; label: string; original?: string }[];
  onDownload: (format: T, selection: ReportSelection) => void;
  className?: string;
  disabled?: boolean;
};

function SettingsDialog<T extends string>({ fileName, options, onDownload, onClose, disabled, ...scope }:
  ButtonProps<T> & { onClose: () => void }) {
  const [format, setFormat] = useState(options[0].value);
  const [sections] = useState(scope.sections);
  const [selection, setSelection] = useState(() => fullSelection(sections));
  const choice = options.find(item => item.value === format)!;
  // В матрице прав набор и порядок ролей могут измениться при фоновом обновлении.
  const changed = sections.length !== scope.sections.length || sections.some(({ name, columns }, index) => {
    const current = scope.sections[index];
    return name !== current.name || columns.length !== current.columns.length ||
      columns.some((title, i) => title !== current.columns[i]);
  });
  const invalid = !choice.original && (changed || !!selectionError(selection, scope.rowCount, sections));
  return <Dialog title="Настройки выгрузки" size={{ width: '600px' }} className={s.dialog} onClose={onClose}
    footer={<div className={s.footer}>
      <Button type="button" onClick={onClose}>Отмена</Button>
      <Button type="button" variant="primary" className={s.save} disabled={disabled || invalid}
        onClick={() => { onClose(); onDownload(format, selection); }}>
        <Icon name="download" />Скачать {choice.label}
      </Button>
    </div>}>
    <div className={s.body}>
      <div className={s.file}><Icon name="audit" size={20} /><strong>{fileName}</strong></div>
      <div className={s.row}>
        <strong>Формат файла</strong>
        {options.length > 4
          ? <Select aria-label="Формат файла" value={format} onChange={event => setFormat(event.target.value as T)}>
            {options.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </Select>
          : <SegmentedControl ariaLabel="Формат файла" value={format} onChange={setFormat}
            options={options.map(({ value, label }) => ({ key: value, label }))} />}
      </div>
      {choice.original ? <div className={s.hint}>{choice.original}</div> : changed
        ? <div role="alert" className={s.error}>Состав таблиц изменился. Откройте настройки выгрузки заново.</div>
        : <>
        {format === 'csv' && <div className={s.hint}>Одна таблица сохраняется в CSV, несколько — в архиве ZIP.</div>}
        <ReportSettings {...scope} selection={selection} onChange={setSelection} />
      </>}
    </div>
  </Dialog>;
}

export function ReportButton<T extends string>(props: ButtonProps<T>) {
  const [open, setOpen] = useState(false);
  return <>
    <Button type="button" className={props.className} disabled={props.disabled} aria-haspopup="dialog"
      aria-expanded={open} onClick={() => setOpen(true)}>{props.label}</Button>
    {open && createPortal(<SettingsDialog {...props} onClose={() => setOpen(false)} />, document.body)}
  </>;
}
