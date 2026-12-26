import { DownloadMenu } from './DownloadMenu';
import { downloadReport, reportFormats, type ProgressHandler } from './exportReport';
import type { XlsxSheet } from './exportXlsx';
import { includesSection, selectReportSheets, type ReportSection } from './reportSelection';

type Props = {
  fileName: string;
  sections: readonly (ReportSection & {
    getRows: (signal: AbortSignal, update: ProgressHandler) => XlsxSheet['rows'] | Promise<XlsxSheet['rows']>;
  })[];
  rowCount?: number;
  rangeLabel?: string | false;
  disabled?: boolean;
  className?: string;
  label?: string;
};

export function XlsxButton(props: Props) {
  return <DownloadMenu {...props} options={reportFormats} onDownload={async (format, signal, update, selection) => {
    update({ text: 'Подготовка…' });
    const sheets: XlsxSheet[] = [];
    for (const { name, columns, getRows } of props.sections) {
      if (!includesSection(selection, name)) continue;
      const rows = await getRows(signal, update);
      signal.throwIfAborted();
      sheets.push({ name, rows: [columns, ...rows] });
    }
    update({ text: 'Создание ' + format.toUpperCase() + '…' });
    await downloadReport(props.fileName, selectReportSheets(sheets, selection), format, signal, update);
  }} />;
}
