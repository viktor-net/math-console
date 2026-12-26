import { xlsxSteps, type XlsxSheet } from './exportXlsx.ts';
import { safeName, saveFile } from './saveFile.ts';
import { finishBlob, textBlocks, zipSteps } from './zip.ts';
import { yieldToBrowser } from './yieldToBrowser.ts';
import type { PdfRequest } from './reportPdf.worker.ts';

export const reportFormats = [
  { value: 'xlsx', label: 'XLSX' },
  { value: 'csv', label: 'CSV' },
  { value: 'ndjson', label: 'NDJSON' },
  { value: 'pdf', label: 'PDF' },
] as const;
export type ReportFormat = typeof reportFormats[number]['value'];
export type ReportFileProgress = { text: string; done?: number; total?: number; percent?: number };
export type ProgressHandler = (progress: ReportFileProgress) => void;
type Cell = XlsxSheet['rows'][number][number];

function csvField(value: Cell) {
  if (typeof value !== 'string') return '"' + (value ?? '') + '"';
  // Кавычки сами по себе не мешают Excel выполнить формулу из пользовательского поля.
  const protect = /^(?:[\t\r\n]|\s*[=+@＝＋－＠-])/.test(value);
  const text = value.includes('"') ? value.replaceAll('"', '""') : value;
  return '"' + (protect ? "'" : '') + text + '"';
}

function* csv({ rows }: XlsxSheet, onRow?: () => void) {
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const previous: Cell[] = [];
  const fields: string[] = [];
  yield '\uFEFF';
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    for (let i = 0; i < width; i++) {
      // Сравниваем исходные значения с учётом типа: для текста «-1» нужна защита, для числа нет.
      const value = row[i] ?? null;
      if (value !== previous[i]) {
        previous[i] = value;
        fields[i] = csvField(value);
      }
    }
    if (index > 0) onRow?.();
    yield fields.join(';') + '\r\n';
  }
}

function* textFile(lines: Iterable<string>, type: string): Generator<void, Blob> {
  const parts: Blob[] = [];
  for (const block of textBlocks(lines)) {
    parts.push(new Blob([block]));
    yield;
  }
  return new Blob(parts, { type });
}

function* csvSteps(sheets: readonly XlsxSheet[], onRow?: () => void): Generator<void, Blob> {
  if (sheets.length === 1) return yield* textFile(csv(sheets[0], onRow), 'text/csv;charset=utf-8');
  const files = new Map<string, Iterable<string>>();
  for (const sheet of sheets) {
    const name = safeName(sheet.name);
    let path = name + '.csv';
    for (let n = 2; files.has(path); n++) path = `${name} (${n}).csv`;
    files.set(path, textBlocks(csv(sheet, onRow)));
  }
  return yield* zipSteps(files);
}

export function createCsv(sheets: readonly XlsxSheet[]) {
  return finishBlob(csvSteps(sheets));
}

function columnKeys(rows: XlsxSheet['rows']) {
  const count = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const keys = new Set<string>();
  const nextSuffix = new Map<string, number>();
  for (let i = 0; i < count; i++) {
    const label = String(rows[0][i] ?? '').trim() || 'Столбец ' + (i + 1);
    let key = label;
    if (keys.has(key)) {
      let n = nextSuffix.get(label) ?? 2;
      do key = `${label} (${n++})`; while (keys.has(key));
      nextSuffix.set(label, n);
    }
    keys.add(key);
  }
  return [...keys];
}

function* ndjson(sheets: readonly XlsxSheet[], onRow?: () => void) {
  for (const { name: sheet, rows } of sheets) {
    const keys = columnKeys(rows);
    // У всех строк листа одни и те же поля. Создаём их один раз как собственные
    // свойства (включая __proto__) и заполняем каждое перед сериализацией.
    const data: Record<string, Cell> = Object.fromEntries(keys.map(key => [key, null]));
    const record = { sheet, data };
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      for (let j = 0; j < keys.length; j++) data[keys[j]] = row[j] ?? null;
      onRow?.();
      yield JSON.stringify(record) + '\n';
    }
  }
}

function ndjsonSteps(sheets: readonly XlsxSheet[], onRow?: () => void) {
  return textFile(ndjson(sheets, onRow), 'application/x-ndjson;charset=utf-8');
}

export function createNdjson(sheets: readonly XlsxSheet[]) {
  return finishBlob(ndjsonSteps(sheets));
}

async function createPdf(report: PdfRequest, signal?: AbortSignal, onProgress?: ProgressHandler) {
  const worker = new Worker(new URL('./reportPdf.worker.ts', import.meta.url), { type: 'module' });
  let cancel: (() => void) | undefined;
  try {
    return await new Promise<Blob>((resolve, reject) => {
      cancel = () => reject(signal?.reason);
      signal?.addEventListener('abort', cancel, { once: true });
      const fail = () => reject(new Error('Не удалось подготовить PDF. Повторите выгрузку или выберите другой формат.'));
      worker.onerror = fail;
      worker.onmessageerror = fail;
      worker.onmessage = ({ data }: MessageEvent<Blob | { progress: ReportFileProgress } | null>) => {
        if (signal?.aborted) return;
        if (data instanceof Blob) return resolve(data);
        if (!data?.progress) return fail();
        try {
          onProgress?.(data.progress);
        } catch (reason) {
          reject(reason);
        }
      };
      worker.postMessage({ ...report, trackProgress: Boolean(onProgress) });
    });
  } finally {
    worker.terminate();
    if (cancel) signal?.removeEventListener('abort', cancel);
  }
}

export async function downloadReport(fileName: string, sheets: readonly XlsxSheet[], format: ReportFormat,
  signal?: AbortSignal, onProgress?: ProgressHandler) {
  signal?.throwIfAborted();
  if (!sheets.length) throw new Error('В отчёте должен быть хотя бы один раздел.');
  if (format === 'pdf') {
    const blob = await createPdf({ title: fileName, sheets }, signal, onProgress);
    signal?.throwIfAborted();
    return saveFile(fileName, 'pdf', blob);
  }
  // Считаем записи без заголовков, в том числе повторённых при разбиении листа Excel.
  const total = onProgress ? sheets.reduce((n, sheet) => n + Math.max(0, sheet.rows.length - 1), 0) : 0;
  const text = 'Создание ' + format.toUpperCase();
  let done = 0;
  const onRow = total ? () => { done++; } : undefined;
  const generate = format === 'xlsx' ? xlsxSteps : format === 'csv' ? csvSteps : ndjsonSteps;
  const steps = generate(sheets, onRow);
  // Счётчик меняется на каждой записи. В интерфейс передаём его только между блоками.
  let reported = -1;
  let nextUpdate = 0;
  let deadline = performance.now() + 16;
  for (;;) {
    signal?.throwIfAborted();
    const result = steps.next();
    if (result.done) {
      if (total) onProgress?.({ text, done, total });
      signal?.throwIfAborted();
      const extension = format === 'csv' && sheets.length > 1 ? 'zip' : format;
      return saveFile(fileName, extension, result.value);
    }
    const now = performance.now();
    if (now >= deadline) {
      if (done !== reported && done < total && now >= nextUpdate) {
        onProgress?.({ text, done, total });
        reported = done;
        nextUpdate = now + 80;
      }
      await yieldToBrowser();
      deadline = performance.now() + 16;
    }
  }
}
