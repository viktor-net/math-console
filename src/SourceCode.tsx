import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { Tabs } from './Controls'
import { CodeBlock } from './CodeBlock'
import { Progressive } from './Progressive'
import { sourceTabs } from './dialogTabs'
import { formatExample } from './formatExample'
import { system, eliminate } from './math/linear'
import { original, taylor, fourier } from './math/approx'
import { root } from './math/roots'
import { minimize } from './math/minimum'
import { paths } from './math/search'
import { cutting } from './math/constraints'
import { generations } from './math/populations'
import s from './SourceCode.module.css'

const sources = import.meta.glob<string>('./math/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
})
// Контрольные примеры воспроизводимы независимо от настроек открытой лабораторной работы.
const examples = {
  linear: () => ({ system, solution: eliminate().x }),
  approx: () =>
    [0, 0.5, 1].map((x) => ({
      x,
      original: original(x),
      taylor5: taylor(5)(x),
      fourier5: fourier(5)(x),
    })),
  roots: () => ({ index: 0, eps: 1e-4, ...root(0) }),
  minimum: () => ({ method: 2, eps: 1e-6, ...minimize(2) }),
  search: () => paths(),
  constraints: () => ({ table: cutting(true), physical: cutting(false) }),
  populations: () => ({ a: 0.5, b: 2, R: 2, firstTen: generations(0.5, 2, 2).values.slice(0, 10) }),
}
export type ModuleName = keyof typeof examples

export function sourceText(file: ModuleName, filename: string) {
  return filename.endsWith('.json') ? formatExample(examples[file]()) : sources['./math/' + filename]
}

function snippets(code: string) {
  const parts = [{ name: 'Файл целиком', text: code, start: 1 }]
  // В исходниках функции верхнего уровня завершаются скобкой в начале строки.
  for (const match of code.matchAll(/^(?:export )?function (\w+)\b[\s\S]*?^}/gm)) {
    parts.push({
      name: match[1] + '()',
      text: match[0],
      start: code.slice(0, match.index).split('\n').length,
    })
  }
  return parts
}

export function SourceCode({ file, path, detail }: { file: ModuleName; path: string; detail: string }) {
  const tabs = sourceTabs(file)
  const [kind, name] = detail.split('/')
  const files = ['module', 'common', 'example']
  const part = Math.max(0, files.indexOf(kind))
  const { filename } = tabs[part]
  const json = filename.endsWith('.json')
  const text = sourceText(file, filename)
  const parts = json ? [{ name: 'Пример', text, start: 1 }] : snippets(text)
  const fragment = Math.max(
    0,
    parts.findIndex((snippet) => snippet.name === name + '()'),
  )
  const selected = parts[fragment]
  const title = fragment ? filename + ' · ' + selected.name : filename
  return (
    <section className={s.source} aria-label="Исходный код">
      <div className={s.row}>
        <Tabs
          label="Файл"
          labels={tabs.map((tab) => tab.label)}
          index={part}
          set={(i) => {
            location.hash = i ? path + '/' + files[i] : path
          }}
        />
        {!json && (
          <SingleChoiceFilter
            groupLabel="Фрагмент кода"
            triggerLabel={'Фрагмент кода — ' + selected.name}
            label={selected.name}
            value={String(fragment)}
            options={parts.map(({ name }, i) => ({ key: String(i), label: name }))}
            onChange={(value) => {
              const i = Number(value)
              const base = part || i ? path + '/' + files[part] : path
              location.hash = i ? base + '/' + parts[i].name.slice(0, -2) : base
            }}
            align="start"
          />
        )}
        <a
          className={s.save}
          href={'data:text/plain;charset=utf-8,' + encodeURIComponent(text)}
          download={filename}
        >
          Скачать {filename}
        </a>
      </div>
      <p className={s.hint}>
        {json
          ? 'Контрольный пример с фиксированными параметрами. Настройки на странице его не меняют.'
          : 'Для запуска сохраните ' +
            file +
            '.ts и common.ts в одной папке. Ссылка скачивает файл целиком, даже если выбрана одна функция.'}
      </p>
      <Progressive key={title} first={0}>
        <CodeBlock
          lang={json ? 'JSON' : 'TS'}
          title={
            <span data-section-title="" data-section-key="source">
              {title}
            </span>
          }
          text={selected.text}
          start={selected.start}
        />
      </Progressive>
    </section>
  )
}
