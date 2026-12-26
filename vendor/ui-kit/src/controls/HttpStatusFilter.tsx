import { exactHttpStatusKeys } from '../httpStatus';
import { SearchableChoiceFilter } from './FilterDropdown';
import s from './HttpStatusFilter.module.css';

const choices = [
  { key: '', label: 'Все коды' },
  { key: '1xx', label: '1xx · Информационные' },
  { key: '2xx', label: '2xx · Успех' },
  { key: '3xx', label: '3xx · Перенаправления' },
  { key: '4xx', label: '4xx · Ошибки запроса' },
  { key: '5xx', label: '5xx · Ошибки сервера' },
  ...exactHttpStatusKeys.map(key => ({ key, label: key })),
] as const;

export type HttpStatusKey = (typeof choices)[number]['key'];

const colors = [undefined, s.info, s.ok, s.redirect, s.clientError, s.serverError];

/** Одинаковая подсветка кода ответа в таблице и в фильтре. */
export function httpStatusClass(code: number | HttpStatusKey) {
  return colors[typeof code === 'number' ? Math.floor(code / 100) : Number(code[0])];
}

const options = choices.map(option => ({ ...option, labelClassName: httpStatusClass(option.key) }));

export function HttpStatusFilter({ value, onChange, disabled }: {
  value: HttpStatusKey;
  onChange: (value: HttpStatusKey) => void;
  disabled?: boolean;
}) {
  return <SearchableChoiceFilter label={value ? `HTTP ${value}` : choices[0].label} groupLabel="Коды HTTP"
    triggerLabel="Фильтр по коду HTTP" labelClassName={httpStatusClass(value)}
    options={options} value={value} onChange={onChange} disabled={disabled}
    matches={(key, query) => key.startsWith(query.trim().toLowerCase().replaceAll('х', 'x'))} />;
}
