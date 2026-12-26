// При переходе к главе её верх совпадает со scroll-margin. Считаем от этой
// позиции, чтобы обычная прокрутка страницы не меняла размер порции.
export function observeSectionHeight(element: HTMLElement, measure: (height: number, section: HTMLElement) => void,
  ...dependencies: Element[]) {
  const section = element.closest<HTMLElement>('section[id]');
  const viewport = element.closest<HTMLElement>('[data-scroll-main]');
  if (!section || !viewport) return () => {};

  function update() {
    if (!section || !viewport || !element.clientWidth) return;
    const offset = element.getBoundingClientRect().top - section.getBoundingClientRect().top;
    const margin = parseFloat(getComputedStyle(section).scrollMarginTop);
    measure(viewport.clientHeight - margin - offset, section);
  }

  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  });
  observer.observe(viewport);
  observer.observe(section);
  observer.observe(element);
  for (const dependency of dependencies) observer.observe(dependency);
  const toolbar = section.querySelector('[data-section-toolbar]');
  if (toolbar) observer.observe(toolbar);
  update();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}
