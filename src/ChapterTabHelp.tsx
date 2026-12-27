import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Dialog } from '@reon-iam/ui-kit/Dialog/Dialog'
import { HelpButton } from '@reon-iam/ui-kit/HelpButton/HelpButton'
import type { Chapter, Mode } from './chapters'
import { Text } from './course/Lesson'
import { chapterGuides } from './course/chapterGuides'
import { M } from './course/components/Tex'
import { findNotation } from './course/notation/search'
import { chapterFiles, type Original } from './course/originals'
import type { ReviewChapter } from './course/reviews'
import { reviewGuides } from './course/reviewSources'
import { exercises } from './course/reviewTasks'
import { modes } from './dialogTabs'
import { prose } from './prose'
import styles from './App.module.css'

type Props = { chapter: Chapter; tab: Mode | Original }

function documentHint(n: number, title: string) {
  const guide = chapterGuides[n]
  switch (title) {
    case 'Лекция':
      return guide.lecture
    case 'Задание':
      return guide.assignment!
    default:
      return 'В задачнике 51 задача с краткими решениями. В оглавлении выберите группу по номерам. Например, задачи 8–11 посвящены расстоянию и полноте, а 16–19 — операторам и их нормам.'
  }
}

function Documents({ chapter, file }: { chapter: Chapter; file?: Original }) {
  const files = file ? [file] : chapterFiles(chapter.n)
  return prose(
    <>
      <h3>{chapter.title}</h3>
      {files.map(({ title, pages }) => (
        <section key={title}>
          <h4>
            {title} <span>· {pages} стр.</span>
          </h4>
          <p>
            <Text value={documentHint(chapter.n, title)} />
          </p>
        </section>
      ))}
      <p>
        {files.length > 1 && 'Выберите документ в верхней части страницы. '}В «Содержании» можно перейти
        к разделу, а по Ctrl+F найти слово в тексте. Кнопка «Посмотреть оригинал» откроет PDF выбранного
        документа в новой вкладке.
      </p>
    </>,
  )
}

function Guide({ chapter, tab }: Props) {
  if (typeof tab !== 'string') return <Documents chapter={chapter} file={tab} />
  const guide = chapterGuides[chapter.n]
  switch (tab) {
    case 'theory':
      return prose(
        <>
          <h3>{guide.question}</h3>
          <p>
            <Text value={guide.explanation} />
          </p>
          <section>
            <h4>Как работать с конспектом</h4>
            <p>
              Выберите тему в «Содержании». Чтобы перенести формулу в свои записи, нажмите значок
              копирования слева от неё. Можно также выделить абзац целиком и нажать Ctrl+C.
            </p>
          </section>
          <p>
            «Печать теории» откроет окно печати конспекта. В PDF по кнопке «Печать всей главы» входит
            также оригинал лекции преподавателя.
          </p>
        </>,
      )
    case 'sources':
      return <Documents chapter={chapter} />
    case 'solution':
      return prose(
        <>
          <h3>Как проверить решение работы № {chapter.n}</h3>
          <p>
            <Text value={guide.check!} />
          </p>
          {chapter.note && <p>{chapter.note}</p>}
          <section>
            <h4>Разбор и чистовые листы</h4>
            <p>
              {chapter.n === 1
                ? 'Для первой работы задание общее.'
                : 'В разборе использованы данные варианта 2.'}{' '}
              Для печати хода решения с пояснениями выберите «Печать решения».
            </p>
          </section>
          <p>
            «Листы» перенесут к чистовику в конце разбора. Там можно выделить текст или открыть отдельный
            PDF по кнопке «Посмотреть оригинал».
          </p>
        </>,
      )
    case 'notation': {
      const entry = findNotation(guide.query, '', chapter.n)[0]?.rows[0]
      return prose(
        <>
          <h3>Обозначения главы {chapter.n}</h3>
          <p>
            Введите в поле поиска символ, его название или фрагмент кода. В таблице можно узнать, как
            читается запись, что она означает и как её используют в вычислениях.
          </p>
          {entry && (
            <section>
              <h4>Пример поиска по запросу «{guide.query}»</h4>
              <p>
                <M>{entry[0]}</M> — {entry[1]}.
              </p>
              <p>{entry[2]}</p>
            </section>
          )}
          <p>
            Чтобы сравнить значения одного знака в разных главах, откройте «Словарь нотации» и выберите
            «Весь словарь». Для букв важны регистр и положение индекса.
          </p>
        </>,
      )
    }
    case 'code':
      return prose(
        <>
          <h3>Как проверить алгоритм на примере</h3>
          <p>
            Откройте «Модуль» и выберите функцию в списке «Файл целиком». Номера строк совпадают с
            номерами в исходном файле {chapter.lab?.file}.ts.
          </p>
          <p>{guide.experiment?.code}</p>
          <section>
            <h4>Файлы для запуска</h4>
            <p>
              Сохраните модуль и файл common.ts из вкладки «Общие» в одной папке. Ссылка «Скачать»
              сохраняет весь файл, даже если на экране одна функция.
            </p>
          </section>
          <p>
            Вкладка «Пример» показывает данные с фиксированными параметрами. Если вы меняли параметры в
            «Расчёте», при возвращении к нему они сохранятся.
          </p>
        </>,
      )
    case 'lab':
      return prose(
        <>
          <h3>{guide.experiment!.title}</h3>
          <p>
            <Text value={guide.experiment!.text} />
          </p>
          <section>
            <h4>Как повторить расчёт</h4>
            <p>
              «Сброс» вернёт исходные параметры. На вкладке «Код» можно посмотреть алгоритм и выбрать
              отдельную функцию. На вкладке «Пример» приведены контрольные данные, которые не зависят от
              настроек на странице.
            </p>
          </section>
          <p>
            Чтобы сохранить результат с выбранными параметрами, нажмите «Печать расчёта» и выберите
            сохранение в PDF. В PDF всей главы приведён расчёт с исходными значениями.
          </p>
        </>,
      )
  }
}

function ReviewGuide({ chapter, tab }: { chapter: ReviewChapter; tab: Props['tab'] }) {
  const guide = reviewGuides[chapter.key]
  const first = exercises[chapter.topics[0]]
  if (typeof tab !== 'string' || tab === 'sources') {
    return (
      <>
        <h3>Материалы к главе «{chapter.title}»</h3>
        {(typeof tab === 'string' || tab.file === 'program.pdf') && (
          <p>
            В «Программе» собраны темы раздела {chapter.section} и ссылки на связанные лекции. Название
            темы ведёт к её разбору.
          </p>
        )}
        {(typeof tab === 'string' || tab.file === 'questions.pdf') && (
          <p>Во «Вопросах» приведены номера из экзаменационного перечня и книги из списка литературы.</p>
        )}
        <p>«Посмотреть оригинал» открывает выбранный документ целиком в новой вкладке.</p>
      </>
    )
  }
  if (tab === 'solution')
    return (
      <>
        <h3>Как проверить решение</h3>
        <p>
          В главе собраны учебные задачи по программе экзамена. Например, в задаче «{first.title}»
          результат можно проверить следующим образом.
        </p>
        <p>
          <Text value={first.check} />
        </p>
        <p>
          «Листы» ведут к чистовым страницам А4 в конце разбора. «Печать решения» печатает ход решения с
          проверками без повторения листов.
        </p>
      </>
    )
  if (tab === 'notation')
    return (
      <>
        <h3>Обозначения главы «{chapter.title}»</h3>
        <p>
          Для поиска введите символ или слово, например «{guide.query}». Словарь показывает чтение
          записи, её смысл и примеры вычислений.
        </p>
        <p>По ссылке «Общие обозначения» можно открыть словарь всего курса.</p>
      </>
    )
  return (
    <>
      <h3>{guide.focus}</h3>
      <p>
        Выберите тему в содержании слева. Для самопроверки откройте «Решение». Задачи расположены в
        порядке тем программы на вкладке «Материалы».
      </p>
      <p>
        «Печать теории» печатает конспект. «Печать всей главы» открывает PDF со всеми разделами и листами
        А4.
      </p>
    </>
  )
}

export function ChapterTabHelp({
  chapter,
  tab,
}: {
  chapter: Chapter | ReviewChapter
  tab: Props['tab']
}) {
  const [open, setOpen] = useState(false)
  const label = typeof tab === 'string' ? modes[tab] : tab.title
  return (
    <>
      <HelpButton
        tone="blue"
        size="dialog"
        className={styles.tabHelp}
        aria-label={`О вкладке «${label}»`}
        title={`О вкладке «${label}»`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      />
      {open &&
        createPortal(
          <Dialog
            title={label}
            size={{ width: '560px', maxHeight: '90dvh' }}
            onClose={() => setOpen(false)}
          >
            <div className={styles.tabGuide}>
              {'n' in chapter ? (
                <Guide chapter={chapter} tab={tab} />
              ) : (
                <ReviewGuide chapter={chapter} tab={tab} />
              )}
            </div>
          </Dialog>,
          document.body,
        )}
    </>
  )
}
