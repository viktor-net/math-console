// Браузер сохраняет выбранный flip-block, пока панель помещается сверху.
// При прокрутке заново проверяем в первую очередь место под полем.
export function observeDropdownPosition(anchor: HTMLElement, panel = anchor) {
  const viewport = window.visualViewport;
  const gap = 6;
  let availableHeight: number | undefined;

  function position() {
    const bounds = anchor.getBoundingClientRect();
    const top = viewport?.offsetTop ?? 0;
    const bottom = top + (viewport?.height ?? document.documentElement.clientHeight);
    const below = bottom - bounds.bottom - gap;
    const above = bounds.top - top - gap;

    if (panel instanceof HTMLSelectElement) {
      // Достаточно одной строки, внутренних отступов и рамки ::picker(select).
      const row = panel.querySelector('option:not([hidden])')?.getBoundingClientRect().height ?? 0;
      const openAbove = below < row + 12 && above > below;
      const height = Math.max(0, openAbove ? above : below);
      panel.toggleAttribute('data-above', openAbove);
      if (height !== availableHeight) {
        panel.style.setProperty('--dropdown-available-height', `${height}px`);
        // При сужении панели оставляем в ней активный пункт. Прокрутку самих вариантов не трогаем.
        if (availableHeight === undefined || height < availableHeight) {
          panel.querySelector('option:focus')?.scrollIntoView({ block: 'nearest' });
        }
        availableHeight = height;
      }
    } else {
      // Меню действий помещается целиком с отступом от края окна.
      const height = panel.getBoundingClientRect().height + gap;
      panel.toggleAttribute('data-above', below < height && above >= height);
      panel.toggleAttribute('data-centered', below < height && above < height);
    }
  }

  const observer = new ResizeObserver(position);
  observer.observe(anchor);
  if (panel !== anchor) observer.observe(panel);
  window.addEventListener('scroll', position, { capture: true, passive: true });
  window.addEventListener('resize', position);
  viewport?.addEventListener('resize', position);
  viewport?.addEventListener('scroll', position, { passive: true });
  position();
  return () => {
    observer.disconnect();
    window.removeEventListener('scroll', position, true);
    window.removeEventListener('resize', position);
    viewport?.removeEventListener('resize', position);
    viewport?.removeEventListener('scroll', position);
    panel.removeAttribute('data-above');
    panel.removeAttribute('data-centered');
    panel.style.removeProperty('--dropdown-available-height');
  };
}
