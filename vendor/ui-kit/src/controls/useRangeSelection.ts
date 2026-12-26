import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';

type Selection = { from: number; to: number; selected: boolean };
type Gesture = Selection & {
  pointerId: number;
  scrollContainer: HTMLElement;
  startY: number;
  x: number;
  y: number;
  dragging: boolean;
  rangeReverted: boolean;
};

type RangeSelectionOptions = {
  layout?: 'column' | 'wrapped';
  restoreOnReturnToStart?: boolean;
};

function rowIndex(list: HTMLElement, target: EventTarget | null) {
  const row = target instanceof Element ? target.closest<HTMLElement>('[data-selection-index]') : null;
  if (row && list.contains(row)) return Number(row.dataset.selectionIndex);
}

function scrollContainerFor(list: HTMLElement) {
  for (let element: HTMLElement | null = list; element; element = element.parentElement) {
    if (element.scrollHeight > element.clientHeight && /^(auto|scroll)$/.test(getComputedStyle(element).overflowY)) {
      return element;
    }
  }
  return list;
}

export function useRangeSelection(rows: readonly { key: string; editable: boolean }[],
  selectedKeys: ReadonlySet<string>, disabled: boolean, onSelect: (keys: string[], selected: boolean) => void,
  { layout = 'column', restoreOnReturnToStart = false }: RangeSelectionOptions = {}) {
  const [preview, setPreview] = useState<Selection | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const scrollFrame = useRef<number | undefined>(undefined);

  const stopScroll = useCallback(() => {
    if (scrollFrame.current !== undefined) cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = undefined;
  }, []);

  const cancelSelection = useCallback(() => {
    stopScroll();
    gesture.current = null;
    setPreview(null);
  }, [stopScroll]);

  useLayoutEffect(() => {
    cancelSelection();
    return stopScroll;
  }, [rows, disabled, cancelSelection, stopScroll]);

  function previewAtPointer(list: HTMLElement, active: Gesture) {
    const bounds = active.scrollContainer.getBoundingClientRect();
    if (active.x < bounds.left || active.x >= bounds.right) return;
    const y = Math.max(bounds.top + 4, Math.min(bounds.bottom - 4, active.y));
    const next = rowIndex(list, list.ownerDocument.elementFromPoint(active.x, y));
    if (next === undefined || next === active.to) return;
    active.to = next;
    active.rangeReverted = restoreOnReturnToStart && next === active.from;
    setPreview(active.rangeReverted ? null : { from: active.from, to: next, selected: active.selected });
  }

  function scrollAtEdge(list: HTMLElement) {
    if (scrollFrame.current !== undefined) return;
    const active = gesture.current;
    if (!active?.dragging) return;
    const scroll = active.scrollContainer;
    const bounds = scroll.getBoundingClientRect();
    if (active.x < bounds.left || active.x >= bounds.right) return;
    const edge = 32;
    const speed = active.y < bounds.top + edge ? -8 : active.y > bounds.bottom - edge ? 8 : 0;
    if (!speed || speed < 0 && scroll.scrollTop <= 0 ||
      speed > 0 && scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 1) return;
    scrollFrame.current = requestAnimationFrame(() => {
      scrollFrame.current = undefined;
      scroll.scrollTop += speed;
      previewAtPointer(list, active);
      scrollAtEdge(list);
    });
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (disabled || event.pointerType !== 'mouse' || event.button !== 0 ||
      !(event.target instanceof Element) || !event.target.closest(':is(button, input[type="checkbox"])[data-selection-toggle]:enabled')) return;
    const index = rowIndex(event.currentTarget, event.target);
    if (index === undefined || !rows[index]?.editable) return;
    // Перетаскивание от переключателя управляет выделением строк внутри диалога.
    event.stopPropagation();
    gesture.current = {
      pointerId: event.pointerId, from: index, to: index, selected: !selectedKeys.has(rows[index].key),
      scrollContainer: layout === 'wrapped' ? scrollContainerFor(event.currentTarget) : event.currentTarget,
      startY: event.clientY, x: event.clientX, y: event.clientY, dragging: false, rangeReverted: false,
    };
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    if (!(event.buttons & 1)) {
      cancelSelection();
      return;
    }

    active.x = event.clientX;
    active.y = event.clientY;
    const list = event.currentTarget;
    if (!active.dragging) {
      if (layout === 'wrapped') {
        const index = rowIndex(list, event.target);
        if (index === undefined || index === active.from) return;
      } else if (Math.abs(active.startY - active.y) < 4) return;
      active.dragging = true;
      list.setPointerCapture(event.pointerId);
      setPreview({ from: active.from, to: active.to, selected: active.selected });
    }
    previewAtPointer(list, active);
    stopScroll();
    scrollAtEdge(list);
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId || event.button !== 0) return;
    if (active.dragging && !disabled) {
      active.x = event.clientX;
      active.y = event.clientY;
      previewAtPointer(event.currentTarget, active);
      if (!active.rangeReverted) {
        const keys = rows.slice(Math.min(active.from, active.to), Math.max(active.from, active.to) + 1)
          .filter(row => row.editable).map(row => row.key);
        onSelect(keys, active.selected);
      }
    }
    cancelSelection();
  }

  const isPreviewed = (index: number) => Boolean(preview && rows[index]?.editable &&
    index >= Math.min(preview.from, preview.to) && index <= Math.max(preview.from, preview.to));
  const selection = new Set(selectedKeys);
  if (preview) {
    rows.forEach(({ key }, index) => {
      if (!isPreviewed(index)) return;
      if (preview.selected) selection.add(key);
      else selection.delete(key);
    });
  }

  return {
    selection, isPreviewed, cancelSelection,
    listProps: {
      onPointerDown, onPointerMove, onPointerUp,
      onPointerLeave: () => { if (!gesture.current?.dragging) cancelSelection(); },
      onPointerCancel: cancelSelection, onLostPointerCapture: cancelSelection,
    },
  };
}
