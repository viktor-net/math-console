import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEventHandler } from 'react';
import { Button } from './Button/Button';
import s from './SearchField.module.css';

const countFormat = new Intl.NumberFormat('ru-RU');

// Только видимые цифры меняются по кадрам. Диктор получает число из ответа сразу.
function AnimatedCount({ count, caption }: { count: number; caption: string }) {
  const [shown, setShown] = useState(count);
  const target = useRef(count);

  useLayoutEffect(() => {
    const previous = target.current;
    target.current = count;
    if (previous === count) return;

    // Новая порция продолжает движение с последнего кадра даже до окончания предыдущего перехода.
    const from = shown;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    if (!motion.matches || count < previous || count - from <= 1) {
      setShown(count);
      return;
    }

    const started = performance.now();
    let frame = requestAnimationFrame(advance);
    function advance(now: number) {
      const progress = Math.max(0, now - started) / 450;
      if (progress >= 1 || !motion.matches) {
        setShown(count);
        return;
      }
      setShown(Math.floor(count - (count - from) * (1 - progress) ** 2));
      frame = requestAnimationFrame(advance);
    }
    return () => cancelAnimationFrame(frame);
  }, [count]);

  const label = shown < count ? 'Уже найдено' : caption;
  return <>
    {label && <span aria-hidden="true">{label}</span>}
    <strong aria-hidden="true">{countFormat.format(shown)}</strong>
  </>;
}

export function SearchField({ id, placeholder, shortPlaceholder, label, query, onQuery, count, selectionTotal, matchingCount,
  countIsMinimum = false, countIsEstimate = false, minimumCountPrefix = '≥', animateCount = false,
  unknownCountLabel, searchState, searchDetail, onStop,
  disabled, onKeyDown, width, inlineCount = false, compact = false, fluid = false, loading = false,
  showCount = true }: {
  id?: string;
  placeholder: string;
  /** Короткая подсказка для поля, в котором полная не помещается. */
  shortPlaceholder?: string;
  label: string;
  /** Во время поиска сюда передают уже найденное число, null до первой порции. */
  count: number | null;
  selectionTotal?: number;
  /** Число показанных совпадений, если основной счётчик показывает выбранные элементы. */
  matchingCount?: number;
  countIsMinimum?: boolean;
  /** Оценка по статистике может быть как выше, так и ниже фактического числа. */
  countIsEstimate?: boolean;
  minimumCountPrefix?: string;
  /** Плавно показывает рост числа совпадений в рамках одного запроса. */
  animateCount?: boolean;
  /** Видимая подпись и сообщение для диктора, когда общее число записей неизвестно. */
  unknownCountLabel?: string;
  disabled?: boolean;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
  query: string;
  onQuery: (value: string) => void;
  /** Переопределяет стандартную ширину поля в пределах доступного места. */
  width?: string;
  inlineCount?: boolean;
  compact?: boolean;
  /** Поле занимает доступную ширину строки и сжимается вместе с ней, а не держит фиксированную ширину. */
  fluid?: boolean;
  /** В ожидании первого ответа прежнее число скрывается. */
  loading?: boolean;
  /** Состояние поиска с промежуточными результатами имеет приоритет над loading. */
  searchState?: 'running' | 'stopped' | 'error';
  /** Уточнение под полем, например проверенный период. */
  searchDetail?: string;
  onStop?: () => void;
  /** Скрывает счётчик визуально, оставляя сообщение о количестве для экранных дикторов. */
  showCount?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const [shortHint, setShortHint] = useState(false);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || !shortPlaceholder) return;
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return;
    const observer = new ResizeObserver(([entry]) => {
      // Шрифт подсказки может отличаться от шрифта вводимого текста.
      context.font = getComputedStyle(input, '::placeholder').font;
      setShortHint(context.measureText(placeholder).width > entry.contentRect.width);
    });
    observer.observe(input);
    return () => observer.disconnect();
  }, [placeholder, shortPlaceholder]);

  const searching = Boolean(query.trim());
  const running = searchState === 'running';
  const stopped = searchState === 'stopped';
  const waiting = searchState ? running && count === null : loading;
  const hasSelectionTotal = selectionTotal !== undefined;
  const animate = animateCount && showCount && searching && !waiting && (!searchState || running)
    && !hasSelectionTotal && !countIsMinimum && !countIsEstimate && count !== null;
  const formattedCount = count === null ? '—' : countFormat.format(count);
  const phase = running ? 'Идёт поиск' : stopped ? 'Поиск остановлен' : undefined;
  let caption = searching && !compact ? 'Найдено' : '';
  let value = formattedCount;
  let accessible = `${searching ? 'Найдено' : 'Всего'} ${formattedCount}`;
  let title: string | undefined;
  if (waiting) {
    accessible = 'Идёт поиск';
  } else if (searchState === 'error') {
    caption = '';
    value = 'Ошибка';
    accessible = 'Не удалось выполнить поиск';
  } else if (running || stopped) {
    caption = running ? 'Уже найдено' : count ? 'Не менее' : count === 0 ? 'Найдено' : '';
    accessible = count === null ? 'Поиск остановлен до первого результата' : `${phase}. ${caption} ${formattedCount}`;
  } else if (count === null) {
    caption = '';
    value = unknownCountLabel ?? '—';
    accessible = unknownCountLabel ?? 'Количество записей пока недоступно';
  } else if (hasSelectionTotal) {
    const total = countFormat.format(selectionTotal);
    caption = searching && matchingCount !== undefined ? `Показано ${countFormat.format(matchingCount)}` : '';
    value = `${formattedCount}/${total}`;
    accessible = `${caption && caption + '. '}Выбрано ${formattedCount} из ${total}`;
  } else if (countIsMinimum) {
    value = `${minimumCountPrefix}${formattedCount}`;
    accessible = `Не менее ${formattedCount}`;
  } else if (countIsEstimate) {
    value = `≈${formattedCount}`;
    accessible = `Около ${formattedCount}`;
    title = 'Оценка по статистике';
  }

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    // Диалог может выйти в верхний слой браузера за пределы области прокрутки страницы.
    const root = field.closest('dialog') ? null : field.closest('[data-scroll-main]');
    const observer = new IntersectionObserver(([entry]) => {
      field.toggleAttribute('data-visible', entry.isIntersecting);
    }, { root });
    observer.observe(field);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={[s.searchControl, fluid && s.fluid, inlineCount && s.inlineCount, hasSelectionTotal && s.selectionCount,
      (phase || searchDetail) && s.withDetail].filter(Boolean).join(' ')}>
      <div ref={fieldRef} className={[s.searchField, fluid && s.fluidField].filter(Boolean).join(' ')}
        data-compact={compact || undefined} style={!fluid && width ? { width } : undefined}>
        <input
          id={id}
          ref={inputRef}
          type="search"
          disabled={disabled}
          onKeyDown={onKeyDown}
          data-search-field=""
          aria-label={label}
          placeholder={shortHint && shortPlaceholder ? shortPlaceholder : placeholder}
          title={shortHint && shortPlaceholder && !query ? placeholder : undefined}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
        {query ? (
          <button type="button" className={s.searchClear} aria-label="Очистить поиск" disabled={disabled}
            onClick={() => { onQuery(''); inputRef.current?.focus(); }}>
            ✕
          </button>
        ) : null}
      </div>
      <span className={showCount ? s.searchCount : s.srOnly} role="status" aria-atomic="true"
        data-animated={animate || undefined}>
        {waiting ? <span className={s.waiting} aria-hidden="true">
          <span className={s.countLoading} />
          {searching && !compact && !running && 'Ищем…'}
        </span> : animate ? <AnimatedCount key={query} count={count} caption={caption} /> : <>
          {caption && <span aria-hidden="true">{caption}</span>}
          <strong className={searchState === 'error' ? s.error : count === null ? s.unknownCount : undefined}
            aria-hidden="true" title={title}>{value}</strong>
        </>}
        <span className={s.srOnly}>{accessible}</span>
      </span>
      {(phase || searchDetail) && <div className={s.detail}>
        <span>
          {running && !waiting && <span className={s.countLoading} aria-hidden="true" />}
          {phase && <strong>{phase}</strong>}{phase && searchDetail && ' · '}{searchDetail}
        </span>
        {running && onStop && <Button type="button" disabled={disabled}
          onClick={() => { onStop(); inputRef.current?.focus(); }}>Остановить</Button>}
      </div>}
    </div>
  );
}
