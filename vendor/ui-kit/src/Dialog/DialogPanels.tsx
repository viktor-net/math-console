import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { DialogAlertContext } from './DialogAlert';
import { HelpButton } from '../HelpButton/HelpButton';
import { observeDialogText, useDialogSize, type DialogSize } from './dialogSize';
import { DialogResizeHandle } from './DialogResizeHandle';
import { DialogPanelMotion } from './DialogPanelMotion';
import appearance from './DialogAppearance.module.css';
import dialog from './Dialog.module.css';
import s from './DialogPanels.module.css';

const surfaceClassName = `${s.surface} ${appearance.surface}`;
export const DialogFooterContext = createContext<HTMLElement | null>(null);

export function DialogBody({ children, footer, className = appearance.panel, tabIndex, active = true }: {
  children: ReactNode;
  active?: boolean;
  footer?: ReactNode;
  className?: string;
  tabIndex?: number;
}) {
  const [footerElement, setFooterElement] = useState<HTMLElement | null>(null);
  const alertTarget = useContext(DialogAlertContext);
  return <DialogAlertContext value={active ? alertTarget : null}>
    <div className={className} tabIndex={tabIndex} data-dialog-scroll>
      <DialogFooterContext.Provider value={footerElement}>{children}</DialogFooterContext.Provider>
    </div>
    <footer ref={setFooterElement} className={s.footer}>{footer}</footer>
  </DialogAlertContext>;
}

export type DialogSidePanel = {
  id: string;
  title: string;
  width?: string;
  bodyClassName?: string;
  content: ReactNode;
  help?: ReactNode;
  footer?: ReactNode;
  helpPlacement?: 'adjacent';
  context?: { id: string; content: ReactNode; trigger: HTMLElement; onClose: () => void };
  onClose: () => void;
};

export type DialogHelpTarget = 'main' | 'side';

export function sidePanelBodyClassName(panel: Pick<DialogSidePanel, 'bodyClassName'>) {
  return [appearance.panel, s.sidePanel, panel.bodyClassName].filter(Boolean).join(' ');
}

type DialogPanelsOptions = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  size?: DialogSize;
  tabSize?: DialogSize;
  hidden?: boolean;
  busy?: boolean;
  sidePanel?: DialogSidePanel;
  context?: DialogSidePanel['context'];
  help?: ReactNode;
  helpId: string;
  openHelp?: DialogHelpTarget;
  onHelpChange: (target?: DialogHelpTarget) => void;
};

/** Панели выбора и справки принадлежат одному диалогу. Состояние маршрута хранит приложение. */
export function useDialogPanels({ dialogRef, size, tabSize, hidden, busy, sidePanel, context, help,
  helpId, openHelp, onHelpChange }: DialogPanelsOptions) {
  const sizeStyle = useDialogSize(dialogRef, size, tabSize, hidden);
  const dialogWidth = sizeStyle['--dialog-width'];
  const dialogStyle: CSSProperties & { '--dialog-side-panel-width'?: string } = {
    ...sizeStyle, '--dialog-side-panel-width': sidePanel?.width,
  };
  const contextTitleRef = useRef<HTMLHeadingElement>(null);
  const contextPanelRef = useRef<HTMLDivElement>(null);
  const sidePanelRef = useRef<HTMLElement>(null);
  const sideTitleRef = useRef<HTMLHeadingElement>(null);
  const sidePanelId = sidePanel?.id;
  const sideHelpId = `${sidePanelId}-help`;
  const sideHelpButtonId = `${sideHelpId}-button`;
  const helpButtonId = `${helpId}-button`;
  const helpOpen = Boolean(help && openHelp === 'main');
  const sideContext = helpOpen ? undefined : context ?? sidePanel?.context;
  const sideHelpOpen = Boolean(!sideContext && sidePanel?.help && openHelp === 'side');
  const contextId = sideContext?.id ?? (sideHelpOpen ? sideHelpId : helpOpen ? helpId : undefined);
  const contextTriggerId = sideHelpOpen ? sideHelpButtonId : helpButtonId;
  const contextTrigger = sideContext?.trigger;
  const adjacentContext = Boolean(sideContext || sideHelpOpen && sidePanel?.helpPlacement === 'adjacent');
  const sidePanelVisible = Boolean(sidePanel && (!contextId || adjacentContext));

  useLayoutEffect(() => {
    if (hidden || (!contextId && !sidePanelVisible)) return;
    const [main, ...panels] = dialogRef.current!.querySelectorAll<HTMLElement>(':scope > [data-dialog-surface]:not([hidden])');
    function alignPanels() {
      const mainHeight = main.getBoundingClientRect().height;
      const heights = panels.map(panel => panel.getBoundingClientRect().height);
      const rowHeight = Math.max(mainHeight, ...heights);
      panels.forEach((panel, index) => {
        const height = heights[index];
        // Короткая панель следует за шапкой формы. Высокую центрируем в пределах видимого ряда.
        const space = (rowHeight - height) / 2;
        panel.style.setProperty('--dialog-panel-offset', height <= mainHeight
          ? `calc(var(--dialog-main-offset) - ${(mainHeight - height) / 2}px)`
          : `clamp(${-space}px, var(--dialog-main-offset), ${space}px)`);
      });
    }
    const observer = new ResizeObserver(alignPanels);
    observer.observe(main);
    for (const panel of panels) observer.observe(panel);
    alignPanels();
    return () => observer.disconnect();
  }, [dialogRef, hidden, contextId, sidePanelId, sidePanelVisible]);

  useLayoutEffect(() => {
    if (hidden || !contextId) return;
    const dialog = dialogRef.current!;
    const panel = contextPanelRef.current!.parentElement!;
    contextTitleRef.current?.focus({ preventScroll: true });
    return () => {
      if (!panel.contains(document.activeElement) && document.activeElement !== document.body) return;
      queueMicrotask(() => {
        if (dialog.open && !panel.isConnected && document.activeElement === document.body) {
          const trigger = contextTrigger ?? document.getElementById(contextTriggerId);
          (trigger?.isConnected ? trigger : sideTitleRef.current)?.focus({ preventScroll: true });
        }
      });
    };
  }, [contextId, contextTrigger, contextTriggerId, dialogRef, hidden]);

  useLayoutEffect(() => {
    if (!sidePanelId || hidden) return;
    const dialog = dialogRef.current!;
    const panel = sidePanelRef.current!;
    const previousFocus = document.activeElement;
    if (!panel.hidden && !contextTitleRef.current) sideTitleRef.current?.focus({ preventScroll: true });
    return () => {
      if (dialog.open && previousFocus instanceof HTMLElement && dialog.contains(previousFocus) &&
        (panel.contains(document.activeElement) || document.activeElement === document.body)) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [sidePanelId, dialogRef, hidden]);

  useLayoutEffect(() => {
    if (!contextId || hidden) return;
    return observeDialogText(dialogRef.current!, contextPanelRef.current!.parentElement!, '--dialog-context-preferred-width');
  }, [adjacentContext, contextId, dialogRef, dialogWidth, hidden]);

  function closeContext() {
    sideContext?.onClose();
    if (openHelp) onHelpChange();
  }

  const helpButtonProps = {
    id: helpButtonId,
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': helpOpen,
    'aria-controls': helpOpen ? helpId : undefined,
    onClick: () => onHelpChange(helpOpen ? undefined : 'main'),
  };
  const dialogClassName = [s.dialog, appearance.dialog, (contextId || sidePanelVisible) && s.withPanels,
    sidePanelVisible && s.withSidePanel, sidePanelVisible && adjacentContext && s.withAdjacentContext].filter(Boolean).join(' ');
  const contextPanel = contextId ? {
    id: contextId, title: sideContext ? 'Описание' : 'Справка',
    content: sideContext?.content ?? (sideHelpOpen ? sidePanel?.help : help),
    bodyClassName: `${appearance.panel} ${s.contextPanel}`, onClose: closeContext,
  } : undefined;
  const panels = <>
    <DialogPanelMotion dialogRef={dialogRef} hidden={hidden}
      sideId={sidePanelVisible ? sidePanelId : undefined} contextId={contextId} />
    {sidePanel && (
      <DialogPanel key={sidePanel.id} id={sidePanel.id} title={sidePanel.title} panelRef={sidePanelRef}
        titleRef={sideTitleRef} hidden={!sidePanelVisible} busy={busy} onClose={sidePanel.onClose}
        closeLabel={`Закрыть панель «${sidePanel.title}»`}
        accessory={sidePanel.help ? (
          <HelpButton id={sideHelpButtonId} tone="blue" size="dialog" aria-label={`Справка: ${sidePanel.title}`}
            aria-haspopup="dialog" aria-expanded={sideHelpOpen} aria-controls={sideHelpOpen ? sideHelpId : undefined}
            onClick={() => {
              sideContext?.onClose();
              onHelpChange('side');
            }} />
        ) : null}>
        <DialogBody className={sidePanelBodyClassName(sidePanel)} active={sidePanelVisible}
          footer={sidePanel.footer}>{sidePanel.content}</DialogBody>
      </DialogPanel>
    )}
    {contextPanel && (
      <DialogPanel key={contextPanel.id} id={contextPanel.id} role="dialog" title={contextPanel.title}
        titleRef={contextTitleRef} closeLabel={sideContext ? 'Закрыть описание' : 'Закрыть справку'} onClose={closeContext}>
        <div ref={contextPanelRef} className={contextPanel.bodyClassName} tabIndex={0} data-dialog-scroll>
          {contextPanel.content}
        </div>
      </DialogPanel>
    )}
  </>;

  return { dialogClassName, dialogStyle, helpButtonProps, mainClassName: `${surfaceClassName} ${s.main}`, panels, contextId, contextTitleRef,
    sidePanelVisible, sideHelpOpen, adjacentContext, closeContext, contextPanel };
}

function DialogPanel({ id, title, role, panelRef, titleRef, hidden, busy, accessory, closeLabel, onClose, children }: {
  id: string;
  title: string;
  role?: 'dialog';
  panelRef?: RefObject<HTMLElement | null>;
  titleRef: RefObject<HTMLHeadingElement | null>;
  hidden?: boolean;
  busy?: boolean;
  accessory?: ReactNode;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <aside ref={panelRef} id={id} role={role} aria-labelledby={`${id}-title`}
      className={`${surfaceClassName} ${s.context}`} hidden={hidden} data-dialog-surface>
      <header data-dialog-drag-handle className={`${dialog.head} ${appearance.head}`}>
        <div className={appearance.caption}>
          <h2 id={`${id}-title`} ref={titleRef} className={dialog.title} tabIndex={-1}>{title}</h2>
          {accessory}
        </div>
        <button type="button" className={dialog.close} data-dialog-drag-ignore aria-label={closeLabel}
          disabled={busy} onClick={onClose}>
          <span aria-hidden="true">✕</span>
        </button>
      </header>
      {children}
      <DialogResizeHandle />
    </aside>
  );
}
