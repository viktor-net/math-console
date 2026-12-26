import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../Icon';
import { Chevron } from './Chevron';
import { Disclosure } from './Disclosure';
import s from './Dropdown.module.css';

interface FilterPanelProps {
  align?: 'start' | 'center' | 'end';
  placement?: 'auto' | 'top' | 'bottom';
  /** По умолчанию панель открывается в верхнем слое браузера. */
  floating?: boolean;
  /** Сдвигает обычную панель внутрь рабочей области у края экрана. */
  constrainToViewport?: boolean;
}

interface FilterProps extends FilterPanelProps {
  label: string;
  labelClassName?: string;
  groupLabel: string;
  triggerLabel?: string;
  triggerDescriptionId?: string;
  disabled?: boolean;
  fadeOverflow?: boolean;
}

interface FilterDropdownProps extends FilterProps {
  appearance?: 'text';
  /** Предельная ширина подписи в единицах ch. */
  reserve?: number;
}

interface FilterOption<T extends string> {
  key: T;
  label: string;
  labelClassName?: string;
}

interface FilterOptionGroup<T extends string> {
  key: string;
  label: string;
  options: readonly FilterOption<T>[];
}

function useOverflowFade<T extends HTMLElement>(label: string, fadeOverflow?: boolean) {
  const textRef = useRef<T>(null);

  useLayoutEffect(() => {
    const text = textRef.current;
    if (!fadeOverflow || !text) return;
    const measure = () => text.toggleAttribute('data-overflow', text.scrollWidth > text.clientWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(text);
    measure();
    return () => {
      observer.disconnect();
      text.removeAttribute('data-overflow');
    };
  }, [fadeOverflow, label]);

  return textRef;
}

export function FilterText({ label, className, reserve, fadeOverflow }: {
  label: string; className?: string; reserve?: number; fadeOverflow?: boolean;
}) {
  const textRef = useOverflowFade<HTMLSpanElement>(label, fadeOverflow);
  return (
    <span ref={textRef} title={label} className={reserve === undefined ? className : [s.labelText, className].filter(Boolean).join(' ')}
      style={reserve === undefined ? undefined : { maxWidth: `${reserve}ch` }}>
      {label}
    </span>
  );
}

export function SingleChoiceFilter<T extends string>({ options, groups, name, value, onChange, draftInitial, fadeOverflow = true, ...dropdown }: FilterDropdownProps & {
  options: readonly FilterOption<T>[];
  groups?: readonly FilterOptionGroup<T>[];
  name?: string;
  /** Исходное значение для восстановления выбора в черновике формы. */
  draftInitial?: string;
  value: T | undefined;
  onChange: (value: T) => void;
}) {
  const draftOptions = draftInitial === undefined ? undefined
    : groups ? [...options, ...groups.flatMap(group => group.options)] : options;
  return (
    <FilterDropdown {...dropdown} fadeOverflow={fadeOverflow}>
      {close => {
        const renderOption = (option: FilterOption<T>) => (
          <button key={option.key} type="button" className={s.option} aria-pressed={option.key === value}
            disabled={dropdown.disabled} onClick={() => { close(); onChange(option.key); }}>
            <FilterText label={option.label} className={option.labelClassName} fadeOverflow={fadeOverflow} />
            <Icon name="check" size={14} />
          </button>
        );

        return (
          <>
            {options.map(renderOption)}
            {groups?.map(group => (
              <div key={group.key} className={s.optionGroup} role="group" aria-label={group.label}>
                <span className={s.optionGroupLabel} aria-hidden="true">{group.label}</span>
                {group.options.map(renderOption)}
              </div>
            ))}
            {name && value !== undefined && <input type="hidden" name={name} value={value} disabled={dropdown.disabled} />}
            {draftOptions && (
              <select hidden data-draft-field={name ?? dropdown.groupLabel} data-draft-initial={draftInitial}
                value={value ?? ''} disabled={dropdown.disabled} onChange={event => {
                  const option = draftOptions.find(item => item.key === event.currentTarget.value);
                  if (option) onChange(option.key);
                }}>
                {value === undefined && <option value="" />}
                {draftOptions.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
              </select>
            )}
          </>
        );
      }}
    </FilterDropdown>
  );
}

type SingleChoiceFieldProps<T extends string> = {
  label: string;
  value: T | undefined;
  options: readonly FilterOption<T>[];
  placeholder?: string;
  hint?: string;
  descriptionId?: string;
  groupLabel?: string;
} & ({ disabled?: boolean; onChange: (value: T) => void } | { disabled: true; onChange?: never });

export function SingleChoiceField<T extends string>({
  label, value, options, placeholder, hint, descriptionId, groupLabel = label, disabled, onChange,
}: SingleChoiceFieldProps<T>) {
  const hintId = useId();
  const description = [descriptionId, hint && hintId].filter(Boolean).join(' ') || undefined;
  const text = options.find(option => option.key === value)?.label ?? placeholder ?? value ?? '';
  return (
    <div className={s.choiceField}>
      <span className={s.choiceCaption}>{label}</span>
      <SingleChoiceFilter label={text} groupLabel={groupLabel} triggerLabel={text ? `${groupLabel} — ${text}` : groupLabel}
        triggerDescriptionId={description} reserve={36} options={options} value={value} disabled={disabled}
        onChange={next => { if (next !== value) onChange?.(next); }} />
      {hint && <span id={hintId} className={s.choiceHint}>{hint}</span>}
    </div>
  );
}

export function MultiChoiceFilter<T extends string>({ options, values, onChange, fadeOverflow = true, ...dropdown }: FilterDropdownProps & {
  options: readonly FilterOption<T>[];
  values: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <FilterDropdown {...dropdown} fadeOverflow={fadeOverflow}>
      {options.map(option => (
        <label key={option.key} className={s.option}>
          <FilterText label={option.label} className={option.labelClassName} fadeOverflow={fadeOverflow} />
          <input type="checkbox" checked={values.includes(option.key)} disabled={dropdown.disabled}
            onChange={() => onChange(option.key)} />
        </label>
      ))}
    </FilterDropdown>
  );
}

/** Ввод сужает список. Фильтр меняется только при выборе пункта. */
export function SearchableChoiceFilter<T extends string>({ label, labelClassName, groupLabel, triggerLabel, fadeOverflow,
  triggerDescriptionId, align = 'start', placement, floating, constrainToViewport, disabled, options, groups = [], value, onChange, matches }:
  FilterProps & {
    options: readonly FilterOption<T>[];
    groups?: readonly FilterOptionGroup<T>[];
    value: T;
    onChange: (value: T) => void;
    /** По умолчанию поиск идёт по началу ключа или подписи без учёта регистра. Обработчик получает исходный ввод. */
    matches?: (key: T, query: string, label: string) => boolean;
  }) {
  const listId = useId();
  const trigger = useRef<HTMLLabelElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const activeOption = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const open = query !== null;
  const inputRef = useOverflowFade<HTMLInputElement>(label, fadeOverflow && !open);
  const input = query ?? '';
  const prefix = input.trim().toLowerCase();
  function filter(items: readonly FilterOption<T>[]) {
    if (!prefix) return items;
    return items.filter(({ key, label }) => matches ? matches(key, input, label)
      : key.toLowerCase().startsWith(prefix) || label.toLowerCase().startsWith(prefix));
  }

  // Индексы клавиатурной навигации относятся только к пунктам, без заголовков групп.
  const topOptions = filter(options);
  const visible = [...topOptions];
  const visibleGroups = groups.map(group => {
    const items = filter(group.options);
    const offset = visible.length;
    visible.push(...items);
    return { ...group, options: items, offset };
  }).filter(group => group.options.length > 0);
  const active = visible[index];

  function show() {
    if (open || disabled) return;
    setQuery('');
    setIndex(Math.max(0, visible.findIndex(option => option.key === value)));
  }

  function choose(key: T) {
    setQuery(null);
    onChange(key);
  }

  useEffect(() => {
    if (disabled) setQuery(null);
  }, [disabled]);

  useLayoutEffect(() => {
    if (!open || !trigger.current || !menu.current) return;
    // Щелчок для перемещения каретки не должен закрывать список и сбрасывать ввод.
    return showFilterPanel(trigger.current, menu.current, { align, placement, floating, constrainToViewport, popover: 'manual' },
      () => setQuery(null));
  }, [open, align, placement, floating, constrainToViewport]);

  useLayoutEffect(() => {
    if (!open || !menu.current) return;
    if (index === 0) menu.current.scrollTop = 0;
    else activeOption.current?.scrollIntoView({ block: 'nearest' });
  }, [open, index, active, query]);

  function renderOption(option: FilterOption<T>, i: number) {
    return (
      <div key={option.key} id={`${listId}-${i}`} role="option" className={s.option} data-active={index === i || undefined}
        ref={index === i ? activeOption : undefined} aria-selected={value === option.key} onClick={() => choose(option.key)}>
        <FilterText label={option.label} className={option.labelClassName} />
        <Icon name="check" size={14} />
      </div>
    );
  }

  return (
    <div className={s.filter} data-align={align} data-fade-overflow={fadeOverflow || undefined}>
      <label className={s.trigger} ref={trigger} aria-disabled={disabled || undefined}>
        <Chevron direction="down" expanded={open} />
        <input ref={inputRef} role="combobox" aria-label={triggerLabel ?? groupLabel} aria-describedby={triggerDescriptionId}
          aria-autocomplete="list" aria-expanded={open} aria-controls={open ? listId : undefined}
          aria-activedescendant={open && active ? `${listId}-${index}` : undefined}
          autoComplete="off" disabled={disabled} title={open ? undefined : label} className={query ? undefined : labelClassName}
          value={query ?? label} placeholder={label} size={Math.min(label.length, 30)} onFocus={show} onClick={show}
          onBlur={() => setQuery(null)} onChange={event => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              if (!open) show();
              else if (visible.length) setIndex((index + (event.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length);
            } else if (event.key === 'Enter') {
              event.preventDefault();
              if (!open) show();
              else if (active) choose(active.key);
            } else if (event.key === 'Escape' && open) {
              event.preventDefault();
              event.stopPropagation();
              setQuery(null);
            } else if (!open && event.key.length === 1) {
              event.currentTarget.select();
            }
          }} />
      </label>
      {open && <div id={listId} ref={menu} className={s.options} role="listbox" aria-label={groupLabel}
        onMouseDown={event => event.preventDefault()}>
        {topOptions.map(renderOption)}
        {visibleGroups.map(group => (
          <div key={group.key} className={s.optionGroup} role="group" aria-label={group.label}>
            <span className={s.optionGroupLabel} aria-hidden="true">{group.label}</span>
            {group.options.map((option, i) => renderOption(option, group.offset + i))}
          </div>
        ))}
        {!visible.length && <span className={s.optionGroupLabel} role="status">Ничего не найдено</span>}
      </div>}
    </div>
  );
}

function FilterDropdown({ label, labelClassName, groupLabel, triggerLabel, triggerDescriptionId, align = 'start', placement = 'auto', floating = true, constrainToViewport = true, disabled = false, appearance, reserve = 30, fadeOverflow, children }:
  FilterDropdownProps & { children: ReactNode | ((close: () => void) => ReactNode) }) {
  const details = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const options = useRef<HTMLDivElement>(null);
  const openOnTriggerPress = useRef(false);

  useEffect(() => {
    if (disabled && details.current) details.current.open = false;
  }, [disabled]);

  useLayoutEffect(() => {
    const filter = details.current;
    const anchor = trigger.current;
    const menu = options.current;
    if (!filter || !anchor || !menu) return;

    let hide: (() => void) | undefined;
    const togglePanel = () => {
      if (filter.open) {
        hide ??= showFilterPanel(anchor, menu, { align, placement, floating, constrainToViewport },
          () => { filter.open = false; });
      } else {
        hide?.();
        hide = undefined;
      }
    };

    filter.addEventListener('toggle', togglePanel);
    togglePanel();
    return () => {
      filter.removeEventListener('toggle', togglePanel);
      hide?.();
    };
  }, [align, placement, floating, constrainToViewport]);

  function close() {
    trigger.current?.focus({ preventScroll: true });
    if (details.current) details.current.open = false;
  }

  const textTrigger = appearance === 'text';
  return (
    <Disclosure className={s.filter} ref={details} data-align={align} data-fade-overflow={fadeOverflow || undefined} onKeyDown={event => {
      if (event.key === 'Escape' && event.currentTarget.open && !options.current?.popover) {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    }} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }} chevron={textTrigger ? false : 'down'}
      summary={label && <FilterText label={label} className={labelClassName} reserve={reserve} fadeOverflow={fadeOverflow} />}
      summaryProps={{
        className: textTrigger ? s.textTrigger : s.trigger,
        ref: trigger, 'aria-label': triggerLabel, 'aria-describedby': triggerDescriptionId,
        'aria-disabled': disabled || undefined,
        onPointerDown: () => { openOnTriggerPress.current = details.current?.open ?? false; },
        onClick: event => {
          // Браузер может закрыть панель между нажатием указателя и click по summary.
          if (disabled || (event.detail > 0 && openOnTriggerPress.current && !details.current?.open)) {
            event.preventDefault();
          }
          openOnTriggerPress.current = false;
        },
      }}>
      <div className={s.options} ref={options} role="group" aria-label={groupLabel}>
        {typeof children === 'function' ? children(close) : children}
      </div>
    </Disclosure>
  );
}

function showFilterPanel(anchor: HTMLElement, menu: HTMLElement,
  { align, placement = 'auto', floating = true, constrainToViewport = true, popover = 'auto' }:
    FilterPanelProps & { popover?: 'auto' | 'manual' }, dismiss: () => void) {
  const usePopover = floating && typeof menu.showPopover === 'function';
  if (usePopover) {
    menu.popover = popover;
    (menu.showPopover as (options: { source: HTMLElement }) => void)({ source: anchor });
  }

  // Панель остаётся в рабочей области, в том числе рядом с боковой навигацией.
  const viewport = document.documentElement;
  const boundary = constrainToViewport ? anchor.closest('dialog, main') ?? viewport : viewport;
  const visibleArea = window.visualViewport;
  const positionMenu = () => {
    const gap = 6;
    const anchorBounds = anchor.getBoundingClientRect();
    const viewportTop = visibleArea?.offsetTop ?? 0;
    const viewportBottom = viewportTop + (visibleArea?.height ?? viewport.clientHeight);
    const below = viewportBottom - anchorBounds.bottom - gap;
    const above = anchorBounds.top - viewportTop - gap;
    const firstOption = menu.querySelector('[role="option"]') ?? menu.firstElementChild;
    const optionHeight = firstOption?.getBoundingClientRect().height ?? 0;
    const minimumHeight = optionHeight + 10;
    const openAbove = placement === 'top' || (placement === 'auto' && below < minimumHeight && above > below);
    menu.style.setProperty('--filter-available-height', `${Math.max(0, openAbove ? above : below)}px`);
    menu.toggleAttribute('data-above', openAbove);
    if (!usePopover && !constrainToViewport) return;

    const bounds = boundary.getBoundingClientRect();
    const left = Math.max(0, bounds.left) + 12;
    const right = Math.min(viewport.clientWidth, bounds.right) - 12;
    menu.style.setProperty('--filter-available-width', `${Math.max(0, right - left)}px`);
    menu.style.setProperty('--filter-trigger-width', `${anchorBounds.width}px`);

    const { width, height } = menu.getBoundingClientRect();
    const alignedLeft = align === 'end' ? anchorBounds.right - width
      : align === 'center' ? anchorBounds.left + (anchorBounds.width - width) / 2 : anchorBounds.left;
    const clampedLeft = Math.max(left, Math.min(alignedLeft, right - width));
    if (usePopover) {
      menu.style.left = `${clampedLeft}px`;
      menu.style.top = `${openAbove ? anchorBounds.top - gap - height : anchorBounds.bottom + gap}px`;
      return;
    }
    menu.style.setProperty('--filter-offset', `${clampedLeft - alignedLeft}px`);
  };

  const observer = new ResizeObserver(positionMenu);
  const closeOutside = (event: PointerEvent) => {
    if (event.target instanceof Node && !anchor.parentElement?.contains(event.target)) dismiss();
  };

  const syncPopover = (event: ToggleEvent) => {
    if (event.newState === 'closed') dismiss();
  };

  positionMenu();
  observer.observe(boundary);
  observer.observe(anchor);
  observer.observe(menu);
  window.addEventListener('resize', positionMenu);
  window.addEventListener('scroll', positionMenu, { capture: true, passive: true });
  visibleArea?.addEventListener('resize', positionMenu);
  visibleArea?.addEventListener('scroll', positionMenu, { passive: true });
  if (!usePopover || popover === 'manual') document.addEventListener('pointerdown', closeOutside);
  menu.addEventListener('beforetoggle', syncPopover);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', positionMenu);
    window.removeEventListener('scroll', positionMenu, true);
    visibleArea?.removeEventListener('resize', positionMenu);
    visibleArea?.removeEventListener('scroll', positionMenu);
    document.removeEventListener('pointerdown', closeOutside);
    menu.removeEventListener('beforetoggle', syncPopover);
    if (usePopover) menu.removeAttribute('popover');
    for (const property of ['--filter-available-height', '--filter-available-width', '--filter-trigger-width',
      '--filter-offset', 'left', 'top']) menu.style.removeProperty(property);
  };
}
