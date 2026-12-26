import type { XlsxSheet } from './exportXlsx';
import { tableText } from './reportPdfText.ts';

type Doc = PDFKit.PDFDocument;
type Progress = { prepare: (done: number, total: number) => void; layout: (done: number, total: number) => void };
type Table = { title: string; count: number; columns: number; first?: number; row: (index: number) => string[] };
type Style = { font: string; size: number; color: string; background?: string };
type Cell = { lines: string[]; fast: boolean };
type Row = { style: Style; cells: Cell[]; widths: number[]; lines: number };
type Fragment = { row: Row; top: number; start: number; count: number };
type Page = Fragment[];

const titleStyle = { font: 'heading', size: 18, color: '#193245' };
const sectionStyle = { font: 'heading', size: 13, color: '#124c65' };
const headerStyle = { font: 'heading', size: 9, color: '#ffffff', background: '#175671' };
const bodyStyle = { font: 'body', size: 9, color: '#193245' };
const stripeStyle = { ...bodyStyle, background: '#edf4f7' };
const emptyStyle = { ...bodyStyle, color: '#526a7a' };
const margin = 30;
const topMargin = 32;
const bottomMargin = 38;
const padding = 5;
const verticalPadding = 4;
const lineHeight = (style: Style) => style.size + 3;
const height = (row: Row, count = row.lines) => count * lineHeight(row.style) + 2 * verticalPadding;

function text(value: XlsxSheet['rows'][number][number]) {
  if (typeof value === 'boolean') return value ? 'Да' : 'Нет';
  return String(value ?? '');
}

// Для широкой таблицы храним только номера колонок. Значения читаются при вёрстке строки.
function sections({ name, rows }: XlsxSheet): Table[] {
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  if (!width || rows.length < 2) {
    return [{ title: name + ' · Нет данных', columns: 1, count: 0, row: () => [] }];
  }
  if (width > 5 && rows.length <= 4) {
    const labels = ['Поле', ...rows.slice(1).map((_, i) => rows.length === 2 ? 'Значение' : 'Запись ' + (i + 1))];
    return [{
      title: name, count: width, columns: rows.length, first: rows.length === 2 ? 0.32 : 0.24,
      row: i => i ? rows.map(row => text(row[i - 1])) : labels,
    }];
  }
  const parts = Math.max(1, Math.ceil((width - 1) / 6));
  return Array.from({ length: parts }, (_, part) => {
    const start = 1 + part * 6;
    const columns = [0];
    for (let j = start; j < Math.min(start + 6, width); j++) columns.push(j);
    return {
      title: parts === 1 ? name : `${name}: группа столбцов ${part + 1} из ${parts}`,
      count: rows.length - 1, columns: columns.length + Number(parts > 1), first: parts > 1 ? 0.06 : undefined,
      row: i => {
        const cells = columns.map(j => text(rows[i][j]));
        if (parts > 1) cells.unshift(i ? String(i) : '№');
        return cells;
      },
    };
  });
}

// Ширина столбца известна заранее. Разбиваем строку один раз, включая длинные
// идентификаторы без пробелов. Не разрезаем суррогатную пару на границе строки.
function wrap(doc: Doc, value: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of value.split(/\r\n?|\n/)) {
    if (!paragraph) { lines.push(''); continue; }
    let from = 0;
    while (from < paragraph.length) {
      // Не измеряем весь остаток длинного поля при каждом переносе.
      let end = Math.min(from + 128, paragraph.length);
      const measured = doc.widthOfString(paragraph.slice(from, end));
      if (measured > width) {
        end = from + Math.max(1, Math.floor((end - from) * width / measured));
        while (end > from + 1 && doc.widthOfString(paragraph.slice(from, end)) > width) end--;
        const space = from + paragraph.slice(from, end).lastIndexOf(' ');
        if (space > from) end = space + 1;
      }
      if (end < paragraph.length && /[\uDC00-\uDFFF]/.test(paragraph[end]) && end > from + 1) end--;
      lines.push(paragraph.slice(from, end));
      from = end;
    }
  }
  return lines;
}

export function layoutReport(doc: Doc, title: string, sheets: readonly XlsxSheet[], progress?: Progress) {
  const tables = sheets.flatMap(sections);
  const total = tables.reduce((n, table) => n + table.count, 0);
  const layout = tables.some(table => table.columns >= 4) ? 'landscape' : 'portrait';
  doc.addPage({ size: 'A4', layout, margin: 0 });
  const body = tableText(doc.font(bodyStyle.font, bodyStyle.size), bodyStyle.size);
  const width = doc.page.width - margin * 2;
  const bottom = doc.page.height - bottomMargin;
  const available = bottom - topMargin;
  const pages: Page[] = [[]];
  let page = pages[0];
  let y = topMargin;

  function newPage() {
    page = [];
    pages.push(page);
    y = topMargin;
  }

  function measure(style: Style, values: string[], widths = [width], previous?: { values: string[]; row: Row }): Row {
    doc.font(style.font, style.size);
    const cells = values.map((value, i) => {
      if (previous?.values[i] === value) return previous.row.cells[i];
      const max = widths[i] - padding * 2;
      const lines = style === bodyStyle || style === stripeStyle ? body?.wrap(value, max) : undefined;
      // PDFKit учитывает кернинг. Каждую ячейку рисуем тем же способом, что и измеряли.
      return lines ? { lines, fast: true } : { lines: wrap(doc, value, max), fast: false };
    });
    return { style, cells, widths, lines: Math.max(...cells.map(cell => cell.lines.length)) };
  }

  function append(row: Row, headers: Row[] = []) {
    const headingHeight = headers.reduce((n, header) => n + height(header), 0);
    const fits = height(row) + headingHeight <= available;
    let start = 0;
    while (start < row.lines) {
      if (y + height(row, fits ? row.lines : 1) > bottom) {
        newPage();
        for (const header of headers) append(header);
      }
      const capacity = Math.floor((bottom - y - 2 * verticalPadding) / lineHeight(row.style));
      const count = Math.min(capacity, row.lines - start);
      page.push({ row, top: y, start, count });
      y += height(row, count);
      start += count;
    }
  }

  append(measure(titleStyle, [title]));
  y += 6;
  let prepared = 0;
  // Подготовка заголовков и ширин отдельно от прохода по данным.
  const plans = tables.map(table => {
    if (table.count) progress?.prepare(prepared, total);
    const heading = measure(table.count ? sectionStyle : emptyStyle, [table.title]);
    const widths = Array(table.columns).fill(width / table.columns);
    if (table.first) {
      widths.fill(width * (1 - table.first) / (table.columns - 1));
      widths[0] = width * table.first;
    }
    const header = table.count ? measure(headerStyle, table.row(0), widths) : undefined;
    prepared += table.count;
    return { table, heading, header, widths };
  });
  if (total) progress?.prepare(total, total);
  let done = 0;
  if (total) progress?.layout(done, total);
  for (const { table, heading, header, widths } of plans) {
    if (!header) {
      append(heading);
      y += 12;
      continue;
    }
    const headingHeight = height(heading) + height(header);
    // Нестандартно длинные заголовки сами могут занимать несколько страниц.
    const headers = headingHeight + height(header, 1) <= available ? [heading, header] : [];
    let previous: { values: string[]; row: Row } | undefined;
    for (let i = 1; i <= table.count; i++) {
      const values = table.row(i);
      const row = measure(i % 2 ? bodyStyle : stripeStyle, values, widths, previous);
      previous = { values, row };
      if (i === 1) {
        const firstHeight = headingHeight + height(row) <= available ? height(row) : height(row, 1);
        if (headers.length && y + headingHeight + firstHeight > bottom && page.length) newPage();
        append(heading);
        append(header);
      }
      append(row, headers);
      done++;
      progress?.layout(done, total);
    }
    y += 12;
  }
  return { pages, layout, width, body } as const;
}

export async function drawReport(doc: Doc, { pages, layout, width, body }: ReturnType<typeof layoutReport>,
  render?: (percent: number) => void) {
  const options = { lineBreak: false };
  for (let i = 0; i < pages.length; i++) {
    if (i) doc.addPage({ size: 'A4', layout, margin: 0 });
    for (const { row, top, start, count } of pages[i]) {
      const { style, cells, widths } = row;
      if (style.background) doc.rect(margin, top, width, height(row, count)).fill(style.background);
      doc.font(style.font, style.size).fillColor(style.color);
      let x = margin + padding;
      for (let c = 0; c < cells.length; c++) {
        const { lines, fast } = cells[c];
        for (let j = start; j < Math.min(lines.length, start + count); j++) {
          const y = top + verticalPadding + (j - start) * lineHeight(style);
          if (lines[j] && !(fast && body?.draw(lines[j], x, y))) doc.text(lines[j], x, y, options);
        }
        x += widths[c];
      }
    }
    // Освобождаем строки готовой страницы до сборки итогового Blob.
    pages[i].length = 0;
    const footer = doc.page.height - 27;
    const number = (i + 1) + ' / ' + pages.length;
    doc.font('body', 8).fillColor('#526a7a').text('РЕОН ID', margin + padding, footer, options);
    doc.text(number, margin + width - padding - doc.widthOfString(number), footer, options);
    render?.(Math.min(99, Math.floor(100 * (i + 1) / pages.length)));
    // Браузерная сборка PDFKit отдаёт готовые страницы подписчику в микрозадаче.
    if (i % 16 === 15) await Promise.resolve();
  }
}
