import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Chevron } from './Chevron';
import buttons from '../Button/Button.module.css';
import { FilterText } from './FilterDropdown';
import { observeDropdownPosition } from './observeDropdownPosition';
import dropdown from './Dropdown.module.css';
import s from './MenuButton.module.css';

type MenuItem = { key: string; label: string } & (
  | { href: string; newTab?: boolean }
  | { onSelect: () => void; description?: string; danger?: boolean }
);

type Props = {
  label: string;
  menuLabel?: string;
  items: readonly MenuItem[];
  className?: string;
  disabled?: boolean;
  busy?: boolean;
  align?: 'start' | 'center';
};

function navigateMenu(event: KeyboardEvent<HTMLDivElement>) {
  const menu = event.currentTarget;
  if (event.key === 'Tab') {
    menu.hidePopover();
    return;
  }
  const items = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'));
  if (!items.length) return;
  const current = items.findIndex(item => item === document.activeElement);
  let next: number;
  switch (event.key) {
    case 'ArrowDown': next = (current + 1) % items.length; break;
    case 'ArrowUp': next = (current + items.length - 1) % items.length; break;
    case 'Home': next = 0; break;
    case 'End': next = items.length - 1; break;
    default: return;
  }
  event.preventDefault();
  items[next].focus();
}

export function MenuButton({ label, menuLabel = label, items, className, disabled, busy, align = 'center' }: Props) {
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const focusLast = useRef(false);
  const [expanded, setExpanded] = useState(false);

  useLayoutEffect(() => {
    if (expanded && trigger.current && menu.current) return observeDropdownPosition(trigger.current, menu.current);
  }, [expanded]);

  useEffect(() => {
    if (disabled && menu.current?.matches(':popover-open')) menu.current.hidePopover();
  }, [disabled]);

  return <>
    <button type="button" ref={trigger} className={`${className ?? buttons.ghostButton} ${s.trigger}`} disabled={disabled || busy}
      aria-busy={busy} aria-haspopup="menu" aria-expanded={expanded} aria-controls={menuId} popoverTarget={menuId}
      onKeyDown={event => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        event.preventDefault();
        focusLast.current = event.key === 'ArrowUp';
        event.currentTarget.click();
      }}>
      {label}<Chevron direction="down" expanded={expanded} size={16} />
    </button>
    <div id={menuId} ref={menu} className={`${dropdown.filter} ${dropdown.options} ${s.menu}`}
      role="menu" aria-label={menuLabel} data-align={align} data-fade-overflow popover="auto"
      onKeyDown={navigateMenu} onToggle={event => {
        const open = event.newState === 'open';
        setExpanded(open);
        if (open) {
          const menu = event.currentTarget;
          const item = focusLast.current ? menu.lastElementChild : menu.firstElementChild;
          if (item instanceof HTMLElement) item.focus();
        }
        focusLast.current = false;
      }}>
      {items.map((item, index) => 'href' in item ? (
        <a key={item.key} className={dropdown.option} role="menuitem" tabIndex={-1}
          href={item.href} target={item.newTab ? '_blank' : undefined} rel={item.newTab ? 'noopener noreferrer' : undefined}
          onClick={() => menu.current?.hidePopover()}>
          <FilterText label={item.label} fadeOverflow />
        </a>
      ) : (
        <button key={item.key} type="button" role="menuitem" tabIndex={-1}
          className={item.danger ? `${dropdown.option} ${s.danger}` : dropdown.option}
          aria-label={item.description ? item.label : undefined}
          aria-describedby={item.description ? `${menuId}-hint-${index}` : undefined}
          disabled={disabled || busy} onClick={() => {
            menu.current?.hidePopover();
            item.onSelect();
          }}>
          {item.label}
          {item.description && <small id={`${menuId}-hint-${index}`}>{item.description}</small>}
        </button>
      ))}
    </div>
  </>;
}
