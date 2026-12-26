function move(panel: HTMLElement, offset: number) {
  panel.style.translate = offset ? `0 ${offset}px` : '';
  panel.toggleAttribute('data-pinned', offset !== 0);
}

// У таблицы свой контейнер горизонтальной прокрутки. Внутри него sticky
// отслеживает строки, но не видит прокрутку страницы или панели диалога.
export function observeTableEdges(surface: HTMLDivElement | HTMLTableElement | null) {
  const root = surface?.closest<HTMLElement>('[data-scroll-main], [data-dialog-scroll]');
  const viewport = surface instanceof HTMLTableElement ? surface : surface?.querySelector<HTMLElement>(':scope > [data-expanded]');
  const table = viewport instanceof HTMLTableElement ? viewport : viewport?.querySelector('table');
  if (!surface || !root || !viewport || !table) return;

  const bottomInset = root.querySelector<HTMLElement>('[data-scroll-inset-bottom]');
  const footer = () => surface.querySelector<HTMLElement>(':scope > [data-table-footer]');

  const update = () => {
    const top = root.getBoundingClientRect().top + root.clientTop;
    const bottom = top + root.clientHeight - (bottomInset?.clientHeight ?? 0);
    const box = viewport.getBoundingClientRect();
    const head = table.tHead;
    const foot = footer();
    const footerHeight = foot?.getBoundingClientRect().height ?? 0;
    const headHeight = head && getComputedStyle(head).position !== 'absolute' ? head.getBoundingClientRect().height : 0;

    // Панели могут занять только место строк. Когда таблица уходит из окна,
    // они уходят вместе с ней, не перекрывая друг друга и соседнюю таблицу.
    const travel = Math.max(0, box.height - headHeight);
    const scrollbar = viewport.offsetHeight - viewport.clientHeight;
    const down = headHeight ? Math.max(0, Math.min(travel - scrollbar, top - box.top)) : 0;
    const up = foot ? Math.min(travel - down, Math.max(0, box.bottom + footerHeight - bottom)) : 0;

    // У прозрачных панелей сохраняем фон темы. Обрезаем только строки под
    // шапкой и часть области прокрутки, которую закрыл подвал.
    const body = table.tBodies[0];
    const clipTop = headHeight ? down + viewport.scrollTop : 0;
    if (body) body.style.clipPath = clipTop ? `inset(${clipTop}px 0 0)` : '';
    viewport.style.clipPath = up ? `inset(0 0 ${up}px)` : '';
    if (head) move(head, down);
    if (foot) move(foot, -up);
  };

  const resize = new ResizeObserver(update);
  const stop = () => {
    root.removeEventListener('scroll', update);
    viewport.removeEventListener('scroll', update);
    resize.disconnect();
    const foot = footer();
    viewport.style.clipPath = '';
    if (table.tBodies[0]) table.tBodies[0].style.clipPath = '';
    if (table.tHead) move(table.tHead, 0);
    if (foot) move(foot, 0);
  };
  const visibility = new IntersectionObserver(entries => {
    // При смене размера окна таблица может выйти и вернуться за один вызов.
    if (entries.at(-1)?.isIntersecting) {
      root.addEventListener('scroll', update, { passive: true });
      viewport.addEventListener('scroll', update, { passive: true });
      for (const element of [root, surface, viewport, table.tHead, bottomInset]) {
        if (element) resize.observe(element);
      }
      update();
    } else {
      stop();
    }
  }, { root });
  visibility.observe(surface);
  return () => {
    visibility.disconnect();
    stop();
  };
}
