import type { XlsxSheet } from './exportXlsx.ts';

export type ReportSection = {
  name: string;
  columns: readonly string[];
  description?: string;
  supplementary?: boolean;
};

// Номера строк начинаются с 1 без заголовка. Индексы столбцов начинаются с 0,
// поскольку в матрице прав или групп несколько столбцов могут называться одинаково.
export type ReportSelection = {
  sections: readonly { name: string; columns: readonly number[] }[];
  first?: number;
  last?: number;
};

export function fullSelection(sections: readonly ReportSection[]): ReportSelection {
  return { sections: sections.map(({ name, columns }) => ({ name, columns: columns.map((_, i) => i) })) };
}

export function includesSection(selection: ReportSelection | undefined, name: string) {
  return !selection || selection.sections.some(section => section.name === name);
}

export function selectionError({ sections, first, last }: ReportSelection, rowCount?: number,
  available?: readonly ReportSection[]): string {
  if (!sections.length) return 'Выберите хотя бы один раздел.';
  if (available && sections.every(item => available.find(section => section.name === item.name)?.supplementary)) {
    return 'Выберите раздел, для которого нужно показать ограничения.';
  }
  const empty = sections.find(section => !section.columns.length);
  if (empty) return 'Выберите хотя бы один столбец в разделе «' + empty.name + '».';
  if ([first, last].some(n => n !== undefined && (!Number.isSafeInteger(n) || n < 1))) {
    return 'Укажите целые номера строк, начиная с 1.';
  }
  if (first !== undefined && last !== undefined && first > last) return 'Начало диапазона больше конца.';
  if (rowCount !== undefined && ((first ?? 0) > rowCount || (last ?? 0) > rowCount)) {
    return 'В выборке всего ' + rowCount + ' строк. Уточните диапазон.';
  }
  return '';
}

export function isReportSelection(value: unknown): value is ReportSelection {
  if (!value || typeof value !== 'object' || !('sections' in value) || !Array.isArray(value.sections)) return false;
  return value.sections.every(section => typeof section?.name === 'string' && Array.isArray(section.columns)
    && section.columns.every((index: number, i: number) => Number.isSafeInteger(index) && index >= 0
      && (!i || index > section.columns[i - 1]))) && !selectionError(value as ReportSelection);
}

export function reportRows<T>(items: readonly T[], selection?: ReportSelection): readonly T[] {
  if (!selection || (selection.first === undefined && selection.last === undefined)) return items;
  return items.slice((selection.first ?? 1) - 1, selection.last);
}

// Если единица отбора — сотрудник, диапазон уже применён к людям до чтения связанных таблиц.
export function selectReportSheets(sheets: readonly XlsxSheet[], selection: ReportSelection,
  rangeByRecord = false): readonly XlsxSheet[] {
  const error = selectionError(selection);
  if (error) throw new Error(error);
  const result: XlsxSheet[] = [];
  for (const sheet of sheets) {
    const section = selection.sections.find(item => item.name === sheet.name);
    if (!section) continue;
    const { columns } = section;
    const header = sheet.rows[0];
    if (!header || columns.some(i => i >= header.length)) {
      throw new Error('Состав столбцов изменился. Настройте выгрузку заново.');
    }
    const { first, last } = selection;
    const rows = rangeByRecord || (first === undefined && last === undefined)
      ? sheet.rows : [header, ...sheet.rows.slice(first ?? 1, last === undefined ? undefined : last + 1)];
    result.push({
      name: sheet.name,
      rows: columns.length === header.length ? rows : rows.map(row => columns.map(i => row[i])),
    });
  }
  if (!result.length) throw new Error('Нет данных для выбранных разделов.');
  if (!rangeByRecord && selection.first !== undefined && !result.some(sheet => sheet.rows.length > 1)) {
    throw new Error('В указанном диапазоне нет строк.');
  }
  return result;
}
