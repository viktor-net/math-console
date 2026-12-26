import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { InfoMarker } from '../InfoMarker/InfoMarker';
import { DialogLabel } from './DialogLabel';
import { DialogResizeHandle } from './DialogResizeHandle';
import { DialogTabResize } from './DialogTabResize';
import { useDialogSize, type DialogSize } from './dialogSize';
import { handleDialogTabKeys } from './handleDialogTabKeys';
import { useVisibleDialogTab } from './useVisibleDialogTab';
import s from './Dialog.module.css';
import appearance from './DialogAppearance.module.css';

export type DialogTab<Id extends string> = {
  id: Id;
  label: string;
  content: ReactNode;
  footer?: ReactNode;
  help: ReactNode;
  size?: DialogSize;
  href?: string;
};

type DialogProps<Id extends string> = {
  title: string;
  className?: string;
  closeButtonClassName?: string;
  headerAccessory?: ReactNode;
  onClose: () => void;
  busy?: boolean;
  size?: DialogSize;
  wrapTitle?: boolean;
} & (
  | { children: ReactNode; footer?: ReactNode; help?: ReactNode; tabs?: never }
  | { tabs: readonly DialogTab<Id>[]; activeTabId: Id; onTabChange: (id: Id) => void; children?: never; footer?: never; help?: never }
);

function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
}

export function Dialog<Id extends string>(props: DialogProps<Id>) {
  const { title, className, closeButtonClassName, headerAccessory, onClose, busy, size, tabs, wrapTitle } = props;
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const backdropPressed = useRef(false);
  const [openHelpId, setOpenHelpId] = useState<string>();
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<string>>(() => new Set());
  const activeTab = tabs ? tabs.find(tab => tab.id === props.activeTabId) ?? tabs[0] : undefined;
  const activeTabId = activeTab?.id;
  const helpId = activeTab ? `${id}-help-${activeTab.id}` : `${id}-help`;
  const help = activeTab ? activeTab.help : props.help;
  const dimensions = useDialogSize(dialogRef, size, activeTab?.size) as CSSProperties;

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const previousFocus = document.activeElement;
    const focusOptions = { preventScroll: true, focusVisible: previousFocus?.matches(':focus-visible') };
    dialog.showModal();
    dialog.querySelector<HTMLElement>('h2, [role="tab"][aria-selected="true"]')?.focus();
    return () => {
      dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus(focusOptions);
    };
  }, []);

  useVisibleDialogTab(tabListRef, activeTabId, props.tabs?.length);

  useEffect(() => {
    if (activeTabId === undefined) return;
    setOpenHelpId(undefined);
    setVisitedTabs(visited => visited.has(activeTabId) ? visited : new Set(visited).add(activeTabId));
  }, [activeTabId]);

  function close() {
    if (!busy) onClose();
  }

  function renderHelp(content: ReactNode, contentId: string) {
    return content ? <div id={contentId} className={s.help} hidden={openHelpId !== contentId}>{content}</div> : null;
  }

  const helpButton = help ? (
    <button type="button" className={activeTab ? s.helpButton + ' ' + s.tabHelp : s.helpButton}
      aria-label={activeTab ? 'Справка: ' + activeTab.label : 'Справка по окну'}
      aria-expanded={openHelpId === helpId} aria-controls={helpId}
      onClick={() => setOpenHelpId(open => open === helpId ? undefined : helpId)}><InfoMarker /></button>
  ) : null;

  return (
    <dialog ref={dialogRef} className={[s.dialog, appearance.dialog, appearance.surface, className].filter(Boolean).join(' ')} style={dimensions} data-dialog-surface
      closedby={busy ? 'none' : undefined}
      aria-labelledby={activeTab ? undefined : `${id}-title`} aria-label={activeTab ? title : undefined}
      onCancel={event => { event.preventDefault(); close(); }}
      onPointerDown={event => { backdropPressed.current = isBackdrop(event); }}
      onClick={event => {
        if (backdropPressed.current && isBackdrop(event)) close();
        backdropPressed.current = false;
      }}>
      <header className={`${s.head} ${appearance.head}`}>
        {props.tabs && activeTab ? (
          <>
            <div ref={tabListRef} className={appearance.tabs} role="tablist" aria-label={title}
              style={{ '--dialog-tab-count': props.tabs.length } as CSSProperties}>
              {props.tabs.map((tab, index) => {
                const selected = tab.id === activeTabId;
                const attributes = {
                  role: 'tab',
                  id: `${id}-tab-${tab.id}`,
                  className: tab.help ? `${appearance.tab} ${appearance.tabWithHelp}` : appearance.tab,
                  title: tab.label,
                  'aria-selected': selected,
                  'aria-controls': `${id}-panel-${tab.id}`,
                  tabIndex: selected ? 0 : -1,
                  onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
                    handleDialogTabKeys(event, index, props.tabs, id, activeTabId, busy, props.onTabChange);
                  },
                };
                const label = (
                  <>
                    <DialogLabel className={s.label} text={tab.label} />
                    {!selected && tab.help ? <span className={`${s.tabHint} ${appearance.tabHint}`}><InfoMarker /></span> : null}
                  </>
                );
                return (
                  <div className={appearance.tabSlot} key={tab.id} role="presentation" style={{ zIndex: selected ? 1 : -index }}>
                    {tab.href && (!busy || selected) ? (
                      <a {...attributes} href={tab.href} onClick={event => {
                        if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                        event.preventDefault();
                        if (!selected) props.onTabChange(tab.id);
                      }}>{label}</a>
                    ) : (
                      <button type="button" {...attributes} disabled={busy && !selected}
                        onClick={() => { if (!busy && !selected) props.onTabChange(tab.id); }}>
                        {label}
                      </button>
                    )}
                    {selected ? helpButton : null}
                  </div>
                );
              })}
            </div>
            {headerAccessory}
          </>
        ) : (
          <div className={appearance.caption}>
            <h2 id={`${id}-title`} className={s.title} tabIndex={-1}>
              {wrapTitle ? <span className={s.wrappedTitle}>{title}</span> : <DialogLabel className={s.label} text={title} />}
            </h2>
            {helpButton}
            {headerAccessory}
          </div>
        )}
        <button type="button" className={closeButtonClassName ? s.close + ' ' + closeButtonClassName : s.close}
          aria-label="Закрыть" disabled={busy} onClick={close}>
          <span aria-hidden="true">✕</span>
        </button>
      </header>
      {activeTab ? tabs?.map(tab => {
        const visited = tab.id === activeTabId || visitedTabs.has(tab.id);
        return <div className={s.tabPanel} key={tab.id} role="tabpanel" id={`${id}-panel-${tab.id}`}
          aria-labelledby={`${id}-tab-${tab.id}`} hidden={tab.id !== activeTabId}>
          <div className={appearance.panel} tabIndex={0} data-dialog-scroll>
            {renderHelp(tab.help, `${id}-help-${tab.id}`)}
            {visited ? tab.content : null}
          </div>
          {visited && tab.footer ? <footer className={s.footer}>{tab.footer}</footer> : null}
        </div>;
      }) : <>
        <div className={appearance.panel} data-dialog-scroll>
          {renderHelp(help, helpId)}
          {props.children}
        </div>
        {props.footer ? <footer className={s.footer}>{props.footer}</footer> : null}
      </>}
      <DialogResizeHandle />
      <DialogTabResize dialogRef={dialogRef} activeTabId={activeTabId} />
    </dialog>
  );
}
