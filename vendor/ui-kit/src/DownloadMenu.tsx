import { useEffect, useRef, useState } from 'react';
import { MenuButton } from './controls/MenuButton';
import { DialogAlert } from './Dialog/DialogAlert';
import { ReportProgress } from './ReportProgress';
import { ReportButton } from './ReportSettings';
import type { ReportSection, ReportSelection } from './reportSelection';
import type { ProgressHandler, ReportFileProgress } from './exportReport';
import s from './DownloadMenu.module.css';

type CommonProps<T extends string> = {
  options: readonly { value: T; label: string; original?: string }[];
  disabled?: boolean;
  className?: string;
  label?: string;
};

type ReportProps<T extends string> = CommonProps<T> & {
  fileName: string;
  sections: readonly ReportSection[];
  rowCount?: number;
  rangeLabel?: string | false;
  onDownload: (value: T, signal: AbortSignal, update: ProgressHandler, selection: ReportSelection) => void | Promise<void>;
};

type FileProps<T extends string> = CommonProps<T> & {
  sections?: never;
  onDownload: (value: T, signal: AbortSignal, update: ProgressHandler) => void | Promise<void>;
};

export function DownloadMenu<T extends string>(props: ReportProps<T>): React.JSX.Element;
export function DownloadMenu<T extends string>(props: FileProps<T>): React.JSX.Element;
export function DownloadMenu<T extends string>(props: ReportProps<T> | FileProps<T>) {
  const { options, disabled, className, label = 'Скачать' } = props;
  const [formatLabel, setFormatLabel] = useState<string>();
  const busy = formatLabel !== undefined;
  const [progress, setProgress] = useState<ReportFileProgress>();
  const [error, setError] = useState('');
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function save(format: T, selection?: ReportSelection) {
    if (disabled || pending.current) return;
    const request = new AbortController();
    pending.current = request;
    setFormatLabel(options.find(item => item.value === format)!.label);
    setError('');
    try {
      const update: ProgressHandler = step => {
        if (pending.current === request && !request.signal.aborted) setProgress(step);
      };
      if (props.sections && selection) await props.onDownload(format, request.signal, update, selection);
      else if (!props.sections) await props.onDownload(format, request.signal, update);
    } catch (exception) {
      if (!request.signal.aborted) {
        request.abort();
        setError(exception instanceof Error ? exception.message : 'Не удалось скачать файл.');
      }
    } finally {
      pending.current = null;
      setProgress(undefined);
      setFormatLabel(undefined);
    }
  }

  if (progress && busy) return <ReportProgress {...progress} label="Выгрузка отчёта" formatLabel={formatLabel} className={className}
    onStop={() => pending.current?.abort()} />;

  return <>
    {props.sections ? <ReportButton {...props} disabled={disabled || busy} label={label} onDownload={save} />
      : <MenuButton className={className} label={busy ? 'Выгрузка…' : label} menuLabel="Формат файла"
      disabled={disabled} busy={busy}
      items={options.map(({ value, label }) => ({ key: value, label, onSelect: () => void save(value) }))} />}
    {error && <DialogAlert className={s.error}>{error}</DialogAlert>}
  </>;
}
