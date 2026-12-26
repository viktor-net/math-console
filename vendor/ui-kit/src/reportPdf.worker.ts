import PDFDocument from 'pdfkit';
import fonts from 'pdfmake/build/vfs_fonts';
import { layoutReport, drawReport } from './reportPdfLayout.ts';
import type { ReportFileProgress } from './exportReport';
import type { XlsxSheet } from './exportXlsx';

export type PdfRequest = { title: string; sheets: readonly XlsxSheet[]; trackProgress?: boolean };

function stage(text: string) {
  let last = -1;
  let nextUpdate = 0;
  return (value: number, total?: number) => {
    if (value <= last) return;
    last = value;
    const now = performance.now();
    if (now < nextUpdate && value < (total ?? 100)) return;
    nextUpdate = now + 80;
    const progress: ReportFileProgress = total === undefined ? { text, percent: value } : { text, done: value, total };
    self.postMessage({ progress });
  };
}

function font(name: string) {
  const data = fonts[name];
  if (typeof data !== 'string') throw new Error('В сборке отсутствует шрифт ' + name);
  const raw = atob(data);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

self.onmessage = async ({ data: { title, sheets, trackProgress } }: MessageEvent<PdfRequest>) => {
  try {
    const doc = new PDFDocument({
      info: { Title: title, Author: 'РЕОН ID' },
      size: 'A4', margin: 0, autoFirstPage: false, font: '',
    });
    doc.registerFont('body', font('Roboto-Regular.ttf'));
    doc.registerFont('heading', font('Roboto-Medium.ttf'));
    const chunks: BlobPart[] = [];
    doc.on('data', chunk => chunks.push(chunk));
    const progress = trackProgress ? {
      prepare: stage('Подготовка PDF'), layout: stage('Вёрстка PDF'), render: stage('Отрисовка PDF'),
    } : undefined;
    const pages = layoutReport(doc, title, sheets, progress);
    await drawReport(doc, pages, progress?.render);
    const blob = await new Promise<Blob>((resolve, reject) => {
      doc.on('error', reject);
      doc.on('end', () => resolve(new Blob(chunks, { type: 'application/pdf' })));
      doc.end();
    });
    progress?.render(100);
    self.postMessage(blob);
  } catch {
    self.postMessage(null);
  }
};
