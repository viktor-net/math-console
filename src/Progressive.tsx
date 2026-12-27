import {
  Children,
  createContext,
  startTransition,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { flushSync } from 'react-dom'
import { bookMode } from './print/bookMode'
import s from './App.module.css'

const Parent = createContext<Dispatch<SetStateAction<number>> | null>(null)
const Printing = createContext(false)

type Props = { children: ReactNode; first?: number; batch?: number }

// Ключ у изменяемого списка задаёт владелец вкладки. При смене ключа React
// снимает старое задание, в том числе когда оно ещё ждёт свободного кадра.
export function Progressive({ children, first = 1, batch = 1 }: Props) {
  const parent = useContext(Parent)
  const printing = useContext(Printing)
  const [complete, finish] = useState(false)
  const [end, show] = useState(first)
  const [nested, setNested] = useState(0)
  // Сохраняем ссылки на элементы уже показанной части, в том числе формулы.
  const items = useMemo(() => Children.toArray(children), [children])
  const all = bookMode || printing || complete
  const more = !all && end < items.length
  const busy = !all && (more || nested > 0)

  // Сначала заканчиваем текущий раздел (например, строки таблицы),
  // затем переходим к следующему. Вложенные списки размонтируются вместе с ним.
  useLayoutEffect(() => {
    if (!parent || !busy) return
    parent((count) => count + 1)
    return () => parent((count) => count - 1)
  }, [parent, busy])

  useLayoutEffect(() => {
    if (!more || nested) return
    const frame = requestAnimationFrame(() => {
      startTransition(() => show(end + batch))
    })
    return () => cancelAnimationFrame(frame)
  }, [more, nested, end, batch])

  useLayoutEffect(() => {
    if (parent || !busy) return
    // Печать из меню браузера и Ctrl+P должны включать весь материал.
    const beforePrint = () => flushSync(() => finish(true))
    window.addEventListener('beforeprint', beforePrint)
    return () => window.removeEventListener('beforeprint', beforePrint)
  }, [parent, busy])

  return (
    <Parent value={setNested}>
      <Printing value={all}>
        {more ? items.slice(0, end) : items}
        {!parent && busy && (
          <span
            className={s.loading}
            role="progressbar"
            aria-label="Загрузка материала"
            aria-busy="true"
          />
        )}
      </Printing>
    </Parent>
  )
}
