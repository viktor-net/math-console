import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { observeSectionHeight } from './observeSectionHeight';

// Размер запроса к API и начальная оценка до первого замера.
export const tablePageSize = 14;

function scrollAreaFor(viewport: HTMLDivElement, body?: HTMLTableSectionElement | null) {
  return body && getComputedStyle(body).maxHeight !== 'none' ? body : viewport;
}

type PaginationOptions = {
  fit?: 'section' | 'container';
  canLoad?: boolean;
  loadMore?: () => void;
};

export function useTablePagination({ fit, canLoad, loadMore }: PaginationOptions = {}) {
  const [expanded, setExpanded] = useState(false);
  const [hasHiddenRows, setHasHiddenRows] = useState(false);
  const [space, setSpace] = useState<{ height: number; rowHeight: number }>();
  const pageSize = space ? Math.max(1, Math.floor(space.height / space.rowHeight)) : tablePageSize;
  const [viewportElement, setViewportElement] = useState<HTMLDivElement | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const rows = useRef<HTMLTableSectionElement>(null);
  const revealTop = useRef(false);
  const attachViewport = useCallback((element: HTMLDivElement | null) => {
    viewport.current = element;
    setViewportElement(element);
  }, []);

  useLayoutEffect(() => {
    const root = viewportElement;
    const table = root?.querySelector('table');
    if (!root || !table || !fit) return;

    function measure(height: number, section?: HTMLElement) {
      if (!root?.clientWidth || !table) return;
      const rowHeight = parseFloat(getComputedStyle(table).getPropertyValue('--row-height'));
      const header = table.tHead?.getBoundingClientRect().height ?? 0;
      const scrollbar = root.offsetHeight - root.clientHeight;
      if (section) {
        // Резервируем место для подвала, рамки и подсказок под таблицей.
        const style = getComputedStyle(section);
        const contentEnd = section.getBoundingClientRect().bottom - parseFloat(style.paddingBottom)
          - parseFloat(style.borderBottomWidth);
        height -= contentEnd - root.getBoundingClientRect().bottom;
      }
      const available = Math.max(rowHeight, height - header - scrollbar);
      if (section) {
        root.style.setProperty('--table-rows-height', `${available}px`);
        root.style.setProperty('--table-viewport-height', `${available + header + scrollbar}px`);
      }
      setSpace(previous => previous?.height === available && previous.rowHeight === rowHeight
        ? previous : { height: available, rowHeight });
    }

    if (fit === 'section') {
      const stop = observeSectionHeight(root, measure, table, ...table.querySelectorAll('thead'));
      return () => {
        stop();
        root.style.removeProperty('--table-rows-height');
        root.style.removeProperty('--table-viewport-height');
      };
    }
    // В панели фиксированной высоты заголовок и подвал уже разложены CSS Grid.
    const update = () => measure(root.getBoundingClientRect().height);
    const observer = new ResizeObserver(update);
    observer.observe(root);
    if (table.tHead) observer.observe(table.tHead);
    update();
    return () => observer.disconnect();
  }, [fit, viewportElement]);

  useLayoutEffect(() => {
    const table = viewportElement?.querySelector('table');
    if (expanded || !viewportElement || !table) return;

    let frame = 0;
    function measure() {
      if (!table || !viewportElement?.clientWidth) return;
      const body = table.tBodies[0];
      if (!body) return;
      const scrollArea = scrollAreaFor(viewportElement, body);
      // Замеряем скрытые строки в той же раскладке, чтобы вернуть их, когда они снова помещаются.
      table.setAttribute('data-measuring-rows', '');
      const bottom = scrollArea.getBoundingClientRect().top + scrollArea.clientTop + scrollArea.clientHeight;
      const tableRows = Array.from(body.rows);
      const firstOverflow = tableRows.findIndex(row => Math.round(row.getBoundingClientRect().bottom - bottom) > 0);
      table.removeAttribute('data-measuring-rows');

      const visibleCount = firstOverflow === -1 ? tableRows.length : Math.max(1, firstOverflow);
      for (const [index, row] of tableRows.entries()) {
        row.toggleAttribute('data-compact-hidden', index >= visibleCount);
      }
      setHasHiddenRows(firstOverflow !== -1);
    }

    function scheduleMeasure() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }

    measure();
    const resize = new ResizeObserver(scheduleMeasure);
    resize.observe(viewportElement);
    resize.observe(table);
    const mutation = new MutationObserver(scheduleMeasure);
    mutation.observe(table, { childList: true, characterData: true, subtree: true });
    return () => {
      resize.disconnect();
      mutation.disconnect();
      cancelAnimationFrame(frame);
      for (const row of table.querySelectorAll('[data-compact-hidden]')) row.removeAttribute('data-compact-hidden');
    };
  }, [expanded, viewportElement, space]);

  useLayoutEffect(() => {
    if (!revealTop.current) return;
    revealTop.current = false;
    const root = viewport.current;
    if (root && root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
  }, [expanded]);

  useEffect(() => {
    const body = rows.current;
    if (!canLoad || !body || !loadMore) return;
    if (!expanded) {
      // На высоком экране одной серверной страницы может быть недостаточно.
      // Не запрашиваем продолжение, если длинные строки уже заняли всё место.
      if (!space || !body.clientWidth || body.rows.length >= pageSize || body.querySelector('[data-compact-hidden]')) return;
      if (body.scrollHeight + space.rowHeight <= space.height) loadMore();
      return;
    }
    let requested = false;
    const loadAtEnd = () => {
      if (requested || body.scrollHeight - body.scrollTop - body.clientHeight > 1) return;
      requested = true;
      loadMore();
    };
    body.addEventListener('scroll', loadAtEnd, { passive: true });
    const resize = new ResizeObserver(loadAtEnd);
    resize.observe(body);
    return () => {
      body.removeEventListener('scroll', loadAtEnd);
      resize.disconnect();
    };
  }, [expanded, canLoad, loadMore, pageSize, space, hasHiddenRows]);

  function collapse(reveal = false) {
    revealTop.current = reveal;
    const root = viewport.current;
    if (root) {
      scrollAreaFor(root, root.querySelector('tbody')).scrollTop = 0;
      root.scrollTo(0, 0);
    }
    setExpanded(false);
  }

  function expand() {
    const root = viewport.current;
    if (root && !fit) {
      const scrollArea = scrollAreaFor(root, root.querySelector('tbody'));
      root.style.setProperty('--collapsed-table-height', `${scrollArea.getBoundingClientRect().height}px`);
    }
    setExpanded(true);
  }

  return { viewport, attachViewport, rows, expanded, pageSize, hasHiddenRows, expand, collapse };
}
