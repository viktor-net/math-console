import { Component, type RefObject } from 'react';

type Props = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  sideId?: string;
  contextId?: string;
  hidden?: boolean;
};

const motion = { duration: 240, easing: 'cubic-bezier(.2,.75,.25,1)' };
type Row = { left: number; widths: Map<HTMLElement, number> };

function measureRow(dialog: HTMLDialogElement): Row {
  const surfaces = dialog.querySelectorAll<HTMLElement>(':scope > [data-dialog-surface]:not([hidden])');
  const left = surfaces[0].getBoundingClientRect().left;
  const widths = new Map(Array.from(surfaces, el => [el, el.getBoundingClientRect().width] as const));
  return { left, widths };
}

function canMove(dialog: HTMLDialogElement) {
  return dialog.open && !dialog.hasAttribute('data-positioned') &&
    matchMedia('(width > 840px) and (prefers-reduced-motion: no-preference)').matches;
}

function moveRow(dialog: HTMLDialogElement, from: Row) {
  const to = measureRow(dialog);
  const offset = from.left - to.left;
  const animations: Animation[] = [];
  if (Math.abs(offset) >= 1) {
    animations.push(dialog.animate([{ translate: `${offset}px` }, { translate: '0px' }], motion));
  }

  // В тесном ряду сужаются и форма, и соседняя панель. В сетке меняем сами колонки,
  // чтобы при появлении справки границы окон не пересекались.
  const grid = getComputedStyle(dialog).display === 'grid';
  if (grid) {
    animations.push(dialog.animate([from, to].map(row => ({
      gridTemplateColumns: Array.from(to.widths, ([el, width]) => `${row.widths.get(el) ?? width}px`).join(' '),
    })), motion));
  }
  for (const [surface, width] of to.widths) {
    const before = from.widths.get(surface);
    if (before === undefined) {
      animations.push(surface.animate([{ opacity: 0, translate: '16px' }, { opacity: 1, translate: '0px' }], motion));
    } else if (!grid && Math.abs(before - width) >= 1) {
      animations.push(surface.animate([before, width].map(value => ({
        minWidth: `${value}px`, maxWidth: `${value}px`,
      })), motion));
    }
  }
  return animations;
}

export class DialogPanelMotion extends Component<Props, object, Row | null> {
  private animations: Animation[] = [];
  private pending?: Row;

  // Снимаем видимое положение до изменения DOM, в том числе при быстром закрытии панели.
  getSnapshotBeforeUpdate(previous: Props) {
    const { dialogRef, sideId, contextId, hidden } = this.props;
    const dialog = dialogRef.current;
    if (sideId === previous.sideId && contextId === previous.contextId) return null;
    return !hidden && !previous.hidden && dialog && canMove(dialog) ? measureRow(dialog) : null;
  }

  componentDidUpdate(_previous: Props, _state: object, from: Row | null) {
    if (this.props.hidden) this.stop();
    if (!from || this.pending) return;
    this.stop();
    this.pending = from;
    // Справка подбирает ширину в layout-эффекте. При отрыве панели форма уже закреплена.
    queueMicrotask(() => {
      if (this.pending !== from) return;
      this.pending = undefined;
      const dialog = this.props.dialogRef.current;
      if (dialog && canMove(dialog)) this.animations = moveRow(dialog, from);
    });
  }

  private stop() {
    this.pending = undefined;
    for (const animation of this.animations) animation.cancel();
    this.animations = [];
  }

  componentWillUnmount() {
    this.stop();
  }

  render() { return null; }
}
