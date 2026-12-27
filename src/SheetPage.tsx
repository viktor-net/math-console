import { pageImage } from './sheets'
import data from './sheetText.json'
import styles from './SheetPage.module.css'

// Координаты текстовых фрагментов в системе страницы шириной 800 единиц.
type Run = [x: number, baseline: number, width: number, size: number, text: string]
const pages: Record<string, Run[]> = data as Record<keyof typeof data, Run[]>

// Разные участки рукописной строки могут иметь разную ширину знаков.
// Один text на строку сохраняет пробелы при поиске и копировании фразы.
function lines(runs: Run[]) {
  const result: Run[][] = []
  for (const run of runs) {
    const line = result.at(-1)
    if (line && line[0][1] === run[1] && line.at(-1)![4].endsWith(' ')) line.push(run)
    else result.push([run])
  }
  return result
}

export function SheetPage({ work, page }: { work: number; page: number }) {
  const runs = pages[work + '-' + page]
  return (
    <div className={styles.page}>
      <img src={pageImage(work, page)} alt="" width="1584" height="2240" loading="lazy" />
      <svg
        viewBox="0 0 800 1131.43"
        preserveAspectRatio="none"
        aria-label={`Работа № ${work}, лист ${page}`}
      >
        {lines(runs).map((line, i) => (
          <text key={i} y={line[0][1]}>
            {line.map(([x, , width, size, text], j) => (
              <tspan key={j} x={x} textLength={width} lengthAdjust="spacingAndGlyphs" fontSize={size}>
                {text}
              </tspan>
            ))}
          </text>
        ))}
      </svg>
    </div>
  )
}
