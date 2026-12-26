import { useLayoutEffect, type RefObject } from 'react';

type InformationSize = 'information' | { informationWidthScale: number };

export type DialogSize = InformationSize | {
  width?: string;
  height?: string;
  maxHeight?: string;
};

const defaultSize = 400;
const defaultLength = `${defaultSize}px`;

function isInformation(size?: DialogSize): size is InformationSize {
  return size === 'information' || !!size && 'informationWidthScale' in size;
}

export function dialogSizeStyle(size?: DialogSize, tabSize?: DialogSize) {
  if (isInformation(tabSize ?? size)) return {
    '--dialog-width': `var(--dialog-information-width, ${defaultLength})`,
    '--dialog-height': 'fit-content',
    '--dialog-default-min-height': defaultLength,
    overflowWrap: 'anywhere' as const,
  };

  const base = isInformation(size) ? undefined : size;
  const tab = isInformation(tabSize) ? undefined : tabSize;
  const width = tab?.width ?? base?.width;
  const height = tab?.height ?? base?.height;
  const maxHeight = tab?.maxHeight ?? base?.maxHeight;
  return {
    '--dialog-width': width ?? defaultLength,
    '--dialog-height': height ?? (width || maxHeight ? 'fit-content' : defaultLength),
    '--dialog-max-height': maxHeight,
    '--dialog-default-min-height': '0px',
  };
}

export function useDialogSize(dialogRef: RefObject<HTMLDialogElement | null>, size?: DialogSize,
  tabSize?: DialogSize, hidden?: boolean) {
  const current = tabSize ?? size;
  const scale = isInformation(current) ? current === 'information' ? 1 : current.informationWidthScale : undefined;
  useLayoutEffect(() => {
    if (scale === undefined || hidden) return;
    const dialog = dialogRef.current!;
    const main = dialog.querySelector<HTMLElement>(':scope > [data-dialog-surface]') ?? dialog;
    return observeDialogText(dialog, main, '--dialog-information-width', scale);
  }, [dialogRef, scale, hidden]);
  return dialogSizeStyle(size, tabSize);
}

/** Расширяем окно, если это экономит хотя бы две строки или уменьшает горизонтальную прокрутку. */
export function observeDialogText(dialog: HTMLDialogElement, surface: HTMLElement, property: string, scale = 1) {
  function update() {
    if (!dialog.open) return;
    const panel = surface.querySelector<HTMLElement>(
      ':scope > [data-dialog-scroll], :scope > [role="tabpanel"]:not([hidden]) > [data-dialog-scroll]');
    if (!panel) return;
    const scrollTop = panel.scrollTop;
    // В окне 400 px две вкладки переходят на разные строки даже на широком экране.
    const widths = ['560px', '720px'];
    const tabbed = panel.parentElement?.matches('[role="tabpanel"]');
    let bestWidth = tabbed ? widths.shift()! : '';
    dialog.style.setProperty(property, bestWidth);
    const lineHeight = parseFloat(getComputedStyle(panel).lineHeight) || 20;
    const requiredHeight = () => surface.offsetHeight + panel.scrollHeight - panel.clientHeight;
    let bestHeight = requiredHeight();
    let overflow = panel.scrollWidth - panel.clientWidth;
    if (bestHeight > defaultSize || overflow > 0) {
      for (const width of widths) {
        dialog.style.setProperty(property, width);
        const height = requiredHeight();
        const nextOverflow = panel.scrollWidth - panel.clientWidth;
        if (height <= bestHeight - 2 * lineHeight || nextOverflow < overflow) {
          bestHeight = height;
          bestWidth = width;
          overflow = nextOverflow;
        }
        if (height <= defaultSize && !nextOverflow) break;
      }
    }
    // Масштабируем только результат, чтобы сохранить выбор ширины по содержимому.
    dialog.style.setProperty(property, scale === 1 ? bestWidth : `calc(${bestWidth || defaultLength} * ${scale})`);
    panel.scrollTop = scrollTop;
  }

  const observer = new MutationObserver(update);
  observer.observe(surface, { childList: true, characterData: true, subtree: true, attributeFilter: ['hidden', 'open'] });
  // Вложенный диалог Консоли может открыться после первого измерения.
  if (dialog !== surface) observer.observe(dialog, { attributeFilter: ['open'] });
  window.addEventListener('resize', update);
  update();
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', update);
    dialog.style.removeProperty(property);
  };
}
