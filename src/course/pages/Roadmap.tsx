import { SearchField } from '@reon-iam/ui-kit/SearchField'
import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { ShimmerHint } from '@reon-iam/ui-kit/ShimmerHint'
import { chapters, link } from '../../chapters'
import { useEffect, useState } from 'react'
import { Card, Grid, MaterialRow, Section } from '../components/Blocks'
import { M } from '../components/Tex'
import { MATERIAL_GROUPS, PROGRAM, EXTRA_MATERIALS, downloadPdf, openPdf } from '../materials'
import styles from './Roadmap.module.css'

import { selectTopics, topics as all } from '../exam'

const STORAGE = 'exam-progress-v1'

export default function Roadmap() {
  const [done, setDone] = useState<Record<string, boolean>>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE) ?? '{}')
      // Сохранённые решения пользователя важнее: снятая галочка остаётся снятой.
      return Object.fromEntries(all.map((t) => [t.id, stored?.[t.id] === true]))
    } catch {
      return {}
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(done))
    } catch {
      /* Хранилище отключено. */
    }
  }, [done])
  const [query, search] = useState('')
  const [filter, choose] = useState(0)
  const { visible, counts, doneCount } = selectTopics(done, query, filter)
  const count = counts[filter]
  const options = ['Все', 'Осталось', 'Освоено'].map((name, i) => ({
    key: String(i),
    label: name + ' ' + counts[i],
  }))
  const empty = query.trim()
    ? 'Нет совпадений. Измените запрос или выберите «Все».'
    : filter === 2
      ? 'Отметьте освоенные темы галочкой в списке «Все».'
      : 'Все темы программы отмечены как освоенные.'
  return (
    <>
      <section id="program" aria-label="Программа экзамена" data-section-title>
        <div className={styles.filters}>
          <div className={styles.search}>
            <SearchField
              label="Поиск по темам и лекциям"
              query={query}
              onQuery={search}
              count={counts[0]}
              showCount={false}
              placeholder="Поиск по темам и лекциям"
              fluid
            />
          </div>
          <SingleChoiceFilter
            groupLabel="Фильтр по освоению"
            triggerLabel={'Фильтр по освоению — ' + options[filter].label}
            label={options[filter].label}
            value={String(filter)}
            options={options}
            align="center"
            onChange={(value) => choose(Number(value))}
          />
        </div>
        <div className={styles.legendRow}>
          <div className={styles.legend}>
            <span className={styles.lgCovered}>В лекциях</span>
            <span className={styles.lgPartial}>Частично</span>
            <span className={styles.lgFuture}>В обзоре</span>
            <span className={styles.lgPlanned}>Специальная часть</span>
          </div>
          <div className={styles.progress}>
            <div className={styles.progressBar}>
              <div style={{ width: `${(doneCount / all.length) * 100}%` }} />
            </div>
            <ShimmerHint role="status" align="start">
              Освоено {doneCount} из {all.length} тем программы
            </ShimmerHint>
          </div>
        </div>
        <div className={styles.programHint} role="heading" aria-level={1}>
          <ShimmerHint align="start">Программа кандидатского экзамена состоит из 4 разделов</ShimmerHint>
        </div>
        <div className={styles.map}>
          {!count && <p role="status">{empty}</p>}
          {visible.map((s) => (
            <div key={s.n} className={styles.column}>
              <div className={styles.colHead}>
                <span className={styles.colTitle}>{s.title}</span>
                {s.note && <span className={styles.colNote}>{s.note}</span>}
              </div>
              {s.blocks.map((b) => (
                <div key={b.title} className={styles.block}>
                  <div className={styles.blockTitle}>{b.title}</div>
                  {b.topics.map((t) => {
                    // Раздел 4 — специальная часть: лекций по нему не будет, поэтому
                    // его темы помечаются серым независимо от привязки к занятиям.
                    const state =
                      s.n === 4
                        ? 'planned'
                        : !t.lesson
                          ? 'future'
                          : t.lesson.endsWith('+')
                            ? 'partial'
                            : 'covered'
                    return (
                      <div key={t.id} className={`${styles.topic} ${styles[state]}`}>
                        <input
                          id={`p-${t.id}`}
                          className={styles.topicBox}
                          type="checkbox"
                          checked={!!done[t.id]}
                          onChange={(e) => {
                            const checked = e.currentTarget.checked
                            setDone((d) => ({ ...d, [t.id]: checked }))
                          }}
                        />
                        <label htmlFor={`p-${t.id}`} className={styles.topicText}>
                          <span className={styles.mark} aria-hidden="true" />
                          <span>{t.text}</span>
                        </label>
                        {t.link && (
                          <a href={`#/${t.link}`} className={styles.topicLink} title="Открыть">
                            {t.lesson ? t.lesson.replace('+', '') : 'Обзор'}
                          </a>
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <Section
        title="Лекции, расчёты и чистовые листы"
        aside={
          <div className={styles.materialAside}>
            <MaterialRow
              inline
              title={PROGRAM.title}
              kind={PROGRAM.kind}
              size={PROGRAM.size}
              onOpen={() => openPdf(PROGRAM)}
              onDownload={() => downloadPdf(PROGRAM)}
              file={PROGRAM.file}
            />
            {EXTRA_MATERIALS.map((m) => (
              <MaterialRow
                key={m.file}
                inline
                title={m.title}
                kind={m.kind}
                size={m.size}
                onOpen={() => openPdf(m)}
                onDownload={() => downloadPdf(m)}
                file={m.file}
              />
            ))}
          </div>
        }
      >
        <div className={styles.materials}>
          {chapters.map((c) => (
            <div key={c.n} className={styles.materialGroup}>
              <div className={styles.materialGroupTitle}>
                {c.n}. {c.short}
              </div>
              <div className={styles.shortcuts}>
                <a href={link(c.n)}>Лекция</a>
                {c.n < 12 && <a href={link(c.n, 'solution')}>Решение</a>}
                {c.lab && <a href={link(c.n, 'lab')}>Расчёт</a>}
                {c.n < 12 && <a href={link(c.n, 'pdf')}>Листы PDF</a>}
              </div>
            </div>
          ))}
        </div>
        <h3 className={styles.originals}>Исходные лекции и задания в PDF</h3>
        <div className={styles.materials}>
          {MATERIAL_GROUPS.map((g) => (
            <div key={g.lesson} className={styles.materialGroup}>
              <div className={styles.materialGroupTitle}>{g.lesson}</div>
              {g.items.map((m) => (
                <MaterialRow
                  key={m.file}
                  title={m.title}
                  kind={m.kind}
                  size={m.size}
                  onOpen={() => openPdf(m)}
                  onDownload={() => downloadPdf(m)}
                  file={m.file}
                />
              ))}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Связи между темами">
        <div className={styles.flow}>
          {[
            ['Объект', 'теплопроводность, популяции, грунтовые воды…', 'var(--s3)'],
            ['Модель', 'УрЧП + начальные/граничные условия (Л2)', 'var(--s1)'],
            ['Пространство решений', 'функции как точки: C[a,b], L₂, нормы (Л1)', 'var(--s1)'],
            ['Дискретизация', 'разностная схема → большая СЛАУ (Р2)', 'var(--s2)'],
            ['Решение СЛАУ', 'Гаусс, прогонка, итерации (Л5)', 'var(--s2)'],
            ['Нелинейность', 'дихотомия, Ньютон, хорды, итерации (Л7)', 'var(--s2)'],
            ['Программа', 'OpenMP/MPI/GPU, разреженные форматы (Р4)', 'var(--s4)'],
            ['Проверка', 'верификация, валидация, статистика (Л4, Р4)', 'var(--s4)'],
          ].map(([t, d, c]) => (
            <div key={t} className={styles.flowStep} style={{ ['--fc' as string]: c }}>
              <b>{t}</b>
              <span>{d}</span>
            </div>
          ))}
        </div>
        <Grid min={280}>
          <Card title="Норма — везде" color="var(--s1)">
            <M>{'\\|x\\|'}</M> из Л1 — это и «размер» функции, и критерий остановки итераций в Л5 (
            <M>{'\\|x^{(k)}-x^{(k-1)}\\|<\\varepsilon'}</M>), и мера ошибки при верификации.
          </Card>
          <Card title="Собственные значения — везде" color="var(--thm)">
            Спектр оператора (Л1) определяет тип УрЧП (Л2: знаки собственных чисел квадратичной формы),
            сходимость итераций (Л5: <M>{'\\rho(\\alpha)<1'}</M>) и устойчивость схем (признак фон
            Неймана, Р2).
          </Card>
          <Card title="Полнота — гарантия сходимости" color="var(--s2)">
            Банахово пространство = «каждая последовательность Коши сходится». Если длины шагов
            ограничены членами сходящегося геометрического ряда, приближения образуют последовательность
            Коши. Одного уменьшения шагов недостаточно.
          </Card>
          <Card title="Статистика — проверка модели" color="var(--s3)">
            Модель сравнивают с экспериментом (валидация) при помощи статистических гипотез из Л4:
            случайно ли расхождение или модель неверна?
          </Card>
        </Grid>
      </Section>
    </>
  )
}
