import { useLayoutEffect, useRef, type PointerEvent } from 'react';
import s from './DialogResizeHandle.module.css';

const heightProperty = '--dialog-user-height';
const growthProperty = '--dialog-resize-growth';
const minHeightProperty = '--dialog-min-height';
const scrollAreaSelector = '[data-dialog-scroll]';
const chromeSelector = ':scope > header, :scope > footer, :scope > [role="tabpanel"]:not([hidden]) > footer';

export function DialogResizeHandle() {
  const handleRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ pointerId: number; y: number; height: number; centered: boolean; mainHeight?: number }>(undefined);
  const defaultHeight = useRef<number>(undefined);

  useLayoutEffect(() => {
    const handle = handleRef.current!;
    const surface = handle.parentElement!;
    let areas: HTMLElement[] = [];
    let chrome: Element[] = [];
    let frame = 0;

    function measure() {
      const chromeHeight = chrome.reduce((height, element) => height + element.getBoundingClientRect().height, 0);
      const minimum = Math.ceil(chromeHeight + 20) + 'px';
      if (surface.style.getPropertyValue(minHeightProperty) !== minimum) {
        surface.style.setProperty(minHeightProperty, minimum);
      }
      const hidden = !surface.style.getPropertyValue(heightProperty) && !areas.some(area =>
        area.clientHeight > 0 && area.scrollHeight > area.clientHeight + 1 && /^(auto|scroll)$/.test(getComputedStyle(area).overflowY));
      if (handle.hidden !== hidden) handle.hidden = hidden;
    }

    const resize = new ResizeObserver(measure);
    function observeAreas() {
      frame = 0;
      areas = Array.from(surface.querySelectorAll<HTMLElement>(scrollAreaSelector)).filter(area =>
        area.closest('[data-dialog-surface]') === surface);
      chrome = Array.from(surface.querySelectorAll(chromeSelector));
      resize.disconnect();
      resize.observe(surface);
      for (const element of chrome) resize.observe(element);
      for (const area of areas) {
        resize.observe(area);
        if (area.firstElementChild) resize.observe(area.firstElementChild);
        if (area.lastElementChild) resize.observe(area.lastElementChild);
      }
      measure();
    }

    const mutations = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(observeAreas);
    });
    mutations.observe(surface, {
      subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'open'],
    });
    observeAreas();
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      resize.disconnect();
      drag.current = undefined;
    };
  }, []);

  function resizeTo(handle: HTMLButtonElement, height: number) {
    const surface = handle.parentElement!;
    const minHeight = Math.min(surface.offsetHeight, Math.max(160, parseFloat(surface.style.getPropertyValue(minHeightProperty))));
    const maxHeight = document.documentElement.clientHeight - 32;
    const nextHeight = Math.max(minHeight, Math.min(height, maxHeight));
    defaultHeight.current ??= surface.offsetHeight;
    surface.style.setProperty(heightProperty, nextHeight + 'px');
    surface.style.setProperty(growthProperty, Math.max(0, nextHeight - defaultHeight.current) + 'px');
  }

  function reset(handle: HTMLButtonElement) {
    const surface = handle.parentElement!;
    surface.style.removeProperty(heightProperty);
    surface.style.removeProperty(growthProperty);
    defaultHeight.current = undefined;
  }

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || drag.current) return;
    const handle = event.currentTarget;
    const surface = handle.parentElement!;
    const dialog = surface.closest('dialog')!;
    const mainHeight = surface.matches('aside') && getComputedStyle(dialog).flexDirection !== 'column'
      ? dialog.querySelector<HTMLElement>(':scope > [data-dialog-surface]')?.getBoundingClientRect().height
      : undefined;
    drag.current = { pointerId: event.pointerId, y: event.clientY, height: surface.getBoundingClientRect().height,
      centered: !dialog.hasAttribute('data-positioned'), mainHeight };
    handle.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (current?.pointerId !== event.pointerId) return;
    const { y, height, centered, mainHeight } = current;
    const delta = event.clientY - y;
    if (mainHeight === undefined) {
      resizeTo(event.currentTarget, height + delta * (centered ? 2 : 1));
      return;
    }
    // До нижнего края основной формы движется один край панели, затем оба симметрично.
    const bottom = height - Math.max(0, height - mainHeight) / 2 + delta;
    resizeTo(event.currentTarget, bottom + Math.max(0, bottom - mainHeight));
  }

  return <button ref={handleRef} type="button" className={s.handle} data-dialog-resize-handle hidden
    data-dialog-drag-ignore aria-label="Изменить высоту окна" title="Потяните, чтобы изменить высоту окна"
    onPointerDown={start}
    onPointerMove={move}
    onLostPointerCapture={() => { drag.current = undefined; }}
    onDoubleClick={event => { reset(event.currentTarget); }}
    onKeyDown={event => {
      const surface = event.currentTarget.parentElement!;
      if (event.key === 'Home') reset(event.currentTarget);
      else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        resizeTo(event.currentTarget, surface.offsetHeight + (event.key === 'ArrowDown' ? 24 : -24));
      } else return;
      event.preventDefault();
    }} />;
}
