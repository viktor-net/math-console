import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Dialog } from '@reon-iam/ui-kit/Dialog/Dialog'
import { HelpButton } from '@reon-iam/ui-kit/HelpButton/HelpButton'
import { modes, type Chapter, type Mode } from './chapters'
import type { Original } from './course/originals'
import { dialogTitles } from './dialogTabs'
import styles from './App.module.css'

function description(chapter: Chapter, tab: Mode | Original) {
  if (typeof tab !== 'string') {
    const text =
      tab.title === 'Лекция'
        ? 'Текст лекции преподавателя можно выделять и искать по словам.'
        : tab.title === 'Задание'
          ? 'Здесь приведены условия практической работы. Сверьте с ними исходные данные перед решением.'
          : 'В задачнике собраны примеры по функциональному анализу с решениями.'
    return `${text} Чтобы свериться с исходным PDF (${tab.pages} стр.), нажмите «Посмотреть оригинал».`
  }
  switch (tab) {
    case 'theory':
      return 'В конспекте собраны определения, формулы и примеры. Чтобы распечатать только конспект, выберите «Печать теории». В общий PDF по кнопке «Печать всей главы» входят и материалы преподавателя.'
    case 'sources':
      return (
        (chapter.n === 12
          ? 'Здесь можно прочитать лекцию преподавателя.'
          : chapter.n === 1
            ? 'Выберите лекцию, задание или задачник.'
            : 'Выберите лекцию или практическое задание.') +
        ' В оглавлении можно перейти к нужной теме. Кнопка «Посмотреть оригинал» открывает выбранный документ в новой вкладке.'
      )
    case 'solution':
      return 'Чтобы распечатать пошаговый разбор практической работы, выберите «Печать решения». Кнопка «Листы» ведёт к чистовым листам в конце разбора. Их можно открыть отдельно или вместе со всей главой.'
    case 'lab':
      return 'Меняйте параметры и следите за результатами. «Сброс» вернёт исходные значения, а «Код» покажет алгоритм. «Печать расчёта» выводит результат с выбранными параметрами. В PDF всей главы приведён расчёт с исходными значениями.'
  }
}

export function ChapterTabHelp({ chapter, tab }: { chapter: Chapter; tab: Mode | Original }) {
  const [open, setOpen] = useState(false)
  const label = typeof tab === 'string' ? modes[tab] : tab.title
  return (
    <>
      <HelpButton
        tone="blue"
        size="dialog"
        className={styles.tabHelp}
        aria-label={`Справка по вкладке «${label}»`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      />
      {open &&
        createPortal(
          <Dialog title={dialogTitles.guide} size="information" onClose={() => setOpen(false)}>
            <div className={styles.tabGuide}>
              <h3>{label}</h3>
              <p>{description(chapter, tab)}</p>
            </div>
          </Dialog>,
          document.body,
        )}
    </>
  )
}
