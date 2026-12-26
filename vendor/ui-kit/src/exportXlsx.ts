import { finishBlob, textBlocks, zipSteps } from './zip.ts';
import { saveFile } from './saveFile.ts';

type Cell = string | number | boolean | null | undefined;
export type XlsxSheet = { name: string; rows: readonly (readonly Cell[])[] };

const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const spreadsheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const officeRels = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const packageRels = 'http://schemas.openxmlformats.org/package/2006/relationships';
const sheetMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';

function xml(value: string) {
  return value.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function cellText(value: string) {
  // Большинство значений не требует ни XML-экранирования, ни защиты от кодов Excel.
  if (!/[&<>"\u0000-\u0008\u000b-\u001f\ud800-\udfff\ufffe\uffff]|_[xX][\da-fA-F]{4}_/.test(value)) return value;
  return xml(value.replace(/_x[\da-f]{4}_/gi, match => '_x005F_' + match.slice(1))).replaceAll('\r', '&#13;');
}

function columnName(index: number) {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCharCode(65 + (n - 1) % 26) + name;
  }
  return name;
}

// У широких журналов размер XML становится неудобным для открытия раньше лимита Excel в 1 048 576 строк.
const recordsPerSheet = 100_000;

function* columns(rows: XlsxSheet['rows']) {
  const widths: number[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (row.length > 16384) throw new Error('В таблице больше столбцов, чем поддерживает Excel.');
    for (let j = 0; j < row.length; j++) {
      const value = row[j];
      if (value == null) continue;
      const length = String(value).length;
      if (length > 32767) throw new Error('Значение ячейки превышает ограничение Excel в 32 767 символов.');
      widths[j] = Math.min(60, Math.max(widths[j] ?? 10, length + 2));
    }
    if ((i + 1) % 2048 === 0) yield;
  }
  const cols = widths.map((width, j) => `<col min="${j + 1}" max="${j + 1}" width="${width}" customWidth="1"/>`).join('');
  return cols && '<cols>' + cols + '</cols>';
}

function* worksheet(rows: XlsxSheet['rows'], offset: number, cols: string, onRow?: () => void) {
  const count = Math.min(rows.length - offset, recordsPerSheet + 1);
  const letters: string[] = [];
  // В журнале часто повторяются действия, статусы и имена сервисов.
  // На столбец запоминаем только последнее короткое значение.
  const previous: string[] = [];
  const escaped: string[] = [];
  yield `<worksheet xmlns="${spreadsheet}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>`;
  for (let i = 0; i < count; i++) {
    const row = rows[i === 0 ? 0 : offset + i];
    const number = String(i + 1);
    let line = `<row r="${number}">`;
    for (let j = 0; j < row.length; j++) {
      const value = row[j];
      if (value == null) continue;
      const ref = (letters[j] ??= columnName(j)) + number;
      if (typeof value === 'boolean') {
        line += `<c r="${ref}" t="b"><v>${Number(value)}</v></c>`;
      } else if (typeof value === 'number' && Number.isFinite(value)) {
        line += `<c r="${ref}"><v>${value}</v></c>`;
      } else {
        // Текстовые идентификаторы и ввод пользователя всегда остаются текстом, включая знаки формул.
        const content = String(value);
        const text = previous[j] === content ? escaped[j] : cellText(content);
        if (content.length <= 256) {
          previous[j] = content;
          escaped[j] = text;
        }
        line += `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${text}</t></is></c>`;
      }
    }
    if (i > 0) onRow?.();
    yield line + '</row>';
  }
  const filter = count > 1 && rows[0].length > 0
    ? `<autoFilter ref="A1:${columnName(rows[0].length - 1)}${count}"/>` : '';
  yield `</sheetData>${filter}</worksheet>`;
}

export function* xlsxSteps(sheets: readonly XlsxSheet[], onRow?: () => void): Generator<void, Blob> {
  if (!sheets.length) throw new Error('В книге должен быть хотя бы один лист.');
  const parts = new Map<string, string | Iterable<string>>();
  const names = new Set<string>();
  const sheetTags: string[] = [];
  const relationships: string[] = [];
  const overrides: string[] = [];
  // Резервируем и те имена, которые встретятся в книге после разбиваемой таблицы.
  for (const sheet of sheets) {
    if (!sheet.name.trim() || sheet.name.length > 31 || /[\\/?*:[\]]/.test(sheet.name) || names.has(sheet.name.toLowerCase())) {
      throw new Error('Недопустимое или повторяющееся имя листа Excel.');
    }
    names.add(sheet.name.toLowerCase());
  }
  for (const sheet of sheets) {
    const cols = yield* columns(sheet.rows);
    let number = 1;
    for (let offset = 0; offset < Math.max(1, sheet.rows.length - 1); offset += recordsPerSheet) {
      let name = sheet.name;
      if (offset > 0) {
        do {
          const suffix = ` (${++number})`;
          name = sheet.name.slice(0, 31 - suffix.length).replace(/[\ud800-\udbff]$/, '') + suffix;
        } while (names.has(name.toLowerCase()));
        names.add(name.toLowerCase());
      }
      const id = sheetTags.length + 1;
      const path = `worksheets/sheet${id}.xml`;
      parts.set('xl/' + path, textBlocks(worksheet(sheet.rows, offset, cols, onRow)));
      sheetTags.push(`<sheet name="${xml(name)}" sheetId="${id}" r:id="rId${id}"/>`);
      relationships.push(`<Relationship Id="rId${id}" Type="${officeRels}/worksheet" Target="${path}"/>`);
      overrides.push(`<Override PartName="/xl/${path}" ContentType="${sheetMime}worksheet+xml"/>`);
    }
  }
  parts.set('xl/workbook.xml', `<workbook xmlns="${spreadsheet}" xmlns:r="${officeRels}"><sheets>${sheetTags.join('')}</sheets></workbook>`);
  parts.set('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${packageRels}">${relationships.join('')}</Relationships>`);
  parts.set('_rels/.rels', `<Relationships xmlns="${packageRels}"><Relationship Id="rId1" Type="${officeRels}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  parts.set('[Content_Types].xml', `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${sheetMime}sheet.main+xml"/>${overrides.join('')}</Types>`);
  return yield* zipSteps(parts, mime);
}

export function createXlsx(sheets: readonly XlsxSheet[]) {
  return finishBlob(xlsxSteps(sheets));
}

export function downloadXlsx(fileName: string, sheets: readonly XlsxSheet[]) {
  saveFile(fileName, 'xlsx', createXlsx(sheets));
}
