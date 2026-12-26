import { useState } from 'react'
import { SearchField } from '@reon-iam/ui-kit/SearchField'
import { ShimmerHint } from '@reon-iam/ui-kit/ShimmerHint'
import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { Check } from 'lucide-react'
import { chapters, link } from '../../chapters'
import { Card, Grid, MaterialRow, Section } from '../components/Blocks'
import { M } from '../components/Tex'
import { exam, selectTopics, type Coverage, type ExamTopic } from '../exam'
import { GENERAL_MATERIALS } from '../materials'
import styles from './Roadmap.module.css'

const labels = {
  covered: 'В лекциях',
  partial: 'Частично',
  review: 'В обзоре',
  special: 'Специальная часть',
}
const options = [
  { key: '0', label: 'Все разделы' },
  ...exam.map((s) => ({
    key: String(s.n),
    label: `${s.n}. ${s.title}`,
    labelClassName: styles.sectionOption,
  })),
]

function Mark({ state, inLegend = false }: { state: Coverage; inLegend?: boolean }) {
  return (
    <span className={`${styles.mark} ${styles[state]}`} aria-hidden="true">
      {!inLegend && (state === 'covered' || state === 'partial') && (
        <Check size={11} strokeWidth={3.5} />
      )}
    </span>
  )
}

function TopicList({ items }: { items: ExamTopic[] }) {
  return (
    <ul className={styles.topics}>
      {items.map((t) => (
        <li key={t.id}>
          <a
            href={t.lesson ? link(t.lesson) : `#/exam/${t.review}`}
            title={t.lesson ? `Открыть лекцию ${t.lesson}` : 'Открыть тему в обзоре'}
            aria-label={`${t.text}. ${labels[t.coverage]}${t.lesson ? ', лекция ' + t.lesson : ''}`}
          >
            <Mark state={t.coverage} />
            <span className={styles.topicText}>{t.text}</span>
            {t.lesson && <span className={styles.topicLink}>Л{t.lesson}</span>}
          </a>
        </li>
      ))}
    </ul>
  )
}

export default function Roadmap() {
  const [query, search] = useState('')
  const [section, select] = useState('0')
  const { sections, count } = selectTopics(chapters, query, Number(section))
  const filter = options[Number(section)].label
  return (
    <>
      <section
        id="program"
        className={styles.program}
        aria-label="Карта кандидатского минимума"
        data-section-title
      >
        <div className={styles.toolbar}>
          <div className={styles.legend}>
            {(Object.keys(labels) as Coverage[]).map((state) => (
              <span key={state}>
                <Mark state={state} inLegend />
                {labels[state]}
              </span>
            ))}
          </div>
          <div className={styles.filters}>
            <SingleChoiceFilter
              groupLabel="Раздел программы экзамена"
              triggerLabel={'Раздел программы экзамена — ' + filter}
              label={section === '0' ? filter : 'Раздел ' + section}
              value={section}
              options={options}
              onChange={select}
            />
            <div className={styles.searchGroup}>
              <div className={styles.search}>
                <SearchField
                  label="Поиск по темам и лекциям"
                  query={query}
                  onQuery={search}
                  count={count}
                  showCount={false}
                  placeholder="Поиск по темам и лекциям"
                  shortPlaceholder="Поиск тем"
                  fluid
                />
              </div>
              <span className={styles.count} aria-hidden="true">
                {count}
              </span>
            </div>
          </div>
          <div className={styles.materials}>
            <MaterialRow items={GENERAL_MATERIALS} />
          </div>
        </div>
        <div className={styles.programHint}>
          <ShimmerHint align="start">
            Программа кандидатского экзамена состоит из {exam.length} разделов
          </ShimmerHint>
        </div>
        {!count && <p role="status">Совпадений нет. Измените запрос или выберите «Все разделы».</p>}
        <div className={styles.map}>
          {sections.map((s) => (
            <section key={s.n} className={styles.column}>
              <h3>{s.title}</h3>
              {s.n === 4 && (
                <p className={styles.note}>Специальная часть экзамена. Темы разобраны в обзоре.</p>
              )}
              {s.blocks.map((block) => (
                <div key={block.title} className={styles.block}>
                  <h4>{block.title}</h4>
                  <TopicList items={block.topics} />
                </div>
              ))}
            </section>
          ))}
        </div>
      </section>

      <Section title="Связи между темами">
        <div className={styles.flow}>
          {[
            ['Объект', 'теплопроводность, популяции, грунтовые воды…', 'var(--s3)'],
            ['Модель', 'УрЧП + начальные/граничные условия (Л2)', 'var(--s1)'],
            ['Пространство решений', 'функции как точки: C[a,b], L₂, нормы (Л1)', 'var(--s1)'],
            ['Дискретизация', 'СЛАУ для разностной схемы (Р2)', 'var(--s2)'],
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
