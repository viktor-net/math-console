import { useLayoutEffect, type RefObject } from 'react';

function fitColumns(list: HTMLDivElement, labels: HTMLElement[]) {
  if (!list.clientWidth || !labels.length) return;
  const style = getComputedStyle(list);
  const gap = parseFloat(style.columnGap);
  const available = list.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  // Внутренний span сохраняет полную ширину текста даже при обрезке подписи.
  const minimum = Math.max(...labels.map(label => {
    const tab = getComputedStyle(label.closest('[role="tab"]')!);
    return Math.ceil(parseFloat(getComputedStyle(label).width) + parseFloat(tab.paddingLeft) + parseFloat(tab.paddingRight));
  }));
  const capacity = Math.floor((available + gap) / (minimum + gap));
  const columns = String(Math.max(1, Math.min(labels.length, capacity)));
  if (list.style.getPropertyValue('--dialog-tab-columns') !== columns) {
    list.style.setProperty('--dialog-tab-columns', columns);
  }
}

export function useVisibleDialogTab(tabListRef: RefObject<HTMLDivElement | null>, activeTabId?: string, tabCount?: number) {
  useLayoutEffect(() => {
    const list = tabListRef.current;
    if (!list) return;

    function revealSelectedTab(viewport: HTMLDivElement) {
      const tab = viewport.querySelector('[role="tab"][aria-selected="true"]');
      if (!tab || viewport.scrollHeight <= viewport.clientHeight) return;

      const listBounds = viewport.getBoundingClientRect();
      const tabBounds = tab.getBoundingClientRect();
      const top = tabBounds.top - listBounds.top;
      const bottom = tabBounds.bottom - listBounds.bottom;
      viewport.scrollTop += Math.min(0, top) || Math.max(0, bottom);
    }

    const labels = Array.from(list.querySelectorAll<HTMLElement>('[role="tab"] > span:first-child > span'));
    const update = () => {
      fitColumns(list, labels);
      revealSelectedTab(list);
    };
    update();
    // Смена числа рядов сама меняет высоту списка. Выносим её за пределы цикла ResizeObserver.
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    });
    observer.observe(list);
    labels.forEach(label => observer.observe(label));
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [tabListRef, activeTabId, tabCount]);
}
