import { useCallback, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';

const fallbackRowHeight = 52;
const fallbackViewportHeight = 12 * fallbackRowHeight;
const overscan = 4;

interface RowWindowOptions {
  enabled?: boolean;
  estimatedRowHeight?: number | ((key: string) => number);
  resetKey?: string;
  rowSelector?: string;
}

interface Viewport {
  top: number;
  height: number;
}

interface Anchor {
  top: number;
  atEnd: boolean;
  keys: readonly string[];
  resetKey: string;
  row?: { key: string; offset: number };
}

function rowAt(offsets: readonly number[], position: number) {
  let low = 0;
  let high = offsets.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (offsets[middle + 1] <= position) low = middle + 1;
    else high = middle;
  }
  return Math.max(0, Math.min(low, offsets.length - 2));
}

function windowAt(offsets: readonly number[], { top, height }: Viewport) {
  const count = offsets.length - 1;
  if (!count) return { start: 0, end: 0 };
  const scrollTop = Math.min(top, Math.max(0, offsets[count] - height));
  return {
    start: Math.max(0, rowAt(offsets, scrollTop) - overscan),
    end: Math.min(count, rowAt(offsets, scrollTop + height) + overscan + 1),
  };
}

export function useTableRowWindow<Row extends HTMLElement = HTMLTableRowElement>(
  keys: readonly string[],
  scrollRef: RefObject<HTMLElement | null>,
  { enabled = true, estimatedRowHeight = fallbackRowHeight, resetKey = '', rowSelector = 'tr' }: RowWindowOptions = {},
) {
  const [viewport, setViewport] = useState<Viewport>({ top: 0, height: fallbackViewportHeight });
  const [measurements, setMeasurements] = useState(() => ({ resetKey, heights: new Map<string, number>() }));
  const mountedRows = useRef(new Map<string, Row>());
  const keysByNode = useRef(new WeakMap<Element, string>());
  const rowCallbacks = useRef(new Map<string, (node: Row | null) => void>());
  const observerRef = useRef<ResizeObserver | null>(null);
  const previousWidth = useRef<number | undefined>(undefined);
  const pendingAnchor = useRef<Anchor | undefined>(undefined);

  const offsets = useMemo(() => {
    const positions = [0];
    for (const key of keys) {
      const estimate = typeof estimatedRowHeight === 'number' ? estimatedRowHeight : estimatedRowHeight(key);
      const measured = measurements.resetKey === resetKey ? measurements.heights.get(key) : undefined;
      positions.push(positions[positions.length - 1] + (measured ?? estimate));
    }
    return positions;
  }, [keys, measurements, estimatedRowHeight, resetKey]);
  const committedModel = useRef({ keys, offsets, resetKey, measurements });
  const committedViewport = useRef(viewport);
  const range = enabled ? windowAt(offsets, viewport) : { start: 0, end: keys.length };

  const rememberAnchor = useCallback((body: HTMLElement) => {
    const { keys, resetKey } = committedModel.current;
    const top = body.scrollTop;
    const height = body.clientHeight;
    const maximum = body.scrollHeight - height;
    const snapshot: Anchor = { top, keys, resetKey, atEnd: maximum > 0 && maximum - top <= 1 };
    const viewTop = body.getBoundingClientRect().top + body.clientTop;
    for (const row of body.querySelectorAll(rowSelector)) {
      const key = keysByNode.current.get(row);
      if (key === undefined) continue;
      const bounds = row.getBoundingClientRect();
      if (bounds.top >= viewTop + height) break;
      if (bounds.bottom > viewTop) {
        snapshot.row = { key, offset: bounds.top - viewTop };
        break;
      }
    }
    pendingAnchor.current = snapshot;
  }, [rowSelector]);

  const readViewport = useCallback((body: HTMLElement, preservePosition = false) => {
    if (!body.clientWidth) return;
    const next = { top: body.scrollTop, height: body.clientHeight || fallbackViewportHeight };
    const model = committedModel.current;
    const nextRange = windowAt(model.offsets, next);
    const current = committedViewport.current;
    const currentRange = windowAt(model.offsets, current);
    if (current.height === next.height && currentRange.start === nextRange.start && currentRange.end === nextRange.end) return;

    if (preservePosition && !pendingAnchor.current) rememberAnchor(body);

    const activeRow = document.activeElement?.closest(rowSelector);
    const activeKey = activeRow && body.contains(activeRow) ? keysByNode.current.get(activeRow) : undefined;
    if (activeKey !== undefined) {
      const index = model.keys.indexOf(activeKey);
      // При прокрутке колесом сфокусированная строка может уйти за границу окна.
      if (index < nextRange.start || index >= nextRange.end) body.focus({ preventScroll: true });
    }

    setViewport(next);
  }, [rememberAnchor, rowSelector]);

  useLayoutEffect(() => {
    const previous = committedModel.current;
    committedModel.current = { keys, offsets, resetKey, measurements };
    committedViewport.current = viewport;
    const anchor = pendingAnchor.current;
    pendingAnchor.current = undefined;
    const body = scrollRef.current;
    if (!enabled || !body) return;

    if (previous.resetKey !== resetKey) {
      body.scrollTop = 0;
    } else if (anchor?.resetKey === resetKey) {
      // После пересчёта браузер может ограничить прежнюю позицию новым концом таблицы.
      const maximum = Math.max(0, body.scrollHeight - body.clientHeight);
      if (Math.abs(body.scrollTop - Math.min(anchor.top, maximum)) <= 1) {
        if (anchor.atEnd && anchor.keys === keys) {
          body.scrollTop = maximum;
        } else if (anchor.row) {
          const node = mountedRows.current.get(anchor.row.key);
          if (node) {
            const viewTop = body.getBoundingClientRect().top + body.clientTop;
            const offset = node.getBoundingClientRect().top - viewTop;
            body.scrollTop += offset - anchor.row.offset;
          }
        }
      }
    }
    readViewport(body);
  }, [enabled, keys, measurements, offsets, resetKey, readViewport, scrollRef, viewport]);

  useLayoutEffect(() => {
    const body = scrollRef.current;
    if (!enabled || !body) return;

    let frame: number | undefined;
    let resized = true;
    const pending = new Map<string, number>();

    const schedule = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        const width = resized ? body.clientWidth : previousWidth.current;
        // Скрытая вкладка не имеет ширины. Сохраняем измерения до её возвращения.
        if (!width) {
          pending.clear();
          return;
        }
        const widthChanged = width !== previousWidth.current;
        previousWidth.current = width;
        resized = false;
        if (widthChanged) {
          pending.clear();
          for (const [key, node] of mountedRows.current) pending.set(key, node.getBoundingClientRect().height);
        }
        if (pending.size || widthChanged) {
          const current = committedModel.current.measurements;
          const reset = widthChanged || current.resetKey !== resetKey;
          const changed = [...pending].filter(([key, height]) => height > 0
            && (reset || Math.abs(height - (current.heights.get(key) ?? 0)) > 0.25));
          pending.clear();
          if (reset || changed.length) {
            rememberAnchor(body);
            const heights = reset ? new Map<string, number>() : new Map(current.heights);
            for (const [key, height] of changed) heights.set(key, height);
            setMeasurements({ resetKey, heights });
          }
        }
        readViewport(body, true);
      });
    };

    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        if (entry.target === body) {
          resized = true;
        } else {
          const key = keysByNode.current.get(entry.target);
          if (key !== undefined && mountedRows.current.get(key) === entry.target) {
            pending.set(key, entry.borderBoxSize[0]?.blockSize ?? entry.target.getBoundingClientRect().height);
          }
        }
      }
      schedule();
    });
    observerRef.current = observer;
    observer.observe(body);
    for (const node of mountedRows.current.values()) observer.observe(node, { box: 'border-box' });
    body.setAttribute('data-virtual-rows', '');
    body.addEventListener('scroll', schedule, { passive: true });
    schedule();
    return () => {
      body.removeEventListener('scroll', schedule);
      body.removeAttribute('data-virtual-rows');
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer.disconnect();
      observerRef.current = null;
    };
  }, [enabled, readViewport, rememberAnchor, resetKey, scrollRef]);

  // Прокрутка к строке по ключу с центрированием в viewport. Работает и когда
  // строка ещё не смонтирована (виртуализация): позиция берётся из модели
  // высот, а после монтирования строки наблюдатель уточняет раскладку.
  const scrollToKey = useCallback((key: string) => {
    const body = scrollRef.current;
    if (!body) return;
    const model = committedModel.current;
    const index = model.keys.indexOf(key);
    if (index < 0) return;
    const node = mountedRows.current.get(key);
    const bounds = node?.getBoundingClientRect();
    const view = body.getBoundingClientRect();
    const rowTop = bounds ? bounds.top - view.top - body.clientTop + body.scrollTop : model.offsets[index];
    const rowHeight = bounds ? bounds.height : model.offsets[index + 1] - model.offsets[index];
    const target = rowTop - Math.max(0, (body.clientHeight - rowHeight) / 2);
    body.scrollTop = Math.max(0, Math.min(target, body.scrollHeight - body.clientHeight));
  }, [scrollRef]);

  const rowRef = useCallback((key: string) => {
    const existing = rowCallbacks.current.get(key);
    if (existing) return existing;

    const attach = (node: Row | null) => {
      const previous = mountedRows.current.get(key);
      if (previous) {
        observerRef.current?.unobserve(previous);
        keysByNode.current.delete(previous);
      }
      if (node) {
        rowCallbacks.current.set(key, attach);
        mountedRows.current.set(key, node);
        keysByNode.current.set(node, key);
        observerRef.current?.observe(node, { box: 'border-box' });
      } else {
        mountedRows.current.delete(key);
        rowCallbacks.current.delete(key);
      }
    };
    rowCallbacks.current.set(key, attach);
    return attach;
  }, []);

  return {
    ...range,
    before: offsets[range.start],
    after: offsets[keys.length] - offsets[range.end],
    rowRef,
    scrollToKey,
  };
}
