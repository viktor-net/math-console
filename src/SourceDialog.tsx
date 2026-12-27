import { useState } from 'react'
import { Dialog } from '@reon-iam/ui-kit/Dialog/Dialog'
import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { Tabs } from './Controls'
import { CodeBlock } from './CodeBlock'
import { dialogTitles, sourceTabs } from './dialogTabs'
import { system, eliminate } from './math/linear'
import { original, taylor, fourier } from './math/approx'
import { root } from './math/roots'
import { minimize } from './math/minimum'
import { paths } from './math/search'
import { cutting } from './math/constraints'
import { generations } from './math/populations'
import s from './SourceDialog.module.css'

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
  return filename.endsWith('.json')
    ? JSON.stringify(examples[file](), null, 2)
    : sources['./math/' + filename]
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
export function Code({ file, close }: { file: ModuleName; close: () => void }) {
  const [part, setPart] = useState(0)
  const [fragment, setFragment] = useState(0)
  const tabs = sourceTabs(file)
  const { filename } = tabs[part]
  const json = filename.endsWith('.json')
  const text = sourceText(file, filename)
  const parts = json
    ? [{ name: 'Пример', text, start: 1 }]
    : snippets(text)
  const selected = parts[fragment]
  const title = fragment ? filename + ' · ' + selected.name : filename
  return (
    <Dialog title={dialogTitles.source} onClose={close} size={{ width: '940px', maxHeight: '94dvh' }}>
      <div className={s.row}>
        <Tabs
          label="Файл"
          labels={tabs.map((tab) => tab.label)}
          index={part}
          set={(i) => {
            setPart(i)
            setFragment(0)
          }}
        />
        {!json && (
          <SingleChoiceFilter
            groupLabel="Фрагмент кода"
            triggerLabel={'Фрагмент кода — ' + selected.name}
            label={selected.name}
            value={String(fragment)}
            options={parts.map(({ name }, i) => ({ key: String(i), label: name }))}
            onChange={(value) => setFragment(Number(value))}
            align="end"
          />
        )}
      </div>
      <CodeBlock
        key={title}
        lang={json ? 'JSON' : 'TS'}
        title={title}
        text={selected.text}
        start={selected.start}
      />
      <a
        className={s.save}
        href={'data:text/plain;charset=utf-8,' + encodeURIComponent(parts[0].text)}
        download={filename}
      >
        Скачать {filename}
      </a>
      <p className={s.hint}>
        {json
          ? 'Контрольный пример с фиксированными параметрами. Настройки на странице его не меняют.'
          : fragment
            ? 'Для запуска возьмите файл целиком и common.ts.'
            : 'Для запуска сохраните ' +
              file +
              '.ts и common.ts в одной папке. В списке справа можно выбрать отдельную функцию.'}
      </p>
    </Dialog>
  )
}
