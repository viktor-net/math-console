import { Component, type RefObject } from 'react';

type Props = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  activeTabId?: string;
};

type Size = { width: number; height: number };

const motion = { duration: 190, easing: 'cubic-bezier(.2,.75,.25,1)' };

function mainSurface(dialog: HTMLDialogElement) {
  return dialog.querySelector<HTMLElement>(':scope > [data-dialog-surface]') ?? dialog;
}

function heightFrame(height: number) {
  return {
    height: `var(--dialog-user-height, ${height}px)`,
    minHeight: '0px',
    maxHeight: 'var(--dialog-available-height, calc(100dvh - 32px))',
  };
}

function hasLoadingIndicator(panel: HTMLElement, surface: HTMLElement) {
  return Array.from(panel.querySelectorAll('[data-dialog-loading]')).some(indicator =>
    indicator.closest('[data-dialog-surface]') === surface && indicator.getClientRects().length > 0);
}

function resizeTab(dialog: HTMLDialogElement, from: Size) {
  const surface = mainSurface(dialog);
  const panel = surface.querySelector<HTMLElement>(':scope > [role="tabpanel"]:not([hidden])');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const { width, height } = surface.getBoundingClientRect();
  let widthChange: Animation | undefined;
  let heightChange: Animation | undefined;
  let releaseHeight: (() => void) | undefined;

  if (!reducedMotion.matches && Math.abs(width - from.width) >= 1) {
    // Смена вкладки может закрыть боковую панель. Сохраняем исходную ширину основной формы.
    const outerWidth = surface === dialog ? width : dialog.getBoundingClientRect().width;
    widthChange = dialog.animate([
      { width: `${from.width + outerWidth - width}px` }, { width: `${outerWidth}px` },
    ], motion);
  }

  function resizeHeight(start: number, end: number) {
    if (!reducedMotion.matches && Math.abs(end - start) >= 1) {
      heightChange = surface.animate([heightFrame(start), heightFrame(end)], motion);
    }
  }

  if (panel && hasLoadingIndicator(panel, surface)) {
    // Общий индикатор может смениться несколькими индикаторами секций за один рендер.
    // До их исчезновения сохраняем высоту формы, затем измеряем её при конечной ширине.
    const inlineHeight = surface.style.height;
    surface.style.height = heightFrame(from.height).height;
    const measureContent = () => {
      if (!releaseHeight || widthChange?.playState === 'running' || hasLoadingIndicator(panel, surface)) return;
      const start = surface.getBoundingClientRect().height;
      releaseHeight();
      if (dialog.open) resizeHeight(start, surface.getBoundingClientRect().height);
    };
    const observer = new MutationObserver(measureContent);
    observer.observe(panel, {
      subtree: true, childList: true, attributeFilter: ['hidden', 'open', 'class', 'style', 'data-dialog-loading'],
    });
    if (widthChange) widthChange.onfinish = measureContent;
    releaseHeight = () => {
      observer.disconnect();
      if (widthChange) widthChange.onfinish = null;
      surface.style.height = inlineHeight;
      releaseHeight = undefined;
    };
  } else {
    resizeHeight(from.height, height);
  }

  return () => {
    releaseHeight?.();
    widthChange?.cancel();
    heightChange?.cancel();
  };
}

export class DialogTabResize extends Component<Props, object, Size | null> {
  private cancelResize?: () => void;
  private pendingSize?: Size;

  // Высота fit-content меняется при скрытии прежней вкладки. Снимаем размер до изменения DOM.
  getSnapshotBeforeUpdate(previous: Props): Size | null {
    const { dialogRef, activeTabId } = this.props;
    const dialog = dialogRef.current;
    if (!dialog?.open || activeTabId === undefined || previous.activeTabId === undefined ||
      previous.activeTabId === activeTabId) return null;

    const { width, height } = mainSurface(dialog).getBoundingClientRect();
    return { width, height };
  }

  componentDidUpdate(previous: Props, _state: object, from: Size | null) {
    if (previous.activeTabId === this.props.activeTabId) return;

    this.cancelResize?.();
    this.cancelResize = undefined;
    if (!from) {
      this.pendingSize = undefined;
      return;
    }
    if (this.pendingSize) return;
    this.pendingSize = from;

    // Даём панелям и справке измерить новую вкладку до первого кадра перехода.
    queueMicrotask(() => {
      if (this.pendingSize !== from) return;
      this.pendingSize = undefined;
      const dialog = this.props.dialogRef.current;
      if (dialog?.open) this.cancelResize = resizeTab(dialog, from);
    });
  }

  componentWillUnmount() {
    this.pendingSize = undefined;
    this.cancelResize?.();
  }

  render() { return null; }
}
